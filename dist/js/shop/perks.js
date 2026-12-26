'use strict';
// Bebidas (perks): garrafa, animação de beber, intro, Revive e compra nas bancas (buy).
// ---- Perk drinks: buying a perk hands the player a bottle in its colour; the effect only lands after the last gulp ----
const brews={
 0:{color:'d8323f',deep:'8e1622',cap:'f0c75a',label:'f4e6d0',icon:'♥',tag:'Vida máxima 160',shape:'cola'},
 1:{color:'35b862',deep:'1b6e39',cap:'e8eef0',label:'eaf6e0',icon:'⟳',tag:'Recarga 45% mais rápida',shape:'cola'},
 4:{color:'eea12f',deep:'9c5d10',cap:'4a3020',label:'fff1d2',icon:'⁑',tag:'Dois projéteis por bala',shape:'stubby'},
 5:{color:'9b55d6',deep:'54247e',cap:'d8b45a',label:'efe2fb',icon:'♞',tag:'Terceiro slot de arma',shape:'flask'},
 6:{color:'3fa6ec',deep:'1a5a8c',cap:'f4f4f4',label:'e4f2fc',icon:'✚',tag:'Volta do chão uma vez',shape:'cola'},
 7:{color:'27c2ad',deep:'11685c',cap:'e8d06a',label:'ddf8f2',icon:'»',tag:'Stamina máxima 155',shape:'vial'},
 8:{color:'7fe08f',deep:'2f7a3c',icon:'☣',tag:'Três cargas de spray'},
 9:{color:'7d9fe0',deep:'34508c',icon:'⛨',tag:'25% menos dano'},
 10:{color:'8fd6f0',deep:'2f6f8a',icon:'◈',tag:'Cinco granadas de pulso'}
};
const drinkable=id=>!!brews[id]?.shape;
const drinkDuration=2.05,drinkGulp=1.42;
let drink=null;
function grantPerk(id){
 perks.add(id);
 if(id===0)maxHP=hp=160;if(id===7)stamina=maxStamina();
 if(id===antiCreeperId)antiCreeperCharges=3;
 if(id===grenadeId)grenades=grenadeLimit();
 showPerkIntro(id);hud();
}
function startDrink(id){
 stopReloadSound();reloading=reloadTotal=0;aimed=false;
 drink={id,t:0,popped:false,granted:false,gulps:0};
 tell(offers[id].name+' · bebendo…',1.3);
}
function updateDrink(dt){
 if(!drink)return;
 const before=drink.t;drink.t+=dt;const t=drink.t;
 if(before<.56&&t>=.56){if(!sfxNamed('pop',.6,1))sfxNamed('lock',.5,1.3);sound(1250,.05,'square');sound(620,.09,'triangle')}
 for(let k=0;k<3;k++){const g=.98+k*.15;if(before<g&&t>=g&&!sfxNamed('gulp',.6,1.02-k*.05))sound(150-k*12,.11,'sine')}
 if(!drink.granted&&t>=drinkGulp){drink.granted=true;grantPerk(drink.id);sfxNamed('reward',.6);sound(990,.18);sound(1480,.24,'triangle')}
 if(before<1.62&&t>=1.62&&!sfxNamed('clink',.35,.9))sound(240,.07,'triangle');
 if(t>=drinkDuration)drink=null;
}
// How far the weapon is pushed down out of view while drinking (0..1).
function drinkLowered(){
 if(!drink)return 0;
 return span(drink.t,0,.26)*(1-span(drink.t,1.58,1.98));
}
// Bottle path: [time, base position, axis from the base to the neck]. The neck swings towards the mouth to drink.
// No gole o gargalo aponta pra boca (logo abaixo e à frente da câmera) e o fundo da garrafa sobe na frente da vista.
const bottleKeys=[[.16,[.36,-1.0,.56],[-.25,1,.05]],[.44,[.21,-.37,.55],[-.06,1,0]],[.64,[.19,-.35,.53],[-.03,1,-.04]],
 [.92,[.15,.15,.52],[-.24,-.64,-.73]],[1.40,[.14,.17,.50],[-.22,-.68,-.70]],[1.68,[.48,-.85,.55],[.4,.6,-.4]]];
function bottlePose(t){
 const k=bottleKeys;let base=k[0][1],axis=k[0][2];
 if(t>k[k.length-1][0]){base=k[k.length-1][1];axis=k[k.length-1][2]}
 else for(let i=1;i<k.length;i++)if(t<=k[i][0]&&t>k[0][0]){
   const a=k[i-1],b=k[i],u=easeMotion((t-a[0])/(b[0]-a[0]));
   base=lerp3(a[1],b[1],u);axis=lerp3(a[2],b[2],u);break;
 }
 return {base,axis:norm3(axis)};
}
function drawBottle(){
 if(!drink||drink.t<.16||drink.t>1.68)return;
 const geom=[];layer=geom;
 const t=drink.t,b=brews[drink.id],{base}=bottlePose(t);let {axis}=bottlePose(t);
 if(t>.92&&t<1.40)axis=norm3(add3(axis,[0,Math.sin((t-.92)*TAU/.16)*.06,0]));
 const shape=b.shape,r=shape==='flask'?.072:shape==='stubby'?.062:shape==='vial'?.038:.05;
 const h=shape==='flask'?.13:shape==='stubby'?.15:shape==='vial'?.23:.21;
 const neckR=shape==='vial'?.017:.02,neckL=shape==='stubby'?.05:.075;
 const level=1-span(t,.95,1.38),tipped=axis[1]<-.2,glass='3d4a55';
 const up=[0,1,0],at=y=>[0,y,0];
 // Liquid sits at whichever end points down.
 const lo=tipped?h*(1-level):0,hi=tipped?h:h*level;
 if(shape==='flask'){
   blob(0,h*.5,0,r,h*.55,r,level>.02?b.color:glass,10,6);
   if(level>.02)blob(0,h*.5+(tipped?.01:-.01),0,r*.82,h*.44,r*.82,b.deep,8,4);
 }else{
   if(lo>0)limb(at(0),at(lo),r,r,glass,10);
   if(hi>lo+.002)limb(at(lo),at(hi),r,r,b.color,10);
   if(hi<h)limb(at(hi),at(h),r,r,glass,10);
   limb(at(0),at(.012),r*1.03,r*1.03,b.deep,10);
   limb(at(h*.36),at(h*.68),r*1.06,r*1.06,b.label,10);
   limb(at(h*.47),at(h*.57),r*1.08,r*1.08,b.color,10);
   limb(at(h*.60),at(h*.64),r*1.075,r*1.075,b.deep,10);
 }
 const shoulder=shape==='flask'?h*1.02:h;
 limb(at(shoulder),at(shoulder+.045),shape==='flask'?neckR*1.4:r,neckR,tipped&&level>.02?b.color:glass,10);
 limb(at(shoulder+.045),at(shoulder+.045+neckL),neckR,neckR*1.05,tipped&&level>.02?b.color:glass,8);
 const top=shoulder+.045+neckL;
 limb(at(top-.008),at(top+.004),neckR*1.35,neckR*1.35,b.deep,8);
 if(t<.56)limb(at(top),at(top+.022),neckR*1.4,neckR*1.3,b.cap,10);
 // Glass highlight streak.
 face([[-r*.55,h*.12,-r*.86],[-r*.35,h*.12,-r*.95],[-r*.35,h*.9,-r*.95],[-r*.55,h*.9,-r*.86]],'ffffff',1.15);
 // Mão de bolinha com luva (igual às das armas) segurando o corpo da garrafa.
 blob(r+.045,h*.30,-.005,.068,.074,.066,'33363c',9,5);
 blob(r+.03,h*.30+.03,-.035,.04,.032,.04,'4a4f58',7,4);
 limb(at(h*.30-.075).map((v,i)=>v+[r+.06,0,-.005][i]),at(h*.30-.11).map((v,i)=>v+[r+.07,0,-.005][i]),.058,.056,'1d1f23',8);
 const R=[1,-.6,.2],side=norm3(add3(R,axis,-(R[0]*axis[0]+R[1]*axis[1]+R[2]*axis[2])));
 const depthAxis=[side[1]*axis[2]-side[2]*axis[1],side[2]*axis[0]-side[0]*axis[2],side[0]*axis[1]-side[1]*axis[0]];
 const place=v=>[base[0]+side[0]*v[0]+axis[0]*v[1]+depthAxis[0]*v[2],base[1]+side[1]*v[0]+axis[1]*v[1]+depthAxis[1]*v[2],base[2]+side[2]*v[0]+axis[2]*v[1]+depthAxis[2]*v[2]];
 for(const part of geom)part.v=part.v.map(place);
 const cuff=place([r+.07,h*.30-.11,-.005]);
 const elbow=[cuff[0]+.34,cuff[1]-.55,Math.max(.32,cuff[2]-.12)];
 limb(elbow,cuff,.074,.06,'46546b',8);
 // The cap pops off with a flick and spins away.
 if(t>=.56&&t<1.1){
   const k=t-.56,neck=place(at(top));
   const c=[neck[0]+.55*k,neck[1]+1.5*k-4.9*k*k,neck[2]+.25*k],s=.024;
   blob(c[0],c[1],c[2],s,s*.6,s,b.cap,6,3);
 }
 projectLayer(geom);
}
function showPerkIntro(id){
 const el=$('perkIntro'),b=brews[id];
 if(!el||!b)return;
 el.style.setProperty('--perk','#'+b.color);el.style.setProperty('--perk-deep','#'+b.deep);
 const icon=HUD_PERK_ICON[id];
 el.querySelector('i').innerHTML=icon?hudIcon(icon):b.icon;
 el.querySelector('strong').textContent=offers[id].name.toUpperCase();
 el.querySelector('em').textContent=b.tag;
 el.classList.remove('active');void el.offsetWidth;el.classList.add('active');
}
function playRevive(){
 const effect=$('reviveEffect'),arena=$('arena');
 effect.classList.remove('active');arena.classList.remove('reviving');void effect.offsetWidth;
 effect.classList.add('active');arena.classList.add('reviving');
 sfxNamed('coins',.6);sound(70,.5,'sine');setTimeout(()=>{sfxNamed('machine',.5,1.2);sound(523,.16,'triangle');sound(784,.3,'triangle')},620);setTimeout(()=>sound(1046,.4),900);
 const y=floorHeight(cam.x,cam.z)+.08;
 for(let i=0;i<3;i++)fx.push({x:cam.x,y:y+i*.25,z:cam.z,r:3.2+i*1.4,t:.55+i*.12,life:.55+i*.12,color:i?'9fe3ff':'e9fbff',ring:true});
}
function buy(){
 if(mode!=='live'||!near)return;
 if(near.fixture){activateFixture(near);return}
 const id=near.id;
 if(id===grenadeId&&perks.has(grenadeId)){
   if(grenades>=grenadeLimit()){tell('Granadas cheias');return}
   if(points<pulseRefillCost){tell('Faltam '+(pulseRefillCost-points)+' pontos');return}
   points-=pulseRefillCost;grenades=grenadeLimit();tell('Granadas repostas');hud();return;
 }
 if(drink||vestRun)return;
 if(castleBuy(id))return;
 if(id===3&&weaponSwap)return;
 if(id===3&&papRun){papTake();return}          // (1.32) a arma está na máquina: E pega quando ela sai
 if(id===2&&papRun)return;
 if(id===2&&boxDraw){if(boxDraw.phase==='ready')takeBoxWeapon();else if(boxDraw.phase==='spin')tell('A caixa está girando');else if(boxDraw.phase!=='close')tell('A caixa está mudando de lugar');return}
 if(id===3){
   if(packed){tell('Arma já melhorada');return}
   if(points<packCost){tell('Faltam '+(packCost-points)+' pontos');return}
   points-=packCost;papStart(near);hud();return;   // (1.32) a melhoria entra quando o jogador pega a arma de volta (pap-anim.js)
 }
 const {name,cost}=offers[id];
 if(perks.has(id)){tell(id===daggerId?'A adaga já é tua':'Melhoria ativa');return}
 if(points<cost){tell('Faltam '+(cost-points)+' pontos');return}
 points-=cost;
 if(id===2){
   const owned=new Set([weapon,...slots.flatMap((slot,index)=>slot&&index!==active?[slot.weapon]:[])]);
   const choices=boxPool.filter(value=>!owned.has(value));
   const selected=!owned.has(5)&&Math.random()<.045?5:choices[Math.floor(Math.random()*choices.length)];
   boxRolls++;
   const joker=boxRolls>=3&&Math.random()<.3;
   boxDraw={phase:'spin',t:0,selected,shown:boxPool[Math.floor(Math.random()*boxPool.length)],nextFlip:0,joker,paid:cost};
   tell('Caixa girando…',1.45);
 }else{
   if(drinkable(id))startDrink(id);
   else if(id===vestId)vestStart();   // (1.33) a animação de vestir dá o colete no meio (pap-anim.js)
   else{grantPerk(id);tell(name+' ativa')}
 }
 sound(880,.22);hud();
}
