// 실행: node tools/bake_fallback.js  (playwright 필요)
// 3D를 못 쓰는 기기용 그림 세 장(잎만 있는 트리, 배경, 인물 모음)을 이 페이지의 3D 장면에서 다시 찍어 index.html 안에 넣는다. 3D 장면의 모양·색을 바꾼 뒤에 돌린다
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path');
const OUT=path.resolve(__dirname,'../index.html'),TMP=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'bake-')),'bake.html');
(async()=>{
let h=fs.readFileSync(OUT,'utf8');
const r=(a,b)=>{if(h.split(a).length!==2)throw new Error('바꿀 곳: '+a);h=h.replace(a,()=>b)};
r("const sol=S.solid(),lit=S.lit(),lv=LV[QL]","if(S.bare){ptN=0;for(let i=0;i<N.l*3;i++)uL[i]=[.42,.23,.085][i%3]}const sol=S.solid(),lit=S.lit(),lv=LV[QL]");
r("{n=0;for(let i=0;i<BEAD","if(!S.bare){n=0;for(let i=0;i<BEAD");r("if(inT>=IN_STAR1){const s=.066","if(inT>=IN_STAR1&&!S.bare){const s=.066");
r("const sa=(1-TM)*","const sa=(S.bare?0:1)*(1-TM)*");
// 인물만 그리기(bare=2). 산타의 흔드는 팔(관절 1)은 따로 찍는다(S.arm: 0 전부, 1 팔 빼고, 2 팔만)
r("if(sol>.01){\n      fir_(","if(sol>.01&&S.bare!==2){\n      fir_(");r("uniform vec4 uJ[7];out vec3 wn","uniform vec4 uJ[7];uniform float uArm;out vec3 wn");
r("m=qn.w;gl_Position=pr(wp);","m=qn.w;gl_Position=uArm>.5&&(b==1)!=(uArm>1.5)?vec4(9.,9.,9.,1.):pr(wp);");r("g.uniform1f(u.uNo,.75+.25*Math.sin(T*5));","g.uniform1f(u.uNo,.8);g.uniform1f(u.uArm,S.arm||0);");r("g.uniform1i(u.uGn,n);","g.uniform1i(u.uGn,S.bare?0:n);");
fs.writeFileSync(TMP,h);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const shot=async(W,H,tree)=>{const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log(e.message));
 await p.addInitScript(()=>{const q=[];window.requestAnimationFrame=f=>{q.push(f);return 1};window.__run=(n,ms)=>{let t=window.__t||1000;for(let i=0;i<n;i++){t+=ms;q.splice(0).forEach(k=>k(t))}window.__t=t}});
 await p.goto('file://'+TMP+'?gl=1&q=3&debug=1&scene=0');await p.waitForTimeout(800);
 const o=await p.evaluate(tree=>{const on=W3.on;W3.on=()=>false;__run(160,50);W3.on=on;__run(6,50);W3.bare=1;W3.one=false;MB=0;TB=1;palA=palB=0;Object.assign(cam,{yaw:.05,pitch:.045,dist:2.65,ty:.55});setCam();
  for(const o of B)o.in3=0;W3.begin();cx.setTransform(DPR,0,0,DPR,0,0);
  if(tree){cv.width=cv.width;const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const di=cx.drawImage;W3.back();cx.drawImage=function(im){c.getContext('2d').drawImage(im,0,0)};W3.tree(.016);cx.drawImage=di;
   const X=c.getContext('2d'),d=X.getImageData(0,0,c.width,c.height).data;let x0=1e9,x1=0,y0=1e9,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
   x0-=6;y0-=6;x1+=6;y1+=6;const s=760/(y1-y0),q=document.createElement('canvas');q.width=(x1-x0)*s;q.height=760;const Q=q.getContext('2d');Q.imageSmoothingQuality='high';Q.drawImage(c,x0,y0,x1-x0,y1-y0,0,0,q.width,q.height);proj(0,0,0);return{u:q.toDataURL('image/webp',.72),ax:(PX*DPR-x0)*s,ay:(PY*DPR-y0)*s,k:FOC*DPR/PZ*s,w:q.width,h:q.height}}
  W3.back();proj(0,0,0);return{u:cv.toDataURL('image/webp',.74),ax:PX*DPR,ay:PY*DPR,k:FOC*DPR/PZ,ln:tree?null:skyBand()[2]*DPR,w:cv.width,h:cv.height}},tree);await p.close();return o};
// 인물 그림판: 동화 인물 아홉은 오른쪽을 비스듬히 보게, 산타 썰매는 착륙한 방향 그대로 찍어 한 장에 모은다
const figs=async()=>{const p=await b.newPage({viewport:{width:1400,height:900}});p.on('pageerror',e=>console.log(e.message));
 await p.addInitScript(()=>{const q=[];window.requestAnimationFrame=f=>{q.push(f);return 1};window.__run=(n,ms)=>{let t=window.__t||1000;for(let i=0;i<n;i++){t+=ms;q.splice(0).forEach(k=>k(t))}window.__t=t}});
 await p.goto('file://'+TMP+'?gl=1&q=3&debug=1&scene=10');await p.waitForTimeout(800);
 const o=await p.evaluate(()=>{const on=W3.on;W3.on=()=>false;__run(160,50);W3.on=on;W3.bare=2;W3.one=false;Object.assign(cam,{yaw:.03,pitch:.085,dist:2.0,ty:.2});setCam();
  const cut=(f,arm,hgt,mk)=>{FIGS.length=0;FIGS.push(f);W3.arm=arm;W3.begin();cx.setTransform(DPR,0,0,DPR,0,0);const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const X=c.getContext('2d',{willReadFrequently:true}),di=cx.drawImage;W3.back();cx.drawImage=im=>X.drawImage(im,0,0);W3.tree(.016);cx.drawImage=di;
   const d=X.getImageData(0,0,c.width,c.height).data;let x0=1e9,x1=0,y0=1e9,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
   x0-=4;y0-=4;x1+=4;y1+=4;const s=hgt||300/(y1-y0),w=Math.ceil((x1-x0)*s),h=Math.ceil((y1-y0)*s),q=document.createElement('canvas');q.width=w;q.height=h;const Q=q.getContext('2d');Q.imageSmoothingQuality='high';Q.drawImage(c,x0,y0,x1-x0,y1-y0,0,0,w,h);
   return{q,w,h,s,m:mk((x,y)=>[(x*DPR-x0)*s,(y*DPR-y0)*s],s)}};
  const L=CHARS.map(c=>{const a=.75,X=[rx*Math.cos(a)-fx*Math.sin(a),0,rz*Math.cos(a)-fz*Math.sin(a)],l=Math.hypot(...X),k=1.28;X.forEach((v,i)=>X[i]=v/l);
   const f={id:c.id,al:1,sh:0,O:[0,0,0],X:X.map(v=>v*k),Y:[0,k,0],Z:[-X[2]*k,0,X[0]*k],J:new Float32Array(7)};if(!['spin','glide','float','hop'].includes(c.gait)){f.J[2]=.28;f.J[3]=-.28;f.J[5]=.2}
   return cut(f,0,0,(P,s)=>{proj(0,0,0);const o=P(PX,PY),k=FOC/PZ*DPR*s,q=c.fx==='fire'?FIRE[c.n===4?0:1]:[0,0,0];proj(...[0,1,2].map(i=>(f.X[i]*q[0]+f.Y[i]*q[1]+f.Z[i]*q[2])*.01));return[...o,k,...P(PX,PY)]})});
  cur=SCENES[10];TM=0;stepVisit(.5);VIS.O=[-VIS.X[0]*.12,0,-VIS.X[2]*.12];VIS.J.fill(0);const sv=(arm,s0,mk)=>cut(VIS,arm,s0,(P)=>{const o=P(...visAt(0,0,0)),q=P(...visAt(0,30,0));return mk(o,q,P)});
  const s=sv(1,0,()=>[]).s*1.35;const A2=sv(1,s,(o,q,P)=>[...o,Math.hypot(q[0]-o[0],q[1]-o[1]),Math.atan2(q[0]-o[0],o[1]-q[1]),...P(...visAt(...VNOSE))]),B2=sv(2,s,(o,q,P)=>{const p=P(...visAt(-7.6,21,-2.5));return[...o,p[0]-o[0],p[1]-o[1]]});L.push(A2,B2);
  const W=1024,C=document.createElement('canvas');let x=0,y=0,rh=0;for(const i of L){if(x+i.w>W){x=0;y+=rh+4;rh=0}i.x=x;i.y=y;x+=i.w+4;rh=Math.max(rh,i.h)}C.width=W;C.height=y+rh;const G=C.getContext('2d');for(const i of L)G.drawImage(i.q,i.x,i.y);
  return{u:C.toDataURL('image/webp',.82),m:L.map(i=>[i.x,i.y,i.w,i.h,...i.m].map(v=>+v.toFixed(2)))}});await p.close();return o};
const [t,g,f]=await Promise.all([shot(1300,1200,1),shot(1440,900,0),figs()]);
let src=fs.readFileSync(OUT,'utf8');const sub=(re,v)=>{if(!re.test(src))throw new Error('넣을 자리 없음: '+re);src=src.replace(re,v)};
for(const[id,o]of[['fbTree',t],['fbBack',g]]){sub(new RegExp('(id="'+id+'">)[^<]*'),(_,a)=>a+o.u.split(',')[1]);sub(new RegExp("(load\\('"+id+"',)\\[[^\\]]*\\]"),(_,a)=>a+'['+[o.ax,o.ay,o.k,o.ln].filter(v=>v!=null).map(v=>v.toFixed(1))+']');console.log(id,(o.u.length/1024|0)+'KB')}
sub(/(id="fbFig">)[^<]*/,(_,a)=>a+f.u.split(',')[1]);sub(/const FM=.*?; \/\/ FM/,()=>'const FM='+JSON.stringify(f.m)+'; // FM');console.log('fbFig',(f.u.length/1024|0)+'KB');
fs.writeFileSync(OUT,src);await b.close()})();
