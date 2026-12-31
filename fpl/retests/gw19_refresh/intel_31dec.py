# The batch that rewrote pipeline/intel.js for the GW19 block of 31 Dec 2026 (the evening read, after the Draft waiver run). One failed check = nothing written.
# It did four things: (1) put the start-chance table between two markers under a name that carries no date (XI_TABLE, with XI_READ holding the
# gameweek and each page's stamp), so that xi_table.py can regenerate it for any later read; (2) moved the eleven hand-set chances of 29 Dec under
# gameweek 18 as the record of a played gameweek; (3) wrote the evening's hand-set chances (readers_31dec.json beside this file: every player whose
# dated news moved two independent readers off the pages' rule); (4) wrote the Draft claims as they were sent that morning, the signings decided after
# the run, the note and the sources. Kept as the record of that read: its anchors are gone, so it stops at its first check if run again. For a later
# read run pages.py, xi_build.py and xi_table.py, then set the hand-set players, the note and the sources in pipeline/intel.js.
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FPL = os.environ.get('FPL_DIR') or os.path.abspath(os.path.join(HERE, '..', '..'))
path = os.path.join(FPL, 'pipeline', 'intel.js')
s = open(path, encoding='utf-8').read()

def rep(old, new, tag):
    global s
    assert s.count(old) == 1, (tag, s.count(old))
    s = s.replace(old, new)

AS_OF = '2026-12-31T19:42:00Z'            # the end of the read, an ISO instant in UTC
CLAIMS_AT = '31 Dec 2026, 10:21 SAST'    # "31 Dec 2026, HH:MM SAST": when the list was sent
CLAIMS = [['Mukiele|SUN', 'Hill|BOU'], ['Mac Allister|LIV', 'Anthony|BRE'], ['Hinshelwood|BHA', 'Ahoka|SUN'], ['Igor Jesus|NFO', 'Gonzalo|FUL']]
SIGNINGS_AT = '31 Dec 2026, 21:50 SAST'    # when the signings were decided, after the run
SIGNINGS = []
SIGNINGS_WHY = ("Drawn 40,000 times with Murillo out for gameweek 19 on his five yellow cards. Justin for Murillo adds about 1.1 expected points in GW19 and costs about 1.7 in GW20, when Murillo is back at about 90%, so the two gameweeks together lose about 0.6. Nobody is signed. Read again on Fri 1 Jan at 14:00 SAST.")
CLAIMS_WHY = ("Chosen on the chance of beating Saka Potatoes in GW19 and Isak at this game in GW20, drawn with automatic substitutions, which the app's own list does not count: all of it landing lifts GW19 from about 46% to 50% and leaves GW20 at about 69%. Mukiele goes first because losing him costs GW19 most; Hill is a doubt after a head injury. Hinshelwood is the least certain line: it stops paying if he is less likely than not to start. Igor Jesus is a small extra that delays nothing.")
NOTE = ("Read 31 Dec 2026 between 18:50Z and 19:42Z, after the Draft waiver run, for gameweek 19 (deadline Fri 1 Jan 18:30Z, 20:30 SAST). Start chances come from Fantasy Football Pundit and LikelyXI (all clubs, 31 Dec, LikelyXI at 17:43Z) by the rule above the table, and for 169 players from two readers of the day's team news, the second checking the first one's dated facts. Most managers speak on Fri 1 Jan, so these are read again that day. Maresca (MCI) faces the media on Fri 1 Jan at about 11:30 UK, so Donnarumma and Rulli stay even until then. Hincapie (ARS) is behind Calafiori in most elevens of 31 Dec. All four Draft claims sent that morning landed. The re-draft is on Tue 5 Jan at 20:00Z, after the GW20 deadline, so gameweeks 19 and 20 are both played with the present Draft squads.")
SOURCES = ["Team news of 31 Dec, read 31 Dec 18:50Z to 31 Dec 19:45Z by two readers: club sites, BBC Sport, The Standard, Football London, Manchester Evening News, Sports Mole, Fantasy Football Scout, Premier League News Now, BeatFPL, Onside, Draft FC and RotoWire (the start chances set by hand)",
  "Fantasy Football Pundit's predicted elevens, all twenty clubs stamped 31 Dec, and LikelyXI's, 31 Dec 17:43Z (start chances)",
  "Official Fantasy Premier League and FPL Draft feeds, pulled on 31 Dec, after the waiver run, after the Draft waiver run"]

# 1. the head: the rule, the generated table (empty here; xi_table.py fills it), the hand-set chances of 31 Dec
a = s.index('/* Start chances read on 29 Dec 2026'); b = s.index('\nconst INTEL = {')
assert s.count('/* Start chances read on 29 Dec 2026') == 1 and s.count('\nconst INTEL = {') == 1 and a < b
old_head = s[a:b]
m = re.search(r'const HAND_29DEC = \{\n  now: \{\n(.*?)\n  \},\n  later: \(gw\) => \(\{\n', old_head, flags=re.S)
assert m, 'the hand-set chances of 29 Dec were not found'
now18 = m.group(1).split('\n')
assert len(now18) == 11 and all(l.startswith('    "') and l.endswith(' },') for l in now18), [l[:30] for l in now18]
new_head = '''/* Start chances from two predicted line-up pages, all twenty clubs on each: Fantasy Football Pundit and LikelyXI. XI_READ says which gameweek the pages
   speak to and gives each page's own stamp. The table is generated from the saved pages by retests/gw19_refresh/xi_table.py (pages.py and
   retests/gw18_wildcard/xi_build.py before it), never typed; the tables it replaced are in this file's history (read 25 Dec: commit a136657; read
   29 Dec: commit 35a487f). One rule for every row: the coming gameweek is the mean of the two pages (the one page where only one lists him); the four
   gameweeks after it, to gameweek 23, sit halfway between that and the model's own season rate (two gameweeks until 31 Dec; four since, because the
   wildcard fifteen is picked for gameweeks 19 to 23 and its players have to be weighed on one scale over all of them). What this season's results could test is the same halfway with a
   recent-form start rate in the pages' place: it forecast two to four weeks ahead better than the season rate alone. The pages stand in for recent
   form; no past copy of them is on file to test them directly.
   Who is listed: every player the game has not flagged whose pages' mean is 0.05 or more from the model's rate (since 29 Dec; until 25 Dec only the
   two squads, the plan's buys, the rivals' Draft rosters and the leading unowned players, at 0.12 or more). A table that moved some players to the
   pages' scale and left their rivals on the model's would rank them unfairly: the pages top out at 85% to 90% for an outfield player, the model at
   98%. A player the game has flagged keeps the game's figure: he is left out here, and tab marks each row so that the engine lets a later flag stand
   over it (E-314). The players whose own dated news moves them off the rule are set by hand under start,
   below the table. Row: [name and club, Fantasy Football Pundit, LikelyXI, the season rate]. */
/* XI_TABLE_BEGIN: generated by retests/gw19_refresh/xi_table.py from the two saved pages, never typed. */
const XI_READ = { gw: 19, ffp: "31 Dec", lxi: "31 Dec 06:49Z", rows: 0 };
const XI_TABLE = [
];
/* XI_TABLE_END */
const r2 = (x) => Math.round(100 * x + 1e-6) / 100, pc = (x) => Math.round(100 * x) + "%";
const xiStart = (later) => Object.fromEntries(XI_TABLE.map(([k, ffp, lxi, model]) => {
  const pages = [ffp, lxi].filter((x) => x !== null), mean = pages.reduce((a, x) => a + x, 0) / pages.length;
  const said = [ffp !== null ? pc(ffp) + " (Fantasy Football Pundit, " + XI_READ.ffp + ")" : null, lxi !== null ? pc(lxi) + " (LikelyXI, " + XI_READ.lxi + ")" : null].filter(Boolean).join(" and ");
  return [k, { p: Math.max(0.01, r2(later ? (mean + model) / 2 : mean)), tab: true, why: "Predicted line-ups: " + said + "; the model's season rate " + pc(model) + (later ? ". Halfway between the two for a later gameweek." : ". The pages' figure for the coming gameweek.") }];
}));
@@READ@@
'''
READ = json.load(open(os.path.join(HERE, 'readers_31dec.json'), encoding='utf-8'))
js = lambda x: json.dumps(x, ensure_ascii=False)
assert len(READ) == len({r['key'] for r in READ}) and all(0 <= r['p'] <= 1 and 0 <= r['q'] <= 1 and len(r['why']) > 40 for r in READ)
new_head = new_head.replace('@@READ@@', '''/* The start chances set by hand on the evening of 31 Dec (read 18:50Z to 19:45Z, after the waiver run). Two readers worked club by club through that
   day's team news without seeing each other's figures: the second checked the first one's dated facts and gave a figure of its own. A player is here
   when the mean of the two is 0.08 or more from the rule's figure for gameweek 19, or 0.10 or more for the gameweeks after it; where the second
   reader could not stand the first one's facts up, only the second figure counts. Row: [name and club, gameweek 19, gameweeks 20 and 21, the season rate, the news];
   gameweeks 22 and 23 sit halfway between the second figure and the season rate, because news of this kind fades.
   A chance set by hand outranks the game's flag (avail in src/mc_engine.js), so read these again before any later deadline. */
const READ_31DEC = [
''' + ',\n'.join('  [%s, %.2f, %.2f, %.2f, %s]' % (js(r['key']), max(.01, r['p']), max(.01, r['q']), r['model'], js(r['why'])) for r in READ) + '''
];
const readStart = (gw) => Object.fromEntries(READ_31DEC.map(([k, now, after, model, why]) => [k, gw === 19 ? { p: now, why }
  : gw <= 21 ? { p: after, why: "Set by hand for gameweeks 20 and 21 on the read of 31 Dec; the news is under gameweek 19." }
  : { p: Math.max(0.01, r2((after + model) / 2)), why: "Halfway between the figure set by hand for gameweeks 20 and 21 (" + pc(after) + ", read 31 Dec) and the model's season rate (" + pc(model) + ")." }]));''')
assert '@@READ@@' not in new_head
s = s[:a] + new_head.rstrip('\n') + '\n' + s[b:]

# 2. the instant of the read
rep('  asOf: "2026-12-29T06:22:00Z",', '  asOf: "' + AS_OF + '",', 'asOf')

# 3. gameweek 18 becomes a record; gameweeks 19 to 23 read the new table
c = s.index('    /* Read 29 Dec 2026 between 04:45Z and 05:30Z, on the day of the gameweek 18 deadline (18:00Z)')
old_start = '    18: Object.assign(xiStart(false), HAND_29DEC.now),\n    19: Object.assign(xiStart(true), HAND_29DEC.later(19)),\n    20: Object.assign(xiStart(true), HAND_29DEC.later(20)),\n  },\n'
d = s.index(old_start)
assert s.count(old_start) == 1 and c < d and d - c < 600, (c, d)
s = s[:c] + '''    /* Read 29 Dec 2026 between 04:45Z and 05:30Z, on the day of the gameweek 18 deadline (18:00Z), after the six Tuesday clubs' press conferences and
       before the fourteen Wednesday clubs'. The line-up table of 28 Dec these eleven sat on is in this file's history (commit 35a487f); kept here,
       as the record of a played gameweek, are the players whose own dated news moved them off it. */
    18: {
''' + '\n'.join('  ' + l for l in now18) + '''
    },
    /* Read 31 Dec 2026 between 17:43Z and 19:45Z, the evening before the deadline (Fri 1 Jan 18:30Z) and before most of the round's press conferences.
       The table above for every listed player, then the players of READ_31DEC. */
    19: Object.assign(xiStart(false), readStart(19)),
    20: Object.assign(xiStart(true), readStart(20)),
    21: Object.assign(xiStart(true), readStart(21)),
    22: Object.assign(xiStart(true), readStart(22)),
    23: Object.assign(xiStart(true), readStart(23)),
  },
''' + s[d + len(old_start):]
assert 'HAND_29DEC' not in s and 'XI_28DEC' not in s

# 4. the Draft claims list decided by hand for gameweek 19
assert all(isinstance(q, list) and len(q) == 2 for q in CLAIMS) and 20 < len(CLAIMS_WHY) < 600 and '"' not in CLAIMS_WHY, len(CLAIMS_WHY)
assert re.fullmatch(r'\d{1,2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2} SAST', CLAIMS_AT)
rep('    },\n  },\n  notes: [\n', '    },\n    19: {\n      at: "' + CLAIMS_AT + '",\n      list: [' + ', '.join('["%s", "%s"]' % (i, o) for i, o in CLAIMS) + '],\n      why: "' + CLAIMS_WHY + '",\n    },\n  },\n  notes: [\n', 'claims')

# 5. the signings decided by hand after the run (E-315)
assert all(isinstance(q, list) and len(q) == 2 for q in SIGNINGS) and 20 < len(SIGNINGS_WHY) < 600 and '"' not in SIGNINGS_WHY, len(SIGNINGS_WHY)
assert re.fullmatch(r'\d{1,2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2} SAST', SIGNINGS_AT)
rep('  notes: [\n', '''  /* The free agents to sign after a waiver run, decided by hand for one gameweek (E-315): the app's own rule takes this gameweek's points first and
     counts no win chances. The list is lodged as written, an empty one means sign nobody, and the Draft tab prints the date, the reason and the
     rule's own first pick beside it (recordedSignings in src/mc_analysis.js; held by qa/bake.cjs A7). */
  signings: {
    19: {
      at: "''' + SIGNINGS_AT + '''",
      list: [''' + ', '.join('["%s", "%s"]' % (i, o) for i, o in SIGNINGS) + '''],
      why: "''' + SIGNINGS_WHY + '''",
    },
  },
  notes: [
''', 'signings')

# 6. the note and the sources
assert len(NOTE) < 2000 and '"' not in NOTE, len(NOTE)
rep('  notes: [\n    "Read 29 Dec 2026 between 04:45Z and 05:30Z', '  notes: [\n    "' + NOTE + '",\n    "Read 29 Dec 2026 between 04:45Z and 05:30Z', 'notes')
assert all(len(x) <= 400 and '"' not in x for x in SOURCES), [len(x) for x in SOURCES]
rep('  sources: [\n    "Press read, 29 Dec 06:00Z:', '  sources: [\n' + ''.join('    "' + x + '",\n' for x in SOURCES) + '    "Press read, 29 Dec 06:00Z:', 'sources')
open(path, 'w', encoding='utf-8').write(s)
print('written; note', len(NOTE), 'sources', [len(x) for x in SOURCES], 'claims', len(CLAIMS))
