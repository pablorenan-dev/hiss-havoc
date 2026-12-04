'use strict';
// Versão do jogo (versionamento semântico). Mudou algo? Atualiza aqui e no CHANGELOG.md.
const GAME_VERSION='1.9.3';
const $=id=>document.getElementById(id), canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false}),TAU=2*Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
let cam={x:0,y:2.25,z:-15,yaw:.035,pitch:-.035},width,height,focal,pixels,depth,weaponDepth,img,cy,sy,cp,sp;
let layer=[],map=[],blockers=[],shops=[],labels=[];
const districts=[],walkways=[];
const obstacleBuckets=new Map(),mapBlockers=blockers;
const obstacleBucketSize=4,obstaclePadding=1.65;
const mapWest=-46,mapEast=46,mapSouth=-40,mapNorth=102;
const obstacleKey=(column,row)=>column+128*row;
function tint(hex,k=1){let n=parseInt(hex.replace('#',''),16);return (255<<24)|(clamp((n&255)*k,0,255)<<16)|(clamp((n>>8&255)*k,0,255)<<8)|clamp((n>>16&255)*k,0,255)}
function face(v,col,k,precise=false){layer.push({v,col:tint(col,k),precise})}
function box(x,y,z,w,h,d,col){let a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;
face([[a,t,l],[b,t,l],[b,t,r],[a,t,r]],col,1.12);face([[a,y,l],[b,y,l],[b,t,l],[a,t,l]],col,1);face([[a,y,r],[b,y,r],[b,t,r],[a,t,r]],col,.82);face([[a,y,l],[a,y,r],[a,t,r],[a,t,l]],col,.82);face([[b,y,l],[b,y,r],[b,t,r],[b,t,l]],col,.9);if(layer!==map||y>.02)face([[a,y,l],[b,y,l],[b,y,r],[a,y,r]],col,.7)}
function blob(x,y,z,rx,ry,rz,col,n=10,m=5){let rings=[];for(let j=0;j<=m;j++){let lat=(j/m-.5)*Math.PI;let ring=[];for(let i=0;i<n;i++){let a=TAU*i/n;ring.push([x+rx*Math.cos(lat)*Math.cos(a),y+ry*Math.sin(lat),z+rz*Math.cos(lat)*Math.sin(a)])}rings.push(ring)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){let k=(i+1)%n,a=TAU*(i+.5)/n,lat=((j+.5)/m-.5)*Math.PI;face([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],col,.91+.22*Math.sin(lat)-.1*Math.sin(a)*Math.cos(lat)-.09*Math.cos(a)*Math.cos(lat))}}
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
function coords(v){let dx=v[0]-cam.x,dy=v[1]-cam.y,dz=v[2]-cam.z,zz=dx*sy+dz*cy;return [dx*cy-dz*sy,dy*cp-zz*sp,zz*cp+dy*sp]}
function screen(v,precise=false){
 const x=v[0]*focal/v[2],y=-v[1]*focal/v[2],cos=Math.cos(cameraRoll),sin=Math.sin(cameraRoll);
 const px=width*.5+x*cos-y*sin,py=height*.5+x*sin+y*cos;
 return precise?[px,py,1/v[2]]:[Math.round(px*2)/2,Math.round(py*2)/2,1/v[2]];
}
function triangle(a,b,c,color){let minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),maxX=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0]))),minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),maxY=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])));if(minX>maxX||minY>maxY)return;
let ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],yy=c[1],det=(by-yy)*(ax-cx)+(cx-bx)*(ay-yy);if(Math.abs(det)<.00001)return;
let uX=(by-yy)/det,uY=(cx-bx)/det,vX=(yy-ay)/det,vY=(ax-cx)/det;
for(let y=minY;y<=maxY;y++){let u=uX*(minX-cx)+uY*(y-yy),v=vX*(minX-cx)+vY*(y-yy),idx=y*width+minX;for(let x=minX;x<=maxX;x++,idx++,u+=uX,v+=vX){if(u<-.00001||v<-.00001||u+v>1.00001)continue;let z=c[2]+u*(a[2]-c[2])+v*(b[2]-c[2]);if(z>=depth[idx]){depth[idx]=z;pixels[idx]=color}}}}
function drawFace(f){let vs=f.v.map(coords);if(vs.every(p=>p[2]<.12))return;if(vs.some(p=>p[2]<.12)){let out=[];for(let i=0;i<vs.length;i++){let a=vs[i],b=vs[(i+1)%vs.length];if(a[2]>=.12)out.push(a);if((a[2]>=.12)!==(b[2]>=.12)){let t=(.12-a[2])/(b[2]-a[2]);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.12])}}vs=out}
let ps=vs.map(v=>screen(v,f.precise));for(let i=2;i<ps.length;i++)triangle(ps[0],ps[i-1],ps[i],f.col)}
function sky(){
 for(let y=0;y<height;y++){
   const t=clamp(y/height+cam.pitch*.9,0,1);
   const r=bloodMoon?26+t*52:7+t*21;
   const g=bloodMoon?9+t*12:9+t*23;
   const b=bloodMoon?22+t*16:20+t*30;
   pixels.fill((255<<24)|(b<<16)|(g<<8)|r,y*width,(y+1)*width);
 }
 depth.fill(0);
}
function drawBloodMoon(){
 const centerX=cam.x+28,centerY=cam.y+30,z=cam.z+97;
 const halo=(x,y,radius,depth,color,n)=>face(Array.from({length:n},(_,i)=>{
   const angle=i*TAU/n;
   return [x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,depth];
 }),color,1);
 layer=[];
 if(bloodMoon){
   halo(centerX,centerY,12.7,z+1,'80373f',28);
   halo(centerX,centerY,11.5,z+.5,'bd4d45',28);
   halo(centerX,centerY,10.4,z,'fa7753',28);
   halo(centerX-3.7,centerY+2.8,2.3,z-.2,'da614a',9);
   halo(centerX+3.6,centerY-3.7,3.0,z-.2,'e66a4b',10);
   halo(centerX+.5,centerY+5.7,1.25,z-.2,'e26549',8);
 }else{
   halo(centerX,centerY,9.6,z+1,'2a3350',28);
   halo(centerX,centerY,7.2,z,'d9e2ee',24);
   halo(centerX-2.2,centerY+1.6,1.6,z-.2,'b7c2d2',9);
   halo(centerX+2.4,centerY-2,2.1,z-.2,'bcc6d6',10);
   for(let i=0;i<70;i++){
     const yaw=i*2.399,rise=.12+((i*37)%50)/50*.9,far=140,size=.32+(i%3)*.14;
     const x=cam.x+Math.sin(yaw)*Math.cos(rise)*far,y=cam.y+Math.sin(rise)*far,zz=cam.z+Math.cos(yaw)*Math.cos(rise)*far;
     face([[x-size,y-size,zz],[x+size,y-size,zz],[x+size,y+size,zz],[x-size,y+size,zz]],i%5?'aab3c8':'e7ecf5',1);
     face([[x,y-size,zz-size],[x,y-size,zz+size],[x,y+size,zz+size],[x,y+size,zz-size]],i%5?'aab3c8':'e7ecf5',1);
   }
 }
 for(const part of layer)drawFace(part);
}
const lightOriginX=-50,lightOriginZ=-44,lightCols=200,lightRows=(mapNorth-lightOriginZ+4)*2,fogTable=new Float32Array(1024);
let lightMap=null,fogDensity=0,flashlight=true;
function toggleFlashlight(){flashlight=!flashlight;sound(flashlight?1250:900,.04,'square');tell(flashlight?'Lanterna ligada':'Lanterna desligada',.8)}
// Static lights are baked once into a half-metre grid over the ground.
function bakeLights(){
 const grid=new Float32Array(lightCols*lightRows*3);
 for(const light of lights){
   const lift=(light.y*.75)**2;
   if(lift>=light.r2)continue;
   const reach=Math.sqrt(light.r2-lift);
   const c0=Math.max(0,Math.floor((light.x-reach-lightOriginX)*2)),c1=Math.min(lightCols-1,Math.ceil((light.x+reach-lightOriginX)*2));
   const r0=Math.max(0,Math.floor((light.z-reach-lightOriginZ)*2)),r1=Math.min(lightRows-1,Math.ceil((light.z+reach-lightOriginZ)*2));
   for(let row=r0;row<=r1;row++)for(let col=c0;col<=c1;col++){
     const dx=lightOriginX+col*.5+.25-light.x,dz=lightOriginZ+row*.5+.25-light.z,q=dx*dx+dz*dz+lift;
     if(q>=light.r2)continue;
     const t=1-q*light.inv,s=t*t,k=(row*lightCols+col)*3;
     grid[k]+=light.r*s;grid[k+1]+=light.g*s;grid[k+2]+=light.b*s;
   }
 }
 return grid;
}
// Night: ambient darkness, street lamps and machine glow, a short light around the player, then distance fog.
function nightPass(){
 lightMap??=bakeLights();
 const active=[];
 const muzzle=kick-.45;
 if(muzzle>0){
   const glow=weapon===5?'7dffbe':'ffc27a',n=parseInt(glow,16),k=muzzle*2.4;
   active.push({x:cam.x+Math.sin(cam.yaw)*1.4,y:cam.y,z:cam.z+Math.cos(cam.yaw)*1.4,r2:64,inv:1/64,r:(n>>16&255)/255*k,g:(n>>8&255)/255*k,b:(n&255)/255*k});
 }
 for(const e of mobs){
   if(e.type!==redId||spawnProgress(e)<1)continue;
   const k=e.rage?.95+.25*Math.sin(clock*16):.42;
   active.push({x:e.x,y:(e.y??0)+.7,z:e.z,r2:9,inv:1/9,r:1*k,g:.32*k,b:.12*k});
 }
 for(let i=embers.length-1,n=0;i>=0&&n<10;i--){
   const ember=embers[i],fade=1-ember.t/ember.life;if(fade<.25)continue;n++;
   const k=fade*(.75+.25*Math.sin(clock*11+ember.spin));
   active.push({x:ember.x,y:floorHeight(ember.x,ember.z)+.3,z:ember.z,r2:2.6,inv:1/2.6,r:.95*k,g:.4*k,b:.08*k});
 }
 for(const f of fx){
   if(f.r<1||f.ring)continue;
   const n=parseInt(f.color,16),k=f.t/f.life*1.6,radius=f.r*2.8;
   active.push({x:f.x,y:f.y,z:f.z,r2:radius*radius,inv:1/(radius*radius),r:(n>>16&255)/255*k,g:(n>>8&255)/255*k,b:(n&255)/255*k});
 }
 castleLights(active);goreLights(active);
 const roll=Math.cos(cameraRoll),tilt=Math.sin(cameraRoll),inv=1/focal,hw=width*.5,hh=height*.5,dim=castleDim();
 const ambR=(bloodMoon?.50:.30)*dim,ambG=(bloodMoon?.30:.33)*dim,ambB=(bloodMoon?.32:.44)*dim;
 const fogR=bloodMoon?62:27,fogG=bloodMoon?18:31,fogB=bloodMoon?26:49,density=bloodMoon?.034:.04;
 const count=active.length;
 if(fogDensity!==density){fogDensity=density;for(let i=0;i<1024;i++)fogTable[i]=1-Math.exp(-i/6*density)}
 for(let y=0;y<height;y++){
   const sy0=y-hh;
   let lastD=-1,lr=0,lg=0,lb=0,keep=1,fr=0,fg=0,fb=0;
   for(let x=0,i=y*width;x<width;x++,i++){
     const d=depth[i];
     if(d<=0){lastD=-1;continue}
     if(x&1&&Math.abs(d-lastD)<d*.04){
       const p=pixels[i];
       pixels[i]=(255<<24)|(Math.min(255,(p>>16&255)*lb+fb)<<16)|(Math.min(255,(p>>8&255)*lg+fg)<<8)|Math.min(255,(p&255)*lr+fr);
       continue;
     }
     lastD=d;
     const z=1/d,sx=x-hw,X=(sx*roll+sy0*tilt)*z*inv,Y=(sy0*roll-sx*tilt)*z*inv;
     const up=-Y*cp+z*sp,forward=z*cp+Y*sp;
     const wx=cam.x+X*cy+forward*sy,wz=cam.z+forward*cy-X*sy,wy=cam.y+up;
     const dist=Math.sqrt(X*X+Y*Y+z*z);
     let near=1-dist/12.5;near=near>0?near*near*(flashlight?.38:.7):0;
     if(flashlight){
       const aim=(z+Y*.09)/dist;
       if(aim>.9){const cone=aim>.975?1:(aim-.9)/.075,beam=cone*cone*1.5/(1+dist*dist*.0042);near+=beam}
     }
     lr=ambR+near;lg=ambG+near;lb=ambB+near*.95;
     const col=((wx-lightOriginX)*2)|0,row=((wz-lightOriginZ)*2)|0;
     if(col>=0&&col<lightCols&&row>=0&&row<lightRows){
       const k=(row*lightCols+col)*3,fade=wy<4.5?1:wy>8.5?0:(8.5-wy)*.25;
       lr+=lightMap[k]*fade;lg+=lightMap[k+1]*fade;lb+=lightMap[k+2]*fade;
     }
     for(let j=0;j<count;j++){
       const l=active[j],dx=wx-l.x,dy=(wy-l.y)*.75,dz=wz-l.z,q=dx*dx+dy*dy+dz*dz;
       if(q<l.r2){const t=1-q*l.inv,s=t*t;lr+=l.r*s;lg+=l.g*s;lb+=l.b*s}
     }
     const p=pixels[i],fog=fogTable[Math.min(1023,dist*6|0)];
     keep=1-fog;lr*=keep;lg*=keep;lb*=keep;fr=fogR*fog;fg=fogG*fog;fb=fogB*fog;
     pixels[i]=(255<<24)|(Math.min(255,(p>>16&255)*lb+fb)<<16)|(Math.min(255,(p>>8&255)*lg+fg)<<8)|Math.min(255,(p&255)*lr+fr);
   }
 }
}
function resize(){let r=canvas.getBoundingClientRect();let ratio=Math.min(1,480/r.width,300/r.height);width=canvas.width=Math.max(2,Math.round(r.width*ratio));height=canvas.height=Math.max(2,Math.round(r.height*ratio));focal=height*.83;img=ctx.createImageData(width,height);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(width*height);weaponDepth=new Float32Array(width*height)}
function ground(x,z,w,d,c,y=0,precise=false){face([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],c,1,precise)}
function tree(x,z,s){
 hitbox(x,z,.46*s,.46*s,2.4*s);
 box(x,0,z,.36*s,2.3*s,.36*s,'4a3a2e');blob(x,2.9*s,z,1.35*s,1.55*s,1.2*s,'3f6e4c',7,4);blob(x-.57*s,2.72*s,z-.23*s,.8*s,1*s,.8*s,'9ac989',7,4)}
function house(x,z,w,h,col,roof){let d=4.9;hitbox(x,z,w+.45,d+.45,h+2.45);box(x,.16,z,w,h,d,col);const f=z-d/2-.13;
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
function car(x,z,along,col){
 const w=along?4.3:1.95,d=along?1.95:4.3;
 box(x,.34,z,w,.8,d,col);
 box(x,1.14,z,along?2.3:1.72,.6,along?1.72:2.3,'232a33');
 box(x,1.72,z,along?2.2:1.62,.08,along?1.62:2.2,col);
 for(const a of [-1,1])for(const b of [-1,1]){
   const wx=x+(along?a*1.35:b*.88),wz=z+(along?b*.88:a*1.35);
   box(wx,0,wz,along?.66:.26,.66,along?.26:.66,'17191d');
 }
 for(const s of [-1,1])box(x+(along?-w/2:s*.6),.72,z+(along?s*.6:-d/2),along?.06:.34,.18,along?.34:.06,'f7e6b0');
 hitbox(x,z,w,d,1.85);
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
function storefront(x,z,w,h,col,awning){
 box(x,0,z-7,w,h,14,col);box(x,h,z-7,w+.3,.3,14.3,'2c2a2a');
 facingNorth(z,()=>{
   box(x,0,z-.04,w*.78,.3,.1,'2b2725');
   box(x-w*.18,.3,z-.06,w*.4,1.9,.1,'f0c56f');
   box(x+w*.27,.3,z-.06,1.1,2.2,.1,'2b2420');
   for(let i=0;i<5;i++)face([[x-w/2+i*w/5,2.9,z-.1],[x-w/2+(i+1)*w/5,2.9,z-.1],[x-w/2+(i+1)*w/5,2.45,z-1.15],[x-w/2+i*w/5,2.45,z-1.15]],i%2?awning:'d8cfbf',1);
   for(const s of [-1,1])box(x+s*w*.25,h-1.9,z-.06,1.4,1.1,.1,s<0?'e8b866':'3b4552');
 });
 addLight(x-w*.18,2.2,z+1.2,'ffc777',5,.65);
 hitbox(x,z-7,w,14,h+.3);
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
function city(){layer=map;
 // Ground and outer boundary
 for(const s of [-1,1]){ground(0,s*82,240,84,'1f2a22',-.08);ground(s*90,0,88,80,'1f2a22',-.08)}
 wall(0,-39.4,91.6,.8,3.2,'3f4147','56585e');
 for(const s of [-1,1])wall(s*45.4,0,.8,79.6,3.2,'3f4147','56585e');
 for(let i=0;i<28;i++){
   const t=i/28*TAU,ox=Math.sin(t)*55,oz=Math.cos(t)*48;
   const x=clamp(ox,-49,49)+Math.sin(i*7)*1.4,z=(oz>0&&Math.abs(ox)<48?mapNorth+5:clamp(oz,-43,43))+Math.cos(i*5)*1.4;
   box(x,0,z,.5,2.6,.5,'231c18');blob(x,4.2,z,2.6,2.8,2.4,i%2?'1b2c20':'213426',6,3);
 }
 for(let side=0;side<4;side++){
   const a=side*Math.PI/2,outer=side===0?mapNorth+16:side%2?58:52;
   for(let i=-7;i<=7;i++){
     const along=i*7.5,away=outer+Math.cos(i*9)*2.4,x=along*Math.cos(a)+away*Math.sin(a),z=away*Math.cos(a)-along*Math.sin(a);
     const h=7+Math.abs(Math.sin(i*23+side))*9;
     box(x,0,z,5,h,5,['2b2f38','30343c','272b33'][Math.abs(i+side)%3]);
     if((i+side)%3===0)box(x,h*.6,z,1,1,5.05,'6b5a3a');
   }
 }

 // Praça inicial: x -12..12, z -25..-8
 ground(0,-16.6,24.6,17.2,'4c4944',.004);
 for(let x=-11;x<=11;x+=2)ground(x,-16.6,.06,17,'3f3c38',.012);
 for(let z=-24;z<=-9;z+=2)ground(0,z,24.4,.06,'3f3c38',.012);
 for(const s of [-1,1]){
   brickWall(s*12.3,-22.25,.6,5.5);
   brickWall(s*12.3,-10.75,.6,5.5);
 }
 storefront(-8.4,-25.1,8.4,5.6,'5b4440','7a2f35');
 storefront(0,-25.1,8,6.6,'3f4a4f','2f5b6b');
 storefront(8.2,-25.1,8.4,5.2,'4d4537','6b5a2a');
 planter(-10,-8.6,4.2,1.2);planter(0,-8.6,5,1.2);planter(10,-8.6,4.2,1.2);
 fountain(0,-19.6);
 facingNorth(-24.6,()=>shop(-6,-24.6,0,'c26873','VITALIDADE • '+offers[0].cost));
 facingNorth(-24.6,()=>shop(6,-24.6,1,'79c491','SPEEDRELOAD • '+offers[1].cost));
 shop(0,-9.72,2,'a381cb','CAIXA • '+offers[2].cost);
 shop(-10,-9.66,antiCreeperId,'98dbad','ANTI-CREEPER • '+offers[8].cost);
 lamp(-12.3,-14,5,-1);lamp(12.3,-20,5,1);lamp(12.3,-13,5,1);lamp(-12.3,-21,5,-1);
 manhole(-10.4,-23.4,'start');manhole(10.4,-23.4,'start');

 // Quarteirão em anel: rua de 8 a 9 m em volta das casas, com um beco estreito no meio
 ground(0,-4,45.2,8.6,'30343b',.004);ground(0,19.2,45.2,8.2,'30343b',.004);
 ground(-17.8,7.5,9.6,31.6,'30343b',.005);ground(17.8,7.5,9.6,31.6,'30343b',.005);
 for(let x=-19;x<=19;x+=3.4){ground(x,-4,1.5,.12,'b3a57a',.02);ground(x,19.2,1.5,.12,'b3a57a',.02)}
 for(let z=-1;z<=16;z+=3.4){ground(-17.8,z,.12,1.5,'b3a57a',.02);ground(17.8,z,.12,1.5,'b3a57a',.02)}
 ground(0,7.5,28.4,17.4,'4a4842',.008);
 ground(0,7.5,26,15,'22301f',.012);
 ground(0,7.5,3.7,15,'44413c',.016);
 for(const s of [-1,1]){
   brickWall(s*22.9,7.6,.6,32);
 }
 brickWall(-12.95,23.3,19.9,.6);brickWall(12.95,23.3,19.9,.6);
 brickWall(-17.45,-8.3,10.3,.6);brickWall(17.45,-8.3,10.3,.6);
 for(const s of [-1,1]){
   wall(s*7.4,.3,11.1,.4,1,'5a3a35','6e6a66');
   wall(s*7.4,14.7,11.1,.4,1,'5a3a35','6e6a66');
   wall(s*12.75,7.5,.4,14.8,1,'5a3a35','6e6a66');
   wall(s*2.1,7.5,.4,14,2.6,'4a3a34','5e5853');
   for(let i=0;i<6;i++){box(s*(2.4+i*1.9),1,.3,.06,.9,.06,'2a2b2e');box(s*(2.4+i*1.12),1,14.7,.06,.9,.06,'2a2b2e')}
   box(s*7.4,1.82,.3,11,.06,.06,'2a2b2e');box(s*7.4,1.82,14.7,11,.06,.06,'2a2b2e');
 }
 house(-7.6,3.7,7.4,4.1,'8a6e58','6a3a37');house(7.6,3.7,7.4,4.5,'5d7468','3a5354');
 facingNorth(11.3,()=>{house(-7.6,11.3,7.4,4.4,'7a5f63','4a3a4d');house(7.6,11.3,7.4,4,'84655a','6b3c3a')});
 for(const [x,z,s] of [[-11.3,7.5,1],[-4.4,7.4,1.1],[4.6,7.6,1],[11.2,7.5,1.15]])tree(x,z,s);
 addLight(0,2.6,7.5,'ffb870',4.5,.8);
 car(-21.2,13,false,'4b5d6e');car(21.2,1,false,'6e4b4b');car(15.8,-7.25,true,'5e5a3e');
 lamp(-22.9,-4,5,-1);lamp(-22.9,8,5,-1);lamp(-22.9,19,5,-1);
 lamp(22.9,-4,5,1);lamp(22.9,8,5,1);lamp(22.9,19,5,1);
 lamp(-9,23.3,5,1);lamp(9,23.3,5,-1);
 for(const [x,z] of [[-20.4,21.3],[20.4,21.3],[-20.4,-6.2],[20.4,-6.2],[-20.6,6],[20.6,6]])manhole(x,z,'start');
}
const offers=[
 {name:'Vitalidade',cost:2000,desc:'Aumenta a vida máxima de 100 para 160 e enche a barra.'},
 {name:'Speedreload',cost:1500,desc:'Reduz o tempo de recarga em 45%.'},
 {name:'Caixa surpresa',cost:950,desc:'Sorteia uma arma diferente da equipada. Ela sai da caixa e tu tens alguns segundos pra pegar com E.'},
 null,
 {name:'Double Bullets',cost:2000,desc:'Cada tiro dispara o dobro de projéteis com uma bala do carregador.'},
 {name:'Bull Potion',cost:2500,desc:'Libera o terceiro slot para uma arma da caixa.'},
 {name:'Revive',cost:1500,desc:'Ao cair, volta com 65% da vida e 3 segundos de proteção. Consome a bebida.'},
 {name:'Stamina+',cost:1200,desc:'Aumenta a stamina máxima de 100 para 155 e enche a barra.'},
 {name:'Anti-Creeper',cost:1500,desc:'Três cargas de spray. Elimina automaticamente Creepers que armarem uma explosão atrás de ti.'},
 {name:'Colete balístico',cost:2000,desc:'Reduz em 25% o dano das cobras pelo resto da partida.'},
 {name:'Granadas de pulso',cost:1500,desc:'Mais dano em área, desacelera as cobras e aumenta a capacidade para cinco.'}
];
let boxDraw=null,boostLanding=false,chestSite=null;
const specials=['Queima por dois segundos','Ralentiza a cobra atingida','Onda de choque empurra cobras próximas','Perfura uma segunda cobra','Perfura até cinco cobras e marca as sobreviventes','Explosão de plasma ampliada','Atravessa até três cobras e restaura 8 de vida em eliminações','Chumbo pesado desacelera os alvos','Estabiliza o recuo em 35%','Campo elétrico maior, com um pulso a mais','Chama azul com mais alcance e queimadura mais longa','Serras maiores que ricocheteiam cinco vezes'];
let reserve=36,packed=false,insta=0,drops=[],kills=0;
// Power-ups das cobras: timers globais e o último tipo sorteado.
let doublePoints=0,freezeTime=0,nukeFlash=0,lastDropKind='';
const slotLimit=()=>perks.has(5)?3:2;
const maxStamina=()=>perks.has(7)?155:100;
const antiCreeperId=8,vestId=9,grenadeId=10;
const grenadeLimit=()=>perks.has(grenadeId)?5:4;
const bloodMoonRound=12;
let bloodMoon=false;
// Difficulty curve. Health grows by a flat amount per wave and, after wave 8, by 8% compounding per wave.
const redId=5,redRage=.55,redWaveEvery=8;
let redWave=false,embers=[],roundDrops=0,dryKills=0;
const isRedWave=r=>r>=redWaveEvery&&r%redWaveEvery===0&&r!==bloodMoonRound;
// Até a Naja (onda 10) a curva é a mesma de antes. Depois dela tudo cresce bem mais devagar:
// vida composta 5% por onda (era 8%), velocidade sobe pouco e para em 1,78x (abaixo da corrida),
// e o dano recebido para de subir na onda 20.
const lateRound=10;
const healthScale=r=>(r<=lateRound?Math.pow(1.08,Math.max(0,r-8)):1.08**2*1.05**(r-lateRound))*(r>20?1.035**(r-20):1);
const snakeHealth=(type,r)=>type===4?breeds[4].hp+(r-1)*.35:(breeds[type].hp+(r-1)*.75)*healthScale(r);
const snakePace=r=>(r<=lateRound?1+(r-1)*.07:1.63+Math.min(r-lateRound,12)*.0125)*(r>20?1+Math.min(.32,(r-20)*.018):1);
const woundScale=r=>1+Math.max(0,Math.min(r,20)-5)*.03+Math.max(0,r-20)*.018;
// Armas "de bala" ganham 5% de dano por onda depois da Naja, pra não ficarem pra trás.
// Boomstick, Raygun e Bafo de Dragão ficam de fora (já escalam com mata-na-hora, explosão e queimadura).
const gunScale=(w,r=round)=>w===2||w===5||w===flameId?1:1+Math.max(0,r-lateRound)*.05;
// Quantas cobras vivas ao mesmo tempo, quantas na onda e o intervalo entre cada uma.
const aliveCap=r=>r<=lateRound?Math.min(24,13+r):Math.min(26,16+Math.floor((r-lateRound-1)/3)+Math.floor(Math.max(0,r-20)/3));
const waveSize=r=>r<=lateRound?Math.round(6+r*3.6+r*r*.08):52+(r-lateRound)*3+Math.max(0,r-20);
const spawnGap=r=>r<=lateRound?Math.max(.26,.96-r*.06):Math.max(.28,.6-(r-lateRound-1)*.015-Math.max(0,r-20)*.008);
// Respiro entre ondas: 3 s no começo, 10 s depois da Naja e 40 s de trégua depois de matar um chefe.
const breather=r=>bossRound(r)?40:r>=lateRound?10:3;
const packCost=4500,pulseRefillCost=600;
const sniperId=4,lmgId=8,crossbowId=9;
const verticalLimit=Math.PI/2;
let regenDelay=0,weaponSwap=null,reloadTotal=0;
const spawnDuration=.68,creeperFuse=1.55,creeperBlastRadius=3.5;
let antiCreeperCharges=0,knifeTime=0;
let perks=new Set(),slots=[{weapon:0,ammo:12},null],active=0,maxHP=100,damageFlash=0,hitFlash=0;
const breeds=[{name:'Jiboia',body:'96d867',belly:'f6ddb0',hp:2,speed:2.70,size:1.17},{name:'Cuspidora',body:'69c0f0',belly:'f7e7b7',hp:1,speed:3.50,size:.88},{name:'Couraçada',body:'b891d1',belly:'f3cadb',hp:9,speed:2.05,size:1.43},{name:'Saltante',body:'f5ce52',belly:'fff0a1',hp:3,speed:3.1,size:1.04},{name:'Creeper',body:'385b36',belly:'4a5635',hp:3,speed:8,size:.68},{name:'Vermelha',body:'b3222a',belly:'ffb067',hp:6,speed:2.85,size:1.12}];
// Upward camera kick in radians, indexed by equipped weapon.
const recoilByWeapon=[.055,.038,.36,.088,.16,.047,.13,.20,.11,.033,.012,.12];
let recoilX=0,recoilZ=0,sprayIndex=0,lastShot=-Infinity,lastShotWeapon=-1;
const sprayDrift=[.16,.24,.30,.18,-.24,-.34,-.24,-.12,.30,.35,.23,.12];
const barrelLengths=[.20,.485,.96,.74,1.06,.36,.64,.82,.84,.59,.62,.42];
let smoke=[],blood=[],projectiles=[],electricFields=[],shotNoise=null;
const bloodSettingKey='hiss-havoc:blood';
let bloodEnabled=false;
bloodEnabled=true;try{bloodEnabled=localStorage.getItem(bloodSettingKey)!=='off'}catch{}
function updateBloodSetting(){
 $('blood-effect').setAttribute('aria-pressed',String(bloodEnabled));
 $('blood-effect-state').textContent=bloodEnabled?'Ligado':'Desligado';
}
function toggleBlood(){
 bloodEnabled=!bloodEnabled;
 if(!bloodEnabled)blood=[];
 try{localStorage.setItem(bloodSettingKey,bloodEnabled?'on':'off')}catch{}
 updateBloodSetting();
}
function applyRecoil(){
 const shotPitch=cam.pitch;
 if(clock-lastShot>.45) sprayIndex=0;
 lastShot=clock;lastShotWeapon=weapon;
 const strength=recoilByWeapon[weapon]*(aimed?.86:1)*(weapon===lmgId&&packed?.65:1)*(crouchBlend>.5?crouchRecoil:1);
 cam.pitch=clamp(cam.pitch+strength,-verticalLimit,verticalLimit);
 cam.yaw+=strength*sprayDrift[sprayIndex++%sprayDrift.length];
 if(weapon===2){
   const force=packed?37:12;
   recoilX=-Math.sin(cam.yaw)*force;recoilZ=-Math.cos(cam.yaw)*force;
   if(packed&&!onGround&&jumpHeight>floorHeight(cam.x,cam.z)+.06&&shotPitch<-.52){jumpSpeed=Math.max(jumpSpeed,13.6);boostLanding=true}
 }
 if(weapon!==crossbowId&&weapon!==flameId)emitSmoke();
 const [pp,pr,pf]=shotPunch[weapon];addPunch(pp*(aimed?.7:1),pr*(sprayIndex%2?1:-1),pf);
}
function recoverRecoil(dt){

 const decay=Math.exp(-8*dt), travel=(1-decay)/8;
 move(cam,recoilX*travel,recoilZ*travel,.32);
 recoilX*=decay;recoilZ*=decay;
}
const guns=[{name:'Pistola',cap:12,damage:1,delay:.23,load:1.12,color:'b78cce'},{name:'Submetralhadora',cap:24,damage:2,delay:.13,load:1.35,color:'78c9a7'},{name:'Boomstick',cap:4,damage:2,delay:.63,load:1.55,color:'ed939b',reserve:36},{name:'Carabina',cap:18,damage:4,delay:.19,load:1.26,color:'a587eb'},
{name:'Sniper',cap:5,damage:8,delay:.92,load:1.8,color:'7cb9c5'},
{name:'Raygun',cap:10,damage:3,delay:.40,load:1.68,color:'65fdb1'},
{name:'Revólver',cap:6,damage:5,delay:.38,load:1.45,color:'e4ab6d'},
{name:'Pump Shotgun',cap:6,damage:1.24,delay:.66,load:1.8,color:'bf9973',range:21,pellets:5,spread:.029},
{name:'Metralhadora leve',cap:48,damage:2.8,delay:.135,load:2.85,color:'7f9973'},
{name:'Besta',cap:1,damage:7,delay:.52,load:.85,color:'d19063',projectile:'bolt',reservePerLoad:8},
{name:'Bafo de Dragão',cap:50,damage:.8,delay:.075,load:2.25,color:'f08a3c',flame:true,range:8},
{name:'Ceifadora',cap:4,damage:8,delay:.62,load:2.1,color:'c9d3d8',projectile:'saw',reserve:32}];
const flameId=10,sawId=11;
function magazineCapacity(){
 const base=guns[weapon].cap;
 return packed?Math.ceil(base*1.5):base;
}
let mode='intro',round=1,points=500,hp=100,stamina=100,weapon=0,ammo=12,grenades=2,clock=0,walk=0,step=0,inv=0,kick=0,cool=0,reloading=0,pumpLoad=null,announcement=0,interlude=0,held=false,muted=false,audio,near=null,keys={},stick={x:0,z:0},runTouch=false,drag=null,touchFire=false,spawnLeft=0,spawnDelay=0;
let aimed=false,zoom=0,venom=[];
let mobs=[],bombs=[],fx=[];function sound(f,d,w='sine'){if(muted)return;try{audio??=new AudioContext();let o=audio.createOscillator(),g=audio.createGain();o.type=w;o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(f*.45,audio.currentTime+d);g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
function tell(s,t=1.6){$('notice').textContent=s;announcement=t}
// Modo demo: vida infinita e todo acerto mata (inclusive chefe e vampiras). Fica salvo no navegador.
const DEMO_CASH=999999;let demoMode=false;try{demoMode=localStorage.getItem('hissDemo')==='on'}catch{}
function updateLifeHud(){
 const shown=Math.ceil(hp);
 $('lifeFill').style.width=(hp/maxHP*100)+'%';
 $('lifeText').textContent=demoMode?'∞':shown;
 if(!$('lifeIcon').firstChild)$('lifeIcon').innerHTML=hudIcon('heart');
 // A barra cresce com a Vitalidade e pisca em vermelho com pouca vida.
 $('arena').style.setProperty('--hp-max',maxHP/100);
 $('arena').classList.toggle('low-hp',hp>0&&hp<=maxHP*.3);
}
function recoverHealth(dt){
 // Demo: pontos infinitos. Toda compra é paga e o saldo volta ao máximo no frame seguinte.
 if(demoMode&&points<DEMO_CASH){points=DEMO_CASH;hud()}
 if(demoMode&&hp<maxHP){hp=maxHP;updateLifeHud();return}
 const elapsed=Math.max(0,dt-regenDelay);
 regenDelay=Math.max(0,regenDelay-dt);
 if(!elapsed||hp>=maxHP)return;
 const before=Math.ceil(hp);
 hp=Math.min(maxHP,hp+6*elapsed);
 if(Math.ceil(hp)!==before)updateLifeHud();
}
function hud(){
 renderPerkHud();
$('wave').textContent=String(round).padStart(2,'0');$('score').textContent=demoMode?'∞':points.toLocaleString('pt-BR');updateLifeHud();for(let i=0;i<3;i++){$('slot'+i).hidden=i>=slotLimit();$('slot'+i).innerHTML='<kbd>'+(i+1)+'</kbd>'+(i===active?guns[weapon].name:slots[i]?guns[slots[i].weapon].name:'Vazio');$('slot'+i).setAttribute('aria-pressed',String(active===i))}$('weapon').textContent=guns[weapon].name.toUpperCase()+(packed?' ★':'');$('ammo').innerHTML=(reloading&&!pumpLoad?'··':ammo)+'<i>/ '+reserve+'</i>';$('ammo').classList.toggle('empty',(!reloading||pumpLoad)&&ammo===0);$('ammo').classList.toggle('low',!reloading&&ammo>0&&ammo<=magazineCapacity()*.25);$('bombs').innerHTML=hudIcon(perks.has(grenadeId)?'pulse':'grenade')+'<b>×'+grenades+'</b>';$('bombs').title=perks.has(grenadeId)?'Granadas de pulso':'Granadas';renderPowerHud()}
function setMode(m){mode=m;document.body.dataset.state=m;aimed=false;zoom=0;document.querySelector('[data-act=aim]').setAttribute('aria-pressed','false');$('headline').innerHTML=m==='paused'?'PAUSA':m==='over'?'FIM DE<br><em>JOGO</em>':'HISS<br><em>HAVOC</em>';$('summary').textContent=m==='over'?'Tu chegou à onda '+round+'.':m==='paused'?'Partida pausada na onda '+round+'.':'Sobrevive às ondas de cobras gigantes pelas ruas da vila.';held=touchFire=runTouch=jumpTouch=false;document.querySelector('[data-act=run]').setAttribute('aria-pressed','false');keys={};stick={x:0,z:0};$('go').hidden=m==='live';$('touch').classList.toggle('live',m==='live');$('arena').classList.toggle('livearena',m==='live');$('go').textContent=m==='over'?'↻  JOGAR DE NOVO':m==='paused'?'▶  CONTINUAR':'▶  JOGAR';if(m!=='live'){stopReloadSound();if(document.pointerLockElement)document.exitPointerLock();$('use').style.display='none'}}
function reset(){stopReloadSound();$('slashes')?.replaceChildren();pumpLoad=null;resetDistricts();weaponSwap=null;reloadTotal=0;dashTime=dashCooldown=dashBlend=dashSpeed=queuedJump=hopGrace=0;onGround=true;regenDelay=0;antiCreeperCharges=0;$('spray-effect').classList.remove('active');$('reviveEffect').classList.remove('active');$('arena').classList.remove('reviving');$('perkIntro').classList.remove('active');drink=null;knifeTime=bootTime=bootFreeze=0;Object.assign(punch,{p:0,vp:0,r:0,vr:0,f:0,vf:0});swayX=swayY=viewFov=0;slideTime=slideCooldown=slideBlend=slideX=slideZ=slideSpeed=0;boxDraw=null;if(chestSite&&boxSiteIndex!==0)moveChest(0);boxRolls=0;boostLanding=false;$('pickup').className='';velocityX=velocityZ=jumpHeight=jumpSpeed=landing=cameraRoll=sprintBlend=turnLean=0;recoilX=recoilZ=sprayIndex=0;lastShot=-Infinity;lastShotWeapon=-1;smoke=[];flames=[];blood=[];projectiles=[];embers=[];roundDrops=dryKills=0;electricFields=[];Object.assign(cam,{x:0,y:1.8,z:-15,yaw:0,pitch:.035});round=1;points=500;reserve=36;packed=false;insta=kills=0;drops=[];doublePoints=freezeTime=nukeFlash=0;lastDropKind='';maxHP=hp=100;damageFlash=hitFlash=0;perks.clear();active=0;slots=[{weapon:0,ammo:12},null];weapon=0;ammo=12;grenades=2;stamina=100;walk=step=inv=cool=reloading=interlude=0;mobs=[];bombs=[];venom=[];fx=[];bossWaves=[];bossPending=0;bossesSlain=0;bossKnock=null;resetCastle();resetGore();resetMoves();beginRound();hud()}
function beginRound(){
 bloodMoon=round===bloodMoonRound;redWave=isRedWave(round)&&!bossRound(round);
 spawnLeft=redWave?Math.round(5+round*.75):waveSize(round)+(bloodMoon?10:0);
 spawnDelay=redWave?1.5:.3;interlude=0;roundDrops=0;nextStragglerCheck=0;
 $('arena').classList.toggle('blood-moon',bloodMoon);
 $('arena').classList.toggle('red-wave',redWave);
 $('moonTag').hidden=!bloodMoon&&!redWave;
 $('moonTag').textContent=redWave?'ONDA VERMELHA':'LUA DE SANGUE';
 if(redWave){
   tell('ONDA VERMELHA · '+String(round).padStart(2,'0'),3.2);
   sound(130,.8,'sawtooth');sound(196,.6,'triangle');
 }else if(bloodMoon){
   tell('LUA DE SANGUE · ONDA 12',3.2);
   sound(97,.72,'triangle');sound(147,.58,'sine');
 }else{
   tell('ONDA '+String(round).padStart(2,'0'),2);
   sound(470,.2);
 }
 bossPending=0;
 if(bossRound(round)){spawnLeft=Math.round(spawnLeft*.4);bossPending=4.5;tell('ONDA '+round+' · O CHÃO ESTÁ TREMENDO…',3.2);sound(55,1.4,'sawtooth')}
 hud();
}
function start(){loadGunSamples();if(mode!=='paused')reset();setMode('live');canvas.focus();if(matchMedia('(pointer:fine)').matches&&canvas.requestPointerLock){try{canvas.requestPointerLock()?.catch(()=>{})}catch{}}}
function pause(){if(!$('help').hidden)return;if(mode==='live')setMode('paused');else if(mode==='paused')start()}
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
function spawn(){
 const roll=Math.random();
 const creepAllowed=round>=4&&mobs.filter(enemy=>enemy.type===4).length<(round<9?1:2);
 const leapChance=bloodMoon?.30:.26,armorChance=bloodMoon?.52:.40;
 const reds=mobs.filter(enemy=>enemy.type===redId).length;
 const redAllowed=round>=7&&reds<(round<14?1:2)&&Math.random()<(round<12?.06:.09);
 const type=redWave?redId:redAllowed?redId:creepAllowed&&roll<.10?4:round>=3&&roll<leapChance?3:round>=3&&roll<armorChance?2:roll>.57&&round>=2?1:0;
 const breed=breeds[type];
 const reach=openZones();
 const pool=[];let total=0;
 for(const point of spawnPoints){
   if(!reach.has(point.zone))continue;
   const range=Math.hypot(point.x-cam.x,point.z-cam.z);
   if(range<13)continue;
   const weight=range<34?1:range<50?.25:.06;
   pool.push({point,weight});total+=weight;
 }
 if(!pool.length)return false;
 for(let attempt=0;attempt<30;attempt++){
   let roll=Math.random()*total,pick=pool[0].point;
   for(const entry of pool){roll-=entry.weight;if(roll<=0){pick=entry.point;break}}
   const x=pick.x+Math.random()*1.4-.7,z=pick.z+Math.random()*1.4-.7;
   if(Math.hypot(x-cam.x,z-cam.z)<12||mobs.some(e=>Math.hypot(x-e.x,z-e.z)<1.6)||
      !canSpawnHere(x,z))continue;
   const kind=pick.coffin&&!redWave&&vampAllowed()?vampId:type,elite=kind===vampId&&round>=6&&Math.random()<.08&&!mobs.some(e=>e.elite);
   const health=Math.round(snakeHealth(kind,round)*(redWave?.8:1)*(elite?3:1)*2)/2;
   mobs.push({x,z,type:kind,hp:health,maxHp:health,elite,
     phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock});
   if(elite)tell('Uma Condessa saiu do caixão…',2);
   if(type===redId)sound(150,.4,'sawtooth');
   return true;
 }
 return false;
}
// Areas the player can reach through opened doors and sectors.
function openZones(){
 const reach=new Set(['start']),links=[];
 for(const door of doors)if(door.open>=1)links.push(door.links);
 for(const district of districts)if(district.open>=1&&district.links)links.push(district.links);
 let grew=true;
 while(grew){
   grew=false;
   for(const [a,b] of links)if(reach.has(a)!==reach.has(b)){reach.add(a);reach.add(b);grew=true}
 }
 for(const district of districts)if(district.open>=1&&district.inner&&reach.has(district.links[0]))reach.add(district.inner);
 return reach;
}
function canSpawnHere(x,z){
 return !blocked(x,z,.75)&&
   !districts.some(d=>d.open<1&&Math.abs(x-d.x)<d.width/2&&Math.abs(z-d.z)<d.depth/2)&&
   !!pathStep({x,z},cam.x,cam.z);
}
let nextStragglerCheck=0;
function recoverStragglers(){
 if(spawnLeft||bossPending||!mobs.length||mobs.some(e=>e.boss)||clock<nextStragglerCheck)return;
 nextStragglerCheck=clock+.75;
 const reach=openZones();
 for(const enemy of mobs){
   if(spawnProgress(enemy)<1||enemy.fuse>0||pathStep(enemy,cam.x,cam.z)){
     delete enemy.unreachableSince;
     continue;
   }
   enemy.unreachableSince??=clock;
   if(clock-enemy.unreachableSince<5)continue;
   const point=spawnPoints.find(({x,z,zone})=>
     reach.has(zone)&&Math.hypot(x-cam.x,z-cam.z)>=10&&
     !mobs.some(e=>Math.hypot(x-e.x,z-e.z)<1.6)&&canSpawnHere(x,z)
   );
   if(!point)continue;
   const {x,z}=point;
   Object.assign(enemy,{x,z,y:floorHeight(x,z),heading:Math.atan2(cam.x-x,cam.z-z),
     spawnAt:clock,leap:0,windup:0,lift:0,shove:0,vy:0,fall:0,land:0,slope:0});
   delete enemy.unreachableSince;
   tell('Uma cobra voltou por um bueiro',1.5);
 }
}
function spawnProgress(enemy){
 return enemy.spawnAt===undefined?1:clamp((clock-enemy.spawnAt)/(enemy.boss?bossSpawnDuration:spawnDuration),0,1);
}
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
// Rasgos de garra na tela a cada dano: 3 ou 4 cortes irregulares que aparecem num golpe e somem.
function addSlash(amount=32){
 const box=$('slashes');if(!box)return;
 while(box.children.length>3)box.firstChild.remove();
 const claws=amount>=45?4:3,r=(a,b)=>a+Math.random()*(b-a);let body='';
 for(let c=0;c<claws;c++){
   const y0=12+c*(36/(claws-1))+r(-3,3),bend=r(-6,6),W=r(5.5,8.5),top=[],bot=[],inner=[];
   for(let i=0;i<=14;i++){
     const t=i/14,x=4+t*92+r(-.6,.6),y=y0+bend*Math.sin(Math.PI*t)+(t-.5)*r(4,8),w=W*Math.sin(Math.PI*Math.min(1,t*1.15))**.7*(.75+Math.random()*.4)+.15;
     top.push([x,y-w/2]);bot.unshift([x,y+w/2]);inner.push([x,y-w*.12],[x,y+w*.12]);
   }
   const pts=a=>a.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
   body+='<polygon points="'+pts([...top,...bot])+'" fill="#4a0007" opacity=".92"/>';
   body+='<polygon points="'+pts([...top.map(([x,y])=>[x,y+.7]),...bot.map(([x,y])=>[x,y-.7])])+'" fill="#b3121f"/>';
   body+='<polyline points="'+pts(top.map(([x,y],i)=>[x,(y+bot[bot.length-1-i][1])/2]))+'" fill="none" stroke="#ff6b5e" stroke-width=".7" opacity=".8"/>';
   for(let d=0;d<2;d++){const x=r(25,80),y=y0+bend*Math.sin(Math.PI*(x-4)/92)+2,l=r(3,9);body+='<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'q.9 '+(l*.6).toFixed(1)+' 0 '+l.toFixed(1)+'" stroke="#8d0b16" stroke-width="1.1" fill="none" stroke-linecap="round"/>'}
 }
 const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
 el.setAttribute('viewBox','0 0 100 60');el.setAttribute('aria-hidden','true');el.innerHTML=body;
 el.style.left=r(22,78)+'%';el.style.top=r(25,72)+'%';el.style.setProperty('--rot',r(-50,50).toFixed(0)+'deg');
 el.addEventListener('animationend',()=>el.remove());
 box.appendChild(el);
}
function wound(message,amount=32){if(inv>0||mode!=='live')return;if(demoMode){damageFlash=.15;inv=.75;sound(98,.1,'triangle');addSlash(amount);return}regenDelay=5.5;hp=Math.max(0,hp-amount*woundScale(round)*(perks.has(vestId)?.75:1));damageFlash=.46;inv=.75;sound(98,.19,'triangle');addSlash(amount);hud();tell(message,.8);if(!hp&&perks.delete(6)){hp=Math.ceil(maxHP*.65);inv=3;hud();tell('REVIVE · DE VOLTA',2);
 playRevive();return}if(!hp){setMode('over');tell('Fim de jogo · Onda '+round,999)}}
// Ground hazards reach only as high as their radius, using the closest point on the player.
function hazardDistance(x,y,z){
 const targetY=clamp(y,jumpHeight+.20,jumpHeight+1.68);
 const dx=cam.x-x,dy=targetY-y,dz=cam.z-z;
 const distance=Math.hypot(dx,dy,dz);
 if(distance<.001)return 0;
 const blocked=rayBlock([x,y,z],[dx/distance,dy/distance,dz/distance])<distance-.045;
 return blocked?Infinity:distance;
}
function canBite(e){
 const head=parts(e).h[1],reach=.49*breeds[e.type].size;
 return jumpHeight+.20<=head+reach&&jumpHeight+1.68>=head-reach;
}
function visible(e){
 const dx=e.x-cam.x,dz=e.z-cam.z,dy=floorHeight(e.x,e.z)+.65-cam.y,d=Math.hypot(dx,dy,dz);
 const pitch=cam.pitch;
 const forward=(dx*Math.sin(cam.yaw)+dz*Math.cos(cam.yaw))*Math.cos(pitch)+dy*Math.sin(pitch);
 return forward>d*(aimed?.84:.62)&&rayBlock([cam.x,cam.y,cam.z],[dx/d,dy/d,dz/d])>=d-.35;
}
function stopCreeper(enemy){
 if(!antiCreeperCharges)return false;
 antiCreeperCharges--;
 if(!antiCreeperCharges)perks.delete(antiCreeperId);
 damage(enemy,0,true);
 const spray=$('spray-effect');
 spray.classList.remove('active');
 void spray.offsetWidth;
 spray.classList.add('active');
 sound(290,.25,'triangle');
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
   e.fuse=creeperFuse;sound(310,.62,'triangle');return;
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
     if(e.vy<-4){e.land=.34;fx.push({x:e.x,y:floor+.08,z:e.z,r:1.1,t:.26,life:.26,color:'b9b2a3',ring:true});if(Math.hypot(e.x-cam.x,e.z-cam.z)<20)sound(82,.12,'triangle')}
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
 sound(120,.55,'sawtooth');sound(240,.3,'square');
 if(Math.hypot(e.x-cam.x,e.z-cam.z)<26)tell('A cobra vermelha entrou em fúria!',1.4);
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
  if(!e.rest&&dist<6.1&&Math.abs(floor-jumpHeight)<1.4&&attackLine()&&walkableLine(e.x,e.z,cam.x,cam.z)){e.windup=1.65;e.heading=Math.atan2(dx,dz);sound(310,.23,'triangle');return}
}
if(e.type===1){e.spit-=dt;if(e.spit<=0&&dist>2&&dist<17){
let src=parts(e).h,dx=cam.x-src[0],dz=cam.z-src[2],len=Math.hypot(dx,dz);
if(len>.01&&rayBlock(src,[dx/len,0,dz/len])>len){venom.push({src,x:cam.x,z:cam.z,t:0,duration:clamp(len/9,.85,1.65),from:e});e.spit=3.8;sound(410,.15)}
}}
if(e.type===redId&&!e.rage&&e.hp<e.maxHp*redRage)enrage(e);
if(dist<1.2&&canBite(e)&&attackLine()){const before=hp;wound(e.rage?'Mordida em fúria':e.type===vampId?'Mordida vampira':'Mordida',e.rage?44:e.type===vampId?30:32);if(e.type===vampId&&hp<before)vampDrain(e);return}
 const speed=breeds[e.type].speed*(e.rage?1.75:1)*(e.slow>0?.48:1)*snakePace(round)*(bloodMoon?1.14:1);
 const ox=e.x,oz=e.z;
 slither(e,cam.x,cam.z,speed,dt);
 if(e.type===redId)scorch(e,Math.hypot(e.x-ox,e.z-oz));
}
function parts(e){
 if(e.boss)return bossParts(e);
 const s=breeds[e.type].size*(e.elite?1.3:1),angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.10;
 const floor=e.y??floorHeight(e.x,e.z),slope=e.slope||0,climb=Math.max(0,slope);
 // Falling: body curls up and the tail trails above. Landing: a short squash.
 const fall=e.fall?Math.min(1,e.fall*5):0,squash=1-(e.land||0)*1.05;
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+(y*squash+b*slope+fall*(-b*.42+Math.abs(b)*.12))*s+(e.lift||0),e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>p((w*(1-t)+Math.sin(e.phase-t*6.7)*(.12+.55*t))*(1+climb*.6)*(1+(e.land||0)*1.4),.26+(.72+climb*.35)*Math.exp(-t*12),(.22-3.25*t)*(1-fall*.28));
 const headY=1.19+.055*Math.sin(e.phase)+climb*.3;
 return {s,p,h:p(w,headY,.38),spine,w,headY};
}
function snake(e){
 if(e.boss){drawBoss(e);return}
 if(e.mist>0){drawMist(e);return}
 const {s,p,h,spine,w,headY}=parts(e),frozen=freezeTime>0&&!e.boss&&(freezeTime>1.4||Math.sin(clock*22)>0),b=frozen?{...breeds[e.type],body:'9fdcf5',belly:'e6f7ff'}:e.burn>0?burningLook(e,breeds[e.type]):breeds[e.type],rings=[];
 for(let j=0;j<=13;j++){
   let t=j/13,center=spine(t),next=spine(t+.012),dx=next[0]-center[0],dz=next[2]-center[2],len=Math.hypot(dx,dz)||1;
   let r=(.34*(1-t**1.8)+.014)*s,ring=[];
   for(let i=0;i<8;i++){let ang=i*TAU/8,side=r*Math.cos(ang);ring.push([center[0]+side*dz/len,center[1]+r*.8*Math.sin(ang),center[2]-side*dx/len])}
   rings.push(ring);
   if(j)for(let i=0;i<8;i++){let k=(i+1)%8;face([rings[j-1][i],rings[j-1][k],ring[k],ring[i]],i>4?b.belly:e.type===4&&(j+i)%4===0?'263a2b':e.type===vampId&&(j+i)%4===0?'4a1630':e.type===redId&&(j+i)%3===0?(e.rage&&Math.sin(clock*14+j)>0?'ffb347':'7a1414'):b.body,(j%4===2?.9:1)*(.90+.16*Math.sin((i+.5)*TAU/8)))}
 }
 if(armor(e)){for(let k=-1;k<=1;k++)blob(...p(k*.31,1.38,.15),.19*s,.17*s,.32*s,'80915a',7,4)}
 blob(...h,.6*s,.45*s,.55*s,(e.windup>0||e.fuse>0)&&Math.sin(clock*25)>0?'fff6b9':e.rage&&Math.sin(clock*18)>0?'ff5a1f':b.body,12,6);let y=headY;
 const detail=(a,yy,z,rx,ry,rz,c)=>blob(...p(a+w,yy,z+.38),rx*s,ry*s,rz*s,c,8,4);
 for(let side of [-1,1]){detail(side*.30,y+.07,.42,.11,.14,.1,e.type===redId?'ffd23a':e.type===vampId?'ff2a3a':'2e2531');detail(side*.30-.025,y+.12,.50,.037,.04,.03,'fff9ef');detail(side*.43,y-.08,.34,.10,.06,.075,'f4a0aa')}
 detail(0,y-.10,.55,.086,.022,.025,'755464');detail(.02,y-.17,.58,.028,.062,.040,'ed839a');
 if(e.type===vampId)vampExtras(e,p,y,w,s);
 if(e.type===2)for(let j=-1;j<=1;j++)detail(j*.23,y+.40,-.04,.10,.13,.10,'e3c1f2');
 if(e.type===redId){
   // Horned crest over the head and a row of spines down the back.
   for(const side of [-1,1])detail(side*.24,y+.36,.12,.07,.19,.07,'3a0c0c');
   for(let j=1;j<6;j++){const c=spine(j*.13);blob(c[0],c[1]+.27*s*(1-j*.11),c[2],.06*s,.13*s*(1-j*.1),.06*s,e.rage?'ffb347':'5c0f0f',5,3)}
 }
 drawWounds(e);
}
// Naja Rainha: chefe que aparece a cada 10 ondas. Três fases (100-60%, 60-25%, 25-0%).
const bossEvery=10,bossSize=2.2,bossSpawnDuration=2.4;
const bossLook={body:'3c4a5e',bodyHurt:'8c9bb3',band:'e2b24a',belly:'f1dfb4',hood:'34304a',hoodFront:'dccb9e',mark:'f6c85a',eye:'ffe66b',rage:'ff4a3d',crown:'f2c04e',fang:'fffaf0'};
const bossSpeeds=[2.35,2.85,3.45];
let bossPending=0,bossWaves=[],bossesSlain=0,bossHudKey='',bossKnock=null;
const bossRound=r=>r>0&&r%bossEvery===0;
const bossMaxHP=r=>Math.round(1200*1.7**(Math.max(1,r/bossEvery)-1));
const bossPhase=e=>e.hp>e.maxHp*.6?1:e.hp>e.maxHp*.25?2:3;
const turnTo=(from,to,step)=>{const d=Math.atan2(Math.sin(to-from),Math.cos(to-from));return from+clamp(d,-step,step)};
function bossParts(e){
 const s=bossSize,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.07;
 const floor=e.y??floorHeight(e.x,e.z),lunge=e.lunge||0,dip=e.dip||0,headY=1.62+.05*Math.sin(e.phase*.7)-dip;
 const sink=(e.sink||0)*(headY+.6);
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+(y-sink)*s,e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>{const lift=Math.exp(-t*7);return p(w*(1-t)+Math.sin(e.phase-t*6)*(.06+.5*t),.24+(1.38-dip)*lift,.22-3.4*t+lunge*lift)};
 return {s,p,h:p(w,headY,.38+lunge),spine,w,headY,lunge};
}
function summonBoss(){
 const reach=openZones(),pool=spawnPoints.filter(point=>reach.has(point.zone)&&Math.hypot(point.x-cam.x,point.z-cam.z)>14);
 pool.sort((a,b)=>Math.abs(Math.hypot(a.x-cam.x,a.z-cam.z)-22)-Math.abs(Math.hypot(b.x-cam.x,b.z-cam.z)-22));
 for(const point of pool){
   if(!canSpawnHere(point.x,point.z))continue;
   const maxHp=bossMaxHP(round);
   mobs.push({x:point.x,z:point.z,type:0,boss:true,hp:maxHp,maxHp,phase:0,spit:99,spawnAt:clock,
     heading:Math.atan2(cam.x-point.x,cam.z-point.z),act:'move',actT:0,phaseSeen:1,lunge:0,dip:0,sink:0,hurt:0,
     cdStrike:1.5,cdSlam:3,cdSpit:3,cdBurrow:9,ammoCd:8});
   fx.push({x:point.x,y:floorHeight(point.x,point.z)+.08,z:point.z,t:1.2,life:1.2,r:6,color:'d8b46a',ring:true});
   tell('A NAJA RAINHA DESPERTOU',3.2);
   bossRoar();
   return true;
 }
 return false;
}
function bossRoar(){sound(62,1.1,'sawtooth');sound(93,.9,'sawtooth');sound(140,.6,'triangle');addPunch(.05,.04,.03)}
function summonEscorts(e,count,types){
 for(let i=0;i<count;i++){
   const a=i/count*TAU+Math.random()*.5,r=2.8+Math.random()*1.6,x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r;
   if(Math.abs(floorHeight(x,z)-floorHeight(e.x,e.z))>.3||!canSpawnHere(x,z))continue;
   const type=types[i%types.length];
   const health=snakeHealth(type,round);
   mobs.push({x,z,type,hp:health,maxHp:health,phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock});
 }
}
function bossEnrage(e,phase){
 e.act='roar';e.actT=1.5;e.lunge=0;e.sink=0;e.cdBurrow=Math.min(e.cdBurrow,2.5);
 if(phase===2){summonEscorts(e,4,[0,1]);tell('A RAINHA CHAMA A NINHADA · FASE 2',2.6)}
 else {summonEscorts(e,6,[3,0,1]);tell('A RAINHA ENFURECEU · FASE 3',2.6)}
 bossWaves.push({x:e.x,z:e.z,t:0,life:.85,r:8.5,hit:false});
 bossRoar();
}
function bossGlob(e,i){
 const src=bossParts(e).h,lead=clamp(Math.hypot(cam.x-src[0],cam.z-src[2])/9,.85,1.65);
 const spread=i?2.8:0,a=Math.random()*TAU;
 const x=clamp(cam.x+velocityX*lead*.8+Math.sin(a)*spread*Math.random(),mapWest+1.5,mapEast-1.5);
 const z=clamp(cam.z+velocityZ*lead*.8+Math.cos(a)*spread*Math.random(),mapSouth+1.5,mapNorth-1.5);
 venom.push({src,x,z,t:0,duration:clamp(Math.hypot(x-src[0],z-src[2])/9,.85,1.65)});
 sound(330-i*25,.16,'triangle');
}
// Munição arriscada: com pouca bala, a Rainha derruba uma caixa de munição colada no corpo dela.
function bossAmmo(e,dt){
 if(e.act==='under'||e.act==='sink'||drops.some(d=>d.bossAmmo))return;
 const left=ammo+reserve,low=left<magazineCapacity()*2.5;
 if(!low)return;
 if(left===0)e.ammoCd=Math.min(e.ammoCd,3);
 if((e.ammoCd-=dt)>0)return;
 const y=floorHeight(e.x,e.z),start=Math.atan2(cam.x-e.x,cam.z-e.z)+Math.PI*.5;
 for(let i=0;i<10;i++){
   const a=start+i*TAU/10,r=3.4+Math.random(),x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r;
   if(blocked(x,z,.5)||Math.abs(floorHeight(x,z)-y)>.3)continue;
   drops.push({x,z,time:14,kind:'ammo',bossAmmo:true});
   e.ammoCd=20;
   fx.push({x,y:y+.1,z,t:.7,life:.7,r:1.6,color:'89efa1',ring:true});
   tell('A RAINHA DERRUBOU MUNIÇÃO · PEGA SE TIVER CORAGEM',2.6);
   sound(1320,.09,'triangle');sound(660,.25,'triangle');
   return;
 }
 e.ammoCd=1;
}
function bossThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01,phase=bossPhase(e),pace=phase===3?.62:phase===2?.8:1;
 if(phase>e.phaseSeen&&e.act!=='under'&&e.act!=='sink'){e.phaseSeen=phase;bossEnrage(e,phase);return}
 for(const k of ['cdStrike','cdSlam','cdSpit','cdBurrow'])e[k]=Math.max(0,e[k]-dt);
 bossAmmo(e,dt);
 e.actT-=dt;
 const face=k=>{e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*k)};
 const settleHead=k=>{e.lunge=mix(e.lunge,0,Math.min(1,dt*k));e.dip=mix(e.dip,0,Math.min(1,dt*k))};
 const sight=()=>rayBlock([e.x,floorHeight(e.x,e.z)+1.4,e.z],[dx/dist,0,dz/dist])>=dist-.05;
 switch(e.act){
   case 'roar':settleHead(5);e.dip=mix(e.dip,-.35,Math.min(1,dt*6));e.phase+=dt*6;if(e.actT<=0)e.act='move';return;
   case 'windStrike':face(4.5);e.lunge=mix(e.lunge,-.5,Math.min(1,dt*7));e.dip=mix(e.dip,-.28,Math.min(1,dt*7));
     if(e.actT<=0){e.act='strike';e.actT=.3;e.hitDone=false;e.reach=clamp(dist/bossSize-.45,.7,2.9);sound(180,.25,'sawtooth')}return;
   case 'strike':{
     const u=clamp(1-e.actT/.3,0,1),ease=1-(1-u)**3;
     e.lunge=mix(-.5,e.reach,ease);e.dip=mix(-.28,1.08,ease);
     const head=bossParts(e).h;
     if(!e.hitDone&&u>.5&&Math.hypot(cam.x-head[0],cam.z-head[2])<1.55&&jumpHeight<1.5){e.hitDone=true;wound('Bote da Naja Rainha',48)}
     if(e.actT<=0){e.act='recover';e.actT=.65*pace+.15}
     return;
   }
   case 'recover':settleHead(4);if(e.actT<=0)e.act='move';return;
   case 'windSlam':face(2);e.dip=mix(e.dip,-.4,Math.min(1,dt*5));e.phase+=dt*9;
     if(e.actT<=0){bossWaves.push({x:e.x,z:e.z,t:0,life:.8,r:8,hit:false});sound(70,.55,'sawtooth');sound(110,.4,'triangle');addPunch(.035,.02,0);e.act='recover';e.actT=.5}return;
   case 'spit':face(4);e.dip=mix(e.dip,-.32,Math.min(1,dt*6));
     while(e.globs>0&&e.actT<=e.nextGlob){bossGlob(e,e.total-e.globs);e.globs--;e.nextGlob-=.24}
     if(e.actT<=0){e.act='recover';e.actT=.45}return;
   case 'sink':e.sink=clamp(1-e.actT/.8,0,1);e.phase+=dt*10;if(e.actT<=0){e.act='under';e.actT=1.6;e.target={x:cam.x,z:cam.z}}return;
   case 'under':{
     if(e.actT>.6){e.target.x=cam.x;e.target.z=cam.z}
     const tx=e.target.x-e.x,tz=e.target.z-e.z,gap=Math.hypot(tx,tz);
     if(gap>.05){const step=Math.min(gap,dt*16)/gap;e.x+=tx*step;e.z+=tz*step}
     if(e.actT<=0){
       e.y=floorHeight(e.x,e.z);e.act='rise';e.actT=.55;e.heading=Math.atan2(dx,dz);
       fx.push({x:e.x,y:e.y+.1,z:e.z,t:.6,life:.6,r:3.2,color:'c9a46a',ring:true});
       fx.push({x:e.x,y:e.y+.6,z:e.z,t:.45,life:.45,r:1.8,color:'a88a5c',plasma:true});
       sound(58,.6,'sawtooth');addPunch(.06,.03,.02);
       if(hazardDistance(e.x,e.y+.5,e.z)<2.9){
         wound('Emboscada da Naja Rainha',52);
         const away=Math.atan2(cam.x-e.x,cam.z-e.z)+(Math.hypot(cam.x-e.x,cam.z-e.z)<.3?Math.random()*TAU:0);
         bossKnock={x:Math.sin(away),z:Math.cos(away),t:.4};
       }
       // Sai do chão ao lado de quem foi atingido, pra não engolir a câmera.
       const gap=Math.hypot(cam.x-e.x,cam.z-e.z);
       if(gap<3.4){const a=gap>.3?Math.atan2(e.x-cam.x,e.z-cam.z):e.heading+Math.PI,bx=cam.x+Math.sin(a)*3.6,bz=cam.z+Math.cos(a)*3.6;if(!blocked(bx,bz,.75)&&Math.abs(floorHeight(bx,bz)-e.y)<.3){e.x=bx;e.z=bz;e.heading=a+Math.PI}}
     }
     return;
   }
   case 'rise':e.sink=clamp(e.actT/.55,0,1);if(e.actT<=0){e.sink=0;e.act='recover';e.actT=.45}return;
 }
 if(phase>=2&&!e.cdBurrow){e.act='sink';e.actT=.8;e.cdBurrow=12*pace;sound(75,.8,'triangle');tell('A Rainha se enterrou · continua andando!',1.4);return}
 if(!e.cdSlam&&dist<6){e.act='windSlam';e.actT=.9;e.cdSlam=6*pace;sound(240,.4,'triangle');return}
 if(!e.cdStrike&&dist<7.2&&sight()){e.act='windStrike';e.actT=phase===3?.55:.72;e.cdStrike=2.4*pace;sound(420,.2,'triangle');return}
 if(!e.cdSpit&&dist>6&&dist<26&&sight()){e.total=e.globs=[3,4,6][phase-1];e.act='spit';e.actT=.5+e.globs*.24;e.nextGlob=e.actT-.45;e.cdSpit=6.5*pace;sound(260,.3,'sawtooth');return}
 settleHead(3);
 if(dist>5.4)slither(e,cam.x,cam.z,bossSpeeds[phase-1]*(e.slow>0?.75:1)*(bloodMoon?1.1:1),dt);
 else {face(3);e.phase+=dt*3}
 // O corpo é sólido: quem encosta é empurrado e toma dano.
 if(dist<2.7&&jumpHeight<1.4){if(!bossKnock)bossKnock={x:dx/dist,z:dz/dist,t:.25};if(dist<2.1)wound('Esmagado pela Naja Rainha',30)}
}
function damageBoss(e,qty,instant,impact){
 if(e.sink>.55||e.act==='under')return false;
 if(bloodEnabled&&impact)emitBlood(e,impact);
 e.hp-=demoMode?e.hp:qty*.65*(instant?2.5:1)*(e.mark>0?1.32:1);e.hurt=.1;
 if(e.hp>0)return false;
 mobs.splice(mobs.indexOf(e),1);bossesSlain++;kills++;
 const reward=(5000+2500*(bossesSlain-1))*pointScale();points+=reward;
 hp=maxHP;grenades=grenadeLimit();
 drops.push({x:e.x+1.2,z:e.z,time:30,kind:'insta'},{x:e.x-1.2,z:e.z,time:30,kind:'ammo'},{x:e.x,z:e.z+1.2,time:30,kind:'double'});
 const y=floorHeight(e.x,e.z);
 for(let i=0;i<5;i++)fx.push({x:e.x+Math.sin(i*1.3)*1.4,y:y+1+i*.7,z:e.z+Math.cos(i*1.3)*1.4,t:.5+i*.12,life:.5+i*.12,r:1.6,color:i%2?'f6c85a':'ff8b5c',plasma:true});
 fx.push({x:e.x,y:y+.1,z:e.z,t:1,life:1,r:9,color:'f6c85a',ring:true});
 sound(523,.5);sound(659,.6);sound(784,.9);sound(55,1.2,'sawtooth');
 tell('NAJA RAINHA ABATIDA · +'+reward+' PTS',3.6);hud();
 return true;
}
function updateBossWaves(dt){
 for(const wave of bossWaves){
   wave.t+=dt;
   const radius=wave.r*wave.t/wave.life,distance=Math.hypot(cam.x-wave.x,cam.z-wave.z);
   if(!wave.hit&&Math.abs(distance-radius)<.8&&jumpHeight<.45){wave.hit=true;wound('Onda de choque · pula!',32)}
 }
 bossWaves=bossWaves.filter(wave=>wave.t<wave.life);
 if(bossKnock){move(cam,bossKnock.x*dt*13,bossKnock.z*dt*13,.3);if((bossKnock.t-=dt)<=0)bossKnock=null}
}
function updateBossHud(){
 const boss=mobs.find(e=>e.boss),bar=$('bossBar');
 const key=boss?Math.ceil(boss.hp/boss.maxHp*200)+':'+bossPhase(boss):bossPending>0?'wait':'';
 if(key===bossHudKey)return;
 bossHudKey=key;bar.hidden=!key;if(!key)return;
 const share=boss?clamp(boss.hp/boss.maxHp,0,1):1,phase=boss?bossPhase(boss):1;
 $('bossFill').style.width=(share*100)+'%';
 $('bossPhase').textContent=boss?'FASE '+phase:'SURGINDO…';
 bar.dataset.phase=phase;
}
function drawBossWaves(){
 for(const wave of bossWaves){
   const radius=wave.r*wave.t/wave.life,fade=1-wave.t/wave.life*.4;
   for(let i=0;i<36;i++){
     const a=i*TAU/36,b=(i+1)*TAU/36,at=(ang,r,y)=>{const x=wave.x+Math.cos(ang)*r,z=wave.z+Math.sin(ang)*r;return [x,floorHeight(x,z)+y,z]};
     face([at(a,radius,.06),at(b,radius,.06),at(b,radius-.45,.06),at(a,radius-.45,.06)],'f0c463',fade);
     face([at(a,radius,.04),at(b,radius,.04),at(b,radius,.42),at(a,radius,.42)],'ffdf8a',fade*.9);
   }
 }
}
function drawBoss(e){
 const L=bossLook,phase=bossPhase(e),rage=phase===3&&Math.sin(clock*9)>0;
 if(e.act==='under'){
   const y=floorHeight(e.x,e.z);
   for(let i=0;i<7;i++){const a=i*TAU/7+clock*4,r=.7+.25*Math.sin(clock*13+i);blob(e.x+Math.cos(a)*r,y+.12,e.z+Math.sin(a)*r,.32,.22,.32,i%2?'7a6448':'9b815b',6,3)}
   if(e.target)for(let i=0;i<24;i++){
     const a=i*TAU/24,b=(i+1)*TAU/24,at=(ang,r)=>{const x=e.target.x+Math.cos(ang)*r,z=e.target.z+Math.sin(ang)*r;return [x,floorHeight(x,z)+.07,z]};
     face([at(a,2.9),at(b,2.9),at(b,2.6),at(a,2.6)],e.actT<.6?'ff5b47':'e9b46a',.8+.2*Math.sin(clock*20));
   }
   return;
 }
 const {s,p,h,spine,w,headY,lunge}=bossParts(e),rings=[];
 const flash=(e.act==='windStrike'||e.act==='windSlam')&&Math.sin(clock*26)>0;
 const body=e.hurt>0?L.bodyHurt:rage?'5c2733':L.body;
 for(let j=0;j<=20;j++){
   const t=j/20,center=spine(t),next=spine(t+.01),dx=next[0]-center[0],dz=next[2]-center[2],len=Math.hypot(dx,dz)||1;
   const r=(.31*(1-t**1.5)+.035)*s*(t<.08?.8+t*2.5:1),ring=[];
   for(let i=0;i<10;i++){const ang=i*TAU/10,side=r*Math.cos(ang);ring.push([center[0]+side*dz/len,center[1]+r*.85*Math.sin(ang),center[2]-side*dx/len])}
   rings.push(ring);
   if(j)for(let i=0;i<10;i++){const k=(i+1)%10,col=i>5&&i<9?L.belly:j%4===1?L.band:body;face([rings[j-1][i],rings[j-1][k],ring[k],ring[i]],col,(j%2?.93:1)*(.9+.16*Math.sin((i+.5)*TAU/10)))}
 }
 // Capuz aberto: verso escuro com os "óculos" dourados, frente clara com faixas.
 const hood=(u,v,depth)=>{const width=.17+.7*Math.sin(Math.PI*Math.min(1,v*1.08))**.75;return p(w+u*width,headY-1.2+v*1.12,.27-.15*u*u+lunge*.85+depth)};
 for(let a=0;a<8;a++)for(let b=0;b<6;b++){
   const u0=-1+a/4,u1=-1+(a+1)/4,v0=b/6,v1=(b+1)/6,uc=(u0+u1)/2,vc=(v0+v1)/2;
   const spot=Math.hypot(Math.abs(uc)-.48,(vc-.62)*1.4)<.2,ring=Math.abs(Math.hypot(Math.abs(uc)-.48,(vc-.62)*1.4)-.26)<.08;
   face([hood(u0,v0,-.04),hood(u1,v0,-.04),hood(u1,v1,-.04),hood(u0,v1,-.04)],spot?L.mark:ring?'15131d':L.hood,.92+.1*vc);
   face([hood(u0,v0,.02),hood(u1,v0,.02),hood(u1,v1,.02),hood(u0,v1,.02)],Math.abs(uc)>.7?body:b%2?L.hoodFront:'7d6a52',.92+.1*(1-Math.abs(uc)));
 }
 const open=e.act==='strike'||e.act==='windStrike'||e.act==='roar'?1:0;
 const detail=(a,yy,z,rx,ry,rz,c,n=8,m=4)=>blob(...p(a+w,yy,z+.38+lunge),rx*s,ry*s,rz*s,c,n,m);
 blob(...h,.5*s,.3*s,.6*s,flash?'fff6b9':body,12,6);
 detail(0,headY-.17-open*.12,.05,.42,.13,.5,flash?'fff6b9':L.belly,10,5);
 const eye=phase===3?L.rage:L.eye;
 for(const side of [-1,1]){
   detail(side*.33,headY+.1,.2,.11,.1,.12,eye);
   detail(side*.33,headY+.12,.28,.04,.07,.03,'1a1020');
   detail(side*.16,headY-.2-open*.08,.47,.03,.13*(.5+open*.6),.03,L.fang,6,3);
   for(let k=0;k<2;k++)detail(side*(.14+k*.17),headY+.3+k*.04,-.12-k*.12,.05,.2-k*.04,.05,L.crown,6,3);
 }
 detail(0,headY+.36,-.05,.06,.26,.06,L.crown,6,3);
 if(!open&&Math.sin(clock*7+e.phase)>.3)for(const side of [-1,1])detail(side*.05,headY-.12,.68+.06,.02,.015,.12,'ff3a5a',5,3);
}

function rayBlock(origin,dir){let nearest=150;for(const b of blockers){if(b.open)continue;let lo=0,hi=150;for(let [o,d,min,max] of [[origin[0],dir[0],b.x-b.w,b.x+b.w],[origin[1],dir[1],0,b.h],[origin[2],dir[2],b.z-b.d,b.z+b.d]]){if(Math.abs(d)<.000001){if(o<min||o>max){hi=-1;break}}else{let a=(min-o)/d,c=(max-o)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c))}}if(hi>=lo)nearest=Math.min(nearest,lo)}return nearest}
function ellipsoid(o,d,p,r){let a=0,b=0,c=-1;for(let k=0;k<3;k++){let q=(o[k]-p[k])/r[k],v=d[k]/r[k];a+=v*v;b+=2*q*v;c+=q*q}let disc=b*b-4*a*c;if(disc<0)return Infinity;let t=(-b-Math.sqrt(disc))/(2*a);return t>0?t:Infinity}
function armor(e,origin=cam){return e.type===4&&Math.hypot(origin.x-e.x,origin.z-e.z)>13}
function damage(e,qty,instant=false,sniper=false,origin=cam,impact=null){
 if(spawnProgress(e)<1||e.mist>0&&!demoMode)return false;
 if(demoMode)instant=true;
 if(e.boss)return damageBoss(e,qty,instant,impact);
 if(bloodEnabled&&impact)emitBlood(e,impact);
 if(impact)markWound(e,impact);
 const resistance=armor(e,origin)&&!sniper?.35:1;
 e.hp-=instant?e.hp:qty*resistance*(e.mark>0?1.32:1)*(e.lit>0?1.35:1);if(e.hp<=0){mobs.splice(mobs.indexOf(e),1);addCorpse(e,impact);if(!e.nuked)points+=(44+e.type*10)*pointScale();castleKill(e);
kills++;dryKills++;
if(redWave&&!spawnLeft&&!mobs.some(other=>other.type===redId)){drops.push({x:e.x,z:e.z,time:25,kind:'ammo'});grenades=Math.min(grenadeLimit(),grenades+1)}
else if(!e.nuked)rollDrop(e);sound(180,.16,'triangle');sound(860,.24,'sine');return true}return false}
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
 sound(1320,.09,'triangle');sound(1760,.12,'sine');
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
 sound(62,.9,'sawtooth');sound(94,.7,'triangle');
 return count;
}
function collectDrop(drop){
 const kind=drop.kind;let message='';
 if(kind==='insta'){insta=15;message='Insta-kill por 15 s'}
 else if(kind==='double'){doublePoints=30;message='Pontos em dobro por 30 s'}
 else if(kind==='freeze'){freezeTime=8;message='Cobras congeladas por 8 s';sound(1900,.35,'sine')}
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
 tell(message,1.8);sound(740,.2);drop.time=0;hud();
}

// A short crack over a filtered noise tail and a low body layer.
const gunSampleNames=['pistol','smg','boomstick','carbine','sniper',null,'revolver','pump'];
const gunSamples=Array.from({length:gunSampleNames.length},()=>[]);
const sampleGainByWeapon=[.58,.47,.81,.63,.80,.46,.92,.70,.71];
let sampleLoadStarted=false,shotBus,pumpSample,reloadVoice;
const reloadSamples={};
function loadGunSamples(){
 if(sampleLoadStarted)return;
 try{
   audio??=new AudioContext();
   sampleLoadStarted=true;
   shotBus=audio.createDynamicsCompressor();
   shotBus.threshold.value=-15;
   shotBus.ratio.value=4;
   shotBus.attack.value=.002;
   shotBus.release.value=.16;
   shotBus.connect(audio.destination);
 }catch{return}
 async function decode(name){
   const response=await fetch('sounds/'+name+'.ogg');
   if(!response.ok)throw Error('Audio unavailable');
   return await audio.decodeAudioData(await response.arrayBuffer());
 }
 for(const [index,name] of gunSampleNames.entries()){
   if(!name)continue;
   for(const take of [1,2]){
     decode(name+'-'+take).then(buffer=>{gunSamples[index].push(buffer)}).catch(()=>{});
   }
 }
 decode('pump-cycle').then(buffer=>{pumpSample=buffer}).catch(()=>{});
 for(const style of ['mag','rifle']){
   decode('reload-'+style).then(buffer=>{reloadSamples[style]=buffer}).catch(()=>{});
 }

}
function stopReloadSound(){
 if(!reloadVoice)return;
 reloadVoice.stop();
 reloadVoice=null;
}
function playReloadSound(duration){
 if(muted)return;
 stopReloadSound();
 const shotgun=weapon===2||weapon===7,rifle=weapon===3||weapon===4||weapon===lmgId;
 const buffer=shotgun?pumpSample:reloadSamples[rifle?'rifle':'mag'];
 if(!buffer){sound(240,.16,'triangle');return}
 const source=audio.createBufferSource(),gain=audio.createGain();
 source.buffer=buffer;
 source.playbackRate.value=clamp(buffer.duration/(duration*(shotgun?.55:.87)),.65,1.95);
 gain.gain.value=shotgun?.52:.46;
 source.connect(gain);gain.connect(shotBus);
 reloadVoice=source;
 source.onended=()=>{if(reloadVoice===source)reloadVoice=null};
 source.start();
}
function playRaygun(){
 try{
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const now=audio.currentTime,shift=(packed?1.18:1)*(.96+Math.random()*.08);
   const waves=[
     {type:'triangle',rise:1070,peak:1820,end:440,offset:0,length:.21,volume:.17},
     {type:'sine',rise:1730,peak:2460,end:610,offset:.012,length:.17,volume:.078},
     {type:'sine',rise:820,peak:1260,end:345,offset:.095,length:.19,volume:.038}
   ];
   for(const {type,rise,peak,end,offset,length,volume} of waves){
     const start=now+offset,osc=audio.createOscillator(),gain=audio.createGain();
     osc.type=type;
     osc.frequency.setValueAtTime(rise*shift,start);
     osc.frequency.exponentialRampToValueAtTime(peak*shift,start+.019);
     osc.frequency.exponentialRampToValueAtTime(end*shift,start+length);
     gain.gain.setValueAtTime(.001,start);
     gain.gain.exponentialRampToValueAtTime(volume,start+.012);
     gain.gain.exponentialRampToValueAtTime(.001,start+length);
     osc.connect(gain);gain.connect(shotBus||audio.destination);
     osc.start(start);osc.stop(start+length+.012);
   }
 }catch{}
}
function playShot(){
 if(muted)return;
 if(weapon===5){playRaygun();return}
 if(guns[weapon].projectile==='bolt'){sound(438,.14,'triangle');sound(134,.08);return}
 if(!sampleLoadStarted)loadGunSamples();
 if(weapon===sawId){sound(1650,.12,'sawtooth');sound(820,.2,'triangle')}
 const takes=gunSamples[weapon===lmgId?3:weapon]??[];
 if(!takes.length){playSynthesizedShot();if(weapon===6)playMagnum();if(weapon===sniperId)playCannon();return}
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 const player=audio.createBufferSource(),gain=audio.createGain();
 player.buffer=takes[sprayIndex%takes.length];
 player.playbackRate.value=(weapon===lmgId||weapon===sniperId?.86:weapon===6?.92:1)*(packed?.95:1)*(.97+Math.random()*.06);
 gain.gain.value=sampleGainByWeapon[weapon];
 player.connect(gain);gain.connect(shotBus);player.start();
 if(weapon===6)playMagnum();
 if(weapon===sniperId)playCannon();
 if(weapon===7&&pumpSample){
   const action=audio.createBufferSource(),actionGain=audio.createGain();
   action.buffer=pumpSample;actionGain.gain.value=.30;
   action.connect(actionGain);actionGain.connect(shotBus);action.start(audio.currentTime+.095);
 }
}
// ---- Camadas procedurais: estrondo do revólver, trovão da sniper, clique seco e cartuchos da pump ----
let heavyNoise=null;
function noiseBuffer(){
 if(!heavyNoise){
   heavyNoise=audio.createBuffer(1,Math.ceil(audio.sampleRate*3),audio.sampleRate);
   const data=heavyNoise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 return heavyNoise;
}
function noiseBurst(t,length,type,freq,endFreq,volume,q=.8,attack=.002,out=audio.destination){
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=noiseBuffer();filter.type=type;filter.Q.value=q;
 filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(endFreq,t+length);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+attack);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 src.connect(filter);filter.connect(gain);gain.connect(out);
 src.start(t,Math.random()*1.5);src.stop(t+length+.02);
 return gain;
}
function thump(t,from,to,length,volume,type='sine',out=audio.destination){
 const osc=audio.createOscillator(),gain=audio.createGain();
 osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+length);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(gain);gain.connect(out);osc.start(t);osc.stop(t+length+.02);
}
// Revólver: estalo seco e um soco grave por baixo do sample.
function playMagnum(){
 try{
   const t=audio.currentTime,k=packed?1.12:1;
   noiseBurst(t,.09,'highpass',2600,900,.34*k,.7);
   noiseBurst(t,.42,'lowpass',2400,180,.42*k,.6,.003);
   thump(t,150,42,.34,.52*k);
   thump(t,82,30,.5,.32*k,'triangle');
 }catch{}
}
// Sniper: estouro de canhão e um trovão que rola por mais de um segundo.
function playCannon(){
 try{
   const t=audio.currentTime,k=packed?1.12:1;
   noiseBurst(t,.12,'highpass',3200,1100,.42*k,.6);
   noiseBurst(t,.55,'lowpass',3000,160,.55*k,.5,.002);
   thump(t,120,26,.75,.66*k);
   thump(t,60,22,1.1,.42*k,'triangle');
   // Rolagem do trovão: ruído grave com o volume ondulando.
   const roll=noiseBurst(t+.05,2.2,'lowpass',520,70,.30*k,.4,.18);
   const lfo=audio.createOscillator(),depth=audio.createGain();
   lfo.frequency.value=5+Math.random()*3;depth.gain.value=.13*k;
   lfo.connect(depth);depth.connect(roll.gain);lfo.start(t);lfo.stop(t+2.3);
   noiseBurst(t+.32,1.4,'bandpass',260,90,.16*k,1.2,.12);
 }catch{}
}
// Clique-clique do gatilho sem bala.
let lastDryFire=-Infinity;
function playDryFire(delay=0){
 if(muted||clock-lastDryFire<.28)return;
 lastDryFire=clock+delay;
 try{
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const t=audio.currentTime+delay;
   for(const [d,pitch] of [[0,1],[.12,.86]]){
     noiseBurst(t+d,.035,'bandpass',3800*pitch,2600*pitch,.22,4,.001);
     thump(t+d,1400*pitch,700*pitch,.025,.09,'square');
   }
 }catch{}
}
// Cartucho entrando no tubo da pump.
function playShellIn(){
 if(muted)return;
 try{
   audio??=new AudioContext();
   const t=audio.currentTime;
   noiseBurst(t,.05,'bandpass',2100,1500,.20,3,.001);
   thump(t+.01,240,120,.08,.16,'triangle');
   noiseBurst(t+.05,.04,'bandpass',3200,2400,.08,4,.001);
 }catch{}
}
function playPumpRack(){
 if(muted)return;
 try{
   audio??=new AudioContext();
   if(pumpSample){
     const action=audio.createBufferSource(),gain=audio.createGain();
     action.buffer=pumpSample;gain.gain.value=.42;action.connect(gain);gain.connect(shotBus||audio.destination);action.start();
   }else{const t=audio.currentTime;noiseBurst(t,.06,'bandpass',1800,1200,.2,3);noiseBurst(t+.16,.07,'bandpass',1500,1000,.22,3)}
 }catch{}
}
const shotAudio=[
 [.14,145,1650,.24],[.10,170,2200,.20],[.52,81,1250,.45],
 [.23,115,1850,.32],[.44,96,2400,.39],null,[.26,122,1700,.34],[.36,100,1550,.37],[.19,110,1830,.33],null,[.12,58,620,.07],[.26,190,2600,.2]
];
function playSynthesizedShot(){
 if(muted)return;
 try {
   audio??=new AudioContext();
   const [duration,bass,cutoff,volume]=shotAudio[weapon];
   if(!shotNoise){
     shotNoise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.57),audio.sampleRate);
     const samples=shotNoise.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   }
   const t=audio.currentTime,noise=audio.createBufferSource(),filter=audio.createBiquadFilter();
   const noiseGain=audio.createGain(),body=audio.createOscillator(),bodyGain=audio.createGain();
   noise.buffer=shotNoise;filter.type='lowpass';
   filter.frequency.setValueAtTime(cutoff*2.2,t);
   filter.frequency.exponentialRampToValueAtTime(cutoff*.22,t+duration);
   noiseGain.gain.setValueAtTime(volume,t);
   noiseGain.gain.exponentialRampToValueAtTime(volume*.24,t+.035);
   noiseGain.gain.exponentialRampToValueAtTime(.001,t+duration);
   noise.connect(filter);filter.connect(noiseGain);noiseGain.connect(audio.destination);
   body.type='sine';
   body.frequency.setValueAtTime(bass,t);
   body.frequency.exponentialRampToValueAtTime(bass*.46,t+duration*.65);
   bodyGain.gain.setValueAtTime(volume*.47,t);
   bodyGain.gain.exponentialRampToValueAtTime(.001,t+duration*.68);
   body.connect(bodyGain);bodyGain.connect(audio.destination);
   noise.start(t);noise.stop(t+duration);body.start(t);body.stop(t+duration*.7);
 }catch{}
}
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
function burstPlasma(position,shot,direct){
 const [x,y,z]=position,radius=shot.packed?5.4:3.7;
 fx.push({x,y,z,r:radius,t:.41,life:.41,color:shot.packed?'bb75ff':'69ffaa',plasma:true});
 fx.push({x,y:Math.max(.07,y-.24),z,r:radius,t:.54,life:.54,color:'b4ffdd',ring:true});
 sound(118,.22,'triangle');
 let hit=false;killStyle='ray';
 const origin=position.map((value,i)=>value-shot.dir[i]*.035);
 for(const enemy of [...mobs]){
   const dx=enemy.x-origin[0],dy=floorHeight(enemy.x,enemy.z)+.72+(enemy.lift||0)-origin[1],dz=enemy.z-origin[2];
   const distance=Math.hypot(dx,dy,dz);
   if(enemy!==direct&&(distance>=radius||distance>.01&&rayBlock(origin,[dx/distance,dy/distance,dz/distance])<distance-.2))continue;
   const force=(shot.packed?19:12)*(enemy===direct?1:1-.75*distance/radius);
   if(spawnProgress(enemy)===1){damage(enemy,force,insta>0,false,shot.origin,enemy===direct?position:null);hit=true}
 }
 killStyle=null;
 if(hit){hitFlash=.19;$('hitmarker').classList.toggle('critical',false);$('hitmarker').hidden=false;hud()}
}
function showHit(critical=false){
 hitFlash=.19;
 $('hitmarker').classList.toggle('critical',critical);
 $('hitmarker').hidden=false;
}
function landBolt(shot,enemy,head){
 const [x,y,z]=shot.position;
 const radius=shot.packed?4.4:3.1;
 electricFields.push({
   x:x-shot.dir[0]*.16,z:z-shot.dir[2]*.16,origin:shot.origin,
   radius,packed:shot.packed,pulses:shot.packed?5:4,nextPulse:0,flash:0
 });
 fx.push({x,y,z,t:.24,life:.24,r:.32,color:shot.packed?'c9adff':'9dedff'});
 if(!enemy)return;
 const killed=damage(enemy,guns[crossbowId].damage*(head?2:1)*(shot.packed?1.65:1)*gunScale(crossbowId),insta>0,false,shot.origin,shot.position);
 if(!killed)enemy.slow=Math.max(enemy.slow||0,.85);
 if(head&&killed)points+=8;
 showHit(head);
 hud();
}
function updateElectricFields(dt){
 let hit=false;
 for(const field of electricFields){
   field.flash=Math.max(0,field.flash-dt);
   field.nextPulse-=dt;
   if(!field.pulses||field.nextPulse>0)continue;
   field.nextPulse+=.56;
   field.pulses--;
   field.flash=.35;
   sound(field.packed?225:338,.11,'triangle');
   for(const enemy of [...mobs]){
     if(spawnProgress(enemy)<1)continue;
     const dx=enemy.x-field.x,dz=enemy.z-field.z,level=floorHeight(field.x,field.z),
       dy=floorHeight(enemy.x,enemy.z)+(enemy.lift||0)-level;
     const distance=Math.hypot(dx,dy,dz);
     if(distance>field.radius||distance>.01&&rayBlock([field.x,level+.46,field.z],[dx/distance,dy/distance,dz/distance])<distance-.12)continue;
     if(!damage(enemy,field.packed?2.65:1.85,false,false,field.origin)){
       enemy.slow=Math.max(enemy.slow||0,.72);
     }
     hit=true;
   }
 }
 electricFields=electricFields.filter(field=>field.pulses>0||field.flash>0);
 if(hit){showHit();hud()}
}
function shotSurface(origin,direction){
 const ground=direction[1]<0?-origin[1]/direction[1]:Infinity;
 return Math.min(ground,rayBlock(origin,direction));
}
function updateProjectiles(dt){
 const travelling=[];
 for(const shot of projectiles){
   if(shot.kind==='saw'){if(updateSaw(shot,dt))travelling.push(shot);continue}
   let distance=Math.min((shot.kind==='bolt'?52:39)*dt,shot.remaining),direct=null,isHead=false;
   const {position:o,dir:d}=shot;
   const obstacle=shotSurface(o,d);
   let impact=obstacle<=distance;
   if(impact)distance=obstacle;
   for(const enemy of mobs){
     if(spawnProgress(enemy)<1)continue;
     const v=parts(enemy),scale=v.s;
     const head=ellipsoid(o,d,v.h,[.72*scale,.58*scale,.70*scale]);
     const body=ellipsoid(o,d,v.spine(.28),[.70*scale,.44*scale,.88*scale]);
     const reach=Math.min(head,body);
     if(reach<distance){distance=reach;direct=enemy;isHead=head<body;impact=true}
   }
   shot.position=o.map((value,i)=>value+d[i]*distance);
   shot.remaining-=distance;
   if(impact||shot.remaining<=0){
     if(shot.kind!=='bolt')burstPlasma(shot.position,shot,direct);
     else if(impact)landBolt(shot,direct,isHead);
   }else travelling.push(shot);
 }
 projectiles=travelling;
}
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
     shot.hits.set(enemy,.4);
     const impact=o.map((value,k)=>value+d[k]*distance);
     killStyle='reaper';const killed=damage(enemy,guns[sawId].damage*(shot.packed?2.2:1)*(head?1.6:1)*healthScale(round)**.5,insta>0,false,shot.origin,impact);killStyle=null;
     fx.push({x:impact[0],y:impact[1],z:impact[2],t:.18,life:.18,r:.3,color:'fff1c4'});
     if(killed){shot.kills++;if(shot.kills>1)awardPenetration(1);if(head)points+=8}
     else{enemy.pushX=d[0];enemy.pushZ=d[2];enemy.shove=.9}
     showHit(head);sound(1180,.05,'sawtooth');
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
function awardPenetration(kills){
 const bonus=kills*35*pointScale();
 points+=bonus;
 tell('PERFURAÇÃO · +'+bonus+' PTS',1.15);
}
function fireSniper(origin){
 const cap=packed?5:3,volleys=perks.has(4)?2:1;
 let pierced=0,kills=0,penetrationKills=0,headshot=false;killStyle='sniper';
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
     const killed=damage(enemy,strength,insta>0,true,cam,impact);
     if(killed){kills++;if(index>0)penetrationKills++;if(head)points+=8}
     else if(packed)enemy.mark=5;
     headshot||=head;
     const [x,y,z]=impact;
     fx.push({x,y,z,t:.24,life:.24,r:.24,color:head?'ffe284':'c3f6ff'});
   }
 }
 killStyle=null;
 if(pierced)showHit(headshot);
 if(penetrationKills)awardPenetration(penetrationKills);
 else if(pierced>1)tell('PERFURAÇÃO ×'+pierced,.85);
 else if(headshot)tell('HEADSHOT!',.55);
 else if(pierced)tell('ACERTO!',.33);
 if(kills>=2&&reserve<magazineCapacity()*5)reserve++;
}
function fire(press=false){if(mode!=='live'||cool>0||weaponSwap||drink)return;
// Pump: um clique no gatilho com bala no tubo cancela a recarga e atira.
if(reloading){if(weapon===7&&pumpLoad&&press&&ammo>0)cancelPumpReload();else{if(press&&ammo<=0)playDryFire();return}}
if(ammo<=0){if(press)playDryFire();reload();return}let gun=guns[weapon];ammo--;if(!ammo&&!gun.flame)playDryFire(.16);cool=gun.delay*(packed?.75:1);kick=1;playShot();shootSigils([cam.x,cam.y,cam.z]);let o=[cam.x,cam.y,cam.z],heads=false,hit=false,penetrationKills=0,impulse=new Set();
if(gun.flame){fireFlame(o);applyRecoil();if(!ammo)reload();hud();return}
if(weapon===5||gun.projectile){
 // Ceifadora melhorada solta 2 serras por tiro (4 com Double Bullets), abertas em leque.
 const sawPair=weapon===sawId&&packed,count=(perks.has(4)?2:1)*(sawPair?2:1);
 for(let i=0;i<count;i++){
   const yaw=cam.yaw+(sawPair?(i-(count-1)/2)*.14:i*.035),pitch=cam.pitch;
   const shot={kind:gun.projectile??'plasma',position:o.slice(),origin:{x:cam.x,z:cam.z},dir:[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],remaining:gun.projectile?52:78,packed};
   if(shot.kind==='saw'){
     // Starts at the launcher mouth so the disc is seen leaving the gun.
     const right=[Math.cos(yaw),0,-Math.sin(yaw)];
     shot.position=o.map((value,k)=>value+shot.dir[k]*.55+right[k]*.16-(k===1?.2:0));
     Object.assign(shot,{remaining:70,bounces:packed?5:2,hits:new Map(),spin:0,kills:0});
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
 if(weapon===0&&!dead)target.burn=2;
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
 if(damage(next.enemy,strength,insta>0||weapon===2&&next.distance<=4.5&&!next.enemy.boss,false,cam,bloodEnabled?o.map((value,i)=>value+d[i]*next.distance):null)){penetrationKills++;if(next.head)points+=8;if(weapon===6&&packed)hp=Math.min(maxHP,hp+8)}
 heads||=next.head;
}if(weapon===2&&!dead&&!impulse.has(target)){impulse.add(target);target.pushX=Math.sin(a);target.pushZ=Math.cos(a);target.shove=1.85}if(dead&&head)points+=8*pointScale()}let dist=Math.min(max,22);fx.push({x:o[0]+d[0]*dist,y:o[1]+d[1]*dist,z:o[2]+d[2]*dist,t:.20,life:.20,r:.25,color:head?'ffe284':'ffd096'})}if(weapon===2)boomSplash();killStyle=null;applyRecoil();if(hit){hitFlash=.19;$('hitmarker').classList.toggle('critical',heads);$('hitmarker').hidden=false}if(penetrationKills)awardPenetration(penetrationKills);else if(heads)tell('HEADSHOT!',.55);else if(hit)tell('ACERTO!',.33);if(!ammo)reload();hud()}
const bootDuration=.64,knifeDuration=.44;
let bootTime=0;
function meleeTargets(range,minimumDot=.64){
 const forwardX=Math.sin(cam.yaw),forwardZ=Math.cos(cam.yaw);
 return mobs.filter(enemy=>{
   const dx=enemy.x-cam.x,dz=enemy.z-cam.z,distance=Math.hypot(dx,dz);
   if(spawnProgress(enemy)<1||distance>=range||dx*forwardX+dz*forwardZ<distance*minimumDot||!canBite(enemy))return false;
   return distance<.01||rayBlock([cam.x,jumpHeight+.72,cam.z],[dx/distance,0,dz/distance])>=distance;
 });
}
function boot(){
 if(mode!=='live'||bootTime>0||knifeTime>0||tossTime>0||drink)return;
 bootTime=bootDuration;cool=Math.max(cool,.52);
 sound(144,.13,'triangle');
}
// O chute pega todas as cobras no cone à frente, não só a mais próxima.
function bootImpact(){
 const targets=meleeTargets(4,.5);
 if(!targets.length){addPunch(-.012,.01,.015);return false}
 for(const enemy of targets){
   const dx=enemy.x-cam.x,dz=enemy.z-cam.z,length=Math.hypot(dx,dz);
   enemy.pushX=length>.01?dx/length:Math.sin(cam.yaw);
   enemy.pushZ=length>.01?dz/length:Math.cos(cam.yaw);
   enemy.shove=enemy.boss?0:8;enemy.leap=0;enemy.lift=0;
   fx.push({x:enemy.x,y:floorHeight(enemy.x,enemy.z)+.25,z:enemy.z,r:.78,t:.22,life:.22,color:'e2c3a2',ring:true});
 }
 hitFlash=.18;$('hitmarker').classList.toggle('critical',false);
 sound(82,.19,'triangle');
 if(targets.length>1)tell('CHUTE ×'+targets.length,.55);
 addPunch(.03,(Math.random()<.5?-1:1)*.035,-.06);
 return true;
}
function knife(){
 if(mode!=='live'||knifeTime>0||bootTime>0||tossTime>0||drink)return;
 knifeTime=knifeDuration;cool=Math.max(cool,.37);
 sound(330,.14,'triangle');
 // O parry acompanha o golpe da faca/adaga: V, M4 e o botão de toque rebatem cuspes.
 if(typeof parry==='function')parry(true);
}
function knifeImpact(){
 const dagger=perks.has(daggerId),targets=meleeTargets(dagger?5.6:2.85,dagger?.42:.49);
 if(!targets.length){addPunch(-.008,.014,.012);playGore('swish');return false}
 let killedAny=false;
 for(const enemy of targets){
   knifeHit(enemy,false,dagger);
   killStyle=dagger?'dagger':'knife';
   const killed=damage(enemy,dagger?(14+round*.8)*healthScale(round)*(enemy.type===vampId?2:1):3.4,insta>0,false,cam,bloodEnabled?parts(enemy).spine(.12):null);
   killStyle=null;if(killed&&dagger){hp=Math.min(maxHP,hp+2);updateLifeHud()}killedAny||=killed;
   fx.push({x:enemy.x,y:floorHeight(enemy.x,enemy.z)+.78,z:enemy.z,t:.16,life:.16,r:dagger?.4:.22,color:dagger?'ff3048':'f4d3bc'});
 }
 showHit(killedAny);knifeBloody=3.5;
 if(targets.length>1)tell('CORTE ×'+targets.length,.55);
 playGore('stab');addPunch(.026,-.05,-.055);hud();return true;
}
function updateMelee(dt){
 const prevBoot=bootTime,prevKnife=knifeTime;
 if(bootFreeze>0)bootFreeze=Math.max(0,bootFreeze-dt);else bootTime=Math.max(0,bootTime-dt);
 if(knifeFreeze>0)knifeFreeze=Math.max(0,knifeFreeze-dt);else knifeTime=Math.max(0,knifeTime-dt);
 if(prevBoot>.46&&bootTime<=.46&&bootImpact())bootFreeze=.075;
 if(prevKnife>.29&&knifeTime<=.29&&knifeImpact())knifeFreeze=.08;
}
// Recarga da pump, cartucho por cartucho: entrada, um ciclo por cartucho e a bombada no fim.
function reload(){
 if(mode!=='live'||weaponSwap||drink||reloading||ammo>=magazineCapacity())return;
 if(!reserve){tell('Sem munição na reserva');playDryFire();return}
 pumpLoad=null;
 if(weapon===7){
   const speed=perks.has(1)?.55:1,shells=Math.min(magazineCapacity()-ammo,reserve);
   pumpLoad={shells,loaded:0,intro:.24*speed,shell:.34*speed,rack:.40*speed,racked:false};
   reloadTotal=reloading=pumpLoad.intro+shells*pumpLoad.shell+pumpLoad.rack;
   hud();return;
 }
 reloadTotal=guns[weapon].load*(perks.has(1)?.55:1);
 reloading=reloadTotal;
 playReloadSound(reloadTotal);hud();
}
function cancelPumpReload(){
 stopReloadSound();reloading=reloadTotal=0;pumpLoad=null;hud();
}
function updatePumpLoad(){
 const L=pumpLoad,e=reloadTotal-reloading;
 const due=clamp(Math.floor((e-L.intro-.65*L.shell)/L.shell)+1,0,L.shells);
 while(L.loaded<due&&reserve>0&&ammo<magazineCapacity()){ammo++;reserve--;L.loaded++;playShellIn();hud()}
 if(!L.racked&&e>=L.intro+L.shells*L.shell+L.rack*.4){L.racked=true;playPumpRack()}
}
// Fase da animação da pump: cada cartucho repete o mesmo ciclo do braço.
function pumpPhase(){
 const L=pumpLoad,e=reloadTotal-reloading,body=L.intro+L.shells*L.shell;
 if(e<L.intro)return .12*e/L.intro;
 if(e<body)return .12+((e-L.intro)%L.shell)/L.shell*.17;
 return clamp(.80+(e-body)/L.rack*.2,.80,1);
}
function toss(){startToss()}
function equipSlot(index){
 if(mode!=='live'||drink||index===active||weaponSwap?.index===index||!slots[index])return;
 stopReloadSound();reloading=reloadTotal=0;
 weaponSwap={index,elapsed:0,swapped:false};
 sound(410,.08,'triangle');hud();
}
function updateWeaponSwap(dt){
 if(!weaponSwap)return;
 weaponSwap.elapsed+=dt;
 if(!weaponSwap.swapped&&weaponSwap.elapsed>=.14){
   const {index}=weaponSwap;
   slots[active]={weapon,ammo,reserve,packed};
   active=index;
   ({weapon,ammo,reserve,packed}=slots[index]);
   weaponSwap.swapped=true;
   sound(555,.065,'triangle');hud();
 }
 if(weaponSwap.elapsed>=.34)weaponSwap=null;
}
// ---- Perk drinks: buying a perk hands the player a bottle in its colour; the effect only lands after the last gulp ----
const brews={
 0:{color:'d8323f',deep:'8e1622',cap:'f0c75a',label:'f4e6d0',icon:'♥',tag:'Vida máxima 160',shape:'cola'},
 1:{color:'35b862',deep:'1b6e39',cap:'e8eef0',label:'eaf6e0',icon:'⟳',tag:'Recarga 45% mais rápida',shape:'cola'},
 4:{color:'eea12f',deep:'9c5d10',cap:'4a3020',label:'fff1d2',icon:'⁑',tag:'Dois projéteis por bala',shape:'stubby'},
 5:{color:'9b55d6',deep:'54247e',cap:'d8b45a',label:'efe2fb',icon:'♞',tag:'Terceiro slot de arma',shape:'flask'},
 6:{color:'3fa6ec',deep:'1a5a8c',cap:'f4f4f4',label:'e4f2fc',icon:'✚',tag:'Volta do chão uma vez',shape:'cola'},
 7:{color:'27c2ad',deep:'11685c',cap:'e8d06a',label:'ddf8f2',icon:'»',tag:'Stamina máxima 155',shape:'vial'},
 8:{color:'7fe08f',deep:'2f7a3c',icon:'☣',tag:'Três cargas de spray'},
 9:{color:'7d9fe0',deep:'34508c',icon:'⛨',tag:'25% menos dano'},
 10:{color:'8fd6f0',deep:'2f6f8a',icon:'◈',tag:'Cinco granadas de pulso'}
};
const drinkable=id=>!!brews[id]?.shape;
const drinkDuration=2.05,drinkGulp=1.42;
let drink=null;
function grantPerk(id){
 perks.add(id);
 if(id===0)maxHP=hp=160;if(id===7)stamina=maxStamina();
 if(id===antiCreeperId)antiCreeperCharges=3;
 if(id===grenadeId)grenades=grenadeLimit();
 showPerkIntro(id);hud();
}
function startDrink(id){
 stopReloadSound();reloading=reloadTotal=0;aimed=false;
 drink={id,t:0,popped:false,granted:false,gulps:0};
 tell(offers[id].name+' · bebendo…',1.3);
}
function updateDrink(dt){
 if(!drink)return;
 const before=drink.t;drink.t+=dt;const t=drink.t;
 if(before<.56&&t>=.56){sound(1250,.05,'square');sound(620,.09,'triangle')}
 for(let k=0;k<3;k++){const g=.98+k*.15;if(before<g&&t>=g)sound(150-k*12,.11,'sine')}
 if(!drink.granted&&t>=drinkGulp){drink.granted=true;grantPerk(drink.id);sound(990,.18);sound(1480,.24,'triangle')}
 if(before<1.62&&t>=1.62)sound(240,.07,'triangle');
 if(t>=drinkDuration)drink=null;
}
// How far the weapon is pushed down out of view while drinking (0..1).
function drinkLowered(){
 if(!drink)return 0;
 return span(drink.t,0,.26)*(1-span(drink.t,1.58,1.98));
}
// Bottle path: [time, base position, axis from the base to the neck]. The neck swings towards the mouth to drink.
// No gole o gargalo aponta pra boca (logo abaixo e à frente da câmera) e o fundo da garrafa sobe na frente da vista.
const bottleKeys=[[.16,[.36,-1.0,.56],[-.25,1,.05]],[.44,[.21,-.37,.55],[-.06,1,0]],[.64,[.19,-.35,.53],[-.03,1,-.04]],
 [.92,[.15,.15,.52],[-.24,-.64,-.73]],[1.40,[.14,.17,.50],[-.22,-.68,-.70]],[1.68,[.48,-.85,.55],[.4,.6,-.4]]];
function bottlePose(t){
 const k=bottleKeys;let base=k[0][1],axis=k[0][2];
 if(t>k[k.length-1][0]){base=k[k.length-1][1];axis=k[k.length-1][2]}
 else for(let i=1;i<k.length;i++)if(t<=k[i][0]&&t>k[0][0]){
   const a=k[i-1],b=k[i],u=easeMotion((t-a[0])/(b[0]-a[0]));
   base=lerp3(a[1],b[1],u);axis=lerp3(a[2],b[2],u);break;
 }
 return {base,axis:norm3(axis)};
}
function drawBottle(){
 if(!drink||drink.t<.16||drink.t>1.68)return;
 const geom=[];layer=geom;
 const t=drink.t,b=brews[drink.id],{base}=bottlePose(t);let {axis}=bottlePose(t);
 if(t>.92&&t<1.40)axis=norm3(add3(axis,[0,Math.sin((t-.92)*TAU/.16)*.06,0]));
 const shape=b.shape,r=shape==='flask'?.072:shape==='stubby'?.062:shape==='vial'?.038:.05;
 const h=shape==='flask'?.13:shape==='stubby'?.15:shape==='vial'?.23:.21;
 const neckR=shape==='vial'?.017:.02,neckL=shape==='stubby'?.05:.075;
 const level=1-span(t,.95,1.38),tipped=axis[1]<-.2,glass='3d4a55';
 const up=[0,1,0],at=y=>[0,y,0];
 // Liquid sits at whichever end points down.
 const lo=tipped?h*(1-level):0,hi=tipped?h:h*level;
 if(shape==='flask'){
   blob(0,h*.5,0,r,h*.55,r,level>.02?b.color:glass,10,6);
   if(level>.02)blob(0,h*.5+(tipped?.01:-.01),0,r*.82,h*.44,r*.82,b.deep,8,4);
 }else{
   if(lo>0)limb(at(0),at(lo),r,r,glass,10);
   if(hi>lo+.002)limb(at(lo),at(hi),r,r,b.color,10);
   if(hi<h)limb(at(hi),at(h),r,r,glass,10);
   limb(at(0),at(.012),r*1.03,r*1.03,b.deep,10);
   limb(at(h*.36),at(h*.68),r*1.06,r*1.06,b.label,10);
   limb(at(h*.47),at(h*.57),r*1.08,r*1.08,b.color,10);
   limb(at(h*.60),at(h*.64),r*1.075,r*1.075,b.deep,10);
 }
 const shoulder=shape==='flask'?h*1.02:h;
 limb(at(shoulder),at(shoulder+.045),shape==='flask'?neckR*1.4:r,neckR,tipped&&level>.02?b.color:glass,10);
 limb(at(shoulder+.045),at(shoulder+.045+neckL),neckR,neckR*1.05,tipped&&level>.02?b.color:glass,8);
 const top=shoulder+.045+neckL;
 limb(at(top-.008),at(top+.004),neckR*1.35,neckR*1.35,b.deep,8);
 if(t<.56)limb(at(top),at(top+.022),neckR*1.4,neckR*1.3,b.cap,10);
 // Glass highlight streak.
 face([[-r*.55,h*.12,-r*.86],[-r*.35,h*.12,-r*.95],[-r*.35,h*.9,-r*.95],[-r*.55,h*.9,-r*.86]],'ffffff',1.15);
 // Mão de bolinha com luva (igual às das armas) segurando o corpo da garrafa.
 blob(r+.045,h*.30,-.005,.068,.074,.066,'33363c',9,5);
 blob(r+.03,h*.30+.03,-.035,.04,.032,.04,'4a4f58',7,4);
 limb(at(h*.30-.075).map((v,i)=>v+[r+.06,0,-.005][i]),at(h*.30-.11).map((v,i)=>v+[r+.07,0,-.005][i]),.058,.056,'1d1f23',8);
 const R=[1,-.6,.2],side=norm3(add3(R,axis,-(R[0]*axis[0]+R[1]*axis[1]+R[2]*axis[2])));
 const depthAxis=[side[1]*axis[2]-side[2]*axis[1],side[2]*axis[0]-side[0]*axis[2],side[0]*axis[1]-side[1]*axis[0]];
 const place=v=>[base[0]+side[0]*v[0]+axis[0]*v[1]+depthAxis[0]*v[2],base[1]+side[1]*v[0]+axis[1]*v[1]+depthAxis[1]*v[2],base[2]+side[2]*v[0]+axis[2]*v[1]+depthAxis[2]*v[2]];
 for(const part of geom)part.v=part.v.map(place);
 const cuff=place([r+.07,h*.30-.11,-.005]);
 const elbow=[cuff[0]+.34,cuff[1]-.55,Math.max(.32,cuff[2]-.12)];
 limb(elbow,cuff,.074,.06,'46546b',8);
 // The cap pops off with a flick and spins away.
 if(t>=.56&&t<1.1){
   const k=t-.56,neck=place(at(top));
   const c=[neck[0]+.55*k,neck[1]+1.5*k-4.9*k*k,neck[2]+.25*k],s=.024;
   blob(c[0],c[1],c[2],s,s*.6,s,b.cap,6,3);
 }
 projectLayer(geom);
}
function showPerkIntro(id){
 const el=$('perkIntro'),b=brews[id];
 if(!el||!b)return;
 el.style.setProperty('--perk','#'+b.color);el.style.setProperty('--perk-deep','#'+b.deep);
 const icon=HUD_PERK_ICON[id];
 el.querySelector('i').innerHTML=icon?hudIcon(icon):b.icon;
 el.querySelector('strong').textContent=offers[id].name.toUpperCase();
 el.querySelector('em').textContent=b.tag;
 el.classList.remove('active');void el.offsetWidth;el.classList.add('active');
}
function playRevive(){
 const effect=$('reviveEffect'),arena=$('arena');
 effect.classList.remove('active');arena.classList.remove('reviving');void effect.offsetWidth;
 effect.classList.add('active');arena.classList.add('reviving');
 sound(70,.5,'sine');setTimeout(()=>{sound(523,.16,'triangle');sound(784,.3,'triangle')},620);setTimeout(()=>sound(1046,.4),900);
 const y=floorHeight(cam.x,cam.z)+.08;
 for(let i=0;i<3;i++)fx.push({x:cam.x,y:y+i*.25,z:cam.z,r:3.2+i*1.4,t:.55+i*.12,life:.55+i*.12,color:i?'9fe3ff':'e9fbff',ring:true});
}
function buy(){
 if(mode!=='live'||!near)return;
 if(near.fixture){activateFixture(near);return}
 const id=near.id;
 if(id===grenadeId&&perks.has(grenadeId)){
   if(grenades>=grenadeLimit()){tell('Granadas cheias');return}
   if(points<pulseRefillCost){tell('Faltam '+(pulseRefillCost-points)+' pontos');return}
   points-=pulseRefillCost;grenades=grenadeLimit();tell('Granadas repostas');hud();return;
 }
 if(drink)return;
 if(castleBuy(id))return;
 if(id===3&&weaponSwap)return;
 if(id===2&&boxDraw){if(boxDraw.phase==='ready')takeBoxWeapon();else if(boxDraw.phase==='spin')tell('A caixa está girando');else if(boxDraw.phase!=='close')tell('A caixa está mudando de lugar');return}
 if(id===3){
   if(packed){tell('Arma já melhorada');return}
   if(points<packCost){tell('Faltam '+(packCost-points)+' pontos');return}
   points-=packCost;packed=true;ammo=magazineCapacity();reserve=Math.max(reserve,baseReserve(weapon)*2);stopReloadSound();reloading=reloadTotal=0;tell(specials[weapon],2);sound(880,.3);hud();return;
 }
 const {name,cost}=offers[id];
 if(perks.has(id)){tell(id===daggerId?'A adaga já é tua':'Melhoria ativa');return}
 if(points<cost){tell('Faltam '+(cost-points)+' pontos');return}
 points-=cost;
 if(id===2){
   const owned=new Set([weapon,...slots.flatMap((slot,index)=>slot&&index!==active?[slot.weapon]:[])]);
   const choices=boxPool.filter(value=>!owned.has(value));
   const selected=!owned.has(5)&&Math.random()<.045?5:choices[Math.floor(Math.random()*choices.length)];
   boxRolls++;
   const joker=boxRolls>=3&&Math.random()<.3;
   boxDraw={phase:'spin',t:0,selected,shown:boxPool[Math.floor(Math.random()*boxPool.length)],nextFlip:0,joker,paid:cost};
   tell('Caixa girando…',1.45);
 }else{
   if(drinkable(id))startDrink(id);
   else{grantPerk(id);tell(name+' ativa')}
 }
 sound(880,.22);hud();
}
// ---- Caixa surpresa: the lid opens, weapons flicker as they rise out of the chest and slow down
// until one stays floating. The player has a few seconds to grab it before it sinks back. ----
const boxPool=[1,2,3,4,6,7,8,9,flameId,sawId];
const boxSpin=3.1,boxOffer=7.5,boxClose=.45,jokerSink=4.6,jokerRise=1.4;
// Places the chest can teleport to after a golden snake: the start square, the inner ring road,
// behind the School and the Station, and the north corners near the Chapel.
const boxSites=[[0,-9.72,0],[-20,-6,Math.PI],[-30,-35,0],[30,-35,0],[-40,30,0],[40,30,0],[20,-6,Math.PI]];
let boxRolls=0,boxSiteIndex=0;
function moveChest(index){
 if(index===undefined){
   const options=boxSites.map((_,i)=>i).filter(i=>i!==boxSiteIndex&&chestSiteOpen(i));
   index=options[Math.floor(Math.random()*options.length)];
 }
 const [x,z,yaw]=boxSites[index];
 chestSite.yaw=yaw;
 boxSiteIndex=index;boxRolls=0;
 chestSite.bounds.open=true;
 chestSite.x=x;chestSite.z=z;
 const saved=blockers;blockers=mapBlockers;chestSite.bounds=hitbox(x,z,1.32,.86,.82);blockers=saved;
 Object.assign(chestSite.label,{x,z});
 Object.assign(chestSite.light,{x,z});lightMap=null;
 resetNavigation();
}
const boxBlurb={
 [flameId]:'Lança-chamas de curto alcance. Queima todas as cobras no cone e deixa elas pegando fogo.',
 [sawId]:'Dispara serras que cortam todas as cobras em linha e ricocheteiam nas paredes.',
 5:'Rara! Plasma com dano em área.'
};
function takeBoxWeapon(){
 const selected=boxDraw.selected,cap=guns[selected].cap;
 const startingReserve=baseReserve(selected);
 const empty=Array.from({length:slotLimit()},(_,index)=>index).find(index=>index!==active&&!slots[index]);
 const slot=empty??active;
 boxDraw={phase:'close',t:0,selected,lift:boxDraw.lift};
 if(slot===active){stopReloadSound();weapon=selected;ammo=cap;reserve=startingReserve;packed=false;reloading=reloadTotal=0;weaponSwap={index:slot,elapsed:.14,swapped:true}}
 else {slots[slot]={weapon:selected,ammo:cap,reserve:startingReserve,packed:false};equipSlot(slot)}
 tell(guns[selected].name+' na mão',1.2);sound(660,.08,'triangle');sound(990,.14,'triangle');
 hud();
}
function boxLift(){
 // Height of the floating weapon above the chest lid line.
 if(!boxDraw)return 0;
 const {phase,t}=boxDraw;
 if(phase==='spin')return .62*easeMotion(t/boxSpin*1.35);
 if(phase==='ready')return .62+.04*Math.sin(t*2.4)-.5*easeMotion((t-(boxOffer-3.2))/3.2);
 return (boxDraw.lift??0)*(1-easeMotion(t/.3));
}
function animateBox(dt){
 if(!boxDraw)return;
 boxDraw.t+=dt;
 if(boxDraw.phase==='spin'){
   const u=boxDraw.t/boxSpin;
   if(boxDraw.t>=boxDraw.nextFlip&&u<.97){
     // Flicker between weapons, slowing down towards the end.
     let next=boxDraw.shown;
     while(next===boxDraw.shown)next=[...boxPool,5][Math.floor(Math.random()*(boxPool.length+1))];
     boxDraw.shown=next;
     boxDraw.nextFlip=boxDraw.t+mix(.06,.32,u*u);
     sound(520+Math.random()*260,.035,'square');
   }
   if(boxDraw.t>=boxSpin&&boxDraw.joker){
     points+=boxDraw.paid;hud();
     boxDraw={phase:'joker',t:0,lift:boxDraw.lift};
     tell('COBRA DOURADA! A caixa vai mudar de lugar · pontos devolvidos',3);
     sound(180,.5,'sawtooth');sound(92,.7,'square');
   }else if(boxDraw.t>=boxSpin){
     Object.assign(boxDraw,{phase:'ready',t:0,shown:boxDraw.selected});
     tell(guns[boxDraw.selected].name+' · E para pegar',2);sound(1010,.25);sound(1520,.18,'triangle');
   }
 }else if(boxDraw.phase==='ready'){
   if(boxDraw.t>=boxOffer){
     boxDraw={phase:'close',t:0,selected:boxDraw.selected,lift:boxLift(),lost:true};
     tell('A caixa levou a arma de volta',1.4);sound(220,.3,'sawtooth');
   }
 }else if(boxDraw.phase==='joker'){
   const t=boxDraw.t,before=t-dt;
   if(Math.floor(before*2.6)!==Math.floor(t*2.6)&&t<2.2)sound(2400+Math.random()*900,.09,'sawtooth');
   if(before<2.7&&t>=2.7)sound(70,1.6,'sawtooth');
   if(t>=jokerSink){moveChest();boxDraw={phase:'rise',t:0};sound(330,.3,'triangle');sound(660,.5,'triangle')}
 }else if(boxDraw.phase==='rise'){
   if(boxDraw.t>=jokerRise)boxDraw=null;
 }else if(boxDraw.t>=boxClose){boxDraw=null;sound(140,.12,'triangle')}
 if(boxDraw&&boxDraw.phase!=='close'&&boxDraw.phase!=='joker'&&boxDraw.phase!=='rise')boxDraw.lift=boxLift();
}
function landingWave(){
 boostLanding=false;
 for(const e of [...mobs]){
   const dx=e.x-cam.x,dz=e.z-cam.z,d=Math.hypot(dx,dz);
   const rise=floorHeight(e.x,e.z)-jumpHeight;
   if(d>6||Math.abs(rise)>1.5||d>.01&&rayBlock([cam.x,jumpHeight+.55,cam.z],[dx/d,0,dz/d])<d)continue;
   if(!damage(e,8*(1-d/8))){e.pushX=dx/(d||1);e.pushZ=dz/(d||1);e.shove=3.2}
 }
 fx.push({x:cam.x,y:floorHeight(cam.x,cam.z)+.12,z:cam.z,r:6,t:.54,life:.54,color:'8eeeff',ring:true});
 sound(65,.36,'sawtooth');
}
let velocityX=0,velocityZ=0,jumpHeight=0,jumpSpeed=0,landing=0,cameraRoll=0,sprintBlend=0,turnLean=0;
const slideDuration=.79,dashBaseSpeed=16.2,momentumLimit=29;
let slideTime=0,slideCooldown=0,slideBlend=0,slideX=0,slideZ=0,slideSpeed=0;
let dashTime=0,dashCooldown=0,dashBlend=0,dashX=0,dashZ=0,dashSpeed=0;
let queuedJump=0,hopGrace=0,jumpTouch=false,onGround=true;
function bindCode(action){return (typeof HissUI!=='undefined'?HissUI.cfg().binds?.[action]:null)||({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft',jump:'Space',knife:'KeyV',kick:'KeyB',grenade:'KeyG',dash:'KeyX',slide:'KeyC',reload:'KeyR',use:'KeyE',light:'KeyF',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',lookLeft:'ArrowLeft',lookRight:'ArrowRight'})[action]}
function bindDown(action){const code=bindCode(action);return !!keys[code]||(action==='run'&&keys.ShiftRight)}
function movementInput(){
 return {
   x:(bindDown('right')?1:0)-(bindDown('left')?1:0)+stick.x,
   z:(bindDown('forward')?1:0)-(bindDown('back')?1:0)+stick.z
 };
}
function dash(){
 const fromSlide=slideTime>0;
 if(mode!=='live'||(dashCooldown>0&&!fromSlide)||stamina<22)return;
 const {x,z}=movementInput(),length=Math.hypot(x,z);
 const heading=cam.yaw+Math.atan2(x,z);
 dashX=length>.05?Math.sin(heading):fromSlide?slideX:Math.sin(cam.yaw);
 dashZ=length>.05?Math.cos(heading):fromSlide?slideZ:Math.cos(cam.yaw);
 const carry=Math.max(0,velocityX*dashX+velocityZ*dashZ);
 dashSpeed=clamp(carry*(fromSlide?1.30:1.14),dashBaseSpeed,momentumLimit);
 velocityX=dashX*dashSpeed;velocityZ=dashZ*dashSpeed;
 dashTime=.18;dashCooldown=.39;slideTime=0;stamina-=22;
 sound(177,.18,'triangle');
}
function slide(){
 const sprintHeld=bindDown('run')||runTouch;
 const speed=Math.hypot(velocityX,velocityZ);
 const fromDash=dashTime>0;
 if(mode!=='live'||(!sprintHeld&&!fromDash)||aimed||!onGround||slideCooldown||
    (!fromDash&&speed<3.7)||stamina<12)return;
 slideX=fromDash?dashX:velocityX/speed;slideZ=fromDash?dashZ:velocityZ/speed;
 slideSpeed=clamp(speed*(fromDash?1.08:1.25),10.2,momentumLimit);
 velocityX=slideX*slideSpeed;velocityZ=slideZ*slideSpeed;
 slideTime=slideDuration;slideCooldown=.86;dashTime=0;stamina-=12;
 sound(135,.29,'triangle');
}
function jump(){
 if(mode!=='live')return;
 if(!onGround){queuedJump=.15;return}
 if(slideTime>0&&Math.hypot(velocityX,velocityZ)<7.1){
   velocityX=slideX*7.1;velocityZ=slideZ*7.1;
 }
 queuedJump=hopGrace=0;slideTime=0;onGround=false;jumpSpeed=5.7;
}
function steerMomentum(dt,x,z,n,speed){
 if(n<=.03)return;
 const current=Math.hypot(velocityX,velocityZ),desired=cam.yaw+Math.atan2(x,z);
 const heading=current<.05?desired:Math.atan2(velocityX,velocityZ);
 const turn=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));
 const angle=heading+clamp(turn,-2.55*dt,2.55*dt);
 const pace=current+clamp(speed*Math.min(n,1)-current,0,16*dt);
 velocityX=Math.sin(angle)*pace;velocityZ=Math.cos(angle)*pace;
}
function movePlayer(dt,x,z,n,running,speed){
 const airborne=!onGround;
 const dashing=dashTime>0,sliding=slideTime>0&&!airborne;
 const blend=1-Math.exp(-(n>.03?33:28)*dt);
 dashCooldown=Math.max(0,dashCooldown-dt);
 slideCooldown=Math.max(0,slideCooldown-dt);
 dashBlend=mix(dashBlend,dashing?1:0,1-Math.exp(-24*dt));
 slideBlend=mix(slideBlend,sliding?1:0,1-Math.exp(-16*dt));
 if(dashing){
   velocityX=dashX*dashSpeed;velocityZ=dashZ*dashSpeed;
   dashTime=Math.max(0,dashTime-dt);
   if(!dashTime&&!airborne)hopGrace=.12;
 }else if(sliding){
   const glideSpeed=mix(3.9,slideSpeed,(slideTime/slideDuration)**.65);
   velocityX=slideX*glideSpeed;velocityZ=slideZ*glideSpeed;
   slideTime=Math.max(0,slideTime-dt);
 }else if(airborne||hopGrace>0){
   steerMomentum(dt,x,z,n,speed);
 }else{
   const scale=speed/Math.max(1,n),cos=Math.cos(cam.yaw),sin=Math.sin(cam.yaw);
   velocityX=mix(velocityX,(x*cos+z*sin)*scale,blend);
   velocityZ=mix(velocityZ,(z*cos-x*sin)*scale,blend);
 }
 hopGrace=Math.max(0,hopGrace-dt);
 const oldX=cam.x,oldZ=cam.z,oldFloor=floorHeight(oldX,oldZ);
 move(cam,velocityX*dt,velocityZ*dt,.32);
 const floor=floorHeight(cam.x,cam.z);
 if(onGround&&oldFloor-floor>.18+Math.hypot(cam.x-oldX,cam.z-oldZ)*.8)onGround=false;
 if(onGround)jumpHeight=floor;
 const movedX=cam.x-oldX,movedZ=cam.z-oldZ;
 const distance=Math.hypot(movedX,movedZ);
 if(dt>0){
   if(Math.abs(movedX)<Math.abs(velocityX*dt)*.9)velocityX=movedX/dt;
   if(Math.abs(movedZ)<Math.abs(velocityZ*dt)*.9)velocityZ=movedZ/dt;
   if(distance<dt*.7){if(sliding)slideTime=0;if(dashing)dashTime=0}
 }
 sprintBlend=mix(sprintBlend,running&&!airborne?1:0,1-Math.exp(-12*dt));
 walk=mix(walk,!airborne&&!sliding&&!dashing&&distance>.001?Math.min(1,distance/(dt*2)):0,blend);
 if(!airborne)step+=distance*mix(2.35,2.9,sprintBlend);
 if(!onGround){
   jumpSpeed-=17*dt;jumpHeight+=jumpSpeed*dt;
   if(jumpHeight<=floor&&jumpSpeed<=0){
     jumpHeight=floor;jumpSpeed=0;onGround=true;hopGrace=.12;
     landing=boostLanding?.32:.17;
     if(boostLanding)landingWave();else sound(103,.12,'triangle');
     if(queuedJump>0||bindDown('jump')||jumpTouch)jump();
   }
 }
 queuedJump=Math.max(0,queuedJump-dt);
 landing*=Math.exp(-12*dt);
 turnLean*=Math.exp(-10*dt);
 const tilt=clamp(x,-1,1)*.052+turnLean+slideBlend*.082;
 cameraRoll=mix(cameraRoll,(tilt+Math.sin(step*.5)*walk*.018+kick*recoilByWeapon[weapon]*.14)*(1-zoom*.68),1-Math.exp(-12*dt));
 const bob=Math.sin(step)*walk*mix(.035,.086,sprintBlend)*(1-zoom*.68);
 cam.y=1.83+jumpHeight+bob-landing-slideBlend*.74-crouchBlend*crouchDrop;
}
function retroColors(){
 const green=bloodMoon?.64:1,blue=bloodMoon?.70:1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=y*width+x,p=pixels[i],d=(x&1)*4+(y&1)*2;
   const r=Math.min(255,((p&255)+d)&~7),g=Math.min(255,((p>>8&255)*green+d)&~7),b=Math.min(255,((p>>16&255)*blue+d)&~7);
   pixels[i]=(255<<24)|(b<<16)|(g<<8)|r;
 }
}
function update(dt){clock+=dt;damageFlash=Math.max(0,damageFlash-dt);hitFlash=Math.max(0,hitFlash-dt);$('hitmarker').hidden=!hitFlash;if(mode!=='live')return;recoverRecoil(dt);updatePunch(dt);animateBox(dt);updateWeaponSwap(dt);updateProjectiles(dt);updateFlames(dt);updateElectricFields(dt);updateMelee(dt);updateCrouch(dt);updateParry(dt);updateDrink(dt);updateDistricts(dt);updateCastle(dt);updateGore(dt);updateToss(dt);updateFire(dt);for(const puff of smoke)puff.t+=dt;smoke=smoke.filter(puff=>puff.t<puff.life);
 for(const drop of blood)drop.t+=dt;
 blood=blood.filter(drop=>drop.t<drop.life);zoom=mix(zoom,aimed&&!drink&&!reloading&&!weaponSwap&&!dashTime&&!slideTime&&!bootTime&&!knifeTime&&!boltCycling()?1:0,Math.min(1,dt*14));let turn=(bindDown('lookRight')?1:0)-(bindDown('lookLeft')?1:0);cam.yaw+=turn*dt*1.8;const {x,z}=movementInput();let n=Math.hypot(x,z),run=!aimed&&n>.1&&(bindDown('run')||runTouch)&&stamina>1&&!slideTime&&!dashTime&&onGround&&!crouchHeld;
stamina=clamp(stamina+(run?-17:dashTime?0:17*(typeof staminaRecoveryMultiplier==='function'?staminaRecoveryMultiplier():1))*dt,0,maxStamina());$('energy').style.width=(stamina/maxStamina()*100)+'%';let speed=(aimed?2.2:run?6.2:3.45)*(weapon===lmgId?.90:1)*(crouching()?crouchSpeed:1);
movePlayer(dt,x,z,n,run,speed);recoverHealth(dt);
cool=Math.max(0,cool-dt);kick=Math.max(0,kick-dt*7);inv=Math.max(0,inv-dt);if(reloading>0){reloading=Math.max(0,reloading-dt);if(pumpLoad&&weapon===7)updatePumpLoad();if(!reloading){stopReloadSound();reloadTotal=0;if(pumpLoad)pumpLoad=null;else{const count=Math.min(magazineCapacity()-ammo,reserve);ammo+=count;reserve-=count}hud()}}if(held||touchFire)fire();
if(announcement>0&&(announcement-=dt)<=0)tell('',0);updateEmbers(dt);if(spawnLeft){spawnDelay-=dt;if(spawnDelay<=0&&mobs.length<(redWave?6:aliveCap(round)+(bloodMoon?4:0))){if(spawn())spawnLeft--;spawnDelay=redWave?Math.max(.9,1.8-round*.04):spawnGap(round)*(bloodMoon?.8:1)}}else if(!mobs.length&&!bossPending){if(!interlude){interlude=breather(round);grenades=Math.min(grenadeLimit(),grenades+1);hp=Math.min(maxHP,hp+15);tell(interlude>3?(bossRound(round)?'TRÉGUA! ':'Onda concluída! ')+'+1 granada · próxima em '+Math.ceil(interlude)+' s':'Onda concluída! +1 granada',2.7);hud()}else{const before=Math.ceil(interlude);if((interlude-=dt)<=0){round++;beginRound()}else if(before<=10&&before>3&&Math.ceil(interlude)<before&&announcement<=0)tell('Próxima onda em '+Math.ceil(interlude)+' s',.9)}}
if(bossPending>0&&(bossPending-=dt)<=0)bossPending=summonBoss()?0:.5;
recoverStragglers();
updateBossWaves(dt);updateBossHud();
if(insta>0||doublePoints>0||freezeTime>0){
 const wasFrozen=freezeTime>0;
 insta=Math.max(0,insta-dt);doublePoints=Math.max(0,doublePoints-dt);freezeTime=Math.max(0,freezeTime-dt);
 if(wasFrozen&&!freezeTime){tell('As cobras descongelaram',1.2);sound(330,.2,'triangle')}
 renderPowerHud();
}
nukeFlash=Math.max(0,nukeFlash-dt);
for(const drop of drops){
 drop.time-=dt;
 if(drop.time>0&&Math.hypot(cam.x-drop.x,jumpHeight-floorHeight(drop.x,drop.z),cam.z-drop.z)<1.25)collectDrop(drop);
}
drops=drops.filter(drop=>drop.time>0);
for(let e of [...mobs]){chase(e,dt);if(mode!=='live')return}
for(let shot of venom){
 shot.t+=dt;
 if(shot.t>=shot.duration&&shot.reflected){reflectedBlast(shot);continue}
 if(shot.t>=shot.duration){fx.push({x:shot.x,y:floorHeight(shot.x,shot.z)+.22,z:shot.z,t:.48,life:.48,r:2.15,color:'66c6fa'});
 if(hazardDistance(shot.x,floorHeight(shot.x,shot.z)+.35,shot.z)<2.15)wound('Veneno em área',34);sound(165,.18)}
}
venom=venom.filter(s=>s.t<s.duration);if(mode!=='live')return;
updateGrenades(dt);
for(const f of fx)f.t-=dt;
fx=fx.filter(f=>f.t>0);
showNearbyOffer();
}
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
 return {name:'Torreta',cost:1250,desc:'Ativa a torreta do segundo andar por 22 s. Dispara nas cobras que estiverem à vista.',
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
 sound(535,.18,'triangle');tell(offer.name+' · ativado',1.4);hud();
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
         if(spawnProgress(enemy)<1)continue;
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
 else if(near.id===3){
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
   sound(bomb.upgraded?86:115,.36,'sawtooth');
   if(defeated)tell('Granada · '+defeated+' abatida'+(defeated===1?'':'s'));
   hud();
 }
 bombs=bombs.filter(bomb=>bomb.t>0);
}
function details(){layer=map;
 // Escola (sudoeste)
 ground(-28.8,-23.7,32.4,30.6,'3b3833',.004);ground(-34,-4,22.2,8.6,'3b3833',.004);
 for(const [x,z,w,d] of [[-35,-13.5,12,7]]){ground(x,z,w,d,'5a4030',.01);ground(x,z,w-.4,.08,'cfc2a0',.02);ground(x,z,.08,d-.4,'cfc2a0',.02)}
 bigBuilding(-30,-25,12,12,6.4,'5b4a40','3a3432','ESCOLA');
 lookout(-1);
 facingNorth(-18.45,()=>shop(-26,-18.45,6,'7cb8da','REVIVE • '+offers[6].cost));
 elevate(3.2,()=>shop(-42,-10.2,grenadeId,'91c3dc','GRANADAS DE PULSO • '+offers[10].cost));
 bus(-21,-37.55);
 tree(-44.55,-31,1.25);tree(-30,-38.55,1.2);
 lamp(-45.4,-28,5,-1);lamp(-12.6,-31,5,1);
 for(const [x,z] of [[-43.2,-37.2],[-38.5,-5],[-14.4,-37.6],[-27.5,-37],[-43.2,-1.2],[-24.8,-1.4]])manhole(x,z,'sw');

 // Posto (sudeste)
 ground(28.8,-23.7,32.4,30.6,'2c3036',.004);ground(34,-4,22.2,8.6,'2c3036',.004);
 bigBuilding(30,-25,12,12,6,'464b52','2b2e33','OFICINA DO POSTO','garage');
 facingNorth(-18.45,()=>shop(34,-18.45,vestId,'87a9dc','COLETE • '+offers[9].cost));
 elevate(3.2,()=>shop(42,-10.2,7,'77c8bc','STAMINA+ • 800'));
 lookout(1);
 box(19,0,-13.5,4.4,.9,1.4,'5b5e64');box(19,.9,-13.5,1,1.6,.6,'b84a3a');hitbox(19,-13.5,4.4,1.4,2.5);
 box(19,4.6,-13.5,8,.35,6,'d8d2c4');box(19,0,-13.5,.5,4.6,.5,'7a7d82');
 addLight(19,4,-13.5,'eaf4ff',7.5,.8);
 car(28,-12.6,true,'3d5a4f');car(17.6,-31,false,'59494f');
 tree(44.55,-31,1.25);tree(30,-38.55,1.2);
 lamp(45.4,-28,5,1);lamp(12.6,-31,5,-1);
 for(const [x,z] of [[43.2,-37.2],[38.5,-5],[14.4,-37.6],[22,-37.6],[43.2,-1.2],[24.8,-1.4]])manhole(x,z,'se');

 // Portões compráveis
 addDoor('Escola',-12.3,-16.5,.6,6,1000,['start','sw']);
 addDoor('Posto',12.3,-16.5,.6,6,1000,['start','se']);
 addDoor('Capela',0,23.3,6,.6,1250,['start','north']);

 // Setores fechados ligam o sul ao norte pelo lado de fora
 addDistrict('Subestação',-33.95,8,'90b2a6');
 addDistrict('Oficina',33.95,8,'b5ae83');
 districts[0].links=['sw','north'];districts[0].inner='dw';
 districts[1].links=['se','north'];districts[1].inner='de';
 for(const s of [-1,1]){
   hedge(s*43.93,8,2.15,15.6,2.4);hedge(s*23.98,8,2.15,15.6,2.4);
   hitbox(s*42.25,8,.9,13.6,2.4);
   manhole(s*27.2,13.6,s<0?'dw':'de');
   addLight(s*33.95,3,8,'9fe0c8',6,.5);
 }

 // Capela e cemitério (norte)
 ground(0,31.3,90.8,15.4,'1e2a1f',.004);ground(-34,19.7,22.2,7.8,'1e2a1f',.004);ground(34,19.7,22.2,7.8,'1e2a1f',.004);
 ground(0,27,3.4,7.4,'4a453d',.01);ground(0,25.6,80,2.4,'3a3631',.009);
 chapel(0,35.5);
 shop(0,29.3,3,'7797db','PACK-A-PUNCH • '+packCost);
 shop(-16,38.55,4,'e0a24e','DOUBLE BULLETS • '+offers[4].cost);
 shop(16,38.55,5,'a780bd','BULL POTION • '+offers[5].cost);
 graveyard(-16,31,10,5);graveyard(16,31,10,5);
 shed(-34,30.5,7,4.5);shed(34,30.5,7,4.5);
 for(const [x,z] of [[-44.55,26],[44.55,26],[-26,38.6],[26,38.6]])tree(x,z,1.2);
 lamp(-23,23.3,4.6,1);lamp(23,23.3,4.6,-1);lamp(-45.4,34,5,-1);lamp(45.4,34,5,1);
 for(const [x,z] of [[-43.2,37.4],[43.2,37.4],[-43.2,17.6],[43.2,17.6],[-24.6,37.5],[24.6,37.5],[-9.4,37.6],[9.4,37.6],[-12,25.4],[12,25.4]])manhole(x,z,'north');
}
const mascots=[{x:-2.7,z:-11.4,heading:-2.40,type:0,phase:.4},{x:4.55,z:-7.6,heading:-2.68,type:2,phase:2},{x:.9,z:1,type:1,phase:3.4}];
function easeMotion(value){
 const t=clamp(value,0,1);
 return t*t*(3-2*t);
}
function drawKnife(){
 const time=knifeDuration-knifeTime;
 const load=easeMotion(time/.078),slash=easeMotion((time-.078)/.138),recover=easeMotion((time-.24)/.20);
 const x=mix(.56+load*.14,-.34,slash)+recover*.72;
 const y=-.48+.26*Math.sin(Math.PI*slash)-recover*.26;
 const z=.67+Math.sin(Math.PI*slash)*.35;
 const angle=mix(.92,-.82,slash),sin=Math.sin(angle),cos=Math.cos(angle);
 const point=(a,b)=>[x+a*cos-b*sin,y+b*.55,z+a*sin+b*cos];
 const dagger=perks.has(daggerId),L=dagger?1.75:1;
 const blade=[point(-.041,.16),point(-.046,.16+.24*L),point(0,.16+.38*L),point(.040,.16+.22*L),point(.038,.16)];
 const edge=blade.map(([px,py,pz])=>[px,py-.017,pz]);
 face(blade,dagger?'b3122e':'cedee2',1);face(edge,dagger?'5a0a18':'81939a',1);
 face([blade[0],blade[1],blade[2],edge[2],edge[1],edge[0]],dagger?'ff5a6a':'edf6fa',1);
 if(dagger){face([point(-.12,.15),point(.12,.15),point(.12,.18),point(-.12,.18)],'d8a23a',1.1);blob(...point(0,.11),.025,.025,.025,'d8a23a',5,3)}
 if(slash>.05&&slash<.94){
   // Rastro largo do golpe em três faixas que vão sumindo.
   for(let k=1;k<=3;k++){const lag=angle+.32*k,ls=Math.sin(lag),lc=Math.cos(lag),back=(a,b)=>[x+.13*k+a*lc-b*ls,y-.04*k+b*.55,z+a*ls+b*lc];
     face([blade[1],blade[2],back(0,.16+.38*L),back(-.046,.16+.24*L)],dagger?['ff4a5e','c0203c','7a1020'][k-1]:['f2fbff','c2d4d4','8fa1a6'][k-1],1.1-k*.12)}
 }
 if(knifeBloody>0){
   const tip=[point(-.044,.16+.2*L),point(-.03,.16+.34*L),point(0,.16+.38*L),point(.036,.16+.2*L)];
   face(tip.map(([px,py,pz])=>[px,py+.002,pz-.004]),'a3131f',1);face([point(-.02,.16+.12*L),point(.01,.16+.12*L),point(.02,.16+.22*L),point(-.025,.16+.25*L)].map(([px,py,pz])=>[px,py+.002,pz-.004]),'6e0b16',1);
 }
 box(x,y-.035,z+.035,.13,.069,.19,'343a40');
 gunFrame(x+.013,y-.054,z-.05,.171,.115,.23,'b18769');
 gunFrame(x+.045,y-.123,z-.16,.178,.135,.224,'525c70');
 projectLayer(layer);
}
function projectLayer(geom){
 for(const part of geom){
   if(part.v.some(v=>v[2]<.05))continue;
   const projected=part.v.map(screen);
   for(let i=2;i<projected.length;i++)triangle(projected[0],projected[i-1],projected[i],part.col);
 }
}
// ---- Motion helpers shared by the weapon and leg animations ----
const span=(v,a,b)=>easeMotion((v-a)/(b-a));
const bump=(v,a,b,c,d)=>span(v,a,b)*(1-span(v,c,d));
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const add3=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const norm3=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
// Eased path through [phase,[x,y,z]] keys.
function keyPath(p,keys){
 if(p<=keys[0][0])return keys[0][1];
 for(let i=1;i<keys.length;i++)if(p<=keys[i][0]){
   const [t0,a]=keys[i-1],[t1,b]=keys[i];
   return lerp3(a,b,easeMotion((p-t0)/((t1-t0)||1)));
 }
 return keys[keys.length-1][1];
}
// Pitch lifts the muzzle (+z towards +y), yaw swings it right, roll tips the top to the right.
function rotate3(v,pivot,pitch,yaw,roll){
 let dx=v[0]-pivot[0],dy=v[1]-pivot[1],dz=v[2]-pivot[2];
 const cr=Math.cos(roll),sr=Math.sin(roll),ca=Math.cos(pitch),sa=Math.sin(pitch),cb=Math.cos(yaw),sb=Math.sin(yaw);
 let t=dx*cr+dy*sr;dy=dy*cr-dx*sr;dx=t;
 t=dy*ca+dz*sa;dz=dz*ca-dy*sa;dy=t;
 t=dx*cb+dz*sb;dz=dz*cb-dx*sb;dx=t;
 return [pivot[0]+dx,pivot[1]+dy,pivot[2]+dz];
}
function xform(start,pivot,pitch,yaw,roll,move=[0,0,0]){
 for(let i=start;i<layer.length;i++)layer[i].v=layer[i].v.map(v=>add3(rotate3(v,pivot,pitch,yaw,roll),move));
}
const keyLight=norm3([0,.75,-.66]);
const lit=n=>.74+.42*Math.max(-.3,n[0]*keyLight[0]+n[1]*keyLight[1]+n[2]*keyLight[2]);
// Tapered tube between two arbitrary points.
function limb(a,b,ra,rb,col,sides=8){
 const f=norm3([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
 const up=Math.abs(f[1])<.9?[0,1,0]:[1,0,0];
 const u=norm3([f[1]*up[2]-f[2]*up[1],f[2]*up[0]-f[0]*up[2],f[0]*up[1]-f[1]*up[0]]);
 const v=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];
 const ring=(c,r,i)=>{const t=TAU*(i+.5)/sides,cs=Math.cos(t)*r,sn=Math.sin(t)*r;return [c[0]+u[0]*cs+v[0]*sn,c[1]+u[1]*cs+v[1]*sn,c[2]+u[2]*cs+v[2]*sn]};
 for(let i=0;i<sides;i++){
   const j=(i+1)%sides,t=TAU*(i+1)/sides,c=Math.cos(t),s=Math.sin(t);
   face([ring(a,ra,i),ring(a,ra,j),ring(b,rb,j),ring(b,rb,i)],col,lit([u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s]));
 }
 face(Array.from({length:sides},(_,i)=>ring(a,ra,i)),col,lit(f.map(n=>-n)));
 face(Array.from({length:sides},(_,i)=>ring(b,rb,i)),col,lit(f));
}
// Convex (u,v) profile extruded along W, placed in an arbitrary frame.
function framePrism(o,U,V,W,width,pts,col){
 const P=(u,v,w)=>[o[0]+U[0]*u+V[0]*v+W[0]*w,o[1]+U[1]*u+V[1]*v+W[1]*w,o[2]+U[2]*u+V[2]*v+W[2]*w];
 const a=-width/2,b=width/2;let area=0;
 for(let i=0;i<pts.length;i++){const [u0,v0]=pts[i],[u1,v1]=pts[(i+1)%pts.length];area+=u0*v1-u1*v0}
 const s=area>0?1:-1;
 for(let i=0;i<pts.length;i++){
   const [u0,v0]=pts[i],[u1,v1]=pts[(i+1)%pts.length],l=Math.hypot(u1-u0,v1-v0)||1;
   const nu=s*(v1-v0)/l,nv=-s*(u1-u0)/l;
   face([P(u0,v0,a),P(u0,v0,b),P(u1,v1,b),P(u1,v1,a)],col,lit([U[0]*nu+V[0]*nv,U[1]*nu+V[1]*nv,U[2]*nu+V[2]*nv]));
 }
 face(pts.map(([u,v])=>P(u,v,a)),col,lit(W.map(n=>-n)));
 face(pts.map(([u,v])=>P(u,v,b)),col,lit(W));
}
// Support hand with its forearm, reaching from the elbow to p.
function drawHand(p,elbow=add3(p,lerp3([-.17,-.36,-.34],[-.20,-.30,-.10],clamp((p[1]+.30)/.15,0,1)))){
 const d=norm3([p[0]-elbow[0],p[1]-elbow[1],p[2]-elbow[2]]);
 limb(elbow,add3(p,d,-.075),.06,.052,'46546b',8);
 limb(add3(p,d,-.09),add3(p,d,-.055),.058,.056,'1d1f23',8);
 gunFrame(p[0],p[1],p[2],.13,.10,.19,'33363c');
 gunFrame(p[0]+d[0]*.03,p[1]+.035,p[2]+d[2]*.03,.10,.03,.11,'4a4f58');
}
// Simple tactical glove: cuff, padded back of the hand, four curled fingers and a thumb.
function glove(p,d,k=1,sleeve='46546b'){
 const ref=Math.abs(d[1])<.92?[0,1,0]:[1,0,0];
 const s=norm3([d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]]);
 const u=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]];
 const at=(a,b,c)=>[p[0]+(d[0]*a+u[0]*b+s[0]*c)*k,p[1]+(d[1]*a+u[1]*b+s[1]*c)*k,p[2]+(d[2]*a+u[2]*b+s[2]*c)*k];
 const leather='2e3136',pad='474c55',cuff='1d1f23',seam='5b616b';
 limb(at(-.088,0,0),at(-.052,0,0),.055*k,.054*k,cuff,8);
 limb(at(-.093,0,0),at(-.086,0,0),.06*k,.06*k,sleeve,8);
 framePrism(at(-.008,0,0),d,u,s,.074*k,[[-.05*k,-.02*k],[.045*k,-.02*k],[.05*k,.012*k],[.035*k,.026*k],[-.04*k,.026*k],[-.052*k,.01*k]],leather);
 framePrism(at(.008,.021,0),d,u,s,.058*k,[[-.03*k,-.006*k],[.032*k,-.006*k],[.028*k,.01*k],[-.026*k,.01*k]],pad);
 // Fingers fan out ahead of the palm and curl up around the far side of whatever the hand holds.
 for(let i=0;i<4;i++){
   const a=.012+i*.019,base=at(a,.018,-.03),mid=at(a+.006,.028,-.058),tip=at(a+.004,.058,-.066);
   limb(base,mid,.0125*k,.0118*k,leather,6);
   limb(mid,tip,.0118*k,.0105*k,leather,6);
   limb(at(a,.02,-.03),at(a,.024,-.04),.0128*k,.0128*k,seam,6);
 }
 limb(at(-.02,.02,.034),at(.018,.04,.044),.015*k,.013*k,leather,6);
 limb(at(.018,.04,.044),at(.04,.06,.038),.013*k,.012*k,leather,6);
}
const fall=t=>t>0?4.9*t*t:0;

// ---- Weapon pose: recoil, action cycling, reload choreography, sway and aiming ----
// Height of each front sight above the bore line, so aiming lines the sights up with the reticle.
const adsRise=[.144,.14,.153,.138,.119,.055,.14,.158,.13,.144,.085,.075];
// Per-weapon recoil spring: peak pitch, rise time, decay, wobble frequency, push-back, roll, lift and shake.
const fireMotion=[
 {pitch:.26,rise:.028,decay:13,freq:10,back:.075,roll:.07,up:.01,shake:0},
 {pitch:.085,rise:.02,decay:24,freq:0,back:.05,roll:.03,up:0,shake:.03},
 {pitch:1.05,rise:.055,decay:6.2,freq:10.5,back:.22,roll:-.2,up:.08,shake:0},
 {pitch:.13,rise:.024,decay:18,freq:0,back:.08,roll:.035,up:0,shake:.016},
 {pitch:.40,rise:.04,decay:9,freq:7,back:.16,roll:.07,up:.02,shake:0},
 {pitch:.17,rise:.03,decay:11,freq:16,back:.06,roll:.09,up:.01,shake:.01},
 {pitch:.68,rise:.045,decay:7.5,freq:8,back:.13,roll:.14,up:.03,shake:0},
 {pitch:.36,rise:.04,decay:10,freq:7,back:.17,roll:.08,up:.02,shake:0},
 {pitch:.07,rise:.02,decay:22,freq:0,back:.055,roll:.025,up:0,shake:.035},
 {pitch:.12,rise:.03,decay:12,freq:10,back:.045,roll:.03,up:0,shake:0},
 {pitch:.012,rise:.02,decay:20,freq:0,back:.012,roll:.008,up:0,shake:.012},
 {pitch:.30,rise:.04,decay:9,freq:9,back:.12,roll:-.06,up:.02,shake:0}];
// Camera punch per shot (pitch, roll, field of view), layered over the permanent recoil.
const shotPunch=[[.012,.006,.006],[.006,.004,0],[.07,.03,.05],[.012,.005,.004],[.035,.012,.022],[.014,.01,.01],[.05,.02,.03],[.045,.016,.03],[.009,.006,0],[.01,.004,0],[.002,.002,0],[.03,.01,.015]];
const punch={p:0,vp:0,r:0,vr:0,f:0,vf:0};
let swayX=0,swayY=0,bootFreeze=0,viewFov=0;
function addPunch(pitch,roll=0,fov=0){punch.vp+=pitch*34;punch.vr+=roll*34;punch.vf+=fov*34}
function updatePunch(dt){
 const steps=Math.max(1,Math.ceil(dt/.008)),h=dt/steps;
 for(let i=0;i<steps;i++)for(const [a,v] of [['p','vp'],['r','vr'],['f','vf']]){
   punch[v]+=(-170*punch[a]-19*punch[v])*h;punch[a]+=punch[v]*h;
 }
 const decay=Math.exp(-9*dt);swayX*=decay;swayY*=decay;
}
function recoilShape(age,m){
 if(!(age<.9))return 0;
 return age<m.rise?Math.sin(Math.PI/2*age/m.rise):Math.exp(-(age-m.rise)*m.decay)*Math.cos((age-m.rise)*m.freq);
}
function boltCycling(){
 return weapon===sniperId&&lastShotWeapon===weapon&&!reloading&&clock-lastShot>.1&&clock-lastShot<.72;
}
function reloadPose(p){
 const o={pitch:0,yaw:0,roll:0,dx:0,dy:0,dz:0};
 if(!reloading)return o;
 const R=bump(p,0,.14,.86,1);
 if(weapon===0){o.pitch=.10*R+.08*pulse(p,.56,.65);o.roll=.55*R;o.dx=-.12*R;o.dy=.15*R;o.dz=-.035*pulse(p,.73,.83)}
 else if(weapon===1){o.pitch=.06*R+.06*pulse(p,.54,.62)+.07*pulse(p,.77,.85);o.roll=.45*R;o.dx=-.09*R;o.dy=.13*R}
 else if(weapon===2){
   const open=bump(p,.02,.15,.74,.80);
   o.pitch=-.12*open+.22*pulse(p,.17,.27)+.42*pulse(p,.74,.89);o.yaw=-.62*open;o.roll=.55*open;o.dx=-.08*open;o.dy=.02*open;o.dz=.16*open;
 }else if(weapon===3){o.pitch=.06*R+.06*pulse(p,.54,.62)+.06*pulse(p,.72,.79);o.roll=.45*R;o.dx=-.09*R;o.dy=.13*R}
 else if(weapon===sniperId){
   o.pitch=.12*R;o.roll=.30*R;o.dx=-.06*R;o.dy=.05*R;
   for(let k=0;k<3;k++)o.pitch-=.025*pulse(p,.30+k*.11,.37+k*.11);
 }else if(weapon===5){o.pitch=.22*R+.05*Math.sin(p*60)*bump(p,.62,.66,.82,.86);o.roll=.32*R;o.dx=-.04*R;o.dy=.05*R}
 else if(weapon===6){
   const out=bump(p,0,.12,.86,1),up=bump(p,.14,.22,.32,.40),down=bump(p,.36,.44,.66,.74);
   o.pitch=1.0*up-.26*down;o.roll=-.42*out*(1-up*.5)+.38*pulse(p,.74,.85);o.dx=-.06*out;o.dy=.04*out+.07*up;o.dz=-.06*up;
 }else if(weapon===7){
   o.pitch=.10*R;o.roll=.52*R;o.dx=-.06*R;o.dy=.06*R;
   for(let k=0;k<4;k++)o.pitch+=.03*pulse(p,.18+k*.17,.24+k*.17);
   const rack=bump(p,.86,.90,.91,.95);o.pitch-=.05*rack;o.dz+=.03*rack;
 }else if(weapon===lmgId){o.pitch=.10*R-.07*pulse(p,.74,.80);o.roll=.30*R;o.dx=-.06*R;o.dy=.05*R}
 else if(weapon===crossbowId){const draw=bump(p,.22,.30,.60,.66);o.pitch=.18*R+.10*draw;o.roll=.16*R;o.dy=.05*R}
 else if(weapon===flameId){o.pitch=.16*R+.03*(pulse(p,.74,.80)+pulse(p,.82,.88));o.roll=.55*R+.12*pulse(p,.12,.28)-.1*pulse(p,.56,.68);o.dx=-.13*R;o.dy=.17*R}
 else if(weapon===sawId){const cord=bump(p,.76,.82,.84,.92);o.pitch=.10*R+.06*cord;o.roll=.42*R-.12*cord;o.yaw=-.10*R;o.dx=.02*R;o.dy=.07*R;o.dz=-.04*cord}
 return o;
}
function poseWeapon(age,p){
 const m=fireMotion[weapon],shape=recoilShape(age,m),pos=Math.max(0,shape);
 const o=reloadPose(p),ads=clamp(zoom,0,1),kickScale=1-ads*(weapon===2?.45:.62);
 const jx=Math.sin(sprayIndex*2.71+1.3),jy=Math.cos(sprayIndex*1.93+.4);
 o.pitch+=shape*m.pitch*kickScale;
 o.roll+=shape*m.roll*(weapon===2||jx>0?1:-.7)*kickScale;
 o.yaw+=pos*m.shake*jx;o.dx+=pos*m.shake*.6*jy;o.dy+=pos*m.up;
 o.dz-=pos*m.back*(1-ads*.4);
 if(!reloading&&weapon===7){const back=bump(age,.14,.27,.33,.46);o.pitch-=.05*back;o.dz+=.03*back;o.roll+=.05*back}
 if(!reloading&&weapon===sniperId){const cycle=bump(age,.10,.20,.52,.64);o.roll+=.24*cycle;o.pitch+=.05*cycle;o.dx-=.03*cycle;o.dy+=.02*cycle}
 if(!reloading&&weapon===6)o.roll+=.05*pulse(age,.0,.3);
 const offscreen=weaponSwap?(weaponSwap.elapsed<.14?easeMotion(weaponSwap.elapsed/.14):
   1-easeMotion((weaponSwap.elapsed-.14)/.20)):drinkLowered();
 o.pitch-=offscreen*.34;
 if(bootTime>0){const low=bump(bootDuration-bootTime,0,.08,.40,.60);o.pitch-=.55*low;o.roll+=.45*low;o.dy-=.32*low;o.dx+=.08*low}
 const calm=1-ads*.78;
 o.yaw-=swayX*calm;o.pitch+=swayY*calm;o.roll-=swayX*.7*calm;
 o.pitch+=Math.sin(clock*1.7)*.006*calm;o.dx+=Math.sin(clock*.85)*.004*calm;o.dy+=Math.sin(clock*1.7)*.003*calm;
 const arc=Math.sin(Math.PI*ads);o.roll-=arc*.14;o.dy-=arc*.03;o.dz-=arc*.025;
 o.roll+=sprintBlend*.16*(1-ads);o.yaw-=sprintBlend*.09;o.pitch-=sprintBlend*.07;
 const bob=walk*Math.sin(step)*mix(.015,.045,sprintBlend);
 const side=bob*(1-ads)+offscreen*.19+mix(.018,weapon===flameId||weapon===sawId?-.2:-.32,ads)+o.dx;
 const rise=Math.abs(bob)*(1-ads)-offscreen*.55+o.dy+
   mix(-.065-sprintBlend*.075-(jumpHeight-floorHeight(cam.x,cam.z))*.030+landing*.3-slideBlend*.055,adsRise[weapon],ads);
 xform(0,[.32,-.2,.65],o.pitch,o.yaw,o.roll,[side,rise,.18+o.dz]);
}
// Maps one model-space point through the current pose (used to place muzzle smoke).
function weaponPose(age,p){
 return v=>{const saved=layer;layer=[{v:[v]}];poseWeapon(age,p);const out=layer[0].v[0];layer=saved;return out};
}
function sniperScoped(){
 return weapon===sniperId&&zoom>.35&&!bootTime&&!knifeTime&&!reloading&&!weaponSwap&&!boltCycling();
}
function drawWeapon(){
 const geom=[];layer=geom;
 if(knifeTime>0){drawKnife();return}
 if(tossTime>0){drawThrow();return}
 const age=lastShotWeapon===weapon?clock-lastShot:Infinity;
 const reloadPhase=reloading&&reloadTotal?(weapon===7&&pumpLoad?pumpPhase():clamp(1-reloading/reloadTotal,0,1)):0;
 const reloadHandling=reloading?easeMotion(reloadPhase/.23)*(1-easeMotion((reloadPhase-.73)/.27)):0;
 makeWeaponModel(age,reloadPhase,reloadHandling);
 drawMuzzleFlash(age);
 drawCasing(age);
 poseWeapon(age,reloadPhase);
 if(bootTime>0)drawLeg();
 projectLayer(geom);
}

// ---- Front kick: a full leg in view space, driven by keyframes ----
// [time, knee, ankle, toe angle] where the toe angle tips the foot from forward (0) to straight up (π/2).
const legFrames=[
 [0,[.25,-1.0,.46],[.25,-1.48,.66],.3],
 [.11,[.19,-.37,.66],[.16,-.70,1.06],.75],
 [.18,[.13,-.63,.80],[.06,-.31,1.24],1.8],
 [.29,[.13,-.60,.84],[.06,-.28,1.30],1.78],
 [.42,[.19,-.39,.66],[.16,-.71,1.04],.75],
 [.62,[.25,-1.0,.46],[.25,-1.48,.66],.3]];
function legPose(t){
 let i=0;while(i<legFrames.length-2&&t>legFrames[i+1][0])i++;
 const [t0,k0,a0,r0]=legFrames[i],[t1,k1,a1,r1]=legFrames[i+1];
 let u=clamp((t-t0)/(t1-t0),0,1);
 u=i===1?1-(1-u)**3:easeMotion(u);
 return {knee:lerp3(k0,k1,u),ankle:lerp3(a0,a1,u),toe:mix(r0,r1,u)};
}
function drawLeg(){
 const t=bootDuration-bootTime,{knee,ankle,toe}=legPose(t);
 if(t>.6)return;
 const hip=[.29,-1.36,.16];
 const pants='56603f',pantsDark='3f4730',boot='5a3e2b',bootDark='33241a',sole='17120e',lace='c9b28a';
 limb(hip,knee,.135,.112,pants,10);
 limb(lerp3(hip,knee,.92),lerp3(knee,ankle,.08),.118,.11,pantsDark,10);
 limb(knee,lerp3(knee,ankle,.68),.104,.084,pants,10);
 limb(lerp3(knee,ankle,.30),lerp3(knee,ankle,.46),.104,.1,pantsDark,10);
 limb(lerp3(knee,ankle,.64),lerp3(knee,ankle,.72),.088,.086,pantsDark,10);
 limb(ankle,lerp3(ankle,knee,.33),.082,.08,boot,10);
 limb(lerp3(ankle,knee,.30),lerp3(ankle,knee,.37),.088,.088,bootDark,10);
 // Foot frame: f runs heel to toe, n is the top of the foot, s across it; turned so the boot shows its profile.
 const f=[0,Math.sin(toe),Math.cos(toe)],n0=[0,Math.cos(toe),-Math.sin(toe)],s0=[1,0,0],turn=0;
 const n=add3(n0.map(v=>v*Math.cos(turn)),s0,Math.sin(turn)),s=add3(s0.map(v=>v*Math.cos(turn)),n0,-Math.sin(turn));
 const k=1.3,P=pts=>pts.map(([u,v])=>[u*k,v*k]);
 framePrism(ankle,f,n,s,.15,P([[-.075,-.075],[.20,-.075],[.235,-.045],[.215,-.005],[.10,.05],[0,.07],[-.075,.05]]),boot);
 framePrism(ankle,f,n,s,.156,P([[.15,-.078],[.203,-.078],[.239,-.046],[.218,-.002],[.15,.029]]),bootDark);
 framePrism(ankle,f,n,s,.164,P([[-.082,-.1],[.24,-.1],[.25,-.072],[-.082,-.072]]),sole);
 framePrism(ankle,f,n,s,.166,P([[-.086,-.1],[.0,-.1],[.0,-.035],[-.086,-.035]]),sole);
 framePrism(ankle,f,n,s,.152,P([[-.08,-.03],[-.01,-.03],[-.01,.058],[-.08,.046]]),bootDark);
 for(let i=0;i<4;i++){
   const u=.015+i*.032,v=(u<.10?.07-.2*u:.05-.478*(u-.10))+.004;
   framePrism(ankle,f,n,s,.10,P([[u-.007,v-.004],[u+.007,v-.004],[u+.007,v+.007],[u-.007,v+.007]]),lace);
 }
 // Speed streaks while the foot drives forward.
 const drive=bump(t,.12,.15,.17,.21);
 if(drive>.05)for(let i=0;i<3;i++){
   const o=add3(ankle,[(i-1)*.07,.04+i*.03,-.05]);
   face([o,add3(o,[0,0,-.30*drive]),add3(o,[0,.012,-.30*drive]),add3(o,[0,.012,0])],'d9d2c2',.9);
 }
}
function kickView(){
 if(bootTime<=0)return knifeTime>0?knifeView():tossTime>0?throwView():{pitch:0,roll:0,lunge:0,fov:0};
 const t=bootDuration-bootTime,chamber=bump(t,0,.11,.30,.58),strike=bump(t,.11,.18,.27,.52);
 return {pitch:-.075*chamber-.05*strike,roll:.05*bump(t,0,.10,.13,.30)-.04*strike,lunge:.22*strike,fov:.08*strike};
}
function renderView(){
 const kick=kickView(),saved=[cam.x,cam.z,cam.pitch,cameraRoll];
 cam.pitch+=punch.p+kick.pitch;cameraRoll+=punch.r+kick.roll;
 cam.x+=Math.sin(cam.yaw)*kick.lunge;cam.z+=Math.cos(cam.yaw)*kick.lunge;
 viewFov=punch.f+kick.fov;
 try{render()}finally{[cam.x,cam.z,cam.pitch,cameraRoll]=saved}
}
function drawFirstPerson(){
 const sceneDepth=depth;
 weaponDepth.fill(0);
 depth=weaponDepth;
 drawWeapon();
 drawBottle();
 depth=sceneDepth;
}
function gunFrame(x,y,z,width,height,length,color,sides=8){
 const ring=(plane,i)=>{
   const a=TAU*(i+.5)/sides;
   return [x+Math.cos(a)*width/2,y+Math.sin(a)*height/2,plane];
 };
 const back=z-length/2,front=z+length/2;
 for(let i=0;i<sides;i++){
   const j=(i+1)%sides;
   face([ring(back,i),ring(back,j),ring(front,j),ring(front,i)],color,
     .77+.27*(Math.sin(TAU*(i+1)/sides)+1)/2);
 }
 face(Array.from({length:sides},(_,i)=>ring(back,i)),color,.82);
 face(Array.from({length:sides},(_,i)=>ring(front,i)),color,.66);
}
function pulse(age,start,end){
 return age>start&&age<end?Math.sin(Math.PI*(age-start)/(end-start)):0;
}
// Side profile (z,y) extruded across x. Each profile must be convex.
function prism(x,w,pts,col){
 const a=x-w/2,b=x+w/2;let area=0;
 for(let i=0;i<pts.length;i++){const [z0,y0]=pts[i],[z1,y1]=pts[(i+1)%pts.length];area+=z0*y1-z1*y0}
 const s=area>0?1:-1;
 for(let i=0;i<pts.length;i++){
   const [z0,y0]=pts[i],[z1,y1]=pts[(i+1)%pts.length];
   const ny=-s*(z1-z0)/(Math.hypot(z1-z0,y1-y0)||1);
   face([[a,y0,z0],[b,y0,z0],[b,y1,z1],[a,y1,z1]],col,ny>=0?.86+.26*ny:.86+.16*ny);
 }
 face(pts.map(([z,y])=>[a,y,z]),col,.82);
 face(pts.map(([z,y])=>[b,y,z]),col,.92);
}
// Tapered round tube along z, from z0 (width w0) to z1 (width w1).
function tube(x,y,z0,z1,w0,w1,col,sides=8,h0=w0,h1=w1){
 const ring=(z,w,h,i)=>{const a=TAU*(i+.5)/sides;return [x+Math.cos(a)*w/2,y+Math.sin(a)*h/2,z]};
 for(let i=0;i<sides;i++){
   const j=(i+1)%sides;
   face([ring(z0,w0,h0,i),ring(z0,w0,h0,j),ring(z1,w1,h1,j),ring(z1,w1,h1,i)],col,
     .77+.27*(Math.sin(TAU*(i+1)/sides)+1)/2);
 }
 face(Array.from({length:sides},(_,i)=>ring(z0,w0,h0,i)),col,.82);
 face(Array.from({length:sides},(_,i)=>ring(z1,w1,h1,i)),col,.66);
}
// Rounded stock lofted through cross-sections [z, top, bottom, width].
function loft(x,sections,col,sides=12){
 const ring=([z,top,bottom,w],i)=>{
   const a=TAU*(i+.5)/sides,c=Math.cos(a),n=Math.sin(a);
   const r=(v)=>Math.sign(v)*Math.abs(v)**.6;
   return [x+r(c)*w/2,(top+bottom)/2+r(n)*(top-bottom)/2,z];
 };
 for(let k=0;k<sections.length-1;k++)for(let i=0;i<sides;i++){
   const j=(i+1)%sides;
   face([ring(sections[k],i),ring(sections[k],j),ring(sections[k+1],j),ring(sections[k+1],i)],col,
     .77+.33*(Math.sin(TAU*(i+1)/sides)+1)/2);
 }
 const last=sections[sections.length-1];
 face(Array.from({length:sides},(_,i)=>ring(last,i)),col,.8);
}
// Raked pistol grip under the receiver, where the trigger hand closes.
function pistolGrip(x,w,col,top=-.25){
 prism(x,w,[[.555,top],[.675,top],[.635,-.43],[.52,-.43]],col);
}
function triggerGuard(x,z0,z1,top,col){
 box(x,top-.062,(z0+z1)/2,.02,.012,z1-z0,col);
 box(x,top-.062,z1-.006,.02,.062,.012,col);
 box(x,top-.05,z0+.045,.012,.05,.012,'1b1f26');
}
let breakAngle=0;
// Magazine swap shared by the pistol, SMG and carbine: hand presses the release, the old mag falls,
// a fresh one comes up from the pouch and seats, then the hand moves on to the weapon's own action.
function magSwap(p,rest,seat,action,rake=0){
 const pouch=[seat[0]-.22,-.80,.45];
 const hand=keyPath(p,[[0,rest],[.10,add3(seat,[-.04,-.02,0])],[.14,add3(seat,[-.06,-.12,-.02])],[.26,pouch],[.32,pouch],
   [.44,add3(seat,[-.01,-.24,-.03-.24*rake])],[.50,add3(seat,[0,-.12,-.12*rake])],[.56,seat],[.60,seat],...action]);
 const dropped=p>=.14?fall((p-.14)*reloadTotal):0;
 return {hand,dropped,carried:p>=.30&&p<.56,offset:[hand[0]-seat[0],hand[1]-seat[1],hand[2]-seat[2]],empty:p>=.14&&p<.30};
}
function makeWeaponModel(age,p,handling,bare=false){
 const x=.32,muzzle=.78+barrelLengths[weapon],r=reloading>0,T=reloadTotal||1;
 const metal=packed?'544161':'45505a',steel=packed?'7ca6ae':'727e87',black='222832';
 const wood=packed?'8161a4':'9a6141',accent=packed?'90ecff':'c7a981';
 const darkWood=packed?'6a4f8f':'6e4530',polymer=packed?'4a3d5c':'2c333d';
 const fireSlide=age<.075?Math.sin(Math.PI*age/.075):0;
 let support=null,glowWidth=.09,work=null,grip=[0,0,0];
 breakAngle=0;

 if(weapon===0){
   // Compact striker pistol: the slide snaps back on every shot, locks open on empty and is racked after a reload.
   const seat=[x-.005,-.50,.585];
   const swap=r?magSwap(p,[x-.26,-.78,.45],seat,[[.68,[x-.035,-.12,.64]],[.74,[x-.035,-.12,.64]],[.79,[x-.035,-.12,.53]],[.83,[x-.08,-.09,.49]],[.96,[x-.26,-.78,.45]]],.21):null;
   const fire=age<.032?age/.032*.12:age<.11?.12*(1-(age-.032)/.078):0;
   const locked=ammo===0&&!(r&&p>.80)?.12:0;
   const rack=r?.12*span(p,.74,.79)*(1-span(p,.80,.815)):0;
   const s=Math.max(fire,locked,rack);
   prism(x,.092,[[.52-s,-.245],[.975-s,-.245],[.975-s,-.182],[.958-s,-.166],[.537-s,-.166],[.52-s,-.18]],steel);
   for(let i=0;i<6;i++)for(const side of [-1,1])box(x+side*.047,-.236,.545+i*.018-s,.004,.06,.007,black);
   box(x+.046,-.205,.80-s,.004,.034,.11,black);
   if(s>.03)box(x,-.2,.86,.05,.03,.1,'c9a35a');
   tube(x,-.207,.94,.98,.046,.046,metal,8);
   prism(x,.086,[[.535,-.245],[.95,-.245],[.95,-.278],[.72,-.288],[.6,-.292],[.545,-.27]],polymer);
   for(let i=0;i<3;i++)box(x,-.285,.80+i*.045,.074,.01,.022,black);
   pistolGrip(x,.084,polymer);
   triggerGuard(x,.655,.76,-.286,polymer);
   box(x,-.166,.95-s,.014,.022,.02,black);
   box(x,-.145,.95-s,.008,.004,.012,accent);
   for(const side of [-1,1])box(x+side*.024,-.166,.56-s,.016,.022,.024,black);
   // Raked to follow the grip so the magazine stays inside it.
   const mag=o=>{
     prism(x+o[0],.066,[[.575+o[2],-.27+o[1]],[.655+o[2],-.27+o[1]],[.618+o[2],-.445+o[1]],[.538+o[2],-.445+o[1]]],'3b4350');
     prism(x+o[0],.076,[[.533+o[2],-.445+o[1]],[.623+o[2],-.445+o[1]],[.623+o[2],-.457+o[1]],[.533+o[2],-.457+o[1]]],black);
   };
   if(!swap||p<.14)mag([0,0,0]);
   else{
     if(swap.dropped<1.4)mag([-.02*swap.dropped,-swap.dropped,-.21*Math.min(swap.dropped,.25)]);
     if(swap.carried)mag(swap.offset);else if(!swap.empty)mag([0,0,0]);
     if(p<.96)work=swap.hand;
   }
   glowWidth=.094;
 }else if(weapon===1){
   // Roller-delayed SMG: mag swap, then the cocking handle is pulled back, locked and slapped home.
   const rest=[x-.062,-.35,1.115],seat=[x-.01,-.56,.93];
   const swap=r?magSwap(p,rest,seat,[[.65,[x-.10,-.165,1.125]],[.71,[x-.10,-.165,1.01]],[.745,[x-.11,-.08,1.0]],[.78,[x-.10,-.165,1.11]],[.92,rest]]):null;
   const pull=r?span(p,.65,.71)*(1-span(p,.765,.78)):0;
   tube(x,-.215,.57,1.03,.098,.098,metal,10,.102,.102);
   prism(x,.084,[[.56,-.25],[.80,-.25],[.80,-.285],[.66,-.30],[.56,-.28]],polymer);
   tube(x,-.232,1.03,1.20,.12,.112,black,8,.136,.126);
   for(let i=0;i<4;i++)box(x,-.288,1.06+i*.035,.096,.01,.016,'2d343d');
   tube(x-.03,-.172,.93,1.19,.034,.034,metal,6);
   box(x-.072,-.18,1.12-.11*pull,.05,.016,.022,black);
   tube(x,-.215,1.20,1.265,.05,.05,steel,8);
   tube(x,-.215,1.215,1.265,.066,.066,black,8);
   for(const side of [-1,1])box(x+side*.026,-.172,1.17,.012,.05,.018,black);
   box(x,-.172,1.17,.006,.032,.006,accent);
   box(x,-.172,.64,.07,.012,.04,black);
   for(const side of [-1,1])box(x+side*.022,-.164,.64,.014,.024,.04,black);
   box(x,-.31,.875,.084,.05,.082,polymer);
   const mag=o=>{
     prism(x+o[0],.066,[[.84+o[2],-.30+o[1]],[.92+o[2],-.30+o[1]],[.94+o[2],-.43+o[1]],[.855+o[2],-.435+o[1]]],'384756');
     prism(x+o[0],.066,[[.855+o[2],-.435+o[1]],[.94+o[2],-.43+o[1]],[.985+o[2],-.52+o[1]],[.90+o[2],-.53+o[1]]],'384756');
   };
   if(!swap||p<.14)mag([0,0,0]);
   else{
     if(swap.dropped<1.4)mag([0,-swap.dropped,.04*swap.dropped]);
     if(swap.carried)mag(swap.offset);else if(!swap.empty)mag([0,0,0]);
     work=swap.hand;
   }
   box(x+.05,-.218,.80-fireSlide*.07-pull*.08,.012,.03,.08,steel);
   for(const side of [-1,1])tube(x+side*.036,-.232,.44,.58,.022,.022,'59636c',6);
   prism(x,.09,[[.425,-.2],[.445,-.2],[.445,-.33],[.425,-.33]],black);
   triggerGuard(x,.655,.77,-.285,polymer);
   pistolGrip(x,.084,polymer);
   support=[1.115,-.35];glowWidth=.104;
 }else if(weapon===2){
   // Side-by-side coach gun: breaks open, flicks the spent shells out, loads two fresh ones and snaps shut.
   const start=layer.length,hinge=[x,-.25,.86];
   const open=r?bump(p,.02,.15,.74,.80):0;
   breakAngle=open*.8;
   for(const side of [-1,1]){
     tube(x+side*.036,-.205,.85,muzzle,.074,.066,steel,10);
     tube(x+side*.036,-.205,muzzle-.02,muzzle,.072,.072,metal,10);
   }
   box(x,-.175,(muzzle+.85)/2,.026,.012,muzzle-.85,metal);
   box(x,-.25,(muzzle+.85)/2,.03,.012,muzzle-.85,metal);
   box(x,-.165,muzzle-.03,.012,.012,.012,accent);
   prism(x,.12,[[.86,-.232],[1.17,-.232],[1.17,-.252],[1.13,-.275],[.88,-.282]],wood);
   const spent=r&&p<.19,loaded=[!r||p>=.47,!r||p>=.67];
   if(breakAngle>.01)[1,-1].forEach((side,i)=>{
     if(!spent&&!loaded[i]){tube(x+side*.036,-.205,.849,.851,.05,.05,'101216',8);return}
     tube(x+side*.036,-.205,.838,.852,.072,.072,spent?'8a6d3e':'d2a85e',8);
     tube(x+side*.036,-.205,.852,.87,.06,.06,spent?'6f3328':'b0452f',8);
   });
   if(breakAngle>.01)xform(start,hinge,-breakAngle,0,0);
   const chamber=side=>rotate3([x+side*.036,-.205,.85],hinge,-breakAngle,0,0);
   const axis=[0,Math.sin(-breakAngle),Math.cos(breakAngle)];
   // Spent shells kick up and back out of the breech.
   if(r&&p>.19){
     const te=(p-.19)*T;
     if(te<.7)for(const side of [1,-1]){
       const o=add3(chamber(side),[(side*.25+.35)*te,2.0*te-fall(te)*1.25,-.35*te]);
       const a=te*16*side,d=[Math.sin(a)*.3,Math.cos(a),-Math.sin(a)*.6];
       limb(o,add3(o,norm3(d),.11),.032,.032,'6f3328',6);
       limb(add3(o,norm3(d),-.012),o,.035,.035,'8a6d3e',6);
     }
   }
   const rest=[x-.062,-.335,1.03];
   if(r){
     const c1=chamber(1),c2=chamber(-1),pouch=[x-.24,-.78,.52];
     const behind=(c,k)=>add3(add3(c,axis,-k),[-.06,-.012,0]);
     work=keyPath(p,[[0,rest],[.10,[x-.07,-.44,.98]],[.18,[x-.12,-.52,.80]],[.27,pouch],[.32,pouch],[.42,behind(c1,.20)],[.47,behind(c1,.065)],
       [.52,pouch],[.62,behind(c2,.20)],[.67,behind(c2,.065)],[.72,[x-.10,-.46,.88]],[.77,[x-.07,-.40,1.0]],[.86,rest]]);
     for(const [a,b] of [[.30,.47],[.50,.67]])if(p>=a&&p<b){
       const rear=add3(add3(work,[.06,.012,0]),axis,.065);
       limb(rear,add3(rear,axis,.012),.036,.036,'d2a85e',8);
       limb(add3(rear,axis,.012),add3(rear,axis,.125),.031,.031,'b0452f',8);
     }
   }
   prism(x,.145,[[.62,-.19],[.86,-.19],[.86,-.25],[.80,-.30],[.67,-.31],[.62,-.29]],metal);
   const hammer=age<.05?1-age/.05:0;
   for(const side of [-1,1])prism(x+side*.032,.022,[[.6-.02*hammer,-.17],[.64,-.19],[.66,-.215],[.62,-.215]],black);
   box(x,-.192,.61,.03,.012,.05,black);
   prism(x,.11,[[.62,-.20],[.62,-.29],[.53,-.31],[.47,-.30],[.49,-.21]],wood);
   prism(x,.12,[[.49,-.205],[.47,-.31],[.36,-.37],[.36,-.212]],wood);
   triggerGuard(x,.645,.765,-.30,metal);
   box(x,-.34,.70,.012,.04,.012,'1b1f26');
   pistolGrip(x,.09,wood,-.29);
   support=[1.03,-.335];glowWidth=.15;
 }else if(weapon===5){
   // Raygun: coils flare outward on each shot; a reload swaps the glowing cell and the coils charge back up one by one.
   const rest=[x-.062,-.364,.93],seatHand=[x,-.105,.70];
   const charged=i=>!r||p>.64+i*.07;
   gunFrame(x,-.263,.76,.235,.194,.30,'643d68');
   gunFrame(x,-.23,1.02,.224,.172,.32,packed?'7d59b2':'3b6162');
   for(let i=0;i<3;i++){
     const flare=pulse(age,i*.035,.13+i*.035),glow=charged(i)?(packed?'b792ff':'61cfac'):'27413c';
     gunFrame(x,-.23,.89+i*.102,.249+flare*.035,.192+flare*.03,.040,flare>.3?'c8ffe9':glow);
   }
   gunFrame(x,-.23,muzzle-.012,.14,.133,.077,metal);
   gunFrame(x,-.23,muzzle+.025,.087,.085,.034,age<.12||!r||p>.85?'78ffcc':'2f5a4c');
   box(x,-.186,.65,.095,.021,.109,'548f94');
   box(x,-.160,muzzle-.028,.023,.041,.031,black);
   box(x,-.121,muzzle-.028,.017,.005,.032,'9effdc');
   for(const side of [-1,1]){box(x+side*.043,-.16,.62,.022,.038,.037,black);box(x+side*.043,-.123,.62,.013,.005,.038,accent)}
   box(x,-.40,.61,.109,.164,.134,black);
   const cell=(c,spin=0)=>{
     const d=[0,Math.sin(spin),Math.cos(spin)];
     limb(add3(c,d,-.06),add3(c,d,.06),.04,.04,packed?'c9a4ff':'78ffcc',8);
     limb(add3(c,d,-.072),add3(c,d,-.058),.044,.044,metal,8);
     limb(add3(c,d,.058),add3(c,d,.072),.044,.044,metal,8);
   };
   const seat=[x,-.14,.70];
   if(!r||p<.12)cell(seat);
   else{
     const te=(p-.12)*T;
     if(te<.8)cell(add3(seat,[-.25*te,1.5*te-fall(te)*1.3,-.4*te]),te*9);
     if(p>=.58)cell(seat);
     work=keyPath(p,[[0,rest],[.10,[x-.05,-.14,.74]],[.14,[x-.10,-.06,.70]],[.24,[x-.24,-.60,.6]],[.32,[x-.24,-.60,.6]],[.50,add3(seatHand,[-.02,.08,0])],[.58,seatHand],[.66,[x-.10,-.22,.84]],[.80,rest]]);
     if(p>=.32&&p<.58)cell(add3(work,[0,-.035,0]));
   }
   support=[.93,-.364];glowWidth=.25;
 }else if(weapon===6){
   // Magnum revolver: hammer and cylinder index on each shot; a reload swings the cylinder out, dumps the brass
   // muzzle-up and drops in six rounds with a speedloader before the cylinder is flicked shut.
   const chrome=packed?'a6d8e4':'c9d1d8',chromeDark=packed?'7fa9c4':'98a3ad',chromeLight=packed?'d4f4ff':'e8edf1';
   const rubber='1f2329';
   prism(x,.08,[[.65,-.178],[.91,-.178],[.91,-.315],[.72,-.32],[.65,-.28]],chrome);
   box(x-.041,-.27,.83,.006,.022,.04,chromeDark);
   const open=r?bump(p,.04,.14,.74,.80):0,ox=-.16*open,oy=-.05*open,cx=x+ox,cy=-.25+oy;
   tube(cx,cy,.70,.715,.15,.17,chromeDark,12);
   tube(cx,cy,.715,.875,.17,.17,chrome,12);
   tube(cx,cy,.875,.885,.17,.15,chromeDark,12);
   if(open>.05)tube(x-.02+ox*.5,-.31+oy*.5,.72,.86,.03,.03,chromeDark,6);
   const rotation=(sprayIndex+pulse(age,0,.16))*TAU/6+(r?span(p,.66,.74)*TAU/3:0);
   const state=!r||p>=.62?'live':p<.19?'spent':'empty';
   for(let i=0;i<6;i++){
     const a=i*TAU/6+rotation+TAU/12;
     box(cx+Math.cos(a)*.083,cy+Math.sin(a)*.083-.012,.80,.016,.024,.12,'7d8790');
     const b=a-TAU/12,hx=cx+Math.cos(b)*.048,hy=cy+Math.sin(b)*.048;
     tube(hx,hy,.694,.70,.03,.03,state==='live'?'c98a5a':state==='spent'?'8f6a45':'15181c',6);
   }
   if(r&&p>.19){
     const te=(p-.19)*T;
     if(te<.55)for(let i=0;i<6;i++){
       const b=i*TAU/6+rotation,hx=cx+Math.cos(b)*.048,hy=cy+Math.sin(b)*.048,slide=fall(te)*1.6+i*.004;
       limb([hx+Math.cos(b)*slide*.15,hy+Math.sin(b)*slide*.15,.70-slide],[hx+Math.cos(b)*slide*.15,hy+Math.sin(b)*slide*.15,.70-slide+.13],.014,.014,'b98a52',6);
     }
   }
   if(r){
     const loader=keyPath(p,[[.36,[cx-.18,cy-.40,.45]],[.54,[cx,cy,.53]],[.62,[cx,cy,.574]],[.66,[cx,cy,.574]],[.76,[cx-.2,cy-.42,.5]]]);
     work=keyPath(p,[[0,[x-.26,-.66,.5]],[.10,[x-.13,-.30,.78]],[.16,[x-.15,-.34,.76]],[.30,[x-.26,-.72,.45]],[.36,add3(loader,[0,-.035,-.06])],
       [.62,[cx,cy-.035,.514]],[.66,[cx,cy-.035,.514]],[.71,[x-.18,-.48,.62]],[.76,[x-.13,-.30,.80]],[.90,[x-.26,-.66,.5]]]);
     if(p>.32&&p<.66){
       const l=p<.36?add3(work,[0,.035,.06]):loader;
       box(l[0],l[1]-.006,l[2]-.025,.07,.012,.03,'2a2f36');
       tube(l[0],l[1],l[2]-.03,l[2],.105,.105,'2a2f36',10);
       for(let i=0;i<6;i++){const b=i*TAU/6+rotation;tube(l[0]+Math.cos(b)*.048,l[1]+Math.sin(b)*.048,l[2],l[2]+.12,.028,.026,'c98a5a',6)}
     }
     if(p>=.96)work=null;
   }
   tube(x,-.214,.91,muzzle,.068,.066,chrome,12);
   prism(x,.058,[[.91,-.235],[muzzle,-.235],[muzzle,-.272],[muzzle-.035,-.292],[.91,-.296]],chrome);
   box(x-.03,-.276,(muzzle+.91)/2,.004,.008,muzzle-.95,chromeDark);
   box(x,-.188,(muzzle+.91)/2,.026,.008,muzzle-.91,chrome);
   box(x,-.17,(muzzle+.92)/2,.03,.008,muzzle-.92,chromeLight);
   const vents=8,len=muzzle-.95;
   for(let i=0;i<=vents;i++)box(x,-.18,.94+i*len/vents,.026,.01,.026,chrome);
   prism(x,.014,[[muzzle-.075,-.162],[muzzle-.008,-.162],[muzzle-.008,-.14],[muzzle-.03,-.14]],chromeDark);
   box(x,-.178,.70,.034,.016,.06,'2a2f36');
   for(const side of [-1,1])box(x+side*.012,-.162,.69,.008,.022,.02,'2a2f36');
   const cock=age<.03?1:age<.3?.8*span(age,.12,.28):1;
   const hb=.04*(1-cock);
   prism(x,.024,[[.585+hb,-.16+hb*.4],[.62+hb,-.155+hb*.4],[.67,-.205],[.655,-.235],[.635,-.215]],chromeDark);
   prism(x,.086,[[.585,-.27],[.70,-.29],[.655,-.455],[.53,-.45],[.54,-.33]],rubber);
   for(let i=0;i<3;i++)box(x,-.40+i*.045,.668-i*.012,.088,.022,.026,rubber);
   triggerGuard(x,.71,.82,-.315,chrome);
   glowWidth=.085;
 }else if(weapon===3){
   // Gas carbine: bolt carrier cycles in the port; reload swaps the mag and racks the charging handle.
   const rest=[x-.062,-.325,1.12],seat=[x-.01,-.575,.82];
   const swap=r?magSwap(p,rest,seat,[[.66,[x-.09,-.29,.66]],[.71,[x-.09,-.27,.70]],[.73,[x-.06,-.25,.71]],[.78,[x-.11,-.31,.66]],[.92,rest]]):null;
   const charge=0,locked=r&&p<.73&&ammo===0;
   const carrier=Math.max(fireSlide*.08,locked?.08:0);
   prism(x,.084,[[.60,-.252],[.95,-.252],[.95,-.195],[.62,-.195],[.60,-.21]],metal);
   box(x,-.195,.79,.056,.018,.36,black);
   for(let i=0;i<9;i++)box(x,-.18,.63+i*.038,.06,.006,.012,'2d343d');
   prism(x,.08,[[.56,-.252],[.90,-.252],[.90,-.285],[.85,-.302],[.66,-.302],[.56,-.275]],metal);
   box(x+.043,-.232,.80-carrier,.006,.032,.10,black);
   box(x-.044-(r?.006*pulse(p,.70,.75):0),-.255,.70,.008,.03,.03,black);
   if(carrier>.02)box(x+.042,-.232,.80,.004,.026,.06,'c9a35a');
   tube(x+.046,-.205,.64,.69,.026,.026,metal,6);
   box(x,-.19,.595-charge,.05,.014,.04,black);
   if(charge>.01)box(x,-.19,.58-charge,.11,.012,.025,black);
   tube(x,-.218,.95,1.29,.104,.104,black,8);
   for(let i=0;i<7;i++)for(const side of [-1,1])box(x+side*.05,-.235,.98+i*.042,.006,.03,.016,'14181e');
   box(x,-.18,1.12,.05,.016,.34,'2d343d');
   prism(x,.03,[[1.29,-.24],[1.335,-.24],[1.32,-.15],[1.305,-.15]],black);
   tube(x,-.215,1.29,muzzle,.04,.036,steel,8);
   tube(x,-.215,muzzle-.06,muzzle,.052,.052,black,6);
   for(const side of [-1,1])box(x+side*.02,-.18,.645,.008,.042,.03,black);
   box(x,-.146,1.317,.006,.008,.006,accent);
   box(x,-.33,.795,.082,.05,.09,metal);
   const mag=o=>{
     prism(x+o[0],.064,[[.755+o[2],-.32+o[1]],[.84+o[2],-.32+o[1]],[.855+o[2],-.44+o[1]],[.77+o[2],-.45+o[1]]],black);
     prism(x+o[0],.064,[[.77+o[2],-.45+o[1]],[.855+o[2],-.44+o[1]],[.885+o[2],-.53+o[1]],[.80+o[2],-.545+o[1]]],black);
   };
   if(!swap||p<.14)mag([0,0,0]);
   else{
     if(swap.dropped<1.4)mag([0,-swap.dropped,.04*swap.dropped]);
     if(swap.carried)mag(swap.offset);else if(!swap.empty)mag([0,0,0]);
     work=swap.hand;
   }
   tube(x,-.215,.44,.60,.052,.052,black,8);
   prism(x,.07,[[.37,-.195],[.48,-.205],[.48,-.29],[.37,-.33]],polymer);
   triggerGuard(x,.645,.76,-.285,metal);
   pistolGrip(x,.08,polymer);
   support=[1.12,-.325];glowWidth=.106;
 }else if(weapon===sniperId){
   // Bolt-action sniper: after each shot the trigger hand lifts the handle, draws the bolt, ejects and chambers.
   const stock=packed?'5c4a7a':'5b6449';
   let lift,back,onBolt;
   if(r){
     lift=span(p,.06,.13)*(1-span(p,.74,.80));back=.15*span(p,.13,.21)*(1-span(p,.66,.73));
     onBolt=bump(p,.0,.06,.22,.30)+bump(p,.58,.64,.82,.9);
   }else{
     lift=span(age,.14,.21)*(1-span(age,.50,.57));back=.15*span(age,.22,.32)*(1-span(age,.38,.48));
     onBolt=bump(age,.06,.14,.57,.68);
   }
   prism(x,.10,[[.34,-.19],[.44,-.205],[.48,-.30],[.34,-.39]],stock);
   prism(x,.08,[[.355,-.165],[.44,-.175],[.44,-.205],[.355,-.192]],stock);
   prism(x,.096,[[.44,-.205],[.62,-.212],[.62,-.30],[.48,-.30]],stock);
   prism(x,.098,[[.62,-.212],[1.24,-.222],[1.26,-.242],[1.22,-.272],[.62,-.302]],stock);
   tube(x,-.205,.62,.98,.076,.076,metal,10);
   tube(x,-.205,.98,muzzle-.08,.06,.044,metal,10);
   tube(x,-.205,muzzle-.08,muzzle,.064,.064,black,8);
   for(let i=0;i<3;i++)for(const side of [-1,1])box(x+side*.033,-.217,muzzle-.07+i*.022,.004,.024,.012,'101318');
   tube(x,-.205,.64-back,.72-back,.062,.062,steel,8);
   if(back>.03)tube(x,-.205,.72-back,.72,.05,.05,'b8c2c9',8);
   const a=lift*1.35,root=[x+.03,-.208,.70-back],dir=[Math.cos(a),Math.sin(a),0];
   limb(root,add3(root,dir,.075),.009,.009,steel,6);
   const knob=add3(root,dir,.095);
   gunFrame(knob[0],knob[1],knob[2],.036,.036,.036,black,6);
   box(x,-.32,.82,.07,.05,.13,black);
   for(const side of [-1,1])box(x+side*.03,-.296,1.14,.012,.016,.2,black);
   const sy=-.118;
   for(const z of [.72,.92])box(x,-.17,z,.05,.04,.03,black);
   tube(x,sy,.70,1.03,.052,.052,black,10);
   tube(x,sy,1.03,1.10,.052,.094,black,10);
   tube(x,sy,1.10,1.21,.094,.094,black,10);
   tube(x,sy,.62,.70,.08,.052,black,10);
   tube(x,sy,.56,.62,.08,.08,black,10);
   tube(x,sy,1.211,1.212,.074,.074,'6fb3c9',10);
   box(x,sy+.024,.86,.036,.03,.036,metal);
   box(x+.04,sy-.016,.86,.03,.032,.036,metal);
   triggerGuard(x,.645,.76,-.30,metal);
   pistolGrip(x,.09,stock,-.29);
   grip=[(knob[0]+.025-(x+.048))*onBolt,(knob[1]-.05-(-.426))*onBolt,(knob[2]-.035-.572)*onBolt];
   if(r){
     const rest=[x-.062,-.325,1.08],above=[x-.05,-.04,.67];
     work=keyPath(p,[[0,rest],[.12,[x-.16,-.40,.86]],[.27,above],[.62,above],[.74,rest]]);
     for(let k=0;k<3;k++){
       const u=(p-.27-k*.11)/.11;
       if(u>=0&&u<1){work=add3(work,[.04*Math.sin(Math.PI*u),-.11*Math.sin(Math.PI*u),0]);if(u<.5)tube(work[0]+.01,work[1]-.04,.62,.71,.022,.018,'c9a35a',6)}
     }
   }
   support=[1.08,-.325];glowWidth=.10;
 }else if(weapon===7){
   // Pump shotgun: racks the forend after every shot; reloads shell by shell through the loading port.
   const rest=[x-.062,-.365,1.12];
   let pump=.17*bump(age,.14,.27,.33,.46);
   if(r){
     pump=.17*bump(p,.86,.90,.91,.95);
     const pouch=[x-.22,-.72,.56],entry=[x+.005,-.375,.73],pushed=[x+.005,-.335,.86];
     const keys=[[0,rest],[.12,pouch]];
     for(let k=0;k<4;k++){const s=.12+k*.17;keys.push([s+.077,entry],[s+.11,pushed],[s+.17,pouch])}
     keys.push([.86,rest]);
     work=keyPath(p,keys);
     if(p>=.12&&p<.80){
       const u=((p-.12)%.17)/.17;
       if(u<.62){const o=add3(work,[0,.035,.03]);tube(o[0],o[1],o[2],o[2]+.012,.036,.036,'d2a85e',8);tube(o[0],o[1],o[2]+.012,o[2]+.12,.031,.031,'b0452f',8)}
     }
   }
   prism(x,.10,[[.62,-.19],[.92,-.19],[.92,-.295],[.64,-.30],[.62,-.29]],metal);
   box(x+.051,-.235,.79,.004,.044,.12,black);
   if(pump>.06)box(x+.045,-.235,.79,.004,.03,.07,'b0452f');
   box(x,-.302,.80,.05,.004,.10,'15181c');
   tube(x,-.205,.92,muzzle,.062,.058,steel,10);
   box(x,-.178,(muzzle+.92)/2,.018,.01,muzzle-.92,metal);
   for(let i=0;i<8;i++)box(x,-.176,.97+i*(muzzle-1.02)/7,.012,.01,.008,metal);
   box(x,-.17,muzzle-.025,.012,.012,.012,'d7af77');
   tube(x,-.264,.92,1.45,.052,.052,metal,8);
   tube(x,-.264,1.45,1.49,.058,.058,black,8);
   box(x,-.275,1.43,.064,.11,.03,metal);
   for(const side of [-1,1])box(x+side*.03,-.262,(1.0-pump+.92)/2,.006,.014,1.0-pump-.92+.2,black);
   const f=1.13-pump;
   gunFrame(x,-.266,f,.118,.092,.26,wood,10);
   for(let i=0;i<7;i++)gunFrame(x,-.266,f-.105+i*.035,.124,.098,.012,darkWood,10);
   loft(x,[[.625,-.198,-.296,.095],[.57,-.203,-.305,.086],[.51,-.206,-.322,.098],[.44,-.21,-.348,.114],[.37,-.216,-.372,.124],[.355,-.218,-.374,.124]],wood);
   loft(x,[[.355,-.218,-.374,.124],[.34,-.219,-.376,.124]],darkWood);
   triggerGuard(x,.645,.765,-.295,metal);
   pistolGrip(x,.09,wood,-.29);
   support=[f+.01,-.365];glowWidth=.104;
   if(r&&p>=.86)work=keyPath(p,[[.86,rest],[.9,[x-.062,-.365,f+.01]]]);
 }else if(weapon===lmgId){
   // Belt-fed LMG: feed cover lifts, box and belt are replaced, cover is slammed and the handle racked.
   const rest=[x-.062,-.355,1.09],boxHand=[x-.04,-.475,.86];
   const cover=r?1.05*span(p,.10,.20)*(1-span(p,.70,.75)):0;
   const charge=r?.15*span(p,.80,.85)*(1-span(p,.85,.87)):0;
   const shudder=age<.14?Math.sin(age*90)*(1-age/.14)*.004:0;
   prism(x,.13,[[.56,-.18],[.99,-.18],[.99,-.32],[.60,-.32],[.56,-.29]],metal);
   const start=layer.length;
   prism(x,.12,[[.58,-.162+shudder],[.86,-.162+shudder],[.92,-.18],[.58,-.18]],'3a4248');
   for(const side of [-1,1])box(x+side*.018,-.162+shudder,.72,.01,.032,.04,black);
   if(cover>.01)xform(start,[x,-.17,.58],cover,0,0);
   if(cover>.3)box(x,-.184,.75,.10,.004,.30,'2a3036');
   prism(x,.12,[[.99,-.19],[1.22,-.195],[1.22,-.27],[1.18,-.29],[.99,-.30]],black);
   for(let i=0;i<4;i++)for(const side of [-1,1])box(x+side*.061,-.26,1.03+i*.045,.004,.04,.02,'14181e');
   tube(x,-.21,.99,muzzle-.06,.064,.058,steel,10);
   tube(x,-.255,1.22,1.36,.036,.036,metal,6);
   tube(x,-.21,muzzle-.06,muzzle,.074,.074,black,6);
   box(x,-.18,muzzle-.15,.012,.05,.012,black);
   for(const z of [1.00,1.13])box(x-.05,-.18,z,.02,.04,.02,black);
   box(x-.05,-.145,1.065,.024,.018,.17,black);
   for(const side of [-1,1])box(x+side*.028,-.27,1.42,.01,.016,.26,black);
   box(x+.07,-.24,.76-Math.max(fireSlide*.03,charge),.02,.02,.05,black);
   const ammoBox=o=>{box(x-.04+o[0],-.44+o[1],.86+o[2],.17,.13,.22,'657054');box(x-.04+o[0],-.31+o[1],.86+o[2],.12,.01,.16,'4e5741')};
   const belt=!r||p<.22||p>.66;
   if(!r||p<.22)ammoBox([0,0,0]);
   if(r){
     const dropped=p>=.22?fall((p-.22)*T):0;
     if(p>=.22&&dropped<1.5)ammoBox([-.03*dropped,-dropped,0]);
     work=keyPath(p,[[0,rest],[.10,[x-.05,-.13,.84]],[.20,[x-.05,-.0,.80]],[.27,[x-.20,-.62,.72]],[.36,[x-.24,-.78,.66]],[.54,add3(boxHand,[-.02,-.08,0])],[.58,boxHand],
       [.61,[x-.02,-.16,.72]],[.67,[x+.03,-.16,.78]],[.70,[x-.05,-.0,.80]],[.75,[x-.05,-.13,.84]],[.80,[x+.11,-.235,.78]],[.85,[x+.11,-.235,.63]],[.89,[x+.07,-.32,.72]],[.97,rest]]);
     if(p>=.36&&p<.58)ammoBox([work[0]-boxHand[0],work[1]-boxHand[1],work[2]-boxHand[2]]);
     else if(p>=.58)ammoBox([0,0,0]);
     if(p>.62&&p<.76)for(let i=0;i<5;i++)if(p>.62+i*.01)box(x-.05+i*.026,-.182,.75,.02,.02,.07,'bf9c61');
   }
   if(belt)for(let i=0;i<5;i++)box(x+.072,-.272,.79+i*.032-fireSlide*.032,.03,.035,.022,'bf9c61');
   prism(x,.08,[[.40,-.19],[.56,-.2],[.56,-.30],[.40,-.35]],'495045');
   triggerGuard(x,.645,.76,-.32,metal);
   pistolGrip(x,.09,polymer,-.32);
   support=[1.09,-.355];glowWidth=.134;
 }else if(weapon===crossbowId){
   // Crossbow: string slaps forward and the limbs shiver; reload draws the string back and seats a new bolt.
   const rest=[x-.062,-.325,1.0];
   let stringZ=ammo>0?.83:1.32,flex=0;
   if(age<.7&&!r){stringZ=age<.03?mix(.83,1.35,age/.03):1.32+Math.sin(age*70)*Math.exp(-age*14)*.03;flex=Math.sin(age*55)*Math.exp(-age*9)*.035}
   if(r){
     const draw=span(p,.24,.60);stringZ=mix(1.32,.83,draw);flex=-.05*draw;
     work=keyPath(p,[[0,rest],[.14,[x,-.17,1.31]],[.24,[x,-.17,1.31]]]);
     if(p>=.24)work=[x,-.17,stringZ-.015];
     if(p>=.60)work=keyPath(p,[[.60,[x,-.17,.815]],[.70,[x-.2,-.55,.8]],[.80,[x-.05,-.25,1.0]],[.88,[x-.03,-.23,1.07]],[.96,rest]]);
     if(p>=.70&&p<.88){const b=add3(work,[.03,.03,.04]);limb(add3(b,[0,0,-.19]),add3(b,[0,0,.19]),.014,.014,'e6b77d',6)}
   }
   const armColor=packed?'a982da':'8e6245';
   const stringColor=packed?'9ce5ff':'dac7a7';
   prism(x,.09,[[.36,-.185],[.50,-.205],[.53,-.30],[.36,-.36]],armColor);
   prism(x,.10,[[.50,-.205],[1.20,-.212],[1.22,-.24],[1.18,-.27],[.53,-.30]],armColor);
   box(x,-.222,.86,.052,.024,.70,metal);
   box(x,-.199,.86,.012,.004,.70,'14181e');
   box(x,-.19,.70,.036,.04,.08,black);
   tube(x,-.162,.70,.74,.036,.036,'d94b4b',8);
   for(const side of [-1,1])box(x+side*.06,-.29,1.39,.012,.09,.012,metal);
   box(x,-.29,1.39,.13,.012,.012,metal);
   for(const side of [-1,1]){
     const arm=x+side*.38,limbPts=(dy)=>[[x,-.227+dy,1.23],[x+side*.24,-.212+dy,1.32+flex*.4],[arm,-.214+dy,1.23+flex],
       [arm,-.214+dy,1.265+flex],[x+side*.24,-.212+dy,1.39+flex*.4],[x,-.227+dy,1.32]];
     const top=limbPts(.012),bottom=limbPts(-.012);
     face(top,armColor,1.1);face(bottom,armColor,.72);
     for(let i=0;i<top.length;i++){const j=(i+1)%top.length;face([top[i],top[j],bottom[j],bottom[i]],armColor,.86)}
     face([[x,-.205,stringZ],[arm,-.207,1.24+flex],[arm,-.207,1.251+flex],[x,-.205,stringZ+.012]],stringColor,1);
   }
   if((ammo>0&&!r&&age>.12)||(r&&p>=.88))gunFrame(x,-.198,1.10,.024,.031,.38,'e6b77d',6);
   triggerGuard(x,.645,.76,-.30,metal);
   pistolGrip(x,.085,armColor,-.29);
   support=[1.0,-.325];glowWidth=.10;
 }else if(weapon===flameId){
   // Flamethrower: the jet shivers on its nozzle; a reload unscrews the fuel tank, drops it,
   // screws a fresh one in and pumps the pressure plunger twice.
   const enamel=packed?'6d4aa3':'b8392b',brass=packed?'9fd8ff':'c8a04a',tankCol=packed?'7d5cc4':'d9752e';
   const rest=[x-.062,-.355,1.17],tankAxis=[x,-.355,.95],seat=[x-.02,-.43,.95];
   const firing=age<.11&&!r?1:0,buzz=firing?Math.sin(clock*90)*.004:0;
   prism(x,.11,[[.42,-.165],[.97,-.165],[.97,-.285],[.50,-.30],[.42,-.255]],enamel);
   tube(x,-.222,.40,.43,.06,.1,black,10,.05,.1);
   for(let i=0;i<3;i++)box(x,-.165,.52+i*.14,.115,.012,.05,black);
   tube(x,-.2+buzz,.96,muzzle-.11,.07,.06,steel,10);
   tube(x,-.2+buzz,1.0,1.29,.112,.112,metal,10);
   for(let i=0;i<5;i++)for(const side of [-1,1])box(x+side*.057,-.2+buzz,1.03+i*.052,.004,.03,.022,'14181e');
   tube(x,-.2+buzz,muzzle-.12,muzzle,.085,.135,brass,10);
   tube(x,-.2+buzz,muzzle-.06,muzzle+.002,.10,.10,'1a1c20',10);
   for(let i=0;i<4;i++){const a=i*TAU/4+TAU/8;box(x+Math.cos(a)*.06,-.2+buzz+Math.sin(a)*.06,muzzle-.02,.022,.022,.05,brass)}
   box(x,-.155+buzz,1.24,.012,.024,.012,black);
   box(x,-.145+buzz,1.24,.006,.006,.008,accent);
   for(const side of [-1,1])box(x+side*.02,-.157,.50,.012,.022,.02,black);
   // Pressure gauge facing the player, needle jumps while firing.
   gunFrame(x-.07,-.155,.70,.075,.075,.02,brass,10);
   gunFrame(x-.07,-.155,.689,.06,.06,.004,'f2ead2',10);
   const needle=-.9+(r?-.6*bump(p,.3,.35,.66,.72):0)+firing*(.6+Math.sin(clock*40)*.15);
   box(x-.07+Math.cos(needle)*.012,-.155+Math.sin(needle)*.012,.684,.004,.004,.004,'c0392b');
   for(let i=1;i<4;i++)box(x-.07+Math.cos(needle)*.006*i,-.155+Math.sin(needle)*.006*i,.684,.006,.006,.003,'c0392b');
   limb([x-.07,-.19,.70],[x-.03,-.22,.74],.012,.012,black,6);
   const tank=(o,twist)=>{
     const start=layer.length;
     tube(x+o[0],-.355+o[1],.80+o[2],1.10+o[2],.13,.13,tankCol,12);
     for(const z of [.84,1.06])tube(x+o[0],-.355+o[1],z+o[2],z+.018+o[2],.136,.136,black,12);
     box(x+o[0],-.29+o[1],.95+o[2],.022,.012,.20,'f2d16b');
     tube(x+o[0],-.355+o[1],1.10+o[2],1.14+o[2],.06,.05,metal,8);
     box(x+o[0]+.068,-.355+o[1],.95+o[2],.006,.05,.09,'f5efe0');
     if(twist)xform(start,add3(tankAxis,o),0,0,twist);
   };
   limb([x,-.30,1.12],[x,-.235,1.16],.016,.016,black,6);
   const plunge=r?.05*(pulse(p,.74,.80)+pulse(p,.82,.88)):0;
   tube(x,-.355,1.14-plunge,1.19-plunge,.022,.022,steel,6);
   box(x,-.355,1.20-plunge,.06,.022,.022,'c0392b');
   prism(x,.05,[[1.15,-.285],[1.20,-.285],[1.19,-.43],[1.15,-.43]],black);
   if(!r)tank([0,0,0],0);
   else{
     const twistOff=span(p,.12,.28)*2.2,dropped=p>=.30?fall((p-.30)*T):0;
     if(p<.30)tank([0,-.012*span(p,.2,.3),0],twistOff);
     else if(dropped<1.5)tank([-.02*dropped,-dropped,0],2.2+dropped*3);
     const pouch=[x-.24,-.80,.62];
     const bring=keyPath(p,[[.36,pouch],[.42,pouch],[.52,add3(seat,[-.02,-.14,0])],[.56,seat]]);
     if(p>=.40&&p<.56)tank([bring[0]-seat[0],bring[1]-seat[1],bring[2]-seat[2]],-1.4);
     else if(p>=.56)tank([0,0,0],-1.4*(1-span(p,.56,.68)));
     work=keyPath(p,[[0,rest],[.10,add3(seat,[0,-.01,-.04])],[.12,seat],[.28,add3(seat,[0,0,0])],[.30,add3(seat,[-.04,-.06,0])],[.36,pouch],[.42,pouch],
       [.52,add3(seat,[-.02,-.14,0])],[.56,seat],[.68,seat],[.72,[x-.02,-.36,1.23]],[.77,[x-.02,-.36,1.18]],[.80,[x-.02,-.36,1.23]],[.85,[x-.02,-.36,1.18]],[.88,[x-.02,-.36,1.23]],[.97,rest]]);
   }
   triggerGuard(x,.645,.76,-.30,metal);
   pistolGrip(x,.088,black,-.29);
   support=[1.17,-.355];glowWidth=.12;
 }else if(weapon===sawId){
   // Saw launcher: the chambered disc leaves the mouth and the drum feeds the next one; a reload
   // opens the drum lid, drops in a new stack, shuts it and yanks the starter cord.
   const yellow=packed?'8a62c9':'d8a82b',motor=packed?'5fd0e8':'b83228';
   const rest=[x-.062,-.355,1.02],drum=[x-.135,-.21,.80];
   const sinceShot=age,feeding=!r&&sinceShot<.45;
   prism(x,.13,[[.44,-.158],[1.0,-.158],[1.03,-.19],[1.03,-.255],[1.0,-.29],[.48,-.30],[.44,-.26]],yellow);
   tube(x,-.225,.40,.45,.06,.11,black,8,.05,.1);
   for(let i=0;i<4;i++)box(x,-.158,.56+i*.1,.132,.008,.035,black);
   // Wide horizontal mouth for the flat discs.
   box(x,-.2,muzzle-.09,.30,.016,.18,yellow);
   box(x,-.248,muzzle-.09,.30,.016,.18,yellow);
   for(const side of [-1,1])box(x+side*.15,-.224,muzzle-.09,.016,.064,.18,black);
   box(x,-.224,1.04,.27,.05,.03,'1a1c20');
   for(let i=0;i<3;i++)box(x-.08+i*.08,-.19,muzzle-.012,.012,.012,.02,'eef3f5');
   const chambered=!r&&ammo>0&&!(sinceShot<.24)||r&&p>.92&&ammo>=0;
   const slide=feeding&&sinceShot>=.24?1-span(sinceShot,.24,.42):0;
   if(chambered)drawSawBlade([x-.12*slide,-.224,muzzle-.11-.15*slide],0,clock*(sinceShot<1.5?28:2),.11,packed);
   box(x,-.142,.98,.01,.03,.01,black);
   box(x,-.128,.98,.006,.006,.006,accent);
   for(const side of [-1,1])box(x+side*.024,-.15,.50,.014,.02,.02,black);
   // Side motor with a cooling fan that whirs after every shot.
   tube(x+.09,-.235,.52,.78,.075,.075,motor,10);
   for(let i=0;i<5;i++)tube(x+.09,-.235,.55+i*.045,.565+i*.045,.088,.088,'2b2f35',10);
   const fanSpin=clock*(sinceShot<1.2?60*(1-sinceShot/1.2)+4:4);
   for(let i=0;i<3;i++){const a=fanSpin+i*TAU/3;box(x+.09+Math.cos(a)*.022,-.235+Math.sin(a)*.022,.51,.012+Math.abs(Math.cos(a))*.025,.012+Math.abs(Math.sin(a))*.025,.008,'9aa4ad')}
   // Drum on the left side; the lid hinges open towards the player during a reload.
   limb(add3(drum,[0,-.06,0]),add3(drum,[0,.045,0]),.12,.12,'3a3f45',14);
   const lidOpen=r?bump(p,.12,.22,.58,.66):0;
   const lid=layer.length;
   limb(add3(drum,[0,.045,0]),add3(drum,[0,.062,0]),.125,.125,yellow,14);
   box(drum[0],drum[1]+.07,drum[2]-.06,.04,.014,.04,black);
   if(lidOpen>.01)xform(lid,add3(drum,[0,.06,.12]),-1.6*lidOpen,0,0);
   const discs=r?(p>.5?4:p>.12?0:Math.max(0,ammo-1)):Math.max(0,ammo-1);
   for(let i=0;i<Math.min(discs,4);i++)limb(add3(drum,[0,-.048+i*.022,0]),add3(drum,[0,-.036+i*.022,0]),.108,.108,i%2?'d6dde2':'b8c2c8',12);
   if(!r)box(drum[0]-.122,drum[1],drum[2],.006,.07,.03,ammo>1?'7be38a':'d9534f');
   // Starter cord T-handle at the rear of the motor.
   let cord=[x+.09,-.235,.47];
   if(r&&p>=.74&&p<.92){const yank=bump(p,.76,.82,.84,.92);cord=add3(cord,[.06*yank,.04*yank,-.26*yank]);limb([x+.09,-.235,.50],cord,.004,.004,'eae0c8',4)}
   box(cord[0],cord[1],cord[2],.07,.022,.022,black);
   if(r){
     const pouch=[x-.26,-.78,.6],stackAt=add3(drum,[0,.02,0]);
     work=keyPath(p,[[0,rest],[.08,add3(drum,[.02,.06,-.13])],[.12,add3(drum,[.02,.08,-.12])],[.22,add3(drum,[.03,.18,0])],[.30,pouch],[.36,pouch],
       [.46,add3(stackAt,[0,.16,0])],[.52,add3(stackAt,[0,.03,0])],[.56,add3(drum,[.03,.2,0])],[.60,add3(drum,[.03,.2,.04])],[.66,add3(drum,[.02,.08,-.1])],
       [.72,[x+.04,-.235,.47]],[.76,[x+.08,-.235,.47]],[.82,add3(cord,[0,0,0])],[.84,[x+.15,-.195,.21]],[.92,[x+.09,-.235,.47]],[.98,rest]]);
     if(p>=.76&&p<.92)work=[cord[0]-.03,cord[1]-.01,cord[2]];
     if(p>=.34&&p<.52)for(let i=0;i<4;i++)limb(add3(work,[.02,.02+i*.022,.04]),add3(work,[.02,.032+i*.022,.04]),.108,.108,i%2?'d6dde2':'b8c2c8',12);
   }
   prism(x,.05,[[.98,-.29],[1.04,-.29],[1.03,-.43],[.98,-.43]],black);
   triggerGuard(x,.645,.76,-.30,metal);
   pistolGrip(x,.088,black,-.29);
   support=[1.01,-.355];glowWidth=.14;
 }
 if(!bare){
   const hand=[x+.048+grip[0],-.426+grip[1],.572+grip[2]],elbow=[x+.06+grip[0]*.6,-.50+grip[1]*.6,.32+grip[2]*.6];
   gunFrame(hand[0],hand[1],hand[2],.165,.149,.207,'33363c');
   gunFrame(hand[0],hand[1]+.06,hand[2]+.01,.12,.04,.13,'4a4f58');
   gunFrame(hand[0]+(elbow[0]-hand[0])*.45,hand[1]-.02,hand[2]-.105,.17,.15,.04,'1d1f23');
   gunFrame(x+.048+grip[0]*.6,-.453+grip[1]*.6,.422+grip[2]*.6,.186,.155,.184,'41485b');
 }
 if(bare){}
 else if(work)drawHand(work);
 else if(support)drawHand([x-.05,support[1]+.012,support[0]]);
 if(packed){
   for(const side of [-1,1]){
     box(x+side*(glowWidth/2+.006),-.247,.79,.012,.05,.16,'89d9ed');
     box(x+side*(glowWidth/2+.012),-.262,.85,.006,.02,.09,'c0a1f8');
   }
 }
}

function drawCasing(age){
 if(weapon===2||weapon===5||weapon===6||weapon===crossbowId||weapon===flameId||weapon===sawId)return;
 const delay=weapon===7?.25:weapon===sniperId?.30:.016,t=age-delay;
 if(t<0||t>.42)return;
 const o=weapon===sniperId?[.36,-.19,.67]:weapon===0?[.35,-.18,.84]:[.37,-.21,.79];
 const p=[o[0]+t*.95,o[1]+t*1.25-fall(t)*1.25,o[2]-t*.32];
 const a=t*30,d=norm3([Math.cos(a)*.6,Math.sin(a),.4]);
 const big=weapon===7,len=big?.075:weapon===0||weapon===1?.045:.06;
 limb(p,add3(p,d,len),big?.019:.012,big?.019:.011,big?'b0452f':'cb9d4f',6);
 if(big)limb(add3(p,d,-.012),p,.02,.02,'d2a85e',6);
}
// The end face of each bore in model coordinates, including the two Boomstick barrels.
const muzzleOffsets=[[-.207,0],[-.215,0],[-.205,0],[-.215,0],[-.205,0],
  [-.230,.042],[-.215,0],[-.205,0],[-.21,0],[-.2,0],[-.2,.03],[-.2,0]];
function muzzleTips(){
 const [y,offset]=muzzleOffsets[weapon],z=.78+barrelLengths[weapon]+offset+.004;
 return weapon===2?[[.284,y,z],[.356,y,z]]:[[.32,y,z]];
}
function drawFlameJet(age){
 // Pilot light always burns; while the trigger is held a roaring jet leaves the nozzle.
 const z=.78+barrelLengths[flameId]+.01,y=-.2,flick=Math.sin(clock*47)*.006;
 blob(.32,y-.045,z-.02,.012,.016+flick,.012,packed?'9ff0ff':'5aa8ff',6,3);
 if(age>.11||reloading)return;
 const t=clock*31;
 for(let i=0;i<6;i++){
   const k=i/5,r=.035+k*.11,jit=Math.sin(t+i*1.7)*.012*k;
   blob(.32+jit,y+k*.03,z+.04+k*.42,r,r*.85,r*1.3,packed?flamePalette[1][Math.min(3,i)]:flamePalette[0][Math.min(3,i)],7,3);
 }
}
function drawMuzzleFlash(age){
 if(weapon===flameId){drawFlameJet(age);return}
 if(weapon===sawId)return;
 if(weapon===crossbowId||(weapon===2&&breakAngle>.01))return;
 for(const [x,y,z] of muzzleTips()){
   const hole=weapon===2?.027:weapon===5?.022:.027;
   const center=[x,y,z];
   const bore=Array.from({length:8},(_,i)=>{
     const a=TAU*i/8;
     return [x+Math.cos(a)*hole,y+Math.sin(a)*hole,z];
   });
   face(bore,weapon===5?'456b6c':'222632',1);
   if(age>=.068)continue;
   const size=(1-age/.068)*(weapon===2?.145:weapon===5?.114:.123);
   const glow=weapon===5?(packed?'b88aff':'72ffcf'):'ffae4c';
   const rays=Array.from({length:12},(_,i)=>{
     const angle=TAU*i/12+.20,reach=size*(i%2?.36:1);
     return [x+Math.cos(angle)*reach,y+Math.sin(angle)*reach,z+.014];
   });
   const root=[x,y,z+.025];
   for(let i=0;i<rays.length;i++)face([root,rays[i],rays[(i+1)%rays.length]],glow,1);
   blob(...center,size*.32,size*.31,.049,weapon===5?'d9fff1':'fff3ba',7,3);
 }
}
const momentumStrength=()=>clamp((Math.hypot(velocityX,velocityZ)-8)/21,0,1);
function drawSlideWind(){
 const motion=Math.max(slideBlend,dashBlend,momentumStrength()*.8);
 if(mode!=='live'||motion<.025)return;
 const hold=matchMedia('(prefers-reduced-motion: reduce)').matches;
 ctx.lineWidth=Math.max(1,height/340);
 for(let i=0;i<18;i++){
   const angle=(i+.35)*TAU/18;
   const pulse=hold?.6:(clock*2.1+i*.618)%1;
   const edge=.75+pulse*.27,end=edge+.06+pulse*.09;
   const x=Math.cos(angle)*width*.52,y=Math.sin(angle)*height*.55;
   const alpha=motion*(hold?.16:.11+.23*Math.sin(pulse*Math.PI));
   ctx.strokeStyle='rgba(222,243,255,'+alpha+')';
   ctx.beginPath();
   ctx.moveTo(width/2+x*edge,height/2+y*edge);
   ctx.lineTo(width/2+x*end,height/2+y*end);
   ctx.stroke();
 }
}
function drawBurning(e){
 const v=parts(e),s=v.s;
 if(coords(v.h)[2]<1.2)return;
 goreBurn(e);
}
function drawChestBase(x,z,sink){
   // Old wooden chest with iron corners, feet and a glowing snake carved into the front.
   const fz=z-.43,y0=sink;
   for(const sx of [-1,1])for(const sz of [-1,1])box(x+sx*.6,y0+(0),z+sz*.36,.14,.08,.14,'2a2622');
   box(x,y0+.08,z,1.32,.64,.84,'5b3a26');
   for(let i=0;i<4;i++){box(x,y0+.14+i*.15,fz-.005,1.26,.012,.02,'3a2418');box(x,y0+.14+i*.15,z+.425,1.26,.012,.02,'3a2418')}
   for(const sx of [-1,1]){
     box(x+sx*.665,y0+(.14),z,.02,.5,.8,'4e3120');
     for(const sz of [-1,1])box(x+sx*.64,y0+(.08),z+sz*.4,.08,.64,.08,'7d838b');
     box(x+sx*.42,y0+(.08),fz-.01,.07,.64,.03,'6b7178');
     box(x+sx*.42,y0+(.08),z+.43,.07,.64,.03,'6b7178');
     for(const sy of [.18,.62])box(x+sx*.42,y0+(sy),fz-.03,.03,.03,.02,'b9bec4');
   }
   box(x,y0+.08,z,1.34,.05,.86,'6b7178');box(x,y0+.67,z,1.34,.05,.86,'6b7178');
   // Glowing green snake slithering across a dark plaque.
   box(x,y0+.24,fz-.012,.48,.34,.012,'2e1d14');
   for(let i=0;i<9;i++){const k=i/8;box(x-.19+i*.04,y0+(.37+.06*Math.sin(i*1.15)),fz-.022,.05,.045-.012*(1-k),.012,'9dff8a')}
   box(x+.18,y0+(.385),fz-.022,.075,.06,.012,'9dff8a');
   box(x+.195,y0+(.425),fz-.03,.014,.014,.01,'1a1a1a');
   box(x+.235,y0+(.395),fz-.026,.04,.01,.01,'ff5d5d');
}
function boxLidAngle(){
 if(!boxDraw)return 0;
 const {phase,t}=boxDraw;
 if(phase==='spin')return 1.9*easeMotion(t/.4);
 if(phase==='ready')return 1.9;
 if(phase==='joker')return 1.9*(1-easeMotion((t-2.2)/.35));
 if(phase==='rise')return 0;
 return 1.9*(1-easeMotion((t-.15)/.3));
}
// World copy of a first-person model, without the hands, laid on its side above the chest.
function drawBoxWeapon(id,center,heading,size){
 const saved={weapon,packed,ammo,reloading,reloadTotal,layer},geom=[];
 weapon=id;packed=false;ammo=guns[id].cap;reloading=0;reloadTotal=0;layer=geom;
 try{makeWeaponModel(Infinity,0,0,true)}finally{({weapon,packed,ammo,reloading,reloadTotal,layer}=saved)}
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const f of geom)for(const v of f.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}
 const mid=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2],scale=Math.min(size/(hi[2]-lo[2]),1.35);
 const c=Math.cos(heading),sn=Math.sin(heading);
 for(const f of geom){
   layer.push({col:f.col,v:f.v.map(([vx,vy,vz])=>{
     const dx=(vx-mid[0])*scale,dy=(vy-mid[1])*scale,dz=(vz-mid[2])*scale;
     return [center[0]+dx*c+dz*sn,center[1]+dy,center[2]-dx*sn+dz*c];
   })});
 }
}
function chestSink(){
 if(!boxDraw)return 0;
 if(boxDraw.phase==='joker')return -1.05*easeMotion((boxDraw.t-2.75)/(jokerSink-2.95));
 if(boxDraw.phase==='rise')return -1.05*(1-easeMotion(boxDraw.t/(jokerRise*.8)));
 return 0;
}
function drawGoldenSnake(x,y,z,t){
 // Golden snake: a flat coil in the chest, then the neck rears up and the head sways and hisses.
 const rear=easeMotion(t/1.1),spin=t*1.6,coil=22;
 for(let i=0;i<coil;i++){
   const k=i/(coil-1),a=spin+k*TAU*1.6,r=.34-.2*k,w=.095-.02*k;
   blob(x+Math.cos(a)*r,y+.04+k*.1,z+Math.sin(a)*r*.75,w,w*.8,w,i%3?'ffd54a':'e9a82a',6,3);
 }
 const sway=Math.sin(t*3.2)*.12*rear;
 let px=x,py=y+.16,pz=z;
 for(let i=1;i<=7;i++){
   const k=i/7;
   px=x+sway*k*k;py=y+.16+k*.62*rear;pz=z-.06*k;
   blob(px,py,pz,.08-.012*k,.07,.08-.012*k,i%2?'ffd54a':'e9a82a',6,3);
 }
 const hy=py+.07,hz=pz-.07;
 blob(px,hy,hz,.12,.08,.14,'ffe27a',8,4);
 for(const side of [-1,1]){blob(px+side*.065,hy+.04,hz-.06,.025,.025,.025,'1b1408',5,3);blob(px+side*.065,hy+.045,hz-.075,.008,.008,.008,'ff3b3b',4,2)}
 if(Math.sin(t*12)>-.2){const tz=hz-.15;face([[px,hy-.02,hz-.12],[px-.03,hy-.03,tz-.07],[px,hy-.025,tz-.03],[px+.03,hy-.03,tz-.07]],'ff4d4d',1)}
}
function drawBeaconOverlay(){
 // Glowing golden column drawn over the scene, so the chest can be found through houses and fog.
 if(mode!=='live'||!chestSite)return;
 const sink=chestSink();if(sink<-1)return;
 const {x,z}=chestSite,d=Math.hypot(cam.x-x,cam.z-z);
 if(d<5)return;
 const a=coords([x,1.1+sink,z]),b=coords([x,30,z]);
 if(a[2]<.2&&b[2]<.2)return;
 const clip=(p,q)=>{if(p[2]>=.2)return p;const t=(.2-p[2])/(q[2]-p[2]);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.2]};
 const [x0,y0]=screen(clip(a,b)),[x1,y1]=screen(clip(b,a));
 const fade=clamp((d-5)/6,0,1),pulse=.75+.25*Math.sin(clock*3);
 ctx.save();ctx.lineCap='round';
 for(const [w,alpha] of [[7,.10],[3.5,.22],[1.4,.75]]){
   const g=ctx.createLinearGradient(x0,y0,x1,y1);
   g.addColorStop(0,'rgba(255,226,140,'+alpha*fade*pulse+')');g.addColorStop(1,'rgba(255,226,140,0)');
   ctx.strokeStyle=g;ctx.lineWidth=Math.max(1,w*height/300);
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
 }
 ctx.restore();
}
function drawMysteryBox(){
 const chest=chestSite;if(!chest)return;
 const {x,z}=chest,sink=chestSink(),tilt=boxLidAngle(),first=layer.length;
 try{drawChestParts(chest,x,z,sink,tilt)}finally{if(chest.yaw)xform(first,[x,0,z],0,chest.yaw,0)}
}
function drawChestParts(chest,x,z,sink,tilt){
 let jx=0;
 if(boxDraw?.phase==='joker'&&boxDraw.t>2.5)jx=Math.sin(clock*55)*.035;
 drawChestBase(x+jx,z,sink);
 const start=layer.length;
 // Lid built closed, then swung open around the hinge at the back.
 box(x,.72,z,1.36,.13,.88,'6b4630');
 box(x,.85,z,1.2,.04,.72,'5b3a26');
 for(const sx of [-1,1]){box(x+sx*.42,.715,z,.07,.15,.9,'6b7178');for(const sz of [-1,1])box(x+sx*.64,.715,z+sz*.41,.09,.15,.09,'7d838b')}
 box(x,.73,z-.445,.16,.1,.03,'c9a24a');
 box(x,.70,z-.455,.06,.06,.02,'2a2622');
 if(tilt>.001)xform(start,[x,.72,z+.44],-tilt,0,0);
 if(sink||jx)xform(start,[x,0,z],0,0,0,[jx,sink,0]);
 if(!boxDraw||boxDraw.phase==='rise'){
   for(let i=0;i<2;i++){const a=clock*1.2+i*Math.PI;blob(x+Math.cos(a)*.5,1.0+sink+.08*Math.sin(clock*2+i),z+Math.sin(a)*.3,.025,.025,.025,'b7ffa6',5,3)}
   if(boxDraw)for(let i=0;i<8;i++){const a=i*TAU/8+clock;blob(x+Math.cos(a)*.9,.1+boxDraw.t*.8,z+Math.sin(a)*.7,.04,.04,.04,'ffe27a',5,3)}
   return;
 }
 if(boxDraw.phase==='joker'){
   const t=boxDraw.t;
   if(t<2.6){
     face([[x-.6,.70,z-.36],[x+.6,.70,z-.36],[x+.6,.70,z+.36],[x-.6,.70,z+.36]],'ffd04a',1.1);
     drawGoldenSnake(x,.72-.6*easeMotion((t-2.0)/.5),z,t);
   }else{
     // Dust kicked up while the chest sinks into the street.
     for(let i=0;i<10;i++){const a=i*TAU/10+i,k=((t-2.6)*1.3+i*.13)%1;blob(x+Math.cos(a)*(.8+k*.5),.05+k*.5,z+Math.sin(a)*(.6+k*.4),.09*(1-k)+.02,.07*(1-k)+.02,.09*(1-k)+.02,'7a7166',5,3)}
   }
   return;
 }
 const open=clamp(tilt/1.9,0,1);
 // Golden glow from inside the chest.
 face([[x-.6,.70,z-.36],[x+.6,.70,z-.36],[x+.6,.70,z+.36],[x-.6,.70,z+.36]],'ffe7a0',.6+.5*open);
 const lift=boxLift(),id=boxDraw.phase==='spin'?boxDraw.shown:boxDraw.selected;
 if(boxDraw.phase!=='close'||boxDraw.lost&&lift>.04){
   const heading=Math.PI/2+(boxDraw.phase==='ready'?.22*Math.sin(boxDraw.t*1.3):0);
   drawBoxWeapon(id,[x,.84+lift,z],heading,1.12);
 }
 const rays=boxDraw.phase==='close'?1-boxDraw.t/boxClose:1;
 for(let i=0;i<10;i++){
   const k=(clock*.55+i/10)%1,a=i*2.39+clock*.4;
   blob(x+Math.cos(a)*.48*(1-k*.4),.78+k*1.6*rays,z+Math.sin(a)*.28*(1-k*.4),.03*(1-k),.05*(1-k),.03*(1-k),k<.5?'fff2b0':'ffd45e',5,3);
 }
}
function drawSpawningSnake(enemy){
 const progress=spawnProgress(enemy);
 if(progress===1){snake(enemy);return}
 const origin=layer.length;
 snake(enemy);
 const rise=easeMotion(progress),size=mix(.35,1,rise),offset=(1-rise)*.63;
 for(let i=origin;i<layer.length;i++){
   layer[i].v=layer[i].v.map(([x,y,z])=>[
     mix(enemy.x,x,size),y*size-offset,mix(enemy.z,z,size)
   ]);
 }
 for(let i=0;i<8;i++){
   const angle=i*TAU/8+progress*.33,radius=.38+progress*1.12;
   const x=enemy.x+Math.cos(angle)*radius,z=enemy.z+Math.sin(angle)*radius;
   const y=.10+Math.sin(progress*Math.PI)*(.24+i%3*.13),r=.055+.084*Math.sin(progress*Math.PI);
   blob(x,y,z,r,r,r,'d4bd93',6,3);
 }
 const radius=.42+progress*1.1;
 for(let i=0;i<12;i++){
   const a=i*TAU/12,b=(i+1)*TAU/12;
   const point=(angle,distance)=>[enemy.x+Math.cos(angle)*distance,.025,enemy.z+Math.sin(angle)*distance];
   face([point(a,radius),point(b,radius),point(b,radius-.035),point(a,radius-.035)],'e6c89d',1-progress*.22);
 }
}
function drawDrop(drop){
 // Pisca nos últimos 5 s antes de sumir, como aviso.
 if(drop.time<5&&Math.sin(clock*(drop.time<2?30:16))<0)return;
 const x=drop.x,z=drop.z,floor=floorHeight(x,z),y=floor+.75+Math.sin(clock*4.5)*.13;
 const span=.46,ax=Math.cos(cam.yaw),az=-Math.sin(cam.yaw);
 const point=(side,lift,front=0)=>[x+ax*side-Math.sin(cam.yaw)*front,y+lift,z+az*side-Math.cos(cam.yaw)*front];
 const kind=drop.kind,accent=dropKinds[kind].color,dark='293038',light='fff4d6';
 // Feixe de luz fininho e anel no chão para achar o power-up no escuro.
 const back=.06,bx=Math.sin(cam.yaw)*back,bz=Math.cos(cam.yaw)*back;
 const beam=(side,lift0,lift1)=>[[x+ax*side+bx,floor+lift0,z+az*side+bz],[x+ax*side+bx,floor+lift1,z+az*side+bz]];
 const [b0,b1]=beam(-.035,.02,4.2),[c0,c1]=beam(.035,.02,4.2);
 face([b0,c0,c1,b1],accent,.75);
 for(let i=0;i<14;i++){
   const a=i*TAU/14+clock*.8,b=(i+.6)*TAU/14+clock*.8,r=.62+.06*Math.sin(clock*5);
   const at=(ang,rr)=>[x+Math.cos(ang)*rr,floor+.04,z+Math.sin(ang)*rr];
   face([at(a,r),at(b,r),at(b,r-.07),at(a,r-.07)],accent,1);
 }
 const panel=[point(-span,-.35),point(span,-.35),point(span,.35),point(-span,.35)];
 face(panel,accent,1);
 const mark=(points,col,front=.032)=>face(points.map(([side,lift])=>point(side,lift,front)),col,1);
 mark([[-.39,-.29],[.39,-.29],[.39,.29],[-.39,.29]],dark,.014);
 if(kind==='insta'){
   mark([[-.24,-.05],[-.24,.14],[-.15,.24],[.15,.24],[.24,.14],[.24,-.05],[.13,-.10],[-.13,-.10]],'fff0c3');
   mark([[-.13,-.087],[.13,-.087],[.12,-.23],[-.12,-.23]],'fff0c3');
   for(const side of [-1,1]){
     const eye=side*.103;
     mark([[eye-.062,.11],[eye+.062,.11],[eye+.047,-.025],[eye-.047,-.025]],dark,.046);
   }
   mark([[-.042,-.084],[0,-.015],[.042,-.084]],dark,.046);
   for(const tooth of [-.05,.05])mark([[tooth-.013,-.17],[tooth+.013,-.17],[tooth+.013,-.232],[tooth-.013,-.232]],dark,.046);
 }else if(kind==='double'){
   // "×2"
   mark([[-.30,.12],[-.25,.16],[-.04,-.12],[-.09,-.16]],accent);
   mark([[-.09,.16],[-.04,.12],[-.25,-.16],[-.30,-.12]],accent);
   mark([[.04,.15],[.29,.15],[.29,.21],[.04,.21]],accent);
   mark([[.23,-.03],[.29,-.03],[.29,.21],[.23,.21]],accent);
   mark([[.04,-.03],[.29,-.03],[.29,.03],[.04,.03]],accent);
   mark([[.04,-.21],[.10,-.21],[.10,.03],[.04,.03]],accent);
   mark([[.04,-.21],[.29,-.21],[.29,-.15],[.04,-.15]],accent);
 }else if(kind==='freeze'){
   // Floco de neve: três barras cruzadas com pontas.
   for(let k=0;k<3;k++){
     const a=k*Math.PI/3,c=Math.cos(a),sn=Math.sin(a),w=.026,len=.235;
     mark([[-c*len-sn*w,-sn*len+c*w],[c*len-sn*w,sn*len+c*w],[c*len+sn*w,sn*len-c*w],[-c*len+sn*w,-sn*len-c*w]],accent);
     for(const end of [-1,1]){
       const ex=c*len*.62*end,ey=sn*len*.62*end;
       for(const fork of [-1,1]){
         const fa=a+fork*.8+(end<0?Math.PI:0),fx2=ex+Math.cos(fa)*.09,fy2=ey+Math.sin(fa)*.09;
         mark([[ex,ey],[fx2,fy2],[fx2+.018,fy2+.018],[ex+.018,ey+.018]],light,.04);
       }
     }
   }
   mark([[-.04,0],[0,.04],[.04,0],[0,-.04]],light,.046);
 }else if(kind==='nuke'){
   // Lata de veneno com caveira de cobra.
   mark([[-.17,-.25],[.17,-.25],[.17,.17],[-.17,.17]],accent);
   mark([[-.07,.17],[.07,.17],[.07,.24],[-.07,.24]],'c9ced3');
   mark([[.07,.21],[.17,.21],[.17,.24],[.07,.24]],'c9ced3');
   mark([[-.10,-.06],[-.10,.06],[-.05,.11],[.05,.11],[.10,.06],[.10,-.06],[.05,-.10],[-.05,-.10]],light,.046);
   for(const side of [-1,1])mark([[side*.05-.025,.04],[side*.05+.025,.04],[side*.05+.018,-.01],[side*.05-.018,-.01]],dark,.058);
   mark([[-.13,-.19],[.13,-.19],[.13,-.16],[-.13,-.16]],dark,.046);
 }else{
   for(const side of [-.22,0,.22]){
     mark([[side-.063,-.19],[side+.063,-.19],[side+.063,.08],[side,.237],[side-.063,.08]],accent);
     mark([[side-.073,-.14],[side+.073,-.14],[side+.073,-.19],[side-.073,-.19]],'e0ffda',.046);
   }
 }
}
function drawElectricField(field){
 const palette=field.packed?'c4a6ff':'7de0ff';
 const point=(angle,radius,y=.045)=>{
   const x=field.x+Math.cos(angle)*radius,z=field.z+Math.sin(angle)*radius;
   return [x,floorHeight(x,z)+y,z];
 };
 const pulse=field.flash/.35,outer=field.radius;
 for(let i=0;i<20;i++){
   const start=i*TAU/20,end=start+TAU*.72/20;
   face([point(start,outer),point(end,outer),point(end,outer-.09),point(start,outer-.09)],palette,.76+.24*pulse);
 }
 if(pulse>.1){
   for(let i=0;i<6;i++){
     const angle=i*TAU/6+clock*1.5;
     const root=point(angle,outer*(.30+.56*(1-pulse)));
     const top=point(angle+.13,outer*(.30+.56*(1-pulse)),.23+pulse*.29);
     const tip=[top[0]+.065,top[1]+.03,top[2]+.025];
     face([root,top,tip],'edfbff',1);
   }
 }
 blob(field.x,floorHeight(field.x,field.z)+.14,field.z,.11,.15,.11,palette,7,4);
}
function drawSawBlade(center,heading,spin,radius,packedLook){
 // Flat disc lying in the travel plane: teeth around a steel plate and a red hub.
 const right=[Math.cos(heading),0,-Math.sin(heading)],ahead=[Math.sin(heading),0,Math.cos(heading)];
 const at=(a,r,h)=>[center[0]+(right[0]*Math.cos(a)+ahead[0]*Math.sin(a))*r,center[1]+h,center[2]+(right[2]*Math.cos(a)+ahead[2]*Math.sin(a))*r];
 const teeth=14,steel=packedLook?'b9f2ff':'c9d3d8',edge=packedLook?'e9fbff':'eef3f5';
 const rim=[];
 for(let i=0;i<teeth;i++){
   const a=spin+i*TAU/teeth;
   rim.push(at(a,radius*.82,0),at(a+TAU/teeth*.35,radius,0));
 }
 face(rim.map(([x,y,z])=>[x,y+.012,z]),steel,1.08);
 face(rim.map(([x,y,z])=>[x,y-.012,z]),steel,.7);
 for(let i=0;i<teeth;i++){
   const a=spin+i*TAU/teeth;
   face([at(a,radius*.82,.014),at(a+TAU/teeth*.35,radius,.014),at(a+TAU/teeth*.35,radius*.86,.014)],edge,1.15);
 }
 for(let i=0;i<4;i++){const a=spin*1.0+i*TAU/4;face([at(a,radius*.28,.016),at(a+.32,radius*.62,.016),at(a+.62,radius*.5,.016)],'5c6670',1)}
 blob(center[0],center[1],center[2],radius*.2,.03,radius*.2,packedLook?'c88cff':'c0392b',8,3);
}
function drawProjectile(shot){
 const [x,y,z]=shot.position;
 if(shot.kind==='saw'){drawSawBlade(shot.position,Math.atan2(shot.dir[0],shot.dir[2]),shot.spin,shot.packed?.34:.26,shot.packed);return}
 if(shot.kind==='bolt'){
   const tip=[x,y,z],d=shot.dir;
   const tail=[x-d[0]*.62,y-d[1]*.62,z-d[2]*.62];
   const side=Math.abs(d[1])>.98?[.036,0,0]:[d[2]*.036,0,-d[0]*.036];
   const anchor=tail.map((value,index)=>value+side[index]);
   const other=tail.map((value,index)=>value-side[index]);
   face([tip,anchor,other],shot.packed?'a6eaff':'f0c78a',1);
   blob(x,y,z,.037,.037,.037,shot.packed?'c5f7ff':'cabcaa',6,3);
 }else{
   blob(x,y,z,.19,.19,.19,shot.packed?'e0a5ff':'a8ffd6',8,4);
   blob(x-shot.dir[0]*.28,y-shot.dir[1]*.28,z-shot.dir[2]*.28,.13,.13,.13,'58cf97',7,4);
 }
}
function render(){focal=height*.83*(1+zoom*(weapon===4?1.48:.44)-sprintBlend*.09-Math.max(dashBlend*.12,momentumStrength()*.10))*(1+viewFov);cy=Math.cos(cam.yaw);sy=Math.sin(cam.yaw);cp=Math.cos(cam.pitch);sp=Math.sin(cam.pitch);sky();const insideCastle=cam.z>66;for(let f of map)if(!insideCastle||f.zmax>38)drawFace(f);if(cam.z>36)for(const f of castleInterior)drawFace(f);layer=[];for(let e of mode==='intro'?mascots:mobs){if(coords([e.x,1,e.z])[2]<-2)continue;drawSpawningSnake(e);if(e.burn>0)drawBurning(e)}drawMysteryBox();
for(let shot of venom){const u=clamp(shot.t/shot.duration,0,1),x=mix(shot.src[0],shot.x,u),z=mix(shot.src[2],shot.z,u),y=mix(shot.src[1],floorHeight(shot.x,shot.z)+.07,u)+(shot.arc??3.7)*4*u*(1-u);
 blob(x,y,z,.21,.24,.21,shot.reflected?(shot.perfect?'ffe27a':'d8f6ff'):'3caff4',8,4);
 for(let i=0;i<24;i++){let a=i*TAU/24,b=(i+1)*TAU/24;let mark=(a,r)=>{const x=shot.x+Math.cos(a)*r,z=shot.z+Math.sin(a)*r;return [x,floorHeight(x,z)+.075,z]};face([mark(a,1.99),mark(b,1.99),mark(b,2.15),mark(a,2.15)],'7be8ff',.86+.14*Math.cos(u*20))}
}for(const ember of embers){
 const fade=1-ember.t/ember.life,grow=Math.min(1,ember.t*5),r=.62*grow*(.55+.45*fade);
 if(r<.05)continue;
 const y=floorHeight(ember.x,ember.z)+.06,hot=Math.sin(clock*13+ember.spin)>0;
 const corner=(a,rr)=>[ember.x+Math.cos(ember.spin+a)*rr,y,ember.z+Math.sin(ember.spin+a)*rr];
 face([corner(0,r),corner(1.4,r*.8),corner(3.1,r),corner(4.6,r*.85)],fade>.5?(hot?'ff8a2a':'ff5a1a'):'8a2a12',1.25);
 if(fade>.3)face([corner(.7,r*.45),corner(2.2,r*.4),corner(3.8,r*.5),corner(5.3,r*.4)].map(([x,yy,z])=>[x,yy+.01,z]),hot?'ffe07a':'ffb347',1.3);
}drawDistricts();drawCastle();drawBossWaves();
for(const drop of drops)drawDrop(drop);
for(const field of electricFields)drawElectricField(field);
drawBlood();drawGore();
for(const shot of projectiles)drawProjectile(shot);
for(const f of flames)drawFlame(f);
for(const b of bombs)drawBomb(b);for(let f of fx){let s=f.r*(.2+.8*(1-f.t/f.life));if(f.ring){for(let i=0;i<28;i++){
 const a=i*TAU/28,b=(i+1)*TAU/28,at=(ang,r)=>[f.x+Math.cos(ang)*r,f.y,f.z+Math.sin(ang)*r];
 face([at(a,s),at(b,s),at(b,s-.24),at(a,s-.24)],f.color,1);
 }}else if(f.plasma){for(let i=0;i<9;i++){const a=i*TAU/9;blob(f.x+Math.cos(a)*s*.70,f.y+Math.sin(a*2)*s*.23,f.z+Math.sin(a)*s*.70,s*.19,s*.19,s*.19,f.color,6,3)}}else blob(f.x,f.y,f.z,s,s,s,f.color,8,4)}for(let f of layer)drawFace(f);nightPass();drawBloodMoon();const showWeapon=mode!=='intro'&&!sniperScoped();
if(showWeapon)drawFirstPerson();
retroColors();ctx.putImageData(img,0,0);drawBeaconOverlay();drawSmoke(showWeapon);drawSlideWind();
$('reticle').style.opacity=String(weapon===5?1:1-clamp((zoom-.36)*3,0,1));
if(mode==='live'&&sniperScoped()){
 const radius=height*.43;ctx.fillStyle='#0a0e13';ctx.beginPath();ctx.rect(0,0,width,height);ctx.arc(width/2,height/2,radius,0,TAU);ctx.fill('evenodd');
 ctx.strokeStyle='#151922';ctx.beginPath();ctx.moveTo(width/2-radius,height/2);ctx.lineTo(width/2+radius,height/2);ctx.moveTo(width/2,height/2-radius);ctx.lineTo(width/2,height/2+radius);ctx.stroke();
}
for(let l of mode==='intro'||weapon===4&&zoom>.35?[]:labels){if(l.box&&boxDraw)continue;if(l.range&&Math.hypot(l.x-cam.x,l.z-cam.z)>l.range)continue;let v=coords([l.x,l.y,l.z]);if(v[2]<1)continue;let [x,y,z]=screen(v);if(x<0||x>=width||y<0||y>=height||depth[(y|0)*width+(x|0)]>z+.018)continue;let size=clamp(focal*.28/v[2],7,12);ctx.font='bold '+size+'px monospace';let w=ctx.measureText(l.text).width;ctx.fillStyle='#24212cd9';ctx.fillRect(x-w/2-4,y-size,w+8,size+5);ctx.fillStyle='#fff0ca';ctx.fillText(l.text,x-w/2,y+1)}
if(nukeFlash>0){ctx.fillStyle='rgba(255,236,206,'+Math.min(1,nukeFlash*1.25)+')';ctx.fillRect(0,0,width,height)}
if(freezeTime>0){ctx.fillStyle='rgba(140,210,255,'+(.10+.04*Math.sin(clock*3))+')';ctx.fillRect(0,0,width,height)}
if(damageFlash>0){ctx.fillStyle='rgba(220,18,39,'+(damageFlash*1.12)+')';ctx.fillRect(0,0,width,height)}}
function look(dx,dy){let gain=.003*(1-.42*zoom);cam.yaw+=dx*gain;turnLean=clamp(turnLean+dx*.00075,-.065,.065);swayX=clamp(swayX+dx*.00045,-.07,.07);swayY=clamp(swayY+dy*.00045,-.05,.05);cam.pitch=clamp(cam.pitch-dy*gain,-verticalLimit,verticalLimit)}
canvas.onpointerdown=e=>{if(mode!=='live')return;if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};return}};canvas.onmousedown=e=>{if(mode!=='live'||e.sourceCapabilities?.firesTouchEvents)return;if(e.button===2){aimed=true;return}if(e.button===3){e.preventDefault();knife();return}if(e.button!==0)return;held=true;fire(true);if(!document.pointerLockElement){try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}}};
document.onpointermove=e=>{if(mode!=='live')return;if(e.pointerType==='touch'){if(drag&&drag.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY}}else if(document.pointerLockElement===canvas||e.target===canvas)look(e.movementX||0,e.movementY||0)};
window.onpointerup=e=>{if(!drag||drag.id===e.pointerId)drag=null;};window.onmouseup=e=>{if(e.button===2)aimed=false;else if(e.button===0)held=false};document.onpointerlockchange=()=>{if(!document.pointerLockElement&&mode==='live'&&matchMedia('(pointer:fine)').matches)setMode('paused')};
let devEnabled=false,devSequence='';
function handleDevKey(event){
 if(event.altKey||event.ctrlKey||event.metaKey)return false;
 if(mode==='intro'&&!devEnabled&&!event.repeat){
   const key=event.key;
   devSequence=/^\d$/.test(key)?(devSequence+key).slice(-4):'';
   if(devSequence==='9818'){
     devEnabled=true;
     tell('Modo dev ativado · F3 pontos · F4 onda do chefe',3);
   }
 }
 if(!(devEnabled||demoMode)||mode!=='live'||event.code!=='F3'&&event.code!=='F4')return false;
 event.preventDefault();
 if(event.code==='F4'){
   if(!event.repeat){round=Math.ceil((round+1)/bossEvery)*bossEvery;mobs=[];venom=[];bossWaves=[];interlude=0;beginRound()}
   return true;
 }
 if(!event.repeat){
   points+=5000;
   hud();
   tell('Modo dev · +5.000 pontos',1.2);
 }
 return true;
}
window.onkeydown=e=>{if(handleDevKey(e))return;if(!e.repeat){if(e.code==='KeyP'||e.code==='Escape'){if(!$('help').hidden)$('close').click();else if(e.code==='KeyP'||mode==='live')pause()}if(e.code===bindCode('jump')&&mode==='live')jump();if(e.code===bindCode('kick'))boot();if(e.code===bindCode('knife'))knife();if(e.code===bindCode('slide'))crouchKey();if(e.code===bindCode('dash'))dash();if(e.code===bindCode('reload'))reload();if(e.code===bindCode('grenade'))toss();if(e.code===bindCode('use'))buy();if(e.code===bindCode('light'))toggleFlashlight();if(e.code===bindCode('slot1'))equipSlot(0);if(e.code===bindCode('slot2'))equipSlot(1);if(e.code===bindCode('slot3')&&slotLimit()===3)equipSlot(2)}keys[e.code]=true;if(mode==='live'&&(e.code==='Space'||e.code.startsWith('Arrow')||e.ctrlKey||e.code.startsWith('Control')))e.preventDefault()};document.addEventListener('fullscreenchange',lockGameKeys);window.onkeyup=e=>keys[e.code]=false;window.onblur=()=>{if(mode==='live')setMode('paused')};
canvas.oncontextmenu=e=>e.preventDefault();$('menu').onclick=pause;$('instructions').onclick=()=>$('guide').click();$('slot0').onclick=()=>equipSlot(0);$('slot1').onclick=()=>equipSlot(1);$('slot2').onclick=()=>equipSlot(2);$('go').onclick=start;$('pause').onclick=pause;$('use').onclick=buy;$('guide').onclick=()=>{if(mode==='live')setMode('paused');$('help').hidden=false};$('close').onclick=()=>$('help').hidden=true;$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'♩':'♪';$('sound').setAttribute('aria-pressed',String(muted));if(muted)stopReloadSound();else sound(640,.12)};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tell('Tela cheia indisponível')}};
$('blood-effect').onclick=toggleBlood;updateBloodSetting();
function setDemo(on){demoMode=on;try{localStorage.setItem('hissDemo',on?'on':'off')}catch{}$('demo').setAttribute('aria-pressed',String(on));$('demo-state').textContent=on?'Ligado':'Desligado';document.body.classList.toggle('demo',on);if(on){hp=maxHP;if(mode!=='intro')points=Math.max(points,DEMO_CASH)}else if(points>=DEMO_CASH)points=500;updateLifeHud();$('score').textContent=on?'∞':points.toLocaleString('pt-BR')}
$('demo').onclick=()=>{setDemo(!demoMode);sound(demoMode?640:320,.1)};setDemo(demoMode);
let stickId=null;function joystick(e){let r=$('stick').getBoundingClientRect();stick.x=clamp((e.clientX-r.left-r.width/2)/(r.width*.4),-1,1);stick.z=clamp(-(e.clientY-r.top-r.height/2)/(r.height*.4),-1,1);moveKnob()}
function moveKnob(){const k=$('stick').firstElementChild;if(k)k.style.transform=`translate(calc(-50% + ${stick.x*32}px),calc(-50% + ${-stick.z*32}px))`}
$('stick').onpointerdown=e=>{stickId=e.pointerId;e.target.setPointerCapture(e.pointerId);joystick(e)};$('stick').onpointermove=e=>{if(stickId===e.pointerId)joystick(e)};$('stick').onlostpointercapture=()=>{stickId=null;stick={x:0,z:0};moveKnob()};
for(let b of document.querySelectorAll('[data-act]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);switch(b.dataset.act){case'aim':aimed=!aimed;b.setAttribute('aria-pressed',String(aimed));break;case'run':runTouch=!runTouch;b.setAttribute('aria-pressed',String(runTouch));break;case'fire':touchFire=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY};fire(true);break;case'boot':boot();break;case'knife':knife();break;case'dash':dash();break;case'slide':slide();break;case'crouch':if(mode==='live'&&onGround)setCrouchToggle(!crouchToggle);break;case'parry':knife();break;case'jump':jumpTouch=true;jump();break;case'grenade':toss();break;case'light':toggleFlashlight();break;case'reload':reload()}};b.onlostpointercapture=()=>{if(b.dataset.act==='fire')touchFire=false;if(b.dataset.act==='jump')jumpTouch=false}}
let lg=$('logo').getContext('2d');['    xxxxxxx','  xxxxxxxxxxx','  xx  xxx  xx','  xxxxxxxxxxx','    xxxxxxx',' xxx    xxx','xxxx    xxx',' xxxxxxxxx','   xxxxx'].forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='x'){lg.fillStyle='#baff69';lg.fillRect(i*2,j*3,2,3)}}));
$('version').textContent='v'+GAME_VERSION;initUI();initCastle();city();details();buildCastleExpansion();new ResizeObserver(resize).observe(canvas);resize();hud();let previous=0;function loop(now){let dt=Math.min(.08,(now-previous)/1000);previous=now;update(dt);if(mode==='intro')for(let e of mascots)e.phase+=dt*.92;renderView();requestAnimationFrame(loop)}requestAnimationFrame(loop);
