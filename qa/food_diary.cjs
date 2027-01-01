// Real offline UI probe, used by both Chromium and WebKit with isolated synthetic logs.
module.exports=async function diaryProbe(){
  const q=s=>document.querySelector(s),press=a=>q('#dj [data-diary="'+a+'"]').click();
  const verify=(ok,label)=>{if(!ok)throw Error(label);};
  const set=(id,v)=>{
    const field=q('#'+id);field.value=v;field.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const status=()=>q('#djAlert').textContent;
  try{
    switchView("home");
    verify(q("#diary-home"),"Home opens the food diary");
    switchView("fuel");q("#diary-fuel").click();
    verify(q("#dj").open,"Fuel opens diary");
    const initial=DB.meals.length;
    press("compose");set("djNote","I had two eggs and 150 g of yoghurt");press("preview");
    verify(!q('[data-diary=log]')&&DB.meals.length===initial,"Unknown foods never log");
    press("new");set("dj-name","<img onerror=alert(1)>");set("dj-source","Per 1 serving, 70 kcal, Protein 6 g, Carbs 1 g, Fat 5 g");
    press("read");press("save");
    verify(!!status()&&!diaryLabels().length,"Reject unsafe names");
    set("dj-name","Egg");set("dj-p","-5");press("save");
    verify(!diaryLabels().length,"Reject negative macros");
    set("dj-p","6");press("save");
    verify(diaryLabels().length===1&&diaryLabels()[0].unit==="serving","Saved known serving");
    press("new");set("dj-name","Yoghurt");set("dj-source","Per 100 g\nEnergy 418,4 kJ\nProtein 10 g\nCarbs 12 g\nFat 2 g\nFibre 3 g");
    press("read");press("save");
    verify(diaryLabels().length===2&&diaryLabels()[1].kcal===100,"Kilojoule conversion");
    press("food");press("compose");press("preview");
    verify(q("#djPreview").textContent.includes("290 kcal")&&DB.meals.length===initial,"No save before approval");
    set("djNote","2 eggs + 150 ml yoghurt");press("preview");
    verify(!q('[data-diary=log]'),"No ml to g guess");
    set("djNote","2 eggs + 0.15 kg yoghurt");press("preview");
    const log=q('[data-diary=log]');log.click();log.click();
    const row=DB.meals[initial];
    verify(DB.meals.length===initial+1&&row.kcal===290&&row.p===27&&row.c===20&&row.f===13&&row.fibre===null,"Exact portions, single commit, absent fibre stays unknown");
    verify(q("#dj").scrollWidth<=q("#dj").clientWidth+1,"Daily diary fits viewport");
    press("remove-"+initial);verify(DB.meals.length===initial,"Remove");
    press("undo");verify(DB.meals.length===initial+1,"Undo");
    press("labels");press("edit-0");set("dj-kcal","85");press("save");
    verify(diaryLabels()[0].kcal===85&&DB.meals[initial].kcal===290,"Past totals survive label corrections");
    press("forget-1");press("forget-1");verify(diaryLabels().length===1&&DB.meals[initial].items[1].name==="Yoghurt","Deletion keeps prior meals intact");
    press("health");set("dj-steps","0");set("dj-rhr","-1");press("healthSave");
    verify(!DB.steps.length,"Invalid values prevent partial changes");
    set("dj-rhr","61");set("dj-sleep","7.5");set("dj-weight","82.4");press("healthSave");
    verify(DB.steps[0].n===0&&DB.rhr[0].bpm===61&&DB.sleep[0].h===7.5&&DB.profile.weight===82.4,"Shared readings and explicit zero");
    press("week");verify(q("#djMain").textContent.includes("1 of 7 days logged"),"Missing readings excluded");
    press("quarter");verify(q("#dj .djRecord")&&document.querySelectorAll("#dj .djRecord").length===90,"90 days");
    press("food");press("prev");verify(!q("#dj .djMeal"),"A different day");
    press("today");verify(q("#dj .djMeal"),"Return to today");
    const raw=backupJSON(),restored=parseBackup(raw);
    verify(restored.ok&&restored.data.cb2_health.labels[0].kcal===85&&restored.data.cb2_meals[initial].kcal===290,"JSON restore round trip");
    const malformed=JSON.parse(raw);malformed.cb2_health.labels[0].name="<svg>";verify(!parseBackup(JSON.stringify(malformed)).ok,"Restore refuses unsafe labels");
    const corrupt=JSON.parse(raw);corrupt.cb2_meals[initial].c=210;verify(!parseBackup(JSON.stringify(corrupt)).ok,"Restore refuses inconsistent totals");
    const closed=new Promise(resolve=>q("#dj").addEventListener("close",resolve,{once:true}));press("close");await closed;
    reloadDB();verify(DB.health.labels.length===1&&DB.meals[initial].p===27,"Reload labels and diary");
    return {ok:true};
  }catch(e){return {ok:false,error:String(e.message).slice(0,160)};}
};
