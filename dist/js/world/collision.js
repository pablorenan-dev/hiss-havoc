'use strict';
// Colisão com o mapa, altura do chão e movimento com deslize nos cantos.
function blocked(x,z,r){
 if(x<mapWest+r||x>mapEast-r||z<mapSouth+r||z>mapNorth-r)return true;
 const column=Math.floor(x/obstacleBucketSize),row=Math.floor(z/obstacleBucketSize);
 const candidates=blockers===mapBlockers&&r<=obstaclePadding?obstacleBuckets.get(obstacleKey(column,row)):blockers;
 return candidates?.some(b=>!b.open&&!b.walkable&&Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r)??false;
}
function floorHeight(x,z){
 let best=0;
 for(const walk of walkways){
   if(Math.abs(x-walk.x)>walk.width/2)continue;
   const offset=Math.abs(z-walk.z)-walk.deckDepth/2;
   if(offset<walk.rampLength){best=walk.height*(1-clamp(offset/walk.rampLength,0,1));break}
 }
 for(const t of terrain){
   if(x<t.x0||x>t.x1||z<t.z0||z>t.z1)continue;
   const k=t.axis==='x'?(x-t.x0)/(t.x1-t.x0):(z-t.z0)/(t.z1-t.z0),h=t.h0+(t.h1-t.h0)*k;
   if(h>best)best=h;
 }
 return best;
}
// When a step hits a corner or a post head on, sidestep up to half a metre so the player glides past it.
function slipAround(ent,dx,dz,canMove){
 const length=Math.hypot(dx,dz),px=-dz/length,pz=dx/length;
 for(const offset of [.12,.24,.36,.48])for(const side of [1,-1]){
   if(!canMove(ent.x+dx+px*offset*side,ent.z+dz+pz*offset*side))continue;
   const shift=Math.min(offset,length)*side,nx=ent.x+px*shift,nz=ent.z+pz*shift;
   if(canMove(nx,nz)){ent.x=nx;ent.z=nz;return true}
 }
 return false;
}
function move(ent,x,z,r){
 const steps=Math.max(1,Math.ceil(Math.hypot(x,z)/.24));
 const dx=x/steps,dz=z/steps;
 const canMove=(nextX,nextZ)=>{
   if(blocked(nextX,nextZ,r))return false;
   const height=floorHeight(nextX,nextZ);
   if(ent!==cam)return height<=floorHeight(ent.x,ent.z)+.18;
   return height<=Math.max(jumpHeight,floorHeight(ent.x,ent.z))+.18;
 };
 for(let i=0;i<steps;i++){
   let moved=false;
   if(dx&&canMove(ent.x+dx,ent.z)){ent.x+=dx;moved=true}
   if(dz&&canMove(ent.x,ent.z+dz)){ent.z+=dz;moved=true}
   if(!moved&&(dx||dz))slipAround(ent,dx,dz,canMove);
 }
}
