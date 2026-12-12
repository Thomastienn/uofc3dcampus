#!/bin/sh
# Blender runs in a flatpak sandbox: pass absolute paths.
# Hard memory cap, no swap, idle disk priority: a run that is too big dies alone instead of stalling the desktop.
CAP=${CAP:-6G}
free=$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo)
[ "$free" -ge 7 ] || { echo "only ${free} GB RAM free, not starting"; exit 1; }
nice -n 15 ionice -c3 flatpak run --filesystem=home org.blender.Blender --background --threads 4 --python-exit-code 1 "$@" &
P=$!
# flatpak moves itself into its own scope, so the cap must be set on that scope
U=app-flatpak-org.blender.Blender-$P.scope
i=0
until systemctl --user set-property --runtime "$U" MemoryMax="$CAP" MemorySwapMax=0 2>/dev/null; do
  i=$((i + 1)); [ $i -lt 50 ] || { echo "no memory cap possible, stopping"; kill $P; exit 1; }; sleep .1
done
G=/sys/fs/cgroup$(systemctl --user show -p ControlGroup --value "$U")
echo "capped $U max=$(cat "$G/memory.max") swap=$(cat "$G/memory.swap.max")"
while kill -0 $P 2>/dev/null; do
  K=$(cat "$G/memory.peak" 2>/dev/null || echo "$K")
  [ -z "$MEMLOG" ] || echo "$(date +%T) $(awk '/^(anon|file|shmem) /{printf "%s=%dMB ", $1, $2/1048576}' "$G/memory.stat" 2>/dev/null)" >> "$MEMLOG"
  sleep 1
done
wait $P; R=$?
echo "peak $((${K:-0} / 1048576)) MB exit $R"; exit $R
