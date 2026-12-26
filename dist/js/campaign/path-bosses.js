'use strict';
// Modo história (1.27): os chefes novos do caminho e o enxame de filhotes.
//  - Crocodilo radioativo (Posto): couraça nas costas, a boca é o ponto fraco. Arranca em pingue-pongue
//    (bate na parede, mira e arranca de novo; na última pancada fica tonto), varre com a cauda, deixa lodo
//    verde e, a cada terço da vida, sobe no mirante e faz chover ácido (abrigo: bombas e toldo da oficina).
//  - Cobra-cérebro (Escola): pequena e esperta. Guarda pra que lado tu foge e mira lá; some e aparece
//    atrás de ti, solta ondas mentais (pula!) e cria cópias falsas quando está perdendo.
//  - Filhotes: cobrinhas pequenas e rápidas que a Mãe-Saltante chama em bando.

const miniId=9; // raça nova (Filhote); entra em breeds no installPathHooks, depois do rules.js
const crocSpot=[33,-15.5],brainSpot=[-30,-13]; // (1.27) o crocodilo nascia dentro do carro parado do Posto

function campStartPathBoss(id,scale){
 if(id==='croc'){
   const e=campMakeBoss('croc',crocSpot[0],crocSpot[1],Math.round(950*scale));
   Object.assign(e,{cdCharge:3,cdTail:2,cdPuddle:2,cdSpit:5,dives:0,mouth:0,bounce:0,swim:0});
   camp.acid=null;
   campSay('RÁDIO · …um crocodilo. Verde. Brilhando. O couro dele parece pedra.',5.5);
   tell('O POSTO · CROCODILO RADIOATIVO',2.8);
 }else{
   const e=campMakeBoss('brain',brainSpot[0],brainSpot[1],Math.round(400*scale)); // (1.27) era 820: bem difícil demais; (1.35) 560→400: menos vida, mais difícil de achar e de acertar
   Object.assign(e,{cdBolt:2.5,cdBlink:9,cdPulse:9,blinks:0,clones:false,nextBlink:e.maxHp*.75});
   camp.brainMem={left:1,right:1,still:0,jumps:0,lastSide:0,said:false};
   campSay('RÁDIO · …é pequena. Mas o cérebro dela é maior que a cabeça. E ela está prestando atenção em ti.',5.5);
   tell('A ESCOLA · A COBRA-CÉREBRO',2.8);
 }
 sound(70,1,'sawtooth');sound(105,.8,'triangle');
 campObjective();campPlayEncounterIntro(id);
}
function campPathBossCleanup(){
 camp.acid=null;
 for(const m of [...mobs])if(m.brainClone||m.type===miniId)mobs.splice(mobs.indexOf(m),1);
 camp.brainMem=null;
}
// Dano: o crocodilo só sente de frente (na boca) ou tonto; a cérebro não sente nada enquanto some.
function campPathDamageMul(e){
 if(e.campKind==='croc'){
   if(e.act==='crocStun')return 1.8;
   if(e.act==='crocSpew'||e.act==='crocRear')return .7; // lá em cima, de barriga e boca pro céu
   const a=Math.atan2(cam.x-e.x,cam.z-e.z),front=Math.cos(a-(e.heading??0))>.55;
   // (1.36) abrindo a boca pra cuspir a bola, dentro da boca dói mais ainda
   if(front&&e.act==='crocSpit'&&e.mouth>.3)return 2.2;
   if(front&&(e.mouth>.3||e.act==='crocWind'))return 1.5;
   campArmorHint(e,'');
   return front?.45:.2;
 }
 if(e.campKind==='brain')return e.act==='brainBlink'?0:1;
 return 1;
}
const crocFace=(e,x,z,dt,k)=>{e.heading=turnTo(e.heading??0,Math.atan2(x-e.x,z-e.z),dt*k)};
// (1.27, refeito) Duas coisas grandes:
//  · Investida em pingue-pongue: ele arranca, bate na parede, mira de novo e arranca outra vez, de três
//    a cinco vezes seguidas. Só na última pancada ele fica tonto (e aí a couraça abre).
//  · Chuva ácida: a cada terço da vida ele sobe a rampa do mirante do Posto, se ergue lá em cima e vomita
//    lodo pro céu. Cai ácido no Posto inteiro e na rua da frente; quem fica no descoberto se queima.
//    Dá pra se abrigar embaixo da cobertura das bombas ou do toldo da oficina.
const crocDeck={x:40.5,z:-12.6},crocRamp={x:40.5,z:-27.6};          // alto do mirante (3,2 m) e o pé da rampa
const crocRain={x0:8.5,x1:46.5,z0:-39.5,z1:2};                     // onde a chuva cai
const crocShelters=[{x0:14.7,x1:23.3,z0:-16.7,z1:-10.3},{x0:24.2,x1:35.8,z0:-19.2,z1:-16.2}]; // bombas · toldo da oficina
function crocUnderRoof(x,z){return crocShelters.some(r=>x>r.x0+.15&&x<r.x1-.15&&z>r.z0+.15&&z<r.z1-.15)}
function crocInRain(x,z){return x>crocRain.x0&&x<crocRain.x1&&z>crocRain.z0&&z<crocRain.z1}
function crocAim(e,lead){const t=lead?.35:0;return Math.atan2(cam.x+velocityX*t-e.x,cam.z+velocityZ*t-e.z)}
// (1.30) Investida com caminho. Com linha livre ele investe reto. Com parede no meio ele procura uma tabela:
// uma parede onde bater e, dali, ter linha livre até o jogador; no quique ele mira de novo em onde o jogador
// ESTÁ agora (não onde estava quando planejou), então não erra a volta. Sem tabela nenhuma ele não desiste:
// corre pela grade até ter linha ou tabela e investe na hora, com um aviso curto.
function crocRay(x,z,a,max){const sx=Math.sin(a),sz=Math.cos(a);let d=0;while(d<max){const nx=x+sx*(d+.35),nz=z+sz*(d+.35);if(blocked(nx,nz,1.1))return {x:x+sx*d,z:z+sz*d,d,hit:true};d+=.35}return {x:x+sx*max,z:z+sz*max,d:max,hit:false}}
function crocClear(x,z,tx,tz){const a=Math.atan2(tx-x,tz-z),L=Math.hypot(tx-x,tz-z),r=crocRay(x,z,a,L);return !r.hit||r.d>L-1.3}
function crocTarget(lead){const t=lead?.3:0;return [cam.x+velocityX*t,cam.z+velocityZ*t]}
function crocPlan(e,lead){
 const [tx,tz]=crocTarget(lead);
 if(crocClear(e.x,e.z,tx,tz))return {dir:Math.atan2(tx-e.x,tz-e.z),bank:false};
 let best=null;
 for(let i=0;i<64;i++){
   const a=i/64*TAU,h=crocRay(e.x,e.z,a,24);if(!h.hit||h.d<1.5)continue;
   const leg=Math.hypot(tx-h.x,tz-h.z);if(leg<2.5||leg>24||!crocClear(h.x,h.z,tx,tz))continue;
   const back=Math.atan2(tx-h.x,tz-h.z)-(a+Math.PI),turn=Math.abs(Math.atan2(Math.sin(back),Math.cos(back)));
   const cost=h.d+leg+turn*2;if(!best||cost<best.cost)best={dir:a,bank:true,cost};
 }
 return best;
}
// (1.36) Volta pro mirante "nadando" no chão: afunda até só as costas e os olhos aparecerem, vai bem mais rápido e
// deixa um rastro largo de radiação. Antes, longe demais, a grade de navegação não achava caminho, o tempo
// acabava e ele ia em linha reta atravessando parede. Agora sem caminho ele mergulha inteiro e sobe no pé da rampa.
function crocTrail(e){
 const last=e.trailAt;if(last&&Math.hypot(e.x-last[0],e.z-last[1])<1.1)return;
 e.trailAt=[e.x,e.z];
 sludge.push({x:e.x,z:e.z,t:.3,life:9,r:1.35+Math.random()*.25,spin:Math.random()*TAU});
 if(sludge.length>140)sludge.shift();
 const y=floorHeight(e.x,e.z);
 for(let k=0;k<6;k++){const a=Math.random()*TAU,sp=1+Math.random()*2;radDrips.push({x:e.x+Math.sin(e.heading)*1.6,y:y+.2,z:e.z+Math.cos(e.heading)*1.6,vx:Math.sin(a)*sp,vy:1.5+Math.random()*2,vz:Math.cos(a)*sp,r:.06,t:0})}
 fx.push({x:e.x,y:y+.08,z:e.z,t:.45,life:.45,r:1.6,color:'9dff3a',ring:true});
}
function crocSwim(e,dt){
 if(e.dig){
   // Sem caminho: some no chão, reaparece no pé da rampa.
   e.dig+=dt;e.sink=Math.min(1,.19+e.dig*1.6);
   if(e.dig>.6&&!e.dug){e.dug=true;e.x=crocRamp.x;e.z=crocRamp.z-2.2;e.heading=0;e.trailAt=null;sfxCampAt('mineBoom',e.x,e.z)}
   if(e.dug){e.sink=Math.max(.19,1-(e.dig-.6)*2);if(e.dig>1.1){e.dig=0;e.dug=false}}
   return;
 }
 e.swim=Math.min(1,(e.swim||0)+dt*3);e.sink=.19*e.swim;
 const bx=e.x,bz=e.z;
 slither(e,crocRamp.x,crocRamp.z,15,dt);
 e.phase+=dt*6;
 crocTrail(e);
 const moved=Math.hypot(e.x-bx,e.z-bz);
 e.stuckT=moved<dt*1.5?(e.stuckT||0)+dt:0;
 e.swimSnd=(e.swimSnd||0)-dt;if(e.swimSnd<=0){e.swimSnd=.32;sound(55+Math.random()*15,.3,'sawtooth');if(typeof radNoise==='function')radNoise(.3,'lowpass',700,160,.12,.6)}
 if(e.stuckT>.8){e.dig=.001;e.stuckT=0}
}
function crocSurface(e,dt){if(e.dig)return;e.swim=Math.max(0,(e.swim||0)-dt*4);e.sink=.19*e.swim}
// (1.36) Bola de radiação: reta e rápida, tira bastante vida e deixa lento. Não tem rebate: no parry ela estoura na cara.
function crocSpitBall(e){
 const c=campCrocParts(e).h,src=[c[0],c[1]+.1,c[2]];
 const tx=cam.x+velocityX*.25,tz=cam.z+velocityZ*.25,len=Math.hypot(tx-src[0],tz-src[2]);
 venom.push({src,x:tx,z:tz,endY:floorHeight(tx,tz)+.9,t:0,duration:clamp(len/30,.22,.95),from:e,rad:'croc',croc:true,arc:.35,color:'7dff2a',ring:'b6ff3a',radius:1.5,size:1.7});
 sound(120,.35,'sawtooth');sound(240,.2,'square');if(typeof radNoise==='function')radNoise(.35,'bandpass',1400,400,.22,1.2);
 fx.push({x:src[0],y:src[1],z:src[2],t:.3,life:.3,r:.8,color:'b6ff3a',plasma:true});
}
function crocHunt(e){e.act='move';e.bounce=0;e.banking=false;e.hunt=4;e.planT=0;e.cdCharge=Math.min(e.cdCharge||0,0)}
function crocStartCharge(e,lead){
 const plan=crocPlan(e,lead)||(lead&&crocPlan(e,false));
 if(!plan){crocHunt(e);return false}
 e.act='crocCharge';e.actT=1.9;e.dir=plan.dir;e.heading=e.dir;e.banking=plan.bank;return true;
}
function crocStartAcid(e){
 e.act='crocClimb';e.actT=5;e.climb=0;e.bounce=0;e.mouth=0;
 sound(110,.6,'sawtooth');sfxCampAt('tongueAim',e.x,e.z);
}
function campCrocAcidTick(dt){
 const a=camp.acid;if(!a)return;
 if(clock>a.until){camp.acid=null;return}
 a.fade=Math.min(1,(a.fade||0)+dt*1.5);
 // gotas caindo em volta do jogador (só o desenho) e respingos no chão
 a.splash=(a.splash||0)-dt;
 if(a.splash<=0){a.splash=.05;for(let k=0;k<3;k++){const x=cam.x+(Math.random()-.5)*22,z=cam.z+(Math.random()-.5)*22;if(!crocInRain(x,z)||crocUnderRoof(x,z))continue;fx.push({x,y:floorHeight(x,z)+.05,z,t:.25,life:.25,r:.35,color:'8aff4a',ring:true})}}
 a.hiss=(a.hiss||0)-dt;
 if(a.hiss<=0){a.hiss=.32;try{if(!muted&&audio&&typeof noiseBurst==='function')noiseBurst(audio.currentTime,.36,'highpass',4200,5600,.05*a.fade,.6,.05)}catch{}}
 if(Math.random()<dt*2){const x=mix(crocRain.x0+2,crocRain.x1-2,Math.random()),z=mix(crocRain.z0+2,crocRain.z1-2,Math.random());if(!crocUnderRoof(x,z)&&!blocked(x,z,.6))sludge.push({x,z,t:.2,life:6,r:.8,spin:Math.random()*TAU})}
 // no descoberto, queima
 const exposed=crocInRain(cam.x,cam.z)&&!crocUnderRoof(cam.x,cam.z)&&!camp.inCrypt&&!camp.space;
 a.exposed=exposed;
 if(exposed){a.burnT=(a.burnT||0)-dt;if(a.burnT<=0){a.burnT=.6;wound('',9);damageFlash=Math.max(damageFlash,.25)}}
}
function campCrocThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);e.mouth=Math.max(0,e.mouth-dt*1.5);
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01,frac=e.hp/e.maxHp;
 const maxBounce=frac<.4?5:frac<.7?4:3;
 switch(e.act){
   case 'crocWind':
     crocFace(e,cam.x,cam.z,dt,2.6);e.mouth=1;e.phase+=dt*6;e.actT-=dt;
     if(e.actT<=0&&crocStartCharge(e,true)){sound(90,.6,'sawtooth');sfxCampAt('tongueLash',e.x,e.z)}
     return;
   case 'crocCharge':{
     e.actT-=dt;e.phase+=dt*22;
     // acerta antes de testar a parede: com o jogador encostado numa parede, ele morde e não fica tonto
     if(dist<1.9&&jumpHeight<1){wound('',30);bossKnock={x:Math.sin(e.dir)*1.4,z:Math.cos(e.dir)*1.4,t:.35};e.act='move';e.bounce=0;e.cdCharge=3;return}
     const sp=(15+e.bounce*1.2)*dt,nx=e.x+Math.sin(e.dir)*sp,nz=e.z+Math.cos(e.dir)*sp;
     // (1.35) no dash ele não escala barranco: subida mais íngreme que ~40° conta como parede (a rampa do mirante tem ~20°)
     const look=.7,ax=e.x+Math.sin(e.dir)*look,az=e.z+Math.cos(e.dir)*look,steep=floorHeight(ax,az)-floorHeight(e.x,e.z)>look*.85;
     const hitWall=blocked(nx,nz,1.1)||steep;
     if(hitWall||e.actT<=0){
       if(hitWall){addPunch(.05,.035,.025);sound(60,.5,'sawtooth');fx.push({x:e.x+Math.sin(e.dir)*1.6,y:.8,z:e.z+Math.cos(e.dir)*1.6,t:.45,life:.45,r:1.5,color:'d8d0c0'})}
       if(hitWall&&e.banking){
         // tabela: bateu onde planejou, mira de novo em onde o jogador está e sai quase sem parar
         e.banking=false;e.bounce++;
         const [tx,tz]=crocTarget(true);
         if(crocClear(e.x,e.z,tx,tz)){e.act='crocBank';e.actT=.14;e.mouth=1;e.dir=Math.atan2(tx-e.x,tz-e.z)}
         else crocHunt(e);
       }else if(e.bounce<maxBounce-1){
         // pingue-pongue: quica, gira pro jogador e arranca de novo
         e.bounce++;e.act='crocBounce';e.actT=hitWall?.32:.42;e.mouth=1;
         if(hitWall)e.heading=e.dir+Math.PI;
       }else if(hitWall&&e.bounce>0&&!crocClear(e.x,e.z,cam.x,cam.z)&&!crocPlan(e,false)){
         crocHunt(e);
       }else if(hitWall&&e.bounce>0){
         e.act='crocStun';e.actT=2.6;e.bounce=0;sound(50,.8,'sawtooth');addPunch(.07,.05,.03);
       }else{e.act='move';e.bounce=0;e.cdCharge=frac<.4?1.6:2.4}
       return;
     }
     e.x=nx;e.z=nz;
     if(Math.random()<dt*8)sludge.push({x:e.x,z:e.z,t:.2,life:5,r:.7,spin:Math.random()*TAU});
     return;
   }
   case 'crocBounce':
     e.actT-=dt;e.phase+=dt*8;crocFace(e,cam.x,cam.z,dt,9);
     if(e.actT<=0&&crocStartCharge(e,e.bounce%2===0))sound(95+e.bounce*8,.4,'sawtooth');
     return;
   case 'crocBank':
     e.actT-=dt;e.phase+=dt*10;e.heading=turnTo(e.heading??0,e.dir,dt*18);
     if(e.actT<=0){e.act='crocCharge';e.actT=1.9;e.heading=e.dir;sound(95+e.bounce*8,.4,'sawtooth')}
     return;
   case 'crocStun':
     e.actT-=dt;e.phase+=dt*3;e.mouth=.6;
     if(e.actT<=0){e.act='move';e.cdCharge=2.5}
     return;
   case 'crocTail':
     e.actT-=dt;e.phase+=dt*10;
     if(e.actT<=0){
       bossWaves.push({x:e.x,z:e.z,t:0,life:.6,r:5.2,hit:false});
       fx.push({x:e.x,y:.2,z:e.z,t:.5,life:.5,r:4.6,color:'9aff5a',ring:true});
       sound(70,.5,'sawtooth');addPunch(.04,.03,.02);e.act='move';e.cdTail=3.5;
     }
     return;
   case 'crocClimb':
     // Sobe a rampa do mirante correndo. (1.34) Mais rápido: 5,6 → 8,4 até o pé da rampa e 6 → 10 rampa acima.
     // Primeiro até o pé da rampa (pela grade de navegação); depois rampa acima, em linha reta.
     e.actT-=dt;e.phase+=dt*10;
     if(e.climb===0){
       crocSwim(e,dt);
       if(!e.dig&&Math.hypot(e.x-crocRamp.x,e.z-crocRamp.z)<1.4)e.climb=1;
       return;
     }
     crocSurface(e,dt);
     {const tx=e.climb===1?crocRamp.x:crocDeck.x,tz=e.climb===1?crocRamp.z:crocDeck.z,ddx=tx-e.x,ddz=tz-e.z,d=Math.hypot(ddx,ddz)||.01,st=Math.min(d,10*dt);
      e.x+=ddx/d*st;e.z+=ddz/d*st;e.heading=turnTo(e.heading??0,Math.atan2(ddx,ddz),dt*8);
      if(d<.3&&e.climb===1)e.climb=2;}
     if(e.climb===2&&Math.hypot(e.x-crocDeck.x,e.z-crocDeck.z)<.4){e.act='crocRear';e.actT=1.1;sound(70,1.1,'sawtooth');sound(140,.8,'triangle');addPunch(.03,.02,.02)}
     return;
   case 'crocSpit':
     e.actT-=dt;e.phase+=dt*3;crocFace(e,cam.x,cam.z,dt,5);e.mouth=1;e.lunge=Math.min(.25,(e.lunge||0)+dt);
     if(!e.spat&&e.actT<=.25){e.spat=true;crocSpitBall(e)}
     if(e.actT<=0){e.act='move';e.lunge=0;e.cdSpit=frac<.4?3.4:4.8}
     return;
   case 'crocRear':
     e.actT-=dt;e.phase+=dt*4;crocFace(e,cam.x,cam.z,dt,2);e.mouth=1;e.lunge=Math.min(.5,(e.lunge||0)+dt*.6);
     if(e.actT<=0){e.act='crocSpew';e.actT=8.5;camp.acid={until:clock+9.5,fade:0};sound(60,1.4,'sawtooth');sfxCampAt('mineBoom',e.x,e.z)}
     return;
   case 'crocSpew':
     // Lá em cima, de boca pro céu: o lodo sobe em jato e cai em chuva.
     e.actT-=dt;e.phase+=dt*3;e.mouth=1;e.lunge=.5;crocFace(e,cam.x,cam.z,dt,1);
     if(Math.random()<dt*14){const y=floorHeight(e.x,e.z)+2.6+Math.random()*3;fx.push({x:e.x+Math.sin(e.heading)*1.6+(Math.random()-.5)*.6,y,z:e.z+Math.cos(e.heading)*1.6+(Math.random()-.5)*.6,t:.5,life:.5,r:.45,color:'8aff4a',plasma:true})}
     if(e.actT<=0){e.act='move';e.lunge=0;e.cdCharge=.6}
     return;
   case 'move':break;
   // Qualquer outra pose (rugido da troca de fase, etc.) só espera o tempo dela.
   default:e.actT=(e.actT||0)-dt;e.phase+=dt*4;if(e.actT<=0)e.act='move';return;
 }
 crocSurface(e,dt);
 e.cdCharge-=dt;e.cdTail-=dt;e.cdPuddle-=dt;e.cdSpit=(e.cdSpit??4)-dt;
 // A cada terço da vida ele sobe no mirante e faz chover ácido.
 if(((e.dives===0&&frac<.66)||(e.dives===1&&frac<.33))&&!camp.acid){e.dives++;crocStartAcid(e);return}
 if(e.cdPuddle<=0){e.cdPuddle=2.4;sludge.push({x:e.x,z:e.z,t:.2,life:7,r:1.1,spin:Math.random()*TAU})}
 const side=Math.abs(Math.sin(Math.atan2(dx,dz)-(e.heading??0)))>.6||Math.cos(Math.atan2(dx,dz)-(e.heading??0))<0;
 if(dist<4.2&&e.cdTail<=0&&side){e.act='crocTail';e.actT=.55;sound(200,.3,'triangle');return}
 if(e.cdSpit<=0&&dist>6&&dist<26&&crocClear(e.x,e.z,cam.x,cam.z)){e.act='crocSpit';e.actT=.85;e.spat=false;sound(80,.6,'sawtooth');return}
 e.hunt=Math.max(0,(e.hunt||0)-dt);e.planT=(e.planT||0)-dt;
 // Testa o caminho de vez em quando (são dezenas de raios); caçando, testa mais vezes.
 if(e.cdCharge<=0&&dist>4&&dist<30&&e.planT<=0){
   e.planT=e.hunt>0?.15:.3;
   if(crocPlan(e,false)){e.act='crocWind';e.bounce=0;e.actT=e.hunt>0?.4:frac<.4?.55:.8;e.hunt=0;sound(140,.5,'sawtooth');sfxCampAt('tongueAim',e.x,e.z);return}
   e.hunt=Math.max(e.hunt,1);
 }
 if(dist>2.2){
   const spd=e.hunt>0?5.4:2.6+(1-frac)*1.4;
   // sem caminho pela grade (jogador num canto que a grade não liga): vai reto, deslizando na parede
   if(pathStep(e,cam.x,cam.z))slither(e,cam.x,cam.z,spd,dt);
   else{const k=Math.min(dist-2.5,spd*dt)/dist;e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*6);move(e,dx*k,dz*k,.9);e.phase+=dt*spd*3.4}
 }else crocFace(e,cam.x,cam.z,dt,1.5);
 if(dist<2.6&&jumpHeight<1){e.mouth=1;if(!bossKnock)bossKnock={x:dx/dist,z:dz/dist,t:.25};if(dist<2.1)wound('',22)}
}
// ---- A cobra-cérebro ----
function campBrainLearn(dt){
 const m=camp.brainMem;if(!m)return;
 const e=mobs.find(x=>x.campKind==='brain'&&x.boss);if(!e)return;
 // De que lado da linha dela tu está andando (esquerda/direita), quanto tempo parado e quantos pulos.
 const a=Math.atan2(cam.x-e.x,cam.z-e.z),sideX=Math.cos(a),sideZ=-Math.sin(a),lat=velocityX*sideX+velocityZ*sideZ;
 if(Math.abs(lat)>2){const s=lat>0?1:-1;if(s>0)m.right+=dt;else m.left+=dt;m.lastSide=s}
 if(Math.hypot(velocityX,velocityZ)<1)m.still+=dt;else m.still=Math.max(0,m.still-dt*2);
 if(!m.said&&Math.max(m.left,m.right)>6&&Math.max(m.left,m.right)>Math.min(m.left,m.right)*2.2){m.said=true}
}
// (1.34) Dois tiros (dela ou das cópias) nunca chegam juntos: cada um espera pelo menos 0,65 s do anterior.
// Antes de atirar, a cabeça de quem vai atirar acende (campBrainWindup), igual na de verdade e nas cópias.
function campBrainBoltReady(e){
 if(clock<(camp.brainBoltNext||0)){e.cdBolt=(camp.brainBoltNext-clock)+.05;return false}
 camp.brainBoltNext=clock+.65;return true;
}
function campBrainWindup(e,dt){
 if(e.cdBolt>.5||e.cdBolt-dt<=-1||e.windAt>clock-.6)return;
 e.windAt=clock;const h=bossParts(Object.assign({},e,{campKind:'brain',boss:true})).h;
 fx.push({x:h[0],y:h[1]+.3,z:h[2],t:.45,life:.45,r:.9,color:'ffb8f0'});sfxCampAt('psyBolt',e.x,e.z);
}
function campBrainBolt(e,fake){
 const m=camp.brainMem||{left:1,right:1,still:0};
 const src=bossParts(e).h,a=Math.atan2(cam.x-e.x,cam.z-e.z),sideX=Math.cos(a),sideZ=-Math.sin(a);
 const bias=(m.right-m.left)/(m.right+m.left+.01),len=Math.hypot(cam.x-src[0],cam.z-src[2]),lead=clamp(len/14,.3,1);
 // Mira onde tu vai estar e puxa pro lado que tu costuma fugir; parado, ela não erra.
 // (1.27) Menos certeira (mira menos à frente e puxa menos pro lado) e com dano e área menores que o veneno comum.
 const x=cam.x+velocityX*lead*.7+sideX*bias*.9,z=cam.z+velocityZ*lead*.7+sideZ*bias*.9;
 venom.push({src,x,z,t:0,duration:clamp(len/13,.6,1.4),from:e,color:'ff7ae0',ring:'ffb8f0',radius:1.1,size:1,dmg:fake?8:16,hitR:fake?1.1:1.5}); // (1.35) mesmo tamanho nas cópias
 sfxCampAt('psyBolt',e.x,e.z);
}
function campBrainThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);e.phase+=dt*4;
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01,frac=e.hp/e.maxHp;
 e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*6);
 if(e.act==='brainBlink'){
   e.actT-=dt;e.sink=Math.min(1,(e.sink||0)+dt*4);
   if(e.actT<=0){
     // Aparece atrás de ti, a uns 9 m, num lugar livre.
     // (1.27) Aparece de lado, onde dá pra ver com o canto do olho (antes era atrás de ti), e espera um pouco antes de atirar.
     for(let k=0;k<16;k++){const side=Math.random()<.5?-1:1,a=cam.yaw+side*(1+Math.random()*.6),r=8+Math.random()*3,x=cam.x+Math.sin(a)*r,z=cam.z+Math.cos(a)*r;if(!blocked(x,z,.9)){e.x=x;e.z=z;break}}
     e.sink=0;e.act='move';e.cdBolt=1.4;fx.push({x:e.x,y:1,z:e.z,t:.5,life:.5,r:1.6,color:'ff7ae0',ring:true});sound(1200,.15,'sine');sound(400,.2,'triangle');
   }
   return;
 }
 // (1.34) Antes de se dividir ela avisa: para, o cérebro brilha forte, um zumbido sobe e um anel rosa fecha em
 // volta do jogador. Só depois as cópias aparecem.
 if(e.act==='brainSplitCharge'){
   e.actT-=dt;
   if(!e.chargeRing&&e.actT<.75){e.chargeRing=1;fx.push({x:cam.x,y:.15,z:cam.z,t:.75,life:.75,r:9,color:'ff7ae0',ring:true,shrink:true})}
   if(e.actT<=0){e.chargeRing=0;campBrainSplit(e,e.splitN)}
   return;
 }
 if(e.act==='brainPulse'){
   e.actT-=dt;
   if(e.actT<=0){bossWaves.push({x:e.x,z:e.z,t:0,life:1.1,r:16,hit:false});fx.push({x:e.x,y:.3,z:e.z,t:1.1,life:1.1,r:16,color:'ff7ae0',ring:true});sound(160,.8,'sine');e.act='move'}
   return;
 }
 if(e.act!=='move'){e.actT=(e.actT||0)-dt;if(e.actT<=0)e.act='move';return}
 e.cdBolt-=dt;e.cdBlink-=dt;e.cdPulse-=dt;
 const m=camp.brainMem||{still:0};
 // (1.29) Embaralhar: em 80%, 55% e 30% da vida ela some e volta junto com cópias iguais a ela, num anel em
 // volta de ti (2, 3 e depois 4 cópias). A cada poucos segundos todas trocam de lugar ao mesmo tempo.
 e.splits??=0;const splitAt=[.8,.55,.3][e.splits];
 if(splitAt!==undefined&&frac<splitAt){e.splits++;e.splitN=e.splits+1;e.act='brainSplitCharge';e.actT=1.1;e.splitGlow=clock+1.1;sound(220,1.1,'sine');sound(330,1.1,'triangle');setTimeout(()=>sound(660,.5,'sine'),600);return}
 if(e.copies&&e.copies.some(c=>mobs.includes(c))&&clock>(e.shuffleAt||0)){campBrainShuffle(e);return}
 e.losT=rayBlock([e.x,1.4,e.z],[dx/dist,0,dz/dist])<dist-1?(e.losT||0)+dt:0;
 if(e.hp<e.nextBlink||e.cdBlink<=0||e.losT>2.5){e.losT=0;e.nextBlink=Math.min(e.nextBlink,e.hp)-e.maxHp*.25;e.cdBlink=frac<.5?8:10;e.act='brainBlink';e.actT=.6;sound(600,.2,'sine');sound(900,.3,'sine');return}
 if(e.cdPulse<=0&&dist<14){e.act='brainPulse';e.actT=1.3;e.cdPulse=frac<.5?9:11;sound(240,.9,'sine');return}
 campBrainWindup(e,dt);if(e.cdBolt<=0&&campBrainBoltReady(e)){campBrainBolt(e,false);if(frac<.33)setTimeout(()=>{if(mobs.includes(e))campBrainBolt(e,false)},260);e.cdBolt=(m.still>1.6?1.4:2.4)*(frac<.33?.85:1)}
 // Mantém distância (8 a 12 m) andando de lado.
 const want=dist<8?-1:dist>12?1:0,sx=-dz/dist,sz=dx/dist,str=Math.sin(clock*1.7+e.phase*.1)>0?1:-1;
 const mvx=(dx/dist*want+sx*str*.8)*4.4*dt,mvz=(dz/dist*want+sz*str*.8)*4.4*dt;
 if(!blocked(e.x+mvx,e.z+mvz,.7)){e.x+=mvx;e.z+=mvz}
 // (1.35) de tempos em tempos troca de lugar com uma cópia na hora (um estalo rosa nas duas)
 const live=(e.copies||[]).filter(c=>mobs.includes(c));
 if(live.length&&clock>(e.swapAt??0)){e.swapAt=clock+1.6+Math.random()*1.4;const c=live[Math.floor(Math.random()*live.length)];for(const m of [e,c])fx.push({x:m.x,y:1,z:m.z,t:.25,life:.25,r:.9,color:'ff7ae0',ring:true});[e.x,c.x]=[c.x,e.x];[e.z,c.z]=[c.z,e.z];sound(1100,.08,'sine')}
}
function campPathBossesUpdate(dt){
 if(camp.brainMem)campBrainLearn(dt);
 campCrocAcidTick(dt);
 campBrainCopiesTick(dt);
}
// ---- (1.29) Cópias da cérebro ----
// Iguais a ela no desenho, na luz e no jeito de andar. O que entrega a de verdade é só a sombra no chão (as cópias
// não fazem sombra) e o tiro dela, que é maior. Atirar numa cópia faz a ilusão estourar na tua cara.
function campBrainRing(n,r){
 const out=[],a0=Math.random()*Math.PI*2;
 for(let k=0;k<n;k++){for(let tr=0;tr<10;tr++){const a=a0+k*Math.PI*2/n+(Math.random()-.5)*.5,rr=r+(Math.random()-.5)*2,x=cam.x+Math.sin(a)*rr,z=cam.z+Math.cos(a)*rr;if(!blocked(x,z,.9)&&walkableLine(cam.x,cam.z,x,z)){out.push([x,z]);break}if(tr===9){let best=null;for(let q=0;q<16&&!best;q++){const aa=a+q*.4,x=cam.x+Math.sin(aa)*rr,z=cam.z+Math.cos(aa)*rr;if(!blocked(x,z,.9))best=[x,z]}out.push(best||[cam.x+Math.sin(a)*7,cam.z+Math.cos(a)*7])}}}
 return out;
}
function campBrainSplit(e,n){
 for(const c of e.copies||[])if(mobs.includes(c))mobs.splice(mobs.indexOf(c),1);
 const spots=campBrainRing(n+1,9),real=Math.floor(Math.random()*(n+1));e.copies=[];
 venom=venom.filter(v=>v.from!==e&&!v.from?.brainClone);e.brainIn=clock+1.1;
 spots.forEach(([x,z],k)=>{
   fx.push({x,y:1,z,t:.6,life:.6,r:1.8,color:'ff7ae0',ring:true});
   if(k===real){e.x=x;e.z=z;return}
   const c={x,z,type:0,hp:1,maxHp:1,phase:e.phase+k,spit:99,spawnAt:clock-9,brainClone:true,master:e,cdBolt:2.4+k*.9,hurt:0,brainIn:clock+1.1};
   mobs.push(c);e.copies.push(c);
 });
 e.act='brainHold';e.actT=.5;e.cdBolt=2+Math.random()*.6*n;e.shuffleAt=clock+4;
 sfxCampAt('psyBolt',cam.x,cam.z);sound(900,.4,'sine');sound(450,.5,'triangle');addPunch(.03,.02,.03);
}
function campBrainShuffle(e){
 const all=[e,...e.copies.filter(c=>mobs.includes(c))],spots=campBrainRing(all.length,8.5+Math.random()*2);
 all.sort(()=>Math.random()-.5).forEach((m,k)=>{const [x,z]=spots[k]||[m.x,m.z];fx.push({x:m.x,y:1,z:m.z,t:.4,life:.4,r:1.2,color:'ff7ae0',ring:true});m.x=x;m.z=z;fx.push({x,y:1,z,t:.5,life:.5,r:1.5,color:'ff7ae0',ring:true})});
 e.shuffleAt=clock+(e.hp/e.maxHp<.35?2.6:3.4);e.act='brainHold';e.actT=.35;
 sound(1200,.15,'sine');sound(600,.2,'sine');
}
function campBrainCopiesTick(dt){
 for(const c of mobs){
   if(!c.brainClone)continue;
   c.hurt=Math.max(0,(c.hurt||0)-dt);c.phase+=dt*4;
   const dx=cam.x-c.x,dz=cam.z-c.z,dist=Math.hypot(dx,dz)||.01;
   c.heading=turnTo(c.heading??0,Math.atan2(dx,dz),dt*6);
   // anda igual a ela: mantém 8 a 12 m, de lado
   const want=dist<8?-1:dist>12?1:0,sx=-dz/dist,sz=dx/dist,str=Math.sin(clock*1.7+c.phase*.1)>0?1:-1;
   const mvx=(dx/dist*want+sx*str*.8)*4.4*dt,mvz=(dz/dist*want+sz*str*.8)*4.4*dt;
   if(!blocked(c.x+mvx,c.z+mvz,.7)){c.x+=mvx;c.z+=mvz}
   c.cdBolt-=dt;campBrainWindup(c,dt);if(c.cdBolt<=0&&campBrainBoltReady(c)){c.cdBolt=2.6+Math.random();campBrainBolt(c,true)}
 }
 // cópia que levou tiro: estoura num clarão rosa e a cabeça do jogador gira
 for(const b of mobs){if(!b.boss||b.campKind!=='brain'||!b.copies)continue;
   for(const c of b.copies)if(!mobs.includes(c)&&!c.popped){c.popped=true;fx.push({x:c.x,y:1.2,z:c.z,t:.5,life:.5,r:2.4,color:'ffb8f0'});fx.push({x:c.x,y:.3,z:c.z,t:.7,life:.7,r:4,color:'ff7ae0',ring:true});
     sfxCampAt('psyBolt',c.x,c.z);sound(300,.6,'sine');addPunch(.07,.06,.05);cam.yaw+=(Math.random()<.5?-1:1)*.18;wound('Ilusão',6);b.shuffleAt=Math.min(b.shuffleAt||0,clock+1.2);
     // (1.36) a ilusão deixa um powerup falso: igual aos de verdade, mas some piscando junto com as antenas das cópias
     if(Math.random()<.7){const kinds=['insta','double','freeze','nuke','ammo'].filter(k=>dropKinds[k]);drops.push({x:c.x,z:c.z,time:14,kind:kinds[Math.floor(Math.random()*kinds.length)],fake:true})}}
 }
}
// O lodo do Posto: pisar nele queima e deixa lento (usa o mesmo lodo das radioativas).
function campDrawPathBosses(){
 if(camp.inCrypt||camp.space||camp.tutorial)return;
 // Toldo de zinco na frente da oficina do Posto (abrigo da chuva ácida). Fica sempre lá, também fora da luta.
 const [x0,x1,z0,z1]=[24.2,35.8,-19.2,-16.2],y=3.25;
 for(let i=0;i<8;i++){const x=mix(x0,x1,(i+.5)/8);box(x,y-(i%2)*.04,(z0+z1)/2,(x1-x0)/8+.02,.06,z1-z0,i%2?'6e7378':'7d8287')}
 box((x0+x1)/2,y-.1,z1,x1-x0+.1,.12,.12,'4e5257');
 for(const px of [x0+.25,x1-.25])box(px,0,z1-.12,.12,y,.12,'55595e');
 // (1.29) A cérebro de verdade faz sombra no chão; as cópias, não.
 // (1.35) agora todas fazem a mesma sombra: a sombra entregava a de verdade
 for(const br of mobs.filter(m=>(m.boss&&m.campKind==='brain'&&m.act!=='brainBlink')||m.brainClone)){const fy=floorHeight(br.x,br.z)+.025;face(Array.from({length:14},(_,i)=>[br.x+Math.cos(i*TAU/14)*1.05,fy,br.z+Math.sin(i*TAU/14)*.85]),'07060a',1)}
 // Chuva ácida: riscos verdes caindo em volta do jogador (não debaixo dos abrigos).
 const a=camp.acid;if(!a)return;
 const n=Math.round(150*(a.fade||0)*Math.min(1,(a.until-clock)/1.2));
 for(let k=0;k<n;k++){
   const h1=Math.sin(k*12.9898)*43758.5453,h2=Math.sin(k*78.233)*12345.678;
   const rx=(h1-Math.floor(h1))*2-1,rz=(h2-Math.floor(h2))*2-1;
   const r=k%3?8:3.5,x=cam.x+rx*r,z=cam.z+rz*r;if(!crocInRain(x,z)||crocUnderRoof(x,z))continue;
   const fall=((clock*1.6+k*.137)%1),top=floorHeight(x,z)+7,yy=top-fall*7;
   box(x,yy,z,.045,.7,.045,k%3?'7cf03a':'b8ff7a');
 }
}
function campPathBossLights(add){
 const c=mobs.find(m=>m.campKind==='croc');if(c)add(c.x,1,c.z,'7dff2a',4.5,.7);
 const b=mobs.find(m=>m.campKind==='brain');if(b)add(b.x,1.6,b.z,'ff7ae0',4,.6+.3*Math.sin(clock*6));
 for(const c of mobs)if(c.brainClone)add(c.x,1.6,c.z,'ff7ae0',4,.6+.3*Math.sin(clock*6));
}
// Filhotes da Mãe-Saltante: bandos de 2 a 4, no máximo 5 vivos, mordida fraca.
function campSpawnMinis(x,z,n=4){
 let made=0;
 for(let k=0;k<n*3&&made<n;k++){
   if(mobs.filter(m=>m.type===miniId).length>=5)break;
   const a=Math.random()*TAU,r=1.5+Math.random()*2,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
   if(blocked(px,pz,.4)||Math.hypot(px-cam.x,pz-cam.z)<3)continue;
   mobs.push({x:px,z:pz,type:miniId,hp:1,maxHp:1,phase:Math.random()*6,spit:99,spawnAt:clock,biteMul:.2});made++; // mordida de 6
 }
 if(made)sound(880,.06,'square');
}
function installPathHooks(wrapG){
 breeds[miniId]={name:'Filhote',body:'f5ce52',belly:'fff0a1',hp:1,speed:3.3,size:.42};
 campLooks.croc={body:'3f7a3a',bodyHurt:'9adf8a',band:'7dff2a',belly:'c8d890',hood:'2a4a26',hoodFront:'a8c070',mark:'7dff2a',eye:'ffe66b',crown:'7dff2a'};
 campLooks.brain={body:'5a4a88',bodyHurt:'b8a8e8',band:'4a3a7a',belly:'e8d8f0',hood:'3a2a5a',hoodFront:'d8c8f0',mark:'ff7ae0',eye:'ff7ae0',crown:'ffb8f0'};
 // Formas dos chefes novos: o crocodilo é baixo e comprido; a cérebro é pequena.
 // As cópias da cérebro são cobras comuns por dentro, mas desenhadas com o modelo dela (brilho mais fraco).
 // o filhote que sai do bueiro fica no mesmo amarelo dourado de quando estava espiando
 wrapG('snake',orig=>function(e){if(e&&e.peek&&!e.boss){const B=breeds[miniId],b=B.body,be=B.belly,start=layer.length;B.body=campPeekGold.body;B.belly=campPeekGold.belly;try{return orig.apply(this,arguments)}finally{B.body=b;B.belly=be;
   // (1.29) dentro do bueiro: só o que fica no buraco e acima da rua aparece
   if(e.inHole)for(let i=layer.length-1;i>=start;i--){const v=layer[i].v;if(v.every(q=>q[1]<-.01)||v.some(q=>Math.hypot(q[0]-e.holeX,q[2]-e.holeZ)>.45))layer.splice(i,1)}}}return orig.apply(this,arguments)});
 // (1.29) o filhote do bueiro sempre morre no pisão, ali mesmo no buraco
 // (1.36) powerup falso das ilusões: não dá nada, estoura em rosa, gira a cabeça e machuca um pouco
 wrapG('collectDrop',orig=>function(drop){
   if(!drop||!drop.fake)return orig.apply(this,arguments);
   drop.time=0;
   fx.push({x:drop.x,y:floorHeight(drop.x,drop.z)+1,z:drop.z,t:.5,life:.5,r:2,color:'ffb8f0'});fx.push({x:drop.x,y:.3,z:drop.z,t:.6,life:.6,r:3,color:'ff7ae0',ring:true});
   sfxCampAt('psyBolt',drop.x,drop.z);sound(300,.5,'sine');sound(150,.4,'sawtooth');addPunch(.06,.05,.05);cam.yaw+=(Math.random()<.5?-1:1)*.35;
   wound('Ilusão',10);
 });
 wrapG('drawDrop',orig=>function(drop){if(drop&&drop.fake&&Math.sin(clock*3.2)>.75)return;return orig.apply(this,arguments)});
 wrapG('pickGloryKind',orig=>function(e){if(e&&e.inHole)return lastGloryKind='stomp';return orig.apply(this,arguments)});
 wrapG('damage',orig=>function(e){if(e&&e.brainIn>clock)return false;return orig.apply(this,arguments)});
 wrapG('drawSpawningSnake',orig=>function(e){if(e&&e.brainIn>clock&&Math.floor(clock*14)%2)return;return orig.apply(this,arguments)});
 wrapG('snake',orig=>function(e){if(e.brainClone){campDrawBrain(Object.assign({},e,{campKind:'brain',act:'move',clone:false,boss:true}));return}return orig.apply(this,arguments)});
 // (1.29) cópia da cérebro não vira cadáver de cobra comum (isso entregava qual era cópia): some no clarão
 wrapG('addCorpse',orig=>function(e){if(e&&e.brainClone)return;return orig.apply(this,arguments)});
 wrapG('chase',orig=>function(e){if(e&&e.brainClone)return;return orig.apply(this,arguments)});
 // e o tiro acerta o corpo desenhado (o da cérebro), não o de uma cobra comum
 wrapG('parts',orig=>function(e){if(e&&e.brainClone)return bossParts(Object.assign({},e,{campKind:'brain',boss:true}));return orig.apply(this,arguments)});
 wrapG('bossParts',orig=>function(e){
   if(e.campKind==='croc')return campCrocParts(e);
   if(e.campKind==='brain')return campBrainParts(e);
   return orig.apply(this,arguments);
 });
}
function campCrocParts(e){
 const s=2,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),floor=e.y??floorHeight(e.x,e.z),sink=(e.sink||0)*2.2,lunge=e.lunge||0;
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+(y-sink)*s,e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>p(Math.sin(e.phase-t*4)*.14*t,.36-.12*t,.55-3.1*t);
 return {s,p,h:p(0,.42,1.05+lunge),spine,w:0,headY:.42,lunge};
}
function campBrainParts(e){
 const s=1.25,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.07;
 const floor=e.y??floorHeight(e.x,e.z),headY=1.5+.06*Math.sin(e.phase*.7),sink=(e.sink||0)*(headY+.6);
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+(y-sink)*s,e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>{const lift=Math.exp(-t*7);return p(w*(1-t)+Math.sin(e.phase-t*6)*(.06+.5*t),.24+1.3*lift,.22-3.2*t)};
 return {s,p,h:p(w,headY,.38),spine,w,headY,lunge:0};
}
