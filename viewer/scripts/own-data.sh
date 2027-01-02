#!/usr/bin/env bash
# usage: viewer/scripts/own-data.sh  -> this worktree's own copies of the baked data; run once, before dev-up.sh or any bake
# dev-up.sh only links what is missing, and a bake or build_graph.py writes through a link into the main checkout, which every worktree reads.
# Run after dev-up.sh it replaces those links. A copy already here stays as it is.
set -euo pipefail

root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
main=$(git -C "$root" worktree list --porcelain | sed -n '1s/^worktree //p')
[[ $root != "$main" ]] || { echo "own-data.sh: this is the main checkout, its data is its own" >&2; exit 1; }

# copied aside first: a run that is stopped leaves no half folder that the next one takes for a whole
tmp=$(mktemp -d -p "$(git -C "$root" rev-parse --absolute-git-dir)")
trap 'rm -rf "$tmp"' EXIT
# all that dev-up.sh links in data/. What the other bakes write (courses, osm, findings) it never links.
for f in bin floors floor_png props.json looks.json doors.json party_walls.json marks.json room_facts.json bookable_rooms.json raster_fit_check models models.json graph; do
  [[ -e $main/data/$f ]] && [[ -L $root/data/$f || ! -e $root/data/$f ]] || continue
  cp -a --reflink=auto "$main/data/$f" "$tmp/"
  [[ ! -L $root/data/$f ]] || unlink "$root/data/$f"
  mv "$tmp/$f" "$root/data/$f"
done
for f in viewer/node_modules city/web/node_modules; do # no bake writes these
  [[ -e $root/$f || ! -e $main/$f ]] || ln -s "$main/$f" "$root/$f"
done

left=$(find "$root/data" -maxdepth 1 -type l)
[[ -z $left ]] || { echo "own-data.sh: still links, add them to the list in this script:" $left >&2; exit 1; }
echo "data/ is this worktree's own"
