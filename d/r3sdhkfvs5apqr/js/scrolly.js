/* Стъпки, които се сменят на едно място със скрола (като във филма). Без появяване и избледняване. */
(function(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const secs=[...document.querySelectorAll('[data-scrolly]')];
  const steps=[...document.querySelectorAll('.steps')];
  if(reduce){document.documentElement.classList.add('sc-still');return}
  document.documentElement.classList.add('sc-on');
  const dots=new Map();
  secs.forEach(s=>{const svg=s.querySelector('.sc-svg');if(svg){dots.set(s,{dot:svg.querySelector('.sc-dot'),ws:[...svg.querySelectorAll('.w')]})}});
  let last=-1;
  function frame(){
    const y=scrollY,vh=innerHeight;
    if(y!==last){last=y;
      secs.forEach(s=>{
        if(s.offsetParent===null)return;
        const r=s.getBoundingClientRect(),n=+s.dataset.n||1,span=r.height-vh;
        let p=span>0?Math.min(1,Math.max(0,-r.top/span)):0;
        const i=Math.min(n-1,Math.floor(p*n*0.9999+ (p>=1?0:0)));
        s.style.setProperty('--p',p.toFixed(4));
        if(s._i!==i){s._i=i;s.dataset.i=i;
          [...s.querySelectorAll('.sc-list>li,.sc-pics>img,.sc-cap>p')].forEach(e=>{const k=[...e.parentNode.children].indexOf(e);e.classList.toggle('on',k===i);e.classList.toggle('past',k<i)});
          s.querySelectorAll('[data-sc-num]').forEach(b=>b.textContent=String(i+1).padStart(2,'0'));
          s.querySelectorAll('.k').forEach(g=>g.classList.toggle('lit',+g.dataset.k<=i));
        }
        const d=dots.get(s);
        if(d){ // токът тече по жицата между стъпките, точно колкото е скролнато
          const f=p*n,seg=Math.min(n-2,Math.max(0,Math.floor(f-0.5))),lp=Math.min(1,Math.max(0,f-0.5-seg));
          d.ws.forEach((w,k)=>{const o=k<seg?0:k===seg?1-lp:1;w.style.strokeDashoffset=o;w.style.opacity=o>.995?0:1});
          const w=d.ws[seg];if(w&&f>0.5&&lp<1){const L=w.getTotalLength(),pt=w.getPointAtLength(L*lp);d.dot.setAttribute('cx',pt.x);d.dot.setAttribute('cy',pt.y);d.dot.style.opacity=1}else d.dot.style.opacity=0;
        }
      });
      // „След курса“ и подобните: стъпката светва, когато мине средата на екрана
      steps.forEach(ol=>{if(ol.offsetParent===null)return;const lis=[...ol.children];let on=-1;lis.forEach((li,k)=>{if(li.getBoundingClientRect().top<vh*0.62)on=k});lis.forEach((li,k)=>{li.classList.toggle('on',k===on);li.classList.toggle('past',k<on)})});
    }
    requestAnimationFrame(frame);
  }
  addEventListener('hashchange',()=>{last=-1;secs.forEach(s=>s._i=-1)});
  addEventListener('resize',()=>last=-1);
  requestAnimationFrame(frame);
})();
