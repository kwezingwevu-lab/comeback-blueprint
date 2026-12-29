#!/usr/bin/env node
/* Packs the chosen TalktoFit movements for the app (v20). Run by hand, only when the movement list changes:
     node tools/demo3d-pack.js <folder of the talktofit-3d-exercises repository>
   It reads data/ (MIT, (c) 2026 Mustafa Cihat Aykas; gym machines MIT, (c) 2026 devteamdrew) and writes
     src/demo3d/<name>.js   one compressed pack each: core (body mesh and skin picture), rig-*, clip-*, eq-* (equipment)
     src/demo/ex3d_map.js   window.EX3D_MAP: the app's movement key -> clip, equipment, mistakes
   A pack is EX3D.pack("name","base64 of a deflate-raw stream"): u32 header length, JSON header, sections. A 16-bit section is stored as
   differences along its stride with low and high bytes apart, which is what makes it small. The clips' poses are rigid turns, so a pose
   is stored as a unit quaternion and a place (seven 16-bit numbers) in place of twelve floats: worst error under 0.1 mm and 0.01 degrees. */
"use strict";
const fs=require("fs"),path=require("path"),zlib=require("zlib"),cp=require("child_process");
const SRC=path.resolve(process.argv[2]||"."),D=path.join(SRC,"data"),ROOT=path.join(__dirname,".."),OUT=path.join(ROOT,"src/demo3d");
/* app key: [clip, where the clip starts in the app's terms ("top" = the end of the lift, "bottom" = the start of it), note?, seg?]
   seg: which part of the loop is used, as [first key, last key] shares; alt: the loop holds two reps, one a side */
const MAP=JSON.parse(fs.readFileSync(path.join(__dirname,"demo3d-map.json"),"utf8"));
const cat=Object.fromEntries(JSON.parse(fs.readFileSync(path.join(D,"catalog.json"),"utf8")).map(x=>[x.id,x]));
const buf=(b,o,n)=>b.buffer.slice(b.byteOffset+o,b.byteOffset+o+n);
function clipOf(id){const b=fs.readFileSync(path.join(D,"clips",id+"-male.bin"));if(b.toString("latin1",0,4)!=="TTF1")throw Error("not a clip: "+id);
  const o=b.readUInt32LE(4),h=JSON.parse(b.subarray(8,o).toString("utf8"));return {h,get:(k,A)=>{const [a,n]=h.layout[k];return new A(buf(b,o+a,n));},has:k=>k in h.layout};}
function pairOf(dir,name){const h=JSON.parse(fs.readFileSync(path.join(D,dir,name+".json"),"utf8")),b=fs.readFileSync(path.join(D,dir,name+".bin"));return {h,get:(k,A)=>{const [a,n]=h.layout[k];return new A(buf(b,a,n));}};}
/* ---- packing ---- */
function sec16(a,stride){const n=a.length,out=Buffer.alloc(2*n);for(let i=0;i<n;i++){const d=(a[i]-(i>=stride?a[i-stride]:0))&65535;out[i]=d&255;out[n+i]=d>>8;}return out;}
function sec8(a,stride){const n=a.length,out=Buffer.alloc(n);for(let i=0;i<n;i++)out[i]=(a[i]-(i>=stride?a[i-stride]:0))&255;return out;}
function write(name,head,secs){let at=0;const parts=[],S={};for(const [k,type,arr,stride] of secs){const b=type==="raw"?Buffer.from(arr):type==="b"?sec8(arr,stride||1):sec16(arr,stride||1);S[k]=[type,at,arr.length,stride||1];parts.push(b);at+=b.length;}
  const h=Buffer.from(JSON.stringify(Object.assign({},head,{s:S})),"utf8"),l=Buffer.alloc(4);l.writeUInt32LE(h.length);
  const z=zlib.deflateRawSync(Buffer.concat([l,h,...parts]),{level:9,memLevel:9}),t='EX3D.pack("'+name+'","'+z.toString("base64")+'");\n';
  fs.writeFileSync(path.join(OUT,name+".js"),LICENCE+t);sizes[name]=t.length;}
const LICENCE="/* 3D movement data. MIT licence, (c) 2026 Mustafa Cihat Aykas; gym machines MIT licence, (c) 2026 devteamdrew. Full notices: LICENCES.txt in this folder. */\n";
const sizes={},q16=(a,f,what)=>{const o=new Int16Array(a.length);for(let i=0;i<a.length;i++){const v=Math.round(a[i]*f);if(v>32767||v<-32767)throw Error("out of range: "+what+" "+a[i]);o[i]=v;}return o;};
/* a 3x4 matrix as quaternion and place, the quaternion's sign kept continuous in time */
function quat(m,k){const a=m[k],b=m[k+1],c=m[k+2],d=m[k+4],e=m[k+5],f=m[k+6],g=m[k+8],h=m[k+9],i=m[k+10],t=a+e+i;let x,y,z,w,s;
  const det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);if(Math.abs(det-1)>4e-3)throw Error("not a rigid pose, det "+det);
  if(t>0){s=.5/Math.sqrt(t+1);w=.25/s;x=(h-f)*s;y=(c-g)*s;z=(d-b)*s;}else if(a>e&&a>i){s=2*Math.sqrt(1+a-e-i);w=(h-f)/s;x=.25*s;y=(b+d)/s;z=(c+g)/s;}
  else if(e>i){s=2*Math.sqrt(1+e-a-i);w=(c-g)/s;x=(b+d)/s;y=.25*s;z=(f+h)/s;}else{s=2*Math.sqrt(1+i-a-e);w=(d-b)/s;x=(c+g)/s;y=(f+h)/s;z=.25*s;}
  const l=Math.hypot(x,y,z,w);return [x/l,y/l,z/l,w/l];}
const TS=8192; // places in 1/8192 m
function poses(m,n){const K=m.length/12/n,o=new Int16Array(K*n*7);for(let q=0;q<K;q++)for(let j=0;j<n;j++){const k=12*(q*n+j),r=quat(m,k),p=7*(q*n+j);
    if(q){let d=0;for(let c=0;c<4;c++)d+=r[c]*o[p-7*n+c];if(d<0)for(let c=0;c<4;c++)r[c]=-r[c];}
    for(let c=0;c<4;c++)o[p+c]=Math.round(r[c]*32767);for(let c=0;c<3;c++){const v=Math.round(m[k+4*c+3]*TS);if(Math.abs(v)>32767)throw Error("place out of range");o[p+4+c]=v;}}return o;}
/* how far along each half of a rep every key is, 0 to 1000, by the distance the joints travel: the holds at both ends of the source's own
   timing drop out, so the app's tempo decides the speed. Returns the turning keys and the shares. */
function arcs(m,n,turns){const K=m.length/12/n,step=[0];for(let q=1;q<K;q++){let s=0;for(let j=0;j<n;j++){let e=0;for(let c=0;c<12;c++)e+=(m[12*(q*n+j)+c]-m[12*((q-1)*n+j)+c])**2;s+=Math.sqrt(e);}step.push(s/n);}
  const away=q=>{let s=0;for(let j=0;j<n;j++){let e=0;for(let c=0;c<12;c++)e+=(m[12*(q*n+j)+c]-m[12*j+c])**2;s+=Math.sqrt(e);}return s/n;};
  const A=[...Array(K).keys()].map(away),T=turns(A,K),out=new Uint16Array(K);
  for(let h=0;h+1<T.length;h++){let tot=0;for(let q=T[h]+1;q<=T[h+1];q++)tot+=step[q];let s=0;for(let q=T[h]+1;q<=T[h+1];q++){s+=step[q];out[q]=Math.round(1000*s/tot);}}
  return {T,out};}
const mid=(A,a,b)=>{let mx=0;for(let q=a;q<=b;q++)mx=Math.max(mx,A[q]);let i=a,j=b;while(A[i]<mx*.985)i++;while(A[j]<mx*.985)j--;return Math.round((i+j)/2);};
/* where the hips stand highest: the turning point of a walking step */
const tall=(m,n,a,b)=>{let best=a;for(let q=a;q<=b;q++)if(m[12*n*q+7]>m[12*n*best+7])best=q;return best;};
const low=(A,a,b)=>{let best=a;for(let q=a;q<=b;q++)if(A[q]<A[best])best=q;return best;};
/* ---- run ---- */
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const rigs=new Set(),eqs=new Set(),app={},clips={};
for(const key in MAP){const M=MAP[key],id=M.clip,c=clipOf(id),h=c.h,rig=h.rig.replace(/^body-/,"").replace(/-male$/,""),J=pairOf("rigs",h.rig).h.joints,n=J.length;rigs.add(h.rig);
  if((h.offsets||[]).length||h.timings||h.overheadSwitch||h.water)throw Error("a clip feature the player does not have: "+id);
  const eq=[h.prop,h.stationary,...(h.pieces||[]).map(p=>p[0]),...(h.rigid||[])].filter(Boolean);eq.forEach(e=>eqs.add(e));
  const bad=cat[id].mistakes.filter(x=>x.id!=="tempo"&&h.paths[x.id]&&!(M.drop||[]).includes(x.id));
  app[key]={c:id,r:rig,s:M.start,e:[...new Set(eq)],x:bad.map(x=>[x.id,x.label])};if(M.note)app[key].n=M.note;if(M.yaw)app[key].y=M.yaw;if(M.reps)app[key].reps=M.reps;
  if(clips[id]){if(clips[id]!==JSON.stringify([M.turns||0,M.reps||0]))throw Error("one clip packed two ways: "+id);continue;}clips[id]=JSON.stringify([M.turns||0,M.reps||0]);
  const secs=[["faces","u",c.get("faces",Uint16Array),1]],P={},parts=(h.parts||[]).filter(p=>p.length===4).length,rigid=(h.rigid||[]).length;
  for(const f of ["good",...bad.map(x=>x.id)]){const k=h.paths[f],m=c.get(k,Float32Array),K=m.length/12/n;
    const a=arcs(m,n,(A,K)=>M.turns==="steps"?[0,tall(m,n,1,Math.round(K*.5)),Math.round((K-1)/2),tall(m,n,Math.round(K*.5),K-2),K-1]:M.turns==="two"?[0,mid(A,1,Math.round(K*.42)),low(A,Math.round(K*.4),Math.round(K*.6)),mid(A,Math.round(K*.58),K-2),K-1]:M.turns==="first"?[0,mid(A,1,Math.round(K*.42)),low(A,Math.round(K*.4),Math.round(K*.6))]:Array.isArray(M.turns)?M.turns.map(x=>Math.round(x*(K-1))):[0,mid(A,1,K-2),K-1]);
    P[f]={k:K,t:a.T};secs.push(["p_"+f,"q",poses(m,n),7*n],["a_"+f,"u",a.out,1]);
    if(h.prop&&!h.propJoints)secs.push(["b_"+f,"q",q16(c.get(k+"Bar",Float32Array),TS,"bar"),3]);
    if(parts)secs.push(["e_"+f,"q",q16(c.get(k+"Parts",Float32Array),TS,"parts"),6*parts]);
    if(rigid){const r=c.get(k+"Rigid",Float32Array),o=new Int16Array(r.length);for(let i=0;i<r.length;i++){const v=Math.round(r[i]*(i%7<3?TS:32767));if(Math.abs(v)>32767)throw Error("rigid range");o[i]=v;}secs.push(["r_"+f,"q",o,7*rigid]);}}
  const G={};for(const x of bad){const g=(h.guides||{})[x.id];if(!g||!g.radius)throw Error("no guide: "+id+" "+x.id);G[x.id]={at:g.center,r:g.radius,s:x.region};
    for(const s of ["L","R"])if(c.has(x.region+s)&&!secs.some(q=>q[0]==="m_"+x.region+s))secs.push(["m_"+x.region+s,"u",c.get(x.region+s,Uint16Array),1]);}
  write("clip-"+id,{rig,paths:P,counts:h.counts,names:cat[id].muscles.map(m=>m.name),prop:h.prop||null,joints:h.propJoints||null,still:h.stationary||null,pieces:h.pieces||[],rigid:h.rigid||[],parts:h.parts||[],shadows:h.shadows||[],from:h.camera.from,guides:G},secs);}
/* the body: what every hand shape shares goes in core; a rig pack holds the rest */
{const R=[...rigs].sort().map(r=>[r,pairOf("rigs",r)]),b0=R.find(r=>r[0]==="body-grip-male")[1];
  cp.execFileSync("python3",["-I","-c","import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('L').resize((1024,1024),Image.LANCZOS)\nim.save(sys.argv[2],quality=80,optimize=True)",path.join(D,"skins/male.jpg"),path.join(OUT,"skin.jpg")]);
  const jpg=fs.readFileSync(path.join(OUT,"skin.jpg"));fs.unlinkSync(path.join(OUT,"skin.jpg"));
  write("core",{},[["weld","u",b0.get("weld",Uint16Array),1],["uv","u",b0.get("uv",Uint16Array),2],["indices","u",b0.get("indices",Uint16Array),3],["skin","raw",jpg]]);
  for(const [r,x] of R){for(const k of ["weld","uv","indices"])if(Buffer.compare(Buffer.from(x.get(k,Uint16Array).buffer),Buffer.from(b0.get(k,Uint16Array).buffer)))throw Error("rigs differ in "+k);
    write("rig-"+r.replace(/^body-/,"").replace(/-male$/,""),{joints:x.h.joints},[["spans","b",x.get("spans",Uint8Array),1],["bones","b",x.get("bones",Uint8Array),1],["bind","q",q16(x.get("bind",Float32Array),8192,"bind"),4]]);}}
for(const e of eqs){const x=pairOf("equipment",e),p=x.get("positions",Float32Array),m=x.get("normals",Float32Array);let mx=0;for(const v of p)mx=Math.max(mx,Math.abs(v));if(mx>7.9)throw Error("equipment too large");const f=4096,nn=new Int8Array(m.length);
  for(let i=0;i<m.length;i+=3){const l=Math.hypot(m[i],m[i+1],m[i+2])||1;for(let c=0;c<3;c++)nn[i+c]=Math.round(127*m[i+c]/l);}
  write("eq-"+e,{f:1/f,counts:x.h.counts,colors:x.h.colors},[["pos","q",q16(p,f,"equipment"),3],["nor","b",nn,3],["indices","u",x.get("indices",Uint16Array),3]]);}
const mit=fs.readFileSync(path.join(SRC,"LICENSE"),"utf8").trim(),gym=fs.readFileSync(path.join(D,"equipment/gym3d-LICENSE.txt"),"utf8").trim();
fs.writeFileSync(path.join(OUT,"LICENCES.txt"),"The 3D exercise demonstrations: movements, body, clips and the parts of the player ported from their web player.\nChanged for this app: chosen movements only, compressed, the body's picture made smaller.\n\n"+mit+"\n\n----\n\nThe gym machines (the packs named eq-gym-*), changed in the same way.\n\n"+gym+"\n");
fs.writeFileSync(path.join(ROOT,"src/demo/ex3d_map.js"),"/* Written by tools/demo3d-pack.js; do not edit. The app's movement key -> 3D clip (c), hand shape (r), where the clip starts (s), equipment (e), mistakes (x), note (n). */\nwindow.EX3D_MAP="+JSON.stringify(app)+";\n");
const tot=Object.values(sizes).reduce((a,b)=>a+b,0);console.log(Object.keys(app).length+" movements, "+Object.keys(sizes).length+" packs, "+tot+" bytes");
for(const k of Object.keys(sizes).sort((a,b)=>sizes[b]-sizes[a]).slice(0,12))console.log(String(sizes[k]).padStart(8),k);
const need=k=>["core","rig-"+app[k].r,"clip-"+app[k].c,...app[k].e.map(e=>"eq-"+e)].reduce((s,n)=>s+sizes[n],0);const first=Object.keys(app).map(k=>[k,need(k)]).sort((a,b)=>b[1]-a[1]);console.log("first open, largest",first.slice(0,3).join(" | "),"smallest",first.slice(-1).join());
