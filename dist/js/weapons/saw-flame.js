'use strict';
// Ceifadora (serras que ricocheteiam) e Bafo de Dragão (cone de fogo).
// ---- Ceifadora: spinning saw blades that cut through every snake in line and bounce off walls ----
function sawNormal(p,d,distance){
 const ground=d[1]<0?-p[1]/d[1]:Infinity;
 if(ground<=distance+.02)return 1;
 const at=p.map((value,k)=>value+d[k]*Math.max(0,distance-.06));
 const wallX=Math.abs(d[0])>.02?rayBlock(at,[Math.sign(d[0]),0,0]):Infinity;
 const wallZ=Math.abs(d[2])>.02?rayBlock(at,[0,0,Math.sign(d[2])]):Infinity;
 return wallX<wallZ?0:2;
}
function updateSaw(shot,dt){
 shot.spin+=dt*(shot.packed?42:34);
 sawSeek(shot,dt);
 for(const [enemy,time] of shot.hits)if(time-dt<=0)shot.hits.delete(enemy);else shot.hits.set(enemy,time-dt);
 let budget=Math.min(31*dt,shot.remaining);
 shot.remaining-=budget;
 const radius=shot.packed?.34:.26;
 for(let guard=0;guard<4&&budget>1e-4;guard++){
   const o=shot.position,d=shot.dir;
   const obstacle=shotSurface(o,d),travel=Math.min(budget,obstacle);
   const struck=mobs.filter(enemy=>spawnProgress(enemy)===1&&!shot.hits.has(enemy))
     .map(enemy=>traceSnake(o,d,enemy,travel+radius)).filter(Boolean).sort((a,b)=>a.distance-b.distance);
   for(const {enemy,distance,head} of struck){
     shot.hits.set(enemy,guns[sawId].rehit);
     const impact=o.map((value,k)=>value+d[k]*distance);
     killStyle='reaper';const killed=damage(enemy,guns[sawId].damage*(shot.packed?guns[sawId].packedMul:1)*(head?1.6:1)*healthScale(round)**.5,insta>0,false,shot.origin,impact);killStyle=null;
     fx.push({x:impact[0],y:impact[1],z:impact[2],t:.18,life:.18,r:.3,color:'fff1c4'});
     if(killed){shot.kills++;if(shot.kills>1)awardPenetration(1);if(head)points+=8}
     else{enemy.pushX=d[0];enemy.pushZ=d[2];enemy.shove=.9}
     showHit(head);if(head&&killed)headshotSound();sound(1180,.05,'sawtooth');
   }
   if(struck.length)hud();
   shot.position=o.map((value,k)=>value+d[k]*Math.max(0,travel-(travel<budget?.04:0)));
   budget-=travel;
   if(travel>=obstacle-1e-4&&budget>0||obstacle<.04){
     if(shot.bounces<=0){
       const [x,y,z]=shot.position;
       fx.push({x,y,z,t:.25,life:.25,r:.38,color:'ffd27a'});sound(1900,.09,'square');
       return false;
     }
     const axis=sawNormal(o,d,obstacle);
     d[axis]=-d[axis];
     if(axis===1)d[1]*=.55;
     const n=Math.hypot(...d);for(let k=0;k<3;k++)d[k]/=n;
     shot.bounces--;
     const [x,y,z]=shot.position;
     fx.push({x,y,z,t:.16,life:.16,r:.24,color:'fff4b8'});
     sound(2300+Math.random()*400,.06,'square');
   }
 }
 return shot.remaining>0;
}
// ---- Bafo de Dragão: a short cone of fire that sets every snake in it alight ----
let flames=[];
function flameMuzzle(){
 const forward=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
 const right=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)];
 const lift=aimed?-.12:-.24,side=aimed?.02:.2;
 return {forward,origin:[cam.x+forward[0]*1.05+right[0]*side,cam.y+forward[1]*1.05+lift,cam.z+forward[2]*1.05+right[2]*side]};
}
function flameEnrage(e){if(!e.rage)enrage(e)}
function fireFlame(o){
 const range=packed?11:8,cone=packed?.915:.93;
 const {forward,origin}=flameMuzzle();
 for(let i=0;i<3;i++){
   const jitter=[(Math.random()-.5)*.16,(Math.random()-.5)*.12,(Math.random()-.5)*.16];
   const dir=norm3(add3(forward,jitter));
   flames.push({p:origin.map((value,k)=>value+dir[k]*.35),dir,speed:10+Math.random()*3.5,travel:0,max:Math.min(range,shotSurface(origin,dir)),t:0,life:.42+Math.random()*.16,blue:packed});
 }
 let burned=0,killed=0;
 for(const enemy of [...mobs]){
   if(spawnProgress(enemy)<1)continue;
   const v=parts(enemy),targets=[v.h,v.spine(.3),v.spine(.6)];
   let best=null;
   for(const t of targets){
     const dx=t[0]-o[0],dy=t[1]-o[1],dz=t[2]-o[2],dist=Math.hypot(dx,dy,dz);
     if(dist>range+.4*v.s)continue;
     const dir=[dx/dist,dy/dist,dz/dist],dot=dir[0]*forward[0]+dir[1]*forward[1]+dir[2]*forward[2];
     if(dot<cone-.05*dist/range)continue;
     if(rayBlock(o,dir)<dist-.3)continue;
     best=t;break;
   }
   if(!best)continue;
   // Cobra vermelha é cobra de fogo: o lança-chamas não queima, só deixa ela em fúria.
   if(enemy.type===redId){flameEnrage(enemy);continue}
   burned++;
   const amount=guns[flameId].damage*(packed?1.6:1)*(perks.has(4)?1.5:1);
   enemy.burnDps=Math.max(enemy.burnDps||0,(1.2+.25*round)*healthScale(round)*(packed?1.6:1));enemy.burnBlue=packed;
   killStyle='fire';const dead=damage(enemy,amount,insta>0,false,cam,null);killStyle=null;
   if(dead)killed++;
   else enemy.burn=Math.max(enemy.burn||0,packed?5:3.5);
 }
 if(burned){hitFlash=Math.max(hitFlash,.08);$('hitmarker').classList.toggle('critical',false);$('hitmarker').hidden=false}
}
function updateFlames(dt){
 for(const f of flames){
   f.t+=dt;
   const step=Math.min(f.speed*dt,Math.max(0,f.max-f.travel));
   f.travel+=step;f.speed*=Math.exp(-1.6*dt);
   for(let k=0;k<3;k++)f.p[k]+=f.dir[k]*step;
   f.p[1]+=dt*(.6+f.t*2.2);
 }
 flames=flames.filter(f=>f.t<f.life);
}
const flamePalette=[['ffe08a','ffb347','ff7a26','d8462a','5a4a48'],['e8fbff','8fe3ff','4f9bff','3a5adf','4a4a5c']];
function drawFlame(f){
 const u=f.t/f.life,colors=flamePalette[f.blue?1:0],col=colors[Math.min(4,Math.floor(u*5))];
 const s=.05+u*.5;
 if(coords(f.p)[2]<s+.35)return;
 blob(f.p[0],f.p[1],f.p[2],s,s*.85,s,col,8,4);
}
