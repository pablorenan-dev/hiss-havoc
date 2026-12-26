'use strict';
// ---- (1.34) O Conde e a Filha, refeitos ----
// 1. Modelos: cabelo de verdade nos dois, e cada fase do Conde muda o corpo (não só a cor do olho):
//    fase 1 nobre (cabelo penteado pra trás com bico na testa e fios grisalhos, gola alta, medalhão),
//    fase 2 fera (juba arrepiada, orelhas pontudas, capa rasgada, braços com garras), fase 3 morcego
//    (orelhonas, focinho, gola de pelo, asas), fase 4 senhor da noite (chifres, rachaduras vermelhas que brilham,
//    névoa rodando). A fase 5 (dragão) continua a mesma. Na troca de fase, fumaça escura gira em volta dele e
//    o corpo treme e incha até mudar.
// 2. Parry na bola de fogo: a bola volta nele, onde ele estiver (até no ar), e dói pouco.
// 3. Duas torrinhas ligadas à torre por pontes, com telhado. De vez em quando o Conde sobe pro meio e carrega
//    um sopro enorme: o chão da torre vai ficando laranja e o fogo cobre tudo; só as torrinhas protegem.
// 4. Morte nova: ele cai de joelhos, tu ergue a Boomstick anciã de verdade, o tiro sai em câmera lenta com a
//    bala de prata voando até a cabeça dele, ele racha em luz e vira cinza, sobrando a capa no chão.
//    Essa cena só pula segurando E por 1,5 s (1.36; antes era Esc). Clique, espaço e Enter não pulam.

// ---------- 1. Modelos ----------
function cntHairStrand(p,s,from,dir,n,r,col,sway){
 for(let k=0;k<n;k++){const t=k/(n-1),sw=Math.sin(clock*2.2+sway+k*.6)*.03*t;
   blob(...p(from[0]+dir[0]*t+sw,from[1]+dir[1]*t,from[2]+dir[2]*t),r*s*(1-t*.55),r*s*(1-t*.4),r*s*(1-t*.55),col,6,3)}
}
function cntDrawCountExtras(e){
 const ph=e.dPhase||1;if(ph>=5)return;
 const {s,p,h,spine,w,headY}=bossParts(e),hurt=e.hurt>0;
 const at=(a,y,z)=>p(a+w,y,z+.36),d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 const hair=ph>=4?'1a0408':ph>=2?'0c0608':'101014',grey='7a7a86';
 if(ph===1){
   // cabelo penteado pra trás: bico na testa, fios grossos indo pra nuca e as têmporas grisalhas
   d(0,headY+.3,.3,.09,.06,.06,hair,6,3);
   for(const side of [-1,1]){
     for(let k=0;k<3;k++)d(side*(.08+k*.11),headY+.32-k*.04,.1-k*.06,.08,.07,.3,k===2?grey:hair,6,3);
     d(side*.36,headY+.06,.08,.05,.14,.1,grey,5,3);                  // costeleta grisalha
   }
   d(0,headY+.02,-.38,.2,.18,.1,hair,6,3);                            // nuca
   // gola alta dura, vermelha por dentro, e o medalhão
   for(const side of [-1,1]){d(side*.3,headY-.22,-.02,.05,.36,.2,'14080c',5,3);d(side*.27,headY-.2,.0,.03,.3,.16,'8a0a14',5,3)}
   const c=spine(.05);blob(c[0]+Math.sin(e.heading??0)*.3*s,c[1]-.25*s,c[2]+Math.cos(e.heading??0)*.3*s,.08*s,.08*s,.03*s,'d8b058',8,3);
   blob(c[0]+Math.sin(e.heading??0)*.33*s,c[1]-.25*s,c[2]+Math.cos(e.heading??0)*.33*s,.04*s,.04*s,.02*s,'c01020',6,2);
 }else{
   // juba arrepiada: mechas pontudas saindo pra cima e pra trás
   const n=ph>=3?11:9;
   for(let k=0;k<n;k++){const u=k/(n-1)-.5,dir=[u*.5,.45+.15*Math.cos(u*3),-.35-Math.abs(u)*.2];
     cntHairStrand(p,s,[u*.6+w,headY+.28,.1+.36],dir,4,.09,k%3===0&&ph>=4?'5a0a14':hair,k)}
   // orelhas pontudas (na fase 3 viram orelhonas de morcego)
   const big=ph>=3?1.9:1;
   for(const side of [-1,1]){
     for(let k=0;k<4;k++)d(side*(.38+k*.07*big),headY+.1+k*.1*big,.2-k*.03,.06*big*(1-k*.18),.08*big*(1-k*.15),.03,hurt?'f0d0d8':ph>=3?'3a2030':'c8bcc4',5,3);
     d(side*(.4+.09*big),headY+.2*big,.24,.03*big,.05*big,.02,'6a1a24',4,2);
   }
   // sobrancelha pesada e presas maiores
   d(0,headY+.16,.4,.3,.05,.06,ph>=3?'1a0a10':'3a2a30',6,3);
   for(const side of [-1,1])d(side*.08,headY-.28,.42,.025,.11,.025,'ffffff',4,2);
   if(ph>=3){d(0,headY-.02,.48,.11,.08,.1,'2a1820',6,3);for(const side of [-1,1])d(side*.04,headY-.02,.56,.025,.025,.02,'0a0408',4,2)} // focinho
   // capa rasgada: tiras soltas na barra
   const b=spine(.55);
   for(let k=0;k<7;k++){const a=(k/6-.5)*2.2+(e.heading??0)+Math.PI,flap=Math.sin(clock*4+k)*.08;
     const x=b[0]+Math.sin(a)*.55*s,z=b[2]+Math.cos(a)*.55*s;
     face([[x-.12*s,b[1]+.3*s,z],[x+.12*s,b[1]+.3*s,z],[x+flap*s,b[1]-(.35+k%3*.15)*s,z+flap*s]],k%2?'14080c':'8a0a14',1)}
   // braços magros com garras saindo do peito
   const chest=spine(.08),hd=e.heading??0,swing=Math.sin(clock*(e.act==='dracBite'?14:3))*.15;
   for(const side of [-1,1]){
     const sh=[chest[0]+side*.42*s*Math.cos(hd),chest[1]-.15*s,chest[2]-side*.42*s*Math.sin(hd)];
     const el=[sh[0]+side*.25*s*Math.cos(hd)+Math.sin(hd)*.2*s,sh[1]-.45*s+swing*s,sh[2]-side*.25*s*Math.sin(hd)+Math.cos(hd)*.2*s];
     const hand=[el[0]+Math.sin(hd)*.35*s,el[1]-.1*s,el[2]+Math.cos(hd)*.35*s];
     const arm=ph>=3?'2a1820':'3a2a34';
     for(let k=0;k<=6;k++){const t=k/6;blob(mix(sh[0],el[0],t),mix(sh[1],el[1],t),mix(sh[2],el[2],t),.12*s,.12*s,.12*s,arm,6,3)}
     for(let k=0;k<=5;k++){const t=k/5;blob(mix(el[0],hand[0],t),mix(el[1],hand[1],t),mix(el[2],hand[2],t),.1*s,.1*s,.1*s,arm,6,3)}
     blob(...hand,.13*s,.09*s,.13*s,arm,6,3);
     for(let k=-1;k<=1;k++)blob(hand[0]+Math.cos(hd)*k*.06*s+Math.sin(hd)*.1*s,hand[1]-.06*s,hand[2]-Math.sin(hd)*k*.06*s+Math.cos(hd)*.1*s,.02*s,.02*s,.09*s,'f0e8d8',4,2);
   }
   if(ph>=3){// gola de pelo
     const n2=spine(.04);for(let k=0;k<10;k++){const a=k*TAU/10;blob(n2[0]+Math.sin(a)*.42*s,n2[1]+.05*s,n2[2]+Math.cos(a)*.42*s,.13*s,.1*s,.13*s,k%2?'2a1a22':'3a2430',5,3)}}
   if(ph>=4){
     // chifres e rachaduras de brasa pelo corpo
     for(const side of [-1,1])for(let k=0;k<4;k++)d(side*(.2+k*.05),headY+.42+k*.13,.12-k*.1,.05-k*.008,.08,.05-k*.008,'d8c8a8',5,3);
     const pulse=Math.sin(clock*7)>0?'ff3040':'c01020';
     for(let k=0;k<9;k++){const q=spine(.05+k*.09);blob(q[0]+Math.sin(k*2.1)*.18*s,q[1]+(.12+Math.cos(k*1.7)*.08)*s,q[2]+Math.cos(k*2.1)*.18*s,.03*s,.09*s,.03*s,pulse,4,2)}
     // névoa vermelha rodando em volta
     for(let k=0;k<8;k++){const a=clock*1.6+k*TAU/8,q=spine(.3);blob(q[0]+Math.sin(a)*1.3*s,q[1]+Math.sin(clock*2+k)*.3*s,q[2]+Math.cos(a)*1.3*s,.16*s,.1*s,.16*s,k%2?'4a0a14':'2a0610',5,2)}
   }
 }
}
function cntDrawMorph(e){
 const t=clock-(e.morphAt??-99);if(t<0||t>2.8)return;
 const q=spine0(e),k=Math.sin(Math.min(1,t/2.4)*Math.PI);
 // fumaça escura subindo em espiral, faíscas vermelhas e um pilar de luz no fim
 for(let i=0;i<16;i++){const a=clock*3+i*TAU/16,r=(2.6-t*.6)*(1+.2*Math.sin(i)),y=q[1]-1+((t*1.3+i/16)%1)*4;
   blob(q[0]+Math.sin(a)*r,y,q[2]+Math.cos(a)*r,.3*k+.05,.24*k+.05,.3*k+.05,i%3?'1a0a10':'3a0a14',5,3)}
 for(let i=0;i<8;i++){const a=-clock*5+i*TAU/8;blob(q[0]+Math.sin(a)*1.1,q[1]+Math.sin(clock*9+i)*.8,q[2]+Math.cos(a)*1.1,.05,.05,.05,'ff3040',4,2)}
 if(t>1.9&&t<2.5){const r=.4+(t-1.9)*2;for(let i=0;i<6;i++)blob(q[0],q[1]-1+i*1.2,q[2],r,.7,r,i%2?'ff8090':'ffd0d8',8,3)}
}
function spine0(e){const {spine}=bossParts(e);return spine(.05)}
function cntDrawDaughterHair(e){
 const {s,p,headY,w}=bossParts(e),at=(a,y,z)=>p(a+w,y,z+.32),d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 const hair='14080c',shine='3a1a24';
 // franja reta na testa, mechas emoldurando o rosto e cabelo bem comprido até as costas, balançando
 for(let k=-3;k<=3;k++)d(k*.075,headY+.24-Math.abs(k)*.015,.33,.05,.08,.04,k%2?hair:shine,5,3);
 for(const side of [-1,1]){
   cntHairStrand(p,s,[side*.33+w,headY+.12,.5],[side*.06,-.75,-.12],5,.07,hair,side);
   for(let k=0;k<3;k++)cntHairStrand(p,s,[side*(.12+k*.1)+w,headY+.18,.0],[side*(.08+k*.05),-1.15-k*.12,-.55-k*.1],6,.1,k===1?shine:hair,side*2+k);
 }
 cntHairStrand(p,s,[w,headY+.2,-.05],[0,-1.3,-.7],6,.12,hair,9);
 // laço de fita vermelha atrás da tiara
 for(const side of [-1,1])d(side*.12,headY+.32,-.28,.1,.07,.04,'a00818',6,3);
 d(0,headY+.32,-.3,.04,.04,.04,'7a0612',5,2);
}
// ---------- 2. Parry de volta no Conde ----------
function cntIsCount(m){return m&&m.campKind==='dracula'&&mobs.includes(m)}
function cntCountHitY(m){const {h}=bossParts(m);return h[1]-.2}
// ---------- 3. Torrinhas e o sopro ----------
const cntTurrets=[{x:14.4,z:-610,r:2.9},{x:-14.4,z:-610,r:2.9}];
function cntOnTurret(x,z,pad=0){return cntTurrets.some(T=>Math.hypot(x-T.x,z-T.z)<T.r-pad)}
function cntOnBridge(x,z,r){return Math.abs(z+610)<1.25-r&&Math.abs(x)>8.4&&Math.abs(x)<12.2}
function cntSafe(x,z){return cntOnTurret(x,z,.2)||(Math.abs(z+610)<1.2&&Math.abs(x)>10.4)}
function scBuildTurrets(){
 // pontes de pedra saindo da torre e as duas torrinhas com telhado em cone
 for(const sgn of [-1,1]){
   const bx=sgn*10.6;
   face([[bx-sgn*2.2,.004,-611.2],[bx+sgn*1.6,.004,-611.2],[bx+sgn*1.6,.004,-608.8],[bx-sgn*2.2,.004,-608.8]].map(v=>sgn<0?[v[0],v[1],v[2]]:v),'3a3440',1);
   box(bx,-3,-610,3.8,3,2.5,'302a36');
   for(const z of [-611.3,-608.7]){box(bx,0,z,3.6,.7,.18,'4a4452');blockers.push(hitbox(bx,z,3.6,.18,.8))}
   const T=cntTurrets[sgn>0?0:1];
   for(let k=0;k<16;k++){const a=k*TAU/16,b=(k+1)*TAU/16;face([[T.x,.003,T.z],[T.x+Math.sin(a)*(T.r+.3),.003,T.z+Math.cos(a)*(T.r+.3)],[T.x+Math.sin(b)*(T.r+.3),.003,T.z+Math.cos(b)*(T.r+.3)]],k%2?'3a3440':'363040',1)}
   for(let k=0;k<16;k++){const a=k*TAU/16,b=(k+1)*TAU/16,p=(ang,rad,y)=>[T.x+Math.sin(ang)*rad,y,T.z+Math.cos(ang)*rad];
     const m=(a+b)/2,toward=Math.abs(Math.atan2(Math.sin(m-(sgn>0?-Math.PI/2:Math.PI/2)),Math.cos(m-(sgn>0?-Math.PI/2:Math.PI/2))))<.45;
     face([p(a,T.r+.3,-30),p(b,T.r+.3,-30),p(b,T.r+.3,toward?0:1),p(a,T.r+.3,toward?0:1)],'363040',1);
     if(!toward)face([p(a,T.r,1),p(b,T.r,1),p(b,T.r+.3,1),p(a,T.r+.3,1)],'504a58',1.1)}
   // quatro colunas e o telhado
   for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;const x=T.x+Math.sin(a)*(T.r-.35),z=T.z+Math.cos(a)*(T.r-.35);box(x,0,z,.35,3.1,.35,'4a4452');blockers.push(hitbox(x,z,.35,.35,3.2))}
   for(let k=0;k<16;k++){const a=k*TAU/16,b=(k+1)*TAU/16;face([[T.x+Math.sin(a)*(T.r+.5),3.1,T.z+Math.cos(a)*(T.r+.5)],[T.x+Math.sin(b)*(T.r+.5),3.1,T.z+Math.cos(b)*(T.r+.5)],[T.x,5.4,T.z]],k%2?'4a2028':'3a1820',1)}
   box(T.x,5.3,T.z,.12,.6,.12,'2a2830');
 }
}
function cntBreathTick(e,dt){
 const B=e.breath;if(!B)return false;
 B.t+=dt;
 // (1.35) A primeira carga é longa e forte (6 s, som e luz crescendo, câmera tremendo); as outras, 2,4 s.
 if(B.C==null){e.breaths=(e.breaths||0)+1;B.C=e.breaths===1?6:2.4}
 const C=B.C;
 const center=[scTower.x,scTower.z];
 if(B.t<C){
   // sobe pro meio e carrega
   e.x=mix(e.x,center[0],dt*2.5);e.z=mix(e.z,center[1]-.5,dt*2.5);e.fly=mix(e.fly||0,3.2,dt*2.5);
   e.heading=turnTo(e.heading??0,Math.atan2(cam.x-e.x,cam.z-e.z),dt*3);
   if(!B.s1&&B.t>.1){B.s1=1;sfxCampAt('dracCharge',e.x,e.z);cntBreathRise(C);if(C>4){sfxCampAt('roar',e.x,e.z)}}
   if(!B.s2&&B.t>C*.5){B.s2=1;sfxCampAt('fireball',e.x,e.z);sfxCampAt('dracCharge',e.x,e.z)}
   if(C>4&&!B.s4&&B.t>C-1.4){B.s4=1;sfxCampAt('roar',e.x,e.z)}
   const u=B.t/C;if(Math.random()<dt*(4+u*14))addPunch(.004+u*u*.02,.002+u*.012,0);
   if(Math.random()<dt*14){const a=Math.random()*TAU,r=3+Math.random()*5;motes.push({x:scTower.x+Math.sin(a)*r,y:.2,z:scTower.z+Math.cos(a)*r,vx:-Math.sin(a)*2,vy:2+Math.random()*2,vz:-Math.cos(a)*2,t:0,life:.8,size:.05,color:'ffb050',grav:-1})}
   return true;
 }
 if(B.t<C+2.2){
   if(!B.s3){B.s3=1;cntBreathBlast(e,C>4)}
   const onMain=Math.hypot(cam.x-scTower.x,cam.z-scTower.z)<scTower.R+.2&&!cntSafe(cam.x,cam.z);
   if(onMain&&mode==='live'){B.hurtT=(B.hurtT||0)-dt;if(B.hurtT<=0){B.hurtT=.55;inv=0;wound('Sopro do Conde',24)}}
   for(const m of [...mobs])if(!m.boss&&Math.hypot(m.x-scTower.x,m.z-scTower.z)<scTower.R&&!cntSafe(m.x,m.z)&&Math.random()<dt*3)damage(m,999,false,false,{x:e.x,z:e.z},null);
   return true;
 }
 e.breath=null;e.cdBreath=24+Math.random()*6;e.act='move';return false;
}
// subida de tom da carga: dois serrotes e um ruído grave, que vão subindo e ficando mais altos até o sopro
function cntBreathRise(C){
 if(muted||!audio)return;
 try{const now=audio.currentTime,out=typeof sfxBus!=='undefined'&&sfxBus?sfxBus:audio.destination,g=audio.createGain(),f=audio.createBiquadFilter();
   f.type='lowpass';f.frequency.setValueAtTime(220,now);f.frequency.exponentialRampToValueAtTime(2400,now+C);
   g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(C>4?.32:.22,now+C);g.gain.setValueAtTime(.0001,now+C+.02);
   for(const [a,b,t] of [[38,150,'sawtooth'],[57,226,'sawtooth'],[29,60,'square']]){const o=audio.createOscillator();o.type=t;o.frequency.setValueAtTime(a,now);o.frequency.exponentialRampToValueAtTime(b,now+C);o.connect(f);o.start(now);o.stop(now+C+.05)}
   const len=Math.ceil(audio.sampleRate*(C+.1)),buf=audio.createBuffer(1,len,audio.sampleRate),d=buf.getChannelData(0);for(let k=0;k<len;k++)d[k]=Math.random()*2-1;
   const n=audio.createBufferSource(),nf=audio.createBiquadFilter();n.buffer=buf;nf.type='bandpass';nf.frequency.setValueAtTime(300,now);nf.frequency.exponentialRampToValueAtTime(3000,now+C);nf.Q.value=.8;n.connect(nf);nf.connect(f);n.start(now);
   f.connect(g);g.connect(out)}catch{}
}
// o sopro batendo na torre: estouro grande, fogo, um baque grave bem forte e a câmera chacoalhando
function cntBreathBlast(e,first){
 sfxCampAt('bigboom',e.x,e.z);sfxNamed('bigboom',1,.7);sfxCampAt('fire',e.x,e.z);sfxNamed('fire',.9,.8);sfxCampAt('boom',scTower.x+4,scTower.z);
 try{if(!muted&&audio){const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(70,now);o.frequency.exponentialRampToValueAtTime(24,now+1.6);
   g.gain.setValueAtTime(first?.9:.7,now);g.gain.exponentialRampToValueAtTime(.0001,now+1.8);o.connect(g);g.connect(typeof sfxBus!=='undefined'&&sfxBus?sfxBus:audio.destination);o.start(now);o.stop(now+1.9)}}catch{}
 addPunch(first?.16:.11,first?.08:.05,.06);
 const el=$('cutFx');if(el){el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}
}
function cntDrawBreath(e){
 const B=e.breath;if(!B)return;
 const {h}=bossParts(e);
 const C=B.C||3.2;
 if(B.t<C){
   const u=B.t/C,r=.2+u*(C>4?1.6:1.1),fl=Math.sin(clock*30)>0;
   blob(h[0],h[1],h[2],r,r,r,fl?'ffd070':'ff7020',10,5);blob(h[0],h[1],h[2],r*.6,r*.6,r*.6,'fff0c0',8,4);
   // o chão da torre vai acendendo de fora pra dentro (as torrinhas ficam escuras)
   const R=scTower.R*Math.min(1,u*1.15);
   for(let k=0;k<24;k++){const a=k*TAU/24,b=(k+1)*TAU/24,c=(k+Math.floor(clock*8))%2?'ff6a20':'c03a10';
     face([[scTower.x+Math.sin(a)*R,.02,scTower.z+Math.cos(a)*R],[scTower.x+Math.sin(b)*R,.02,scTower.z+Math.cos(b)*R],[scTower.x+Math.sin(b)*(R-.5),.02,scTower.z+Math.cos(b)*(R-.5)],[scTower.x+Math.sin(a)*(R-.5),.02,scTower.z+Math.cos(a)*(R-.5)]],c,.7+u*.5)}
 }else{
   // fogo cobrindo a torre toda
   const k=Math.min(1,(B.t-C)/.3)*Math.min(1,(C+2.2-B.t)/.4);
   for(let i=0;i<46;i++){const a=i*2.39,r=Math.sqrt((i+.5)/46)*scTower.R,x=scTower.x+Math.sin(a)*r,z=scTower.z+Math.cos(a)*r;if(cntSafe(x,z))continue;
     const f=(clock*3+i*.37)%1,y=.2+f*2.6;blob(x,y,z,(.8-f*.5)*k,(1-f*.6)*k,(.8-f*.5)*k,f<.3?'fff0a0':f<.6?'ff9a30':'c03010',6,3)}
   for(let i=0;i<5;i++){const t=i/5;blob(mix(h[0],scTower.x,t),mix(h[1],.6,t),mix(h[2],scTower.z,t),.7+t*.6,.7+t*.6,.7+t*.6,i%2?'ffb040':'fff0b0',8,4)}
 }
}
// ---------- 4. Morte nova ----------
let cntGlory=null;
function cntDeath(e){
 const S=scState();
 mobs.push(e);e.hp=1;e.act='dying';e.hurt=0;e.fly=0;e.y=undefined;e.breath=null;e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);
 for(const m of [...mobs])if(!m.boss)mobs.splice(mobs.indexOf(m),1);
 venom=[];bossWaves=[];e.marks=[];
 const ex=e.x,ez=e.z,a=e.heading,{s:sz,h:H}=bossParts(e),hy=H[1];
 // pontos medidos a partir da cabeça dele (o dragão é bem maior que o Conde das primeiras fases)
 const near=(d,y,side=0)=>[H[0]+Math.sin(a)*d+Math.cos(a)*side,y,H[2]+Math.cos(a)*d-Math.sin(a)*side],R=sz/1.55;
 cntGlory={e,stage:'kneel',at:clock,R};camp.gloryEnd={at:0,e};
 const fp=d=>[...near(d*R,hy+.15*R),a+Math.PI,-.03];
 const shots=[
   {from:campLook(...near(7*R,hy+2.5*R,1.5*R),ex,hy*.6,ez),to:campLook(...near(5*R,hy*.8,.8*R),ex,hy*.8,ez),dur:2.6,shake:.035,sfx:()=>{sound(38,2.4,'sawtooth');sfxCampAt('roar',ex,ez);addPunch(.06,.03,0);cntGlory.stage='kneel';cntGlory.at=clock}},
   {from:fp(4.6),to:fp(3.8),dur:2.2,glory:true,sfx:()=>{cntGlory.stage='aim';cntGlory.at=clock;sfxNamed('cloth',.5,.9);setTimeout(()=>sfxNamed('click',.6,.7),1200)}},
   {from:fp(3.8),dur:.35,glory:true,shake:.06,sfx:()=>{cntGlory.stage='fire';cntGlory.at=clock;camp.gloryEnd.shot=clock;sfxCampAt('silverShot',cam.x,cam.z);sfxNamed('bigboom',.5,1.3)}},
   {from:campLook(...near(2.8*R,hy+.4*R,.45*R),H[0],hy,H[2]),to:campLook(...near(2*R,hy+.25*R,.3*R),H[0],hy,H[2]),dur:2.4,sfx:()=>{cntGlory.stage='bullet';cntGlory.at=clock;cntGlory.from=near(3.6*R,hy+.05*R);sound(220,2.2,'sine');sound(110,2.2,'triangle')}},
   {from:campLook(...near(4.2*R,hy+.5*R,.9*R),H[0],hy,H[2]),to:campLook(...near(5*R,hy+1*R,1.3*R),H[0],hy,H[2]),dur:2.6,shake:.04,sfx:()=>{cntGlory.stage='crack';cntGlory.at=clock;sfxNamed('glassbreak',.8,.7);sfxNamed('rockbreak',.7,.8);sound(660,1.6,'sine')}},
   {from:campLook(...near(7*R,hy+1.5*R,5*R),ex,.4,ez),to:campLook(...near(9*R,hy+3.5*R,7*R),ex,.2,ez),dur:3.6,line:'A prata acerta. O Conde vira cinza e o vento leva o resto pra longe da Vila Víbora.',sfx:()=>{cntGlory.stage='ash';cntGlory.at=clock;sfxNamed('ambwoosh',.7,.8);sound(523,1.6,'sine')}},
   {from:campLook(0,3,-606,0,8,-640),dur:3.2,card:{kicker:'EPÍLOGO',title:'A VILA ESTÁ QUIETA',sub:'Pela primeira vez em semanas, ninguém chama no rádio.'}}
 ];
 campPlay(shots,()=>{cntGlory=null;camp.gloryEnd=null;const i=mobs.indexOf(e);if(i>=0)mobs.splice(i,1);S.dracDead=true;campShowStats()});
 if(campCut)campCut.holdSkip=true;
}
// a Boomstick anciã de verdade nas mãos, mirando a cabeça dele; no tiro, coice e clarão
function cntDrawGloryGun(){
 const G=cntGlory;if(!G)return;
 const t=clock-G.at,start=layer.length;
 const saved={weapon,packed,ammo,reloading,reloadTotal};weapon=campSpecialBase.relic;packed=false;ammo=2;reloading=0;reloadTotal=0;
 try{campWithRelicColors(()=>makeWeaponModel(Infinity,0,0,false));campRelicOrnaments(start)}finally{({weapon,packed,ammo,reloading,reloadTotal}=saved)}
 const raise=G.stage==='aim'?easeMotion(clamp(t/1.1,0,1)):1,kick=G.stage==='fire'?Math.max(0,1-t/.35):0;
 xform(start,[.32,-.2,.65],-.5*(1-raise)+.18*kick,.0,0,[-.3,-.18*(1-raise)+.05*kick,.1-.25*kick]);
 if(G.stage==='fire'&&t<.2)for(let k=0;k<4;k++)blob(.02,-.12,1.35+k*.18,.16+k*.06,.16+k*.06,.12,k<2?'fff6d0':'ffb040',6,3);
}
function cntDrawGloryWorld(e){
 const G=cntGlory;if(!G||G.e!==e)return;
 const t=clock-G.at,{h}=bossParts(e);
 if(G.stage==='bullet'){
   // bala de prata voando devagar até a testa dele, com rastro e anéis de ar
   const u=easeMotion(clamp(t/2.2,0,1)),F=G.from||[h[0],h[1],h[2]],sx=F[0],sz=F[2];
   const x=mix(sx,h[0],u),y=mix(F[1],h[1]+.05,u),z=mix(sz,h[2],u),dx=h[0]-sx,dz=h[2]-sz,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L;
   const B=(G.R||1)*1.6;blob(x,y,z,.035*B,.035*B,.035*B,'e8ecf4',8,4);blob(x-ux*.05*B,y,z-uz*.05*B,.04*B,.04*B,.04*B,'b8bcc8',8,4);blob(x-ux*.11*B,y,z-uz*.11*B,.04*B,.04*B,.04*B,'c89a48',8,4);
   for(let k=1;k<8;k++)blob(x-ux*.1*k*2,y,z-uz*.1*k*2,.03*(1-k/9),.03*(1-k/9),.03*(1-k/9),k%2?'fff6d0':'d8e0f0',4,2);
   for(let k=0;k<3;k++){const q=((clock*1.5+k/3)%1),rx=x-ux*q*1.2,rz=z-uz*q*1.2,r=.08+q*.25;for(let i=0;i<8;i++){const b=i*TAU/8;blob(rx-uz*Math.cos(b)*r,y+Math.sin(b)*r,rz+ux*Math.cos(b)*r,.012,.012,.012,'e8f0ff',3,2)}}
 }
 if(G.stage==='crack'||G.stage==='ash'){
   // rachaduras de luz saindo da testa pro corpo todo; depois o corpo some em cinza subindo
   const u=G.stage==='crack'?clamp(t/2.2,0,1):1;
   for(let k=0;k<14;k++){const a=k*TAU/14,len=.3+u*1.6;for(let j=0;j<5;j++){const r=len*j/5;blob(h[0]+Math.sin(a)*r*.5,h[1]+Math.cos(a)*r*.8-j*.05,h[2]+Math.sin(a*1.7)*r*.3,.03,.03,.03,j%2?'fff6d0':'ffe08a',4,2)}}
   if(G.stage==='crack')for(let k=0;k<6;k++){const b=k*TAU/6+clock;blob(h[0]+Math.sin(b)*.2,h[1]+.2+k*.4*u,h[2]+Math.cos(b)*.2,.12,.5,.12,'fff0c0',6,3)}
 }
}
function cntAshTick(e,dt){
 const G=cntGlory;if(!G||G.stage!=='ash')return;
 const {spine}=bossParts(e);
 for(let i=0;i<6;i++){const q=spine(Math.random());motes.push({x:q[0]+(Math.random()-.5),y:q[1],z:q[2]+(Math.random()-.5),vx:1.5+Math.random(),vy:.6+Math.random()*1.4,vz:(Math.random()-.5)*.6,t:0,life:1.4+Math.random(),size:.04+Math.random()*.05,color:i%3?'8a8486':'c8c0b8',grav:-.4})}
}
// ---------- ganchos ----------
function installCount134Hooks(wrapG){
 wrapG('campDrawDracula',orig=>function(e){
   const G=cntGlory;
   if(G&&G.e===e&&G.stage==='ash'){const t=clock-G.at;
     // só a capa vazia no chão e um monte de cinza
     const a=e.heading??0,fl=floorHeight(e.x,e.z);
     face([[e.x-1.1,fl+.03,e.z-.6],[e.x+1.1,fl+.03,e.z-.6],[e.x+1.3,fl+.03,e.z+.9],[e.x-1.3,fl+.03,e.z+.9]].map(([x,y,z])=>[e.x+(x-e.x)*Math.cos(a)+(z-e.z)*Math.sin(a),y,e.z-(x-e.x)*Math.sin(a)+(z-e.z)*Math.cos(a)]),'8a0a14',1);
     blob(e.x,fl+.1,e.z,.6,.14,.5,'6a6466',8,3);
     if(t<1.2){const k=1-t/1.2;const saved=layer.length;orig.apply(this,arguments);for(let i=saved;i<layer.length;i++)layer[i].v=layer[i].v.map(([x,y,z])=>[x,fl+(y-fl)*k,z])}
     cntDrawGloryWorld(e);return}
   const r=orig.apply(this,arguments);
   try{cntDrawCountExtras(e);cntDrawMorph(e);cntDrawBreath(e);cntDrawGloryWorld(e)}catch(err){console.error('conde',err)}
   return r;
 });
 wrapG('campDrawDaughter',orig=>function(e){const r=orig.apply(this,arguments);if(e.act!=='dagMist')try{cntDrawDaughterHair(e)}catch(err){console.error('filha',err)}return r});
 wrapG('campDracTransition',orig=>function(e,to){e.morphAt=clock;e.breath=null;return orig.apply(this,arguments)});
 // sopro: depois da fase 1, a cada 24-30 s
 wrapG('campDracThink',orig=>function(e,dt){
   if(e.act==='dying'){cntAshTick(e,dt);return orig.apply(this,arguments)}
   if(campCut)return orig.apply(this,arguments);
   if(e.breath){campTowerBellsTick(dt);e.hurt=Math.max(0,e.hurt-dt);e.phase+=dt*4;if(cntBreathTick(e,dt))return}
   e.cdBreath??=20;
   if(e.dPhase>=2&&e.act==='move'){e.cdBreath-=dt;if(e.cdBreath<=0&&!e.volley){e.breath={t:0};e.act='dracBreath';e.marks=[];return}}
   return orig.apply(this,arguments);
 });
 // parry: a bola volta nele na altura do corpo
 wrapG('reflectVenom',orig=>function(shot){const r=orig.apply(this,arguments);
   if(cntIsCount(shot.target)){const t=shot.target,{h}=bossParts(t);shot.endY=cntCountHitY(t);shot.arc=.15;shot.duration=clamp(Math.hypot(h[0]-shot.src[0],h[1]-shot.src[1],h[2]-shot.src[2])/20,.2,.65);shot.countHit=true}
   return r});
 wrapG('updateParry',orig=>function(dt){const r=orig.apply(this,arguments);for(const s of venom)if(s.countHit&&cntIsCount(s.target))s.endY=cntCountHitY(s.target);return r});
 wrapG('reflectedBlast',orig=>function(shot){
   if(!shot.countHit)return orig.apply(this,arguments);
   const t=shot.target,y=shot.endY??2;
   fx.push({x:shot.x,y,z:shot.z,t:.5,life:.5,r:2,color:shot.perfect?'ffe27a':'ffb050',plasma:true});
   sfxCampAt('fireball',shot.x,shot.z);sound(200,.25,'sawtooth');
   if(cntIsCount(t)&&t.act!=='dying'&&t.act!=='roar'){t.hp=Math.max(2,t.hp-(shot.perfect?55:35));t.hurt=.25}
 });
 // torrinhas: dá pra andar nelas e nas pontes
 wrapG('scBlocked',orig=>function(x,z,r){
   if(scSpaceOf(z)==='tower'&&(cntOnTurret(x,z,.35+r)||cntOnBridge(x,z,r)))return scHitTower(x,z,r);
   return orig.apply(this,arguments);
 });
 // morte nova
 wrapG('campDraculaDown',orig=>function(e){cntDeath(e)});
 wrapG('campDrawGloryEnd',orig=>function(){if(cntGlory)return cntDrawGloryGun();return orig.apply(this,arguments)});
 // pular essa cena só segurando E (1.36: era Esc; agora toda morte de chefe pula só com E)
 let escAt=0;
 window.addEventListener('keydown',ev=>{if(campCut?.holdSkip){ev.preventDefault();ev.stopImmediatePropagation();if(ev.code==='KeyE'&&!ev.repeat)escAt=performance.now()}},true);
 window.addEventListener('keyup',ev=>{if(ev.code==='KeyE')escAt=0},true);
 window.addEventListener('pointerdown',ev=>{if(campCut?.holdSkip){ev.stopImmediatePropagation();ev.preventDefault()}},true);
 wrapG('campCutTick',orig=>function(){const c=campCut;if(c?.holdSkip&&escAt&&performance.now()-escAt>1500){escAt=0;campCutEnd(true);return}return orig.apply(this,arguments)});
}
// pilares das torrinhas e muretas das pontes continuam sólidos
function scHitTower(x,z,r){return (scBlockers.tower||[]).some(b=>!b.open&&!b.walkable&&Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r)}
