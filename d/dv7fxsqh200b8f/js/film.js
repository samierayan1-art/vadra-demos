// Филм, който се върти със скрола. Тегли film.mp4 (виж film_pack.py), разкодира само нужните кадри с WebCodecs и рисува на <canvas>.
export class Film {
  constructor(canvas, wake) {
    this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.wake = wake;
    this.buf = null; this.head = null; this.off = []; this.got = 0; this.cache = new Map(); this.busy = false; this.pos = 0; this.dir = 1; this.last = -1; this.fails = 0;
  }
  static async supported() { return 'VideoDecoder' in window && (await VideoDecoder.isConfigSupported({ codec: 'avc1.640028' }).catch(() => ({}))).supported === true; }

  async load(url) {
    const r = await fetch(url); if (!r.ok || !r.body) throw Error('film ' + r.status);
    const parts = r.body.getReader(); let buf = new Uint8Array(Number(r.headers.get('content-length')) || 1 << 20);
    for (;;) {
      const { done, value } = await parts.read(); if (done) break;
      if (this.got + value.length > buf.length) { const b = new Uint8Array((this.got + value.length) * 2); b.set(buf.subarray(0, this.got)); buf = b; }
      buf.set(value, this.got); this.got += value.length; this.buf = buf;
      if (!this.head && this.got > 4) this.open();
      if (this.head) this.pump();
    }
  }
  open() {      // чете началото на mp4: размер, кодек и къде е всеки кадър
    const d = new DataView(this.buf.buffer), name = o => String.fromCharCode(...this.buf.subarray(o + 4, o + 8)), u = o => d.getUint32(o);
    const find = (a, b, path) => { for (let o = a; o + 8 <= b; o += u(o) || b) if (name(o) === path[0]) return path[1] ? find(o + 8, o + u(o), path.slice(1)) : o; return -1; };
    let m = 0; while (m + 8 <= this.got && name(m) !== 'moov') m += u(m); if (m + 8 > this.got || m + u(m) > this.got) return;      // moov още не е дошъл целият
    const st = find(m + 8, m + u(m), ['trak', 'mdia', 'minf', 'stbl']), box = n => find(st + 8, st + u(st), [n]);
    const sz = box('stsz'), co = box('stco'), sc = box('stsc'), v = box('stsd') + 16, w = d.getUint16(v + 32), h = d.getUint16(v + 34), av = find(v + 86, v + u(v), ['avcC']), desc = this.buf.slice(av + 8, av + u(av));
    const n = u(sz + 16), len = Array.from({ length: n }, (_, i) => u(sz + 20 + i * 4)), runs = Array.from({ length: u(sc + 12) }, (_, i) => [u(sc + 16 + i * 12) - 1, u(sc + 20 + i * 12)]);
    for (let c = 0, i = 0, r = 0; c < u(co + 12); c++) { if (runs[r + 1]?.[0] === c) r++; for (let o = u(co + 16 + c * 4), k = 0; k < runs[r][1]; k++, i++) { this.off[i] = o; o += len[i]; } }
    this.head = { n, w, h, len, gop: 8 }; this.cv.width = w; this.cv.height = h;
    this.cfg = { codec: 'avc1.' + [...desc.subarray(1, 4)].map(x => x.toString(16).padStart(2, '0')).join(''), codedWidth: w, codedHeight: h, description: desc, optimizeForLatency: true };
  }
  here(i) { return this.off[i] + this.head.len[i] <= this.got; }

  decoder() {
    if (this.dec?.state === 'configured') return this.dec;
    this.dec = new VideoDecoder({
      output: f => { const i = Math.round(f.timestamp / 1000); createImageBitmap(f).then(b => { this.cache.get(i)?.close(); this.cache.set(i, b); this.trim(); this.wake(); }, () => {}).finally(() => f.close()); },
      error: () => { this.dec = null; this.fails++; },
    });
    this.dec.configure(this.cfg); return this.dec;
  }
  trim() {      // пази най-близките 40 кадъра
    while (this.cache.size > 40) { let far = -1, d = -1; for (const i of this.cache.keys()) { const e = Math.abs(i - this.pos); if (e > d) { d = e; far = i; } } this.cache.get(far).close(); this.cache.delete(far); }
  }
  async pump() {      // една група от 8 кадъра наведнъж: първо тази под скрола, после следващата по посоката, после другата
    if (this.busy || !this.head || this.fails > 3) return;
    const { gop, n, len } = this.head, g = Math.floor(this.pos / gop);
    for (const k of [g, g + this.dir, g - this.dir, g + 2 * this.dir]) {
      const a = k * gop, b = Math.min(n, a + gop); if (k < 0 || a >= n || !this.here(b - 1)) continue;
      let miss = false; for (let i = a; i < b; i++) if (!this.cache.has(i)) { miss = true; break; }
      if (!miss) continue;
      this.busy = true;
      try {
        const d = this.decoder();
        for (let i = a; i < b; i++) d.decode(new EncodedVideoChunk({ type: i % gop ? 'delta' : 'key', timestamp: i * 1000, data: this.buf.subarray(this.off[i], this.off[i] + len[i]) }));
        await d.flush(); await new Promise(r => setTimeout(r));
      } catch { this.dec = null; this.fails++; }
      this.busy = false; this.wake(); return;
    }
  }
  draw(pos) {
    if (!this.head) return false;
    pos = Math.max(0, Math.min(this.head.n - 1, Math.round(pos))); if (pos !== this.pos) this.dir = pos > this.pos ? 1 : -1; this.pos = pos; this.pump();
    let a = -1, best = 1e9; for (const i of this.cache.keys()) { const d = Math.abs(i - pos); if (d < best) { best = d; a = i; } }      // ако точният кадър още не е готов, най-близкият
    if (a < 0) return false;
    if (a !== this.last) { this.last = a; this.g.drawImage(this.cache.get(a), 0, 0); }
    return true;
  }
}
