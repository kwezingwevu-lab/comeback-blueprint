"use strict";
// Private, read-only in-play check. The same fixed public endpoints serve
// every run. stdout contains only the dated projection, never source data.
// node preview/locked-check.cjs [--with-worksheet]
const https = require("node:https");
const entryNote = require("./entry-note.cjs");
const HOUR = 3600000;
const id = x => Number.isSafeInteger(x) && x > 0;
const points = x => Number.isInteger(x) && x >= -100 && x <= 500;
const difference = (a,b) => a.filter(i => !b.includes(i)).sort((i,j) => i-j);
const same = (a,b) => a.length === b.length && !difference(a,b).length && !difference(b,a).length;

function check(ok) {
  if (!ok) throw new Error("In-play data did not reconcile");
}
function utc(iso) {
  check(typeof iso === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(iso));
  const t = Date.parse(iso);
  check(Number.isSafeInteger(t) && new Date(t).toISOString() === iso.replace(/(T\d\d:\d\d:\d\d)Z$/, "$1.000Z"));
  return t;
}
function index(rows, field = "id") {
  const map = new Map();
  for (const row of rows) {
    check(id(row[field]) && !map.has(row[field]));
    map.set(row[field], row);
  }
  return map;
}
function unique(ids) {
  check(ids.every(id) && new Set(ids).size === ids.length);
  return ids;
}
function saved() {
  return {live:require("../data/live.json"), state:require("../state/kwezi.json"),
    mc:require("../data/mc_data.json"), plan:require("../data/next_plan.json")};
}
function context({live,state,mc,plan}, now) {
  const gw = live.next_event, prior = gw - 1, d = live.draft;
  const {entryId:owner, leagueEntryId:team} = d.me;
  const league = d.league_id;
  check([owner, team, league, live.entry.id].every(id));
  check(league === state.draft.league_id && owner === state.draft.entry_id && d.league.id === league &&
    index(d.entries,"leagueEntryId").get(team).entryId === owner && d.league.scoring === "h");
  check(mc.classic.entry === live.entry.id && state.entry === live.entry.id &&
    id(gw) && gw > 1 && gw < 38 && live.current_event === prior && state.confirmed_gw === prior &&
    mc.gw.next === gw && mc.gw.lastDone === prior && plan.gw === gw+1);
  const calendar = index(live.events), draft = index(d.events), local = index(mc.gw.events);
  const deadline = calendar.get(gw).deadline_time, nextDeadline = calendar.get(gw+1).deadline_time;
  for (const k of [1,prior,gw,gw+1,38]) {
    const dl = calendar.get(k).deadline_time;
    check(local.get(k).dl === dl && draft.get(k).deadline_time === dl && utc(dl) > 0);
  }
  check(calendar.get(gw).finished === false && calendar.get(prior).finished === true && local.get(prior).fin === true &&
    local.get(gw).fin === false && Date.parse(deadline) <= now && now < Date.parse(nextDeadline) &&
    plan.classic.until === nextDeadline && utc(mc.asOf) < Date.parse(deadline));
  return {gw,prior,owner,team,league,calendar,deadline,nextDeadline};
}
function tenths(n) {
  check(Number.isFinite(n) && Number.isInteger(n*10));
  return n*10;
}
function sell(paid, price) {
  return price <= paid ? price : paid + Math.floor((price-paid)/2);
}
function compute(input, classic, reads, now = Date.now()) {
  const {live,state,mc,plan} = input;
  const {gw,prior,owner,team,league,calendar,deadline,nextDeadline} = context(input,now);
  const lock = Date.parse(deadline);
  function value(key, maxAge, optional = false) {
    // Only an explicit transport failure or an expired Draft sample is
    // optional. Inconsistent timestamps and fresh but contradictory data
    // must still fail validation.
    if (optional && reads[key] === null) return null;
    const {at,data} = reads[key];
    check(Number.isSafeInteger(at) && at >= lock && at <= now);
    if (optional && now-at >= maxAge) return null;
    check(now-at < maxAge && data);
    return data;
  }
  const boot = value("boot",600000);
  const ce = index(boot.events);
  check(ce.get(gw).is_current === true && ce.get(gw+1).is_next === true &&
    classic.gw === gw && classic.deadline === deadline &&
    classic.nextDeadline === nextDeadline && utc(classic.checked) >= lock &&
    utc(classic.checked) <= now && now-utc(classic.checked) < 600000);
  for (const k of [1,prior,gw,gw+1,38]) check(calendar.get(k).deadline_time === ce.get(k).deadline_time);
  for (const k of [prior,gw,gw+1]) check(ce.get(k).finished === (k===prior));
  const old = index(live.elements), fresh = index(boot.elements), byCode = index(boot.elements,"code");
  const players = index(mc.players), clubs = index(boot.teams);
  function roster(ids) {
    check(unique(ids).length === 15);
    const roles = ids.map(i => {
      const q = players.get(i), p = fresh.get(i), was = old.get(i);
      check(id(q.p) && p.code === was.code && q.p === p.element_type && p.element_type === was.element_type &&
        p.team === was.team && q.t === clubs.get(p.team).short_name);
      return q.p;
    });
    check(roles.sort().join() === "1,1,2,2,2,2,2,3,3,3,3,3,4,4,4");
    return ids;
  }

  function draftProjection() {
    const draft = value("draft",600000,true);
    const scores = value("scores",12*HOUR,true), rights = value("rights",12*HOUR,true);
    // Picks are specific to the event and immutable at lock. Ownership
    // and scores can go stale independently of the Classic market.
    const picks = value("picks",Infinity,true);
    if (!draft || !scores || !rights || !picks) return null;
    const de = index(draft.events.data);
    check(draft.events.current === gw && draft.events.next === gw+1);
    for (const k of [1,prior,gw,gw+1,38]) check(ce.get(k).deadline_time === de.get(k).deadline_time);
    for (const k of [prior,gw,gw+1]) check(de.get(k).finished === (k===prior));
    check((picks.entry_id === undefined || picks.entry_id === owner) &&
      (picks.entry_history?.event === undefined || picks.entry_history.event === gw));
    check(scores.league.id === league && scores.league.scoring === "h");
    const members = index(scores.league_entries);
    check(index(scores.league_entries,"entry_id").get(owner).id === team);
    const games = scores.matches.filter(m => m.event === gw && [m.league_entry_1,m.league_entry_2].includes(team));
    check(games.length === 1);
    const game = games[0], home = game.league_entry_1 === team;
    check(game.started === true && game.finished === false && game.league_entry_1 !== game.league_entry_2 &&
      members.has(home ? game.league_entry_2 : game.league_entry_1) &&
      points(game.league_entry_1_points) && points(game.league_entry_2_points));
    const before = roster(mc.draft.rosters[mc.draft.me]);
    check(same(live.draft.rosters[team],before.map(i => old.get(i).code)));
    const current = index(draft.elements), stored = index(live.draft.elements);
    index(draft.elements,"code");
    const owners = index(rights.element_status,"element");
    check(owners.size === current.size && draft.elements.every(p => owners.has(p.id)));
    const slots = index(picks.picks,"position");
    check(slots.size === 15 && picks.picks.every(p => p.position <= 15));
    const ids = unique(picks.picks.map(p => p.element));
    check(same(ids,rights.element_status.filter(p => p.owner === owner).map(p => p.element)));
    const after = roster(ids.map(i => {
      const p = current.get(i), prev = stored.get(i), q = byCode.get(p.code);
      check(owners.get(i).status === "o" && !owners.get(i).in_accepted_trade && p.code === prev.code && p.element_type === prev.element_type &&
        players.get(q.id).did === i && p.element_type === q.element_type && p.team === q.team);
      return q.id;
    }));
    const xi = picks.picks.filter(p => p.position <= 11).map(p => current.get(p.element).element_type);
    const count = role => xi.filter(r => r === role).length;
    check(count(1) === 1 && count(2) >= 3 && count(3) >= 2 && count(4) >= 1);
    // Report the oldest mutable Draft source time, including upstream cache age.
    return {gw,deadline,nextDeadline,checked:new Date(Math.min(reads.scores.at,reads.rights.at)).toISOString(),
      mine:home ? game.league_entry_1_points : game.league_entry_2_points,
      theirs:home ? game.league_entry_2_points : game.league_entry_1_points,
      ins:difference(after,before), outs:difference(before,after)};
  }

  const owned = index(state.squad), earlier = roster([...owned.keys()]);
  check(same(earlier,Object.keys(mc.classic.sell).map(Number)) && state.bank === live.entry.last_deadline_bank);
  const {bank,gross,cost,total,transfers,ins,outs,checked} = classic;
  check(Number.isInteger(bank) && bank >= 0 && bank <= 1500 && points(gross) &&
    Number.isInteger(cost) && cost >= 0 && cost % 4 === 0 && cost <= transfers*4 &&
    total === mc.classic.total + gross - cost && unique(ins).length === unique(outs).length &&
    transfers === ins.length && outs.every(i => owned.has(i)) && ins.every(i => !owned.has(i)));
  const held = roster(difference(earlier,outs).concat(ins)), fifteen = roster(plan.classic.fifteen);
  const frequencies = new Map();
  for (const i of fifteen) {
    const club = fresh.get(i).team;
    frequencies.set(club,(frequencies.get(club) || 0)+1);
    check(frequencies.get(club) <= 3);
  }
  for (const i of new Set([...earlier,...held,...fifteen])) {
    const p = fresh.get(i), q = players.get(i), priorPrice = tenths(q.pr);
    check(Number.isInteger(p.now_cost) && p.now_cost >= 20 && p.now_cost <= 200 &&
      Number.isInteger(p.cost_change_start) && priorPrice === old.get(i).now_cost &&
      q.cs0 === old.get(i).cost_change_start && p.now_cost-priorPrice === p.cost_change_start-q.cs0);
    if (owned.has(i)) {
      const record = mc.classic.sell[i], paid = owned.get(i).purchase;
      check(id(paid) && paid >= 20 && paid <= 200 && paid === tenths(record.paid) && priorPrice === tenths(record.now) &&
        sell(paid,priorPrice) === tenths(record.sell));
    }
  }
  function prices(ids,sale) {
    return ids.sort((a,b) => {
      const x = players.get(a), y = players.get(b);
      return x.p-y.p || (x.n < y.n ? -1 : x.n > y.n ? 1 : a-b);
    }).map(i => {
      const price = fresh.get(i).now_cost;
      // A newly signed player has no confirmed acquisition cost in the
      // previous state. Never invent it from today's market value.
      check(!sale || owned.has(i));
      return {id:i,price:sale ? sell(owned.get(i).purchase,price) : price};
    });
  }
  const outgoing = prices(difference(held,fifteen),true), incoming = prices(difference(fifteen,held),false);
  const sum = rows => rows.reduce((a,p) => a+p.price,0);
  const common = {gw:gw+1,checked:new Date(reads.boot.at).toISOString(),bank};
  const budget = {...common,sales:sum(outgoing),purchases:sum(incoming),count:outgoing.length,fifteen:[...fifteen]};
  // Allowlist every field explicitly. No API rows or arbitrary text cross this boundary.
  const classicNote = {gw,deadline,nextDeadline,checked,bank,gross,cost,total,transfers,ins:[...ins],outs:[...outs]};
  return {note:{classic:classicNote,draft:draftProjection(),budget},worksheet:{...common,out:outgoing,in:incoming}};
}

function read(url,agent,signal) {
  return new Promise((resolve,reject) => {
    const req = https.get(url,{agent,signal,headers:{Accept:"application/json"}}, async res => {
      try {
        check(res.statusCode === 200 && /^application\/json\b/i.test(res.headers["content-type"]));
        const now = Date.now(), age = Number(res.headers.age ?? 0), stamp = Date.parse(res.headers.date);
        check(Number.isSafeInteger(age) && age >= 0 && stamp <= now+60000);
        const at = Math.min(now,stamp)-age*1000;
        const chunks = [];
        let size = 0;
        for await (const chunk of res) {
          size += chunk.length;
          check(size <= 5*1024*1024);
          chunks.push(chunk);
        }
        check(res.complete);
        resolve({at,data:JSON.parse(Buffer.concat(chunks).toString("utf8"))});
      } catch (err) { res.destroy(); reject(err); }
    });
    req.once("error",reject);
  });
}
async function generate(input = saved(), onEstimate) {
  const {owner,league,gw} = context(input,Date.now());
  const agent = new https.Agent({proxyEnv:process.env,maxSockets:5});
  const signal = AbortSignal.timeout(15000);
  // Draft reads cannot consume the entire Classic request deadline.
  const draftSignal = AbortSignal.timeout(8000);
  const draft = path => read("https://draft.premierleague.com/api/"+path,agent,draftSignal).catch(() => null);
  try {
    const [classic,boot,calendar,scores,rights,picks] = await Promise.all([
      entryNote.generate(input.live,input.state,onEstimate),
      read("https://fantasy.premierleague.com/api/bootstrap-static/",agent,signal),
      draft("bootstrap-static"),draft("league/"+league+"/details"),
      draft("league/"+league+"/element-status"),draft("entry/"+owner+"/event/"+gw)
    ]);
    return compute(input,classic,{boot,draft:calendar,scores,rights,picks});
  } finally { agent.destroy(); }
}

if (require.main === module) {
  (async () => {
    const worksheet = process.argv[2] === "--with-worksheet";
    check(process.argv.length === (worksheet ? 3 : 2));
    const result = await generate();
    console.log(JSON.stringify(worksheet ? result : result.note));
  })().catch(() => {
    console.error("Locked check unavailable. Verify the saved plan and current public data.");
    process.exitCode = 1;
  });
}
module.exports = {generate,compute};
