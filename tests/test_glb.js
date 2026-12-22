// 실행: npm i gl@8 canvas@3 후 xvfb-run -a node tests/test_glb.js index.html (화면 없는 리눅스)
// WebGL 묶어 그리기(GLB)가 2D 'lighter' 그리기와 같은 그림을 내는지 확인: index.html에서 GLB 코드를 그대로 떼어 headless-gl로 돌린다
const fs=require('fs'),{createCanvas}=require('canvas'),createGL=require('gl');
const src=fs.readFileSync(process.argv[2],'utf8');
const a=src.lastIndexOf('const GLB=(()=>{'),b=src.indexOf('})();',a)+5,code=src.slice(a,b);
const W=320,H=200,glc={width:0,height:0,addEventListener(){},getContext(t){if(t==='webgl2')return null;if(!this.g){this.g=createGL(W,H,{premultipliedAlpha:true,alpha:true});
  const g=this.g,orig=g.texSubImage2D.bind(g);let pm=false;const ps=g.pixelStorei.bind(g);
  g.pixelStorei=(k,v)=>{if(k===g.UNPACK_PREMULTIPLY_ALPHA_WEBGL)pm=!!v;else ps(k,v)};
  g.texSubImage2D=(t,l,x,y,f,ty,img)=>{const d=img.getContext('2d').getImageData(0,0,img.width,img.height).data,u=new Uint8Array(d);
    if(pm)for(let i=0;i<u.length;i+=4){const al=u[i+3]/255;u[i]=Math.round(u[i]*al);u[i+1]=Math.round(u[i+1]*al);u[i+2]=Math.round(u[i+2]*al)}
    orig(t,l,x,y,img.width,img.height,f,ty,u)}}return this.g}};
let made=0;const document={createElement:t=>made++===0?glc:createCanvas(64,64)};
const location={search:''},cv={width:W,height:H},cx={globalCompositeOperation:'source-over',globalAlpha:1,drawImage(){}};
const GLB=new Function('document','location','cv','cx','W','H',code+';return GLB;')(document,location,cv,cx,W,H);
console.assert(GLB&&GLB.ok,'GL 초기화 실패: '+(GLB&&GLB.err));
// 시험용 빛점 그림 두 가지: 둥근 빛, 가로로 긴 막대(회전 확인용)
const mk=(f)=>{const c=createCanvas(64,64),g=c.getContext('2d');f(g);return c};
const dot=mk(g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'rgba(255,90,120,1)');r.addColorStop(1,'rgba(255,90,120,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const bar=mk(g=>{g.fillStyle='#7fd0ff';g.fillRect(4,26,56,12)});
const S=[[dot,60,60,50,1,0],[dot,80,70,40,.5,0],[bar,200,100,80,.9,.6],[dot,300,190,30,.8,0],[bar,120,150,60,1,0]];
// 기준: 2D 캔버스에 'lighter'로 그린다(spr·회전 눈 결정과 같은 방식)
const ref=createCanvas(W,H),r=ref.getContext('2d');r.fillStyle='#000';r.fillRect(0,0,W,H);r.globalCompositeOperation='lighter';
for(const[img,x,y,s,al,rot]of S){r.globalAlpha=al;r.setTransform(Math.cos(rot),Math.sin(rot),-Math.sin(rot),Math.cos(rot),x,y);r.drawImage(img,-s/2,-s/2,s,s)}
for(const q of S)GLB.add(...q);GLB.flush();
const g=glc.g,px=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,px);
const rd=r.getImageData(0,0,W,H).data;let sum=0,max=0,lit=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<3;k++){const v1=rd[(y*W+x)*4+k],v2=px[((H-1-y)*W+x)*4+k],d=Math.abs(v1-v2);sum+=d;if(d>max)max=d;if(v1>8)lit++}
const mean=sum/(W*H*3);let big=0,where=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let d=0;for(let k=0;k<3;k++)d=Math.max(d,Math.abs(rd[(y*W+x)*4+k]-px[((H-1-y)*W+x)*4+k]));if(d>40){big++;if(where.length<8)where.push([x,y,d])}}console.log("40 넘는 칸",big,JSON.stringify(where));
console.log(`평균 차이 ${mean.toFixed(2)}/255, 최대 ${max}/255, 밝은 칸 ${lit}, 묶음 ${GLB.drawn}점 ${GLB.flushes}번`);
console.assert(GLB.drawn===S.length&&mean<2&&big<lit*.02,'2D와 다르게 그려짐');
// 화면 밖 빛점은 버리고, 다 찬 묶음은 나눠서 그린다
GLB.add(dot,-500,-500,20,1,0);console.assert(GLB.n===0,'화면 밖 빛점이 남음');
console.log('ok');
