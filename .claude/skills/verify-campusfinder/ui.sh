#!/usr/bin/env bash
# usage: ui.sh doctor                    read-only: is this worktree's app worth driving?
#        ui.sh open '<url-suffix>'       load the app with a pinned clock, weather and verylow quality, default preferences; waits for ready (PHONE=1: 390x844)
#        ui.sh click <role> '<name>'     real click on an accessible name (exact), once nothing covers it
#        ui.sh fill '<label>' '<text>'   type into a labelled field
#        ui.sh see '<text>'              wait until the controls show the text (25 s), exit 1 if they never do
#        ui.sh gone '<text>'             wait until they no longer do
#        ui.sh tree                      the controls as an accessibility tree, without the map's tags
#        ui.sh proof <name>              tree + picture + URL into the evidence folder, prints the paths
#        ui.sh ab <args>...              any other agent-browser command, on the same session
# Needs a server from viewer/scripts/dev-up.sh; stop with viewer/scripts/dev-down.sh, which leaves the evidence.
set -euo pipefail

root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
main=$(git -C "$root" worktree list --porcelain | sed -n '1s/^worktree //p')
pidfile=$(git -C "$root" rev-parse --absolute-git-dir)/dev/vite.pid
evidence=$main/local/verify/$(basename "$root") # git-ignored, and in the main checkout: outlives the worktree
[[ -f $pidfile ]] || { echo "ui.sh: no server for $root, run viewer/scripts/dev-up.sh" >&2; exit 1; }
read -r pid port session <"$pidfile"
# the same for every call: one without it restarts the browser on a blank page (docs/agent-testing.md)
export AGENT_BROWSER_ARGS=--ignore-gpu-blocklist,--use-angle=vulkan
export AGENT_BROWSER_IDLE_TIMEOUT_MS=1200000 # a forgotten browser closes after 20 min, not an hour
ab() { agent-browser --session "$session" "$@"; }
q() { node -p 'JSON.stringify(process.argv[1])' -- "$1"; } # shell text as a JS string
# true once no control has moved for 0.4 s: cards slide for about 0.3 s after they open, and a click then lands on the neighbour
still="(() => { const k = [...document.querySelectorAll('.overlay button')].map((b) => { const r = b.getBoundingClientRect(); return [r.x | 0, r.y | 0]; }).join(), n = performance.now(); if (window.__uiKey !== k) { window.__uiKey = k; window.__uiAt = n; } return n - window.__uiAt > 400; })()"
shown="document.querySelector('.overlay').innerText"

cmd=${1:-}; shift || true
case $cmd in
  doctor)
    kill -0 "$pid" 2>/dev/null || { echo "FAIL vite $pid is dead: run viewer/scripts/dev-up.sh"; exit 1; }
    [[ $(readlink "/proc/$pid/cwd") == "$root/viewer" ]] || { echo "FAIL port $port serves $(readlink "/proc/$pid/cwd"), not $root/viewer"; exit 1; }
    curl -sf -o /dev/null "http://localhost:$port/" || { echo "FAIL nothing answers on $port, see $(dirname "$pidfile")/vite.log"; exit 1; }
    echo "ok server http://localhost:$port pid $pid, $(git -C "$root" log -1 --format='%h %s') + $(git -C "$root" status --short | wc -l) uncommitted"
    # listing first: any other command would start a browser
    agent-browser session list | grep -qw -- "$session" || { echo "ok no page open yet: ui.sh open ''"; exit 0; }
    ab eval "(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return 'page ready=' + document.documentElement.dataset.ready + ' ' + location.href + ' gpu=' + g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); })()"
    ab errors ;;
  open)
    sfx=${1:-}; sfx=${sfx#\?}; hash=; [[ $sfx == *'#'* ]] && hash="#${sfx#*#}"; sfx=${sfx%%#*}
    for p in quality=verylow time=13:00 date=07-15 weather=20; do [[ "&$sfx" == *"&${p%%=*}="* ]] || sfx+="${sfx:+&}$p"; done
    if [[ -n ${PHONE:-} ]]; then ab set viewport 390 844; else ab set viewport 1280 800; fi >/dev/null
    ab storage local clear >/dev/null 2>&1 || true # last run's route preferences and switches; no page yet is fine
    ab open "http://localhost:$port/?$sfx$hash" >/dev/null
    ab wait --fn "document.documentElement.dataset.ready" --timeout 150000 >/dev/null
    ab eval "document.documentElement.dataset.ready + ' ' + location.href" ;;
  click)
    ab mouse move 900 560 >/dev/null # off the card: a hover tooltip covers the button next to it
    ab wait --fn "$still" >/dev/null
    for i in $(seq 10); do
      out=$(ab find role "$1" click --name "$2" --exact 2>&1) && { echo "clicked $1 \"$2\""; exit 0; }
      [[ $out == *"is covered by"* ]] || break
      sleep 0.3
    done
    echo "$out" >&2; exit 1 ;;
  fill) ab find label "$1" fill "$2" >/dev/null; echo "filled \"$1\"" ;;
  see) ab wait --fn "$shown.includes($(q "$1"))" >/dev/null && echo "shows \"$1\"" ;;
  gone) ab wait --fn "!$shown.includes($(q "$1"))" >/dev/null && echo "no longer shows \"$1\"" ;;
  tree) ab snapshot -s .overlay | grep -vE '^ *- (status|separator)$' ;;
  proof)
    mkdir -p "$evidence"; f=$evidence/$1
    # until two pictures in a row are the same: the camera still flies and floors still load after the controls are done.
    # A playing preview or a moving scene never is: the last of 12 pictures counts.
    was=
    for i in $(seq 12); do
      ab screenshot "$f.png" >/dev/null; now=$(sha1sum <"$f.png")
      [[ $now == "$was" ]] && break
      was=$now; sleep 0.4
    done
    { ab get url; ab snapshot -s .overlay; } >"$f.aria.txt"
    echo "$f.png"; echo "$f.aria.txt" ;;
  ab) ab "$@" ;;
  *) sed -n 2,11p "$0" >&2; exit 2 ;;
esac
