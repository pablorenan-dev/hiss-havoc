'use strict';
// ---- (1.34) Boomstick anciã presa por correntes no alto da torre ----
// Na exposição atrás do Conde ela aparece com o mesmo modelo da arma na mão (madeira escura, gravuras e
// detalhes de prata). Três correntes saem dela até cadeados presos nas paredes da torre; um tiro em cada
// cadeado arrebenta a corrente. Com as três soltas, a arma desce até a altura da mão e dá pra pegar com E.
// Ao pegar, o personagem fica um tempinho olhando a arma de lado antes de usar.
const relicSpot={x:0,y:1.45,z:-616.4};
const relicLocks=[1.0,5.95,3.9].map(a=>({a,x:Math.sin(a)*8.3,y:3.7,z:-610+Math.cos(a)*8.3}));
let relicShow=false;
function relicState(){const S=scState();S.relicChains??=[0,0,0];return S}
function relicFree(S){return (S.relicChains||[]).every(Boolean)}
function relicDropY(S){
 if(!relicFree(S))return relicSpot.y+.06*Math.sin(clock*2);
 const t=clamp((clock-(S.relicFreeAt??-99))/1.6,0,1);
 return mix(relicSpot.y,1.05,easeMotion(t))+.03*Math.sin(clock*2)*t;
}
// Tiro: testa os cadeados (chamado junto com o teste dos sinos)
function relicShootLocks(){
 if(camp.space!=='tower')return;
 const S=relicState();if(S.relicTaken||relicFree(S))return;
 const o=[cam.x,cam.y,cam.z],dir=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
 const wall=rayBlock(o,dir);
 relicLocks.forEach((L,i)=>{
   if(S.relicChains[i])return;
   // (1.36) o tiro pegava só no cadeado (pequeno, lá na parede); agora vale acertar o cadeado ou a própria corrente
   let d=ellipsoid(o,dir,[L.x,L.y,L.z],[.6,.6,.6]);
   for(let k=1;k<8&&!(d<wall+.6);k++){const u=k/8;d=Math.min(d,ellipsoid(o,dir,[mix(L.x,relicSpot.x,u),mix(L.y,relicSpot.y+.3,u),mix(L.z,relicSpot.z,u)],[.32,.32,.32]))}
   if(!(d<wall+.6&&d<45))return;
   S.relicChains[i]=clock;
   sfxNamed('metalhit',.7,.8,L.x,L.z);sfxNamed('chain',.8,1,L.x,L.z);
   for(let k=0;k<12;k++){const a=Math.random()*TAU,sp=1+Math.random()*3;motes.push({x:L.x,y:L.y,z:L.z,vx:Math.cos(a)*sp,vy:Math.random()*3,vz:Math.sin(a)*sp,t:0,life:.4+Math.random()*.3,size:.03,color:k%2?'ffd28a':'d8dce4',grav:9})}
   if(relicFree(S)){S.relicFreeAt=clock;setTimeout(()=>{sfxNamed('chain',.7,.8,relicSpot.x,relicSpot.z);sound(220,.5,'triangle');sound(330,.6,'sine')},250)}
 });
}
// Corrente entre dois pontos: elos alternando de lado, com barriga.
function relicChain(a,b,sag,col){
 const n=Math.max(6,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.16));
 for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=mix(a[0],b[0],t),y=mix(a[1],b[1],t)-Math.sin(t*Math.PI)*sag,z=mix(a[2],b[2],t);
   if(i%2)box(x,y-.03,z,.03,.06,.09,col);else box(x,y-.03,z,.09,.06,.03,col);
 }
}
function relicDraw(S){
 if(S.relicTaken)return;
 const y=relicDropY(S),{x,z}=relicSpot,free=relicFree(S);
 // a própria Boomstick anciã, de lado, com a coronha pra esquerda
 relicShow=true;
 try{drawBoxWeapon(campSpecialBase.relic,[x,y,z],Math.PI/2+.08*Math.sin(clock*.9),1.5,false)}finally{relicShow=false}
 // luz fraca subindo enquanto presa; mais forte quando solta
 const k=free?1:.6;
 for(let i=0;i<6;i++)face([[x-.05,y+.05+i*.5,z],[x+.05,y+.05+i*.5,z],[x+.05,y+.45+i*.5,z],[x-.05,y+.45+i*.5,z]],'e8f0ff',(.7-i*.1)*k);
 // correntes e cadeados
 relicLocks.forEach((L,i)=>{
   const broke=S.relicChains[i];
   box(L.x,L.y-.18,L.z,.34,.42,.34,'2a2a30');            // argola chumbada na parede
   if(!broke){
     box(L.x,L.y-.12,L.z,.22,.2,.12,'7a6a48');box(L.x,L.y+.02,L.z,.14,.1,.04,'5a5040'); // cadeado
     relicChain([x,y+.05,z],[L.x,L.y,L.z],.55,'8a8e96');
   }else{
     // pedaço que ficou pendurado na parede, balançando um pouco depois de arrebentar
     const sw=Math.sin((clock-broke)*5)*Math.exp(-(clock-broke)*1.5)*.4;
     relicChain([L.x,L.y,L.z],[L.x+Math.sin(L.a+sw)*.2,L.y-1.4,L.z+Math.cos(L.a+sw)*.2],.05,'6a6e76');
   }
 });
 // pedaços pendurados na arma (dos elos arrebentados)
 if(!free)relicLocks.forEach((L,i)=>{if(S.relicChains[i])relicChain([x,y,z],[x+Math.sin(L.a)*.1,y-.6,z+Math.cos(L.a)*.1],.02,'6a6e76')});
}
// Animação de inspecionar ao pegar: a arma sobe pro meio, gira de lado mostrando as gravuras e volta.
function relicInspectPose(){
 const at=camp.relicInspect;if(at===undefined)return null;
 const t=clock-at,D=2.6;if(t<0)return null;if(t>D){camp.relicInspect=undefined;return null}
 const up=easeMotion(t/.45)*(1-easeMotion((t-(D-.45))/.45));
 const roll=-1.15*easeMotion((t-.3)/.6)+1.15*easeMotion((t-1.4)/.6)*.0+(-.0);
 const side=easeMotion((t-1.3)/.5)*(1-easeMotion((t-(D-.55))/.45));
 return {pitch:.25*up-.18*side,yaw:.35*up-.7*side,roll:roll*(1-easeMotion((t-(D-.6))/.5))+.35*side,move:[-.12*up,.07*up,-.06*up]};
}
function installRelicHooks(wrapG){
 wrapG('campShootBells',orig=>function(){const r=orig.apply(this,arguments);try{relicShootLocks()}catch(err){console.error('correntes',err)}return r});
 wrapG('poseWeapon',orig=>function(){
   const q=camp.on&&campSpecialNow()==='relic'?relicInspectPose():null;
   if(q)xform(0,[.32,-.15,.55],q.pitch,q.yaw,q.roll,q.move);
   return orig.apply(this,arguments);
 });
 // enquanto olha a arma não atira nem recarrega
 for(const name of ['fire','reload'])wrapG(name,orig=>function(){if(camp.on&&camp.relicInspect!==undefined&&clock>=camp.relicInspect)return;return orig.apply(this,arguments)});
 wrapG('reset',orig=>function(){camp.relicInspect=undefined;return orig.apply(this,arguments)});
}
