#!/bin/sh
# Side-by-side render | photo, same height (<= 640 px), JPEG q85.
# usage: models/_tools/cmp.sh renders/ref1.png refs/ref1.jpg renders/cmp_ref1.jpg
# A cmp made from a view-only (non-free) photo goes to renders/view_only/ and is never committed.
set -e
[ $# -eq 3 ] || { echo "usage: $0 render.png photo.jpg out.jpg" >&2; exit 2; }
h=$(magick identify -format %h "$1")
[ "$h" -le 640 ] || h=640
magick \( "$1" -resize x"$h" \) \( "$2" -resize x"$h" \) +append -quality 85 "$3"
