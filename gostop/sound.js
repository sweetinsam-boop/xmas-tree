/* 효과음: 녹음 파일 없이 즉석에서 만든다. 패 치는 소리, 가야금 줄, 장구, 징. */
(function () {
'use strict';
let ac, out, noise;
const S = window.Sound = { on: true, voice: true };
S.unlock = () => {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
};
const ok = () => S.on && ac && ac.state === 'running';
function env(t, peak, dur, attack = .001) {
  const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(out); return g;
}
function hiss(t, type, f, q, peak, dur, f2) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise;
  b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  s.connect(b).connect(env(t, peak, dur)); s.start(t, Math.random() * .5, dur + .02);
}
function tone(t, type, f, f2, peak, dur, attack) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + dur); o.connect(env(t, peak, dur, attack)); o.start(t); o.stop(t + dur + .02);
}
const strings = {};
function pluck(t, f, peak = .5) { // 카플러스-스트롱 방식의 뜯는 줄
  let b = strings[f];
  if (!b) {
    const sr = ac.sampleRate, n = Math.round(sr / f), len = sr * 1.4 | 0, d = new Float32Array(len);
    for (let i = 0; i < len; i++) d[i] = i < n ? Math.random() * 2 - 1 : .996 * .5 * (d[i - n] + d[i - n + 1]);
    b = strings[f] = ac.createBuffer(1, len, sr); b.copyToChannel(d, 0);
  }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = peak; s.connect(g).connect(out); s.start(t);
}
const P = { a: 220, c: 261.6, d: 293.7, e: 329.6, g: 392, A: 440, C: 523.3, D: 587.3, E: 659.3 };
const tune = (s, gap, v) => [...s].forEach((n, i) => P[n] && pluck(ac.currentTime + .01 + i * gap, P[n], v));
function slap(t, v) { // 담요 위에 패를 내리치는 "착"
  hiss(t, 'highpass', 3500, .7, .9 * v, .035); hiss(t, 'bandpass', 1500, 1.2, 1.1 * v, .07);
  tone(t, 'sine', 190, 55, 1 * v, .13); hiss(t + .012, 'bandpass', 700, .8, .5 * v, .1);
}
function drum(t, v = 1) { tone(t, 'sine', 150, 62, v, .32); hiss(t, 'lowpass', 900, .7, .5 * v, .06); tone(t, 'triangle', 420, 300, .35 * v, .09); }
function gong(t, v = .4) { [[1, 1], [1.52, .5], [2.03, .45], [2.74, .3], [3.6, .15]].forEach(([r, a]) => tone(t, 'sine', 128 * r, 124 * r, v * a, 2.6 / r + .5, .02)); }
const bank = {
  tick: t => hiss(t, 'bandpass', 3200, 3, .25, .025),
  lift: t => hiss(t, 'bandpass', 900, 1, .3, .12, 2600),
  flip: t => { hiss(t, 'bandpass', 1400, 1.5, .4, .09, 4200); hiss(t + .09, 'highpass', 4000, 1, .25, .03); },
  slap: t => slap(t, .8),
  hit: t => { slap(t, 1); hiss(t + .02, 'highpass', 5000, 1, .4, .05); },
  take: (t, n) => { for (let i = 0; i < Math.min(n, 5); i++) hiss(t + i * .055, 'bandpass', 2000 + i * 300, 1.5, .4, .05); },
  deal: t => { for (let i = 0; i < 10; i++) hiss(t + i * .06, 'bandpass', 1800 + (i % 2) * 700, 1.3, .35, .045); },
  steal: t => { tone(t, 'triangle', 700, 260, .3, .16); hiss(t + .1, 'bandpass', 2400, 1, .4, .05); },
  good: () => tune('eAD', .08, .5), bad: () => tune('gdc', .13, .5),
  ask: () => tune('dA', .14, .4),
  boom: t => { for (const d of [0, .07, .14]) slap(t + d, 1); drum(t + .16, 1); tone(t + .16, 'sine', 90, 30, 1, .6); },
  shake: t => { for (let i = 0; i < 7; i++) hiss(t + i * .07, 'bandpass', 2600, 2, .45, .05); },
  go: (t, n) => { drum(t); drum(t + .22, .7); drum(t + .33); tune('deA' + (n > 2 ? 'DE' : ''), .11, .45); },
  win: t => { gong(t); drum(t); tune('deAgADE', .12, .5); }, lose: t => { gong(t, .3); tune('Agedca', .17, .4); },
  join: () => tune('aeA', .1, .4), turn: () => tune('A', .1, .25),
};
S.play = (name, n) => { if (ok()) bank[name](ac.currentTime + .005, n); };
S.say = text => {
  if (!S.on || !S.voice || !window.speechSynthesis) return;
  const v = speechSynthesis.getVoices().find(v => /^ko/i.test(v.lang)); if (!v) return; // 한국어 음성이 없으면 말하지 않는다
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 1.15; u.pitch = 1.1;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
};
S.buzz = ms => { if (S.on && navigator.vibrate) navigator.vibrate(ms); };
// 파일 없이 만든 소리가 실제로 나는지 시험에서 재 보려고 연다
S.render = async name => {
  const live = [ac, out, noise], C = new OfflineAudioContext(1, 44100 * 2, 44100);
  ac = C; out = C.createGain(); out.connect(C.destination); noise = C.createBuffer(1, 44100, 44100);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const k in strings) delete strings[k];
  bank[name](.005, 3); const b = await C.startRendering();
  [ac, out, noise] = live; for (const k in strings) delete strings[k];
  return b.getChannelData(0).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
};
S.names = Object.keys(bank);
})();
