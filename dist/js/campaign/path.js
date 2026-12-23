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
   campSay('A chave abriu o portão da Capela. O Pack-a-Punch e as alas do castelo destravaram.',6);
   campSay('Ela tem espaço pra mais três dentes. Cada coisa grande desta vila guarda um.',6);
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
   campSay('A chave está completa. O alçapão perto da fonte, na praça, tem a mesma fechadura.',6.5);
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
 if(s&&camp.stage==='seek'){if(s.door)add(s.mark[0],3,s.mark[1],'ffd25a',5,.6+.4*Math.sin(clock*6));else add(s.mark[0],.5,s.mark[1],'ffc84a',2.6,.35+.2*Math.sin(clock*3))}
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
// Duas correntes em X de um lado ao outro do portão, do lado de quem olha, e um cadeado grande no meio.
function campDrawLocks(){
 for(const s of campLockedSites()){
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
   const cyc=camp.peekT%5.2;
   if(d<20&&cyc-dt<.05&&cyc>=.05)sfxCampAt('peek',hx,hz);
   if(d<20&&cyc-dt<3.4&&cyc>=3.4)sfxCampAt('peekDuck',hx,hz);
   if(d<5.2&&!glory&&!campCut){
     const n={x:hx,z:hz+.55,type:miniId,hp:1,maxHp:1,phase:0,spit:9,spawnAt:clock-9,peek:true,staggered:99,staggerUsed:true,heading:Math.atan2(cam.x-hx,cam.z-hz)};
     mobs.push(n);camp.peekMob=n;sfxCampAt('peek',hx,hz);sound(520,.12,'square');sound(260,.22,'triangle');
   }
   return;
 }
 if(!e.glory){e.staggered=Math.max(e.staggered,2);e.x=hx;e.z=hz+.55;e.shove=0;e.leap=0}
 // Longe de novo: ela volta pro bueiro.
 if(d>9&&!e.glory){mobs=mobs.filter(m=>m!==e);camp.peekMob=null;sfxCampAt('peekDuck',hx,hz)}
}
function campPeekWake(){
 const s=campPathStep();if(!s)return;
 addPunch(.05,.04,.03);sound(55,1.2,'sawtooth');
 campStartEncounter(s.id);
 const boss=mobs.find(m=>m.campKind==='leaper');
 if(boss){boss.cdLeap=.9;boss.swarmT=2;boss.fury=10}
}
function campDrawPeek(){
 const [x,z]=campPathStep().mark;
 // Bueiro aberto: o buraco escuro, o aro de ferro e a tampa arrastada pro lado.
 const ring=(r,y,col,k=1)=>face(Array.from({length:12},(_,i)=>[x+Math.cos(i*TAU/12)*r,y,z+Math.sin(i*TAU/12)*r]),col,k);
 ring(.56,.014,'4a4a52');ring(.46,.016,'050404');
 const lx=x+.78,lz=z-.35;face(Array.from({length:12},(_,i)=>[lx+Math.cos(i*TAU/12)*.5,.03,lz+Math.sin(i*TAU/12)*.5]),'3a3a42',1);
 for(let k=-2;k<=2;k++){box(lx+k*.16,.03,lz,.04,.012,.7-Math.abs(k)*.12,'5a5a62');box(lx,.03,lz+k*.16,.7-Math.abs(k)*.12,.012,.04,'5a5a62')}
 if((camp.peekMob&&mobs.includes(camp.peekMob))||camp.peekDone)return;
 // Cabeça amarela subindo do buraco, olhando pros lados (pra ti, quando tu chega perto), e descendo de novo.
 const cyc=(camp.peekT||0)%5.2,up=cyc<.5?cyc/.5:cyc<3.4?1:cyc<3.9?1-(cyc-3.4)/.5:0;
 if(up<=0)return;
 const d=Math.hypot(cam.x-x,cam.z-z),toMe=Math.atan2(cam.x-x,cam.z-z),look=d<14?toMe+Math.sin(clock*3)*.25:Math.sin((camp.peekT||0)*1.4)*1.3;
 const top=-.2+up*.75;
 for(let k=0;k<6;k++){const y=-.25+k*(top+.25)/6,wob=Math.sin(clock*4+k)*.03;blob(x+wob,y,z+.05,.13,.1,.13,k%2?'f5ce52':'e8b83a',7,3);if(k%2)blob(x+wob+.1,y,z+.05,.03,.03,.03,'8a6a20',4,2)}
 const fx=Math.sin(look),fz=Math.cos(look),hx=x+fx*.08,hz=z+.05+fz*.08;
 blob(hx,top+.05,hz,.15,.11,.17,'f5ce52',8,4);blob(hx+fx*.06,top,hz+fz*.06,.11,.05,.11,'fff0a1',6,3);
 for(const sd of [-1,1]){const ex=hx+fx*.09+fz*sd*.08,ez=hz+fz*.09-fx*sd*.08;blob(ex,top+.11,ez,.03,.035,.03,'1a1410',5,2)}
 if(Math.sin(clock*7)>.4){const tx=hx+fx*.2,tz=hz+fz*.2;face([[hx+fx*.14,top+.02,hz+fz*.14],[tx+fz*.02,top+.02,tz-fx*.02],[tx-fz*.02,top+.02,tz+fx*.02]],'c02030',1)}
}
