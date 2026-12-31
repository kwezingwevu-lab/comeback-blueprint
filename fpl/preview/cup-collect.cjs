'use strict';
const https = require('node:https');
const id = n => Number.isSafeInteger(n) && n > 0;
const points = n => Number.isSafeInteger(n) && n >= -500 && n <= 10000;
const text = name => typeof name === 'string' ? name.replace(/<[^>]*>|[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,96) : '';
function check(ok, message) {
  if (!ok) throw new Error(message);
}
function get(route,agent,signal,recheck=false) {
  return new Promise((resolve,reject) => {
    const req = https.get('https://fantasy.premierleague.com/api/' + route, {
      agent, signal, headers: {Accept:'application/json','Cache-Control':'no-cache'}
    },async res => {
      try {
        check(res.statusCode===200 && /^application\/json\b/i.test(res.headers['content-type']), 'feed');
        const ts=Date.parse(res.headers.date), age=Number(res.headers.age || 0);
        const now=Date.now(), at=Math.min(now,ts)-age*1000;
        check(Number.isFinite(ts) && Number.isSafeInteger(age) && age >= 0 && ts <= now+60000, 'freshness');
        // Schedules can remain in the public cache much longer than standings.
        // Retry only an expired league page, with one key per five minutes.
        if (at < now-15*60000 && !recheck && route.startsWith('leagues-h2h')) {
          res.destroy();
          resolve(get(route+'&_='+Math.floor(now/300000),agent,signal,true));
          return;
        }
        check(at >= now-15*60000, 'freshness');
        let size=0; const parts=[];
        for await (const part of res) {
          size += part.length;
          check(size<=8*1024*1024, 'size');
          parts.push(part);
        }
        check(res.complete, 'partial');
        resolve({data:JSON.parse(Buffer.concat(parts).toString('utf8')),at});
      } catch(e) { res.destroy(); reject(e); }
    });
    req.once('error',reject);
  });
}

function match(m, label, me, events, cup) {
  check(id(m.event) && events.has(m.event) && (m.entry_1_entry===me)!==(m.entry_2_entry===me),'fixture');
  const a=m.entry_1_entry===me?1:2, b=3-a;
  const opp=m['entry_'+b+'_entry'], team=text(m['entry_'+b+'_name']);
  const average=!cup && opp===null && /^average$/i.test(team) && !m.is_bye;
  check(m.is_bye===true || average || id(opp),'opponent');
  const event=events.get(m.event);
  const row={label,gw:m.event,deadline:event.deadline_time,opponent:id(opp)?opp:null,team,average,
    status:m.is_bye?'bye':'pending',mine:null,theirs:null};
  if (/^(?:Round of [1-9]\d{0,8}|(?:Quarter[ -]?|Semi[ -]?)?Finals?)$/i.test(m.knockout_name)) row.round=m.knockout_name;
  if (event.finished!==true || m.is_bye) return row;
  const mine=m['entry_'+a+'_points'], theirs=m['entry_'+b+'_points'];
  if (!points(mine)||!points(theirs)) return row;
  if (cup || m.is_knockout) {
    // A tied cup result is determined by the published winner, never a score comparison alone.
    if (!id(m.winner) || ![me,opp].includes(m.winner) ||
        (mine!==theirs && ((m.winner===me)!==(mine>theirs)))) return row;
    row.status=m.winner===me?'won':'lost';
  } else {
    const result=mine===theirs?'draw':mine>theirs?'win':'loss';
    const record=(side,outcome)=>['win','loss','draw'].every(key=>m['entry_'+side+'_'+key]===Number(key===outcome));
    if (!record(a,result) || !record(b,({draw:'draw',win:'loss',loss:'win'})[result])) return row;
    row.status=({draw:'draw',win:'won',loss:'lost'})[result];
  }
  return {...row,mine,theirs};
}

async function standings(league,label,read) {
  const result={label,name:text(league.name),knockoutRounds:0,complete:false,standings:[]};
  const seen=new Set();
  for(let page=1;page<=80;page++) {
    let payload;
    try { payload=await read('leagues-h2h/'+league.id+'/standings/?page_standings='+page); }
    catch {break;}
    const {league:info,standings:s}=payload;
    check(info?.id===league.id && info.scoring==='h' && s?.page===page && Array.isArray(s.results) &&
      typeof s.has_next==='boolean' && (!s.has_next || s.results.length>0),'table page');
    if (page===1) result.knockoutRounds=info.ko_rounds??0;
    check(result.knockoutRounds===(info.ko_rounds??0) && Number.isSafeInteger(result.knockoutRounds) &&
      result.knockoutRounds>=0 && result.knockoutRounds<=38,'KO');
    for(const t of s.results) {
      const average=t.entry===null && /^average$/i.test(t.entry_name);
      check((average || id(t.entry)) && !seen.has(t.entry) && id(t.rank) && points(t.points_for) &&
        (t.last_rank==null || t.last_rank===0 || id(t.last_rank)) && t.matches_played<=38 &&
        [t.matches_played,t.matches_won,t.matches_drawn,t.matches_lost,t.total].every(n=>Number.isSafeInteger(n)&&n>=0) &&
        t.matches_played===t.matches_won+t.matches_drawn+t.matches_lost &&
        t.total===3*t.matches_won+t.matches_drawn,'table record');
      seen.add(t.entry);
      const {entry,rank,last_rank,total,matches_played,matches_won,matches_drawn,matches_lost,points_for}=t;
      result.standings.push({entry,entry_name:text(t.entry_name),average,rank,last_rank,total,matches_played,matches_won,matches_drawn,matches_lost,points_for});
    }
    if (!s.has_next) { result.complete=true; break; }
  }
  return result;
}

async function schedule(l,label,me,events,read) {
  const rows=[], used=new Set();
  for (let page=1;page<=4;page++) {
    let s;
    try { s=await read('leagues-h2h-matches/league/'+l.id+'/?entry='+me+'&page='+page); }
    catch (err) {
      if (!rows.length) throw err;
      return {rows:rows.sort((a,b)=>a.gw-b.gw),complete:false};
    }
    check(s?.page===page && Array.isArray(s.results) && typeof s.has_next==='boolean','schedule page');
    for (const m of s.results) {
      check(m.league===l.id && !used.has(m.event),'schedule record');
      used.add(m.event);
      rows.push(match(m,label,me,events,false));
    }
    if (!s.has_next) return {rows:rows.sort((a,b)=>a.gw-b.gw),complete:true};
  }
  throw new Error('schedule length');
}

async function collect(live) {
  const me=live?.entry?.id;
  check(id(me),'owner');
  const agent=new https.Agent({proxyEnv:process.env,maxSockets:5,keepAlive:true});
  const signal=AbortSignal.timeout(65000);
  try {
    const [main,boot]=await Promise.all([get('entry/'+me+'/',agent,signal),get('bootstrap-static/',agent,signal)]);
    const entry=main.data,bootstrap=boot.data;
    const gw=entry.current_event;
    const events=new Map(bootstrap.events.map(e=>[e.id,e]));
    check(entry.id===me && id(gw) && gw<=38 && gw===live.next_event && events.size===38 &&
      bootstrap.events.length===38 && bootstrap.events.filter(e=>e.is_current===true).length===1 &&
      events.get(gw)?.is_current===true,'calendar');
    let prior=0;
    for (let i=1;i<=38;i++) {
      const event=events.get(i), at=Date.parse(event?.deadline_time);
      check(at>prior && (i<=gw || event.finished===false),'calendar');
      prior=at;
    }
    const start=Date.parse(events.get(gw).deadline_time);
    const end=gw<38 ? Date.parse(events.get(gw+1).deadline_time) : Infinity;
    for (const k of new Set([1,gw,Math.min(38,gw+1),38])) {
      const saved=live.events.filter(e=>e.id===k);
      check(saved.length===1 && saved[0].deadline_time===events.get(k).deadline_time,'season');
    }
    check(start<=Math.min(main.at,boot.at) && Date.now()<end,'window');
    const read=async route=>{
      const r=await get(route,agent,signal);
      check(r.at>=start,'previous week');
      return r.data;
    };
    const {classic,h2h,cup_matches}=entry.leagues;
    check([classic,h2h,cup_matches].every(Array.isArray),'competitions');
    check(h2h.every(l=>id(l?.id) && l.scoring==='h') && new Set(h2h.map(l=>l.id)).size===h2h.length,'membership');
    const cups=[], pendingCups=[], coverage=[];
    for(const l of classic.filter(l=>l.has_cup)) {
      const played=id(l.cup_league)?cup_matches.filter(m=>m.league===l.cup_league && m.is_knockout):[];
      if (!played.length) {pendingCups.push(text(l.name));continue;}
      const club=/^team-(\d+)$/.exec(l.short_name);
      const label=l.short_name==='overall'?'Overall Cup': (text(club && bootstrap.teams.find(t=>t.id===Number(club[1]))?.name)||text(l.name))+' Cup';
      const seen=new Set();
      for (const m of played) {
        check(!seen.has(m.event),'duplicate cup');
        seen.add(m.event);
        cups.push(match(m,label,me,events,true));
      }
    }
    cups.sort((a,b)=>a.gw-b.gw);
    coverage.push(cups.length+' published cup ties. '+pendingCups.length+' other cup competitions have no published pairing for this team.');
    const fixtures=[], tables=[];
    const results=await Promise.all(h2h.map(async (l,i)=>{
      const label='H2H '+(i+1);
      const [matches,table]=await Promise.allSettled([schedule(l,label,me,events,read),standings(l,label,read)]);
      return {label,matches,table};
    }));
    for (const {label,matches,table} of results) {
      if (matches.status==='fulfilled') {
        fixtures.push(...matches.value.rows);
        coverage.push(label+' has '+matches.value.rows.length+' published fixtures'+(matches.value.complete?'.':' so far. Schedule incomplete.'));
      } else coverage.push(label+' schedule unavailable.');
      if (table.status==='fulfilled' && table.value.standings.length &&
          (!table.value.complete || table.value.standings.some(s=>s.entry===me))) {
        const t=table.value;
        tables.push(t);
        coverage.push(label+' table has '+t.standings.length+' rows'+(t.complete?'.':' so far. Table incomplete.'));
        if (t.knockoutRounds) coverage.push(label+' includes '+t.knockoutRounds+' knockout rounds. Future opponents depend on qualification.');
      } else coverage.push(label+' standings unavailable.');
    }
    check(Date.now()<end,'window');
    return {checked:new Date(Math.min(main.at,boot.at)).toISOString(),gw,cups,h2h:fixtures,tables,pendingCups,coverage};
  } finally {agent.destroy();}
}
module.exports={collect};
