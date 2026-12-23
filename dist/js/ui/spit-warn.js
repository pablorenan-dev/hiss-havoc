'use strict';
// Aviso do cuspe da Cuspidora (a cobra azul), 1.28: som de cuspe na hora que ela lança e, se ela está fora
// da tua visão (do lado ou atrás), uma setinha em volta da mira apontando de onde o cuspe vem, enquanto ele
// voa. A seta acompanha quando tu vira.
const spitWarns=[];
let spitWarnBox=null;
function spitWarnInit(){
 if(spitWarnBox)return;
 spitWarnBox=document.createElement('div');spitWarnBox.id='spitWarns';document.body.appendChild(spitWarnBox);
 const st=document.createElement('style');
 st.textContent='#spitWarns{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:6}'+
  '#spitWarns .spit-arrow{position:absolute;left:-18px;top:-18px;width:0;height:0;border-left:18px solid transparent;border-right:18px solid transparent;border-bottom:28px solid #7fd4ff;'+
  'filter:drop-shadow(0 0 3px #0a2a40) drop-shadow(0 0 6px rgba(105,192,240,.8));transition:opacity .15s}'+
  'body:not([data-state="live"]) #spitWarns{display:none}';
 document.head.appendChild(st);
 setInterval(spitWarnTick,33);
}
function spitWarn(src,duration){
 try{if(typeof sfxNamed==='function')sfxNamed('spit',.7,.95+Math.random()*.15,src[0],src[2])}catch{}
 spitWarnInit();
 const el=document.createElement('div');el.className='spit-arrow';spitWarnBox.appendChild(el);
 spitWarns.push({x:src[0],z:src[2],until:clock+Math.max(1.4,(duration||1)+.3),el});
}
function spitWarnTick(){
 if(!spitWarns.length)return;
 const r=Math.min(innerWidth,innerHeight)*.2;
 for(let i=spitWarns.length-1;i>=0;i--){
   const w=spitWarns[i];
   if(clock>=w.until||mode==='intro'||mode==='over'){w.el.remove();spitWarns.splice(i,1);continue}
   let a=Math.atan2(w.x-cam.x,w.z-cam.z)-cam.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));
   const out=Math.abs(a)>.7,beat=1+.15*Math.sin(clock*14),fade=clamp((w.until-clock)/.3,0,1);
   w.el.style.opacity=out?String(fade):'0';
   w.el.style.transform=`translate(${Math.sin(a)*r}px,${-Math.cos(a)*r}px) rotate(${a}rad) scale(${beat})`;
 }
}
