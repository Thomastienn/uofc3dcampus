#!/bin/sh
# usage: ./cmp.sh -> renders/cmp_<ref>.jpg (render | photo, same height), cmp_v3_vs_hq_ref1.jpg, overview_se.jpg
cd "$(dirname "$0")"
for n in ref1_daderot ref2_quad ref3_jgcab; do
  r=renders/$n.png; h=$(magick identify -format %h "$r")
  magick "$r" \( ../../TFDL/refs/$n.jpg -resize x$h \) +append -quality 85 renders/cmp_$n.jpg
done
magick renders/ref1_daderot.png ../TFDL_hq/renders/ref1_daderot.png +append -quality 85 renders/cmp_v3_vs_hq_ref1.jpg
magick renders/overview_se.png -quality 85 renders/overview_se.jpg
