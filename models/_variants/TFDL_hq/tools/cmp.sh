#!/bin/sh
# usage: tools/cmp.sh name  -> renders/cmp_name.jpg (render | photo, same height)
cd "$(dirname "$0")/.."
r=renders/$1.png
h=$(identify -format %h "$r")
magick "$r" \( ../../TFDL/refs/$1.jpg -resize x$h \) +append -quality 85 renders/cmp_$1.jpg
