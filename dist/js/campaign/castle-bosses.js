'use strict';
// Campanha solo (teste), 1.27: os chefes do castelo, as duas armas especiais e o fim da campanha.
//  - A Filha do Drácula (andar de cima): rápida, joga adagas de sangue em leque, arranca em linha reta,
//    vira névoa e aparece atrás de ti. Ao cair, larga a RPG e o diário.
//  - O Drácula (torre), em cinco fases: 1 normal; 2 muta e fica mais forte (onda de sangue); 3 voos curtos
//    com mergulho; 4 voando o tempo todo (chuva de sangue, rajada de fogo, rasante); 5 tudo junto, na forma
//    de dragão musculoso com veias. Só a Boomstick anciã (bala de prata, achada na torre) mata ele:
//    com outra arma ele para com um fio de vida.
//  - RPG e Boomstick anciã são marcas por espaço do inventário em cima de armas que já existem
//    (a Besta e a Boomstick), então o resto do jogo (caixa, PaP, recarga) não muda.
//  - Fim: glory kill animado com a Boomstick anciã, tela de estatísticas e o convite pro Solo.

const dagSpot=[0,-554],dracSpot=[0,-614],dracPhases=[.8,.6,.4,.2];
let campRockets=[];

// ---- Armas especiais ----
const campSpecialBase={rpg:9,relic:2},campSpecialName={rpg:'RPG',relic:'Boomstick anciã'};
function campSpecialNow(){
 const k=camp.specials?.[active];if(!k)return null;
 if(weapon!==campSpecialBase[k]&&!weaponSwap){delete camp.specials[active];return null}
 return k;
}
function campGiveSpecial(kind){
 camp.specials??={};
 const base=campSpecialBase[kind],cap=kind==='rpg'?1:2,res=kind==='rpg'?4:28; // (1.29) RPG: 4 de reserva (eram 8), cada foguete dói mais
 const empty=Array.from({length:slotLimit()},(_,i)=>i).find(i=>i!==active&&!slots[i]);
 const slot=empty??active,dropped=empty===undefined?guns[weapon].name:null;
 if(slot===active){stopReloadSound();weapon=base;ammo=cap;reserve=res;packed=false;reloading=reloadTotal=0;weaponSwap={index:slot,elapsed:.14,swapped:true}}
 else{slots[slot]={weapon:base,ammo:cap,reserve:res,packed:false};equipSlot(slot)}
 camp.specials[slot]=kind;
 tell(campSpecialName[kind].toUpperCase()+(dropped?' · tu largou a '+dropped:''),2.6);
 sound(330,.2,'triangle');sound(660,.3,'triangle');sound(990,.4,'sine');
 hud();
}
function campFireRocket(press){
 if(mode!=='live'||cool>0||weaponSwap||drink)return;
 if(reloading){if(press&&ammo<=0)playDryFire();return}
 if(ammo<=0){if(press)playDryFire();reload();return}
 ammo--;cool=1.1;kick=1;
 const p=cam.pitch,dir=[Math.sin(cam.yaw)*Math.cos(p),Math.sin(p),Math.cos(cam.yaw)*Math.cos(p)];
 const right=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)];
 campRockets.push({x:cam.x+dir[0]*.7+right[0]*.2,y:cam.y-.12+dir[1]*.7,z:cam.z+dir[2]*.7+right[2]*.2,dir,t:0,packed});
 sfxCampAt('rocket',cam.x,cam.z);addPunch(.05,0,-.08);
 if(!ammo)reload();hud();
}
// (1.29) Recompensa a mira: acerto direto dói 1,7x e a explosão cai rápido com a distância (passar perto faz pouco).
// Com Pack-a-Punch: explosão maior, ciano e rosa, e 1,5x de dano.
function campRocketBlast(x,y,z,direct=null,pap=false){
 const R=pap?5.4:4.6;killStyle='blast';
 for(const e of [...mobs]){
   const b=campMobBounds(e),dy=y<b.base?b.base-y:y>b.top?y-b.top:0,d=Math.max(0,Math.hypot(e.x-x,e.z-z,dy)-b.r*.6);
   if(d>R||spawnProgress(e)<1)continue;
   const k=e===direct?1:1-clamp(d/R,0,.85);
   // (1.36) RPG dava dano demais nos chefes (pedido do Lobo): direto num chefe 204 → 112 (PaP 306 → 168)
   damage(e,(e.boss?80:80)*k*(e===direct?(e.boss?1.4:1.7):1)*(pap?1.5:1)*(1+Math.max(0,round-14)*.04),false,true,{x,z},null);
 }
 killStyle=null;
 for(let i=0;i<6;i++)fx.push({x:x+Math.sin(i*1.1)*.8,y:y+.4+i*.2,z:z+Math.cos(i*1.1)*.8,t:.5+i*.06,life:.5+i*.06,r:1.6,color:pap?(i%2?'7ff6ff':'ff40c8'):(i%2?'ffb040':'ff5020'),plasma:true});
 fx.push({x,y:floorHeight(x,z)+.1,z,t:.7,life:.7,r:R,color:pap?'40e0ff':'ff7030',ring:true});
 sfxCampAt('rocketBoom',x,z);
 if(Math.hypot(cam.x-x,cam.z-z)<9)addPunch(.05,.03,-.04);
}
// Volume de cada bicho pro foguete: o Conde voando sobe junto (e.fly) e fica bem maior nas últimas fases.
// Antes a conta usava só o chão, e o foguete passava por baixo dele no ar sem acertar.
function campMobBounds(e){
 const base=(e.y??floorHeight(e.x,e.z))+(e.fly||0);
 if(e.campKind==='dracula'){const s=(e.dPhase||1)>=5?2.3:(e.dPhase||1)>=2?1.85:1.55;return {base:base-.2,top:base+2.2*s,r:.9*s+.5,mid:base+1.1*s}}
 if(e.boss)return {base:base-.3,top:base+3.5,r:1.6,mid:base+1.2};
 return {base:base-.3,top:base+1.7,r:.8,mid:base+.4};
}
function campRocketsUpdate(dt){
 for(const r of campRockets){
   r.t+=dt;const step=26*dt;
   r.x+=r.dir[0]*step;r.y+=r.dir[1]*step-dt*dt*2;r.z+=r.dir[2]*step;
   let hit=r.t>3||blocked(r.x,r.z,.1)||r.y<floorHeight(r.x,r.z)+.05;
   if(!hit)for(const e of mobs){if(spawnProgress(e)<1)continue;const b=campMobBounds(e);if(Math.hypot(e.x-r.x,e.z-r.z)<b.r&&r.y<b.top&&r.y>b.base){hit=true;r.direct=e;break}}
   if(hit){r.dead=true;campRocketBlast(r.x,r.y,r.z,r.direct,r.packed)}
 }
 campRockets=campRockets.filter(r=>!r.dead);
}
function campDrawRockets(){
 for(const r of campRockets){
   const [dx,dy,dz]=r.dir;box(r.x,r.y-.05,r.z,.12,.1,.12,r.packed?'2fb8c8':'4a5a3a');blob(r.x+dx*.12,r.y,r.z+dz*.12,.06,.06,.06,r.packed?'7ff6ff':'8a9a6a',5,3);
   for(let k=1;k<5;k++)blob(r.x-dx*k*.22,r.y-dy*k*.22,r.z-dz*k*.22,.09-k*.015,.09-k*.015,.09-k*.015,r.packed?(k<2?'b0fbff':'ff40c8'):(k<2?'ffd070':'ff7030'),4,2);
 }
}
// RPG na primeira pessoa, refeito do zero no jeito de um RPG-7: tubo de aço, guarda de madeira no meio,
// cone de escape atrás, punho de pistola com guarda-mato, empunhadura da frente, luneta do lado esquerdo,
// alça de lona pendurada por baixo e a ogiva verde encaixada na boca quando está carregado.
function rpgDisc(x,y,z,d,col,sides=10){face(Array.from({length:sides},(_,i)=>{const a=TAU*(i+.5)/sides;return [x+Math.cos(a)*d/2,y+Math.sin(a)*d/2,z]}),col,1)}
// Peça de perfil (no plano y-z) com espessura em x: lados e contorno, pra punhos inclinados e guarda-mato.
function rpgSlab(x,w,pts,col){
 const L=pts.map(([y,z])=>[x-w/2,y,z]),R=pts.map(([y,z])=>[x+w/2,y,z]);
 face(L,col,.8);face(R.slice().reverse(),col,1);
 for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length;face([L[i],L[j],R[j],R[i]],col,.9)}
}
function campDrawRpgModel(age){
 const k=.6,x=.31,y=-.12,loaded=ammo>0&&!(reloading>0&&reloadTotal&&1-reloading/reloadTotal<.7);
 // (1.29) com Pack-a-Punch: aço roxo escuro, madeira azul-petróleo e ogiva ciano com faixas rosa
 const steel=packed?'3a2a5a':'3c4436',dark=packed?'1e1630':'22261e',wood=packed?'2a6a7a':'7a4a28',woodD=packed?'1a4a5a':'5a3418';
 // Cone de escape atrás (abre pra trás) e o anel que segura ele.
 tube(x,y,.12,.27,.2*k,.13*k,dark,12);tube(x,y,.27,.31,.15*k,.15*k,'2e3428',12);rpgDisc(x,y,.12,.17*k,'0a0a08',12);
 // Tubo principal e o anel da boca.
 tube(x,y,.31,.98,.13*k,.13*k,steel,12);tube(x,y,.96,1.01,.155*k,.155*k,'2e3428',12);
 // Guarda de madeira no meio, com as cintas de metal.
 tube(x,y,.46,.72,.17*k,.17*k,wood,12);for(const z of [.46,.59,.72])tube(x,y,z-.012,z+.012,.18*k,.18*k,woodD,12);
 // Mira de ferro: alça de mira atrás e massa de mira na frente.
 rpgSlab(x,.012*k,[[y+.06*k,.44],[y+.12*k,.44],[y+.12*k,.47],[y+.06*k,.47]],dark);box(x,y+.11*k,.455,.05*k,.012*k,.02,dark);
 rpgSlab(x,.012*k,[[y+.06*k,.92],[y+.11*k,.925],[y+.11*k,.94],[y+.06*k,.945]],dark);
 // Luneta do lado esquerdo: suporte, caixa, ocular de borracha virada pra trás e lente na frente.
 box(x-.07*k,y+.005*k,.62,.05*k,.03*k,.06,dark);box(x-.105*k,y+.035*k,.64,.045*k,.07*k,.15,'2a2a26');
 tube(x-.105*k,y+.06*k,.53,.565,.045*k,.04*k,'121210',10);tube(x-.105*k,y+.06*k,.565,.57,.03*k,.03*k,'5a7a9a',8);tube(x-.105*k,y+.055*k,.715,.73,.03*k,.03*k,'3a5a7a',8);
 // Punho de pistola inclinado pra trás, guarda-mato e gatilho.
 rpgSlab(x,.045*k,[[y-.065*k,.5],[y-.065*k,.56],[y-.22*k,.535],[y-.225*k,.47],[y-.2*k,.465]],'262622');
 rpgSlab(x,.014*k,[[y-.065*k,.565],[y-.065*k,.64],[y-.13*k,.64],[y-.13*k,.565],[y-.12*k,.565],[y-.12*k,.628],[y-.077*k,.628],[y-.077*k,.565]],dark);
 rpgSlab(x,.012*k,[[y-.068*k,.585],[y-.068*k,.6],[y-.11*k,.594],[y-.11*k,.582]],'8a8a80');
 // Empunhadura da frente, embaixo do tubo.
 rpgSlab(x,.04*k,[[y-.065*k,.8],[y-.065*k,.85],[y-.19*k,.84],[y-.19*k,.805]],'262622');
 // Alça de lona: argolas embaixo, atrás e na frente, e a tira caída entre elas.
 box(x,y-.075*k,.36,.03*k,.02*k,.02,'8a8a80');box(x,y-.075*k,.92,.03*k,.02*k,.02,'8a8a80');
 const strap=[];for(let i=0;i<=10;i++){const t=i/10,z=.36+(.92-.36)*t,sag=Math.sin(t*Math.PI)*.12*k;strap.push([y-.085*k-sag,z])}
 for(let i=0;i<10;i++){const [y0,z0]=strap[i],[y1,z1]=strap[i+1];face([[x-.016*k,y0,z0],[x+.016*k,y0,z0],[x+.016*k,y1,z1],[x-.016*k,y1,z1]],'4a3a24',1);face([[x+.016*k,y0,z0],[x-.016*k,y0,z0],[x-.016*k,y1,z1],[x+.016*k,y1,z1]],'3a2c1a',1)}
 // Ogiva: haste fina saindo da boca, corpo verde abaulado e a ponta em cone.
 // Recarga: a mão da frente larga a empunhadura, desce, volta com uma ogiva nova, encaixa na boca e empurra.
 const ru=reloading>0&&reloadTotal?1-reloading/reloadTotal:-1;
 if(ru>=0&&ru<.86){
   rpgDisc(x,y,1.0,.12*k,'0a0a08',12);
   const rise=ru<.3?0:Math.min(1,(ru-.3)/.4),e=rise*rise*(3-2*rise),push=ru<.7?0:Math.min(1,(ru-.7)/.12);
   const hy=mix(y-.55,y,e),hx=mix(x+.12,x,e),hz=mix(.8,1.12,e)-push*.11;
   if(ru>.22){campRpgWarhead(hx,hy,hz,k);drawHand([hx+.01,hy-.1*k,hz+.12],[hx+.18,hy-.4,hz-.2])}
 }else{
   if(loaded)campRpgWarhead(x,y,1.01,k);else rpgDisc(x,y,1.0,.12*k,'0a0a08',12);
   drawHand([x-.03*k,y-.17*k,.82],[x-.26*k,y-.48*k,.52]);
 }
 drawHand([x-.005*k,y-.18*k,.52]);
 if(age<.12)for(let k=0;k<4;k++)blob(x,y,.1-k*.12,.1+k*.04,.1+k*.04,.08,'d8d0c0',5,3);
}
// Som da recarga do RPG (no lugar do pente de pistola): a lona e o metal quando a mão sai, o tubo raspando
// quando a ogiva sobe, o baque dela entrando na boca e o estalo da trava.
function campRpgReloadSfx(total){
 if(muted||!audio)return;
 const t0=audio.currentTime,at=f=>t0+total*f;
 try{
   noiseBurst(at(.04),.28,'bandpass',900,500,.08,1.2,.02);thump(at(.08),180,120,.12,.12,'triangle');
   noiseBurst(at(.36),.5,'bandpass',2600,1200,.06,2.2,.05);thump(at(.42),320,260,.08,.06,'square');
   noiseBurst(at(.7),.12,'lowpass',700,200,.22,.8,.003);thump(at(.7),110,48,.32,.34,'sine');thump(at(.71),220,90,.1,.14,'triangle');
   thump(at(.84),1500,900,.03,.12,'square');thump(at(.86),900,700,.04,.1,'square');
 }catch{}
}
// Ogiva do RPG (corpo verde abaulado, haste e ponta), a partir da base em z0.
function campRpgWarhead(x,y,z0,k){
 const d=z0-1.01;
 const P=packed;
 tube(x,y,1.01+d,1.07+d,.07*k,.07*k,P?'1e8898':'4a5a34',8);tube(x,y,1.07+d,1.12+d,.09*k,.17*k,P?'2fd8e8':'5a6a3a',10);tube(x,y,1.12+d,1.2+d,.17*k,.17*k,P?'2fd8e8':'5a6a3a',10);
 tube(x,y,1.2+d,1.31+d,.17*k,.05*k,P?'26c0d0':'4e5e34',10);tube(x,y,1.31+d,1.35+d,.05*k,.02*k,P?'7ff6ff':'8a8a80',8);
 for(const z of [1.08,1.19])tube(x,y,z+d-.006,z+d+.006,.172*k,.172*k,P?'ff40c8':'2e3420',10);
}
// O RPG caído no chão, depois da Filha: a mesma arma, deitada e girando devagar.
function campDrawRpgWorld(x,y,z,spin=null,tilt=0){
 const a=spin??clock*.8,c=Math.cos(a),s=Math.sin(a),tc=Math.cos(tilt),ts=Math.sin(tilt),P=(u0,v0,w)=>{const u=u0*tc-v0*ts,v=u0*ts+v0*tc;return [x+u*c-w*s,y+v,z+u*s+w*c]};
 const seg=(u0,u1,r0,r1,col,n=10)=>{for(let i=0;i<n;i++){const t0=TAU*i/n,t1=TAU*(i+1)/n;face([P(u0,Math.sin(t0)*r0,Math.cos(t0)*r0),P(u0,Math.sin(t1)*r0,Math.cos(t1)*r0),P(u1,Math.sin(t1)*r1,Math.cos(t1)*r1),P(u1,Math.sin(t0)*r1,Math.cos(t0)*r1)],col,.75+.25*Math.sin(t0))}};
 seg(-.62,-.48,.12,.075,'22261e');seg(-.48,.5,.075,.075,'3c4436');seg(-.28,.12,.1,.1,'7a4a28');seg(.5,.58,.09,.09,'2e3428');
 seg(.58,.66,.04,.04,'4a5a34');seg(.66,.82,.1,.1,'5a6a3a');seg(.82,.98,.1,.02,'4e5e34');
 const g=(u,v)=>P(u,v,0);face([g(-.1,-.07),g(-.02,-.07),g(-.06,-.28),g(-.14,-.28)],'262622',1);face([g(.22,-.07),g(.28,-.07),g(.27,-.22),g(.22,-.22)],'262622',1);
}
// A Boomstick anciã: o mesmo mecanismo da Boomstick, mas em prata velha acinzentada, coronha de madeira quase
// preta, e por cima (campRelicOrnaments) flores gravadas nos canos, anéis dourados e uma pedra de sangue.
// As cores trocam na hora de desenhar (face já guarda a cor pronta, então recolorir depois não pegava: era por
// isso que ela saía igual à Boomstick comum).
const campRelicColors={'45505a':'6e737c','727e87':'a4a9b2','9a6141':'2a1a14','6e4530':'1c120e','c7a981':'d8c070','222832':'34363e','2c333d':'3a3c44'};
function campWithRelicColors(fn){
 const base=face;
 face=(v,col,k,pr)=>base(v,typeof col==='string'?campRelicColors[col.toLowerCase()]||col:col,k,pr);
 try{return fn()}finally{face=base}
}

function campRelicOrnaments(start){
 const x=.32,muzzle=.78+barrelLengths[2],gold='d8b860',petal='e8e8f0',vine='4a4c54';
 // Trepadeira gravada correndo pelo lado de fora de cada cano, com folhinhas.
 for(const side of [-1,1]){const ox=x+side*.073;
   for(let i=0;i<14;i++){const z0=.88+(muzzle-.92)*i/14,z1=.88+(muzzle-.92)*(i+1)/14,y0=-.205+Math.sin(i*1.3)*.012,y1=-.205+Math.sin((i+1)*1.3)*.012;
     face([[ox,y0-.003,z0],[ox,y0+.003,z0],[ox,y1+.003,z1],[ox,y1-.003,z1]],vine,1);
     if(i%3===1)face([[ox+side*.001,y1,z1],[ox+side*.001,y1+.016,z1+.012],[ox+side*.001,y1+.004,z1+.028]],'5a6a5a',1)}}
 // Flores de cinco pétalas em cima dos canos, alternando os lados, com miolo dourado.
 for(const [side,z] of [[-1,.97],[1,1.1],[-1,1.23],[1,1.36],[-1,muzzle-.1]]){if(z>muzzle-.05)continue;
   const cx=x+side*.036,cy=-.205+.037;
   for(let k=0;k<5;k++){const a=k*TAU/5;blob(cx+Math.sin(a)*.016,cy+.003,z+Math.cos(a)*.016,.013,.004,.013,petal,5,2)}
   blob(cx,cy+.006,z,.009,.005,.009,gold,5,2)}
 // Anéis dourados na boca e no meio, e a pedra de sangue em cima da dobradiça.
 for(const side of [-1,1])for(const z of [muzzle-.012,(muzzle+.85)/2])tube(x+side*.036,-.205,z-.006,z+.006,.078,.078,gold,10);
 blob(x,-.16,.885,.012,.01,.016,'b0102a',6,3);blob(x,-.155,.88,.005,.004,.006,'ff6070',4,2);
 if(breakAngle>.01)xform(start,[x,-.25,.86],-breakAngle,0,0);
}

// ---- A Filha do Drácula ----
function campStartDaughter(){
 const S=scState();
 const e=campMakeBoss('daughter',dagSpot[0],dagSpot[1],Math.round(1150*(1+Math.max(0,round-14)*.04)));
 Object.assign(e,{castle:true,cdDagger:2.4,cdDash:6,cdMist:10,cdSpike:5,spikes:[],chain:false,adds:false,mistAt:[.7,.4]});
 campPlay([
   {from:campLook(0,1.9,-534,0,1.2,-559.5),to:campLook(0,1.6,-545,0,1.2,-559.5),dur:2.6,line:'',sfx:()=>{sound(80,.8,'sawtooth');sound(160,.3,'square')}},
   {from:campLook(1.8,1.8,-551,0,2,-554),to:campLook(1,1.9,-550.5,0,2.1,-554),dur:2.8,card:chapterCards[7],sfx:()=>{sound(55,2,'triangle');campStatic(.6,.02)}},
   {from:campLook(0,2.2,-542,0,1.8,-554),dur:2.4,line:'"Papai disse que tu ia chegar. Ele disse pra eu brincar contigo primeiro."'}
 ],()=>{campChapter(7);tell('A FILHA DO DRÁCULA',2.4)});
 void S;
}
function campDagThink(e,dt){
 e.hurt=Math.max(0,e.hurt-dt);e.phase+=dt*4;e.shove=0;
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01,frac=e.hp/e.maxHp;
 const face=k=>{e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*k)};
 if(campCut)return;
 campDagSpikesTick(e,dt);
 if(!e.adds&&frac<.5){e.adds=true;for(const s of [-1,1])scSpawn(vampId,e.x+s*2.5,e.z+1);sfxCampAt('summon',e.x,e.z)}
 switch(e.act){
   case 'dagWind':face(8);e.actT-=dt;if(e.actT<=0){e.act='dagDash';e.actT=.5;e.dir=Math.atan2(dx,dz);sound(300,.25,'sawtooth')}return;
   case 'dagDash':{
     e.actT-=dt;const sp=22*dt,nx=e.x+Math.sin(e.dir)*sp,nz=e.z+Math.cos(e.dir)*sp;
     if(!blocked(nx,nz,.7)){e.x=nx;e.z=nz}else e.actT=0;
     fx.push({x:e.x,y:.6,z:e.z,t:.3,life:.3,r:.5,color:'a01020'});
     if(dist<1.7&&!e.hitDash){e.hitDash=true;wound('Arrancada da Filha do Drácula',22)}
     // (1.33) Da metade pra baixo ela emenda uma segunda arrancada, mirando de novo.
     if(e.actT<=0){e.hitDash=false;if(frac<.5&&!e.chain){e.chain=true;e.act='dagWind';e.actT=.38;sound(190,.3,'sawtooth')}else{e.chain=false;e.act='move'}}
     return;
   }
   case 'dagMist':{
     e.actT-=dt;e.mistT=1;
     if(e.actT<=0){
       const back=cam.yaw+Math.PI,tx=cam.x+Math.sin(back)*2.4,tz=cam.z+Math.cos(back)*2.4;
       if(!blocked(tx,tz,.7)){e.x=tx;e.z=tz}
       e.act='dagStrike';e.actT=.55;e.mistT=0;sound(500,.12,'square');sound(250,.3,'sawtooth');
     }
     return;
   }
   case 'dagStrike':face(10);e.actT-=dt;if(e.actT<=0){if(dist<2.8)wound('Garras da Filha do Drácula',18);e.act='move';fx.push({x:e.x+Math.sin(e.heading)*1.2,y:1.2,z:e.z+Math.cos(e.heading)*1.2,t:.25,life:.25,r:.9,color:'ff3048'})}return;
   case 'roar':e.actT-=dt;if(e.actT<=0)e.act='move';return;
 }
 // Andando: fica a uns 7 m, de lado, e joga adagas.
 face(5);
 const want=dist>9?1:dist<5?-1:0,side=Math.sin(clock*.7)>0?1:-1;
 const mx=(dx/dist)*want+(-dz/dist)*side*.8,mz=(dz/dist)*want+(dx/dist)*side*.8,ml=Math.hypot(mx,mz)||1;
 dungeonWalk(e,e.x+mx/ml,e.z+mz/ml,3.6+(1-frac)*1.4,dt,.7);
 e.cdDagger-=dt;e.cdDash-=dt;e.cdMist-=dt;
 if(e.cdDagger<=0){e.cdDagger=frac<.5?1.7:2.4;campBloodFan(e,frac<.5?5:3,'ff2040',.5);sound(700,.08,'square')}
 if(e.cdDash<=0&&dist<16){e.cdDash=frac<.5?4.5:6;e.act='dagWind';e.actT=.75;sound(160,.4,'sawtooth');if(!camp.said.has('dagDash')){camp.said.add('dagDash');}}
 e.cdSpike-=dt;
 if(e.cdSpike<=0&&dist<20){e.cdSpike=frac<.5?4.6:6.8;campDagSpikes(e,frac<.5?6:5)}
 if(e.cdMist<=0||e.mistAt.length&&frac<e.mistAt[0]){if(e.mistAt.length&&frac<e.mistAt[0])e.mistAt.shift();e.cdMist=frac<.5?8:11;e.act='dagMist';e.actT=1.6;sound(120,.6,'triangle')}
}
// (1.33) Espinhos de sangue: ela marca o chão onde o jogador está (e uns passos em volta), o círculo
// escurece por um instante e os espinhos saem da pedra. Parado no lugar, pega; andando, escapa.
function campDagSpikes(e,n){
 const a0=Math.random()*TAU;
 e.spikes.push({x:cam.x,z:cam.z,t:0});
 // (1.36) maior e mais perigoso (pedido do Lobo): círculos de 2 m, mais deles, e uma segunda leva logo depois
 // caindo onde o jogador estava indo.
 for(let k=1;k<n;k++){const a=a0+k*TAU/(n-1),r=3.4;const x=cam.x+Math.sin(a)*r,z=cam.z+Math.cos(a)*r;if(!blocked(x,z,.4))e.spikes.push({x,z,t:-.12*k})}
 sfxCampAt('bloodFan',e.x,e.z);sound(90,.5,'triangle');
 setTimeout(()=>{if(!camp.on||!mobs.includes(e)||mode!=='live')return;const lx=cam.x+velocityX*.9,lz=cam.z+velocityZ*.9;if(!blocked(lx,lz,.4))e.spikes.push({x:lx,z:lz,t:0});sound(80,.4,'triangle')},650);
}
function campDagSpikesTick(e,dt){
 if(!e.spikes?.length)return;
 for(const s of e.spikes){
   s.t+=dt;
   if(!s.hit&&s.t>=.85){s.hit=true;sfxNamed('stone',.5,1.4,s.x,s.z);sfxNamed('blade',.35,.8,s.x,s.z);addPunch(.01,.006,0);
     if(Math.hypot(cam.x-s.x,cam.z-s.z)<2.05&&jumpHeight-floorHeight(cam.x,cam.z)<1.2){wound('Espinhos de sangue da Filha do Drácula',32);if(onGround){onGround=false;jumpSpeed=Math.max(jumpSpeed,6.5)}addPunch(.05,.04,.03)}}
 }
 e.spikes=e.spikes.filter(s=>s.t<1.35);
}
function campDrawDagSpikes(e){
 for(const s of e.spikes||[]){
   if(s.t<0)continue;
   const y=floorHeight(s.x,s.z)+.06;
   if(s.t<.85){
     const k=s.t/.85,pul=.5+.5*Math.sin(clock*20);
     face(Array.from({length:12},(_,i)=>[s.x+Math.cos(i*TAU/12)*1.35,y,s.z+Math.sin(i*TAU/12)*2.05]),k>.6&&pul>.5?'7a0014':'4a000a',.7+.5*k);
     for(let i=0;i<12;i++){const a=i*TAU/12+clock;blob(s.x+Math.cos(a)*2.05,y+.03,s.z+Math.sin(a)*2.05,.06,.03,.06,'c01830',4,2)}
   }else{
     const up=clamp((s.t-.85)/.1,0,1),down=clamp((s.t-1.12)/.23,0,1),h=2.6*up*(1-down);
     for(let i=0;i<13;i++){const a=i*TAU/(i<7?6:6)+s.x+(i<7?0:.5),r=i===0?0:i<7?.85:1.65,x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r,hh=h*(i===0?1.25:i<7?.95:.6),w=i===0?.2:.15;
       face([[x-w,y,z],[x+w,y,z],[x,y+hh,z]],'9a0a1c',1.1);face([[x,y,z-w],[x,y,z+w],[x,y+hh,z]],'6a0614',1)}
     if(up>0&&!s.splat){s.splat=true;if(typeof bloodBurst==='function')bloodBurst(s.x,y+.4,s.z,18,0,0,0,1.2)}
   }
 }
}
function campBloodFan(e,n,color,arc){
 const {h}=bossParts(e),base=Math.atan2(cam.x-e.x,cam.z-e.z),d=Math.hypot(cam.x-e.x,cam.z-e.z);
 sfxCampAt('bloodFan',e.x,e.z);
 for(let k=0;k<n;k++){
   const a=base+(k-(n-1)/2)*.22,x=e.x+Math.sin(a)*d,z=e.z+Math.cos(a)*d;
   const t=campCoverCut(h,x,z);venom.push({src:[h[0],h[1],h[2]],x:t.x,z:t.z,t:0,duration:clamp(d/11,.6,1.3),from:e,color,ring:'ff8090',radius:1.1,size:.8,arc});
 }
}
function campDaughterDown(e){
 const S=scState();S.dagDone=true;
 // (1.36) o RPG escapa da mão dela e cai rodando, quica no chão e só depois flutua pra pegar
 const hh=bossParts(e).h;
 S.rpgDrop={x:clamp(e.x,-7,7),z:clamp(e.z,-558,-524),at:clock,fy:Math.max(1.4,hh[1]),fx:hh[0],fz:hh[2]};S.diaryDrop={x:clamp(e.x+1.4,-7,7),z:clamp(e.z,-558,-524)};
 for(const m of [...mobs])if(!m.boss&&m.castle){fx.push({x:m.x,y:.4,z:m.z,t:.5,life:.5,r:1.2,color:'8a7a6a'});mobs.splice(mobs.indexOf(m),1)}
 const reward=3000*pointScale();points+=reward;hp=maxHP;grenades=grenadeLimit();hud();
 tell('A FILHA DO DRÁCULA CAIU · +'+reward+' PTS',3.2);
 
 campObjective();
}

// ---- O Drácula ----
function campStartDracula(){
 const S=scState();if(S.dracStarted)return;S.dracStarted=true;
 const e=campMakeBoss('dracula',dracSpot[0],dracSpot[1],Math.round(2900*(1+Math.max(0,round-14)*.04)));   // (1.33) era 2400: o Lobo pediu um pouco mais de vida
 Object.assign(e,{castle:true,dPhase:1,cdSpit:2.6,cdBite:2,cdSummon:10,cdWave:6,cdHop:7,cdRain:4,cdVolley:3,cdDive:6,orbit:0,fly:0,marks:[],relicHint:false});
 camp.dracula={start:clock};
 campPlay([
   {from:campLook(0,1.8,-603.4,0,2,-614),to:campLook(0,2.4,-606,0,3,-614),dur:2.6,line:'O vento lá em cima corta. Ele está esperando no meio da torre.',sfx:()=>sound(55,2,'sawtooth')},
   {from:campLook(1.6,2.6,-610.5,0,2.8,-614),to:campLook(1,3,-611.2,0,3.2,-614),dur:3,card:chapterCards[8],sfx:()=>{sound(48,2.4,'triangle');campStatic(.8,.02)}},
   {from:campLook(0,1.4,-607.6,0,1.2,-616.4),to:campLook(0,1.6,-609,0,1.25,-616.4),dur:2.6}
 ],()=>{tell('O CONDE',2.4);campChapter(8);campSay('RÁDIO · …a prata. A família dele sempre teve medo da prata.',5);campObjective()});
}
function campDracPhaseOf(e){const f=e.hp/e.maxHp;return f>dracPhases[0]?1:f>dracPhases[1]?2:f>dracPhases[2]?3:f>dracPhases[3]?4:5}
function campDraculaObjective(){
 const e=mobs.find(m=>m.campKind==='dracula');
 if(!e)return camp.sc?.dracDead?'':'O Conde';
 return 'O Conde';
}
function campDracTransition(e,to){
 e.dPhase=to;e.act='roar';e.actT=1.6;e.fly=to===4?4.4:0;e.marks=[];
 const titles={2:'FASE 2 · A MUTAÇÃO',3:'FASE 3 · AS ASAS',4:'FASE 4 · O VOO',5:'FASE 5 · O DRAGÃO'};
 const y=e.fly||0;
 campPlay([{from:campLook(e.x+5,2+y,e.z+5,e.x,2.4+y,e.z),to:campLook(e.x+3.4,2.6+y,e.z+3.6,e.x,3+y,e.z),dur:2.6,shake:.03,sfx:()=>{sfxCampAt('transform',e.x,e.z);campStatic(.5,.03)}}],()=>{tell(titles[to],2);campObjective()});
 for(const m of [...mobs])if(!m.boss&&m.castle)mobs.splice(mobs.indexOf(m),1);
}
function campDracThink(e,dt){
 campTowerBellsTick(dt);
 e.hurt=Math.max(0,e.hurt-dt);e.phase+=dt*(e.dPhase>=3?6:3);e.shove=0;
 if(campCut)return;
 // (1.29) Empurrão da Boomstick anciã: ele escorrega pra trás e o golpe que vinha atrasa um pouco.
 // (1.29) andando, ele não fica com o corpo enfiado na parede da torre (antes dava pra prender ele lá)
 if(e.act==='move'&&(e.fly||0)<.3){const rr=Math.hypot(e.x-scTower.x,e.z-scTower.z),lim=scTower.R-campDracPhaseRadius(e);if(rr>lim){const k=Math.min(1,dt*6);e.x=mix(e.x,scTower.x+(e.x-scTower.x)/rr*lim,k);e.z=mix(e.z,scTower.z+(e.z-scTower.z)/rr*lim,k)}}
 if(e.knock){const k=e.knock,step=Math.min(k.t,dt);move(e,k.x*k.spd*step,k.z*k.spd*step,.9);
   // nunca empurra o corpo dele pra dentro da parede da torre (o corpo é bem mais largo que o raio de colisão)
   {const rr=Math.hypot(e.x-scTower.x,e.z-scTower.z),lim=scTower.R-campDracPhaseRadius(e);if(rr>lim){e.x=scTower.x+(e.x-scTower.x)/rr*lim;e.z=scTower.z+(e.z-scTower.z)/rr*lim;k.t=0}}k.spd*=Math.exp(-6*step);k.t-=step;if(k.t<=0)e.knock=null;if(e.act==='move'){e.heading=turnTo(e.heading??0,Math.atan2(cam.x-e.x,cam.z-e.z),dt*3);return}}
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01;
 const face=k=>{e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*k)};
 const want=campDracPhaseOf(e);if(want>e.dPhase&&e.act!=='dying'){campDracTransition(e,want);return}
 const fast=e.dPhase>=5?1.5:e.dPhase>=2?1.2:1;
 // Marcas de chuva de sangue no chão: estouram depois de um tempo.
 for(const m of e.marks){m.t-=dt;if(m.t<=0&&!m.done){m.done=true;fx.push({x:m.x,y:.2,z:m.z,t:.45,life:.45,r:1.8,color:'ff2040',ring:true});sfxCampAt('rainHit',m.x,m.z);if(Math.hypot(cam.x-m.x,cam.z-m.z)<1.7&&jumpHeight-floorHeight(cam.x,cam.z)<.6)wound('Chuva de sangue',20)}}
 e.marks=e.marks.filter(m=>!m.done||m.t>-.5);
 switch(e.act){
   case 'dying':return;
   case 'roar':e.actT-=dt;if(e.actT<=0)e.act='move';return;
   case 'dracHop':{e.actT-=dt;e.fly=Math.min(4,e.fly+dt*6);face(4);if(e.actT<=0){e.act='dracHover';e.actT=1.2;e.dive={x:cam.x,z:cam.z};e.marks.push({x:cam.x,z:cam.z,t:99,dive:true})}return}
   case 'dracHover':{e.actT-=dt;face(6);const m=e.marks.find(k=>k.dive);if(m){m.x=e.dive.x=mix(e.dive.x,cam.x,dt*2);m.z=e.dive.z=mix(e.dive.z,cam.z,dt*2)}if(e.actT<=0){e.act='dracDive';e.actT=.45;e.from={x:e.x,z:e.z,y:e.fly};sound(260,.4,'sawtooth')}return}
   case 'dracDive':{
     e.actT-=dt;const u=1-clamp(e.actT/.45,0,1);
     e.x=mix(e.from.x,e.dive.x,u);e.z=mix(e.from.z,e.dive.z,u);
     if(scBlocked(e.x,e.z,.9)){const a=Math.atan2(e.x-scTower.x,e.z-scTower.z),r=scTower.R-1.4;e.x=scTower.x+Math.sin(a)*r;e.z=scTower.z+Math.cos(a)*r}
     e.fly=mix(e.from.y,e.dPhase===4?2.2:0,u);
     if(e.actT<=0){
       e.marks=e.marks.filter(k=>!k.dive);
       bossWaves.push({x:e.x,z:e.z,t:0,life:.8,r:7,hit:false});sound(55,.7,'sawtooth');addPunch(.04,.02,0);
       if(Math.hypot(cam.x-e.x,cam.z-e.z)<2.6)wound('Mergulho do Conde',26);
       e.act=e.dPhase===4?'dracRise':'move';e.actT=.6;
     }
     return;
   }
   case 'dracRise':e.actT-=dt;e.fly=Math.min(4.4,e.fly+dt*5);if(e.actT<=0)e.act='move';return;
   // (1.27) Aviso antes de atirar: a boca acende e cresce uma bola (vermelha pro leque, laranja pras bolas de fogo)
   // com um chiado subindo. Só depois sai o ataque.
   case 'dracCharge':{e.actT-=dt;face(5);e.lunge=-.25*Math.min(1,(e.chargeT-e.actT)/.3);
     if(e.actT<=0){e.lunge=0;e.act=e.fly>1?'move':'move';
       if(e.next==='fan'){campBloodFan(e,e.dPhase>=2?5:3,'c01030',.9);sound(180,.25,'sawtooth')}
       else{e.volley=e.dPhase>=5?6:5;e.volleyT=0}}
     return}
   // Sino de prata: tonto, cai no chão (se estava voando) e fica uns segundos aberto pra levar dano.
   case 'dracStunned':{e.actT-=dt;e.fly=Math.max(0,e.fly-dt*9);e.phase-=dt*2;if(e.actT<=0){e.act=e.dPhase===4?'dracRise':'move';e.actT=.8;sound(90,.4,'sawtooth')}return}
   case 'dracBite':{e.actT-=dt;e.lunge=Math.sin(clamp(1-e.actT/.5,0,1)*Math.PI)*.9;if(e.actT<=0){e.lunge=0;if(dist<3.4)wound('Mordida do Conde',24);e.act='move'}return}
 }
 // Fases 4 e 5 (no ar): dá voltas em volta da torre, alto.
 const flying=e.dPhase===4||e.dPhase===5&&Math.sin(clock*.35)>0;
 if(flying){
   e.orbit+=dt*.55*fast;e.fly=mix(e.fly,4.4,dt*2);
   const tx=scTower.x+Math.sin(e.orbit)*6.2,tz=scTower.z+Math.cos(e.orbit)*6.2;
   e.x=mix(e.x,tx,dt*2);e.z=mix(e.z,tz,dt*2);face(5);
 }else{
   e.fly=Math.max(0,e.fly-dt*4);face(4);
   if(dist>4.6)dungeonWalk(e,cam.x,cam.z,(2.4+e.dPhase*.35)*fast,dt,1.1);
 }
 e.cdSpit-=dt;e.cdBite-=dt;e.cdSummon-=dt;e.cdWave-=dt;e.cdHop-=dt;e.cdRain-=dt;e.cdVolley-=dt;e.cdDive-=dt;
 if(e.cdSpit<=0&&!flying){e.cdSpit=(e.dPhase>=2?2.6:3.2)/fast;e.act='dracCharge';e.actT=e.chargeT=.6;e.next='fan';sfxCampAt('dracCharge',e.x,e.z);return}
 if(e.cdBite<=0&&dist<3.6&&!flying){e.cdBite=2.2/fast;e.act='dracBite';e.actT=.5;sound(120,.3,'sawtooth')}
 if(e.cdSummon<=0){e.cdSummon=e.dPhase>=4?9:12;scSpawnAround(e.x,e.z,2,[0,3]);sfxCampAt('summon',e.x,e.z)}
 if(e.dPhase>=2&&e.cdWave<=0&&!flying){e.cdWave=6.5/fast;bossWaves.push({x:e.x,z:e.z,t:0,life:1,r:13,hit:false});sound(60,.8,'sawtooth')}
 if((e.dPhase===3||e.dPhase===5)&&!flying&&e.cdHop<=0){e.cdHop=e.dPhase===5?6:7.5;e.act='dracHop';e.actT=.8;sound(90,.5,'square')}
 if(flying){
   if(e.cdRain<=0){e.cdRain=(e.dPhase===5?3.4:4.2);for(let k=0;k<5;k++){const a=Math.random()*TAU,r=k?1.5+Math.random()*3.5:0,x=cam.x+Math.sin(a)*r,z=cam.z+Math.cos(a)*r;if(!scBlocked(x,z,.3))e.marks.push({x,z,t:1.3+k*.12})}sfxCampAt('rainCall',e.x,e.z)}
   if(e.cdVolley<=0&&!e.volley){e.cdVolley=4.6/fast;e.act='dracCharge';e.actT=e.chargeT=.9;e.next='volley';sfxCampAt('dracCharge',e.x,e.z);return}
   if(e.cdDive<=0){e.cdDive=7/fast;e.act='dracHover';e.actT=.9;e.dive={x:cam.x,z:cam.z};e.marks.push({x:cam.x,z:cam.z,t:99,dive:true});sound(300,.4,'sawtooth')}
 }
 if(e.volley>0){e.volleyT-=dt;if(e.volleyT<=0){e.volleyT=.34;e.volley--;const {h}=bossParts(e);const lead=Math.random()*1.2;
   const t=campCoverCut(h,cam.x+velocityX*lead*.3,cam.z+velocityZ*lead*.3);
   venom.push({src:[h[0],h[1],h[2]],x:t.x,z:t.z,t:0,duration:1.05,from:e,color:'ff8a20',ring:'ffd070',radius:1.2,size:1.2,arc:.6});sfxCampAt('fireball',h[0],h[2])}}
}
// Dano no Drácula: na fase 5 só a Boomstick anciã tira o último fio de vida (e com ela o tiro dói muito mais).
function campDracDamageMul(e){
 if(e.act==='roar'||e.act==='dying')return 0;
 const relic=campSpecialNow()==='relic';
 if(e.act==='dracStunned'&&e.dPhase<5)return relic?3:1.8;
 if(e.dPhase===5)return relic?6:.35;
 return relic?2.2:1;
}
// (1.29) Tiro da Boomstick anciã: clarão dourado, um feixe de luz benta até onde o tiro chega e um anel no
// chão na frente; se o Conde está na mira e no chão, ele é jogado pra trás.
function campDracPhaseRadius(e){const s=(e.dPhase||1)>=5?2.3:(e.dPhase||1)>=2?1.85:1.55;return .9*s+.5+.3}
function campRelicBlast(){
 const dx=Math.sin(cam.yaw),dz=Math.cos(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 // começa no cano (um pouco à direita e abaixo do olho) e vai até o centro da mira
 const sx=cam.x+dz*.22,sz=cam.z-dx*.22,sy=cam.y-.2,at=(d,k)=>[mix(sx,cam.x,k)+dx*cp*d,mix(sy,cam.y,k)+sp*d,mix(sz,cam.z,k)+dz*cp*d];
 {const [x,y,z]=at(2.2,.2);fx.push({x,y,z,t:.1,life:.1,r:.3,color:'fff1b8'})}
 for(let i=1;i<=10;i++){const d=2.2+i*1.15,[x,y,z]=at(d,Math.min(1,.2+i/4)),s=.2-i*.011;fx.push({x,y,z,t:.12+i*.022,life:.12+i*.022,r:Math.max(.09,s),color:i%3?'ffe08a':'ffffff'})}
 fx.push({x:cam.x+dx*3.2,y:floorHeight(cam.x+dx*3.2,cam.z+dz*3.2)+.08,z:cam.z+dz*3.2,t:.4,life:.4,r:2.4,color:'ffd860',ring:true});
 addPunch(.05,.02,.04);
 const e=mobs.find(m=>m.campKind==='dracula'&&m.hp>0);if(!e||e.act==='dying'||e.act==='roar'||(e.fly||0)>.5)return;
 const ex=e.x-cam.x,ez=e.z-cam.z,d=Math.hypot(ex,ez)||.01,off=Math.abs(Math.atan2(Math.sin(Math.atan2(ex,ez)-cam.yaw),Math.cos(Math.atan2(ex,ez)-cam.yaw)));
 if(d>15||off>Math.max(.18,1.3/d))return;
 e.knock={x:ex/d,z:ez/d,t:.35,spd:mix(9,4.5,clamp(d/15,0,1))}; // (1.29) mais fraco: no 1º teste empurrava ~2 m
 fx.push({x:e.x,y:floorHeight(e.x,e.z)+.1,z:e.z,t:.45,life:.45,r:3,color:'ffd860',ring:true});
}
function campDracFloor(e){
 if(e.hp>1||campSpecialNow()==='relic')return false;
 e.hp=1;
 if(!e.relicHint||clock-e.relicHint>6){e.relicHint=clock;sound(160,.3,'square')}
 return true;
}
function campDraculaDown(e){
 // Glory kill: ele cai de joelhos, tu enfia a Boomstick anciã na boca dele e atira.
 const S=scState();
 mobs.push(e);e.hp=1;e.act='dying';e.hurt=0;e.fly=0;e.y=undefined;e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);
 for(const m of [...mobs])if(!m.boss)mobs.splice(mobs.indexOf(m),1);
 venom=[];bossWaves=[];e.marks=[];
 camp.gloryEnd={at:0,e};
 const fx0=e.x,fz0=e.z,a=e.heading;
 const near=(d,y)=>[fx0+Math.sin(a)*d,y,fz0+Math.cos(a)*d];
 campPlay([
   {from:campLook(...near(9,2.4),fx0,2,fz0),to:campLook(...near(6,1.6),fx0,2.2,fz0),dur:2.4,line:'',shake:.03,sfx:()=>{sound(40,2,'sawtooth');addPunch(.05,.03,0)}},
   {from:[...near(4,2.6),a+Math.PI,-.15],to:[...near(2.2,2.8),a+Math.PI,-.05],dur:1.8,glory:true,sfx:()=>{camp.gloryEnd.at=clock;sound(330,.2,'square')}},
   {from:[...near(2.2,2.8),a+Math.PI,-.05],to:[...near(1.9,2.85),a+Math.PI,.02],dur:1.2,glory:true,shake:.05,sfx:()=>{camp.gloryEnd.shot=clock;sfxCampAt('silverShot',cam.x,cam.z);campDracExplode(e)}},
   {from:campLook(0,10,-596,0,0,-612),to:campLook(0,14,-592,0,4,-612),dur:3.6,line:'A prata acerta. O Conde vira cinza e o vento leva o resto pra longe da Vila Víbora.',sfx:()=>sound(523,1.4,'sine')},
   {from:campLook(0,3,-606,0,8,-640),dur:3,card:{kicker:'EPÍLOGO',title:'A VILA ESTÁ QUIETA',sub:'Pela primeira vez em semanas, ninguém chama no rádio.'}}
 ],()=>{camp.gloryEnd=null;const i=mobs.indexOf(e);if(i>=0)mobs.splice(i,1);S.dracDead=true;campShowStats()});
}
function campDracExplode(e){
 const i=mobs.indexOf(e);if(i>=0)mobs.splice(i,1);
 const y=1.4;
 for(let k=0;k<14;k++)fx.push({x:e.x+Math.sin(k*1.3)*1.6,y:y+k*.25,z:e.z+Math.cos(k*1.3)*1.6,t:.6+k*.06,life:.6+k*.06,r:1.8,color:k%3?'a01020':'e8e0d0',plasma:true});
 fx.push({x:e.x,y:.1,z:e.z,t:1.4,life:1.4,r:12,color:'ff2040',ring:true});
 addPunch(.08,.04,-.06);
}
function campDrawGloryEnd(){
 // Primeira pessoa no glory kill final: as duas luvas empurrando a Boomstick anciã pra frente; no tiro, coice.
 const G=camp.gloryEnd;if(!G)return;
 const t=G.at?clock-G.at:0,push=easeMotion(clamp(t/1.4,0,1)),kick=G.shot?Math.max(0,1-(clock-G.shot)/.5):0;
 const start=layer.length,x=.0,z=.55+push*.25-kick*.3,y=-.32+kick*.08;
 tube(x,y,z,z+.95,.05,.05,'a8b0bc',8);tube(x+.11,y,z,z+.95,.05,.05,'a8b0bc',8);
 box(x+.055,y-.06,z-.15,.24,.16,.4,'3a2418');box(x+.055,y-.02,z+.5,.18,.06,.5,'2a180e');
 drawHand([x+.06,y-.1,z+.45],[x+.3,y-.5,z+.1]);drawHand([x+.05,y-.12,z-.05],[x-.25,y-.5,z-.2]);
 if(kick>.6)for(let k=0;k<4;k++)blob(x+.055,y,z+1.05+k*.15,.18+k*.05,.18+k*.05,.12,k<2?'fff0c0':'ffa040',5,3);
 void start;
}

// ---- Modelos ----
function campDaughterParts(e){
 const s=1.15,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.06;
 const floor=e.y??floorHeight(e.x,e.z),headY=1.72+.05*Math.sin(e.phase*.7);
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+y*s,e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>{const lift=Math.exp(-t*6);return p(w*(1-t)+Math.sin(e.phase-t*6)*(.05+.4*t),.22+1.5*lift,.2-3*t)};
 return {s,p,h:p(w,headY,.32),spine,w,headY,lunge:0};
}
function campDraculaParts(e){
 const ph=e.dPhase||1,s=ph>=5?2.3:ph>=2?1.85:1.55,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.06;
 const floor=(e.y??floorHeight(e.x,e.z))+(e.fly||0),lunge=e.lunge||0,headY=1.7+.05*Math.sin(e.phase*.7)-(e.act==='dying'?.9:0);
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+y*s,e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>{const lift=Math.exp(-t*6);return p(w*(1-t)+Math.sin(e.phase-t*5)*(.05+.45*t),.24+(headY-.3)*lift,.2-3.3*t+lunge*lift)};
 return {s,p,h:p(w,headY,.36+lunge),spine,w,headY,lunge};
}
function campDrawDaughter(e){
 const {s,p,h,spine,w,headY}=bossParts(e),hurt=e.hurt>0;
 if(e.act==='dagMist'){for(let k=0;k<7;k++){const q=spine(k/7);blob(q[0]+Math.sin(clock*3+k)*.2,q[1],q[2],.5*s,.3*s,.5*s,'6a2030',6,3)}return}
 const glow=e.act==='dagWind';
 campBossBody(e,spine,s,t=>.2*(1-t**1.6)+.03,(j,i)=>i>5&&i<9?'f0e4e0':j<4?'1a0a10':hurt?'ffd0d8':j%3===0?'5a0a14':'e8dcd8',16,9);
 blob(...h,.4*s,.36*s,.44*s,hurt?'ffe8ec':'eee2de',10,5);
 const at=(a,y,z)=>p(a+w,y,z+.32),d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 // Cabelo preto comprido caindo pelas costas, tiara de prata com rubi.
 d(0,headY+.22,-.12,.44,.24,.42,'14080c',10,5);for(let k=0;k<4;k++)d((k%2?-1:1)*.22,headY-.1-k*.18,-.32-k*.06,.16,.24,.12,'14080c',6,3);
 for(let k=-2;k<=2;k++)d(k*.12,headY+.4-Math.abs(k)*.04,.12,.03,.08,.03,'c8ccd8',4,2);d(0,headY+.46,.14,.05,.05,.03,'c01020',5,3);
 // Gola alta de vestido e asas pequenas de morcego nas costas.
 for(const side of [-1,1]){d(side*.34,headY-.38,-.05,.2,.34,.1,'1a0a10',6,3);
   const flap=Math.sin(clock*(glow?16:6))*.3,b=spine(.18);
   const wp=(u,v)=>[b[0]+(side*(.3+u*1.1)*Math.cos(e.heading)+(-.2-v*.3)*Math.sin(e.heading))*s,b[1]+(.2+u*.5+flap*u)*s,b[2]+(-side*(.3+u*1.1)*Math.sin(e.heading)+(-.2-v*.3)*Math.cos(e.heading))*s];
   face([wp(0,0),wp(1,0),wp(.7,1),wp(.2,.8)],'2a0a14',1);face([wp(.2,.8),wp(.7,1),wp(.45,1.4)],'3a0e18',1)}
 // Olhos vermelhos e presas.
 for(const side of [-1,1]){d(side*.17,headY+.06,.33,.08,.05,.04,glow?'ffffff':'ff2030',6,3);d(side*.06,headY-.2,.38,.015,.06,.015,'ffffff',4,2)}
 d(0,headY-.16,.38,.1,.015,.02,'6a0a14',6,2);
}
function campDrawDracula(e){
 const ph=e.dPhase||1,{s,p,h,spine,w,headY}=bossParts(e),hurt=e.hurt>0,dragon=ph>=5;
 const skin=dragon?(hurt?'d86070':'6a1a24'):ph>=2?(hurt?'b8a0b0':'3a2a3a'):(hurt?'c8c0c8':'2a2030');
 const vein=Math.sin(clock*6)>0?'ff2040':'c01030';
 campBossBody(e,spine,s,t=>(dragon?.34:ph>=2?.27:.22)*(1-t**1.5)+.04,(j,i)=>i>5&&i<9?(dragon?'8a3a3a':'5a4a5a'):(ph>=2&&(j*3+i)%7===0)?vein:skin,18,10);
 const at=(a,y,z)=>p(a+w,y,z+.36),d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 if(!dragon){
   // Cabeça do Conde: rosto pálido, cabelo pra trás, gola alta e capa (vermelha por dentro).
   blob(...h,.42*s,.4*s,.46*s,hurt?'f8f0f0':'e8dcd8',10,5);
   d(0,headY+.24,-.08,.44,.2,.44,'101014',10,5);d(0,headY+.3,.22,.12,.08,.1,'101014',6,3);
   for(const side of [-1,1]){d(side*.18,headY+.05,.36,.08,.05,.04,ph>=2?'ffff60':'ff2030',6,3);d(side*.07,headY-.22,.42,.02,.08,.02,'ffffff',4,2);
     d(side*.42,headY-.3,-.08,.12,.5,.22,'1a0a10',6,3)}
   const b=spine(.12),c=spine(.7);
   for(const side of [-1,1]){const q=(u,v)=>[mix(b[0],c[0],v)+side*(.4+v*.5)*s*Math.cos(e.heading),mix(b[1],c[1],v)+(.1-v*.2)*s,mix(b[2],c[2],v)-side*(.4+v*.5)*s*Math.sin(e.heading)];
     face([q(0,0),q(0,.5),q(0,1),[mix(b[0],c[0],1),mix(b[1],c[1],1)-.1,mix(b[2],c[2],1)]],'8a0a14',1);face([q(0,0),q(0,1),[b[0],b[1]+.3*s,b[2]]],'14080c',.9)}
   if(ph>=2)for(let k=0;k<6;k++){const q=spine(.15+k*.12);blob(q[0],q[1]+.3*s,q[2],.06*s,.22*s,.06*s,'4a3a4a',5,3)}
 }else{
   // Dragão: cabeça comprida com chifres, mandíbula com dentes, peito musculoso e braços com garras.
   blob(...h,.5*s,.4*s,.62*s,skin,12,6);d(0,headY-.1,.5,.34,.2,.4,skin,10,5);
   const open=e.act==='dying'?1:.4+.4*Math.max(0,Math.sin(clock*3));
   d(0,headY-.32-open*.1,.42,.3,.08,.38,'4a0a10',8,3);
   for(let k=0;k<5;k++)for(const side of [-1,1])d(side*.2,headY-.22,.3+k*.1,.02,.06,.02,'f0e8d8',4,2);
   for(const side of [-1,1]){for(let k=0;k<4;k++)d(side*(.26+k*.06),headY+.32+k*.14,-.12-k*.12,.06-k*.01,.12,.06-k*.01,'d8c8a8',5,3);
     d(side*.22,headY+.08,.42,.08,.05,.04,'ffe040',6,3)}
   const chest=spine(.1);
   for(const side of [-1,1]){
     blob(chest[0]+side*.3*s*Math.cos(e.heading),chest[1]-.2*s,chest[2]-side*.3*s*Math.sin(e.heading),.34*s,.3*s,.28*s,skin,8,4);
     const arm=[chest[0]+side*.6*s*Math.cos(e.heading)+Math.sin(e.heading)*.3*s,chest[1]-.6*s,chest[2]-side*.6*s*Math.sin(e.heading)+Math.cos(e.heading)*.3*s];
     blob(...arm,.16*s,.36*s,.16*s,skin,6,3);for(let k=0;k<3;k++)blob(arm[0]+(k-1)*.08*s,arm[1]-.42*s,arm[2]+.1*s,.03*s,.08*s,.03*s,'f0e8d8',4,2);
     // Veias pulsando no peito e nos braços.
     for(let k=0;k<3;k++)blob(chest[0]+side*(.2+k*.1)*s*Math.cos(e.heading),chest[1]-.1*s-k*.12*s,chest[2]-side*(.2+k*.1)*s*Math.sin(e.heading)+.25*s,.02*s,.1*s,.02*s,vein,4,2);
   }
 }
 // Asas a partir da fase 3 (no dragão, enormes).
 if(ph>=3){
   const big=dragon?1.7:1.1,flap=Math.sin(clock*(e.fly>1?7:3))*.45,b=spine(.16);
   for(const side of [-1,1]){
     const wp=(u,v)=>[b[0]+(side*(.3+u*1.6*big)*Math.cos(e.heading)+(-.2-v*.5*big)*Math.sin(e.heading))*s,b[1]+(.3+u*.7*big+flap*u*big)*s,b[2]+(-side*(.3+u*1.6*big)*Math.sin(e.heading)+(-.2-v*.5*big)*Math.cos(e.heading))*s];
     face([wp(0,0),wp(.5,-.1),wp(.45,.9),wp(.1,.7)],'2a0a12',1);face([wp(.5,-.1),wp(1,0),wp(.8,1),wp(.45,.9)],'3a0e16',1);face([wp(.45,.9),wp(.8,1),wp(.55,1.5)],'2a0a12',.9);
     for(const u of [.5,1])blob(...wp(u,u<1?-.1:0),.04*s,.04*s,.04*s,'d8c8a8',4,2);
   }
 }
 // Marcas no chão (chuva de sangue e onde ele vai mergulhar).
 for(const m of e.marks){const r=m.dive?2.4:1.6,k=m.dive?1:clamp(1-m.t/1.3,0,1);
   for(let i=0;i<12;i++){const a=i*TAU/12,b2=(i+1)*TAU/12;face([[m.x+Math.sin(a)*r,.05,m.z+Math.cos(a)*r],[m.x+Math.sin(b2)*r,.05,m.z+Math.cos(b2)*r],[m.x+Math.sin(b2)*r*.82,.05,m.z+Math.cos(b2)*r*.82],[m.x+Math.sin(a)*r*.82,.05,m.z+Math.cos(a)*r*.82]],Math.sin(clock*12)>0?'ff2040':'8a0a14',1)}
   if(!m.dive)face(Array.from({length:10},(_,i)=>[m.x+Math.sin(i*TAU/10)*r*.82*k,.045,m.z+Math.cos(i*TAU/10)*r*.82*k]),'5a0810',1);
 }
 // Sombra no chão quando ele voa.
 if(e.fly>.5){const fl=floorHeight(e.x,e.z)+.03;face(Array.from({length:10},(_,i)=>[e.x+Math.sin(i*TAU/10)*1.6,fl,e.z+Math.cos(i*TAU/10)*1.6]),'0a080c',1)}
 // (1.27) Aviso do ataque: bola crescendo na boca. Tonto pelo sino: estrelinhas de prata rodando na cabeça.
 if(e.act==='dracCharge'){const u=1-clamp(e.actT/(e.chargeT||.6),0,1),r=(.08+.32*u)*(e.dPhase>=5?1.4:1);
   blob(h[0],h[1],h[2],r,r,r,e.next==='fan'?(Math.sin(clock*30)>0?'ff3050':'c01030'):(Math.sin(clock*30)>0?'ffd070':'ff8a20'),8,4)}
 if(e.act==='dracStunned')for(let k=0;k<4;k++){const a=clock*5+k*TAU/4;blob(h[0]+Math.sin(a)*.6,h[1]+.7+Math.sin(clock*7+k)*.06,h[2]+Math.cos(a)*.6,.07,.07,.07,k%2?'e8f0ff':'b8bcc8',5,2)}
}
function campBossCastleLights(add){
 const e=mobs.find(m=>m.campKind==='dracula');
 if(e){const {h}=bossParts(e);add(h[0],h[1],h[2],e.dPhase>=5?'ff4020':'ff2040',5,.6)}
 const d=mobs.find(m=>m.campKind==='daughter');
 if(d&&d.act==='dagWind')add(d.x,1.4,d.z,'ff2040',5,.9);
 for(const r of campRockets)add(r.x,r.y,r.z,'ffa040',4,.9);
 if(camp.space==='tower')for(const b of scTowerBells)if(b.ring>0)add(b.x,4.4,b.z,'e8f0ff',7,b.ring);
}
// ---- Arena da torre (1.27): abrigos e sinos de prata ----
// Bola de fogo e leque param na pedra: se tem ameia caída entre a boca dele e o alvo, o tiro estoura nela.
function campCoverCut(h,x,z){
 const dx=x-h[0],dz=z-h[2],len=Math.hypot(dx,dz)||1,dir=[dx/len,0,dz/len];
 let best=len;
 for(const [cx,cz,w,d,hh] of scTowerCover){
   if(camp.space!=='tower')break;
   // corte simples do raio no chão com a caixa do pilar (2D): pilar no caminho, o tiro estoura nele
   const tx0=(cx-w/2-.2-h[0])/(dir[0]||1e-6),tx1=(cx+w/2+.2-h[0])/(dir[0]||1e-6),tz0=(cz-d/2-.2-h[2])/(dir[2]||1e-6),tz1=(cz+d/2+.2-h[2])/(dir[2]||1e-6);
   const tn=Math.max(Math.min(tx0,tx1),Math.min(tz0,tz1)),tf=Math.min(Math.max(tx0,tx1),Math.max(tz0,tz1));
   if(tn<tf&&tn>0&&tn<best&&hh>0)best=tn
 }
 return best<len?{x:h[0]+dir[0]*best,z:h[2]+dir[2]*best}:{x,z};
}
// Tiro num sino: ele balança, toca e solta um anel de luz de prata. Se o Conde está perto (voando ou não), fica tonto.
function campShootBells(){
 if(camp.space!=='tower')return;
 const o=[cam.x,cam.y,cam.z],dir=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
 const wall=rayBlock(o,dir);
 for(const b of scTowerBells){
   if(b.cd>0)continue;
   const d=ellipsoid(o,dir,[b.x,4.25,b.z],[.55,.6,.55]);
   if(!(d<wall&&d<40))continue;
   b.ring=1;b.cd=9;sfxCampAt('bell',b.x,b.z);addPunch(.02,0,0);
   fx.push({x:b.x,y:4.2,z:b.z,t:.9,life:.9,r:5,color:'e8f0ff',ring:true});
   const e=mobs.find(m=>m.campKind==='dracula');
   if(e&&e.act!=='dying'&&e.act!=='roar'&&Math.hypot(e.x-b.x,e.z-b.z)<5.5){
     e.act='dracStunned';e.actT=e.fly>1?3.4:1.6;e.volley=0;e.lunge=0;e.marks=e.marks.filter(k=>!k.dive);
     sound(70,.8,'sawtooth');tell('',.1);
   }
   return;
 }
}
function campTowerBellsTick(dt){for(const b of scTowerBells){b.ring=Math.max(0,b.ring-dt*.6);b.cd=Math.max(0,b.cd-dt)}}
function campDrawTowerBells(){
 for(const b of scTowerBells){
   const sw=Math.sin(clock*9)*.35*b.ring,ready=b.cd<=0,body=ready?'b8bcc8':'6a6c74',lip=ready?'d8dce8':'7a7c84';
   const hx=b.x,hy=4.9,hz=b.z,ax=Math.sin(sw)*.5;
   box(hx,hy-.12,hz,.05,.12,.05,'3a3840');
   blob(hx+ax*.6,hy-.42,hz,.26,.3,.26,body,8,4);blob(hx+ax*.9,hy-.68,hz,.36,.14,.36,lip,10,3);
   blob(hx+ax*1.3,hy-.86,hz,.07,.07,.07,'8a8a90',5,2);
   if(ready&&Math.sin(clock*2+b.a*3)>.85)blob(hx+.18,hy-.4,hz+.1,.04,.04,.04,'ffffff',4,2);
 }
}

// ---- Estatísticas e convite pro Solo ----
function campStatsTrack(dt){if(camp.on&&mode==='live'&&!camp.tutorial)camp.playTime=(camp.playTime||0)+dt}
function campShowStats(){
 // (1.35) Mais números (como no Solo) e o retrato do personagem numa pose que combina com o jeito de jogar.
 const t=Math.round(camp.playTime||0),mm=Math.floor(t/60),ss=String(t%60).padStart(2,'0'),st=(typeof HissUI!=='undefined'&&HissUI.stats())||{};
 const fav=Object.entries(st.byWeapon||{}).sort((a,b)=>b[1]-a[1])[0];
 const acc=st.shots>8?Math.round(st.hitShots/st.shots*100)+'%':'-';
 const rows=[['Tempo de campanha',mm+':'+ss],['Cobras mortas',String(kills)],['Chefes derrotados',String(bossesSlain)],['Onda alcançada',String(round)],
  ['Precisão',acc],['Arma favorita',fav?fav[0]+' · '+fav[1]:'-'],['Pontos ganhos',(st.earned||0).toLocaleString('pt-BR')],['Pontos gastos',(st.spent||0).toLocaleString('pt-BR')],
  ['Dano sofrido',String(Math.round(st.taken||0))],['Bebidas',String(st.drinks||0)],['Faca e chute',String(st.melee||0)],['Distância',(HissUI?.fmtDist?HissUI.fmtDist(st.dist||0):Math.round(st.dist||0)+' m')],
  ['Gravações achadas',camp.tapes.size+' de '+campTapes.length],['Pontos',points.toLocaleString('pt-BR')]];
 // perfil: os mesmos do Solo, mais "Relâmpago" pra quem fechou a campanha rápido
 let pr=null;try{pr=HissUI.profileOf(st,[{id:'speed',icon:'stamina',name:'Relâmpago',desc:'Atravessou a vila, a cripta e o castelo num piscar de olhos.',score:t>0&&t<1800?2.6-t/1800:0}])}catch{}
 let el=$('campStats');
 if(!el){document.body.insertAdjacentHTML('beforeend','<div id="campStats" hidden><small>FIM DA CAMPANHA</small><div class="stampWrap"><div class="stamp"><i>VILA VÍBORA</i><b>VILA SALVA</b><i>★ ★ ★</i></div></div><div class="cs-body"><div class="cs-hero"><canvas id="campPose" width="96" height="120" aria-hidden="true"></canvas><b id="campArch"></b><p id="campArchDesc"></p></div><dl></dl></div><div class="row"><button id="campSolo" type="button">Jogar o Solo</button><button id="campMenu" type="button">Voltar ao menu</button></div></div>');el=$('campStats')}
 el.querySelector('dl').innerHTML=rows.map(([k,v],i)=>'<dt style="--i:'+i+'">'+k+'</dt><dd style="--i:'+i+'">'+v+'</dd>').join('');
 if(pr){$('campArch').textContent=pr.main.name.toUpperCase();$('campArchDesc').textContent=pr.main.desc;try{heroRender($('campPose'),{pose:heroPoseFor(pr.main.id)})}catch(err){console.error('retrato',err)}}
 el.hidden=false;document.body.classList.add('campEnd');
 // (1.29) O selo: cai de cima, bate na tela (tremida e um baque) e o resto aparece depois.
 el.classList.remove('stamped');void el.offsetWidth;el.classList.add('stamped');
 setTimeout(()=>{if(el.hidden)return;sfxNamed('slam',.9,.8)||sound(70,.3,'square');sfxNamed('stone',.6,.7);document.body.classList.remove('stampHit');void document.body.offsetWidth;document.body.classList.add('stampHit')},430);
 if(document.pointerLockElement)document.exitPointerLock();
 held=touchFire=false;keys={};mode='over';document.body.dataset.state='campEnd';$('bossBar').hidden=true;bossHudKey='';
 $('campSolo').onclick=()=>{el.hidden=true;document.body.classList.remove('campEnd');setMode('intro');campaignNext=false;$('go').click()};
 $('campMenu').onclick=()=>{el.hidden=true;document.body.classList.remove('campEnd');setMode('intro')};
}
function installCastleBossHooks(wrapG){
 campLooks.daughter={body:'e8dcd8',bodyHurt:'ffd0d8',band:'5a0a14',belly:'f0e4e0',hood:'1a0a10',hoodFront:'5a0a14',mark:'ff2030',eye:'ff2030',crown:'c8ccd8'};
 campLooks.dracula={body:'2a2030',bodyHurt:'c8c0c8',band:'8a0a14',belly:'5a4a5a',hood:'14080c',hoodFront:'8a0a14',mark:'ff2040',eye:'ff2040',crown:'c9a048'};
 campBossNames.daughter='A FILHA DO DRÁCULA';campBossNames.dracula='O CONDE';
 wrapG('bossParts',orig=>function(e){
   if(e.campKind==='daughter')return campDaughterParts(e);
   if(e.campKind==='dracula')return campDraculaParts(e);
   return orig.apply(this,arguments);
 });
 // a barra do chefe mostra as 5 fases do Conde (a conta normal só vai até 3)
 wrapG('updateBossHud',orig=>function(){
   orig.apply(this,arguments);
   const b=mobs.find(m=>m.boss&&m.campKind==='dracula');if(!b||!b.dPhase)return;
   const t='FASE '+b.dPhase+' DE 5';if($('bossPhase').textContent!==t)$('bossPhase').textContent=t;
 });
 wrapG('bossThink',orig=>function(e,dt){
   if(e.campKind==='daughter')return campDagThink(e,dt);
   if(e.campKind==='dracula')return campDracThink(e,dt);
   return orig.apply(this,arguments);
 });
 wrapG('fire',orig=>function(press){if(camp.on&&campSpecialNow()==='rpg'){const c0=cool,r=campFireRocket(press);if(cool>c0)campShootBells();return r}const c0=cool,r=orig.apply(this,arguments);if(camp.on&&cool>c0){campShootBells();if(campSpecialNow()==='relic'&&weapon===2)campRelicBlast()}return r});
 wrapG('playShot',orig=>function(){if(camp.on&&campSpecialNow()==='relic'&&weapon===2){sfxCampAt('relicShot',cam.x,cam.z);return}return orig.apply(this,arguments)});
 // (1.27) Mirando com o RPG o tubo vai pro ombro direito (como o lança-chamas) e não tampa mais o meio da tela.
 wrapG('adsSide',orig=>function(){return camp.on&&campSpecialNow()==='rpg'?-.15:orig.apply(this,arguments)}); // (1.29) era .02 com giro .3: o tubo cruzava a tela torto
 wrapG('adsLift',orig=>function(){return camp.on&&campSpecialNow()==='rpg'?-.015:orig.apply(this,arguments)});
 wrapG('adsTurn',orig=>function(){return camp.on&&campSpecialNow()==='rpg'?0:orig.apply(this,arguments)});
 wrapG('reload',orig=>function(){const before=reloading,r=orig.apply(this,arguments);if(camp.on&&campSpecialNow()==='rpg'&&reloading>0&&!before){reloading*=2.6;reloadTotal*=2.6;stopReloadSound();campRpgReloadSfx(reloadTotal)}return r});
 wrapG('makeWeaponModel',orig=>function(age,p,h,bare){
   // (1.34) Modelo solto (Pack-a-Punch, caixa, avatar do co-op): a arma sai sem as mãos. E aqui não se usa
   // campSpecialNow(), que apagaria o RPG da mão enquanto a caixa desenha outra arma.
   if(bare){
     const k=camp.on?camp.specials?.[active]:null;
     if(k==='rpg'&&weapon===campSpecialBase.rpg){const dh=drawHand;drawHand=()=>{};try{campDrawRpgModel(age)}finally{drawHand=dh}return}
     if((k==='relic'||relicShow)&&weapon===campSpecialBase.relic){const r=campWithRelicColors(()=>orig.apply(this,arguments));campRelicOrnaments(layer.length);return r}
     return orig.apply(this,arguments);
   }
   if(camp.on&&campSpecialNow()==='rpg'){campDrawRpgModel(age);return}
   if(camp.on&&campSpecialNow()==='relic'){const r=campWithRelicColors(()=>orig.apply(this,arguments));campRelicOrnaments(layer.length);return r}
   return orig.apply(this,arguments);
 });
 wrapG('hud',orig=>function(){
   const r=orig.apply(this,arguments);
   if(camp.on&&camp.specials)for(const [i,k] of Object.entries(camp.specials)){
     const idx=+i,base=campSpecialBase[k],holds=idx===active?weapon===base:slots[idx]?.weapon===base;
     if(!holds){if(idx!==active)delete camp.specials[i];continue}
     if($('slot'+idx))$('slot'+idx).innerHTML='<kbd>'+(idx+1)+'</kbd>'+campSpecialName[k];
     if(idx===active)$('weapon').textContent=campSpecialName[k].toUpperCase();
   }
   return r;
 });
}
