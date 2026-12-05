'use strict';
// Cobra radioativa (fim de jogo, depois da Naja): deixa um rastro de lodo tóxico que queima quem pisa
// e, ao morrer, entra em fusão: o corpo brilha por 3 s e explode em radiação, ferindo o jogador e as
// cobras em volta (dá pra usar como arma). Carrega perto do fim e se liga ao jogo embrulhando funções
// globais (spawn, update, reset, addCorpse, snake, goreLights, drawGore, drawSlideWind).
const radId=7,radMeltId=8;
const radFirstRound=11,radFuse=3,radBlastRadius=4.4;
const radTrailGap=.85,radPoolLife=6.5;
// Pisar no lodo: deixa lento enquanto estiver em cima e envenena por pouco tempo (dano contínuo).
const radSlowFactor=.55,radPoolPoison=2.2,radPoolDps=6,radBigPoolDps=9;
// Laço: radioativas perto umas das outras se ligam. Com 2 cospem radiação de perto, com 3 de longe (máximo).
// 1.20.2: o laço deixa elas bem mais fortes. Com 2: mais vida, mordida mais forte e cuspe mais rápido que o da
// Cuspidora azul (que voa a 9 m/s). Com 3 viram mini-chefe: muito mais vida e dano, cuspe bem rápido (ainda dá parry).
const radBondRange=8,radSpit={2:{range:10,every:3.6,hit:14,radius:1.5,arc:1.4,speed:15,min:.4},3:{range:18,every:2.6,hit:20,radius:1.9,arc:1.1,speed:23,min:.32}};
// Multiplicadores por tamanho do laço (1 = sozinha). A vida muda mantendo a porcentagem que a cobra já tinha.
const radBondHp={1:1,2:1.6,3:2.6},radBondBite={1:1,2:1.35,3:1.75};
const radLook={body:'3dff1a',dark:'1f9e0c',belly:'d6ff74'};
breeds[radId]={name:'Radioativa',body:radLook.body,belly:radLook.belly,hp:10,speed:2.55,size:1.22};
breeds[radMeltId]={name:'Fusão',body:radLook.body,belly:radLook.belly,hp:1,speed:0,size:1.22};
let sludge=[],melts=[],radDrips=[],radFlash=0,radTick=0;
// O aviso aparece só na primeira vez que o jogador vê uma radioativa, e nunca mais (fica salvo no navegador).
let radSeen=false;try{radSeen=localStorage.getItem('hissRadSeen')==='1'}catch{}
let radBondSeen=false;try{radBondSeen=localStorage.getItem('hissRadBond')==='1'}catch{}
let radPoison=0,radPoisonDps=0,radSlow=0,radHudClock=0,radBonds=[];
// Ela sai do bueiro mais devagar que as outras, num gêiser de lodo, girando.
const radRiseTime=1.7;

// Quantas podem estar vivas e a chance de uma cobra comum nascer radioativa.
const radCap=r=>r<radFirstRound?0:r<16?1:r<25?2:3;
const radChance=r=>r<radFirstRound?0:Math.min(.075,.035+(r-radFirstRound)*.004);

function radNoise(length,type,freq,endFreq,volume,q=.8,delay=0){
 if(muted)return;
 try{audio??=new AudioContext();noiseBurst(audio.currentTime+delay,length,type,freq,endFreq,volume,q)}catch{}
}
function radClick(volume=.06){radNoise(.012,'highpass',5200,3600,volume,1.2)}
function radHum(){
 if(muted)return;
 try{audio??=new AudioContext();const t=audio.currentTime;thump(t,72,48,.9,.16,'sawtooth');thump(t,144,96,.7,.06,'square')}catch{}
 for(let i=0;i<7;i++)radNoise(.012,'highpass',5200,3600,.07,1.2,i*.045+Math.random()*.04);
}

// Uma cobra comum que acabou de nascer pode virar radioativa.
function irradiate(e){
 e.type=radId;
 const health=Math.round(snakeHealth(radId,round)*2)/2;
 e.hp=e.maxHp=health;e.rx=e.x;e.rz=e.z;e.radTrail=0;
 radHum();radNoise(1.2,'bandpass',1400,300,.18,.9);radNoise(.9,'highpass',6000,2500,.06,.7,.25);
 sludge.push({x:e.x,z:e.z,t:-.4,life:radRiseTime+4,r:1.15,spin:Math.random()*TAU,vent:true});
 if(!radSeen){radSeen=true;try{localStorage.setItem('hissRadSeen','1')}catch{}tell('☢ Uma cobra radioativa saiu do esgoto! Não pisa no rastro.',2.6)}
}

// Lodo tóxico que a cobra deixa por onde passa.
function dropSludge(e,moved){
 e.radTrail=(e.radTrail||0)+moved;
 if(e.radTrail<radTrailGap)return;
 e.radTrail=0;
 const back=breeds[radId].size*.95,heading=e.heading??0;
 sludge.push({x:e.x-Math.sin(heading)*back,z:e.z-Math.cos(heading)*back,t:0,life:radPoolLife,r:.62+Math.random()*.18,spin:Math.random()*TAU});
 if(sludge.length>140)sludge.shift();
}
function sludgeHurts(){
 const floor=floorHeight(cam.x,cam.z);
 if(jumpHeight-floor>.35)return;
 for(const pool of sludge){
   if(pool.splat||pool.t<.3||pool.t>pool.life-.35)continue;
   const reach=pool.r*(pool.big?1:Math.min(1,pool.t*4))+.12;
   if(Math.hypot(cam.x-pool.x,cam.z-pool.z)<reach&&Math.abs(floorHeight(pool.x,pool.z)-floor)<.4){
     radSlow=Math.max(radSlow,.35);
     poisonPlayer(radPoolPoison,pool.big?radBigPoolDps:radPoolDps,pool.big?'Radiação da fusão':'Rastro radioativo');return;
   }
 }
}
// Veneno: tira vida aos poucos sem travar a tela nem dar invencibilidade.
function poisonPlayer(time,dps,message){
 if(mode!=='live')return;
 if(radPoison<=0){tell('☢ '+message+': envenenado!',.9);radClick(.1);sound(140,.25,'sawtooth')}
 radPoison=Math.max(radPoison,time);radPoisonDps=Math.max(radPoison>0?radPoisonDps:0,dps);
}
function updatePoison(dt){
 radSlow=Math.max(0,radSlow-dt);
 if(radPoison<=0){radPoisonDps=0;return}
 radPoison=Math.max(0,radPoison-dt);
 if(Math.random()<dt*9)radClick(.04);
 if(demoMode||mode!=='live')return;
 hp=Math.max(0,hp-radPoisonDps*dt*woundScale(round)*(perks.has(vestId)?.75:1));
 regenDelay=Math.max(regenDelay,2);
 if(hp<=0){hp=.01;inv=0;wound('Envenenado por radiação',1);return}
 radHudClock-=dt;if(radHudClock<=0){radHudClock=.2;hud()}
}

// Aplica a força do laço: escala vida e vida máxima juntas (mantém a porcentagem) e a força da mordida.
function radBondBuff(e){
 const k=radBondHp[e.bond]||1,was=e.radHpMul||1;
 if(k!==was&&e.hp>0){e.maxHp*=k/was;e.hp*=k/was;e.radHpMul=k}
 e.biteMul=radBondBite[e.bond]||1;
}

// Laço entre radioativas e cuspe radioativo.
function updateBonds(dt){
 const rads=mobs.filter(e=>e.type===radId&&!e.boss&&spawnProgress(e)>=1);
 radBonds=[];
 for(const e of rads)e.bond=1;
 for(let i=0;i<rads.length;i++)for(let j=i+1;j<rads.length;j++){
   const a=rads[i],b=rads[j];
   if(Math.hypot(a.x-b.x,a.z-b.z)>radBondRange)continue;
   const ha=parts(a).h,hb=parts(b).h;
   if(rayBlock(ha,(()=>{const d=Math.hypot(hb[0]-ha[0],hb[1]-ha[1],hb[2]-ha[2])||1;return [(hb[0]-ha[0])/d,(hb[1]-ha[1])/d,(hb[2]-ha[2])/d]})())<Math.hypot(hb[0]-ha[0],hb[1]-ha[1],hb[2]-ha[2])-.1)continue;
   radBonds.push([a,b]);
 }
 // Tamanho do grupo ligado (no máximo 3).
 for(const e of rads){
   const group=new Set([e]);let grew=true;
   while(grew){grew=false;for(const [a,b] of radBonds){if(group.has(a)!==group.has(b)){group.add(a);group.add(b);grew=true}}}
   e.bond=Math.min(3,group.size);
   radBondBuff(e);
 }
 if(radBonds.length&&!radBondSeen){radBondSeen=true;try{localStorage.setItem('hissRadBond','1')}catch{}tell('☢ As radioativas criaram um laço: juntas elas cospem radiação!',2.6)}
 if(freezeTime>0)return;
 for(const e of rads){
   if(e.bond<2)continue;
   const cfg=radSpit[e.bond];
   e.radSpitIn=(e.radSpitIn??(1+Math.random()*1.5))-dt;
   if(e.radSpitIn>0)continue;
   const src=parts(e).h,dx=cam.x-src[0],dz=cam.z-src[2],len=Math.hypot(dx,dz);
   if(len<2||len>cfg.range){e.radSpitIn=.4;continue}
   if(rayBlock(src,[dx/len,0,dz/len])<len){e.radSpitIn=.5;continue}
   venom.push({src,x:cam.x,z:cam.z,t:0,duration:clamp(len/cfg.speed,cfg.min,1.6),from:e,rad:e.bond,arc:cfg.arc,color:'7dff2a',ring:'b6ff3a',radius:cfg.radius,size:e.bond===3?1.35:1.1});
   e.radSpitIn=cfg.every*(.85+Math.random()*.3);
   sound(e.bond===3?260:340,.22,'sawtooth');radNoise(.25,'bandpass',1800,600,.14,1.5);
 }
}
// O cuspe radioativo cai antes do jogo tratar ele como cuspe comum: dano, veneno, lentidão e uma poça.
function landRadSpit(dt){
 for(const shot of [...venom]){
   if(!shot.rad||shot.reflected||shot.t+dt<shot.duration)continue;
   venom.splice(venom.indexOf(shot),1);
   const cfg=radSpit[shot.rad],y=floorHeight(shot.x,shot.z);
   fx.push({x:shot.x,y:y+.1,z:shot.z,t:.5,life:.5,r:cfg.radius+.3,color:'9dff3a',ring:true});
   fx.push({x:shot.x,y:y+.3,z:shot.z,t:.3,life:.3,r:.7,color:'7dff2a',plasma:true});
   sludge.push({x:shot.x,z:shot.z,t:.3,life:4.5,r:cfg.radius*.75,spin:Math.random()*TAU});
   for(let i=0;i<10;i++){const a=Math.random()*TAU,sp=1+Math.random()*2.5;radDrips.push({x:shot.x,y:y+.3,z:shot.z,vx:Math.sin(a)*sp,vy:2+Math.random()*2.5,vz:Math.cos(a)*sp,r:.05,t:0})}
   radNoise(.3,'lowpass',1500,200,.25,.8);sound(150,.25,'sawtooth');
   if(hazardDistance(shot.x,y+.35,shot.z)<cfg.radius){wound(shot.rad===3?'Rajada radioativa':'Cuspe radioativo',cfg.hit);radSlow=Math.max(radSlow,1.2);poisonPlayer(2,shot.rad===3?6:5,'Cuspe radioativo')}
 }
}
function drawBonds(){
 for(const [a,b] of radBonds){
   const ha=parts(a).h,hb=parts(b).h,n=16;
   for(let i=1;i<n;i++){
     const u=i/n,j=Math.sin(clock*31+i*1.7)*.22,k=Math.cos(clock*27+i*2.3)*.22;
     const r=.09+.04*Math.sin(clock*20+i);
     blob(mix(ha[0],hb[0],u)+j,mix(ha[1],hb[1],u)+.3+Math.sin(u*Math.PI)*.6+k,mix(ha[2],hb[2],u)-j,r,r,r,(i+((clock*12)|0))%3?'b6ff3a':'f4ffd6',5,3);
   }
 }
 // Aura no chão de quem está no laço (maior com 3).
 for(const e of mobs){
   if(e.type!==radId||!(e.bond>1))continue;
   const R=(e.bond===3?1.35:1)*(1+.08*Math.sin(clock*8)),y=(e.y??floorHeight(e.x,e.z))+.06;
   for(let i=0;i<20;i++){const a=i*TAU/20+clock*(e.bond===3?2:1.2),b=a+TAU/20*.6,at=(ang,rr)=>[e.x+Math.cos(ang)*rr,y,e.z+Math.sin(ang)*rr];face([at(a,R),at(b,R),at(b,R-.14),at(a,R-.14)],e.bond===3?'f4ffd6':'b6ff3a',1.4)}
 }
}

// Fusão: começa quando a cobra morre. O cadáver brilha cada vez mais rápido e depois explode.
function startMeltdown(e,corpse){
 if(corpse){corpse.type=radMeltId;corpse.life=Math.max(corpse.life,radFuse+1.2)}
 melts.push({x:e.x,z:e.z,y:floorHeight(e.x,e.z),t:0,corpse,s:breeds[radId].size,nextBeep:0});
 sound(220,.5,'sawtooth');radNoise(.25,'bandpass',2600,900,.12,2);
}
function meltdownBlast(m){
 const R=radBlastRadius,x=m.x,z=m.z,y=m.y;
 if(m.corpse){const i=corpses.indexOf(m.corpse);if(i>=0)corpses.splice(i,1)}
 // Carne, escamas brilhando e osso pra todo lado.
 const colors=['3dff1a','d6ff74','7e1525','a52b3b','b6ff3a','d8c7b2','5d1422'];
 for(let i=0;i<30;i++){
   const a=Math.random()*TAU,sp=2+Math.random()*5;
   addGib(x+Math.sin(a)*.4,y+.6,z+Math.cos(a)*.4,Math.sin(a)*sp,3+Math.random()*5,Math.cos(a)*sp,(.07+Math.random()*.11)*m.s,colors[i%colors.length]);
 }
 bloodBurst(x,y+.8,z,90,0,0,0,4.2);
 if(bloodEnabled){
   for(let i=0;i<70;i++){
     const a=Math.random()*TAU,sp=1+Math.random()*4.5;
     blood.push({x,y:y+.7,z,vx:Math.sin(a)*sp,vy:1+Math.random()*4,vz:Math.cos(a)*sp,t:0,life:.6+Math.random()*.6,size:.035+Math.random()*.05,color:i%2?'7dff2a':'c8ff4a'});
   }
   if(blood.length>320)blood.splice(0,blood.length-320);
   for(let i=0;i<5;i++){const a=Math.random()*TAU,d=1+Math.random()*2.4;addPool(x+Math.sin(a)*d,z+Math.cos(a)*d,.55+Math.random()*.5,.2+i*.08)}
 }
 addPool(x,z,2.5,0,22,'18240f');
 sludge.push({x,z,t:.3,life:9,r:2.3,spin:Math.random()*TAU,big:true});
 // Clarão, onda de choque e plasma (o clarão grande também ilumina a rua).
 fx.push({x,y:y+.9,z,t:.55,life:.55,r:2.6,color:'eaffb0'});
 fx.push({x,y:y+1.1,z,t:.45,life:.45,r:1.9,color:'7dff2a',plasma:true});
 fx.push({x,y:y+.12,z,t:.75,life:.75,r:R+.4,color:'b6ff3a',ring:true});
 fx.push({x,y:y+.2,z,t:1,life:1,r:R*.6,color:'3dff1a',ring:true});
 // Dano nas cobras em volta: no centro mata quase tudo, na borda tira metade da vida.
 for(const other of [...mobs]){
   if(other.boss||spawnProgress(other)<1||!mobs.includes(other))continue;
   const d=Math.hypot(other.x-x,other.z-z);if(d>=R)continue;
   killStyle='blast';damage(other,other.maxHp*mix(1.5,.5,d/R),false,true,{x,z});killStyle=null;
   if(mobs.includes(other)){const k=1-d/R,dx=(other.x-x)/(d||1),dz=(other.z-z)/(d||1);other.shove=1.6*k;other.pushX=dx;other.pushZ=dz}
 }
 // Dano no jogador.
 const d=hazardDistance(x,y+.55,z),near=Math.hypot(cam.x-x,cam.z-z);
 if(d<R)wound('Fusão radioativa',Math.round(mix(40,15,d/R)));
 if(near<14){addPunch(.09*(1-near/14),.05*(1-near/14),.06*(1-near/14));radFlash=Math.max(radFlash,.75*(1-near/16))}
 if(near<8)splatterScreen(near,'blast');
 // Som: estouro grave, chiado de rádio e o contador Geiger enlouquecendo.
 if(!muted)try{
   audio??=new AudioContext();const t=audio.currentTime;
   thump(t,110,30,.55,.6);thump(t,60,24,.9,.45,'sawtooth');
   noiseBurst(t,.6,'lowpass',1800,90,.5,.7);noiseBurst(t+.02,.9,'bandpass',3200,500,.2,1.6);
 }catch{}
 sound(880,.6,'sawtooth');sound(55,1,'square');
 for(let i=0;i<14;i++)radNoise(.012,'highpass',5200,3600,.09,1.2,.1+i*.05+Math.random()*.05);
}

function updateRadioactive(dt){
 radFlash=Math.max(0,radFlash-dt*1.1);
 // As cobras e o cadáver pulsam entre neon e escuro; na fusão piscam branco cada vez mais rápido.
 const pulse=.5+.5*Math.sin(clock*5);
 breeds[radId].body=pulse>.5?radLook.body:radLook.dark;
 const hot=melts.reduce((max,m)=>Math.max(max,m.t/radFuse),0),flick=Math.sin(clock*(10+hot*42))>0;
 breeds[radMeltId].body=flick?(hot>.6?'f4ffd6':'b6ff3a'):radLook.body;breeds[radMeltId].belly=flick?'ffffff':radLook.belly;
 if(mode!=='live')return;
 for(const pool of sludge)pool.t+=dt;
 sludge=sludge.filter(pool=>pool.t<pool.life);
 let nearest=Infinity;
 for(const e of mobs){
   if(e.type!==radId)continue;
   nearest=Math.min(nearest,Math.hypot(e.x-cam.x,e.z-cam.z));
   if(spawnProgress(e)<1){e.rx=e.x;e.rz=e.z;continue}
   const moved=Math.hypot(e.x-(e.rx??e.x),e.z-(e.rz??e.z));e.rx=e.x;e.rz=e.z;
   if(moved<1.5)dropSludge(e,moved);
 }
 updateDrips(dt);
 sludgeHurts();
 updatePoison(dt);
 updateBonds(dt);
 for(const m of [...melts]){
   m.t+=dt;if(m.t>=m.nextBeep){m.nextBeep=m.t+mix(.42,.06,m.t/radFuse);sound(mix(900,1900,m.t/radFuse),.06,'square')}
   if(m.t>=radFuse){melts.splice(melts.indexOf(m),1);meltdownBlast(m)}
 }
 // Contador Geiger: estala mais rápido quanto mais perto de uma radioativa.
 if(nearest<15){radTick-=dt*mix(22,1.5,nearest/15);if(radTick<=0){radTick=.4+Math.random()*.9;radClick(mix(.08,.025,nearest/15))}}
}

// Radiação escorrendo dos olhos e da boca: gotas que caem e espirram no chão.
function radFace(e){
 const {s,p,w,headY}=parts(e);
 return {s,eyes:[-1,1].map(side=>p(side*.30+w,headY+.02,.86)),mouth:p(w,headY-.13,.93),p,w,headY};
}
function updateDrips(dt){
 for(const e of mobs){
   if(e.type!==radId||e.boss)continue;
   const rise=spawnProgress(e);if(rise<.55)continue;
   e.dripClock=(e.dripClock||0)-dt;if(e.dripClock>0)continue;
   e.dripClock=.07+Math.random()*.1;
   const f=radFace(e),from=Math.random()<.45?f.mouth:f.eyes[Math.random()<.5?0:1],big=from===f.mouth;
   radDrips.push({x:from[0]+(Math.random()-.5)*.06,y:from[1]-(big?.12:.18)*f.s,z:from[2]+(Math.random()-.5)*.06,vx:(Math.random()-.5)*.25,vy:-.2,vz:(Math.random()-.5)*.25,r:(big?.055:.04)*f.s,t:0});
 }
 for(const d of radDrips){
   d.t+=dt;d.vy-=12*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
   const floor=floorHeight(d.x,d.z);
   if(d.y<=floor+.04){d.dead=true;if(Math.random()<.35)sludge.push({x:d.x,z:d.z,t:.3,life:1.6,r:.16+Math.random()*.1,spin:Math.random()*TAU,splat:true})}
 }
 radDrips=radDrips.filter(d=>!d.dead&&d.t<2);
 if(radDrips.length>160)radDrips.splice(0,radDrips.length-160);
}
function drawRadioactive(){
 drawBonds();
 for(const d of radDrips){if(Math.hypot(d.x-cam.x,d.z-cam.z)<26)blob(d.x,d.y,d.z,d.r,d.r*(1.4+Math.min(1.6,-d.vy*.25)),d.r,d.t<.15?'eaffb0':'7dff2a',5,3)}
 for(const pool of sludge){
   if(Math.hypot(pool.x-cam.x,pool.z-cam.z)>34)continue;
   const fade=1-easeMotion((pool.t-(pool.life-1.2))/1.2),grow=pool.big?1:easeMotion(pool.t/.35),r=pool.r*grow*fade;
   if(r<.05)continue;
   const y=floorHeight(pool.x,pool.z)+.05,shine=Math.sin(clock*6+pool.spin*3)>0;
   const at=(a,rr,lift=0)=>[pool.x+Math.cos(pool.spin+a)*rr,y+lift,pool.z+Math.sin(pool.spin+a)*rr];
   const outer=[],inner=[];
   for(let i=0;i<8;i++){const a=i*TAU/8,j=.78+.3*Math.sin(pool.spin*7+i*2.3);outer.push(at(a,r*j));inner.push(at(a+.4,r*j*.55,.008))}
   face(outer,fade>.4?'27b80f':'14520a',1.35);face(inner,shine?'c8ff4a':'7dff2a',1.5);
   // Bolhas que sobem e estouram.
   for(let i=0;i<(pool.big?5:2);i++){
     const u=(clock*.9+pool.spin+i*.37)%1,a=pool.spin*3+i*2.1,rr=r*.5*((i*.61)%1);
     const b=.05+.06*Math.sin(u*Math.PI);
     blob(pool.x+Math.cos(a)*rr,y+.02+u*.12,pool.z+Math.sin(a)*rr,b,b*.8,b,u>.8?'eaffb0':'9dff3a',5,3);
   }
 }
 // Fusão: núcleo brilhando e o círculo de perigo no chão.
 for(const m of melts){
   const u=m.t/radFuse,beat=.5+.5*Math.sin(clock*(10+u*40)),r=(.35+u*.55)*(1+beat*.25);
   blob(m.x,m.y+.6+u*.3,m.z,r,r,r,beat>.5?'f4ffd6':'7dff2a',8,4);
   const R=radBlastRadius;
   for(let i=0;i<32;i++){
     const a=i*TAU/32+clock*.6,b=(i+.55)*TAU/32+clock*.6,ring=(ang,rr)=>[m.x+Math.cos(ang)*rr,m.y+.07,m.z+Math.sin(ang)*rr];
     face([ring(a,R),ring(b,R),ring(b,R-.18),ring(a,R-.18)],beat>.5?'d8ff3a':'5adf1a',1.4);
   }
   const inR=R*(1-u);if(inR>.3)for(let i=0;i<24;i++){
     const a=i*TAU/24,b=(i+1)*TAU/24,ring=(ang,rr)=>[m.x+Math.cos(ang)*rr,m.y+.06,m.z+Math.sin(ang)*rr];
     face([ring(a,inR),ring(b,inR),ring(b,inR-.1),ring(a,inR-.1)],'b6ff3a',1.2);
   }
 }
}
// Detalhes por cima do corpo: olhos acesos, cristais nas costas e partículas flutuando.
function radioactiveExtras(e){
 const {s,p,spine,w,headY}=parts(e),glow=Math.sin(clock*5)>0;
 for(const side of [-1,1]){
   blob(...p(side*.30+w,headY+.07,.81),.125*s,.155*s,.11*s,glow?'f4ffb0':'d8ff3a',8,4);
   blob(...p(side*.31+w,headY+.07,.915),.028*s,.1*s,.02*s,'0b2205',6,3);
   // Lágrimas de radiação: escorrem do olho pela bochecha.
   for(let k=1;k<5;k++)blob(...p(side*(.31+k*.012)+w,headY+.03-k*.075,.86-k*.018),(.05-k*.005)*s,.06*s,.035*s,k%2?'9dff3a':'d8ff3a',5,3);
   const grow=(clock*1.3+side*.37+e.phase)%1;
   blob(...p(side*.36+w,headY-.29-grow*.08,.80),.04*s*(.6+grow*.6),.05*s*(.6+grow),.04*s*(.6+grow*.6),'eaffb0',5,3);
 }
 // Baba radioativa pendurada na boca, esticando até pingar.
 const drool=(clock*1.1+e.phase*.3)%1;
 for(let k=0;k<4;k++){const u=k/3*drool;blob(...p(w+.02,headY-.17-u*.32,.93-u*.03),(.055-k*.008)*s,.05*s,.05*s,k===3?'eaffb0':'7dff2a',5,3)}
 for(const side of [-.12,.12])blob(...p(w+side,headY-.16,.9),.04*s,.035*s,.04*s,'9dff3a',5,3);
 for(let j=1;j<7;j++){const c=spine(j*.12),k=1-j*.11;blob(c[0],c[1]+.3*s*k,c[2],.07*s*k,.19*s*k,.07*s*k,(j+((clock*6)|0))%3===0?'f4ffb0':'9dff3a',5,3)}
 for(let i=0;i<4;i++){
   const a=clock*1.7+i*TAU/4+e.phase,u=(clock*.6+i*.25)%1,c=spine(.1+i*.15);
   blob(c[0]+Math.cos(a)*.55*s,c[1]+.2+u*.9,c[2]+Math.sin(a)*.55*s,.045,.045,.045,u>.7?'eaffb0':'7dff2a',4,2);
 }
}
function radLights(active){
 for(const e of mobs){
   if(e.type!==radId||e.boss)continue;
   const k=spawnProgress(e)<1?1.5+.5*Math.sin(clock*20):.75+.3*Math.sin(clock*5);
   active.push({x:e.x,y:(e.y??0)+.8,z:e.z,r2:12,inv:1/12,r:.35*k,g:1.25*k,b:.18*k});
 }
 for(const [a,b] of radBonds){const k=.8+.4*Math.sin(clock*23);active.push({x:(a.x+b.x)/2,y:((a.y??0)+(b.y??0))/2+1.5,z:(a.z+b.z)/2,r2:10,inv:.1,r:.4*k,g:1.2*k,b:.3*k})}
 for(const m of melts){
   const u=m.t/radFuse,k=(.8+u*1.4)*(.6+.4*Math.sin(clock*(10+u*40)));
   active.push({x:m.x,y:m.y+1,z:m.z,r2:22,inv:1/22,r:.5*k,g:1.4*k,b:.3*k});
 }
 for(let i=sludge.length-1,n=0;i>=0&&n<10;i--){
   const pool=sludge[i],fade=1-pool.t/pool.life;if(fade<.2)continue;n++;
   const k=fade*(.75+.25*Math.sin(clock*6+pool.spin)),r2=pool.big?16:2.8;
   active.push({x:pool.x,y:floorHeight(pool.x,pool.z)+.35,z:pool.z,r2,inv:1/r2,r:.25*k,g:.95*k,b:.12*k});
 }
}
function radOverlay(){
 if(radPoison>0&&mode==='live'){
   ctx.save();ctx.globalAlpha=.16+.08*Math.sin(clock*9);
   const v=ctx.createRadialGradient(width/2,height/2,height*.25,width/2,height/2,Math.max(width,height)*.62);
   v.addColorStop(0,'rgba(61,255,26,0)');v.addColorStop(1,'#3dff1a');ctx.fillStyle=v;ctx.fillRect(0,0,width,height);ctx.restore();
 }
 if(radFlash<=0)return;
 ctx.save();ctx.globalAlpha=Math.min(.55,radFlash*.6);
 const g=ctx.createRadialGradient(width/2,height/2,height*.1,width/2,height/2,Math.max(width,height)*.7);
 g.addColorStop(0,'#eaffb0');g.addColorStop(1,'#3dff1a');
 ctx.fillStyle=g;ctx.fillRect(0,0,width,height);ctx.restore();
}

// Saída do bueiro: gêiser verde, a cobra sobe girando e brilhando.
function drawRadSpawn(e,orig){
 const progress=spawnProgress(e),rise=easeMotion(progress),y0=floorHeight(e.x,e.z);
 const start=layer.length;orig(e);
 const size=mix(.2,1,rise),offset=(1-rise)*1.1,twist=(1-rise)*TAU*1.25,c=Math.cos(twist),sn=Math.sin(twist);
 for(let i=start;i<layer.length;i++){
   layer[i].v=layer[i].v.map(([x,y,z])=>{const dx=(x-e.x)*size,dz=(z-e.z)*size;return [e.x+dx*c-dz*sn,y*size-offset,e.z+dx*sn+dz*c]});
   if(progress<.8&&Math.sin(clock*30+i)>.3)layer[i].col=tint('eaffb0',1.2);
 }
 // Coluna de lodo jorrando e gotas caindo em volta.
 const burst=Math.sin(Math.min(1,progress*1.25)*Math.PI);
 for(let i=0;i<10;i++){
   const u=(clock*2.2+i*.13)%1,h=u*3.2*burst,a=i*2.4+clock*3,rr=.18+u*.45;
   const b=(.16+.12*(1-u))*burst;if(b<.03)continue;
   blob(e.x+Math.cos(a)*rr,y0+.1+h,e.z+Math.sin(a)*rr,b,b*1.3,b,u<.3?'eaffb0':i%2?'7dff2a':'3dff1a',6,3);
 }
 for(let i=0;i<8;i++){
   const a=i*TAU/8+progress*2,r=.5+progress*1.6,h=Math.sin(progress*Math.PI)*(.5+i%3*.25),b=.06+.06*Math.sin(progress*Math.PI);
   blob(e.x+Math.cos(a)*r,y0+.1+h,e.z+Math.sin(a)*r,b,b,b,'9dff3a',5,3);
 }
}

// Ligações com o resto do jogo.
for(const [name,wrap] of [
 ['spawn',orig=>function(){
   const before=mobs.length,ok=orig.apply(this,arguments);
   if(ok&&!redWave&&mobs.length>before){
     const e=mobs[mobs.length-1];
     if(e.type>=0&&e.type<=3&&!e.elite&&mobs.filter(other=>other.type===radId).length<radCap(round)&&Math.random()<radChance(round))irradiate(e);
   }
   return ok}],
 ['spawnProgress',orig=>function(e){return e&&e.type===radId&&!e.boss&&e.spawnAt!==undefined?clamp((clock-e.spawnAt)/radRiseTime,0,1):orig.apply(this,arguments)}],
 ['drawSpawningSnake',orig=>function(e){if(e&&e.type===radId&&!e.boss&&spawnProgress(e)<1)return drawRadSpawn(e,snake);return orig.apply(this,arguments)}],
 ['update',orig=>function(dt){if(mode==='live')landRadSpit(dt);const out=orig.apply(this,arguments);updateRadioactive(dt);return out}],
 ['reset',orig=>function(){sludge=[];melts=[];radDrips=[];radBonds=[];radFlash=radPoison=radPoisonDps=radSlow=0;return orig.apply(this,arguments)}],
 ['addCorpse',orig=>function(e){const out=orig.apply(this,arguments);if(e&&e.type===radId&&!e.boss){const last=corpses[corpses.length-1];startMeltdown(e,last&&last.x===e.x&&last.z===e.z?last:null)};return out}],
 ['snake',orig=>function(e){const out=orig.apply(this,arguments);if(e&&e.type===radId&&!e.boss&&!(e.mist>0))radioactiveExtras(e);return out}],
 ['movePlayer',orig=>function(dt,x,z,n,running,speed){return orig.call(this,dt,x,z,n,running&&!(radSlow>0),radSlow>0?speed*radSlowFactor:speed)}],
 ['goreLights',orig=>function(active){const out=orig.apply(this,arguments);radLights(active);return out}],
 ['drawGore',orig=>function(){drawRadioactive();return orig.apply(this,arguments)}],
 ['drawSlideWind',orig=>function(){const out=orig.apply(this,arguments);radOverlay();return out}]
]){const orig=window[name];if(typeof orig==='function')window[name]=wrap(orig)}
