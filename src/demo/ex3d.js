/* EX3D (v20): plays a 3D exercise clip in a WebGL canvas, on the app's own tempo and cues. No library, nothing stored.
   The posing, the skin and the muscle painting are ported from the TalktoFit web player (MIT, (c) 2026 Mustafa Cihat Aykas; notice in
   demo3d/LICENCES.txt and on the Guide). The packs in demo3d/ are plain scripts, so they load the same way from a file, a web page and the
   claude.ai viewer: load(key) resolves with everything a movement needs, or rejects, and the caller keeps the drawn figure it already shows.
   window.EX3D = {can, load, mount, pack, _}. window.EX3D_MAP (ex3d_map.js) says which movement has a clip. */
(function(){"use strict";
var BASE="demo3d/",V=window.EX3D_V?"?v="+window.EX3D_V:"",WAIT=20000,PX=2,TS=1/8192,packs={},jobs={},waiting={};
/* ---- packs ---- */
function bytesOf(b64){var s=atob(b64),n=s.length,u=new Uint8Array(n),i;for(i=0;i<n;i++)u[i]=s.charCodeAt(i);return u;}
function inflate(u){return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer().then(function(b){return new Uint8Array(b);});}
function read(u){var l=u[0]|u[1]<<8|u[2]<<16|u[3]<<24,h=JSON.parse(new TextDecoder().decode(u.subarray(4,4+l))),at=4+l,k,o={h:h};
  for(k in h.s){var s=h.s[k],p=at+s[1],n=s[2],d=s[3],i,a;
    if(s[0]==="raw")a=u.slice(p,p+n);
    else if(s[0]==="b"){a=new Int8Array(n);for(i=0;i<n;i++)a[i]=u[p+i]+(i>=d?a[i-d]:0);}
    else{a=s[0]==="q"?new Int16Array(n):new Uint16Array(n);for(i=0;i<n;i++)a[i]=(u[p+i]|u[p+n+i]<<8)+(i>=d?a[i-d]:0);}
    o[k]=a;}
  return o;}
function pack(name,b64){var w=waiting[name];delete waiting[name];if(w)w(b64);}
/* one pack: a script tag, once; a failure is forgotten, so the next opening tries again. The address carries the clips' version, so an old copy kept
   by the browser is never used with a new page; a host that does not know the version gets one more try without it */
function get(name){if(packs[name])return Promise.resolve(packs[name]);if(jobs[name])return jobs[name];
  var p=(V?tag(name,V).catch(function(e){if(e.slow)throw e;return tag(name,"");}):tag(name,"")).then(bytesOf).then(inflate).then(read).then(function(o){packs[name]=o;return o;});
  function end(){delete jobs[name];}p.then(end,end);jobs[name]=p;return p;}
function tag(name,v){
  var el=document.createElement("script"),timer=0;
  var p=new Promise(function(ok,no){waiting[name]=ok;el.async=true;el.src=BASE+name+".js"+v;el.onerror=function(){no(new Error("not found: "+name));};
      el.onload=function(){if(waiting[name])no(new Error("empty pack: "+name));};timer=setTimeout(function(){var e=new Error("too slow: "+name);e.slow=true;no(e);},WAIT);document.head.appendChild(el);});
  function end(){clearTimeout(timer);delete waiting[name];if(el.parentNode)el.parentNode.removeChild(el);}
  p.then(end,end);return p;}
var glOK=null;
function can(key){if(!window.EX3D_MAP||!Object.prototype.hasOwnProperty.call(window.EX3D_MAP,key)||typeof DecompressionStream!=="function")return false;
  if(glOK===null){try{var c=document.createElement("canvas"),g=c.getContext("webgl");glOK=!!g;var x=g&&g.getExtension("WEBGL_lose_context");if(x)x.loseContext();}catch(e){glOK=false;}}return glOK;}
function names(M){return ["core","rig-"+M.r,"clip-"+M.c].concat(M.e.map(function(e){return "eq-"+e;}));}
function load(key){var M=window.EX3D_MAP[key];return Promise.all(names(M).map(get)).then(function(a){var eq={};M.e.forEach(function(e,i){eq[e]=a[3+i];});
    return skinPic(a[0]).then(function(img){
      /* clips and equipment are dropped once they are on screen; the body and the hand shapes are kept for the next movement */
      names(M).forEach(function(n){if(/^(clip|eq)-/.test(n))delete packs[n];});
      return {map:M,core:a[0],rig:a[1],clip:a[2],eq:eq,img:img};});});}
function skinPic(core){if(core.img)return Promise.resolve(core.img);return new Promise(function(ok,no){var im=new Image(),s="",u=core.skin,i;for(i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
    im.onload=function(){core.img=im;ok(im);};im.onerror=function(){no(new Error("skin picture"));};im.src="data:image/jpeg;base64,"+btoa(s);});}
/* ---- small vector and quaternion helpers (a quaternion is x, y, z, w) ---- */
function qmul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
function qrot(q,v){var x=q[0],y=q[1],z=q[2],w=q[3],a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a];}
function qconj(q){return [-q[0],-q[1],-q[2],q[3]];}
function qnorm(q){var l=Math.hypot(q[0],q[1],q[2],q[3])||1;return [q[0]/l,q[1]/l,q[2]/l,q[3]/l];}
function slerp(a,b,t){var d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=d<0?-1:1,u,v,th;d=Math.min(1,Math.abs(d));if(d>.9995){u=1-t;v=t*s;}else{th=Math.acos(d);u=Math.sin((1-t)*th)/Math.sin(th);v=s*Math.sin(t*th)/Math.sin(th);}
  return qnorm([u*a[0]+v*b[0],u*a[1]+v*b[1],u*a[2]+v*b[2],u*a[3]+v*b[3]]);}
function qbasis(x,y,z){/* columns x, y, z */var t=x[0]+y[1]+z[2],s;if(t>0){s=.5/Math.sqrt(t+1);return [(y[2]-z[1])*s,(z[0]-x[2])*s,(x[1]-y[0])*s,.25/s];}
  if(x[0]>y[1]&&x[0]>z[2]){s=2*Math.sqrt(1+x[0]-y[1]-z[2]);return [.25*s,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s];}
  if(y[1]>z[2]){s=2*Math.sqrt(1+y[1]-x[0]-z[2]);return [(y[0]+x[1])/s,.25*s,(z[1]+y[2])/s,(z[0]-x[2])/s];}
  s=2*Math.sqrt(1+z[2]-x[0]-y[1]);return [(z[0]+x[2])/s,(z[1]+y[2])/s,.25*s,(x[1]-y[0])/s];}
function lerp(a,b,t){return a+(b-a)*t;}
function unit(v){var l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
/* ---- the body ---- */
var TALL=1.82;
function joint(name,open){var s=/L$/.test(name)?-1:1,at=function(x,y,z){return [s*x*TALL,y*TALL,z*TALL];},j={name:name,pivot:null,rest:[0,0,0,1],origin:[0,0,0]};
  if(/^upper/.test(name))j.pivot=at(.106,.782,-.029);if(/^fore/.test(name))j.pivot=at(.162,.641,-.032);
  if(/^grip/.test(name)){var al=unit([s*(open?.38:.35),-1,open?.12:.1]),sd=unit(cross(al,[0,0,open?-1:1]));j.rest=qbasis(sd,al,cross(sd,al));
    var o=at(.212,.52,-.004),e=qrot(j.rest,[0,.09,open?0:.015]);j.origin=[o[0]+e[0],o[1]+e[1],o[2]+e[2]];j.pivot=[0,0,0];}
  return j;}
function Skin(set){var clip=set.clip,rig=set.rig,core=set.core,h=clip.h,n=rig.h.joints.length,open=h.rig.indexOf("palm")===0,self=this,i,c,k;
  this.n=n;this.clip=clip;this.weld=core.weld;this.J=rig.h.joints.map(function(x){return joint(x,open);});
  this.hands=(h.joints||[]).map(function(x){var q=rig.h.joints.indexOf(x);if(q<0)throw new Error("joint "+x);if(!self.J[q].pivot)self.J[q].pivot=[0,0,0];return q;});
  this.spans=rig.spans;this.bones=rig.bones;var B=this.bind=new Float32Array(rig.bind.length);for(i=0;i<B.length;i++)B[i]=rig.bind[i]/8192;
  /* a vertex's shares add up to one again after the rounding */
  for(i=0,c=0;i<this.spans.length;i++){var sum=0;for(k=0;k<this.spans[i];k++)sum+=B[4*(c+k)+3];if(sum>.5)for(k=0;k<this.spans[i];k++)for(var a=0;a<4;a++)B[4*(c+k)+a]/=sum;c+=this.spans[i];}
  var N=this.count=this.spans.length;this.points=new Float32Array(3*N);this.normals=new Float32Array(3*N);this.arm=new Uint8Array(N);this.restP=new Float32Array(3*N);
  this.now=[];for(i=0;i<n;i++)this.now.push({q:[0,0,0,1],p:[0,0,0]});this.mat=new Float64Array(12*n);this.real=new Float64Array(4*n);this.dual=new Float64Array(4*n);
  for(i=0,c=0;i<N;i++){var x=0,y=0,z=0;for(k=0;k<this.spans[i];k++,c++){var j=this.J[this.bones[c]],w=B[4*c+3],v=qrot(j.rest,[B[4*c],B[4*c+1],B[4*c+2]]);x+=v[0]+w*j.origin[0];y+=v[1]+w*j.origin[1];z+=v[2]+w*j.origin[2];
      if(this.spans[i]>1&&w>0&&/^(upper|fore)/.test(j.name))this.arm[i]=1;}
    this.restP[3*i]=x;this.restP[3*i+1]=y;this.restP[3*i+2]=z;}
  /* the triangles of each muscle together, the rest of the body first */
  var src=core.indices,used=new Uint8Array(src.length/3),f=clip.faces,out=this.indices=new Uint16Array(src.length),o=0;for(i=0;i<f.length;i++)used[f[i]]=1;
  var put=function(q){out[o++]=src[3*q];out[o++]=src[3*q+1];out[o++]=src[3*q+2];};for(i=0;i<used.length;i++)if(!used[i])put(i);for(i=0;i<f.length;i++)put(f[i]);
  this.tri=new Uint16Array(out.length);for(i=0;i<out.length;i++)this.tri[i]=core.weld[out[i]];
  this.bar=[0,0,0];this.ends=new Float32Array(6*h.parts.filter(function(p){return p.length===4;}).length);this.places=new Float32Array(7*h.rigid.length);}
/* where on a path a moment is: half = which half of the loop, f = how far along it, 0 to 1. Returns the key before and the share of the next one */
Skin.prototype.find=function(form,half,f){var P=this.clip.h.paths[form],A=this.clip["a_"+form],a=P.t[half],b=P.t[half+1],v=f*1000;if(v<=0)return [a,0];if(v>=1000)return [b-1,1];
  var lo=a,hi=b;while(hi-lo>1){var m=(lo+hi)>>1;if(A[m]<=v)lo=m;else hi=m;}var from=lo===a?0:A[lo],d=A[hi]-from;return [lo,d>0?(v-from)/d:0];};
function key7(a,k){return {q:[a[k]/32767,a[k+1]/32767,a[k+2]/32767,a[k+3]/32767],p:[a[k+4]*TS,a[k+5]*TS,a[k+6]*TS]};}
/* blended round the joint's centre: a plain blend of two turns would shrink the limb */
function mix(A,B,t,pv){if(t<=0)return {q:qnorm(A.q),p:A.p};if(t>=1)return {q:qnorm(B.q),p:B.p};var q=slerp(A.q,B.q,t);if(!pv)return {q:q,p:[lerp(A.p[0],B.p[0],t),lerp(A.p[1],B.p[1],t),lerp(A.p[2],B.p[2],t)]};
  var a=qrot(qnorm(A.q),pv),b=qrot(qnorm(B.q),pv),r=qrot(q,pv);return {q:q,p:[0,1,2].map(function(c){return lerp(a[c]+A.p[c],b[c]+B.p[c],t)-r[c];})};}
/* where: {half, f}; forms: {good: 1} or a blend such as {good: .4, flare: .6} */
Skin.prototype.pose=function(half,f,forms){this.place(half,f,forms);this.bend();this.shade();return this;};
Skin.prototype.place=function(half,f,forms){var n=this.n,C=this.clip,tot=0,i,c,form;this.bar=[0,0,0];this.ends.fill(0);this.places.fill(0);
  for(form in forms){var w=forms[form];if(!(w>0))continue;var at=this.find(form,half,f),k=at[0],t=at[1],P=C["p_"+form];
    for(i=0;i<n;i++){var a=7*(n*k+i),J=this.J[i],m=mix(key7(P,a),key7(P,a+7*n),t,J.pivot);this.now[i]=tot?mix(this.now[i],m,w/(tot+w),J.pivot):m;}
    tot+=w;
    var add=function(arr,out,sc){if(!arr)return;var L=out.length;for(c=0;c<L;c++)out[c]+=w*lerp(arr[L*k+c],arr[L*(k+1)+c],t)*sc(c);};
    add(C["b_"+form],this.bar,function(){return TS;});add(C["e_"+form],this.ends,function(){return TS;});add(C["r_"+form],this.places,function(c){return c%7<3?TS:1/32767;});}};
Skin.prototype.bend=function(){var J=this.J,N=this.now,M=this.mat,R=this.real,D=this.dual,S=this.spans,Bn=this.bones,B=this.bind,rest=this.restP,P=this.points,arm=this.arm,i,c;
  for(i=0;i<this.n;i++){var q=N[i].q,p=N[i].p,x=q[0],y=q[1],z=q[2],w=q[3],k=12*i;
    M[k]=1-2*(y*y+z*z);M[k+1]=2*(x*y-z*w);M[k+2]=2*(x*z+y*w);M[k+3]=p[0];M[k+4]=2*(x*y+z*w);M[k+5]=1-2*(x*x+z*z);M[k+6]=2*(y*z-x*w);M[k+7]=p[1];M[k+8]=2*(x*z-y*w);M[k+9]=2*(y*z+x*w);M[k+10]=1-2*(x*x+y*y);M[k+11]=p[2];
    var a=qmul(q,qconj(J[i].rest)),o=qrot(a,J[i].origin),d=qmul([(p[0]-o[0])/2,(p[1]-o[1])/2,(p[2]-o[2])/2,0],a);for(c=0;c<4;c++){R[4*i+c]=a[c];D[4*i+c]=d[c];}}
  for(i=0,c=0;i<this.count;i++){var e=c+S[i],X=0,Y=0,Z=0;
    if(arm[i]){/* dual quaternions keep the shoulder and the elbow round */var rx=0,ry=0,rz=0,rw=0,dx=0,dy=0,dz=0,dw=0;
      for(;c<e;c++){var b=4*Bn[c],g=B[4*c+3];if(rx*R[b]+ry*R[b+1]+rz*R[b+2]+rw*R[b+3]<0)g=-g;rx+=g*R[b];ry+=g*R[b+1];rz+=g*R[b+2];rw+=g*R[b+3];dx+=g*D[b];dy+=g*D[b+1];dz+=g*D[b+2];dw+=g*D[b+3];}
      var l=Math.sqrt(rx*rx+ry*ry+rz*rz+rw*rw)||1;rx/=l;ry/=l;rz/=l;rw/=l;dx/=l;dy/=l;dz/=l;dw/=l;
      var vx=rest[3*i],vy=rest[3*i+1],vz=rest[3*i+2],ax=2*(ry*vz-rz*vy),ay=2*(rz*vx-rx*vz),az=2*(rx*vy-ry*vx);
      X=vx+rw*ax+ry*az-rz*ay+2*(-dw*rx+dx*rw-dy*rz+dz*ry);Y=vy+rw*ay+rz*ax-rx*az+2*(-dw*ry+dx*rz+dy*rw-dz*rx);Z=vz+rw*az+rx*ay-ry*ax+2*(-dw*rz-dx*ry+dy*rx+dz*rw);
    }else for(;c<e;c++){var m=12*Bn[c],q0=B[4*c],q1=B[4*c+1],q2=B[4*c+2],q3=B[4*c+3];X+=M[m]*q0+M[m+1]*q1+M[m+2]*q2+M[m+3]*q3;Y+=M[m+4]*q0+M[m+5]*q1+M[m+6]*q2+M[m+7]*q3;Z+=M[m+8]*q0+M[m+9]*q1+M[m+10]*q2+M[m+11]*q3;}
    P[3*i]=X;P[3*i+1]=Y;P[3*i+2]=Z;}};
Skin.prototype.shade=function(){var p=this.points,n=this.normals,T=this.tri,i;n.fill(0);
  for(i=0;i<T.length;i+=3){var a=3*T[i],b=3*T[i+1],c=3*T[i+2],ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    n[a]+=x;n[a+1]+=y;n[a+2]+=z;n[b]+=x;n[b+1]+=y;n[b+2]+=z;n[c]+=x;n[c+1]+=y;n[c+2]+=z;}
  for(i=0;i<n.length;i+=3){var l=Math.sqrt(n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l;}};
/* how much of the muscle colour each vertex takes; lev has one number a muscle of the clip */
Skin.prototype.paint=function(lev){var T=this.tri,N=this.count,W=new Float32Array(N),S=new Float32Array(N),X=new Float32Array(N),at=0,i,j,pass;
  this.clip.h.counts.forEach(function(size,g){var t=g?Math.min(1,Math.max(0,lev[g-1]||0)):0,v=t===0?0:.5-Math.sin(Math.asin(1-2*t)/3);for(i=at;i<at+size;i++){W[T[i]]+=v;S[T[i]]++;}at+=size;});
  for(i=0;i<N;i++){S[i]=1/Math.max(1,S[i]);W[i]*=S[i];}
  for(pass=0;pass<6;pass++){for(i=0;i<T.length;i+=3){var s=(W[T[i]]+W[T[i+1]]+W[T[i+2]])/3;for(j=0;j<3;j++)X[T[i+j]]+=s;}for(i=0;i<N;i++)W[i]=X[i]*S[i];X.fill(0);}
  return W;};
/* fades out from the marked place of a mistake, measured along the skin in the pose of the moment */
Skin.prototype.spot=function(region,radius){var p=this.points,T=this.tri,N=this.count,d=new Float32Array(N).fill(Infinity),front=[],C=this.clip,i,E=[];
  ["L","R"].forEach(function(s){var a=C["m_"+region+s];if(a)for(var q=0;q<a.length;q++)front.push(a[q]);});if(!front.length)return null;
  front.forEach(function(q){d[q]=0;});for(i=0;i<N;i++)E.push([]);for(i=0;i<T.length;i+=3){E[T[i]].push(T[i+1]);E[T[i+1]].push(T[i+2]);E[T[i+2]].push(T[i]);}
  while(front.length){var next=[];front.forEach(function(a){E[a].forEach(function(b){var v=d[a]+Math.hypot(p[3*a]-p[3*b],p[3*a+1]-p[3*b+1],p[3*a+2]-p[3*b+2]);if(v<radius&&v<d[b]){d[b]=v;next.push(b);}});});front=next;}
  for(i=0;i<N;i++)d[i]=Math.max(0,1-d[i]/radius);return d;};
/* ---- the picture ---- */
var VS="attribute vec3 pos,nor;attribute vec2 uv;attribute float mark;uniform mat4 vp,mo;varying vec3 n,w;varying vec2 u;varying float m;void main(){vec4 q=mo*vec4(pos,1.);w=q.xyz;n=mat3(mo)*nor;u=uv;m=mark;gl_Position=vp*q;}";
var FS="precision highp float;varying vec3 n,w;varying vec2 u;varying float m;uniform vec3 col,tint,eye;uniform float pic,most,gain,rough,flat_,alpha;uniform sampler2D tex;"
 +"vec3 lin(vec3 c){return pow(c,vec3(2.2));}"
 +"void main(){if(flat_>.5){float a=texture2D(tex,u).a;gl_FragColor=vec4(0.,0.,0.,a*alpha);return;}"
 +"vec3 c=lin(col);if(pic>.5){c*=lin(texture2D(tex,u).rgb);c=mix(c,lin(tint),most*smoothstep(0.,1.,clamp(m*gain,0.,1.)));}"
 +"vec3 N=normalize(n),V=normalize(eye-w);if(dot(N,V)<0.)N=-N;"
 +"vec3 L=mix(vec3(.49,.55,.63),vec3(1.),.5+.5*N.y)*1.5,s=vec3(0.);"
 +"vec3 a=normalize(vec3(-2.5,5.,3.5)),b=normalize(vec3(2.,2.,-3.)),d=normalize(vec3(1.,0.,2.));"
 +"L+=2.1*max(0.,dot(N,a))+.9*max(0.,dot(N,b))+.5*max(0.,dot(N,d));"
 +"float g=mix(60.,16.,rough);s+=vec3(.16*(1.-rough*.6))*(2.1*pow(max(0.,dot(N,normalize(a+V))),g)+.9*pow(max(0.,dot(N,normalize(b+V))),g));"
 +"gl_FragColor=vec4(pow(c*L/3.14159+s,vec3(1./2.2)),1.);}";
/* this shader is only built where the phone's fragment shaders offer high precision (studio() asks first), so the depth is read at high precision too: a sampler is low by default.
   the studio (v22): a soft key light from the upper left of the camera with a shadow that follows the pose, a cool fill, a rim light from behind, skin that lets a little
   light round the edge, steel that mirrors the lamps, a film-like tone curve and a pool of light on the floor. It needs nothing WebGL 1 does not promise; where a shader or a
   buffer is refused, the plain picture above is drawn as before. sm, dep = the scene seen from the key light (depth in four bytes); ka, kb, kd = the directions of key, rim and fill */
var FS2="precision highp float;varying vec3 n,w;varying vec2 u;varying float m;uniform vec3 col,tint,eye,ka,kb,kd;uniform float pic,most,gain,rough,met,sz;uniform sampler2D tex;uniform highp sampler2D dep;uniform mat4 sm;"
 +"vec3 lin(vec3 c){return pow(c,vec3(2.2));}"
 +"float hit(vec2 p,float z){return step(z,dot(texture2D(dep,p),vec4(1.,1./255.,1./65025.,1./16581375.)));}"
 +"float lit(vec3 p){vec3 q=(sm*vec4(p,1.)).xyz*.5+.5;if(abs(q.x-.5)>.49||abs(q.y-.5)>.49)return 1.;vec2 t=q.xy*sz-.5,f=fract(t),b=(floor(t)+.5)/sz;float s=0.;"
 +"for(int j=0;j<4;j++){float y=j==0?1.-f.y:j==3?f.y:1.;for(int i=0;i<4;i++){float x=i==0?1.-f.x:i==3?f.x:1.;s+=x*y*hit(b+vec2(float(i)-1.,float(j)-1.)/sz,q.z);}}return s/9.;}"
 +"vec3 room(vec3 r,float k,float s){vec3 e=mix(vec3(.05,.05,.055),vec3(.3,.33,.38),smoothstep(-.35-k,.5+k,r.y));e+=.25*(1.-smoothstep(0.,.22+k,abs(r.y-.12)));"
 +"e+=3.2*(1.-k*.7)*s*smoothstep(.8-k*.7,.93+k*.07,dot(r,ka));e+=1.7*(1.-k*.7)*smoothstep(.72-k*.6,.92+k*.08,dot(r,kb));return e+.6*smoothstep(.7-k*.6,.95,dot(r,kd));}"
 +"vec3 film(vec3 o){return o*(2.51*o+.03)/(o*(2.43*o+.59)+.14);}"
 +"void main(){vec3 c=lin(col);if(pic>.5){c*=lin(texture2D(tex,u).rgb);c=mix(c,lin(tint),most*1.08*smoothstep(0.,1.,clamp(m*gain,0.,1.)));}"
 +"vec3 N=normalize(n),V=normalize(eye-w);if(dot(N,V)<0.)N=-N;float nl=dot(N,ka),nv=clamp(dot(N,V),.001,1.),s=sz<1.?1.:nl>-.3*pic?lit(w+N*.014+ka*.008):0.;"
 +"vec3 wr=pic*vec3(.26,.17,.13),S=mix(vec3(s),pow(vec3(s),vec3(.7,1.,1.15)),pic),K=vec3(3.15,2.95,2.7)*S*max((nl+wr)/((1.+wr)*(1.+wr)),0.);"
 +"vec3 L=mix(vec3(.15,.135,.125),vec3(.4,.46,.56),.5+.5*N.y)*mix(.7,1.,s)+K+vec3(.5,.58,.72)*max((dot(N,kd)+.4)/1.96,0.)+vec3(1.25,1.4,1.6)*max(dot(N,kb),0.);"
 +"vec3 F0=mix(vec3(.04),c,met),F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.),H=normalize(ka+V);float a=rough*rough,q=clamp(dot(N,H),0.,1.),d=q*q*(a*a-1.)+1.,g=max(nl,0.),k=(rough+1.)*(rough+1.)/8.;"
 +"vec3 o=c*(1.-met)*L/3.14159+F*room(reflect(-V,N),rough,s)*mix(.55,1.,met);o+=F*s*3.4*g*min(a*a/(3.14159*d*d),12.)/(4.*(nv*(1.-k)+k)*(g*(1.-k)+k)+.001);"
 +"o*=.76;float l=dot(o,vec3(.3,.55,.15))+.0001;o=mix(film(o),o*film(vec3(l)).x/l,.75);gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1.);}";
/* the scene from the key light, for the shadows on the body and the equipment */
var VSD="attribute vec3 pos;uniform mat4 vp,mo;void main(){gl_Position=vp*mo*vec4(pos,1.);}";
var FSD="precision highp float;void main(){vec4 e=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}";
/* the scene pressed flat on the floor along the key light: green = in shadow, red = close to the floor; the lowest point wins. fl = middle x, middle z, half the width */
var VSF="attribute vec3 pos;uniform mat4 mo;uniform vec4 fl;uniform vec3 ka;varying float h;void main(){vec4 q=mo*vec4(pos,1.);h=max(q.y,0.);gl_Position=vec4((q.xz-ka.xz/ka.y*h-fl.xy)/fl.z,min(h/1.5,2.)-1.,1.);}";
var FSF="precision highp float;varying float h;void main(){gl_FragColor=vec4(exp(-h*11.),1.,0.,1.);}";
var VSB="attribute vec3 pos;varying vec2 u;void main(){u=pos.xy*.5+.5;gl_Position=vec4(pos.xy,0.,1.);}";
var FSB="precision highp float;varying vec2 u;uniform sampler2D tex;uniform vec2 by;void main(){vec2 s=vec2(0.),t=vec2(0.);for(int i=-7;i<=7;i++){float x=float(i);vec2 k=exp(-x*x/vec2(9.,22.));s+=k*texture2D(tex,u+by*x).rg;t+=k;}gl_FragColor=vec4(s/t,0.,1.);}";
var FSP="precision highp float;varying vec3 w;uniform vec4 fl;uniform sampler2D tex;void main(){vec2 p=w.xz-fl.xy;float r=length(p)/fl.w,g=1.-smoothstep(.1,1.,r);vec2 c=texture2D(tex,p/fl.z*.5+.5).rg;"
 +"float s=(1.-.72*c.g)*(1.-.75*min(c.r*1.3,1.)),a=g*.72,d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)/255.;gl_FragColor=vec4(vec3(.27,.31,.385)*s*a+d*a,a);}";
function program(gl,vs,fs,us){var g=gl.createProgram(),u={};[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].forEach(function(s){var o=gl.createShader(s[0]);gl.shaderSource(o,s[1]);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){var why=gl.getShaderInfoLog(o);gl.deleteShader(o);gl.deleteProgram(g);throw new Error("shader "+why);}gl.attachShader(g,o);gl.deleteShader(o);});
  ["pos","nor","uv","mark"].forEach(function(n,i){gl.bindAttribLocation(g,i,n);});gl.linkProgram(g);if(!gl.getProgramParameter(g,gl.LINK_STATUS)){gl.deleteProgram(g);throw new Error("link");}us.split(" ").forEach(function(n){u[n]=gl.getUniformLocation(g,n);});return {p:g,u:u};}
function target(gl,size,soft){var t=gl.createTexture(),f=gl.createFramebuffer(),r=gl.createRenderbuffer(),k=soft?gl.LINEAR:gl.NEAREST;gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,k);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,k);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);
  var ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);var o={t:t,f:f,r:r,s:size};if(!ok){untarget(gl,o);throw new Error("framebuffer");}return o;}
function untarget(gl,o){gl.deleteFramebuffer(o.f);gl.deleteTexture(o.t);gl.deleteRenderbuffer(o.r);}
/* steel is a mirror; frames are painted; pads, plates and cables are dull: [roughness, metal] */
function finish(c){return c===0xd4dcde||c===0xbac1c2?[.27,1]:c===0xb4bbbf?[.42,0]:c===0x1f2328?[.72,0]:[.5,0];}
/* how often and how sharp a picture may be drawn, from what it really costs: note(gap between two screen refreshes, own work for a picture), in milliseconds. It starts at thirty
   pictures a second. Sixty and a finer grid only while the work takes under 6 ms and the screen keeps its beat; back to thirty when that ends, and after a second fall for good.
   A phone that cannot hold even half of thirty gets a coarser grid and
   no shadows on the body itself (those on the floor stay); if that is not enough, the plain picture, so no phone is slower than it was before the studio */
function governor(){var g={fast:false,lean:false,plain:false,n:0,gap:0,cost:0,falls:0,
  note:function(gap,cost){if(gap>250)return false;g.n++;var k=g.n<8?1/g.n:.12;g.gap+=(gap-g.gap)*k;if(cost!=null)g.cost+=(cost-g.cost)*(g.cost?.12:1);var was=g.fast+":"+g.lean+g.plain;
    if(g.fast){if(g.n>12&&(g.gap>21||g.cost>8)){g.fast=false;g.falls++;g.n=0;}}else if(!g.lean&&g.n>(g.falls?600:40)&&g.falls<2&&g.gap<18.5&&g.cost<6){g.fast=true;g.n=0;}else if(!g.plain&&g.n>14&&g.gap>70){if(g.lean)g.plain=true;g.lean=true;g.n=0;}return was!==g.fast+":"+g.lean+g.plain;},
  px:function(){return g.lean?1.5:g.fast?3:PX;},wait:function(moving){return g.fast&&moving?12:30;}};return g;}
function mat(q,p,s){var x=q[0],y=q[1],z=q[2],w=q[3];s=s||[1,1,1];return new Float32Array([(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,p[0],p[1],p[2],1]);}
var ONE=mat([0,0,0,1],[0,0,0]);
function rgb(c){return [(c>>16&255)/255,(c>>8&255)/255,(c&255)/255];}
function hex(s){return rgb(parseInt(String(s).replace("#",""),16));}
/* a bench, a cable or a machine part: a cylinder (0), a box (1) or a ball (2), one unit in size */
function shape(t){var P=[],N=[],I=[],i,j,k;
  if(t===1){[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach(function(n){var a=n[0]?[0,1,0]:[1,0,0],b=cross(n,a),o=P.length/3;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){for(k=0;k<3;k++){P.push(.5*(n[k]+c[0]*a[k]+c[1]*b[k]));N.push(n[k]);}});I.push(o,o+1,o+2,o,o+2,o+3);});}
  else if(t===0){for(i=0;i<=24;i++){var a=i/24*2*Math.PI,x=Math.sin(a),z=Math.cos(a);P.push(.5*x,.5,.5*z,.5*x,-.5,.5*z);N.push(x,0,z,x,0,z);if(i<24)I.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2);}
    [1,-1].forEach(function(s){var o=P.length/3;P.push(0,.5*s,0);N.push(0,s,0);for(i=0;i<=24;i++){var a=i/24*2*Math.PI;P.push(.5*Math.sin(a),.5*s,.5*Math.cos(a));N.push(0,s,0);if(i<24)I.push(o,o+1+i,o+2+i);}});}
  else for(j=0;j<=12;j++)for(i=0;i<=18;i++){var th=j/12*Math.PI,ph=i/18*2*Math.PI,v=[Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)];P.push(.5*v[0],.5*v[1],.5*v[2]);N.push(v[0],v[1],v[2]);if(j<12&&i<18){k=j*19+i;I.push(k,k+19,k+1,k+1,k+19,k+20);}}
  return {p:new Float32Array(P),n:new Float32Array(N),i:new Uint16Array(I)};}
/* from (0,1,0) to a direction */
function upTo(d){var c=d[1];if(c<-.99999)return [1,0,0,0];return qnorm([d[2],0,-d[0],1+c]);}
function stretch(e,k,w,dp){var a=[e[k],e[k+1],e[k+2]],b=[e[k+3],e[k+4],e[k+5]],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(d[0],d[1],d[2]);return l<1e-4?null:mat(upTo([d[0]/l,d[1]/l,d[2]/l]),[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[w,l,dp]);}
function ease(x){return x*x*(3-2*x);}
/* a clip's muscle by the app's names for it: the picture lights what the card's "Working" line says, no more */
var MUS={"Chest":["chest","upper chest"],"Upper Back":["mid back","upper back"],"Traps":["traps","lower traps"],"Core":["abs","core"]};
function levels(namesOf,m,m2){return namesOf.map(function(n){var a=MUS[n]||[n.toLowerCase()],has=function(l){return (l||[]).some(function(x){return a.indexOf(x)>=0;});};return has(m)?1:has(m2)?.5:0;});}
/* mount(el, set, opts): set from load(); opts: {tl (ExDemo.timeline), m, m2, height, reduced, speed, label, onPhase(cue, s), onLost, colors}.
   The same handle as ExDemo.mount, plus form(id): null for the correct form, else a mistake's id. */
/* the load on the working muscle through a rep (29 Dec 2026, K109). k is 0 where the muscle is short (the lifted end) and 1 where it is long. Each clip has the place where the
   leverage against the muscle is longest and the share of that load left at the far end: [place, share]. The readings marked in LEARNINGS (29 Dec 2026) were measured on the clips. A model read from the joint angles and the line of pull, not a measurement.
   The colour moves with the load, on one scale for each direction: yellow, orange, red while the muscle lifts or holds; cyan, blue, violet while it lowers (LEDGER 77) */
var HEAT={"barbell-bench-press":[1,.6],"barbell-bent-over-row":[.1,.5],"barbell-deadlift":[1,.15],"barbell-hip-thrust":[0,.75],"barbell-incline-bench-press":[1,.6],"barbell-overhead-press":[.5,.55],"barbell-romanian-deadlift":[1,.12],"barbell-shrug":[.3,.75],"barbell-squat":[1,.15],
"cable-low-single-arm-lateral-raise":[.7,.6],"cable-pec-fly":[.6,.5],"cable-rope-face-pulls":[.2,.5],"cable-rope-overhead-tricep-extension":[.25,.05],"cable-rope-pullover":[.4,.35],"cable-rope-pushdown":[.7,.3],"chest-supported-dumbbell-row":[.1,.4],"dumbbell-bulgarian-split-squat":[1,.2],
"dumbbell-curl":[.45,.2],"dumbbell-deadlift":[1,.15],"dumbbell-goblet-squat":[1,.15],"dumbbell-hammer-curl":[.45,.2],"dumbbell-incline-bench-press":[1,.25],"dumbbell-incline-curl":[.4,.25],"dumbbell-lateral-raise":[0,.1],"dumbbell-rear-delt-fly":[0,.1],"dumbbell-reverse-lunge":[1,.15],
"dumbbell-row-bilateral":[.1,.4],"dumbbell-row-unilateral":[.1,.4],"dumbbell-seated-overhead-press":[.65,.25],"dumbbell-shrug":[.3,.75],"dumbbell-single-arm-row":[.1,.4],"dumbbell-stiff-leg-deadlift":[1,.12],"dumbbell-tricep-kickback":[0,.1],"dumbbell-walking-lunges":[1,.15],"ez-bar-curl":[.45,.2],
"ez-bar-preacher-curl":[.8,.15],"floor-press":[1,.3],"hanging-knee-raises":[.1,.1],"kneeling-cable-crunch":[.2,.1],"lying-leg-curl":[.5,.55],"machine-45-degree-back-extension":[.65,.6],"machine-chest-press":[.8,.55],"machine-hack-squat":[1,.2],"machine-leg-extension":[.2,.55],"machine-leg-press":[1,.25],
"machine-seated-cable-row":[.3,.55],"machine-seated-calf-raise":[.6,.65],"nordic-hamstring-curl":[1,.1],"parallel-bar-dips":[1,.25],"prone-y-t-raises":[.45,.65],"push-up":[1,.35],"reverse-grip-barbell-curl":[.45,.2],"seated-leg-curl":[.5,.55],"single-leg-glute-bridge":[0,.85],"standing-calf-raise-machine":[.6,.65],
"straight-arm-lat-pulldown":[.4,.35],"tibialis-raise":[.2,.5],"weighted-pull-ups":[.5,.5]};
var WARM=[[1,.88,.3],[1,.5,.06],[1,.13,.03]],COOL=[[.3,.95,1],[.12,.48,1],[.66,.34,1]],HUE={lift:WARM,hold:WARM,lower:COOL};
/* a colour on a scale of three: x from 0 (light) to 1 (heavy) */
function ramp(s,x){var v=Math.max(0,Math.min(1,x))*2,i=v<1?0:1;return [0,1,2].map(function(q){return lerp(s[i][q],s[i+1][q],v-i);});}
/* effort = how hard the muscle has to be driven for that load. Lowering the same weight takes less drive than lifting it (Duchateau and Baudry, J Appl Physiol 2014); the shares are the app's own round figures */
var DRIVE={lift:1,hold:.9,lower:.7};
/* {kind, load and effort (0 to 1), rgb} at a moment of the timeline; null when the clip has no reading. The colour of a new phase comes in over its first fifth of a second, or at once for a figure that stands still */
function heat(clip,tl,time,still){var h=Object.prototype.hasOwnProperty.call(HEAT,clip)?HEAT[clip]:null;if(!h||!tl||!tl.ph.length)return null;var P=tl.ph,x=((time%tl.total)+tl.total)%tl.total,i,n=P.length,j=n-1;for(i=0;i<n;i++)if(x<P[i].t0+P[i].d){j=i;break;}
  var of=function(p){return p.k0===p.k1?"hold":p.k1<p.k0?"lift":"lower";},p=P[j],at=Math.min(1,(x-p.t0)/p.d),k=lerp(p.k0,p.k1,ease(at)),far=(k-h[0])/Math.max(h[0],1-h[0]),m=still?1:Math.min(1,(x-p.t0)/Math.min(.2,p.d));
  var ld=h[1]+(1-h[1])*(1-far*far),c=ramp(HUE[of(p)],ld),b=ramp(HUE[of(P[(j+n-1)%n])],ld);return {kind:of(p),load:ld,effort:ld*DRIVE[of(p)],rgb:[0,1,2].map(function(q){return lerp(b[q],c[q],m);})};}
/* a mount that fails gives its WebGL context back at once: a phone allows about sixteen */
function mount(el,set,opts){var made=[];try{return mount0(el,set,opts||{},made);}catch(e){made.forEach(function(cv){var g=cv.getContext("webgl"),x=g&&g.getExtension("WEBGL_lose_context");if(x)x.loseContext();if(cv.parentNode)cv.parentNode.removeChild(cv);});throw e;}}
function mount0(el,set,opts,made){var tl=opts.tl,M=set.map,K=set.clip.h,cv=document.createElement("canvas"),dead=false,on=false,raf=0,t=0,last=0,frames=0,lastCue=null,drag=null,yaw=(M.y||0)*Math.PI/180,w=0,h=0,shown=null,zoom=1,aim=null,pts={},pinch=null,tap={t:0,x:0,y:0};
  var reps=M.reps||1,forms={good:1},change=null,formId=null,skin=new Skin(set),lev=levels(K.names,opts.m,opts.m2);
  cv.style.cssText="display:block;width:100%;height:"+(opts.height||230)+"px;touch-action:pan-y;border-radius:12px";cv.setAttribute("role","img");cv.setAttribute("aria-label",opts.label||"3D demonstration");
  var gl=cv.getContext("webgl",{antialias:true,alpha:true,powerPreference:"low-power"});if(!gl)throw new Error("no webgl");made.push(cv);
  var plain=program(gl,VS,FS,"vp mo col tint eye pic most gain rough flat_ alpha tex"),U=plain.u,fx=null,moves=true,gov=governor(),beat=0,turn=false;gl.useProgram(plain.p);
  function vb(a,dyn){var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b;}
  function ib(a){var b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a,gl.STATIC_DRAW);return b;}
  function texOf(src){var x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    var an=gl.getExtension("EXT_texture_filter_anisotropic");if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);return x;}
  /* the body */
  var W=skin.weld,V=W.length,posA=new Float32Array(3*V),norA=new Float32Array(3*V),markA=new Float32Array(V),posB=vb(posA,1),norB=vb(norA,1),markB=vb(markA,1),uvB=vb(set.core.uv),idxB=ib(skin.indices),skinT=texOf(set.img);
  /* the equipment */
  function gear(x){var f=x.h.f,p=new Float32Array(x.pos.length),i;for(i=0;i<p.length;i++)p[i]=x.pos[i]*f;return {p:vb(p),n:vb(x.nor),b:1,i:ib(x.indices),g:x.h.counts.map(function(c,k){return [c,rgb(x.h.colors[k]),finish(x.h.colors[k])];}),rough:.6};}
  var gears={},G=function(n){return gears[n]||(gears[n]=gear(set.eq[n]));},prim={};
  function solid(t){if(!prim[t]){var s=shape(t);prim[t]={p:vb(s.p),n:vb(s.n),i:ib(s.i),c:s.i.length};}return prim[t];}
  var fixed=[],moving=[],nEnd=0;if(K.still)fixed.push([G(K.still),ONE]);K.pieces.forEach(function(p){fixed.push([G(p[0]),mat(qnorm(p.slice(4,8)),p.slice(1,4))]);});
  K.parts.forEach(function(p){var s=solid(p[0]),steel=p[3]===0xd4dcde||p[3]===0xbac1c2,o={p:s.p,n:s.n,i:s.i,g:[[s.c,rgb(p[3]),finish(p[3])]],rough:steel?.2:.75};if(p.length===4)moving.push([o,nEnd++,p]);else{var m=stretch(p,4,p[1],p[2]);if(m)fixed.push([o,m]);}});
  /* a soft shadow on the floor */
  var shB=null;if(K.shadows.length){var sc=document.createElement("canvas");sc.width=sc.height=256;var c2=sc.getContext("2d");K.shadows.forEach(function(s){var x=(s[0]+1.25)*102.4,y=(s[1]+1.25)*102.4,r=s[2]*102.4,g=c2.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(0,0,0,"+Math.min(1,s[3]*2)+")");g.addColorStop(1,"rgba(0,0,0,0)");c2.fillStyle=g;c2.fillRect(0,0,256,256);});
    shB={p:vb(new Float32Array([-1.25,0,-1.25,1.25,0,-1.25,1.25,0,1.25,-1.25,0,1.25])),u:vb(new Float32Array([0,0,1,0,1,1,0,1])),i:ib(new Uint16Array([0,1,2,0,2,3])),t:texOf(sc)};}
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
  /* what the camera frames: the body at both ends of the rep and what the hands hold; a tall cable column may run out of the picture */
  var box=[];(function(){Object.keys(K.paths).forEach(function(x){for(var r=0;r<reps*2;r++)(x==="good"?[0,.5,1]:[1]).forEach(function(f){var one={};one[x]=1;skin.pose(r,f,one);var P=skin.points,i;for(i=0;i<P.length;i+=33)box.push([P[i],P[i+1],P[i+2]]);
      if(K.prop&&!skin.hands.length){var b=skin.bar;[-.24,.24].forEach(function(y){box.push([b[0]-.6,b[1]+y,b[2]],[b[0]+.6,b[1]+y,b[2]]);});}else skin.hands.forEach(function(j){var b=skin.now[j].p;box.push([b[0],b[1]+.1,b[2]],[b[0],b[1]-.1,b[2]]);});});});
    box.push([0,0,0]);})();
  var lo=[9,9,9],hi=[-9,-9,-9];box.forEach(function(p){for(var c=0;c<3;c++){lo[c]=Math.min(lo[c],p[c]);hi[c]=Math.max(hi[c],p[c]);}});
  var mid=[0,1,2].map(function(c){return (lo[c]+hi[c])/2;}),from=unit(K.from),FOVT=Math.tan(6*Math.PI/360),hw=0,hh=0;
  /* The flat bench rack extends past the lifter’s head. Aim 16 cm toward it
     before measuring the turn radius so the outer plate and rack fit on narrow screens. */
  if(M.c==="barbell-bench-press")mid[2]-=.16;
  /* the size holds for every turn, so the figure does not grow and shrink under the finger */
  box.forEach(function(p){var v=[p[0]-mid[0],p[1]-mid[1],p[2]-mid[2]],l=Math.hypot(v[0],v[2]);hw=Math.max(hw,l);hh=Math.max(hh,Math.abs(v[1])*Math.sqrt(1-from[1]*from[1])+l*Math.abs(from[1]));});
  function camera(){var c=Math.cos(yaw),s=Math.sin(yaw),d=[from[0]*c+from[2]*s,from[1],-from[0]*s+from[2]*c],r=unit(cross([0,1,0],d)),u=cross(d,r),asp=w/h,half=Math.max(hh*1.08,Math.min(hw*1.05,hh*3)/asp)/zoom,D=half/FOVT,g=aim||mid,eye=[g[0]+d[0]*D,g[1]+d[1]*D,g[2]+d[2]*D],n=Math.max(.3,D-4),f=D+4,a=1/(FOVT*asp),b=1/FOVT,A=-(f+n)/(f-n),B=-2*f*n/(f-n),tx=-dot(r,eye),ty=-dot(u,eye),tz=-dot(d,eye);
    return {d:d,eye:eye,r:r,u:u,half:half,asp:asp,g:g,vp:new Float32Array([a*r[0],b*u[0],A*d[0],-d[0],a*r[1],b*u[1],A*d[1],-d[1],a*r[2],b*u[2],A*d[2],-d[2],a*tx,b*ty,A*tz+B,-tz])};}
  /* the moment: the app's phase, and where on the clip it falls */
  function at(time){var cyc=tl.total,rep=Math.floor(time/cyc)%reps,x=time%cyc,i,p=tl.ph[tl.ph.length-1];for(i=0;i<tl.ph.length;i++)if(x<tl.ph[i].t0+tl.ph[i].d){p=tl.ph[i];break;}
    var k=lerp(p.k0,p.k1,ease(p.d?Math.min(1,(x-p.t0)/p.d):1)),home=M.s==="top"?0:1,away=Math.abs(k-home),out=p.k0===p.k1?p.k0!==home:p.k0===home;/* a clip that starts at the bottom, shown from the top: the first lift follows the first lowering, on the next side when the sides alternate */
    return {k:k,phase:p,rep:rep,half:out?(home&&tl.ph[0].k0===0?(2*rep+2)%(2*reps):2*rep):2*rep+1,f:out?away:1-away};}
  function repaint(){var x=formId&&K.guides[formId],mk=null;if(x)mk=skin.spot(x.s,x.r);shown={tint:mk?[1,.14,.09]:hex((opts.colors&&opts.colors.hi)||"#FFC53D"),most:mk?.9:.85,gain:mk?1.2:1};mk=mk||skin.paint(lev);for(var i=0;i<V;i++)markA[i]=mk[W[i]];gl.bindBuffer(gl.ARRAY_BUFFER,markB);gl.bufferSubData(gl.ARRAY_BUFFER,0,markA);}
  function size(){var r=cv.getBoundingClientRect(),d=Math.min(opts.reduced?3:gov.px(),window.devicePixelRatio||1);w=Math.max(120,Math.round(r.width));h=Math.max(120,Math.round(r.height));if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}}
  function attr(i,b,n,type,norm){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type||gl.FLOAT,!!norm,0,0);}
  function put(o,m){gl.uniformMatrix4fv(U.mo,false,m);gl.uniform1f(U.rough,o.rough);attr(0,o.p,3);if(o.b)attr(1,o.n,3,gl.BYTE,true);else attr(1,o.n,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.i);var s=0;o.g.forEach(function(g){gl.uniform3fv(U.col,g[1]);if(fx){gl.uniform1f(U.rough,g[2][0]);gl.uniform1f(U.met,g[2][1]);}gl.drawElements(gl.TRIANGLES,g[0],gl.UNSIGNED_SHORT,2*s);s+=g[0];});}
  /* the studio's own programs and buffers; null when this phone refuses one of them */
  function studio(){var x={};try{var hp=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);if(!hp||!(hp.precision>0))return null;x.main=program(gl,VS,FS2,"vp mo col tint eye ka kb kd pic most gain rough met sz tex dep sm");x.deep=program(gl,VSD,FSD,"vp mo");x.flat=program(gl,VSF,FSF,"mo fl ka");x.blur=program(gl,VSB,FSB,"tex by");x.pool=program(gl,VS,FSP,"vp mo fl tex");
      x.map=target(gl,640);x.a=target(gl,256,1);x.b=target(gl,256,1);x.quad=vb(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]));x.qi=ib(new Uint16Array([0,1,2,0,2,3]));
      x.r=Math.max(1.3,Math.min(1.75,Math.hypot(hw,hh)+.25));x.fl=[mid[0],mid[2],2,Math.max(1.15,Math.min(1.75,hw*1.5+.35))];x.floor=vb(new Float32Array([-1,0,-1,1,0,-1,1,0,1,-1,0,1].map(function(v,i){return i%3===1?0:v*x.fl[3]+(i%3?mid[2]:mid[0]);})));return x;}catch(e){strike(x);return null;}}
  /* the studio's programs, pictures and buffers go back to the phone at once; each is let go once, because the caller drops x in the same step. What is left goes with the canvas, in destroy() */
  function strike(x){["main","deep","flat","blur","pool"].forEach(function(k){if(x[k])gl.deleteProgram(x[k].p);});["map","a","b"].forEach(function(k){if(x[k])untarget(gl,x[k]);});["quad","qi","floor"].forEach(function(k){if(x[k])gl.deleteBuffer(x[k]);});}
  function count(o){return o.c||(o.c=o.g.reduce(function(n,g){return n+g[0];},0));}
  function cast(L,mo){L.forEach(function(x){gl.uniformMatrix4fv(mo,false,x[1]);attr(0,x[0].p,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x[0].i);gl.drawElements(gl.TRIANGLES,count(x[0]),gl.UNSIGNED_SHORT,0);});}
  function into(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.s,t.s);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}
  /* the lamps stand by the camera, so the figure turns in front of them and is well lit from every side */
  function shadows(L,c){var fw=unit([c.d[0],0,c.d[2]]),lamp=function(x,y,z){return unit([c.r[0]*x+fw[0]*z,y,c.r[2]*x+fw[2]*z]);},k=fx.ka=lamp(-.72,1.25,.62),X=unit(cross([0,1,0],k)),Y=cross(k,X),r=1/fx.r,z=-.25;fx.kb=lamp(.75,.55,-1);fx.kd=lamp(.9,.15,.7);
    fx.sm=new Float32Array([X[0]*r,Y[0]*r,z*k[0],0,X[1]*r,Y[1]*r,z*k[1],0,X[2]*r,Y[2]*r,z*k[2],0,-dot(X,mid)*r,-dot(Y,mid)*r,-z*dot(k,mid),1]);
    [1,2,3].forEach(function(i){gl.disableVertexAttribArray(i);});gl.disable(gl.BLEND);if(!gov.lean){gl.clearColor(1,1,1,1);into(fx.map);gl.useProgram(fx.deep.p);gl.uniformMatrix4fv(fx.deep.u.vp,false,fx.sm);cast(L,fx.deep.u.mo);}
    gl.clearColor(0,0,0,0);into(fx.a);gl.useProgram(fx.flat.p);gl.uniform4fv(fx.flat.u.fl,fx.fl);gl.uniform3fv(fx.flat.u.ka,k);cast(L,fx.flat.u.mo);
    gl.useProgram(fx.blur.p);gl.uniform1i(fx.blur.u.tex,0);attr(0,fx.quad,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,fx.qi);[[fx.b,fx.a,1/256,0],[fx.a,fx.b,0,1/256]].forEach(function(s){into(s[0]);gl.bindTexture(gl.TEXTURE_2D,s[1].t);gl.uniform2f(fx.blur.u.by,s[2],s[3]);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);});
    gl.enable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
  function ground(c){var u=fx.pool.u;gl.useProgram(fx.pool.p);gl.uniformMatrix4fv(u.vp,false,c.vp);gl.uniformMatrix4fv(u.mo,false,ONE);gl.uniform4fv(u.fl,fx.fl);gl.uniform1i(u.tex,0);gl.bindTexture(gl.TEXTURE_2D,fx.a.t);gl.depthMask(false);attr(0,fx.floor,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,fx.qi);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);gl.depthMask(true);}
  var body={p:posB,n:norB,i:idxB,g:[[skin.indices.length,[.792,.835,.882],[.44,0]]],rough:.6};
  /* everything in the picture at this moment: [what, where] */
  function scene(){var L=[[body,ONE]].concat(fixed);moving.forEach(function(x){var m=stretch(skin.ends,6*x[1],x[2][1],x[2][2]);if(m)L.push([x[0],m]);});
    if(K.prop){if(skin.hands.length)skin.hands.forEach(function(j){L.push([G(K.prop),mat(skin.now[j].q,skin.now[j].p)]);});else L.push([G(K.prop),mat([0,0,0,1],skin.bar)]);}
    K.rigid.forEach(function(n,i){var p=skin.places;L.push([G(n),mat(qnorm([p[7*i+3],p[7*i+4],p[7*i+5],p[7*i+6]]),[p[7*i],p[7*i+1],p[7*i+2]])]);});return L;}
  /* back to the plain picture, for good */
  function quit(){var x=fx;fx=null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(x)strike(x);gl.enable(gl.BLEND);gl.clearColor(0,0,0,0);}
  /* what a whole picture takes, the graphics chip's share included (reading one point back waits for it): the better of two tries, or one when it is hopeless. Asked once, before a moving figure is shown */
  function weigh(){var u=new Uint8Array(4),ms=function(){var best=1e9,i,t0;gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,u);for(i=0;i<2&&best>40&&(!i||best<400);i++){t0=performance.now();paint();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,u);best=Math.min(best,performance.now()-t0);}return best;};
    var a=ms();if(a>40&&fx){gov.lean=true;if(a<120){size();paint();}if(a>=120||ms()>40){gov.plain=true;quit();size();paint();}}}
  function paint(){if(dead||gl.isContextLost())return;frames++;if(!w)size();var a=at(t),i,k,q;moves=a.phase.k0!==a.phase.k1;skin.pose(a.half,a.f,forms);if(!shown)repaint();
    for(i=0;i<V;i++){k=3*W[i];q=3*i;posA[q]=skin.points[k];posA[q+1]=skin.points[k+1];posA[q+2]=skin.points[k+2];norA[q]=skin.normals[k];norA[q+1]=skin.normals[k+1];norA[q+2]=skin.normals[k+2];}
    gl.bindBuffer(gl.ARRAY_BUFFER,posB);gl.bufferSubData(gl.ARRAY_BUFFER,0,posA);gl.bindBuffer(gl.ARRAY_BUFFER,norB);gl.bufferSubData(gl.ARRAY_BUFFER,0,norA);
    var c=camera(),L=scene();if(fx&&!(gov.lean&&on&&fx.sm&&frames%2))shadows(L,c);gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(fx)ground(c);
    gl.useProgram((fx?fx.main:plain).p);U=(fx?fx.main:plain).u;gl.uniformMatrix4fv(U.vp,false,c.vp);gl.uniform3fv(U.eye,c.eye);gl.uniform1i(U.tex,0);
    if(fx){gl.uniformMatrix4fv(U.sm,false,fx.sm);gl.uniform3fv(U.ka,fx.ka);gl.uniform3fv(U.kb,fx.kb);gl.uniform3fv(U.kd,fx.kd);gl.uniform1f(U.sz,gov.lean?0:fx.map.s);gl.uniform1i(U.dep,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fx.map.t);gl.activeTexture(gl.TEXTURE0);}
    else if(shB){gl.depthMask(false);gl.uniform1f(U.flat_,1);gl.uniform1f(U.alpha,1);gl.bindTexture(gl.TEXTURE_2D,shB.t);gl.uniformMatrix4fv(U.mo,false,ONE);attr(0,shB.p,3);attr(2,shB.u,2);gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,shB.i);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.uniform1f(U.flat_,0);}
    gl.uniform1f(U.pic,1);gl.bindTexture(gl.TEXTURE_2D,skinT);var ht=formId?null:heat(M.c,tl,t,opts.reduced);gl.uniform3fv(U.tint,ht?ht.rgb:shown.tint);gl.uniform1f(U.most,ht?.5+.42*ht.load:shown.most);gl.uniform1f(U.gain,shown.gain);attr(2,uvB,2,gl.UNSIGNED_SHORT,true);attr(3,markB,1);
    put(L[0][0],L[0][1]);gl.uniform1f(U.pic,0);gl.disableVertexAttribArray(2);gl.disableVertexAttribArray(3);for(i=1;i<L.length;i++)put(L[i][0],L[i][1]);
    /* asked once: a phone whose driver refuses a step of the studio gets the plain picture */
    if(fx&&!fx.ok){fx.ok=true;if(gl.getError()&&!gl.isContextLost()){quit();frames--;return paint();}}
    if(opts.onPhase&&a.phase!==lastCue){lastCue=a.phase;try{opts.onPhase(a.phase.cue,a.phase.s,a.rep);}catch(e){}}}
  function morph(dt){if(!change)return;change.t+=dt;var x=Math.min(1,change.t/.5),e=ease(x),f={},k;for(k in change.from)f[k]=change.from[k]*(1-e);f[change.to]=(f[change.to]||0)+e;forms=x===1?{}:f;if(x===1){forms[change.to]=1;change=null;}}
  /* thirty pictures a second, or sixty while the governor finds them cheap: the body is posed on the processor, and more than that would only warm the phone. A hold needs no sixty */
  function tick(now){raf=0;if(dead||(!on&&!change)){beat=0;return;}var gap=beat?now-beat:0;beat=now;if(last&&now-last<gov.wait(moves||!!change||!!drag)){if(gap&&!window.__CB_3D_FULL&&gov.note(gap))turn=true;/* a change of gear on a beat that draws nothing is kept for the next picture */raf=requestAnimationFrame(tick);return;}
    var dt=last?Math.min(.1,(now-last)/1000):0;last=now;if(on)t+=dt*(opts.speed||1);morph(dt);if(turn){turn=false;if(gov.plain&&fx)quit();size();}var p0=performance.now();paint();if(gap&&!window.__CB_3D_FULL&&gov.note(gap,performance.now()-p0)){if(gov.plain&&fx)quit();size();paint();}raf=requestAnimationFrame(tick);}
  function wake(){if(!raf&&!dead){last=beat=0;raf=requestAnimationFrame(tick);}}
  function play(){if(on||dead)return;on=true;wake();}
  function pause(){on=false;if(!change&&raf){cancelAnimationFrame(raf);raf=0;}}
  function step(){pause();var cur=at(t).k,i,far=0;t=t-t%tl.total;for(i=0;i<tl.ph.length;i++)if(tl.ph[i].k0!==tl.ph[0].k0&&tl.ph[i].k1===tl.ph[0].k0){far=tl.ph[i].t0+1e-4;break;}/* the far end as the way back begins: the two stops are the start of each direction, so both colours are seen */if(Math.abs(cur-tl.ph[0].k0)<.01)t+=far;else if(reps>1)t=(t+tl.total)%(tl.total*reps);lastCue=null;paint();}
  function form(id){if(id&&!(K.paths[id]&&K.guides[id]))return;id=id||null;if(id===formId)return;formId=id;var to=id||"good";if(opts.reduced){forms={};forms[to]=1;change=null;}else change={from:forms,to:to,t:0};shown=null;if(opts.reduced)paint();else wake();}
  /* zoom: a double tap on a spot brings it close and a second one goes back out; two fingers, or the wheel with Ctrl held, scale it. The spot stays in the middle through a turn */
  function show(){if(!on&&!change)paint();}
  function setZoom(z){zoom=Math.max(1,Math.min(3,+z||1));if(zoom<1.02){zoom=1;aim=null;}show();}
  function zoomAt(x,y){if(zoom>1.02){zoom=1;aim=null;show();return;}var q=cv.getBoundingClientRect(),c=camera(),nx=((x-q.left)/q.width)*2-1,ny=1-((y-q.top)/q.height)*2,i;
    aim=[0,1,2].map(function(k){return c.g[k]+c.r[k]*nx*c.half*c.asp+c.u[k]*ny*c.half;});for(i=0;i<3;i++)aim[i]=Math.max(lo[i],Math.min(hi[i],aim[i]));zoom=2.2;show();}
  function down(e){if(pinch)return;/* a third finger during a pinch is left out */pts[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(pts);if(k.length===2){pinch={d:Math.hypot(pts[k[0]].x-pts[k[1]].x,pts[k[0]].y-pts[k[1]].y)||1,z:zoom};drag=null;return;}drag={x:e.clientX,v:yaw,t:e.timeStamp,far:false};}
  function move(e){var p=pts[e.pointerId];if(p){p.x=e.clientX;p.y=e.clientY;}if(pinch){var k=Object.keys(pts);if(k.length>=2)setZoom(pinch.z*Math.hypot(pts[k[0]].x-pts[k[1]].x,pts[k[0]].y-pts[k[1]].y)/pinch.d);return;}
    if(!drag)return;var dx=e.clientX-drag.x;if(Math.abs(dx)<4)return;drag.far=true;yaw=drag.v-dx*.0105;show();}
  function up(e){delete pts[e.pointerId];if(pinch){if(Object.keys(pts).length<2)pinch=null;drag=null;return;}var d=drag;drag=null;if(!d||d.far||e.type!=="pointerup"||e.timeStamp-d.t>350)return;
    if(e.timeStamp-tap.t<420&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<32){tap={t:0,x:0,y:0};zoomAt(e.clientX,e.clientY);}else tap={t:e.timeStamp,x:e.clientX,y:e.clientY};}
  function wheel(e){if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.01));}
  /* two fingers on the figure are a pinch, whichever way they go: under touch-action pan-y the page would take an up-and-down one for a scroll and end it. One finger is left alone, so a swipe up or down on the figure still scrolls the page, and a scroll that has begun is never stopped (it is not cancelable) */
  function two(e){if(e.targetTouches.length>1&&e.cancelable)e.preventDefault();}
  /* back to how the figure stood when the card was opened */
  var home=yaw;function turned(){return zoom>1||1-Math.cos(yaw-home)>2e-4;}
  function reset(){yaw=home;zoom=1;aim=null;show();}
  function lost(e){e.preventDefault();if(!dead&&opts.onLost)opts.onLost();}
  var EV=[["pointerdown",down],["pointermove",move],["pointerup",up],["pointercancel",up],["pointerleave",up],["webglcontextlost",lost],["wheel",wheel,{passive:false}],["touchstart",two,{passive:false}],["touchmove",two,{passive:false}]];EV.forEach(function(x){cv.addEventListener(x[0],x[1],x[2]);});
  el.appendChild(cv);var ro=null;if(window.ResizeObserver){ro=new ResizeObserver(function(){requestAnimationFrame(function(){if(dead)return;size();paint();});});ro.observe(cv);}
  fx=studio();if(opts.time)t=opts.time;size();paint();if(fx&&!opts.reduced&&!window.__CB_3D_FULL)weigh();/* the flag keeps the studio on a slow test machine */
  return {play:play,pause:pause,step:step,playing:function(){return on;},canvas:cv,form:form,seek:function(x){t=x;lastCue=null;paint();},setSpeed:function(x){opts.speed=x;},time:function(){return t;},frames:function(){return frames;},setView:function(v){yaw=v*Math.PI/180;if(!on)paint();},zoom:function(z){setZoom(z);},turned:turned,reset:reset,
    state:function(x){var a=at(x==null?t:x);return {heat:formId?null:heat(M.c,tl,x==null?t:x,opts.reduced),k:a.k,rep:a.rep,half:a.half,f:a.f,forms:Object.assign({},forms),form:formId,lev:lev.slice(),yaw:yaw,zoom:zoom,aim:aim?aim.slice():null,studio:!!fx,fast:gov.fast,lean:gov.lean};},skin:skin,
    destroy:function(){if(dead)return;dead=true;on=false;if(raf)cancelAnimationFrame(raf);if(ro)ro.disconnect();EV.forEach(function(x){cv.removeEventListener(x[0],x[1]);});if(cv.parentNode)cv.parentNode.removeChild(cv);var x=gl.getExtension("WEBGL_lose_context");if(x)x.loseContext();}};}
window.EX3D={heat:heat,ramp:function(k,x){return ramp(HUE[k],x);},can:can,load:load,mount:mount,pack:pack,_:{HEAT:HEAT,packs:packs,Skin:Skin,governor:governor,levels:levels,names:names,base:function(b){if(b!=null)BASE=b;return BASE;}}};
})();
