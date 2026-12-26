'use strict';
// Disparo: sniper, perfuração e fire() de todas as armas.
function traceSnake(origin,direction,enemy,limit){
 const {h,spine,s}=parts(enemy);
 const head=enemy.boss?ellipsoid(origin,direction,h,[.46*s,.32*s,.46*s]):ellipsoid(origin,direction,h,[.63*s,.50*s,.59*s]);
 let distance=Math.min(head,limit);
 if(enemy.boss){const {p,headY,lunge}=parts(enemy);distance=Math.min(distance,ellipsoid(origin,direction,p(0,headY-.6,.25+lunge*.85),[.62*s,.55*s,.62*s]))}
 for(const t of enemy.boss?[0,.05,.1,.16,.23,.31,.4,.5,.61,.73,.86,.96]:[0,.13,.28,.45,.64,.81,.95]){
   const width=(.39-.25*t)*s,height=(.37-.25*t)*s,length=(.5-.24*t)*s;
   distance=Math.min(distance,ellipsoid(origin,direction,spine(t),[width,height,length]));
 }
 return distance<limit?{enemy,distance,head:head===distance}:null;
}
// Tiro na cabeça que é sempre fatal (sniper e adaga do Drácula). Chefes (Naja, Conde) e a Condessa
// ficam de fora: neles a cabeça só multiplica o dano, senão a luta acaba num tiro.
const headKillable=enemy=>!enemy.boss&&!enemy.condessa;
// A mira (centro da tela) está em cima da cabeça desta cobra? pad aumenta a cabeça (a adaga é mais generosa).
function headOnCrosshair(enemy,range,pad=1){
 const origin=[cam.x,cam.y,cam.z],pitch=cam.pitch;
 const direction=[Math.sin(cam.yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(cam.yaw)*Math.cos(pitch)];
 const {h,s}=parts(enemy),r=enemy.boss?[.46,.32,.46]:[.63,.50,.59];
 return ellipsoid(origin,direction,h,r.map(v=>v*s*pad))<range;
}
function awardPenetration(kills){
 const bonus=kills*35*pointScale();
 points+=bonus;
 tell('PERFURAÇÃO · +'+bonus+' PTS',1.15);
}
function fireSniper(origin){
 const cap=packed?5:3,volleys=perks.has(4)?2:1;
 let pierced=0,kills=0,penetrationKills=0,headshot=false,headKill=false;killStyle='sniper';
 for(let i=0;i<volleys;i++){
   const yaw=cam.yaw+i*.035,pitch=cam.pitch;
   const direction=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
   const reach=Math.min(shotSurface(origin,direction),100);
   const hits=mobs.filter(enemy=>spawnProgress(enemy)===1)
     .map(enemy=>traceSnake(origin,direction,enemy,reach)).filter(Boolean)
     .sort((a,b)=>a.distance-b.distance).slice(0,cap);
   pierced=Math.max(pierced,hits.length);
   for(const [index,{enemy,distance,head}] of hits.entries()){
     const strength=guns[sniperId].damage*.76*(packed?1.65:1)*(head?3:1)*.86**index*gunScale(sniperId);
     const impact=origin.map((value,axis)=>value+direction[axis]*distance);
     // Tiro na cabeça que mata abre um túnel na testa; no corpo fica o buraco de sempre.
     killStyle=head?'headshot':'sniper';
     const killed=damage(enemy,strength,insta>0||head&&headKillable(enemy),true,cam,impact);
     if(killed){kills++;if(index>0)penetrationKills++;if(head){points+=8;headKill=true}}
     else if(packed)enemy.mark=5;
     headshot||=head;
     const [x,y,z]=impact;
     fx.push({x,y,z,t:.24,life:.24,r:.24,color:head?'ffe284':'c3f6ff'});
   }
 }
 killStyle=null;
 if(pierced)showHit(headshot);if(headKill)headshotSound();
 if(penetrationKills)awardPenetration(penetrationKills);
 else if(pierced>1)tell('PERFURAÇÃO ×'+pierced,.85);
 else if(headshot)tell('HEADSHOT!',.55);
 else if(pierced)tell('ACERTO!',.33);
 if(kills>=2&&reserve<magazineCapacity()*5)reserve++;
}
function fire(press=false){if(mode!=='live'||cool>0||weaponSwap||drink)return;
// Pump: um clique no gatilho com bala no tubo cancela a recarga e atira.
if(reloading){if(weapon===7&&pumpLoad&&press&&ammo>0)cancelPumpReload();else{if(press&&ammo<=0)playDryFire();return}}
if(ammo<=0){if(press)playDryFire();reload();return}let gun=guns[weapon];ammo--;if(!ammo&&!gun.flame)playDryFire(.16);cool=gun.delay*(packed?.75:1);kick=1;playShot();shootSigils([cam.x,cam.y,cam.z]);let o=[cam.x,cam.y,cam.z],heads=false,headKill=false,hit=false,penetrationKills=0,impulse=new Set();
if(gun.flame){fireFlame(o);applyRecoil();if(!ammo)reload();hud();return}
if(weapon===5||gun.projectile){
 // Ceifadora: 1 serra por tiro, melhorada ou não (2 com Double Bullets). Até a 1.14.2 o PaP soltava 2.
 const count=perks.has(4)?2:1;
 for(let i=0;i<count;i++){
   const yaw=cam.yaw+i*.035,pitch=cam.pitch;
   const shot={kind:gun.projectile??'plasma',position:o.slice(),origin:{x:cam.x,z:cam.z},dir:[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],remaining:gun.projectile?52:78,packed};
   if(shot.kind==='saw'){
     // Starts at the launcher mouth so the disc is seen leaving the gun.
     const right=[Math.cos(yaw),0,-Math.sin(yaw)];
     shot.position=o.map((value,k)=>value+shot.dir[k]*.55+right[k]*.16-(k===1?.2:0));
     Object.assign(shot,{remaining:guns[sawId].flight,bounces:packed?guns[sawId].packedBounces:guns[sawId].bounces,hits:new Map(),spin:0,kills:0});
   }
   projectiles.push(shot);
 }
 applyRecoil();if(!ammo)reload();hud();return;
}
if(weapon===sniperId){
 fireSniper(o);applyRecoil();if(!ammo)reload();hud();return;
}
killStyle=weapon===2?'blast':null;for(let j=0;j<(gun.pellets??(weapon===2?5:1))*(perks.has(4)?2:1);j++){let a=cam.yaw+(j?Math.cos(j*2.4)*(gun.spread??.053):0),p=cam.pitch+(j?Math.sin(j*2.4)*(gun.spread??.053):0),d=[Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)],reach=Math.min(shotSurface(o,d),gun.range??(weapon===2?13:100)),max=reach,target=null,head=false;
for(const e of mobs){
 if(spawnProgress(e)<1)continue;
 const contact=traceSnake(o,d,e,max);
 if(contact){max=contact.distance;target=e;head=contact.head}
}
if(target){hit=true;heads||=head;const lethal=insta>0||(weapon===2&&max<=4.5&&!target.boss),amount=gun.damage*.76*(packed?(weapon===2?2.5:1.65):1)*(head?3:1)*gunScale(weapon),dead=damage(target,amount,lethal,false,cam,bloodEnabled?o.map((value,i)=>value+d[i]*max):null);
if(packed){
 if(weapon===7&&!dead)target.slow=1.65;
 if(weapon===6&&dead)hp=Math.min(maxHP,hp+8);
 // (1.34) a pistola melhorada não queima mais: as balas explodem no impacto (pistolBlast, mais embaixo)
 if(weapon===1&&!dead)target.slow=2.4;
 if(weapon===2)for(const e of mobs){if(e===target||Math.hypot(e.x-target.x,e.z-target.z)>2.8)continue;const a=Math.atan2(e.x-target.x,e.z-target.z);e.pushX=Math.sin(a);e.pushZ=Math.cos(a);e.shove=1.5}
}
// Perfuração: a carabina melhorada atravessa uma cobra; o revólver atravessa até 2 (3 melhorado).
// Boomstick de perto (até 5 m) atravessa 2 cobras a mais (3 melhorada).
const extra=weapon===6?(packed?2:1):weapon===3&&packed?1:weapon===2&&max<=5?(packed?3:2):0;
for(let k=0,from=max,hitList=new Set([target]);k<extra;k++){
 let next=null,nextT=reach;
 for(const e of mobs){
   if(hitList.has(e)||spawnProgress(e)<1)continue;
   const contact=traceSnake(o,d,e,nextT);
   if(contact&&contact.distance>from){next=contact;nextT=contact.distance}
 }
 if(!next)break;
 hitList.add(next.enemy);from=next.distance;
 const strength=gun.damage*.76*(packed?(weapon===2?2.5:1.65):1)*(weapon===6?.85**(k+1):.65)*(next.head?3:1)*gunScale(weapon);
 if(damage(next.enemy,strength,insta>0||weapon===2&&next.distance<=4.5&&!next.enemy.boss,false,cam,bloodEnabled?o.map((value,i)=>value+d[i]*next.distance):null)){penetrationKills++;if(next.head){points+=8;headKill=true}if(weapon===6&&packed)hp=Math.min(maxHP,hp+8)}
 heads||=next.head;
}if(weapon===2&&!dead&&!impulse.has(target)){impulse.add(target);target.pushX=Math.sin(a);target.pushZ=Math.cos(a);target.shove=1.85}if(dead&&head){points+=8*pointScale();headKill=true}}if(weapon===0&&packed&&(target||reach<(gun.range??100)-.01))pistolBlast(o.map((v,i)=>v+d[i]*Math.max(.2,max-.05)),target);let dist=Math.min(max,22);fx.push({x:o[0]+d[0]*dist,y:o[1]+d[1]*dist,z:o[2]+d[2]*dist,t:.20,life:.20,r:.25,color:head?'ffe284':'ffd096'})}if(weapon===2)boomSplash();killStyle=null;applyRecoil();if(hit){hitFlash=.19;$('hitmarker').classList.toggle('critical',heads);$('hitmarker').hidden=false;if(headKill)headshotSound()}if(penetrationKills)awardPenetration(penetrationKills);else if(heads)tell('HEADSHOT!',.55);else if(hit)tell('ACERTO!',.33);if(!ammo)reload();hud()}

// (1.34) Pistola com Pack-a-Punch: cada bala é um mini explosivo que estoura onde bate (cobra, parede ou chão).
// Fere as cobras num raio de 1,8 m (menos que uma granada) e nunca o jogador.
function pistolBlast(at,direct){
 const [x,y,z]=at,R=1.8,base=guns[0].damage*.76*1.65*gunScale(0)*.85;
 const was=killStyle;killStyle='blast';
 try{for(const e of [...mobs]){if(e===direct||spawnProgress(e)<1)continue;const dd=Math.hypot(e.x-x,e.z-z);if(dd>R)continue;damage(e,base*(1-dd/R*.5),false,false,{x,z},null)}}finally{killStyle=was}
 fx.push({x,y,z,t:.18,life:.18,r:1.2,color:'ffb347'});
 fx.push({x,y:Math.max(y,floorHeight(x,z)+.05),z,t:.28,life:.28,r:.9,color:'ffd28a',ring:true});
 for(let i=0;i<10;i++){const a=Math.random()*TAU,sp=1.5+Math.random()*3;motes.push({x,y,z,vx:Math.cos(a)*sp,vy:1+Math.random()*3,vz:Math.sin(a)*sp,t:0,life:.3+Math.random()*.3,size:.035+Math.random()*.03,color:i%3?'ffb347':'ffe08a',grav:9})}
 const dc=Math.hypot(x-cam.x,z-cam.z);if(dc<8)addPunch(.012*(1-dc/8),(Math.random()-.5)*.02,.01);
 sfxNamed('boom',.32,1.7+Math.random()*.2,x,z);
}
