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
   Object.assign(e,{cdCharge:3,cdTail:2,cdPuddle:2,dives:0,mouth:0,bounce:0});
   camp.acid=null;
   campSay('RÁDIO · …um crocodilo. Verde. Brilhando. O couro dele parece pedra.',5.5);
   tell('O POSTO · CROCODILO RADIOATIVO',2.8);
 }else{
   const e=campMakeBoss('brain',brainSpot[0],brainSpot[1],Math.round(560*scale)); // (1.27) era 820: bem difícil demais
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
     if(e.actT<=0){e.act='crocCharge';e.actT=1.9;e.dir=crocAim(e,true);e.heading=e.dir;sound(90,.6,'sawtooth');sfxCampAt('tongueLash',e.x,e.z)}
     return;
   case 'crocCharge':{
     e.actT-=dt;e.phase+=dt*22;
     const sp=(15+e.bounce*1.2)*dt,nx=e.x+Math.sin(e.dir)*sp,nz=e.z+Math.cos(e.dir)*sp;
     const hitWall=blocked(nx,nz,1.1);
     if(hitWall||e.actT<=0){
       if(hitWall){addPunch(.05,.035,.025);sound(60,.5,'sawtooth');fx.push({x:e.x+Math.sin(e.dir)*1.6,y:.8,z:e.z+Math.cos(e.dir)*1.6,t:.45,life:.45,r:1.5,color:'d8d0c0'})}
       if(e.bounce<maxBounce-1){
         // pingue-pongue: quica, gira pro jogador e arranca de novo
         e.bounce++;e.act='crocBounce';e.actT=hitWall?.32:.42;e.mouth=1;
         if(hitWall)e.heading=e.dir+Math.PI;
       }else if(hitWall){
         e.act='crocStun';e.actT=2.6;e.bounce=0;sound(50,.8,'sawtooth');addPunch(.07,.05,.03);
       }else{e.act='move';e.bounce=0;e.cdCharge=frac<.4?2.2:3.2}
       return;
     }
     e.x=nx;e.z=nz;
     if(Math.random()<dt*8)sludge.push({x:e.x,z:e.z,t:.2,life:5,r:.7,spin:Math.random()*TAU});
     if(dist<1.9&&jumpHeight<1){wound('',30);bossKnock={x:Math.sin(e.dir)*1.4,z:Math.cos(e.dir)*1.4,t:.35};e.act='move';e.bounce=0;e.cdCharge=3;return}
     return;
   }
   case 'crocBounce':
     e.actT-=dt;e.phase+=dt*8;crocFace(e,cam.x,cam.z,dt,9);
     if(e.actT<=0){e.act='crocCharge';e.actT=1.9;e.dir=crocAim(e,e.bounce%2===0);e.heading=e.dir;sound(95+e.bounce*8,.4,'sawtooth')}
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
     // Sobe a rampa do mirante correndo.
     // Primeiro até o pé da rampa (pela grade de navegação); depois rampa acima, em linha reta.
     e.actT-=dt;e.phase+=dt*10;
     if(e.climb===0){
       slither(e,crocRamp.x,crocRamp.z,5.6,dt);
       if(Math.hypot(e.x-crocRamp.x,e.z-crocRamp.z)<1.4||e.actT<=0)e.climb=1;
       return;
     }
     {const tx=e.climb===1?crocRamp.x:crocDeck.x,tz=e.climb===1?crocRamp.z:crocDeck.z,ddx=tx-e.x,ddz=tz-e.z,d=Math.hypot(ddx,ddz)||.01,st=Math.min(d,6*dt);
      e.x+=ddx/d*st;e.z+=ddz/d*st;e.heading=turnTo(e.heading??0,Math.atan2(ddx,ddz),dt*8);
      if(d<.3&&e.climb===1)e.climb=2;}
     if(e.climb===2&&Math.hypot(e.x-crocDeck.x,e.z-crocDeck.z)<.4){e.act='crocRear';e.actT=1.1;sound(70,1.1,'sawtooth');sound(140,.8,'triangle');addPunch(.03,.02,.02)}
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
 e.cdCharge-=dt;e.cdTail-=dt;e.cdPuddle-=dt;
 // A cada terço da vida ele sobe no mirante e faz chover ácido.
 if(((e.dives===0&&frac<.66)||(e.dives===1&&frac<.33))&&!camp.acid){e.dives++;crocStartAcid(e);return}
 if(e.cdPuddle<=0){e.cdPuddle=2.4;sludge.push({x:e.x,z:e.z,t:.2,life:7,r:1.1,spin:Math.random()*TAU})}
 const side=Math.abs(Math.sin(Math.atan2(dx,dz)-(e.heading??0)))>.6||Math.cos(Math.atan2(dx,dz)-(e.heading??0))<0;
 if(dist<4.2&&e.cdTail<=0&&side){e.act='crocTail';e.actT=.55;sound(200,.3,'triangle');return}
 if(e.cdCharge<=0&&dist>4&&dist<30){e.act='crocWind';e.bounce=0;e.actT=frac<.4?.55:.8;sound(140,.5,'sawtooth');sfxCampAt('tongueAim',e.x,e.z);return}
 if(dist>3)slither(e,cam.x,cam.z,2.3+(1-frac)*1.2,dt);else crocFace(e,cam.x,cam.z,dt,1.5);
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
function campBrainBolt(e,fake){
 const m=camp.brainMem||{left:1,right:1,still:0};
 const src=bossParts(e).h,a=Math.atan2(cam.x-e.x,cam.z-e.z),sideX=Math.cos(a),sideZ=-Math.sin(a);
 const bias=(m.right-m.left)/(m.right+m.left+.01),len=Math.hypot(cam.x-src[0],cam.z-src[2]),lead=clamp(len/14,.3,1);
 // Mira onde tu vai estar e puxa pro lado que tu costuma fugir; parado, ela não erra.
 // (1.27) Menos certeira (mira menos à frente e puxa menos pro lado) e com dano e área menores que o veneno comum.
 const x=cam.x+velocityX*lead*.7+sideX*bias*.9,z=cam.z+velocityZ*lead*.7+sideZ*bias*.9;
 venom.push({src,x,z,t:0,duration:clamp(len/13,.6,1.4),from:e,color:'ff7ae0',ring:'ffb8f0',radius:fake?.8:1.2,size:fake?.8:1.1,dmg:fake?8:16,hitR:fake?1.1:1.5});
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
 if(e.act==='brainPulse'){
   e.actT-=dt;
   if(e.actT<=0){bossWaves.push({x:e.x,z:e.z,t:0,life:1.1,r:16,hit:false});fx.push({x:e.x,y:.3,z:e.z,t:1.1,life:1.1,r:16,color:'ff7ae0',ring:true});sound(160,.8,'sine');e.act='move'}
   return;
 }
 if(e.act!=='move'){e.actT=(e.actT||0)-dt;if(e.actT<=0)e.act='move';return}
 e.cdBolt-=dt;e.cdBlink-=dt;e.cdPulse-=dt;
 const m=camp.brainMem||{still:0};
 if(frac<.5&&!e.clones){e.clones=true;for(let k=0;k<2;k++){const a=k?1.2:-1.2,x=e.x+Math.sin(a)*3,z=e.z+Math.cos(a)*3;if(!blocked(x,z,.6))mobs.push({x,z,type:0,hp:1,maxHp:1,phase:Math.random()*6,spit:99,spawnAt:clock,brainClone:true,cdBolt:1+k})}}
 e.losT=rayBlock([e.x,1.4,e.z],[dx/dist,0,dz/dist])<dist-1?(e.losT||0)+dt:0;
 if(e.hp<e.nextBlink||e.cdBlink<=0||e.losT>2.5){e.losT=0;e.nextBlink=Math.min(e.nextBlink,e.hp)-e.maxHp*.25;e.cdBlink=frac<.5?8:10;e.act='brainBlink';e.actT=.6;sound(600,.2,'sine');sound(900,.3,'sine');return}
 if(e.cdPulse<=0&&dist<14){e.act='brainPulse';e.actT=1.3;e.cdPulse=frac<.5?9:11;sound(240,.9,'sine');return}
 if(e.cdBolt<=0){campBrainBolt(e,false);if(frac<.33)setTimeout(()=>{if(mobs.includes(e))campBrainBolt(e,false)},260);e.cdBolt=(m.still>1.6?1.4:2.4)*(frac<.33?.85:1)}
 // Mantém distância (8 a 12 m) andando de lado.
 const want=dist<8?-1:dist>12?1:0,sx=-dz/dist,sz=dx/dist,str=Math.sin(clock*.8+e.phase*.1)>0?1:-1;
 const mvx=(dx/dist*want+sx*str*.7)*3.1*dt,mvz=(dz/dist*want+sz*str*.7)*3.1*dt;
 if(!blocked(e.x+mvx,e.z+mvz,.7)){e.x+=mvx;e.z+=mvz}
}
function campPathBossesUpdate(dt){
 if(camp.brainMem)campBrainLearn(dt);
 campCrocAcidTick(dt);
 // Cópias da cérebro: ficam paradas atirando bolinhas fracas.
 for(const c of mobs)if(c.brainClone){c.cdBolt-=dt;c.heading=Math.atan2(cam.x-c.x,cam.z-c.z);if(c.cdBolt<=0){c.cdBolt=3.4;campBrainBolt(c,true)}}
}
// O lodo do Posto: pisar nele queima e deixa lento (usa o mesmo lodo das radioativas).
function campDrawPathBosses(){
 if(camp.inCrypt||camp.space||camp.tutorial)return;
 // Toldo de zinco na frente da oficina do Posto (abrigo da chuva ácida). Fica sempre lá, também fora da luta.
 const [x0,x1,z0,z1]=[24.2,35.8,-19.2,-16.2],y=3.25;
 for(let i=0;i<8;i++){const x=mix(x0,x1,(i+.5)/8);box(x,y-(i%2)*.04,(z0+z1)/2,(x1-x0)/8+.02,.06,z1-z0,i%2?'6e7378':'7d8287')}
 box((x0+x1)/2,y-.1,z1,x1-x0+.1,.12,.12,'4e5257');
 for(const px of [x0+.25,x1-.25])box(px,0,z1-.12,.12,y,.12,'55595e');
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
 wrapG('snake',orig=>function(e){if(e&&e.peek&&!e.boss){const B=breeds[miniId],b=B.body,be=B.belly;B.body=campPeekGold.body;B.belly=campPeekGold.belly;try{return orig.apply(this,arguments)}finally{B.body=b;B.belly=be}}return orig.apply(this,arguments)});
 wrapG('snake',orig=>function(e){if(e.brainClone){campDrawBrain(Object.assign({},e,{campKind:'brain',act:'move',clone:true}));return}return orig.apply(this,arguments)});
 wrapG('bossParts',orig=>function(e){
   if(e.campKind==='croc')return campCrocParts(e);
   if(e.campKind==='brain')return campBrainParts(e);
   return orig.apply(this,arguments);
 });
}
function campCrocParts(e){
 const s=2,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),floor=e.y??floorHeight(e.x,e.z),sink=(e.sink||0)*.9,lunge=e.lunge||0;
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
