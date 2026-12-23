/* USSX demo: robot builder (SVG) + smooth scroll (Lenis + GSAP ScrollTrigger) */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 3D соларна къща ---------------- */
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
    addEventListener('hashchange', () => setTimeout(() => { const y = typeof window.__routeY === 'number' ? window.__routeY : (location.hash === '#quiz' ? null : 0); if (lenis && y !== null) lenis.scrollTo(y, { immediate: true, force: true }); ScrollTrigger.refresh(); }, 30));
  }

  /* числата се броят нагоре веднъж, при първото показване */
  function countUp() {
    if (reduce || !('IntersectionObserver' in window)) return;
    document.querySelectorAll('.nums b').forEach(b => {
      const m = b.textContent.trim().match(/^(\d+)(.*)$/); if (!m) return;
      const n = +m[1], suf = m[2], fin = b.textContent;
      b.style.fontVariantNumeric = 'tabular-nums';
      const io = new IntersectionObserver(en => {
        const e = en[0];
        if (!e.isIntersecting) { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = '0' + suf; } return; }
        io.disconnect(); if (!b.dataset.armed) return;
        const t0 = performance.now(), ms = 1600;
        (function step(now) { const k = Math.min(1, (now - t0) / ms), v = Math.round(n * (1 - Math.pow(1 - k, 3)));
          b.textContent = v + suf; if (k < 1) requestAnimationFrame(step); else b.textContent = fin; })(t0);
      }, { threshold: 0.5 });
      io.observe(b);
    });
  }

  function init() {
    
    countUp();
    motion();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();
