'use strict';
// Partículas: sangue dos acertos e fumaça do cano.
function emitBlood(enemy,impact){
 // One burst per impact window, even when several pellets hit the same snake.
 if(clock-(enemy.lastBlood??-Infinity)<.065)return;
 enemy.lastBlood=clock;
 const [x,y,z]=impact,angle=Math.atan2(x-enemy.x,z-enemy.z);
 for(let i=0;i<14;i++){
   const heading=angle+(Math.random()-.5)*2.25,speed=.55+Math.random()*1.7;
   blood.push({x,y,z,vx:Math.sin(heading)*speed,vy:.30+Math.random()*1.65,
     vz:Math.cos(heading)*speed,t:0,life:.26+Math.random()*.36,
     size:.026+Math.random()*.038,color:i%3===0?'f04448':'a52436'});
 }
 if(blood.length>220)blood.splice(0,blood.length-220);
}
function drawBlood(){
 for(const drop of blood){
   const {t,life}=drop;
   const x=drop.x+drop.vx*t,y=drop.y+drop.vy*t-3.5*t*t,z=drop.z+drop.vz*t;
   if(y<=floorHeight(x,z))continue;
   const size=drop.size*(1-.62*t/life);
   const right=cy*size,side=-sy*size;
   face([[x-right,y,z-side],[x,y+size*1.5,z],[x+right,y,z+side],[x,y-size,z]],drop.color,1);
 }
}
function emitSmoke(){
 if(sniperScoped())return;
 const toView=weaponPose(0,0);
 const cosYaw=Math.cos(cam.yaw),sinYaw=Math.sin(cam.yaw);
 const cosPitch=Math.cos(cam.pitch),sinPitch=Math.sin(cam.pitch);
 const toWorld=([right,up,depth])=>{
   const forward=depth*cosPitch-up*sinPitch;
   return [cam.x+right*cosYaw+forward*sinYaw,cam.y+up*cosPitch+depth*sinPitch,
     cam.z+forward*cosYaw-right*sinYaw];
 };
 for(const tip of muzzleTips()){
   const [x,y,z]=toWorld(toView(tip));
   const [aheadX,aheadY,aheadZ]=toWorld(toView([tip[0],tip[1],tip[2]+.20]));
   for(let i=0;i<(weapon===2?4:5);i++){
     const thrust=2+Math.random()*2.5,drift=(Math.random()-.5)*.31;
     smoke.push({x,y,z,t:0,life:.33+Math.random()*.23,
       vx:(aheadX-x)*thrust+drift*cosYaw,
       vy:(aheadY-y)*thrust+.28+Math.random()*.36,
       vz:(aheadZ-z)*thrust-drift*sinYaw,plasma:weapon===5,packed});
   }
 }
 if(smoke.length>65)smoke.splice(0,smoke.length-65);
}
function drawSmoke(showWeapon){
 if(sniperScoped())return;
 for(const puff of smoke){
   const t=puff.t/puff.life;
   const point=coords([puff.x+puff.vx*puff.t,puff.y+puff.vy*puff.t,puff.z+puff.vz*puff.t]);
   if(point[2]<.12)continue;
   const [x,y,inverseDepth]=screen(point);
   if(x<0||x>=width||y<0||y>=height)continue;
   const index=(y|0)*width+(x|0);
   if(Math.max(depth[index],showWeapon?weaponDepth[index]:0)>inverseDepth+.018)continue;
   const size=Math.max(2,Math.round(focal*inverseDepth*(.022+t*.093)));
   const alpha=(1-t)*(.20+.26*Math.min(1,t*5));
   const color=puff.plasma?puff.packed?'204,154,241':'117,233,197':'184,187,188';
   ctx.fillStyle='rgba('+color+','+alpha+')';
   ctx.fillRect(Math.round(x-size/2),Math.round(y-size*.35),size,Math.ceil(size*.70));
   ctx.fillRect(Math.round(x-size*.27),Math.round(y-size/2),Math.ceil(size*.54),size);
 }
}
