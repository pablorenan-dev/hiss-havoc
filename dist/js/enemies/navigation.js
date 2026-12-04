'use strict';
// Navegação das cobras: grade, campos de caminho compartilhados e quedas de borda.
// Share a reverse search among snakes chasing the same area. Rebuild connections when gates open.
const navStep=.75,navWest=Math.ceil(mapWest/navStep),navSouth=Math.ceil(mapSouth/navStep);
const navCols=Math.floor(mapEast/navStep)-navWest+1,navRows=Math.floor(mapNorth/navStep)-navSouth+1;
const navCount=navCols*navRows;
const navDirs=[[0,-1],[0,1],[-1,0],[1,0]];
let navLinks=null;
const navFields=new Map();
function resetNavigation(){navLinks=null;navFields.clear()}
const navX=id=>(id%navCols+navWest)*navStep;
const navZ=id=>(Math.floor(id/navCols)+navSouth)*navStep;
function walkableLine(x,z,tx,tz){
 const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.28));
 let y=floorHeight(x,z);
 for(let i=1;i<=steps;i++){
   const px=mix(x,tx,i/steps),pz=mix(z,tz,i/steps),nextY=floorHeight(px,pz);
   if(Math.abs(nextY-y)>.19||blocked(px,pz,.43))return false;
   y=nextY;
 }
 return true;
}
// A drop is a one-way edge: snakes can fall off a ledge but not climb back up it.
let navDrops=null;
function dropLine(x,z,tx,tz){
 const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.28));
 let y=floorHeight(x,z),fell=false;
 for(let i=1;i<=steps;i++){
   const px=mix(x,tx,i/steps),pz=mix(z,tz,i/steps),nextY=floorHeight(px,pz);
   if(nextY-y>.19||blocked(px,pz,.43))return false;
   if(y-nextY>.19)fell=true;
   y=nextY;
 }
 return fell;
}
function buildNavigation(){
 const free=new Uint8Array(navCount),links=new Uint8Array(navCount);
 navDrops=new Uint8Array(navCount);
 for(let i=0;i<navCount;i++)free[i]=!blocked(navX(i),navZ(i),.43);
 for(let id=0;id<navCount;id++){
   if(!free[id])continue;
   const x=navX(id),z=navZ(id);
   for(const [dir,dx,dz] of [[1,0,1],[3,1,0]]){
     if((dx&&id%navCols===navCols-1)||id+dx+dz*navCols>=navCount)continue;
     const next=id+dx+dz*navCols;
     if(!free[next])continue;
     if(walkableLine(x,z,navX(next),navZ(next))){links[id]|=1<<dir;links[next]|=1<<(dir-1);continue}
     if(dropLine(x,z,navX(next),navZ(next)))navDrops[id]|=1<<dir;
     else if(dropLine(navX(next),navZ(next),x,z))navDrops[next]|=1<<(dir-1);
   }
 }
 return links;
}
function nearbyNodes(x,z,radius,visit){
 const column=clamp(Math.round(x/navStep)-navWest,0,navCols-1),row=clamp(Math.round(z/navStep)-navSouth,0,navRows-1);
 for(let j=Math.max(0,row-radius);j<=Math.min(navRows-1,row+radius);j++){
   for(let i=Math.max(0,column-radius);i<=Math.min(navCols-1,column+radius);i++){
     const id=j*navCols+i;
     if(navLinks[id])visit(id);
   }
 }
}
function navigationField(goal){
 if(navFields.has(goal))return navFields.get(goal);
 const next=new Int32Array(navCount),queue=new Int32Array(navCount);
 next.fill(-1);
 let count=1;queue[0]=goal;next[goal]=goal;
 for(let i=0;i<count;i++){
   const node=queue[i];
   for(const [dir,[x,z]] of navDirs.entries()){
     const column=node%navCols+x;
     if(column<0||column>=navCols)continue;
     const neighbor=node+x+z*navCols;
     if(!(navLinks[node]&(1<<dir))&&!(neighbor>=0&&neighbor<navCount&&navDrops[neighbor]&(1<<(dir^1))))continue;
     if(next[neighbor]!==-1)continue;
     next[neighbor]=node;
     queue[count++]=neighbor;
   }
 }
 if(navFields.size>=12)navFields.delete(navFields.keys().next().value);
 navFields.set(goal,next);
 return next;
}
function pathStep(enemy,tx,tz){
 if(walkableLine(enemy.x,enemy.z,tx,tz))return {x:tx,z:tz};
 navLinks??=buildNavigation();
 const goalHeight=floorHeight(tx,tz);
 let goal=-1,nearest=Infinity;
 nearbyNodes(tx,tz,3,id=>{
   const distance=Math.hypot(navX(id)-tx,navZ(id)-tz)+2*Math.abs(floorHeight(navX(id),navZ(id))-goalHeight);
   if(distance<nearest){nearest=distance;goal=id}
 });
 if(goal===-1)return null;
 const field=navigationField(goal);
 let anchor=-1;
 nearest=Infinity;
 nearbyNodes(enemy.x,enemy.z,2,id=>{
   if(field[id]===-1)return;
   const x=navX(id),z=navZ(id),distance=Math.hypot(x-enemy.x,z-enemy.z);
   if(distance<nearest&&walkableLine(enemy.x,enemy.z,x,z)){nearest=distance;anchor=id}
 });
 if(anchor===-1)return null;
 let end=anchor;
 for(let i=0;i<5;i++){
   const next=field[end];
   if(next===end)break;
   if(!walkableLine(enemy.x,enemy.z,navX(next),navZ(next))){
     if(dropLine(enemy.x,enemy.z,navX(next),navZ(next)))end=next;
     break;
   }
   end=next;
 }
 return {x:navX(end),z:navZ(end)};
}
function slither(enemy,tx,tz,speed,dt){
 const target=pathStep(enemy,tx,tz);
 if(!target)return;
 const dx=target.x-enemy.x,dz=target.z-enemy.z,distance=Math.hypot(dx,dz);
 if(distance<.015)return;
 const advance=Math.min(distance,speed*dt)/distance;
 enemy.heading=Math.atan2(dx,dz);
 const effort=Math.max(0,enemy.slope||0);
 move(enemy,dx*advance*(1-effort*.45),dz*advance*(1-effort*.45),.40);
 enemy.phase+=dt*speed*3.4*(1+effort*.9);
}
