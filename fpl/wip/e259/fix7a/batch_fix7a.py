import sys
# fix7a: the three match panels' A- coverage holds every part whatever the calendar (a planted view past both horizons)
path = sys.argv[1]
s = open(path, encoding="utf-8").read()
def rep(old, new, tag):
    global s
    n = s.count(old)
    assert n == 1, (tag, n)
    s = s.replace(old, new)

rep('let MU_THREW = "", MU_FEED = null, MU_HZ = null;', 'let MU_THREW = "", MU_FEED = null, MU_HZ = null, MU_LIVE = null;', "MU_LIVE declared")
rep('    MU_FEED = live.matchupFeed;\n', '    MU_FEED = live.matchupFeed; MU_LIVE = live;\n', "MU_LIVE kept")
OLD_STALE = 'const MU_VIEW_STALE = MU_PLANTED && CERT_FIX ? F("matchupsView")(withCert(muWith(MCP, MU_PLANTED), Object.assign({}, CERT_FIX, { hash: "another-plan" }), CALIB_FIX)) : null;\n'
NEW_STALE = OLD_STALE + '''/* and past both horizons, worked out by the pipeline's own call with each game's horizon one week before the next: every planted
   match sits in the fixtures after, as from the week after the chip stop (Classic) and from the last deadline before the re-draft
   until a refresh after it (Draft). The match panels' every-part checks need it whatever the calendar (19 Dec 2026, the sweep after
   the sixth read: from GW35 the planted window reaches GW38 and nothing is after it, and once the 5 Jan re-draft is done the Draft
   horizon is GW38, so only the live feed, or nothing, drew the Plan and Draft tables' fixtures after). */
const MU_PAST = (function () {
  try {
    if (!MU_PLANTED || !MU_LIVE) return null;
    const nx = MCP.MC.gw.next, EV = { CFG: Object.assign({}, MCP.E.CFG, { classicEnd: nx - 1, draftEnd: nx - 1 }), P: MCP.E.P };
    const M = MU_PIPE.matchups(EV, MCP.MC, MU_LIVE);
    return M && M.classic && M.classic.ok === true && M.classic.later.length > 0 && M.draft && M.draft.ok === true && M.draft.later.length > 0 ? M : null;
  } catch (e) { return null; }
})();
const MU_VIEW_PAST = MU_PAST && CERT_FIX ? F("matchupsView")(withCert(muWith(MCP, MU_PAST), CERT_FIX, CALIB_FIX)) : null;
'''
rep(OLD_STALE, NEW_STALE, "MU_PAST")
OLD_COM = '''  /* E-259: the three match panels, from the planted matches with every part open, both games not drawn, both drawn with no
     match, the shipped block's own matches, and the planted matches under another plan's certainty block (each a dash and why) */'''
NEW_COM = '''  /* E-259: the three match panels, from the planted matches with every part open, both games not drawn, both drawn with no
     match, the shipped block's own matches, the planted matches under another plan's certainty block (each a dash and why), and
     the planted matches past both horizons (every one in the fixtures after), so every part is drawn in any week */'''
rep(OLD_COM, NEW_COM, "A- comment")
OLD_V = '      .concat(MU_VIEW_STALE ? [{ view: MU_VIEW_STALE, rev: allOpen(), onRev: noop }] : []) },\n'
assert s.count(OLD_V) == 3, s.count(OLD_V)
s = s.replace(OLD_V, '      .concat(MU_VIEW_STALE ? [{ view: MU_VIEW_STALE, rev: allOpen(), onRev: noop }] : []).concat(MU_VIEW_PAST ? [{ view: MU_VIEW_PAST, rev: allOpen(), onRev: noop }] : []) },\n')
open(path, "w", encoding="utf-8").write(s)
print("fix7a applied to", path)
