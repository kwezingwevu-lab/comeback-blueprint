// Contact sheet for the movement demos: node qa/demoshot.js <out.png> <key,key,...|all|prefix*> [view]
// One row per movement: start, a quarter in, the far end, three quarters, then the far end from the side and from the front.
const puppeteer=require('puppeteer'),fs=require('fs'),path=require('path');
(async()=>{const out=process.argv[2]||'demo.png',want=process.argv[3]||'all',view=process.argv[4];
  const dir=path.join(__dirname,'..','src','demo');// DEMO_DATA=fileA.js,fileB.js loads those data files (after the engine) instead of every src/demo/data_*.js
  const files=process.env.DEMO_DATA?[path.join(dir,'exdemo.js')].concat(process.env.DEMO_DATA.split(',').map(f=>path.resolve(f))):['exdemo.js','data_seed.js'].concat(fs.readdirSync(dir).filter(f=>/^data_.*\.js$/.test(f)&&f!=='data_seed.js').sort()).map(f=>path.join(dir,f)); // the seed loads first, so a later file can replace a seeded key
  const js=files.map(f=>fs.readFileSync(f,'utf8')).join('\n;\n');
  const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox']});const p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message));
  await p.setViewport({width:1180,height:800,deviceScaleFactor:1});
  await p.setContent('<body style="margin:0;background:#0A0D14;color:#9FAAC0;font:12px sans-serif"><div id="g"></div><script>'+js.replace(/<\/script/g,'<\\/script')+'</script>');
  const res=await p.evaluate((want,view)=>{const M=EXDEMO.map;let keys=Object.keys(M);if(want!=='all'){const w=want.split(',');keys=keys.filter(k=>w.some(x=>x.endsWith('*')?k.startsWith(x.slice(0,-1)):k===x));}
    const g=document.getElementById('g'),rep=[];keys.forEach(k=>{const s=M[k],c=ExDemo.check(s),tl=ExDemo.timeline(s);const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:4px;border-bottom:1px solid #2A3346';
      const lab=document.createElement('div');lab.style.cssText='width:150px;padding:4px;'+(c.ok?'':'color:#ff7676');lab.textContent=k+' · '+(s.name||'')+(c.ok?'':' · '+c.issues.join('; '));row.appendChild(lab);
      let far=0;tl.ph.forEach(ph=>{if(ph.k1!==tl.ph[0].k0&&!far)far=ph.t0+ph.d-1e-3;});const first=tl.ph[0].d;
      [[0,null],[first*.5,null],[far,null],[far+ (tl.total-far)*.5,null],[far,90],[far,0]].forEach(([t,v])=>{const d=document.createElement('div');d.style.cssText='width:168px';row.appendChild(d);
        const h=ExDemo.mount(d,s,{height:150,autoplay:false,view:v!=null?v:(view!=null?+view:undefined)});h.seek(t);});
      g.appendChild(row);rep.push(k+(c.ok?' ok':' FAIL '+c.issues.join('; ')));});return {rep,n:keys.length,h:g.scrollHeight};},want,view);
  console.log(res.rep.join('\n'));await p.setViewport({width:1180,height:Math.max(200,res.h),deviceScaleFactor:1});await p.screenshot({path:out,fullPage:true});await b.close();console.log('wrote',out,res.n,'rows');})();
