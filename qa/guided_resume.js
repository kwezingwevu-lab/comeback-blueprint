// Fresh Saturday session, after the first exercise and before the second.
module.exports=async function checkGuidedResume(q,T){
  const result=await q.evaluate(()=>{
    const click=s=>document.querySelector(s).click();
    const cell=(i,k)=>document.querySelector('#liftBody .cell[data-ex="ga1"][data-i="'+i+'"][data-f="'+k+'"]');
    const edit=(i,k,v)=>{const e=cell(i,k);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));};
    click('#view-home .cta');click('#liftSetH');click('#locSeg [data-loc="home"]');
    edit(0,'r','8');edit(0,'w','20');edit(0,'r','10');edit(1,'r','9');edit(1,'w','22');
    click('.tab[data-view="home"]');
    const cta=document.querySelector('#view-home .cta').textContent;
    click('#view-home .cta');
    const button=[...document.querySelectorAll('#liftBody button')].find(b=>b.textContent.includes('Guide me'));
    button.click();
    const index=document.querySelector('#liftBody .ex .cell').dataset.ex;
    const prev=document.querySelector('#liftBody [onclick="guidedStep(-1)"]');
    const enabled=!!prev&&!prev.disabled;if(enabled)prev.click();
    const values=[cell(0,'r')?.value,cell(0,'w')?.value,cell(1,'r')?.value,cell(1,'w')?.value];
    return {cta,index,enabled,values};
  });
  T('Guide me after Continue opens the first unlogged exercise',/Continue Legs A.*1 of 8/.test(result.cta)&&result.index==='ga2',JSON.stringify(result));
  T('Prev from the resumed exercise shows both sets and their edits',result.enabled&&result.values.join(',')==='10,20,9,22',JSON.stringify(result));
};
