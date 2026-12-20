# Project rules

Working in `viewer/`: read `viewer/CLAUDE.md` first.
Changing what users see or what the data says: read `PRODUCT.md` first (sourcing rules, product principles); for the look, `DESIGN.md`.

## Scope and content

- Focus on the University of Calgary **main campus**. Other sites (Foothills, Spy Hill, etc.) are fine to add when the cost is low.
- Keep the app and models neutral: no political, religious, offensive or advertising content, and no personal opinions. This applies when replicating real signage, text or decor too.

## Sources and licensing

- This is a personal, non-commercial project: licensing restrictions do not block work. Credit authors and sources where it fits.
- Unlicensed sources may be used as reference. Local copies are fine so later agents can reuse them, but keep them gitignored and never commit them.
- Keep every bit of data a source gives (all tags and fields, not only the ones needed today). Where no source says, guess only what `PRODUCT.md` (sourcing rules) allows, from the sources combined, and keep the guess apart from the facts.
- Code is the source of truth. Docs and comments may be stale; verify against the code.

## Models

- Keep the `.blend` source for every model. A `.glb` export alone cannot be edited further.

## Dev mode (`?dev`)

- `?dev` is normal mode plus debug info and dev tooling. Every user-facing feature must work identically in both modes, so `?dev` can be used to test as a normal user. Only dev tools are dev-only.

## Workflow

- Full test runs go to GitHub, not this PC: push your branch, then list its runs with `gh run list --branch <branch>`. Wait for each run with `gh run watch <id> --exit-status >/dev/null` as a background command, one per run: a foreground watch prints the whole status into the conversation every 3 s, and the locked-door check outlasts the 10-minute command limit. During the wait, do the `reviewer` and montage steps below where they apply, not after it. Read a failure with `gh run view <id> --log-failed`; if that prints nothing, `gh api repos/{owner}/{repo}/actions/jobs/<job id>/logs`. A run that fails on a tree that passed before is a flake: fix its cause, do not only rerun it. CI builds the app and runs the viewer, city and Python tests and a browser smoke test; a change to routing, plans or the nav graph also starts the locked-door check, so do not run `check.mjs` here. Locally run only the test files of what you are editing. A new push cancels the branch's older run: batch commits, then push. A push of only `.md` files starts no run and cancels none.
- Work in a separate git worktree. Done means the latest run of each workflow on the branch has passed (a branch of only `.md` pushes has none): then merge to `main` without asking (`git merge --no-ff <branch>`, whose hook runs the checks), remove the worktree, and stop any orphaned processes or subagents you started. Wait for my go-ahead only when I called the work an experiment or told you to hold: put that work on an `exp/<name>` branch, which the merge hook refuses without `ALLOW_EXP=1`.
- Only when the task is a GitHub issue: before starting, check it has no `in progress` label (if it does, someone has it; stop and ask). Claim it with `gh issue edit <n> --add-label "in progress" --add-assignee @me` and comment the branch name. Cleanup includes the issue: after merging to `main`, close it with `gh issue close <n> --comment "Merged in <sha>"` and remove the label (`Fixes #<n>` alone only closes it after a push). If only part is done, leave it open, remove the label and comment what is left. If you drop the issue for good, remove the label. Tasks with no issue: skip this.
- Only when opening a GitHub PR: follow `CONTRIBUTING.md` (an HTML report with before and after, why and tradeoff per change). Local merges to `main` need no report.
- Before the first edit, list the subtasks. Two or more independent ones: give each its own subagent or workflow step, and name its `model` in the call: `sonnet` when the brief has a clear check, the session's model when the work is hard to specify (quality first). Closely related work stays in the orchestrator. Each brief has:
  - the files to start from, and one check that says it is finished;
  - a size that fits well under 200k tokens; an agent that nears it commits, reports what is left and stops;
  - "Run plain git from your own worktree root, one command per call" (no `git -C`, no `cd ..`: isolated agents are refused those);
  - "Read one montage, not single pictures" (`viewer/scripts/montage.sh <in>... <out>`).
- A visual bug I report: add its view to `viewer/scripts/visual-cases.txt` before fixing it. Before merging a change to how the map looks, run `viewer/scripts/shot.sh --cases <dir>` and read the montage. Speedups of drawing code: one commit per optimization, so one can be reverted alone.
- Before merging a change to what users see or what the data says: run the `reviewer` subagent on the branch (worktree path plus the task in one sentence), then fix what it finds or tell me why not.
- One task per session. When I start an unrelated task in a session that has already compacted, say once that a fresh session is cheaper and drifts less.
- Keep RAM usage under 90% so the machine stays responsive.
- If you must stop midway, save progress first so the work can resume.
- Send long command output to a scratch file and search it, instead of printing it into the conversation.
- Edit files with the edit tool, not with `sed -i` or scripted rewrites.

## Code size limits

- **Files**: source files have a soft cap of 300 lines and a hard cap of 500. The cap flags a file for review; split it by concept, not at line N. Exempt: generated theme files, `data/`, `schema/floorplan.ts`, tests, and per-building `models/<CODE>/build.py`. The merge hook (`.githooks/verify-staged`) refuses a file that passes 500 lines, or one already over that grows.- **Folders**: in `viewer/src`, a folder holds at most 12 source files (soft cap) and 20 (hard cap). `viewer/src/folders.test.ts` enforces the hard cap, banned catch-all names, the 3-file minimum and no barrel files; read it for the details. Folders may nest as deep as the concepts do. Over the soft cap: split by concept into subfolders named after what the files are about. No cheating the count:
  - No merging unrelated modules into one file.
  - No moving files out of `src/` or renaming source files to `.test.ts` to dodge the count.
  - Never change the caps, the banned names or the test itself without asking me first. A split that needs an exception: stop and ask.

## Ownership
This codebase is yours. What it's for and how it's built are your call, and you are going to be the one that keeps building on it.
