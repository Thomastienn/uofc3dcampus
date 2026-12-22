#!/usr/bin/env bash
# usage: scripts/overnight.sh  -> opens Claude on docs/overnight.md, in this night's own worktree and branch (exp/overnight-<date>)
# Permission checks are off in that session. Run it again the same night to reuse the worktree.
set -euo pipefail

main=$(git -C "$(dirname "$0")" worktree list --porcelain | sed -n '1s/^worktree //p')
name=overnight-$(date -d '12 hours ago' +%F) # past midnight still counts as the same night
tree=$main-$name

[[ -d $tree ]] || git -C "$main" worktree add "$tree" -b "exp/$name" main

# own copies of the baked data and packages, so the run cannot change the main checkout's
cd "$main"
for f in $(git check-ignore data/*); do [[ -e $tree/$f ]] || cp -a "$f" "$tree/$f"; done
for d in viewer city/web; do [[ -d $tree/$d/node_modules ]] || (cd "$tree/$d" && npm ci); done

cd "$tree"
exec claude --dangerously-skip-permissions '/goal Follow docs/overnight.md nonstop, building one thing after another. Met only when `date` printed here is past END (2pm, full date in docs/research/overnight/RUN.md) and docs/research/overnight/README.md is committed. Until then, start the next thing right away'
