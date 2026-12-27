'use strict';
// Laço de atualização: cores retrô e update(dt) a cada quadro.
function retroColors(){
 const green=bloodMoon?.64:1,blue=bloodMoon?.70:1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=y*width+x,p=pixels[i],d=(x&1)*4+(y&1)*2;
   const r=Math.min(255,((p&255)+d)&~7),g=Math.min(255,((p>>8&255)*green+d)&~7),b=Math.min(255,((p>>16&255)*blue+d)&~7);
   pixels[i]=(255<<24)|(b<<16)|(g<<8)|r;
 }
}
function update(dt){clock+=dt;damageFlash=Math.max(0,damageFlash-dt);hitFlash=Math.max(0,hitFlash-dt);$('hitmarker').hidden=!hitFlash;if(mode!=='live')return;recoverRecoil(dt);updatePunch(dt);animateBox(dt);updateWeaponSwap(dt);updateProjectiles(dt);updateFlames(dt);updateElectricFields(dt);updateMelee(dt);updateCrouch(dt);updateParry(dt);updateDrink(dt);updateDistricts(dt);updateCastle(dt);updateGore(dt);updateToss(dt);updateFire(dt);for(const puff of smoke)puff.t+=dt;smoke=smoke.filter(puff=>puff.t<puff.life);
 for(const drop of blood)drop.t+=dt;
 blood=blood.filter(drop=>drop.t<drop.life);zoom=mix(zoom,aimed&&!drink&&!reloading&&!weaponSwap&&!dashTime&&!slideTime&&!bootTime&&!knifeTime&&!boltCycling()?1:0,Math.min(1,dt*14*campaignAimRate()));let turn=(bindDown('lookRight')?1:0)-(bindDown('lookLeft')?1:0);cam.yaw+=turn*dt*1.8;const {x,z}=movementInput();let n=Math.hypot(x,z),run=!aimed&&n>.1&&(bindDown('run')||runTouch)&&stamina>1&&!slideTime&&!dashTime&&onGround&&!crouchHeld;
stamina=clamp(stamina+(run?-17:dashTime?0:17*(typeof staminaRecoveryMultiplier==='function'?staminaRecoveryMultiplier():1))*dt,0,maxStamina());$('energy').style.width=(stamina/maxStamina()*100)+'%';let speed=(aimed?2.2:run?6.2:3.45)*(weapon===lmgId?.90:1)*(crouching()?crouchSpeed:1);
if(!glory)movePlayer(dt,x,z,n,run,speed);updateGlory(dt);recoverHealth(dt);
cool=Math.max(0,cool-dt);kick=Math.max(0,kick-dt*7);inv=Math.max(0,inv-dt);if(reloading>0){reloading=Math.max(0,reloading-dt);if(pumpLoad&&weapon===7)updatePumpLoad();if(!reloading){stopReloadSound();reloadTotal=0;if(pumpLoad)pumpLoad=null;else{const count=Math.min(magazineCapacity()-ammo,reserve);ammo+=count;reserve-=count}hud()}}if((held||touchFire)&&!glory)fire();
if(announcement>0&&(announcement-=dt)<=0)tell('',0);updateEmbers(dt);if(campaignHoldsWaves()){}else if(spawnLeft){spawnDelay-=dt;if(spawnDelay<=0&&mobs.length<(redWave?6:aliveCap(round)+(bloodMoon?4:0))){if(spawn())spawnLeft--;spawnDelay=redWave?Math.max(.9,1.8-round*.04):spawnGap(round)*(bloodMoon?.8:1)}}else if(!mobs.length&&!bossPending){if(!interlude){interlude=breather(round);grenades=Math.min(grenadeLimit(),grenades+1);hp=Math.min(maxHP,hp+15);tell(interlude>3?(bossRound(round)?'TRÉGUA! ':'Onda concluída! ')+'+1 granada · próxima em '+Math.ceil(interlude)+' s':'Onda concluída! +1 granada',2.7);hud()}else{const before=Math.ceil(interlude);if((interlude-=dt)<=0){round++;beginRound()}else if(before<=10&&before>3&&Math.ceil(interlude)<before&&announcement<=0)tell('Próxima onda em '+Math.ceil(interlude)+' s',.9)}}
if(bossPending>0&&(bossPending-=dt)<=0)bossPending=summonBoss()?0:.5;
recoverStragglers();
updateBossWaves(dt);updateBossHud();
if(insta>0||doublePoints>0||freezeTime>0){
 const wasFrozen=freezeTime>0;
 insta=Math.max(0,insta-dt);doublePoints=Math.max(0,doublePoints-dt);freezeTime=Math.max(0,freezeTime-dt);
 if(wasFrozen&&!freezeTime){tell('As cobras descongelaram',1.2);sound(330,.2,'triangle')}
 renderPowerHud();
}
nukeFlash=Math.max(0,nukeFlash-dt);
for(const drop of drops){
 drop.time-=dt;
 if(drop.time>0&&Math.hypot(cam.x-drop.x,jumpHeight-floorHeight(drop.x,drop.z),cam.z-drop.z)<1.25)collectDrop(drop);
}
drops=drops.filter(drop=>drop.time>0);
for(let e of [...mobs]){chase(e,dt);if(mode!=='live')return}
for(let shot of venom){
 shot.t+=dt;
 if(shot.t>=shot.duration&&shot.reflected){reflectedBlast(shot);continue}
 if(shot.t>=shot.duration){fx.push({x:shot.x,y:floorHeight(shot.x,shot.z)+.22,z:shot.z,t:.48,life:.48,r:2.15,color:'66c6fa'});
 if(hazardDistance(shot.x,floorHeight(shot.x,shot.z)+.35,shot.z)<(shot.hitR??2.15))wound('Veneno em área',shot.dmg??34);sound(165,.18)}
}
venom=venom.filter(s=>s.t<s.duration);if(mode!=='live')return;
updateGrenades(dt);
for(const f of fx)f.t-=dt;
fx=fx.filter(f=>f.t>0);
showNearbyOffer();
}
