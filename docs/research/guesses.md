# Every guess the app makes, and how often it is right

Read 2026-12-23; class buildings, "How busy" and search 2026-12-26. A guess is an answer no source states: worked out by a rule or a trained model. Each row says what decides it and
whether something on disk states the true answer for enough cases to score it. Where a rule and a model were both tried,
the better one on cases it had not seen is used (`scripts/predict.py`).

"Score" is measured unless it says otherwise. To print the scores again:

- trees: `python3 scripts/fetch_trees.py --kinds`
- place names, washrooms, food outlets, map outlines, plan colours: `python3 scripts/score_guesses.py`
- search: `node --test viewer/src/search.test.ts` holds it to the numbers here, and to what blind testers typed. For search by need a new round says more, as the
  phrases were mended after each: give 8 small language models a person to play and 25 things in mind, let them type without knowing the app, and write down which
  rows are right before looking at the results

## Classes, parking, doors and stairs: scored in their own scripts

| File | Decides | A user sees | Score |
|---|---|---|---|
| `scripts/build_class_buildings.py` | the building a course meets in | "Guess, 70% likely" on the course card | fall 2022 to winter 2024, each guessed 4 years ahead: likeliest building right, one of three right: labs 77%, 91%; lectures 32%, 53%; tutorials and seminars 54%, 74% (a hand rule and a trained model together). Of the main campus classes of Winter 2027, 98% have a guess (90% before the lists of four more faculties) |
| `scripts/build_course_patterns.py` | the days and times a course usually meets | "Usual times" on the course card | Fall 2026 and Winter 2027: the exact week 66% right |
| `scripts/parking_expect.py`, `fetch_parking.py` | how full a lot is, how many stalls it has | the lot's card | off by 26% of the spaces on a class day, 8% in summer, 8% on a day off (newest photo of each kind). Stalls: off by a factor of 1.26 on 11 lots |
| `scripts/nav_*.py` | doors and exits no plan draws | "Door position is a guess" on a route | doors of 17 buildings not learned from: 91% lead to the right space, 1.4 m off on average (83%, 1.7 m before). Exits: 80% of the real ones in 14 buildings have a guess within 10 m |
| `viewer/src/interior/planProps/stairs.ts` | the flights of a stair drawn without steps | the stair in 3D, a line in Sources | 205 stairs in 18 buildings: number of flights 87% right, direction 94%, outlines overlap 0.53. The flight that goes up first, where a plan marks it: 65% of 113 stairs (41% by the shortest walk alone, used before 2026-12-23: a gain of 23 points, but within chance, 95% range -8 to +42) |

## What something is, or which place a source means

| File | Decides | A user sees | Method | Truth, cases | Score |
|---|---|---|---|---|---|
| `scripts/fetch_trees.py` | conifer or broadleaf, for 14,218 of 15,013 trees | the tree's shape; green or bare in winter | canopy drops over 0.54 m in the first metre from the top | city tree records and the Street View survey, 795 trees in 191 blocks | right 78%, the rule before it 67%. On the 157 surveyed campus trees 73% against 69%, which may be chance |
| `scripts/trace_tree_kinds.py` | conifer or broadleaf, for 721 trees of the campus core where the row above says otherwise | the same | a random forest on the colour of the crown in the City's aerial of September 2026 and how the canopy falls away around it, used past 70% sure for a top and 80% for a tree between the tops | the same records and survey, 602 trees in the core | right 83%, the rule above 77% (gain 2.9 to 8.4 points). On the 193 surveyed campus trees 73% against 67% (2.0 to 10.5). Past 80% a conifer is one 94% of the time, measured on tops: too few trees between them have a record |
| `scripts/fetch_trees.py` | tree, or a pole or roof edge | a tree that is not there | canopy left 2 m out, under 0.55 of the height | the survey, 212 tops the rule keeps | 87% are trees. A model trained on the 27 false ones found none of them |
| `scripts/osm_facts.py` `match_places` | which listed place an OSM feature is | hours and contact on a place's card | most words shared, within 40 m, then nearest | features named by id, 11 | 7 right, 0 wrong, 4 left out |
| `scripts/osm_facts.py` `join_washrooms` | which washroom an OSM point is | who a washroom is for, its features | the one washroom within 4 m | Map For All points that print the room, 50 | 11 answered, 8 right. Other distances do no better on so few |
| `scripts/fetch_facilities.py` `join` | which building a page or outline is, by name | address and architect; "Matched to this building by name" | same name, without case or "building" | outlines that carry our id too, 68 | 68 right. One page is matched this way |
| `scripts/fetch_dining.py` `guess` | an outlet's building | nothing: `dining.ts` places outlets by hand | a building it names, else its position | the outlets placed by hand, 6 | 3 right. Its street address, looked up in our building list, would make it 5 |
| `scripts/floorplan_semantics.py` | room, corridor, stair, washroom or elevator, by fill colour | colours, icons, routes | a legend read by eye | rooms whose number ends in Z, Y, W or X, 4,331 | 99.7% right. The 1,162 spaces with no colour stay unknown, on purpose |
| `viewer/src/map/places/query/rank.ts`, `match.ts` | what a search names, and "Closest" when nothing matches | the order of search results | words matched, in steps | names other sources give our buildings and places, 129 and 54 | building first 97%, place in the first three 94%. No truth for typos: of real searches only the failed ones are kept |
| `viewer/src/map/places/query/needs.ts`, `meaning.ts`, `data/needs_manual.json` | what a search is for, when no name has its words | places, courses and clubs under "Maybe what you need"; a place says the phrase it was matched by | the nearest of 3,700 written phrases, the course titles and the club names, by their words or by word vectors made from a language model, whichever fits better | 24 blind testers, small language models that knew nothing of the app, 25 things in mind each, with the right rows written by hand (`viewer/src/search.fixture.json`); and 180 texts of another model, never read and used once | the testers' third round, before anything was changed for it, 179 texts: right row first 77%, in the first seven 87%; the search before this one 43% and 46%. The texts never read: places 85% and 95% (before 29% and 35%), courses 77% and 97% (before none). Of 61 things that nothing here knows, 58 list a wrong guess. With its phrase shown, two blind judges knew the right row in 142 of 200 searches, without it in 126 |
| `scripts/instructor_match.py`, `instructor_units.py` | which staff page is a teacher's | a teacher's office on a course card | one page with that first and last name, in a fitting unit | no truth: outlines or class pages that print the teacher's email | none. An unclear name is left out |
| `viewer/src/booking/match.ts`, `data/bookable_manual.json` | the room of a bookable item | "Location approximate" when booking | the number in its name; 23 of 58 placed by hand | no truth: a library floor map with today's numbers | none |
| `viewer/src/occupancy/areas.ts` | the rooms of one TFDL study area | the area's place on the map | size and layout | no truth: the same library map | none, one area |
| `viewer/src/events/place.ts` | the building and room in what a club typed | the event's place | codes, then names | 44 texts read by hand, which the rule was written on | not a test. Truth: new event texts, read by hand before the rule runs |

## Which floor, how high

| File | Decides | A user sees | Method | Truth, cases | Score |
|---|---|---|---|---|---|
| `scripts/fetch_amenities.py` `water_point` | the floor of a water point | "(floor not confirmed)" | the ground floor | OSM points with a floor, 3 | 1 right. Truth: a walk round the 37 others, or the map owner's list |
| `scripts/places_list.py` `LEVELS` | "Lower Level" is B1 | a place's floor | by name | no truth: only for rooms our plans lack | none |
| `scripts/parse_floorplans.py` | where G, M and "A" floors sit between the others | the order of floors | half a storey up, or the lowest | no truth: section drawings | none |
| `scripts/build_tall_spaces.py` `REAL_STOREY` | whether a hall is two storeys high or more | ceilings in Explore 3D | roof height over 4.5 m | levels of doors in `data/floor_levels.json`, about 5 buildings | those storeys are 2.9 to 4.3 m, but on sloping ground. Too few to set a better number. Truth: section drawings |
| `scripts/build_tall_spaces.py` `is_rail` | an open edge or a wall beside a hall | a railing in Explore 3D | corridor or stair beside it | no truth: photos of each hall | none |
| `scripts/build_layout.py`, `fit_raster.py` | the scale and place of plans without a scale bar | the plan on the map | fitted to the outline | the outline, 51 floors | overlap 0.55 or more, kept per floor in `data/raster_fit.json` |
| `viewer/src/map/location/floorTrack.ts`, `reckon.ts` | your floor and spot indoors | the blue dot, "sure" or "guess" | steps, turns, elevator rides | no truth: recorded walks with the true floor | none |

## How busy

| File | Decides | A user sees | Method | Truth, cases | Score |
|---|---|---|---|---|---|
| `scripts/build_busy.py` | how busy each hall is, by the half hour | the How busy map mode | classes spread over the buildings they are probably in, their students walked over the map (`busy.md`) | the real rooms of fall 2022 and winter 2023, 622 halls. No truth for who comes and how they walk: people counted in a hall | the same level 84% of the time, 82% with no class sizes; always the commonest one 53% |
| `scripts/build_busy.py` | how busy each building is, by the half hour | the map mode, and "steady at 11:00, 70% sure" on its card | the same, with those in class, eating or sitting there | the same terms, 26 buildings (29 are guessed); for people who stay, TFDL's live count at 8 moments | the same level 63%; always the commonest one 51%. The odds, set on four other terms, hold: 70% was right 71% of the time, 90% 94%. TFDL off by 9 points of percent full. No truth for MacEwan Hall |
| `viewer/src/courses/pulse/pulse.ts` `level` | quiet, steady or busy | the word on the campus pulse | thirds of the term's peak of enrolled students | only its shape: Wi-Fi users on campus by the hour in 2006 | r = 0.98 over 14 hours. No truth for the thirds |
| `viewer/src/occupancy/usual.ts` | how full TFDL usually is | "usually about 70% full" | the middle of the same weekday and time, 3 weeks or more | its own later readings, kept since 2026-12-19 | testable, see below |
| `scripts/analysis_walks.py` | walks between classes that pass a spot | in search, "Popular way between classes (guess)" | the same classes, from room to room by the shortest way | the real rooms of fall 2022 and winter 2023. No truth for people: a count at those spots | off by 1.8 points at the 100 busiest points (3.2 by seats times seats, before 2026-12-26); all 12 spots right |
| `viewer/src/courses/ClassesHere.tsx` | which classes are in a building | a list with odds | from the building guess above | as that guess | scored there |

TFDL: the first estimate can appear on 2027-01-09 at the earliest, once three Saturdays have been read, later if it is closed on one. Classes start on 2027-01-11, so
the first one built only on term weeks is on 2027-02-01. From early March there are four weeks to predict. The test then: guess each reading from
the weeks before it, and compare the error with "same as last week" and with "the average of all days at this time".

## How long, and which way

| File | Decides | A user sees | Truth |
|---|---|---|---|
| `viewer/src/route/nav.ts` | 80 m a minute, seconds for stairs and elevators | the minutes of a route | no truth: timed walks |
| `viewer/src/route/nav.ts` | how much to avoid emergency exits (80 m), ways in no source shows to be public (150 m) and unmapped corridors (2 times) | which way a route goes | no truth: which doors and corridors are locked |
| `viewer/src/route/ground.ts` | how far round a step-free route goes for barriers and rough ground | the step-free route | no truth: a wheelchair user's own routes |
| `viewer/src/route/prefs.ts` | heat, ice and rain as a push indoors | "stays inside up to 3 times" | no truth: what people choose. Cold follows Environment Canada's bands |
| `scripts/analysis_walks.py` | walks that can stay indoors, rooms a step-free way reaches | findings on a card | the university's Indoor Building Routes map; the Classroom Search Tool. Each finding prints its own check |

## Dates and freshness

| File | Decides | A user sees | Truth |
|---|---|---|---|
| `viewer/src/campus/facts/sources.ts` `LIMIT` | when a source is old (hours 180 days, seats 14, dining 30, dates 7) | a note that the source is old | none yet: how often each list changes, after some months of refetches |
| `viewer/src/campus/facts/hours/changed.ts` | how long a change of hours stays on a card | the note | none |
| `viewer/bake/due.ts` `days` | when each source is read again | how old the data gets | none yet: how often each source changes, from the reports of `scripts/refresh.ts` |
| `viewer/src/events/read.ts` | an event with no end lasts 2 hours | when it leaves the list | events that do give an end; the feed is not kept on disk |
| `scripts/count_parked.py` | the hour of the 2026 photo | "midday" on a lot | the shadows, which point north |

## Totals worked out from facts

Floor areas, seats and energy by decade or kind, tree cover, greenness, the nearest washroom, and the place of the old weather station
(`scripts/analysis_*.py`, `build_*.py`) are marked "Guess" or "Signal" on their cards. Each has its method, check and what would make it wrong in `data/findings/`.

## Drawing only

Furniture, windows, ceilings, lamps, tree spread, fence heights, bleacher steps, lettering widths and finishes in Explore 3D, marked GUESS
where they are written (`viewer/src/explore/`, `interior/roomUse/`, `map/ground/`). No place, route or fact depends on them.

## What was tried and left out, 2026-12-23

- Trees: a trained model on the height and the drop at 1 to 5 m. Fitted to all known trees it was right 79% of the time in blocks it had not seen, the
  one-number rule 78%. On the half of the blocks kept for the final test the rule gained 9.3 points over the old one (95% range 3.5 to 16.2) and
  the model 8.5 (-0.3 to 18.5). A form of the model that did not know which trees the city planted gained 10.9 (3.0 to 20.1), but only
  1.6 over the rule (-2.8 to 7.0), and it called half of the campus conifers broadleaf. So the rule is used.
- Trees: aerial photos could tell a conifer from a bare tree, but the photos on disk covered car parks, 9% of the trees and 17 of the city's.
  Done on 2027-01-02, with the City's 2026 photo of the whole campus core (`scripts/trace_tree_kinds.py`, in the table).
- Food outlets: the address rule is right for 2 more of 6. That is no proof, and nobody sees this guess, so nothing changed.
- Search by need, 2026-12-26: rare words weighing more, 128 or 256 numbers per word where 64 are used, 900 more phrases, one vector for all forms of a word ("movie",
  "movies"), and the full text of the course descriptions. On the 179 texts of the testers' third round none moved the first row by more than 2 points, which is chance.
