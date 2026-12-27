// Sangue e mortes das cobras (1.1.0). Carregado antes dos módulos do jogo, só declarações.
// Ganchos no jogo (js/): markWound/addCorpse em damage(), drawWounds no fim de snake(),
// updateGore em update(), drawGore no render(), resetGore em reset(),
// killStyle nas armas (faca, raygun, boomstick, sniper) e knifeView/knifeFreeze na facada.
let corpses=[],gibs=[],motes=[],pools=[],slashMarks=[],killStyle=null,lastGeneric='';
let knifeFreeze=0,knifeBloody=0,screenBlood=0,goreStreak=0,goreStreakTimer=0;
const genericDeaths=['flip','thrash','rear'];
const deathLife={fire:2.9,flip:2.3,thrash:2.5,rear:2.7,knife:2.8,dagger:3.4,reaper:3.1,sniper:3.2,headshot:3.4,ray:1.75,blast:3.9,hole:3.4,gloryRip:9,gloryStomp:9,glorySplit:9,gloryGuts:10,gloryHalve:9};
const corpseLimit=10,poolLimit=120;
const goreRand=(seed,k)=>{const x=Math.sin(seed*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function resetGore(){tossTime=0;tossPin=null;corpses=[];gibs=[];motes=[];pools=[];slashMarks=[];killStyle=null;knifeFreeze=knifeBloody=0;screenBlood=goreStreak=goreStreakTimer=0;const overlay=document.getElementById('screenGore');if(overlay)overlay.replaceChildren()}

// ---- Marcas de sangue no corpo, presas ao ponto da espinha (ou da cabeça) onde o tiro entrou ----
function spineFrame(spine,t){
 const c=spine(t),n=spine(t+.012),dx=n[0]-c[0],dy=n[1]-c[1],dz=n[2]-c[2],len=Math.hypot(dx,dz)||1,l3=Math.hypot(dx,dy,dz)||1;
 return {c,S:[dz/len,0,-dx/len],T:[dx/l3,dy/l3,dz/l3]};
}
function markWound(e,impact){
 if(!bloodEnabled||!impact||e.boss||e.mist>0)return;
 const {s,h,spine}=parts(e),wounds=e.wounds??=[],seed=Math.random(),[ix,iy,iz]=impact;
 if(Math.hypot(ix-h[0],(iy-h[1])*1.25,iz-h[2])<.66*s){
   const angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),c=Math.cos(angle),sn=Math.sin(angle),dx=ix-h[0],dz=iz-h[2];
   const a=(dx*c-dz*sn)/s/.6,y=(iy-h[1])/s/.45,b=(dx*sn+dz*c)/s/.55,l=Math.hypot(a,y,b)||1;
   wounds.push({head:true,a:a/l,y:y/l,b:b/l,size:.8+seed*.55,seed});
 }else{
   let best=0,bd=Infinity;
   for(let k=0;k<=26;k++){const t=k/26,q=spine(t),d=Math.hypot(q[0]-ix,q[1]-iy,q[2]-iz);if(d<bd){bd=d;best=t}}
   const {c,S}=spineFrame(spine,best),vx=ix-c[0],vy=iy-c[1],vz=iz-c[2];
   wounds.push({head:false,t:best,ang:Math.atan2(vy/.8,vx*S[0]+vz*S[2]),size:.8+seed*.55,seed});
 }
 if(wounds.length>10)wounds.shift();
}
// Mancha irregular colada na superfície: borda escura, miolo vivo e um escorrido pra baixo.
function splat(P,N,T,rad,seed){
 let B=norm3(cross3(N,T));const U=norm3(cross3(B,N)),out=[],core=[];
 for(let k=0;k<7;k++){
   const a=k*TAU/7+seed*6,j=.62+.6*goreRand(seed,k),cs=Math.cos(a),sn=Math.sin(a);
   out.push([P[0]+(U[0]*cs+B[0]*sn)*rad*j,P[1]+(U[1]*cs+B[1]*sn)*rad*j,P[2]+(U[2]*cs+B[2]*sn)*rad*j]);
   const q=.5*j,lift=rad*.05;
   core.push([P[0]+N[0]*lift+(U[0]*cs+B[0]*sn)*rad*q,P[1]+N[1]*lift+(U[1]*cs+B[1]*sn)*rad*q,P[2]+N[2]*lift+(U[2]*cs+B[2]*sn)*rad*q]);
 }
 face(out,'5c0912',1);face(core,'b81f2d',1);
 // Escorrido: tira fina que desce pela superfície.
 const down=norm3(sub3([0,-1,0],N.map(v=>v*-N[1]))),side=norm3(cross3(N,down)),run=rad*(1.1+goreRand(seed,9)),w=rad*.18,o=add3(P,N,rad*.03);
 face([add3(o,side,-w),add3(o,side,w),add3(add3(o,down,run),side,w*.5),add3(add3(o,down,run),side,-w*.5)],'7a0f19',1);
}
function paintWounds(wounds,s,spine,headAt,roll,from,shrink,drip){
 for(const wd of wounds){
   let P;
   if(wd.head){
     if(!headAt)continue;
     let a=wd.a,y=wd.y;if(roll){const c=Math.cos(roll),sn=Math.sin(roll);[a,y]=[a*c-y*sn,a*sn+y*c]}
     P=headAt(a*.6*1.05,y*.45*1.05,wd.b*.55*1.05);const C=headAt(0,0,0),N=norm3(sub3(P,C));
     const T=Math.abs(N[1])>.9?[1,0,0]:norm3(cross3(N,[0,1,0]));
     splat(P,N,T,.085*s*wd.size,wd.seed);
   }else{
     if(wd.t<from)continue;
     const {c,S,T}=spineFrame(spine,wd.t),k=shrink?shrink(wd.t):1;if(k<.2)continue;
     const r=(.34*(1-wd.t**1.8)+.014)*s*k,ang=wd.ang+roll,cs=Math.cos(ang),sn=Math.sin(ang),N=norm3([S[0]*cs,sn,S[2]*cs]);
     P=[c[0]+S[0]*r*cs*1.08,c[1]+r*.8*sn*1.08,c[2]+S[2]*r*cs*1.08];
     splat(P,N,T,Math.min(.075*s*wd.size,r*.85),wd.seed);
   }
   if(drip&&bloodEnabled&&clock>(wd.drip??0)){
     wd.drip=clock+.35+goreRand(wd.seed,clock|0)*.5;
     blood.push({x:P[0],y:P[1],z:P[2],vx:(Math.random()-.5)*.2,vy:-.1,vz:(Math.random()-.5)*.2,t:0,life:.7,size:.022+Math.random()*.014,color:'a52436'});
   }
 }
}
function drawWounds(e){
 if(!bloodEnabled||!e.wounds?.length||Math.hypot(e.x-cam.x,e.z-cam.z)>26)return;
 const {s,p,spine,w,headY}=parts(e);
 paintWounds(e.wounds,s,spine,(a,y,b)=>p(a+w,headY+y,.38+b),0,0,null,true);
}

// ---- Poças, pedaços e faíscas ----
function addPool(x,z,r,delay=0,life=14,color=null){
 pools.push({x,z,r,t:-delay,life,seed:Math.random(),color});
 if(pools.length>poolLimit)pools.shift();
}
function bloodBurst(x,y,z,count,dirX=0,dirZ=0,push=0,up=1.6){
 if(!bloodEnabled)return;
 for(let i=0;i<count;i++){
   const a=Math.random()*TAU,sp=.4+Math.random()*1.8;
   blood.push({x,y,z,vx:Math.sin(a)*sp+dirX*push*(.6+Math.random()),vy:.3+Math.random()*up,vz:Math.cos(a)*sp+dirZ*push*(.6+Math.random()),
     t:0,life:.45+Math.random()*.45,size:.03+Math.random()*.045,color:i%3===0?'f04448':'a52436'});
 }
 if(blood.length>220)blood.splice(0,blood.length-220);
}
function addGib(x,y,z,vx,vy,vz,r,color,life=2.8+Math.random()*1.2){gibs.push({x,y,z,vx,vy,vz,r,color,t:0,life,seed:Math.random()});if(gibs.length>160)gibs.shift()}

// ---- Mortes ----
function pickGeneric(){
 const options=genericDeaths.filter(style=>style!==lastGeneric);
 return lastGeneric=options[Math.floor(Math.random()*options.length)];
}
function organBurst(e,c,spine,s,intensity=1){
 if(!bloodEnabled)return;
 const count=Math.round(12*intensity);
 const organColors=['7e1525','a52b3b','5d1422','c34b55','d8c7b2'];
 for(let i=0;i<count;i++){
   const q=spine(.25+Math.random()*.48),a=Math.random()*TAU,sp=1.5+Math.random()*3.2;
   addGib(q[0],q[1]+.08,q[2],Math.sin(a)*sp+c.dirX*2.4,1.2+Math.random()*3.2,Math.cos(a)*sp+c.dirZ*2.4,(.07+Math.random()*.075)*s,organColors[i%organColors.length]);
 }
}
// (1.27) Mancha de sangue na tela em pixel, no lugar do borrão redondo: um respingo irregular com borda
// escura, miolo vivo, brilho úmido, gotas soltas em volta e escorridos que descem (desenhados num canvas pequeno
// e ampliados sem suavizar, no mesmo jeito do resto do jogo).
function paintBloodSplat(heavy){
 const W=heavy?72:56,H=heavy?84:64,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const g=cv.getContext('2d'),R=(a,b)=>a+Math.random()*(b-a),cx=W/2,cy=H*.38,rad=W*(heavy?.24:.2);
 const mask=new Uint8Array(W*H),set=(x,y,v)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<W&&y<H)mask[y*W+x]=Math.max(mask[y*W+x],v)};
 const disc=(x,y,r,v)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r+r*.6)set(x+i,y+j,v)};
 // miolo: vários círculos sobrepostos, com braços pra fora
 for(let k=0;k<7;k++){const a=R(0,6.28),d=R(0,rad*.45);disc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,Math.round(R(rad*.45,rad*.8)),2)}
 const arms=heavy?9:6;
 for(let k=0;k<arms;k++){const a=k/arms*6.28+R(-.3,.3),len=R(rad*.9,rad*1.9);for(let t=0;t<1;t+=.08){const r=Math.max(1,Math.round((1-t)*rad*.32));disc(cx+Math.cos(a)*len*t,cy+Math.sin(a)*len*t,r,2)}
   if(Math.random()<.7)disc(cx+Math.cos(a)*len*1.15,cy+Math.sin(a)*len*1.15,Math.round(R(1,2.4)),2)}
 // gotas soltas
 for(let k=0;k<(heavy?22:14);k++){const a=R(0,6.28),d=R(rad*1.2,rad*2.3);disc(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.85,Math.round(R(0,1.6)),2)}
 // escorridos: descem do miolo e engrossam na ponta
 const drips=heavy?3:Math.random()<.6?1:2;
 for(let k=0;k<drips;k++){const x=cx+R(-rad*.7,rad*.7),y0=cy+rad*.3,len=R(H*.18,H*.55),w=Math.round(R(1,heavy?2.6:2));
   for(let y=y0;y<Math.min(H-3,y0+len);y++)disc(x+Math.sin(y*.15)*.6,y,w,2);disc(x,Math.min(H-3,y0+len),w+1,2)}
 // borda escura: pixels do miolo que encostam no vazio
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(mask[y*W+x]!==2)continue;
   if(!mask[y*W+x-1]||!mask[y*W+x+1]||!mask[(y-1)*W+x]||!mask[(y+1)*W+x])mask[y*W+x]=1}
 const img=g.createImageData(W,H),pal={1:[58,4,10,235],2:[132,12,28,225]};
 for(let i=0;i<W*H;i++){const v=mask[i];if(!v)continue;const c=pal[v],x=i%W,y=i/W|0,shade=(x+y*3)%7===0?-14:0;
   img.data[i*4]=c[0]+shade;img.data[i*4+1]=c[1];img.data[i*4+2]=c[2];img.data[i*4+3]=c[3]}
 g.putImageData(img,0,0);
 // miolo mais vivo e o brilho úmido em cima
 g.fillStyle='#a8162c';for(let k=0;k<5;k++){const a=R(0,6.28),d=R(0,rad*.35),r=Math.round(R(rad*.2,rad*.35));g.fillRect(Math.round(cx+Math.cos(a)*d-r/2),Math.round(cy+Math.sin(a)*d-r/2),r,r)}
 g.fillStyle='#e05a64';g.fillRect(Math.round(cx-rad*.35),Math.round(cy-rad*.4),2,1);g.fillRect(Math.round(cx-rad*.4),Math.round(cy-rad*.3),1,2);
 g.fillStyle='#ff9aa0';g.fillRect(Math.round(cx-rad*.32),Math.round(cy-rad*.38),1,1);
 return cv;
}
function splatterScreen(distance,style){
 if(!bloodEnabled||distance>8)return;
 goreStreak=goreStreakTimer>0?Math.min(12,goreStreak+1):1;goreStreakTimer=5;
 const heavy=['blast','dagger','sniper','headshot','reaper','gloryRip','gloryStomp','glorySplit','gloryGuts','gloryHalve'].includes(style);
 screenBlood=Math.min(.24,screenBlood+(heavy?.018:.009)+Math.min(goreStreak,8)*.002);
 const overlay=document.getElementById('screenGore');if(!overlay)return;
 overlay.style.setProperty('--blood-opacity',screenBlood.toFixed(3));
 const stain=paintBloodSplat(heavy);
 const size=7+Math.random()*12;
 stain.className='gore-splat px'+(heavy?' wet':'');
 stain.style.left=(8+Math.random()*84)+'%';stain.style.top=(8+Math.random()*84)+'%';
 stain.style.width=size+'vmin';stain.style.height=(size*1.15)+'vmin';
 stain.style.transform='rotate('+((Math.random()-.5)*30|0)+'deg)';
 overlay.appendChild(stain);
 while(overlay.childElementCount>16)overlay.firstElementChild.remove();
}
function addCorpse(e,impact){
 if(e.boss)return;
 // (1.34) A Ceifadora corta a cabeça igual à faca (o killStyle segue 'reaper' pro resto do jogo, só o corpo é o da faca).
 const style=(killStyle==='reaper'?'knife':killStyle)??pickGeneric(),s=breeds[e.type].size*(e.elite?1.3:1);
 const dx=e.x-cam.x,dz=e.z-cam.z,d=Math.hypot(dx,dz)||1,view=Math.atan2(-dx,-dz);
 splatterScreen(d,style);
 const c={type:e.type,elite:e.elite,x:e.x,z:e.z,y:floorHeight(e.x,e.z),air:Math.max(0,(e.y??0)+(e.lift||0)-floorHeight(e.x,e.z)),airV:0,
   heading:e.heading??view,ph:e.phase||0,wounds:style==='ray'?[]:style==='headshot'?(e.wounds||[]).filter(w=>!w.head):(e.wounds||[]),style,t:0,life:deathLife[style],s,seed:Math.random(),
   side:Math.random()<.5?-1:1,dirX:dx/d,dirZ:dz/d,vx:0,vz:0};
 c.targetHeading=style==='hole'||style==='sniper'?view+Math.PI/2*c.side:style==='headshot'?view:c.heading;
 const shove={gloryHalve:0,gloryRip:0,gloryStomp:0,glorySplit:0,gloryGuts:.8,blast:6.5,sniper:2.6,headshot:1.1,hole:2.6,reaper:3.8,dagger:2.2,knife:1.2,ray:0,fire:.4}[style]??1.4;c.vx=c.dirX*shove;c.vz=c.dirZ*shove;
 corpses.push(c);if(corpses.length>corpseLimit)corpses.shift();
 const {h,spine}=parts(e),col=breeds[e.type];
 if(style==='gloryRip'||style==='glorySplit'||style==='gloryStomp'){
   // Glory kill: a cabeça fica na mão (arrancada), vira duas metades (mandíbula) ou some esmagada (pisão).
   if(style==='gloryRip')c.head={held:true,x:h[0],y:h[1],z:h[2],vx:0,vy:0,vz:0,yaw:c.heading,pitch:0,vyaw:0,vpitch:0,rest:false};
   const n=spine(.02);
   bloodBurst(n[0],n[1],n[2],style==='gloryStomp'?40:70,0,0,1.8,3.2);
   organBurst(e,c,spine,s,style==='glorySplit'?1.6:1.1);
   addPool(c.x,c.z,1.9*s,.15,18);addPool(c.x+c.dirX*.9,c.z+c.dirZ*.9,1.1*s,.4,16);
 }else if(style==='gloryHalve'){
   // Adaga: um golpe só corta a cobra no meio e a metade da frente voa pro lado.
   c.cut=6;const R=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)];c.cutDir=[-R[0]*.9+c.dirX*.7,0,-R[2]*.9+c.dirZ*.7];
   const q=spine(6/13);bloodBurst(q[0],q[1],q[2],160,0,0,0,4.2);organBurst(e,c,spine,s,2.4);
 }else if(style==='gloryGuts'){
   // Barriga aberta: tripa e órgãos espalhados em volta do corpo.
   c.guts=[];const organs=['c46b7c','e7a3b0','7e1525','a52b3b','5d1422','d48a99'];
   for(let k=0;k<4;k++){let a=Math.random()*TAU,q=spine(.2+k*.15),x=q[0],z=q[2];
     for(let i=0;i<7;i++){a+=(Math.random()-.5)*1.4;x+=Math.cos(a)*.13*s;z+=Math.sin(a)*.13*s;c.guts.push({x,z,r:(.07+Math.random()*.03)*s,color:organs[(k+i)%2]})}
     c.guts.push({x,z,r:.14*s,color:organs[2+k%4]})}
   organBurst(e,c,spine,s,2);addPool(c.x,c.z,2.2*s,.05,20);
 }else if(style==='knife'||style==='dagger'){
   c.head={x:h[0],y:h[1],z:h[2],vx:c.dirX*1.6-c.dirZ*c.side*1.4,vy:3.6,vz:c.dirZ*1.6+c.dirX*c.side*1.4,yaw:c.heading,pitch:0,vyaw:c.side*7,vpitch:-9,rest:false};
   bloodBurst(h[0],h[1]-.2*s,h[2],style==='dagger'?52:22,-c.dirZ*c.side,c.dirX*c.side,style==='dagger'?2.4:1.6,2.5);
   addPool(c.x,c.z,(style==='dagger'?1.55:1.05)*s,.25);
   if(style==='dagger')organBurst(e,c,spine,s,1.2);
   playGore('knife');
 }else if(style==='blast'){
   // A frente da cobra vira pedaço: só o rabo fica.
   for(let i=0;i<26;i++){
     const q=spine(i/13*.5),a=Math.random()*TAU,sp=1.5+Math.random()*3.4;
     addGib(q[0],q[1]+.1,q[2],Math.sin(a)*sp+c.dirX*3.5,2+Math.random()*3.6,Math.cos(a)*sp+c.dirZ*3.5,(.07+Math.random()*.09)*s,
       i%4===0&&bloodEnabled?'8f1424':i%3===0?col.belly:col.body);
   }
   if(e.type===2||e.type===redId)addGib(h[0],h[1],h[2],c.dirX*4,4.2,c.dirZ*4,.22*s,col.body);
   bloodBurst(h[0],h[1]-.3,h[2],76,c.dirX,c.dirZ,3.8,3.2);
   organBurst(e,c,spine,s,1.5);
   addPool(c.x+c.dirX*.6,c.z+c.dirZ*.6,1.85*s,.1);addPool(c.x+c.dirX*2,c.z+c.dirZ*2,1.05*s,.35);
   playGore('blast');
 }else if(style==='sniper'){
   const q=spine(.38);bloodBurst(q[0],q[1]+.12,q[2],50,c.dirX,c.dirZ,4.8,2.1);
   organBurst(e,c,spine,s,1.25);addPool(c.x+c.dirX*1.5,c.z+c.dirZ*1.5,1.25*s,.2);addPool(c.x,c.z,1.05*s,.4);
 }else if(style==='headshot'){
   // A bala entra na testa e sai pela nuca: o jato de sangue e os pedaços voam pra trás da cabeça.
   const back=[h[0]+c.dirX*.5*s,h[1]+.12*s,h[2]+c.dirZ*.5*s];
   bloodBurst(back[0],back[1],back[2],58,c.dirX,c.dirZ,6,1.7);
   bloodBurst(h[0]-c.dirX*.45*s,h[1]+.1*s,h[2]-c.dirZ*.45*s,10,-c.dirX,-c.dirZ,1.2,.8);
   if(bloodEnabled)for(let i=0;i<9;i++){const a=Math.random()*TAU,sp=.8+Math.random()*1.6;addGib(back[0],back[1],back[2],Math.sin(a)*sp+c.dirX*4.2,1+Math.random()*2.4,Math.cos(a)*sp+c.dirZ*4.2,(.05+Math.random()*.05)*s,['e7a3b0','c46b7c','d8c7b2','8f1424'][i%4])}
   addPool(c.x+c.dirX*2.2*s,c.z+c.dirZ*2.2*s,.9*s,.25);addPool(c.x+c.dirX*.4,c.z+c.dirZ*.4,1.1*s,.7);
 }else if(style==='reaper'){
   const q=spine(.46);bloodBurst(q[0],q[1]+.1,q[2],64,c.dirX,c.dirZ,4,2.4);
   organBurst(e,c,spine,s,1.45);
   for(let i=0;i<10;i++){const p=spine(.15+i*.07),a=Math.random()*TAU;addGib(p[0],p[1],p[2],Math.sin(a)*2+c.dirX*2,1+Math.random()*2,Math.cos(a)*2+c.dirZ*2,.055+Math.random()*.045,i%3?'8f1728':'d8c7b2')}
   addPool(c.x+c.dirX*.8,c.z+c.dirZ*.8,1.75*s,.12);
 }else if(style==='hole'){
   const q=spine(.42);bloodBurst(q[0],q[1]+.15,q[2],26,c.dirX,c.dirZ,4.2,.9);
   addPool(c.x+c.dirX*1.8,c.z+c.dirZ*1.8,.7*s,.3);addPool(c.x,c.z,.95*s,.6);
 }else if(style==='ray'){
   playGore('ray');addPool(c.x,c.z,.85*s,1.2,14,'1c2620');
 }else if(style==='fire'){
   c.blue=!!e.burnBlue||packed&&weapon===flameId;c.burnDps=e.burnDps||1.6;igniteNeighbors(c);addPool(c.x,c.z,1*s,1.6,16,'1a1412');
   sfxNamed('fire',.7);sound(150,.5,'sawtooth');if(!muted)try{audio??=new AudioContext();noiseBurst(audio.currentTime,.7,'bandpass',1200,300,.16,.5)}catch{}
 }else addPool(c.x,c.z,(style==='thrash'?1.1:.9)*s,style==='rear'?1.2:.5);
}
function playGore(kind){
 if(muted)return;
 try{
   audio??=new AudioContext();const t=audio.currentTime;
   if(kind==='blast'){noiseBurst(t,.32,'lowpass',1400,120,.42,.7);thump(t,120,38,.3,.45);noiseBurst(t+.03,.22,'bandpass',700,260,.2,1.4)}
   else if(kind==='ray'){sound(1240,.42,'sawtooth');sound(620,.5,'square');noiseBurst(t,.5,'highpass',5000,1800,.08,.6)}
   else if(kind==='knife'){noiseBurst(t,.2,'bandpass',900,240,.3,1.1);thump(t+.02,170,60,.14,.25)}
   else if(kind==='slam'){thump(t,95,40,.22,.32);noiseBurst(t,.18,'lowpass',600,120,.18,.7)}
   else if(kind==='stab'){noiseBurst(t,.13,'bandpass',2800,600,.15,1.3);noiseBurst(t+.012,.17,'lowpass',950,170,.34,.9);thump(t,160,55,.15,.34)}
   else if(kind==='swish')noiseBurst(t,.14,'bandpass',3200,900,.09,1.4);
 }catch{}
}
const phaseSpeed=c=>{const t=c.t;switch(c.style){
 case 'flip':return t<.5?7:15;case 'thrash':return 27*(1-.82*easeMotion((t-.2)/1.5));case 'rear':return 4;
 case 'fire':return 20*(1-.8*easeMotion(t/1.8));case 'knife':case 'dagger':case 'gloryRip':case 'glorySplit':case 'gloryStomp':case 'gloryGuts':case 'gloryHalve':return 22*(1-.75*easeMotion(t/1.9));case 'blast':return 24*(1-.55*easeMotion(t/3.2));case 'reaper':return 18*(1-.8*easeMotion(t/2.2));case 'sniper':case 'hole':return 11*(1-easeMotion(t/1.3));case 'headshot':return 7*(1-easeMotion(t/1.2));default:return 0}};
function corpsePose(c){
 const t=c.t,L=c.life,P={A:0,ph:c.ph,rise:0,rear:0,headB:0,headDrop:0,roll:0,lift:0,from:0,headless:false,shrink:null,glow:null,glow2:null,holeJ:0,headScale:1,sink:easeMotion((t-(L-.6))/.6)*.95};
 switch(c.style){
   case 'flip':{ // pulo, vira de barriga pra cima e o rabo ainda treme
     P.lift=t<.5?.6*Math.sin(Math.PI*t/.5):t<.72?.12*Math.sin(Math.PI*(t-.5)/.22):0;
     P.roll=Math.PI*easeMotion(t/.42)*c.side;P.rise=1-easeMotion(t/.32);
     P.A=t<.5?1.3:1.1*Math.exp(-(t-.5)*1.7)*(.45+.55*Math.abs(Math.sin(t*6)));break}
   case 'thrash':{ // se debate batendo a cabeça no chão
     const calm=easeMotion((t-.15)/1.5);
     P.A=2.3*(1-calm)+.12;P.rise=.55*(1-easeMotion(t/1.0));P.headDrop=-.32*Math.abs(Math.sin(t*13))*(1-calm);break}
   case 'rear':{ // empina, balança e desaba de cara
     const up=easeMotion(t/.45),fall=easeMotion((t-.85)/.28);
     P.rear=.85*up*(1-fall);P.rise=1-fall;P.headB=.8*fall;P.headDrop=-.1*fall;
     P.A=.35*(1-fall)+(t>1.13?.45*Math.exp(-(t-1.13)*2)*Math.abs(Math.sin(t*8)):0);break}
   case 'fire':{ // se contorce pegando fogo, vira carvão do rabo pra cabeça e esfarela em cinza
     const crumble=easeMotion((t-2.0)/.55);
     P.rise=.8*(1-easeMotion(t/.9));P.A=1.9*(1-easeMotion(t/1.6))+.08;P.headDrop=-.2*Math.abs(Math.sin(t*10))*(1-easeMotion(t/1.4));
     P.char=easeMotion(t/1.7);P.sink=0;P.shrink=crumble>0?()=>1-crumble:null;P.headScale=1-crumble;break}
   case 'gloryRip':case 'glorySplit': // corpo sem cabeça fica de pé jorrando sangue e desaba se debatendo
     P.headless=true;P.rise=1-easeMotion((t-.5)/.55);P.A=.25+2.2*easeMotion((t-.3)/.4)*(1-easeMotion(t/3))+.1;break;
   case 'gloryHalve': // cortada no meio: as duas metades desabam se debatendo
     P.rise=1-easeMotion(t/.35);P.A=2.4*(1-easeMotion(t/3))+.1;break;
   case 'gloryGuts': // explodida: deitada de lado, tremendo, barriga aberta
     P.rise=0;P.roll=1.3*c.side;P.A=1.2*(1-easeMotion(t/3))+.08;break;
   case 'gloryStomp':
     P.headless=true;P.rise=0;P.A=1.6*(1-easeMotion(t/2.4))+.1;break;
   case 'knife':case 'dagger':
     P.headless=true;P.rise=.9*(1-easeMotion(t/.6));P.A=1.8*(1-easeMotion(t/1.9))+.1;break;
   case 'ray':{ // brilha, flutua e se desfaz do rabo pra cabeça
     const d=easeMotion((t-.3)/1.05),flick=Math.sin(clock*40+c.seed*9)>0;
     P.lift=.35*easeMotion(t/.35);P.A=.25;P.rise=1;P.sink=0;
     P.shrink=tb=>clamp(((1-d)-tb*.5)*2,0,1);P.headScale=P.shrink(0);
     P.glow=d>.85?'1d4a35':flick?'2fc879':'1f9a5a';P.glow2=flick?'8af5b8':'49d48c';break}
   case 'reaper':{ // a serra rasga o corpo: se contorce forte, dobra no corte e vai parando
     const calm=easeMotion((t-.1)/1.9);
     P.A=2.1*(1-calm)+.1;P.rise=.6*(1-easeMotion(t/.8));P.headDrop=-.28*Math.abs(Math.sin(t*12))*(1-calm);P.holeJ=4;break}
   case 'blast':
     P.from=.55;P.A=2.6*Math.exp(-t*.45)*(.55+.45*Math.sin(t*5));break;
   case 'headshot':{ // a cabeça dá um tranco pra trás com o impacto, o corpo desaba reto e o rabo ainda treme
     const snap=t<.24?Math.sin(Math.PI*t/.24):0,fall=easeMotion((t-.16)/.5);
     P.headHole=true;P.headB=-.32*snap;P.headDrop=.16*snap-.06*fall;P.rise=1-fall;
     P.A=.1*Math.exp(-t*3)+(t>.7?.32*Math.exp(-(t-.7)*1.6)*Math.abs(Math.sin(t*10)):0);break}
   case 'hole':case 'sniper':
     P.holeJ=5;P.rise=1-easeMotion(t/.45);P.A=t<.4?.6:.5*Math.exp(-(t-.4)*1.5)*Math.abs(Math.sin(t*7));break;
 }
 return P;
}
function ringColor(c,P,i,j){
 const look=breeds[c.type];
 if(P.glow)return i>4?P.glow2:P.glow;
 if(P.char){const ch=clamp(P.char*1.7-(1-j/13)*.7,0,1);if(ch>.55&&(i*3+j+((clock*7+c.seed*9)|0))%6===0)return c.blue?'7fd8ff':'ff7a2a';return mixHex(i>4?look.belly:look.body,charHex,ch)}
 if(c.style==='gloryGuts'&&i>3)return (i+j)%3?'9a1626':'c4283a';
 if(i>4)return look.belly;
 if(c.type===4&&(j+i)%4===0)return '263a2b';
 if(c.type===vampId&&(j+i)%4===0)return '4a1630';
 if(c.type===redId&&(j+i)%3===0)return '7a1414';
 return look.body;
}
function drawCorpse(c){
 if(coords([c.x,1,c.z])[2]<-3||Math.hypot(c.x-cam.x,c.z-cam.z)>48)return;
 const P=corpsePose(c),s=c.s,cs=Math.cos(c.heading),sn=Math.sin(c.heading),base=c.y+c.air+P.lift-P.sink*s;
 const p=(a,y,b)=>[c.x+(a*cs+b*sn)*s,base+y*s,c.z+(-a*sn+b*cs)*s];
 const spineL=t=>[P.A*Math.sin(P.ph-t*6.7)*(.12+.55*t),.26+.72*P.rise*Math.exp(-t*12)+P.rear*1.1*Math.exp(-t*5),.22-3.25*t];
 const spine=t=>p(...spineL(t));
 const j0=Math.ceil(P.from*13-1e-6),rings=[];
 // Corte no meio (adaga): a parte da frente se afasta com um pulinho.
 const fly=c.cut?easeMotion(c.t/.45):0,cutOff=c.cut?[c.cutDir[0]*fly,.5*Math.sin(Math.PI*Math.min(1,c.t/.45))*(1-fly*.2),c.cutDir[2]*fly]:[0,0,0];
 for(let j=j0;j<=13;j++){
   const t=j/13,{c:ctr0,S}=spineFrame(spine,t),k=P.shrink?P.shrink(t):1,r=(.34*(1-t**1.8)+.014)*s*k,ring=[];
   const ctr=c.cut&&j<c.cut?add3(ctr0,cutOff):ctr0;
   for(let i=0;i<8;i++){const ang=i*TAU/8+P.roll,side=r*Math.cos(ang);ring.push([ctr[0]+side*S[0],ctr[1]+r*.8*Math.sin(ang),ctr[2]+side*S[2]])}
   rings.push(ring);
   if(j>j0&&k>.02&&j!==c.cut)for(let i=0;i<8;i++){
     if(P.holeJ&&(j===P.holeJ||j===P.holeJ+1)&&(i===0||i===7||i===3||i===4))continue;
     const n=(i+1)%8;face([rings[j-j0-1][i],rings[j-j0-1][n],ring[n],ring[i]],ringColor(c,P,i,j),(j%4===2?.9:1)*(.90+.16*Math.sin((i+.5)*TAU/8+P.roll)))}
 }
 // Dois tocos onde a adaga cortou, com carne, osso e sangue saindo.
 if(c.cut){
   for(const j of [c.cut-1,c.cut]){
     const r0=rings[j-j0],mid=r0.reduce((m,v)=>add3(m,v,1/8),[0,0,0]),{T}=spineFrame(spine,j/13),dir=j<c.cut?1:-1;
     face(r0,'6e0b16',1);face(r0.map(v=>add3(lerp3(mid,v,.62),T,.012*dir)),'c4283a',1);face(r0.map(v=>add3(lerp3(mid,v,.18),T,.02*dir)),'f1e4cc',1);
     if(bloodEnabled&&c.t<3&&Math.random()<.7)blood.push({x:mid[0],y:mid[1],z:mid[2],vx:T[0]*dir*1.2+(Math.random()-.5),vy:.8+Math.random()*1.4,vz:T[2]*dir*1.2+(Math.random()-.5),t:0,life:.6,size:.04,color:'a52436'});
   }
 }
 // Toco: carne viva e o osso no meio onde a cobra foi cortada.
 if(P.from>0||P.headless){
   const r0=rings[0],mid=r0.reduce((m,v)=>add3(m,v,1/8),[0,0,0]),{T}=spineFrame(spine,j0/13),o=add3(mid,T,-.012);
   face(r0,'6e0b16',1);face(r0.map(v=>add3(lerp3(mid,v,.62),T,-.01)),'c4283a',1);face(r0.map(v=>add3(lerp3(mid,v,.18),T,-.02)),'f1e4cc',1);
   if(!P.headless&&bloodEnabled&&c.t<2.2&&Math.random()<.5)blood.push({x:o[0],y:o[1],z:o[2],vx:-T[0]*.8+(Math.random()-.5)*.6,vy:.6+Math.random()*.8,vz:-T[2]*.8+(Math.random()-.5)*.6,t:0,life:.5,size:.03,color:'a52436'});
 }
 // Buraco da sniper: túnel vermelho atravessando o meio do corpo.
 if(P.holeJ){
   const a=rings[P.holeJ-1-j0],m=rings[P.holeJ-j0],b=rings[P.holeJ+1-j0];
   for(const [r0,r1] of [[a,m],[m,b]]){face([r0[1],r1[1],r1[3],r0[3]],'7a0f1c',.8);face([r0[7],r0[5],r1[5],r1[7]],'4a0810',.8)}
   for(const r of [a,b])face([r[7],r[0],r[1],r[3],r[4],r[5]],'9a1626',.85);
   // Borda de carne viva em volta das duas aberturas.
   for(const [loop,ci] of [[[a[7],a[0],a[1],m[1],b[1],b[0],b[7],m[7]],0],[[a[3],a[4],a[5],m[5],b[5],b[4],b[3],m[3]],4]]){
     const ctr=m[ci],out=loop.map(v=>add3(ctr,sub3(v,ctr),1.4));
     for(let i=0;i<8;i++){const n=(i+1)%8;face([loop[i],loop[n],lerp3(loop[n],out[n],.5),lerp3(loop[i],out[i],.5)],'c4283a',1);face([lerp3(loop[i],out[i],.5),lerp3(loop[n],out[n],.5),out[n],out[i]],'6e0b16',1)}
   }
 }
 const hw=P.A*Math.sin(P.ph)*.12,headY=.40+.79*P.rise+P.rear*1.2+P.headDrop,hb=.38+P.headB;
 let headAt=null;
 if(!P.headless&&!P.from&&P.headScale>.05){
   const rc=Math.cos(P.roll),rs=Math.sin(P.roll),k=P.headScale;
   headAt=(a,y,b)=>add3(p(hw+(a*rc-y*rs)*k,headY+(a*rs+y*rc)*k,hb+b*k),cutOff);
   drawDeadHead(c,P,headAt,k);
   // Sangue escorrendo pelas duas pontas do túnel nos primeiros segundos.
   if(P.headHole&&bloodEnabled&&c.t<2.6&&Math.random()<.45){
     const back=Math.random()<.6,end=headAt(0,skullHole.y+(back?-.2:.18),back?-.48:.48);
     blood.push({x:end[0],y:end[1],z:end[2],vx:(Math.random()-.5)*.5,vy:.2+Math.random()*.5,vz:(Math.random()-.5)*.5,t:0,life:.6,size:.028+Math.random()*.02,color:'a52436'});
   }
 }else if(c.head&&!c.head.held){
   const hd=c.head,yc=Math.cos(hd.yaw),ys=Math.sin(hd.yaw),pc=Math.cos(hd.pitch),ps=Math.sin(hd.pitch),hy=hd.y-P.sink*s;
   const at=(a,y,b)=>{const y2=y*pc-b*ps,b2=y*ps+b*pc;return [hd.x+(a*yc+b2*ys)*s,hy+y2*s,hd.z+(-a*ys+b2*yc)*s]};
   drawDeadHead(c,P,at,1,true);
 }
 if(c.style==='fire'&&c.t<1.9){const pts=[];for(let i=0;i<6;i++)pts.push(spine(i*.17));if(headAt)pts.push(headAt(0,0,0));fireTongues(pts,s,1.35*(1-easeMotion((c.t-1.2)/.7)),c.seed*5,c.blue)}
 if(c.guts)for(const g of c.guts)blob(g.x,c.y+g.r*.6-P.sink*s,g.z,g.r,g.r*.7,g.r,g.color,6,3);
 if(!P.glow&&!P.char&&c.wounds.length)paintWounds(c.wounds,s,spine,headAt,P.roll,P.from,P.shrink,false);
}
// Túnel do headshot: a cabeça é montada em anéis em volta de um eixo que entra na testa e sai pela nuca,
// sem as tampas desse eixo, então dá pra ver o outro lado pelo buraco.
const skullHole={y:.2,open:.44,lip:.22,tilt:.4};
function drawHoledHead(at,col){
 // O eixo entra alto na testa e desce até a nuca, mais ou menos na linha de um tiro vindo de cima.
 const R=[.6,.45,.55],y0=skullHole.y,th0=skullHole.open,N=12,M=9,rings=[],ct=Math.cos(skullHole.tilt),st=Math.sin(skullHole.tilt);
 const u=[0,st,ct],turn=d=>[d[0],d[1]*ct+d[2]*st,-d[1]*st+d[2]*ct];
 const hit=(d)=>{const dx=d[0]/R[0],dy=d[1]/R[1],dz=d[2]/R[2],oy=y0/R[1],A=dx*dx+dy*dy+dz*dz,B=2*oy*dy,C=oy*oy-1,t=(-B+Math.sqrt(B*B-4*A*C))/(2*A);return [d[0]*t,y0+d[1]*t,d[2]*t]};
 for(let j=0;j<=M;j++){
   const th=th0+(Math.PI-2*th0)*j/M,ring=[];
   for(let i=0;i<N;i++){const ph=TAU*i/N;ring.push(hit(turn([Math.sin(th)*Math.cos(ph),Math.sin(th)*Math.sin(ph),Math.cos(th)])))}
   rings.push(ring);
 }
 const shade=v=>{const n=norm3([v[0]/(R[0]*R[0]),v[1]/(R[1]*R[1]),v[2]/(R[2]*R[2])]);return .9+.2*n[1]-.06*n[0]};
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
   const n=(i+1)%N,q=[rings[j][i],rings[j][n],rings[j+1][n],rings[j+1][i]];
   face(q.map(v=>at(...v)),col,shade(lerp3(q[0],q[2],.5)));
 }
 // Paredes do túnel e a borda de carne viva nas duas aberturas.
 const front=rings[0],back=rings[M],axis=v=>{const k=v[0]*u[0]+(v[1]-y0)*u[1]+v[2]*u[2];return [u[0]*k,y0+u[1]*k,u[2]*k]};
 for(let i=0;i<N;i++){
   const n=(i+1)%N,lit=.62+.28*Math.max(0,Math.sin(TAU*(i+.5)/N));
   face([front[i],front[n],back[n],back[i]].map(v=>at(...v)),'5c0a15',lit);
   for(const rim of [front,back])face([rim[i],rim[n],lerp3(rim[n],axis(rim[n]),skullHole.lip),lerp3(rim[i],axis(rim[i]),skullHole.lip)].map(v=>at(...v)),'c4283a',.95);
 }
}
function drawDeadHead(c,P,at,k,severed=false){
 const s=c.s,look=breeds[c.type],col=P.glow??(P.char?mixHex(look.body,charHex,clamp(P.char*1.7-.7,0,1)):look.body),C=at(0,0,0);
 if(P.headHole)drawHoledHead(at,col);else blob(...C,.6*s*k,.45*s*k,.55*s*k,col,12,6);
 const feat=(a,y,b,rx,ry,rz,color)=>blob(...at(a,y,b),rx*s*k,ry*s*k,rz*s*k,color,8,4);
 for(const side of [-1,1]){
   feat(side*.30,.07,.42,.11,.14,.1,P.glow?'eafff4':'f4ecd8');
   // Olhos em X.
   const e0=[side*.30,.07,.535],q=(u,v)=>at(e0[0]+u,e0[1]+v,e0[2]);
   if(!P.glow){face([q(-.08,-.065),q(-.065,-.08),q(.08,.065),q(.065,.08)],'140a10',1);face([q(-.08,.065),q(-.065,.08),q(.08,-.065),q(.065,-.08)],'140a10',1)}
 }
 if(!P.glow)feat(.05,-.24,.55,.035,.1,.04,'ed839a');
 if(c.type===2)for(let j=-1;j<=1;j++)feat(j*.23,.40,-.04,.10,.13,.10,'e3c1f2');
 if(c.type===redId)for(const side of [-1,1])feat(side*.24,.36,.12,.07,.19,.07,'3a0c0c');
 if(severed){const d=(u,v,w=-.47)=>at(u,v,w),pts=[];for(let i=0;i<8;i++){const a=i*TAU/8;pts.push(d(Math.cos(a)*.3,Math.sin(a)*.24-.08))}
   face(pts,'6e0b16',1);face(pts.map(v=>lerp3(at(0,-.08,-.5),v,.55)),'c4283a',1)}
}

// ---- Atualização ----
function updateGore(dt){
 knifeBloody=Math.max(0,knifeBloody-dt);
 goreStreakTimer=Math.max(0,goreStreakTimer-dt);if(!goreStreakTimer)goreStreak=0;
 screenBlood=Math.max(0,screenBlood-dt*.0025);const overlay=document.getElementById('screenGore');if(overlay)overlay.style.setProperty('--blood-opacity',screenBlood.toFixed(3));
 for(const c of corpses){
   const prev=c.t;c.t+=dt;c.ph+=dt*phaseSpeed(c);
   if(c.vx||c.vz){
     const nx=c.x+c.vx*dt,nz=c.z+c.vz*dt;
     if(!blocked(nx,nz,.3)){c.x=nx;c.z=nz;c.y=floorHeight(nx,nz)}else c.vx=c.vz=0;
     const f=Math.max(0,1-dt*4.5);c.vx*=f;c.vz*=f;if(Math.abs(c.vx)+Math.abs(c.vz)<.03)c.vx=c.vz=0;
   }
   if(c.air>0){c.airV-=9.8*dt;c.air=Math.max(0,c.air+c.airV*dt)}
   c.heading=turnTo(c.heading,c.targetHeading,dt*7);
   const hx=c.x+Math.sin(c.heading)*.5*c.s,hz=c.z+Math.cos(c.heading)*.5*c.s;
   const neckFountain=c.style==='knife'||c.style==='dagger'||c.style==='gloryRip'||c.style==='glorySplit'||c.style==='gloryStomp';
   if(neckFountain){
     const hd=c.head,isGlory=c.style.startsWith('glory'),gush=isGlory?(c.style==='gloryRip'?3.4:2.4):1.1;
     if(hd&&!hd.held&&!hd.rest){
       hd.vy-=9.8*dt;hd.x+=hd.vx*dt;hd.y+=hd.vy*dt;hd.z+=hd.vz*dt;hd.yaw+=hd.vyaw*dt;hd.pitch+=hd.vpitch*dt;
       const floor=floorHeight(hd.x,hd.z)+.42*c.s;
       if(hd.y<floor){hd.y=floor;if(hd.vy<-2){hd.vy*=-.32;hd.vx*=.55;hd.vz*=.55;hd.vpitch*=.5;if(bloodEnabled)addPool(hd.x,hd.z,.45*c.s,0,12)}else{hd.rest=true;hd.pitch=Math.round(hd.pitch/Math.PI)*Math.PI}}
     }
     // Chafariz de sangue no pescoço (no glory kill jorra mais alto e por mais tempo, no ritmo do coração).
     if(bloodEnabled&&c.t<gush){
       const standing=isGlory&&c.style!=='gloryStomp'?1-easeMotion((c.t-.5)/.55):Math.max(0,1-c.t/.6),pulse=isGlory?.6+.6*Math.max(0,Math.sin(c.t*14)):1;
       const n=[hx,c.y+(.3+(isGlory?.9:.6)*standing)*c.s,hz];
       for(let i=0;i<(isGlory?6:3);i++)blood.push({x:n[0],y:n[1],z:n[2],vx:(Math.random()-.5)*1.6,vy:(1.6+Math.random()*2.2*(1-c.t/gush))*pulse*(isGlory?1.5:1),vz:(Math.random()-.5)*1.6,t:0,life:.6,size:.03+Math.random()*.035,color:i%3?'a52436':'f04448'});
     }
   }else if(c.style==='ray'){
     if(c.t>.25&&c.t<1.45)for(let i=0;i<2;i++){const tb=Math.random(),a=Math.random()*TAU;motes.push({x:c.x+Math.sin(c.heading)*(.22-3.25*tb)*c.s+Math.cos(a)*.25,y:c.y+.35+.3*Math.random(),z:c.z+Math.cos(c.heading)*(.22-3.25*tb)*c.s+Math.sin(a)*.25,vx:(Math.random()-.5)*.5,vy:.9+Math.random()*1.4,vz:(Math.random()-.5)*.5,t:0,life:.7+Math.random()*.4,size:.04+Math.random()*.04,color:Math.random()<.5?'7dffbf':'e6fff3',grav:-.6})}
     if(prev<1.35&&c.t>=1.35)for(let i=0;i<5;i++){const a=i*1.3+c.seed*6,d=.15+i*.08;addGib(c.x+Math.cos(a)*d,c.y+.1,c.z+Math.sin(a)*d,0,0,0,(.09+.03*(i%2))*c.s,i%2?'1e2a22':'2f3d33')}
   }else if(c.style==='rear'&&prev<1.13&&c.t>=1.13){
     const fx0=c.x+Math.sin(c.heading)*1.4*c.s,fz0=c.z+Math.cos(c.heading)*1.4*c.s;
     fx.push({x:fx0,y:c.y+.08,z:fz0,r:1.3*c.s,t:.3,life:.3,color:'d9c3a0',ring:true});
     bloodBurst(fx0,c.y+.3,fz0,16,0,0,0,1.2);playGore('slam');
     if(Math.hypot(fx0-cam.x,fz0-cam.z)<7)addPunch(.012,0,.01);
   }else if(c.style==='thrash'&&bloodEnabled&&c.t<1.4&&Math.random()<.4){
     blood.push({x:hx,y:c.y+.4,z:hz,vx:(Math.random()-.5)*2,vy:1+Math.random(),vz:(Math.random()-.5)*2,t:0,life:.5,size:.035,color:'a52436'});
   }
 }
 corpses=corpses.filter(c=>c.t<c.life);
 for(const g of gibs){
   g.t+=dt;if(g.rest)continue;
   g.vy-=12*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;
   const floor=floorHeight(g.x,g.z)+g.r*.7;
   if(g.y<floor){g.y=floor;if(g.vy<-1.6){g.vy*=-.35;g.vx*=.6;g.vz*=.6;if(bloodEnabled&&!g.splat){g.splat=true;addPool(g.x,g.z,.18+g.r,0,10)}}else{g.vy=0;g.vx*=.85;g.vz*=.85;if(Math.abs(g.vx)+Math.abs(g.vz)<.05)g.rest=true}}
 }
 gibs=gibs.filter(g=>g.t<g.life);
 for(const m of motes){m.t+=dt;m.vy-=(m.grav??3)*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt}
 motes=motes.filter(m=>m.t<m.life);if(motes.length>120)motes.splice(0,motes.length-120);
 for(const pl of pools)pl.t+=dt;
 pools=pools.filter(pl=>pl.t<pl.life);
 for(const sl of slashMarks)sl.t+=dt;
 slashMarks=slashMarks.filter(sl=>sl.t<sl.life);
 // Gotas que caem no chão deixam pingos.
 if(bloodEnabled)for(const drop of blood){
   if(drop.landed)continue;
   const t=drop.t,x=drop.x+drop.vx*t,y=drop.y+drop.vy*t-3.5*t*t,z=drop.z+drop.vz*t;
   if(y<=floorHeight(x,z)){drop.landed=true;if(Math.random()<.3)addPool(x,z,.06+Math.random()*.12,0,8)}
 }
}

// ---- Desenho ----
function drawGore(){
 for(const pl of pools){
   if(pl.color===null&&!bloodEnabled)continue;
   const grow=easeMotion(pl.t/(pl.r>.5?1.4:.25)),fade=1-easeMotion((pl.t-(pl.life-2))/2),r=pl.r*grow*fade;
   if(r<.03||Math.hypot(pl.x-cam.x,pl.z-cam.z)>34)continue;
   const y=floorHeight(pl.x,pl.z)+.026+pl.seed*.012,pts=[],inner=[];
   for(let i=0;i<9;i++){const a=i*TAU/9+pl.seed*5,j=.7+.5*goreRand(pl.seed,i);pts.push([pl.x+Math.cos(a)*r*j,y,pl.z+Math.sin(a)*r*j]);inner.push([pl.x+Math.cos(a+.3)*r*j*.55,y+.004,pl.z+Math.sin(a+.3)*r*j*.55])}
   face(pts,pl.vivid?'720913':pl.color??'4a0710',1);face(inner,pl.vivid?'a3101f':pl.color?'101612':'6c0d17',1);
 }
 for(const c of corpses)drawCorpse(c);
 for(const g of gibs){const sink=easeMotion((g.t-(g.life-.5))/.5)*g.r*2;blob(g.x,g.y-sink,g.z,g.r,g.r*.75,g.r,g.color,6,3)}
 for(const m of motes){const size=m.size*(1-m.t/m.life),r=cy*size,sd=-sy*size;face([[m.x-r,m.y,m.z-sd],[m.x,m.y+size*1.4,m.z],[m.x+r,m.y,m.z+sd],[m.x,m.y-size,m.z]],m.color,1.3)}
 for(const sl of slashMarks){
   // Risco do corte em arco, de frente pra câmera.
   const u=sl.t/sl.life,R=[cy,0,-sy],F=[sy,0,cy],o=add3([sl.x,sl.y,sl.z],F,-.3),tc=Math.cos(sl.tilt),ts=Math.sin(sl.tilt),pts=[],inner=[];
   const at=(ang,rad)=>{const lx=Math.cos(ang)*rad,ly=Math.sin(ang)*rad*.55,x=lx*tc-ly*ts,y=lx*ts+ly*tc;return [o[0]+R[0]*x,o[1]+y,o[2]+R[2]*x]};
   const rad=sl.r*(1+u*.35);
   for(let i=0;i<=8;i++){const a=-1.2+2.4*i/8,w=Math.sin(Math.PI*i/8)*.08*sl.r*(1-u);pts.push(at(a,rad+w));inner.unshift(at(a,rad-w))}
   face([...pts,...inner],u<.45?'fff6ee':'ff4a52',1.2);
 }
}

// ---- Facada ----
function knifeView(){
 const t=knifeDuration-knifeTime;
 const lunge=.17*bump(t,.07,.15,.2,.42);
 return {pitch:-.035*bump(t,.04,.14,.2,.4),roll:.06*bump(t,0,.07,.09,.15)-.075*bump(t,.09,.17,.22,.42),lunge,fov:.07*lunge/.17};
}
function knifeHit(enemy,killed,dagger){
 const {h,s}=parts(enemy),mid=lerp3(h,parts(enemy).spine(.1),.4);
 slashMarks.push({x:mid[0],y:mid[1],z:mid[2],t:0,life:.24,r:(dagger?.6:.42)*s,tilt:-.45+Math.random()*.25});
 // Sangue espirra pro lado do corte (direita → esquerda na tela).
 bloodBurst(mid[0],mid[1],mid[2],killed?6:16,-cy,sy,2.2,1.4);
 if(!killed&&!enemy.boss){const dx=enemy.x-cam.x,dz=enemy.z-cam.z,l=Math.hypot(dx,dz)||1;enemy.pushX=dx/l;enemy.pushZ=dz/l;enemy.shove=Math.max(enemy.shove||0,3.6)}
}

// ---- Granada: modelo novo, arremesso em primeira pessoa e explosão ----
const tossDuration=.62,tossRelease=.33;
let tossTime=0,tossPin=null;
// Corpo em gomos (estilo abacaxi), espoleta, alavanca, pino e luz piscando.
// c: centro, U: eixo de cima, R: lado, k: escala, held: ainda com o pino.
function grenadeModel(c,U,R,k,upgraded,held,blink){
 const F=norm3(cross3(R,U)),at=(u,r,f)=>[c[0]+(U[0]*u+R[0]*r+F[0]*f)*k,c[1]+(U[1]*u+R[1]*r+F[1]*f)*k,c[2]+(U[2]*u+R[2]*r+F[2]*f)*k];
 const light=upgraded?'5f86b0':'667f45',dark=upgraded?'2b4566':'3a4d2a',n=8,m=6,rings=[];
 for(let j=0;j<=m;j++){const lat=(j/m-.5)*Math.PI,ring=[];for(let i=0;i<n;i++){const a=TAU*i/n;ring.push(at(Math.sin(lat)*1.15,Math.cos(lat)*Math.cos(a),Math.cos(lat)*Math.sin(a)))}rings.push(ring)}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const q=(i+1)%n,a=TAU*(i+.5)/n;face([rings[j][i],rings[j][q],rings[j+1][q],rings[j+1][i]],(i+j)%2?light:dark,.92+.2*Math.cos(a-.6)+.1*(j/m))}
 if(upgraded)for(const u of [-.35,.35]){const band=[];for(let i=0;i<n;i++){const a=TAU*i/n;band.push(at(u,Math.cos(a)*1.04,Math.sin(a)*1.04))}face(band,'8fd8ff',1.25)}
 limb(at(1.05,0,0),at(1.45,0,0),.42*k,.38*k,'8b9096',8);
 limb(at(1.45,0,0),at(1.58,0,0),.3*k,.3*k,'5c6168',8);
 // Alavanca descendo pela lateral.
 const sp=[[1.5,.05],[1.35,.62],[.8,1.12],[.1,1.18],[-.5,1.0]];
 for(let i=0;i<sp.length-1;i++){const [u0,f0]=sp[i],[u1,f1]=sp[i+1];face([at(u0,-.16,f0),at(u0,.16,f0),at(u1,.16,f1),at(u1,-.16,f1)],'c3c7cc',1.05)}
 if(held){const ring=[];for(let i=0;i<10;i++){const a=TAU*i/10;ring.push(at(1.38+Math.sin(a)*.32,-.55+Math.cos(a)*.32,0))}for(let i=0;i<10;i++){const p0=ring[i],p1=ring[(i+1)%10];limb(p0,p1,.045*k,.045*k,'d6bf72',4)}}
 blob(...at(1.62,0,0),.17*k,.13*k,.17*k,blink?(upgraded?'9fe6ff':'ff4038'):'3a2a2a',6,3);
}
function startToss(){
 if(mode!=='live'||!grenades||tossTime>0||knifeTime>0||bootTime>0||drink||glory)return;
 grenades--;tossTime=tossDuration;cool=Math.max(cool,.55);tossPin=null;
 playGore('swish');hud();
}
function releaseGrenade(){
 const fx0=Math.sin(cam.yaw),fz0=Math.cos(cam.yaw);
 bombs.push({x:cam.x+fx0*.4+fz0*.28,y:cam.y-.05,z:cam.z+fz0*.4-fx0*.28,vx:fx0*9,vy:4+cam.pitch*5,vz:fz0*9,t:1.45,
   upgraded:perks.has(grenadeId),spin:0,spinRate:11+Math.random()*4,roll:Math.random()*TAU});
 sfxNamed('whoosh',.4,1.1);sound(320,.12);
}
function updateToss(dt){
 for(const b of bombs){b.spin=(b.spin||0)+(b.spinRate||10)*dt*(b.y>floorHeight(b.x,b.z)+.2?1:.15);
   if(Math.random()<.6&&Math.hypot(b.x-cam.x,b.z-cam.z)>2.2)motes.push({x:b.x,y:b.y+.05,z:b.z,vx:0,vy:.25,vz:0,t:0,life:.45,size:.05,color:b.upgraded?'b8e6ff':'9a9fa6',grav:-.2})}
 if(tossTime<=0)return;
 const before=tossDuration-tossTime;tossTime=Math.max(0,tossTime-dt);const now=tossDuration-tossTime;
 if(before<.13&&now>=.13){tossPin={t:0};sound(1800,.05,'square')}
 if(before<tossRelease&&now>=tossRelease)releaseGrenade();
 if(tossPin)tossPin.t+=dt;
}
const tossKeys=[[0,[.34,-.80,.64]],[.13,[.25,-.36,.62]],[.25,[.40,-.13,.50]],[.33,[.10,-.15,1.0]],[.47,[-.10,-.52,.9]],[.62,[-.06,-.98,.62]]];
function tossHand(t){
 let i=0;while(i<tossKeys.length-2&&t>tossKeys[i+1][0])i++;
 const [t0,a]=tossKeys[i],[t1,b]=tossKeys[i+1],u=clamp((t-t0)/(t1-t0),0,1);
 return lerp3(a,b,i===2?u*u*u*(u*(6*u-15)+10):easeMotion(u));
}
function drawThrow(){
 const t=tossDuration-tossTime,p=tossHand(t),q=tossHand(Math.min(tossDuration,t+.03));
 const swing=norm3([q[0]-p[0]+.001,q[1]-p[1],q[2]-p[2]+.02]),d=norm3(lerp3([-.25,.35,1],swing,clamp((t-.24)/.1,0,1)*.6));
 const elbow=add3(p,[.16,-.3,-.34]);
 limb(elbow,add3(p,d,-.075),.062,.054,'46546b',8);
 glove(p,d,1.15);
 if(t<tossRelease){
   const U=norm3(lerp3([0,1,0],d,.35)),R=norm3(cross3(U,[0,0,1]));
   grenadeModel(add3(add3(p,d,.06),U,.06),U,R,.038,perks.has(grenadeId),t<.13,Math.sin(clock*18)>0);
 }
 // Pino arrancado voando pra trás.
 if(tossPin&&tossPin.t<.35){const k=tossPin.t,c=[.36+k*.5,-.28+k*.9-2.6*k*k,.55-k*.6],ring=[];for(let i=0;i<8;i++){const a=TAU*i/8+k*20;ring.push([c[0]+Math.cos(a)*.02,c[1]+Math.sin(a)*.02,c[2]])}face(ring,'d6bf72',1.2)}
 // Riscos de velocidade no arremesso.
 const drive=bump(t,.26,.30,.34,.40);
 if(drive>.05)for(let i=0;i<3;i++){const o=add3(p,[(i-1)*.05,.03+i*.025,0]);face([o,add3(o,[.12*drive,.03,-.07*drive]),add3(o,[.12*drive,.04,-.07*drive]),add3(o,[0,.01,0])],'d9d2c2',.9)}
 projectLayer(layer);
}
function throwView(){
 const t=tossDuration-tossTime;
 return {pitch:.03*bump(t,.1,.24,.27,.33)-.045*bump(t,.27,.34,.38,.55),roll:-.035*bump(t,.1,.24,.27,.33)+.045*bump(t,.27,.34,.38,.58),lunge:.1*bump(t,.28,.35,.4,.6),fov:.04*bump(t,.28,.34,.38,.55)};
}
function drawBomb(b){
 const v=Math.hypot(b.vx,b.vz)||1,ax=[-b.vz/v,0,b.vx/v],c=Math.cos(b.spin),s=Math.sin(b.spin);
 // Gira em torno do eixo lateral do voo.
 const fwd=[b.vx/v,0,b.vz/v],U=norm3([fwd[0]*s,c,fwd[2]*s]);
 const fuse=1.45-b.t,blink=Math.sin(clock*(9+fuse*30))>0;
 grenadeModel([b.x,b.y,b.z],U,ax,.1,b.upgraded,false,blink);
}
function grenadeBlast(b,radius){
 const y=floorHeight(b.x,b.z);
 addPool(b.x,b.z,radius*.42,0,16,'17110e');
 for(let i=0;i<22;i++){const a=Math.random()*TAU,sp=2+Math.random()*5;motes.push({x:b.x,y:b.y+.2,z:b.z,vx:Math.cos(a)*sp,vy:2+Math.random()*5,vz:Math.sin(a)*sp,t:0,life:.5+Math.random()*.5,size:.05+Math.random()*.05,color:b.upgraded?(i%2?'cfefff':'6fc4ff'):(i%3?'ffb347':'ffe08a'),grav:9})}
 for(let i=0;i<10;i++){const a=i*TAU/10;motes.push({x:b.x+Math.cos(a)*.6,y:y+.4,z:b.z+Math.sin(a)*.6,vx:Math.cos(a)*1.6,vy:.8+Math.random(),vz:Math.sin(a)*1.6,t:0,life:1.1,size:.28+Math.random()*.15,color:'5d5a5a',grav:-.3})}
 fx.push({x:b.x,y:y+.08,z:b.z,t:.35,life:.35,r:radius*.7,color:'e7c9a1',ring:true});
 const d=Math.hypot(b.x-cam.x,b.z-cam.z);if(d<14)addPunch(.05*(1-d/14),(Math.random()-.5)*.05,.04*(1-d/14));
 if(!muted)try{audio??=new AudioContext();const t=audio.currentTime;thump(t,90,30,.55,.5);noiseBurst(t,.6,'lowpass',1800,90,.4,.7)}catch{}
}

// ---- Fogo: cobra pegando fogo mais visível e morte especial do Bafo de Dragão (1.3.0) ----
const charHex='231b18';
function mixHex(a,b,t){
 const x=parseInt(a,16),y=parseInt(b,16),m=(s)=>Math.round(((x>>s)&255)+(((y>>s)&255)-((x>>s)&255))*t);
 return ((m(16)<<16)|(m(8)<<8)|m(0)).toString(16).padStart(6,'0');
}
const flameShades=[['fff3b0','ffd25e','ff9a2e','e8541e','8a2a16'],['f0fdff','a8ecff','5fb4ff','3d63e8','2a3270']];
// Línguas de fogo subindo de cada ponto: casca vermelha alta, miolo amarelo e uma faísca.
function fireTongues(points,s,power,seed,blue=false){
 const pal=flameShades[blue?1:0];
 for(const [i,p] of points.entries()){
   for(let layer=0;layer<2;layer++){
     const k=(clock*(2.6+layer*.9)+i*.37+layer*.5+seed)%1,fade=1-k,w=(layer?.15:.25)*s*power*(.35+.65*fade),h=(layer?.34:.52)*s*power*(.55+.45*fade);
     const sway=Math.sin(clock*11+i*1.9+layer)*.07*s;
     blob(p[0]+sway,p[1]+.2*s+k*.85*s*power,p[2]+Math.cos(clock*9+i)*.04*s,w,h,w,layer?pal[k<.45?0:1]:pal[Math.min(4,1+Math.floor(k*4))],6,3);
   }
 }
}
function goreBurn(e){
 const v=parts(e),s=v.s;
 if(coords(v.h)[2]<1.2)return;
 fireTongues([v.h,v.spine(.08),v.spine(.22),v.spine(.38),v.spine(.55),v.spine(.72),v.spine(.88)],s,1.15,e.phase,e.burnBlue);
}
function burningLook(e,b){return {...b,body:mixHex(b.body,'d4561e',.38+.18*Math.sin(clock*13+e.phase)),belly:mixHex(b.belly,'ffb347',.3)}}
function igniteNeighbors(c){
 for(const e of mobs){if(e.boss||e.type===redId||spawnProgress(e)<1)continue;if(Math.hypot(e.x-c.x,e.z-c.z)<2.4){e.burn=Math.max(e.burn||0,2);e.burnDps=Math.max(e.burnDps||0,c.burnDps||1.6);e.burnBlue||=c.blue}}
}
function goreLights(active){
 let n=0;
 for(const e of mobs){if(!(e.burn>0)||n>=6)continue;n++;const k=.75+.3*Math.sin(clock*17+e.phase*3);active.push({x:e.x,y:(e.y??floorHeight(e.x,e.z))+.8,z:e.z,r2:9,inv:1/9,r:(e.burnBlue?.35:1.15)*k,g:(e.burnBlue?.6:.5)*k,b:(e.burnBlue?1.1:.12)*k})}
 for(const c of corpses){if(c.style!=='fire'||c.t>2.1||n>=9)continue;n++;const k=(1-c.t/2.1)*(.9+.3*Math.sin(clock*19+c.seed*7));active.push({x:c.x,y:c.y+.7,z:c.z,r2:11,inv:1/11,r:(c.blue?.35:1.3)*k,g:(c.blue?.6:.55)*k,b:(c.blue?1.2:.14)*k})}
}
function updateFire(dt){
 for(const e of mobs){
   if(!(e.burn>0)||Math.random()>.5)continue;
   const v=parts(e),p=v.spine(Math.random()*.8);
   motes.push({x:p[0],y:p[1]+.4*v.s,z:p[2],vx:(Math.random()-.5)*.4,vy:.8+Math.random(),vz:(Math.random()-.5)*.4,t:0,life:.5+Math.random()*.4,size:.04,color:Math.random()<.5?'ffb347':'ffe08a',grav:-.5});
   if(Math.random()<.25)motes.push({x:p[0],y:p[1]+1.1*v.s,z:p[2],vx:0,vy:.6,vz:0,t:0,life:.9,size:.07+Math.random()*.05,color:'6a6464',grav:-.25});
 }
 for(const c of corpses){
   if(c.style!=='fire')continue;
   if(c.t<1.9&&Math.random()<.7){const a=Math.random(),q=[c.x+Math.sin(c.heading)*(.22-3.25*a)*c.s,c.y+.4,c.z+Math.cos(c.heading)*(.22-3.25*a)*c.s];
     motes.push({x:q[0],y:q[1]+.7,z:q[2],vx:(Math.random()-.5)*.3,vy:.7,vz:(Math.random()-.5)*.3,t:0,life:1.1,size:.08+Math.random()*.06,color:Math.random()<.5?'5a5454':'726c6c',grav:-.2})}
   if(!c.crumbled&&c.t>=2.0){
     c.crumbled=true;
     for(let i=0;i<9;i++){const a=Math.random(),d=(.22-3.25*a)*c.s;addGib(c.x+Math.sin(c.heading)*d+(Math.random()-.5)*.3,c.y+.25,c.z+Math.cos(c.heading)*d+(Math.random()-.5)*.3,(Math.random()-.5)*1.2,.8+Math.random(),(Math.random()-.5)*1.2,(.07+Math.random()*.07)*c.s,i%3?'2a2220':'443a35')}
     for(let i=0;i<8;i++)motes.push({x:c.x+(Math.random()-.5)*2,y:c.y+.3,z:c.z+(Math.random()-.5)*2,vx:0,vy:.5+Math.random()*.5,vz:0,t:0,life:1.4,size:.1+Math.random()*.08,color:'7a7474',grav:-.15});
     if(!muted)try{audio??=new AudioContext();noiseBurst(audio.currentTime,.4,'lowpass',900,150,.18,.6)}catch{}
   }
 }
}

// ---- Boomstick: estilhaços em área num cone à frente (1.3.0) ----
function boomSplash(){
 const R=packed?9:7,fx0=Math.sin(cam.yaw),fz0=Math.cos(cam.yaw),o=[cam.x,cam.y,cam.z];
 let hits=0;
 for(const e of [...mobs]){
   if(spawnProgress(e)<1)continue;
   const dx=e.x-cam.x,dz=e.z-cam.z,d=Math.hypot(dx,dz);
   if(d>R||d<.01||(dx*fx0+dz*fz0)/d<.8)continue;
   const dy=floorHeight(e.x,e.z)+.6-cam.y,l=Math.hypot(dx,dy,dz);
   if(rayBlock(o,[dx/l,dy/l,dz/l])<l-.4)continue;
   const amount=3*(packed?2.5:1)*(1-d/R)*healthScale(round);
   damage(e,amount,false,false,cam,null);hits++;
 }
 return hits;
}

// ---- Ceifadora: serras teleguiadas (1.3.1) ----
// Cada serra procura a cobra mais fácil de alcançar à frente (que ela ainda não cortou) e curva até ela.
function sawSeek(shot,dt){
 const o=shot.position,d=shot.dir,range=shot.packed?guns[sawId].packedSeek:guns[sawId].seek;
 if(!shot.target||!mobs.includes(shot.target)||shot.hits.has(shot.target)||(shot.retarget-=dt)<=0){
   shot.retarget=.15;shot.target=null;let best=Infinity;
   for(const e of mobs){
     if(spawnProgress(e)<1||shot.hits.has(e)||e.mist>0)continue;
     const q=parts(e).spine(.15),dx=q[0]-o[0],dy=q[1]-o[1],dz=q[2]-o[2],dist=Math.hypot(dx,dy,dz);
     if(dist>range||dist<.05)continue;
     const dot=(dx*d[0]+dy*d[1]+dz*d[2])/dist;
     if(dot<guns[sawId].seekCone||rayBlock(o,[dx/dist,dy/dist,dz/dist])<dist-.3)continue;
     const score=dist*(1.6-dot);
     if(score<best){best=score;shot.target=e}
   }
 }
 if(!shot.target)return;
 const q=parts(shot.target).spine(.15),w=norm3([q[0]-o[0],q[1]-o[1],q[2]-o[2]]),turn=Math.min(1,(shot.packed?guns[sawId].packedTurn:guns[sawId].turn)*dt);
 const nd=norm3([d[0]+(w[0]-d[0])*turn,d[1]+(w[1]-d[1])*turn,d[2]+(w[2]-d[2])*turn]);
 d[0]=nd[0];d[1]=nd[1];d[2]=nd[2];
}
