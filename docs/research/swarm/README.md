# Swarm experiment, started 2026-12-23

Branch `exp/swarm-2026-12-23`. An experiment: it is not merged into `main` unless the owner says so. Each feature is its own merge commit, so one can be taken alone.

Rule for picking ideas: something a general map app cannot do, because it needs the inside of the buildings, the 3D shapes or the public records this app already holds.

## Wave 1

- [x] **Meet in the middle**: 2 to 5 starting places, and the food, study or sitting spots with the fairest walk for everyone. Search, More, Meet in the middle.
- [x] **My day**: type where you are and when; see whether each break is long enough for the walk, and what is near in between. Kept on the device only. Search, More, My day.
- [x] **Sun and shade**: where the sun reaches the ground at a chosen hour, or hours of sun in a day. Layers, Sun.
- [x] **Search misses**: floor words, room types, nicknames, elevators and false matches (issue 23). Type in the search field.

## Wave 2

- [x] **On the way**: the coffee, food, washroom, water, microwave or ATM that adds the least walking. On a route, Add stop.
- [x] **Where am I?**: a game. Explore 3D drops you somewhere, you walk around, then mark on a map where you started. Search, More.
- [x] **Campus growing**: a play button on the past years. Layers, Past years.
- [ ] ~~A day on campus~~: skipped. Only 21 to 24% of students are in classes whose building is guessed at 60% odds or better (`../class-schedule.md`).
- [x] **Closed areas** (issue 19): drawn, with a card, and routes go around them.
- [ ] ~~Lit paths~~ (issue 20): built, then taken out in wave 3. Lamps mark 58% of the walkways OpenStreetMap calls lit, against 55% of all walkways: no better than chance, so it would promise something at night that it does not know (`closed-and-lit.md`). The code stays on `exp/swarm-closed`.

## Wave 3

- [ ] **Harden**: the reviewer's findings on wave 1, a map that can freeze when floors unload mid-queue (an old bug on `main`), My day without hitches, Lit paths out.
- [ ] **Stay inside**: from a building, everything you can reach without stepping outside, for a -25 day.
- [ ] **Postcard**: pick a view, an hour and a season, and save it as a picture.

## Wave 4

- [ ] A first-time phone user's look at the whole branch; fix what is confusing.
- [ ] Reviewer's findings on waves 2 and 3.
- [ ] Full checks on GitHub pass.
