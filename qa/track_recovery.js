// Fresh page in each engine. Delete buttons must act on the exact row that was drawn.
module.exports=async function checkTrackRecovery(q,T){
  const x=await q.evaluate(()=>{
    const sel=s=>document.querySelector(s),click=s=>sel(s).click();
    const type=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));};
    const stored=k=>JSON.parse(localStorage.getItem('cb2_'+k));
    const undo=()=>click('#toast.show .undo:not(:disabled)');
    const pane=k=>click('.track-tabs button[data-tp="'+k+'"]');
    const today=todayISO(),prev=dateAdd(today,-1),older=dateAdd(today,-2),out={};
    switchView('track');
    const weigh=(d,v)=>{type('wDate',d);type('wVal',v);click('#wAdd');};
    weigh(prev,'80');weigh(prev,'81');
    DB.weight.push({date:today,v:82});syncWeight();DB.save();undo();
    out.newWeight=stored('weight').length===2&&stored('weight').some(x=>x.date===prev&&x.v===80)&&stored('profile').weight===82;
    weigh(prev,'85');DB.weight=DB.weight.map(x=>x.date===prev?{date:prev,v:86}:x);DB.save();undo();
    out.weightConflict=stored('weight').some(x=>x.date===prev&&x.v===86)&&!/Restored/.test(sel('#toast').textContent);
    DB.weight=[{date:today,v:83},{date:today,v:84}];syncWeight();DB.save();renderWeight();
    click('#wList [data-delw]');out.weightOne=stored('weight').length===1&&stored('profile').weight===83;
    DB.weight.push({date:older,v:82});DB.save();undo();
    out.weightBack=stored('weight').length===3&&stored('profile').weight===84&&stored('weight').some(x=>x.date===older);
    pane('measure');type('meDate',prev);type('meWaist','86');type('meNeck','38,5');click('#meAdd');
    out.clear=sel('#meNeck').value===''&&stored('measure')[0].neck===38.5;
    type('meDate',today);type('meArm','36');click('#meAdd');
    out.neck=!('neck' in stored('measure').find(x=>x.date===today));
    DB.measure.push({date:today,waist:85});DB.save();renderMeasure();
    click('#meList [data-delme]');out.tapeOne=stored('measure').length===2&&stored('measure').some(x=>x.arm===36);
    DB.measure.push({date:older,arm:35});DB.save();undo();
    out.tapeBack=stored('measure').length===4&&stored('measure').some(x=>x.arm===35)&&stored('measure').some(x=>x.waist===85);
    click('#meList [data-delme]');DB.measure=DB.measure.filter(x=>x.date!==today);DB.measure.push({date:today,neck:39});DB.save();undo();
    out.tapeConflict=stored('measure').filter(x=>x.date===today).length===1&&stored('measure').some(x=>x.neck===39)&&!/Restored/.test(sel('#toast').textContent);
    const lift=w=>({date:today,lift:'Bench Press',w,r:5});
    DB.lifts=[lift(55),lift(60)];DB.save();pane('strength');
    const b=sel('#liftList [data-dell]');DB.lifts.unshift(lift(50));DB.save();b.click();
    out.liftOne=stored('lifts').map(x=>x.w).join(',')==='50,55';
    DB.lifts.push(lift(65));DB.save();undo();
    out.liftBack=stored('lifts').map(x=>x.w).join(',')==='50,55,60,65';
    pane('weight');type('wVal','88');click('#wAdd');
    // Another tab writes before the debounced storage handler has redrawn the list.
    localStorage.setItem('cb2_weight',JSON.stringify([{date:today,v:89}]));
    localStorage.setItem('cb2_profile',JSON.stringify({...DB.profile,weight:89}));
    const changed=()=>window.dispatchEvent(new StorageEvent('storage',{key:'cb2_weight'}));
    changed();undo();
    out.pendingUndo=stored('weight')[0].v===89&&DB.profile.weight===89&&!/Restored/.test(sel('#toast').textContent);
    type('wVal','87');
    localStorage.setItem('cb2_weight',JSON.stringify([{date:today,v:90}]));
    changed();click('#wAdd');
    out.pendingSave=stored('weight')[0].v===90&&sel('#wVal').value==='87';
    click('#wAdd');out.retry=stored('weight').some(x=>x.date===prev&&x.v===87)&&stored('weight').some(x=>x.date===today&&x.v===90)&&sel('#wVal').value==='';
    return out;
  });
  const checks=[
    ['Undo a changed weigh-in keeps a newer day and its profile weight',x.newWeight],
    ['Undo leaves a replacement weigh-in alone and reports the conflict',x.weightConflict],
    ['Deleting a weigh-in targets one row even when two share a date',x.weightOne],
    ['Undo restores that row and keeps a later addition',x.weightBack],
    ['Saving a neck measurement clears the field and keeps the decimal',x.clear],
    ['Entering an arm on a different day never carries yesterday’s neck over',x.neck],
    ['Deleting a tape row leaves the other row on that date',x.tapeOne],
    ['Undo restores the tape row without erasing a later log',x.tapeBack],
    ['A new tape entry on the same date takes priority over Undo',x.tapeConflict],
    ['A changed list cannot redirect Delete to another strength test',x.liftOne],
    ['Undo puts the deleted strength test back and keeps a new one',x.liftBack],
    ['A pending change in another tab survives Undo',x.pendingUndo],
    ['A pending change in another tab survives Save and leaves the draft',x.pendingSave],
    ['The draft saves on a fresh press against the updated list',x.retry]
  ];
  for(const [name,ok] of checks)T('Track '+name,ok,JSON.stringify(x));
};
