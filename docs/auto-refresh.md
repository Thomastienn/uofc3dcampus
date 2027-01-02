# How the data stays current

Nobody has to do anything. What changes by the hour goes to the site without a build:

| What | How often | Read by |
|---|---|---|
| seats, wait lists and enrolment of each class | each run of the job, every 5 to 8 hours, from 21 days before a term starts to 14 after, else daily (`NEAR`, `USUAL` in `scripts/fetch_seats.py`) | `seats.yml`, to the branch `data/seats`, one file a subject; the site's server hands it on, 10 minutes old at most |
| building hours, announcements, clubs | every hour | `notices.yml`, to the branch `data/notices` |
| events, university dates, library hours and rooms, recreation, warnings, closed areas | minutes to hours | the site's server |

GitHub runs only some of its scheduled jobs on time: expect a few hours between two. To read the seats now: `gh workflow run seats.yml`.

The rest is built in. `.github/workflows/refresh.yml` runs three groups, each on its own so that one that fails does not hold up another:

| Group | When | What |
|---|---|---|
| `daily` | every day, tried twice | terms, courses, course outlines and what Science's say, the seats the branch has (for the map's numbers, and for when the server has none), bookable rooms, building hours, transit, the busy map |
| `map` | Tuesdays, tried again on Fridays | the pages people copied facts out of (below), OpenStreetMap, the university's map layers, the Students' Union's lockers, the student printers, places, parking, the event centre's rooms and the Teaching Excellence Awards (both every 3 months), the City's trees and lamps, and the public records (`data/records/`, `data/awards.json`): permits and building projects monthly; safety lists, licences, traffic, weather, air and statistics every 3 months; research money and hard ground twice a year; satellite greenness, made from summer pictures, once a year |
| `slow` | the 3rd of the month, tried again on the 13th and 23rd | student awards monthly; staff, their offices and the building pages every 3 months |

`viewer/bake/due.ts` is the list of sources: how old each may get and how it is read. A run:

1. reads what is due with `scripts/refresh.ts`. A source that does not answer, or whose new file looks broken (not JSON, over 30% shorter), keeps its last good file and is tried again on the next run;
2. commits the rest to `data/refresh-<group>` and runs CI on it (for `map` the locked-door check too);
3. merges it into `main`;
4. deploys it (`deploy.yml`, whose commit is at `uofcmap.com/commit.txt`), opens the live site in a browser, and goes back to the version before when that fails.

A push to `main` that passes CI is deployed the same way. `origin/main` moves on its own: run `git pull` before you merge or push.

## Facts a person copied off a page

Some pages each word their rooms, hours and prices in their own way, so a person copied those out: `scripts/places_list.py`, `scripts/places_tips.py` (its official pages; Reddit is not read again), `scripts/places_su.py`, `data/su_awards_manual.json`, `data/records/units_manual.json`, `data/parking_manual.json`. Every week `scripts/fetch_page_facts.py` looks each of them up again on its page and writes `data/page_facts.json`:

| On the page | What happens |
|---|---|
| it is still there | the page's day moves to today |
| it is gone, but the words before and after it are each there once and hold one room, set of hours, price or day (a deadline) | that is the new value. A room must also be on our floor plans |
| anything else: a name that is gone, a page laid out anew | the old value and its old day stay, and the card says the page has changed since |
| the page does not answer | nothing changes, so its day ages |

Work terms (`data/work_terms_manual.json`) and the search phrases (`data/needs_manual.json`) are in our own words. For those the script only checks that the page still says the same as in its first run after a person read it.

The scripts that read the hand-made files take the new values and days from `page_facts.json`. No script writes the hand-made files. A page not confirmed for 180 days opens the issue below, by its address. To settle it, or any claim that is gone: read the page, correct the hand-made file (or how the page words it: `scripts/places_printed.py`, `printed` in the JSON files), and set the day you read it there.

## When something breaks

New data is merged only when the tests pass, so a test that holds only until some day stops every update from then on. `clock.yml` runs them each month with the clock 100 days ahead: when it is red, fix the test before that day comes.

One issue a group, "Data refresh needs a look: `<group>`", opens when a step failed or a source is far past its limit: 3 days for what is read daily, else twice the limit or 10 days past it. The run is red then, so GitHub sends an email. The first run that deploys closes it. Until then the site keeps its last good data.

To run a group now: `gh workflow run refresh.yml -f group=daily`. To deploy `main` now: `gh workflow run deploy.yml`. To stop it all: `gh workflow disable refresh.yml`.

## The token

`deploy.yml` and `refresh.yml` need the secret `CLOUDFLARE_API_TOKEN` of the environment `production`: a Cloudflare token from the template "Edit Cloudflare Workers", for this account and the zone `uofcmap.com`. Only jobs on `main` may use that environment, so a workflow on another branch cannot read the token. Never store it as a repository secret: any branch could then. To set it: `gh secret set CLOUDFLARE_API_TOKEN --env production`. `CLOUDFLARE_ACCOUNT_ID` is set.

## Files that are not in git

The build also reads `data/dining.json`, `local/astra/rooms.json` and `local/refs/rooms/gar/rooms.json`, and the busy map and the guessed class buildings and usual class times are made from `local/contacts/` and `local/peoplesoft/sections-*.json` (packed in `local/history.tar.zst`, to which the daily run adds each new term). They may not be published. They are in the private Workers KV namespace `campusfinder-build`, under their paths. Each deploy reads the food outlets again and keeps the new copy there. After you change one of the others on your PC, in `viewer/`:

```
npx wrangler kv key put --remote --namespace-id b70203230b874e24b6e7e2ab16d60d4c local/astra/rooms.json --path ../local/astra/rooms.json
```

`local/past_enrolment.tar.zst` is there too: the final enrolment of each class from Fall 2024 to Fall 2026, kept for later models (`docs/research/class-schedule.md`). No job reads it or adds to it.

`scripts/fetch_outline_facts.py` also keeps the outlines' PDFs (`local/outlines/`) and their full wording (`local/outline_text.json`) on the PC that runs it. They may not be published either, and nothing needs them: the daily run starts without them and loses no fact.

## Not read again by itself

Floor plans (with `campus.json`, `ref/indoor_routes.json` and what is measured on them), models, and `*_manual.json` other than units, parking, work terms and needs. A name that a hand-made list does not know yet breaks nothing: the build counts it for the campus or leaves it out, and the run's summary page says so.

A new file in `data/records/` goes into `due.ts` or into this list (`viewer/bake/due.test.ts` checks).

Finished history, which cannot go stale:

- `factbook.json`, `enrolment_1960.json`: the Fact Books end in 2012-13 and the enrolment table in 2003.
- `built_history.json`: the Archives' pages are gone, only the Internet Archive has them.
- `energy_plan.json`: a plan of 2021 with the energy of 2018/19.
- In `power_plant.json` the electricity made: the grid operator's hourly file stops in July 2025. In `air_and_rain.json` the air at Calgary Northwest: it stops in 2018. The rest of both files is read again.
- `terrain.json`, `shrubs.json` and where trees stand in `trees.json`: one laser survey of 2020.
- `stars.json` (a catalogue of 1991), `horizon.png` (a height model of the Rockies) and `clouds/` (one photo): they do not change.

Changes, but nothing can read it unattended:

- `caltracs.json` (the City's junction and road counts): the site has no public interface and refused a plain request (403). Its answers were saved from a browser.
- `environment_manual.json` (emissions, water) and the 2019 plan in `planned_manual.json`: figures in pictures, read by eye. Each card shows its year.
- `lamp_survey.json`, `tree_survey.json`, `worksites_manual.json`: marked by eye on aerial photos.
- `parking_seen.json`, `parking_seen_years/`: cars counted on aerial photos, which needs a graphics card.
- `images/satellite_*.webp`: Esri's photo gives no day, and the building sites are painted over it by hand.
- Pages a script cannot read: the Engineering Students' Society's is drawn by a script, and Google Maps (the pin of the Good Earth in Kinesiology). The point the Pizza Forno page prints is not looked up either.
- Dates written in the app's code: the free seats in `viewer/src/events/feeds.ts` and the exam page in `viewer/src/recreation/exams.ts`.
- `word_vectors.bin`: a course title with a word the file lacks is found by its letters, not by its meaning, until `scripts/fetch_word_vectors.py` runs.
