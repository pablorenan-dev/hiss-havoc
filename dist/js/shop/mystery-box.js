'use strict';
// Caixa surpresa: sorteio, cobra dourada, troca de lugar e onda de choque da boomstick.
// ---- Caixa surpresa: the lid opens, weapons flicker as they rise out of the chest and slow down
// until one stays floating. The player has a few seconds to grab it before it sinks back. ----
const boxPool=[1,2,3,4,6,7,8,9,flameId,sawId];
const boxSpin=3.1,boxOffer=7.5,boxClose=.45,jokerSink=4.6,jokerRise=1.4;
// Places the chest can teleport to after a golden snake: the start square, the inner ring road,
// behind the School and the Station, and the north corners near the Chapel.
const boxSites=[[0,-9.72,0],[-20,-6,Math.PI],[-30,-35,0],[30,-35,0],[-40,30,0],[40,30,0],[20,-6,Math.PI]];
let boxRolls=0,boxSiteIndex=0;
function moveChest(index){
 if(index===undefined){
   const options=boxSites.map((_,i)=>i).filter(i=>i!==boxSiteIndex&&chestSiteOpen(i));
   index=options[Math.floor(Math.random()*options.length)];
 }
 const [x,z,yaw]=boxSites[index];
 chestSite.yaw=yaw;
 boxSiteIndex=index;boxRolls=0;
 chestSite.bounds.open=true;
 chestSite.x=x;chestSite.z=z;
 const saved=blockers;blockers=mapBlockers;chestSite.bounds=hitbox(x,z,1.32,.86,.82);blockers=saved;
 Object.assign(chestSite.label,{x,z});
 Object.assign(chestSite.light,{x,z});lightMap=null;
 resetNavigation();
}
const boxBlurb={
 [flameId]:'Lança-chamas de curto alcance. Queima todas as cobras no cone e deixa elas pegando fogo.',
 [sawId]:'Dispara serras que cortam todas as cobras em linha e ricocheteiam nas paredes.',
 5:'Rara! Plasma com dano em área.'
};
function takeBoxWeapon(){
 const selected=boxDraw.selected,cap=guns[selected].cap;
 const startingReserve=baseReserve(selected);
 const empty=Array.from({length:slotLimit()},(_,index)=>index).find(index=>index!==active&&!slots[index]);
 const slot=empty??active;
 boxDraw={phase:'close',t:0,selected,lift:boxDraw.lift};
 if(slot===active){stopReloadSound();weapon=selected;ammo=cap;reserve=startingReserve;packed=false;reloading=reloadTotal=0;weaponSwap={index:slot,elapsed:.14,swapped:true}}
 else {slots[slot]={weapon:selected,ammo:cap,reserve:startingReserve,packed:false};equipSlot(slot)}
 sfxNamed('coffin',.6,1.1);sound(660,.08,'triangle');sound(990,.14,'triangle');
 hud();
}
function boxLift(){
 // Height of the floating weapon above the chest lid line.
 if(!boxDraw)return 0;
 const {phase,t}=boxDraw;
 if(phase==='spin')return .62*easeMotion(t/boxSpin*1.35);
 if(phase==='ready')return .62+.04*Math.sin(t*2.4)-.5*easeMotion((t-(boxOffer-3.2))/3.2);
 return (boxDraw.lift??0)*(1-easeMotion(t/.3));
}
function animateBox(dt){
 if(!boxDraw)return;
 boxDraw.t+=dt;
 if(boxDraw.phase==='spin'){
   const u=boxDraw.t/boxSpin;
   if(boxDraw.t>=boxDraw.nextFlip&&u<.97){
     // Flicker between weapons, slowing down towards the end.
     let next=boxDraw.shown;
     while(next===boxDraw.shown)next=[...boxPool,5][Math.floor(Math.random()*(boxPool.length+1))];
     boxDraw.shown=next;
     boxDraw.nextFlip=boxDraw.t+mix(.06,.32,u*u);
     sfxNamed('tick',.35,.9+Math.random()*.4)||sound(520+Math.random()*260,.035,'square');
   }
   if(boxDraw.t>=boxSpin&&boxDraw.joker){
     // 1.28: a cobra dourada não devolve mais os pontos gastos.
     boxDraw={phase:'joker',t:0,lift:boxDraw.lift};
     tell('COBRA DOURADA! A caixa vai mudar de lugar',3);
     // (1.30) risadinha travessa gravada; sem a gravação, o som sintetizado de antes
     if(!(typeof sfxNamed==='function'&&sfxNamed('giggle',.9,1.35))){const raw=sfxRawSound||sound;raw(180,.5,'sawtooth');raw(92,.7,'square')}
   }else if(boxDraw.t>=boxSpin){
     Object.assign(boxDraw,{phase:'ready',t:0,shown:boxDraw.selected});
     tell(guns[boxDraw.selected].name+' · E para pegar',2);sfxNamed('reward',.6,1.1);sound(1010,.25);sound(1520,.18,'triangle');
   }
 }else if(boxDraw.phase==='ready'){
   if(boxDraw.t>=boxOffer){
     boxDraw={phase:'close',t:0,selected:boxDraw.selected,lift:boxLift(),lost:true};
     tell('A caixa levou a arma de volta',1.4);sfxNamed('weird',.5);sound(220,.3,'sawtooth');
   }
 }else if(boxDraw.phase==='joker'){
   const t=boxDraw.t,before=t-dt;
   if(Math.floor(before*2.6)!==Math.floor(t*2.6)&&t<2.2)sound(2400+Math.random()*900,.09,'sawtooth');
   if(before<2.7&&t>=2.7)sound(70,1.6,'sawtooth');
   if(t>=jokerSink){moveChest();boxDraw={phase:'rise',t:0};sfxNamed('magic',.5,.9);sound(330,.3,'triangle');sound(660,.5,'triangle')}
 }else if(boxDraw.phase==='rise'){
   if(boxDraw.t>=jokerRise)boxDraw=null;
 }else if(boxDraw.t>=boxClose){boxDraw=null;sfxNamed('wood',.5);sound(140,.12,'triangle')}
 if(boxDraw&&boxDraw.phase!=='close'&&boxDraw.phase!=='joker'&&boxDraw.phase!=='rise')boxDraw.lift=boxLift();
}
function landingWave(){
 boostLanding=false;
 for(const e of [...mobs]){
   const dx=e.x-cam.x,dz=e.z-cam.z,d=Math.hypot(dx,dz);
   const rise=floorHeight(e.x,e.z)-jumpHeight;
   if(d>6||Math.abs(rise)>1.5||d>.01&&rayBlock([cam.x,jumpHeight+.55,cam.z],[dx/d,0,dz/d])<d)continue;
   if(!damage(e,8*(1-d/8))){e.pushX=dx/(d||1);e.pushZ=dz/(d||1);e.shove=3.2}
 }
 fx.push({x:cam.x,y:floorHeight(cam.x,cam.z)+.12,z:cam.z,r:6,t:.54,life:.54,color:'8eeeff',ring:true});
 sound(65,.36,'sawtooth');
}
