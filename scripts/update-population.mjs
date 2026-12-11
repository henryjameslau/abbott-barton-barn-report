import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { csvParse } from 'd3-dsv';

const source = 'https://www.ons.gov.uk/visualisations/customprofiles/';
const catchmentUrl = new URL('../src/lib/data/catchment.json', import.meta.url);
const dataUrl = new URL('../src/lib/data/population.json', import.meta.url);

export function latestYear(topic) {
  const years = topic?.dates;
  if (!years?.length || years.some(year => !Number.isInteger(year))) {
    throw new Error('ONS topic does not specify valid estimate years');
  }
  return Math.max(...years);
}

export function readValues(csv, topic, year, geography) {
  const rows = csvParse(csv);
  const cellColumn = topic.cellCode.toUpperCase();
  const values = topic.categories.map(category => {
    return category.cells.reduce((total, cell) => {
      const matches = rows.filter(row =>
        row.GEOGRAPHY_CODE === geography &&
        row.DATE === String(year) &&
        row[cellColumn] === String(cell) &&
        row.MEASURES === '20100'
      );
      const rawValue = matches[0]?.OBS_VALUE;
      const value = Number(rawValue);
      if (matches.length !== 1 || !rawValue?.trim() || !Number.isInteger(value) || value < 0) {
        throw new Error(`Missing or invalid ${topic.key} data: ${geography}, ${year}, cell ${cell}`);
      }
      return total + value;
    }, 0);
  });
  if (topic.unit !== '%') return values;
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) throw new Error(`Empty age profile for ${geography}`);
  return values.map(value => Math.round(value / total * 1000) / 10);
}

async function fetchText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`Failed to load ${url}: HTTP ${response.status}`);
  return response.text();
}

export async function updatePopulation() {
  const catchment = JSON.parse(await readFile(catchmentUrl, 'utf8'));
  const topics = JSON.parse(await fetchText(`${source}data/topics.json`));
  const sources = [`${source}data/topics.json`];
  const tables = [];

  for (const key of ['population', 'households', 'resident_age']) {
    const topic = topics.find(topic => topic.key === key);
    const year = latestYear(topic);
    if (topic.geography !== 'oa21') throw new Error(`Unexpected geography for ${key}`);
    const params = new URLSearchParams({
      date: String(year),
      [topic.cellCode]: topic.categories.flatMap(category => category.cells).join(','),
      measures: '20100',
      ...topic.miscParams,
      geography: `MAKE|Catchment|${catchment.outputAreas.join(';')},${catchment.comparison.code}`,
      select: `geography_code,date,${topic.cellCode},measures,obs_value`
    });
    const url = `https://www.nomisweb.co.uk/api/v01/dataset/${topic.tableCode}.data.csv?${params}`;
    const csv = await fetchText(url);
    tables.push({
      key,
      data: ['Catchment', catchment.comparison.code].flatMap(code =>
        readValues(csv, topic, year, code)
      ),
      range: [year]
    });
    sources.push(url);
  }

  const population = tables.find(table => table.key === 'population');
  const ages = tables.find(table => table.key === 'resident_age');
  if (population.range[0] !== ages.range[0]) {
    throw new Error('Population and age estimates must use the same year');
  }

  const snapshot = {
    retrievedAt: new Date().toISOString(),
    outputAreas: catchment.outputAreas,
    sources,
    profile: {
      areas: [catchment.name, catchment.comparison.name],
      tables,
      polygons: []
    }
  };
  await writeFile(dataUrl, JSON.stringify(snapshot, null, 2) + '\n');
  console.log(`Updated ${population.range[0]} population estimates: ${population.data[0]} residents`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await updatePopulation();
}
