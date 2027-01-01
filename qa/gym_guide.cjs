// This function runs in a clean page in Chromium and WebKit. Keep it self-contained.
module.exports = async function gymGuideProbe() {
  const one = s => document.querySelector(s);
  const rows = s => [...document.querySelectorAll(s)];
  const act = s => { const b = one(s); if (!b) throw Error('Missing ' + s); b.click(); };
  const set = (s, v, evt = 'change') => {
    const el = one(s);
    el.value = v;
    if (el.value !== v) throw Error('Invalid option ' + v);
    el.dispatchEvent(new Event(evt, {bubbles:true}));
  };
  const wait = async condition => {
    for (let i=0; i<100; i++) {
      if (condition()) return;
      await new Promise(r=>setTimeout(r,50));
    }
    throw Error('Timeout ' + condition);
  };
  const snapshot = () => JSON.stringify([LOC, curDay, DB.sessions, DB.profile, Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])]);
  const checks = [];
  const test = (label, ok) => { if (!ok) throw Error(label); checks.push(label); };
  try {
    switchView('lift');
    await wait(()=>one('#gg-lift'));
    const before = snapshot();
    act('#gg-lift');
    await wait(()=>one('.fn-row') && one('#ggMap canvas'));
    const site = one('#fnSheet a.gg-site');
    test('Opt-in link',site.href==='https://thegymguide.github.io/' && site.relList.contains('noreferrer') && !one('#fnSheet iframe'));
    test('Offline library',_fn.d.r.length>=640 && one('#fnMus').options.length===18);
    test('Dialog fits',one('#fnSheet').scrollWidth <= one('#fnSheet').clientWidth+1 && one('#ggMain').scrollWidth<=one('#ggMain').clientWidth+1);
    act('#ggTurns [data-face=side]');
    test('Turn',one('#ggTurns [data-face=side]').getAttribute('aria-pressed')==='true');
    set('#ggGear','Barbell');
    set('#ggQuery',' BENCH-press ','input');
    test('Kit and phrase',one('.gg-move b').textContent==='Barbell Bench Press' && rows('.fn-row small').every(x=>x.textContent.includes('Barbell')));
    act('.gg-move');
    test('Session scoped to gym',one('.gg-last')?.textContent.includes('40 kg × 8 reps'));
    act('.gg-tools [data-go]');
    test('Play',_fn.player.h.playing());
    act('.gg-tools [data-slow]');
    act('.gg-tools [data-step]');
    test('Step and slow',!_fn.player.h.playing() && one('.gg-tools [data-slow]').getAttribute('aria-pressed')==='true');
    set('#ggQuery','nomatchhere','input');
    test('Empty and stop',!_fn.player && one('.gg-empty') && !one('.gg-move'));
    act('#ggReset');
    set('#fnMus','chest');
    act('#fnKit [data-h="1"]');
    test('Home swap',one('.gg-move b').textContent===HOME_SUB.pa1.n && !one('#ggGear option[value=Barbell]'));
    act('.gg-move');
    test('Home history separate',!one('.gg-last') && one('.gg-extra p')?.textContent===HOME_SUB.pa1.h);
    act('#fnKind [data-k="3"]');
    set('#ggDay','pushA');
    test('Day filter',rows('.gg-move').length===GYM.pushA.ex.length && !one('.fn-row') && !one('#ggDay').hidden);
    set('#ggDay','extras');
    set('#fnMus','biceps');
    test('Optional curls',rows('.gg-move').length===1 && _fn.plan[0].e.id==='x3');
    act('#ggReset');
    for (const k of [1,2]) {
      act('#fnKind [data-k="'+k+'"]');
      test('Library section '+k,one('.fn-row') && !one('.gg-move'));
      act('.fn-row');
      test('Steps '+k,!one('.fn-steps').hidden && one('.fn-steps li'));
    }
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    test('Close and restore focus',!one('#fnWrap') && !_fn.map && document.activeElement.id==='gg-lift');
    test('Workout untouched',before===snapshot());
    switchView('guide');
    await wait(()=>one('#gg-guide'));
    act('#gg-guide');
    act('[data-gg-tool=fuel]');
    await wait(()=>one('#view-fuel.active #likeCard [data-like=chicken]'));
    act('#likeCard [data-like=chicken]');
    test('Meal finder',one('#likeOut .meal-n'));
    return {ok:true, checks:checks.length};
  } catch (e) {
    return {ok:false, error:String(e.message), passed:checks.length};
  }
};
module.exports.seed = {cb2_sessions:[{id:'gg-history',dateISO:'2026-12-22',day:'pushA',loc:'gym',entries:{pa1:[{r:'8',w:'40'}]}}]};
