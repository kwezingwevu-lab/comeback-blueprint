/* ExDemo (11 Dec 2026): animated 3D movement demonstrations. A jointed figure solved with forward and inverse kinematics and
   drawn on a 2D canvas through its own perspective projection: no WebGL context, no library, no network, nothing stored.
   window.ExDemo = {mount, solve, check, timeline, D, version}. The movement data lives in window.EXDEMO (src/demo/data_*.js).
   Axes, in metres, for a 1.77 m figure: x = the figure's left, y = up, z = the way the figure faces. Floor is y = 0. */
(function(){"use strict";
var D={hipW:.105,shW:.2,lo:.2,up:.32,neck:.09,headR:.105,ua:.3,fa:.3,th:.45,sh:.44,foot:.21,ank:.08};
function add(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function mul(a,k){return [a[0]*k,a[1]*k,a[2]*k];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function len(a){return Math.sqrt(dot(a,a));}
function norm(a){var l=len(a);return l<1e-9?[0,0,0]:mul(a,1/l);}
function lerp(a,b,t){return a+(b-a)*t;}
function lerp3(a,b,t){return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];}
function rot(v,axis,deg){var t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),k=norm(axis),kv=cross(k,v),kd=dot(k,v)*(1-c);
  return [v[0]*c+kv[0]*s+k[0]*kd,v[1]*c+kv[1]*s+k[1]*kd,v[2]*c+kv[2]*s+k[2]*kd];}
function perp(v,dir){var p=sub(v,mul(dir,dot(v,dir)));return len(p)<1e-6?null:norm(p);}
var POLE={out:[1,0,0],"in":[-1,0,0],back:[0,0,-1],fwd:[0,0,1],down:[0,-1,0],up:[0,1,0],outback:[1,0,-1],downback:[0,-1,-1],outdown:[1,-1,0],outfwd:[1,0,1],upback:[0,1,-1],outup:[1,1,0],downfwd:[0,-1,1]};
function poleV(p,dflt){if(p==null)p=dflt;return typeof p==="string"?(POLE[p]||POLE.down):p;}
/* frame-relative vector: x = outward on that side, y = along the segment's up, z = along its front */
function inFrame(F,s,v){return add(add(mul(F.r,s*v[0]),mul(F.u,v[1])),mul(F.f,v[2]));}
/* two-bone inverse kinematics: the middle joint for a limb from S to T with lengths a and b, bent toward pole */
function ik(S,T,a,b,pole){var d=sub(T,S),L=len(d),over=Math.max(0,L-(a+b)),mx=a+b-1e-4,mn=Math.abs(a-b)+1e-4;
  var dir=L<1e-6?[0,-1,0]:mul(d,1/L),Lc=Math.min(mx,Math.max(mn,L)),x=(a*a-b*b+Lc*Lc)/(2*Lc),h=Math.sqrt(Math.max(0,a*a-x*x));
  var p=perp(pole,dir)||perp([0,0,1],dir)||perp([1,0,0],dir);
  return {mid:add(add(S,mul(dir,x)),mul(p,h)),end:add(S,mul(dir,Lc)),over:over};}
/* a limb by joint angles: F flexion (0 = hanging along -u, 90 = along the front, 180 = overhead), A abduction, B bend of the middle joint,
   R rotation of the bend plane about the upper segment; sign +1 bends toward the front (an elbow), -1 away from it (a knee) */
function fk(S,F,s,a,b,ang,sign){var fl=ang[0]||0,ab=ang[1]||0,be=ang[2]||0,ro=ang[3]||0;
  var base=add(mul(F.u,-Math.cos(fl*Math.PI/180)),mul(F.f,Math.sin(fl*Math.PI/180)));
  var up=norm(add(mul(base,Math.cos(ab*Math.PI/180)),mul(F.r,s*Math.sin(ab*Math.PI/180))));
  var q0=add(mul(F.f,Math.cos(fl*Math.PI/180)),mul(F.u,Math.sin(fl*Math.PI/180))),q=perp(q0,up)||perp(F.f,up)||perp(F.u,up);
  if(ro)q=rot(q,up,s*ro);
  var lo=norm(add(mul(up,Math.cos(be*Math.PI/180)),mul(q,sign*Math.sin(be*Math.PI/180))));
  var mid=add(S,mul(up,a));return {mid:mid,end:add(mid,mul(lo,b)),over:0,q:q};}
function lerpSpec(a,b,t){if(a==null)return b;if(b==null)return a;
  if(Array.isArray(a)&&Array.isArray(b))return a.map(function(x,i){return lerp(x,b[i]==null?x:b[i],t);});
  if(typeof a==="object"&&typeof b==="object"){var o={},k;for(k in a){if(Array.isArray(a[k])&&Array.isArray(b[k]))o[k]=lerpSpec(a[k],b[k],t);else o[k]=t<.5?a[k]:(b[k]==null?a[k]:b[k]);}return o;}
  if(typeof a==="number"&&typeof b==="number")return lerp(a,b,t);
  return t<.5?a:b;}
var NUM=["lean","curl","side","twist","face","nod","shrug","pf","pfL","pfR"],LIMB=["h","hL","hR","f","fL","fR"],PL=["e","eL","eR","k","kL","kR"];
function lerpPose(A,B,t){var P={root:lerp3(A.root,B.root,t)},i,k;
  for(i=0;i<NUM.length;i++){k=NUM[i];P[k]=lerp(A[k]||0,B[k]||0,t);}
  for(i=0;i<LIMB.length;i++){k=LIMB[i];if(A[k]!=null||B[k]!=null)P[k]=lerpSpec(A[k],B[k],t);}
  for(i=0;i<PL.length;i++){k=PL[i];if(A[k]!=null||B[k]!=null)P[k]=lerp3(poleV(A[k],B[k]),poleV(B[k],A[k]),t);}
  P.ball=A.ball||B.ball;P.fd=A.fd&&B.fd?lerp3(A.fd,B.fd,t):(A.fd||B.fd);return P;}
function mirrorSpec(v){if(Array.isArray(v))return [-v[0],v[1],v[2]];return v;}
function mirrorPose(P){var Q={},k;for(k in P)Q[k]=P[k];Q.root=[-P.root[0],P.root[1],P.root[2]];Q.side=-(P.side||0);Q.twist=-(P.twist||0);Q.face=-(P.face||0);
  Q.hL=P.hR!=null?mirrorSpec(P.hR):undefined;Q.hR=P.hL!=null?mirrorSpec(P.hL):undefined;Q.fL=P.fR!=null?mirrorSpec(P.fR):undefined;Q.fR=P.fL!=null?mirrorSpec(P.fL):undefined;
  Q.eL=P.eR;Q.eR=P.eL;Q.kL=P.kR;Q.kR=P.kL;Q.pfL=P.pfR;Q.pfR=P.pfL;return Q;}
/* one pose -> every joint. A limb is a world target [x,y,z] (x = distance out from the midline when given for both sides as h or f),
   {c:[x,y,z]} in the chest frame, {p:[x,y,z]} in the pelvis frame, or {fk:[F,A,B,R]} by joint angles. */
function solvePose(P){var X=[1,0,0],Y=[0,1,0],Z=[0,0,1],fa=P.face||0;if(fa){X=rot(X,Y,fa);Z=rot(Z,Y,fa);}
  var u=rot(Y,X,P.lean||0),f=rot(Z,X,P.lean||0),r=X;
  if(P.side){u=rot(u,f,P.side);r=rot(r,f,P.side);}if(P.twist){r=rot(r,u,P.twist);f=rot(f,u,P.twist);}
  var Fp={u:u,f:f,r:r},u2=rot(u,r,P.curl||0),f2=rot(f,r,P.curl||0),Fc={u:u2,f:f2,r:r};
  var R=P.root,M=add(R,mul(u,D.lo)),C=add(M,mul(u2,D.up)),J={root:R,mid:M,chest:C,Fp:Fp,Fc:Fc,over:0};
  J.head=add(C,mul(rot(u2,r,P.nod||0),D.neck+D.headR));J.neck=add(C,mul(u2,.02));J.face=add(J.head,mul(rot(f2,r,P.nod||0),D.headR*.8));
  function limb(side,spec,poleSpec,S,F,isArm){var s=side==="L"?1:-1,a=isArm?D.ua:D.th,b=isArm?D.fa:D.sh,T,res,pole;
    if(spec&&spec.fk)return fk(S,F,s,a,b,spec.fk,isArm?1:-1);
    if(Array.isArray(spec))T=spec;else if(spec&&spec.c)T=add(C,inFrame(Fc,s,spec.c));else if(spec&&spec.p)T=add(R,inFrame(Fp,s,spec.p));
    else T=add(S,mul(F.u,-(a+b)*.98));
    pole=inFrame(F,s,poleV(poleSpec,isArm?"downback":[.12,0,1]));res=ik(S,T,a,b,pole);return res;}
  function side2(k,one,s){var v=P[one];if(v!=null)return v;v=P[k];if(Array.isArray(v))return [s*v[0],v[1],v[2]];return v;}
  ["L","R"].forEach(function(sd){var s=sd==="L"?1:-1,S=add(add(C,mul(r,s*D.shW)),mul(u2,(P.shrug||0)-.03)),H=add(R,mul(r,s*D.hipW));
    var A=limb(sd,side2("h","h"+sd,s),P["e"+sd]!=null?P["e"+sd]:P.e,S,Fc,true),G=limb(sd,side2("f","f"+sd,s),P["k"+sd]!=null?P["k"+sd]:P.k,H,Fp,false);
    J["s"+sd]=S;J["e"+sd]=A.mid;J["h"+sd]=A.end;J["hip"+sd]=H;J["k"+sd]=G.mid;J["a"+sd]=G.end;J.over=Math.max(J.over,A.over,G.over);
    var th=norm(sub(G.mid,H)),sh=norm(sub(G.end,G.mid)),hinge=cross(th,sh),ref=cross(f,u),fd;
    if(len(hinge)<.05)hinge=ref;else{hinge=norm(hinge);if(dot(hinge,ref)<0)hinge=mul(hinge,-1);}
    /* the foot points the way the shin's front faces; ball: the toes stay on the floor (a calf raise) */
    fd=norm(cross(sh,hinge));if(dot(fd,f)<-.2&&Math.abs(sh[1])>.8)fd=mul(fd,-1);
    /* a foot standing on the floor lies flat on it, whatever the shin does */
    if(G.end[1]<.13&&!P.fd&&!P.ball){var fl=norm([fd[0],0,fd[2]]);if(len(fl)>.1)fd=fl;}
    var pf=P["pf"+sd]!=null?P["pf"+sd]:(P.pf||0);if(pf)fd=rot(fd,hinge,-pf);if(P.fd)fd=norm(P.fd);
    var toe=add(G.end,mul(fd,D.foot));
    if(P.ball){var dy=G.end[1]-.02,hz=Math.sqrt(Math.max(.0001,D.foot*D.foot-dy*dy)),hd=norm([fd[0],0,fd[2]]);if(len(hd)<.1)hd=[Z[0],0,Z[2]];toe=[G.end[0]+hd[0]*hz,.02,G.end[2]+hd[2]*hz];}
    J["t"+sd]=toe;});
  return J;}
function parseTempo(t){var a=String(t||"2/0/1/0").split("/").map(function(x){x=String(x).trim();return /x/i.test(x)?.6:(parseFloat(x)||0);});
  return [Math.max(.6,a[0]||2),Math.min(2,a[1]||0),Math.max(.6,a[2]||1),Math.min(2,a[3]||0)];}
/* the loop: tempo is lowering / pause at the bottom / lifting / pause at the top, in seconds, as the app writes it ("3/1/X/0").
   keys[0] is the top of the lift (the end of the lifting phase), keys[1] the bottom. from: "top" starts by lowering, "bottom" by lifting. */
function timeline(spec){var T=parseTempo(spec.tempo),ph=[],top=spec.from!=="bottom",c=spec.cues||{};
  var down={k0:0,k1:1,d:T[0],cue:c.down||"Lower",s:T[0]},hb={k0:1,k1:1,d:T[1],cue:c.bottom||"Pause",s:T[1]},up={k0:1,k1:0,d:T[2],cue:c.up||"Lift",s:T[2]},ht={k0:0,k1:0,d:Math.max(.25,T[3]),cue:c.top||"",s:T[3]};
  ph=top?[down,hb,up,ht]:[up,ht,down,hb];ph=ph.filter(function(p){return p.d>0;});
  var tot=0;ph.forEach(function(p){p.t0=tot;tot+=p.d;});return {ph:ph,total:tot,reps:spec.alt?2:1};}
function ease(x){return x*x*(3-2*x);}
function poseAt(spec,tl,time){var cyc=tl.total,rep=Math.floor(time/cyc)%tl.reps,t=time%cyc,i,p=tl.ph[tl.ph.length-1];
  for(i=0;i<tl.ph.length;i++)if(t<tl.ph[i].t0+tl.ph[i].d){p=tl.ph[i];break;}
  var x=p.d?Math.min(1,(t-p.t0)/p.d):1,k=lerp(p.k0,p.k1,ease(x)),K=spec.keys,P;
  if(spec.mid)P=k<.5?lerpPose(K[0],spec.mid,k*2):lerpPose(spec.mid,K[1],(k-.5)*2);else P=lerpPose(K[0],K[1],k);
  if(spec.alt&&rep===1)P=mirrorPose(P);return {P:P,k:k,phase:p,rep:rep};}
function solve(spec,time){var tl=timeline(spec),a=poseAt(spec,tl,time||0),J=solvePose(a.P);J.k=a.k;J.phase=a.phase;return J;}
var JN=["root","mid","chest","head","sL","sR","eL","eR","hL","hR","hipL","hipR","kL","kR","aL","aR","tL","tR"];
/* validity: every sampled frame keeps its limbs reachable, its feet on or above the floor and its numbers finite */
function check(spec){var out={ok:true,issues:[]},tl,i,n=24,J,j,p,minY=9,fix={};
  function bad(m){out.ok=false;if(out.issues.indexOf(m)<0)out.issues.push(m);}
  if(!spec||!spec.keys||spec.keys.length<2){bad("no keys");return out;}
  try{tl=timeline(spec);for(i=0;i<=n*tl.reps;i++){J=solve(spec,tl.total*tl.reps*i/(n*tl.reps)-(i?1e-6:0));
      for(j=0;j<JN.length;j++){p=J[JN[j]];if(!p||!isFinite(p[0]+p[1]+p[2])){bad("not finite: "+JN[j]);continue;}if(p[1]<minY)minY=p[1];
        if(p[1]<-.03)bad(JN[j]+" under the floor ("+p[1].toFixed(2)+" m)");}
      if(J.over>.03)bad("a limb cannot reach its target by "+J.over.toFixed(2)+" m");
      (spec.planted||[]).forEach(function(nm){var q=J[nm];if(!fix[nm])fix[nm]=q;else if(len(sub(q,fix[nm]))>.03)bad(nm+" should stay planted but moves");});}
    out.minY=minY;}catch(e){bad("solve threw: "+e.message);}
  return out;}
/* ---------- drawing ---------- */
var TAGS={arm:["biceps","triceps","arms"],fore:["forearms"],delt:["delts","front delts","side delts","rear delts","shoulders"],
  upper:["chest","upper chest","lats","mid back","upper back","traps","lower traps"],lower:["abs","core","obliques","lower back"],
  pelvis:["glutes"],thigh:["quads","hamstrings","adductors"],shin:["calves","tibialis"]};
function tone(spec,seg,C){var t=TAGS[seg]||[],m=spec.m||[],m2=spec.m2||[],i;for(i=0;i<t.length;i++)if(m.indexOf(t[i])>=0)return C.hi;for(i=0;i<t.length;i++)if(m2.indexOf(t[i])>=0)return C.hi2;return C.body;}
function attach(J,nm){if(Array.isArray(nm))return nm;var m={hands:mul(add(J.hL,J.hR),.5),handL:J.hL,handR:J.hR,feet:mul(add(J.aL,J.aR),.5),footL:J.aL,footR:J.aR,
    toes:mul(add(J.tL,J.tR),.5),knees:mul(add(J.kL,J.kR),.5),hips:add(J.root,mul(J.Fp.f,.13)),traps:add(add(J.chest,mul(J.Fc.f,-.1)),mul(J.Fc.u,-.03)),
    chest:add(J.chest,mul(J.Fc.f,.12)),back:add(J.mid,mul(J.Fc.f,-.14)),head:J.head,lap:add(mul(add(J.kL,J.kR),.5),[0,.07,0]),root:J.root};return m[nm]||J.root;}
function prims(spec,J,C){var L=[],bar=C.gear;
  function cap(a,b,r,col,bias){L.push({t:0,a:a,b:b,r:r,col:col,bias:bias||0});}
  function ball(a,r,col,bias){L.push({t:1,a:a,r:r,col:col,bias:bias||0});}
  function quad(pts,col,bias){L.push({t:2,pts:pts,col:col,bias:bias==null?-.35:bias});}
  (spec.props||[]).forEach(function(p){var a,b,c,d,ax,w,n,x;
    if(p.t==="bar"){c=attach(J,p.on||"hands");ax=p.on&&p.on!=="hands"?J.Fc.r:norm(sub(J.hL,J.hR));if(len(ax)<.1)ax=J.Fc.r;if(p.ax)ax=norm(p.ax);
      d=(p.len||1.6)/2;a=add(c,mul(ax,d));b=add(c,mul(ax,-d));cap(a,b,.014,bar);
      if(p.plates!==0){x=p.plates||.2;[a,b].forEach(function(e,i){var o=mul(ax,i?.1:-.1);cap(add(e,o),add(e,mul(o,1.25)),x,C.plate);});}}
    else if(p.t==="db"){(p.on==="handL"?[J.hL]:p.on==="handR"?[J.hR]:p.on&&p.on!=="hands"?[attach(J,p.on)]:[J.hL,J.hR]).forEach(function(h){ax=p.ax?norm(p.ax):J.Fc.r;
        a=add(h,mul(ax,.085));b=add(h,mul(ax,-.085));cap(a,b,.016,bar);ball(a,p.r||.05,C.plate);ball(b,p.r||.05,C.plate);});}
    else if(p.t==="slab"){ax=norm(sub(p.b,p.a));w=norm(cross([0,1,0],ax));if(len(w)<.1)w=[1,0,0];w=mul(w,(p.w||.28)/2);
      quad([add(p.a,w),add(p.b,w),sub(p.b,w),sub(p.a,w)],p.col||C.pad,p.bias);
      if(p.legs!==0&&Math.min(p.a[1],p.b[1])>.12){cap(p.a,[p.a[0],0,p.a[2]],.018,C.frame,-.4);cap(p.b,[p.b[0],0,p.b[2]],.018,C.frame,-.4);}}
    else if(p.t==="plate"){c=attach(J,p.on||"feet");n=norm(p.n||[0,0,1]);ax=norm(cross(n,[1,0,0]));if(len(ax)<.1)ax=[0,1,0];w=(p.w||.5)/2;x=(p.h||.36)/2;c=add(c,mul(n,p.off==null?.06:p.off));
      quad([add(add(c,[w,0,0]),mul(ax,x)),add(add(c,[-w,0,0]),mul(ax,x)),add(add(c,[-w,0,0]),mul(ax,-x)),add(add(c,[w,0,0]),mul(ax,-x))],C.pad,p.bias==null?0:p.bias);}
    else if(p.t==="cable"){(p.to==="handL"?[J.hL]:p.to==="handR"?[J.hR]:p.to==="hands1"?[attach(J,"hands")]:p.to&&p.to!=="hands"?[attach(J,p.to)]:[J.hL,J.hR]).forEach(function(h){cap(p.from,h,.006,C.frame);});ball(p.from,.035,C.frame);}
    else if(p.t==="rail"){cap(p.a,p.b,p.r||.018,C.frame,p.bias==null?-.2:p.bias);}
    else if(p.t==="bag"){c=attach(J,p.on||"traps");ax=p.ax?norm(p.ax):J.Fc.r;d=(p.len||.55)/2;cap(add(c,mul(ax,d)),add(c,mul(ax,-d)),p.r||.1,C.bag,p.bias||0);}
    else if(p.t==="ball"){ball(attach(J,p.on||"feet"),p.r||.11,C.bag,p.bias||0);}
    else if(p.t==="roller"){c=attach(J,"hands");ball([c[0],.09,c[2]],.09,C.plate);cap(J.hL,J.hR,.014,bar);}
    else if(p.t==="mat"){quad([[.35,.005,p.z0==null?-1:p.z0],[.35,.005,p.z1==null?1:p.z1],[-.35,.005,p.z1==null?1:p.z1],[-.35,.005,p.z0==null?-1:p.z0]],C.mat,-.6);}});
  var hipMid=J.root;
  cap(J.hipL,J.hipR,.1,tone(spec,"pelvis",C));cap(hipMid,J.mid,.115,tone(spec,"lower",C));cap(J.mid,J.chest,.125,tone(spec,"upper",C));cap(J.sL,J.sR,.075,tone(spec,"upper",C));
  cap(J.neck,J.head,.045,C.body);ball(J.head,D.headR,C.body);ball(J.face,.034,C.plate);
  ["L","R"].forEach(function(s){ball(J["s"+s],.068,tone(spec,"delt",C));cap(J["s"+s],J["e"+s],.05,tone(spec,"arm",C));cap(J["e"+s],J["h"+s],.04,tone(spec,"fore",C));ball(J["h"+s],.043,C.body);
    cap(J["hip"+s],J["k"+s],.078,tone(spec,"thigh",C));cap(J["k"+s],J["a"+s],.055,tone(spec,"shin",C));cap(J["a"+s],J["t"+s],.04,C.body);});
  return L;}
function shade(hex,k){var n=parseInt(hex.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255,f=function(c){return Math.max(0,Math.min(255,Math.round(k>1?c+(255-c)*(k-1):c*k)));};return "rgb("+f(r)+","+f(g)+","+f(b)+")";}
var COL={body:"#93A3BC",hi:"#FFC53D",hi2:"#B8923A",gear:"#DCE3EE",plate:"#3A4660",pad:"#263148",frame:"#55627C",bag:"#4A587A",mat:"#182033",floor:"#2A3346",line:"#0A0D14"};
function fit(spec){var tl=timeline(spec),pts=[],i,J,n=8*tl.reps;for(i=0;i<=n;i++){J=solve(spec,tl.total*tl.reps*i/n-(i?1e-6:0));JN.forEach(function(k){pts.push(J[k]);});
    prims(spec,J,COL).forEach(function(p){if(p.t===2)p.pts.forEach(function(q){pts.push(q);});else{pts.push(p.a);if(p.b)pts.push(p.b);}});}
  var lo=[9,9,9],hi=[-9,-9,-9];pts.forEach(function(p){for(var a=0;a<3;a++){if(p[a]<lo[a])lo[a]=p[a];if(p[a]>hi[a])hi[a]=p[a];}});lo[1]=Math.min(lo[1],0);
  var c=mul(add(lo,hi),.5),rad=0;pts.forEach(function(p){rad=Math.max(rad,len(sub(p,c)));});return {c:c,rad:Math.max(.6,rad+.12)};}
function draw(ctx,w,h,spec,J,view,F,C){var yaw=view*Math.PI/180,pit=10*Math.PI/180,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),dist=F.rad*4.2,foc=Math.min(w,h)*.47*(dist-0)/F.rad*.92;
  function cam(p){var x=p[0]-F.c[0],y=p[1]-F.c[1],z=p[2]-F.c[2],x1=x*cy-z*sy,z1=x*sy+z*cy,y1=y*cp-z1*sp,z2=y*sp+z1*cp,s=foc/(dist-z2)/1;return [w/2+x1*s,h*.52-y1*s,z2,s];}
  ctx.clearRect(0,0,w,h);
  var i,g,a,b,q,x;ctx.lineCap="round";ctx.lineJoin="round";
  /* floor: a faint grid and a soft shadow under the figure */
  ctx.strokeStyle=C.floor;ctx.lineWidth=1;ctx.globalAlpha=.55;ctx.beginPath();
  for(i=-3;i<=3;i++){a=cam([F.c[0]+i*.5,0,F.c[2]-1.6]);b=cam([F.c[0]+i*.5,0,F.c[2]+1.6]);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);a=cam([F.c[0]-1.6,0,F.c[2]+i*.5]);b=cam([F.c[0]+1.6,0,F.c[2]+i*.5]);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);}
  ctx.stroke();ctx.globalAlpha=.3;ctx.fillStyle="#000";q=cam([J.root[0],0,J.root[2]]);x=cam([J.root[0]+.34,0,J.root[2]]);g=Math.abs(x[0]-q[0])+Math.abs(cam([J.root[0],0,J.root[2]+.34])[0]-q[0]);
  ctx.beginPath();ctx.ellipse(q[0],q[1],Math.max(12,g),Math.max(4,g*.28),0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  var L=prims(spec,J,C).map(function(p){var m=p.t===2?p.pts.reduce(function(s,v){return add(s,v);},[0,0,0]):(p.b?mul(add(p.a,p.b),.5):p.a);if(p.t===2)m=mul(m,1/p.pts.length);p.z=cam(m)[2]+p.bias;return p;});
  L.sort(function(m,n){return m.z-n.z;});
  L.forEach(function(p){var r,o;if(p.t===2){ctx.beginPath();p.pts.forEach(function(v,j){var c2=cam(v);if(j)ctx.lineTo(c2[0],c2[1]);else ctx.moveTo(c2[0],c2[1]);});ctx.closePath();ctx.fillStyle=p.col;ctx.fill();ctx.strokeStyle=C.line;ctx.lineWidth=1.5;ctx.stroke();return;}
    a=cam(p.a);b=p.b?cam(p.b):a;r=Math.max(1,p.r*(a[3]+b[3])/2);o=r*.3;
    if(p.t===1){ctx.beginPath();ctx.arc(a[0],a[1],r+1.2,0,Math.PI*2);ctx.fillStyle=C.line;ctx.fill();ctx.beginPath();ctx.arc(a[0],a[1],r,0,Math.PI*2);ctx.fillStyle=p.col;ctx.fill();
      ctx.beginPath();ctx.arc(a[0]-o,a[1]-o,r*.42,0,Math.PI*2);ctx.fillStyle=shade(p.col,1.3);ctx.fill();return;}
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0]+.01,b[1]+.01);ctx.strokeStyle=C.line;ctx.lineWidth=2*r+2.4;ctx.stroke();ctx.strokeStyle=p.col;ctx.lineWidth=2*r;ctx.stroke();
    if(r>2.5){ctx.beginPath();ctx.moveTo(a[0]-o,a[1]-o);ctx.lineTo(b[0]-o+.01,b[1]-o+.01);ctx.strokeStyle=shade(p.col,1.28);ctx.lineWidth=Math.max(1,r*.5);ctx.stroke();}});}
/* mount(el, spec, opts) -> {play, pause, toggle, step, destroy, playing, spec}. opts: {height, view, colors, autoplay, reduced, onPhase(text, seconds)} */
function mount(el,spec,opts){opts=opts||{};var C={},k,cv=document.createElement("canvas"),ctx,w=0,h=0,dpr=1,F=fit(spec),tl=timeline(spec),view=opts.view!=null?opts.view:(spec.view!=null?spec.view:35);
  for(k in COL)C[k]=(opts.colors&&opts.colors[k])||COL[k];
  var t=0,last=0,raf=0,on=false,dead=false,lastCue=null,drag=null,frames=0;
  cv.style.cssText="display:block;width:100%;height:"+(opts.height||220)+"px;touch-action:pan-y;border-radius:12px";cv.setAttribute("role","img");cv.setAttribute("aria-label",opts.label||("Animated demonstration: "+(spec.name||"the movement")));
  el.appendChild(cv);ctx=cv.getContext("2d");
  // Let paused poses use native pixels up to 3x. Keep the 2x playback budget.
  function size(){
    var r=cv.getBoundingClientRect();
    w=Math.max(120,Math.round(r.width));h=Math.max(120,Math.round(r.height));
    dpr=Math.min(window.devicePixelRatio||1,on?2:3,Math.sqrt(3000000/(w*h)));
    var W=Math.round(w*dpr),H=Math.round(h*dpr);
    if(cv.width===W&&cv.height===H)return false;
    cv.width=W;cv.height=H;return true;
  }
  function refreshDensity(){if(!dead&&window.devicePixelRatio>2&&cv.clientWidth&&size())paint();}
  function paint(){if(dead)return;frames++;if(!w)size();var a=poseAt(spec,tl,t),J=solvePose(a.P);ctx.setTransform(dpr,0,0,dpr,0,0);draw(ctx,w,h,spec,J,view,F,C);
    if(opts.onPhase&&a.phase!==lastCue){lastCue=a.phase;try{opts.onPhase(a.phase.cue,a.phase.s,a.rep);}catch(e){}}}
  function tick(now){raf=0;if(!on||dead)return;if(last)t+=Math.min(.1,(now-last)/1000)*(opts.speed||1);last=now;paint();raf=requestAnimationFrame(tick);}
  function play(){if(on||dead)return;on=true;last=0;refreshDensity();raf=requestAnimationFrame(tick);}
  function pause(){var wasOn=on;on=false;if(raf)cancelAnimationFrame(raf);raf=0;if(wasOn)refreshDensity();}
  function step(){pause();var cur=poseAt(spec,tl,t).k;t=0;var i,best=0;/* jump to the next still: the start, then the far end */
    for(i=0;i<tl.ph.length;i++)if(tl.ph[i].k1!==tl.ph[0].k0){best=tl.ph[i].t0+tl.ph[i].d-1e-4;break;}
    t=Math.abs(cur-tl.ph[0].k0)<.01?best:0;lastCue=null;paint();}
  function down(e){drag={x:e.clientX,v:view};}
  function move(e){if(!drag)return;var dx=e.clientX-drag.x;if(Math.abs(dx)<4)return;view=drag.v-dx*.6;if(!on)paint();}
  function up(){drag=null;}
  cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);cv.addEventListener("pointerleave",up);
  var ro=null;if(window.ResizeObserver){ro=new ResizeObserver(function(){requestAnimationFrame(function(){if(dead)return;size();paint();/* a canvas measured again is empty: draw at once, playing or not */});});ro.observe(cv);}
  size();paint();if(opts.autoplay!==false&&!opts.reduced)play();
  return {play:play,pause:pause,toggle:function(){if(on)pause();else play();return on;},step:step,playing:function(){return on;},spec:spec,canvas:cv,
    setView:function(v){view=v;if(!on)paint();},seek:function(x){t=x;lastCue=null;paint();},setSpeed:function(x){opts.speed=x;},time:function(){return t;},frames:function(){return frames;},
    destroy:function(){dead=true;pause();if(ro)ro.disconnect();cv.removeEventListener("pointerdown",down);cv.removeEventListener("pointermove",move);cv.removeEventListener("pointerup",up);cv.removeEventListener("pointercancel",up);cv.removeEventListener("pointerleave",up);if(cv.parentNode)cv.parentNode.removeChild(cv);}};}
window.ExDemo={version:"1.0",D:D,mount:mount,solve:solve,solvePose:solvePose,check:check,timeline:timeline,fit:fit,COL:COL};
})();
