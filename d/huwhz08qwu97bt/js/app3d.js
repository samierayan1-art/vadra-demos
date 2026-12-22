/* USSX demo: interactive solar house (Three.js) + robot builder (SVG) + smooth scroll */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 3D соларна къща ---------------- */
  function solarHouse(box) {
    const canvasWrap = box.querySelector('.h3d-canvas');
    const range = box.querySelector('input[type=range]');
    const status = box.querySelector('.h3d-status');
    const labels = [...box.querySelectorAll('.h3d-lbl')];
    if (!window.THREE) return false;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
    const T = THREE;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    canvasWrap.appendChild(renderer.domElement);

    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(36, 1, 0.1, 100);
    cam.position.set(9.5, 6.2, 12.5);
    cam.lookAt(0.6, 1.3, 0);

    const hemi = new T.HemisphereLight(0xffffff, 0xd9d6cc, 0.9);
    scene.add(hemi);
    const sunLight = new T.DirectionalLight(0xfff1d6, 2.2);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    Object.assign(sunLight.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
    scene.add(sunLight);

    const mat = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));

    // земя
    const ground = new T.Mesh(new T.CircleGeometry(9, 64), mat(0xeef0e8));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const path = new T.Mesh(new T.PlaneGeometry(1.1, 4), mat(0xdedbd0));
    path.rotation.x = -Math.PI / 2; path.position.set(0.3, 0.01, 3.2); path.receiveShadow = true; scene.add(path);

    // къща
    const house = new T.Group(); scene.add(house);
    const walls = new T.Mesh(new T.BoxGeometry(4, 2.2, 3), mat(0xfbfaf6));
    walls.position.y = 1.1; walls.castShadow = walls.receiveShadow = true; house.add(walls);
    const roofShape = new T.Shape(); roofShape.moveTo(-2.3, 0); roofShape.lineTo(2.3, 0); roofShape.lineTo(0, 1.5); roofShape.closePath();
    // покрив: скат към камерата (+z)
    const roofGeo = new T.ExtrudeGeometry(roofShape, { depth: 4.5, bevelEnabled: false });
    const roof = new T.Mesh(roofGeo, mat(0x2a2a27, { roughness: 0.7 }));
    roof.rotation.y = Math.PI / 2; roof.position.set(-2.25, 2.2, 0); roof.castShadow = true; house.add(roof);
    // прозорци и врата
    const winMat = mat(0x3a3f4a, { emissive: 0xffb43a, emissiveIntensity: 0 });
    [[-1.1, 1.3], [1.1, 1.3]].forEach(([x, y]) => {
      const w = new T.Mesh(new T.BoxGeometry(0.8, 0.7, 0.05), winMat); w.position.set(x, y, 1.52); house.add(w);
    });
    const door = new T.Mesh(new T.BoxGeometry(0.7, 1.3, 0.05), mat(0x1b1b19)); door.position.set(0.3, 0.65, 1.52); house.add(door);

    // панели върху ската към +z (наклон = atan(1.5/2.3))
    const slope = Math.atan2(1.5, 2.3);
    const panelGroup = new T.Group();
    panelGroup.position.set(0, 2.2 + 0.75 + 0.04, 0.75 + 0.02);
    panelGroup.rotation.x = -(Math.PI / 2 - slope) + Math.PI / 2 - Math.PI / 2; // поставено по-долу
    const pc = document.createElement('canvas'); pc.width = 128; pc.height = 192;
    const g = pc.getContext('2d'); g.fillStyle = '#16233f'; g.fillRect(0, 0, 128, 192);
    g.strokeStyle = '#6b7fb0'; g.lineWidth = 2;
    for (let x = 0; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 192); g.stroke(); }
    for (let y = 0; y <= 192; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
    const ptex = new T.CanvasTexture(pc); ptex.colorSpace = T.SRGBColorSpace;
    const panelMat = new T.MeshStandardMaterial({ map: ptex, roughness: 0.35, metalness: 0.4, emissive: 0x5c8cff, emissiveIntensity: 0 });
    const panels = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const p = new T.Mesh(new T.BoxGeometry(0.85, 0.04, 1.1), panelMat);
      p.position.set(-1.45 + i * 0.95, 0, -0.62 + j * 1.2);
      p.castShadow = true; panelGroup.add(p); panels.push(p);
    }
    // ориентиране върху ската: скатът към +z се спуска от билото (z=0,y=3.7) до стряхата (z=1.5? ) — използваме нормала
    const roofNormal = new T.Vector3(0, Math.cos(slope), Math.sin(slope)).normalize();
    panelGroup.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), roofNormal);
    panelGroup.position.set(0, 2.2 + 0.75 + 0.06, 1.15);
    scene.add(panelGroup);

    // инвертор на стената
    const inv = new T.Mesh(new T.BoxGeometry(0.6, 0.8, 0.25), mat(0xf2f0ea)); inv.position.set(2.15, 1.2, 0.6); inv.castShadow = true; scene.add(inv);
    const led = new T.Mesh(new T.SphereGeometry(0.05, 12, 12), new T.MeshBasicMaterial({ color: 0x3be08a })); led.position.set(2.28, 1.4, 0.6); scene.add(led);

    // стълб на мрежата
    const pole = new T.Group(); pole.position.set(5.2, 0, -1.2); scene.add(pole);
    const pm = mat(0x3b3a36);
    const post = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 4.2, 10), pm); post.position.y = 2.1; post.castShadow = true; pole.add(post);
    const bar = new T.Mesh(new T.BoxGeometry(1.4, 0.08, 0.08), pm); bar.position.y = 3.9; pole.add(bar);

    // слънце
    const sun = new T.Mesh(new T.SphereGeometry(0.55, 32, 32), new T.MeshBasicMaterial({ color: 0xf5a400 }));
    const halo = new T.Mesh(new T.SphereGeometry(0.95, 32, 32), new T.MeshBasicMaterial({ color: 0xffc95a, transparent: true, opacity: 0.25 }));
    sun.add(halo); scene.add(sun);

    // дървета за мащаб
    [[-5, -2], [-4.2, 2.6], [4.4, 3.6]].forEach(([x, z], k) => {
      const t = new T.Group(); t.position.set(x, 0, z);
      const tr = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.8, 8), mat(0x6b5a45)); tr.position.y = 0.4; t.add(tr);
      const cr = new T.Mesh(new T.SphereGeometry(0.7 - k * 0.08, 16, 16), mat(0x9db08a)); cr.position.y = 1.2; cr.castShadow = true; t.add(cr);
      scene.add(t);
    });

    // пътища на енергията
    const P = (x, y, z) => new T.Vector3(x, y, z);
    const curveDC = new T.CatmullRomCurve3([P(1.2, 3.2, 1.2), P(2.05, 2.4, 1.2), P(2.2, 1.7, 0.75), P(2.15, 1.5, 0.6)]);
    const curveAC = new T.CatmullRomCurve3([P(2.1, 1.0, 0.6), P(1.6, 0.6, 1.3), P(0.6, 0.9, 1.6), P(-0.6, 1.2, 1.6)]);
    const curveGrid = new T.CatmullRomCurve3([P(2.3, 1.6, 0.5), P(3.6, 3.0, 0), P(4.3, 3.6, -0.8), P(5.2, 3.85, -1.2)]);
    const wireMat = new T.LineBasicMaterial({ color: 0x8a8a80 });
    [curveDC, curveAC, curveGrid].forEach(c => scene.add(new T.Line(new T.BufferGeometry().setFromPoints(c.getPoints(40)), wireMat)));

    function makeFlow(curve, color, n) {
      const arr = [];
      const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      for (let i = 0; i < n; i++) { const s = new T.Mesh(new T.SphereGeometry(0.07, 10, 10), m); s.userData.o = i / n; scene.add(s); arr.push(s); }
      return { curve, arr, m };
    }
    const flows = [makeFlow(curveDC, 0xf5a400, 8), makeFlow(curveAC, 0x3a8bff, 8), makeFlow(curveGrid, 0x3a8bff, 8)];

    // логика
    let t = 0.55, user = false, last = performance.now(), phase = 0, visible = true;
    const sky = (k) => {
      // k: 0 ниско, 1 високо
      const a = [255, 214, 170], b = [233, 241, 248];
      return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
    };
    function setT(v) {
      t = Math.min(1, Math.max(0, v));
      range.value = Math.round(t * 100);
      const ang = Math.PI * (0.06 + 0.88 * t);
      sun.position.set(-Math.cos(ang) * 6.2 + 1.5, Math.sin(ang) * 4.6 + 1.6, 4.5);
      sunLight.position.copy(sun.position);
      const dir = sun.position.clone().normalize();
      const f = Math.max(0, roofNormal.dot(dir)); // колко пряко грее върху панелите
      const k = Math.min(1, Math.max(0, (f - 0.25) / 0.65));
      sunLight.intensity = 0.4 + 2.2 * k;
      panelMat.emissiveIntensity = 0.05 + 0.35 * k;
      winMat.emissiveIntensity = k > 0.15 ? 0.25 + 0.9 * k : 0;
      flows[0].m.opacity = flows[1].m.opacity = k > 0.08 ? 1 : 0;
      flows[2].m.opacity = k > 0.62 ? 1 : 0;
      canvasWrap.style.background = `linear-gradient(180deg, ${sky(k)}, #ffffff 85%)`;
      status.textContent = k > 0.62 ? 'Силно слънце: домът е захранен, а излишъкът отива в мрежата.'
        : k > 0.08 ? 'Средно слънце: панелите захранват дома.'
        : 'Слабо слънце: панелите почти не дават ток.';
      status.dataset.k = k > 0.62 ? 3 : k > 0.08 ? 2 : 1;
      speed = 0.12 + 0.5 * k;
      if (!running) draw();
    }
    let speed = 0.4;

    function resize() {
      const w = canvasWrap.clientWidth, h = canvasWrap.clientHeight;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      cam.position.set(7.5, 6.5, 15).multiplyScalar(w < 520 ? 1.12 : 1);
      cam.lookAt(1.6, 2.4, 0); cam.updateProjectionMatrix();
      if (!running) draw();
    }
    const ro = new ResizeObserver(resize); ro.observe(canvasWrap);

    const anchors = [P(0, 3.9, 1.0), P(2.2, 1.95, 0.6), P(-1.2, 0.3, 1.6), P(5.2, 4.3, -1.2)];
    function placeLabels() {
      const w = canvasWrap.clientWidth, h = canvasWrap.clientHeight;
      labels.forEach((l, i) => {
        const v = anchors[i].clone().project(cam);
        l.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`;
      });
    }
    function draw() {
      flows.forEach(fl => fl.arr.forEach(s => {
        const u = (s.userData.o + phase) % 1; s.position.copy(fl.curve.getPointAt(u));
      }));
      renderer.render(scene, cam); placeLabels();
    }
    let running = false;
    function loop(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      phase = (phase + dt * speed) % 1;
      if (!user) setT(0.2 + 0.6 * (0.5 + 0.5 * Math.sin(now / 5200)));
      draw(); requestAnimationFrame(loop);
    }
    function start() { if (running || reduce) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
    function stop() { running = false; }
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; visible ? start() : stop(); })).observe(box);

    range.addEventListener('input', () => { user = true; setT(range.value / 100); });
    // влачене по сцената
    let drag = null;
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, t }; user = true; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!drag) return; setT(drag.t + (e.clientX - drag.x) / cv.clientWidth * 1.3); });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.style.touchAction = 'pan-y';
    setT(reduce ? 0.62 : 0.55); resize(); draw();
    box.classList.add('ready');
    return true;
  }

  /* ---------------- Сглоби робота ---------------- */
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
    document.querySelectorAll('.h3d').forEach(b => { if (!solarHouse(b)) b.classList.add('fallback'); });
    document.querySelectorAll('.rb').forEach(robotBuilder);
    motion();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();
