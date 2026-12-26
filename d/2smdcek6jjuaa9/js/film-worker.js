// Върти филма извън основната нишка, за да не може разкодирането да накъса скрола. Тегли mp4 (виж film_pack.py),
// разкодира само нужните кадри с WebCodecs и рисува на <canvas>. Колкото по-бърз е скролът, толкова повече кадри прескача.
const GOP = 8;
// Софтуерният декодер отговаря веднага и позволява да се скача напред-назад; хардуерният е направен за гледане и бави всеки скок.
let soft = false; const ready = VideoDecoder.isConfigSupported({ codec: 'avc1.640028', hardwareAcceleration: 'prefer-software' }).then(r => { soft = r.supported; }, () => {});
let g, cv, films = [], pos = 0, v = 0, dir = 1, lastMsg = 0, tick = 16.7, rest = 0, shown = null, live = false, liteUrl = null, epoch = 0;

class Track {      // един mp4: q = през колко кадъра от пълния филм е записан
  constructor(q) { this.q = q; this.got = 0; this.off = []; this.pics = new Map(); this.wait = new Map(); this.cost = 0; this.seen = 0; this.lastOut = 0; this.fails = 0; }
  async load(url) {
    const mine = epoch; await ready; const r = await fetch(url); if (!r.ok || !r.body) throw Error('film ' + r.status);
    const parts = r.body.getReader(); let buf = new Uint8Array(Number(r.headers.get('content-length')) || 1 << 20);
    for (;;) {
      const { done, value } = await parts.read(); if (done) break;
      if (this.got + value.length > buf.length) { const b = new Uint8Array((this.got + value.length) * 2); b.set(buf.subarray(0, this.got)); buf = b; }
      buf.set(value, this.got); this.got += value.length; this.buf = buf;
      if (!this.n && this.got > 4) this.open();
      if (this.n && mine === epoch) pump();
    }
  }
  open() {      // чете началото на mp4: размер, кодек, къде е всеки кадър и кога се показва
    const d = new DataView(this.buf.buffer), name = o => String.fromCharCode(...this.buf.subarray(o + 4, o + 8)), u = o => d.getUint32(o);
    const find = (a, b, path) => { for (let o = a; o + 8 <= b; o += u(o) || b) if (name(o) === path[0]) return path[1] ? find(o + 8, o + u(o), path.slice(1)) : o; return -1; };
    let m = 0; while (m + 8 <= this.got && name(m) !== 'moov') m += u(m); if (m + 8 > this.got || m + u(m) > this.got) return;      // moov още не е дошъл целият
    const st = find(m + 8, m + u(m), ['trak', 'mdia', 'minf', 'stbl']), box = n => find(st + 8, st + u(st), [n]);
    const sz = box('stsz'), co = box('stco'), sc = box('stsc'), ct = box('ctts'), v = box('stsd') + 16, av = find(v + 86, v + u(v), ['avcC']), desc = this.buf.slice(av + 8, av + u(av));
    const n = u(sz + 16), runs = Array.from({ length: u(sc + 12) }, (_, i) => [u(sc + 16 + i * 12) - 1, u(sc + 20 + i * 12)]);
    this.len = Array.from({ length: n }, (_, i) => u(sz + 20 + i * 4));
    for (let c = 0, i = 0, r = 0; c < u(co + 12); c++) { if (runs[r + 1]?.[0] === c) r++; for (let o = u(co + 16 + c * 4), k = 0; k < runs[r][1]; k++, i++) { this.off[i] = o; o += this.len[i]; } }
    // кадрите в група са записани в реда на разкодиране; at[i] = на кое място в групата се показва i-тият записан кадър
    const late = []; if (ct > 0) for (let k = 0; k < u(ct + 12); k++) for (let j = 0; j < u(ct + 16 + k * 8); j++) late.push(u(ct + 20 + k * 8)); const st2 = u(box('stts') + 20);
    this.at = []; for (let a = 0; a < n; a += GOP) { const r = Array.from({ length: Math.min(GOP, n - a) }, (_, k) => k), t = r.map(k => k * st2 + (late[a + k] || 0)); r.slice().sort((x, y) => t[x] - t[y]).forEach((k, i) => { this.at[a + k] = i; }); }
    this.w = d.getUint16(v + 32); this.h = d.getUint16(v + 34); this.n = n;
    this.cfg = { codec: 'avc1.' + [...desc.subarray(1, 4)].map(x => x.toString(16).padStart(2, '0')).join(''), codedWidth: this.w, codedHeight: this.h, description: desc };
    if (this.q === 1 || !cv.width) { cv.width = this.w; cv.height = this.h; }
  }
  // кои записани кадри трябват от група k при дадена стъпка: 8 = само ключовият, 4 = още един, 2 = всички, на които други стъпват, 1 = цялата група
  picks(k, step) {
    const a = k * GOP, b = Math.min(this.n, a + GOP), all = []; for (let i = a; i < b; i++) all.push(i);
    if (step === 8) return [a]; if (step === 4) return this.at[a + 1] === 4 ? [a, a + 1] : [a];
    if (step === 2) return all.filter(i => { let o = this.off[i], t; while (((t = this.buf[o + 4] & 31), t !== 1 && t !== 5)) o += 4 + ((this.buf[o] << 24 | this.buf[o + 1] << 16 | this.buf[o + 2] << 8 | this.buf[o + 3]) >>> 0); return this.buf[o + 4] >> 5 & 3; });
    return all;
  }
  here(k) { const e = Math.min(this.n, (k + 1) * GOP) - 1; return this.off[e] + this.len[e] <= this.got; }
  decoder() {
    if (this.dec?.state === 'configured') return this.dec;
    const mine = epoch, dec = this.dec = new VideoDecoder({
      output: f => {
        const i = Math.round(f.timestamp / 1000), t0 = this.wait.get(i), put = p => {
          if (mine !== epoch || dec !== this.dec) return p.close();
          const now = performance.now(); if (t0) { const c = now - Math.max(t0, this.lastOut); this.cost += (Math.min(c, 80) - this.cost) * .12; this.seen++; } this.lastOut = now;
          this.wait.delete(i); this.pics.get(i)?.close(); this.pics.set(i, p); this.trim(); paint(); pump();
        };
        if (Math.abs(v) / this.q > 3) { put(f); this.thin(4); }      // при бърз скрол кадърът се рисува направо, без копие
        else createImageBitmap(f).then(p => { put(p); this.thin(0); }, () => this.wait.delete(i)).finally(() => f.close());
      },
      error: () => { if (this.dec === dec) this.dec = null; this.wait.clear(); if (++this.fails > 3) postMessage('fail'); },
    });
    dec.configure(soft ? { ...this.cfg, hardwareAcceleration: 'prefer-software' } : this.cfg); return dec;
  }
  ask(k, step) {      // пуска група за разкодиране, ако нещо от нея липсва
    const need = this.picks(k, step); if (need.every(i => { const j = k * GOP + this.at[i]; return this.pics.has(j) || this.wait.has(j); })) return false;
    const d = this.decoder(), now = performance.now();
    for (const i of need) { const j = k * GOP + this.at[i]; this.wait.set(j, now); d.decode(new EncodedVideoChunk({ type: i % GOP ? 'delta' : 'key', timestamp: j * 1000, data: this.buf.subarray(this.off[i], this.off[i] + this.len[i]) })); }
    d.flush().catch(() => {}); return true;
  }
  trim() { const c = pos / this.q + dir * 6; while (this.pics.size > 40) { let far, d = -1; for (const i of this.pics.keys()) { const e = Math.abs(i - c); if (e > d) { d = e; far = i; } } this.pics.get(far).close(); this.pics.delete(far); } }
  thin(max) {      // декодерът има малко собствени кадри: държим най-много толкова, най-близките
    const c = pos / this.q, own = [...this.pics].filter(([, p]) => p !== shown && p instanceof VideoFrame).sort((a, b) => Math.abs(b[0] - c) - Math.abs(a[0] - c));
    for (const [i, p] of own.slice(0, Math.max(0, own.length - max))) { p.close(); this.pics.delete(i); }
  }
  near(p) { let a = -1, best = 1e9; for (const i of this.pics.keys()) { const d = Math.abs(i * this.q - p); if (d < best) { best = d; a = i; } } return [a, best]; }
  cut() { this.wait.clear(); try { this.dec?.close(); } catch {} this.dec = null; }      // заявеното е вече излишно: скролът избяга напред
  drop() { for (const p of this.pics.values()) p.close(); this.pics.clear(); this.cut(); }
}

function pump() {
  const full = films[0]; if (!full?.n || full.fails > 3) return;
  const fast = Math.abs(v), slow = full.seen > 24 && full.cost > 7;      // slow = устройството не смогва с големите кадри
  if (slow && liteUrl) { const t = films[1] = new Track(2); t.load(liteUrl).catch(() => { films.length = 1; }); liteUrl = null; }
  const T = slow && fast > 1.2 && films[1]?.n ? films[1] : full, sp = fast / T.q, p = pos / T.q, s = dir, last = Math.ceil(T.n / GOP) - 1;
  let step = sp >= 7 ? 8 : sp >= 3.5 ? 4 : sp >= 1.8 ? 2 : 1;      // при стъпка 4 никой не вижда кадрите между тях
  while (step < 8 && sp * { 1: 1, 2: .62, 4: .25 }[step] * T.cost > tick * .7) step *= 2;      // устройството не смогва: още по-едра стъпка
  if (step > 2 && T.wait.size > 4) T.cut();
  const ahead = sp * Math.min(5, (T.wait.size + 2) * T.cost / tick + 1), room = step > 2 ? 2 : 12;      // къса опашка: дългата кара картината да изостава от скрола
  if (T.wait.size >= room) return;
  if (step === 8) { const k = Math.min(last, Math.max(0, Math.round((p + s * ahead) / GOP))); if (T.here(k)) T.ask(k, 8); return; }
  const a = Math.floor(p / GOP), b = Math.floor(Math.max(0, p + s * (ahead + (step === 1 ? GOP : 4))) / GOP), near = Math.abs(b - a);
  for (let j = 0; j <= Math.min(3, near); j++) { const c = a + s * j; if (c >= 0 && c <= last && T.here(c) && T.ask(c, step) && T.wait.size >= room) return; }
  if (step === 1 && a - s >= 0 && a - s <= last && T.here(a - s)) T.ask(a - s, 1);
}
function paint() {
  let T = films[0], [i, d] = T?.n ? T.near(pos) : [-1, 1e9];
  if (films[1]?.n) { const [j, e] = films[1].near(pos); if (j >= 0 && e + 1 < d) { T = films[1]; i = j; } }      // малкият кадър само когато големият изостава
  if (i < 0) return; const p = T.pics.get(i); if (p === shown) return;
  shown = p; g.drawImage(p, 0, 0, cv.width, cv.height); if (!live) { live = true; postMessage('live'); }
}
onmessage = ({ data: m }) => {
  if (m.canvas) { cv = m.canvas; g = cv.getContext('2d', { alpha: false }); return; }
  if (m.load) { liteUrl = m.lite; const t = films[0] = new Track(1); t.load(m.load).then(() => t.n || postMessage('fail'), () => t.pics.size || postMessage('fail')); return; }
  if (m.drop) { epoch++; films.forEach(f => f.drop()); shown = null; v = 0; lastMsg = 0; return; }
  const n = films[0]?.n; if (!n) return void (pos = 0);
  const now = performance.now(), dt = now - lastMsg, to = m.t * (n - 1), fresh = dt > 200; lastMsg = now;
  if (!fresh) { tick += (Math.min(50, Math.max(4, dt)) - tick) * .1; const d = to - pos; v += (d - v) * .45; if (Math.abs(d) > .02) dir = d > 0 ? 1 : -1; } else v = 0;
  pos = to; paint(); pump(); clearTimeout(rest); rest = setTimeout(() => { v = 0; pump(); paint(); }, 70);      // спря: показва точния кадър в пълно качество
};
