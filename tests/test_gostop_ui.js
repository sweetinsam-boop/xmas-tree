// 두 폰 크기 창이 초대 링크로 만나 맞고를 치는지: node tests/test_gostop_ui.js [real] [사진 폴더]
// 기본은 시험용 중계 서버(npm i aedes ws), real이면 실제 공개 중계 서버를 쓴다.
const http = require('http'), fs = require('fs'), path = require('path'), A = require('assert'), { chromium } = require('playwright');
const real = process.argv.includes('real'), shots = process.argv.slice(2).find(a => a !== 'real'), root = path.join(__dirname, '..');
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg' };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const web = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[f.split('.').pop()] || 'text/plain' }); r.end(b); }); });
  await new Promise(r => web.listen(0, r)); const url = `http://localhost:${web.address().port}/gostop/`;
  let brokers = null, wss, kick = () => {};
  if (!real) {
    const { Aedes } = require('aedes'), ws = require('ws'), br = await Aedes.createBroker(), s = http.createServer();
    wss = new ws.WebSocketServer({ server: s, handleProtocols: () => 'mqtt' }); wss.on('connection', c => br.handle(ws.createWebSocketStream(c)));
    await new Promise(r => s.listen(0, r)); brokers = [`ws://localhost:${s.address().port}/`]; kick = () => wss.clients.forEach(c => c.terminate());
  }
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [], heard = {};
  const open = async (who, u, size = { width: 390, height: 720 }) => {
    const c = await b.newContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ko-KR' }), p = await c.newPage();
    if (brokers) await p.addInitScript(x => { window.BROKERS = x; }, brokers);
    p.on('websocket', w => w.on('framereceived', () => { heard[w.url()] = (heard[w.url()] || 0) + 1; }));
    p.on('pageerror', e => errs.push(who + ' ' + e.stack)); p.on('requestfailed', r => errs.push(who + ' ' + r.url())); p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    await p.goto(u); return p;
  };
  const shot = async (p, n) => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png') }); };
  const X = await open('방장', url); await X.fill('input', '영한'); await shot(X, '1-첫화면');
  // 만들어 낸 소리마다 실제로 들을 만한 크기가 나오는지
  const loud = await X.evaluate(async () => { const o = {}; for (const n of Sound.names) o[n] = +(await Sound.render(n)).toFixed(2); return o; });
  for (const n in loud) A(loud[n] > .03, '소리가 안 남: ' + n); console.log('소리 크기', JSON.stringify(loud));
  await X.selectOption('.stakes label:nth-child(1) select', '5000'); await X.selectOption('.stakes label:nth-child(2) select', '1000'); // 첫 승부에 바닥나는 판돈
  await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link'); await shot(X, '2-초대');
  const Y = await open('손님', link, { width: 360, height: 640 }); await Y.fill('input', '<b>지은'); await shot(Y, '3-초대받음'); await Y.click('text=들어가서 치기');
  const t0 = Date.now(); for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden', timeout: 30000 }); console.log('만나기까지', Date.now() - t0, 'ms');
  A.equal(await X.textContent('#barOpp .nm'), '<b>지은', '이름은 글자 그대로');
  // 세 번째 사람은 막는다
  const Z = await open('제삼자', link); await Z.click('text=들어가서 치기'); await Z.waitForSelector('text=이미 두 사람이 치고', { timeout: 15000 }); await Z.context().close();
  const names = ['방장', '손님']; let plays = 0, asked = {}, ends = 0, over = 0, cut = false; const limit = Date.now() + (real ? 45000 : 75000);
  const need = { pick: 0, big: 0 };
  while (Date.now() < limit && ends < 2) {
    for (const [i, p] of [X, Y].entries()) {
      const s = await p.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) return { d: d.querySelector('h2')?.textContent || d.querySelector('p')?.textContent, b: [...d.querySelectorAll('button:not(:disabled)')].map(x => x.textContent) };
        const t = [...document.querySelectorAll('.card[tabindex="0"]')].map(x => { const r = x.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, x.classList.contains('can'), r.width]; }); const pb = document.querySelector('#passBtn'); return { t, pass: !pb.hidden }; });
      if (s.b && s.b.length) {
        if (!asked[s.d]) { asked[s.d] = 1; await shot(p, '대화-' + s.d.slice(0, 8).replace(/\W/g, x => x === ' ' ? '_' : x)); }
        if (s.b.some(x => x.startsWith('다음 판') || x.includes('다시 시작'))) { ends++; if (s.b[0].includes('다시 시작')) { over++; A(/다 땄다|판돈 소진/.test(s.d)); const m = await p.$$eval('.bar .sc small', x => x.map(y => y.textContent).sort()); A.deepEqual(m, ['0원', '10,000원']); } console.log(names[i], s.d, '/ 판', ends); if (ends === 1) { await shot(p, '결과-' + names[i]); } }
        await p.locator('#dlg button:not(:disabled)').first().click({ timeout: 2000 }).catch(() => {});
      } else if (s.t && s.t.length) {
        const c = s.t.find(x => x[2]) || s.t[0]; plays++; if (plays === 7) { await wait(400); await shot(p, '평상시'); }
        await p.mouse.move(c[0], c[1]); await p.mouse.down(); await wait(plays < 6 ? 260 : 20);
        if (plays < 6) { const k = await p.evaluate(() => { const r = document.querySelector('#fly').getBoundingClientRect(); return { v: document.querySelector('#fly').style.visibility, w: r.width, W: innerWidth }; }); A.equal(k.v, 'visible'); A(k.w > k.W * .5, '고르는 패가 크게 보여야 함 ' + JSON.stringify(k)); need.big++; }
        if (plays === 2 || plays === 3) await shot(p, '고르기-' + names[i]);
        await p.mouse.up();
        if (plays === 4) { for (let q = 0; q < 6; q++) { await shot([X, Y][1 - i], '상대가-냄-' + q); } }
        if (plays === 8) { await shot(X, '중반-방장'); await shot(Y, '중반-손님'); }
        if (plays === 10 && !real) { kick(); cut = true; } // 연결이 끊겨도 이어져야 한다
        if (plays === 12) { await Y.reload(); await Y.click('text=들어가서 치기'); await X.reload(); await X.click('text=방 다시 열기'); await wait(1500); } // 둘 다 새로 고쳐도
      } else if (s.pass) await p.click('#passBtn');
    }
    await wait(60);
  }
  if (over === 2) { await wait(1500); A.deepEqual(await X.$$eval('.bar .sc small', x => x.map(y => y.textContent)), ['5,000원', '5,000원'], '다시 시작하면 처음 판돈'); } else if (!real) A(ends && !over, '나가리가 아니면 판돈이 바닥나야 함');
  A.deepEqual(errs, []); A(need.big > 3); A(plays > 14, '진행이 멈춤: ' + plays); if (!real) A(ends >= 1, '한 판이 끝나지 않음');
  console.log(real ? '실제 중계 서버' : '시험 중계 서버', '통과. 받은 쪽지', JSON.stringify(heard), '낸 패', plays, '끝난 판', ends, '대화', Object.keys(asked).join(' | '));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
