/* USSX demo: robot builder (SVG). Parts snap into place, then the robot rolls to the centre, waves and blinks. */
(function(){
'use strict';
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var NS='http://www.w3.org/2000/svg';
function cl(v,a,b){return v<a?a:v>b?b:v}
function ease(k){return 1-Math.pow(1-k,3)}
function back(k){var c=1.70158;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)}
/* две подредби: широка (кутията вдясно) и тясна (кутията отдолу) */
var LAY={
 wide:{vb:[800,440],floor:382,bx0:250,bx1:400,line:[30,770],tray:{x:520,y:28,w:252,h:322,cols:2,rows:3},lbl:'top'},
 narrow:{vb:[480,660],floor:356,bx0:240,bx1:240,line:[24,456],tray:{x:20,y:396,w:440,h:244,cols:3,rows:2},lbl:'top'}
};
var ORDER=['body','head','wheels','armL','armR'];
function init(root){
 var svg=root.querySelector('svg'),msg=root.querySelector('.rb-msg');
 var parts={},list=[].slice.call(svg.querySelectorAll('.rbp'));
 var slots=svg.querySelector('#rbSlots'),tray=svg.querySelector('#rbTray'),trayR=tray.querySelector('rect'),trayL=tray.querySelector('text');
 var shadow=svg.querySelector('#rbShadow'),floorLine=svg.querySelector('.rb-floorline'),click=svg.querySelector('#rbClick');
 var L,bx,done=0,alive=false,t0=0,busy=0;
 list.forEach(function(g){
  var id=g.dataset.id;
  var bb=g.getBBox();
  parts[id]={g:g,id:id,ox:+g.dataset.ox,oy:+g.dataset.oy,cx:bb.x+bb.width/2,cy:bb.y+bb.height/2,bw:bb.width,bh:bb.height,x:0,y:0,s:1,placed:false,anim:null,
   arm:g.querySelector('.rbarm'),wheels:[].slice.call(g.querySelectorAll('.rbw')),slot:slots.querySelector('[data-for="'+id+'"]')};
 });
 function layout(){
  var w=root.getBoundingClientRect().width;
  L=w&&w<560?LAY.narrow:LAY.wide;
  svg.setAttribute('viewBox','0 0 '+L.vb[0]+' '+(alive&&L===LAY.narrow?400:L.vb[1]));
  svg.querySelector('.rb-stage').setAttribute('width',L.vb[0]);svg.querySelector('.rb-stage').setAttribute('height',L.vb[1]);
  floorLine.setAttribute('d','M'+L.line[0]+' '+(L.floor+2)+' H'+L.line[1]);
  var T=L.tray;trayR.setAttribute('x',T.x);trayR.setAttribute('y',T.y);trayR.setAttribute('width',T.w);trayR.setAttribute('height',T.h);
  trayL.setAttribute('x',T.x+20);trayL.setAttribute('y',T.y+30);
  if(!alive)bx=L.bx0;else bx=L.bx1;
  slots.setAttribute('transform','translate('+bx+' '+L.floor+')');
  ORDER.forEach(function(id,i){var p=parts[id];p.home=homeOf(i,p);if(!p.placed&&!p.drag){p.x=p.home.x;p.y=p.home.y;p.s=p.home.s;draw(p)}else if(p.placed){var t=target(p);p.x=t.x;p.y=t.y;p.s=1;draw(p)}});
  shadow.setAttribute('cx',bx);shadow.setAttribute('cy',L.floor+4);
 }
 function homeOf(i,p){
  var T=L.tray,cw=T.w/T.cols,ch=(T.h-40)/T.rows,c=i%T.cols,r=Math.floor(i/T.cols);
  var cx=T.x+cw*(c+.5),cy=T.y+40+ch*(r+.5);
  var s=Math.min(.72,(cw-22)/p.bw,(ch-18)/p.bh);
  return{x:cx-p.cx*s,y:cy-p.cy*s,s:s};
 }
 function target(p){return{x:bx+p.ox,y:L.floor+p.oy}}
 function draw(p){p.g.setAttribute('transform','translate('+p.x.toFixed(1)+' '+p.y.toFixed(1)+') scale('+p.s.toFixed(3)+')')}
 /* анимации */
 var anims=[],raf=0;
 function tween(p,to,ms,fn,cb){p.anim={fx:p.x,fy:p.y,fs:p.s,to:to,t:performance.now(),ms:ms,fn:fn||ease,cb:cb};kick()}
 function kick(){if(!raf)raf=requestAnimationFrame(loop)}
 var pt=svg.createSVGPoint();
 function toSvg(e){pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse())}
 function clickFx(x,y){click.setAttribute('cx',x);click.setAttribute('cy',y);click.dataset.t=performance.now();kick()}
 function snap(p,instant){
  if(p.placed)return;p.placed=true;p.g.classList.add('in');p.g.setAttribute('aria-disabled','true');
  var t=target(p);
  if(instant||RM){p.x=t.x;p.y=t.y;p.s=1;draw(p);afterSnap(p)}
  else tween(p,{x:t.x,y:t.y,s:1},instant===0?520:260,instant===0?back:ease,function(){afterSnap(p)});
 }
 function afterSnap(p){
  if(p.slot)p.slot.classList.add('ok');
  clickFx(bx+p.ox+(p.id==='armL'||p.id==='armR'?0:0),L.floor+p.oy+(p.id==='armL'||p.id==='armR'?35:-p.bh*.0));
  done++;
  /* частите стоят в правилния ред: ръцете зад тялото, главата отгоре */
  orderLayers();
  if(done<list.length)msg.textContent='Сглобени части: '+done+' от '+list.length+'.';
  else finish();
 }
 function orderLayers(){var host=svg.querySelector('#rbParts');['armL','armR','wheels','body','head'].forEach(function(id){if(parts[id].placed)host.appendChild(parts[id].g)});list.forEach(function(g){if(!parts[g.dataset.id].placed)host.appendChild(g)})}
 function finish(){
  msg.textContent='Готово! Роботът е сглобен. На кръжока детето го програмира да се движи само.';
  root.classList.add('done');
  if(L===LAY.narrow)setTimeout(function(){if(alive)svg.setAttribute('viewBox','0 0 480 400')},RM?0:1400);
  if(RM){alive=true;bx=L.bx1;layout();return}
  roll={from:bx,to:L.bx1,t:performance.now(),ms:1300};alive=true;t0=performance.now();kick();
 }
 var roll=null,lastBx=null,wheelA=0;
 function placeBot(x){
  bx=x;slots.setAttribute('transform','translate('+bx+' '+L.floor+')');shadow.setAttribute('cx',bx);
  list.forEach(function(g){var p=parts[g.dataset.id];if(p.placed&&!p.anim){var t=target(p);p.x=t.x;p.y=t.y;draw(p)}});
 }
 function loop(now){
  raf=0;var more=false;
  list.forEach(function(g){var p=parts[g.dataset.id],a=p.anim;if(!a)return;var k=cl((now-a.t)/a.ms,0,1),e=a.fn(k);
   p.x=a.fx+(a.to.x-a.fx)*e;p.y=a.fy+(a.to.y-a.fy)*e;p.s=a.fs+(a.to.s-a.fs)*Math.min(1,ease(k));draw(p);
   if(k>=1){p.anim=null;a.cb&&a.cb()}else more=true});
  if(click.dataset.t){var k=(now-click.dataset.t)/450;if(k<1){click.setAttribute('r',10+k*34);click.setAttribute('opacity',(1-k).toFixed(2));more=true}else{click.removeAttribute('data-t');click.setAttribute('opacity',0)}}
  shadow.setAttribute('opacity',(done/list.length*.35).toFixed(2));
  if(alive){
   var ts=(now-t0)/1000,x=bx;
   if(roll){var k2=cl((now-roll.t)/roll.ms,0,1);x=roll.from+(roll.to-roll.from)*(k2<.5?2*k2*k2:1-Math.pow(-2*k2+2,2)/2);if(k2>=1)roll=null}
   else x=L.bx1+Math.sin(ts*.9)*Math.min(26,(L.vb[0]-360)/12);
   if(lastBx!==null)wheelA+=(x-lastBx)/27*57.3;lastBx=x;placeBot(x);
   parts.wheels.wheels.forEach(function(w){w.setAttribute('transform','rotate('+wheelA.toFixed(1)+' '+w.dataset.cx+' 0)')});
   /* дясната ръка маха около рамото, лявата леко се люлее */
   var wave=roll?0:Math.min(1,(ts-1.4)/.6);wave=wave<0?0:wave;
   parts.armR.arm.setAttribute('transform','rotate('+(-wave*(150+18*Math.sin(ts*7))).toFixed(1)+')');
   parts.armL.arm.setAttribute('transform','rotate('+(6*Math.sin(ts*2)).toFixed(1)+')');
   var head=parts.head.g.querySelector('.rbhead');head.setAttribute('transform','translate(0 '+(2*Math.sin(ts*4)).toFixed(1)+') rotate('+(3*Math.sin(ts*1.3)).toFixed(1)+' 0 -4)');
   var bl=(ts%3.2)<.14?.12:1;parts.head.g.querySelector('.rbeyes').setAttribute('transform','translate(0 -51) scale(1 '+bl+') translate(0 51)');
   parts.head.g.querySelector('.rbant').setAttribute('fill',(ts%1)<.5?'#ff5c7a':'#ffd0da');
   parts.body.g.querySelector('.rbled').setAttribute('opacity',(ts%.8)<.4?1:.3);
   parts.head.g.querySelector('.rbmouth').setAttribute('opacity',1);
   if(vis)more=true;
  }
  if(more)kick();
 }
 var vis=true;
 if('IntersectionObserver' in window)new IntersectionObserver(function(en){vis=en[0].isIntersecting;if(vis)kick()}).observe(root);
 /* влачене */
 list.forEach(function(g){
  var p=parts[g.dataset.id],d=null;
  g.addEventListener('pointerdown',function(e){
   if(p.placed||busy)return;e.preventDefault();
   p.anim=null;var s=toSvg(e);
   /* частта расте до истински размер под пръста */
   var lx=(s.x-p.x)/p.s,ly=(s.y-p.y)/p.s;
   d={lx:lx,ly:ly};p.drag=true;svg.querySelector('#rbParts').appendChild(g);try{g.setPointerCapture(e.pointerId)}catch(x){}g.classList.add('grab');
   p.s=1;p.x=s.x-lx;p.y=s.y-ly;draw(p);
   if(p.slot)p.slot.classList.add('hint');
  });
  g.addEventListener('pointermove',function(e){if(!d)return;var s=toSvg(e);p.x=s.x-d.lx;p.y=s.y-d.ly;draw(p);
   var t=target(p),near=Math.hypot(p.x-t.x,p.y-t.y)<80;if(p.slot)p.slot.classList.toggle('near',near)});
  function up(){if(!d)return;d=null;p.drag=false;g.classList.remove('grab');if(p.slot)p.slot.classList.remove('hint','near');
   var t=target(p);if(Math.hypot(p.x-t.x,p.y-t.y)<80)snap(p);else tween(p,{x:p.home.x,y:p.home.y,s:p.home.s},380)}
  /* touch-action не важи за части в SVG: спираме скрола ръчно, само докато се хваща част */
  g.addEventListener('touchstart',function(e){if(!p.placed&&!busy)e.preventDefault()},{passive:false});
  g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);g.addEventListener('lostpointercapture',up);
  g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();snap(p,0)}});
 });
 root.querySelector('[data-rb-auto]').addEventListener('click',function(){
  if(busy)return;var todo=ORDER.map(function(id){return parts[id]}).filter(function(p){return!p.placed});
  if(RM){todo.forEach(function(p){snap(p,true)});return}
  busy=1;todo.forEach(function(p,i){setTimeout(function(){snap(p,0);if(i===todo.length-1)setTimeout(function(){busy=0},560)},i*330)});
  if(!todo.length)busy=0;
 });
 root.querySelector('[data-rb-reset]').addEventListener('click',function(){
  if(busy)return;alive=false;roll=null;lastBx=null;done=0;root.classList.remove('done');
  list.forEach(function(g){var p=parts[g.dataset.id];p.placed=false;g.classList.remove('in');g.removeAttribute('aria-disabled');if(p.slot)p.slot.classList.remove('ok','hint','near');
   if(p.arm)p.arm.removeAttribute('transform');p.wheels.forEach(function(w){w.removeAttribute('transform')});});
  var hd=parts.head.g;hd.querySelector('.rbhead').removeAttribute('transform');hd.querySelector('.rbeyes').removeAttribute('transform');hd.querySelector('.rbmouth').setAttribute('opacity',0);
  bx=L.bx0;placeBot(bx);orderLayers();svg.setAttribute('viewBox','0 0 '+L.vb[0]+' '+L.vb[1]);
  ORDER.forEach(function(id){var p=parts[id];if(RM){p.x=p.home.x;p.y=p.home.y;p.s=p.home.s;draw(p)}else tween(p,{x:p.home.x,y:p.home.y,s:p.home.s},500)});
  shadow.setAttribute('opacity',0);
  msg.textContent='Хванете част от кутията и я пуснете на мястото ѝ.';
 });
 layout();
 var rw=0;addEventListener('resize',function(){clearTimeout(rw);rw=setTimeout(layout,120)});
 addEventListener('hashchange',function(){setTimeout(layout,60)});
}
function boot(){document.querySelectorAll('#rb').forEach(function(r){
 /* getBBox иска видим елемент: ако страницата е скрита, чакаме да се покаже */
 if(r.getBoundingClientRect().width)init(r);
 else{var h=function(){if(r.getBoundingClientRect().width){removeEventListener('hashchange',h);init(r)}};addEventListener('hashchange',function(){setTimeout(h,50)})}
})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
