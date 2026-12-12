#!/bin/sh
# Serve this folder and open it in Chrome on the NVIDIA GPU, with a memory cap. Plain Chrome would pick the Intel GPU.
# ./chrome.sh [?query], or a full address (the app's, for Ultra) to open that instead.
cd "$(dirname "$0")" || exit 1
PORT=${PORT:-8123}
case "$1" in
  http*) URL=$1 ;;
  *) URL="http://127.0.0.1:$PORT/$1"; python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 & srv=$!; trap 'kill $srv' EXIT INT TERM ;;
esac
export __NV_PRIME_RENDER_OFFLOAD=1 __EGL_VENDOR_LIBRARY_FILENAMES=/usr/share/glvnd/egl_vendor.d/10_nvidia.json
systemd-run --user --scope -q -p MemoryMax="${CAP:-7G}" -p MemorySwapMax=0 google-chrome --use-angle=gl-egl --ozone-platform=x11 --user-data-dir="${TMPDIR:-/tmp}/city-web-profile" \
  --no-first-run --no-default-browser-check --ignore-gpu-blocklist "$URL" $FLAGS
