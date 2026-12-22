// 실행: node tests/test_scene.js  (playwright 필요)
// 3D 장면(gl=1: 소프트웨어 WebGL로 강제)과 대체 그림(gl=0)에서 모든 장면을 돌려 오류가 없고 화면이 비어 있지 않은지,
// 누르기·화질 바꾸기·GPU 화면이 지워졌다 돌아오는 경우에도 계속 그리는지 확인한다
const {chromium}=require('playwright'),path=require('path'),assert=require('assert');
const URL_='file://'+path.resolve(__dirname,'../index.html');
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const run=async gl=>{
    const p=await b.newPage({viewport:{width:480,height:300}}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text())||/3D 장면을 켜지 못해/.test(m.text()))errs.push(m.text())});
    await p.addInitScript(()=>{const q=[];window.requestAnimationFrame=f=>{q.push(f);return q.length};let t=1000;window.__run=(n,ms)=>{for(let i=0;i<n;i++){t+=ms;q.splice(0).forEach(f=>f(t))}}});
    await p.goto(URL_+'?q=2&debug=1&gl='+gl);await p.evaluate(()=>FB.on());await p.waitForTimeout(500);
    const lum=()=>p.evaluate(()=>{const d=cx.getImageData(0,0,cv.width,cv.height).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/d.length});
    assert.equal(await p.evaluate(()=>!!W3&&W3.on()),!!gl,'3D 켜짐 상태');
    assert.equal(await p.evaluate(async()=>{const im=new Image();im.src='data:image/webp;base64,'+$('fbTree').textContent;await im.decode();const x=document.createElement('canvas').getContext('2d');x.drawImage(im,0,0);return x.getImageData(2,2,1,1).data[3]}),0,'대체 트리 그림에 배경이 섞임');
    await p.evaluate(()=>__run(6,1000)); // 시작 장면
    for(let i=0;i<11;i++){await p.evaluate(i=>{cur=SCENES[i];sceneT0=T;palA=palB;palB=i%6;palM=.5;for(let k=0;k<3;k++){sceneT0-=6;__run(1,50)}},i);assert(await lum()>4,`gl=${gl} 장면 ${i}이 비어 있음`)}
    // 인물 화면: 행진 인물 아홉과 산타 썰매가 3D 모델(대체 그림에서는 찍어 둔 그림)로 그리기 목록에 오른다
    const fig=await p.evaluate(()=>{cur=SCENES[6];chR=1;sceneT0=T-5;for(let i=0;i<4;i++){chR=1;__run(1,50)}
      const n=FIGS.filter(f=>f!==SKY).length,vis=CHARS.filter(c=>c.vis).length;cur=SCENES[10];chR=0;sceneT0=T-12;__run(2,50);return{n,vis,sv:FIGS.some(f=>f.id==='sv'),on:VIS.on,char0:CHARS[0].al,wave:VIS.J[1]}});
    assert.equal(fig.vis,9,'행진 인물 수');assert.equal(fig.n,gl?9:0,'3D 인물 수');assert(fig.on&&fig.sv&&fig.wave<.4&&fig.char0<.02,'산타 방문 '+JSON.stringify(fig));
    // 하늘 썰매: 양쪽 방향 모두 같은 3D 모델이 정한 화면 자리에 놓이고, 산타 방문이 시작되면 사라져 산타가 둘이 되지 않는다
    const sky=await p.evaluate(()=>{const R=[];for(const dir of[1,-1]){cur=SCENES[0];TM=K=0;sceneT0=T;startSanta(T);santa.dir=dir;santa.t=santa.dur*.4;__run(1,50);const q=pt2(skyAt(10,18,0)),n=pt2(skyAt(...VNOSE));R.push(FIGS.includes(SKY),Math.hypot(q[0]-santa.x,q[1]-santa.y)<2,(n[0]-q[0])*dir>0)}
      cur=SCENES[10];sceneT0=T;__run(20,50);R.push(santa.on);return R});
    assert.deepEqual(sky,[!!gl,true,true,!!gl,true,true,0],'하늘 썰매');
    // 하늘 썰매는 산과 숲 위 밤하늘에서만 날고, 하늘이 안 보이는 장면(내려다보기)에서는 시작하지 않고 날던 것도 사라진다(대체 그림에는 내려다보는 장면이 없다)
    const air=await p.evaluate(()=>{let bad=0,n=0;TM=K=0;for(const i of[1,5,8]){cur=SCENES[i];sceneT0=T;for(let k=0;k<60;k++)__run(1,100);if(!santa.on)startSanta(T);for(let k=0;k<60&&santa.on;k++){sceneT0=T-6;__run(1,300);if(!santa.on)break;const[a,b,l]=skyBand();n++;if(skyRoom()>0&&(santa.y<a-1||santa.y+20*santa.sc>l))bad++}}
      cur=SCENES[2];sceneT0=T;for(let k=0;k<60;k++)__run(1,100);const room=skyRoom();santa.next=T;__run(5,50);return{bad,n,room,on:santa.on}});
    assert(air.n>60&&air.bad===0&&(!gl||air.room===0&&air.on===0),'썰매가 밤하늘을 벗어남 '+JSON.stringify(air));
    // 장면 순서: 인물은 첫 바퀴에 나오지 않고, 기본 설정에서는 문자 그림이 섞이지 않는다
    const seq=await p.evaluate(()=>{order=[];round=0;lookMode='same';const a=[];for(let i=0;i<(W3&&W3.on()?21:19);i++){nextScene(T);a.push([!!cur.chars,tmT+amT])}return a});
    assert(!seq.slice(0,gl?10:9).some(q=>q[0])&&seq.slice(gl?10:9).filter(q=>q[0]).length===1,'인물 등장 순서');assert(seq.every(q=>q[1]===0),'문자 그림이 섞임');
    await p.evaluate(()=>{$('lookChips').children[1].click();nextScene(T);if(tmT+amT!==1)throw new Error('문자 그림 섞기가 동작하지 않음');$('lookChips').children[0].click()});
    await p.evaluate(()=>{for(const o of B)if(o.vis)onTap(o.sx,o.sy);onTap(starPos.x,starPos.y);onTap(5,5);__run(2,50);tmT=1;tmR=1;__run(1,50);tmT=tmR=0;for(const q of['0','1','3','2']){setQMode(q);__run(1,50)}setQMode('auto');probeGPU();setQMode('2');__run(1,50)});
    if(gl){
      await p.evaluate(()=>{window.__x=W3.gl().getExtension('WEBGL_lose_context');__x.loseContext()});await p.waitForTimeout(200);
      await p.evaluate(()=>__run(2,50));assert.equal(await p.evaluate(()=>W3.on()),false);assert(await lum()>4,'GPU 화면이 지워진 동안 비어 있음');
      await p.evaluate(()=>__x.restoreContext());await p.waitForTimeout(1500);assert.equal(await p.evaluate(()=>W3.on()),true,'되살아나지 않음');await p.evaluate(()=>__run(2,50));assert(await lum()>4)}
    assert.deepEqual(errs,[]);console.log('통과 gl='+gl);await p.close()};
  // 화면 스타일: 설정에서 2D로 바꾸면 리디자인 전 화면이 열리고, 저장돼 다음에도 열리며, 다시 3D로 돌아온다. 다른 설정은 이어진다
  const style=async()=>{
    const p=await b.newPage({viewport:{width:480,height:300}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
    const is=v=>p.waitForFunction(v=>document.readyState==='complete'&&document.querySelector('#styleChips .on').dataset.v===v&&getComputedStyle(document.documentElement).visibility==='visible'&&(typeof W3==='undefined')===(v==='2d')&&typeof SCENES!=='undefined',v);
    await p.goto(URL_);await is('3d');await p.evaluate(()=>{setLook('mix');$('styleChips').children[1].click()});await is('2d');
    await p.goto(URL_);await is('2d'); // 저장된 값
    await p.evaluate(()=>{saveCfg();$('ignite').click()});await p.waitForTimeout(1500);
    assert(await p.evaluate(()=>{const d=cx.getImageData(0,0,cv.width,cv.height).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/d.length})>4,'2D 화면이 비어 있음');
    await p.evaluate(()=>$('styleChips').children[0].click());await is('3d');assert.equal(await p.evaluate(()=>lookMode),'mix','2D에서 저장하며 3D 설정을 지움');
    assert.deepEqual(errs,[]);console.log('통과 화면 스타일');await p.close()};
  await Promise.all([run(1),run(0),style()]);await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
