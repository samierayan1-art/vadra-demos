// Връзва филмите със скрола: по един в началото на страниците Соларни, STEM и Креативно инженерство
import { Film } from './film.js';
const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const soft = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const head = document.querySelector('header'), bar = () => root.style.setProperty('--hh', head.offsetHeight + 'px'); bar(); addEventListener('resize', bar);
const still = () => { root.classList.remove('anim'); window.ScrollTrigger?.refresh(); };

if (root.classList.contains('anim')) (await Film.supported()) ? document.querySelectorAll('[data-stage]').forEach(run) : still();
function run(stage) {
  const $ = (s, e = stage) => e.querySelector(s);
  const pin = $('.pin'), box = $('[data-film]'), steps = [...stage.querySelectorAll('[data-from]')], rp = $('[data-read=p]');
  const HERO = .11, T0 = .142;      // първите 11% от скрола: текстът излиза и всичко се разглобява
  const toT = p => p < HERO ? p / HERO * T0 : T0 + (p - HERO) / (1 - HERO) * (1 - T0), toP = t => t < T0 ? t / T0 * HERO : HERO + (t - T0) / (1 - T0) * (1 - HERO);
  let raf = 0, seen = true, t = -1, v = 0, past = 0, on = -2;
  const wake = () => { if (!raf && seen) raf = requestAnimationFrame(tick); }, film = new Film($('canvas', box), wake);
  const go = y => window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  steps.forEach((li, i) => { const h = $('h3', li), b = document.createElement('button'); b.type = 'button'; b.textContent = h.textContent; h.replaceChildren(b); const at = +li.dataset.at; b.onclick = () => go(stage.getBoundingClientRect().top + scrollY + toP(at) * (stage.offsetHeight - pin.offsetHeight)); });      // натискане води до готовата стъпка
  function tick(now) {
    raf = 0; const room = stage.offsetHeight - pin.offsetHeight; if (room <= 0) return;      // страницата е скрита
    const dt = clamp((now - past) / 1000, .001, .05); past = now;
    const goal = toT(clamp(-stage.getBoundingClientRect().top / room));
    if (t < 0) t = goal; else { const k = window.__lenis ? 34 : 18, e = Math.exp(-k * dt), d = t - goal, n = v + k * d; t = goal + (d + n * dt) * e; v = (v - k * n * dt) * e; if (Math.abs(t - goal) < 5e-5 && Math.abs(v) < 1e-3) { t = goal; v = 0; } }      // критично затихваща пружина; Lenis вече изглажда колелцето, затова там е по-твърда
    const h = soft(t, .004, .09); pin.style.setProperty('--h', h.toFixed(4)); pin.style.setProperty('--how', soft(t, .085, .125).toFixed(3)); pin.classList.toggle('gone', h > .999);
    box.style.setProperty('--f', (soft(t, .12, .20) * (stage.dataset.stage === 'solar' ? 1 - soft(t, .86, .94) : 1)).toFixed(3));      // докато се сглобява, левият край се стопява, за да не пречи на текста
    const i = t < .085 ? -1 : Math.max(0, steps.findLastIndex(s => t >= +s.dataset.from - .004)); if (i !== on) { on = i; steps.forEach((s, k) => { s.classList.toggle('on', k === Math.max(0, i)); k === i ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current'); }); }
    if (rp) { rp.firstElementChild.textContent = Math.round(clamp((t - .438) / .155) * 10); rp.classList.toggle('on', t > .40 && t < .635); }
    if (film.head) box.classList.toggle('live', !!film.draw(t * (film.head.n - 1)));
    if (t !== goal || v) wake();
  }
  addEventListener('scroll', wake, { passive: true }); new ResizeObserver(wake).observe(pin); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) past = performance.now(); wake(); }, { rootMargin: '10%' }).observe(stage);
  let asked = false; const load = () => { if (asked || !stage.offsetHeight) return; asked = true; film.load(`film/${stage.dataset.stage}${innerWidth < 861 ? '-m' : ''}.mp4`).catch(() => { if (!film.cache.size) still(); }); };      // тегли се само когато човек отвори страницата
  wake(); addEventListener('hashchange', () => setTimeout(() => { bar(); if (stage.offsetHeight) { t = -1; v = 0; load(); wake(); } else film.drop(); }));
  document.readyState === 'complete' ? load() : addEventListener('load', load, { once: true });
}
