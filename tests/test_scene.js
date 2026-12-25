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
    for(let i=0;i<await p.evaluate(()=>SCENES.length);i++){await p.evaluate(i=>{cur=SCENES[i];sceneT0=T;palA=palB;palB=i%6;palM=.5;for(let k=0;k<3;k++){sceneT0-=6;__run(1,50)}},i);assert(await lum()>4,`gl=${gl} 장면 ${i}이 비어 있음`)}
    // 인물 화면: 행진 인물 아홉과 산타 썰매가 3D 모델(대체 그림에서는 찍어 둔 그림)로 그리기 목록에 오른다
    const fig=await p.evaluate(()=>{cur=SCENES[6];chR=1;sceneT0=T-5;for(let i=0;i<4;i++){chR=1;__run(1,50)}
      const n=FIGS.filter(f=>f!==SKY).length,vis=CHARS.filter(c=>c.vis).length;cur=SCENES.find(s=>s.fx==='sv');chR=0;sceneT0=T-12;__run(2,50);return{n,vis,sv:FIGS.some(f=>f.id==='sv'),on:VIS.on,char0:CHARS[0].al,wave:VIS.J[1]}});
    assert.equal(fig.vis,9,'행진 인물 수');assert.equal(fig.n,gl?9:0,'3D 인물 수');assert(fig.on&&fig.sv&&fig.wave<.4&&fig.char0<.02,'산타 방문 '+JSON.stringify(fig));
    // 하늘 썰매: 양쪽 방향 모두 같은 3D 모델이 정한 화면 자리에 놓이고, 산타 방문이 시작되면 사라져 산타가 둘이 되지 않는다
    const sky=await p.evaluate(()=>{const R=[];for(const dir of[1,-1]){cur=SCENES[0];TM=K=0;sceneT0=T;startSanta(T);santa.dir=dir;santa.t=santa.dur*.4;__run(1,50);const q=pt2(skyAt(10,18,0)),n=pt2(skyAt(...VNOSE));R.push(FIGS.includes(SKY),Math.hypot(q[0]-santa.x,q[1]-santa.y)<2,(n[0]-q[0])*dir>0)}
      cur=SCENES.find(s=>s.fx==='sv');sceneT0=T;__run(20,50);R.push(santa.on);return R});
    assert.deepEqual(sky,[!!gl,true,true,!!gl,true,true,0],'하늘 썰매');
    // 하늘 썰매는 산과 숲 위 밤하늘에서만 날고, 하늘이 안 보이는 장면(내려다보기)에서는 시작하지 않고 날던 것도 사라진다(대체 그림에는 내려다보는 장면이 없다)
    const air=await p.evaluate(()=>{let bad=0,n=0;TM=K=0;for(const i of[1,5,SCENES.findIndex(s=>s.fx==='au')]){cur=SCENES[i];sceneT0=T;for(let k=0;k<60;k++)__run(1,100);if(!santa.on)startSanta(T);for(let k=0;k<60&&santa.on;k++){sceneT0=T-6;__run(1,300);if(!santa.on)break;const[a,b,l]=skyBand();n++;if(skyRoom()>0&&(santa.y<a-1||santa.y+20*santa.sc>l))bad++}}
      cur=SCENES[2];sceneT0=T;for(let k=0;k<60;k++)__run(1,100);const room=skyRoom();santa.next=T;__run(5,50);return{bad,n,room,on:santa.on}});
    assert(air.n>60&&air.bad===0&&(!gl||air.room===0&&air.on===0),'썰매가 밤하늘을 벗어남 '+JSON.stringify(air));
    // 눈 놀이: 인형 넷이 3D 모델로 그리기 목록에 오르고 눈사람이 생긴다(인물 모델 코드가 주석에 묻혔던 버그를 잡는다)
    const play=await p.evaluate(()=>{const n0=SNOWMEN.length;cur=SCENES.find(s=>s.play);chR=1;sceneT0=T;for(let i=0;i<40;i++){chR=1;__run(10,50)}
      return{n:FIGS.filter(f=>f!==SKY).length,on:CHARS.filter(c=>!c.off).length,sm:SNOWMEN.length-n0,g:SNOWMEN[SNOWMEN.length-1].g>0}});
    assert.deepEqual(play,{n:gl?4:0,on:4,sm:1,g:true},'눈 놀이 '+JSON.stringify(play));
    // 장면 순서: 인물 장면(행진·눈 놀이)은 첫 바퀴에 나오지 않고 둘째 바퀴에 둘 다 나오며, 기본 설정에서는 문자 그림이 섞이지 않는다
    const NS=await p.evaluate(()=>SCENES.filter(s=>!s.burst||W3&&W3.on()).length),NC=await p.evaluate(()=>SCENES.filter(s=>s.chars).length);
    const seq=await p.evaluate(n=>{order=[];round=0;lookMode='same';const a=[];for(let i=0;i<n;i++){nextScene(T);a.push([!!cur.chars,tmT+amT])}return a},NS*2-NC);
    assert(!seq.slice(0,NS-NC).some(q=>q[0])&&seq.slice(NS-NC).filter(q=>q[0]).length===NC,'인물 등장 순서');assert(seq.every(q=>q[1]===0),'문자 그림이 섞임');
    await p.evaluate(()=>{$('lookChips').children[1].click();nextScene(T);if(tmT+amT!==1)throw new Error('문자 그림 섞기가 동작하지 않음');$('lookChips').children[0].click()});
    await p.evaluate(()=>{for(const o of B)if(o.vis)onTap(o.sx,o.sy);onTap(starPos.x,starPos.y);onTap(5,5);__run(2,50);tmT=1;tmR=1;__run(1,50);tmT=tmR=0;for(const q of['0','1','3','4','2']){setQMode(q);__run(1,50)}setQMode('auto');probeGPU();setQMode('2');__run(1,50)});
    if(gl){
      await p.evaluate(()=>{setQMode('4');window.__x=W3.gl().getExtension('WEBGL_lose_context');__x.loseContext()});await p.waitForTimeout(200);
      await p.evaluate(()=>__run(2,50));assert.equal(await p.evaluate(()=>W3.on()),false);assert(await lum()>4,'GPU 화면이 지워진 동안 비어 있음');assert.equal(await p.evaluate(()=>qMode),'3','4K에서 GPU 화면을 잃으면 높음으로 내린다');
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
  // 드래그·두 손가락·휠로 시점을 바꾸면 되돌리기 단추가 나오고, 장면이 바뀌어도 시점이 유지되며, 단추로 돌아온다. 드래그는 누르기로 세지 않는다
  const move=async gl=>{
    const p=await b.newPage({viewport:{width:480,height:300}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(()=>{const q=[];window.requestAnimationFrame=f=>{q.push(f);return q.length};let t=1000;window.__run=(n,ms)=>{for(let i=0;i<n;i++){t+=ms;q.splice(0).forEach(f=>f(t))}}});
    await p.goto(URL_+'?q='+gl+'&debug=1&scene=0&gl='+gl);await p.evaluate(()=>{FB.on();__run(4,50);window.__tap=0;const o=onTap;onTap=(...a)=>{__tap++;o(...a)}});
    const st=()=>p.evaluate(()=>({on:view.on,btn:!$('back').hidden,off:view.off,dist:cam.dist,pitch:cam.pitch,y:CY,tap:__tap}));
    await p.mouse.move(240,150);await p.mouse.down();await p.mouse.move(242,151);await p.mouse.up();
    let s=await st();assert(s.tap===1&&!s.on&&!s.btn,'누르기 '+JSON.stringify(s));
    await p.mouse.down();await p.mouse.move(300,150);await p.mouse.move(380,150);await p.mouse.up();await p.evaluate(()=>__run(10,50));
    s=await st();assert(s.tap===1&&s.on&&s.btn&&s.off<-.5,'드래그 '+JSON.stringify(s));
    await p.evaluate(()=>{nextScene(T);__run(10,50)});const s2=await st();assert(Math.abs(s2.off-s.off)<.02&&Math.abs(s2.dist-s.dist)<.02,'장면이 바뀌며 시점이 움직임');
    for(let i=0;i<20;i++)await p.mouse.wheel(0,-300);await p.evaluate(()=>__run(10,50));s=await st();assert(Math.abs(s.dist-.8)<.02,'확대 한계 '+s.dist);
    // 두 손가락을 오므리면 멀어지고, 끝까지 올려다봐도 카메라가 눈밭 아래로 내려가지 않는다
    await p.evaluate(()=>{const f=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));
      f('pointerdown',11,40,150);f('pointerdown',12,440,150);for(let k=1;k<=18;k++){f('pointermove',11,40+k*10,150);f('pointermove',12,440-k*10,150)}f('pointerup',11,220,150);f('pointerup',12,260,150);
      for(let k=0;k<20;k++)moveView(0,-60,1,0,0);__run(10,50)});
    s=await st();const far=gl?4.8:3.9;assert(Math.abs(s.dist-far)<.05&&s.y>.05&&s.tap===1,'축소·바닥 '+JSON.stringify(s));
    await p.evaluate(()=>{$('back').click();__run(60,50)});s=await st();assert(!s.on&&!s.btn&&Math.abs(s.off)<.05&&s.dist<3.85,'되돌리기 '+JSON.stringify(s));
    assert.deepEqual(errs,[]);console.log('통과 시점 gl='+gl);await p.close()};
  // 4K: 4K 화면에서는 3D·2D 스타일 모두 3840×2160으로 그리고, 고른 값이 저장된다. 화면이 지원하는 해상도를 넘지는 않는다
  const uhd=async()=>{const c=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:2}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
    // 시작할 때 재는 계산 속도는 빠른 기기로 고정한다(시험 컴퓨터가 바쁘면 느린 기기로 판정된다)
    await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;const now=performance.now.bind(performance);let n=0;performance.now=()=>n++<4?0:now()});const size=()=>p.evaluate(()=>[qMode,cv.width,cv.height,$('qStat').textContent].join());
    await p.goto(URL_+'?gl=0');await p.evaluate(()=>$('qChips').querySelector('[data-v="4"]').click());assert.equal(await size(),'4,3840,2160,4K · 3840×2160');
    await p.goto(URL_+'?gl=0');assert.equal(await size(),'4,3840,2160,4K · 3840×2160','저장된 4K');await p.goto(URL_+'?gl=0&style=2d');await p.waitForFunction(()=>typeof SCENES!=='undefined'&&typeof W3==='undefined'&&document.readyState==='complete');assert.equal(await size(),'4,3840,2160,4K · 3840×2160','2D 스타일');
    // 자동: 기기 해상도를 알아보고 GPU 시간에 여유가 있으면 그대로, 모자라면 화소 수를 줄이고, GPU를 못 쓰면 '보통'으로 그린다
    const auto=(gpu,w,h)=>p.evaluate(([g,w,h])=>{if(w){Object.defineProperty(window,'innerWidth',{value:w,configurable:true});Object.defineProperty(window,'innerHeight',{value:h,configurable:true});resize()}W3.time=()=>cv.width*cv.height*g/1e6;setQMode('auto');return[cv.width,cv.height,QS.fps].join()},[gpu,w,h]);
    await p.goto(URL_+'?gl=1&style=3d');assert.equal(await auto(1),'3840,2160,30','빠른 기기 4K');assert.equal(await auto(1,960,540),'1920,1080,30','빠른 기기 FHD');
    await auto(1,1920,1080);const mid=(await auto(4)).split(',').map(Number);assert(mid[0]*mid[1]<=2.2e6&&mid[0]*mid[1]>2.1e6,'중간 기기 '+mid);assert((await p.evaluate(()=>(W3.time=()=>500,setQMode('auto'),QL)))===0,'느린 기기');
    await p.goto(URL_+'?gl=0&style=3d');assert.equal(await p.evaluate(()=>(setQMode('auto'),QS.name)),'보통','GPU 없음');
    assert.deepEqual(errs,[]);console.log('통과 4K');await c.close()};
  // 곡: 3D·2D 스타일의 곡 목록이 같고, 선율·반주·화음의 길이가 맞으며, 예전에 저장한 재생목록에는 새 곡이 끝에 붙는다
  const songs=async()=>{const c=await b.newContext(),p=await c.newPage(),errs=[],all=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/불일치/.test(m.text())&&errs.push(m.text()));
    for(const st of['3d','2d']){await p.goto(URL_+'?gl=0&style='+st);await p.waitForFunction(d=>typeof SONG_EV!=='undefined'&&(typeof W3==='undefined')===d&&document.readyState==='complete',st==='2d');
      all.push(await p.evaluate(()=>{const len=x=>x.split(' ').reduce((a,z)=>a+ +z.split(':')[1],0);
        return{merry:SHOWN.filter(i=>SONGS[i].merry).length,fast:SHOWN.filter(i=>!SONGS[i].merry&&new Set(SONG_EV[i].ev.filter(e=>e.k).map(e=>e.t.toFixed(2))).size/(SONG_EV[i].dur-2.4)>3).map(i=>SONGS[i].title),n:SHOWN.length,songs:JSON.stringify(SONGS),bad:SONGS.filter((s,i)=>[s.mel,...(s.low?s.low.split('|'):[])].some(v=>Math.abs(len(v)-len(s.ch))>1e-3)||SONG_EV[i].ev.some(e=>e.k&&e.k!=='s'&&!(e.m>=21&&e.m<=108&&e.d>0))).map(s=>s.title)}}))}
    assert.equal(all[0].n,30);assert.equal(all[0].merry,11);assert(JSON.parse(all[0].songs).every(s=>s.g>.5&&s.g<2),'곡별 음량 보정');assert.deepEqual(all[0].fast,[],'1초에 소리가 평균 3번을 넘는 곡');assert.deepEqual(all[0].bad,[]);assert.equal(all[0].songs,all[1].songs,'3D·2D 곡 목록');
    await p.goto(URL_+'?gl=0&style=3d');const key=await p.evaluate(()=>STORE_KEY);await c.addInitScript(k=>localStorage.setItem(k,JSON.stringify({playlist:[33,32],known:34})),key);
    await p.goto(URL_+'?gl=0&style=3d');assert.deepEqual(await p.evaluate(()=>playlist),[33,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48],'저장된 재생목록');
    // 테마: 고른 테마의 곡만 보이고, 랜덤이 그 안을 겹치지 않게 한 바퀴 돈다. 편집은 다른 테마의 곡을 건드리지 않고, 고른 테마는 저장된다
    for(const st of['3d','2d']){const c2=await b.newContext(),q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));const go=async()=>{await q.goto(URL_+'?gl=0&style='+st);await q.waitForFunction(d=>typeof setTheme==='function'&&(typeof W3==='undefined')===d&&document.readyState==='complete',st==='2d')};await go();
      const o=await q.evaluate(()=>{const o={first:theme,ok:[]};for(const[v,n]of[['merry',11],['calm',19],['all',30]]){$('themeChips').querySelector(`[data-v="${v}"]`).click();playMode='rnd';rndBag=[];
          const bag=Array.from({length:n},()=>curSong=pickNextSong());o.ok.push(plist().length===n&&$('songList').children.length===n&&new Set(bag).size===n&&bag.every(inTheme))}
        setTheme('merry');const calm=playlist.filter(i=>!SONGS[i].merry).join();playMode='seq';curSong=plist()[10];o.wrap=pickNextSong()===plist()[0];
        const[a,z]=plist();moveSong(z,-1);o.move=plist()[0]===z&&plist()[1]===a;for(const i of plist())toggleSong(i);o.last=plist().length;$('listTools').children[1].click();o.reset=plist().length;o.calm=playlist.filter(i=>!SONGS[i].merry).join()===calm;return o});
      assert.deepEqual(o,{first:'calm',ok:[true,true,true],wrap:true,move:true,last:1,reset:11,calm:true},'테마 '+st);await go();assert.equal(await q.evaluate(()=>theme),'merry','저장된 테마');await c2.close()}
    assert.deepEqual(errs,[]);console.log('통과 곡');await c.close()};
  // 더한 기능: 다음 곡, 예약, 새해, 남은 날, 카드 주소, 타이머 되살리기, 닫힌 패널 초점 막기를 두 스타일에서 확인한다
  const feat=()=>Promise.all(['3d','2d'].map(async st=>{const c=await b.newContext({viewport:{width:960,height:600}}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
    const Q=URL_+'?gl=0&q=1&debug=1&scene=0&style='+st,go=async u=>{await p.goto('about:blank');await p.goto(u);await p.waitForFunction(d=>typeof schedCheck!=='undefined'&&(typeof W3==='undefined')===d&&document.readyState==='complete',st==='2d')};
    await go(Q);const focus=[];for(let i=0;i<9;i++){await p.keyboard.press('Tab');focus.push(await p.evaluate(()=>!!document.activeElement.closest('#panel,#sleep')))}assert(!focus.includes(true),'닫힌 패널에 초점 '+st);
    const o=await p.evaluate(async()=>{const o={},wait=async f=>{for(let i=0;i<100&&!f();i++)await new Promise(r=>setTimeout(r,100));return f()};
      const was=curSong;$('next').click();await wait(()=>audioOn&&$('now').textContent);o.next=curSong!==was&&$('now').textContent.length>0;
      const at=(m,s,f,t,...L)=>{schedMode=m;schedFrom=f;schedTo=t;return L.map(([d,h])=>+inSched(new Date(2026,11,d,h))).join('')}; // 25일은 금요일
      o.week=at('week',0,22,6,[25,23],[26,3],[26,23],[27,3],[28,23],[28,3]);o.day=at('day',0,8,18,[26,7],[26,8],[26,17],[26,18]);
      schedWas=null;schedCheck(new Date(2026,11,28,17));schedCheck(new Date(2026,11,28,18));o.slept=await wait(()=>animStopped);schedCheck(new Date(2026,11,29,8));o.woke=await wait(()=>!animStopped&&audioOn);schedMode='off';
      o.dday=[[11,25],[11,26],[10,30]].map(a=>ddayText(new Date(2026,...a))).join('/');o.ny=[[2026,11,25],[2026,11,26],[2027,0,7],[2027,0,8]].map(a=>+isNewYear(new Date(...a))).join('');
      o.clean=cleanMsg('a\n\u202e'+'가'.repeat(40)).length<=20;setAllTimer(60);return o});
    assert.deepEqual(o,{next:true,week:'110010',day:'0110',slept:true,woke:true,dday:'오늘은 크리스마스/성탄절까지 364일/성탄절까지 25일',ny:'0110',clean:true},'기능 '+st);
    await go(Q);assert(await p.evaluate(()=>allMin===60&&allEndAt-Date.now()>59*6e4),'타이머 되살리기 '+st);
    await go(Q+'#msg='+encodeURIComponent('<b>우리 가족'));assert.deepEqual(await p.evaluate(()=>[greet,myGreet,document.querySelectorAll('b').length]),['<b>우리 가족','',0],'카드 주소 '+st);
    assert.deepEqual(errs,[]);await c.close()})).then(()=>console.log('통과 기능'));
  // 이름을 주면 그 시험만: node tests/test_scene.js songs style. 하나가 실패해도 나머지는 끝까지 돌린다
  const all={feat,songs,uhd,run1:()=>run(1),run0:()=>run(0),style,move1:()=>move(1),move0:()=>move(0)},pick=process.argv.slice(2);
  const names=pick.length?pick:Object.keys(all),res=await Promise.allSettled(names.map(n=>all[n]()));await b.close();
  res.forEach((r,i)=>{if(r.status==='rejected'){console.error('실패 '+names[i]+':',r.reason);process.exitCode=1}});
})().catch(e=>{console.error(e);process.exit(1)});
