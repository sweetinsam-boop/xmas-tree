// 맞고 규칙 검사: node tests/test_gostop.js
const A = require('assert'), E = require('../gostop/engine.js');
const blank = o => ({ game: 1, turn: 0, phase: 'play', floor: [], deck: [], ppeokBy: {}, carry: 1, rule: E.RULE, money: [10000, 10000], over: false, pend: null, res: null,
  ready: [false, false], ev: [], evBase: 0, v: 1, ...o, p: [0, 1].map(i => ({ hand: [], cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0, ...(o.p || [])[i] })) });
const said = st => st.ev.filter(e => e.e === 'say').map(e => e.t);
const id = (m, i) => (m - 1) * 4 + i;

// 점수
const sc = a => E.score(a).total;
A.equal(sc([0, 8, 28]), 3); A.equal(sc([0, 8, 44]), 2); A.equal(sc([0, 8, 28, 40]), 4); A.equal(sc([0, 8, 28, 40, 44]), 15);
A.equal(sc([4, 12, 29]), 5); A.equal(sc([1, 5, 9]), 3); A.equal(sc([21, 33, 37]), 3); A.equal(sc([13, 17, 25]), 3);
A.equal(sc([1, 5, 13, 17, 46]), 1, '비띠는 족보 없이 장수만');
A.equal(sc([2, 3, 6, 7, 10, 11, 41, 47]), 1, '쌍피 두 장 포함 피 10');
A.equal(sc([2, 3, 6, 7, 10, 11, 41, 32]), 1, '국진은 쌍피로');

// 쪽
let s = blank({ p: [{ hand: [2, 20] }, { hand: [9, 10], cap: [6, 47] }], floor: [30], deck: [14, 3] });
A(E.act(s, 0, { t: 'play', card: 2 })); A.deepEqual(said(s), ['쪽']); A.deepEqual(s.p[0].cap.sort(), [2, 3, 6]); A.equal(s.turn, 1);
// 뻑, 자뻑, 남의 뻑
s = blank({ p: [{ hand: [2, 1] }, { hand: [9, 10], cap: [6, 7] }], floor: [0, 30], deck: [14, 15, 3] });
A(E.act(s, 0, { t: 'play', card: 2 })); A.deepEqual(said(s), ['뻑']); A.equal(s.p[0].cap.length, 0);
s.turn = 0; s.p[0].hand.push(20); A(E.act(s, 0, { t: 'play', card: 1 })); A(said(s).includes('자뻑')); A.equal(s.p[0].cap.length, 6);
s = blank({ p: [{ hand: [1, 20] }, { hand: [9], cap: [6, 7] }], floor: [0, 2, 3, 30], ppeokBy: { 1: 1 }, deck: [14] });
A(E.act(s, 0, { t: 'play', card: 1 })); A.equal(s.p[0].cap.length, 5);
// 따닥: 두 장 중 고른 뒤 같은 월이 뒤집힘
s = blank({ p: [{ hand: [2, 20] }, { hand: [9], cap: [6] }], floor: [0, 1, 30], deck: [3] });
A(E.act(s, 0, { t: 'play', card: 2 })); A.equal(s.phase, 'pick'); A(!E.act(s, 0, { t: 'pick', card: 30 })); A(E.act(s, 0, { t: 'pick', card: 0 }));
A.deepEqual(said(s), ['따닥']); A.equal(s.p[0].cap.length, 5);
// 싹쓸이, 마지막 장에는 피를 뺏지 않음
for (const [extra, n] of [[[20], 5], [[], 4]]) {
  s = blank({ p: [{ hand: [2, ...extra] }, { hand: [9], cap: [6] }], floor: [3, 15], deck: [14] });
  A(E.act(s, 0, { t: 'play', card: 2 })); A.deepEqual(said(s), ['싹쓸이']); A.equal(s.p[0].cap.length, n);
}
// 폭탄: 네 장 먹고 피 한 장, 두 번 뒤집기만 가능
s = blank({ p: [{ hand: [0, 1, 2, 20] }, { hand: [9, 10], cap: [6] }], floor: [3, 30], deck: [45, 15, 16] });
A(!E.act(s, 0, { t: 'play', card: 0, how: 'shake' })); A(E.act(s, 0, { t: 'play', card: 0, how: 'bomb' }));
A.equal(s.p[0].cap.length, 5); A.equal(s.p[0].bomb, 2); A.equal(s.p[0].shake, 1);
s.turn = 0; A(E.act(s, 0, { t: 'pass' })); A.equal(s.p[0].bomb, 1); A.equal(s.p[0].hand.length, 1);
// 흔들기
s = blank({ p: [{ hand: [0, 1, 2, 20] }, { hand: [9] }], floor: [30], deck: [15] });
A(E.act(s, 0, { t: 'play', card: 0, how: 'shake' })); A.equal(s.p[0].shake, 1);
// 차례가 아니거나 없는 패는 거부
A(!E.act(s, 0, { t: 'play', card: 1 })); A(!E.act(s, 1, { t: 'play', card: 1 })); A(!E.act(s, 1, null));
// 정산: 삼광 3 + 고도리 5 = 8, 3고 +3 x2, 흔들기 x2, 광박 x2, 고박 x2, 나가리 x2
s = blank({ carry: 2, p: [{ cap: [0, 8, 28, 4, 12, 29], go: 3, shake: 1 }, { go: 1, cap: [2] }] });
A.equal(E.settle(s, 0).points, 11 * 32);
// 피박: 7장 이하
const pi10 = [2, 3, 6, 7, 10, 11, 14, 15, 18, 19];
s = blank({ p: [{ cap: pi10 }, { cap: [22, 23, 26, 27, 41, 42] }] }); A.equal(E.settle(s, 0).points, 2, '7장은 피박');
s.p[1].cap.push(43); A.equal(E.settle(s, 0).points, 1, '8장은 면함');

// 봇끼리 많은 판: 48장이 항상 보존되고, 누구도 못 볼 것을 보지 않으며, 판이 끝난다
const seen = {}; let st = null, draws = 0, overs = 0; const N = 4000;
for (let g = 0; g < N; g++) {
  const was = st; st = E.deal(st);
  if (st.phase !== 'end') A.deepEqual(st.money, was && !was.over ? was.money : [10000, 10000]); if (was && was.over) A(st.carry === 1 || st.res);
  for (let k = 0; st.phase !== 'end'; k++) {
    A(k < 200);
    const p = st.turn, v = E.view(st, p), a = E.bot(v);
    A.equal(typeof v.p[1 - p].hand, 'number'); A.equal(typeof v.deck, 'number');
    // 봇의 수에 무작위를 섞어 드문 상황도 지나가게 한다
    if (a.t === 'play' && Math.random() < .5) { a.card = v.p[p].hand[Math.random() * v.p[p].hand.length | 0]; a.how = Math.random() < .5 ? E.special(v.p[p].hand, v.floor, a.card) : null; }
    if (a.t === 'stop' && Math.random() < .5) a.t = 'go';
    A(E.act(st, p, a), JSON.stringify(a));
    const all = [...st.p[0].hand, ...st.p[1].hand, ...st.p[0].cap, ...st.p[1].cap, ...st.floor, ...st.deck];
    A.equal(all.length, 48); A.equal(new Set(all).size, 48);
    for (let m = 1; m <= 12; m++) A(st.floor.filter(c => E.mon(c) === m).length < 4);
  }
  A.equal(st.money[0] + st.money[1], 20000); A(st.money.every(x => x >= 0)); A.equal(st.over, st.money.includes(0)); if (st.over) overs++;
  if (st.res.w >= 0) A(st.res.owed === st.res.points * 100 && (st.over ? st.res.pay <= st.res.owed : st.res.pay === st.res.owed));
  for (const e of st.ev) { const t = e.t || e.e; seen[t] = (seen[t] || 0) + 1; }
  if (st.res.w < 0) draws++; else A(st.res.points > 0);
  // 마지막까지 간 나가리는 더미와 손패가 모두 비어야 한다
  if (st.res.w < 0 && !st.ev.some(e => e.t === '총통')) A(st.p.every(P => !P.hand.length && !P.bomb) && !st.deck.length || st.ev.length === 2);
}
for (const t of ['쪽', '뻑', '자뻑', '따닥', '싹쓸이', '흔들기', 'bomb', '총통', 'go', 'stop']) A(seen[t], t + ' 상황이 한 번도 안 나옴');
A(overs > 0); console.log('규칙 통과. ' + N + '판, 나가리 ' + draws + ', 판돈 소진 ' + overs, seen);
