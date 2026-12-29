# How the data stays current

Nobody has to do anything. `.github/workflows/refresh.yml` runs three groups, each on its own so that one that fails does not hold up another:

| Group | When | What |
|---|---|---|
| `daily` | every day, tried twice | terms, courses, seats, bookable rooms, building hours, transit, the busy map |
| `map` | Tuesdays | OpenStreetMap, the university's map layers, places, parking, the City's trees and lamps, and the public records (`data/records/`, `data/awards.json`): permits and building projects monthly; safety lists, licences, traffic, weather, air and statistics every 3 months; research money, hard ground and satellite greenness twice a year |
| `slow` | the 3rd of the month | staff, student awards |

`viewer/bake/due.ts` is the list of sources: how old each may get and how it is read. A run:

1. reads what is due with `scripts/refresh.ts`. A source that does not answer, or whose new file looks broken (not JSON, over 30% shorter), keeps its last good file and is tried again on the next run;
2. commits the rest to `data/refresh-<group>` and runs CI on it (for `map` the locked-door check too);
3. merges it into `main`;
4. deploys it (`deploy.yml`, whose commit is at `uofcmap.com/commit.txt`), opens the live site in a browser, and goes back to the version before when that fails.

A push to `main` that passes CI is deployed the same way, code included. So code waits on `dev` until the owner says "deploy" (`CLAUDE.md`, Workflow).

The site's server reads the rest by itself: events, university dates, library hours and rooms, recreation, warnings, closed areas. `notices.yml` reads hours, announcements and clubs every 3 hours.

## When something breaks

One issue a group, "Data refresh needs a look: `<group>`", opens when a step failed or a source is far past its limit. The first run that deploys closes it. Until then the site keeps its last good data.

To run a group now: `gh workflow run refresh.yml -f group=daily`. To deploy `main` now: `gh workflow run deploy.yml`. To stop it all: `gh workflow disable refresh.yml`.

## The token

`deploy.yml` and `refresh.yml` need the secret `CLOUDFLARE_API_TOKEN` of the environment `production`: a Cloudflare token from the template "Edit Cloudflare Workers", for this account and the zone `uofcmap.com`. Only jobs on `main` may use that environment, so a workflow on another branch cannot read the token. Never store it as a repository secret: any branch could then. To set it: `gh secret set CLOUDFLARE_API_TOKEN --env production`. `CLOUDFLARE_ACCOUNT_ID` is set.

## Files that are not in git

The build also reads `data/dining.json`, `local/astra/rooms.json` and `local/refs/rooms/gar/rooms.json`, and the busy map and the guessed class buildings and usual class times are made from `local/contacts/` and `local/peoplesoft/sections-*.json` (packed in `local/history.tar.zst`, to which the daily run adds each new term). They may not be published. They are in the private Workers KV namespace `campusfinder-build`, under their paths. Each deploy reads the food outlets again and keeps the new copy there. After you change one of the others on your PC, in `viewer/`:

```
npx wrangler kv key put --remote --namespace-id b70203230b874e24b6e7e2ab16d60d4c local/astra/rooms.json --path ../local/astra/rooms.json
```

## Not read again by itself

Floor plans (with `campus.json`, `ref/indoor_routes.json` and what is measured on them), models and what was read by hand: the pages behind some places, parking rules and `*_manual.json`. A name that a hand-made list does not know yet breaks nothing: the build counts it for the campus or leaves it out, and the run's summary page says so.

A new file in `data/records/` goes into `due.ts` or into this list (`viewer/bake/due.test.ts` checks).

Finished history, which cannot go stale:

- `factbook.json`, `enrolment_1960.json`: the Fact Books end in 2012-13 and the enrolment table in 2003.
- `built_history.json`: the Archives' pages are gone, only the Internet Archive has them.
- `energy_plan.json`: a plan of 2021 with the energy of 2018/19.
- In `power_plant.json` the electricity made: the grid operator's hourly file stops in July 2025. In `air_and_rain.json` the air at Calgary Northwest: it stops in 2018. The rest of both files is read again.
- `terrain.json` and where trees stand in `trees.json`: one laser survey of 2020.
- `stars.json` (a catalogue of 1991), `horizon.png` (a height model of the Rockies), `clouds/` (one photo) and `word_vectors.bin` (a language model): they do not change.

Changes, but nothing can read it unattended:

- `caltracs.json` (the City's junction and road counts): the site has no public interface and refused a plain request (403). Its answers were saved from a browser.
- `environment_manual.json` (emissions, water) and the 2019 plan in `planned_manual.json`: figures in pictures, read by eye. Each card shows its year.
- `lamp_survey.json`, `tree_survey.json`, `worksites_manual.json`: marked by eye on aerial photos.
- `parking_seen.json`, `parking_seen_years/`: cars counted on aerial photos, which needs a graphics card.
- `images/satellite_*.webp`: Esri's photo gives no day, and the building sites are painted over it by hand.
