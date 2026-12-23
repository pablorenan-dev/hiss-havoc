'use strict';
// Acertos e dano nas cobras, power-ups que elas derrubam, reserva de munição e Dedetização.
function rayBlock(origin,dir){let nearest=150;for(const b of blockers){if(b.open)continue;let lo=0,hi=150;for(let [o,d,min,max] of [[origin[0],dir[0],b.x-b.w,b.x+b.w],[origin[1],dir[1],0,b.h],[origin[2],dir[2],b.z-b.d,b.z+b.d]]){if(Math.abs(d)<.000001){if(o<min||o>max){hi=-1;break}}else{let a=(min-o)/d,c=(max-o)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c))}}if(hi>=lo)nearest=Math.min(nearest,lo)}return nearest}
function ellipsoid(o,d,p,r){let a=0,b=0,c=-1;for(let k=0;k<3;k++){let q=(o[k]-p[k])/r[k],v=d[k]/r[k];a+=v*v;b+=2*q*v;c+=q*q}let disc=b*b-4*a*c;if(disc<0)return Infinity;let t=(-b-Math.sqrt(disc))/(2*a);return t>0?t:Infinity}
function armor(e,origin=cam){return e.type===4&&Math.hypot(origin.x-e.x,origin.z-e.z)>13}
function damage(e,qty,instant=false,sniper=false,origin=cam,impact=null){
 if(spawnProgress(e)<1||e.mist>0&&!demoMode||e.glory===true)return false;
 if(demoMode)instant=true;
 if(e.boss)return damageBoss(e,qty,instant,impact);
 if(bloodEnabled&&impact)emitBlood(e,impact);
 if(impact)markWound(e,impact);
 const resistance=armor(e,origin)&&!sniper?.35:1;
 e.hp-=instant?e.hp:qty*resistance*(e.mark>0?1.32:1)*(e.lit>0?1.35:1);if(e.hp<=0){mobs.splice(mobs.indexOf(e),1);addCorpse(e,impact);if(!e.nuked)points+=(44+e.type*10)*pointScale();castleKill(e);
kills++;dryKills++;
if(redWave&&!spawnLeft&&!mobs.some(other=>other.type===redId)){drops.push({x:e.x,z:e.z,time:25,kind:'ammo'});grenades=Math.min(grenadeLimit(),grenades+1)}
else if(!e.nuked)rollDrop(e);sfxNamed('squeak',.26,.85+Math.random()*.5,e.x,e.z);sound(180,.16,'triangle');sound(860,.24,'sine');return true}tryStagger(e);return false}
const pointScale=()=>doublePoints>0?2:1;
// Peso de cada power-up no sorteio. A Dedetização é a mais rara.
const dropKinds={ammo:{weight:28,label:'▰ MUNIÇÃO MÁXIMA',color:'89efa1'},insta:{weight:17,label:'✦ INSTA-KILL',color:'f4bf57'},
 double:{weight:22,label:'×2 PONTOS EM DOBRO',color:'ffe066'},freeze:{weight:18,label:'❄ CONGELAMENTO',color:'8fdcff'},nuke:{weight:11,label:'☢ DEDETIZAÇÃO',color:'ff6b5a'}};
const maxDropsPerRound=4;
function rollDrop(e){
 if(roundDrops>=maxDropsPerRound)return;
 // 7% por abate, subindo aos poucos depois de 12 abates sem nada cair.
 const chance=(.07+Math.max(0,dryKills-12)*.02)*(e.type===vampId?2:1);
 if(Math.random()>=chance)return;
 // Insta-kill e Dedetização só a partir da onda 3.
 const pool=Object.entries(dropKinds).filter(([kind])=>kind!==lastDropKind&&(round>=3||kind!=='insta'&&kind!=='nuke'));
 let roll=Math.random()*pool.reduce((sum,[,info])=>sum+info.weight,0),kind=pool[0][0];
 for(const [name,info] of pool){roll-=info.weight;if(roll<=0){kind=name;break}}
 drops.push({x:e.x,z:e.z,time:26,kind});
 lastDropKind=kind;dryKills=0;roundDrops++;
 sfxNamed('chime',.5,1.2);sound(1320,.09,'triangle');sound(1760,.12,'sine');
}
// Reserva inicial de cada arma. O Pack-a-Punch dobra a reserva (inicial e máxima) de todas.
const baseReserve=id=>guns[id].reserve??guns[id].reservePerLoad??guns[id].cap*3;
function fullReserve(entry){
 const gun=guns[entry.weapon],k=entry.packed?2:1;
 if(gun.projectile==='bolt')return 14*k;
 if(gun.reserve)return gun.reserve*k;
 return gun.cap*5*k;
}
function nuke(drop){
 let count=0;
 for(const enemy of [...mobs]){
   if(enemy.boss||enemy.type===redId||spawnProgress(enemy)<1)continue;
   enemy.nuked=true;
   const [x,y,z]=parts(enemy).h;
   if(damage(enemy,0,true)){count++;fx.push({x,y,z,t:.6,life:.6,r:1.1,color:'ffd2a0'})}
 }
 fx.push({x:drop.x,y:floorHeight(drop.x,drop.z)+.1,z:drop.z,t:.9,life:.9,r:18,color:'ffb38a',ring:true});
 nukeFlash=.9;points+=400;
 sfxNamed('bigboom',.9);sound(62,.9,'sawtooth');sound(94,.7,'triangle');
 return count;
}
function collectDrop(drop){
 const kind=drop.kind;let message='';
 if(kind==='insta'){insta=15;message='Insta-kill por 15 s'}
 else if(kind==='double'){doublePoints=30;message='Pontos em dobro por 30 s'}
 else if(kind==='freeze'){freezeTime=8;message='Cobras congeladas por 8 s';sfxNamed('force',.6,1.4);sound(1900,.35,'sine')}
 else if(kind==='nuke'){const count=nuke(drop);message='Dedetização · '+count+' cobra'+(count===1?'':'s')+' · +400'}
 else {
   const shotgun=weapon===2||weapon===7;
   if(shotgun)ammo=magazineCapacity();
   reserve=Math.max(reserve,fullReserve({weapon,packed}));
   for(const entry of slots)if(entry&&entry!==slots[active])entry.reserve=Math.max(entry.reserve??0,fullReserve(entry));
   grenades=grenadeLimit();
   message='Munição e granadas cheias';
 }
 const pickup=$('pickup');pickup.className='';void pickup.offsetWidth;
 pickup.innerHTML=hudIcon(kind)+'<span>'+dropKinds[kind].label.replace(/^\S+\s/,'')+'</span>';pickup.className='drop-'+kind;
 tell(message,1.8);sfxNamed('reward',.6);sound(740,.2);drop.time=0;hud();
}

