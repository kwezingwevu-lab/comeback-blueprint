# Atomic edit of fpl/pipeline/intel.js for the GW18 read of 29 Dec 2026. One failed assert = nothing written.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FPL = os.environ.get('FPL_DIR') or os.path.abspath(os.path.join(HERE, '..', '..'))        # the fpl/ folder of the repository
WORK = os.environ.get('GW_WORK') or '/tmp/gw_wildcard'                                    # scratch folder: inputs, results, the patched solver
os.makedirs(os.path.join(WORK, 'solve'), exist_ok=True)
import json
path=FPL+'/pipeline/intel.js'
s=open(path,encoding='utf-8').read()
X=json.load(open(os.path.join(WORK,'pages','xi_all.json')))   # built by xi_build.py from the two line-up pages
si=json.load(open(FPL+'/data/solver_in.json')); P={p['id']:p for p in si['players']}
rows=[]
for r in sorted(X,key=lambda r:(r['t'],r['n'])):
    if r['id'] not in P or r.get('status')!='a': continue
    f,l,m=r.get('ffp'),r.get('lxi'),r.get('model')
    pages=[x for x in (f,l) if x is not None]
    if not pages or m is None: continue
    mean=sum(pages)/len(pages)
    if abs(mean-m)<0.05: continue
    rows.append((r['n']+'|'+r['t'],f,l,round(m,2)))
keys=[k for k,_,_,_ in rows]
assert len(keys)==len(set(keys)), 'duplicate key'
assert all('"' not in k and '\\' not in k for k in keys)
def cell(x): return 'null' if x is None else ('%.2f'%x)
lines=[]
for i in range(0,len(rows),4):
    lines.append('  '+', '.join('["%s", %s, %s, %s]'%(k,cell(f),cell(l),cell(m)) for k,f,l,m in rows[i:i+4]))
table=',\n'.join(lines)
N=len(rows)
new_head='''/* Start chances read on 29 Dec 2026 from two predicted line-up pages, all twenty clubs on each: Fantasy Football Pundit (page updated 28 Dec; every
   club's section is stamped 28 Dec) and LikelyXI (28 Dec 17:47Z). The table replaces the one read on 25 Dec, which is in this file's history (commit
   a136657). One rule for every row: the coming gameweek, 18, is the mean of the two pages (the one page where only one lists him); gameweeks 19 and 20 sit
   halfway between that and the model's own season rate. What this season's results could test is the same halfway with a recent-form start rate in the
   pages' place: it forecast two to four weeks ahead better than the season rate alone. The pages stand in for recent form; no past copy of them is on
   file to test them directly.
   Who is listed changed on 29 Dec. Until 25 Dec the table held only the two squads, the plan's buys, the rivals' Draft rosters and the leading unowned
   players, where pages and model differed by 0.12 or more. With the first wildcard being weighed for gameweek 18 or 19, any player can be bought, and a
   table that moves some players to the pages' scale and leaves their rivals on the model's would rank them unfairly (the pages top out at 85% to 90% for
   an outfield player, the model at 98%). So every player the game has not flagged is listed where the pages' mean is 0.05 or more from the model's
   rate: __N__ rows, generated from the two pages by retests/gw18_wildcard/xi_table.py, not typed. A player the game
   has flagged keeps the game's figure. The players whose own dated news moves them off the rule are set by hand under start, below the table.
   Row: [name and club, Fantasy Football Pundit, LikelyXI, the season rate]. */
const XI_28DEC = [
__TABLE__
];
const r2 = (x) => Math.round(100 * x + 1e-6) / 100, pc = (x) => Math.round(100 * x) + "%";
const xiStart = (later) => Object.fromEntries(XI_28DEC.map(([k, ffp, lxi, model]) => {
  const pages = [ffp, lxi].filter((x) => x !== null), mean = pages.reduce((a, x) => a + x, 0) / pages.length;
  const said = [ffp !== null ? pc(ffp) + " (Fantasy Football Pundit, 28 Dec)" : null, lxi !== null ? pc(lxi) + " (LikelyXI, 28 Dec 17:47Z)" : null].filter(Boolean).join(" and ");
  return [k, { p: Math.max(0.01, r2(later ? (mean + model) / 2 : mean)), why: "Predicted line-ups: " + said + "; the model's season rate " + pc(model) + (later ? ". Halfway between the two for a later gameweek." : ". The pages' figure for the coming gameweek.") }];
}));
/* The hand-set start chances of 29 Dec, read between 04:45Z and 05:30Z: now = gameweek 18, later(gw) = gameweeks 19 and 20. Each says which way it
   moves the rule's figure and on what dated reporting. */
const HAND_29DEC = {
  now: {
    "Haaland|MCI": { p: 0.85, why: "BELOW the model's 98% and just under the two pages' 88% (Fantasy Football Pundit, 28 Dec; LikelyXI, 28 Dec 17:47Z). He was not seen in the training film from Sunday, a recovery session, and 'could be rested' (Evening Standard, 28 Dec 15:05Z); Maresca said players 'cannot play every game' without naming him (BBC Sport, 28 Dec). Seventeen of the eighteen predicted elevens opened on 29 Dec start him at Everton." },
    "Konsa|ARS": { p: 0.45, why: "ABOVE the two pages' 40% (28 Dec), BELOW the model's 70%. He and Saliba have alternated league starts since gameweek 13 (Saliba 13, 15 and 17; Konsa 14 and 16: the game's own minutes), which points to Konsa at Fulham; five previews keep Saliba (Evening Standard, Sports Mole, The Stats Zone and Ladbrokes, 28 Dec; ESPN Brasil, 29 Dec) and two pick Konsa (FPL Centre, 28 Dec; Bear Bones FPL)." },
    "Saliba|ARS": { p: 0.55, why: "BELOW the two pages' 76% (28 Dec): the other half of the one place he shares with Konsa, read on 29 Dec; the reasons are under Konsa." },
    "Madueke|ARS": { p: 0.80, why: "ABOVE the two pages' 58%, at Fantasy Football Pundit's 80% (28 Dec). Rested at Crystal Palace on 27 Dec, where Dowman started and he played the last 33 minutes; 'likely to come back into the starting lineup on the right wing' (Evening Standard, 28 Dec), and Sports Mole and Opta Analyst (28 Dec) both start him. Saka failed a late test on 27 Dec and the game has him back on 2 Jan. LikelyXI's 36% counts Dowman's start." },
    "Dowman|ARS": { p: 0.15, why: "BELOW the two pages' 42%, near Fantasy Football Pundit's 10% (28 Dec): he stood in on 27 Dec and Sports Mole has him dropped for Madueke (28 Dec). LikelyXI's 73% counts that one start." },
    "Isidor|SUN": { p: 0.70, why: "BELOW the two pages' 76% (28 Dec), ABOVE the model's 33%. A substitute for 19 minutes on 26 Dec: Sunderland 'opted not to risk him from the start' and his 'workload will need to be managed carefully' with Brobbey out into January (Sunderland Echo, 26 Dec 13:45Z); Sports Mole starts him at Manchester United (28 Dec 16:23Z)." },
    "Tutierov|SUN": { p: 0.40, why: "BELOW Fantasy Football Pundit's 80% (28 Dec): he 'will now make way for Isidor' (Fantasy Football Scout, 27 Dec), so he starts mostly when Isidor does not." },
    "Gonzalo|FUL": { p: 0.30, why: "BELOW the two pages' 54%, at Fantasy Football Pundit's 30% (28 Dec). Benched on 26 Dec while Muniz played 90 minutes; Sports Mole, Opta Analyst and The Stats Zone (28 Dec) all start Muniz without him. LikelyXI's 77% counts his earlier starts." },
    "Kelleher|BRE": { p: 0.75, why: "ABOVE LikelyXI's 23% (28 Dec 17:47Z), which counts the match he was banned for; BELOW the model's 89%. The game's feed (pulled 29 Dec 04:47Z) shows him available again, and he started all 16 matches he was eligible for (the game's own minutes). Not higher: no preview opened on 29 Dec names Brentford's goalkeeper for Coventry on 30 Dec." },
    "Balcombe|BRE": { p: 0.20, why: "BELOW LikelyXI's 76% (28 Dec 17:47Z), which counts his start in gameweek 17 in Kelleher's place; Kelleher's ban is served (the game's feed, 29 Dec 04:47Z)." },
    "Valdimarsson|BRE": { p: 0.05, why: "BELOW Fantasy Football Pundit's 95% (28 Dec), which still lists him as Kelleher's stand-in; Balcombe started in gameweek 17 and Kelleher's ban is served (the game's feed, 29 Dec 04:47Z)." },
  },
  later: (gw) => ({
    "Haaland|MCI": { p: 0.90, why: "BELOW the rule's 93%: the rest Maresca has spoken of has no date, and Manchester City play three times between 29 Dec and 6 Jan (Evening Standard, 28 Dec 15:05Z)." },
    "Konsa|ARS": { p: 0.50, why: "The one place he shares with Saliba, split evenly for a later gameweek: their league starts have alternated since gameweek 13 (the game's own minutes, read 29 Dec)." },
    "Saliba|ARS": { p: 0.50, why: "The one place he shares with Konsa, split evenly for a later gameweek: their league starts have alternated since gameweek 13 (the game's own minutes, read 29 Dec)." },
    "Madueke|ARS": { p: gw === 19 ? 0.50 : 0.40, why: "BELOW the rule's 57%: the game has Saka back on 2 Jan, the day Arsenal host Ipswich in gameweek 19, and Saka's return costs Madueke the place (the game's feed, 29 Dec 04:47Z; Evening Standard, 28 Dec)." + (gw === 19 ? "" : " A week on, Saka is likelier still to start.") },
    "Dowman|ARS": { p: 0.10, why: "BELOW the rule's 29%: he stood in once, on 27 Dec, with Saka injured and Madueke rested (Evening Standard, 28 Dec)." },
    "Isidor|SUN": { p: 0.60, why: "ABOVE the rule's 54%: Brobbey is out into January, so the place is Isidor's when he is fit, with his workload managed across three matches in eight days (Sunderland Echo, 26 Dec 13:45Z)." },
    "Tutierov|SUN": { p: 0.40, why: "BELOW Fantasy Football Pundit's 80% (28 Dec): he 'will now make way for Isidor' (Fantasy Football Scout, 27 Dec), so he starts mostly when Isidor does not." },
    "Gonzalo|FUL": { p: 0.45, why: "Between Fantasy Football Pundit's 30% (28 Dec) and the model's 59%: Muniz has the shirt, and Fulham 'are likely to make changes' across the three matches (FPL Centre, 28 Dec)." },
    "Kelleher|BRE": { p: 0.85, why: "ABOVE the rule's 56%, which rests on LikelyXI's 23% (28 Dec 17:47Z) for the match after his ban; he started all 16 matches he was eligible for (the game's own minutes, read 29 Dec)." },
    "Balcombe|BRE": { p: 0.12, why: "BELOW the rule's 73%: he stood in for one match while Kelleher was banned (the game's feed, 29 Dec 04:47Z)." },
    "Valdimarsson|BRE": { p: 0.03, why: "BELOW the rule's 49%: Fantasy Football Pundit (28 Dec) still lists him as Kelleher's stand-in, and Balcombe took that start in gameweek 17 (the game's feed, 29 Dec 04:47Z)." },
  }),
};
'''.replace('__N__',str(N)).replace('__TABLE__',table)
a=s.index('/* Start chances read on 25 Dec 2026'); b=s.index('\nconst INTEL = {')
assert s.count('/* Start chances read on 25 Dec 2026')==1 and s.count('\nconst INTEL = {')==1 and a<b
assert s[a:b].rstrip().endswith('}));'), repr(s[b-60:b])
s=s[:a]+new_head.rstrip('\n')+'\n'+s[b:]
def rep(old,new,tag):
    global s
    assert s.count(old)==1, (tag, s.count(old))
    s=s.replace(old,new)
rep('  asOf: "2026-12-25T16:20:00Z",','  asOf: "2026-12-29T05:30:00Z",','asOf')
rep('    17: Object.assign(xiStart(false), {','    17: {','17open')
rep(' The table above, then the players whose own dated news moves them off it. */',' The line-up table of 25 Dec these six sat on is in this file\'s history (commit a136657); kept here, as the record of a played gameweek, are the players whose own dated news moved them off it. */','17comment')
c=s.index('    }),\n    18: Object.assign(xiStart(true), {'); d=s.index('  /* A Draft claims list decided by hand (E-263).')
assert s.count('    }),\n    18: Object.assign(xiStart(true), {')==1 and s.count('  /* A Draft claims list decided by hand (E-263).')==1 and c<d
assert s[c:d].endswith('    }),\n  },\n'), repr(s[d-40:d])
assert s[c:d].count('Object.assign(xiStart(true)')==3
s=s[:c]+'''    },
    /* Read 29 Dec 2026 between 04:45Z and 05:30Z, on the day of the gameweek 18 deadline (18:00Z), after the six Tuesday clubs' press conferences and
       before the fourteen Wednesday clubs'. The table above for every listed player, then the hand-set players of HAND_29DEC. */
    18: Object.assign(xiStart(false), HAND_29DEC.now),
    19: Object.assign(xiStart(true), HAND_29DEC.later(19)),
    20: Object.assign(xiStart(true), HAND_29DEC.later(20)),
  },
'''+s[d:]
note=("Read 29 Dec 2026 between 04:45Z and 05:30Z for gameweek 18 (deadline Tue 29 Dec 18:00Z, 20:00 SAST), the first read in Claude Duet after the move back from Claude Code. "
"Start chances for gameweek 18 now come from the two predicted line-up pages (Fantasy Football Pundit, updated 28 Dec; LikelyXI, 28 Dec 17:47Z) for every unflagged player whose figure there is five points or more from the model's, %d players and not only the two squads, because the first wildcard is being weighed and any of them could be bought; gameweeks 19 and 20 sit halfway back to the model. "
"Haaland (MCI) 85% at Everton tonight: he was not seen in Sunday's training film and Maresca spoke of resting players without naming him (Evening Standard, 28 Dec 15:05Z; BBC Sport, 28 Dec), but 17 of 18 predicted elevens start him. "
"Konsa and Saliba (ARS) have alternated league starts since gameweek 13, and five previews keep Saliba against two for Konsa: 45% and 55%. "
"Madueke (ARS) 80%: Saka failed a late test on 27 Dec and the game has him back on 2 Jan (Evening Standard and Sports Mole, 28 Dec). "
"Isidor (SUN) 70%: a substitute on 26 Dec with his workload managed (Sunderland Echo, 26 Dec 13:45Z). "
"Gonzalo (FUL) 30%: benched on 26 Dec and out of the elevens of Sports Mole, Opta Analyst and The Stats Zone (28 Dec). "
"Kelleher (BRE) 75%: his ban is served. "
"The fourteen clubs that play on Wednesday had not held their press conferences when this was read; Saka, João Pedro, Cunha, Gakpo and Barcola are the names they decide. "
"Tavernier and Silva (BOU), Janelt (BRE) and De Cuyper (BHA) are on four yellow cards: a booking in gameweek 18 bans them for gameweek 19.").replace("%d players", str(N)+" players")
assert len(note)<2000, len(note)
assert '"' not in note
rep('  notes: [\n    "Read again 25 Dec 2026 between 15:20Z','  notes: [\n    "'+note+'",\n    "Read again 25 Dec 2026 between 15:20Z','notes')
src=["Morning read, 29 Dec: Evening Standard, 28 Dec 15:05Z, BBC Sport and Fantasy Football Scout, 28 Dec (Haaland, Maresca); Evening Standard, Sports Mole and Opta Analyst, 28 Dec (Saka, Madueke, Dowman, Konsa, Saliba); Sunderland Echo, 26 Dec 13:45Z, and Sports Mole, 28 Dec 16:23Z (Isidor); Sports Mole, Opta Analyst, The Stats Zone and FPL Centre, 28 Dec (Gonzalo, Muniz)",
     "Fantasy Football Pundit's predicted elevens, page updated 28 Dec (every club's section stamped 28 Dec), and LikelyXI's, 28 Dec 17:47Z (start chances, all twenty clubs)",
     "Official Fantasy Premier League and FPL Draft feeds, pulled 29 Dec 04:47Z"]
assert all(len(x)<=400 and '"' not in x for x in src), [len(x) for x in src]
rep('  sources: [\n    "Evening read, 25 Dec:','  sources: [\n'+''.join('    "'+x+'",\n' for x in src)+'    "Evening read, 25 Dec:','sources')
open(path,'w',encoding='utf-8').write(s)
print('written; rows',N,'note',len(note),'src',[len(x) for x in src])
