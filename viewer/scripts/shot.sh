#!/usr/bin/env bash
# usage: [HEADED=1] [READY_MS=150000] viewer/scripts/shot.sh <url-suffix> <out.jpg> [<url-suffix> <out.jpg>...]  e.g. shot.sh '?dev&quality=low' a.jpg
# Screenshots 1280x800 CSS px saved as 1000x625 JPEG; with several pairs also writes <first>-montage.jpg. Prints output paths.
set -euo pipefail
(($# >= 2 && $# % 2 == 0)) || { sed -n 2p "$0" >&2; exit 2; }

up=$("$(dirname "$0")/dev-up.sh") && eval "$up" # sets URL and SESSION
ab=(agent-browser --session "$SESSION")
# GPU flags: headless falls back to SwiftShader (~1.6 s/frame); only read when the session's browser launches
[[ ${HEADED:-} == 1 ]] && ab+=(--headed --args "--ignore-gpu-blocklist,--disable-backgrounding-occluded-windows,--disable-renderer-backgrounding")
"${ab[@]}" set viewport 1280 800 0.78125 >/dev/null # 0.78125 = 1000/1280: the JPEG comes out 1000 px wide

labels=() outs=()
while (($#)); do
  "${ab[@]}" open "$URL/$1" >/dev/null
  # ready flag (data-ready on <html>, main.ts); headless software GL takes ~35-65 s
  "${ab[@]}" wait --fn "document.documentElement.dataset.ready" --timeout "${READY_MS:-150000}" >/dev/null ||
    { echo "shot.sh: $1 not ready after ${READY_MS:-150000} ms" >&2; exit 1; }
  out=$(realpath -m "$2") # the daemon may not share our cwd
  "${ab[@]}" screenshot --screenshot-format jpeg --screenshot-quality 80 "$out" >/dev/null
  echo "$out"
  labels+=("$1") outs+=("$out")
  shift 2
done

if ((${#outs[@]} > 1)); then
  m=${outs[0]%.*}-montage.jpg
  args=()
  for i in "${!outs[@]}"; do args+=(-label "${labels[$i]//%/%%}" "${outs[$i]}"); done
  # explicit font: magick's default font lookup fails here and aborts the script
  magick montage -font "$(fc-match -f '%{file}' sans)" "${args[@]}" -tile 2x -geometry 800x+4+4 -pointsize 20 -quality 80 "$m"
  echo "$m"
fi
