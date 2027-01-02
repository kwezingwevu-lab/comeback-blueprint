// Both browser suites run this probe without network access.
module.exports=async function moveKitProbe(){
  const q=s=>document.querySelector(s);
  const verify=(ok,label)=>{if(!ok)throw Error(label);};
  const click=s=>q(s).click();
  const set=(s,v)=>{
    const x=q(s);x.value=v;verify(x.value===v,"Unknown option "+v);
    x.dispatchEvent(new Event(x.tagName==="SELECT"?"change":"input",{bubbles:true}));
  };
  try{
    switchView("lift");
    const snapshot=()=>JSON.stringify([DB.profile,DB.sessions,LOC,curDay,Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])]);
    const initial=snapshot();
    click("#gg-lift");set("#ggQuery","press");click("#mkTab");
    verify(q("#ggMain").hidden && !q("#mkMain").hidden && q("#mkTab").getAttribute("aria-pressed")==="true","Separate collection");
    verify(MK_DATA.length===841 && new Set(MK_DATA.map(x=>x[0])).size===841,"Catalog identity");
    verify(MK_DATA.every(x=>/^[a-z0-9-]+$/.test(x[0])&&!/neck|https?:/i.test(JSON.stringify(x))),"Excluded media, URLs and neck movements");
    verify(q(".mk-credit a").href==="https://movekit.com/" && q('.mk-credit a[href="https://creativecommons.org/licenses/by/4.0/"]'),"Attribution");
    verify(q("#mkList").children.length===15,"Bounded opening page");click("#mkMore");
    verify(q("#mkList").children.length===30,"Load next page");
    set("#mkQuery","bb bench press");set("#mkMus","Chest");set("#mkKit","Bench");set("#mkPattern","Push");set("#mkLevel","Intermediate");
    const link=q('#mkList a[href="https://movekit.com/exercises/barbell-bench-press"]');
    verify(link && link.rel.includes("noreferrer") && link.rel.includes("noopener"),"Alias, all four filters, external preview safety");
    const card=link.closest("details");card.querySelector("summary").click();
    verify(card.open && /Triceps/.test(card.textContent) && /Barbell \+ Bench/.test(card.textContent),"Open complete details");
    set("#mkQuery","other-unobtainable-name");verify(q("#mkMore").hidden && q("#mkList .gg-empty"),"Empty state");
    click("#mkReset");verify(q("#mkCount").textContent==="841 of 841 exercises","Reset filters");
    set("#mkQuery","squat");click("#mkGuide");
    verify(q("#ggQuery").value==="press"&&!q("#ggMain").hidden,"Preserve guide state");
    click("#mkTab");verify(q("#mkQuery").value==="squat","Preserve MoveKit state");
    click("#fnClose");verify(initial===snapshot(),"No training, energy or storage changes");
    return {ok:true};
  }catch(err){return {ok:false,err:String(err.message)};}
};
