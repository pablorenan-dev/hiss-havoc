'use strict';
// Chefe Naja Rainha: fases, investidas, escolta, munição arriscada, HUD e desenho.
// Naja Rainha: chefe que aparece a cada 10 ondas. Três fases (100-60%, 60-25%, 25-0%).
const bossEvery=10,bossSize=2.2,bossSpawnDuration=2.4;
const bossLook={body:'3c4a5e',bodyHurt:'8c9bb3',band:'e2b24a',belly:'f1dfb4',hood:'34304a',hoodFront:'dccb9e',mark:'f6c85a',eye:'ffe66b',rage:'ff4a3d',crown:'f2c04e',fang:'fffaf0'};
const bossSpeeds=[2.35,2.85,3.45];
let bossPending=0,bossWaves=[],bossesSlain=0,bossHudKey='',bossKnock=null;
// A campanha solo (teste) põe uma Naja a mais na onda 5; no clássico continua a cada 10.
const bossRound=r=>r>0&&(r%bossEvery===0&&!campaignStoryBosses()||campaignBossRound(r));
const bossMaxHP=r=>Math.round(1200*1.7**(Math.max(1,r/bossEvery)-1));
const bossPhase=e=>e.hp>e.maxHp*.6?1:e.hp>e.maxHp*.25?2:3;
const turnTo=(from,to,step)=>{const d=Math.atan2(Math.sin(to-from),Math.cos(to-from));return from+clamp(d,-step,step)};
function bossParts(e){
 const s=bossSize,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.07;
 const floor=e.y??floorHeight(e.x,e.z),lunge=e.lunge||0,dip=e.dip||0,headY=1.62+.05*Math.sin(e.phase*.7)-dip;
 const sink=(e.sink||0)*(headY+.6);
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+(y-sink)*s,e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>{const lift=Math.exp(-t*7);return p(w*(1-t)+Math.sin(e.phase-t*6)*(.06+.5*t),.24+(1.38-dip)*lift,.22-3.4*t+lunge*lift)};
 return {s,p,h:p(w,headY,.38+lunge),spine,w,headY,lunge};
}
function summonBoss(){
 const reach=openZones(),pool=spawnPoints.filter(point=>reach.has(point.zone)&&Math.hypot(point.x-cam.x,point.z-cam.z)>14);
 pool.sort((a,b)=>Math.abs(Math.hypot(a.x-cam.x,a.z-cam.z)-22)-Math.abs(Math.hypot(b.x-cam.x,b.z-cam.z)-22));
 for(const point of pool){
   if(!canSpawnHere(point.x,point.z))continue;
   const maxHp=bossMaxHP(round);
   mobs.push({x:point.x,z:point.z,type:0,boss:true,hp:maxHp,maxHp,phase:0,spit:99,spawnAt:clock,
     heading:Math.atan2(cam.x-point.x,cam.z-point.z),act:'move',actT:0,phaseSeen:1,lunge:0,dip:0,sink:0,hurt:0,
     cdStrike:1.5,cdSlam:3,cdSpit:3,cdBurrow:9,ammoCd:8});
   fx.push({x:point.x,y:floorHeight(point.x,point.z)+.08,z:point.z,t:1.2,life:1.2,r:6,color:'d8b46a',ring:true});
   tell('A NAJA RAINHA DESPERTOU',3.2);
   bossRoar();
   return true;
 }
 return false;
}
function bossRoar(){sound(62,1.1,'sawtooth');sound(93,.9,'sawtooth');sound(140,.6,'triangle');addPunch(.05,.04,.03)}
function summonEscorts(e,count,types){
 for(let i=0;i<count;i++){
   const a=i/count*TAU+Math.random()*.5,r=2.8+Math.random()*1.6,x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r;
   if(Math.abs(floorHeight(x,z)-floorHeight(e.x,e.z))>.3||!canSpawnHere(x,z))continue;
   const type=types[i%types.length];
   const health=snakeHealth(type,round);
   mobs.push({x,z,type,hp:health,maxHp:health,phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock});
 }
}
function bossEnrage(e,phase){
 e.act='roar';e.actT=1.5;e.lunge=0;e.sink=0;e.cdBurrow=Math.min(e.cdBurrow,2.5);
 if(phase===2){summonEscorts(e,4,[0,1]);tell('A RAINHA CHAMA A NINHADA · FASE 2',2.6)}
 else {summonEscorts(e,6,[3,0,1]);tell('A RAINHA ENFURECEU · FASE 3',2.6)}
 bossWaves.push({x:e.x,z:e.z,t:0,life:.85,r:8.5,hit:false});
 bossRoar();
}
function bossGlob(e,i){
 const src=bossParts(e).h,lead=clamp(Math.hypot(cam.x-src[0],cam.z-src[2])/9,.85,1.65);
 const spread=i?2.8:0,a=Math.random()*TAU;
 const x=clamp(cam.x+velocityX*lead*.8+Math.sin(a)*spread*Math.random(),mapWest+1.5,mapEast-1.5);
 const z=clamp(cam.z+velocityZ*lead*.8+Math.cos(a)*spread*Math.random(),mapSouth+1.5,mapNorth-1.5);
 venom.push({src,x,z,t:0,duration:clamp(Math.hypot(x-src[0],z-src[2])/9,.85,1.65)});
 sound(330-i*25,.16,'triangle');
}
// Munição arriscada: com pouca bala, a Rainha derruba uma caixa de munição colada no corpo dela.
function bossAmmo(e,dt){
 if(e.act==='under'||e.act==='sink'||drops.some(d=>d.bossAmmo))return;
 const left=ammo+reserve,low=left<magazineCapacity()*2.5;
 if(!low)return;
 if(left===0)e.ammoCd=Math.min(e.ammoCd,3);
 if((e.ammoCd-=dt)>0)return;
 const y=floorHeight(e.x,e.z),start=Math.atan2(cam.x-e.x,cam.z-e.z)+Math.PI*.5;
 for(let i=0;i<10;i++){
   const a=start+i*TAU/10,r=3.4+Math.random(),x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r;
   if(blocked(x,z,.5)||Math.abs(floorHeight(x,z)-y)>.3)continue;
   drops.push({x,z,time:14,kind:'ammo',bossAmmo:true});
   e.ammoCd=20;
   fx.push({x,y:y+.1,z,t:.7,life:.7,r:1.6,color:'89efa1',ring:true});
   tell('A RAINHA DERRUBOU MUNIÇÃO · PEGA SE TIVER CORAGEM',2.6);
   sound(1320,.09,'triangle');sound(660,.25,'triangle');
   return;
 }
 e.ammoCd=1;
}
function bossThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01,phase=bossPhase(e),pace=phase===3?.62:phase===2?.8:1;
 if(phase>e.phaseSeen&&e.act!=='under'&&e.act!=='sink'){e.phaseSeen=phase;bossEnrage(e,phase);return}
 for(const k of ['cdStrike','cdSlam','cdSpit','cdBurrow'])e[k]=Math.max(0,e[k]-dt);
 bossAmmo(e,dt);
 e.actT-=dt;
 const face=k=>{e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*k)};
 const settleHead=k=>{e.lunge=mix(e.lunge,0,Math.min(1,dt*k));e.dip=mix(e.dip,0,Math.min(1,dt*k))};
 const sight=()=>rayBlock([e.x,floorHeight(e.x,e.z)+1.4,e.z],[dx/dist,0,dz/dist])>=dist-.05;
 switch(e.act){
   case 'roar':settleHead(5);e.dip=mix(e.dip,-.35,Math.min(1,dt*6));e.phase+=dt*6;if(e.actT<=0)e.act='move';return;
   case 'windStrike':face(4.5);e.lunge=mix(e.lunge,-.5,Math.min(1,dt*7));e.dip=mix(e.dip,-.28,Math.min(1,dt*7));
     if(e.actT<=0){e.act='strike';e.actT=.3;e.hitDone=false;e.reach=clamp(dist/bossSize-.45,.7,2.9);sound(180,.25,'sawtooth')}return;
   case 'strike':{
     const u=clamp(1-e.actT/.3,0,1),ease=1-(1-u)**3;
     e.lunge=mix(-.5,e.reach,ease);e.dip=mix(-.28,1.08,ease);
     const head=bossParts(e).h;
     if(!e.hitDone&&u>.5&&Math.hypot(cam.x-head[0],cam.z-head[2])<1.55&&jumpHeight<1.5){e.hitDone=true;wound('Bote da Naja Rainha',48)}
     if(e.actT<=0){e.act='recover';e.actT=.65*pace+.15}
     return;
   }
   case 'recover':settleHead(4);if(e.actT<=0)e.act='move';return;
   case 'windSlam':face(2);e.dip=mix(e.dip,-.4,Math.min(1,dt*5));e.phase+=dt*9;
     if(e.actT<=0){bossWaves.push({x:e.x,z:e.z,t:0,life:.8,r:8,hit:false});sound(70,.55,'sawtooth');sound(110,.4,'triangle');addPunch(.035,.02,0);e.act='recover';e.actT=.5}return;
   case 'spit':face(4);e.dip=mix(e.dip,-.32,Math.min(1,dt*6));
     while(e.globs>0&&e.actT<=e.nextGlob){bossGlob(e,e.total-e.globs);e.globs--;e.nextGlob-=.24}
     if(e.actT<=0){e.act='recover';e.actT=.45}return;
   case 'sink':e.sink=clamp(1-e.actT/.8,0,1);e.phase+=dt*10;if(e.actT<=0){e.act='under';e.actT=1.6;e.target={x:cam.x,z:cam.z}}return;
   case 'under':{
     if(e.actT>.6){e.target.x=cam.x;e.target.z=cam.z}
     const tx=e.target.x-e.x,tz=e.target.z-e.z,gap=Math.hypot(tx,tz);
     if(gap>.05){const step=Math.min(gap,dt*16)/gap;e.x+=tx*step;e.z+=tz*step}
     if(e.actT<=0){
       e.y=floorHeight(e.x,e.z);e.act='rise';e.actT=.55;e.heading=Math.atan2(dx,dz);
       fx.push({x:e.x,y:e.y+.1,z:e.z,t:.6,life:.6,r:3.2,color:'c9a46a',ring:true});
       fx.push({x:e.x,y:e.y+.6,z:e.z,t:.45,life:.45,r:1.8,color:'a88a5c',plasma:true});
       sound(58,.6,'sawtooth');addPunch(.06,.03,.02);
       if(hazardDistance(e.x,e.y+.5,e.z)<2.9){
         wound('Emboscada da Naja Rainha',52);
         const away=Math.atan2(cam.x-e.x,cam.z-e.z)+(Math.hypot(cam.x-e.x,cam.z-e.z)<.3?Math.random()*TAU:0);
         bossKnock={x:Math.sin(away),z:Math.cos(away),t:.4};
       }
       // Sai do chão ao lado de quem foi atingido, pra não engolir a câmera.
       const gap=Math.hypot(cam.x-e.x,cam.z-e.z);
       if(gap<3.4){const a=gap>.3?Math.atan2(e.x-cam.x,e.z-cam.z):e.heading+Math.PI,bx=cam.x+Math.sin(a)*3.6,bz=cam.z+Math.cos(a)*3.6;if(!blocked(bx,bz,.75)&&Math.abs(floorHeight(bx,bz)-e.y)<.3){e.x=bx;e.z=bz;e.heading=a+Math.PI}}
     }
     return;
   }
   case 'rise':e.sink=clamp(e.actT/.55,0,1);if(e.actT<=0){e.sink=0;e.act='recover';e.actT=.45}return;
 }
 if(phase>=2&&!e.cdBurrow){e.act='sink';e.actT=.8;e.cdBurrow=12*pace;sound(75,.8,'triangle');tell('A Rainha se enterrou · continua andando!',1.4);return}
 if(!e.cdSlam&&dist<6){e.act='windSlam';e.actT=.9;e.cdSlam=6*pace;sound(240,.4,'triangle');return}
 if(!e.cdStrike&&dist<7.2&&sight()){e.act='windStrike';e.actT=phase===3?.55:.72;e.cdStrike=2.4*pace;sound(420,.2,'triangle');return}
 if(!e.cdSpit&&dist>6&&dist<26&&sight()){e.total=e.globs=[3,4,6][phase-1];e.act='spit';e.actT=.5+e.globs*.24;e.nextGlob=e.actT-.45;e.cdSpit=6.5*pace;sound(260,.3,'sawtooth');return}
 settleHead(3);
 if(dist>5.4)slither(e,cam.x,cam.z,bossSpeeds[phase-1]*(e.slow>0?.75:1)*(bloodMoon?1.1:1),dt);
 else {face(3);e.phase+=dt*3}
 // O corpo é sólido: quem encosta é empurrado e toma dano.
 if(dist<2.7&&jumpHeight<1.4){if(!bossKnock)bossKnock={x:dx/dist,z:dz/dist,t:.25};if(dist<2.1)wound('Esmagado pela Naja Rainha',30)}
}
function damageBoss(e,qty,instant,impact){
 if(e.sink>.55||e.act==='under')return false;
 if(bloodEnabled&&impact)emitBlood(e,impact);
 e.hp-=demoMode?e.hp:qty*.65*(instant?2.5:1)*(e.mark>0?1.32:1);e.hurt=.1;
 if(e.hp>0)return false;
 mobs.splice(mobs.indexOf(e),1);bossesSlain++;kills++;
 const reward=(5000+2500*(bossesSlain-1))*pointScale();points+=reward;
 hp=maxHP;grenades=grenadeLimit();
 drops.push({x:e.x+1.2,z:e.z,time:30,kind:'insta'},{x:e.x-1.2,z:e.z,time:30,kind:'ammo'},{x:e.x,z:e.z+1.2,time:30,kind:'double'});
 const y=floorHeight(e.x,e.z);
 for(let i=0;i<5;i++)fx.push({x:e.x+Math.sin(i*1.3)*1.4,y:y+1+i*.7,z:e.z+Math.cos(i*1.3)*1.4,t:.5+i*.12,life:.5+i*.12,r:1.6,color:i%2?'f6c85a':'ff8b5c',plasma:true});
 fx.push({x:e.x,y:y+.1,z:e.z,t:1,life:1,r:9,color:'f6c85a',ring:true});
 sound(523,.5);sound(659,.6);sound(784,.9);sound(55,1.2,'sawtooth');
 tell('NAJA RAINHA ABATIDA · +'+reward+' PTS',3.6);hud();
 return true;
}
function updateBossWaves(dt){
 for(const wave of bossWaves){
   wave.t+=dt;
   const radius=wave.r*wave.t/wave.life,distance=Math.hypot(cam.x-wave.x,cam.z-wave.z);
   if(!wave.hit&&Math.abs(distance-radius)<.8&&jumpHeight<.45){wave.hit=true;wound('Onda de choque · pula!',32)}
 }
 bossWaves=bossWaves.filter(wave=>wave.t<wave.life);
 if(bossKnock){move(cam,bossKnock.x*dt*13,bossKnock.z*dt*13,.3);if((bossKnock.t-=dt)<=0)bossKnock=null}
}
function updateBossHud(){
 const boss=mobs.find(e=>e.boss),bar=$('bossBar');
 const key=boss?Math.ceil(boss.hp/boss.maxHp*200)+':'+bossPhase(boss):bossPending>0?'wait':'';
 if(key===bossHudKey)return;
 bossHudKey=key;bar.hidden=!key;if(!key)return;
 const share=boss?clamp(boss.hp/boss.maxHp,0,1):1,phase=boss?bossPhase(boss):1;
 $('bossFill').style.width=(share*100)+'%';
 $('bossPhase').textContent=boss?'FASE '+phase:'SURGINDO…';
 bar.dataset.phase=phase;
}
function drawBossWaves(){
 for(const wave of bossWaves){
   const radius=wave.r*wave.t/wave.life,fade=1-wave.t/wave.life*.4;
   for(let i=0;i<36;i++){
     const a=i*TAU/36,b=(i+1)*TAU/36,at=(ang,r,y)=>{const x=wave.x+Math.cos(ang)*r,z=wave.z+Math.sin(ang)*r;return [x,floorHeight(x,z)+y,z]};
     face([at(a,radius,.06),at(b,radius,.06),at(b,radius-.45,.06),at(a,radius-.45,.06)],'f0c463',fade);
     face([at(a,radius,.04),at(b,radius,.04),at(b,radius,.42),at(a,radius,.42)],'ffdf8a',fade*.9);
   }
 }
}
function drawBoss(e){
 const L=bossLook,phase=bossPhase(e),rage=phase===3&&Math.sin(clock*9)>0;
 if(e.act==='under'){
   const y=floorHeight(e.x,e.z);
   for(let i=0;i<7;i++){const a=i*TAU/7+clock*4,r=.7+.25*Math.sin(clock*13+i);blob(e.x+Math.cos(a)*r,y+.12,e.z+Math.sin(a)*r,.32,.22,.32,i%2?'7a6448':'9b815b',6,3)}
   if(e.target)for(let i=0;i<24;i++){
     const a=i*TAU/24,b=(i+1)*TAU/24,at=(ang,r)=>{const x=e.target.x+Math.cos(ang)*r,z=e.target.z+Math.sin(ang)*r;return [x,floorHeight(x,z)+.07,z]};
     face([at(a,2.9),at(b,2.9),at(b,2.6),at(a,2.6)],e.actT<.6?'ff5b47':'e9b46a',.8+.2*Math.sin(clock*20));
   }
   return;
 }
 const {s,p,h,spine,w,headY,lunge}=bossParts(e),rings=[];
 const flash=(e.act==='windStrike'||e.act==='windSlam')&&Math.sin(clock*26)>0;
 const body=e.hurt>0?L.bodyHurt:rage?'5c2733':L.body;
 for(let j=0;j<=20;j++){
   const t=j/20,center=spine(t),next=spine(t+.01),dx=next[0]-center[0],dz=next[2]-center[2],len=Math.hypot(dx,dz)||1;
   const r=(.31*(1-t**1.5)+.035)*s*(t<.08?.8+t*2.5:1),ring=[];
   for(let i=0;i<10;i++){const ang=i*TAU/10,side=r*Math.cos(ang);ring.push([center[0]+side*dz/len,center[1]+r*.85*Math.sin(ang),center[2]-side*dx/len])}
   rings.push(ring);
   if(j)for(let i=0;i<10;i++){const k=(i+1)%10,col=i>5&&i<9?L.belly:j%4===1?L.band:body;face([rings[j-1][i],rings[j-1][k],ring[k],ring[i]],col,(j%2?.93:1)*(.9+.16*Math.sin((i+.5)*TAU/10)))}
 }
 // Capuz aberto: verso escuro com os "óculos" dourados, frente clara com faixas.
 const hood=(u,v,depth)=>{const width=.17+.7*Math.sin(Math.PI*Math.min(1,v*1.08))**.75;return p(w+u*width,headY-1.2+v*1.12,.27-.15*u*u+lunge*.85+depth)};
 for(let a=0;a<8;a++)for(let b=0;b<6;b++){
   const u0=-1+a/4,u1=-1+(a+1)/4,v0=b/6,v1=(b+1)/6,uc=(u0+u1)/2,vc=(v0+v1)/2;
   const spot=Math.hypot(Math.abs(uc)-.48,(vc-.62)*1.4)<.2,ring=Math.abs(Math.hypot(Math.abs(uc)-.48,(vc-.62)*1.4)-.26)<.08;
   face([hood(u0,v0,-.04),hood(u1,v0,-.04),hood(u1,v1,-.04),hood(u0,v1,-.04)],spot?L.mark:ring?'15131d':L.hood,.92+.1*vc);
   face([hood(u0,v0,.02),hood(u1,v0,.02),hood(u1,v1,.02),hood(u0,v1,.02)],Math.abs(uc)>.7?body:b%2?L.hoodFront:'7d6a52',.92+.1*(1-Math.abs(uc)));
 }
 const open=e.act==='strike'||e.act==='windStrike'||e.act==='roar'?1:0;
 const detail=(a,yy,z,rx,ry,rz,c,n=8,m=4)=>blob(...p(a+w,yy,z+.38+lunge),rx*s,ry*s,rz*s,c,n,m);
 blob(...h,.5*s,.3*s,.6*s,flash?'fff6b9':body,12,6);
 detail(0,headY-.17-open*.12,.05,.42,.13,.5,flash?'fff6b9':L.belly,10,5);
 const eye=phase===3?L.rage:L.eye;
 for(const side of [-1,1]){
   detail(side*.33,headY+.1,.2,.11,.1,.12,eye);
   detail(side*.33,headY+.12,.28,.04,.07,.03,'1a1020');
   detail(side*.16,headY-.2-open*.08,.47,.03,.13*(.5+open*.6),.03,L.fang,6,3);
   for(let k=0;k<2;k++)detail(side*(.14+k*.17),headY+.3+k*.04,-.12-k*.12,.05,.2-k*.04,.05,L.crown,6,3);
 }
 detail(0,headY+.36,-.05,.06,.26,.06,L.crown,6,3);
 if(!open&&Math.sin(clock*7+e.phase)>.3)for(const side of [-1,1])detail(side*.05,headY-.12,.68+.06,.02,.015,.12,'ff3a5a',5,3);
}

