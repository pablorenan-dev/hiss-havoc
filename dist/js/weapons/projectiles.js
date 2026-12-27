'use strict';
// Projéteis: plasma da raygun, virote da besta, campo elétrico e marcador de acerto.
function burstPlasma(position,shot,direct){
 const [x,y,z]=position,radius=shot.packed?5.4:3.7;
 fx.push({x,y,z,r:radius,t:.41,life:.41,color:shot.packed?'bb75ff':'69ffaa',plasma:true});
 fx.push({x,y:Math.max(.07,y-.24),z,r:radius,t:.54,life:.54,color:'b4ffdd',ring:true});
 sound(118,.22,'triangle');
 let hit=false;killStyle='ray';
 const origin=position.map((value,i)=>value-shot.dir[i]*.035);
 for(const enemy of [...mobs]){
   const dx=enemy.x-origin[0],dy=floorHeight(enemy.x,enemy.z)+.72+(enemy.lift||0)-origin[1],dz=enemy.z-origin[2];
   const distance=Math.hypot(dx,dy,dz);
   if(enemy!==direct&&(distance>=radius||distance>.01&&rayBlock(origin,[dx/distance,dy/distance,dz/distance])<distance-.2))continue;
   const force=(shot.packed?19:12)*(enemy===direct?1:1-.75*distance/radius);
   if(spawnProgress(enemy)===1){damage(enemy,force,insta>0,false,shot.origin,enemy===direct?position:null);hit=true}
 }
 killStyle=null;
 if(hit){hitFlash=.19;$('hitmarker').classList.toggle('critical',false);$('hitmarker').hidden=false;hud()}
}
function showHit(critical=false){
 hitFlash=.19;
 $('hitmarker').classList.toggle('critical',critical);
 $('hitmarker').hidden=false;
}
function landBolt(shot,enemy,head){
 const [x,y,z]=shot.position;
 const radius=shot.packed?4.4:3.1;
 electricFields.push({
   x:x-shot.dir[0]*.16,z:z-shot.dir[2]*.16,origin:shot.origin,
   radius,packed:shot.packed,pulses:shot.packed?5:4,nextPulse:0,flash:0
 });
 fx.push({x,y,z,t:.24,life:.24,r:.32,color:shot.packed?'c9adff':'9dedff'});
 if(!enemy)return;
 const killed=damage(enemy,guns[crossbowId].damage*(head?2:1)*(shot.packed?1.65:1)*gunScale(crossbowId),insta>0,false,shot.origin,shot.position);
 if(!killed)enemy.slow=Math.max(enemy.slow||0,.85);
 if(head&&killed)points+=8;
 showHit(head);if(head&&killed)headshotSound();
 hud();
}
function updateElectricFields(dt){
 let hit=false;
 for(const field of electricFields){
   field.flash=Math.max(0,field.flash-dt);
   field.nextPulse-=dt;
   if(!field.pulses||field.nextPulse>0)continue;
   field.nextPulse+=.56;
   field.pulses--;
   field.flash=.35;
   sound(field.packed?225:338,.11,'triangle');
   for(const enemy of [...mobs]){
     if(spawnProgress(enemy)<1)continue;
     const dx=enemy.x-field.x,dz=enemy.z-field.z,level=floorHeight(field.x,field.z),
       dy=floorHeight(enemy.x,enemy.z)+(enemy.lift||0)-level;
     const distance=Math.hypot(dx,dy,dz);
     if(distance>field.radius||distance>.01&&rayBlock([field.x,level+.46,field.z],[dx/distance,dy/distance,dz/distance])<distance-.12)continue;
     if(!damage(enemy,field.packed?2.65:1.85,false,false,field.origin)){
       enemy.slow=Math.max(enemy.slow||0,.72);
     }
     hit=true;
   }
 }
 electricFields=electricFields.filter(field=>field.pulses>0||field.flash>0);
 if(hit){showHit();hud()}
}
function shotSurface(origin,direction){
 const ground=direction[1]<0?-origin[1]/direction[1]:Infinity;
 return Math.min(ground,rayBlock(origin,direction));
}
function updateProjectiles(dt){
 const travelling=[];
 for(const shot of projectiles){
   if(shot.kind==='saw'){if(updateSaw(shot,dt))travelling.push(shot);continue}
   let distance=Math.min((shot.kind==='bolt'?52:39)*dt,shot.remaining),direct=null,isHead=false;
   const {position:o,dir:d}=shot;
   const obstacle=shotSurface(o,d);
   let impact=obstacle<=distance;
   if(impact)distance=obstacle;
   for(const enemy of mobs){
     if(spawnProgress(enemy)<1)continue;
     const v=parts(enemy),scale=v.s;
     const head=ellipsoid(o,d,v.h,[.72*scale,.58*scale,.70*scale]);
     const body=ellipsoid(o,d,v.spine(.28),[.70*scale,.44*scale,.88*scale]);
     const reach=Math.min(head,body);
     if(reach<distance){distance=reach;direct=enemy;isHead=head<body;impact=true}
   }
   shot.position=o.map((value,i)=>value+d[i]*distance);
   shot.remaining-=distance;
   if(impact||shot.remaining<=0){
     if(shot.kind!=='bolt')burstPlasma(shot.position,shot,direct);
     else if(impact)landBolt(shot,direct,isHead);
   }else travelling.push(shot);
 }
 projectiles=travelling;
}
