/* USSX demo: robot builder (SVG) + smooth scroll (Lenis + GSAP ScrollTrigger) */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 3D соларна къща ---------------- */
  /* ---------------- Плавен скрол и история при скрол ---------------- */
  function motion() {
    if (reduce || !window.gsap) return;
    gsap.registerPlugin(ScrollTrigger);
    let lenis = null;
    if (false && window.Lenis) {  // плавният скрол е махнат (31.12): страницата спира веднага

      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(time => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0);
      window.__lenis = lenis;
    }
    // без появяване при скрол: движението е само там, където показва нещо (филмите и стъпките)
    addEventListener('hashchange', () => setTimeout(() => ScrollTrigger.refresh(), 60));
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
        const t0 = performance.now(), ms = 1000;
        (function step(now) { const k = Math.min(1, (now - t0) / ms), v = Math.round(n * (1 - Math.pow(1 - k, 3)));
          b.textContent = v + suf; if (k < 1) requestAnimationFrame(step); else b.textContent = fin; })(t0);
      }, { threshold: 0.5 });
      io.observe(b);
    });
  }

  function init() {
    
    // countUp(); махнато: числата стоят готови
    motion();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();
