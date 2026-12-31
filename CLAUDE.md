# Project rules

Working in `viewer/`: read `viewer/CLAUDE.md` first.
Changing what users see or what the data says: read `PRODUCT.md` first (sourcing rules, product principles); for the look, `DESIGN.md`.

## Where things are

- `viewer/`: the app and its server Worker. Folder by folder: `viewer/CLAUDE.md`.
- `scripts/`: Python that makes the tracked files in `data/`. `fetch_*` reads a public server, `build_*` works offline from what is there. The other modules are imported by those: `nav_*` by `build_graph.py`, `trace_walls.py` and `trace_ocr.py` by `trace_raster.py`, `osm_*` hold the OpenStreetMap tag rules, `floorplan_*` belong to `parse_floorplans.py`. Each file opens with what it reads and writes: `head -5 scripts/<name>.py`.
- `data/`: the scripts' output, tracked, plus what `viewer/bake/` and `build_graph.py` write, git-ignored. Never edit an output by hand: change its script. The hand-made inputs are `*_manual.json`, `access.json` and `ramps.json`. `schema/floorplan.ts` types the floor plans and the nav graph.
- `models/<CODE>/`: one Blender build per building or artwork. Folders starting with `_` are shared code (`_tools`), scenery and props. Start from `models/_tools/TEMPLATE.md`.
- `city/`: the photo city. `city/web/src/` ships in the app as the Ultra graphics level, so a change there is a change to the app; `city/pipeline/` is the offline render.
- `tests/`: Python tests. Viewer tests sit beside their module.
- `docs/`: `auto-refresh.md` (the data is read again, merged into `origin/main` and deployed every day by GitHub: `git pull` before you merge or push), `agent-testing.md` (checking in a browser), `overnight.md` (unattended run, started with `scripts/overnight.sh`), `explore.md`, `adr/` (decisions), `research/` (sources tried, with dates). Terms: `GLOSSARY.md`.

## Scope and content

- Focus on the University of Calgary **main campus**. Other sites (Foothills, Spy Hill, etc.) are fine to add when the cost is low.
- Keep the app and models neutral: no political, religious, offensive or advertising content, and no personal opinions. This applies when replicating real signage, text or decor too. Permanent signs fixed to a building are not advertising: draw them as they are, company, donor and sponsor names and logos included. Student clubs are all listed by name, religious and political ones too: leaving some out would not be neutral (owner's decision, 2026-12-26).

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

- Skip the Ultra graphics level (`viewer/src/ultra/`, `city/`) for now: do not test, screenshot, review or change it unless I ask about Ultra by name. For the visual cases below, leave its views out: `viewer/scripts/shot.sh --cases <dir> $(awk '!/^#/ && $2 !~ /quality=ultra/ {print $1}' viewer/scripts/visual-cases.txt)`.
- Full test runs go to GitHub, not this PC: push your branch, then list its runs with `gh run list --branch <branch>`. Wait for each run with `gh run watch <id> --exit-status >/dev/null` as a background command, one per run: a foreground watch prints the whole status into the conversation every 3 s. During the wait, do the `reviewer` and montage steps below where they apply, not after it. Read a failure with `gh run view <id> --log-failed`; if that prints nothing, `gh api repos/{owner}/{repo}/actions/jobs/<job id>/logs`. A run that fails on a tree that passed before is a flake: fix its cause, do not only rerun it. CI builds the app and runs the viewer, city and Python tests and a browser smoke test; a change to routing, plans or the nav graph also starts the locked-door check, so do not run `check.mjs` here. Locally run only the test files of what you are editing. A new push cancels the branch's older run: batch commits, then push. A push of only `.md` files starts no run and cancels none.
- Work in a separate git worktree. Done means the latest run of each workflow on the branch has passed (a branch of only `.md` pushes has none): then merge to `main` without asking (`git merge --no-ff <branch>`, whose hook runs the checks), remove the worktree, and stop any orphaned processes or subagents you started. Wait for my go-ahead only when I called the work an experiment or told you to hold: put that work on an `exp/<name>` branch, which the merge hook refuses without `ALLOW_EXP=1`.
- Branches: start from `main` and merge into the local `main`; the main checkout stays on it. A push to `origin/main` goes live on uofcmap.com once CI passes, so push `main` only when I say "deploy":
  1. `git pull --no-rebase` for the newest data, which GitHub merges into `origin/main` daily;
  2. `git push origin main`. Refused means new data came in meanwhile: start again at 1;
  3. wait for the CI and Deploy runs on `main`, then check that `https://uofcmap.com/commit.txt` is that commit, and tell me what went live.
- Only when the task is a GitHub issue: before starting, check it has no `in progress` label (if it does, someone has it; stop and ask). Claim it with `gh issue edit <n> --add-label "in progress" --add-assignee @me` and comment the branch name. Cleanup includes the issue: after merging to `main`, close it with `gh issue close <n> --comment "Merged in <sha>"` and remove the label (`Fixes #<n>` alone only closes it after a push). If only part is done, leave it open, remove the label and comment what is left. If you drop the issue for good, remove the label. Tasks with no issue: skip this.
- Only when opening a GitHub PR: follow `CONTRIBUTING.md` (an HTML report with before and after, why and tradeoff per change). Local merges to `main` need no report.
- Before the first edit, list the subtasks. Two or more independent ones: give each its own subagent or workflow step, and name its `model` in the call: `sonnet` when the brief has a clear check, the session's model when the work is hard to specify (quality first). Closely related work stays in the orchestrator. Each brief has:
  - the files to start from, and one check that says it is finished;
  - a size that fits well under 200k tokens; an agent that nears it commits, reports what is left and stops;
  - "Run plain git from your own worktree root, one command per call" (no `git -C`, no `cd ..`: isolated agents are refused those);
  - "Read one montage, not single pictures" (`viewer/scripts/montage.sh <in>... <out>`).
- A visual bug I report: add its view to `viewer/scripts/visual-cases.txt` before fixing it. Before merging a change to how the map looks, run `viewer/scripts/shot.sh --cases <dir>` and read the montage. Speedups of drawing code: one commit per optimization, so one can be reverted alone.
- Before merging a change to the overlay (a card, list, panel or menu): run `node viewer/scripts/first-look.mjs <dev server> <dir> <its screens>` and look at the pictures. It fails when a screen says more words than its limit in `viewer/scripts/first-look.json`: put something behind a tap, or draw it (`DESIGN.md`, the First Look and Show It Rules). It also fails when a card does not end with its sources or shows more than five actions in one row. Raise a limit only for what people open that screen for, and say so in the commit. A new screen gets a line in both files.
- Before merging a change to what users see or what the data says: run the `reviewer` subagent on the branch (worktree path plus the task in one sentence), then fix what it finds or tell me why not.
- One task per session. When I start an unrelated task in a session that has already compacted, say once that a fresh session is cheaper and drifts less.
- Keep RAM usage under 90% so the machine stays responsive.
- If you must stop midway, save progress first so the work can resume.
- Send long command output to a scratch file and search it, instead of printing it into the conversation.
- Edit files with the edit tool, not with `sed -i` or scripted rewrites.

## Cloud sessions (Claude Code on the web)

Only when `CLAUDE_CODE_REMOTE` is `true`. Where these rules differ from **Workflow**, these win; the rest of **Workflow** still holds. An idle VM can be reclaimed, and only what is on GitHub is sure to survive, so the work lives in a pull request from the start.

- **Open the PR at the first commit**, and make that commit early. Work on the branch the session gave you, with no worktree for yourself. If the branch's PR is already merged, start a new branch from `origin/main` and open a new PR.
- **Push before every stop**: before you ask me something, wait for CI or a subagent, or end a turn. This beats "batch commits". Nothing may exist only in the VM; what cannot be committed (a finding, a decision, what is left) goes into the PR description, so a new session can continue from the PR alone.
- **Title**: start it with `WIP: ` until the work is done, or `EXP: ` for an experiment, which keeps that prefix. Do not open a draft: taking a PR out of draft needs GraphQL, which is blocked.
- **Done** means: the latest run of each workflow passed, the `reviewer` and montage steps are dealt with, the description follows `CONTRIBUTING.md` (with its report where it asks for one), and `WIP: ` is gone. Then stop. Never merge into or push to `main` from the cloud: I merge the PR.
- **`gh pr` and `gh issue` fail** (GraphQL). Use the built-in GitHub tools, or REST: `gh api repos/Thomastienn/uofc3dcampus/pulls -f title=... -f head=<branch> -f base=main -f body=...`. `gh run` works; give it `-R Thomastienn/uofc3dcampus`. For an issue, put `Fixes #<n>` in the PR description instead of closing it by hand.
- **CI logs** come from `*.blob.core.windows.net`, which the default network access blocks. If `--log-failed` fails, rerun the failing step in the VM, and tell me to allow that domain. A host that answers `CONNECT tunnel failed, response 403` is blocked the same way: name it, do not look for a way around it.
- **Watching CI**: if a tool can subscribe to the PR's activity, use it; a `gh run watch` dies with the VM. After a restart, background commands and subagents are gone: check the PR, the branch and the runs before you go on.
- **Subagents**: merge each one's branch into yours and push as soon as it finishes. Do not push their branches: the cloud cannot delete a branch on GitHub.
- **Setup**: git-ignored files are missing. Install only what the task needs. Python: `pip install --break-system-packages -r .github/requirements.txt` (needs Python 3.12). Screenshots: `npm i -g agent-browser`, `apt-get install -y imagemagick fontconfig fonts-dejavu-core`, and, as Ubuntu's ImageMagick 6 has no `magick` command, an executable `/usr/local/bin/magick` holding `#!/bin/sh` and `exec "$@"`. App: `npm ci` in `viewer/` and `city/web/`, `npm run bake && npm run models` in `viewer/`, and `python3 scripts/build_graph.py` (minutes: run it in the background). For commands that compare with `main`, such as the `reviewer`'s, first run `git fetch origin main:main`, with `--unshallow` if the clone is shallow.
- **No git hooks run**, and a merge on GitHub skips them too: check the 500-line cap on the files you changed yourself.
- **Pictures** are drawn in software (SwiftShader): use `quality=verylow` or `low`, and do not judge speed, Ultra or shaders from them. Say in the PR what still needs a look on a real GPU.
- **Not in the cloud**: Blender, `local/`, the unlicensed files in `data/ref/`, `data/dining.json`, and the Blender and three.js skills. If the task needs one of them, stop and tell me to run it on my PC.

## Code size limits

- **Files**: source files have a soft cap of 300 lines and a hard cap of 500. The cap flags a file for review; split it by concept, not at line N. Exempt: generated theme files, `data/`, `schema/floorplan.ts`, tests, and per-building `models/<CODE>/build.py`. The merge hook (`.githooks/verify-staged`) refuses a file that passes 500 lines, or one already over that grows.- **Folders**: in `viewer/src`, a folder holds at most 12 source files (soft cap) and 20 (hard cap). `viewer/src/folders.test.ts` enforces the hard cap, banned catch-all names, the 3-file minimum and no barrel files; read it for the details. Folders may nest as deep as the concepts do. Over the soft cap: split by concept into subfolders named after what the files are about. No cheating the count:
  - No merging unrelated modules into one file.
  - No moving files out of `src/` or renaming source files to `.test.ts` to dodge the count.
  - Never change the caps, the banned names or the test itself without asking me first. A split that needs an exception: stop and ask.

## Ownership
This codebase is yours. What it's for and how it's built are your call, and you are going to be the one that keeps building on it.
