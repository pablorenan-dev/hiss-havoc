'use strict';
// Co-op: boneco em 3ª pessoa dos outros jogadores (corpo, pernas andando, arma apontando pra mira),
// nome e vida em cima da cabeça, e a luz da lanterna de cada um no escuro.
// 1.19.0: boneco mais alto (uns 2 m, olhos na altura da câmera), com mais detalhe, e a arma de verdade na mão:
// o mesmo modelo da primeira pessoa (o da caixa surpresa usa o mesmo truque), reduzido e preso na mão direita.
// Faca e chute dos amigos aparecem: o braço desce com a lâmina, a perna sobe no chute.
const COOP_GUN_SCALE=1.05;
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
 const out={faces,tip:(hi[2]-grip[2])*k,fore:Math.min((hi[2]-grip[2])*k*.55,.62),ok:faces.length>0};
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
 // 1.23.0: visual escolhido na sala (chapéu, camisa, cores da calça e da pele), ver coop-look.js.
 const col=p.color,L=coopLookOf(p),shirtCol=L.shirtColor||col,jacket=coopShade(shirtCol,.62),dark=coopShade(shirtCol,.4),light=coopShade(shirtCol,.85),skin=L.skin,skinDark=coopShade(L.skin,.8),pants=L.pants,pantsDark=coopShade(L.pants,.8),boots='1b1820',strap='3a2f2a';
 const down=p.dead||p.downed,lying=down?-Math.PI/2:0,slide=down?0:clamp(p.sb||0,0,1),crouch=(p.crouch||slide>.3)&&!down?1:0;
 const limb=coopFrame(p,lying);
 const knifeT=down?-1:coopPhase(p.kn||0,knifeDuration),kickT=down?-1:coopPhase(p.bt||0,bootDuration);
 // Bebendo: sobe a garrafa até a boca (0–.5 s), vira e bebe (até 1,6 s) e baixa. A arma fica abaixada.
 const brew=!down&&p.dk>=0?brews[p.dk]:null,dt=brew?p.dt||0:0;
 const lift=brew?easeMotion(dt/.5)*(1-easeMotion((dt-1.6)/.4)):0,gulp=brew?easeMotion((dt-.45)/.25)*(1-easeMotion((dt-1.5)/.25)):0;
 const swing=Math.sin(p.walk)*.62*Math.min(1,(p.speed||0)/2.5)*(down?.25:1);
 // 1.22.0: pulo (no ar encolhe os joelhos subindo e estica caindo; na queda amortece) e recuo do tiro.
 const air=!down&&!crouch?clamp((p.air||0)/.35,0,1):0,rising=(p.vy||0)>.5?1:.55,tuck=air*rising;
 const landK=!down&&p.land>0?Math.sin(Math.PI*(1-p.land/.22)):0;
 const rc=down?0:clamp(p.recoil||0,0,1),rcStr=clamp((recoilByWeapon[p.weapon]||.06)/.14,.4,1.6);
 const hip=heroPose(p,'hip',(crouch?.62:1.02)-landK*.14),legLen=crouch?.6:1.02,kick=kickT>=0?1.55*Math.sin(Math.PI*Math.min(1,kickT*1.25)):0,lean=kick*.12+slide*.45+rc*.06*rcStr;
 // Pernas: coxa, joelheira e bota (a canela gira no joelho). No chute a perna direita sobe esticada.
 const thighLen=legLen*.5;
 for(const side of [-1,1]){
   const angle=side*swing*(kick&&side>0?0:1)*(1-air*.7)+(crouch?.9:0)+(side>0?kick:-kick*.15)+tuck*(side>0?1:.6)+air*(1-rising)*(side>0?.25:-.15)+landK*.35;
   const knee=-(tuck*(side>0?1.7:1.3)+landK*.75);
   const sk=side>0?'r':'l',A=heroPose(p,'leg'+sk,angle),K=heroPose(p,'knee'+sk,knee);
   const tr=limb(side*.13,hip,0,A);
   heroPart(tr,'limbY',0,-legLen*.27,0,.2,legLen*.54,.22,[pants]);
   const shin=limb(side*.13,hip-thighLen*Math.cos(A),thighLen*Math.sin(A),A+K);
   heroPart(shin,'limbY',0,-legLen*.22,0,.18,legLen*.44,.2,[pantsDark]);
   heroPart(shin,'rbox',0,0,.1,.15,.12,.05,['4a4652']);
   heroPart(shin,'boot',0,-thighLen+.06,.07,.2,.13,.34,[boots,'0f0d12']);
 }
 // Tronco: jaqueta, zíper, cinto com bolsas, ombreiras, mochila.
 const bend=heroPose(p,'bend',(crouch?.25:0)-lean+air*.08);
 const body=limb(0,hip,0,bend);
 coopDrawShirt(body,L,col,jacket,dark,light,strap);
 // Cabeça: pescoço, rosto, olhos, boné com aba.
 const head=limb(0,hip+.72,0,heroPose(p,'head',bend*.8+(brew?-.05+gulp*.5:clamp(p.pitch,-.6,.6)*.35)),heroPose(p,'headTurn',0));
 heroPart(head,'limbY',0,.03,0,.13,.09,.13,[skinDark]);
 heroPart(head,'head',0,.19,0,.28,.29,.28,[skin,skinDark]);
 coopPart(head,0,.095,.14,.1,.022,.012,coopShade(L.skin,.55));
 for(const side of [-1,1])coopPart(head,side*.065,.21,.141,.045,.04,.01,'1a1622',1);
 coopDrawHat(head,L,col);
 // Braços seguem a mira. Na facada o braço direito sobe e desce com a lâmina, e a arma some.
 const aim=(p.dead?0:clamp(p.pitch,-1.1,1.1))+rc*.32*rcStr,sh=hip+.62,pull=rc*.08*rcStr;
 const g=p.weapon!==undefined?coopGunGeom(p.weapon,!!p.packed):null,knifing=knifeT>=0;
 const reach=g&&g.ok?g.fore:.3;
 const stab=knifing?(knifeT<.3?1.5*knifeT/.3:1.5-2.2*easeMotion((knifeT-.3)/.4)):0;
 for(const side of [-1,1]){
   const right=side>0,arm=brew?(right?mix(aim*.3-1.1,.38+gulp*.3,lift):-1.15):knifing&&right?aim+stab:aim;
   // As duas mãos vão pra arma: a direita na empunhadura, a esquerda na frente (mais longe nas armas compridas).
   const k=(knifing||brew)&&!right?.15:1,extra=right?0:reach*k,length=.5+extra;
   const turn=brew?(right?-.75*lift:.05):knifing&&right?0:(right?-1:1)*Math.asin(clamp((.31-.1)/length,0,.9))*(right||!knifing?1:.3);
   const ak=right?'r':'l',free=p.pose&&p.pose['arm'+ak]!==undefined,ex=free?0:extra;
   const tr=limb(side*.31,sh-lean*.3,brew||knifing||free?0:-pull,heroPose(p,'arm'+ak,arm-(right?0:.06)),heroPose(p,'turn'+ak,turn));
   coopDrawSleeve(tr,L,ex,jacket,skin,col);
   heroPart(tr,'hand',0,-.04,.49+ex,.1,.11,.11,[skin],1,!right);
   if(p.pose)heroDrawHold(tr,p.pose['hold'+ak],.49+ex,p,right);
 }
 if(p.pose&&p.pose.free)return;
 if(brew){
   // Garrafa na mão direita, com a cor, o rótulo e a tampa da bebida; vira de boca pra baixo no gole.
   const tr=limb(.31,sh-lean*.3,0,mix(aim*.3-1.1,.38+gulp*.3,lift),-.75*lift);
   const bt=(x,y,z)=>{const a=-1.4*lift-gulp*.6,c=Math.cos(a),sn=Math.sin(a),yy=y*c-z*sn,zz=z*c+y*sn;return tr(x,yy,zz+.46)};
   coopPart(bt,0,0,0,.09,.2,.09,brew.color);
   coopPart(bt,0,.01,0,.095,.08,.095,brew.label);
   coopPart(bt,0,.13,0,.05,.07,.05,brew.deep);
   coopPart(bt,0,.18,0,.06,.03,.06,brew.cap);
   if(p.packed!==undefined&&g&&g.ok){const low=limb(.1,hip+.15,0,-1.2);coopDrawGun((x,y,z)=>low(x,y,z+.2),g)}
   return;
 }
 if(knifing){
   const tr=limb(.31,sh-lean*.3,0,aim+stab);
   coopPart(tr,0,-.04,.56,.05,.06,.08,'2a2530');
   coopPart(tr,0,-.04,.6,.09,.03,.02,'8a8f96');
   coopPart(tr,0,-.04,.75,.02,.05,.28,'d8dde3',1.1);
   coopPart(tr,0,-.02,.86,.015,.025,.08,'eef2f6',1.15);
   return;
 }
 const gun=limb(.1,sh-.06-lean*.3,-pull,aim);
 if(g&&g.ok)coopDrawGun((x,y,z)=>gun(x,y,z+.44),g);
 else coopPart(gun,0,0,.7,.08,.1,.4,'2a2a30');
 // Cápsula saindo pela direita a cada tiro (menos raygun, besta, lança-chamas e Ceifadora).
 if(p.casings>0){
   if(![5,9,10,11].includes(p.weapon)){const at=gun(.06,.06,.44+.12),r=gun(1,0,.44),o=gun(0,0,.44),sx=r[0]-o[0],sz=r[2]-o[2];
     coopCasings.push({x:at[0],y:at[1],z:at[2],vx:sx*2.2+(Math.random()-.5),vy:2.2+Math.random(),vz:sz*2.2+(Math.random()-.5),t:0,shell:p.weapon===2||p.weapon===7});
     if(coopCasings.length>60)coopCasings.shift()}
   p.casings=0;
 }
 if(p.flash>0){
   const k=p.flash/.09,tip=gun(0,.02,.44+(g&&g.ok?g.tip:.4)+.06),far=gun(0,.02,.44+(g&&g.ok?g.tip:.4)+.22),col=p.weapon===5?'9dffb8':p.weapon===10?'ff9a3c':'ffd27a';
   blob(tip[0],tip[1],tip[2],.15*k+.05,.15*k+.05,.15*k+.05,col,6,3);
   blob(far[0],far[1],far[2],.08*k,.08*k,.08*k,'fff4cf',6,3);
 }
}
function coopShade(hex,k){const n=parseInt(hex,16),f=v=>Math.round(clamp(v*k,0,255)).toString(16).padStart(2,'0');return f(n>>16&255)+f(n>>8&255)+f(n&255)}
function coopVisiblePlayers(){return coop.players.filter(p=>p.slot!==coop.slot&&p.seen&&!p.dead&&!(coopDead&&p.slot===coopSpectate))}
function coopDrawAvatars(){
 for(const p of coopVisiblePlayers()){if(coords([p.x,p.jump+1,p.z])[2]<-2)continue;coopDrawAvatar(p)}
 for(const c of coopCasings)blob(c.x,c.y,c.z,c.shell?.035:.022,c.shell?.035:.022,c.shell?.06:.04,c.shell?'c8323a':'d9b25a',5,2);
}
// Cápsulas dos tiros dos amigos: caem, quicam no chão e somem.
let coopCasings=[];
function coopUpdateCasings(dt){
 for(const c of coopCasings){
   c.t+=dt;c.vy-=12*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;
   const floor=floorHeight(c.x,c.z)+.02;
   if(c.y<floor){c.y=floor;c.vy=Math.abs(c.vy)>1?-c.vy*.35:0;c.vx*=.5;c.vz*=.5}
 }
 coopCasings=coopCasings.filter(c=>c.t<1.4);
}
// Nome e vida em cima da cabeça. Some atrás de paredes.
function coopDrawNames(){
 for(const p of coopVisiblePlayers()){
   const tall=/^wizard/.test(coopLookOf(p).hat)?.55:0,v=coords([p.x,p.jump+(p.downed?.9:2.42+tall),p.z]);if(v[2]<1)continue;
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

// Vento no boneco: amigo muito rápido, dando dash ou slide ganha riscos de ar passando por ele,
// do mesmo jeito que o vento na borda da tela de quem está correndo.
function coopDrawWind(){
 const hold=matchMedia('(prefers-reduced-motion: reduce)').matches;
 ctx.lineWidth=Math.max(1,height/300);
 for(const p of coopVisiblePlayers()){
   const wind=clamp(p.ws||0,0,1);
   if(wind<.04||p.dead||p.downed)continue;
   let dx=p.dirX||Math.sin(p.yaw),dz=p.dirZ||Math.cos(p.yaw);const m=Math.hypot(dx,dz)||1;dx/=m;dz/=m;
   const sx=dz,sz=-dx;
   for(let i=0;i<12;i++){
     const pulse=hold?.5:(clock*2.6+i*.618)%1,side=((i*.37)%1-.5)*1.3,up=.25+((i*.53)%1)*1.6;
     const back=-.4+pulse*1.6,len=.5+wind*.9;
     const a=[p.x+sx*side-dx*back,p.jump+up,p.z+sz*side-dz*back],b=[a[0]-dx*len,a[1],a[2]-dz*len];
     const va=coords(a),vb=coords(b);if(va[2]<.3||vb[2]<.3)continue;
     const [x0,y0,z0]=screen(va),[x1,y1]=screen(vb);
     if(x0<0||x0>=width||y0<0||y0>=height)continue;
     if(depth[(y0|0)*width+(x0|0)]>z0+.02)continue;
     const alpha=wind*(hold?.3:.15+.4*Math.sin(pulse*Math.PI));
     ctx.strokeStyle='rgba(222,243,255,'+alpha.toFixed(3)+')';
     ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
   }
 }
}

// ---------- 1.23.0: roupas e chapéus do boneco (escolhidos na sala, ver coop-look.js) ----------
const COOP_WHITE='f2f0ea';
// Número de 7 segmentos feito de caixinhas (costas da camisa colorada). (cx,cy) é o centro do dígito, z o plano.
function coopDigit(tr,n,cx,cy,z,col,dir){
 const segs=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abfgcd'][n],w=.07,h=.065,t=.016;
 const at={a:[0,h,w,t],b:[w/2,h/2,t,h],c:[w/2,-h/2,t,h],d:[0,-h,w,t],e:[-w/2,-h/2,t,h],f:[-w/2,h/2,t,h],g:[0,0,w,t]};
 for(const k of segs){const [x,y,sw,sh]=at[k];coopPart(tr,cx+x*dir,cy+y,z,sw,sh,.008,col,1.05)}
}
function coopDrawShirt(body,L,col,jacket,dark,light,strap){
 const belt=()=>{
   coopPart(body,0,.05,0,.54,.09,.31,'2b2730');
   coopPart(body,0,.05,.16,.1,.07,.02,'c9a35a');
   for(const side of [-1,1])coopPart(body,side*.19,.04,.14,.1,.13,.07,strap);
 };
 if(L.shirt==='jacket'){
   // A jaqueta de sempre, com mochila e ombreiras.
   heroPart(body,'torso',0,.36,0,.52,.72,.29,[jacket]);
   coopPart(body,0,.36,.15,.04,.66,.01,dark);
   coopPart(body,-.15,.44,.15,.12,.1,.02,light);
   belt();
   coopPart(body,0,.64,-.01,.56,.1,.31,L.shirtColor?light:col);
   for(const side of [-1,1])coopPart(body,side*.29,.66,0,.13,.08,.3,light);
   coopPart(body,0,.38,-.21,.4,.5,.14,dark);
   coopPart(body,0,.62,-.21,.36,.08,.15,coopShade(col,.3));
   for(const side of [-1,1])coopPart(body,side*.14,.4,0,.05,.7,.3,strap);
   return;
 }
 const base=L.shirt==='inter'?'cf1420':L.shirt==='metal'?'17151b':coopShade(L.shirtColor||col,.85);
 heroPart(body,'torso',0,.38,0,.5,.68,.28,[base]);
 if(L.shirt==='inter'){
   // Camisa colorada: gola e punhos brancos, friso branco dos lados e o 10 nas costas. Sem escudo nem marca.
   coopPart(body,0,.715,0,.3,.035,.29,COOP_WHITE);
   for(const side of [-1,1]){coopPart(body,side*.055,.665,.142,.11,.03,.01,COOP_WHITE);coopPart(body,side*.251,.4,0,.01,.6,.1,COOP_WHITE)}
   coopPart(body,0,.18,.142,.5,.025,.01,'a80f19');
   coopDigit(body,1,-.06,.42,-.143,COOP_WHITE,1);coopDigit(body,0,.06,.42,-.143,COOP_WHITE,1);
   coopPart(body,.14,.56,.142,.07,.07,.01,COOP_WHITE);coopPart(body,.14,.56,.148,.045,.045,.006,'cf1420');
 }else if(L.shirt==='metal'){
   // Camiseta de banda (inventada): letreiro pontudo vermelho, caveira com chifres, chamas embaixo; turnê nas costas.
   const F=.142,red='c4161c',bone='e6e1d3';
   coopPart(body,0,.72,0,.28,.03,.29,'2a262e');
   [.05,.09,.035,.11,.04,.1,.035,.09,.05].forEach((h,i)=>coopPart(body,-.16+i*.04,.6,F,.034,h,.01,red,1.1));
   coopPart(body,0,.42,F,.19,.13,.01,bone,1.05);
   coopPart(body,0,.33,F,.13,.06,.01,bone,1.05);
   for(const side of [-1,1]){coopPart(body,side*.048,.425,F+.004,.05,.045,.008,'0d0b10');coopPart(body,side*.11,.5,F,.03,.06,.01,bone);coopPart(body,side*.125,.54,F,.02,.04,.01,bone)}
   coopPart(body,0,.38,F+.004,.025,.03,.008,'0d0b10');
   for(let i=-2;i<=2;i++)coopPart(body,i*.025,.325,F+.004,.008,.04,.008,'0d0b10');
   [.06,.1,.05,.12,.07,.11,.05].forEach((h,i)=>{coopPart(body,-.15+i*.05,.13+h/2,F,.04,h,.01,'ff7a1a',1.1);coopPart(body,-.15+i*.05,.12+h/4,F+.003,.022,h/2,.008,'ffd34a',1.15)});
   coopPart(body,0,.62,-F,.3,.06,.01,red,1.05);
   [.26,.2,.24,.18,.22].forEach((w,i)=>coopPart(body,0,.5-i*.075,-F,w,.028,.01,'8d8796'));
 }else{
   coopPart(body,0,.715,0,.28,.035,.29,coopShade(L.shirtColor||col,.6));
 }
 belt();
}
// Manga: jaqueta comprida; camisetas com manga curta, braço de fora e (na de banda) munhequeira com tachas.
function coopDrawSleeve(tr,L,extra,jacket,skin,player){
 if(L.shirt==='jacket'){
   heroPart(tr,'limbZ',0,-.02,.12,.14,.14,.26,[jacket]);
   heroPart(tr,'limbZ',0,-.02,.3+extra*.5,.115,.115,.16+extra,[jacket]);
   coopPart(tr,0,-.02,.42+extra,.105,.105,.08,'2a2530');
   return;
 }
 const col=L.shirt==='inter'?'cf1420':L.shirt==='metal'?'17151b':coopShade(L.shirtColor||player,.85);
 heroPart(tr,'limbZ',0,-.02,.1,.14,.14,.22,[col]);
 if(L.shirt==='inter')coopPart(tr,0,-.02,.215,.14,.14,.03,COOP_WHITE);
 heroPart(tr,'limbZ',0,-.02,.3+extra*.5,.1,.1,.2+extra,[skin]);
 if(L.shirt==='metal'){coopPart(tr,0,-.02,.4+extra,.105,.105,.07,'0d0b10');for(const x of [-.03,.03])coopPart(tr,x,.035,.4+extra,.02,.012,.02,'b9b4c2',1.2)}
}
// Chapéus. A cabeça vai de y≈.05 a .335 (frente em +z).
function coopDrawHat(head,L,col){
 const hair='3a2a22',hc=L.hatColor||col;
 coopPart(head,0,.27,-.13,.29,.1,.06,hair);
 if(L.hat==='cap'){coopPart(head,0,.33,-.01,.31,.09,.31,hc);coopPart(head,0,.3,.17,.31,.03,.11,coopShade(hc,.55));return}
 if(L.hat==='none'){coopPart(head,0,.345,-.01,.29,.035,.29,hair);for(const s of [-1,1])coopPart(head,s*.142,.27,-.02,.01,.1,.22,hair);return}
 if(L.hat==='beanie'){
   coopPart(head,0,.37,-.01,.3,.1,.3,hc);
   coopPart(head,0,.31,-.01,.32,.055,.32,coopShade(hc,.72));
   const top=head(0,.45,-.01);blob(top[0],top[1],top[2],.055,.05,.055,coopShade(hc,1.25),6,3);
   return;
 }
 // Chapéu de mago: aba larga, faixa, cone que entorta pra trás e estrelinhas.
 const red=L.hat==='wizardRed',cone=red?'b81d24':(L.hatColor||'3b3a9e'),band=red?COOP_WHITE:'d9a521',star=red?'ffd84a':'fff0a0';
 coopPart(head,0,.335,-.01,.62,.025,.62,coopShade(cone,.82));
 const ring=(y,z,h)=>[[-h,y,z-h],[h,y,z-h],[h,y,z+h],[-h,y,z+h]].map(([x,yy,zz])=>head(x,yy,zz));
 const a=ring(.35,-.01,.165),b=ring(.66,-.06,.085),tip=head(0,.96,-.24),shade=[.8,.92,1.05,.86];
 for(let i=0;i<4;i++){const j=(i+1)%4;face([a[i],a[j],b[j],b[i]],cone,shade[i]);face([b[i],b[j],tip],cone,shade[i]*.95)}
 coopPart(head,0,.385,-.01,.345,.05,.345,band);
 // Estrelas na frente e nos lados do cone, um pouco pra fora da superfície.
 const S=(t,u,side)=>{const y=.35+.31*t,z=-.01-.05*t,h=.165-.08*t+.012;const p=side===0?[u*h*.8,y,z+h]:[side*h,y,z+u*h*.8];return head(...p)};
 for(const [t,u,side] of [[.35,.45,0],[.7,-.35,0],[.15,-.6,0],[.5,.2,1],[.3,-.3,-1],[.75,.4,-1]]){const p=S(t,u,side);blob(p[0],p[1],p[2],.022,.022,.022,star,5,2)}
}
