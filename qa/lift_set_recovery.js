// Run the same touch and keyboard workflows in both browser suites in an isolated, fresh Lift context.
module.exports=async function checkSetRecovery(q,T){
  const x=await q.evaluate(()=>{
    switchView('lift');
    const card=()=>document.querySelector('#liftBody [data-add="ga1"]').closest('.ex');
    const button=()=>card().querySelector('[data-del]');
    const count=()=>card().querySelectorAll('.set-row').length;
    const add=()=>card().querySelector('[data-add]').click();
    const remove=()=>button().click();
    const undo=()=>{const b=document.querySelector('#toast .undo:not(:disabled)');if(b)b.click();return !!b;};
    const cell=(i,k)=>card().querySelector('.cell[data-i="'+i+'"][data-f="'+k+'"]');
    const edit=(i,k,v)=>{const c=cell(i,k);c.value=v;c.dispatchEvent(new Event('input',{bubbles:true}));};
    const saved=()=>JSON.parse(localStorage.getItem('cb2_sessions')).find(s=>s.day==='legsA').entries.ga1;
    const logged=()=>+card().querySelector('.set-track').getAttribute('aria-valuenow');
    const out={base:count()};
    edit(0,'r','8');edit(0,'w','50');edit(1,'r','6');edit(1,'w','0');edit(1,'rpe','7');
    out.action=button().innerText.trim();out.aria=button().getAttribute('aria-label');
    remove();edit(0,'r','10');out.undo=undo();
    out.editKept=saved()[0].r==='10'&&cell(0,'r').value==='10';
    out.back=saved()[1]?.rpe==='7'&&cell(1,'w').value==='0'&&logged()===2;
    remove();edit(1,'r','9');edit(1,'w','45');out.undo2=undo();
    out.newKept=saved()[1]?.r==='9'&&cell(1,'w').value==='45'&&!/Restored/.test(document.getElementById('toast').innerText);
    add();const i=out.base;
    edit(i,'r','4');edit(i,'w','65');remove();
    out.gone=count()===i&&!saved()[i]&&logged()===2;
    out.recovered=undo()&&count()===i+1&&saved()[i]?.r==='4'&&logged()===3;
    // A fresh open knows about saved sets but starts without the in-memory empty-row counters.
    _extraRows={};renderLiftDay();add();
    out.grew=count()===i+2;remove();out.shrank=count()===i+1&&saved()[i]?.w==='65';
    // Backups can hold numeric zero instead of the string entered on a phone.
    findLiftSession('legsA').entries.ga1[i]={r:8,w:0,rpe:0};DB.save();renderLiftDay();
    out.zeroShown=cell(i,'w').value==='0'&&cell(i,'rpe').value==='0';
    card().querySelector('.chk[data-i="'+i+'"]').click();out.zeroTick=restShown();restStop();
    remove();out.zeroUndo=undo()&&saved()[i]?.w===0&&cell(i,'w').value==='0';
    findLiftSession('legsA').entries.ga1=[];DB.save();renderLiftDay();
    edit(2,'r','5');edit(2,'w','25');
    const dense=()=>{const a=saved();return a.length===3&&a.every(x=>x!=null)&&a[2].w==='25'&&logged()===1;};
    out.late=dense();remove();out.lateUndo=undo()&&dense();
    return out;
  });
  T('Lift Undo restores the cleared bodyweight set and RPE without reverting another set',x.undo&&x.editKept&&x.back,JSON.stringify(x));
  T('Lift Undo protects a new entry in the same row',x.undo2&&x.newKept,JSON.stringify(x));
  T('Lift Remove clears a filled extra row in one tap and Undo recovers it',x.gone&&x.recovered,JSON.stringify(x));
  T('Lift Add and Remove work on the first tap after reopening a longer session',x.grew&&x.shrank,JSON.stringify(x));
  T('Lift imported numeric zeros survive redraw, the bodyweight rest tick and Undo',x.zeroShown&&x.zeroTick&&x.zeroUndo,JSON.stringify(x));
  T('Lift restoring set three with two blank rows keeps a dense log and just one set counted',x.late&&x.lateUndo,JSON.stringify(x));
  T('Lift names the target set on screen and the exercise for screen readers',x.action==='Remove B1'&&/B1, set 2, .+/i.test(x.aria),JSON.stringify(x));
  // The action label changes on redraw, but Enter must keep focus on this exercise's Remove button.
  for(const ex of ['ga2','ga1']){
    const before=await q.evaluate(ex=>{
      if(ex==='ga2')document.querySelector('[data-add="ga2"]').click();
      const b=document.querySelector('#liftBody [data-del="'+ex+'"]');
      b.focus();
      return {focused:document.activeElement===b,label:b.getAttribute('aria-label'),rows:b.closest('.ex').querySelectorAll('.set-row').length};
    },ex);
    await q.keyboard.press('Enter');
    const after=await q.evaluate(ex=>{
      const b=document.querySelector('#liftBody [data-del="'+ex+'"]');
      return {focused:document.activeElement===b,label:b.getAttribute('aria-label'),rows:b.closest('.ex').querySelectorAll('.set-row').length,
        logged:+b.closest('.ex').querySelector('.set-track').getAttribute('aria-valuenow')};
    },ex);
    const changed=ex==='ga2'?after.rows===before.rows-1:after.rows===before.rows&&after.logged===0;
    T('Lift Enter keeps focus on the same Remove button after deleting '+(ex==='ga2'?'a second exercise’s extra row':'the last logged set'),
      before.focused&&after.focused&&changed&&before.label!==after.label,JSON.stringify({before,after}));
  }
};
