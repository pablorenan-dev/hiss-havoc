'use strict';
// Campanha (1.27): a chave 3D no canto de cima, girando devagar. Ela vai se montando: a chave velha da Naja
// (argola e haste) e um dente por chefe do caminho (Posto, ninho, Escola). As peças que faltam aparecem
// só como contorno. Quando pega uma peça, a chave cresce e brilha um instante. Desenho num canvas pequeno
// com os pixels grandes, no mesmo jeito retrô do jogo.
const campKeyParts=(()=>{
 const P=[[],[],[],[]],B=(i,x,y,z,w,h,d)=>P[i].push({x,y,z,w,h,d});
 // Peça 0: argola (anel de 10 blocos), colar e haste.
 for(let k=0;k<10;k++){const a=k*Math.PI*2/10;B(0,-1.05+Math.cos(a)*.5,Math.sin(a)*.5,0,.26,.26,.16)}
 B(0,-.42,0,0,.16,.36,.2);B(0,.45,0,0,1.6,.16,.16);
 // Peça 1 (crocodilo): um dente comprido, pontudo.
 B(1,1.12,-.22,0,.16,.3,.12);B(1,1.12,-.44,0,.1,.18,.1);
 // Peça 2 (ninho): dente em degrau.
 B(2,.8,-.18,0,.16,.22,.12);B(2,.72,-.34,0,.12,.14,.12);
 // Peça 3 (cérebro): dente em zigue-zague.
 B(3,.48,-.2,0,.12,.26,.12);B(3,.38,-.38,0,.12,.14,.12);B(3,.56,-.38,0,.08,.12,.12);
 return P;
})();
let campKeyCtx=null;
function campKeyHudTick(){
 const cv=document.getElementById('campKey3d');if(!cv)return;
 if(!campKeyCtx){campKeyCtx=cv.getContext('2d');}
 const g=campKeyCtx,W=cv.width,H=cv.height;g.clearRect(0,0,W,H);
 const t=performance.now()/1000,pulse=Math.max(0,1-((clock-(camp.keyPulse??-9))/.8)),full=camp.key>=4;
 const yaw=t*1.1,tilt=.35,cyw=Math.cos(yaw),syw=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 const scale=W*.28*(1+pulse*.35);
 const tr=(x,y,z)=>{const x1=x*cyw+z*syw,z1=-x*syw+z*cyw,y1=y*ct-z1*st,z2=y*st+z1*ct;const p=4/(4+z2);return [W/2+x1*scale*p,H/2-y1*scale*p,z2]};
 const faces=[];
 campKeyParts.forEach((list,i)=>{
   const got=camp.key>i;
   for(const b of list){
     const xs=[b.x-b.w/2,b.x+b.w/2],ys=[b.y-b.h/2,b.y+b.h/2],zs=[b.z-b.d/2,b.z+b.d/2];
     const V=[];for(const x of xs)for(const y of ys)for(const z of zs)V.push(tr(x,y,z));
     // Cada face: índices dos cantos e a normal antes de girar.
     for(const [q,n] of [[[0,1,3,2],[-1,0,0]],[[4,6,7,5],[1,0,0]],[[0,4,5,1],[0,-1,0]],[[2,3,7,6],[0,1,0]],[[0,2,6,4],[0,0,-1]],[[1,5,7,3],[0,0,1]]]){
       const nx=n[0]*cyw+n[2]*syw,nz=-n[0]*syw+n[2]*cyw,ny=n[1]*ct-nz*st,nz2=n[1]*st+nz*ct;
       if(nz2>.02&&got)continue;
       const pts=q.map(k=>V[k]),depth=pts.reduce((s,p)=>s+p[2],0)/4;
       const light=Math.max(0,-nx*.4+ny*.7-nz2*.6);
       faces.push({pts,depth,got,light,i});
     }
   }
 });
 faces.sort((a,b)=>b.depth-a.depth);
 for(const f of faces){
   g.beginPath();f.pts.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
   if(f.got){
     const base=full?[255,150,110]:f.i===0?[205,170,90]:[230,196,96],k=.35+.75*f.light+pulse*.5;
     g.fillStyle='rgb('+base.map(c=>Math.min(255,Math.round(c*k))).join(',')+')';g.fill();
   }else{g.strokeStyle='rgba(169,179,184,.28)';g.lineWidth=1;g.stroke()}
 }
 if(full){g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,80,60,'+(.12+.08*Math.sin(t*4))+')';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
}
