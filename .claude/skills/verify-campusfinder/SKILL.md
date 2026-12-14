---
name: verify-campusfinder
description: Drive the real campusfinder web app (the viewer/ map) in a headless browser the way a user does, and save proof. Use after a change to what users see or do (search, place and building cards, floors, directions, route preview, map modes, Explore 3D, phone layout), when asked to verify, prove or try a feature, or to reproduce a reported bug. For looks alone use viewer/scripts/shot.sh.
---

# Verify campusfinder

Run everything from your own worktree root. `viewer/scripts/dev-up.sh` starts the server, `ui.sh` (in this folder) drives the page, `features/` says what to drive and what must show. URL parameters, quality levels, `window.cf` and browser gotchas are in `docs/agent-testing.md`; they are not repeated here.

```bash
U=.claude/skills/verify-campusfinder/ui.sh   # set it again in every shell call
```

## Launch

```bash
viewer/scripts/dev-up.sh    # prints URL= and SESSION=; about 3 s when the main checkout is baked, minutes when it must bake
$U open ''                  # loads the app; prints "1 http://localhost:..." once the campus is drawn and usable
```

`open` takes a URL suffix (`'?place=MS%20211'`). It clears saved settings and adds `quality=verylow&time=13:00&date=07-15&weather=20` for each one the suffix does not set: opening hours, the weather chip and route choice all depend on them. `PHONE=1 $U open ...` uses a 390x844 page. A first line starting with `"error` means the load failed: `$U ab errors`.

Changed `models/` or a data source? Bake first (`docs/agent-testing.md`, step 1). In a linked worktree that writes the main checkout's `data/`.

## Doctor

```bash
$U doctor
```

Read-only. Run it first when anything looks off. It checks that this worktree's server process lives, that the port serves this worktree and not another, and shows the commit, the open page's ready flag, its GPU and its page errors. `SwiftShader` as GPU means software drawing: timings prove nothing. `FAIL` lines say what to run.

## Drive

| Command | Does |
|---|---|
| `$U fill '<label>' '<text>'` | types into a field |
| `$U click <role> '<name>'` | real mouse click on the exact accessible name, once the controls stand still |
| `$U see '<text>'`, `$U gone '<text>'` | waits for text in the controls; exit 1 after 25 s |
| `$U tree` | the controls as an accessibility tree, without the map's tags: read names here, do not guess |
| `$U ab <args>` | any other `agent-browser` command on the same page |

Pick the feature file from `features/README.md` and follow it. Wait with `see`, never with a fixed sleep.

## Evidence

```bash
$U proof <feature>-<step>   # prints <name>.png and <name>.aria.txt (URL and tree)
```

It waits until the picture stands still (a playing preview never does: 12 tries).

Files go to `local/verify/<worktree name>/` in the **main checkout**: git-ignored, and they outlive both the server and the worktree. Read several pictures as one montage: `viewer/scripts/montage.sh <in>... <out>`.

What counts as proof:

- Use the controls a user uses. Deep links (`?from=`) are an entry point of their own and do not prove the search box or the buttons. `window.cf` may observe (`view()`, `stats()`), never act (`go()`, `look()`).
- Capture before and after the action, not only the end.
- The picture must show it, not only the tree: the tree cannot see a blank map.
- Report an entry point you did not drive as not driven, with the reason.
- `verylow` hides trees, traffic, sky and furniture. For those open with `quality=low` or higher.
- Nothing here writes to a server, except booking a library room (`src/booking/`): never submit that form.

## Cleanup

```bash
viewer/scripts/dev-down.sh
```

Stops this worktree's server and closes its browser page; the evidence stays. Run it after a failed attempt too. Never `pkill` vite or agent-browser: other agents and the user have their own.

## Isolation

Each worktree has its own port, server and browser session, so several can run at once. Two agents in one worktree share one page: do not do that. Never drive a server you did not start, such as the user's own.
