'use strict';
// Corpo a corpo: chute e faca.
const bootDuration=.64,knifeDuration=.44;
let bootTime=0;
function meleeTargets(range,minimumDot=.64){
 const forwardX=Math.sin(cam.yaw),forwardZ=Math.cos(cam.yaw);
 return mobs.filter(enemy=>{
   const dx=enemy.x-cam.x,dz=enemy.z-cam.z,distance=Math.hypot(dx,dz);
   if(spawnProgress(enemy)<1||distance>=range||dx*forwardX+dz*forwardZ<distance*minimumDot||!canBite(enemy))return false;
   return distance<.01||rayBlock([cam.x,jumpHeight+.72,cam.z],[dx/distance,0,dz/distance])>=distance;
 });
}
function boot(){
 if(mode!=='live'||bootTime>0||knifeTime>0||tossTime>0||drink||glory)return;
 bootTime=bootDuration;cool=Math.max(cool,.52);
 sfxNamed('whoosh',.5,1.4);sound(144,.13,'triangle');
}
// O chute pega todas as cobras no cone à frente, não só a mais próxima.
function bootImpact(){
 const targets=meleeTargets(4,.5);
 if(!targets.length){addPunch(-.012,.01,.015);return false}
 for(const enemy of targets){
   const dx=enemy.x-cam.x,dz=enemy.z-cam.z,length=Math.hypot(dx,dz);
   enemy.pushX=length>.01?dx/length:Math.sin(cam.yaw);
   enemy.pushZ=length>.01?dz/length:Math.cos(cam.yaw);
   enemy.shove=enemy.boss?0:8;enemy.leap=0;enemy.lift=0;
   fx.push({x:enemy.x,y:floorHeight(enemy.x,enemy.z)+.25,z:enemy.z,r:.78,t:.22,life:.22,color:'e2c3a2',ring:true});
 }
 hitFlash=.18;$('hitmarker').classList.toggle('critical',false);
 sfxNamed('slam',.6,1.1);sound(82,.19,'triangle');
 if(targets.length>1)tell('CHUTE ×'+targets.length,.55);
 addPunch(.03,(Math.random()<.5?-1:1)*.035,-.06);
 return true;
}
function knife(){
 if(mode!=='live'||knifeTime>0||bootTime>0||tossTime>0||drink||glory)return;
 // Cobra atordoada perto: a faca vira execução (glory kill).
 if(tryGlory())return;
 knifeTime=knifeDuration;cool=Math.max(cool,.37);
 sfxNamed('knife',.6); // (1.36) som novo do golpe (corte seco); o sound(330) que tocava junto saiu
 // O parry acompanha o golpe da faca/adaga: V, M4 e o botão de toque rebatem cuspes.
 if(typeof parry==='function')parry(true);
}
function knifeImpact(){
 const dagger=perks.has(daggerId),targets=meleeTargets(dagger?5.6:2.85,dagger?.42:.49);
 if(!targets.length){addPunch(-.008,.014,.012);playGore('swish');return false}
 let killedAny=false,headCut=false;
 for(const enemy of targets){
   knifeHit(enemy,false,dagger);
   killStyle=dagger?'dagger':'knife';
   // Adaga do Drácula com a mira na cabeça: mata na hora (menos chefes e Condessa).
   const head=dagger&&headKillable(enemy)&&headOnCrosshair(enemy,6.2,1.15);headCut||=head;
   const killed=damage(enemy,dagger?(14+round*.8)*healthScale(round)*(enemy.type===vampId?2:1):3.4,insta>0||head,false,cam,bloodEnabled?(head?parts(enemy).h:parts(enemy).spine(.12)):null);
   killStyle=null;if(killed&&dagger){hp=Math.min(maxHP,hp+2);updateLifeHud()}killedAny||=killed;
   fx.push({x:enemy.x,y:floorHeight(enemy.x,enemy.z)+.78,z:enemy.z,t:.16,life:.16,r:dagger?.4:.22,color:dagger?'ff3048':'f4d3bc'});
 }
 showHit(killedAny);knifeBloody=3.5;
 if(targets.length>1)tell('CORTE ×'+targets.length,.55);
 else if(headCut)tell('DEGOLA!',.55);
 playGore('stab');addPunch(.026,-.05,-.055);hud();return true;
}
function updateMelee(dt){
 const prevBoot=bootTime,prevKnife=knifeTime;
 if(bootFreeze>0)bootFreeze=Math.max(0,bootFreeze-dt);else bootTime=Math.max(0,bootTime-dt);
 if(knifeFreeze>0)knifeFreeze=Math.max(0,knifeFreeze-dt);else knifeTime=Math.max(0,knifeTime-dt);
 if(prevBoot>.46&&bootTime<=.46&&bootImpact())bootFreeze=.075;
 if(prevKnife>.29&&knifeTime<=.29&&knifeImpact())knifeFreeze=.08;
}
