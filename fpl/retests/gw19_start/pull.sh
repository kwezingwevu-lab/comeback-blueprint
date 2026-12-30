#!/usr/bin/env bash
# The public feeds these scripts read, into $GW_WORK (default /tmp/gw19_start), which must be outside the repository.
# Nothing signs in to the game. GW is the last gameweek whose deadline has passed: his squad is read from its picks.
set -euo pipefail
GW="${GW:-18}"; ENTRY="${ENTRY:-3546875}"; LEAGUE="${LEAGUE:-46148}"
W="${GW_WORK:-/tmp/gw19_start}"; mkdir -p "$W"; W="$(cd "$W" && pwd -P)"
REPO="$(cd "$(dirname "$0")/../../.." && pwd -P)"
case "$W/" in "$REPO"/*) echo "GW_WORK is inside the repository: $W" >&2; exit 2;; esac
C=https://fantasy.premierleague.com/api; D=https://draft.premierleague.com/api
# get <url> <file>: the file is replaced only by an answer of 200 that is JSON; anything else stays beside it as <file>.part
get() {
  local code; code="$(curl -sS -m 45 -o "$W/$2.part" -w '%{http_code}' "$1")" || code=000
  if [ "$code" = 200 ] && python3 -I -c 'import json,sys; json.load(open(sys.argv[1]))' "$W/$2.part" 2>/dev/null; then
    mv "$W/$2.part" "$W/$2"; echo "ok   $2"
  else echo "FAIL $2 (HTTP $code)" >&2; return 1; fi
}
bad=0
get "$C/bootstrap-static/" bootstrap.json || bad=1
get "$C/fixtures/" fixtures.json || bad=1
get "$C/entry/$ENTRY/history/" history.json || bad=1
get "$C/entry/$ENTRY/transfers/" transfers.json || bad=1
get "$C/entry/$ENTRY/event/1/picks/" picks1.json || bad=1
get "$C/entry/$ENTRY/event/$GW/picks/" picks.json || bad=1
get "$C/element-summary/40/" e40.json || bad=1      # Rogers and Gibbs-White, for ceiling/ only
get "$C/element-summary/480/" e480.json || bad=1
get "$D/bootstrap-static" draft_bootstrap.json || bad=1
get "$D/league/$LEAGUE/details" draft_league.json || bad=1
get "$D/league/$LEAGUE/element-status" draft_status.json || bad=1
if [ "$bad" != 0 ]; then
  echo "Some feeds failed and any older copy was kept. For about an hour after a deadline the game answers 503 (\"being updated\"): wait and run this again." >&2
  exit 1
fi
date -u +"pulled %Y-%m-%dT%H:%M:%SZ, squad from gameweek $GW" | tee "$W/pulled.txt"
