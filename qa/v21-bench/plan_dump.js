// node plan_dump.js <app.html> <iso> : weekly sets by muscle and region, per-day exercise list with sets, session minutes
const puppeteer=require('/home/user/comeback-blueprint/node_modules/puppeteer');const path=require('path');
const [app,iso]=process.argv.slice(2);
const MOCK=(iso)=>{const R=Date;const fixed=new R(iso+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;};
(async()=>{const b=await puppeteer.launch({headless:'new',args:['--no-sandbox']});const p=await b.newPage();await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith('file:')||u.startsWith('data:'))r.continue();else r.respond({status:200,contentType:'text/css',body:''});});
await p.evaluateOnNewDocument(MOCK,iso);await p.evaluateOnNewDocument('try{localStorage.clear();}catch(e){}');await p.goto('file://'+path.resolve(app),{waitUntil:'networkidle0'});await new Promise(r=>setTimeout(r,800));
const o=await p.evaluate(()=>{const r={};r.focusLB=focusLB;r.block=currentBlock().name;r.blockPlan=!!blockPlan();r.muscle=muscleSets();r.region=regionSets();
 r.days=GYM_ORDER.concat(Object.keys(GYM).filter(k=>GYM_ORDER.indexOf(k)<0)).map(k=>{const d=GYM[k];let min=null;try{const L=LOC;LOC='gym';min=sessionTimeEstimate(k);LOC=L;}catch(e){min=String(e);}
   return {k,name:d.name,min,ex:d.ex.map(e=>({id:e.id,name:e.name,base:e.sets,now:fxSets(e),tag:fxTag(e),reps:e.reps,cmp:e.cmp?1:0,mus:Object.keys(MUSCLE).filter(g=>MUSCLE[g].includes(e.id)).join('+'),reg:Object.keys(REGION).filter(g=>REGION[g].includes(e.id)).join('+')}))};});
 r.liftdow=typeof LIFT_DOW!=='undefined'?LIFT_DOW:null;r.week=[];for(let i=0;i<7;i++){const d=dateAdd('2026-12-26',i);r.week.push([d,liftKeyFor(d)]);}return r;});
console.log(JSON.stringify(o.muscle));console.log(JSON.stringify(o.region));console.log('focusLB',o.focusLB,'block',o.block,'blockPlan',o.blockPlan,JSON.stringify(o.week));
o.days.forEach(d=>{console.log('\n## '+d.k+' · '+d.name+' · est '+JSON.stringify(d.min));d.ex.forEach(e=>console.log('  '+e.id.padEnd(5)+String(e.base).padStart(2)+' -> '+String(e.now).padStart(2)+' '+(e.tag||'').padEnd(9)+e.reps.padEnd(8)+(e.cmp?'C ':'  ')+e.name.slice(0,34).padEnd(35)+'['+e.mus+'] {'+e.reg+'}'));});
await b.close();})();
