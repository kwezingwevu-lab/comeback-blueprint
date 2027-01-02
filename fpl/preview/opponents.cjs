"use strict";
// Private, read-only scouting. Every host and entry comes from the fixed
// owner's published league membership. Browser requests never specify a URL.
const https = require("node:https");
const {randomBytes} = require("node:crypto");
const valid = n => Number.isSafeInteger(n) && n > 0;
const clean = s => typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,"").trim().slice(0,85) : "";
function check(ok) { if (!ok) throw new Error("Opponent data unavailable"); }
const api = "https://fantasy.premierleague.com/api/";
const agent = new https.Agent({proxyEnv:process.env, maxSockets:6, keepAlive:true, timeout:12000});
function read(path,revalidate=false) {
  return new Promise((resolve,reject)=>{
    const headers={Accept:"application/json"};
    if(revalidate)headers["Cache-Control"]="no-cache";
    const req=https.get(api+path, {agent,signal:AbortSignal.timeout(12000),headers}, async res=>{
      try{
        const now=Date.now(), age=Number(res.headers.age||0), stamp=Date.parse(res.headers.date);
        check(res.statusCode===200 && /^application\/json\b/i.test(res.headers["content-type"]) &&
          Number.isSafeInteger(age) && age>=0 && stamp<=now+60000);
        const chunks=[];let n=0;
        for await (const part of res) {
          n+=part.length;check(n<=5242880);chunks.push(part);
        }
        check(res.complete);
        resolve({data:JSON.parse(Buffer.concat(chunks).toString("utf8")),at:Math.min(stamp,now)-age*1000});
      }catch{res.destroy();reject(new Error("Source unavailable"));}
    });
    req.on("error",()=>reject(new Error("Source unavailable")));
  });
}
async function mapLimit(items,workers,fn) {
  const result=[];let cursor=0;
  await Promise.all(Array.from({length:Math.min(items.length,workers)},async()=>{
    while(cursor<items.length){
      const i=cursor++;
      try{result[i]=await fn(items[i],i);}catch{result[i]=null;}
    }
  }));
  return result;
}
function parseTable(g,pages,owner,gw,now,allowSkew) {
  check(valid(g.id) && valid(g.rank_count) && pages.length===Math.ceil(g.rank_count/50) && pages.every(Boolean));
  const stamp=pages[0].data.last_updated_data;
  const ids=new Set(),standings=[];
  for(const [i,{data}] of pages.entries()){
    const st=data.standings;
    const t=Date.parse(data.last_updated_data);
    check(t<=now+60000 && now-t<86400000 && (allowSkew || data.last_updated_data===stamp));
    check(data.league.id===g.id && st.page===i+1 &&
      st.has_next===(i<pages.length-1) && Array.isArray(st.results) &&
      st.results.length===Math.min(50,g.rank_count-50*i));
    for(const x of st.results){
      check(valid(x.entry)&&!ids.has(x.entry)&&valid(x.rank)&&Number.isSafeInteger(x.total));
      ids.add(x.entry);
      standings.push({entry:x.entry,entry_name:clean(x.entry_name)||"Team at rank "+x.rank,
        total:x.total,rank:x.rank,last_rank:Number.isSafeInteger(x.last_rank)?x.last_rank:null,
        event_total:Number.isSafeInteger(x.event_total)?x.event_total:null});
    }
  }
  check(ids.has(owner) && standings.length===g.rank_count);
  const rank=standings.find(x=>x.entry===owner).rank;
  return {id:g.id,name:clean(g.name),rank,size:standings.length,start:valid(g.start_event)?g.start_event:null,event:gw,at:stamp,standings};
}
function table(g,pages,owner,gw,now) {
  return parseTable(g,pages,owner,gw,now,false);
}
// FPL stamps pages from the same standings update up to one second
// apart. Accept this only when two complete, separately fetched tables
// agree on every displayed field of every row, in exactly the same order.
function confirmedTable(g,first,second,owner,gw,now) {
  const stamps=[...first,...second].map(p=>Date.parse(p?.data?.last_updated_data));
  const earliest=Math.min(...stamps);
  check(Math.max(...stamps)-earliest<=1000);
  const a=parseTable(g,first,owner,gw,now,true);
  const b=parseTable(g,second,owner,gw,now,true);
  check(JSON.stringify(a.standings)===JSON.stringify(b.standings));
  return {...b,at:new Date(earliest).toISOString(),confirmedTwice:true};
}
async function tables(groups,owner,gw,get=read) {
  const jobs=[], batches=groups.map(()=>[]);
  groups.forEach((g,i)=>{
    if(valid(g.id) && valid(g.rank_count) && g.rank_count<=5000)
      for(let page=1;page<=Math.ceil(g.rank_count/50);page++) jobs.push({i,page});
  });
  check(jobs.length<=250);
  async function load(tasks,revalidate) {
    const results=await mapLimit(tasks,5,({i,page})=>get(
      "leagues-classic/"+groups[i].id+"/standings/?page_standings="+page+(revalidate?"&format=json":""),revalidate));
    tasks.forEach(({i,page},k)=>{batches[i][page-1]=results[k];});
  }
  const checked=(g,i)=>{try{return table(g,batches[i],owner,gw,Date.now());}catch{return null;}};
  await load(jobs,false);
  const accepted=groups.map(checked);
  // A failed request needs only the missing page. A mixed publication or
  // invalid table needs one coherent re-read of that league, including page 1.
  const missing=batches.map(pages=>pages.some(p=>!p));
  const retry=jobs.filter(({i,page})=>!accepted[i] && (!missing[i] || !batches[i][page-1]));
  if(!retry.length)return accepted.filter(Boolean);
  const first=batches.map(pages=>pages.slice());
  await load(retry,true);
  return groups.map((g,i)=>{
    const exact=accepted[i]||checked(g,i);
    if(exact || missing[i])return exact;
    try{return confirmedTable(g,first[i],batches[i],owner,gw,Date.now());}catch{return null;}
  }).filter(Boolean);
}
function squad(row,gw,players) {
  const picks=row.picks;
  check(row.entry_history.event===gw&&Array.isArray(picks)&&picks.length===15&&
    new Set(picks.map(p=>p.position)).size===15 && new Set(picks.map(p=>p.element)).size===15 &&
    picks.filter(p=>p.is_captain===true).length===1);
  const roles=[0,0,0,0,0];
  const view=picks.map(p=>{
    const role=players.get(p.element);
    check(valid(p.element)&&valid(p.position)&&p.position<=15&&valid(role)&&role<=4&&
      typeof p.is_captain==="boolean"&&Number.isInteger(p.multiplier)&&p.multiplier>=0&&p.multiplier<=3);
    roles[role]++;
    return {element:p.element,position:p.position,is_captain:p.is_captain,multiplier:p.multiplier};
  });
  check(roles.join()==="0,2,5,5,3");
  const chip=row.active_chip;
  check(chip===null||["wildcard","freehit","3xc","bboost"].includes(chip));
  return {event:gw,picks:view,active_chip:chip};
}

function projectedHistory(history,gw) {
  check(Array.isArray(history.current) && history.current.length>0 && Array.isArray(history.chips));
  const weeks=new Set();
  const gws=history.current.map(r=>{
    check(valid(r.event)&&r.event<=gw&&!weeks.has(r.event)&&Number.isSafeInteger(r.points)&&
      Number.isSafeInteger(r.event_transfers_cost)&&r.event_transfers_cost>=0&&r.event_transfers_cost%4===0);
    weeks.add(r.event);
    return [r.event,r.points,r.event_transfers_cost];
  });
  const chips=history.chips.filter(c=>valid(c.event)&&c.event<=gw&&
    ["wildcard","freehit","3xc","bboost"].includes(c.name)).map(c=>({event:c.event,name:c.name}));
  return {gws,chips};
}

// The Draft service validates several independently cached feeds. Honour
// the oldest one's lifetime even if loading the Classic tables took time.
function timedBoard(board,now) {
  const draft=board.payload.draft;
  const fetched=Date.parse(draft?.fetched_at);
  const usable=draft && fetched<=now && now-fetched<600000;
  const until=Math.min(board.end,board.until??Infinity,usable?Math.min(now+300000,fetched+600000):now+900000);
  check(now<until);
  return {...board,until,payload:{...board.payload,draft:usable?draft:null,expires:new Date(until).toISOString()}};
}

async function collectBoard(live) {
  const owner=live.entry.id,event=live.next_event,gw=event+1;
  check(valid(owner)&&valid(event)&&event<38);
  const [main,boot]=await Promise.all([read("entry/"+owner+"/?format=json"),read("bootstrap-static/")]);
  const data=main.data,events=boot.data.events;
  const current=events.filter(e=>e.is_current===true),upcoming=events.filter(e=>e.is_next===true);
  check(current.length===1 && upcoming.length===1);
  const week=current[0],next=upcoming[0];
  const start=Date.parse(week.deadline_time),end=Date.parse(next.deadline_time);
  const season=k=>{
    const saved=live.events.filter(e=>e.id===k),remote=events.filter(e=>e.id===k);
    return saved.length===1 && remote.length===1 && Number.isFinite(Date.parse(saved[0].deadline_time)) &&
      saved[0].deadline_time===remote[0].deadline_time;
  };
  check(data.id===owner&&data.current_event===event&&week.id===event&&next.id===gw&&[1,event,gw,38].every(season)&&
    Date.now()>=start&&Date.now()<end&&Math.min(main.at,boot.at)>=Math.max(start,Date.now()-900000));
  const players=new Map(live.elements.map(p=>[p.id,p]));
  const roles=new Map(), flagged=[];
  for(const p of boot.data.elements){
    const prior=players.get(p.id);
    if (!prior||prior.code!==p.code||prior.team!==p.team||prior.element_type!==p.element_type) continue;
    roles.set(p.id,p.element_type);
    if (p.status!=="a" || (p.chance_of_playing_next_round!=null&&p.chance_of_playing_next_round<100)) flagged.push(p.id);
  }
  for(const id of players.keys())if(!roles.has(id))flagged.push(id);
  const groups=data.leagues.classic.filter(g=>g.league_type==="x"&&g.scoring==="c");
  check(groups.length>0&&new Set(groups.map(g=>g.id)).size===groups.length);
  const [leagues,draft,fixtures,picks]=await Promise.all([
    tables(groups,owner,event),
    require("./draft-feed.cjs").fetchDraft(live).catch(()=>null),
    require("./cup-collect.cjs").collect(live).catch(()=>null),
    read("entry/"+owner+"/event/"+event+"/picks/?format=json").then(r=>{
      check(r.at>=start);return squad(r.data,event,roles);
    }).catch(()=>null)
  ]);
  check((leagues.length || draft || fixtures) && Date.now()<end);
  const ids=new Set(leagues.flatMap(l=>l.standings.map(s=>s.entry)));
  for (const row of [...(fixtures?.cups||[]),...(fixtures?.h2h||[])]) if(valid(row.opponent)) ids.add(row.opponent);
  for (const t of fixtures?.tables||[]) for (const row of t.standings) if(valid(row.entry)) ids.add(row.entry);
  ids.delete(owner);
  const access=new Map(), tokens={};
  for (const id of ids) {
    const token=randomBytes(12).toString("hex");
    tokens[id]=token;
    access.set(token,id);
  }
  return timedBoard({access,roles,start,end,payload:{event,gw,checked:new Date().toISOString(),deadline:next.deadline_time,
    asOf:new Date(boot.at).toISOString(),flagged,expected:groups.length,leagues,draft,fixtures,picks,tokens}},Date.now());
}
async function fetchScout(board,id) {
  const {event}=board.payload;
  check(valid(id) && board.access.get(board.payload.tokens?.[id])===id &&
    Date.now()>=board.start && Date.now()<board.end);
  const prefix="entry/"+id+"/";
  const current=k=>read(prefix+"event/"+k+"/picks/?format=json").then(r=>{
    if(k===event)check(r.at>=board.start);
    return squad(r.data,k,board.roles);
  });
  const [picks,last,h]=await Promise.all([current(event),event>1?current(event-1).catch(()=>null):null,
    read(prefix+"history/?format=json").catch(()=>null)]);
  const past=h&&h.at>=board.start?projectedHistory(h.data,event):{gws:[],chips:[]};
  let prevPicks=null;
  if(last?.active_chip==="freehit"&&event>2) prevPicks=(await current(event-2).catch(()=>null))?.picks||null;
  check(Date.now()<board.end);
  return {event,checked:new Date().toISOString(),picks,
    old:{...past,event:event-1,picks:last?.picks||[],active_chip:last?.active_chip||null,
      prevPicks,prevEvent:prevPicks?event-2:null}};
}
function createOpponents(live,load=collectBoard,lookup=fetchScout,now=Date.now) {
  let current=null,previous=null,pending=null,retry=0;
  // Tokens are short lived and server-assigned. Keep the previous cohort for
  // a tab that is selecting an opponent while another tab refreshes the table.
  let inFlight=0;
  async function getBoard() {
    const t=now();
    if (current&&t<current.until&&t<current.end) return current;
    if (t<retry) return null;
    if (!pending) pending=(async()=>{
      try{
        const board=timedBoard(await load(live),now());
        previous=current;
        current={...board,details:new Map()};
        return current;
      } catch {retry=now()+60000;return null;}
    })().finally(()=>{pending=null;});
    return pending;
  }
  async function find(token){
    if(typeof token!=="string"||!/^[0-9a-f]{24}$/.test(token)) return null;
    const usable=b=>b && (b===current || b===previous) && b.access.has(token) &&
      now()>=b.start && now()<b.end && now()<b.until+900000;
    const board=[current,previous].find(usable);
    if(!board)return null;
    const id=board.access.get(token),details=board.details;
    let item=details.get(token);
    if(!item || now()>=item.until) {
      // Coalesce concurrent reads. Keep outages local to this token and
      // limit upstream fan-out when several tabs open scouts together.
      if(inFlight>=4)return null;
      inFlight++;
      if(details.size>=120) details.delete(details.keys().next().value);
      item={until:board.until+900000};
      item.request=(async()=>{
        try { return await lookup(board,id); }
        catch { item.until=now()+60000; return null; }
        finally { inFlight--; }
      })();
      details.set(token,item);
    }
    const result=await item.request;
    return usable(board) ? result : null;
  }
  return async function handle(req,res) {
    res.setHeader("Cache-Control","private, no-store");
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cross-Origin-Resource-Policy","same-origin");
    res.setHeader("X-Content-Type-Options","nosniff");
    const finish=(status,data)=>{
      if(res.destroyed||res.writableEnded)return;
      res.writeHead(status);
      res.end(data?JSON.stringify(data):undefined);
    };
    const board=req.url==="/fpl/opponents.json";
    if(!board&&req.url!=="/fpl/scout.json")return finish(404);
    if(req.method!=="GET")return finish(405);
    if(req.headers["x-fpl-preview"]!=="opponents"||
      (req.headers["sec-fetch-site"]&&req.headers["sec-fetch-site"]!=="same-origin"))return finish(403);
    const value=board?(await getBoard())?.payload:await find(req.headers["x-fpl-rival"]);
    return value?finish(200,value):finish(204);
  };
}
module.exports={createOpponents,collectBoard,projectedHistory,fetchScout,table,squad};
