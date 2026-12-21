'use strict';
// Campanha solo (teste): Naja da onda 5 e os dois encontros dos sinais de rádio.
// Os chefes usam o corpo da Naja Rainha (mesma colisão de tiro, desenho e barra de vida) com cores e
// regras próprias. A diferença entre as lutas está no que tu precisa fazer, não só no dano e na vida:
// - A Imitadora (rua oeste): três rádios tocam a mesma voz. Ela está escondida num deles (o que treme,
//   pisca vermelho e chia por baixo da voz). Chega perto do certo e ela sai; chega no errado e vem cobra.
// - A Mãe-Saltante (rua leste): couraçada. Ela marca o chão e salta; se tu sair da marca, ela fica presa
//   no chão uns segundos e aí toma dano cheio.

const campLooks={
 mimic:{body:'7f8c86',bodyHurt:'c8d4ce',band:'3a4a44',belly:'d8d0b8',hood:'4a5550',hoodFront:'b8b0a0',mark:'ff4a5a',eye:'ff4a5a',crown:'5a6660'},
 leaper:{body:'c9a227',bodyHurt:'f5e27a',band:'6b4a12',belly:'fff0a1',hood:'7a5a14',hoodFront:'ffe08a',mark:'3a2a08',eye:'ff5a3d',crown:'8a6a1a'},
 guardian:{body:'b8ab92',bodyHurt:'eee4cc',band:'5a4a7a',belly:'e8dcc0',hood:'4a3f5a',hoodFront:'cfc2a4',mark:'9a7aff',eye:'9a7aff',crown:'cfc2a4'}
};
const campBossNames={mimic:'A IMITADORA',leaper:'MÃE-SALTANTE',guardian:'GUARDIÃO DA CRIPTA'};
const campSpeakerSpots=[[-20.4,.5],[-14.4,8],[-19.8,17.6]];

function campMakeBoss(kind,x,z,hp){
 const e={x,z,type:0,boss:true,campKind:kind,hp,maxHp:hp,phase:0,spit:99,spawnAt:clock,
   heading:Math.atan2(cam.x-x,cam.z-z),act:'move',actT:0,phaseSeen:3,lunge:0,dip:0,sink:0,hurt:0,
   cdStrike:1.5,cdSlam:3,cdSpit:4,cdBurrow:999,ammoCd:8};
 mobs.push(e);
 return e;
}
function campStartEncounter(id){
 if(camp.stage!=='signals'||camp.done.has(id))return;
 camp.current=id;camp.stage='encounter';
 const scale=1+Math.max(0,round-6)*.08;
 if(id==='voz'){
   camp.speakers=campSpeakerSpots.map(([x,z])=>({x,z,silent:false,ping:0}));
   const e=campMakeBoss('mimic',0,0,Math.round(900*scale));
   delete e.spawnAt;
   e.nextHp=e.maxHp*2/3;e.addT=4;
   campHide(e,Math.floor(Math.random()*3));
   campSay('RÁDIO · Três rádios na rua oeste tocando a mesma voz. Um deles não é rádio.',5.5);
   campSay('Escuta de que lado o chiado vem e olha qual rádio treme. Chega perto dele pra ela sair.',5.5);
   tell('A VOZ · RUA OESTE',2.6);
 }else{
   const e=campMakeBoss('leaper',17.6,15,Math.round(760*scale));
   e.cdLeap=3;e.addT=6;
   campSay('RÁDIO · O ninho das saltantes. A mãe tem couraça: tiro quase não entra.',5);
   campSay('Quando ela marcar o chão, sai da marca. Se ela errar o salto, fica presa e aí dói.',5.5);
   tell('O NINHO · RUA LESTE',2.6);
 }
 sound(70,1,'sawtooth');sound(105,.8,'triangle');
 campObjective();
 campPlayEncounterIntro(id);
}
// ---- A Imitadora ----
function campHide(e,index){
 const s=camp.speakers[index];
 e.real=index;e.act='campHidden';e.sink=1;e.pulse=1.2;
 const side=s.x<-17?1.3:-1.3;
 e.x=s.x+side;e.z=s.z;e.y=undefined;
 for(const sp of camp.speakers){sp.silent=false;sp.ping=0}
}
function campMimicThink(e,dt){
 e.hurt=Math.max(0,e.hurt-dt);
 if(e.act==='campHidden'){
   e.sink=1;
   e.pulse-=dt;
   if(e.pulse<=0){
     e.pulse=3.6;
     camp.speakers.forEach((s,i)=>{
       if(s.silent)return;
       s.ping=1;
       const delay=i*.5;
       setTimeout(()=>{if(camp.on&&mode==='live')campVoice(campPanTo(s.x,s.z),campGainAt(s.x,s.z),i===e.real)},delay*1000);
     });
     if(!camp.said.has('mimicVoice'+(e.cycle||0))){camp.said.add('mimicVoice'+(e.cycle||0));campSay('RÁDIOS · "…socorro… tô aqui… venham…" (a mesma voz nos três)',3.4)}
   }
   for(const s of camp.speakers)s.ping=Math.max(0,s.ping-dt*.8);
   // Chegar perto decide: no rádio certo ela sai; no errado a gravação atrai cobras.
   camp.speakers.forEach((s,i)=>{
     if(s.silent||Math.hypot(cam.x-s.x,cam.z-s.z)>2.5)return;
     if(i===e.real){
       e.act='rise';e.actT=.55;e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);e.exposeT=10;e.cycle=(e.cycle||0)+1;
       fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:.8,life:.8,r:4,color:'ff4a5a',ring:true});
       tell('A IMITADORA SAIU DO RÁDIO · ATACA!',2.2);bossRoar();
       if(e.cycle===1)campSay('Não era gente. Elas aprenderam a imitar a nossa voz pra atrair quem sobrou.',6);
     }else{
       s.silent=true;
       campNoise(.6,.09,campPanTo(s.x,s.z),700,1.5);
       tell('Rádio velho · a gravação atraiu cobras',1.8);
       for(let k=0;k<3;k++)campSpawnNear(s.x,s.z,k===2?1:0);
     }
   });
   // Pressão enquanto ela está escondida: cobras comuns vão chegando.
   e.addT-=dt;
   if(e.addT<=0){e.addT=4.5;if(mobs.filter(m=>!m.boss).length<5)spawn()}
   return;
 }
 if(e.act==='under'){
   // Afundou: volta pra outro rádio.
   let next=Math.floor(Math.random()*3);if(next===e.real)next=(next+1+Math.floor(Math.random()*2))%3;
   campHide(e,next);
   tell('Ela voltou pros rádios',1.6);
   return;
 }
 if(e.act==='move'||e.act==='recover'){
   e.exposeT-=dt;
   if(e.exposeT<=0||e.hp<=e.nextHp){
     while(e.nextHp>=e.hp&&e.nextHp>0)e.nextHp-=e.maxHp/3;
     e.act='sink';e.actT=.8;sound(75,.8,'triangle');
     return;
   }
 }
 campOrigBossThink(e,dt);
}
// ---- A Mãe-Saltante ----
function campLeaperThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01;
 e.addT-=dt;
 if(e.addT<=0){e.addT=7;if(mobs.filter(m=>m.type===3&&!m.boss).length<3)campSpawnNear(e.x,e.z,3)}
 const faceTo=(x,z,k)=>{e.heading=turnTo(e.heading??0,Math.atan2(x-e.x,z-e.z),dt*k)};
 switch(e.act){
   case 'campWind':
     faceTo(e.target.x,e.target.z,6);e.dip=mix(e.dip,-.45,Math.min(1,dt*6));e.lunge=mix(e.lunge,-.35,Math.min(1,dt*6));e.phase+=dt*10;
     e.actT-=dt;
     if(e.actT<=0){e.act='campLeap';e.actT=.8;e.from={x:e.x,z:e.z};sound(260,.25,'sawtooth')}
     return;
   case 'campLeap':{
     e.actT-=dt;
     const u=clamp(1-e.actT/.8,0,1);
     e.x=mix(e.from.x,e.target.x,u);e.z=mix(e.from.z,e.target.z,u);
     e.y=floorHeight(e.x,e.z)+Math.sin(Math.PI*u)*4.2;
     e.dip=mix(e.dip,.2,Math.min(1,dt*5));e.lunge=mix(e.lunge,.4,Math.min(1,dt*5));
     if(e.actT>0)return;
     delete e.y;
     bossWaves.push({x:e.x,z:e.z,t:0,life:.5,r:4.6,hit:true});
     fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:.6,life:.6,r:3.3,color:'f2c94c',ring:true});
     sound(60,.6,'sawtooth');addPunch(.05,.03,.02);
     const gap=Math.hypot(cam.x-e.x,cam.z-e.z);
     if(gap<3.3&&jumpHeight<1.3){
       wound('Salto da Mãe-Saltante',40);
       const a=Math.atan2(cam.x-e.x,cam.z-e.z);bossKnock={x:Math.sin(a),z:Math.cos(a),t:.35};
       e.act='recover';e.actT=.9;e.cdLeap=3.4;
     }else{
       e.act='campStun';e.actT=2.8;e.cdLeap=3.8;
       tell('ELA ERROU O SALTO · ATIRA AGORA!',1.8);sound(420,.2,'square');sound(630,.25,'square');
     }
     e.target=null;
     return;
   }
   case 'campStun':
     e.actT-=dt;e.dip=mix(e.dip,1,Math.min(1,dt*7));e.lunge=mix(e.lunge,.7,Math.min(1,dt*7));e.phase+=dt*14;
     if(e.actT<=0){e.act='recover';e.actT=.55}
     return;
   case 'move':break;
   default:campOrigBossThink(e,dt);return;
 }
 e.cdLeap-=dt;e.cdSlam=Math.max(0,e.cdSlam-dt);
 if(e.cdLeap<=0&&dist>3&&dist<20){
   let tx=cam.x+velocityX*.45,tz=cam.z+velocityZ*.45;
   if(blocked(tx,tz,.9)||Math.abs(floorHeight(tx,tz)-floorHeight(e.x,e.z))>.3){tx=cam.x;tz=cam.z}
   e.target={x:tx,z:tz};e.act='campWind';e.actT=1.05;sound(330,.35,'triangle');
   return;
 }
 if(dist<4.4&&!e.cdSlam){e.act='windSlam';e.actT=.9;e.cdSlam=5.5;sound(240,.4,'triangle');return}
 e.lunge=mix(e.lunge,0,Math.min(1,dt*3));e.dip=mix(e.dip,0,Math.min(1,dt*3));
 if(dist>3.4)slither(e,cam.x,cam.z,2.55*(e.slow>0?.75:1),dt);
 else {faceTo(cam.x,cam.z,3);e.phase+=dt*3}
 if(dist<2.5&&jumpHeight<1.4){if(!bossKnock)bossKnock={x:dx/dist,z:dz/dist,t:.25};if(dist<2)wound('Esmagado pela Mãe-Saltante',24)}
}
// Cobra comum nascendo perto de um ponto (sem bueiro), usada pelos encontros.
function campSpawnNear(x,z,type){
 for(let k=0;k<12;k++){
   const a=Math.random()*TAU,r=2+Math.random()*2.5,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
   if(blocked(px,pz,.75)||Math.hypot(px-cam.x,pz-cam.z)<3)continue;
   const hpv=Math.round(snakeHealth(type,round)*2)/2;
   mobs.push({x:px,z:pz,type,hp:hpv,maxHp:hpv,phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock});
   return true;
 }
 return false;
}
// ---- Dano e queda dos chefes da campanha ----
function campArmorHint(e,text){
 if(clock-(camp.warned[e.campKind]||-9)<4)return;
 camp.warned[e.campKind]=clock;tell(text,1.8);sound(1400,.05,'square');
}
function campBossDamage(e,qty,instant,impact){
 if(e.sink>.55||e.act==='under'||e.act==='campHidden')return false;
 let mul=1;
 if(e.campKind==='leaper'){if(e.act==='campStun')mul=1.7;else{mul=.12;campArmorHint(e,'A couraça segura o tiro · faz ela errar o salto')}}
 if(e.campKind==='guardian'&&campShieldUp()){mul=.06;campArmorHint(e,'Blindado pelos totens · derruba os três com E')}
 if(bloodEnabled&&impact&&mul>=1)emitBlood(e,impact);
 e.hp-=demoMode?e.hp:qty*.65*(instant&&mul>=1?2.5:1)*mul*(e.mark>0?1.32:1);
 e.hurt=mul>=1?.1:.03;
 if(e.hp>0)return false;
 mobs.splice(mobs.indexOf(e),1);bossesSlain++;kills++;
 campBossDown(e);
 return true;
}
function campBossDown(e){
 const y=floorHeight(e.x,e.z);
 for(let i=0;i<5;i++)fx.push({x:e.x+Math.sin(i*1.3)*1.4,y:y+1+i*.7,z:e.z+Math.cos(i*1.3)*1.4,t:.5+i*.12,life:.5+i*.12,r:1.6,color:i%2?campLooks[e.campKind].eye:'f6c85a',plasma:true});
 fx.push({x:e.x,y:y+.1,z:e.z,t:1,life:1,r:9,color:campLooks[e.campKind].eye,ring:true});
 sound(523,.5);sound(659,.6);sound(784,.9);sound(55,1.2,'sawtooth');
 if(e.campKind==='guardian'){campGuardianDown(e);return}
 const id=e.campKind==='mimic'?'voz':'ninho';
 camp.done.add(id);camp.current=null;camp.speakers=[];
 const reward=2000*pointScale();points+=reward;hp=maxHP;grenades=grenadeLimit();
 drops.push({x:e.x+1.2,z:e.z,time:30,kind:'ammo'});
 // As cobras que sobraram fogem pros bueiros: o respiro é respiro de verdade.
 for(const m of [...mobs])if(!m.boss){fx.push({x:m.x,y:floorHeight(m.x,m.z)+.3,z:m.z,t:.5,life:.5,r:1.2,color:'8a7a6a'});mobs.splice(mobs.indexOf(m),1)}
 tell(campBossNames[e.campKind]+' CAIU · +'+reward+' PTS',3.2);
 if(id==='voz')campGiveFragment('voz','Fragmento da Voz');else campGiveFragment('ninho','Fragmento do Ninho');
 if(id==='ninho')campSay('RÁDIO · …silêncio no ninho. As batidas pararam.',4.5);
 camp.stage='respite';camp.respite=campRespite;
 hud();campObjective();
}
function campNajaDown(){
 camp.najaDown=true;
 campGiveFragment('coroa','Fragmento da Coroa');
 campSay('A coroa da Naja tinha um pedaço de metal gravado. O Pack-a-Punch e as alas do castelo destravaram.',6);
 campSetStage('signals');
}
let campOrigBossThink=null;
function installEncounterHooks(wrapG){
 wrapG('bossThink',orig=>{campOrigBossThink=orig;return function(e,dt){
   if(e.campKind==='mimic')return campMimicThink(e,dt);
   if(e.campKind==='leaper')return campLeaperThink(e,dt);
   if(e.campKind==='guardian')return campGuardianThink(e,dt);
   return orig.apply(this,arguments);
 }});
 wrapG('damageBoss',orig=>function(e){
   if(e.campKind)return campBossDamage.apply(this,arguments);
   if(!camp.on||!e.campNaja)return orig.apply(this,arguments);
   const before=points,r=orig.apply(this,arguments);
   if(r){
     points=before+Math.round((points-before)*campNajaRewardShare);
     tell('NAJA RAINHA ABATIDA · +'+(points-before)+' PTS',3.6);hud();
     campNajaDown();
   }
   return r;
 });
 wrapG('summonBoss',orig=>function(){
   const r=orig.apply(this,arguments);
   if(r&&camp.on&&round===5&&!camp.najaDown){
     const e=mobs[mobs.length-1];
     if(e&&e.boss){e.campNaja=true;e.hp=e.maxHp=Math.round(e.maxHp*.7);campPlayNajaRise(e)}
   }
   return r;
 });
 wrapG('updateBossHud',orig=>function(){
   const r=orig.apply(this,arguments);
   const boss=mobs.find(e=>e.boss),name=boss&&boss.campKind?campBossNames[boss.campKind]:'NAJA RAINHA',el=$('bossBar').querySelector('b');
   if(el.textContent!==name)el.textContent=name;
   return r;
 });
 wrapG('drawBoss',orig=>function(e){
   if(!e.campKind)return orig.apply(this,arguments);
   if(e.act==='campHidden')return;
   const saved={...bossLook};Object.assign(bossLook,campLooks[e.campKind]);
   if(e.campKind==='leaper'&&(e.act==='campWind'||e.act==='campStun')&&Math.sin(clock*24)>0)bossLook.body=e.act==='campStun'?'fff2a8':'ffe066';
   try{return orig.apply(this,arguments)}finally{Object.assign(bossLook,saved)}
 });
 // Na cripta, as cobras da vila ficam paradas onde estavam (as ondas também esperam).
 wrapG('chase',orig=>function(e){if(camp.on&&camp.inCrypt&&!e.crypt)return;return orig.apply(this,arguments)});
}
function campEncounterUpdate(dt){
 if(camp.stage!=='encounter')return;
 // Sem estado sem saída: se o chefe do encontro sumiu sem morrer (não deveria), o encontro conta como vencido.
 if(!mobs.some(m=>m.campKind)&&camp.current){
   const e={campKind:camp.current==='voz'?'mimic':'leaper',x:cam.x,z:cam.z+3};campBossDown(e);
 }
}
// ---- Desenho e luzes dos encontros ----
function campDrawEncounter(){
 const mimic=mobs.find(m=>m.campKind==='mimic');
 camp.speakers.forEach((s,i)=>{
   const real=mimic&&mimic.act==='campHidden'&&i===mimic.real&&!s.silent;
   const j=real?.06*Math.sin(clock*41):0,y=0;
   box(s.x+j,y,s.z,.12,1.1,.12,'4a4a50');
   box(s.x+j,1.1,s.z,.8,.5,.4,s.silent?'2a2622':'5a4632');
   box(s.x+j,1.2,s.z-.21,.55,.28,.02,s.silent?'1a1816':'2b2620');
   blob(s.x+j-.2,1.33,s.z-.23,.06,.06,.03,real&&Math.sin(clock*17)>0?'ff3a4a':s.silent?'3a2a22':'ffcf7a',5,3);
   if(s.ping>0&&!s.silent){
     const r=.8+(1-s.ping)*2.6;
     for(let k=0;k<16;k++){const a=k*TAU/16,b=(k+1)*TAU/16;face([[s.x+Math.cos(a)*r,1.35,s.z+Math.sin(a)*r],[s.x+Math.cos(b)*r,1.35,s.z+Math.sin(b)*r],[s.x+Math.cos(b)*r,1.45,s.z+Math.sin(b)*r],[s.x+Math.cos(a)*r,1.45,s.z+Math.sin(a)*r]],real?'ff4a5a':'ffcf7a',s.ping)}
     if(real){const r2=r*.6;for(let k=0;k<12;k++){const a=k*TAU/12,b=(k+1)*TAU/12;face([[s.x+Math.cos(a)*r2,1.6,s.z+Math.sin(a)*r2],[s.x+Math.cos(b)*r2,1.6,s.z+Math.sin(b)*r2],[s.x+Math.cos(b)*r2,1.7,s.z+Math.sin(b)*r2],[s.x+Math.cos(a)*r2,1.7,s.z+Math.sin(a)*r2]],'ff2a3a',s.ping)}}
   }
 });
 const leaper=mobs.find(m=>m.campKind==='leaper');
 if(leaper&&leaper.target){
   const t=leaper.target,R=3.3,pulse=.75+.25*Math.sin(clock*18);
   for(let k=0;k<28;k++){const a=k*TAU/28,b=(k+1)*TAU/28,at=(ang,r)=>{const x=t.x+Math.cos(ang)*r,z=t.z+Math.sin(ang)*r;return [x,floorHeight(x,z)+.07,z]};
     face([at(a,R),at(b,R),at(b,R-.3),at(a,R-.3)],'ffb020',pulse);
     if(k%2)face([at(a,R*.45),at(b,R*.45),at(b,R*.45-.2),at(a,R*.45-.2)],'ff6a20',pulse)}
 }
}
function campEncounterLights(add){
 const mimic=mobs.find(m=>m.campKind==='mimic');
 camp.speakers.forEach((s,i)=>{
   if(s.silent)return;
   const real=mimic&&mimic.act==='campHidden'&&i===mimic.real;
   add(s.x,1.4,s.z,real&&Math.sin(clock*9)>0?'ff3a4a':'ffb060',3,.35+s.ping*.6);
 });
 const leaper=mobs.find(m=>m.campKind==='leaper');
 if(leaper&&leaper.target)add(leaper.target.x,.6,leaper.target.z,'ffb020',4,.7);
}
