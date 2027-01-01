"use strict";
// Owner-only read model for the next deadline. All URLs use the saved
// identity. The browser supplies neither an entry number nor a player list.
const https = require("node:https");
const {fetchDraft} = require("./draft-feed.cjs");
const form = require("./weekly-form.json");
const month = require("./month-plan.json");
const {monthCalendar}=require("./month-calendar.cjs");
const FIVE = 300000;
const isInt = Number.isSafeInteger;
const id = n => isInt(n) && n > 0;
const money = n => isInt(n) && n >= 20 && n <= 200;
const iso = ms => new Date(ms).toISOString();
const check = ok => {if (!ok) throw new Error("Weekly data unavailable");};
function index(rows,key="id") {
  check(Array.isArray(rows));
  const result=new Map();
  for(const row of rows) {
    check(id(row[key]) && !result.has(row[key]));
    result.set(row[key],row);
  }
  return result;
}
function instant(s) {
  check(typeof s==="string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s));
  const t=Date.parse(s);
  check(iso(t)===s.slice(0,-1)+".000Z");
  return t;
}
function request(path,agent,signal,retry=false) {
  return new Promise((resolve,reject)=>{
    const query=(path.includes("?")?"&":"?")+"format=json"+(retry?"&_="+Math.floor(Date.now()/FIVE):"");
    const req=https.get("https://fantasy.premierleague.com/api/"+path+query,{
      agent,signal,headers:{Accept:"application/json","Cache-Control":"no-cache"}
    },async res=>{
      try {
        check(res.statusCode===200 && /^application\/json\b/i.test(res.headers["content-type"]));
        const now=Date.now(), stamp=Date.parse(res.headers.date), age=res.headers.age ?? "0";
        check(Number.isFinite(stamp) && stamp<=now+60000 && /^\d+$/.test(age) && isInt(+age));
        const at=Math.min(now,stamp)-Number(age)*1000;
        if(now-at>=FIVE && !retry) {
          res.destroy();
          // One recheck of an expired representation, sharing one key across
          // requests in the same five-minute interval and the original timeout.
          resolve(request(path,agent,signal,true));
          return;
        }
        check(now-at<FIVE);
        let size=0;
        const parts=[];
        for await (const part of res) {
          size+=part.length;
          check(size<=5242880);
          parts.push(part);
        }
        check(res.complete);
        resolve({at,data:JSON.parse(Buffer.concat(parts).toString("utf8"))});
      } catch {res.destroy();reject(new Error("Weekly source unavailable"));}
    });
    req.once("error",reject);
  });
}

function matchesModel(rows,live,gw,until) {
  const saved=index(live.fixtures.filter(f=>f.event===gw));
  check(saved.size>0 && index(rows).size===saved.size);
  return rows.every(f=>{
    const p=saved.get(f.id);
    return p && f.event===gw && !f.started && f.finished===false &&
      p.team_h===f.team_h && p.team_a===f.team_a && p.kickoff_time===f.kickoff_time &&
      instant(f.kickoff_time)>until;
  });
}
function market(boot,live) {
  const fresh=index(boot.elements), byCode=index(live.elements,"code");
  index(boot.elements,"code");
  index(live.elements);
  const prices={}, flagged=[];
  for(const prior of live.elements) {
    const p=fresh.get(prior.id);
    // A new or moved player needs a new model before ranking.
    if(!p || p.code!==prior.code || p.element_type!==prior.element_type || p.team!==prior.team ||
       !money(p.now_cost) || !isInt(p.cost_change_start) || !isInt(prior.cost_change_start) ||
       !money(prior.now_cost) || p.now_cost-prior.now_cost!==p.cost_change_start-prior.cost_change_start) {
      flagged.push(prior.id);
      continue;
    }
    prices[p.id]=p.now_cost;
    if(p.status!=="a" || ![null,100].includes(p.chance_of_playing_next_round)) flagged.push(p.id);
  }
  check(Object.keys(prices).length>0);
  return {byCode,prices,flagged};
}
function finishedScores(weeks,history,live,event) {
  const prior=index(live.history.current,"event");
  const scores=[];
  for(let i=1;i<=event;i++) {
    const e=weeks.get(i);
    if(!e.finished || e.data_checked!==true || !id(e.highest_score) ||
       !isInt(e.average_entry_score) || e.average_entry_score<0 || e.average_entry_score>e.highest_score) continue;
    let mine=null;
    const r=history?.get(i), p=prior.get(i);
    if(r && (!p || ["event_transfers_cost","points","total_points"].every(k=>p[k]===r[k])) &&
       isInt(r.points) && isInt(r.event_transfers_cost) && r.event_transfers_cost>=0 &&
       r.event_transfers_cost%4===0 && isInt(r.total_points)) {
      const net=r.points-r.event_transfers_cost, before=i===1?0:history.get(i-1)?.total_points;
      if(isInt(before) && r.total_points===before+net && net<=e.highest_score) mine=net;
    }
    scores.push({gw:i,high:e.highest_score,average:e.average_entry_score,mine});
  }
  return scores;
}
function allowances(weeks,history,chips,event,boot,live,state) {
  const assigned=new Map();
  for(const c of chips) {
    check(id(c.event) && c.event<=event && !assigned.has(c.event) &&
      ["wildcard","freehit","3xc","bboost"].includes(c.name));
    assigned.set(c.event,c.name);
  }
  let free=null, wildcard=null, wildcardEnd=null;
  try {
    let ft=1;
    for(let k=1;k<=event;k++) {
      const r=history.get(k), chip=assigned.get(k);
      check(weeks.has(k) && isInt(r.event_transfers) && r.event_transfers>=0);
      if(k===event && k>live.current_event) check(ft===state.ft && ft===live.ft_available);
      if(k===1 || chip==="freehit" || chip==="wildcard") {
        check(r.event_transfers_cost===0);
        continue;
      }
      check(r.event_transfers_cost===4*Math.max(0,r.event_transfers-ft));
      ft=Math.min(5,Math.max(0,ft-r.event_transfers)+1);
    }
    if(event===live.current_event) check(ft===state.ft && ft===live.ft_available);
    free=ft;
  } catch { /* Unknown transfer balance. Do not make transfers free by default. */ }
  try {
    const windows=boot.chips.filter(c=>c.name==="wildcard" && id(c.start_event) &&
      id(c.stop_event) && c.start_event<=event+1 && event+1<=c.stop_event && c.stop_event<=38);
    check(windows.length===1 && windows[0].number===1);
    wildcardEnd=windows[0].stop_event;
    wildcard=!chips.some(c=>c.name==="wildcard" && c.event>=windows[0].start_event);
  } catch { /* An unknown chip window cannot fund an unlimited rebuild. */ }
  return {free,wildcard,wildcardEnd};
}
function classicSquad({live,state,boot,entry,history,chips,picks,ledger,prices,flagged,weeks,event}) {
  const baseline=live.current_event, advanced=baseline<event, prior=history.get(baseline);
  check(entry.id===live.entry.id && entry.current_event===event);
  if(advanced) check(prior.total_points===live.entry.summary_overall_points);
  const row=history.get(event);
  // In-play points need not agree while FPL is rescoring. Reconcile only
  // immutable lock data here. No live points ever enter a spending limit.
  for(const k of ["event","event_transfers","event_transfers_cost","value","bank"]) {
    check(isInt(row[k]) && row[k]===picks.entry_history[k]);
  }
  check(row.bank===entry.last_deadline_bank && row.value===entry.last_deadline_value &&
    row.bank>=0 && row.bank<=1500 && state.bank===prior.bank && live.entry.last_deadline_bank===prior.bank);
  check(Array.isArray(chips) && (chips.find(c=>c.event===event)?.name ?? null)===picks.active_chip &&
    !chips.some(c=>c.name==="freehit" && c.event>=baseline));
  const paid=new Map(), original=index(state.squad), saved=index(live.picks[baseline].picks,"element");
  check(original.size===15 && saved.size===15);
  for(const [i,q] of original) {
    check(saved.has(i) && money(q.purchase));
    paid.set(i,q.purchase);
  }
  // Same source as pipeline/state.cjs. This fixed public transfer *history*
  // is read only on the server. No authenticated transfer actions exist.
  check(Array.isArray(ledger) && ledger.every(t=>t.entry===entry.id && id(t.event) && t.event<=event));
  const changes=ledger.filter(t=>t.event===event).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
  check(changes.length===row.event_transfers);
  let bank=state.bank;
  // For a freshly baked snapshot the ledger is already reflected in
  // its purchase prices and bank. Replay only a later lock.
  for(const tx of advanced ? changes : []) {
    const when=Date.parse(tx.time);
    check(when>=instant(weeks.get(event-1).deadline_time) && when<=instant(weeks.get(event).deadline_time) &&
      id(tx.element_in) && paid.has(tx.element_out) && !paid.has(tx.element_in) &&
      money(tx.element_in_cost) && money(tx.element_out_cost));
    paid.delete(tx.element_out);
    paid.set(tx.element_in,tx.element_in_cost);
    bank+=tx.element_out_cost-tx.element_in_cost;
  }
  const players=index(live.elements);
  const owned=[...index(picks.picks,"element").keys()];
  check(bank===row.bank && paid.size===15 && owned.length===15 && owned.every(i=>paid.has(i) && money(prices[i])) &&
    owned.map(i=>players.get(i).element_type).sort().join()==="1,1,2,2,2,2,2,3,3,3,3,3,4,4,4");
  const sell={};
  for(const i of owned) {
    const purchase=paid.get(i);
    sell[i]=prices[i]<=purchase?prices[i]:purchase+Math.floor((prices[i]-purchase)/2);
  }
  return {owned,sell,bank,...allowances(weeks,history,chips,event,boot,live,state),prices,flagged};
}
// Roster and player-market checks are independent. A temporarily closed
// market must not hide the XI or turn pending claims into signed players.
function draftMarket(d,gw,byCode,prices,flagged,now) {
  const events=index(d.events), waiverDeadline=events.get(gw).waivers_time;
  const cut=instant(waiverDeadline);
  check(instant(events.get(gw-1).deadline_time)<cut && cut<instant(events.get(gw).deadline_time) &&
    d.game.marketIdle===true);
  const queue=now<cut && d.game.waivers_processed===false && d.league.transaction_mode==="waivers";
  const agency=now>=cut && Date.parse(d.fetched_at)>=cut && d.game.waivers_processed===true &&
    d.league.transaction_mode==="free-agency";
  check(queue || agency);
  const entries=index(d.entries,"leagueEntryId"), owners=index(d.ownership,"code");
  check(entries.size>1 && entries.size===Object.keys(d.rosters).length &&
    index(d.entries,"waiverPick").size===entries.size && d.entries.every(e=>e.waiverPick<=entries.size));
  const held=new Set();
  for (const k of entries.keys()) {
    check(d.rosters[k].length===15);
    for(const code of d.rosters[k]) {
      const o=owners.get(code);
      check(!held.has(code) && o.status==="o" && o.owner===k && o.owned===true);
      held.add(code);
    }
  }
  check(Array.isArray(d.freeAgents) && d.freeAgents.length===new Set(d.freeAgents).size);
  check(Array.isArray(d.eligibleAgents));
  const eligible=new Set(d.eligibleAgents);
  check(eligible.size===d.eligibleAgents.length && d.eligibleAgents.every(c=>d.freeAgents.includes(c)));
  const ids=[], blocked=new Set(flagged);
  for(const code of d.freeAgents) {
    const o=owners.get(code), player=byCode.get(code);
    check(!held.has(code) && o.status==="a" && o.owner===null && o.owned===false);
    if(eligible.has(code) && player && money(prices[player.id]) && !blocked.has(player.id)) ids.push(player.id);
  }
  return queue ? {waivers:ids,waiverDeadline,waiverPick:entries.get(d.me.leagueEntryId).waiverPick} : {available:ids};
}
function draftSquad(d,live,state,gw,deadline,byCode,prices,flagged,now) {
  const team=live.draft.me.leagueEntryId;
  check(state.draft.league_id===live.draft.league_id && state.draft.entry_id===live.draft.me.entryId &&
    d.me.leagueEntryId===team && d.game.next_event===gw && d.game.current_event===gw-1 &&
    index(d.events).get(gw).deadline_time===deadline);
  const at=Date.parse(d.fetched_at);
  check(at<=now && now-at<2*FIVE);
  const owned=d.rosters[team].map(code=>byCode.get(code).id);
  check(owned.length===15 && new Set(owned).size===15 && owned.every(i=>money(prices[i])));
  const roster={owned,deadline,checked:d.fetched_at};
  try {Object.assign(roster,draftMarket(d,gw,byCode,prices,flagged,now));} catch { /* XI only. */ }
  return roster;
}
// Accept only checked, settled player totals. Match the official per-fixture
// evidence to the saved calendar, including blanks and doubles, and require
// eleven starters per team per fixture before using any minutes.
function settledMinutes(data,week,boot,live,prices) {
  check(week.finished===true && week.data_checked===true);
  const players=index(boot.elements), rows=index(data.elements);
  const fixtures=index(live.fixtures.filter(f=>f.event===week.id));
  check(fixtures.size>0 && players.size===rows.size);
  const counts=new Map(), byId={};
  for(const f of fixtures.values()) {
    check(id(f.team_h) && id(f.team_a) && f.team_h!==f.team_a);
    for(const team of [f.team_h,f.team_a]) counts.set(team,(counts.get(team)||0)+11);
  }
  for(const [i,r] of rows) {
    const team=players.get(i).team, {starts,minutes,yellow_cards:yellow}=r.stats;
    const games=index(r.explain,"fixture");
    let mins=0, cards=0;
    for(const [key,e] of games) {
      const f=fixtures.get(key);
      check([f.team_h,f.team_a].includes(team) && Array.isArray(e.stats));
      for(const s of e.stats) {
        if(s.identifier==="minutes") mins+=s.value;
        if(s.identifier==="yellow_cards") cards+=s.value;
      }
    }
    check([starts,minutes,yellow].every(n=>isInt(n) && n>=0) && starts<=games.size &&
      minutes===mins && minutes<=90*games.size && yellow===cards && yellow<=games.size);
    if(starts) counts.set(team,counts.get(team)-starts);
    if(money(prices[i])) byId[i]={starts,minutes,yellow};
  }
  check([...counts.values()].every(n=>n===0));
  return {gw:week.id,byId};
}
async function load(live,state) {
  const baseline=live.current_event, owner=live.entry.id;
  check(id(baseline) && baseline<38 && live.next_event===baseline+1 &&
    id(owner) && owner===state.entry && state.confirmed_gw===baseline);
  const calendar=index(live.events), savedAt=Date.parse(live.fetched_at);
  const first=instant(calendar.get(live.next_event).deadline_time);
  check(instant(calendar.get(baseline).deadline_time)<=savedAt && savedAt<first && savedAt<=Date.now());
  const event=Date.now()<first?baseline:baseline+1, gw=event+1;
  check(event>1 && event<38);
  const start=instant(calendar.get(event).deadline_time);
  const deadline=calendar.get(gw).deadline_time, end=instant(deadline);
  check(start<=Date.now() && Date.now()<end);
  const agent=new https.Agent({proxyEnv:process.env,keepAlive:true,maxSockets:7});
  try {
    const signal=AbortSignal.timeout(14000), prefix="entry/"+owner+"/";
    const read=p=>request(p,agent,signal).then(r=>r.at>=start?r:null).catch(()=>null);
    const [root,fixture,personal,results,eleven,moves,d,stats,calendarFeed]=await Promise.all([
      read("bootstrap-static/"), read("fixtures/?event="+gw), read(prefix),
      read(prefix+"history/"), read(prefix+"event/"+event+"/picks/"), read(prefix+"transfers/"),
      fetchDraft(live).catch(()=>null),read("event/"+event+"/live/"),
      form.gw===gw ? read("fixtures/") : null
    ]);
    const boot=root.data, weeks=index(boot.events), now=Date.now();
    check(now<end && weeks.size===38 && boot.events.filter(e=>e.is_current).length===1 &&
      boot.events.filter(e=>e.is_next).length===1 && weeks.get(event).is_current===true &&
      weeks.get(gw).is_next===true && weeks.get(gw).finished===false && weeks.get(event-1).finished===true);
    for(const g of [1,event-1,event,gw,38]) check(weeks.get(g).deadline_time===calendar.get(g).deadline_time);
    const {prices,flagged,byCode}=market(boot,live);
    let classic=null,draft=null,history=null,fixturesVerified=false;
    try {fixturesVerified=matchesModel(fixture.data,live,gw,end);} catch { /* No confirmed calendar. */ }
    try {
      const entry=personal.data;
      check(entry.id===owner && entry.current_event===event);
      history=index(results.data.current,"event");
      classic=classicSquad({live,state,boot,entry,history,chips:results.data.chips,picks:eleven.data,
        ledger:moves.data,prices,flagged,weeks,event});
    } catch { /* Missing or inconsistent prices leave only the benchmark and market. */ }
    try {draft=draftSquad(d,live,state,gw,deadline,byCode,prices,flagged,now);} catch { /* Independent game. */ }
    let lastMatch;
    if(stats && now-stats.at<FIVE) {
      try {lastMatch=settledMinutes(stats.data,weeks.get(event),boot,live,prices);} catch { /* Optional. */ }
    }
    const scores=finishedScores(weeks,history,live,event);
    const monthReady=calendarFeed && now-calendarFeed.at<FIVE &&
      month.asOf===form.asOf && month.deadline===deadline && monthCalendar(form,boot,weeks,live,calendarFeed.data,classic,matchesModel);
    const oldest=Math.min(...[root,fixture,personal,results,eleven,moves,lastMatch && stats,monthReady && calendarFeed].filter(Boolean).map(r=>r.at));
    const until=Math.min(end,oldest+FIVE,draft?Date.parse(draft.checked)+2*FIVE:Infinity,
      draft?.waiverDeadline?instant(draft.waiverDeadline):Infinity);
    check(now<until);
    // The private planner may use a newer completed round without publishing
    // a replacement season plan. Never cross the deadline or a changed slate.
    const attack=fixturesVerified && lastMatch?.gw===gw-1 && form.gw===gw &&
      form.deadline===deadline && Date.parse(form.asOf)<=now && Date.parse(form.asOf)>=start ?
      form : undefined;
    const formDue=form.gw===gw && form.deadline===deadline && Date.parse(live.fetched_at)<Date.parse(form.asOf);
    return {month:attack && monthReady && formDue?month:undefined,attack:formDue?attack:undefined,formDue,gw,checked:iso(now),asOf:iso(oldest),expires:iso(until),deadline,scores,fixturesVerified,prices,flagged,classic,draft,lastMatch};
  } finally {agent.destroy();}
}

function createWeekly(live,state) {
  let cached=null,pending=null,retryAt=0;
  async function data() {
    const now=Date.now();
    if(cached && now>=Date.parse(cached.checked) && now<Date.parse(cached.expires)) return cached;
    cached=null;
    if(now<retryAt) return null;
    if(!pending) pending=load(live,state).then(value=>(cached=value)).catch(()=>{
      retryAt=Date.now()+60000;
      return null;
    }).finally(()=>{pending=null;});
    return pending;
  }
  async function weekly(req,res) {
    res.setHeader("Cache-Control","private, no-store");
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cross-Origin-Resource-Policy","same-origin");
    res.setHeader("X-Content-Type-Options","nosniff");
    const send=(status,body)=>{
      if(res.destroyed || res.writableEnded) return;
      res.writeHead(status);
      res.end(body?JSON.stringify(body):undefined);
    };
    if(req.url!=="/fpl/weekly.json") return send(404);
    if(req.method!=="GET") {res.setHeader("Allow","GET");return send(405);}
    if(req.headers["x-fpl-preview"]!=="weekly" ||
       (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"]!=="same-origin")) return send(403);
    const result=await data();
    return result && Date.now()<Date.parse(result.expires)?send(200,result):send(204);
  }
  weekly.worksheet=async function() {
    const sample=await data();
    return require('./worksheet.cjs').renderCurrent(sample);
  };
  return weekly;
}
module.exports={createWeekly};
