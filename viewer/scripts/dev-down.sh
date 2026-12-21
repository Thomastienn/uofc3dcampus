#!/usr/bin/env bash
# usage: viewer/scripts/dev-down.sh  -> stops this worktree's vite (from dev-up.sh) and closes its agent-browser session
set -euo pipefail

root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
pidfile=$(git -C "$root" rev-parse --absolute-git-dir)/dev/vite.pid
[[ -f $pidfile ]] || { echo "no vite running for $root"; exit 0; }
read -r pid port session <"$pidfile"

agent-browser --session "$session" close >/dev/null 2>&1 || true
# it may have stopped by itself (idle), and its pid gone to another program
grep -qsz -- "^$port$" "/proc/$pid/cmdline" || { rm -f "$pidfile"; echo "vite on $port had already stopped, closed session $session"; exit 0; }
# vite was started under setsid, so its pid is its process group
kill -- "-$pid" 2>/dev/null || true
for _ in $(seq 20); do kill -0 "$pid" 2>/dev/null || break; sleep 0.25; done
kill -0 "$pid" 2>/dev/null && kill -9 -- "-$pid" 2>/dev/null || true
rm -f "$pidfile"
echo "stopped vite on $port, closed session $session"
