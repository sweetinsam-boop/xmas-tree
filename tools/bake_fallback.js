// 실행: node tools/bake_fallback.js  (playwright 필요)
// 3D를 못 쓰는 기기용 그림 두 장(잎만 있는 트리, 배경)을 이 페이지의 3D 장면에서 다시 찍어 index.html 안에 넣는다. 3D 장면의 모양·색을 바꾼 뒤에 돌린다
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path');
const OUT=path.resolve(__dirname,'../index.html'),TMP=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'bake-')),'bake.html');
(async()=>{
let h=fs.readFileSync(OUT,'utf8');
const r=(a,b)=>{if(h.split(a).length!==2)throw new Error('바꿀 곳: '+a);h=h.replace(a,()=>b)};
r("const sol=S.solid(),lit=S.lit(),lv=LV[QL]","if(S.bare){ptN=0;for(let i=0;i<N.l*3;i++)uL[i]=[.42,.23,.085][i%3]}const sol=S.solid(),lit=S.lit(),lv=LV[QL]");
r("{n=0;for(let i=0;i<BEAD","if(!S.bare){n=0;for(let i=0;i<BEAD");r("if(inT>=IN_STAR1){const s=.066","if(inT>=IN_STAR1&&!S.bare){const s=.066");
r("const sa=(1-TM)*","const sa=(S.bare?0:1)*(1-TM)*");r("g.uniform1i(u.uGn,n);","g.uniform1i(u.uGn,S.bare?0:n);");
fs.writeFileSync(TMP,h);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const shot=async(W,H,tree)=>{const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log(e.message));
 await p.addInitScript(()=>{const q=[];window.requestAnimationFrame=f=>{q.push(f);return 1};window.__run=(n,ms)=>{let t=window.__t||1000;for(let i=0;i<n;i++){t+=ms;q.splice(0).forEach(k=>k(t))}window.__t=t}});
 await p.goto('file://'+TMP+'?gl=1&q=3&debug=1&scene=0');await p.waitForTimeout(800);
 const o=await p.evaluate(tree=>{const on=W3.on;W3.on=()=>false;__run(160,50);W3.on=on;__run(6,50);W3.bare=1;MB=0;TB=1;palA=palB=0;Object.assign(cam,{yaw:.05,pitch:.045,dist:2.65,ty:.55});setCam();
  for(const o of B)o.in3=0;W3.begin();cx.setTransform(DPR,0,0,DPR,0,0);
  if(tree){cv.width=cv.width;const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const di=cx.drawImage;W3.back();cx.drawImage=function(im){c.getContext('2d').drawImage(im,0,0)};W3.tree(.016);cx.drawImage=di;
   const X=c.getContext('2d'),d=X.getImageData(0,0,c.width,c.height).data;let x0=1e9,x1=0,y0=1e9,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
   x0-=6;y0-=6;x1+=6;y1+=6;const s=760/(y1-y0),q=document.createElement('canvas');q.width=(x1-x0)*s;q.height=760;const Q=q.getContext('2d');Q.imageSmoothingQuality='high';Q.drawImage(c,x0,y0,x1-x0,y1-y0,0,0,q.width,q.height);proj(0,0,0);return{u:q.toDataURL('image/webp',.72),ax:(PX*DPR-x0)*s,ay:(PY*DPR-y0)*s,k:FOC*DPR/PZ*s,w:q.width,h:q.height}}
  W3.back();proj(0,0,0);return{u:cv.toDataURL('image/webp',.74),ax:PX*DPR,ay:PY*DPR,k:FOC*DPR/PZ,w:cv.width,h:cv.height}},tree);await p.close();return o};
const [t,g]=await Promise.all([shot(1300,1200,1),shot(1440,900,0)]);
let src=fs.readFileSync(OUT,'utf8');const sub=(re,v)=>{if(!re.test(src))throw new Error('넣을 자리 없음: '+re);src=src.replace(re,v)};
for(const[id,o]of[['fbTree',t],['fbBack',g]]){sub(new RegExp('(id="'+id+'">)[^<]*'),(_,a)=>a+o.u.split(',')[1]);sub(new RegExp("(load\\('"+id+"',)\\[[^\\]]*\\]"),(_,a)=>a+'['+[o.ax,o.ay,o.k].map(v=>v.toFixed(1))+']');console.log(id,(o.u.length/1024|0)+'KB')}
fs.writeFileSync(OUT,src);await b.close()})();
