/* 맞고(2인 고스톱) 규칙. 화면과 통신을 모르는 순수 계산만 둔다. */
(function (root) {
'use strict';
// 패 번호 0~47: 월 = (번호 / 4) + 1. k: 광 열 띠 피, n: 피 장수, s: 족보 묶음
const ROW = [
  ['광', '띠홍', '피', '피'], ['열새', '띠홍', '피', '피'], ['광', '띠홍', '피', '피'],
  ['열새', '띠초', '피', '피'], ['열', '띠초', '피', '피'], ['열', '띠청', '피', '피'],
  ['열', '띠초', '피', '피'], ['광', '열새', '피', '피'], ['열국', '띠청', '피', '피'],
  ['열', '띠청', '피', '피'], ['광', '쌍', '피', '피'], ['광비', '열', '띠', '쌍'],
];
const CARD = ROW.flatMap((r, m) => r.map((t, i) => ({
  id: m * 4 + i, m: m + 1, k: t === '쌍' ? '피' : t[0], n: t === '쌍' ? 2 : 1, s: t === '쌍' ? '' : t.slice(1),
})));
const KUKJIN = 32; // 9월 열끗: 열끗이나 쌍피 중 유리한 쪽으로 센다
const mon = c => CARD[c].m;
const WIN = 7, CHONGTONG = 10, THREE_PPEOK = 10;

function tally(cap, kukjinAsPi) {
  const g = { 광: [], 열: [], 띠: [] }; let pi = 0;
  for (const c of cap) {
    const d = CARD[c];
    if (d.k === '피') pi += d.n;
    else if (c === KUKJIN && kukjinAsPi) pi += 2;
    else g[d.k].push(d.s);
  }
  const has = (k, s) => g[k].filter(x => x === s).length >= 3, parts = [];
  const add = (name, v) => { if (v > 0) parts.push([name, v]); };
  const n = g.광.length;
  add(n === 5 ? '오광' : n === 4 ? '사광' : g.광.includes('비') ? '비삼광' : '삼광', n === 5 ? 15 : n === 4 ? 4 : n === 3 ? (g.광.includes('비') ? 2 : 3) : 0);
  add('고도리', has('열', '새') ? 5 : 0);
  add('열끗 ' + g.열.length + '장', g.열.length - 4);
  add('홍단', has('띠', '홍') ? 3 : 0); add('청단', has('띠', '청') ? 3 : 0); add('초단', has('띠', '초') ? 3 : 0);
  add('띠 ' + g.띠.length + '장', g.띠.length - 4);
  add('피 ' + pi + '장', pi - 9);
  return { total: parts.reduce((a, p) => a + p[1], 0), parts, pi, gwang: n, yeol: g.열.length };
}
function score(cap) {
  const a = tally(cap, false);
  if (!cap.includes(KUKJIN)) return a;
  const b = tally(cap, true);
  return b.total > a.total ? b : a;
}
// 이긴 사람의 최종 점수. 국진은 이긴 쪽에 가장 유리하게, 피박 판정에서는 진 쪽에 유리하게 센다.
function settle(st, w) {
  const W = st.p[w], L = st.p[1 - w], lp = tally(L.cap, true);
  const one = t => {
    const mult = [], lines = t.parts.slice();
    if (W.go) lines.push([W.go + '고', W.go]);
    if (W.go >= 3) mult.push([W.go + '고', 2 ** (W.go - 2)]);
    if (W.shake) mult.push(['흔들기·폭탄 ' + W.shake + '번', 2 ** W.shake]);
    if (t.pi >= 10 && lp.pi <= 7) mult.push(['피박', 2]);
    if (t.gwang >= 3 && !lp.gwang) mult.push(['광박', 2]);
    if (t.yeol >= 7) mult.push(['멍따', 2]);
    if (L.go) mult.push(['고박', 2]);
    if (st.carry > 1) mult.push(['지난 판 나가리', st.carry]);
    const base = t.total + W.go;
    return { base, lines, mult, points: mult.reduce((a, m) => a * m[1], base) };
  };
  const a = one(tally(W.cap, false));
  if (!W.cap.includes(KUKJIN)) return a;
  const b = one(tally(W.cap, true));
  return b.points > a.points ? b : a;
}

function rnd(n) { // 치우침 없는 0..n-1
  const a = new Uint32Array(1), lim = 2 ** 32 - 2 ** 32 % n;
  do root.crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
}
const count = (cs, m) => cs.filter(c => mon(c) === m).length;
// rule: {stake: 각자 시작 판돈, per: 1점에 얼마}. 판돈이 바닥난 뒤에는 둘 다 처음 판돈으로 돌아간다
const RULE = { stake: 10000, per: 100 };
function deal(prev, rule = prev ? prev.rule : RULE, rand = rnd) {
  const keep = prev && !prev.over;
  let d, floor;
  do {
    d = CARD.map(c => c.id);
    for (let i = 47; i; i--) { const j = rand(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    floor = d.slice(20, 28);
  } while (floor.some(c => count(floor, mon(c)) === 4)); // 바닥에 같은 월 4장이면 다시 돌린다
  const hand = a => a.sort((x, y) => x - y);
  const P = h => ({ hand: hand(h), cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0 });
  const st = {
    game: (prev ? prev.game : 0) + 1, turn: prev ? prev.first : rand(2), phase: 'play',
    p: [P(d.slice(0, 10)), P(d.slice(10, 20))], floor, deck: d.slice(28), ppeokBy: {},
    carry: keep ? prev.carry : 1, rule, money: keep ? prev.money : [rule.stake, rule.stake], over: false, pend: null, res: null, ready: [false, false],
    ev: [], evBase: prev ? prev.evBase + prev.ev.length : 0, v: (prev ? prev.v : 0) + 1,
  };
  say(st, { e: 'deal' });
  const four = [0, 1].map(i => st.p[i].hand.find(c => count(st.p[i].hand, mon(c)) === 4));
  if (four[0] !== undefined && four[1] !== undefined) draw(st);
  else for (const i of [0, 1]) if (four[i] !== undefined) {
    say(st, { e: 'reveal', p: i, cards: st.p[i].hand.filter(c => mon(c) === mon(four[i])), t: '총통' });
    finish(st, i, { base: CHONGTONG, lines: [['총통', CHONGTONG]], mult: st.carry > 1 ? [['지난 판 나가리', st.carry]] : [], points: CHONGTONG * st.carry });
  }
  return st;
}
const say = (st, e) => st.ev.push(e);
const drop = (a, c) => a.splice(a.indexOf(c), 1);
function finish(st, w, r) {
  const owed = r.points * st.rule.per, pay = Math.min(owed, st.money[1 - w]); // 가진 돈까지만 잃는다
  st.phase = 'end'; st.res = { w, ...r, owed, pay };
  st.money = st.money.map((x, i) => x + (i === w ? pay : -pay)); st.over = !st.money[1 - w];
  st.first = w; st.carry = 1;
  say(st, { e: 'end' });
}
function draw(st) {
  st.phase = 'end'; st.res = { w: -1 }; st.first = st.turn; st.carry *= 2; say(st, { e: 'end' });
}
function steal(st, p, n, why) {
  for (; n > 0; n--) {
    const from = st.p[1 - p].cap, pis = from.filter(c => CARD[c].k === '피').sort((a, b) => CARD[a].n - CARD[b].n);
    if (!pis.length) return;
    drop(from, pis[0]); st.p[p].cap.push(pis[0]); say(st, { e: 'steal', p, card: pis[0], why });
  }
}
function capture(st, p, cards) {
  for (const c of cards) { drop(st.floor, c); st.p[p].cap.push(c); }
  say(st, { e: 'cap', p, cards });
}
const last = P => !P.hand.length && !P.bomb;
const same = (st, c) => st.floor.filter(x => x !== c && mon(x) === mon(c));
// 두 장이 같은 값이면 고를 필요가 없다
const alike = (a, b) => CARD[a].k === CARD[b].k && CARD[a].n === CARD[b].n && CARD[a].s === CARD[b].s;
// 더미에 쌓인 3장을 먹을 때
function takeStack(st, p, cards) {
  const m = mon(cards[0]), by = st.ppeokBy[m];
  capture(st, p, cards);
  if (by === undefined) return;
  delete st.ppeokBy[m];
  if (by === p) say(st, { e: 'say', p, t: '자뻑' });
  steal(st, p, by === p ? 2 : 1, '뻑');
}

// 한 차례: 손패 내기 -> (고르기) -> 더미 뒤집기 -> (고르기) -> 정산
function afterPlay(st) { // pend: {c: 낸 패, take: 먹기로 한 바닥패, bomb}
  const p = st.turn, q = st.pend, P = st.p[p], d = st.deck.pop();
  st.floor.push(d); say(st, { e: 'flip', p, card: d });
  const c = q.c, hit = c !== null && mon(d) === mon(c) && !q.done;
  if (hit) {
    const all = [c, d, ...same(st, c).filter(x => x !== d)];
    if (all.length === 2) { say(st, { e: 'say', p, t: '쪽' }); capture(st, p, all); if (!last(P)) steal(st, p, 1, '쪽'); }
    else if (all.length === 3) {
      st.ppeokBy[mon(c)] = p; P.ppeok++; say(st, { e: 'say', p, t: '뻑' });
      if (P.ppeok === 3) return finish(st, p, { base: THREE_PPEOK, lines: [['세 번 뻑', THREE_PPEOK]], mult: st.carry > 1 ? [['지난 판 나가리', st.carry]] : [], points: THREE_PPEOK * st.carry });
    } else { say(st, { e: 'say', p, t: '따닥' }); capture(st, p, all); if (!last(P)) steal(st, p, 1, '따닥'); }
    return endTurn(st);
  }
  if (q.take) capture(st, p, [c, q.take]);
  const f = same(st, d);
  if (f.length === 2 && !alike(f[0], f[1])) { st.phase = 'pick'; st.pend = { flip: d, from: f }; return; }
  if (f.length === 3) takeStack(st, p, [d, ...f]);
  else if (f.length) capture(st, p, [d, f[0]]);
  endTurn(st);
}
function endTurn(st) {
  const p = st.turn, P = st.p[p];
  st.pend = null;
  if (!st.floor.length) { say(st, { e: 'say', p, t: '싹쓸이' }); if (!last(P)) steal(st, p, 1, '싹쓸이'); }
  const s = score(P.cap).total;
  if (s >= WIN && s > P.goAt) {
    if (last(P)) return finish(st, p, settle(st, p));
    st.phase = 'gostop'; return;
  }
  pass(st);
}
function pass(st) {
  st.phase = 'play';
  if (last(st.p[0]) && last(st.p[1])) return draw(st);
  st.turn = 1 - st.turn;
}
// 손패로 할 수 있는 특별한 수: 'bomb' | 'shake' | null
function special(hand, floor, c) {
  if (count(hand, mon(c)) !== 3) return null;
  const f = count(floor, mon(c));
  return f === 1 ? 'bomb' : f === 0 ? 'shake' : null;
}
// 두 사람의 행동. 규칙에 어긋나면 상태를 건드리지 않고 false.
function act(st, p, a) {
  if (!a || typeof a !== 'object') return false;
  if (a.t === 'next') {
    if (st.phase !== 'end' || st.ready[p]) return false;
    st.ready[p] = true; st.v++; return true;
  }
  if (p !== st.turn) return false;
  const P = st.p[p];
  if (a.t === 'play' && st.phase === 'play') {
    const c = a.card;
    if (!P.hand.includes(c)) return false;
    const sp = special(P.hand, st.floor, c);
    if (a.how && a.how !== sp) return false;
    const f = same(st, c);
    if (a.how === 'bomb') {
      const three = P.hand.filter(x => mon(x) === mon(c));
      for (const x of three) { drop(P.hand, x); st.floor.push(x); }
      P.bomb += 2; P.shake++;
      say(st, { e: 'bomb', p, cards: three }); capture(st, p, [...three, ...f]); steal(st, p, 1, '폭탄');
      st.pend = { c, done: true };
      afterPlay(st);
    } else {
      if (a.how === 'shake') { P.shake++; say(st, { e: 'reveal', p, cards: P.hand.filter(x => mon(x) === mon(c)), t: '흔들기' }); }
      drop(P.hand, c); st.floor.push(c); say(st, { e: 'play', p, card: c });
      st.pend = { c };
      if (f.length === 3) { takeStack(st, p, [c, ...f]); st.pend.done = true; afterPlay(st); }
      else if (f.length === 2 && !alike(f[0], f[1])) { st.phase = 'pick'; st.pend.from = f; }
      else { if (f.length) st.pend.take = f[0]; afterPlay(st); }
    }
  } else if (a.t === 'pass' && st.phase === 'play' && P.bomb) { // 폭탄 뒤에는 손패 없이 뒤집기만
    P.bomb--; say(st, { e: 'pass', p }); st.pend = { c: null }; afterPlay(st);
  } else if (a.t === 'pick' && st.phase === 'pick' && st.pend.from.includes(a.card)) {
    st.phase = 'play';
    if (st.pend.flip !== undefined) { capture(st, p, [st.pend.flip, a.card]); endTurn(st); }
    else { st.pend.take = a.card; afterPlay(st); }
  } else if (a.t === 'go' && st.phase === 'gostop') {
    P.go++; P.goAt = score(P.cap).total; say(st, { e: 'go', p, n: P.go }); pass(st);
  } else if (a.t === 'stop' && st.phase === 'gostop') {
    say(st, { e: 'stop', p }); finish(st, p, settle(st, p));
  } else return false;
  st.v++; return true;
}
// p가 봐도 되는 것만 담는다: 상대 손패와 더미는 장수만
function view(st, p) {
  const P = (i) => ({ ...st.p[i], hand: i === p ? st.p[i].hand : st.p[i].hand.length });
  return { ...st, me: p, p: [P(0), P(1)], deck: st.deck.length };
}
// 연습 상대: 지금 보이는 것만으로 가장 값나가는 짝을 고른다
function bot(vw) {
  const me = vw.p[vw.me], val = c => ({ 광: 5, 열: 3, 띠: 3, 피: CARD[c].n * 1.5 })[CARD[c].k];
  if (vw.phase === 'end') return { t: 'next' };
  if (vw.phase === 'gostop') return { t: vw.p[1 - vw.me].hand > 4 && score(vw.p[1 - vw.me].cap).total < 4 ? 'go' : 'stop' };
  if (vw.phase === 'pick') return { t: 'pick', card: vw.pend.from.slice().sort((a, b) => val(b) - val(a))[0] };
  let best = null;
  for (const c of me.hand) {
    const f = vw.floor.filter(x => mon(x) === mon(c)), how = special(me.hand, vw.floor, c);
    const v = how ? 20 : f.length === 3 ? 15 : f.length ? val(c) + Math.max(...f.map(val)) : -val(c);
    if (!best || v > best.v) best = { v, a: { t: 'play', card: c, ...(how && { how }) } };
  }
  return best ? best.a : { t: 'pass' };
}
const api = { RULE, CARD, KUKJIN, mon, tally, score, settle, deal, act, view, special, bot };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
