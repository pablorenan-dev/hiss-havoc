'use strict';
// Co-op: boneco em 3ª pessoa dos outros jogadores (corpo, pernas andando, arma apontando pra mira),
// nome e vida em cima da cabeça, e a luz da lanterna de cada um no escuro.
const coopGunLength=[.26,.44,.62,.7,.95,.34,.3,.74,.82,.6,.66,.56];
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
function coopFrame(p,lying=0){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw),fx=p.x,fy=p.jump,fz=p.z,ls=Math.sin(lying),lc=Math.cos(lying);
 const world=(x,y,z)=>{const yy=y*lc-z*ls,zz=z*lc+y*ls;return [fx+x*c+zz*s,fy+yy,fz-x*s+zz*c]};
 return (px,py,pz,pitch)=>{const cs=Math.cos(pitch),sn=Math.sin(pitch);return (x,y,z)=>{const dy=y,dz=z;return world(px+x,py+dy*cs+dz*sn,pz+dz*cs-dy*sn)}};
}
function coopDrawAvatar(p){
 const col=p.color,jacket=coopShade(col,.62),dark=coopShade(col,.4),skin='b9875f',pants='2f3344',boots='1b1820';
 const lying=p.dead||p.downed?-Math.PI/2:0,crouch=p.crouch&&!p.dead&&!p.downed?1:0;
 const limb=coopFrame(p,lying);
 const swing=Math.sin(p.walk)*.62*Math.min(1,(p.speed||0)/2.5)*(p.dead||p.downed?.25:1);
 const hip=crouch?.5:.86,legLen=crouch?.5:.86;
 // Pernas
 for(const side of [-1,1]){
   const tr=limb(side*.12,hip,0,side*swing+(crouch?.9:0));
   coopPart(tr,0,-legLen/2,0,.17,legLen,.19,pants);
   coopPart(tr,0,-legLen+.05,.05,.18,.1,.28,boots);
 }
 // Tronco, cinto e cabeça
 const body=limb(0,hip,0,crouch?.25:0);
 coopPart(body,0,.31,0,.48,.62,.27,jacket);
 coopPart(body,0,.04,0,.5,.08,.29,'2b2730');
 coopPart(body,0,.52,-.02,.5,.1,.29,col);
 coopPart(body,0,.3,-.15,.34,.4,.04,dark);
 const head=limb(0,hip+.62,0,crouch?.25:0);
 coopPart(head,0,.17,0,.27,.27,.27,skin);
 coopPart(head,0,.29,-.01,.3,.08,.3,col);
 coopPart(head,0,.27,.16,.3,.03,.08,col);
 coopPart(head,0,.18,.13,.22,.06,.03,'1a1622',1);
 // Braços e arma seguem a mira
 const aim=p.dead?0:clamp(p.pitch,-1.1,1.1),sh=hip+.54;
 for(const side of [-1,1]){
   const tr=limb(side*.27,sh,0,aim);
   coopPart(tr,side*-.04,-.04,.2,.12,.12,.42,jacket);
   coopPart(tr,side*-.08,-.04,.44,.1,.1,.08,skin);
 }
 const gun=limb(.06,sh-.02,0,aim),len=coopGunLength[p.weapon]??.5,gcol=p.packed?'7a4bd6':p.weapon===5?'4fbf7a':'2a2a30';
 coopPart(gun,0,0,.42+len/2,.08,.1,len,gcol);
 coopPart(gun,0,-.09,.47,.06,.12,.07,'1a1a1e');
 if(p.flash>0){const tip=gun(0,0,.44+len+.08);blob(tip[0],tip[1],tip[2],.13,.13,.13,p.weapon===5?'9dffb8':'ffd27a',6,3)}
}
function coopShade(hex,k){const n=parseInt(hex,16),f=v=>Math.round(clamp(v*k,0,255)).toString(16).padStart(2,'0');return f(n>>16&255)+f(n>>8&255)+f(n&255)}
function coopVisiblePlayers(){return coop.players.filter(p=>p.slot!==coop.slot&&p.seen&&!p.dead&&!(coopDead&&p.slot===coopSpectate))}
function coopDrawAvatars(){for(const p of coopVisiblePlayers()){if(coords([p.x,p.jump+1,p.z])[2]<-2)continue;coopDrawAvatar(p)}}
// Nome e vida em cima da cabeça. Some atrás de paredes.
function coopDrawNames(){
 for(const p of coopVisiblePlayers()){
   const v=coords([p.x,p.jump+(p.downed?.9:2.2),p.z]);if(v[2]<1)continue;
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
