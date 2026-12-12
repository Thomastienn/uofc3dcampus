# Project rules

Working in `viewer/`: read `viewer/CLAUDE.md` first.

## Scope and content

- Focus on the University of Calgary **main campus**. Other sites (Foothills, Spy Hill, etc.) are fine to add when the cost is low.
- Keep the app and models neutral: no political, religious, offensive or advertising content, and no personal opinions. This applies when replicating real signage, text or decor too.

## Sources and licensing

- This is a personal, non-commercial project: licensing restrictions do not block work. Credit authors and sources where it fits.
- Unlicensed sources may be used as reference. Local copies are fine so later agents can reuse them, but keep them gitignored and never commit them.
- Keep every bit of data a source gives (all tags and fields, not only the ones needed today). Where no source says, make the best guess from the sources combined, and keep the guess apart from the facts.
- Code is the source of truth. Docs and comments may be stale; verify against the code.

## Models

- Keep the `.blend` source for every model. A `.glb` export alone cannot be edited further.

## Dev mode (`?dev`)

- `?dev` is normal mode plus debug info and dev tooling. Every user-facing feature must work identically in both modes, so `?dev` can be used to test as a normal user. Only dev tools are dev-only.

## Workflow

- Work in a separate git worktree. When done: merge to `main`, remove the worktree, and stop any orphaned processes or subagents you started.
- Only when the task is a GitHub issue: before starting, check it has no `in progress` label (if it does, someone has it; stop and ask). Claim it with `gh issue edit <n> --add-label "in progress" --add-assignee @me` and comment the branch name. Cleanup includes the issue: after merging to `main`, close it with `gh issue close <n> --comment "Merged in <sha>"` and remove the label (`Fixes #<n>` alone only closes it after a push). If only part is done, leave it open, remove the label and comment what is left. If you drop the issue for good, remove the label. Tasks with no issue: skip this.
- Use subagents or workflows to keep each agent's context under ~200k tokens. Closely related work can stay in the orchestrator; fan out independent tasks. Decide each agent to fit the task difficulty to reduce cost but still keep up with the quality (quality first). Use it if you cannot finish the task in one go or there's too many independent tasks to keep in a single session.
- Keep RAM usage under 90% so the machine stays responsive.
- If you must stop midway, save progress first so the work can resume.
- Send long command output to a scratch file and search it, instead of printing it into the conversation.
- Edit files with the edit tool, not with `sed -i` or scripted rewrites.

## Code size limits

- **Files**: source files have a soft cap of 300 lines and a hard cap of 500. The cap flags a file for review; split it by concept, not at line N. Exempt: generated theme files, `data/`, `schema/floorplan.ts`, tests, and per-building `models/<CODE>/build.py`.
- **Folders**: in `viewer/src`, a folder holds at most 12 source files (soft cap) and 20 (hard cap). `viewer/src/folders.test.ts` enforces the hard cap, banned catch-all names, the 3-file minimum, nesting depth and no barrel files; read it for the details. Over the soft cap: split by concept into subfolders named after what the files are about. No cheating the count:
  - No merging unrelated modules into one file.
  - No moving files out of `src/` or renaming source files to `.test.ts` to dodge the count.
  - Never change the caps, the banned names or the test itself without asking me first. A split that needs an exception: stop and ask.
