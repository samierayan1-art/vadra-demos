/* Програмата по дни и Пътят на енергията: сменят се с мишка (hover) или докосване. Нищо не зависи от скрола. */
(function(){
  const root=document.documentElement;root.classList.add('sc-on');
  document.querySelectorAll('[data-scrolly]').forEach(s=>{
    const n=+s.dataset.n||1, flow=s.querySelector('.sc-svg');
    const dot=flow&&flow.querySelector('.sc-dot'), ws=flow?[...flow.querySelectorAll('.w')]:[];
    function set(i){
      s.dataset.i=i;
      s.querySelectorAll('.sc-list>li,.sc-pics>img,.sc-cap>p,.sc-steps>button').forEach(e=>{const k=[...e.parentNode.children].indexOf(e);e.classList.toggle('on',k===i);e.classList.toggle('past',k<i);if(e.tagName==='BUTTON'||e.tagName==='LI')e.setAttribute('aria-pressed',k===i)});
      s.querySelectorAll('[data-sc-num]').forEach(b=>b.textContent=String(i+1).padStart(2,'0'));
      s.querySelectorAll('.k').forEach(g=>g.classList.toggle('lit',+g.dataset.k<=i));
      ws.forEach((w,k)=>{w.style.strokeDashoffset=k<i?0:1;w.style.opacity=k<i?1:0});
      if(dot){const w=ws[i-1];if(w){const pt=w.getPointAtLength(w.getTotalLength());dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);dot.style.opacity=1}else dot.style.opacity=0}
      s.querySelector('.sc-bar i')?.style.setProperty('--p',((i+1)/n).toFixed(3));
    }
    const pick=(el,i)=>{el.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&(e.movementX||e.movementY)&&s.dataset.i!=i)set(i)});el.addEventListener('focus',()=>set(i));el.addEventListener('click',()=>set(i))};      // сменя се само при истинско движение на мишката, не и когато страницата се скролва под нея
    const pics=[...s.querySelectorAll('.sc-pics>img')];
    s.querySelectorAll('.sc-list>li').forEach((li,i)=>{const im=pics[i]&&pics[i].cloneNode();if(im){im.className='sc-mimg';im.removeAttribute('loading');li.querySelector('.t>div')?.prepend(im)}li.tabIndex=0;li.setAttribute('role','button');pick(li,i)});
    s.querySelectorAll('.sc-steps>button').forEach((b,i)=>pick(b,i));
    s.querySelectorAll('.k').forEach(g=>{const i=+g.dataset.k;g.style.cursor='pointer';pick(g,i)});
    set(flow?n-1:0);
  });
})();
