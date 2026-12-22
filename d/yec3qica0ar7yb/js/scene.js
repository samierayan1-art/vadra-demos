/* USSX demo: illustrated solar house, day to night (SVG, no WebGL) */
(function(){
'use strict';
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(id){return document.getElementById(id)}
function lerp(a,b,k){return a+(b-a)*k}
function cl(v,a,b){return v<a?a:v>b?b:v}
function hex(h){h=h.replace('#','');return[parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)]}
function mix(a,b,k){var A=hex(a),B=hex(b);return'rgb('+Math.round(lerp(A[0],B[0],k))+','+Math.round(lerp(A[1],B[1],k))+','+Math.round(lerp(A[2],B[2],k))+')'}
/* ключови моменти от деня: t, небе (горе, среда, долу), тъмнина, земя */
var K=[
 {t:0,   s:['#1d2550','#6b5a86','#e8a487'],n:.42,g:['#8e9c86','#7f8d74'],h:['#8d9a8e','#7d8f74']},
 {t:.08, s:['#4c78b8','#d9b7a6','#ffd9b0'],n:.12,g:['#bfcca6','#a9bb8f'],h:['#b1c0ab','#9fb48c']},
 {t:.22, s:['#5a97dc','#a8cff0','#f3f1e6'],n:0,  g:['#c7d4ae','#b3c497'],h:['#b9c9b4','#a9bd96']},
 {t:.42, s:['#4f92de','#a3cdf1','#eef6fb'],n:0,  g:['#c9d7af','#b5c699'],h:['#bccbb6','#abbf98']},
 {t:.62, s:['#5b8fd2','#c9d6d8','#fbe3b8'],n:.02,g:['#c9d0a4','#b6bf90'],h:['#b8c3a8','#a8b78f']},
 {t:.76, s:['#3d4a8a','#e4907a','#ffbf7a'],n:.14,g:['#b9b88f','#a6a67f'],h:['#a9ad98','#999f86']},
 {t:.86, s:['#1b2050','#4b3f78','#b46a7c'],n:.38,g:['#8d917c','#7b806c'],h:['#878d86','#767d70']},
 {t:1,   s:['#060a1e','#0f1738','#222c52'],n:.6, g:['#5d6a5c','#4d594c'],h:['#5a665e','#4b574c']}
];
function key(t){for(var i=0;i<K.length-1;i++){if(t<=K[i+1].t){var a=K[i],b=K[i+1],k=(t-a.t)/(b.t-a.t);k=k*k*(3-2*k);return{a:a,b:b,k:k}}}return{a:K[K.length-1],b:K[K.length-1],k:0}}
var SUNSET=.8;
function power(t){return t<=SUNSET?Math.max(0,Math.sin(Math.PI*t/SUNSET)):0}
var LINES=[
 [0,.05,'Изгрев.','Слънцето тепърва изгрява, домът още ползва ток от мрежата.'],
 [.05,.2,'Сутрин.','Панелите започват да дават ток за дома.'],
 [.2,.6,'Обед.','Пълно слънце: домът е захранен, а излишъкът отива в мрежата.'],
 [.6,.76,'Следобед.','Слънцето слиза, панелите все още захранват дома.'],
 [.76,.84,'Залез.','Панелите почти спират, светват лампите.'],
 [.84,1.01,'Нощ.','Панелите почиват, домът ползва ток от мрежата.']
];
function init(){
 var fig=$('sunsc');if(!fig)return;
 var svg=fig.querySelector('svg'),stage=fig.querySelector('.sunsc-stage');
 var sk=[$('sk0'),$('sk1'),$('sk2')],gr=[$('gr0'),$('gr1')],hf=$('sHillFar'),hn=$('sHillNear');
 var sun=$('sSun'),sunC=$('sSunC'),sunC2=$('sSunC2'),moon=$('sMoon'),stars=$('sStars'),tint=$('sTint'),won=$('sWinsOn');
 var glint=$('sGlintR'),panels=$('sPanels'),shadow=$('sShadow'),tsh=[$('tsh1'),$('tsh2')],handle=$('sHandle'),ring=$('sRing'),led=$('sLed');
 var clouds=[].slice.call(fig.querySelectorAll('.cl')),spk=[].slice.call(fig.querySelectorAll('.spk')),wash=$('sWash');var curP=0,ringOk=1;
 var st=fig.querySelector('.sunsc-st'),hint=fig.querySelector('.sunsc-hint');
 var fl={dc:$('flDC'),ac:$('flAC'),gr:$('flGR')};
 var fd={};Object.keys(fl).forEach(function(k){fd[k]=fl[k].querySelector('.fd')});
 var box={x0:0,y0:0,w:1600,h:800},arc={cx:800,cy:640,rx:600,ry:440};
 function measure(){
  var r=stage.getBoundingClientRect();if(!r.width)return;
  var s=Math.max(r.width/1600,r.height/800),w=r.width/s,h=r.height/s;
  box={x0:800-w/2,y0:800-h,w:w,h:h,s:s};
  arc.rx=Math.min(600,w/2-(w<1100?120:70));arc.ry=Math.min(arc.cy-box.y0-90,440);
 }
 var t=.3,line=-1,manual=false,flowOff=0;
 function sunPos(tt){var a=Math.PI*(1-cl(tt,0,SUNSET)/SUNSET);return[arc.cx+arc.rx*Math.cos(a),arc.cy-arc.ry*Math.sin(a)]}
 function apply(){
  var q=key(t),a=q.a,b=q.b,k=q.k,i;
  for(i=0;i<3;i++)sk[i].setAttribute('stop-color',mix(a.s[i],b.s[i],k));
  gr[0].setAttribute('stop-color',mix(a.g[0],b.g[0],k));gr[1].setAttribute('stop-color',mix(a.g[1],b.g[1],k));
  hf.setAttribute('fill',mix(a.h[0],b.h[0],k));hn.setAttribute('fill',mix(a.h[1],b.h[1],k));
  var night=lerp(a.n,b.n,k);tint.setAttribute('opacity',night.toFixed(3));
  var p=power(t),sp=sunPos(t),up=t<=SUNSET+.02;
  var low=1-Math.sin(Math.PI*cl(t,0,SUNSET)/SUNSET);
  sun.setAttribute('transform','translate('+sp[0].toFixed(1)+' '+sp[1].toFixed(1)+')');
  sun.style.opacity=up?1:0;
  sunC.setAttribute('fill',mix('#ffd56a','#ff9a4d',low));sunC2.setAttribute('fill',mix('#fff3c8','#ffc98a',low));
  handle.setAttribute('transform','translate('+sp[0].toFixed(1)+' '+sp[1].toFixed(1)+')');
  if(!up){var mp=[box.x0+box.w*.26,box.y0+Math.min(170,box.h*.22)];handle.setAttribute('transform','translate('+mp[0].toFixed(1)+' '+mp[1].toFixed(1)+')');moon.setAttribute('transform','translate('+mp[0].toFixed(1)+' '+mp[1].toFixed(1)+')')}
  else{var m0=[box.x0+box.w*.26,box.y0+Math.min(170,box.h*.22)];moon.setAttribute('transform','translate('+m0[0].toFixed(1)+' '+m0[1].toFixed(1)+')')}
  var nv=cl((t-.82)/.1,0,1)+cl((.04-t)/.04,0,1)*.5;
  moon.setAttribute('opacity',cl((t-.83)/.08,0,1).toFixed(3));stars.setAttribute('opacity',(nv*.9).toFixed(3));
  clouds.forEach(function(c){c.setAttribute('fill',mix('#ffffff',t>.5?'#ffd6c4':'#ffe4d6',Math.min(1,low*1.2)));c.style.opacity=(1-nv*.75).toFixed(3)});
  won.setAttribute('opacity',cl(Math.max((t-.755)/.045,(.05-t)/.05),0,1).toFixed(3));
  curP=p;ringOk=up&&sp[1]<arc.cy-40?1:0;wash.setAttribute('opacity',(low*p*1.6).toFixed(3));
  panels.style.filter='brightness('+(0.75+p*.55).toFixed(3)+')';
  /* отблясък по панелите: огледално на слънцето */
  var gx=lerp(1080,430,cl(t/SUNSET,0,1));glint.setAttribute('transform','translate('+gx.toFixed(1)+' 0) skewX(-18)');glint.setAttribute('opacity',(p*.55).toFixed(3));
  /* сенки: дълги при ниско слънце, срещу слънцето */
  var dir=Math.cos(Math.PI*(1-cl(t,0,SUNSET)/SUNSET));
  var L=Math.min(520,90/Math.max(p,.17)),sx=-dir*L,sy=10+low*10;
  shadow.setAttribute('points','470,660 1010,660 1130,614 '+(1130+sx).toFixed(1)+','+(614+sy).toFixed(1)+' '+(470+sx).toFixed(1)+','+(660+sy).toFixed(1));
  shadow.setAttribute('opacity',(p*.24).toFixed(3));
  tsh[0].setAttribute('cx',(250+sx*.3).toFixed(1));tsh[1].setAttribute('cx',(1240+sx*.3).toFixed(1));tsh[0].parentNode.setAttribute('opacity',(p*.18).toFixed(3));
  /* потоци */
  var dc=p>.04?cl(p*1.4,0,1):0,ex=p>.62?cl((p-.62)/.25,0,1):0,imp=p<.2?cl((.2-p)/.2,0,1):0;
  fl.dc.style.opacity=dc;fl.ac.style.opacity=Math.max(dc,imp);fl.gr.style.opacity=Math.max(ex,imp);
  flow.dc=dc;flow.ac=1;flow.gr=ex>imp?1:-1;flow.speed=.6+p*1.2;
  led.setAttribute('fill',p>.04?'#36d27f':'#e0a33a');
  handle.setAttribute('aria-valuenow',Math.round(t*100));
  for(i=0;i<LINES.length;i++){if(t>=LINES[i][0]&&t<LINES[i][1])break}
  if(i!==line&&i<LINES.length){line=i;st.innerHTML='<b>'+LINES[i][2]+'</b> '+LINES[i][3];fig.dataset.mode=i===5?'night':'day';handle.setAttribute('aria-valuetext',LINES[i][2]+' '+LINES[i][3])}
 }
 var flow={dc:0,ac:1,gr:1,speed:1};
 function setT(v){v=cl(v,0,1);if(Math.abs(v-t)<.0005)return;t=v;apply()}
 /* влачене по дъгата */
 function toT(e){
  var r=svg.getBoundingClientRect(),s=box.s||r.width/1600;
  var x=box.x0+(e.clientX-r.left)/s,y=box.y0+(e.clientY-r.top)/s;
  var dx=x-arc.cx,dy=(arc.cy-y)*(arc.rx/arc.ry);
  if(dy<0&&dx>0)return 1;
  if(dy<-40&&dx<=0)return 0;
  var a=Math.atan2(Math.max(dy,0),dx);
  return cl((1-a/Math.PI)*SUNSET,0,SUNSET);
 }
 var drag=false;
 function stopHint(){if(!manual){manual=true;fig.classList.add('used')}}
 handle.addEventListener('pointerdown',function(e){drag=true;stopHint();handle.setPointerCapture(e.pointerId);e.preventDefault()});
 handle.addEventListener('pointermove',function(e){if(drag)setT(toT(e))});
 handle.addEventListener('pointerup',function(){drag=false});handle.addEventListener('pointercancel',function(){drag=false});
 /* клик в небето премества слънцето */
 svg.addEventListener('click',function(e){if(e.target.closest('#sHandle'))return;var r=svg.getBoundingClientRect(),s=box.s;var y=box.y0+(e.clientY-r.top)/s;if(y<arc.cy-20){stopHint();animTo(toT(e))}});
 handle.addEventListener('keydown',function(e){var d={ArrowRight:.03,ArrowUp:.03,ArrowLeft:-.03,ArrowDown:-.03,PageUp:.1,PageDown:-.1}[e.key];if(e.key==='Home')d=-1;if(e.key==='End')d=1;if(d===undefined)return;e.preventDefault();stopHint();setT(t+d)});
 var anim=null;
 function animTo(v,ms,cb){if(RM){setT(v);return}var f=t,s0=performance.now();ms=ms||700;anim=function(now){var k=cl((now-s0)/ms,0,1);k=1-Math.pow(1-k,3);setT(lerp(f,v,k));if(k>=1){anim=null;cb&&cb()}};kick()}
 /* скрол: сцената сама минава от ден към нощ */
 var t0=.3;
 try{var bg=getComputedStyle(document.body).backgroundColor.match(/\d+/g);if(bg&&(+bg[0]*.3+ +bg[1]*.59+ +bg[2]*.11)<90)t0=.7}catch(e){}
 function onScroll(){
  if(manual||intro)return;
  var r=fig.getBoundingClientRect(),vh=innerHeight;
  var p=cl((vh*.55-r.top)/(r.height+vh*.25),0,1);
  setT(lerp(t0,.97,p));
 }
 /* цикъл: само когато сцената се вижда */
 var vis=true,raf=0,last=0;
 function loop(now){
  raf=0;if(!vis)return;
  var dt=Math.min(50,now-(last||now));last=now;
  if(anim)anim(now);
  if(!RM){
   flowOff-=dt*.06*flow.speed;
   fd.dc.style.strokeDashoffset=flowOff;fd.ac.style.strokeDashoffset=flowOff;fd.gr.style.strokeDashoffset=flow.gr*flowOff;
   var ct=now/1000;clouds.forEach(function(c){var x=+c.dataset.x,y=+c.dataset.y,v=+c.dataset.v;var px=((x+ct*v+200)%2000)-200;c.setAttribute('transform','translate('+px.toFixed(1)+' '+y+')')});
   ring.style.opacity=manual?0:ringOk*(.35+.35*Math.sin(ct*3));
   spk.forEach(function(e,i){var ph=(ct*.7+i*.37)%1.6;var v=ph<.25?Math.sin(ph/.25*Math.PI):0;e.setAttribute('opacity',(v*Math.max(0,curP-.45)*1.8).toFixed(3))});ring.setAttribute('r',(62+6*Math.sin(ct*3)).toFixed(1));
  }
  raf=requestAnimationFrame(loop);
 }
 function kick(){if(!raf&&vis)raf=requestAnimationFrame(loop)}
 if('IntersectionObserver' in window)new IntersectionObserver(function(en){vis=en[0].isIntersecting;last=0;if(vis)kick()}).observe(fig);
 measure();
 clouds.forEach(function(c){c.setAttribute('transform','translate('+c.dataset.x+' '+c.dataset.y+')')});
 addEventListener('resize',function(){measure();apply()});
 var intro=false;
 if(RM){t=.3;apply();ring.style.opacity=0}
 else{t=.02;apply();intro=true;setTimeout(function(){animTo(t0,2400,function(){intro=false;onScroll()})},250)}
 addEventListener('scroll',onScroll,{passive:true});
 window.addEventListener('hashchange',function(){measure();apply()});
 fig.classList.add('ready');kick();
 window.__sun={set:function(v){manual=true;intro=false;anim=null;t=-1;setT(v)},get:function(){return t}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
