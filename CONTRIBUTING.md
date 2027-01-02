# Contributing

Every pull request that changes what the app does or how it looks comes with a report: one HTML page that shows each change, why it was made and what it costs. The reviewer should understand the PR from the report, before reading any code.

See [`docs/pr/example/index.html`](docs/pr/example/index.html) for a finished one. GitHub shows HTML as source, so check out the branch and open the file in a browser.

PRs that only touch docs, tests or tooling need no report. Give the reason and the tradeoff in the PR description instead.

## Make the report

1. Copy `docs/pr/example/index.html` (not its pictures) to `docs/pr/<branch>/index.html`, with `/` in the branch name written as `-`.
2. Replace every fact in it. Keep the order: what the problem was, the overall tradeoff, the list of changes, one section per change, numbers, checks.
3. Commit the page and its pictures with the PR. Keep it to plain HTML and CSS: no scripts, and nothing loaded from the web.

## What each change needs

Mark each change **Added**, **Removed** or **Changed**, and name it by what the user notices, not by the file. Then give:

- **Before and after**: two pictures of the same view. If a picture cannot show the change, use the output or the test that failed before and passes now.
- **Why**: the problem it solves and how you know it is a problem (bug report, measurement, source).
- **Tradeoff**: what gets worse, what it costs, or which other option you turned down. If you find none, say what you looked at.
- **Performance**: what this change alone costs or saves, measured on the commit before it and on the commit after it, in a view that shows it. Write the numbers before and after, the machine and the view. Write "no difference measured" when it is smaller than the noise between two runs of the same code. If you did not measure it, say so and why.
- **Where**: the main files.

Put the **overall tradeoff** at the top of the page, above the list of changes: what gets better, what it costs in speed and in download for the whole PR, and the worst case.

Finish with what you checked, what you did **not** check, the risk, and how to undo it.

## Before and after pictures

Take both pictures with the same link. Pin the time, date, weather and camera, or they will differ for other reasons. [`docs/agent-testing.md`](docs/agent-testing.md) lists the link options and what `shot.sh` needs.

```sh
# from the root of your branch
view='?shot&quality=high&off=labels,trees&time=13:00&date=07-15&weather=20#cam=75,-212,45,12,315'
out=$PWD/docs/pr/my-branch
before=$PWD/../campusfinder-before

git fetch origin
git worktree add --detach "$before" "$(git merge-base origin/main HEAD)"
cp viewer/scripts/{shot,montage}.sh "$before/viewer/scripts/" # same camera script on both sides
mkdir -p "$out"

"$before/viewer/scripts/shot.sh" "$view" "$out/roof-before.jpg"
viewer/scripts/shot.sh "$view" "$out/roof-after.jpg"

# when you are done
"$before/viewer/scripts/dev-down.sh"
viewer/scripts/dev-down.sh
git worktree remove --force "$before" # --force: it holds generated files
```

Both runs must print the same `gpu:` line. Look at both pictures before you commit them. If the change is hard to spot, move the camera closer.

**If the PR changes `models/` or baked data**, do this first. A new worktree borrows its baked data from your first checkout, so both pictures would show the same thing. Give the "before" worktree its own data (about a minute):

```sh
"$before/viewer/scripts/dev-up.sh"
find "$before/data" -maxdepth 1 -type l ! -name graph -delete # removes the links, not the data
(cd "$before/viewer" && npm run bake && npm run models)
```

If your branch is a linked worktree too, do the same there. If it is your first checkout, run only `npm run bake && npm run models` in `viewer/`. If the PR changes the route graph, also remove the `data/graph` link and run `python3 scripts/build_graph.py`.

## Graphs

Add one when the change is about a number: speed, size, count, accuracy. Measure before and after the same way on the same machine, and write down how. The example has a bar chart made of plain CSS (set `--n` and `--max`) and a table for small differences. Start bars at zero.

## Open the PR

1. Run the checks in `viewer/`: `npm run verify`. For Python changes: `python3 -m pytest tests`.
2. Push the branch and open the PR. The description template asks for a short summary, the most telling picture pair and the path of the report.
