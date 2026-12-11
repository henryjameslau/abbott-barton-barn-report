import assert from 'node:assert/strict';
import { test } from 'node:test';
import { latestYear, readValues } from './update-population.mjs';

const topic = {
  key: 'resident_age',
  cellCode: 'c_age',
  categories: [{ cells: [1] }, { cells: [3] }],
  unit: '%'
};
const csv = `GEOGRAPHY_CODE,DATE,C_AGE,MEASURES,OBS_VALUE
Catchment,2025,1,20100,100
Catchment,2025,3,20100,200
E92000001,2025,1,20100,40
E92000001,2025,3,20100,60`;

test('selects the newest published year rather than assuming date order', () => {
  assert.equal(latestYear({ dates: [2025, 2023, 2024] }), 2025);
  assert.throws(() => latestYear({ dates: [] }), /valid estimate years/);
  assert.throws(() => latestYear(undefined), /valid estimate years/);
});

test('calculates age percentages independently for the catchment and England', () => {
  assert.deepEqual(readValues(csv, topic, 2025, 'Catchment'), [33.3, 66.7]);
  assert.deepEqual(readValues(csv, topic, 2025, 'E92000001'), [40, 60]);
});

test('preserves unrounded population and household counts', () => {
  const counts = { ...topic, unit: 'people', categories: [{ cells: [1, 3] }] };
  assert.deepEqual(readValues(csv, counts, 2025, 'Catchment'), [300]);
});

test('rejects missing, duplicate, blank and invalid observations instead of publishing partial figures', () => {
  for (const invalid of [
    csv.replace('Catchment,2025,3,20100,200', ''),
    csv + '\nCatchment,2025,1,20100,100',
    csv.replace('20100,100', '20100,'),
    csv.replace('20100,100', '20100,not available'),
    csv.replace('20100,100', '20100,-1'),
    '<html>Service unavailable</html>'
  ]) {
    assert.throws(() => readValues(invalid, topic, 2025, 'Catchment'), /Missing or invalid/);
  }
  assert.throws(() => readValues(csv, topic, 2024, 'Catchment'), /Missing or invalid/);
});
