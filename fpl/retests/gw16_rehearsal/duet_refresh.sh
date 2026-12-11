#!/usr/bin/env bash
# duet_refresh.sh — one FPL Mission Control refresh on a Claude Duet cloud computer, start to verdict.
#
#   bash duet_refresh.sh <checkout of comeback-blueprint> <out dir> [--no-wait]
#
# It runs, in order: preflight (tools, packages, both game hosts), the waiver guard, the repository's own
# full chain (pipeline/fullchain.sh), Part M, an independent reconciliation of the built block against the
# raw feeds (xcheck.cjs, beside this file), and the repository's own gate (qa/run.sh, read by gate_read.cjs,
# beside this file). It installs nothing, commits nothing, pushes nothing and publishes nothing: it leaves a
# verdict (verdict.json in the out dir) that the session acts on.
#
# The verdict is LOCAL PASS only when every chain stage exited 0, the chain printed CHAINDONE, the
# reconciliation passed, and the only red gate steps are browser suites on a computer that has no test browser
# (Claude Duet switches its download off). Those suites are then read from the repository's GitHub check on
# the pushed commit; a refresh is publishable only when that check is green too. On a computer that has the
# browsers (the Claude Code sandbox, /opt/pw-browsers) every step runs and a red browser suite is a real red.
#
# Proved on 11 Dec 2026 as far as the reconciliation (see ../HANDOVER_DUET_GW16_REHEARSAL_11DEC.md); the gate
# stage of this script was started and stopped when the work moved, so its last lines have run only against
# the shake-out gate's log.
#
# Exit codes: 0 local pass · 10 preflight · 11 a game host refused · 12 waivers not processed ·
#             13 chain · 14 reconciliation · 15 gate (a non-browser step is red) · 16 stale data
set -uo pipefail

REPO="${1:?checkout dir}"; OUT="${2:?out dir}"; WAIT=1; [ "${3:-}" = "--no-wait" ] && WAIT=0
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FPL="$REPO/fpl"
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"
WAIVER_WAIT_MIN="${WAIVER_WAIT_MIN:-45}"      # how long to keep asking the game whether the waiver run has settled
PULL_TRIES="${PULL_TRIES:-3}"                 # a pull that misses a feed is tried again, whole, this many times
mkdir -p "$OUT"
LOG="$OUT/run.log"; : > "$LOG"
say() { echo "$(date -u +%H:%M:%SZ) $*" | tee -a "$LOG"; }
verdict() {  # verdict <code> <word> <why>
  node -e '
    const fs=require("fs");const [out,code,word,why,head]=process.argv.slice(1);
    let extra={};try{extra=JSON.parse(fs.readFileSync(out+"/facts.json","utf8"))}catch(e){}
    fs.writeFileSync(out+"/verdict.json",JSON.stringify(Object.assign({at:new Date().toISOString(),code:Number(code),verdict:word,why,head},extra),null,1));
  ' "$OUT" "$1" "$2" "$3" "$(git -C "$REPO" rev-parse HEAD 2>/dev/null)"
  say "VERDICT $2 (exit $1): $3"
  exit "$1"
}
fact() { node -e 'const fs=require("fs");const f=process.argv[1]+"/facts.json";let o={};try{o=JSON.parse(fs.readFileSync(f,"utf8"))}catch(e){};o[process.argv[2]]=process.argv[3];fs.writeFileSync(f,JSON.stringify(o,null,1))' "$OUT" "$1" "$2"; }
rm -f "$OUT/facts.json" "$OUT/verdict.json"

# ------------------------------------------------------------------ P0 preflight
say "P0 preflight"
[ -d "$FPL/pipeline" ] && [ -f "$FPL/pipeline/fullchain.sh" ] && [ -f "$FPL/qa/run.sh" ] || verdict 10 "PREFLIGHT" "$FPL is not the FPL Mission Control tree (pipeline/fullchain.sh or qa/run.sh missing)"
NODEV="$(node -v 2>/dev/null || true)"; case "$NODEV" in v22.*|v2[3-9].*) ;; *) verdict 10 "PREFLIGHT" "node 22 or newer is needed, found '${NODEV:-none}'" ;; esac
[ -d "$FPL/node_modules/esbuild" ] && [ -d "$FPL/node_modules/react" ] && [ -d "$FPL/node_modules/recharts" ] || verdict 10 "PREFLIGHT" "the project's npm packages are not installed (npm ci in fpl/); installing them needs the manager's yes"
PYV="$(python3 -c 'import scipy,numpy,sys;print(sys.version.split()[0],scipy.__version__,numpy.__version__)' 2>/dev/null || true)"
WANT_S="$(sed -n 's/^scipy==//p' "$FPL/pipeline/requirements.txt")"; WANT_N="$(sed -n 's/^numpy==//p' "$FPL/pipeline/requirements.txt")"
[ -n "$PYV" ] || verdict 10 "PREFLIGHT" "python3 cannot import scipy and numpy (pipeline/requirements.txt); installing them needs the manager's yes"
set -- $PYV; [ "$2" = "$WANT_S" ] && [ "$3" = "$WANT_N" ] || verdict 10 "PREFLIGHT" "the solver is pinned to scipy $WANT_S and numpy $WANT_N; python3 here has scipy $2 and numpy $3"
fact node "$NODEV"; fact python "$PYV"
[ "$(git -C "$REPO" rev-parse --is-shallow-repository 2>/dev/null)" = "false" ] || verdict 10 "PREFLIGHT" "the checkout is shallow; the calibration records are re-read from git history (E-234)"
[ -z "$(git -C "$REPO" status --porcelain -- fpl ':!fpl/node_modules' 2>/dev/null | grep -v '^?? fpl/node_modules' | head -1)" ] || verdict 10 "PREFLIGHT" "fpl/ has uncommitted changes before the run; a refresh starts from a clean tree (git status)"
fact base_commit "$(git -C "$REPO" rev-parse HEAD)"

probe() {  # probe <name> <url> <file>
  local code; code="$(curl -sS --max-time 60 --retry 2 --retry-delay 5 -A "$UA" -o "$3" -w '%{http_code}' "$2" 2>"$3.err")" || true
  if [ "$code" = "200" ] && node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$3" 2>/dev/null; then say "   $1 answered (HTTP 200, JSON)"; return 0; fi
  say "   $1 did not answer with JSON (HTTP ${code:-000}): $(head -c 160 "$3.err" 2>/dev/null | tr '\n' ' ')"; return 1
}
probe "Classic bootstrap" "https://fantasy.premierleague.com/api/bootstrap-static/" "$OUT/probe_boot.json" || verdict 11 "HOST REFUSED" "fantasy.premierleague.com did not answer with JSON from this computer; nothing was fetched or built"
probe "Draft game" "https://draft.premierleague.com/api/game" "$OUT/probe_dgame.json" || verdict 11 "HOST REFUSED" "draft.premierleague.com did not answer with JSON from this computer; nothing was fetched or built"
probe "Draft bootstrap" "https://draft.premierleague.com/api/bootstrap-static" "$OUT/probe_dboot.json" || verdict 11 "HOST REFUSED" "draft.premierleague.com bootstrap did not answer with JSON; nothing was fetched or built"
# The second-view feed (Solio Analytics) is not probed here: the chain's own SOLIO stage asks once and says what it got.
# On 11 Dec 2026 this computer's network settings did not allow that host, so the stage kept the last copy and marked it stale.

# ------------------------------------------------------------------ P1 the waiver guard (the same question pipeline/pull.sh asks, asked first so the wait happens here)
waiver_state() {
  curl -sS --max-time 40 -A "$UA" -o "$OUT/probe_dgame.json" "https://draft.premierleague.com/api/game" 2>/dev/null || return 2
  node -e '
    const fs=require("fs");let g,b;try{g=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));b=JSON.parse(fs.readFileSync(process.argv[2],"utf8"))}catch(e){console.log("unknown: a feed did not parse");process.exit(2)}
    const nx=Number(g.next_event);const row=(b.events&&b.events.data||[]).filter(e=>Number(e.id)===nx)[0];
    const t=row&&row.waivers_time?Date.parse(row.waivers_time):NaN;const late=Math.floor((Date.now()-t)/60000);
    const base="GW"+nx+" waivers "+(row?row.waivers_time:"?")+", deadline "+(row?row.deadline_time:"?")+", game says processed="+g.waivers_processed+" status="+g.processing_status;
    if(!isFinite(t)){console.log("unknown: "+base);process.exit(2)}
    if(late<0){console.log("before: "+base+" ("+(-late)+" min to the run)");process.exit(3)}
    if(g.waivers_processed===true){console.log("settled: "+base+" ("+late+" min after the run)");process.exit(0)}
    console.log("running: "+base+" ("+late+" min after the run was due)");process.exit(4)
  ' "$OUT/probe_dgame.json" "$OUT/probe_dboot.json"
}
say "P1 waiver guard"
T0=$(date +%s)
while :; do
  WS="$(waiver_state)"; WRC=$?
  say "   $WS"
  [ "$WRC" -eq 0 ] && break
  if [ "$WRC" -eq 3 ]; then fact waivers "$WS"; say "   the waiver run for the next gameweek has not happened yet: this is a pre-waiver build, and the Draft sheet is a claims sheet"; break; fi
  [ "$WAIT" -eq 1 ] || verdict 12 "WAIVERS" "the Draft waiver run has not settled ($WS); nothing was built"
  [ $(( $(date +%s) - T0 )) -lt $(( WAIVER_WAIT_MIN * 60 )) ] || verdict 12 "WAIVERS" "the Draft waiver run had not settled after $WAIVER_WAIT_MIN minutes ($WS); nothing was built"
  sleep 60
done
fact waivers "$WS"

# ------------------------------------------------------------------ C the repository's own chain
say "C  full chain (pipeline/fullchain.sh)"
git -C "$REPO" show HEAD:fpl/data/mc_data.json > "$OUT/prev_mc.json" || verdict 13 "CHAIN" "cannot read the committed data block for the since-last-build delta"
TRY=0; CRC=1
while [ "$TRY" -lt "$PULL_TRIES" ]; do
  TRY=$((TRY+1))
  bash "$FPL/pipeline/fullchain.sh" "$FPL" "$OUT/prev_mc.json" > "$OUT/chain.log" 2>&1; CRC=$?
  if grep -q '^CHAINDONE$' "$OUT/chain.log"; then break; fi
  PULLRC="$(sed -n 's/^PULL \([0-9]*\) .*/\1/p' "$OUT/chain.log" | head -1)"
  say "   chain try $TRY stopped (exit $CRC, pull exit ${PULLRC:-?}): $(tail -1 "$OUT/chain.log" | cut -c1-200)"
  if [ "${PULLRC:-0}" = "4" ]; then verdict 12 "WAIVERS" "the pull found the waiver run in progress (pull exit 4); nothing was baked"; fi
  if [ "${PULLRC:-0}" = "1" ] || [ "${PULLRC:-0}" = "3" ] || [ "${PULLRC:-0}" = "2" ]; then git -C "$REPO" checkout -q -- fpl 2>/dev/null; sleep 20; continue; fi
  break
done
cat "$OUT/chain.log" >> "$LOG"
grep -q '^CHAINDONE$' "$OUT/chain.log" || { git -C "$REPO" checkout -q -- fpl 2>/dev/null; verdict 13 "CHAIN" "the chain did not reach CHAINDONE (exit $CRC); the tree was put back to HEAD. Last line: $(grep -v '^ ' "$OUT/chain.log" | tail -1 | cut -c1-200)"; }
BADST="$(grep -E '^[A-Z_]+ [0-9]+ [0-9:]+$' "$OUT/chain.log" | awk '$2!="0"{print $1"="$2}' | tr '\n' ' ')"
[ -z "$BADST" ] || verdict 13 "CHAIN" "the chain reached CHAINDONE but these stages exited non-zero: $BADST(the routine's rule: every stage must exit 0)"
NST="$(grep -cE '^[A-Z_]+ (0|done) ' "$OUT/chain.log")"; fact chain_stages_ok "$NST"
say "   chain: $NST stage lines, every one 0, CHAINDONE"
SOLIO_LINE="$(grep '^  SOLIO:' "$OUT/chain.log" | head -1 | cut -c1-300)"; [ -n "$SOLIO_LINE" ] && fact second_view_stage "$SOLIO_LINE"

say "M  Part M (pipeline/partm.cjs)"
( cd "$FPL" && node pipeline/partm.cjs ) > "$OUT/partm.log" 2>&1 || verdict 13 "CHAIN" "pipeline/partm.cjs failed: $(tail -1 "$OUT/partm.log" | cut -c1-200)"

# ------------------------------------------------------------------ F freshness
node -e '
  const fs=require("fs");const d=JSON.parse(fs.readFileSync(process.argv[1]+"/data/mc_data.json","utf8"));
  const age=(Date.now()-Date.parse(d.asOf))/3600000;const nx=d.gw.events.find(e=>e.id===d.gw.next);const toDl=nx?(Date.parse(nx.dl)-Date.now())/3600000:NaN;
  console.log(JSON.stringify({asOf:d.asOf,ageHours:Math.round(age*100)/100,nextGw:d.gw.next,deadline:nx&&nx.dl,hoursToDeadline:Math.round(toDl*100)/100,waiversProcessed:d.draft.waiversProcessed}));
  process.exit(age<=24&&toDl>0?0:1);
' "$FPL" > "$OUT/fresh.json" || verdict 16 "STALE" "the built block is older than 24 hours or its deadline has passed: $(cat "$OUT/fresh.json")"
fact data "$(cat "$OUT/fresh.json")"; say "F  freshness $(cat "$OUT/fresh.json")"

# ------------------------------------------------------------------ X the independent reconciliation
say "X  independent reconciliation against the raw feeds (xcheck.cjs)"
node "$HERE/xcheck.cjs" "$FPL" --json "$OUT/xcheck.json" > "$OUT/xcheck.log" 2>&1; XRC=$?
tail -1 "$OUT/xcheck.log" | tee -a "$LOG"; fact xcheck "$(tail -1 "$OUT/xcheck.log")"
[ "$XRC" -eq 0 ] || { grep -A6 '^FAIL' "$OUT/xcheck.log" | head -40 | tee -a "$LOG"; verdict 14 "RECONCILIATION" "the built block disagrees with the raw feeds: $(grep -c '^FAIL' "$OUT/xcheck.log") group(s) red, see xcheck.log"; }

# ------------------------------------------------------------------ G the repository's own gate
say "G  gate (qa/run.sh)"
EXPECT="$( cd "$FPL" && bash qa/run.sh --dry-run 2>/dev/null | grep -cE '^ *[0-9]+ +(internal|node|bash|python3) ' )"   # the gate's own count of its steps
( cd "$FPL" && bash qa/run.sh ) > "$OUT/gate.log" 2>&1; GRC=$?
node "$HERE/gate_read.cjs" "$OUT/gate.log" "$EXPECT" --json "$OUT/gate.json" > "$OUT/gate_summary.txt"; GV=$?
tee -a "$LOG" < "$OUT/gate_summary.txt"; fact gate "$(head -1 "$OUT/gate_summary.txt")"
[ "$GV" -ne 3 ] || verdict 15 "GATE" "the gate did not run all of its steps (exit $GRC): $(head -1 "$OUT/gate_summary.txt")"
[ "$GV" -eq 0 ] || verdict 15 "GATE" "a check that does run on this computer is red: $(head -1 "$OUT/gate_summary.txt")"

verdict 0 "LOCAL PASS" "chain, reconciliation and every gate step that can run here are green; the browser suites must now be read green on the pushed commit's GitHub check before anything is published"
