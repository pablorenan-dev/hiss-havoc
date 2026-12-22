'use strict';
// Peças do cenário: colisão (hitbox), chão, árvores, casas, ônibus, bancas, postes, muros, carros, bueiros, portões, mirantes, capela e cemitério.
function hitbox(x,z,w,d,h,walkable=false){
 const bounds={x,z,w:w/2,d:d/2,h,open:false,walkable};
 blockers.push(bounds);
 if(blockers===mapBlockers&&!walkable){
   const left=Math.floor((x-bounds.w-obstaclePadding)/obstacleBucketSize);
   const right=Math.floor((x+bounds.w+obstaclePadding)/obstacleBucketSize);
   const front=Math.floor((z-bounds.d-obstaclePadding)/obstacleBucketSize);
   const back=Math.floor((z+bounds.d+obstaclePadding)/obstacleBucketSize);
   for(let column=left;column<=right;column++){
     for(let row=front;row<=back;row++){
       const key=obstacleKey(column,row);
       if(!obstacleBuckets.has(key))obstacleBuckets.set(key,[]);
       obstacleBuckets.get(key).push(bounds);
     }
   }
 }
 return bounds;
}
function ground(x,z,w,d,c,y=0,precise=false){face([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],c,1,precise)}
// (1.27) Colisão um pouco mais larga que o tronco: antes a câmera entrava na copa (a parte de baixo dela fica
// na altura dos olhos) e via a árvore por dentro.
function tree(x,z,s){
 hitbox(x,z,1.25*s,1.25*s,2.4*s);
 box(x,0,z,.36*s,2.3*s,.36*s,'4a3a2e');blob(x,2.9*s,z,1.35*s,1.55*s,1.2*s,'3f6e4c',7,4);blob(x-.57*s,2.72*s,z-.23*s,.8*s,1*s,.8*s,'9ac989',7,4)}
// (1.27) Casas com base de pedra, janelas laterais, beiral com acabamento e calha. houseList guarda onde cada uma está
// (a campanha usa pra pregar tábuas nas janelas da vila evacuada).
const houseList=[];
function house(x,z,w,h,col,roof){let d=4.9;houseList.push({x,z,w,h});hitbox(x,z,w+.45,d+.45,h+2.45);box(x,.16,z,w,h,d,col);const f=z-d/2-.13;
box(x,0,z,w+.12,.42,d+.12,'6e6258');for(const s of [-1,1]){const sx=x+s*(w/2+.06);box(sx,1.3,z,.1,1.4,1.5,'f8e3c2');box(sx+s*.04,1.42,z,.06,1.16,1.24,'5a7f90');box(sx+s*.06,2.06,z,.06,.07,1.3,'f7d4ae');box(sx+s*.05,1.25,z,.2,.1,1.7,'ac8471')}
for(const s of [-1,1]){box(x+s*w*.57,h-.06,z,.16,.16,d+.86,'5a4a40');box(x+s*w*.57,h-.2,z,.1,.1,d+.9,'7a7a80')}
for(let side of [-1,1]){let end=z+side*(d/2+.29);face([[x-w*.55,h+.1,end],[x+w*.55,h+.1,end],[x,h+2.55,end]],col,1.04)}
for(let s of [-1,1])face([[x+s*w*.57,h+.04,z-d/2-.42],[x,h+2.62,z-d/2-.42],[x,h+2.62,z+d/2+.42],[x+s*w*.57,h+.04,z+d/2+.42]],roof,s<0?.90:1.1);
box(x+w*.25,h+1,z+1,.7,1.8,.66,'bd7f72');box(x+w*.25,h+2.77,z+1,.88,.2,.84,'f2c5a1');
box(x,.16,f,1.26,2.48,.19,'f5dbc1');box(x,.17,f-.12,.98,2.27,.11,'557d80');box(x,.85,f-.21,.72,.12,.08,'80a7a4');box(x+.34,1.21,f-.22,.1,.1,.11,'ffd79a');
for(let s of [-1,1]){let wx=x+s*w*.30;box(wx,1.36,f,1.65,1.63,.16,'f8e3c2');box(wx,1.49,f-.11,1.40,1.37,.13,'6696a7');box(wx,1.48,f-.2,.09,1.43,.08,'f7d4ae');box(wx,2.1,f-.21,1.46,.08,.08,'f7d4ae');box(wx,1.28,f-.21,1.82,.14,.35,'ac8471')}
box(x,.16,f-.61,1.9,.15,1,'dbbc9f');box(x,h+.35,f,.7,.62,.19,'f5dac3');box(x,h+.45,f-.11,.47,.40,.1,'71929a')}
function bus(x,z){let y=.55;hitbox(x,z,8.7,2.75,3.4);box(x,y,z,8.7,2.75,2.75,'edac45');box(x,3.23,z,8.8,.22,2.77,'ffdb7e');for(let side of [-1,1]){let zz=z+side*1.39;for(let i=0;i<7;i++){let xx=x-3.57+i*1.12;box(xx,1.95,zz,1,1,.08,'495967');box(xx,2.04,zz+side*.05,.83,.81,.05,'88b9bd')}box(x,1.38,zz,8.66,.17,.11,'574d51');box(x,1.03,zz,8.66,.1,.11,'574d51');for(let xx of [x-2.85,x+2.85]){blob(xx,.72,zz,.68,.68,.25,'393947',12,6);blob(xx,.72,zz+side*.23,.32,.32,.09,'8c979a',10,5)}}for(let a of [-1,1]){box(x+a*4.38,1.93,z,.12,1.14,2.35,'678d9d');box(x+a*4.42,.65,z,.22,.3,2.82,'5a5a64');for(let s of [-1,1])box(x+a*4.44,1.11,z+s*.92,.12,.37,.40,'ffdf98')}}
function shop(x,z,id,color,label){
 shops.push({x,z,id});
 if(id===2){
   chestSite=shops[shops.length-1];chestSite.bounds=hitbox(x,z,1.32,.86,.82);
 }else{
   box(x,0,z,1.12,2.43,.82,'373e4b');
   box(x,.12,z-.42,1.02,2.17,.12,color);
   box(x,1.60,z-.51,.86,.59,.08,'303847');
   if(id===vestId){
     box(x,1.74,z-.57,.34,.29,.11,'b6cfea');
     for(const side of [-1,1])box(x+side*.117,1.99,z-.57,.093,.095,.11,'eaf3ff');
   }else if(id===antiCreeperId){
     box(x,1.65,z-.57,.20,.31,.09,'b7e5c5');
     box(x,1.96,z-.57,.12,.09,.09,'e4ffef');
     for(let i=0;i<3;i++)box(x-.18-.085*i,1.995-i*.036,z-.57,.057,.050,.07,'c5ffde');
   }else{
     for(let n=0;n<3;n++)box(x+(n-1)*.24,1.70,z-.57,.12,.28,.08,color);
   }
   box(x,.37,z-.52,.59,.28,.08,'222833');
   box(x+.33,1.19,z-.51,.12,.21,.09,'ede4ab');
   hitbox(x,z,1.12,.98,2.45);
 }
 labels.push({x,y:id===2?1.32:2.66,z,text:label,range:id===2?7:10,box:id===2});
 addLight(x,1.5,z,color,id===2?3.6:4.4,id===2?.75:.85);
 if(id===2){chestSite.label=labels[labels.length-1];chestSite.light=lights[lights.length-1]}
}
function lamp(x,z,height=5,dir=1){
 hitbox(x,z,.24,.24,height);
 box(x,0,z,.20,height,.20,'3a3f45');
 box(x-.58*dir,height-.12,z,1.28,.14,.14,'3b4047');
 box(x-1.12*dir,height-.31,z,.57,.23,.36,'ffe2a8');
 addLight(x-1.12*dir,height-.5,z,'ffcf8a',9.5,1.05);
}
// Vila Víbora à noite. Praça inicial e quarteirão em anel formam a área livre.
// Portões levam à Escola (SO), ao Posto (SE) e à Capela (N); os setores fechados ligam tudo num anel externo.
const spawnPoints=[],doors=[],lights=[],terrain=[];
function addLight(x,y,z,color,radius,strength=1){
 const n=parseInt(color,16);
 lights.push({x,y,z,r2:radius*radius,inv:1/(radius*radius),r:(n>>16&255)/255*strength,g:(n>>8&255)/255*strength,b:(n&255)/255*strength});
}
// Builds geometry facing -z and mirrors it so the front faces +z.
function facingNorth(z,build){
 const start=layer.length;build();
 for(let i=start;i<layer.length;i++)layer[i].v=layer[i].v.map(([a,b,c])=>[a,b,2*z-c]);
}
function wall(x,z,w,d,h,col,cap){
 box(x,0,z,w,h,d,col);
 if(cap)box(x,h,z,w+.1,.14,d+.1,cap);
 hitbox(x,z,w,d,h+.14);
}
function brickWall(x,z,w,d,h=2.5){
 wall(x,z,w,d,h,'5a3a35','6e6a66');
 const along=w>d,length=along?w:d;
 for(let s=-length/2+.2;s<=length/2-.1;s+=3.6){
   const px=along?x+s:x,pz=along?z:z+s;
   box(px,0,pz,along?.5:w+.16,h+.3,along?d+.16:.5,'4a302c');
 }
}
function hedge(x,z,w,d,h=1.9){
 box(x,0,z,w,h,d,'2d4a32');
 box(x,h-.05,z,w-.12,.24,d-.12,'3c6141');
 hitbox(x,z,w,d,h+.2);
}
function planter(x,z,w,d){
 box(x,0,z,w,.6,d,'5b5650');
 box(x,.6,z,w-.2,.05,d-.2,'2f2a25');
 const n=Math.max(2,Math.round(Math.max(w,d)/1.3));
 for(let i=0;i<n;i++){
   const t=(i+.5)/n-.5;
   blob(x+(w>d?t*w*.9:0),.95,z+(w>d?0:t*d*.9),.55,.45,.5,i%2?'365c3c':'2f5236',7,4);
 }
 hitbox(x,z,w,d,1.3);
}
// (1.27) Os carros ficaram 30% maiores pra bater com a altura do jogador e das casas.
const CAR_S=1.3;
function car(x,z,along,col){
 carModel(x,z,along,col);
 hitbox(x,z,(along?4.3:1.95)*CAR_S,(along?1.95:4.3)*CAR_S,1.85*CAR_S);
}
// Carro (1.27): carroceria em camadas (para-choques, capô, porta-malas), cabine com vidros e colunas,
// rodas redondas com calota e caixa de roda, faróis, lanternas, grade, placa e retrovisores.
// u = comprimento (frente em +u), v = largura. Tudo é multiplicado por CAR_S (a colisão em car() também).
function carModel(x,z,along,col,opt={}){
 const S=CAR_S;
 const B=(u,y,v,lu,ly,lv,c)=>{u*=S;y*=S;v*=S;lu*=S;ly*=S;lv*=S;along?box(x+u,y,z+v,lu,ly,lv,c):box(x+v,y,z+u,lv,ly,lu,c)};
 const W=(u,v)=>{u*=S;v*=S;const r=.34*S,t=.15*S;along?blob(x+u,r,z+v,r,r,t,'17191d',10,4):blob(x+v,r,z+u,t,r,r,'17191d',10,4)};
 const dark='1a1c20',glass=opt.glass||'2a3a48',trim=opt.trim||'2a2d33';
 B(0,.3,0,4.16,.46,1.9,col);
 for(const s of [-1,1])B(s*2.1,.26,0,.12,.26,1.88,trim);
 B(1.42,.76,0,1.3,.14,1.84,col);B(-1.62,.76,0,.9,.18,1.84,col);
 B(-.18,.76,0,2.12,.66,1.72,glass);
 B(-.18,1.42,0,1.92,.1,1.7,opt.roof||col);
 for(const u of [.86,-.18,-1.2])for(const s of [-1,1])B(u,.8,s*.84,.1,.64,.07,col);
 B(.92,.84,0,.05,.54,1.56,opt.windshield||'3a5060');B(-1.24,.84,0,.05,.5,1.5,glass);
 for(const s of [-1,1]){
   B(.3,.38,s*.955,.02,.42,.01,dark);B(-.72,.38,s*.955,.02,.42,.01,dark);
   B(.15,.6,s*.96,.16,.04,.02,'8a8e96');B(-.88,.6,s*.96,.16,.04,.02,'8a8e96');
   for(const u of [1.35,-1.35]){B(u,.6,s*.9,.86,.1,.16,dark);W(u,s*.9);B(u,.22,s*1.0,.26,.24,.03,'8a8e96')}
   B(.8,.96,s*1.02,.12,.1,.14,col);
   B(2.15,.56,s*.62,.04,.16,.34,opt.lights||'f7e6b0');B(-2.15,.6,s*.66,.04,.14,.3,'b01020');
 }
 B(2.15,.42,0,.04,.14,.7,trim);B(-2.16,.4,0,.02,.12,.36,'e8e0c8');
}
function manhole(x,z,zone){
 spawnPoints.push({x,z,zone});
 const ring=(r,y,col)=>face(Array.from({length:10},(_,i)=>[x+Math.cos(i*TAU/10)*r,y,z+Math.sin(i*TAU/10)*r]),col,1);
 ring(1.05,.052,'2a2c2a');ring(.86,.058,'121513');
 for(let i=-2;i<=2;i++)ground(x+i*.3,z,.08,1.3-Math.abs(i)*.22,'3d4a3a',.064);
 addLight(x,.4,z,'7dff8a',2.6,.55);
}
function addDoor(name,x,z,w,d,cost,links){
 const along=w>d,length=along?w:d;
 for(const end of [-1,1]){
   const px=along?x+end*(length/2+.25):x,pz=along?z:z+end*(length/2+.25);
   box(px,0,pz,.5,3,.5,'3d3a36');box(px,3,pz,.62,.18,.62,'b0753c');
 }
 box(x,2.95,z,along?length+.9:.42,.3,along?.42:length+.9,'3b3631');
 const door={name,x,z,w,d,cost,links,open:0,opening:false,fixture:'door',bounds:hitbox(x,z,w,d,3)};
 doors.push(door);shops.push(door);
 labels.push({x,y:3.4,z,text:name.toUpperCase()+' • '+cost,range:15});
 addLight(x,2.7,z,'ff9a4a',4.2,.75);
 return door;
}
// Builds geometry and labels raised onto a platform.
function elevate(h,build){
 const start=layer.length,labelStart=labels.length;build();
 for(let i=start;i<layer.length;i++)layer[i].v=layer[i].v.map(([a,b,c])=>[a,b+h,c]);
 for(let i=labelStart;i<labels.length;i++)labels[i].y+=h;
 const glow=lights[lights.length-1];if(glow)glow.y+=h;
}
// Mirante: a ramp climbs beside the school (or the garage) to a 3.2 m terrace.
// The terrace has no railing on its open sides, so the player can drop to the yard and the snakes follow.
function lookout(side){
 const h=3.2,x0=side<0?-45:36,x1=side<0?-36:45,cx=(x0+x1)/2,w=x1-x0;
 const deck={x0,x1,z0:-17,z1:-8.6,h0:h,h1:h,axis:'z'},ramp={x0,x1,z0:-26,z1:-17,h0:0,h1:h,axis:'z'};
 terrain.push(deck,ramp);
 const dz=deck.z1-deck.z0,cz=(deck.z0+deck.z1)/2;
 box(cx,0,cz,w,h,dz,'4a4640');box(cx,h-.35,cz,w+.06,.35,dz+.06,'5c574e');
 ground(cx,cz,w,dz,'5f5a50',h+.012);
 for(let i=0;i<Math.floor(w/1.6);i++)ground(x0+.8+i*1.6,cz,.06,dz,'4f4a42',h+.02);
 const inner=side<0?x1:x0;
 for(let i=0;i<9;i++){
   ground(inner-side*.25,deck.z0+.5+i*.95,.4,.48,i%2?'d8b23a':'1d1d1d',h+.03);
   ground(x0+.5+i*w/9,deck.z1-.25,w/18,.4,i%2?'d8b23a':'1d1d1d',h+.03);
 }
 hitbox(cx,cz,w,dz,h,true);
 const slices=12;
 for(let i=0;i<slices;i++){
   const a=i/slices,b=(i+1)/slices,za=mix(ramp.z0,ramp.z1,a),zb=mix(ramp.z0,ramp.z1,b);
   face([[x0,h*a+.03,za],[x1,h*a+.03,za],[x1,h*b+.03,zb],[x0,h*b+.03,zb]],i%3===0?'8a7d5c':'6c6658',1);
   for(let k=1;k<4;k++)ground(x0+k*w/4,mix(za,zb,.5),.08,(zb-za)*.6,'b8a46a',h*(a+b)/2+.06);
   if(h*b>.2)hitbox(cx,mix(za,zb,.5),w,zb-za,h*a,true);
 }
 face([[inner,0,ramp.z0],[inner,0,ramp.z1],[inner,h,ramp.z1]],'433f39',.85);
 const railX=side<0?x0+.15:x1-.15;
 for(let i=0;i<=5;i++){const z=mix(ramp.z0,deck.z1,i/5);box(railX,floorHeight(railX,z),z,.1,1,.1,'2e2c2a')}
 lamp(side<0?-45.4:45.4,-12,5+h,side<0?-1:1);
 addLight(cx,h+2.2,cz,'ffcf8a',6.5,.6);
 labels.push({x:cx,y:h+3.1,z:deck.z0+1,text:'MIRANTE',range:16});
}
function fountain(x,z){
 box(x,0,z,3.6,.7,3.6,'6a6762');box(x,.7,z,3.8,.12,3.8,'85817a');
 ground(x,z,3.1,3.1,'2f5f78',.72);
 box(x,0,z,.6,1.8,.6,'77736c');blob(x,2.05,z,.55,.32,.55,'85817a',8,4);
 blob(x,2.45,z,.18,.3,.18,'7fc4e0',6,3);
 hitbox(x,z,3.6,3.6,1);
 addLight(x,1.4,z,'7cc8ff',4.2,.55);
}
function storefront(x,z,w,h,col,awning,depth=14){
 const back=z-depth/2;
 box(x,0,back,w,h,depth,col);box(x,h,back,w+.3,.3,depth+.3,'2c2a2a');
 facingNorth(z,()=>{
   box(x,0,z-.04,w*.78,.3,.1,'2b2725');
   box(x-w*.18,.3,z-.06,w*.4,1.9,.1,'f0c56f');
   box(x+w*.27,.3,z-.06,1.1,2.2,.1,'2b2420');
   for(let i=0;i<5;i++)face([[x-w/2+i*w/5,2.9,z-.1],[x-w/2+(i+1)*w/5,2.9,z-.1],[x-w/2+(i+1)*w/5,2.45,z-1.15],[x-w/2+i*w/5,2.45,z-1.15]],i%2?awning:'d8cfbf',1);
   for(const s of [-1,1])box(x+s*w*.25,h-1.9,z-.06,1.4,1.1,.1,s<0?'e8b866':'3b4552');
 });
 addLight(x-w*.18,2.2,z+1.2,'ffc777',5,.65);
 hitbox(x,back,w,depth,h+.3);
}
function bigBuilding(x,z,w,d,h,col,trim,name,front){
 box(x,0,z,w,h,d,col);box(x,h,z,w+.4,.35,d+.4,trim);
 const fz=z+d/2;
 facingNorth(fz,()=>{
   for(let row=0;row<2;row++)for(let i=0;i<5;i++){
     const wx=x-w/2+w*(i+.5)/5,wy=1.1+row*2.5;
     if(row===0&&i===2)continue;
     box(wx,wy,fz-.06,1.4,1.2,.12,(i+row)%3?'f1cf86':'3a4656');
     box(wx,wy-.12,fz-.1,1.6,.12,.18,trim);
   }
   if(front==='garage'){
     for(const s of [-1,1]){box(x+s*2.4,0,fz-.05,3.6,3.1,.1,'5d6168');for(let k=0;k<6;k++)box(x+s*2.4,.3+k*.48,fz-.1,3.5,.06,.06,'3e4247')}
   }else{
     box(x,0,fz-.05,2.2,2.7,.1,'2a2420');box(x,2.7,fz-.4,3.2,.15,1,'3b3632');
   }
   box(x,h-1.1,fz-.06,Math.min(w-2,name.length*.62+1),.8,.1,'1f2226');
 });
 labels.push({x,y:h-.7,z:fz+.3,text:name,range:30});
 addLight(x,3,fz+1.4,'ffcf88',6,.7);
 hitbox(x,z,w,d,h+.35);
}
function chapel(x,z){
 const w=11,d=7,h=5.2,fz=z-d/2;
 box(x,0,z,w,h,d,'5d5a5f');
 for(const side of [-1,1]){
   face([[x-w/2-.2,h,z+side*(d/2+.2)],[x+w/2+.2,h,z+side*(d/2+.2)],[x+w/2+.2,h+2.6,z],[x-w/2-.2,h+2.6,z]],'2b2630',side<0?1:.8);
 }
 for(const end of [-1,1])face([[x+end*w/2,h,z-d/2],[x+end*w/2,h,z+d/2],[x+end*w/2,h+2.6,z]],'5d5a5f',.85);
 box(x,0,fz-1.1,3.2,9.5,2.2,'57545a');box(x,9.5,fz-1.1,3.4,.3,2.4,'3a363c');
 face([[x-1.7,9.8,fz-2.3],[x+1.7,9.8,fz-2.3],[x,12.4,fz-1.1]],'2b2630',1);
 face([[x-1.7,9.8,fz+.1],[x+1.7,9.8,fz+.1],[x,12.4,fz-1.1]],'2b2630',.8);
 box(x,12.3,fz-1.1,.14,1.3,.14,'c9c2b0');box(x,12.95,fz-1.1,.7,.14,.14,'c9c2b0');
 box(x,0,fz-2.24,1.6,2.6,.1,'2b211b');
 box(x,4.4,fz-2.24,1.2,2.2,.1,'8a5ad8');
 for(const s of [-1,1]){box(x+s*3.6,1.7,fz-.04,1,2.2,.1,'7a52c4');box(x+s*3.6,1.6,fz-.08,1.2,.12,.16,'3a363c')}
 hitbox(x,z,w,d,h+2.6);hitbox(x,fz-1.1,3.2,2.2,12.4);
 addLight(x,4.4,fz-3.2,'a774ff',7,.8);
}
function graveyard(x,z,w,d){
 const posts=Math.round(w/2);
 for(const s of [-1,1]){
   box(x,0,z+s*d/2,w,.22,.12,'2c2a2c');box(x,1.15,z+s*d/2,w,.06,.06,'3a383b');
   for(let i=0;i<=posts;i++)box(x-w/2+i*w/posts,0,z+s*d/2,.07,1.3,.07,'3a383b');
 }
 for(const s of [-1,1]){
   box(x+s*w/2,0,z,.12,.22,d,'2c2a2c');box(x+s*w/2,1.15,z,.06,.06,d,'3a383b');
   for(let i=1;i<=2;i++)box(x+s*w/2,0,z-d/2+i*d/3,.07,1.3,.07,'3a383b');
 }
 ground(x,z,w,d,'2c3a2b',.02);
 for(let i=0;i<Math.floor(w/1.7);i++)for(const row of [-1,1]){
   const tx=x-w/2+1+i*1.7,tz=z+row*d*.22;
   box(tx,0,tz,.7,.9+((i*7+row*3)%4)*.14,.22,(i+row)%3?'777479':'615e64');
 }
 const tx=x+w*.32;
 box(tx,0,z,.28,3.4,.28,'2a2420');box(tx+.5,2.6,z,1.1,.12,.12,'2a2420');box(tx-.4,3,z,.9,.1,.1,'2a2420');box(tx,3.3,z+.3,.1,.1,.8,'2a2420');
 hitbox(x,z,w+.12,d+.12,1.3);
}
function shed(x,z,w,d){
 box(x,0,z,w,2.8,d,'4a3d33');box(x,2.8,z,w+.5,.22,d+.5,'2c2724');
 for(let i=0;i<Math.floor(w/1.2);i++)box(x-w/2+.6+i*1.2,0,z-d/2-.03,.08,2.8,.06,'3b3029');
 hitbox(x,z,w+.5,d+.5,3);
}
// Beco dos Fundos: corredor atrás das lojas da praça (z -39 a -33), entre a Escola e o Posto.
// O portão fica no meio (details.js); cada metade pertence à área do lado dela.
function backAlley(){
 ground(0,-36.05,25.2,5.9,'2b2e33',.004);
 for(let x=-11.4;x<=11.4;x+=3.8)ground(x,-36.05,1.4,.12,'6b6a5e',.012);
 for(const x of [-8.4,0,8.2]){
   box(x-1.6,0,-33.15,1.1,2.2,.1,'2b2420');box(x-1.6,2.2,-33.4,1.5,.12,.6,'2f2c2a');
   addLight(x-1.6,2.1,-33.9,'ffc777',3.4,.45);
 }
 const dumpster=(x,z,col)=>{
   box(x,.12,z,2.2,1.15,1.15,col);box(x,1.27,z,2.3,.1,1.25,'25292c');
   for(const s of [-1,1])box(x+s*.8,0,z,.14,.14,1.05,'17191d');
   hitbox(x,z,2.3,1.25,1.4);
 };
 dumpster(-10.1,-33.85,'2f4a3a');dumpster(4.6,-33.85,'4a3a2f');
 for(const [x,z,h] of [[10.6,-38.3,.9],[9.7,-38.4,.7],[-3.9,-38.4,.8]]){box(x,0,z,.85,h,.85,'6b5434');box(x,h,z,.88,.05,.88,'4f3e26');hitbox(x,z,.85,.85,h)}
 lamp(-6.5,-38.75,4.6,-1);lamp(6.5,-38.75,4.6,1);
 manhole(-6.8,-36.4,'sw');manhole(7.4,-36.4,'se');
}
