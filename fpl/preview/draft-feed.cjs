"use strict";
const https = require("node:https");
const id = n => Number.isSafeInteger(n) && n > 0;
const check = valid => {if (!valid) throw new Error("Draft check unavailable");};
function index(rows, key = "id") {
  check(Array.isArray(rows));
  const m = new Map();
  for (const row of rows) {
    check(id(row[key]) && !m.has(row[key]));
    m.set(row[key],row);
  }
  return m;
}
function request(path,agent,signal,refresh,since) {
  return new Promise((resolve,reject) => {
    // Revalidate an expired response in one shared five-minute window.
    // The browser never supplies paths, IDs or a refresh parameter.
    // A new snapshot can land in a window already cached by the previous build.
    const windowId=Math.floor(Date.now()/300000);
    const key=since>windowId*300000 ? windowId+"-"+since : windowId;
    const url = "https://draft.premierleague.com/api/"+path+"?format=json"+
      (refresh ? "&_="+key : "");
    const req = https.get(url,{agent,signal,headers:{Accept:"application/json"}}, async res => {
      try {
        check(res.statusCode===200 && /^application\/json\b/i.test(res.headers["content-type"]));
        const now=Date.now(), stamp=Date.parse(res.headers.date), rawAge=res.headers.age ?? "0";
        const age=Number(rawAge);
        check(/^\d+$/.test(rawAge) && Number.isSafeInteger(age) && Number.isFinite(stamp) && stamp<=now+60000);
        const at=Math.min(now,stamp)-age*1000;
        // Recheck a valid response that predates the saved roster or has expired.
        // Discard it without reading the stale body or following redirects.
        if (now-at>=600000 || at<since) {res.destroy(); resolve(null); return;}
        const chunks=[];
        let length=0;
        for await (const chunk of res) {
          length+=chunk.length;
          check(length<=5*1024*1024);
          chunks.push(chunk);
        }
        check(res.complete);
        resolve({at,data:JSON.parse(Buffer.concat(chunks).toString("utf8"))});
      } catch (error) { res.destroy(); reject(error); }
    });
    req.once("error",reject);
  });
}
async function read(path,agent,signal,since) {
  // Keep the original time budget and apply identical validation on retry.
  const fresh=await request(path,agent,signal,false,since) || await request(path,agent,signal,true,since);
  check(fresh);
  return fresh;
}
async function fetchDraft(live) {
  const agent=new https.Agent({proxyEnv:process.env,maxSockets:4});
  try {
    const saved=live.draft, league=saved.league_id, owner=saved.me.leagueEntryId;
    check(id(league) && saved.league.id===league && saved.league.scoring==="h" && id(owner) && id(saved.me.entryId));
    const since=Date.parse(live.fetched_at);
    check(Number.isFinite(since) && since<=Date.now());
    const signal=AbortSignal.timeout(12000);
    const reads=await Promise.all(["game","bootstrap-static","league/"+league+"/details",
      "league/"+league+"/element-status"].map(path=>read(path,agent,signal,since)));
    const [game,boot,details,status]=reads.map(r=>r.data);
    const now=Date.now(), at=Math.min(...reads.map(r=>r.at));
    check(now-at<600000 && at>=since);
    const gw=game.current_event, next=game.next_event;
    check(id(gw) && gw>=live.current_event && gw<=live.next_event && next===gw+1 &&
      boot.events.current===gw && boot.events.next===next && typeof game.waivers_processed==="boolean");
    const weeks=index(boot.events.data), calendar=index(live.events);
    check(weeks.size===38 && saved.events.length===38 && index(saved.events).size===38);
    const events=saved.events.map(e=>{
      const f=weeks.get(e.id);
      check(f.deadline_time===calendar.get(e.id).deadline_time && f.deadline_time===e.deadline_time &&
        f.waivers_time===e.waivers_time && f.trades_time===e.trades_time);
      return {id:e.id,deadline_time:e.deadline_time,trades_time:e.trades_time,waivers_time:e.waivers_time};
    });
    check(Date.parse(weeks.get(gw).deadline_time)<=at && now<Date.parse(weeks.get(next).deadline_time));
    const leagueInfo=details.league, mode=leagueInfo.transaction_mode;
    check(leagueInfo.id===league && leagueInfo.scoring==="h" && ["waivers","free-agency"].includes(mode));
    const members=index(details.league_entries), byEntry=index(details.league_entries,"entry_id");
    check(index(saved.entries,"leagueEntryId").size===members.size && members.size===byEntry.size &&
      members.get(owner).entry_id===saved.me.entryId && members.size===saved.league.size);
    // Keep the already reviewed labels. Never persist public manager fields.
    const entries=saved.entries.map(e=>{
      const row=members.get(e.leagueEntryId);
      check(row.entry_id===e.entryId && typeof e.name==="string");
      return {leagueEntryId:e.leagueEntryId,name:e.name,waiverPick:row.waiver_pick};
    });
    check(index(entries,"waiverPick").size===members.size && entries.every(e=>e.waiverPick<=entries.length));
    const draft=index(boot.elements), classic=index(live.elements,"code"), prior=index(saved.elements);
    check(index(boot.elements,"code").size===draft.size && index(status.element_status,"element").size===draft.size);
    for (const [i,p] of prior) {
      const q=draft.get(i);
      check(q.code===p.code && q.element_type===p.element_type && q.team===p.team);
    }
    const rosters=Object.fromEntries(entries.map(e=>[e.leagueEntryId,[]])), ownership=[], freeAgents=[], eligibleAgents=[];
    for (const row of status.element_status) {
      const p=draft.get(row.element), q=classic.get(p.code);
      const owned=row.status==="o";
      check(["a","l","o"].includes(row.status) && row.in_accepted_trade===false &&
        (owned ? byEntry.has(row.owner) : row.owner===null));
      // New, unowned footballers can be absent from the saved prediction pool.
      if (!q) {check(!owned);continue;}
      check(p.team===q.team && p.element_type===q.element_type);
      const holder=owned?byEntry.get(row.owner).id:null;
      if (owned) rosters[holder].push(p.code);
      if (row.status==="a") freeAgents.push(p.code);
      // Ownership status "a" alone also includes unavailable footballers.
      // A locked release or a doubt in Draft is never a verified option.
      if (row.status==="a" && p.status==="a" &&
          [null,100].includes(p.chance_of_playing_next_round)) eligibleAgents.push(p.code);
      ownership.push({code:p.code,status:row.status,owner:holder,owned});
    }
    for (const roster of Object.values(rosters)) {
      check(roster.length===15 && roster.map(c=>classic.get(c).element_type).sort().join()==="1,1,2,2,2,2,2,3,3,3,3,3,4,4,4");
    }
    // Fixed head-to-head schedule and all settled results must still match.
    const key=m=>[m.event,m.entry1,m.entry2].join("/");
    const earlier=new Map(saved.matches.map(m=>[key(m),m]));
    check(earlier.size===saved.matches.length && details.matches.length===earlier.size);
    const matches=details.matches.map(m=>{
      const row={event:m.event,entry1:m.league_entry_1,entry2:m.league_entry_2,started:m.started,finished:m.finished,
        points1:m.league_entry_1_points,points2:m.league_entry_2_points};
      const old=earlier.get(key(row));
      check(old && row.entry1!==row.entry2 && members.has(row.entry1) && members.has(row.entry2) &&
        typeof row.started==="boolean" && typeof row.finished==="boolean" && (!row.finished || row.started) &&
        Number.isSafeInteger(row.points1) && Number.isSafeInteger(row.points2) &&
        (!old.finished || (row.finished && row.points1===old.points1 && row.points2===old.points2)));
      earlier.delete(key(row));
      return row;
    });
    check(earlier.size===0 && index(details.standings,"league_entry").size===members.size);
    const standings=details.standings.map(s=>{
      const row={leagueEntry:s.league_entry,rank:s.rank,played:s.matches_won+s.matches_drawn+s.matches_lost,won:s.matches_won,drawn:s.matches_drawn,
        lost:s.matches_lost,pointsFor:s.points_for,pointsAgainst:s.points_against,total:s.total};
      check(members.has(row.leagueEntry) && Object.values(row).every(Number.isSafeInteger) &&
        id(row.rank) && row.rank<=members.size && row.total===3*row.won+row.drawn && row.played<=38);
      // matches_played can lag the settled fixtures. Rebuild all totals.
      const games=matches.filter(m=>m.finished && [m.entry1,m.entry2].includes(row.leagueEntry))
        .map(m=>m.entry1===row.leagueEntry?[m.points1,m.points2]:[m.points2,m.points1]);
      check(row.played===games.length && row.won===games.filter(([a,b])=>a>b).length &&
        row.drawn===games.filter(([a,b])=>a===b).length &&
        row.pointsFor===games.reduce((s,[a])=>s+a,0) && row.pointsAgainst===games.reduce((s,[,b])=>s+b,0));
      return row;
    });
    return {fetched_at:new Date(at).toISOString(),game:{current_event:gw,next_event:next,waivers_processed:game.waivers_processed,
        marketIdle:game.processing_status==="n"},
      league:{scoring:"h",transaction_mode:mode},me:{leagueEntryId:owner},events,entries,rosters,ownership,freeAgents,eligibleAgents,matches,standings};
  } catch {throw new Error("Draft check unavailable");}
  finally {agent.destroy();}
}
module.exports={fetchDraft};
