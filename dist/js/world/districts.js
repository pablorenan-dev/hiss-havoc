'use strict';
// Setores externos (Oficina e Subestação): torres, grade elétrica, torreta, portões, ofertas próximas e granadas.
function addWatchtower(x,z,side,color){
 const walk={x,z,width:4.4,deckDepth:3.7,rampLength:5.05,height:2.35};
 walkways.push(walk);
 const {width,deckDepth,rampLength,height}=walk;
 box(x,0,z,width,height,deckDepth,'4c575b');
 box(x,.36,z,width+.05,1.42,deckDepth-.04,'5b6466');
 box(x,0,z,width+.07,.32,deckDepth+.06,'71665b');
 ground(x,z,width,deckDepth,color,height+.009);
 hitbox(x,z,width,deckDepth,height,true);
 for(const direction of [-1,1]){
   const inner=z+direction*deckDepth/2,outer=inner+direction*rampLength;
   const left=x-width/2,right=x+width/2;
   face([[left,height,inner],[right,height,inner],[right,.03,outer],[left,.03,outer]],'8b9693',1);
   face([[left,0,inner],[left,0,outer],[left,height,inner]],'566361',1);
   face([[right,0,inner],[right,height,inner],[right,0,outer]],'495654',1);
   const slices=14;
   for(let i=0;i<slices;i++){
     const a=i/slices,b=(i+.14)/slices,za=mix(inner,outer,a),zb=mix(inner,outer,b);
     const ya=height*(1-a)+.03,yb=height*(1-b)+.03;
     face([[left,ya,za],[right,ya,za],[right,yb,zb],[left,yb,zb]],i%4===0?'ddbd76':'717f7d',1);
     const high=height*(1-(i+1)/slices);
     if(high>.04)hitbox(x,mix(inner,outer,(i+.5)/slices),width,rampLength/slices,high,true);
   }
 }
 const railX=x+side*(width/2-.08);
 for(const offset of [-1.6,0,1.6])box(railX,height,z+offset,.12,.90,.12,'4d5559');
 box(railX,height+.86,z,.16,.077,deckDepth,'c2b67b');
 box(railX,height+.47,z,.084,.063,deckDepth,'7b8482');
 hitbox(railX,z,.125,deckDepth,height+.96);
 return walk;
}
function addDistrict(name,x,z,color){
 const width=17.8,depth=15.6,left=x-width/2,right=x+width/2,halfGate=2.70;
 const side=Math.sign(x);
 const district={name,x,z,width,depth,open:0,opening:false,gates:[],trap:0,turret:0,nextShock:0,nextShot:0,heading:0};
 districts.push(district);
 ground(x,z,width,depth,'5e5a52',.012);
 ground(x,z,halfGate*2,depth+2.3,'595d5e',.035);
 for(const edge of [-1,1])ground(x+edge*(halfGate+.16),z,.11,depth,'e4c89b',.042);
 function wall(cx,cz,w,d){
   box(cx,0,cz,w,1.12,d,'777971');
   box(cx,1.10,cz,w+.06,.11,d+.055,color);
   hitbox(cx,cz,w,d,1.21);
 }
 wall(left,z,.28,depth);
 wall(right,z,.28,depth);
 for(const end of [-1,1]){
   const gateZ=z+end*depth/2,innerLeft=x-halfGate,innerRight=x+halfGate;
   wall((left+innerLeft)/2,gateZ,innerLeft-left,.28);
   wall((right+innerRight)/2,gateZ,right-innerRight,.28);
   for(const post of [-1,1]){
     const postX=x+post*(halfGate+.04);
     box(postX,0,gateZ,.28,2.65,.36,'4d555a');
     box(postX,2.52,gateZ,.37,.16,.42,color);
   }
   box(x,2.58,gateZ,halfGate*2+.56,.32,.45,'525961');
   const gate={x,z:gateZ,halfGate,bounds:hitbox(x,gateZ,halfGate*2,.24,2.65),district,fixture:'gate'};
   district.gates.push(gate);
   shops.push(gate);
   labels.push({x,y:2.98,z:gateZ,text:name.toUpperCase(),range:16});
 }
 const tower=addWatchtower(x+side*5.58,z,side,color);
 const trap={x:x-side*4.32,z:z-3.32,district,fixture:'trap'};
 const turret={x:tower.x+side*.64,z,level:tower.height,district,fixture:'turret'};
 district.trapStation=trap;district.turretStation=turret;shops.push(trap,turret);
 box(trap.x,0,trap.z,.64,.97,.54,'5b615b');box(trap.x,.97,trap.z,.75,.17,.65,'83923e');
 box(trap.x,1.03,trap.z-.32,.11,.07,.08,'ccec8b');hitbox(trap.x,trap.z,.66,.60,1.15);
 box(turret.x,turret.level,turret.z,.68,.15,.69,'43454c');
 box(turret.x,turret.level+.15,turret.z,.31,1.04,.32,'757a7b');
 hitbox(turret.x,turret.z,.60,.60,turret.level+1.19);
 labels.push({x:turret.x,y:turret.level+2.26,z:turret.z,text:'TORRETA • RAMPA',range:11});
}
function resetDistricts(){
 resetNavigation();
 for(const door of doors){door.open=0;door.opening=false;door.bounds.open=false}
 for(const district of districts){
   district.open=district.trap=district.turret=district.nextShock=district.nextShot=district.heading=0;
   district.opening=false;
   for(const gate of district.gates)gate.bounds.open=false;
 }
}
function fixtureOffer(site){
 const {district,fixture}=site;
 if(site.style)return castleDoorOffer(site);
 if(fixture==='door')return {name:'Portão · '+site.name,cost:site.cost,
   desc:'Abre a passagem para uma nova área. As cobras também passam a sair dos bueiros de lá.',
   status:site.open>=1?'Aberto':site.opening?'Abrindo…':''};
 if(fixture==='gate')return {name:'Portão · '+district.name,cost:1000,
   desc:'Abre os dois acessos do setor e libera os equipamentos.',
   status:district.open===1?'Aberto':district.opening?'Abrindo…':''};
 if(fixture==='trap')return {name:'Grade elétrica',cost:600,desc:'Eletrifica os dois acessos por 14 s.',
   status:district.trap>0?Math.ceil(district.trap)+' s':district.open<1?'Abra o portão':''};
 return {name:'Torreta',cost:1250,desc:'Ativa a torreta do segundo andar por 22 s. Dispara nas cobras que estiverem à vista (não afeta a Naja Rainha).',
   status:district.turret>0?Math.ceil(district.turret)+' s':district.open<1?'Abra o portão':''};
}
function activateFixture(site){
 const offer=fixtureOffer(site);
 if(offer.status){tell(offer.status);return}
 if(points<offer.cost){tell('Faltam '+(offer.cost-points)+' pontos');return}
 const district=site.district;
 points-=offer.cost;
 if(site.style)castleDoorPaid(site);
 if(site.fixture==='door')site.opening=true;
 else if(site.fixture==='gate')district.opening=true;
 else if(site.fixture==='trap'){district.trap=14;district.nextShock=0}
 else {district.turret=22;district.nextShot=0}
 sfxNamed('machine',.5);sound(535,.18,'triangle');tell(offer.name+' · ativado',1.4);hud();
}
function updateDistricts(dt){
 let changed=false;
 for(const door of doors){
   if(!door.opening||door.open>=1)continue;
   door.open=Math.min(1,door.open+dt*(door.speed||1.6));
   if(door.open===1){door.bounds.open=true;resetNavigation()}
 }
 for(const district of districts){
   if(district.opening&&district.open<1){
     district.open=Math.min(1,district.open+dt*2.65);
     if(district.open===1){
       for(const gate of district.gates)gate.bounds.open=true;
       resetNavigation();
     }
   }
   if(district.trap>0){
     district.trap=Math.max(0,district.trap-dt);
     district.nextShock-=dt;
     if(district.nextShock<=0&&district.trap>0){
       district.nextShock=.40;
       for(const enemy of [...mobs]){
         if(spawnProgress(enemy)<1||enemy.lift>1.5)continue;
         const gate=district.gates.find(entry=>Math.abs(enemy.x-entry.x)<entry.halfGate+.07&&Math.abs(enemy.z-entry.z)<1.08);
         if(!gate)continue;
         damage(enemy,5.2,false,false,gate);
         enemy.slow=Math.max(enemy.slow||0,.75);changed=true;
         fx.push({x:enemy.x,y:.5,z:enemy.z,t:.14,life:.14,r:.33,color:'cbff96'});
       }
     }
   }
   if(district.turret>0){
     district.turret=Math.max(0,district.turret-dt);
     district.nextShot-=dt;
     if(district.nextShot<=0&&district.turret>0){
       const spot=district.turretStation,origin=[spot.x,spot.level+1.47,spot.z];
       let best=18,target=null;
       for(const enemy of mobs){
         // A Naja Rainha (chefe) é imune à torreta: nem vira alvo nem toma dano.
         if(enemy.boss||spawnProgress(enemy)<1)continue;
         const head=parts(enemy).h;
         const dir=head.map((value,i)=>value-origin[i]),range=Math.hypot(...dir);
         if(range>=best||range<.01||rayBlock(origin,dir.map(value=>value/range))<range-.02)continue;
         target=enemy;best=range;
       }
       if(target){
         district.nextShot=.25;
         district.heading=Math.atan2(target.x-spot.x,target.z-spot.z);
         const [hitX,hitY,hitZ]=parts(target).h;
         damage(target,3.8,false,false,spot);
         fx.push({x:hitX,y:hitY,z:hitZ,t:.17,life:.17,r:.22,color:'ffca79'});
         if(Math.hypot(cam.x-spot.x,cam.z-spot.z)<16)sound(178,.07,'triangle');
         changed=true;
       }else district.nextShot=.10;
     }
   }
 }
 if(changed)hud();
}
function drawDoors(){
 for(const door of doors){
   if(door.open>=1)continue;
   if(door.style){drawCastleDoor(door);continue}
   const along=door.w>door.d,length=along?door.w:door.d,sink=door.open*3.1,n=8;
   for(let i=0;i<n;i++){
     const t=(i+.5)/n-.5,h=2.5-(i%3)*.18;
     box(along?door.x+t*length:door.x,-sink,along?door.z:door.z+t*length,along?length/n-.08:.16,h,along?.16:length/n-.08,i%2?'5a3e2b':'6b4a32');
   }
   for(const [y,skew] of [[.6,.35],[1.7,-.35]]){
     const a=along?[door.x-length/2,y-sink-skew,door.z-.12]:[door.x-.12,y-sink-skew,door.z-length/2];
     const b=along?[door.x+length/2,y-sink+skew,door.z-.12]:[door.x-.12,y-sink+skew,door.z+length/2];
     face([a,b,[b[0],b[1]+.24,b[2]],[a[0],a[1]+.24,a[2]]],'8a6342',1);
     const c=along?[door.x-length/2,y-sink-skew,door.z+.12]:[door.x+.12,y-sink-skew,door.z-length/2];
     const e=along?[door.x+length/2,y-sink+skew,door.z+.12]:[door.x+.12,y-sink+skew,door.z+length/2];
     face([c,e,[e[0],e[1]+.24,e[2]],[c[0],c[1]+.24,c[2]]],'8a6342',.85);
   }
   box(door.x,1.15-sink,door.z,.62,.42,.62,'d8a23a');
 }
}
function drawDistricts(){
 drawDoors();
 for(const district of districts){
   const active=district.trap>0,spot=district.turretStation;
   for(const gate of district.gates){
     if(district.open<1){
       const rise=district.open*2.65;
       for(let i=-5;i<=5;i++)box(gate.x+i*gate.halfGate/5.3,.07+rise,gate.z,.094,2.51,.12,'525b5e');
       for(const y of [.51,1.80])box(gate.x,y+rise,gate.z,gate.halfGate*2-.04,.10,.15,'858971');
       box(gate.x,1.09+rise,gate.z-.11,.28,.26,.09,'da9f63');
     }else if(active){
       const points=[];
       for(let i=0;i<=9;i++){
         const x=gate.x+gate.halfGate*(i*2/9-1),y=.65+Math.sin(clock*35+i*4)*.27;
         points.push([x,y,gate.z+.065]);
       }
       for(let i=1;i<points.length;i++){
         const a=points[i-1],b=points[i];
         face([a,b,[b[0],b[1]+.026,b[2]],[a[0],a[1]+.026,a[2]]],'caff8e',1);
       }
       ground(gate.x,gate.z,gate.halfGate*2,.38,'def9a0',.052);
     }
   }
   const {x,z,level}=spot,yaw=district.heading;
   box(x,level+1.18,z,.46,.28,.46,'51595f');
   const tip=[x+Math.sin(yaw)*.66,level+1.43,z+Math.cos(yaw)*.66];
   const dx=Math.cos(yaw)*.065,dz=-Math.sin(yaw)*.065;
   const a=[x-dx,level+1.44,z-dz],b=[x+dx,level+1.44,z+dz];
   face([a,b,[tip[0]+dx,level+1.44,tip[2]+dz],[tip[0]-dx,level+1.44,tip[2]-dz]],'7d8b8a',1);
   face([a,[tip[0]-dx,level+1.44,tip[2]-dz],[tip[0]-dx,level+1.34,tip[2]-dz],[a[0],level+1.34,a[2]]],'697579',.8);
   if(district.turret>0)box(x,level+1.47,z,.105,.05,.08,'ffd078');
 }
}
function showNearbyOffer(){
 let closest=3.05;
 near=null;
 for(const site of shops){
   if(site.fixture==='turret'&&Math.abs(jumpHeight-site.level)>.58)continue;
   if(!site.fixture&&Math.abs(jumpHeight-floorHeight(site.x,site.z))>1.2)continue;
   const range=site.fixture==='door'?Math.hypot(Math.max(0,Math.abs(site.x-cam.x)-site.w/2),Math.max(0,Math.abs(site.z-cam.z)-site.d/2))+.9:Math.hypot(site.x-cam.x,site.z-cam.z);
   if(range>=closest)continue;
   if(site.fixture==='trap'||site.fixture==='turret'){
     const d=site.district;
     if(Math.abs(cam.x-d.x)>=d.width/2||Math.abs(cam.z-d.z)>=d.depth/2)continue;
   }
   near=site;closest=range;
 }
 $('use').style.display=near?'block':'none';
 if(!near)return;
 let offer,status='';
 if(near.fixture){offer=fixtureOffer(near);status=offer.status}
 else if(near.id===3&&papRun){
   // (1.32) Com a arma na máquina: nada enquanto ela trabalha, depois só pegar.
   if(!papRun.ready){$('use').style.display='none';return}
   offer={name:'Pegar '+guns[papRun.w].name,cost:0,desc:''};status='E';
 }else if(near.id===3){
   offer={name:'Pack-a-Punch',cost:packCost,desc:'Mais balas e disparos mais rápidos. '+specials[weapon]};
   if(packed)status='Ativa';
 }else if(near.id===2&&boxDraw){
   const ready=boxDraw.phase==='ready';
   offer={name:ready?'Pegar '+guns[boxDraw.selected].name:'Caixa surpresa',cost:0,desc:ready?(boxBlurb[boxDraw.selected]??'Toca E antes que ela afunde de volta na caixa.'):'Esperando a caixa…'};
   status=ready?'E':boxDraw.phase==='spin'?'Girando…':boxDraw.phase==='close'?'Fechando':'Mudando de lugar';
 }else if(near.id===grenadeId&&perks.has(grenadeId)){
   offer={name:'Repor granadas de pulso',cost:pulseRefillCost,desc:'Enche as cinco granadas.'};
   if(grenades>=grenadeLimit())status='Cheias';
 }else{
   offer=offers[near.id];
   status=castleOfferStatus(near.id);
   if(!status&&perks.has(near.id))status='Ativa';
 }
 $('offer').textContent=offer.name+' · '+(status||(offer.price??offer.cost+' pontos')+' · E');
 $('desc').textContent=offer.desc;
}
function updateGrenades(dt){
 for(const bomb of bombs){
   const x=bomb.x+bomb.vx*dt,z=bomb.z+bomb.vz*dt;
   if(!blocked(x,z,.14)){bomb.x=x;bomb.z=z}else {bomb.vx*=-.28;bomb.vz*=-.28}
   bomb.vy-=9.8*dt;bomb.y+=bomb.vy*dt;
   const floor=floorHeight(bomb.x,bomb.z)+.16;
   if(bomb.y<floor){bomb.y=floor;bomb.vy*=-.28;bomb.vx*=.7;bomb.vz*=.7}
   bomb.t-=dt;
   if(bomb.t>0)continue;
   const radius=bomb.upgraded?7.2:5.7;
   let defeated=0;
   for(const enemy of [...mobs]){
     if(spawnProgress(enemy)<1)continue;
     const dx=enemy.x-bomb.x,dy=floorHeight(enemy.x,enemy.z)+1+(enemy.lift||0)-bomb.y,dz=enemy.z-bomb.z;
     const distance=Math.hypot(dx,dy,dz);
     if(distance>=radius||distance>.01&&rayBlock([bomb.x,bomb.y,bomb.z],[dx/distance,dy/distance,dz/distance])<distance-.1)continue;
     if(damage(enemy,bomb.upgraded?16:10,false,false,bomb))defeated++;
     else if(bomb.upgraded)enemy.slow=Math.max(enemy.slow||0,2.1);
   }
   grenadeBlast(bomb,radius);
   fx.push({x:bomb.x,y:bomb.y+.55,z:bomb.z,t:.52,life:.52,r:bomb.upgraded?3.3:2.5,color:bomb.upgraded?'aadcff':'ffc989'});
   if(bomb.upgraded)fx.push({x:bomb.x,y:floorHeight(bomb.x,bomb.z)+.10,z:bomb.z,t:.5,life:.5,r:radius,color:'b8eaff',ring:true});
   sfxNamed('boom',.8,bomb.upgraded?.8:1);sound(bomb.upgraded?86:115,.36,'sawtooth');
   if(defeated)tell('Granada · '+defeated+' abatida'+(defeated===1?'':'s'));
   hud();
 }
 bombs=bombs.filter(bomb=>bomb.t>0);
}
