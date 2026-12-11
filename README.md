# Abbott's Barton Barn report

Shows the barn's local shop catchment and an ONS population, household and age profile,
compared with England.

## Population data

The profile uses the latest years published in
[ONS Build a custom area profile](https://www.ons.gov.uk/visualisations/customprofiles/).
The checked-in snapshot is in `src/lib/data/population.json`, including retrieval time,
source URLs and the output areas used. Population and age data are mid-year estimates;
household counts remain Census 2021 data.

The seven 2021 output areas are defined in `src/lib/data/catchment.json` and shared
with the map. Their full populations are aggregated by Nomis, following the original
population-weighted-centroid best fit. They are not exact counts inside the blue boundary.

To refresh, use Node.js 22 or later:

```bash
npm ci
npm run update:population
npm test
npm run build
```

The refresh command discovers each dataset's latest year from ONS metadata and fetches
the corresponding counts from the Nomis API used by the ONS tool. It updates population,
age percentages and the England comparison together, rejecting missing or invalid values.
All requests must succeed before the snapshot is written. Review and commit the updated
JSON, then redeploy. The data are a reproducible snapshot, not fetched on each page visit.

The embedded charts use ONS's current `/profile/` format. ONS controls that renderer and
its supported dataset years, so refresh and redeploy when ONS releases new estimates.
The population total, estimate year, retrieval date and Census household caveat are also
shown directly in the app.

Source: Office for National Statistics, under the
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

## Developing

```bash
npm run dev
```

## Building

```bash
npm run build
```

You can preview the production build with `npm run preview`. Deployment uses the
SvelteKit Netlify adapter.
