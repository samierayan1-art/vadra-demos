// Връзката към film-worker.js: основната нишка казва само докъде е стигнал скролът, всичко останало става отделно.
export class Film {
  constructor(canvas, live, fail) {
    this.w = new Worker(new URL('film-worker.js', import.meta.url)); const off = canvas.transferControlToOffscreen();
    this.w.onmessage = e => (e.data === 'live' ? live : fail)(); this.w.onerror = fail; this.w.postMessage({ canvas: off }, [off]);
  }
  static async supported() { return 'VideoDecoder' in window && 'transferControlToOffscreen' in HTMLCanvasElement.prototype && (await VideoDecoder.isConfigSupported({ codec: 'avc1.640028' }).catch(() => ({}))).supported === true; }
  load(url, lite) { const abs = u => u && new URL(u, document.baseURI).href; this.w.postMessage({ load: abs(url), lite: abs(lite) }); }
  seek(t) { this.w.postMessage({ t }); }
  drop() { this.w.postMessage({ drop: 1 }); }
}
