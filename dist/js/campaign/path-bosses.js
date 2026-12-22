'use strict';
// Modo história (1.27): os chefes novos do caminho e o enxame de filhotes.
//  - Crocodilo radioativo (Posto): couraça nas costas, a boca é o ponto fraco. Arranca em linha reta
//    (se bater na parede fica tonto), varre com a cauda, deixa lodo verde e mergulha no lodo pra sair embaixo de ti.
//  - Cobra-cérebro (Escola): pequena e esperta. Guarda pra que lado tu foge e mira lá; some e aparece
//    atrás de ti, solta ondas mentais (pula!) e cria cópias falsas quando está perdendo.
//  - Filhotes: cobrinhas pequenas e rápidas que a Mãe-Saltante chama em bando.

const miniId=9; // raça nova (Filhote); entra em breeds no installPathHooks, depois do rules.js
const crocPool={x:36,z:-12.4,r:3.2};          // poça de lodo do Posto, onde ele mergulha
const crocSpot=[33,-15.5],brainSpot=[-30,-13]; // (1.27) o crocodilo nascia dentro do carro parado do Posto

function campStartPathBoss(id,scale){
 if(id==='croc'){
   const e=campMakeBoss('croc',crocSpot[0],crocSpot[1],Math.round(950*scale));
   Object.assign(e,{cdCharge:3,cdTail:2,cdPuddle:2,dives:0,mouth:0});
   sludge.push({x:crocPool.x,z:crocPool.z,t:.3,life:9999,r:crocPool.r,spin:0,big:true,crocPool:true});
   campSay('RÁDIO · …um crocodilo. Verde. Brilhando. As costas dele são couraça: atira na boca.',5.5);
   campSay('Se ele arrancar reto, sai da frente. Se bater na parede, fica tonto.',5.5);
   tell('O POSTO · CROCODILO RADIOATIVO',2.8);
 }else{
   const e=campMakeBoss('brain',brainSpot[0],brainSpot[1],Math.round(820*scale));
   Object.assign(e,{cdBolt:2,cdBlink:6,cdPulse:7,blinks:0,clones:false,nextBlink:e.maxHp*.85});
   camp.brainMem={left:1,right:1,still:0,jumps:0,lastSide:0,said:false};
   campSay('RÁDIO · …é pequena. Mas o cérebro dela é maior que a cabeça. E ela está prestando atenção em ti.',5.5);
   campSay('Ela guarda pra que lado tu foge. Se tu fugir sempre pro mesmo lado, ela acerta.',5.5);
   tell('A ESCOLA · A COBRA-CÉREBRO',2.8);
 }
 sound(70,1,'sawtooth');sound(105,.8,'triangle');
 campObjective();campPlayEncounterIntro(id);
}
function campPathBossCleanup(){
 sludge=sludge.filter(p=>!p.crocPool);
 for(const m of [...mobs])if(m.brainClone||m.type===miniId)mobs.splice(mobs.indexOf(m),1);
 camp.brainMem=null;
}
// Dano: o crocodilo só sente de frente (na boca) ou tonto; a cérebro não sente nada enquanto some.
function campPathDamageMul(e){
 if(e.campKind==='croc'){
   if(e.act==='crocStun')return 1.8;
   if(e.act==='crocDive'||e.act==='crocUnder')return 0;
   const a=Math.atan2(cam.x-e.x,cam.z-e.z),front=Math.cos(a-(e.heading??0))>.55;
   if(front&&(e.mouth>.3||e.act==='crocWind'))return 1.5;
   campArmorHint(e,'A couraça segura · atira na boca quando ele abrir');
   return front?.45:.2;
 }
 if(e.campKind==='brain')return e.act==='brainBlink'?0:1;
 return 1;
}
const crocFace=(e,x,z,dt,k)=>{e.heading=turnTo(e.heading??0,Math.atan2(x-e.x,z-e.z),dt*k)};
function campCrocThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);e.mouth=Math.max(0,e.mouth-dt*1.5);
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01,frac=e.hp/e.maxHp;
 switch(e.act){
   case 'crocWind':
     crocFace(e,cam.x,cam.z,dt,2.2);e.mouth=1;e.phase+=dt*6;e.actT-=dt;
     if(e.actT<=0){e.act='crocCharge';e.actT=1.1;e.dir=e.heading;sound(90,.6,'sawtooth');sfxCampAt('tongueLash',e.x,e.z)}
     return;
   case 'crocCharge':{
     e.actT-=dt;e.phase+=dt*22;
     const sp=15*dt,nx=e.x+Math.sin(e.dir)*sp,nz=e.z+Math.cos(e.dir)*sp;
     if(blocked(nx,nz,1.1)){
       e.act='crocStun';e.actT=2.6;addPunch(.06,.04,.03);sound(60,.7,'sawtooth');
       fx.push({x:e.x+Math.sin(e.dir)*1.6,y:.8,z:e.z+Math.cos(e.dir)*1.6,t:.5,life:.5,r:1.6,color:'d8d0c0'});
       tell('ELE BATEU NA PAREDE · ATIRA!',1.4);return;
     }
     e.x=nx;e.z=nz;
     if(Math.random()<dt*8)sludge.push({x:e.x,z:e.z,t:.2,life:5,r:.7,spin:Math.random()*TAU});
     if(dist<1.9&&jumpHeight<1){wound('Atropelado pelo crocodilo',30);bossKnock={x:Math.sin(e.dir)*1.4,z:Math.cos(e.dir)*1.4,t:.35};e.act='move';e.cdCharge=3;return}
     if(e.actT<=0){e.act='move';e.cdCharge=frac<.4?2.4:3.6}
     return;
   }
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
   case 'crocDive':
     // Vai até a poça e afunda.
     slither(e,crocPool.x,crocPool.z,4.2,dt);
     if(Math.hypot(e.x-crocPool.x,e.z-crocPool.z)<1.2){e.sink=Math.min(1,(e.sink||0)+dt*1.5);if(e.sink>=1){e.act='crocUnder';e.actT=3.4;for(let k=0;k<4;k++)campSpawnNear(crocPool.x,crocPool.z,0)}}
     return;
   case 'crocUnder':
     e.actT-=dt;
     if(e.actT>1.1){e.target={x:cam.x,z:cam.z}}
     else if(e.target&&!e.marked){e.marked=true;fx.push({x:e.target.x,y:.1,z:e.target.z,t:1.1,life:1.1,r:2.8,color:'7dff2a',ring:true});sound(180,.4,'triangle')}
     if(e.actT<=0){
       e.marked=false;e.x=e.target.x;e.z=e.target.z;if(blocked(e.x,e.z,1)){e.x=crocSpot[0];e.z=crocSpot[1]}
       e.sink=0;e.act='move';e.mouth=1;
       sludge.push({x:e.x,z:e.z,t:.3,life:6,r:2,spin:0,big:true});
       sfxCampAt('mineBoom',e.x,e.z);addPunch(.07,.05,.03);
       if(Math.hypot(cam.x-e.x,cam.z-e.z)<2.6&&jumpHeight<1.2)wound('O crocodilo saiu do chão',34);
     }
     return;
   case 'move':break;
   // Qualquer outra pose (rugido da troca de fase, etc.) só espera o tempo dela.
   default:e.actT=(e.actT||0)-dt;e.phase+=dt*4;if(e.actT<=0)e.act='move';return;
 }
 e.cdCharge-=dt;e.cdTail-=dt;e.cdPuddle-=dt;
 // A cada terço da vida ele mergulha na poça e sai embaixo de ti.
 if((e.dives===0&&frac<.66)||(e.dives===1&&frac<.33)){e.dives++;e.act='crocDive';tell('ELE VOLTOU PRO LODO',1.4);return}
 if(e.cdPuddle<=0){e.cdPuddle=2.4;sludge.push({x:e.x,z:e.z,t:.2,life:7,r:1.1,spin:Math.random()*TAU})}
 const side=Math.abs(Math.sin(Math.atan2(dx,dz)-(e.heading??0)))>.6||Math.cos(Math.atan2(dx,dz)-(e.heading??0))<0;
 if(dist<4.2&&e.cdTail<=0&&side){e.act='crocTail';e.actT=.55;sound(200,.3,'triangle');return}
 if(e.cdCharge<=0&&dist>5&&dist<26){e.act='crocWind';e.actT=frac<.4?.6:.85;sound(140,.5,'sawtooth');sfxCampAt('tongueAim',e.x,e.z);return}
 if(dist>3)slither(e,cam.x,cam.z,2.3+(1-frac)*1.2,dt);else crocFace(e,cam.x,cam.z,dt,1.5);
 if(dist<2.6&&jumpHeight<1){e.mouth=1;if(!bossKnock)bossKnock={x:dx/dist,z:dz/dist,t:.25};if(dist<2.1)wound('Mordida do crocodilo',22)}
}
// ---- A cobra-cérebro ----
function campBrainLearn(dt){
 const m=camp.brainMem;if(!m)return;
 const e=mobs.find(x=>x.campKind==='brain'&&x.boss);if(!e)return;
 // De que lado da linha dela tu está andando (esquerda/direita), quanto tempo parado e quantos pulos.
 const a=Math.atan2(cam.x-e.x,cam.z-e.z),sideX=Math.cos(a),sideZ=-Math.sin(a),lat=velocityX*sideX+velocityZ*sideZ;
 if(Math.abs(lat)>2){const s=lat>0?1:-1;if(s>0)m.right+=dt;else m.left+=dt;m.lastSide=s}
 if(Math.hypot(velocityX,velocityZ)<1)m.still+=dt;else m.still=Math.max(0,m.still-dt*2);
 if(!m.said&&Math.max(m.left,m.right)>6&&Math.max(m.left,m.right)>Math.min(m.left,m.right)*2.2){m.said=true;campSay('RÁDIO · Ela percebeu: tu sempre foge pro mesmo lado. Muda o jeito de desviar.',4.5)}
}
function campBrainBolt(e,fake){
 const m=camp.brainMem||{left:1,right:1,still:0};
 const src=bossParts(e).h,a=Math.atan2(cam.x-e.x,cam.z-e.z),sideX=Math.cos(a),sideZ=-Math.sin(a);
 const bias=(m.right-m.left)/(m.right+m.left+.01),len=Math.hypot(cam.x-src[0],cam.z-src[2]),lead=clamp(len/14,.3,1);
 // Mira onde tu vai estar e puxa pro lado que tu costuma fugir; parado, ela não erra.
 const x=cam.x+velocityX*lead+sideX*bias*1.8,z=cam.z+velocityZ*lead+sideZ*bias*1.8;
 venom.push({src,x,z,t:0,duration:clamp(len/16,.45,1.2),from:e,color:'ff7ae0',ring:'ffb8f0',radius:fake?.9:1.3,size:fake?.8:1.1});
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
     for(let k=0;k<16;k++){const a=Math.atan2(-Math.sin(cam.yaw),-Math.cos(cam.yaw))+(Math.random()-.5)*1.6,r=8+Math.random()*3,x=cam.x+Math.sin(a)*r,z=cam.z+Math.cos(a)*r;if(!blocked(x,z,.9)){e.x=x;e.z=z;break}}
     e.sink=0;e.act='move';e.cdBolt=.5;fx.push({x:e.x,y:1,z:e.z,t:.5,life:.5,r:1.6,color:'ff7ae0',ring:true});sound(1200,.15,'sine');sound(400,.2,'triangle');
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
 if(frac<.5&&!e.clones){e.clones=true;for(let k=0;k<2;k++){const a=k?1.2:-1.2,x=e.x+Math.sin(a)*3,z=e.z+Math.cos(a)*3;if(!blocked(x,z,.6))mobs.push({x,z,type:0,hp:1,maxHp:1,phase:Math.random()*6,spit:99,spawnAt:clock,brainClone:true,cdBolt:1+k})}tell('ELA FEZ CÓPIAS · SÓ UMA É ELA',2);campSay('RÁDIO · Cópias. As falsas não têm sombra no cérebro: o brilho delas é mais fraco.',4.5)}
 e.losT=rayBlock([e.x,1.4,e.z],[dx/dist,0,dz/dist])<dist-1?(e.losT||0)+dt:0;
 if(e.hp<e.nextBlink||e.cdBlink<=0||e.losT>1.2){e.losT=0;e.nextBlink=Math.min(e.nextBlink,e.hp)-e.maxHp*.15;e.cdBlink=frac<.5?5:7;e.act='brainBlink';e.actT=.35;sound(600,.2,'sine');return}
 if(e.cdPulse<=0&&dist<14){e.act='brainPulse';e.actT=.9;e.cdPulse=frac<.5?6:8;tell('ONDA MENTAL · PULA!',1.2);sound(240,.6,'sine');return}
 if(e.cdBolt<=0){campBrainBolt(e,false);if(frac<.66)setTimeout(()=>{if(mobs.includes(e))campBrainBolt(e,false)},220);e.cdBolt=(m.still>1.2?.9:1.7)*(frac<.33?.75:1)}
 // Mantém distância (8 a 12 m) andando de lado.
 const want=dist<8?-1:dist>12?1:0,sx=-dz/dist,sz=dx/dist,str=Math.sin(clock*.8+e.phase*.1)>0?1:-1;
 const mvx=(dx/dist*want+sx*str*.7)*3.1*dt,mvz=(dz/dist*want+sz*str*.7)*3.1*dt;
 if(!blocked(e.x+mvx,e.z+mvz,.7)){e.x+=mvx;e.z+=mvz}
}
function campPathBossesUpdate(dt){
 if(camp.brainMem)campBrainLearn(dt);
 // Cópias da cérebro: ficam paradas atirando bolinhas fracas.
 for(const c of mobs)if(c.brainClone){c.cdBolt-=dt;c.heading=Math.atan2(cam.x-c.x,cam.z-c.z);if(c.cdBolt<=0){c.cdBolt=2.4;campBrainBolt(c,true)}}
}
// O lodo do Posto: pisar nele queima e deixa lento (usa o mesmo lodo das radioativas).
function campDrawPathBosses(){}
function campPathBossLights(add){
 const c=mobs.find(m=>m.campKind==='croc');if(c)add(c.x,1,c.z,'7dff2a',4.5,.7);
 if(camp.stage==='encounter'&&camp.current==='croc')add(crocPool.x,.6,crocPool.z,'7dff2a',5,.8);
 const b=mobs.find(m=>m.campKind==='brain');if(b)add(b.x,1.6,b.z,'ff7ae0',4,.6+.3*Math.sin(clock*6));
}
// Filhotes da Mãe-Saltante: bando de 4, no máximo 10 vivos.
function campSpawnMinis(x,z,n=4){
 let made=0;
 for(let k=0;k<n*3&&made<n;k++){
   if(mobs.filter(m=>m.type===miniId).length>=10)break;
   const a=Math.random()*TAU,r=1.5+Math.random()*2,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
   if(blocked(px,pz,.4)||Math.hypot(px-cam.x,pz-cam.z)<3)continue;
   mobs.push({x:px,z:pz,type:miniId,hp:1,maxHp:1,phase:Math.random()*6,spit:99,spawnAt:clock});made++;
 }
 if(made)sound(880,.06,'square');
}
function installPathHooks(wrapG){
 breeds[miniId]={name:'Filhote',body:'f5ce52',belly:'fff0a1',hp:1,speed:3.9,size:.55};
 campLooks.croc={body:'3f7a3a',bodyHurt:'9adf8a',band:'7dff2a',belly:'c8d890',hood:'2a4a26',hoodFront:'a8c070',mark:'7dff2a',eye:'ffe66b',crown:'7dff2a'};
 campLooks.brain={body:'5a4a88',bodyHurt:'b8a8e8',band:'4a3a7a',belly:'e8d8f0',hood:'3a2a5a',hoodFront:'d8c8f0',mark:'ff7ae0',eye:'ff7ae0',crown:'ffb8f0'};
 // Formas dos chefes novos: o crocodilo é baixo e comprido; a cérebro é pequena.
 // As cópias da cérebro são cobras comuns por dentro, mas desenhadas com o modelo dela (brilho mais fraco).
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
