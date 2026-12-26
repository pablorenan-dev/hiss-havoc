'use strict';
// Céu, Lua de Sangue, luzes fixas assadas no chão, lanterna e passe noturno (escuridão e neblina).
function sky(){
 for(let y=0;y<height;y++){
   const t=clamp(y/height+cam.pitch*.9,0,1);
   const r=bloodMoon?26+t*52:7+t*21;
   const g=bloodMoon?9+t*12:9+t*23;
   const b=bloodMoon?22+t*16:20+t*30;
   pixels.fill((255<<24)|(b<<16)|(g<<8)|r,y*width,(y+1)*width);
 }
 depth.fill(0);faceOrder=0;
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
// Neblina extra por posição no mundo: a partir de extraFogZ (indo pro norte) o que estiver perto do chão some num cinza azulado.
// A campanha liga isso no prólogo (a placa da vila); null desliga. Vale só pro quadro em que foi ligada.
let extraFogZ=null;
function toggleFlashlight(){flashlight=!flashlight;sfxNamed('switch',.45,flashlight?1.1:.9)||sound(flashlight?1250:900,.04,'square')}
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
 const xf=extraFogZ;extraFogZ=null; // a campanha liga de novo a cada quadro (dentro do castleLights)
 const roll=Math.cos(cameraRoll),tilt=Math.sin(cameraRoll),inv=1/focal,hw=width*.5,hh=height*.5,dim=castleDim();
 // A campanha pode trocar o tom do ambiente e da neblina (a masmorra é mais fria e mais escura).
 const tone=typeof campaignTone==='function'?campaignTone():null;
 const ambR=tone?tone.amb[0]:(bloodMoon?.50:.30)*dim,ambG=tone?tone.amb[1]:(bloodMoon?.30:.33)*dim,ambB=tone?tone.amb[2]:(bloodMoon?.32:.44)*dim;
 const fogR=tone?tone.fog[0]:bloodMoon?62:27,fogG=tone?tone.fog[1]:bloodMoon?18:31,fogB=tone?tone.fog[2]:bloodMoon?26:49,density=tone?tone.density:bloodMoon?.034:.04;
 const count=active.length;
 // (1.33) Cada luz só cobre um pedaço da tela: projeta a esfera dela e guarda o retângulo. Em cada linha só entram
 // as luzes daquela faixa, e em cada pixel só as que cobrem a coluna. O resultado é o mesmo, com bem menos conta.
 const rx0=new Int16Array(count),rx1=new Int16Array(count),ry0=new Int16Array(count),ry1=new Int16Array(count),rowLights=new Int32Array(count);
 {const diag=Math.abs(cameraRoll)>.001;
  for(let j=0;j<count;j++){const l=active[j],r=Math.sqrt(l.r2),ry=r/.75,c=coords([l.x,l.y,l.z]),R=Math.max(r,ry);
   if(c[2]+R<.12){rx0[j]=1;rx1[j]=0;ry0[j]=1;ry1[j]=0;continue}
   if(c[2]-R<.25||diag){if(c[2]-R<.25){rx0[j]=0;rx1[j]=width-1;ry0[j]=0;ry1[j]=height-1;continue}}
   const zn=c[2]-R,sx=hw+c[0]*focal/c[2],sy=hh-c[1]*focal/c[2],ex=(r*focal/zn)+Math.abs(c[0])*focal*(1/zn-1/c[2])+2,ey=(ry*focal/zn)+Math.abs(c[1])*focal*(1/zn-1/c[2])+2;
   let e2x=ex,e2y=ey;if(diag){const m=Math.max(ex,ey)+Math.abs(Math.sin(cameraRoll))*Math.hypot(sx-hw,sy-hh);e2x=e2y=m}
   rx0[j]=Math.max(0,Math.floor(sx-e2x));rx1[j]=Math.min(width-1,Math.ceil(sx+e2x));ry0[j]=Math.max(0,Math.floor(sy-e2y));ry1[j]=Math.min(height-1,Math.ceil(sy+e2y));
  }}
 if(fogDensity!==density){fogDensity=density;for(let i=0;i<1024;i++)fogTable[i]=1-Math.exp(-i/6*density)}
 for(let y=0;y<height;y++){
   const sy0=y-hh;
   let rowCount=0;for(let j=0;j<count;j++)if(y>=ry0[j]&&y<=ry1[j])rowLights[rowCount++]=j;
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
     for(let jj=0;jj<rowCount;jj++){
       const j=rowLights[jj];if(x<rx0[j]||x>rx1[j])continue;
       const l=active[j],dx=wx-l.x,dy=(wy-l.y)*.75,dz=wz-l.z,q=dx*dx+dy*dy+dz*dz;
       if(q<l.r2){const t=1-q*l.inv,s=t*t;lr+=l.r*s;lg+=l.g*s;lb+=l.b*s}
     }
     const p=pixels[i],fog=fogTable[Math.min(1023,dist*6|0)];
     keep=1-fog;lr*=keep;lg*=keep;lb*=keep;fr=fogR*fog;fg=fogG*fog;fb=fogB*fog;
     if(xf!==null&&wz>xf){
       let e=Math.min(1,(wz-xf)/4.4);e=e*e*(3-2*e)*(wy<6?1:wy>14?0:(14-wy)/8)*.96;
       const m=1-e;lr*=m;lg*=m;lb*=m;fr=fr*m+66*e;fg=fg*m+74*e;fb=fb*m+90*e;
     }
     pixels[i]=(255<<24)|(Math.min(255,(p>>16&255)*lb+fb)<<16)|(Math.min(255,(p>>8&255)*lg+fg)<<8)|Math.min(255,(p&255)*lr+fr);
   }
 }
}
