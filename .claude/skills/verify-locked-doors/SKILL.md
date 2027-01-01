---
name: verify-locked-doors
description: Check exhaustively that campusfinder routes nobody through a card-locked door when a way without one exists, for every start and destination on the campus graph, on the preference settings it lists. Use after a change to route prices or search (viewer/src/route/nav.ts, alt.ts, prefs.ts), to locked doors, exits or building links in the graph (scripts/build_graph.py, a rebuilt data/graph), or when a route is reported to go through a locked door.
---

# Verify locked doors

**Promise.** A route goes through a door that needs a card only when there is no other way. **Harm if broken:** someone without a card is sent to a door they cannot open.

`nav.ts` keeps the promise with a price: a card door costs `LOCKED` = 1,000,000 m more. That alone does not make it true. Preferences multiply ordinary walking (a room on Never 101 times, outdoors 9 times), and ways of over 30,000 m priced length exist. That was three times the penalty until 2026-12-26 and is a small part of it now, but a new price, a lost penalty or a wrong rule for who needs a card can still break the promise. Unit tests check it on graphs of a few nodes only.

## Run

From the worktree root, with `data/graph` there (`viewer/scripts/dev-up.sh` links it):

```bash
C='node --no-warnings --experimental-test-module-mocks .claude/skills/verify-locked-doors/check.mjs'
$C --selftest   # 10 s: the checker still finds planted breaks
$C              # 2 to 6 min on 10 of 20 cores: run it in the background
$C --all        # every preset in every weather step, 258 settings, about an hour with --workers=8
```

`--workers=N` sets the cores (half of them by default). `--shard=i/n` checks every n-th setting from the i-th on: CI runs 1/5 to 5/5 on five machines, and only all five together are the whole check. Exit code 0 and `PASSED`, or 1 and `FAILED`. Needs Node 26 (it ran on 26.0.0) and nothing to install.

## Does my change need it?

```bash
git diff --stat ca6223fb6 -- viewer/src/route/nav.ts viewer/src/route/ground.ts viewer/src/route/alt.ts viewer/src/route/prefs.ts viewer/src/route/tune/prices.ts scripts/build_graph.py schema/floorplan.ts
sha256sum data/graph/inputs.json | cut -c1-12   # 7ae889a9155b when last confirmed
```

Any output from the first, or another hash from the second: run it.

| Covered | Where |
|---|---|
| prices, which way through a door needs a card | `nav.ts`: `cost`, `LOCKED`, `lock`, `sealed`, the route's own rooms |
| what a wheelchair cannot pass, added on step-free settings (far under `LOCKED`) | `ground.ts`: `BARRIER`, `LIMITED`, `ROUGH` |
| a way in no source shows to be public: it may need a card, so it is taken only when no other way in is within 1 km more, and the route says so. No card door for this check (far under `LOCKED`) | `nav.ts`: `UNSURE`, `NavNode.public` |
| the fine tunes: metres added, at most 25 times 100% on Never, so all of them together stay under `LOCKED`. The check knows no slopes, which `climb` adds up to 250 m a metre for | `tune/prices.ts`: `UNIT`, `NEVER` |
| closed construction areas, `LOCKED` a walk edge, so many times a card door: safe while they cut nobody outside them off (docs/research/closed-areas.md) | `nav.ts`: `FENCED`; `scripts/nav_closed.py` |
| where a route may start or end | `nav.ts`: `resolve` |
| the search | `alt.ts`: `route`, `landmarks` (25 routes a setting, compared with a plain search) |
| the settings tried | `prefs.ts`: `PRESETS`, `toK`, `ICY`, `fastestOutdoor` |

**Last confirmed** at commit `ca6223fb6`, graph `7ae889a9155b`. Move both forward only after a pass *and* after reading that the table and the rules below still describe the code.

## What a pass means

No verifier runs on TypeScript, so this is an exhaustive check, not a proof by a prover: the real finder prices the real graph, and every case is compared. For each setting: every room, corridor and outdoor point as start and as destination, one leg. The graph is every file in `data/graph`, merged, which is what the app routes on (`campusFinder` in `route.ts`: every building on the map plus `campus`; 68 and `campus` on 2026-12-14).

**Not covered:**

- Other settings of the sliders. The default run takes the presets in the mildest and worst weather and six corners of the sliders, one with every fine tune on Never; `--all` takes the presets in every weather step.
- "Go round a building" (`AROUND` in `nav.ts`, 50,000 an edge, so ten buildings with no way round cost as much as a card door; `tune.test.ts` has a case), "Avoid the way ahead", buildings closed at that hour, and the extra ways under "Other routes". Each changes prices too (`AVOID` and `CLOSED` equal `LOCKED`).
- Whether the data is right about which doors are locked.

## How it compares every case

A break must use a card door, so it leaves the freely reachable part it started in, or crosses a door within it.

1. Take the locked edges away: the graph falls into parts. A part with one door cannot be passed through, so that door is dropped, again and again. A route can still start in such a part, as a room's own locked door opens from inside: a room next to a door that is left is compared as a start.
2. On any broken route, the last point a user could pick before the first card door, and the first one after the last, are themselves a broken pair (else the route could be made cheaper). So only those points need comparing: 5,107 instead of 88,283.
3. For each, the cheapest way on real prices is compared with the cheapest way without card doors.

`--selftest` compares this short cut with every pair on five buildings, with the penalty lowered to plant breaks. On the whole campus, every pair was compared once for Best at 20 °C and at -48 °C with ice (2026-12-14): no break, the same answer.

Which side of a door needs the card is stated in `check.mjs` (`card`) apart from `nav.ts`, so a lost penalty shows as `card doors not charged`.

## Reading a failure

- **breaks**: real. The lines name the start, the destination, the card door taken and both prices. See it in the app: `verify-campusfinder`, directions.
- **suspects** only: a pair that counts only as a stretch of a longer route. Compare every pair before calling it a bug: pass all legal points with `ends` true, as `--selftest` does.
- **card doors not charged**: `nav.ts` lost a penalty, or its rule for who needs a card changed. If the change is meant, change `card` in `check.mjs` to match and say so in the commit.
- **finder differs**: the search no longer returns the cheapest route (`alt.ts`, or prices under the landmarks'), or the way a route's own rooms are priced changed.
- **the import or the mock fails**: `nav.ts` no longer calls `route()` from `alt.ts`; fix how `check.mjs` captures the prices.

Report a break as a finding with its lines. Do not loosen the check to make it pass.
