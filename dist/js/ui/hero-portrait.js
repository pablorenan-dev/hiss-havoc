'use strict';
// ---- (1.35) Retrato do personagem no fim da partida ----
// Desenha o boneco do jogador (o mesmo do Co-op, com o visual escolhido na sala) numa pose que combina com o
// jeito que a pessoa jogou, com a cena em volta, num canvas pequeno e pixelado. Usado na tela de morte do Solo
// e no fim da campanha. A pose sai de HERO_POSES (player/hero-model.js) e a cena de HERO_PROPS (aqui).
// Coordenadas da cena: boneco no meio, pé no chão (y=0), virado pra câmera (+z).
function heroSnake(pts,col='5aa860',belly='c8e0a0',dead=true){
 for(let i=0;i<pts.length;i++){const [x,y,z]=pts[i],r=.09-i*.006;blob(x,y+r,z,r,r*.85,r,i%2?col:coopShade(col,.85),6,3)}
 const [hx,hy,hz]=pts[0];blob(hx,hy+.1,hz,.12,.09,.13,col,6,3);
 for(const s of [-1,1]){if(dead){box(hx+s*.05,hy+.17,hz+.08,.04,.01,.01,'1a1622');box(hx+s*.05,hy+.17,hz+.08,.01,.04,.01,'1a1622')}else box(hx+s*.05,hy+.15,hz+.1,.03,.03,.02,'ff3040')}
}
const HERO_PROPS={
 shells(){for(const [x,z,r] of [[.5,.35,.3],[.7,-.1,1.2],[-.4,.5,2],[.25,.7,.7],[-.7,.15,2.6]])box(x,.0,z,.05,.035,.09,r>1?'c8323a':'d9b25a')},
 snakesNear(){heroSnake([[-.55,0,.45],[-.65,0,.32],[-.75,0,.22],[-.86,0,.16],[-.97,0,.15]]);heroSnake([[.6,0,-.05],[.7,0,.05],[.78,0,.17],[.84,0,.3]],'c8a020','f0e0a0')},
 snakesDown(){heroSnake([[-.9,0,.4],[-1,0,.25],[-1.12,0,.12],[-1.25,0,.05],[-1.38,0,0],[-1.5,0,.05]]);heroSnake([[.95,0,-.2],[1.08,0,-.1],[1.2,0,-.05],[1.32,0,.05],[1.42,0,.18]],'c8a020','f0e0a0')},
 moneyRain(){for(let i=0;i<16;i++){const a=i*2.39,r=.45+(i%5)*.18,x=Math.sin(a)*r,z=Math.cos(a)*r*.6,y=1.3+((i*.37)%1)*1.4;box(x,y,z,.16,.006,.08,i%2?'3e8a4a':'5aa860')}},
 moneyPile(){for(let i=0;i<14;i++){const a=i*1.7,r=.25+(i%4)*.12;box(Math.sin(a)*r,(i%3)*.03,Math.cos(a)*r*.7+.15,.17,.03,.09,i%2?'3e8a4a':'5aa860')}for(let i=0;i<6;i++)blob(-.4+i*.16,.02,.5,.05,.015,.05,'d9b25a',6,2)},
 box(){box(-.95,0,-.6,.9,.55,.55,'5a3a1e');box(-.95,.55,-.6,.95,.06,.6,'3a2410');box(-.95,.18,-.32,.2,.22,.01,'e8c860')},
 bag(){blob(0,.78,.42,.3,.32,.24,'b8945a',10,5);blob(0,1.08,.42,.1,.08,.08,'8a6a3a',6,3);box(0,.8,.66,.12,.16,.01,'3a2a16')},
 coins(){for(let i=0;i<12;i++){const a=i*2.1,r=.35+(i%4)*.14;blob(Math.sin(a)*r,.02+(i%3)*.02,Math.cos(a)*r*.7+.3,.06,.015,.06,'d9b25a',6,2)}},
 snakeFly(){heroSnake([[.15,1.15,.95],[.28,1.22,1.05],[.4,1.32,1.12],[.52,1.42,1.16],[.64,1.5,1.18]]);for(let i=0;i<5;i++)blob(.1+i*.08,1.05+i*.05,.8,.03,.03,.03,'fff4cf',4,2)},
 dust(){for(let i=0;i<7;i++)blob(.2+i*.14,.06+(i%3)*.05,-.25-i*.12,.05+i*.015,.035+i*.01,.05+i*.015,i%2?'8a8090':'a098a8',5,2)},
 blast(){blob(-1.1,1.6,-1.6,.75,.7,.5,'ff7a1a',10,5);blob(-1.1,1.6,-1.45,.5,.48,.4,'ffd34a',8,4);blob(-1.1,1.6,-1.35,.25,.25,.2,'fff4cf',6,3);for(let i=0;i<6;i++)blob(-1.1+Math.sin(i)*.9,1.6+Math.cos(i*1.3)*.7,-1.5,.06,.06,.06,'3a3440',4,2)},
 bottles(){for(const [x,z,c] of [[.55,.4,'c8323a'],[-.5,.45,'2e4fa8'],[.8,-.1,'1f6b3a']]){box(x,0,z,.2,.09,.09,c);box(x+.13,0,z,.07,.05,.05,coopShade(c,.6))}},
 bandage(){box(0,1.98,0,.3,.05,.3,'f2f0ea');box(.1,2.0,.14,.08,.07,.02,'f2f0ea');box(-.14,1.42,.02,.08,.06,.16,'f2f0ea')},
 snakePile(){for(let i=0;i<9;i++){const a=i*2.4,r=.15+(i%3)*.22,x=Math.sin(a)*r,z=Math.cos(a)*r*.8;blob(x,.08+(i%2)*.12,z,.32-r*.3,.14,.22,i%2?'5aa860':i%3?'c8a020':'3a7ac0',8,3)}},
 crate(){box(0,0,.62,1.05,.62,.5,'7a5a32');for(const y of [.05,.55])box(0,y,.875,1.07,.05,.02,'4a3620');for(const x of [-.5,.5])box(x,0,.875,.06,.62,.02,'4a3620')},
 mug(){box(.38,.62,.6,.1,.11,.1,'e8e3d6');box(.45,.66,.6,.04,.05,.02,'e8e3d6')},
 snakeBehind(){const pts=[[.25,2.15,-.55],[.3,2.0,-.8],[.36,1.75,-.95],[.42,1.45,-1.0],[.46,1.1,-1.0],[.5,.75,-.95],[.55,.42,-.85],[.6,.15,-.7],[.7,.05,-.45],[.85,.05,-.3]];
   for(let i=pts.length-1;i>=0;i--){const [x,y,z]=pts[i],r=.2-i*.011;blob(x,y,z,r,r,r,i%2?'3a7ac0':'2e66a8',8,4);blob(x,y,z+r*.55,r*.7,r*.8,r*.5,'a8c8e8',6,3)}
   const [hx,hy,hz]=pts[0];blob(hx,hy+.05,hz+.12,.26,.18,.3,'3a7ac0',8,4);for(const s of [-1,1])blob(hx+s*.13,hy+.15,hz+.3,.05,.05,.04,'ff3040',5,2);blob(hx,hy-.02,hz+.42,.05,.02,.12,'c8323a',4,2)}
};
// Desenha a pose num canvas. A câmera se ajusta sozinha pra caber tudo.
function heroRender(cv,{look,color,pose,yaw=-.42,bg=true}={}){
 const g=cv.getContext('2d'),W=cv.width,H=cv.height,saved=layer,faces=[];
 const P=HERO_POSES[pose]||HERO_POSES.tank;
 const p={x:0,z:0,jump:P.jump||0,yaw,pitch:0,weapon:0,packed:false,walk:0,speed:0,color:color||'d9a521',look:look||coopSavedLook(),hp:100,maxHp:100,pose:P};
 layer=faces;
 try{coopDrawAvatar(p);for(const k of P.props||[])HERO_PROPS[k]?.()}catch(err){console.error('retrato',err)}finally{layer=saved}
 // câmera um pouco acima, olhando o meio do boneco, em 3/4
 const D=6,ca=Math.cos(.12),sa=Math.sin(.12),view=([x,y,z])=>{const dy=y-1.05,dz=D-z;return [x,dy*ca+dz*sa,dz*ca-dy*sa]};
 const V=faces.map(fc=>({v:fc.v.map(view),c:fc.col}));
 let lo=[1e9,1e9],hi=[-1e9,-1e9];for(const f of V)for(const q of f.v){const sx=q[0]/q[2],sy=q[1]/q[2];lo=[Math.min(lo[0],sx),Math.min(lo[1],sy)];hi=[Math.max(hi[0],sx),Math.max(hi[1],sy)]}
 const fit=Math.min(W*.86/(hi[0]-lo[0]),H*.86/(hi[1]-lo[1])),mx=(lo[0]+hi[0])/2,my=(lo[1]+hi[1])/2;
 const list=V.map(f=>{const v=f.v.map(q=>[W/2+(q[0]/q[2]-mx)*fit,H/2-(q[1]/q[2]-my)*fit]);let d=0;for(const q of f.v)d+=q[2];return {v,d:d/f.v.length,c:f.c}});
 list.sort((a,b)=>b.d-a.d);
 g.clearRect(0,0,W,H);
 if(bg){const gr=g.createRadialGradient(W/2,H*.42,4,W/2,H*.5,W*.75);gr.addColorStop(0,'#3a2a4a');gr.addColorStop(1,'#0d0b13');g.fillStyle=gr;g.fillRect(0,0,W,H)}
 const floorY=H/2-(view([0,0,0])[1]/view([0,0,0])[2]-my)*fit;
 g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(W/2,floorY,W*.3,H*.04,0,0,TAU);g.fill();
 for(const q of list){const c=q.c;g.fillStyle='rgb('+(c&255)+','+(c>>8&255)+','+(c>>16&255)+')';g.beginPath();g.moveTo(q.v[0][0],q.v[0][1]);for(let i=1;i<q.v.length;i++)g.lineTo(q.v[i][0],q.v[i][1]);g.closePath();g.fill()}
}
// Qual pose combina com o perfil (os mesmos perfis da tela de morte do Solo).
function heroPoseFor(profileId){return HERO_POSES[profileId]?profileId:'tank'}
