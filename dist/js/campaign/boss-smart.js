'use strict';
// ---- (1.36) Chefes espertos ----
// 1) Desvio: quando o jogador fica mirando num chefe (a mira em cima dele por um instante), ele dá um passo
//    rápido de lado, como os chefes de Resident Evil Village. O Conde desvia mais vezes; os outros, menos.
//    Só desvia andando (não no meio de um ataque, tonto, dormindo ou numa cena) e nunca pra dentro da parede.
// 2) Torrinhas: o Conde não alcança quem fica numa torrinha. Se o jogador ficar lá, ele vai até a ponte, cospe
//    fogo na torrinha (o jogador queima, com as bordas da tela em chamas) e depois recua pro meio pra dar espaço
//    de sair.
const bossDodgeCfg={dracula:{cd:[2.2,3.4],aim:.28},daughter:{cd:[3.6,5],aim:.4},leaper:{cd:[4.5,6],aim:.45},mimic:{cd:[4,6],aim:.45},brain:{cd:[4.5,6],aim:.5},croc:{cd:[5,7],aim:.5},guardian:{cd:[6,8],aim:.55}};
function bossAimedAt(e){
 const b=typeof campMobBounds==='function'?campMobBounds(e):{base:0,top:2,r:1};
 const cy=(b.base+b.top)/2,vx=e.x-cam.x,vy=cy-cam.y,vz=e.z-cam.z,d=Math.hypot(vx,vy,vz);if(d>32||d<2)return false;
 const fx0=Math.sin(cam.yaw)*Math.cos(cam.pitch),fy0=Math.sin(cam.pitch),fz0=Math.cos(cam.yaw)*Math.cos(cam.pitch);
 const dot=(vx*fx0+vy*fy0+vz*fz0)/d,ang=Math.acos(clamp(dot,-1,1));
 return ang<Math.atan2((b.r||1)*.9,d)+.03;
}
function bossDodgeTick(e,dt){
 const cfg=bossDodgeCfg[e.campKind];if(!cfg||!camp.on||campCut||e.dying||e.sleeping)return false;
 if(e.dodge){
   const D=e.dodge;D.t-=dt;const k=Math.min(1,D.t/.26+.3),sp=11*k*dt,nx=e.x+D.vx*sp,nz=e.z+D.vz*sp;
   if(!blocked(nx,nz,.9)){e.x=nx;e.z=nz}else D.t=0;
   e.phase+=dt*10;e.lunge=0;
   if(D.t<=0)e.dodge=null;
   return true;
 }
 e.dodgeCd=(e.dodgeCd??2)-dt;
 if(e.act!=='move'||e.dodgeCd>0){e.aimT=0;return false}
 if(bossAimedAt(e)&&(held||aimed||touchFire))e.aimT=(e.aimT||0)+dt*1.6;else if(bossAimedAt(e))e.aimT=(e.aimT||0)+dt;else e.aimT=Math.max(0,(e.aimT||0)-dt*2);
 if(e.aimT<cfg.aim)return false;
 // de lado em relação à linha de tiro; escolhe o lado livre
 const ax=e.x-cam.x,az=e.z-cam.z,al=Math.hypot(ax,az)||1,px=-az/al,pz=ax/al;
 let s=Math.random()<.5?1:-1;
 if(blocked(e.x+px*s*2.4,e.z+pz*s*2.4,.9))s=-s;
 if(blocked(e.x+px*s*2.4,e.z+pz*s*2.4,.9)){e.dodgeCd=.8;return false}
 e.dodge={vx:px*s,vz:pz*s,t:.26};e.aimT=0;e.dodgeCd=cfg.cd[0]+Math.random()*(cfg.cd[1]-cfg.cd[0]);
 sfxNamed('whoosh',.55,1.2+Math.random()*.2,e.x,e.z)||sound(220,.12,'triangle');
 fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:.3,life:.3,r:1.4,color:e.campKind==='dracula'?'8a0a14':'cfc8dc',ring:true});
 return true;
}
// --- Conde x torrinha ---
function dracTurretTick(e,dt){
 if(!camp.on||campCut||e.campKind!=='dracula'||e.act==='dying'||e.breath)return false;
 const T=cntTurrets.find(t=>Math.hypot(cam.x-t.x,cam.z-t.z)<t.r-.2);
 const F=e.tFire;
 if(!F){
   e.onTurretT=T?(e.onTurretT||0)+dt:0;e.tFireCd=(e.tFireCd??0)-dt;
   if(!T||e.onTurretT<2.2||e.tFireCd>0||e.act!=='move')return false;
   e.tFire={T,ph:'go',t:0};e.act='dracTurret';sound(70,.6,'sawtooth');return true;
 }
 F.t+=dt;e.phase+=dt*5;
 const sx=Math.sign(F.T.x),bx=sx*7.6,bz=-610;
 e.heading=turnTo(e.heading??0,Math.atan2(F.T.x-e.x,F.T.z-e.z),dt*6);
 if(F.ph==='go'){
   const dx=bx-e.x,dz=bz-e.z,d=Math.hypot(dx,dz);
   if(d>.4){const st=Math.min(d,8*dt);e.x+=dx/d*st;e.z+=dz/d*st}
   if(d<=.4||F.t>3){F.ph='fire';F.t=0;sfxNamed('fire',.9,.7,e.x,e.z);sound(55,1.2,'sawtooth')}
   return true;
 }
 if(F.ph==='fire'){
   // jato de fogo da boca até a torrinha
   const {h}=bossParts(e);
   for(let k=0;k<3;k++){const u=Math.random(),x=mix(h[0],F.T.x,u)+(Math.random()-.5)*u*2,z=mix(h[2],F.T.z,u)+(Math.random()-.5)*u*2,y=mix(h[1],floorHeight(F.T.x,F.T.z)+1,u);
     fx.push({x,y,z,t:.35,life:.35,r:.5+u*.9,color:Math.random()<.5?'ff7a20':'ffc040',plasma:true})}
   if(Math.random()<dt*6)fx.push({x:F.T.x+(Math.random()-.5)*4,y:floorHeight(F.T.x,F.T.z)+.2,z:F.T.z+(Math.random()-.5)*4,t:.6,life:.6,r:1.2,color:'ff5a10',plasma:true});
   F.burn=(F.burn||0)-dt;
   if(Math.hypot(cam.x-F.T.x,cam.z-F.T.z)<F.T.r+.6&&F.burn<=0){F.burn=.35;wound('Fogo do Conde na torrinha',8)}
   if(F.t>2){F.ph='back';F.t=0}
   return true;
 }
 // recua pro meio da torre e dá espaço
 const dx=0-e.x,dz=-610-e.z,d=Math.hypot(dx,dz);
 if(d>.5){const st=Math.min(d,6*dt);e.x+=dx/d*st;e.z+=dz/d*st}
 if(F.t>1.6){e.tFire=null;e.act='move';e.tFireCd=7;e.onTurretT=0}
 return true;
}
function installBossSmartHooks(wrapG){
 wrapG('bossThink',orig=>function(e,dt){
   if(camp.on&&e.campKind&&mode==='live'){
     if(e.campKind==='dracula'&&dracTurretTick(e,dt))return;
     if(bossDodgeTick(e,dt))return;
   }
   return orig.apply(this,arguments);
 });
}
