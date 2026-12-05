'use strict';
// Co-op: boneco em 3ª pessoa dos outros jogadores (corpo, pernas andando, arma apontando pra mira),
// nome e vida em cima da cabeça, e a luz da lanterna de cada um no escuro.
// 1.19.0: boneco mais alto (uns 2 m, olhos na altura da câmera), com mais detalhe, e a arma de verdade na mão:
// o mesmo modelo da primeira pessoa (o da caixa surpresa usa o mesmo truque), reduzido e preso na mão direita.
// Faca e chute dos amigos aparecem: o braço desce com a lâmina, a perna sobe no chute.
const COOP_GUN_SCALE=.72;
const coopGunCache=new Map();
// Gera o modelo da arma uma vez (sem as mãos) e guarda as faces em volta do ponto da empunhadura.
function coopGunGeom(id,pk){
 const key=id+(pk?'p':'');
 if(coopGunCache.has(key))return coopGunCache.get(key);
 const saved={weapon,packed,ammo,reloading,reloadTotal,layer},geom=[];
 weapon=id;packed=pk;ammo=guns[id].cap;reloading=0;reloadTotal=0;layer=geom;
 try{makeWeaponModel(Infinity,0,0,true)}catch{geom.length=0}finally{({weapon,packed,ammo,reloading,reloadTotal,layer}=saved)}
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const f of geom)for(const v of f.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}
 const len=hi[2]-lo[2],grip=[(lo[0]+hi[0])/2,hi[1]-(hi[1]-lo[1])*.42,lo[2]+Math.min(len*.3,.3)],k=COOP_GUN_SCALE;
 const faces=geom.map(f=>({col:f.col,v:f.v.map(([x,y,z])=>[(x-grip[0])*k,(y-grip[1])*k,(z-grip[2])*k])}));
 const out={faces,tip:(hi[2]-grip[2])*k,fore:Math.min((hi[2]-grip[2])*k*.62,.5),ok:faces.length>0};
 coopGunCache.set(key,out);return out;
}
function coopDrawGun(tr,g){for(const f of g.faces)layer.push({col:f.col,v:f.v.map(([x,y,z])=>tr(x,y,z))})}
// Caixa orientada: (lx,ly,lz) é o centro no espaço do pedaço; tr() leva um ponto local pro mundo.
function coopPart(tr,lx,ly,lz,w,h,d,col,glow=1){
 const a=lx-w/2,b=lx+w/2,y0=ly-h/2,y1=ly+h/2,n=lz-d/2,f=lz+d/2,P=(x,y,z)=>tr(x,y,z);
 face([P(a,y1,n),P(b,y1,n),P(b,y1,f),P(a,y1,f)],col,1.12*glow);
 face([P(a,y0,n),P(b,y0,n),P(b,y1,n),P(a,y1,n)],col,.8*glow);
 face([P(a,y0,f),P(b,y0,f),P(b,y1,f),P(a,y1,f)],col,1*glow);
 face([P(a,y0,n),P(a,y0,f),P(a,y1,f),P(a,y1,n)],col,.86*glow);
 face([P(b,y0,n),P(b,y0,f),P(b,y1,f),P(b,y1,n)],col,.92*glow);
 face([P(a,y0,n),P(b,y0,n),P(b,y0,f),P(a,y0,f)],col,.7*glow);
}
// Monta a transformação: base no pé do jogador, gira pelo yaw; "pivot" e "pitch" giram um membro em volta do eixo X.
// "lean" inclina o corpo todo pra trás (chute); "lying" deita o boneco (caído).
function coopFrame(p,lying=0){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw),fx=p.x,fy=p.jump,fz=p.z,ls=Math.sin(lying),lc=Math.cos(lying);
 const world=(x,y,z)=>{const yy=y*lc-z*ls,zz=z*lc+y*ls;return [fx+x*c+zz*s,fy+yy,fz-x*s+zz*c]};
 return (px,py,pz,pitch,yaw=0)=>{const cs=Math.cos(pitch),sn=Math.sin(pitch),ys=Math.sin(yaw),yc=Math.cos(yaw);return (x,y,z)=>{const y1=y*cs+z*sn,z1=z*cs-y*sn;return world(px+x*yc+z1*ys,py+y1,pz+z1*yc-x*ys)}};
}
// Fase 0..1 de um golpe a partir do tempo que falta.
const coopPhase=(left,total)=>left>0?clamp(1-left/total,0,1):-1;
function coopDrawAvatar(p){
 const col=p.color,jacket=coopShade(col,.62),dark=coopShade(col,.4),light=coopShade(col,.85),skin='c08c62',skinDark='9a6c48',pants='2f3344',pantsDark='252836',boots='1b1820',strap='3a2f2a';
 const down=p.dead||p.downed,lying=down?-Math.PI/2:0,crouch=p.crouch&&!down?1:0;
 const limb=coopFrame(p,lying);
 const knifeT=down?-1:coopPhase(p.kn||0,knifeDuration),kickT=down?-1:coopPhase(p.bt||0,bootDuration);
 const swing=Math.sin(p.walk)*.62*Math.min(1,(p.speed||0)/2.5)*(down?.25:1);
 const hip=crouch?.62:1.02,legLen=crouch?.6:1.02,kick=kickT>=0?1.55*Math.sin(Math.PI*Math.min(1,kickT*1.25)):0,lean=kick*.12;
 // Pernas: coxa, joelheira e bota. No chute a perna direita sobe esticada.
 for(const side of [-1,1]){
   const angle=side*swing*(kick&&side>0?0:1)+(crouch?.9:0)+(side>0?kick:-kick*.15);
   const tr=limb(side*.13,hip,0,angle);
   coopPart(tr,0,-legLen*.27,0,.19,legLen*.54,.21,pants);
   coopPart(tr,0,-legLen*.72,0,.17,legLen*.44,.19,pantsDark);
   coopPart(tr,0,-legLen*.5,.1,.15,.12,.04,'4a4652');
   coopPart(tr,0,-legLen+.06,.06,.19,.12,.32,boots);
   coopPart(tr,0,-legLen+.005,.06,.2,.03,.33,'0f0d12');
 }
 // Tronco: jaqueta, zíper, cinto com bolsas, ombreiras, mochila.
 const bend=(crouch?.25:0)-lean;
 const body=limb(0,hip,0,bend);
 coopPart(body,0,.36,0,.52,.72,.29,jacket);
 coopPart(body,0,.36,.15,.04,.66,.01,dark);
 coopPart(body,-.15,.44,.15,.12,.1,.02,light);
 coopPart(body,0,.05,0,.54,.09,.31,'2b2730');
 coopPart(body,0,.05,.16,.1,.07,.02,'c9a35a');
 for(const side of [-1,1])coopPart(body,side*.19,.04,.14,.1,.13,.07,strap);
 coopPart(body,0,.64,-.01,.56,.1,.31,col);
 for(const side of [-1,1])coopPart(body,side*.29,.66,0,.13,.08,.3,light);
 coopPart(body,0,.38,-.21,.4,.5,.14,dark);
 coopPart(body,0,.62,-.21,.36,.08,.15,coopShade(col,.3));
 for(const side of [-1,1])coopPart(body,side*.14,.4,0,.05,.7,.3,strap);
 // Cabeça: pescoço, rosto, olhos, boné com aba.
 const head=limb(0,hip+.72,0,bend*.8+clamp(p.pitch,-.6,.6)*.35);
 coopPart(head,0,.03,0,.14,.08,.14,skinDark);
 coopPart(head,0,.19,0,.28,.29,.28,skin);
 coopPart(head,0,.1,.14,.2,.05,.02,skinDark);
 for(const side of [-1,1])coopPart(head,side*.065,.21,.141,.045,.04,.01,'1a1622',1);
 coopPart(head,0,.33,-.01,.31,.09,.31,col);
 coopPart(head,0,.3,.17,.31,.03,.11,dark);
 coopPart(head,0,.27,-.13,.29,.1,.06,'3a2a22');
 // Braços seguem a mira. Na facada o braço direito sobe e desce com a lâmina, e a arma some.
 const aim=p.dead?0:clamp(p.pitch,-1.1,1.1),sh=hip+.62;
 const g=p.weapon!==undefined?coopGunGeom(p.weapon,!!p.packed):null,knifing=knifeT>=0;
 const reach=g&&g.ok?g.fore:.3;
 const stab=knifing?(knifeT<.3?1.5*knifeT/.3:1.5-2.2*easeMotion((knifeT-.3)/.4)):0;
 for(const side of [-1,1]){
   const right=side>0,arm=knifing&&right?aim+stab:aim;
   // As duas mãos vão pra arma: a direita na empunhadura, a esquerda na frente (mais longe nas armas compridas).
   const k=knifing&&!right?.15:1,extra=right?0:reach*k,length=.5+extra;
   const turn=knifing&&right?0:(right?-1:1)*Math.asin(clamp((.31-.1)/length,0,.9))*(right||!knifing?1:.3);
   const tr=limb(side*.31,sh-lean*.3,0,arm-(right?0:.06),turn);
   coopPart(tr,0,-.02,.12,.13,.13,.26,jacket);
   coopPart(tr,0,-.02,.3+extra*.5,.11,.11,.16+extra,jacket);
   coopPart(tr,0,-.02,.42+extra,.105,.105,.08,'2a2530');
   coopPart(tr,0,-.04,.49+extra,.09,.1,.1,skin);
 }
 if(knifing){
   const tr=limb(.31,sh-lean*.3,0,aim+stab);
   coopPart(tr,0,-.04,.56,.05,.06,.08,'2a2530');
   coopPart(tr,0,-.04,.6,.09,.03,.02,'8a8f96');
   coopPart(tr,0,-.04,.75,.02,.05,.28,'d8dde3',1.1);
   coopPart(tr,0,-.02,.86,.015,.025,.08,'eef2f6',1.15);
   return;
 }
 const gun=limb(.1,sh-.06-lean*.3,0,aim);
 if(g&&g.ok)coopDrawGun((x,y,z)=>gun(x,y,z+.44),g);
 else coopPart(gun,0,0,.7,.08,.1,.4,'2a2a30');
 if(p.flash>0){const tip=gun(0,.02,.44+(g&&g.ok?g.tip:.4)+.06);blob(tip[0],tip[1],tip[2],.13,.13,.13,p.weapon===5?'9dffb8':'ffd27a',6,3)}
}
function coopShade(hex,k){const n=parseInt(hex,16),f=v=>Math.round(clamp(v*k,0,255)).toString(16).padStart(2,'0');return f(n>>16&255)+f(n>>8&255)+f(n&255)}
function coopVisiblePlayers(){return coop.players.filter(p=>p.slot!==coop.slot&&p.seen&&!p.dead&&!(coopDead&&p.slot===coopSpectate))}
function coopDrawAvatars(){for(const p of coopVisiblePlayers()){if(coords([p.x,p.jump+1,p.z])[2]<-2)continue;coopDrawAvatar(p)}}
// Nome e vida em cima da cabeça. Some atrás de paredes.
function coopDrawNames(){
 for(const p of coopVisiblePlayers()){
   const v=coords([p.x,p.jump+(p.downed?.9:2.42),p.z]);if(v[2]<1)continue;
   const [x,y,z]=screen(v);if(x<0||x>=width||y<0||y>=height)continue;
   const hidden=depth[(y|0)*width+(x|0)]>z+.02,size=clamp(focal*.22/v[2],6,10);
   ctx.globalAlpha=hidden?.45:1;ctx.font='bold '+size+'px monospace';
   if(p.downed){ctx.globalAlpha=1;const pulse=Math.sin(clock*8)>0,l2='✚ '+p.name+' · '+Math.ceil(p.bleed||0)+'s',w2=ctx.measureText(l2).width;ctx.fillStyle=pulse?'#5a0d16ee':'#14121dee';ctx.fillRect(x-w2/2-3,y-size-4,w2+6,size+7);ctx.fillStyle='#ff6b7a';ctx.fillText(l2,x-w2/2,y-1);continue}
   const label=p.name,w=ctx.measureText(label).width;
   ctx.fillStyle='#14121dcc';ctx.fillRect(x-w/2-3,y-size-4,w+6,size+7);
   ctx.fillStyle='#'+p.color;ctx.fillText(label,x-w/2,y-1);
   {ctx.fillStyle='#3a1418';ctx.fillRect(x-w/2-3,y+3,w+6,2);ctx.fillStyle='#ff5468';ctx.fillRect(x-w/2-3,y+3,(w+6)*clamp(p.hp/(p.maxHp||100),0,1),2)}
   ctx.globalAlpha=1;
 }
}
// Lanterna e clarão dos tiros dos amigos.
function coopLights(active){
 if(!coopOn())return;
 for(const p of coopVisiblePlayers()){
   if(p.dead||p.downed)continue;
   const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
   active.push({x:p.x+s*3.4,y:p.jump+.3,z:p.z+c*3.4,r2:9,inv:1/9,r:.55,g:.53,b:.42});
   if(p.flash>0)active.push({x:p.x+s*1.2,y:p.jump+1.5,z:p.z+c*1.2,r2:40,inv:1/40,r:1.2,g:.85,b:.45});
 }
}
