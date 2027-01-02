#!/usr/bin/env bash
# ci_read.sh <owner/repo> <sha> [wait minutes] — read the fpl-gate check on one commit to its end and print every step.
# Exit 0 green · 1 red · 2 no check found on the commit · 3 still running when the wait ran out.
set -uo pipefail
REPO="${1:?owner/repo}"; SHA="${2:?sha}"; WAITM="${3:-60}"; T0=$(date +%s)
while :; do
  ROW="$(gh api "repos/$REPO/commits/$SHA/check-runs?per_page=100" --jq '.check_runs[] | select(.app.slug=="github-actions" and .name=="gate") | [.id,.status,(.conclusion//""),.details_url] | @tsv' 2>/dev/null | head -1)"
  if [ -z "$ROW" ]; then
    if [ $(( $(date +%s) - T0 )) -gt 300 ]; then echo "no fpl-gate check appeared on $SHA within five minutes"; exit 2; fi
    sleep 20; continue
  fi
  ID="$(printf '%s' "$ROW" | cut -f1)"; ST="$(printf '%s' "$ROW" | cut -f2)"; CON="$(printf '%s' "$ROW" | cut -f3)"
  if [ "$ST" = "completed" ]; then break; fi
  if [ $(( $(date +%s) - T0 )) -gt $(( WAITM * 60 )) ]; then echo "check $ID still $ST after $WAITM minutes"; exit 3; fi
  sleep 45
done
echo "check $ID on $SHA: $ST, $CON"
gh api "repos/$REPO/actions/jobs/$ID" --jq '.steps[] | [.number,.conclusion,.name] | @tsv' 2>/dev/null | awk -F'\t' '$1<98{print}'
[ "$CON" = "success" ] && exit 0 || exit 1
