#!/bin/sh
# Run a heavy command with a hard memory cap, no swap and idle disk priority: too big dies alone instead of stalling the desktop.
CAP=${CAP:-6G}
free=$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo)
[ "$free" -ge "${NEED:-6}" ] || { echo "only ${free} GB RAM free, not starting"; exit 1; }
exec systemd-run --user --scope -q -p MemoryMax="$CAP" -p MemorySwapMax=0 nice -n 15 ionice -c3 "$@"
