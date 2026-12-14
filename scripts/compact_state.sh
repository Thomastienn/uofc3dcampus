#!/bin/sh
# What a compaction summary tends to lose. `.claude/settings.json` runs it twice:
#   PreCompact (arg `pre`): stdout is added to the instructions for the summary.
#   SessionStart after a compaction: stdout goes into the new context.
# Offline on purpose (no gh): it runs on every compaction.
if [ "${1:-}" = pre ]; then
  cat <<'E'
Keep word for word: the user's objective for this session, every "hold" or "experiment" they said, and each correction they gave.
Keep: the issue number, the branch and worktree in use, what is merged and what is left to do.
E
  exit 0
fi
echo "State after compaction, read from git:"
git worktree list 2>/dev/null
EXP=$(git for-each-ref --format='%(refname:short)' 'refs/heads/exp/*' 2>/dev/null | tr '\n' ' ')
[ -z "$EXP" ] || echo "Experiments, merged only on the user's word: $EXP"
echo "Objective not clear from the summary: read the transcript it names before you act."
