'use strict';
// Dano no jogador: rasgos de garra, mordida, alcance de perigos no chão e visibilidade.
// Rasgos de garra na tela a cada dano: 3 ou 4 cortes irregulares que aparecem num golpe e somem.
function addSlash(amount=32){
 const box=$('slashes');if(!box)return;
 // (1.27) cada pancada também deixa um respingo de sangue em pixel na beirada da tela
 if(typeof bloodEnabled!=='undefined'&&bloodEnabled&&typeof paintBloodSplat==='function'){const ov=$('screenGore');if(ov){const s=paintBloodSplat(amount>=40),edge=Math.random()<.5,size=9+Math.random()*8;s.className='gore-splat px'+(amount>=40?' wet':'');s.style.left=(edge?(Math.random()<.5?2+Math.random()*12:74+Math.random()*12):10+Math.random()*70)+'%';s.style.top=(edge?10+Math.random()*60:Math.random()<.5?2+Math.random()*10:70+Math.random()*12)+'%';s.style.width=size+'vmin';s.style.height=(size*1.15)+'vmin';ov.appendChild(s);while(ov.childElementCount>20)ov.firstElementChild.remove()}}
 while(box.children.length>3)box.firstChild.remove();
 const claws=amount>=45?4:3,r=(a,b)=>a+Math.random()*(b-a);let body='';
 for(let c=0;c<claws;c++){
   const y0=12+c*(36/(claws-1))+r(-3,3),bend=r(-6,6),W=r(5.5,8.5),top=[],bot=[],inner=[];
   for(let i=0;i<=14;i++){
     const t=i/14,x=4+t*92+r(-.6,.6),y=y0+bend*Math.sin(Math.PI*t)+(t-.5)*r(4,8),w=W*Math.sin(Math.PI*Math.min(1,t*1.15))**.7*(.75+Math.random()*.4)+.15;
     top.push([x,y-w/2]);bot.unshift([x,y+w/2]);inner.push([x,y-w*.12],[x,y+w*.12]);
   }
   const pts=a=>a.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
   body+='<polygon points="'+pts([...top,...bot])+'" fill="#4a0007" opacity=".92"/>';
   body+='<polygon points="'+pts([...top.map(([x,y])=>[x,y+.7]),...bot.map(([x,y])=>[x,y-.7])])+'" fill="#b3121f"/>';
   body+='<polyline points="'+pts(top.map(([x,y],i)=>[x,(y+bot[bot.length-1-i][1])/2]))+'" fill="none" stroke="#ff6b5e" stroke-width=".7" opacity=".8"/>';
   for(let d=0;d<2;d++){const x=r(25,80),y=y0+bend*Math.sin(Math.PI*(x-4)/92)+2,l=r(3,9);body+='<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'q.9 '+(l*.6).toFixed(1)+' 0 '+l.toFixed(1)+'" stroke="#8d0b16" stroke-width="1.1" fill="none" stroke-linecap="round"/>'}
 }
 const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
 el.setAttribute('viewBox','0 0 100 60');el.setAttribute('aria-hidden','true');el.innerHTML=body;
 el.style.left=r(22,78)+'%';el.style.top=r(25,72)+'%';el.style.setProperty('--rot',r(-50,50).toFixed(0)+'deg');
 el.addEventListener('animationend',()=>el.remove());
 box.appendChild(el);
}
function wound(message,amount=32){if(inv>0||mode!=='live')return;if(demoMode){damageFlash=.15;inv=.75;sound(98,.1,'triangle');addSlash(amount);return}regenDelay=5.5;hp=Math.max(0,hp-amount*woundScale(round)*(perks.has(vestId)?.75:1));damageFlash=.46;inv=.75;sfxNamed('hit',.6,.75);sound(98,.19,'triangle');addSlash(amount);hud();if(typeof hitFx==='function')hitFx(message);if(!hp&&(infiniteRevive||perks.delete(6))){hp=Math.ceil(maxHP*.65);inv=3;hud();tell('REVIVE · DE VOLTA',2);
 playRevive();return}if(!hp&&typeof campBottleRevive==='function'&&campBottleRevive()){hud();return}if(!hp){setMode('over');tell('Fim de jogo · Onda '+round,999)}}
// Ground hazards reach only as high as their radius, using the closest point on the player.
function hazardDistance(x,y,z){
 const targetY=clamp(y,jumpHeight+.20,jumpHeight+1.68);
 const dx=cam.x-x,dy=targetY-y,dz=cam.z-z;
 const distance=Math.hypot(dx,dy,dz);
 if(distance<.001)return 0;
 const blocked=rayBlock([x,y,z],[dx/distance,dy/distance,dz/distance])<distance-.045;
 return blocked?Infinity:distance;
}
function canBite(e){
 const head=parts(e).h[1],reach=.49*breeds[e.type].size;
 return jumpHeight+.20<=head+reach&&jumpHeight+1.68>=head-reach;
}
function visible(e){
 const dx=e.x-cam.x,dz=e.z-cam.z,dy=floorHeight(e.x,e.z)+.65-cam.y,d=Math.hypot(dx,dy,dz);
 const pitch=cam.pitch;
 const forward=(dx*Math.sin(cam.yaw)+dz*Math.cos(cam.yaw))*Math.cos(pitch)+dy*Math.sin(pitch);
 return forward>d*(aimed?.84:.62)&&rayBlock([cam.x,cam.y,cam.z],[dx/d,dy/d,dz/d])>=d-.35;
}
