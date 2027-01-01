(function () {
'use strict';
const E = window.Engine, S = window.Sound, $ = s => document.querySelector(s);
const MON = ['', '송학', '매조', '벚꽃', '흑싸리', '난초', '모란', '홍싸리', '공산', '국진', '단풍', '오동', '비'];
const src = c => 'cards/' + String(c).padStart(2, '0') + '.webp';
const kind = c => { const d = E.CARD[c]; return c === E.KUKJIN ? '열끗(쌍피로도 셈)' : d.k === '피' ? (d.n === 2 ? '쌍피' : '피') : d.k === '열' ? (d.s === '새' ? '열끗, 고도리' : '열끗') : d.k === '띠' ? ({ 홍: '홍단', 청: '청단', 초: '초단' }[d.s] || '비띠') : d.s ? '비광' : '광'; };
const name = c => E.mon(c) + '월 ' + MON[E.mon(c)];
const RATIO = 815 / 500, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, document.hidden ? 0 : calm ? ms * .6 : ms));
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const won = n => n.toLocaleString('ko-KR') + '원';
const button = (text, cls, fn) => { const b = el('button', 'btn ' + cls, text); b.onclick = fn; return b; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('matgo:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('matgo:' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저: 새로 고치면 처음부터 */ } } };
const code = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789ab'[x & 31]).join('');

/* ---------- 놓는 자리 ---------- */
const board = $('#board'), fly = $('#fly'), cards = E.CARD.map(d => {
  const b = el('button', 'card hid'); b.append(Object.assign(new Image(), { src: src(d.id), alt: name(d.id) + ' ' + kind(d.id), draggable: false }));
  b.dataset.c = d.id; b.tabIndex = -1; board.append(b); return b;
});
const piles = [0, 1, 2].map(() => { const p = el('div', 'pile'); board.append(p); return p; });
const cnts = [0, 1].map(() => ['광', '열', '띠', '피'].map(() => { const c = el('span', 'cnt'); board.append(c); return c; }));
const passBtn = el('button', '', '뒤집기만 하기'); passBtn.id = 'passBtn'; passBtn.hidden = true; board.append(passBtn);
let V = null, G = {}, spot = {}; // V: 지금 그려진 판, G: 크기, spot: 월 -> 바닥 칸
function measure() {
  const r = board.getBoundingClientRect(), W = r.width, H = r.height;
  const fh = Math.min(H * .42 / 3 - 6, W / 5 * .68 * RATIO), hh = Math.min(H * .285 / 2 - 4, W * .175 * RATIO), ch = Math.min(H * .125, 78);
  G = { W, H, x: r.left, y: r.top, fh, fw: fh / RATIO, hh, hw: hh / RATIO, ch, cw: ch / RATIO, capY: [0, 0], floorY: 0 };
  G.capY[1] = 8; G.floorY = 8 + ch + 18; G.capY[0] = H - 2 * hh - 14 - ch; G.handY = H - 2 * hh - 6;
  G.floorH = G.capY[0] - G.floorY - 22;
  const bw = Math.min(innerWidth * .6, innerHeight * .46 / RATIO, 330); G.bw = bw; G.bh = bw * RATIO; G.bx = (innerWidth - bw) / 2; G.by = Math.max(54, innerHeight * .4 - G.bh / 2);
  document.documentElement.style.setProperty('--bw', bw + 'px'); document.documentElement.style.setProperty('--bh', G.bh + 'px');
  $('#cap').style.top = G.by + G.bh + 10 + 'px'; $('#shout').style.top = G.y + G.floorY + G.floorH / 2 - 55 + 'px';
}
const CELLS = [6, 8, 1, 3, 11, 13, 2, 12, 5, 9, 0, 4, 10, 14]; // 5x3 칸, 7번은 더미
const cell = i => { const cw = G.W / 5, rh = G.floorH / 3; return [cw * (i % 5) + (cw - G.fw) / 2, G.floorY + rh * (i / 5 | 0) + (rh - G.fh) / 2]; };
const put = (c, x, y, w, z) => { const s = cards[c].style; s.width = w + 'px'; s.height = w * RATIO + 'px'; s.transform = `translate(${x}px,${y}px)`; s.zIndex = z; cards[c]._at = [x, y, w]; };
function spots(floor) {
  const ms = [...new Set(floor.map(E.mon))];
  for (const m in spot) if (!ms.includes(+m)) delete spot[m];
  for (const m of ms) if (spot[m] === undefined) spot[m] = CELLS.find(i => !Object.values(spot).includes(i));
}
const ORDER = { 광: 0, 열: 1, 띠: 2, 피: 3 };
function layout(v, still) {
  const shown = new Set(); spots(v.floor);
  const use = (c, x, y, w, z) => { shown.add(c); cards[c].classList.toggle('still', !!still); put(c, x, y, w, z); cards[c].classList.remove('hid'); };
  const by = {};
  for (const c of v.floor) { const m = E.mon(c), k = by[m] = (by[m] ?? -1) + 1, [x, y] = cell(spot[m]); use(c, x + k * G.fw * .3 - G.fw * .12, y + k * 3, G.fw, 10 + k); }
  v.p[v.me].hand.forEach((c, i, a) => { // 두 줄
    const top = Math.ceil(a.length / 2), row = a.length > 5 && i >= top ? 1 : 0, n = a.length > 5 ? (row ? a.length - top : top) : a.length, j = row ? i - top : i;
    const step = Math.min(G.hw + 8, (G.W - G.hw - 12) / Math.max(n - 1, 1)), x0 = (G.W - step * (n - 1) - G.hw) / 2;
    use(c, x0 + j * step, G.handY + (a.length > 5 ? row : .5) * (G.hh + 4), G.hw, 30 + i);
  });
  for (const side of [0, 1]) {
    const cap = v.p[side ? 1 - v.me : v.me].cap, g = [[], [], [], []], y = G.capY[side];
    for (const c of cap) g[ORDER[E.CARD[c].k]].push(c);
    const room = G.W - 16 - 18, full = g.map(a => a.length ? G.cw + (a.length - 1) * G.cw * .5 : 0), sum = full.reduce((a, b) => a + b, 0), fix = g.filter(a => a.length).length * G.cw;
    const k = sum > room ? (room - fix) / (sum - fix) : 1; let x = 8;
    g.forEach((a, i) => {
      a.sort((p, q) => p - q).forEach((c, j) => use(c, x + j * G.cw * .5 * k, y, G.cw, 10 + j));
      const n = cnts[side][i], pi = i === 3 ? a.reduce((s, c) => s + E.CARD[c].n, 0) : a.length;
      n.hidden = !a.length; n.textContent = ['광', '열', '띠', '피'][i] + ' ' + pi; n.classList.toggle('hot', pi >= [3, 5, 5, 10][i]);
      n.style.transform = `translate(${x}px,${side ? y + G.ch - 6 : y - 11}px)`;
      if (a.length) x += G.cw + (a.length - 1) * G.cw * .5 * k + 6;
    });
  }
  cards.forEach((b, c) => { if (!shown.has(c)) b.classList.add('hid'); b.tabIndex = -1; });
  const [dx, dy] = cell(7);
  piles.forEach((p, i) => { p.hidden = v.deck <= i * 7; p.style.cssText = `width:${G.fw}px;height:${G.fh}px;transform:translate(${dx - i * 2}px,${dy - i * 2}px);z-index:${50 + i}`; });
  const dn = $('#deckN'); dn.textContent = v.deck || ''; dn.style.cssText = `width:${G.fw}px;transform:translate(${dx - 4}px,${dy + G.fh / 2 - 12}px)`;
  $('#hint').style.top = G.capY[0] - 34 + 'px';
  bars(v);
}
function bars(v) {
  for (const [id, i] of [['#barMe', v.me], ['#barOpp', 1 - v.me]]) {
    const b = $(id), P = v.p[i], s = E.score(P.cap).total, sc = b.querySelector('.sc'), tg = b.querySelector('.tags');
    b.querySelector('.nm').textContent = T.names[i] || (i === v.me ? '나' : '상대');
    b.classList.toggle('on', v.turn === i && v.phase !== 'end');
    sc.replaceChildren(s + '점 ', el('small', '', won(v.money[i])));
    tg.replaceChildren(...[P.go && P.go + '고', P.shake && '흔듦 ' + P.shake, v.carry > 1 && i === v.me && '이번 판 x' + v.carry].filter(Boolean).map(t => el('span', '', t)));
  }
  const n = v.p[1 - v.me].hand, bk = $('#barOpp .backs');
  while (bk.children.length > n) bk.lastChild.remove(); while (bk.children.length < n) bk.append(el('i'));
}

/* ---------- 크게 보여 주기 ---------- */
const rect = c => { const [x, y, w] = cards[c]._at; return { x: G.x + x, y: G.y + y, k: w / G.bw }; };
const tf = (r, rot = 0) => `translate(${r.x}px,${r.y}px) scale(${r.k}) rotate(${rot}deg)`;
const BIG = () => ({ x: G.bx, y: G.by, k: 1 });
const anim = (n, fr, o) => { const a = n.animate(fr, { fill: 'forwards', ...o, duration: document.hidden ? 1 : calm ? o.duration * .5 : o.duration }); return Promise.race([a.finished.catch(() => {}), sleep(o.duration + 120)]); };
let bigCard = null;
function bigFace(c) { fly.querySelector('img').src = src(c); bigCard = c; }
function bigShow(c, from, turn) { // 작은 패가 눈앞으로 커지며 다가온다
  bigFace(c); fly.style.visibility = 'visible'; $('#veil').classList.add('on');
  if (turn) anim(fly.firstElementChild, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: .25 }, { transform: 'rotateY(0)' }], { duration: 320, easing: 'ease-out' });
  else fly.firstElementChild.getAnimations().forEach(a => a.cancel());
  return anim(fly, [{ transform: tf(from) }, { transform: tf(BIG()) }], { duration: turn ? 300 : 170, easing: 'cubic-bezier(.2,1.1,.4,1)' });
}
function bigHide() { mates([]); fly.style.visibility = 'hidden'; $('#veil').classList.remove('on'); $('#cap').classList.remove('on'); bigCard = null; }
// 바닥의 짝을 큰 패 옆에 나란히 보여 준다
function mates(cs) { const m = $('#mates'); m.style.cssText = `left:${G.bx + G.bw + 8}px;top:${G.by + 10}px;width:${G.bx - 14}px`; m.replaceChildren(...cs.map(c => Object.assign(new Image(), { src: src(c), alt: '' }))); }
function caption(a, b) { const c = $('#cap'); c.replaceChildren(a, el('small', '', b)); c.classList.add('on'); }
async function slam(c, hit) { // 내리꽂기
  const to = rect(c), r0 = { ...BIG(), k: 1.12, x: G.bx - G.bw * .06, y: G.by - G.bh * .1 };
  $('#cap').classList.remove('on'); $('#veil').classList.remove('on'); mates([]);
  await anim(fly, [{ transform: tf(BIG()) }, { transform: tf(r0, -4), offset: .35, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: tf(to) }], { duration: 250 });
  cards[c].classList.remove('hid'); bigHide(); S.play(hit ? 'hit' : 'slap'); S.buzz(hit ? 25 : 12);
  board.classList.remove('jolt'); void board.offsetWidth; board.classList.add('jolt');
}
async function shout(t, speak) {
  const s = $('#shout'); s.textContent = t; s.style.fontSize = Math.min(innerWidth / (t.length * .62 + .6), 150) + 'px'; if (speak !== false) S.say(t);
  await anim(s, [{ opacity: 0, transform: 'scale(2.6) rotate(-9deg)' }, { opacity: 1, transform: 'scale(.94) rotate(-5deg)', offset: .18 }, { opacity: 1, transform: 'scale(1) rotate(-5deg)', offset: .78 }, { opacity: 0, transform: 'scale(1.06) rotate(-5deg)' }], { duration: 950, easing: 'ease-out' });
}

/* ---------- 지나간 일을 차례대로 다시 보여 주기 ---------- */
const without = (a, cs) => a.filter(c => !cs.includes(c));
function undo(v, e) { // 이 일이 일어나기 전의 판
  const P = e.p !== undefined && v.p[e.p], mine = e.p === v.me;
  const back = cs => { P.hand = mine ? [...P.hand, ...cs].sort((a, b) => a - b) : P.hand + cs.length; v.floor = without(v.floor, cs); };
  if (e.e === 'play') back([e.card]);
  else if (e.e === 'bomb') { back(e.cards); P.bomb -= 2; P.shake--; }
  else if (e.e === 'pass') P.bomb++;
  else if (e.e === 'flip') { v.floor = without(v.floor, [e.card]); v.deck++; }
  else if (e.e === 'cap') { P.cap = without(P.cap, e.cards); v.floor = [...v.floor, ...e.cards]; }
  else if (e.e === 'steal') { P.cap = without(P.cap, [e.card]); v.p[1 - e.p].cap = [...v.p[1 - e.p].cap, e.card]; }
  else if (e.e === 'go') P.go--;
}
function redo(v, e) {
  const P = e.p !== undefined && v.p[e.p], mine = e.p === v.me;
  const out = cs => { P.hand = mine ? without(P.hand, cs) : P.hand - cs.length; v.floor = [...v.floor, ...cs]; };
  if (e.e === 'play') out([e.card]);
  else if (e.e === 'bomb') { out(e.cards); P.bomb += 2; P.shake++; }
  else if (e.e === 'pass') P.bomb--;
  else if (e.e === 'flip') { v.floor = [...v.floor, e.card]; v.deck--; }
  else if (e.e === 'cap') { v.floor = without(v.floor, e.cards); P.cap = [...P.cap, ...e.cards]; }
  else if (e.e === 'steal') { v.p[1 - e.p].cap = without(v.p[1 - e.p].cap, [e.card]); P.cap = [...P.cap, e.card]; }
  else if (e.e === 'go') P.go++;
}
async function showEvent(v, e) {
  const mine = e.p === v.me, hand = mine ? null : { x: innerWidth / 2 - 15, y: G.y - 30, k: .1 };
  const pair = c => v.floor.some(x => x !== c && E.mon(x) === E.mon(c));
  if (e.e === 'deal') { S.play('deal'); await sleep(420); return; }
  if (e.e === 'play') {
    const from = mine ? rect(e.card) : hand, already = bigCard === e.card;
    redo(v, e); layout(v); cards[e.card].classList.add('hid', 'still');
    if (!already) { S.play('lift'); await bigShow(e.card, from); }
    caption(name(e.card), kind(e.card)); await sleep(mine ? 130 : 520);
    return slam(e.card, pair(e.card));
  }
  if (e.e === 'flip') {
    const [x, y] = cell(7); redo(v, e); layout(v); cards[e.card].classList.add('hid', 'still');
    S.play('flip'); caption(name(e.card), kind(e.card)); await bigShow(e.card, { x: G.x + x, y: G.y + y, k: G.fw / G.bw }, true); await sleep(330);
    await slam(e.card, pair(e.card)); return sleep(160);
  }
  if (e.e === 'bomb') {
    S.play('boom'); S.buzz([30, 30, 30, 30, 80]); redo(v, e); layout(v);
    board.classList.remove('jolt'); void board.offsetWidth; board.classList.add('jolt'); return shout('폭탄!');
  }
  if (e.e === 'cap') { await sleep(140); redo(v, e); layout(v); S.play('take', e.cards.length); return sleep(330); }
  if (e.e === 'steal') { redo(v, e); layout(v); S.play('steal'); return sleep(300); }
  if (e.e === 'say') { S.play(e.t === '뻑' ? 'bad' : 'good'); return shout(e.t + '!'); }
  if (e.e === 'reveal') {
    S.play('shake'); const d = el('div', 'show'); d.append(...e.cards.map(c => Object.assign(new Image(), { src: src(c), alt: name(c) })));
    S.say(e.t); open([el('h2', 'red', e.t + '!'), d, el('p', '', (T.names[e.p] || '상대') + ', ' + name(e.cards[0]) + ' ' + e.cards.length + '장')]); await sleep(1700); return close();
  }
  if (e.e === 'go') { redo(v, e); layout(v); S.play('go', e.n); return shout(e.n + '고!'); }
  if (e.e === 'stop') { S.play('ask'); return shout('스톱!'); }
  redo(v, e);
}
let seen = null, queued = null, running = false; // seen: 어디까지 보여 줬는지
async function render(v) { queued = v; if (running) return; running = true;
  try {
    while (queued) {
      const t = queued; queued = null; close();
      const end = t.evBase + t.ev.length, fresh = seen === null ? (t.ev.length === 1 ? 0 : t.ev.length) : Math.max(0, Math.min(seen - t.evBase, t.ev.length));
      const evs = document.hidden ? [] : t.ev.slice(fresh);
      const d = structuredClone(t); for (const e of evs.slice().reverse()) undo(d, e);
      const more = evs.length > 0; d.phase = more ? 'play' : t.phase; seen = end; V = d;
      if (evs[0] && evs[0].e === 'deal') spot = {};
      layout(d, !more); busy = true; $('#hint').textContent = '';
      for (const e of evs) await showEvent(d, e);
      bigHide(); V = t; layout(t); sent = null;
    }
  } finally { running = false; busy = false; }
  ask();
}

/* ---------- 내 차례에 묻기 ---------- */
let busy = false, sent = null;
const dlg = $('#dlg'); let locked = false;
function open(kids, low, lock = true) { dlg.className = low ? 'low' : ''; dlg.replaceChildren(...kids); locked = lock; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
function close() { if (dlg.open) dlg.close(); }
dlg.addEventListener('cancel', e => { if (locked) e.preventDefault(); });
dlg.addEventListener('close', () => { if (!locked) { locked = true; if (!running) ask(); } });
const row = (...b) => { const r = el('div', 'row'); r.append(...b); return r; };
function send(a) { if (sent) return; sent = a; close(); T.act(a); }
function ask() {
  const v = V; if (!v || running) return;
  const my = v.turn === v.me, me = v.p[v.me], opp = T.names[1 - v.me] || '상대', h = $('#hint');
  const play = my && v.phase === 'play' && !sent;
  cards.forEach((b, c) => { const on = play && me.hand.includes(c); b.tabIndex = on ? 0 : -1; b.classList.toggle('can', on && v.floor.some(x => E.mon(x) === E.mon(c))); });
  passBtn.hidden = !(play && me.bomb); passBtn.style.cssText = `right:8px;top:${G.capY[0] - 62}px`;
  passBtn.textContent = '뒤집기만 하기 ' + me.bomb;
  h.textContent = v.phase === 'end' ? '' : my ? (play ? '패를 눌러 고르세요' : '') : v.phase === 'gostop' ? opp + ' 님이 고/스톱 고민 중' : v.phase === 'pick' ? opp + ' 님이 먹을 패를 고르는 중' : '';
  if (play && !askedTurn) { askedTurn = true; S.play('turn'); } if (!my) askedTurn = false;
  if (v.phase === 'pick' && my) {
    const two = el('div', 'two'); S.play('ask');
    two.append(...v.pend.from.map(c => { const b = el('button'); b.append(Object.assign(new Image(), { src: src(c), alt: name(c) }), el('span', '', kind(c))); b.onclick = () => { S.play('lift'); send({ t: 'pick', card: c }); }; return b; }));
    open([el('p', '', '어느 패를 먹을까요?'), two]);
  } else if (v.phase === 'gostop' && my) {
    const s = E.score(me.cap); S.play('ask');
    open([el('h2', '', s.total + '점'), el('p', '', s.parts.map(p => p[0] + ' ' + p[1]).join(' · ')), el('p', '', me.go + 1 >= 3 ? `고를 부르면 ${me.go + 1}고, 이기면 점수가 ${2 ** (me.go - 1)}배` : '고를 부르면 이겼을 때 1점 더. 대신 지면 고박으로 2배'),
      row(button('고', 'red big', () => send({ t: 'go' })), button('스톱', 'big', () => send({ t: 'stop' })))], true);
  } else if (v.phase === 'end') result(v, opp);
}
let askedTurn = false, sounded = 0;
function result(v, opp) {
  const r = v.res, win = r.w === v.me, kids = [];
  if (sounded !== v.game) { sounded = v.game; S.play(r.w < 0 ? 'bad' : win ? 'win' : 'lose'); if (win) S.buzz([40, 60, 120]); if (v.over) S.say(win ? '다 땄다' : '판돈 소진'); }
  kids.push(el('h2', win ? 'red' : '', r.w < 0 ? '나가리' : v.over ? (win ? '다 땄다!' : '판돈 소진') : win ? '이겼다!' : '졌다'));
  if (r.w < 0) kids.push(el('p', '', `승부가 나지 않았어요. 다음 판 점수는 ${v.carry}배입니다.`));
  else {
    const t = el('table'), tr = (a, b, c) => { const x = el('tr', c); x.append(el('td', '', a), el('td', '', b)); t.append(x); };
    r.lines.forEach(l => tr(l[0], l[1] + '점')); r.mult.forEach(m => tr(m[0], 'x ' + m[1], 'x')); tr(win ? '내가 얻은 점수' : opp + ' 님이 얻은 점수', r.points + '점', 't');
    tr(`1점에 ${won(v.rule.per)}`, won(r.owed)); if (r.pay < r.owed) tr('남은 돈만큼만', won(r.pay), 'x');
    kids.push(t);
  }
  kids.push(el('p', '', v.over ? `${win ? opp + ' 님' : '내'} 판돈이 다 떨어져 여기서 끝났어요.` : `남은 돈  나 ${won(v.money[v.me])}, ${opp} ${won(v.money[1 - v.me])}`));
  const next = v.over ? `${won(v.rule.stake)}씩 들고 다시 시작` : '다음 판';
  const b = button(v.ready[v.me] ? opp + ' 님을 기다리는 중' : next + (v.ready[1 - v.me] ? ' (상대 준비됨)' : ''), 'red', () => { b.disabled = true; b.textContent = opp + ' 님을 기다리는 중'; send({ t: 'next' }); });
  b.disabled = v.ready[v.me]; kids.push(row(b)); open(kids, true);
}

/* ---------- 패 고르기: 누르면 크게, 옆으로 쓸면 다른 패, 떼면 냄 ---------- */
let held = null, px = 0, py = 0;
const can = c => V && !busy && !sent && !dlg.open && V.phase === 'play' && V.turn === V.me && V.p[V.me].hand.includes(c);
function handAt(x, y) {
  let best = null; x -= G.x; y -= G.y;
  for (const c of V.p[V.me].hand) { const [a, b, w] = cards[c]._at; if (x >= a - 4 && x <= a + w + 4 && y >= b - 4 && y <= b + w * RATIO + 4) best = c; }
  return best;
}
function hold(c) {
  if (c === held) return;
  if (held !== null) cards[held].classList.remove('hid');
  board.querySelectorAll('.pair,.dim').forEach(n => n.classList.remove('pair', 'dim'));
  held = c; if (c === null) return bigHide();
  const f = V.floor.filter(x => E.mon(x) === E.mon(c)), sp = E.special(V.p[V.me].hand, V.floor, c);
  for (const x of V.floor) cards[x].classList.add(f.includes(x) ? 'pair' : 'dim');
  S.play(bigCard === null ? 'lift' : 'tick'); S.buzz(6);
  const from = rect(c); cards[c].classList.add('hid'); bigShow(c, from); mates(f);
  caption(name(c) + ' ' + kind(c), sp === 'bomb' ? '폭탄을 던질 수 있어요' : sp === 'shake' ? '흔들 수 있어요' : f.length ? '바닥에 짝 ' + f.length + '장' : '바닥에 짝이 없어요');
}
function choose(c) {
  board.querySelectorAll('.pair,.dim').forEach(n => n.classList.remove('pair', 'dim')); held = null;
  const sp = E.special(V.p[V.me].hand, V.floor, c);
  const go = how => send({ t: 'play', card: c, ...(how && { how }) });
  if (!sp) return go();
  const back = () => { close(); cards[c].classList.remove('hid'); bigHide(); ask(); }, show = el('div', 'show');
  bigHide(); show.append(...V.p[V.me].hand.filter(x => E.mon(x) === E.mon(c)).map(x => Object.assign(new Image(), { src: src(x), alt: name(x) })));
  open([el('p', '', sp === 'bomb' ? '같은 월 세 장으로 폭탄! 피 한 장을 뺏고 이기면 2배' : '같은 월 세 장을 보여 주고 흔들면 이겼을 때 2배'), show,
    row(button(sp === 'bomb' ? '폭탄' : '흔들기', 'red', () => go(sp)), button('그냥 내기', '', () => go())), row(button('다른 패 고르기', 'line', back))], true);
}
board.addEventListener('pointerdown', e => {
  S.unlock(); if (e.button || !V || busy) return;
  const c = handAt(e.clientX, e.clientY); if (c === null || !can(c)) return;
  e.preventDefault(); px = e.clientX; py = e.clientY; board.setPointerCapture(e.pointerId); hold(c);
});
board.addEventListener('pointermove', e => {
  if (held === null) return;
  const c = handAt(e.clientX, e.clientY);
  if (c !== null) hold(c); else if (e.clientY < G.y + G.handY - 40 && Math.abs(e.clientY - py) < 60) hold(null);
});
board.addEventListener('pointerup', e => { if (held === null) return; const c = held, at = handAt(e.clientX, e.clientY); if ((at === c || e.clientY < G.y + G.handY) && can(c)) choose(c); else hold(null); });
board.addEventListener('pointercancel', () => hold(null));
board.addEventListener('keydown', e => { const c = e.target.dataset.c; if (c === undefined || (e.key !== 'Enter' && e.key !== ' ') || !can(+c)) return; e.preventDefault(); S.unlock(); hold(+c); choose(+c); });
board.addEventListener('contextmenu', e => e.preventDefault());
passBtn.onclick = () => { passBtn.hidden = true; send({ t: 'pass' }); };
addEventListener('resize', () => { measure(); if (V && !running) layout(V, true); });

/* ---------- 자리: 방 만든 쪽이 패를 돌리고 판정한다 ---------- */
// T.act(a): 내 행동, T.names: [방 만든 사람, 손님]
const T = { names: ['', ''], act() {} };
let net = null, peerAt = 0, tick = null;
const away = t => { const a = $('#away'); a.hidden = !t; a.textContent = t || ''; };
const enter = () => { $('#start').hidden = true; measure(); };

function solo(rule) {
  let st = null; T.names = [myName() || '나', '연습 상대'];
  const step = () => { render(E.view(st, 0)); let wait = 500;
    const go = () => { const v = E.view(st, 1);
      if (st.phase === 'end' ? st.ready[0] : st.turn === 1) { if (running) return void setTimeout(go, 150); E.act(st, 1, E.bot(v)); next(); } };
    setTimeout(go, wait); };
  const next = () => { if (st.ready[0] && st.ready[1]) st = E.deal(st); step(); };
  T.act = a => { if (E.act(st, 0, a)) next(); };
  seen = null; st = E.deal(null, rule); enter(); step();
}

async function host(room) {
  if (room.st && !room.st.money) Object.assign(room.st, { rule: E.RULE, money: [E.RULE.stake, E.RULE.stake], over: false }); // 판돈이 없던 때 만든 방
  const k = 'room:' + room.id, save = () => store.set(k, room);
  store.set('last', room.id); T.names = [room.name, room.gname || ''];
  const push = () => { if (room.st) net.send({ t: 's', to: room.guest, names: T.names, s: E.view(room.st, 1) }); };
  const changed = () => { if (room.st.ready[0] && room.st.ready[1]) room.st = E.deal(room.st); save(); push(); render(E.view(room.st, 0)); };
  T.act = a => { if (E.act(room.st, 0, a)) changed(); };
  net = await Net(room.id, room.pid, m => {
    if (m.t !== 'p' && m.t !== 'a') return;
    if (m.from !== room.guest) { // 처음 온 손님, 또는 손님이 다른 브라우저로 다시 들어온 경우
      if (room.guest && Date.now() - peerAt < 12000) return net.send({ t: 'full', to: m.from });
      room.guest = m.from;
    }
    const first = !peerAt; peerAt = Date.now(); away('');
    const nm = String(m.name || '').slice(0, 10) || '상대'; if (nm !== room.gname) { room.gname = T.names[1] = nm; if (V && !running) bars(V); save(); }
    if (first) { S.play('join'); enter(); if (room.st) { push(); render(E.view(room.st, 0)); return; } room.st = E.deal(null, room.rule); return changed(); }
    if (m.t === 'a' && m.v === room.st.v && E.act(room.st, 1, m.a)) return changed();
    if (m.t === 'a' || m.v !== room.st.v) push(); else net.send({ t: 'p', to: room.guest });
  }, () => {});
  presence(() => T.names[1]);
}
async function guest(id, g) {
  const k = 'guest:' + id; store.set(k, g); let v = 0, want = null, got = false;
  T.names = ['상대', g.name];
  const ping = () => net.send(want ? { t: 'a', v: want.v, a: want.a, name: g.name } : { t: 'p', v, name: g.name });
  T.act = a => { want = { a, v }; ping(); };
  net = await Net(id, g.pid, m => {
    if (m.to !== g.pid) return;
    if (m.t === 'full') return startMsg('이미 두 사람이 치고 있는 방이에요. 다른 창에서 열어 뒀다면 그 창을 닫고 잠시 기다려 주세요.');
    peerAt = Date.now(); away('');
    if (m.t !== 's' || !m.s) return;
    if (!m.s.money) return away('방을 만든 분이 게임 화면을 새로 고쳐야 해요');
    if (!got) { got = true; S.play('join'); enter(); }
    T.names = m.names.map(n => String(n).slice(0, 10)); if (m.s.v === v) return;
    v = m.s.v; if (want && want.v !== v) want = null;
    render(m.s);
  }, up => { if (up) ping(); });
  presence(() => T.names[0], ping);
}
function presence(who, ping) {
  clearInterval(tick); let n = 0;
  tick = setInterval(() => {
    n++; if (ping && !document.hidden) ping();
    if (!$('#start').hidden) return;
    if (!net.up().length) away('연결이 끊겨 다시 잇는 중이에요'); else if (Date.now() - peerAt > 12000) away(who() + ' 님이 자리를 비웠어요. 돌아오면 이어집니다');
  }, 3000);
}

/* ---------- 첫 화면 ---------- */
const body = $('#startBody'), myName = () => (store.get('name') || '');
$('.fan').append(...[0, 8, 28, 40, 44].map((c, i) => { const m = Object.assign(new Image(), { src: src(c), alt: '' }); m.style.setProperty('--i', i); return m; }));
const field = () => { const l = el('label', '', '내 이름'), i = Object.assign(el('input'), { type: 'text', maxLength: 10, value: myName(), placeholder: '상대에게 보일 이름', autocomplete: 'nickname' }); l.append(i); l.val = () => { const n = i.value.trim(); store.set('name', n); return n; }; return l; };
// 판돈 고르기: 실제 돈이 아니라 게임 안에서만 쓰는 돈
function stakes() {
  const last = store.get('rule') || E.RULE, d = el('div', 'stakes');
  const pick = (text, k, list) => { const l = el('label', '', text), s = el('select'); s.append(...list.map(n => Object.assign(el('option', '', won(n)), { value: n, selected: n === last[k] }))); l.append(s); d.append(l); return s; };
  const a = pick('각자 판돈', 'stake', [5000, 10000, 30000, 50000, 100000]), b = pick('1점에', 'per', [50, 100, 200, 500, 1000]);
  d.val = () => { const r = { stake: +a.value, per: +b.value }; store.set('rule', r); return r; }; return d;
}
const startMsg = t => { body.replaceChildren(el('p', '', t)); };
const linkOf = id => location.href.split('#')[0] + '#' + id;
function waiting(room) {
  history.replaceState(null, '', '#' + room.id); // 새로 고쳐도 이 방으로 돌아온다
  const url = linkOf(room.id), msg = el('p', 'err', ''), copy = async () => { try { await navigator.clipboard.writeText(url); msg.textContent = '링크를 복사했어요. 카톡에 붙여 넣으세요.'; } catch { msg.textContent = '아래 링크를 길게 눌러 복사하세요.'; } };
  body.replaceChildren(el('p', '', room.gname ? room.gname + ' 님이 링크를 다시 열면 이어집니다.' : '이 링크를 보내세요. 상대가 열면 바로 패를 돌립니다.'),
    button('초대 링크 보내기', 'red', async () => { S.unlock(); if (navigator.share) { try { return await navigator.share({ title: '맞고 한 판 치자', url }); } catch (e) { if (e.name === 'AbortError') return; } } copy(); }),
    button('링크 복사', '', copy), msg, el('div', 'link', url), el('p', 'err', '링크를 보낸 뒤 이 화면으로 돌아와 주세요.'), button('처음으로', 'line', () => { net && net.close(); net = null; clearInterval(tick); peerAt = 0; home(); }));
  host(room);
}
function home() {
  history.replaceState(null, '', location.pathname + location.search);
  const f = field(), k = stakes(), last = store.get('last'), old = last && store.get('room:' + last);
  body.replaceChildren(f, k, button('둘이 칠 방 만들기', 'red', () => { S.unlock(); const room = { id: code(16), pid: code(12), name: f.val() || '방장', guest: null, st: null, rule: k.val() }; store.set('room:' + room.id, room); waiting(room); }));
  if (old && old.st) body.append(button(`${old.gname || '상대'} 님과 이어서 치기`, '', () => { S.unlock(); f.val(); waiting(old); }));
  body.append(button('연습 상대와 쳐 보기', 'line', () => { S.unlock(); f.val(); solo(k.val()); }), button('규칙 보기', 'line', () => rules()));
}
function join(id) {
  const mine = store.get('room:' + id); if (mine) return waitTap('내가 만든 방이에요.', '방 다시 열기', () => waiting(mine));
  const g = store.get('guest:' + id) || { pid: code(12) }, f = field();
  body.replaceChildren(el('p', '', '둘이 치는 맞고에 초대받았어요.'), f, button('들어가서 치기', 'red', () => { S.unlock(); g.name = f.val() || '손님'; startMsg('상대를 기다리고 있어요. 상대도 이 게임 화면을 켜 두어야 시작합니다.'); guest(id, g); }), button('규칙 보기', 'line', () => rules()));
}
const waitTap = (t, b, fn) => body.replaceChildren(el('p', '', t), button(b, 'red', () => { S.unlock(); fn(); }), button('처음으로', 'line', home));

/* ---------- 메뉴와 규칙 ---------- */
const opt = Object.assign({ on: true, voice: true }, store.get('sound')); S.on = opt.on; S.voice = opt.voice;
function sw(text, k) { const l = el('label', 'sw', text), i = Object.assign(el('input'), { type: 'checkbox', checked: S[k] }); i.onchange = () => { S[k] = i.checked; store.set('sound', { on: S.on, voice: S.voice }); S.unlock(); S.play('slap'); }; l.append(i); return l; }
$('#menuBtn').onclick = () => { if (running) return; open([sw('효과음과 진동', 'on'), sw('"고!", "뻑!" 말소리', 'voice'), button('규칙 보기', '', () => rules()), row(button('닫기', 'line', close)), row(button('처음 화면으로', 'line', () => location.reload()))], true, false); };
const RULES = [
  ['점수가 나는 법', ['광 3장 3점(비광이 끼면 2점), 4장 4점, 5장 15점', '고도리(2월 · 4월 · 8월의 새) 5점', '홍단, 청단, 초단 각 3점', '열끗 5장, 띠 5장, 피 10장부터 1점이고 한 장 늘 때마다 1점씩', '9월 국진은 열끗과 쌍피 중 유리한 쪽으로 자동 계산']],
  ['고와 스톱', ['7점이 되면 고나 스톱을 고릅니다', '고 한 번에 1점씩 더하고, 3고부터 2배, 4배, 8배', '고를 부른 뒤 점수가 더 나야 다시 고르거나 멈출 수 있습니다']],
  ['판돈', ['방을 만들 때 각자 판돈과 1점당 금액을 고릅니다', '이긴 점수만큼 돈이 오가고, 한쪽 돈이 다 떨어지면 거기서 끝납니다', '모자라면 남은 돈까지만 냅니다', '게임 안에서만 쓰는 돈입니다']],
  ['피를 한 장 뺏는 경우', ['쪽: 낸 패를 뒤집은 패로 바로 먹음', '따닥: 같은 월 네 장을 한 번에 먹음', '싹쓸이: 바닥을 모두 비움', '폭탄: 손의 세 장과 바닥 한 장을 한꺼번에', '상대가 싼 뻑을 먹음(자기가 싼 것은 자뻑, 두 장)', '손에 든 마지막 패로는 쪽, 따닥, 싹쓸이를 해도 뺏지 않습니다']],
  ['2배가 되는 경우', ['흔들기, 폭탄: 한 번마다 2배', '피박: 이긴 쪽이 피로 점수를 냈고 진 쪽 피가 7장 이하', '광박: 이긴 쪽이 광으로 점수를 냈고 진 쪽에 광이 없음', '멍따: 열끗 7장 이상', '고박: 고를 부른 사람이 짐', '나가리 다음 판']],
  ['그 밖에', ['처음에 같은 월 네 장을 들면 총통, 10점으로 바로 이김', '한 판에 세 번 싸면 10점으로 이김', '폭탄을 던진 뒤 두 번은 패를 내지 않고 뒤집기만 할 수 있습니다', '첫 판은 선을 무작위로 정하고, 다음부터 이긴 사람이 선', '보너스 피는 넣지 않았습니다']],
];
function rules() {
  const d = el('div', 'rules'); d.append(el('p', '', '집마다 다른 규칙은 아래처럼 정했어요.'));
  for (const [h, l] of RULES) { const u = el('ul'); u.append(...l.map(x => el('li', '', x))); d.append(el('h3', '', h), u); }
  const s = el('p'); s.append(el('small', '', '화투 그림: Spenĉjo, 위키미디어 공용, CC BY-SA 4.0. 붓글씨: 이스트씨독도체(OFL).')); d.append(s);
  open([d, row(button('닫기', 'red', close))], false, false);
}
measure();
const id = location.hash.slice(1); if (/^[a-z2-9]{16}$/.test(id)) join(id); else home();
addEventListener('hashchange', () => location.reload());
})();
