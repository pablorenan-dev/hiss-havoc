'use strict';
// Modo história (1.27): o caminho pela vila. A Naja larga a chave velha; cada lugar trancado tem um chefe,
// e cada chefe dá um dente novo pra chave. Com os quatro dentes, a chave abre o alçapão da masmorra.
//  0 · chave velha (Naja, na praça) → abre a Capela e o Pack-a-Punch
//  1 · Posto (sudeste): crocodilo radioativo
//  2 · rua leste: o ninho da Mãe-Saltante e o enxame de filhotes
//  3 · Escola (sudoeste): a cobra-cérebro
// (1.27) O chefe cai e a chave (ou o dente) cai na hora, com tilintar. Ao pegar, a mão aparece segurando a chave,
// ela vai pro canto da tela (chave 3D girando, campaign/key-hud.js) e o próximo portão já abre. As ondas seguem
// rodando enquanto tu vai até lá. Os chefes novos ficam em
// campaign/path-bosses.js e os modelos deles em campaign/boss-models.js.

const campPathSteps=[
 {id:'croc',door:'Posto',x:12.3,z:-16.5,mark:[13.6,-16.5],place:'o Posto',at:'no Posto',where:'POSTO · SUDESTE',
   seek:'Chave: abre o portão do Posto, a sudeste da praça',
   fight:'Atira quando ele abrir a boca · sai do lodo verde',
   radio:['RÁDIO · …kshh… o tanque do posto vazou faz semanas. Tem uma coisa enorme morando naquele lodo verde.','A chave velha tem o desenho de uma bomba de gasolina. Serve no portão do Posto.']},
 {id:'ninho',door:null,x:17.6,z:-1.8,mark:[17.6,-1.8],place:'o ninho, na rua leste',at:'no ninho, na rua leste',where:'RUA LESTE',
   seek:'O ninho, na rua leste',
   fight:'Faz ela errar o salto e atira enquanto ela está presa · cuidado com os filhotes',
   radio:['RÁDIO · …tum… tum… alguma coisa mexe nos bueiros da rua leste.','']},
 {id:'cerebro',door:'Escola',x:-12.3,z:-16.5,mark:[-13.6,-16.5],place:'a Escola',at:'na Escola',where:'ESCOLA · SUDOESTE',
   seek:'Chave: abre o portão da Escola, a sudoeste da praça',
   fight:'Ela aprende pra que lado tu foge · muda o jeito de desviar e pula a onda',
   radio:['RÁDIO · …a voz que imitava a gente vinha da Escola. Do laboratório. Ela não imita mais: ela aprende.','Com três dentes, a chave abre o portão da Escola.']}
];
const campPathStep=()=>campPathSteps[camp.step]||null;
function campPathNextPlace(){const s=campPathStep();return s?s.place:'o alçapão'}
function campPathObjective(){const s=campPathStep();return s?s.seek:'A chave está completa · o alçapão perto da fonte, na praça'}
// (1.27) Sem dica de como lutar: o chefe ensina pelo jeito que se mexe, pelo som e pela luz.
function campPathFightHint(){return ''}
// Quando as ondas param: o rádio diz pra onde ir e a câmera mostra o lugar.
function campPathSeek(){
 const s=campPathStep();if(!s)return;
 for(const line of s.radio)if(line)campSay(line,6);
 tell('A CHAVE · '+s.where,3);
 campPlayPathReveal(s);
}
// Portões da vila na história: trancados, e só a chave abre o do próximo chefe (de graça).
function campPathDoorOffer(site,o){
 if(site.open>=1||site.opening||camp.tutorial)return;
 if(site.name!=='Posto'&&site.name!=='Escola'&&site.name!=='Beco')return;
 const s=campPathStep();
 if(s&&s.door===site.name&&camp.stage==='seek'){
   o.cost=0;o.name='Portão · '+site.name+' · usar a chave';o.desc='A chave encaixa. O chefe deste lugar dá o próximo dente.';o.status='';
   return;
 }
 o.status=site.name==='Beco'?'Trancado com corrente':camp.key<1?'Trancado · precisa da chave da Naja':'Trancado · a chave ainda não serve aqui';
}
function campPathFixtureOpened(site){
 const s=campPathStep();
 if(s&&s.door&&site.name===s.door&&site.opening&&camp.stage==='seek'){
   sound(900,.08,'square');sound(300,.2,'triangle');
   campStartEncounter(s.id);
 }
}
function campPathInteractables(list){
 const s=campPathStep();
 // Ninho: a saltante pequena do bueiro, quando já saiu e está tonta, aceita o glory kill também pelo E.
 const e=camp.peekMob;
 if(s&&!s.door&&camp.stage==='seek'&&e&&mobs.includes(e)&&!e.glory&&!glory)list.push({x:e.x,z:e.z,r:2.6,name:'Saltante pequena',desc:'Ela saiu do bueiro e cambaleia.',status:'',act:()=>startGlory(e)});
}
// ---- A chave: cai do chefe na hora, quica no chão e espera tu pegar ----
function campDropKey(x,z,id){
 let lx=x,lz=z;
 for(let r=0;r<6&&blocked(lx,lz,.45);r+=.5)for(let a=0;a<8;a++){const tx=x+Math.sin(a*TAU/8)*r,tz=z+Math.cos(a*TAU/8)*r;if(!blocked(tx,tz,.45)){lx=tx;lz=tz;break}}
 camp.keyDrop={x:lx,z:lz,fromX:x,fromZ:z,id,at:clock,bounces:0};camp.stage='key';
 // Tilintar de metal saindo do corpo.
 sound(2200,.05,'square');sound(1650,.07,'triangle');
 campObjective();
}
// Altura e posição da chave caindo (sai do corpo, faz um arco e quica duas vezes).
function campKeyFall(k){
 const u=clock-k.at,f=Math.min(1,u/.75),x=mix(k.fromX,k.x,f),z=mix(k.fromZ,k.z,f),g=floorHeight(k.x,k.z);
 let y;
 if(u<.75)y=g+2.6*(1-f)+2.2*f*(1-f)*2+.1;
 else if(u<1.05){const v=(u-.75)/.3;y=g+.1+.45*4*v*(1-v)}
 else if(u<1.25){const v=(u-1.05)/.2;y=g+.1+.15*4*v*(1-v)}
 else y=g+.12+(u>1.6?(.06+.06*Math.sin(clock*2.4))*Math.min(1,(u-1.6)/.6):0);
 return {x,y,z,rest:u>1.25};
}
function campPathUpdate(dt){
 const k=camp.keyDrop;
 if(camp.stage==='key'&&k){
   const u=clock-k.at;
   // Cada quique faz um "tink" diferente.
   for(const [t,f] of [[.75,1900],[1.05,2300],[1.25,2700]])if(u>=t&&k.bounces<[.75,1.05,1.25].indexOf(t)+1){k.bounces++;sound(f,.05,'square');sound(f*.75,.08,'triangle')}
   if(u>1&&Math.hypot(cam.x-k.x,cam.z-k.z)<1.7)campPickKey(k);
 }
 campPathBossesUpdate(dt);
}
function campPickKey(k){
 camp.keyDrop=null;
 camp.grab={at:clock,key:true};camp.keyPulse=clock;
 sound(660,.25,'triangle');sound(990,.35,'triangle');sound(1320,.5,'sine');
 hp=maxHP;grenades=Math.min(grenadeLimit(),grenades+1);
 if(k.id==='naja'){
   camp.key=1;
   const chapel=doors.find(d=>d.name==='Capela');if(chapel&&chapel.open<1)chapel.opening=true;
   tell('CHAVE VELHA',2.4);
   
   
   camp.stage='seek';campHud();campObjective();hud();
   // A cena do capítulo vem logo depois da mão guardar a chave; no fim dela, o rádio diz onde ela serve.
   campAfterGrab(()=>{if(camp.on&&camp.stage==='seek')campPlayKeyChapter(()=>{if(camp.stage==='seek')campPathSeek()})});
   return;
 }
 campPathBossDone(k.id);
}
// Espera a mão terminar de pegar e girar a chave (e mais um respiro) antes de qualquer cena:
// assim a animação aparece inteira e a câmera só sai depois.
function campAfterGrab(fn){
 const t0=clock;
 const tick=()=>{if(!camp.on)return;if(camp.grab&&camp.grab.key&&clock-t0<4){setTimeout(tick,80);return}
   const end=clock+.45;const wait=()=>{if(!camp.on)return;if(clock<end){setTimeout(wait,60);return}fn()};wait()};
 setTimeout(tick,80);
}
function campPathBossDone(id){
 camp.key=Math.min(4,camp.key+1);camp.step++;
 tell('DENTE NOVO NA CHAVE',2.4);
 campHud();hud();
 if(camp.key>=4&&!camp.cryptOpen){
   camp.cryptOpen=true;camp.stage='survival';
   
   camp.cryptChapterDue=true;campObjective();
 }else{
   camp.stage='seek';campObjective();
   campAfterGrab(()=>{if(camp.on&&camp.stage==='seek')campPathSeek()});
 }
}
// ---- Desenho e luzes ----
function campDrawKey(x,y,z,spin,col='f2c94c'){
 const a=spin,c=Math.cos(a),s=Math.sin(a),P=(u,v)=>[x+u*c,y+v,z+u*s];
 // Argola, haste e dentes, de frente pra câmera girando.
 for(let i=0;i<10;i++){const t0=i*TAU/10,t1=(i+1)*TAU/10;face([P(-.32+Math.cos(t0)*.16,Math.sin(t0)*.16),P(-.32+Math.cos(t1)*.16,Math.sin(t1)*.16),P(-.32+Math.cos(t1)*.1,Math.sin(t1)*.1),P(-.32+Math.cos(t0)*.1,Math.sin(t0)*.1)],col,1.1)}
 face([P(-.17,.03),P(.34,.03),P(.34,-.03),P(-.17,-.03)],col,1.1);
 for(const u of [.16,.28])face([P(u,-.03),P(u+.06,-.03),P(u+.06,-.12),P(u,-.12)],col,1.1);
}
function campDrawPath(){
 if(camp.keyDrop){
   const p=campKeyFall(camp.keyDrop);
   // No chão ela fica deitada e girando devagar; no ar, gira rápido.
   campDrawKey(p.x,p.y+(p.rest?.08:0),p.z,p.rest?clock*1.2:clock*9);
   if(p.rest)for(let k=0;k<3;k++){const h=.5+k*.7;face([[p.x-.04,h,p.z],[p.x+.04,h,p.z],[p.x+.04,h+.6,p.z],[p.x-.04,h+.6,p.z]],'ffe08a',.45-k*.12)}
 }
 const s=campPathStep();
 if(s&&camp.stage==='seek'){
   const [x,z]=s.mark,blink=Math.sin(clock*5)>0;
   if(!s.door)campDrawPeek();
   else{
     blob(x,3.35,z,.16,.16,.16,blink?'ffd25a':'5a4a3a',6,3);
     campDrawKey(x,2.6,z,clock*1.4,'ffd25a');
     for(let k=0;k<6;k++){const h=3.5+k*1.4;face([[x-.06,h,z],[x+.06,h,z],[x+.06,h+1,z],[x-.06,h+1,z]],'ffe08a',.7-k*.09)}
   }
 }
 campDrawPathBosses();
}
function campPathLights(add){
 if(camp.keyDrop){const p=campKeyFall(camp.keyDrop);add(p.x,p.y+.6,p.z,'ffd27a',3.6,.7+.2*Math.sin(clock*5))}
 const s=campPathStep();
 if(s&&camp.stage==='seek'){if(s.door)add(s.mark[0],3,s.mark[1],'ffd25a',5,.6+.4*Math.sin(clock*6));else if(!camp.peekDone){const l=camp.peekLift||.08,blink=((camp.peekT||0)%3.7)<.12;add(s.mark[0],.15,s.mark[1],'fff27a',1.8+l*1.2,blink?.15:.75-l*.3)}}
 campPathBossLights(add);
}

// ---- Portões trancados (1.27) ----
// Na história, o Posto e a Escola só se alcançam pelos portões deles: a Oficina (sudeste ↔ norte) fica
// trancada até o crocodilo cair, e a Subestação (sudoeste ↔ norte) até a cobra-cérebro cair. O Beco segue
// fechado. Assim não dá pra contornar o portão trancado comprando outro setor.
function campDistrictLock(district){
 if(!camp.on||camp.tutorial||!district||district.open>=1||district.opening)return '';
 const need=district.name==='Oficina'?'croc':district.name==='Subestação'?'cerebro':null;
 if(need&&!camp.done.has(need))return 'Trancado com corrente';
 return '';
}
// O que está trancado agora, pra desenhar corrente e cadeado: portões da vila e acessos dos setores.
function campLockedSites(){
 const out=[];
 if(!camp.on||camp.tutorial||camp.inCrypt||camp.space)return out;
 for(const d of doors){
   if(d.style||d.open>=1||d.opening)continue;
   const locked=d.name==='Beco'||d.name==='Posto'||d.name==='Escola'||(d.name==='Capela'&&camp.key<1);
   if(locked)out.push({x:d.x,z:d.z,along:d.w>d.d,len:Math.max(d.w,d.d),h:3});
 }
 for(const ds of districts)if(campDistrictLock(ds))for(const g of ds.gates)out.push({x:g.x,z:g.z,along:true,len:g.halfGate*2,h:2.65});
 return out;
}
// (1.29) Quando um portão trancado abre, o cadeado estala, as correntes escorregam e caem no chão.
let campLockSeen=null;const campLockFalls=[];
function campLockKey(s){return s.x.toFixed(1)+','+s.z.toFixed(1)}
function campLockWatch(list){
 if(!camp.on||camp.tutorial||camp.inCrypt||camp.space){campLockSeen=null;return}
 const now=new Map(list.map(s=>[campLockKey(s),s]));
 if(campLockSeen)for(const [k,s] of campLockSeen)if(!now.has(k)&&Math.hypot(cam.x-s.x,cam.z-s.z)<40){
   campLockFalls.push({...s,t0:clock,side:Math.sign(s.along?cam.z-s.z:cam.x-s.x)||1});sfxCampAt('unlock',s.x,s.z);
 }
 campLockSeen=now;
 for(let i=campLockFalls.length-1;i>=0;i--)if(clock-campLockFalls[i].t0>2.4)campLockFalls.splice(i,1);
}
function campDrawLockFall(s){
 const t=clock-s.t0,off=.2*s.side,P=(u,y,o=0)=>s.along?[s.x+u,y,s.z+off+o*s.side]:[s.x+off+o*s.side,y,s.z+u];
 const half=s.len*.46,y0=.45,y1=s.h-.5,fall=Math.max(0,t-.3),fade=t>1.9?1-(t-1.9)/.5:1;if(fade<=0)return;
 // cadeado: abre a haste, cai, quica uma vez e fica no chão
 const ly=Math.max(.1,1.11-4.9*Math.max(0,t-.18)**2),bounce=t>.65&&t<.95?Math.sin((t-.65)/.3*Math.PI)*.12:0;
 const [cx,,cz]=P(0,0,Math.min(.4,fall*.5));box(cx,ly+bounce,cz,s.along?.3:.14,.32*fade,s.along?.14:.3,'8a6a34');
 for(const dir of [-1,1]){
   const n=Math.max(8,Math.round(Math.hypot(half*2,y1-y0)/.19));
   for(let i=0;i<=n;i++){
     const k=i/n,u=(-half+k*half*2)*dir,y=y0+(y1-y0)*k-Math.sin(k*Math.PI)*.16;
     // cada elo escorrega pro meio e cai com gravidade; os de cima demoram um pouco mais
     const d=Math.max(0,fall-k*.25),yy=Math.max(.05+((i*7)%3)*.02,y-4.9*d*d),uu=u*(1-Math.min(1,d*1.6)*.35);
     const [x,,z]=P(uu,0,Math.min(.5,d*.6));
     box(x,yy-.045,z,.08,.06*fade,.08,i%2?'5e5a54':'77736b');
   }
 }
}
// Duas correntes em X de um lado ao outro do portão, do lado de quem olha, e um cadeado grande no meio.
function campDrawLocks(){
 const sites=campLockedSites();campLockWatch(sites);
 for(const s of campLockFalls)campDrawLockFall(s);
 for(const s of sites){
   const dx=cam.x-s.x,dz=cam.z-s.z;if(dx*dx+dz*dz>30*30)continue;
   const side=Math.sign(s.along?dz:dx)||1,off=.2*side;
   const P=(u,y)=>s.along?[s.x+u,y,s.z+off]:[s.x+off,y,s.z+u];
   const half=s.len*.46,y0=.45,y1=s.h-.5;
   for(const dir of [-1,1]){
     const n=Math.max(8,Math.round(Math.hypot(half*2,y1-y0)/.19));
     for(let i=0;i<=n;i++){
       const t=i/n,u=(-half+t*half*2)*dir,sag=Math.sin(t*Math.PI)*.16,y=y0+(y1-y0)*t-sag;
       const [x,yy,z]=P(u,y),odd=i%2;
       // elos alternados: um deitado, outro em pé, pra ler como corrente
       box(x,yy-.045,z,s.along?(odd?.13:.05):(odd?.05:.04),.09,s.along?(odd?.04:.05):(odd?.05:.13),odd?'5e5a54':'77736b');
     }
   }
   const [cx,cy,cz]=P(0,1.28);
   box(cx,cy-.17,cz,s.along?.3:.14,.32,s.along?.14:.3,'8a6a34');           // corpo do cadeado
   box(cx,cy-.17,cz+(s.along?side*.075:0),s.along?.24:.02,.26,s.along?.02:.24,'6e5228');
   for(const k of [-1,1]){const [ax,,az]=P(k*.09,0);box(ax,cy+.13,az,.04,.17,.04,'9a9a9e')} // haste
   const [tx,,tz]=P(0,0);box(tx,cy+.28,tz,s.along?.22:.04,.04,s.along?.04:.22,'9a9a9e');
   const [kx,,kz]=P(0,0);box(kx+(s.along?0:side*.08),cy-.12,kz+(s.along?side*.08:0),.05,.08,.05,'1a1410');     // fechadura
 }
}

// ---- Ninho (1.27): uma saltante pequena espia pelo bueiro da rua leste ----
// De longe ela sobe, olha pros lados e some de novo, com o chocalho do rabo no ferro. Chegando perto ela sai,
// tonta, pronta pro glory kill. Quando ela morre, a Mãe-Saltante acorda furiosa e a luta começa.
function campPeekOn(){const s=campPathStep();return !!(s&&!s.door&&camp.stage==='seek')}
function campPeekTick(dt){
 const e=camp.peekMob;
 if(!campPeekOn()){if(e){mobs=mobs.filter(m=>m!==e);camp.peekMob=null}return}
 const [hx,hz]=campPathStep().mark,d=Math.hypot(cam.x-hx,cam.z-hz);
 camp.peekT=(camp.peekT||0)+dt;
 // Espera o glory kill terminar antes de acordar a mãe (a cena não entra no meio da execução).
 if(e&&!mobs.includes(e)){if(glory)return;camp.peekMob=null;camp.peekDone=true;setTimeout(()=>{if(camp.on&&campPeekOn())campPeekWake()},700);return}
 if(camp.peekDone)return;
 if(!e){
   // Quanto mais perto, mais ela levanta a tampa; de vez em quando dá uma cutucada curiosa (a tampa pula e bate).
   const tgt=.06+.6*clamp((16-d)/(16-5.2),0,1);
   camp.peekNudgeT=(camp.peekNudgeT??2)-dt;camp.peekNudge=Math.max(0,(camp.peekNudge||0)-dt*2.4);
   if(camp.peekNudgeT<=0){camp.peekNudgeT=(d<9?.9:1.3)+Math.random()*2;if(d<24){camp.peekNudge=1;sfxCampAt('peekLid',hx,hz);if(d<13&&Math.random()<.5)sfxCampAt('peek',hx,hz)}}
   const nud=Math.sin(camp.peekNudge*Math.PI)*.22*(camp.peekNudge>0?1:0);
   camp.peekLift=mix(camp.peekLift??.08,tgt+nud,Math.min(1,dt*(nud>0?14:3)));
   if(d<5.2&&!glory&&!campCut){
     // (1.29) Ela não sai mais do bueiro: fica com a cabeça pra fora, tonta, esperando o pisão.
     const n={x:hx,z:hz,type:miniId,hp:1,maxHp:1,phase:0,spit:9,spawnAt:clock-9,peek:true,inHole:true,holeX:hx,holeZ:hz,staggered:99,staggerUsed:true,heading:Math.atan2(cam.x-hx,cam.z-hz)};
     campPeekHold(n,hx,hz);
     mobs.push(n);camp.peekMob=n;sfxCampAt('peek',hx,hz);sound(520,.12,'square');sound(260,.22,'triangle');
   }
   return;
 }
 if(!e.glory){e.staggered=Math.max(e.staggered,2);campPeekHold(e,hx,hz);e.shove=0;e.leap=0}
 else if(e.inHole){e.x=e.holdX;e.z=e.holdZ}
 // Longe de novo: ela volta pro bueiro.
 if(d>9&&!e.glory){mobs=mobs.filter(m=>m!==e);camp.peekMob=null;sfxCampAt('peekDuck',hx,hz)}
}
// A cabeça no meio do buraco, de frente pra ti; o corpo fica pra trás, embaixo da rua (o desenho corta o resto).
function campPeekHold(e,hx,hz){
 const s=breeds[miniId].size,dx=cam.x-hx,dz=cam.z-hz,d=Math.hypot(dx,dz)||1;
 e.heading=Math.atan2(dx,dz);e.x=e.holdX=hx-dx/d*.38*s+dx/d*.03;e.z=e.holdZ=hz-dz/d*.38*s+dz/d*.03;e.y=.26-1.19*s;
}
function campPeekWake(){
 const s=campPathStep();if(!s)return;
 addPunch(.05,.04,.03);sound(55,1.2,'sawtooth');
 campStartEncounter(s.id);
 const boss=mobs.find(m=>m.campKind==='leaper');
 if(boss){boss.cdLeap=.9;boss.swarmT=2;boss.fury=10}
}
const kk0=lift=>clamp((lift-.2)/.3,0,1);
// Amarelo dourado do filhote do bueiro (o amarelo claro dos filhotes vira limão com a luz da rua).
const campPeekGold={body:'d99412',belly:'efcf72'};
function campDrawPeek(){
 const [x,z]=campPathStep().mark;
 // (1.28) No bueiro mora um filhote da Mãe-Saltante (o mesmo modelo amarelo dos filhotes), com medo. De longe a
 // tampa fica quase fechada e só aparece a fresta com os olhinhos brilhando. Chegando perto ela põe a cabeça pra
 // fora, com a tampa torta em cima, olha pra cima, cutuca a tampa e treme um pouquinho.
 const ring=(r,y,col,k=1)=>face(Array.from({length:12},(_,i)=>[x+Math.cos(i*TAU/12)*r,y,z+Math.sin(i*TAU/12)*r]),col,k);
 ring(.56,.014,'4a4a52');ring(.46,.016,'050404');
 const dx=cam.x-x,dz=cam.z-z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,vx=-uz,vz=ux;
 const out=(camp.peekMob&&mobs.includes(camp.peekMob))||camp.peekDone;
 const lift=out?1:(camp.peekLift||.08),fear=out?0:clamp((12-d)/(12-5.2),0,1),nud=camp.peekNudge||0;
 // tremidinho de medo: leve, mais forte quanto mais perto (nada de espasmo)
 const shake=fear*.009,jx=Math.sin(clock*23)*shake,jz=Math.cos(clock*19)*shake*.6,jy=Math.abs(Math.sin(clock*23))*shake*.5;
 // a cobrinha: o modelo do filhote, de frente pra ti, com a cabeça no meio do buraco. O corpo fica pra
 // trás, embaixo do chão: tudo que sai do raio do buraco ou fica abaixo da rua não é desenhado.
 let headTop=.02,peekHeadStart=0,peekHeadEnd=0;
 if(!out){
   const B=breeds[miniId],s=B.size,ang=Math.atan2(dx,dz),hc=-.06+lift*.32+jy;headTop=hc+.21;
   const f={x:x-ux*.38*s+ux*.03+jx,z:z-uz*.38*s+uz*.03+jz,type:miniId,hp:1,maxHp:1,phase:Math.sin(clock*1.3)*.4,spit:99,spawnAt:clock-99,heading:ang,y:hc-1.19*s};
   const body=B.body,belly=B.belly;B.body=campPeekGold.body;B.belly=campPeekGold.belly;
   const start=layer.length;
   try{snake(f)}finally{B.body=body;B.belly=belly}
   // olha pra cima: inclina a cabeça pra trás (no eixo dela), mais quando cutuca a tampa
   const up=.18+.32*kk0(lift)+.12*Math.sin(Math.min(1,nud*1.4)*Math.PI*.5),piv=[x,hc-.08,z];
   xform(start,piv,0,-ang,0);xform(start,piv,up,ang,0);
   for(let i=layer.length-1;i>=start;i--){const v=layer[i].v;if(v.every(q=>q[1]<-.01)||v.some(q=>Math.hypot(q[0]-x,q[2]-z)>.43))layer.splice(i,1)}
   peekHeadStart=start;peekHeadEnd=layer.length;
   // de longe, os olhos brilham no escuro da fresta (e piscam de vez em quando)
   const P=parts(f),blink=((camp.peekT||0)%3.7)<.12;
   if(lift<.22&&!blink)for(const sd of [-1,1]){let q=rotate3(P.p(sd*.3+P.w,P.headY+.07,.86),piv,0,-ang,0);q=rotate3(q,piv,up,ang,0);blob(q[0],Math.max(q[1],.04),q[2],.045,.05,.04,'fff27a',5,2);blob(q[0]+ux*.02,Math.max(q[1],.04),q[2]+uz*.02,.014,.04,.014,'3a2a08',4,2)}
 }
 // tampa: presa na beirada de trás do aro, como uma escotilha, e apoiada no alto da cabeça dela. A inclinação sai
 // da própria cabeça desenhada: a tampa sobe o bastante pra passar por cima de todo pedaço da cabeça (com folga
 // pro lado que ela entorta), então a cabeça nunca atravessa a tampa, de nenhum ângulo. De longe, sem cabeça
 // pra fora, fica quase fechada, só com a fresta. Pula um pouco quando ela cutuca e treme junto com ela.
 const kk=kk0(lift),R=.5,roll=out?0:(.12*kk+Math.sin(clock*2.3)*.03*kk),hy=.03;
 let tilt=1.3,cxl=x-ux*.35,czl=z-uz*.35,cy=.05;
 if(!out){
   let need=.1;
   const hxB=x-ux*R,hzB=z-uz*R,side=Math.abs(Math.sin(roll))+.02;
   for(let i=peekHeadStart;i<peekHeadEnd;i++)for(const q of layer[i].v){
     const along=(q[0]-hxB)*ux+(q[2]-hzB)*uz,lat=Math.abs((q[0]-hxB)*vx+(q[2]-hzB)*vz);
     if(along>.05)need=Math.max(need,(q[1]-hy+.03+lat*side)/along);
   }
   tilt=Math.atan(need)+nud*.12+Math.abs(Math.sin(clock*23))*fear*.015;
   cxl=hxB+ux*R*Math.cos(tilt);czl=hzB+uz*R*Math.cos(tilt);cy=hy+R*Math.sin(tilt);
 }
 const lidPt=(a,b,upv=0)=>[cxl+ux*a*Math.cos(tilt)+vx*b*Math.cos(roll),cy+a*Math.sin(tilt)+b*Math.sin(roll)+upv,czl+uz*a*Math.cos(tilt)+vz*b*Math.cos(roll)];
 for(let i=0;i<14;i++){const t0=i*TAU/14,t1=(i+1)*TAU/14;
   face([lidPt(0,0),lidPt(Math.cos(t0)*R,Math.sin(t0)*R),lidPt(Math.cos(t1)*R,Math.sin(t1)*R)],'3a3a42',1);
   face([lidPt(0,0,.03),lidPt(Math.cos(t0)*R*.97,Math.sin(t0)*R*.97,.03),lidPt(Math.cos(t1)*R*.97,Math.sin(t1)*R*.97,.03)],'34343c',1)}
 // grade dos dois lados: de frente pra ti a tampa erguida mostra a parte de baixo
 for(const off of [.035,-.008])for(let k=-2;k<=2;k++){const w=.04,l=(.42-Math.abs(k)*.08);
   face([lidPt(k*.15-w/2,-l,off),lidPt(k*.15+w/2,-l,off),lidPt(k*.15+w/2,l,off),lidPt(k*.15-w/2,l,off)],'5a5a62',1);
   face([lidPt(-l,k*.15-w/2,off+.001),lidPt(l,k*.15-w/2,off+.001),lidPt(l,k*.15+w/2,off+.001),lidPt(-l,k*.15+w/2,off+.001)],'5a5a62',1)}
}
