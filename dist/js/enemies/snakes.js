'use strict';
// Comportamento e desenho das cobras: Creeper, altura, cobra vermelha, perseguição e corpo.
function stopCreeper(enemy){
 if(!antiCreeperCharges)return false;
 antiCreeperCharges--;
 if(!antiCreeperCharges)perks.delete(antiCreeperId);
 damage(enemy,0,true);
 const spray=$('spray-effect');
 spray.classList.remove('active');
 void spray.offsetWidth;
 spray.classList.add('active');
 sfxNamed('splash',.5);sound(290,.25,'triangle');
 tell('Anti-Creeper · '+antiCreeperCharges+' / 3',1.35);
 hud();
 return true;
}
function creep(e,dt){
 const dx=e.x-cam.x,dz=e.z-cam.z,d=Math.hypot(dx,dz);
 const seen=visible(e),behind=dx*Math.sin(cam.yaw)+dz*Math.cos(cam.yaw)<-d*.57;
 if(seen&&!e.seen)e.side=-(e.side||1);
 e.seen=seen;
 if(e.fuse>0){
   e.fuse-=dt;
   if(e.fuse<=0){
     mobs.splice(mobs.indexOf(e),1);
     fx.push({x:e.x,y:floorHeight(e.x,e.z)+.32,z:e.z,t:.60,life:.60,r:creeperBlastRadius,color:'b6d36c',ring:true});
     fx.push({x:e.x,y:floorHeight(e.x,e.z)+.64,z:e.z,t:.30,life:.30,r:1.35,color:'c5e17a',plasma:true});
     sound(82,.35,'sawtooth');
     const blastDistance=hazardDistance(e.x,floorHeight(e.x,e.z)+.55,e.z);
     if(blastDistance<creeperBlastRadius)wound('Explosão da Creeper',Math.round(mix(42,19,blastDistance/creeperBlastRadius)));
   }
   return;
 }
 if(!seen&&behind&&d<2.35&&hazardDistance(e.x,floorHeight(e.x,e.z)+.55,e.z)<creeperBlastRadius){
   if(stopCreeper(e))return;
   e.fuse=creeperFuse;sfxNamed('hiss',.6,.9,e.x,e.z);sound(310,.62,'triangle');return;
 }
 const angle=Math.atan2(dx,dz),rear=cam.yaw+Math.PI;
 const difference=Math.atan2(Math.sin(rear-angle),Math.cos(rear-angle));
 e.detour=Math.max(0,(e.detour||0)-dt);
 const side=seen||e.detour?(e.side||1):Math.sign(difference)||1;
 const orbit=angle+side*.65;
 const radius=seen?Math.max(5,d):behind?1.8:Math.max(d,5);
 const tx=cam.x+Math.sin(behind&&!seen?rear:orbit)*radius;
 const tz=cam.z+Math.cos(behind&&!seen?rear:orbit)*radius;
 const speed=(seen?1.4:behind&&d<7?1.65:5.4)*(e.slow>0?.48:1)*(bloodMoon?1.14:1);
 const ox=e.x,oz=e.z;
 slither(e,clamp(tx,mapWest+1.2,mapEast-1.2),clamp(tz,mapSouth+1.2,mapNorth-1.2),speed,dt);
 if(Math.hypot(e.x-ox,e.z-oz)<speed*dt*.18){
   e.side=-side;e.detour=.85;
   const flank=angle+e.side*.9;
   slither(e,e.x+Math.sin(flank)*3,e.z+Math.cos(flank)*3,speed,dt);
 }
}
// Visual height of a snake. Ramps are followed directly; ledges make it fall with gravity and land with a squash.
function settle(e,dt){
 const floor=floorHeight(e.x,e.z);
 e.land=Math.max(0,(e.land||0)-dt);
 if(e.y===undefined||spawnProgress(e)<1){e.y=floor;e.vy=0;return}
 if(e.y>floor+.04){
   e.vy=(e.vy||0)-19*dt;e.y=Math.max(floor,e.y+e.vy*dt);e.fall=(e.fall||0)+dt;
   if(e.y<=floor){
     if(e.vy<-4){e.land=.34;fx.push({x:e.x,y:floor+.08,z:e.z,r:1.1,t:.26,life:.26,color:'b9b2a3',ring:true});if(Math.hypot(e.x-cam.x,e.z-cam.z)<20){sfxNamed('step',.35,.7,e.x,e.z);sound(82,.12,'triangle')}}
     e.vy=0;e.fall=0;
   }
 }else{e.y=floor;e.vy=0;e.fall=0}
 const sin=Math.sin(e.heading||0),cos=Math.cos(e.heading||0);
 const slope=e.fall?0:clamp((floorHeight(e.x+sin*.7,e.z+cos*.7)-floorHeight(e.x-sin*.7,e.z-cos*.7))/1.4,-.8,.8);
 e.slope=mix(e.slope||0,slope,1-Math.exp(-10*dt));
}
// Cobra vermelha: leaves embers behind it. Below 55% health it enters a fury: faster, harder bites, a denser trail.
function enrage(e){
 e.rage=true;
 fx.push({x:e.x,y:floorHeight(e.x,e.z)+.5,z:e.z,t:.45,life:.45,r:1.6,color:'ff6a2a'});
 fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:.5,life:.5,r:2.2,color:'ff8a3a',ring:true});
 sfxNamed('boom',.8,1,e.x,e.z);sound(120,.55,'sawtooth');sound(240,.3,'square');
}
function scorch(e,moved){
 e.trail=(e.trail||0)+moved;
 const gap=e.rage?.55:.95;
 if(e.trail<gap)return;
 e.trail=0;
 const back=breeds[redId].size*.9,heading=e.heading??0;
 const x=e.x-Math.sin(heading)*back,z=e.z-Math.cos(heading)*back;
 embers.push({x,z,t:0,life:e.rage?6:3.6,spin:Math.random()*TAU});
 if(embers.length>220)embers.shift();
}
function updateEmbers(dt){
 for(const ember of embers)ember.t+=dt;
 embers=embers.filter(ember=>ember.t<ember.life);
 if(inv>0)return;
 const floor=floorHeight(cam.x,cam.z);
 if(jumpHeight-floor>.35)return;
 for(const ember of embers){
   if(ember.t<.25||ember.t>ember.life-.3)continue;
   if(Math.hypot(cam.x-ember.x,cam.z-ember.z)<.72&&Math.abs(floorHeight(ember.x,ember.z)-floor)<.4){wound('Brasas da cobra vermelha',10);return}
 }
}
function chase(e,dt){
 settle(e,dt);
 if(spawnProgress(e)<1)return;
 e.slow=(e.slow||0)-dt;e.mark=(e.mark||0)-dt;
 if(e.burn>0){e.burn-=dt;killStyle='fire';const dead=damage(e,dt*(e.burnDps||1.6));killStyle=null;if(dead)return}
 if(e.glory)return;
 if(e.flight){gloryFlight(e,dt);return}
 if(e.staggered>0){staggerThink(e,dt);return}
 if(freezeTime>0&&!e.boss)return;
 if(e.boss){bossThink(e,dt);return}

if(e.shove>0){let advance=Math.min(e.shove,dt*10);move(e,e.pushX*advance,e.pushZ*advance,.4);e.shove-=advance;return}
if(e.type===4){creep(e,dt);return}
if(e.type===vampId&&vampThink(e,dt))return;
const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz),floor=floorHeight(e.x,e.z);
const attackLine=()=>dist<.01||rayBlock([e.x,floor+.72,e.z],[dx/dist,0,dz/dist])>=dist-.04;
if(e.type===3){
  if(e.leap>0){
    e.leap=Math.max(0,e.leap-dt);
    move(e,e.jumpX*dt*11,e.jumpZ*dt*11,.4);
    e.lift=Math.sin(e.leap/.46*Math.PI)*1.35;
    if(Math.hypot(cam.x-e.x,cam.z-e.z)<1.35&&!e.connected&&canBite(e)&&walkableLine(e.x,e.z,cam.x,cam.z)){e.connected=true;wound('Salto da cobra',42)}
    return;
  }
  e.rest=Math.max(0,(e.rest||0)-dt);
  if(e.windup>0){
    e.windup-=dt;
    move(e,dx/(dist||1)*dt*.28,dz/(dist||1)*dt*.28,.4);
    if(e.windup<=0){
      e.rest=4;
      if(dist<6.7&&dist>.01&&attackLine()&&walkableLine(e.x,e.z,cam.x,cam.z)){e.leap=.46;e.jumpX=dx/dist;e.jumpZ=dz/dist;e.connected=false}
    }
    return;
  }
  if(!e.rest&&dist<6.1&&Math.abs(floor-jumpHeight)<1.4&&attackLine()&&walkableLine(e.x,e.z,cam.x,cam.z)){e.windup=1.4;e.heading=Math.atan2(dx,dz);sound(310,.23,"triangle");return} // (1.36) era 1,65 s: a amarela prepara o pulo um pouco mais rápido (todos os modos)
}
if(e.type===1){e.spit-=dt;if(e.spit<=0&&dist>2&&dist<17){
let src=parts(e).h,dx=cam.x-src[0],dz=cam.z-src[2],len=Math.hypot(dx,dz);
if(len>.01&&rayBlock(src,[dx/len,0,dz/len])>len){venom.push({src,x:cam.x,z:cam.z,t:0,duration:clamp(len/9,.85,1.65),from:e});e.spit=3.8;if(typeof spitWarn==='function')spitWarn(src,clamp(len/9,.85,1.65));sound(410,.15)}
}}
if(e.type===redId&&!e.rage&&e.hp<e.maxHp*redRage)enrage(e);
if(dist<1.2&&canBite(e)&&attackLine()){const before=hp;wound(e.rage?'Mordida em fúria':e.type===vampId?'Mordida vampira':e.biteMul>1?'Mordida radioativa':'Mordida',Math.round((e.rage?44:e.type===vampId?30:32)*(e.biteMul||1)));if(e.type===vampId&&hp<before)vampDrain(e);return}
 const speed=breeds[e.type].speed*(e.rage?1.75:1)*(e.slow>0?.48:1)*snakePace(round)*(bloodMoon?1.14:1)*(e.pace||1);
 const ox=e.x,oz=e.z;
 slither(e,cam.x,cam.z,speed,dt);
 if(e.type===redId)scorch(e,Math.hypot(e.x-ox,e.z-oz));
}
function parts(e){
 if(e.boss)return bossParts(e);
 const s=breeds[e.type].size*(e.elite?1.3:1),angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.10;
 const floor=e.y??floorHeight(e.x,e.z),slope=e.slope||0,climb=Math.max(0,slope);
 // Falling: body curls up and the tail trails above. Landing: a short squash.
 const fall=e.fall?Math.min(1,e.fall*5):0,squash=1-(e.land||0)*1.05,droop=e.droop||0;
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+(y*squash+b*slope+fall*(-b*.42+Math.abs(b)*.12))*s+(e.lift||0),e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>p((w*(1-t)+Math.sin(e.phase-t*6.7)*(.12+.55*t))*(1+climb*.6)*(1+(e.land||0)*1.4),.26+(.72+climb*.35)*Math.exp(-t*12)*(1-droop*.75),(.22-3.25*t)*(1-fall*.28));
 const headY=(1.19+.055*Math.sin(e.phase)+climb*.3)*(1-droop*.62);
 return {s,p,h:p(w,headY,.38),spine,w,headY};
}
function snake(e){
 if(e.boss){drawBoss(e);return}
 if(e.mist>0){drawMist(e);return}
 const {s,p,h,spine,w,headY}=parts(e),frozen=freezeTime>0&&!e.boss&&(freezeTime>1.4||Math.sin(clock*22)>0),b=frozen?{...breeds[e.type],body:'9fdcf5',belly:'e6f7ff'}:e.burn>0?burningLook(e,breeds[e.type]):e.staggered>0?staggerLook(e,breeds[e.type]):breeds[e.type],rings=[];
 for(let j=0;j<=13;j++){
   let t=j/13,center=spine(t),next=spine(t+.012),dx=next[0]-center[0],dz=next[2]-center[2],len=Math.hypot(dx,dz)||1;
   let r=(.34*(1-t**1.8)+.014)*s,ring=[];
   for(let i=0;i<8;i++){let ang=i*TAU/8,side=r*Math.cos(ang);ring.push([center[0]+side*dz/len,center[1]+r*.8*Math.sin(ang),center[2]-side*dx/len])}
   rings.push(ring);
   if(j)for(let i=0;i<8;i++){let k=(i+1)%8;face([rings[j-1][i],rings[j-1][k],ring[k],ring[i]],i>4?b.belly:e.type===4&&(j+i)%4===0?'263a2b':e.type===vampId&&(j+i)%4===0?'4a1630':e.type===redId&&(j+i)%3===0?(e.rage&&Math.sin(clock*14+j)>0?'ffb347':'7a1414'):b.body,(j%4===2?.9:1)*(.90+.16*Math.sin((i+.5)*TAU/8)))}
 }
 if(armor(e)){for(let k=-1;k<=1;k++)blob(...p(k*.31,1.38,.15),.19*s,.17*s,.32*s,'80915a',7,4)}
 // e.noHead (campanha, Encapuzadas): a cabeça e o rosto são desenhados por quem pediu, dentro do capuz.
 if(!e.noHead)blob(...h,.6*s,.45*s,.55*s,(e.windup>0||e.fuse>0)&&Math.sin(clock*25)>0?'fff6b9':e.rage&&Math.sin(clock*18)>0?'ff5a1f':b.body,12,6);let y=headY;
 const detail=(a,yy,z,rx,ry,rz,c)=>blob(...p(a+w,yy,z+.38),rx*s,ry*s,rz*s,c,8,4);
 if(!e.noHead){for(let side of [-1,1]){detail(side*.30,y+.07,.42,.11,.14,.1,e.type===redId?'ffd23a':e.type===vampId?'ff2a3a':'2e2531');detail(side*.30-.025,y+.12,.50,.037,.04,.03,'fff9ef');detail(side*.43,y-.08,.34,.10,.06,.075,'f4a0aa')}
 detail(0,y-.10,.55,.086,.022,.025,'755464');detail(.02,y-.17,.58,.028,.062,.040,'ed839a')}
 if(e.type===vampId)vampExtras(e,p,y,w,s);
 if(e.type===2)for(let j=-1;j<=1;j++)detail(j*.23,y+.40,-.04,.10,.13,.10,'e3c1f2');
 if(e.type===redId){
   // Horned crest over the head and a row of spines down the back.
   for(const side of [-1,1])detail(side*.24,y+.36,.12,.07,.19,.07,'3a0c0c');
   for(let j=1;j<6;j++){const c=spine(j*.13);blob(c[0],c[1]+.27*s*(1-j*.11),c[2],.06*s,.13*s*(1-j*.1),.06*s,e.rage?'ffb347':'5c0f0f',5,3)}
 }
 if(e.staggered>0)drawStaggerMark(e,h,s);
 drawWounds(e);
}
