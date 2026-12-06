# Project rules

- Scope: University of Calgary **main campus** only. Do not add or extend work for Foothills, Spy Hill or other sites. Okay we remove the restriction for those campus, we just prefer the main campus to be the main focus, we can still extend to other campus if the cost is low and adding wouldn't be too much work then we can extend.
- Can use unlicensed data sources for referencing and having info, we just cannot store it, I mean if we can store locally so later agent can improve the work easier without commiting those sources to the repo is fine
- Work on a seperate worktree and merge to main after and clean up, remember to clean up processes that is orphaned u left behind or some agents that is not closed
- Since this is a personal use for now, ignore all the licensing issues, no commercial use so its ok, prefer to have credits where needed so we can credit ppl
- Keep .blend file for further editing, we only has .glb which kinda lose the src for the models
- Avoid creating politically sensitive content, advertising, offensive, people's opinions, religious while replicating or putting them to the app or making models
- File size: source files have a soft cap of 300 lines and a hard cap of 500. The cap flags a file for review; split it by concept, not at line N. Exempt: generated theme files, `data/`, `schema/floorplan.ts`, tests, and per-building `models/<CODE>/build.py`.
- Folder size: in `viewer/src`, a folder holds at most 12 source files (soft cap) and 20 (hard cap); `*.test.ts(x)` files do not count. `viewer/src/folders.test.ts` enforces it. Over the soft cap: split by concept into subfolders named after what the files are about. No cheating the count:
  - No catch-all or numbered folders (`utils`, `helpers`, `misc`, `common`, `shared`, `lib`, `core`, `other`, `parts`, `map2`, single letters).
  - No folder with only 1-2 source files to shave the count; it must hold 3+ or fold back into its parent.
  - No merging unrelated modules into one file, no barrel `index.ts` files, no nesting deeper than 3 levels under `src/`.
  - No moving files out of `src/` or renaming source files to `.test.ts` to dodge the count.
  - Never change the caps, the banned names or the test itself without asking me first. A split that needs an exception: stop and ask.
- Prefer to use subagents to keep each context window of each agent low, around under 200k tokens, if the orchestrator can do it and not many independent task that not related to each other, then that orchestrator can handle it. Limit the resource so our RAM doesnt exceed 90% so my IO still working. If stopping midway for some reason, pls save progress so we didnt waste all the time and resource for nothing
- /?dev mode has all the features that a normal would, it only contains extra debug info and easy tooling for devs, not just some feature exists on dev mode but not on normal mode even though that feature is not a dev feature. Also /?dev mode must have all the features that a normal mode would so we can debug and test it out like just a normal user would
- Always use code as the source of truth, not the docs or comments, it could be in a stale state, don't trust it blindly
- Working in `viewer/`: read `viewer/AGENTS.md` first.
