'use strict';
// ---- (1.35) Morcegos do castelo ----
// Dois tipos: os de enfeite, que saem voando de uma cobra que morre no castelo (sobem e somem), e os que
// atacam, que saem da Filha do Drácula quando ela cai e dos caixões do salão quando eles abrem. Os que atacam
// rodeiam o jogador no alto e, de tempos em tempos, um mergulha pra morder. Um tiro ou uma facada mata.
let campBats=[];
function campBatSpawn(x,y,z,n,hostile){
 for(let k=0;k<n;k++){const a=Math.random()*TAU;
   campBats.push({x:x+Math.cos(a)*.3,y:y+Math.random()*.4,z:z+Math.sin(a)*.3,vx:Math.cos(a)*2,vy:2+Math.random()*2,vz:Math.sin(a)*2,
     hostile,t:0,life:hostile?45:1.6+Math.random()*.8,ph:Math.random()*TAU,orbit:a,state:'rise',cd:1.5+Math.random()*2.5,r:3+Math.random()*1.5,hy:2+Math.random()*.9})}
 sfxNamed('flutter',.6,1+Math.random()*.2,x,z);if(hostile)setTimeout(()=>sfxNamed('squeak',.4,1.4,x,z),120);
}
function campBatsTick(dt){
 if(!campBats.length)return;
 if(!camp.on||mode==='over'){campBats=[];return}
 if(mode!=='live'||(typeof campInv!=='undefined'&&campInv)||(typeof necro!=='undefined'&&necro))return; // (1.36) na pausa, no inventário e no livro eles param
 for(const b of campBats){
   b.t+=dt;b.ph+=dt*(b.state==='dive'?30:22);
   if(!b.hostile){b.vy+=dt*1.5;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vx*=.98;b.vz*=.98;continue}
   if(b.state==='rise'){b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.t>.6)b.state='circle';continue}
   if(b.state==='circle'){
     b.orbit+=dt*(.9+Math.sin(b.ph*.05)*.3);
     const tx=cam.x+Math.cos(b.orbit)*b.r,tz=cam.z+Math.sin(b.orbit)*b.r,ty=floorHeight(cam.x,cam.z)+b.hy+Math.sin(b.t*2+b.ph)*.25;
     b.x=mix(b.x,tx,dt*2.2);b.z=mix(b.z,tz,dt*2.2);b.y=mix(b.y,ty,dt*2.2);
     b.cd-=dt;
     // só um mergulha por vez, e nunca durante as cenas
     if(b.cd<=0&&!campCut&&!campBats.some(o=>o!==b&&o.state==='dive')){b.state='dive';b.from=[b.x,b.y,b.z];b.dt=0;sfxNamed('squeak',.45,1.6+Math.random()*.3,b.x,b.z)}
     continue;
   }
   if(b.state==='dive'){
     b.dt+=dt;const u=Math.min(1,b.dt/.55),ty=cam.y-.15;
     b.x=mix(b.from[0],cam.x,u);b.y=mix(b.from[1],ty,u);b.z=mix(b.from[2],cam.z,u);
     if(u>=1){if(mode==='live')wound('Morcego',7);b.state='flee';b.dt=0;b.vy=3;b.vx=(Math.random()-.5)*4;b.vz=(Math.random()-.5)*4}
     continue;
   }
   if(b.state==='flee'){b.dt+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.dt>.7){b.state='circle';b.cd=3.5+Math.random()*3}}
 }
 // no fim da vida os que atacam vão embora subindo; os de enfeite somem no alto
 for(const b of campBats)if(b.hostile&&b.t>b.life&&b.state!=='leave'){b.state='leave'}
 for(const b of campBats)if(b.state==='leave'){b.y+=dt*4;b.x+=Math.cos(b.orbit)*dt*3;b.z+=Math.sin(b.orbit)*dt*3}
 campBats=campBats.filter(b=>b.hostile?(b.state!=='leave'||b.y<14):b.t<b.life);
}
function campBatKill(b){
 const i=campBats.indexOf(b);if(i<0)return;campBats.splice(i,1);
 for(let k=0;k<6;k++){const a=Math.random()*TAU;motes.push({x:b.x,y:b.y,z:b.z,vx:Math.cos(a)*2,vy:Math.random()*2,vz:Math.sin(a)*2,t:0,life:.5,size:.04,color:k%2?'2a1a22':'7a1018',grav:9})}
 sfxNamed('squeak',.5,.8,b.x,b.z);points+=10*(typeof pointScale==='function'?pointScale():1);
}
function campBatsShot(){
 if(!campBats.length)return;
 const o=[cam.x,cam.y,cam.z],dir=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
 const wall=rayBlock(o,dir);
 for(const b of [...campBats]){if(!b.hostile)continue;const d=ellipsoid(o,dir,[b.x,b.y,b.z],[.45,.35,.45]);if(d<wall&&d<40)campBatKill(b)}
}
function campBatsKnife(){
 for(const b of [...campBats]){if(!b.hostile)continue;const dx=b.x-cam.x,dz=b.z-cam.z,d=Math.hypot(dx,dz,b.y-cam.y);
   const off=Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-cam.yaw),Math.cos(Math.atan2(dx,dz)-cam.yaw)));if(d<2.3&&off<1)campBatKill(b)}
}
function campBatsDraw(){
 for(const b of campBats){
   const flap=Math.sin(b.ph)*.6,head=Math.atan2(b.state==='dive'?cam.x-b.x:Math.cos(b.orbit+1.57),b.state==='dive'?cam.z-b.z:Math.sin(b.orbit+1.57)),s=b.hostile?1:.7;
   const c=Math.cos(head),sn=Math.sin(head),P=(u,v,w)=>[b.x+(u*c+w*sn)*s,b.y+v*s,b.z+(-u*sn+w*c)*s];
   blob(b.x,b.y,b.z,.09*s,.08*s,.12*s,'1a1018',6,3);
   blob(...P(0,.06,.1),.06*s,.06*s,.06*s,'241820',6,3);
   for(const side of [-1,1]){face([P(side*.06,0,.04),P(side*.32,.1+flap*.25*side*side,.06),P(side*.42,flap*.35,-.08),P(side*.2,-.02,-.1)],'2a1a24',1);
     blob(...P(side*.025,.08,.15),.014*s,.014*s,.01*s,b.hostile?'ff2030':'a02030',4,2);
     blob(...P(side*.04,.13,.08),.015*s,.04*s,.015*s,'1a1018',4,2)}
 }
}
// som e enfeite de morte de cada cobra, por lugar (vale pra todos os modos: fora da campanha é carne)
function snakeDeathSfx(e){
 const cr=typeof camp!=='undefined'&&camp.on&&camp.inCrypt,castle=typeof camp!=='undefined'&&camp.on&&camp.space;
 const name=cr?'deathstone':castle?'deathbat':'deathflesh';
 const ok=typeof sfxNamed==='function'&&sfxNamed(name,name==='deathflesh'?.55:.6,.92+Math.random()*.16,e.x,e.z);
 if(!ok){sfxNamed('squeak',.26,.85+Math.random()*.5,e.x,e.z);sound(180,.16,'triangle');sound(860,.24,'sine')}
 if(castle&&!e.boss)campBatSpawn(e.x,floorHeight(e.x,e.z)+.6,e.z,2,false);
}
function installBatHooks(wrapG){
 wrapG('update',orig=>function(dt){const r=orig.apply(this,arguments);try{campBatsTick(dt)}catch(err){console.error('morcegos',err)}return r});
 wrapG('campDraw',orig=>function(){const r=orig.apply(this,arguments);try{campBatsDraw()}catch(err){console.error('morcegos',err)}return r});
 wrapG('campShootBells',orig=>function(){const r=orig.apply(this,arguments);campBatsShot();return r});
 wrapG('reset',orig=>function(){campBats=[];return orig.apply(this,arguments)});
 wrapG('knife',orig=>function(){const k0=knifeTime,r=orig.apply(this,arguments);if(knifeTime>k0)campBatsKnife();return r});
 wrapG('campDaughterDown',orig=>function(e){const r=orig.apply(this,arguments);const {h}=bossParts(e);campBatSpawn(h[0],h[1],h[2],8,true);sfxNamed('screech',.6,1.3,e.x,e.z);return r});
}
