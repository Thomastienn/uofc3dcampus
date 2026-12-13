#!/usr/bin/env bash
# usage: viewer/scripts/montage.sh <in.jpg>... <out.jpg>   pictures side by side, labelled by file name, to read once instead of one by one
# Takes any `magick montage` arguments too (later ones win, e.g. -tile 3x). Names a font: magick's default lookup fails on this machine.
set -euo pipefail
(($# >= 2)) || { sed -n 2p "$0" >&2; exit 2; }
exec magick montage -font "$(fc-match -f '%{file}' sans)" -label '%f' -tile 2x -geometry 800x+4+4 -pointsize 20 -quality 80 "$@"
