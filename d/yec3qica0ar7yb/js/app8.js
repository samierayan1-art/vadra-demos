/* USSX demo: robot builder (SVG) + smooth scroll (Lenis + GSAP ScrollTrigger) */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 3D соларна къща ---------------- */
  function robotBuilder(root) {
    const svg = root.querySelector('svg');
    const msg = root.querySelector('.rb-msg');
    const parts = [...svg.querySelectorAll('.part')];
    const done = new Set();
    const pt = svg.createSVGPoint();
    const toSvg = (e) => { pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
    parts.forEach(p => {
      const start = { x: +p.dataset.sx, y: +p.dataset.sy };
      p.dataset.x = start.x; p.dataset.y = start.y;
      p.setAttribute('transform', `translate(${start.x} ${start.y})`);
      let d = null;
      p.addEventListener('pointerdown', e => {
        if (done.has(p)) return;
        const s = toSvg(e); d = { dx: s.x - p.dataset.x, dy: s.y - p.dataset.y };
        p.setPointerCapture(e.pointerId); p.classList.add('grab'); svg.appendChild(p);
      });
      p.addEventListener('pointermove', e => {
        if (!d) return; const s = toSvg(e);
        p.dataset.x = s.x - d.dx; p.dataset.y = s.y - d.dy;
        p.setAttribute('transform', `translate(${p.dataset.x} ${p.dataset.y})`);
      });
      p.addEventListener('pointerup', () => {
        if (!d) return; d = null; p.classList.remove('grab');
        if (Math.hypot(p.dataset.x - p.dataset.tx, p.dataset.y - p.dataset.ty) < 60) snap(p);
      });
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); snap(p); } });
    });
    function snap(p) {
      p.dataset.x = p.dataset.tx; p.dataset.y = p.dataset.ty;
      p.setAttribute('transform', `translate(${p.dataset.tx} ${p.dataset.ty})`);
      p.classList.add('in'); done.add(p);
      svg.querySelector(`.slot[data-for="${p.dataset.id}"]`)?.classList.add('ok');
      msg.textContent = done.size < parts.length ? `Сглобени части: ${done.size} от ${parts.length}` : 'Готово! На кръжока следващата стъпка е роботът да тръгне по програма, която детето пише само.';
      if (done.size === parts.length) root.classList.add('alive');
    }
    root.querySelector('[data-rb-auto]').addEventListener('click', () => parts.forEach(snap));
    root.querySelector('[data-rb-reset]').addEventListener('click', () => {
      done.clear(); root.classList.remove('alive');
      svg.querySelectorAll('.slot').forEach(s => s.classList.remove('ok'));
      parts.forEach(p => { p.classList.remove('in'); p.dataset.x = p.dataset.sx; p.dataset.y = p.dataset.sy; p.setAttribute('transform', `translate(${p.dataset.sx} ${p.dataset.sy})`); });
      msg.textContent = 'Хванете част и я пуснете на мястото ѝ.';
    });
  }

  /* ---------------- Плавен скрол и история при скрол ---------------- */
  function motion() {
    if (reduce || !window.gsap) return;
    gsap.registerPlugin(ScrollTrigger);
    let lenis = null;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(time => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0);
      window.__lenis = lenis;
    }
    // заглавията се плъзгат меко
    gsap.utils.toArray('main h2').forEach(h => gsap.from(h, { y: 28, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));
    // снимките в картите на първия екран се движат леко при скрол
    gsap.utils.toArray('.path img').forEach(img => gsap.fromTo(img, { yPercent: -6, scale: 1.1 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentNode, scrub: true } }));
    // програмата по дни: линия, която се запълва
    const days = document.querySelector('.days');
    if (days) {
      gsap.from('.days li', { y: 30, opacity: 0, stagger: 0.12, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: days, start: 'top 80%' } });
    }
    addEventListener('hashchange', () => setTimeout(() => { lenis && lenis.scrollTo(0, { immediate: true }); ScrollTrigger.refresh(); }, 30));
  }

  function init() {
    
    document.querySelectorAll('.rb').forEach(robotBuilder);
    motion();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();
