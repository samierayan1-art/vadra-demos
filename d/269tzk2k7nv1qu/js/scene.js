/* USSX demo: illustrated solar house, slow day to evening loop (SVG) */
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
 var box={x0:0,y0:0,w:1600,h:800},arc={cx:800,cy:640,rx:600,ry:440};
 function measure(){
  var r=stage.getBoundingClientRect();if(!r.width)return;
  var s=Math.max(r.width/1600,r.height/800),w=r.width/s,h=r.height/s;
  box={x0:800-w/2,y0:800-h,w:w,h:h,s:s};
  arc.rx=Math.min(600,w/2-(w<1100?120:70));arc.ry=Math.min(arc.cy-box.y0-90,440);
 }
 var t=.3;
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
  {var m0=[box.x0+box.w*.26,box.y0+Math.min(170,box.h*.22)];moon.setAttribute('transform','translate('+m0[0].toFixed(1)+' '+m0[1].toFixed(1)+')')}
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
 }
 function setT(v){v=cl(v,0,1);if(Math.abs(v-t)<.0005)return;t=v;apply()}
 /* едно тихо движение: денят бавно преминава във вечер и обратно */
 var vis=true,raf=0,T0=performance.now(),PER=26000,anim=null;
 function cyc(now){var k=((now-T0)%PER)/PER;return .3+.47*(.5-.5*Math.cos(2*Math.PI*k))}
 function loop(now){raf=0;if(!vis||document.hidden)return;
  if(anim)anim(now);else setT(cyc(now));
  var ct=now/1000;clouds.forEach(function(c){var x=+c.dataset.x,y=+c.dataset.y,v=+c.dataset.v;var px=((x+ct*v+200)%2000)-200;c.setAttribute('transform','translate('+px.toFixed(1)+' '+y+')')});
  spk.forEach(function(e,i){var ph=(ct*.5+i*.37)%2.4;var v=ph<.3?Math.sin(ph/.3*Math.PI):0;e.setAttribute('opacity',(v*Math.max(0,curP-.5)*1.6).toFixed(3))});
  raf=requestAnimationFrame(loop)}
 function kick(){if(!raf&&vis&&!RM)raf=requestAnimationFrame(loop)}
 if('IntersectionObserver' in window)new IntersectionObserver(function(en){vis=en[0].isIntersecting;if(vis)kick()}).observe(fig);
 document.addEventListener('visibilitychange',kick);
 measure();
 clouds.forEach(function(c){c.setAttribute('transform','translate('+c.dataset.x+' '+c.dataset.y+')')});
 addEventListener('resize',function(){measure();apply()});
 window.addEventListener('hashchange',function(){measure();apply()});
 t=-1;setT(.32);kick();
 window.__sun={set:function(v){anim=function(){};t=-1;setT(v)},get:function(){return t}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
