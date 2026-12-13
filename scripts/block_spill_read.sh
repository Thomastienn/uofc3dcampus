#!/bin/sh
# Claude Code PreToolUse hook for Read: refuses a saved long output (tool-results/*.txt, over 20 kB) read whole; parts of it pass.
# Wired in .claude/settings.json (not in git): {"hooks":{"PreToolUse":[{"matcher":"Read","hooks":[{"type":"command","command":"<repo>/scripts/block_spill_read.sh"}]}]}}
# Self-check: scripts/block_spill_read.sh --test
limit=400
if [ "$1" = --test ]; then
  d=$(mktemp -d); mkdir "$d/tool-results"; big=$d/tool-results/a.txt; head -c 30000 /dev/zero >"$big"; echo hi >"$d/tool-results/b.txt"; cp "$big" "$d/a.txt"
  t() { printf '{"tool_input":%s}' "$2" | "$0" 2>/dev/null; [ $? = "$1" ] || { echo "FAIL: want $1 for $2" >&2; exit 1; }; }
  t 2 "{\"file_path\":\"$big\"}"
  t 2 "{\"file_path\":\"$big\",\"limit\":5000}"
  t 0 "{\"file_path\":\"$big\",\"offset\":10,\"limit\":100}"
  t 0 "{\"file_path\":\"$d/tool-results/b.txt\"}"
  t 0 "{\"file_path\":\"$d/a.txt\"}"
  rm -r "$d"; echo ok; exit 0
fi
IFS='	' read -r n f <<E2
$(jq -r '[(.tool_input.limit // 0), (.tool_input.file_path // "")] | @tsv')
E2
case "$f" in */tool-results/*.txt) ;; *) exit 0 ;; esac
[ -f "$f" ] && [ "$(wc -c <"$f")" -gt 20000 ] || exit 0
[ "$n" -gt 0 ] && [ "$n" -le $limit ] && exit 0
echo "This is a saved long output. Search it with grep, or Read a part with offset and limit (at most $limit lines)." >&2
exit 2
