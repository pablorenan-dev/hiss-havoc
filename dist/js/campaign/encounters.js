'use strict';
// Campanha solo (teste): Naja da onda 5 e os dois encontros dos sinais de rádio.
// Os chefes usam o corpo da Naja Rainha (mesma colisão de tiro, desenho e barra de vida) com cores e
// regras próprias. A diferença entre as lutas está no que tu precisa fazer, não só no dano e na vida:
// - A Imitadora (rua oeste e praça): cinco rádios tocam a mesma voz ao mesmo tempo. Ela está num deles,
//   e o dela toca um pouco atrasado (o eco). Quando ela troca de rádio, dá pra ver a terra mexendo por baixo
//   no caminho. Chega no certo e ela sai; no errado vem cobra e ela foge pra outro. Cada vez que sai, ela
//   imita o poder de outra cobra: cuspe da Cuspidora, salto da Saltante, casca da Couraçada, minas da
//   Creeper ou a fúria da Vermelha.
// - A Mãe-Saltante (rua leste): couraçada. Ela marca o chão e salta; se tu sair da marca, ela fica presa
//   no chão uns segundos e aí toma dano cheio. Quanto menos vida, mais rápido e mais longe ela pula, e
//   emenda dois ou três saltos seguidos.

const campLooks={
 mimic:{body:'7f8c86',bodyHurt:'c8d4ce',band:'3a4a44',belly:'d8d0b8',hood:'4a5550',hoodFront:'b8b0a0',mark:'ff4a5a',eye:'ff4a5a',crown:'5a6660'},
 leaper:{body:'c9a227',bodyHurt:'f5e27a',band:'6b4a12',belly:'fff0a1',hood:'7a5a14',hoodFront:'ffe08a',mark:'3a2a08',eye:'ff5a3d',crown:'8a6a1a'},
 guardian:{body:'b8ab92',bodyHurt:'eee4cc',band:'5a4a7a',belly:'e8dcc0',hood:'4a3f5a',hoodFront:'cfc2a4',mark:'9a7aff',eye:'9a7aff',crown:'cfc2a4'}
};
const campBossNames={mimic:'A IMITADORA',leaper:'MÃE-SALTANTE',guardian:'GUARDIÃO DA CRIPTA',croc:'CROCODILO RADIOATIVO',brain:'A COBRA-CÉREBRO'};
const campSpeakerSpots=[[-20,-10],[-28,-4],[-14.4,8],[-19.8,17.6],[-9,-4]];
// Poderes que a Imitadora copia (um por vez que ela sai do rádio, sem repetir).
const campMimicPowers={
 spit:{name:'A CUSPIDORA',look:{body:'69c0f0',band:'2a5a7a',hood:'3a6a8a'}},
 leap:{name:'A SALTANTE',look:{body:'f5ce52',band:'7a5a14',hood:'8a6a1a'}},
 shell:{name:'A COURAÇADA',look:{body:'b891d1',band:'5a3a7a',hood:'6a4a8a'}},
 mines:{name:'A CREEPER',look:{body:'385b36',band:'1a2a1a',hood:'2a4a2a'}},
 rage:{name:'A VERMELHA',look:{body:'b3222a',band:'5a0a0a',hood:'7a1414'}}
};

function campMakeBoss(kind,x,z,hp){
 const e={x,z,type:0,boss:true,campKind:kind,hp,maxHp:hp,phase:0,spit:99,spawnAt:clock,
   heading:Math.atan2(cam.x-x,cam.z-z),act:'move',actT:0,phaseSeen:3,lunge:0,dip:0,sink:0,hurt:0,
   cdStrike:1.5,cdSlam:3,cdSpit:4,cdBurrow:999,ammoCd:8};
 mobs.push(e);
 return e;
}
function campStartEncounter(id){
 if(camp.stage!=='seek'||camp.done.has(id))return;
 camp.current=id;camp.stage='encounter';
 const scale=1+Math.max(0,round-8)*.06;
 if(id==='croc'||id==='cerebro'){campStartPathBoss(id,scale)}
 else if(id==='voz'){
   camp.speakers=campSpeakerSpots.map(([x,z])=>({x,z,silent:false,ping:0}));
   const e=campMakeBoss('mimic',0,0,Math.round(1150*scale));
   delete e.spawnAt;
   e.nextHp=e.maxHp*2/3;e.addT=4;
   e.powers=Object.keys(campMimicPowers).sort(()=>Math.random()-.5);
   campHide(e,Math.floor(Math.random()*camp.speakers.length));
   campSay('RÁDIO · Cinco rádios entre a rua oeste e a praça, todos com a mesma voz. Um deles não é rádio.',6);
   campSay('Os falsos tocam juntos. O dela toca um tiquinho atrasado, como um eco. E quando ela troca de rádio, a terra mexe.',6.5);
   tell('A VOZ · RUA OESTE',2.6);
 }else{
   const e=campMakeBoss('leaper',17.6,15,Math.round(700*scale)) // 1.26: era 1150, a luta passava de 5 min;
   e.cdLeap=2.4;e.addT=6;e.tier=1;
   e.swarmT=5;
   tell('O NINHO · RUA LESTE',2.6);
 }
 sound(70,1,'sawtooth');sound(105,.8,'triangle');
 campObjective();
 campPlayEncounterIntro(id);
}
// ---- A Imitadora ----
function campHide(e,index,from=null){
 const s=camp.speakers[index];
 e.real=index;e.act='campHidden';e.sink=1;e.pulse=1.6;e.power=null;
 const side=s.x<-17?1.3:-1.3;
 for(const sp of camp.speakers){sp.silent=false;sp.ping=0;sp.late=0}
 // Ela vai por baixo da terra até o rádio novo (dá pra seguir com os olhos).
 if(from){camp.mimicTravel={x0:from.x,z0:from.z,x1:s.x+side,z1:s.z,t:0,dur:2.6};e.pulse=2.8;sfxCampAt('burrow',(from.x+s.x)/2,(from.z+s.z)/2)}
 e.x=s.x+side;e.z=s.z;e.y=undefined;
}
function campMimicThink(e,dt){
 e.hurt=Math.max(0,e.hurt-dt);
 const tr=camp.mimicTravel;
 if(tr){tr.t+=dt;if(tr.t>=tr.dur)camp.mimicTravel=null}
 if(e.act==='campHidden'){
   e.sink=1;
   e.pulse-=dt;
   if(e.pulse<=0&&!camp.mimicTravel){
     e.pulse=3.4;
     // Os falsos tocam juntos; o dela vem atrasado (o eco).
     camp.speakers.forEach((s,i)=>{
       if(s.silent)return;
       const late=i===e.real?.55:0;s.late=late;s.ping=late?0:1;
       setTimeout(()=>{if(camp.on&&mode==='live'&&!s.silent){if(late)s.ping=1;campVoice(campPanTo(s.x,s.z),campGainAt(s.x,s.z)*.8,false)}},late*1000);
     });
     if(!camp.said.has('mimicVoice'+(e.cycle||0))){camp.said.add('mimicVoice'+(e.cycle||0));campSay('RÁDIOS · "…socorro… tô aqui… venham…" (a mesma voz em todos)',3.4)}
   }
   for(const s of camp.speakers)s.ping=Math.max(0,s.ping-dt*.8);
   // Chegar perto decide: no rádio certo ela sai; no errado a gravação atrai cobras e ela foge pra outro.
   if(!camp.mimicTravel)camp.speakers.forEach((s,i)=>{
     if(s.silent||Math.hypot(cam.x-s.x,cam.z-s.z)>2.5||e.act!=='campHidden')return;
     if(i===e.real)campMimicOut(e);
     else{
       s.silent=true;
       campNoise(.6,.09,campPanTo(s.x,s.z),700,1.5);
       tell('Rádio velho · a gravação atraiu cobras · ela trocou de rádio',2);
       const type=e.lastPower==='spit'?1:e.lastPower==='leap'?3:e.lastPower==='mines'?4:0;
       for(let k=0;k<3;k++)campSpawnNear(s.x,s.z,k===2?type:0);
       const live=camp.speakers.map((sp,k)=>k).filter(k=>!camp.speakers[k].silent&&k!==e.real);
       if(live.length){const from={x:e.x,z:e.z};campHide(e,live[Math.floor(Math.random()*live.length)],from);camp.speakers[i].silent=true}
     }
   });
   // Pressão enquanto ela está escondida: cobras comuns vão chegando.
   e.addT-=dt;
   if(e.addT<=0){e.addT=4.5;if(mobs.filter(m=>!m.boss).length<6)spawn()}
   return;
 }
 if(e.act==='under'){
   // Afundou: vai por baixo da terra pra outro rádio.
   let next=Math.floor(Math.random()*camp.speakers.length);if(next===e.real)next=(next+1+Math.floor(Math.random()*(camp.speakers.length-1)))%camp.speakers.length;
   e.lastPower=e.power;
   campHide(e,next,{x:e.x,z:e.z});
   tell('Ela voltou pra baixo da terra · procura o eco',1.8);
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
 campMimicPower(e,dt);
}
function campMimicOut(e){
 e.act='rise';e.actT=.55;e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);e.exposeT=9;e.cycle=(e.cycle||0)+1;
 e.power=e.powers[(e.cycle-1)%e.powers.length];e.cdSpit=e.power==='spit'?1:5;e.cdLeap=1.2;e.mineT=1.5;e.cdStrike=1;
 fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:.8,life:.8,r:4,color:'ff4a5a',ring:true});
 tell('A IMITADORA SAIU · ELA IMITA '+campMimicPowers[e.power].name+'!',2.6);bossRoar();
 if(e.cycle===1)campSay('Não era gente. Elas aprenderam a imitar a nossa voz. E essa aprendeu a imitar as outras cobras.',6);
}
// O que ela faz enquanto está fora, conforme o poder copiado.
function campMimicPower(e,dt){
 const dist=Math.hypot(cam.x-e.x,cam.z-e.z);
 switch(e.power){
   case 'leap':
     if(e.act==='campWind'||e.act==='campLeap'||e.act==='campStun'||e.act==='move')return campLeaperThink(e,dt);
     break;
   case 'mines':
     // Minas: marca o chão embaixo de ti e estoura depois de um instante.
     e.mineT-=dt;
     if(e.mineT<=0&&e.act==='move'){e.mineT=2.2;camp.mines=camp.mines||[];camp.mines.push({x:cam.x+velocityX*.3,z:cam.z+velocityZ*.3,t:1});sfxCampAt('mineSet',cam.x,cam.z)}
     break;
   case 'rage':
     e.slow=-1;e.cdStrike=Math.min(e.cdStrike,1.1);
     if(e.act==='move'&&dist>3)slither(e,cam.x,cam.z,3.6,dt);
     break;
   case 'spit':
     e.cdSpit=Math.min(e.cdSpit,2.4);
     break;
 }
 campOrigBossThink(e,dt);
}
function campMinesTick(dt){
 if(!camp.mines)return;
 for(const m of camp.mines){
   m.t-=dt;
   if(m.t<=0&&!m.done){
     m.done=true;
     bossWaves.push({x:m.x,z:m.z,t:0,life:.4,r:2.6,hit:true});
     fx.push({x:m.x,y:.6,z:m.z,t:.5,life:.5,r:2.4,color:'7aff6a',plasma:true});
     sound(90,.4,'sawtooth');sfxCampAt('mineBoom',m.x,m.z);addPunch(.03,.02,0);
     if(Math.hypot(cam.x-m.x,cam.z-m.z)<2.4&&jumpHeight<1.2)wound('Mina da Imitadora',22);
   }
 }
 camp.mines=camp.mines.filter(m=>!m.done);
}
// ---- A Mãe-Saltante ----
// Fases da Mãe-Saltante pela vida: quanto menos vida, mais rápido e mais longe o salto, e emenda saltos.
const campLeapTiers=[null,
 {wind:.78,dur:.62,radius:4.2,stun:2.4,lead:.5,chain:0,speed:2.9,adds:7},
 {wind:.58,dur:.5,radius:4.8,stun:1.9,lead:.65,chain:1,speed:3.4,adds:5.5},
 // (1.29, nerf) a 3ª fase era wind .4, salto .42 s, raio 5,4, mira .8 à frente, 3 saltos emendados e passo 4:
 // pedia três dashes seguidos e não sobrava stamina. Agora tem um pouco mais de aviso e desviar devolve stamina;
 // os 3 saltos emendados continuam (pedido do Lobo depois de jogar a 1.29.0).
 {wind:.52,dur:.48,radius:5,stun:1.75,lead:.6,chain:2,speed:3.5,adds:4.5}];
function campLeapCfg(e){
 if(e.campKind!=='leaper')return {wind:.7,dur:.55,radius:4.4,stun:1.8,lead:.55,chain:0,speed:3,adds:99};
 const f=e.hp/e.maxHp,tier=f>2/3?1:f>1/3?2:3;
 if(e.tier&&tier>e.tier){
   
   bossRoar();fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:1,life:1,r:7,color:'ff6a20',ring:true});
   if(e.act==='campStun'){e.act='recover';e.actT=.3}
 }
 e.tier=tier;
 return campLeapTiers[tier];
}
function campLeapStart(e,cfg,wind){
 let tx=cam.x+velocityX*cfg.lead,tz=cam.z+velocityZ*cfg.lead;
 if(blocked(tx,tz,.9)||Math.abs(floorHeight(tx,tz)-floorHeight(e.x,e.z))>.3){tx=cam.x;tz=cam.z}
 e.target={x:tx,z:tz};e.leapR=cfg.radius;e.act='campWind';e.actT=wind;sound(330,.35,'triangle');
}
function campLeaperThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);
 const cfg=campLeapCfg(e),dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01;
 if(e.campKind==='leaper'){
   e.addT-=dt;
   if(e.addT<=0){e.addT=cfg.adds;if(mobs.filter(m=>m.type===3&&!m.boss).length<1+e.tier)campSpawnNear(e.x,e.z,3)}
   // O enxame: bandos pequenos de filhotes, um pouco mais seguidos quanto menos vida ela tem.
   // (1.27, nerf) eram 4 a 6 a cada 4 a 7 s e cada mordida tirava 32: um bando matava de uma vez.
   e.swarmT=(e.swarmT??8)-dt;if(e.swarmT<=0){e.swarmT=14-e.tier*2;campSpawnMinis(e.x,e.z,1+e.tier)}
 }
 const faceTo=(x,z,k)=>{e.heading=turnTo(e.heading??0,Math.atan2(x-e.x,z-e.z),dt*k)};
 switch(e.act){
   case 'campWind':
     faceTo(e.target.x,e.target.z,8);e.dip=mix(e.dip,-.45,Math.min(1,dt*8));e.lunge=mix(e.lunge,-.35,Math.min(1,dt*8));e.phase+=dt*(10+e.tier*4||10);
     e.actT-=dt;
     if(e.actT<=0){e.act='campLeap';e.leapDur=cfg.dur;e.actT=cfg.dur;e.from={x:e.x,z:e.z};sound(260,.25,'sawtooth')}
     return;
   case 'campLeap':{
     e.actT-=dt;
     const u=clamp(1-e.actT/e.leapDur,0,1);
     e.x=mix(e.from.x,e.target.x,u);e.z=mix(e.from.z,e.target.z,u);
     e.y=floorHeight(e.x,e.z)+Math.sin(Math.PI*u)*(3.4+cfg.radius*.2);
     e.dip=mix(e.dip,.2,Math.min(1,dt*5));e.lunge=mix(e.lunge,.4,Math.min(1,dt*5));
     if(e.actT>0)return;
     delete e.y;
     const R=e.leapR||cfg.radius;
     bossWaves.push({x:e.x,z:e.z,t:0,life:.5,r:R+1.4,hit:true});
     fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:.6,life:.6,r:R,color:'f2c94c',ring:true});
     sound(60,.6,'sawtooth');addPunch(.05,.03,.02);
     const gap=Math.hypot(cam.x-e.x,cam.z-e.z);
     e.target=null;
     if(gap<R&&jumpHeight<1.3){
       wound('Salto da Mãe-Saltante',32+(e.tier||1)*6);
       const a=Math.atan2(cam.x-e.x,cam.z-e.z);bossKnock={x:Math.sin(a),z:Math.cos(a),t:.35};
       e.act='recover';e.actT=.7;e.cdLeap=2.6;e.chainLeft=0;
     }else if(e.chainLeft>0){
       // Emenda outro salto sem parar.
       // (1.29) desviar devolve um pouco de stamina, pra dar pra fugir do salto emendado.
       if(e.campKind==='leaper')stamina=Math.min(maxStamina(),stamina+14);
       e.chainLeft--;campLeapStart(e,cfg,cfg.wind*.8);
     }else{
       if(e.campKind==='leaper')stamina=Math.min(maxStamina(),stamina+14);
       e.act='campStun';e.actT=cfg.stun;e.cdLeap=2.8;
       sound(420,.2,'square');sound(630,.25,'square');
     }
     return;
   }
   case 'campStun':
     e.actT-=dt;e.dip=mix(e.dip,1,Math.min(1,dt*7));e.lunge=mix(e.lunge,.7,Math.min(1,dt*7));e.phase+=dt*14;
     if(e.actT<=0){e.act='recover';e.actT=.4}
     return;
   case 'move':break;
   default:campOrigBossThink(e,dt);return;
 }
 e.cdLeap-=dt;e.cdSlam=Math.max(0,e.cdSlam-dt);
 if(e.cdLeap<=0&&dist>2.5&&dist<24){
   e.chainLeft=cfg.chain;campLeapStart(e,cfg,cfg.wind);
   return;
 }
 if(dist<4.4&&!e.cdSlam){e.act='windSlam';e.actT=.7;e.cdSlam=4.5;sound(240,.4,'triangle');return}
 e.lunge=mix(e.lunge,0,Math.min(1,dt*3));e.dip=mix(e.dip,0,Math.min(1,dt*3));
 // Na última fase ela fica doida: tremendo, cabeça pra lá e pra cá.
 if(e.tier===3){e.phase+=dt*8;e.heading+=Math.sin(clock*13)*dt*2}
 if(dist>3.4)slither(e,cam.x,cam.z,cfg.speed*(e.slow>0?.75:1),dt);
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
// (1.27) Sem texto: o tiro que não fere bate na couraça com faísca e um "tink" metálico.
function campArmorHint(e,text){
 const p=bossParts(e).h||[e.x,1.4,e.z];
 if(clock-(camp.warned[e.campKind]||-9)>.12){camp.warned[e.campKind]=clock;fx.push({x:p[0]+(Math.random()-.5)*.6,y:p[1]+(Math.random()-.5)*.4,z:p[2]+(Math.random()-.5)*.6,t:.14,life:.14,r:.35,color:'e8e0c0'});sound(1900+Math.random()*500,.04,'square');sound(2600,.03,'triangle')}
}
function campBossDamage(e,qty,instant,impact){
 if(e.sink>.55||e.act==='under'||e.act==='campHidden')return false;
 let mul=1;
 // (1.33) Pedido do Lobo: fora do atordoamento ela toma metade do que tomava (.3 → .15); atordoada fica igual.
 if(e.campKind==='leaper'){if(e.act==='campStun')mul=1.6;else{mul=.15;campArmorHint(e,'A couraça segura o tiro · faz ela errar o salto')}}
 if(e.campKind==='mimic'&&e.power==='shell'&&Math.hypot(cam.x-e.x,cam.z-e.z)>6){mul=.2;campArmorHint(e,'Casca da Couraçada · chega perto pra ferir')}
 if(e.campKind==='croc'||e.campKind==='brain'){mul=campPathDamageMul(e);if(!mul)return false}
 if(e.campKind==='daughter'&&(e.act==='dagMist'||e.mistT>0))return false;
 if(e.campKind==='dracula'){mul=campDracDamageMul(e);if(!mul)return false}
 if(e.campKind==='guardian'&&e.sleeping){const stab=killStyle==='knife'||killStyle==='dagger';campGuardianWake(e,stab);if(stab){e.hp-=e.maxHp*.25;e.hurt=.25;if(impact&&bloodEnabled)emitBlood(e,impact);return false}}
 if(e.campKind==='guardian'&&campShieldUp()){mul=.06;campArmorHint(e,'')}
 if(bloodEnabled&&impact&&mul>=1)emitBlood(e,impact);
 e.hp-=demoMode?e.hp:qty*.65*(instant&&mul>=1?2.5:1)*mul*(e.mark>0?1.32:1);
 e.hurt=mul>=1?.1:.03;
 if(e.campKind==='dracula'&&campDracFloor(e))return false;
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
 if(e.campKind==='daughter'){campDaughterDown(e);return}
 if(e.campKind==='dracula'){campDraculaDown(e);return}
 const id=camp.current||(e.campKind==='mimic'?'voz':'ninho');
 camp.done.add(id);camp.current=null;camp.speakers=[];camp.mines=[];camp.mimicTravel=null;campPathBossCleanup();
 const reward=2000*pointScale();points+=reward;hp=maxHP;grenades=grenadeLimit();
 drops.push({x:e.x+1.2,z:e.z,time:30,kind:'ammo'});
 // As cobras que sobraram fogem pros bueiros: o respiro é respiro de verdade.
 for(const m of [...mobs])if(!m.boss){fx.push({x:m.x,y:floorHeight(m.x,m.z)+.3,z:m.z,t:.5,life:.5,r:1.2,color:'8a7a6a'});mobs.splice(mobs.indexOf(m),1)}
 tell(campBossNames[e.campKind]+' CAIU · +'+reward+' PTS',3.2);
 campDropKey(e.x,e.z,id);
 hud();campObjective();
}
const campCalmTime=26; // calmaria depois da Naja (s)
function campNajaDown(e){
 camp.najaDown=true;
 camp.najaAt=e?{x:e.x,z:e.z}:{x:0,z:-6};
 // As cobras que sobraram fogem pros bueiros: a calmaria é calmaria de verdade.
 spawnLeft=0;for(const m of [...mobs])if(!m.boss){fx.push({x:m.x,y:floorHeight(m.x,m.z)+.3,z:m.z,t:.5,life:.5,r:1.2,color:'8a7a6a'});mobs.splice(mobs.indexOf(m),1)}
 campSay('RÁDIO · …uma chave. Ela tinha uma chave presa na coroa.',4.5);
 // (1.27) A chave cai na hora, sem calmaria de espera.
 campDropKey(camp.najaAt.x,camp.najaAt.z,'naja');
}
// (1.27) Munição nas lutas de chefe da campanha, como a Naja faz: com pouca bala, o chefe derruba uma caixa
// de munição perto dele (a cada 18 s, ou 3 s se a bala acabou de vez), e as cobras que ele traz têm
// boa chance de largar munição ao morrer. Assim nenhuma luta deixa o jogador sem bala.
function campAmmoLow(){return ammo+reserve<magazineCapacity()*2.5}
function campBossAmmoTick(dt){
 const e=mobs.find(m=>m.boss&&m.campKind&&!m.brainClone);if(!e){camp.ammoCd=4;return}
 if(!campAmmoLow()||drops.some(d=>d.bossAmmo))return;
 if(ammo+reserve===0)camp.ammoCd=Math.min(camp.ammoCd??3,3);
 if((camp.ammoCd=(camp.ammoCd??4)-dt)>0)return;
 const y=floorHeight(cam.x,cam.z),start=Math.atan2(cam.x-e.x,cam.z-e.z)+Math.PI*.5;
 for(let i=0;i<14;i++){
   // perto do chefe (meio caminho entre ele e o jogador), senão perto do jogador
   const near=i<10,a=start+i*TAU/10,r=near?3.4+Math.random():2+Math.random();
   const ox=near?mix(e.x,cam.x,.35):cam.x,oz=near?mix(e.z,cam.z,.35):cam.z,x=ox+Math.sin(a)*r,z=oz+Math.cos(a)*r;
   if(blocked(x,z,.5)||Math.abs(floorHeight(x,z)-y)>.6)continue;
   drops.push({x,z,time:16,kind:'ammo',bossAmmo:true});
   fx.push({x,y:floorHeight(x,z)+.1,z,t:.7,life:.7,r:1.6,color:'89efa1',ring:true});
   sound(1320,.09,'triangle');sound(660,.25,'triangle');
   camp.ammoCd=18;return;
 }
 camp.ammoCd=1;
}
let campOrigBossThink=null;
function installEncounterHooks(wrapG){
 wrapG('rollDrop',orig=>function(e){
   if(camp.on&&mobs.some(m=>m.boss)&&campAmmoLow()&&!drops.some(d=>d.kind==='ammo')&&Math.random()<.4){drops.push({x:e.x,z:e.z,time:20,kind:'ammo'});return}
   return orig.apply(this,arguments);
 });
 wrapG('bossThink',orig=>{campOrigBossThink=orig;return function(e,dt){
   if(e.campKind==='mimic')return campMimicThink(e,dt);
   if(e.campKind==='leaper')return campLeaperThink(e,dt);
   if(e.campKind==='guardian')return campGuardianThink(e,dt);
   if(e.campKind==='croc')return campCrocThink(e,dt);
   if(e.campKind==='brain')return campBrainThink(e,dt);
   return orig.apply(this,arguments);
 }});
 wrapG('damageBoss',orig=>function(e){
   if(e.campKind)return campBossDamage.apply(this,arguments);
   if(!camp.on||!e.campNaja)return orig.apply(this,arguments);
   const before=points,r=orig.apply(this,arguments);
   if(r){
     points=before+Math.round((points-before)*campNajaRewardShare);
     tell('NAJA RAINHA ABATIDA · +'+(points-before)+' PTS',3.6);hud();
     campNajaDown(e);
   }
   return r;
 });
 wrapG('summonBoss',orig=>function(){
   const r=orig.apply(this,arguments);
   if(r&&camp.on&&round===campNajaRound&&!camp.najaDown){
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
   if(e.campKind==='leaper'&&e.tier===3&&Math.sin(clock*11)>.4)bossLook.body='ff7a3a';
   if(e.campKind==='mimic'&&e.power)Object.assign(bossLook,campMimicPowers[e.power].look);
   // Cada chefe da campanha tem o próprio modelo (campaign/boss-models.js); embaixo da terra segue o desenho da Naja.
   const model=e.act!=='under'&&campBossModel(e.campKind);
   try{return model?model(e):orig.apply(this,arguments)}finally{Object.assign(bossLook,saved)}
 });
 // Na cripta, as cobras da vila ficam paradas onde estavam (as ondas também esperam).
 wrapG('chase',orig=>function(e){if(camp.on&&camp.inCrypt&&!e.crypt)return;return orig.apply(this,arguments)});
}
function campEncounterUpdate(dt){
 campMinesTick(dt);
 if(camp.stage!=='encounter')return;
 // Sem estado sem saída: se o chefe do encontro sumiu sem morrer (não deveria), o encontro conta como vencido.
 if(!mobs.some(m=>m.campKind)&&camp.current){
   const e={campKind:camp.current==='voz'?'mimic':'leaper',x:cam.x,z:cam.z+3};campBossDown(e);
 }
}
// ---- Desenho e luzes dos encontros ----
function campDrawEncounter(){
 camp.speakers.forEach((s,i)=>{
   box(s.x,0,s.z,.12,1.1,.12,'4a4a50');
   box(s.x,1.1,s.z,.8,.5,.4,s.silent?'2a2622':'5a4632');
   box(s.x,1.2,s.z-.21,.55,.28,.02,s.silent?'1a1816':'2b2620');
   blob(s.x-.2,1.33,s.z-.23,.06,.06,.03,s.silent?'3a2a22':s.ping>.5?'ffe0a0':'ffcf7a',5,3);
   if(s.ping>0&&!s.silent){
     const r=.8+(1-s.ping)*2.6;
     for(let k=0;k<16;k++){const a=k*TAU/16,b=(k+1)*TAU/16;face([[s.x+Math.cos(a)*r,1.35,s.z+Math.sin(a)*r],[s.x+Math.cos(b)*r,1.35,s.z+Math.sin(b)*r],[s.x+Math.cos(b)*r,1.45,s.z+Math.sin(b)*r],[s.x+Math.cos(a)*r,1.45,s.z+Math.sin(a)*r]],'ffcf7a',.5+s.ping*.6)}
   }
 });
 // A terra mexendo no caminho dela entre um rádio e outro.
 const tr=camp.mimicTravel;
 if(tr){const u=clamp(tr.t/tr.dur,0,1),x=mix(tr.x0,tr.x1,u),z=mix(tr.z0,tr.z1,u),bump=.32+.08*Math.sin(clock*14);
   blob(x,.02,z,1.1,bump,1.1,'4a3a2a',8,3);
   for(let k=0;k<5;k++){const hop=(clock*2.6+k*.2)%1;blob(x+Math.sin(k*2.1)*.8,.1+Math.sin(hop*Math.PI)*.7,z+Math.cos(k*2.1)*.8,.09,.09,.09,'6a5a44',4,2)}
   for(let k=1;k<6;k++){const v=Math.max(0,u-k*.05),bx=mix(tr.x0,tr.x1,v),bz=mix(tr.z0,tr.z1,v);ground(bx,bz,.8,.8,'2e2418',.02)}}
 // Minas da Creeper copiada.
 for(const m of camp.mines||[]){const pulse=Math.sin(clock*(18+(1-m.t)*30))>0;
   for(let k=0;k<20;k++){const a=k*TAU/20,b=(k+1)*TAU/20,r=2.4;face([[m.x+Math.cos(a)*r,.08,m.z+Math.sin(a)*r],[m.x+Math.cos(b)*r,.08,m.z+Math.sin(b)*r],[m.x+Math.cos(b)*(r-.25),.08,m.z+Math.sin(b)*(r-.25)],[m.x+Math.cos(a)*(r-.25),.08,m.z+Math.sin(a)*(r-.25)]],pulse?'7aff6a':'2a6a2a',1)}
   blob(m.x,.15,m.z,.3,.15,.3,pulse?'baff9a':'3a8a3a',6,3)}
 const leaper=mobs.find(m=>m.campKind&&m.target&&(m.act==='campWind'||m.act==='campLeap'));
 if(leaper&&leaper.target){
   const t=leaper.target,R=leaper.leapR||4,pulse=.75+.25*Math.sin(clock*18);
   for(let k=0;k<28;k++){const a=k*TAU/28,b=(k+1)*TAU/28,at=(ang,r)=>{const x=t.x+Math.cos(ang)*r,z=t.z+Math.sin(ang)*r;return [x,floorHeight(x,z)+.07,z]};
     face([at(a,R),at(b,R),at(b,R-.3),at(a,R-.3)],'ffb020',pulse);
     if(k%2)face([at(a,R*.45),at(b,R*.45),at(b,R*.45-.2),at(a,R*.45-.2)],'ff6a20',pulse)}
 }
}
function campEncounterLights(add){
 camp.speakers.forEach(s=>{if(!s.silent)add(s.x,1.4,s.z,'ffb060',3,.35+s.ping*.6)});
 const leaper=mobs.find(m=>m.campKind&&m.target);
 if(leaper)add(leaper.target.x,.6,leaper.target.z,'ffb020',4,.7);
 for(const m of camp.mines||[])add(m.x,.6,m.z,'7aff6a',3,.6);
}
