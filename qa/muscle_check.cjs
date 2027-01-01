// Executed inside a dedicated offline test page shared by both engines.
module.exports=async function muscleCheckProbe(){
  const q=s=>document.querySelector(s),click=s=>q(s).click();
  const wait=async f=>{for(let i=0;i<100;i++){if(f())return;await new Promise(r=>setTimeout(r,40));}throw Error("timed out "+f);};
  const ok=(pass,msg)=>{if(!pass)throw Error(msg);};
  try{
    switchView("lift");
    const snap=()=>JSON.stringify([DB.profile,DB.sessions,LOC,curDay,Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])]);
    const before=snap();
    // A small phone can fall back to a tall, narrow 2D map. Test real rendered
    // IDs, including a tap just beside the thigh and a distant miss.
    const slot=document.createElement("div"),seen=[];
    slot.style.cssText="position:fixed;left:0;top:0;width:133px;height:355px;visibility:hidden";
    document.body.appendChild(slot);
    const body=ggFlat(slot,gmMeshData(),key=>seen.push(key));
    try{
      const cv=slot.querySelector("canvas"),r=cv.getBoundingClientRect();
      const hit=(x,y)=>cv.dispatchEvent(new PointerEvent("click",{pointerType:"touch",clientX:r.left+r.width*x,clientY:r.top+r.height*y}));
      hit(.02,.02);hit(.45,.56);
      ok(seen.length===1&&seen[0]==="quads","small canvas touch radius");
    }finally{if(body)body.destroy();slot.remove();}
    click("#mc-lift");
    await wait(()=>q("#ggMap canvas"));
    ok(q(".mc-sheet a").href==="https://muscle-check.justabbey64.chatgpt.site/"&&q(".mc-sheet a").relList.contains("noreferrer"),"source");
    ok(q("#mcMain").scrollWidth<=q("#mcMain").clientWidth+1,"setup fits");
    click("#mcClear");
    ok(q("#mcBuild").disabled,"empty selection");
    click('[data-muscle="chest"]');click('[data-part="1"]');click('[data-muscle="glutes"]');
    ok(_mc.target.join()==="chest,glutes","two targets");
    click('[data-mc-key="goal"][data-mc-choice="1"]');
    click('[data-mc-key="level"][data-mc-choice="1"]');
    click('[data-mc-key="kit"][data-mc-choice="2"]');
    click('[data-mc-key="days"][data-mc-choice="5"]');
    click("#mcBuild");
    ok(_mc.plan.week.length===5&&_mc.plan.summary==="Strength · Experienced · Full gym","settings");
    ok(q("#mcMain").scrollWidth<=q("#mcMain").clientWidth+1,"plan fits");
    click("#mcSession [data-idx]");
    ok(q("#mcSession .gg-extra p").textContent===MC_MOVES.chest[2].cue&&q(".gg-demo canvas")&&!q(".gg-last"),"demo without previous loads");
    click('#mcDays [data-day="6"]');
    ok(!_fn.player&&q("#mcSession").textContent.includes("Recovery"),"recovery clears playback");
    click("#mcTextBtn");
    const file=q("#mcPlain").value;
    ok(MC_DAY.every(d=>file.includes(d.toUpperCase()))&&file.includes("Machine chest press")&&!file.includes("cb2_"),"complete plain text");
    click("#mcEdit");click("#mcAll");
    ok(_mc.target.length===16&&_mc.days===5,"edit");
    let profiles=0;
    for(const target of [...MC_ALL.map(m=>[m]),MC_ALL,...MC_AREAS,MC_BASE])for(const days of MC_OPT.days)
    for(const kit of [0,1,2])for(const goal of [0,1,2])for(const level of [0,1]){
      const p=mcBuild({target,days,kit,goal,level}),totals={};
      ok(p.week.length===days&&target.every(m=>p.total[m]>0),"coverage");
      for(const d of p.week){
        ok(d.items.length>0&&d.items.length<=8&&new Set(d.items.map(r=>r.m)).size===d.items.length,"duplicates");
        for(const x of d.items){
          ok(x.move===MC_MOVES[x.m][kit]&&x.sets>0&&x.sets<=3,"equipment or volume");
          ok(!p.week.some(e=>Math.abs(e.d-d.d)===1&&e.items.some(y=>x.m===y.m)),"recovery");
          totals[x.m]=(totals[x.m]||0)+x.sets;
        }
      }
      ok(Object.keys(totals).every(m=>totals[m]===p.total[m])&&Object.values(totals).reduce((a,b)=>a+b,0)===p.sets,"set counts");
      profiles++;
    }
    document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
    ok(!q("#fnWrap")&&document.activeElement.id==="mc-lift"&&before===snap(),"close and workout isolation");
    click("#gg-lift");click("#mcLink");ok(q(".mc-sheet"),"Gym Guide entry");
    click("#fnClose");
    switchView("guide");click("#mc-guide");ok(q(".mc-sheet"),"Guide entry");click("#fnClose");
    return {ok:true,profiles};
  }catch(e){return {ok:false,err:String(e.message)};}
};
