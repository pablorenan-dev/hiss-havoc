'use strict';
// Nascimento das cobras: zonas abertas, bueiros válidos e cobras perdidas.
function spawn(){
 const roll=Math.random();
 const creepAllowed=round>=4&&mobs.filter(enemy=>enemy.type===4).length<(round<9?1:2);
 const leapChance=bloodMoon?.30:.26,armorChance=bloodMoon?.52:.40;
 const reds=mobs.filter(enemy=>enemy.type===redId).length;
 const redAllowed=round>=7&&reds<(round<14?1:2)&&Math.random()<(round<12?.06:.09);
 const type=redWave?redId:redAllowed?redId:creepAllowed&&roll<.10?4:round>=3&&roll<leapChance?3:round>=3&&roll<armorChance?2:roll>.57&&round>=2?1:0;
 const breed=breeds[type];
 const reach=openZones(),watchers=spawnWatchers();
 const pool=[];let total=0;
 for(const point of spawnPoints){
   if(!reach.has(point.zone))continue;
   const range=Math.hypot(point.x-cam.x,point.z-cam.z);
   if(range<13||watchers.some(p=>p!==cam&&Math.hypot(point.x-p.x,point.z-p.z)<13))continue;
   const weight=range<34?1:range<50?.25:.06;
   pool.push({point,weight});total+=weight;
 }
 if(!pool.length)return false;
 for(let attempt=0;attempt<30;attempt++){
   let roll=Math.random()*total,pick=pool[0].point;
   for(const entry of pool){roll-=entry.weight;if(roll<=0){pick=entry.point;break}}
   const x=pick.x+Math.random()*1.4-.7,z=pick.z+Math.random()*1.4-.7;
   if(watchers.some(p=>Math.hypot(x-p.x,z-p.z)<12)||mobs.some(e=>Math.hypot(x-e.x,z-e.z)<1.6)||
      !canSpawnHere(x,z))continue;
   const kind=pick.coffin&&!redWave&&vampAllowed()?vampId:type,elite=kind===vampId&&round>=6&&Math.random()<.08&&!mobs.some(e=>e.elite);
   const health=Math.round(snakeHealth(kind,round)*(redWave?.8:1)*(elite?3:1)*2)/2;
   mobs.push({x,z,type:kind,hp:health,maxHp:health,elite,
     phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock});
   if(elite)tell('Uma Condessa saiu do caixão…',2);
   // Na onda vermelha toda cobra é vermelha: o zumbido de cada uma nascendo virava um bipe sem fim.
   if(type===redId&&!redWave)sfxNamed('growl',.4,.8)||sound(150,.4,'sawtooth');
   return true;
 }
 return false;
}
// Quem a cobra não pode nascer perto (bueiro a menos de 13 m). No solo é só a câmera; o co-op soma os amigos.
function spawnWatchers(){return [cam]}
// Areas the player can reach through opened doors and sectors.
function openZones(){
 const reach=new Set(['start']),links=[];
 for(const door of doors)if(door.open>=1)links.push(door.links);
 for(const district of districts)if(district.open>=1&&district.links)links.push(district.links);
 let grew=true;
 while(grew){
   grew=false;
   for(const [a,b] of links)if(reach.has(a)!==reach.has(b)){reach.add(a);reach.add(b);grew=true}
 }
 for(const district of districts)if(district.open>=1&&district.inner&&reach.has(district.links[0]))reach.add(district.inner);
 return reach;
}
function canSpawnHere(x,z){
 return !blocked(x,z,.75)&&
   !districts.some(d=>d.open<1&&Math.abs(x-d.x)<d.width/2&&Math.abs(z-d.z)<d.depth/2)&&
   !!pathStep({x,z},cam.x,cam.z);
}
let nextStragglerCheck=0;
function recoverStragglers(){
 if(spawnLeft||bossPending||!mobs.length||mobs.some(e=>e.boss)||clock<nextStragglerCheck)return;
 nextStragglerCheck=clock+.75;
 const reach=openZones();
 for(const enemy of mobs){
   if(spawnProgress(enemy)<1||enemy.fuse>0||pathStep(enemy,cam.x,cam.z)){
     delete enemy.unreachableSince;
     continue;
   }
   enemy.unreachableSince??=clock;
   if(clock-enemy.unreachableSince<5)continue;
   const point=spawnPoints.find(({x,z,zone})=>
     reach.has(zone)&&spawnWatchers().every(p=>Math.hypot(x-p.x,z-p.z)>=10)&&
     !mobs.some(e=>Math.hypot(x-e.x,z-e.z)<1.6)&&canSpawnHere(x,z)
   );
   if(!point)continue;
   const {x,z}=point;
   Object.assign(enemy,{x,z,y:floorHeight(x,z),heading:Math.atan2(cam.x-x,cam.z-z),
     spawnAt:clock,leap:0,windup:0,lift:0,shove:0,vy:0,fall:0,land:0,slope:0});
   delete enemy.unreachableSince;
   tell('Uma cobra voltou por um bueiro',1.5);
 }
}
function spawnProgress(enemy){
 return enemy.spawnAt===undefined?1:clamp((clock-enemy.spawnAt)/(enemy.boss?bossSpawnDuration:spawnDuration),0,1);
}
