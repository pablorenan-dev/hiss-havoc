'use strict';
// Desenho de coisas no mundo: cápsulas, clarão do cano, caixa surpresa, power-ups, campos e projéteis.
function drawCasing(age){
 if(weapon===2||weapon===5||weapon===6||weapon===crossbowId||weapon===flameId||weapon===sawId)return;
 const delay=weapon===7?.25:weapon===sniperId?.30:.016,t=age-delay;
 if(t<0||t>.42)return;
 const o=weapon===sniperId?[.38,-.19,.74]:weapon===0?[.35,-.18,.84]:[.37,-.21,.79];
 const p=[o[0]+t*.95,o[1]+t*1.25-fall(t)*1.25,o[2]-t*.32];
 const a=t*30,d=norm3([Math.cos(a)*.6,Math.sin(a),.4]);
 const big=weapon===7,fifty=weapon===sniperId,len=big?.075:fifty?.1:weapon===0||weapon===1?.045:.06;
 limb(p,add3(p,d,len),big?.019:fifty?.017:.012,big?.019:fifty?.012:.011,big?'b0452f':'cb9d4f',6);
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
   // The .50's muzzle brake throws the blast out of its side ports.
   if(weapon===sniperId)for(let i=0;i<2;i++)for(const side of [-1,1]){
     const px=x+side*.08,pz=z-.12+i*.07,reach=size*(1.1-i*.25);
     face([[px,y-.03,pz-.02],[px,y+.03,pz-.02],[px+side*reach,y+.05,pz+.03],[px+side*reach*1.15,y,pz],[px+side*reach,y-.05,pz-.03]],glow,1);
     blob(px+side*reach*.35,y,pz,reach*.3,.03,.03,'fff3ba',6,3);
   }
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
// (1.32) pk desenha a versão do Pack-a-Punch (usado na animação da máquina).
function drawBoxWeapon(id,center,heading,size,pk=false){
 const saved={weapon,packed,ammo,reloading,reloadTotal,layer},geom=[];
 weapon=id;packed=pk;ammo=guns[id].cap;reloading=0;reloadTotal=0;layer=geom;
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
