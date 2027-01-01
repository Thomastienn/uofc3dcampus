#!/usr/bin/env bash
# usage: [HEADED=1] [ANGLE=gl-egl] [READY_MS=150000] viewer/scripts/shot.sh <url-suffix> <out.jpg> [<url-suffix> <out.jpg>...]  e.g. shot.sh '?dev&quality=low' a.jpg
#        viewer/scripts/shot.sh --cases <out-dir> [<name>...]  the views of visual-cases.txt
# Screenshots 1280x800 CSS px saved as 1000x625 JPEG; a suffix with phone=1 is drawn 390x844 (the phone layout). Prints the GPU and the output path; several pairs print only <first>-montage.jpg, the one to read.
# Suffixes that differ only in #cam share one page load: put them next to each other.
set -euo pipefail
here=$(dirname "$0")

if [[ ${1:-} == --cases && $# -ge 2 ]]; then
  dir=$2; shift 2; mkdir -p "$dir"
  pairs=()
  while read -r name suffix _; do
    [[ -z $name || $name == \#* ]] && continue
    (($# == 0)) || [[ " $* " == *" $name "* ]] || continue
    pairs+=("$suffix" "$dir/$name.jpg")
  done <"$here/visual-cases.txt"
  set -- "${pairs[@]}"
fi
(($# >= 2 && $# % 2 == 0)) || { sed -n 2,3p "$0" >&2; exit 2; }

up=$("$here/dev-up.sh") && eval "$up" # sets URL and SESSION
# Real GPU without a window: vulkan is the NVIDIA card, ANGLE=gl-egl the Intel one that desktop browsers use.
# Read only when the session's browser launches, so each choice has its own session.
angle=${ANGLE:-vulkan}
# At most 2 of these browsers at once on this machine: each takes 1-2 GB, and on a full machine pages time out. The lock goes with
# this script; the browser's daemon must not inherit it.
for ((n = 0; ; n++)); do
  for slot in 1 2; do exec 9>"${XDG_RUNTIME_DIR:-/tmp}/campusfinder-shot.$slot"; flock -n 9 && break 2; done
  ((n)) || echo "shot.sh: waiting for one of 2 browser slots" >&2
  sleep 1
done
unlocked() { "$@" 9>&-; }
# one session per slot: two runs of one worktree in the same browser overwrite each other's page, and save it under the wrong name
ab=(unlocked agent-browser --session "$SESSION-$angle-$slot${HEADED:+-headed}")
[[ ${HEADED:-} == 1 ]] && ab+=(--headed)
ab+=(--args "--ignore-gpu-blocklist,--use-angle=$angle,--disable-backgrounding-occluded-windows,--disable-renderer-backgrounding")
trap '"${ab[@]}" close >/dev/null 2>&1 || true' EXIT

labels=() outs=() page= cases=${pairs+1}
while (($#)); do
  base=${1%%#*}
  if [[ $base == "$page" && $1 == *'#cam='* && $base != *explore* ]]; then
    # same page, new view: the app clears the ready flag on hashchange (camera/link.ts) and sets it once the view is drawn
    "${ab[@]}" eval "new Promise((r) => { const h = '#${1#*#}'; if (location.hash === h) return r(0); addEventListener('hashchange', () => r(1), { once: true }); location.hash = h; })" >/dev/null
  else
    [[ $base == *phone=1* ]] && view=(390 844 1) || view=(1280 800 0.78125) # 0.78125 = 1000/1280: the JPEG comes out 1000 px wide
    "${ab[@]}" set viewport "${view[@]}" >/dev/null
    "${ab[@]}" open "$URL/$1" >/dev/null
  fi
  # ready flag (data-ready on <html>, main.ts)
  "${ab[@]}" wait --fn "document.documentElement.dataset.ready" --timeout "${READY_MS:-150000}" >/dev/null ||
    { echo "shot.sh: $1 not ready after ${READY_MS:-150000} ms" >&2; exit 1; }
  # the flag says nothing of the floor Explore 3D starts on: its Teleport button is busy until that floor shows
  [[ $1 != *explore* ]] || "${ab[@]}" wait --fn "(() => { const nav = document.querySelector('.explore-nav'); return nav && !nav.querySelector('[aria-busy=true]'); })()" --timeout "${READY_MS:-150000}" >/dev/null ||
    { echo "shot.sh: no floor in $1 after ${READY_MS:-150000} ms" >&2; exit 1; }
  [[ -n $page ]] || echo "gpu: $("${ab[@]}" eval "(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); })()")"
  page=$base
  out=$(realpath -m "$2") # the daemon may not share our cwd
  "${ab[@]}" screenshot --screenshot-format jpeg --screenshot-quality 80 "$out" >/dev/null
  [[ -n $cases ]] && labels+=("$(basename "$out" .jpg)") || labels+=("$1")
  outs+=("$out")
  shift 2
done

if ((${#outs[@]} > 1)); then
  m=${outs[0]%.*}-montage.jpg
  args=()
  for i in "${!outs[@]}"; do args+=(-label "${labels[$i]//%/%%}" "${outs[$i]}"); done
  "$here/montage.sh" -pointsize 13 "${args[@]}" "$m"
  echo "$m"
else
  echo "${outs[0]}"
fi
