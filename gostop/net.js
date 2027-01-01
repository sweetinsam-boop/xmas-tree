/* 두 폰 연결: 공개 MQTT 중계 서버로 암호문만 주고받는다. 열쇠는 초대 링크의 # 뒤에만 있어 중계 서버는 내용을 볼 수 없다.
   공개 서버는 언제든 멈출 수 있어 여러 곳에 동시에 붙고, 같은 쪽지가 겹쳐 오면 한 번만 처리한다. */
(function () {
'use strict';
const BROKERS = window.BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const te = new TextEncoder(), td = new TextDecoder();
const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(head, body) { // MQTT 3.1.1, QoS 0
  const len = []; let n = body.length;
  do { let d = n % 128; n = n >> 7; len.push(n ? d | 128 : d); } while (n);
  const out = new Uint8Array(1 + len.length + body.length);
  out[0] = head; out.set(len, 1); out.set(body, 1 + len.length); return out;
}
const sha = s => crypto.subtle.digest('SHA-256', te.encode(s));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

window.Net = async function (secret, me, onMsg, onLink) {
  const topic = 'dul-matgo/' + hex(await sha('topic:' + secret)).slice(0, 32);
  const key = await crypto.subtle.importKey('raw', await sha('key:' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const seen = new Set(), links = []; let closed = false;
  const online = () => links.some(l => l.up);
  async function receive(data) {
    try {
      const m = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12))));
      if (m.from === me || seen.has(m.id)) return;
      seen.add(m.id); if (seen.size > 500) seen.delete(seen.values().next().value);
      onMsg(m);
    } catch { /* 열쇠가 다른 쪽지는 버린다 */ }
  }
  function connect(l) {
    if (closed) return;
    let buf = new Uint8Array(0), ws;
    try { ws = l.ws = new WebSocket(l.url, 'mqtt'); } catch { return; }
    ws.binaryType = 'arraybuffer';
    const kill = setTimeout(() => ws.close(), 10000);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('dm' + hex(crypto.getRandomValues(new Uint8Array(8))))]));
    ws.onmessage = e => {
      const add = new Uint8Array(e.data), j = new Uint8Array(buf.length + add.length);
      j.set(buf); j.set(add, buf.length); buf = j;
      for (;;) {
        let n = 0, i = 1, sh = 0, b;
        do { if (i >= buf.length) return; b = buf[i++]; n |= (b & 127) << sh; sh += 7; } while (b & 128);
        if (buf.length < i + n) return;
        const type = buf[0] >> 4, body = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (type === 2) { if (body[1]) return ws.close(); ws.send(packet(0x82, [0, 1, ...str(topic), 0])); }
        else if (type === 9) { clearTimeout(kill); l.up = true; l.wait = 1000; onLink(true); }
        else if (type === 3) receive(body.slice(2 + (body[0] << 8 | body[1])));
      }
    };
    ws.onclose = () => {
      clearTimeout(kill); if (l.ws !== ws) return;
      l.up = false; l.ws = null; onLink(online());
      l.timer = setTimeout(() => connect(l), l.wait); l.wait = Math.min(l.wait * 2, 30000);
    };
  }
  for (const url of BROKERS) { const l = { url, wait: 1000, up: false }; links.push(l); connect(l); }
  const beat = setInterval(() => { for (const l of links) if (l.up) l.ws.send(packet(0xc0, [])); }, 30000);
  // 다른 앱에 다녀오면 소켓이 조용히 죽어 있을 수 있어 새로 붙는다
  const wake = () => { if (document.hidden) return; for (const l of links) { clearTimeout(l.timer); const old = l.ws; l.ws = null; l.up = false; l.wait = 1000; if (old) old.close(); connect(l); } };
  let hid = 0;
  const vis = () => { if (document.hidden) hid = Date.now(); else if (Date.now() - hid > 5000) wake(); };
  document.addEventListener('visibilitychange', vis); window.addEventListener('online', wake);
  return {
    async send(m) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = te.encode(JSON.stringify({ ...m, from: me, id: hex(crypto.getRandomValues(new Uint8Array(8))) }));
      const enc = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body));
      const pk = packet(0x30, [...str(topic), ...iv, ...enc]);
      for (const l of links) if (l.up && l.ws.readyState === 1) l.ws.send(pk);
    },
    close() {
      closed = true; clearInterval(beat); document.removeEventListener('visibilitychange', vis); window.removeEventListener('online', wake);
      for (const l of links) { clearTimeout(l.timer); const w = l.ws; l.ws = null; if (w) w.close(); }
    },
    up: () => links.filter(l => l.up).map(l => l.url),
  };
};
})();
