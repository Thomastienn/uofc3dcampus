#!/usr/bin/env bash
# usage: viewer/scripts/dev-up.sh  -> prints URL=http://localhost:<port> and SESSION=<worktree>-<port>
# Starts (or reuses) this worktree's vite, which stops after 15 min (IDLE_MIN) with no page open and no request: run this again, the URL stays the same.
# Borrows node_modules and baked data from the main checkout; bakes only if still missing.
set -euo pipefail

root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
main=$(git -C "$root" worktree list --porcelain | sed -n '1s/^worktree //p')
state=$(git -C "$root" rev-parse --absolute-git-dir)/dev # per-worktree, outside the work tree
mkdir -p "$state"
pidfile=$state/vite.pid log=$state/vite.log

# reuse: pidfile holds "<pid> <port> <session>"
if [[ -f $pidfile ]]; then
  read -r pid port session <"$pidfile"
  if grep -qsz -- "^$port$" "/proc/$pid/cmdline" && curl -s -o /dev/null "http://localhost:$port/"; then
    echo "URL=http://localhost:$port"; echo "SESSION=$session"; exit 0
  fi
  rm -f "$pidfile"
fi

: >"$log"

# borrow git-ignored inputs from the main checkout
link() { [[ -e $root/$1 || ! -e $main/$1 ]] || ln -s "$main/$1" "$root/$1"; }
if [[ $root != "$main" ]]; then
  for f in viewer/node_modules city/web/node_modules data/bin data/marks.json data/floors data/props.json data/doors.json data/party_walls.json data/looks.json data/entrances.json data/shutters.json data/room_facts.json data/bookable_rooms.json data/raster_fit_check data/floor_png data/models data/models.json data/graph; do link "$f"; done
fi
cd "$root/viewer"
[[ -d node_modules ]] || npm ci >>"$log" 2>&1
# shortcut: a partial bake writes through any symlinks above into main's data/; fine while main is fully baked.
missing=0
for f in bin floors props.json floor_png models models.json; do [[ -e ../data/$f ]] || missing=1; done
if ((missing)); then
  { node bake/bake.ts && node bake/ground.ts && node bake/bakeRaster.ts && node bake/models.ts; } >>"$log" 2>&1 || { echo "bake failed, see $log" >&2; exit 1; }
fi

[[ -e ../data/bin/mouths.bin ]] || node bake/ground.ts >>"$log" 2>&1 # missing (a checkout baked before this file existed)
[[ ../data/bin/stands.bin -nt ../data/bin/scenery.bin ]] || node bake/kerbs.ts >>"$log" 2>&1 # missing: as above, or older than its source
[[ ../data/bin/terrain.bin -nt ../data/terrain.json ]] || node bake/terrain.ts >>"$log" 2>&1 # missing (a checkout baked before this file existed) or older than its source
[[ ../data/bin/feet.bin -nt ../data/terrain.json ]] || node bake/feet.ts >>"$log" 2>&1 # as above
[[ -e ../data/shutters.json && ../data/bin/plain.bin -nt ../data/models.json ]] || node bake/plain.ts >>"$log" 2>&1 # as above
[[ -e ../data/bin/under.bin ]] || node bake/under.ts >>"$log" 2>&1 # missing: as above
[[ -e ../data/course_topics.json ]] || node bake/courses.ts >>"$log" 2>&1 # seconds, and never linked: it writes this worktree's data/. Its newest file: missing in a checkout baked before it existed
[[ -e ../data/osm/elements.json ]] || node bake/osm.ts >>"$log" 2>&1 # as above
[[ -e ../data/found/index.json ]] || node bake/findings.ts >>"$log" 2>&1 # as above; run it again after a change in data/findings
# first free port from 5173
port=$((5173 + $(cksum <<<"$root" | cut -d' ' -f1) % 4000)) # plus this worktree's own number: an old URL never shows another worktree's app
while (: >"/dev/tcp/127.0.0.1/$port") 2>/dev/null; do port=$((port + 1)); done
# setsid: own process group, so dev-down kills vite and its children and nothing else
# --bypass-lock: vite refuses a 2nd server per project otherwise (other worktrees, the user's own)
IDLE_MIN=${IDLE_MIN:-15} setsid ./node_modules/.bin/vite --port "$port" --strictPort --bypass-lock >>"$log" 2>&1 </dev/null &
pid=$!
session=$(basename "$root" | tr -c 'A-Za-z0-9_\n-' _)-$port
echo "$pid $port $session" >"$pidfile"

for _ in $(seq 120); do
  curl -s -o /dev/null "http://localhost:$port/" && { echo "URL=http://localhost:$port"; echo "SESSION=$session"; exit 0; }
  kill -0 "$pid" 2>/dev/null || break
  sleep 0.5
done
echo "vite did not answer on $port, see $log" >&2
exit 1
