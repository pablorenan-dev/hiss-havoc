'use strict';
// ---- A Vigília: as provas das alas, as relíquias e o Conde ----
// Carregado depois do castle.js e antes dos módulos do jogo. Só declarações: tudo roda depois que o jogo define o mundo.
// Cada ala tem uma prova que dá uma relíquia. Com as quatro nos pedestais, o Portão do Conde abre a Sala do Trono.
//   Biblioteca · Grimório: acertar os livros na ordem dos símbolos do púlpito (puzzle).
//   Cripta · Velório: a Condessa sai do sarcófago e só morre com a lanterna (mini-chefe).
//   Arsenal · Caçada: galeria de tiro contra o relógio (precisão). Dá as balas de prata.
//   Capela · Oferenda: ficar no círculo do altar perdendo vida enquanto as vampiras atacam (resistência).
// Durante uma prova (e na luta com o Conde) as cobras da vila recuam e voltam depois: só a prova te ataca.
const cryptTrialId=14,arsenalTrialId=15,chapelTrialId=16,libraryTrialId=17;
const relicKeys=['library','crypt','arsenal','chapel'];
// Página do Grimório: +25% na recuperação de stamina.
function staminaRecoveryMultiplier(){return relics.has('library')?1.25:1}
const relicInfo={
 library:{name:'Página do Grimório',color:'7ad0ff'},
 crypt:{name:'Anel da Condessa',color:'c27aff'},
 arsenal:{name:'Bala de Prata',color:'e8eef8'},
 chapel:{name:'Cálice Cheio',color:'ff3048'}
};
// Faixa pixelada de recompensa (a mesma intro das bebidas): cada relíquia ganha um id falso em offers/brews.
const relicBanner={
 library:{icon:'ammo',deep:'1a4a7a',tag:'+800 pontos e munição máxima',detail:'+25% recuperação de stamina'},
 crypt:{icon:'skull',deep:'4a1a6a',tag:'+500 pontos e um power-up'},
 arsenal:{icon:'bullets',deep:'5a6070',tag:'+30% de dano em vampiras e no Conde'},
 chapel:{icon:'heart',deep:'5a0712',tag:'Vida cheia · cálice vende power-up'}
};
function showRelicBanner(key){
 const id='relic_'+key,info=relicInfo[key],b=relicBanner[key];
 offers[id]={name:info.name};brews[id]={color:info.color,deep:b.deep,tag:[b.tag,b.detail].filter(Boolean).join('\n')};
 if(typeof HUD_PERK_ICON==='object')HUD_PERK_ICON[id]=b.icon;
 if(typeof showPerkIntro==='function')showPerkIntro(id);
}
const glyphKinds=['lua','morcego','caveira','serpente','cruz'];
// Placas dos livros na Biblioteca: posição, eixo horizontal (u) e normal (n) de cada placa.
const bookPlaques=[
 {x:-24.5,y:2.25,z:75.2,glyph:0,u:[0,1],n:[1,0]},
 {x:-31.5,y:1.55,z:71.2,glyph:1,u:[0,-1],n:[-1,0]},
 {x:-36.5,y:2.45,z:76.1,glyph:2,u:[0,1],n:[1,0]},
 {x:-43.1,y:1.7,z:71.6,glyph:3,u:[0,1],n:[1,0]},
 {x:-37.5,y:2.15,z:71.4,glyph:4,u:[0,-1],n:[-1,0]}
];
const lectern={x:-22.8,z:67.4};
const cryptTomb={x:-32,z:92},hunterBell={x:22.4,z:79.4},offeringCircle={x:31,z:95.2,r:1.8};
// Lugares por onde o círculo da oferenda anda durante a prova (corredor e cantos livres da Capela).
const offeringSpots=[[31,95.2],[31,88.4],[24.6,96.6],[37.4,96.6],[31,85.2]];
// Alvos da Caçada: paredes do Arsenal, cada um com a normal virada pra dentro da sala.
const huntTargets=[
 [24,2.2,82.12,0,-1],[28.4,1.4,82.12,0,-1],[35.6,2.6,82.12,0,-1],[41,1.6,82.12,0,-1],
 [44.38,2.1,68.4,-1,0],[44.38,1.4,73.6,-1,0],[44.38,2.5,80,-1,0],
 [29.6,2.3,65.18,0,1],[36,1.5,65.18,0,1],[41.2,2.6,65.18,0,1],
 [19.36,2.3,66.6,1,0],[19.36,1.8,78.8,1,0]
].map(([x,y,z,nx,nz])=>({x,y,z,nx,nz}));
const countCoffins=[{x:-11,z:99.6},{x:11,z:99.6},{x:-11.4,z:94.6},{x:11.4,z:94.6}];
const relicPedestals={library:[-5.7,87.3],crypt:[-4.5,87.3],arsenal:[4.5,87.3],chapel:[5.7,87.3]};

let relics=new Set(),trial=null,trialRest={},silverRounds=false,countSlain=false,countFight=false,countIntro=0;
let book={seq:[0,1,2],step:0,lit:[],wrong:0,shuffle:0},bats=[],bloodRain=[],vigilHudKey='',bossNameKey='';
let daggerLabel=null;

// ---------- Símbolos ----------
// Cada símbolo é feito só de peças convexas (o rasterizador desenha em leque).
function glyphShapes(kind){
 const s=[];
 if(kind==='lua'){
   const rows=8;
   for(let i=0;i<rows;i++){
     const v0=-.44+i*.88/rows,v1=v0+.88/rows;
     const out=v=>-Math.sqrt(Math.max(0,.2025-v*v)),inn=v=>Math.abs(v)>=.38?out(v):.16-Math.sqrt(Math.max(0,.1444-v*v));
     s.push([[out(v0),v0],[inn(v0),v0],[inn(v1),v1],[out(v1),v1]]);
   }
 }else if(kind==='morcego'){
   s.push([[0,.2],[.1,.04],[0,-.24],[-.1,.04]]);
   for(const k of [-1,1]){
     s.push([[k*.08,.1],[k*.5,.24],[k*.32,-.06]]);
     s.push([[k*.08,.1],[k*.32,-.06],[k*.1,-.1]]);
     s.push([[k*.02,.18],[k*.1,.3],[k*.1,.1]]);
   }
 }else if(kind==='caveira'){
   const ring=[];for(let i=0;i<8;i++){const a=i/8*TAU+Math.PI/8;ring.push([Math.cos(a)*.34,.08+Math.sin(a)*.32])}
   s.push(ring);
   s.push([[-.2,-.16],[.2,-.16],[.16,-.42],[-.16,-.42]]);
 }else if(kind==='serpente'){
   const pts=[[-.36,-.36],[.3,-.18],[-.3,.04],[.3,.22],[-.06,.38]];
   for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i];s.push([[a,b-.07],[c,d-.07],[c,d+.07],[a,b+.07]])}
   s.push([[-.06,.3],[.12,.46],[-.2,.46]]);
 }else{
   s.push([[-.07,.46],[.07,.46],[.07,-.46],[-.07,-.46]]);
   s.push([[-.3,.2],[.3,.2],[.3,.06],[-.3,.06]]);
 }
 return s;
}
const glyphCache={};
// Desenha um símbolo num plano vertical. u e n são vetores no chão (x,z).
function glyph(kind,x,y,z,u,n,size,color,k=1.2,offset=0){
 const shapes=glyphCache[kind]??=glyphShapes(kind);
 for(const shape of shapes)face(shape.map(([a,b])=>[x+u[0]*a*size+n[0]*offset,y+b*size,z+u[1]*a*size+n[1]*offset]),color,k,true);
 if(kind==='caveira'){
   const dark=(a,b,w,h)=>face([[a-w,b+h],[a+w,b+h],[a+w,b-h],[a-w,b-h]].map(([p,q])=>[x+u[0]*p*size+n[0]*(offset+.01),y+q*size,z+u[1]*p*size+n[1]*(offset+.01)]),'1a0e14',1,true);
   dark(-.13,.08,.08,.08);dark(.13,.08,.08,.08);dark(0,-.08,.03,.05);
 }
}

// ---------- Geometria fixa ----------
function buildVigil(){
 // Púlpito do grimório na entrada da Biblioteca.
 box(lectern.x,0,lectern.z,.7,.18,.7,'3a2a22');box(lectern.x,.18,lectern.z,.22,1,.22,'4a3328');
 face([[lectern.x-.45,1.15,lectern.z-.5],[lectern.x-.45,1.15,lectern.z+.5],[lectern.x+.2,1.45,lectern.z+.5],[lectern.x+.2,1.45,lectern.z-.5]],'4a3328',1.05);
 face([[lectern.x-.38,1.2,lectern.z-.42],[lectern.x-.38,1.2,lectern.z+.42],[lectern.x+.14,1.46,lectern.z+.42],[lectern.x+.14,1.46,lectern.z-.42]],'e6dcc0',1);
 hitbox(lectern.x,lectern.z,.7,.7,1.5);
 addLight(lectern.x,2.4,lectern.z,'5aa8ff',6,.7);
 // Moldura de cada placa nos livros.
 for(const p of bookPlaques){
   box(p.x+p.n[0]*-.02,p.y-.32,p.z+p.n[1]*-.02,Math.abs(p.u[0])*.66+.06,.64,Math.abs(p.u[1])*.66+.06,'6a5030');
 }
 labels.push({x:lectern.x,y:3.55,z:lectern.z,text:'GRIMÓRIO DO CONDE',range:9});
 shops.push({x:lectern.x,z:lectern.z,id:libraryTrialId});

 // Sarcófago da Condessa, no meio da Cripta.
 const {x:tx,z:tz}=cryptTomb;
 box(tx,0,tz,2.2,.3,3.4,'4a4456');box(tx,.3,tz,1.7,.95,2.9,'5e586a');box(tx,1.25,tz,1.85,.22,3.05,'6f687d');
 blob(tx,1.55,tz,.42,.2,1.05,'8a83a0',8,3);blob(tx,1.72,tz-.95,.22,.18,.2,'8a83a0',6,3);
 for(const s of [-1,1])box(tx+s*.86,.55,tz,.04,.5,2.4,'c9a048');
 hitbox(tx,tz,2.2,3.4,1.8);
 for(const [dx,dz] of [[-1.7,-1.9],[1.7,-1.9],[-1.7,1.9],[1.7,1.9]])candelabra(tx+dx,tz+dz,'c27aff',.55);
 labels.push({x:tx,y:2.9,z:tz,text:'SARCÓFAGO DA CONDESSA',range:9});
 shops.push({x:tx,z:tz,id:cryptTrialId});

 // Sino do caçador no Arsenal.
 const {x:bx,z:bz}=hunterBell;
 for(const s of [-1,1]){box(bx+s*.8,0,bz,.16,2.6,.16,'3a2a22')}
 box(bx,2.6,bz,1.9,.16,.2,'3a2a22');
 blob(bx,2.15,bz,.34,.4,.34,'b08a3a',8,4);box(bx,1.7,bz,.66,.08,.66,'8a6a2a');blob(bx,1.62,bz,.07,.07,.07,'4a3a20',5,3);
 hitbox(bx,bz,1.9,.4,2.7);
 labels.push({x:bx,y:3.25,z:bz,text:'SINO DO CAÇADOR',range:9});
 shops.push({x:bx,z:bz,id:arsenalTrialId});
 for(const t of huntTargets)box(t.x-t.nx*.03,t.y-.06,t.z-t.nz*.03,t.nx?.06:.2,.12,t.nz?.06:.2,'3a2a22');

 // Círculo da oferenda na Capela.
 labels.push({x:offeringCircle.x,y:2.2,z:offeringCircle.z,text:'OFERENDA DE SANGUE',range:8});
 shops.push({x:offeringCircle.x,z:offeringCircle.z,id:chapelTrialId});

 // Pedestais das relíquias na frente do Portão do Conde.
 for(const key of relicKeys){
   const [x,z]=relicPedestals[key];
   box(x,0,z,.62,.2,.62,'4a4456');box(x,.2,z,.42,.95,.42,'5e586a');box(x,1.15,z,.56,.12,.56,'c9a048');
   hitbox(x,z,.6,.6,1.3);
 }
 // Mais dois caixões na Sala do Trono: o Conde se esconde em um dos quatro.
 for(const s of [-1,1])coffin(s*11.4,94.6,'throne');
}

// ---------- Estado ----------
function initVigil(){
 offers[libraryTrialId]={name:'Grimório do Conde',cost:0,price:'prova',desc:'Abre o grimório. Quatro símbolos flutuam sobre o púlpito, com 1 a 4 pontinhos embaixo: acha nas estantes os livros com esses símbolos e atira nas placas nessa ordem. Errou? Saem morcegos, os símbolos trocam e tu perde 6 s. 50 s, sem sair da Biblioteca. Dá a Página do Grimório.'};
 offers[cryptTrialId]={name:'Velório da Condessa',cost:0,price:'prova',desc:'Abre o sarcófago. A Condessa acorda e só morre se tu queimar ela com a lanterna, senão regenera. Não sai da cripta. Dá o Anel da Condessa.'};
 offers[arsenalTrialId]={name:'Caçada no Arsenal',cost:0,price:'prova',desc:'Toca o sino. Alvos com o brasão do Conde aparecem nas paredes por poucos segundos: acerta 14 em 35 s, e eles somem cada vez mais rápido. Dá a Bala de Prata (+30% de dano em vampiras e no Conde).'};
 offers[chapelTrialId]={name:'Oferenda de Sangue',cost:0,price:'prova',desc:'Fica dentro do círculo: ele bebe tua vida e enche o cálice. O círculo escorre pra outro canto (segue a marca vermelha), cai chuva de sangue nele e as vampiras bebem a oferenda se entrarem. Dá o Cálice Cheio e libera o cálice de power-ups.'};
 const hudEl=document.createElement('div');hudEl.id='vigil';hudEl.hidden=true;hudEl.setAttribute('aria-live','polite');
 document.getElementById('arena')?.appendChild(hudEl);
 // Ganchos: embrulha funções do jogo (mesmo jeito do interface.js) pra não mexer no código das ondas.
 const wrap=(name,fn)=>{const orig=window[name];if(typeof orig==='function')window[name]=fn(orig)};
 wrap('spawn',orig=>function(){
   if(trial?.horde||countFight)return false;
   if(inCastle(cam.x,cam.z)&&mobs.length>=castleMobCap())return false;
   return orig.apply(this,arguments);
 });
 wrap('summonBoss',orig=>function(){return trial?.horde||countFight?false:orig.apply(this,arguments)});
 wrap('bossThink',orig=>function(e,dt){return e.count?countThink(e,dt):orig.apply(this,arguments)});
 wrap('bossParts',orig=>function(e){return e.count?countParts(e):orig.apply(this,arguments)});
 wrap('drawBoss',orig=>function(e){return e.count?drawCount(e):orig.apply(this,arguments)});
 wrap('damageBoss',orig=>function(e,qty,instant,impact){return e.count?damageCount(e,qty,instant,impact):orig.apply(this,arguments)});
 wrap('damage',orig=>function(e,qty,instant,...rest){
   if(e&&!e.boss&&e.type===vampId){
     if(silverRounds)qty*=1.3;
     // Insta-kill não apaga a Condessa: vira dano triplo.
     if(e.condessa&&instant){instant=false;qty=Math.max(qty,1)*3}
     // A Condessa aguenta rajada: no escuro quase não sente, e cada janela curta tem um teto de dano
     // (um tiro de escopeta com Pack-a-Punch não derruba mais ela de uma vez).
     if(e.condessa&&!demoMode&&spawnProgress(e)>=1&&!(e.mist>0)){
       const lit=e.lit>0;
       if(clock-(e.burstAt??-9)>.3){e.burstAt=clock;e.burstDmg=0}
       const room=e.maxHp*(lit?.08:.02)-e.burstDmg;
       qty=Math.min(qty*(lit?1:.35),Math.max(0,room));
       if(!lit&&!e.darkHint){e.darkHint=true;tell('No escuro a Condessa quase não sente · lanterna nela (F)',2.2)}
       if(qty<=0)return false;
       e.burstDmg+=qty;
     }
   }
   return orig.call(this,e,qty,instant,...rest);
 });
 wrap('updateBossHud',orig=>function(){
   orig.apply(this,arguments);
   const boss=mobs.find(e=>e.boss),name=boss?.count?'O CONDE':'NAJA RAINHA';
   if(name!==bossNameKey){bossNameKey=name;const el=document.querySelector('#bossBar .boss-head b');if(el)el.textContent=name}
 });
}
// Dentro do castelo cabem menos cobras ao mesmo tempo que na vila.
// Usa o aliveCap() do rebalanceamento quando existir.
const castleMobCap=()=>{const base=Math.min(14,8+Math.floor(round/3));return typeof aliveCap==='function'?Math.min(base,Math.ceil(aliveCap(round)*.65)):base};
function resetVigil(){
 relics=new Set();trial=null;trialRest={};silverRounds=countSlain=countFight=false;countIntro=0;
 offeringCircle.x=offeringSpots[0][0];offeringCircle.z=offeringSpots[0][1];
 book={seq:shuffleSeq(),step:0,lit:[],wrong:0,shuffle:0};bats=[];bloodRain=[];vigilHudKey='';
 offers[daggerId].cost=3000;if(daggerLabel)daggerLabel.text='ADAGA DO DRÁCULA · O CONDE GUARDA';
 if(bloodGate)bloodGate.label.text=countGateLabel();
}
function shuffleSeq(){const pool=[0,1,2,3,4];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}return pool.slice(0,4)}
const countGateLabel=()=>countSlain?'SALA DO TRONO':'PORTÃO DO CONDE · '+relics.size+'/4 RELÍQUIAS';
function gainRelic(key){
 if(relics.has(key))return;
 relics.add(key);
 if(bloodGate)bloodGate.label.text=countGateLabel();
 const [x,z]=relicPedestals[key];
 tell('RELÍQUIA '+relics.size+'/4 · '+[relicBanner[key].tag,relicBanner[key].detail].filter(Boolean).join('\n'),3.2);showRelicBanner(key);
 sound(523,.3,'triangle');sound(784,.4,'triangle');sound(1046,.6,'sine');
 fx.push({x:cam.x,y:1,z:cam.z,t:.8,life:.8,r:2.4,color:relicInfo[key].color,ring:true});
 fx.push({x,y:1.6,z,t:.6,life:.6,r:1.2,color:relicInfo[key].color});
 if(relics.size===4)setTimeout(()=>{if(mode==='live')tell('AS QUATRO RELÍQUIAS · o Portão do Conde te espera no Salão Nobre',3.4)},3100);
 hud();
}
// O sino da vigília: as cobras da vila afundam e voltam pra fila da onda.
function banishHorde(){
 let count=0;
 for(const e of [...mobs]){
   if(e.boss||e.trial)continue;
   mobs.splice(mobs.indexOf(e),1);spawnLeft++;count++;
   fx.push({x:e.x,y:(e.y??0)+.3,z:e.z,t:.5,life:.5,r:1,color:'8a5ab0',ring:true});
 }
 sound(196,1.4,'sine');sound(392,1,'triangle');sound(98,1.6,'sine');
 return count;
}
function startTrial(kind,data){
 const gone=banishHorde();
 trial={kind,t:0,horde:true,...data};
 if(gone)setTimeout(()=>{if(trial?.kind===kind&&mode==='live'&&trial.t<3)tell('O SINO DA VIGÍLIA · as cobras da vila recuaram',1.8)},2400);
}
function endTrial(won){
 const kind=trial?.kind;
 for(const e of [...mobs])if(e.trial&&!e.condessa&&!won){
   mobs.splice(mobs.indexOf(e),1);fx.push({x:e.x,y:(e.y??0)+.4,z:e.z,t:.4,life:.4,r:1,color:'8a5ab0',ring:true});
 }
 if(kind==='library'&&!won){book.step=0;book.lit=[];book.shuffle=0}
 if(kind==='chapel'){offeringCircle.x=offeringSpots[0][0];offeringCircle.z=offeringSpots[0][1]}
 if(!won&&kind){
   for(const e of [...mobs])if(e.condessa){mobs.splice(mobs.indexOf(e),1);fx.push({x:e.x,y:1,z:e.z,t:.6,life:.6,r:1.6,color:'c27aff'})}
   trialRest[kind]=clock+15;
   sound(140,.6,'sawtooth');
 }
 trial=null;hud();
}
// Uma cobra da prova: sai de um ponto da sala, longe o bastante do jogador.
function trialSpawn(points,type,extra={}){
 const options=points.filter(p=>Math.hypot(p.x-cam.x,p.z-cam.z)>5.5&&!mobs.some(e=>Math.hypot(p.x-e.x,p.z-e.z)<1.4));
 if(!options.length)return null;
 const p=options[Math.floor(Math.random()*options.length)];
 const health=Math.round(snakeHealth(type,round)*(extra.mult||1)*2)/2;
 const mob={x:p.x,z:p.z,type,hp:health,maxHp:health,phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock,trial:true,...extra};
 delete mob.mult;mobs.push(mob);return mob;
}
const roomPoints=zone=>spawnPoints.filter(p=>p.zone===zone);
const inCrypt=(x,z)=>x<-19.3&&z>82.8;
const inLibrary=(x,z)=>x<-19.3&&z<82.2&&z>castleEdge;
const inArsenal=(x,z)=>x>19.3&&z<82.2&&z>castleEdge;
const inChapel=(x,z)=>x>19.3&&z>82.8;
const inThrone=(x,z)=>Math.abs(x)<13&&z>88.7;
const najaAlive=()=>mobs.some(e=>e.boss&&!e.count)||bossPending>0;

// ---------- Compras e status ----------
function vigilBuy(id){
 if(id===daggerId&&!countSlain){tell('O Conde guarda a adaga · derrota ele');return true}
 if(id===chaliceId&&!relics.has('chapel')){tell('O cálice está vazio · faz a Oferenda de Sangue');return true}
 if(id!==cryptTrialId&&id!==arsenalTrialId&&id!==chapelTrialId&&id!==libraryTrialId)return false;
 const status=vigilStatus(id);
 if(status){tell(status);return true}
 if(id===libraryTrialId){
   book.seq=shuffleSeq();book.step=0;book.lit=[];book.shuffle=0;book.wrong=0;
   startTrial('library',{leave:0,limit:50});
   tell('GRIMÓRIO · atira nos livros na ordem 1, 2, 3, 4 dos símbolos',3);
   sound(392,1,'triangle');sound(587,.8,'sine');sound(196,1.2,'sine');
 }else if(id===cryptTrialId){
   startTrial('crypt',{leave:0,call:8});
   const health=Math.round(snakeHealth(vampId,Math.max(round,8))*16);
   const queen={x:cryptTomb.x+2.4,z:cryptTomb.z,type:vampId,hp:health,maxHp:health,elite:true,condessa:true,trial:true,phase:0,spit:2,spawnAt:clock,mistCool:4};
   mobs.push(queen);trial.queen=queen;
   fx.push({x:cryptTomb.x,y:1.4,z:cryptTomb.z,t:.9,life:.9,r:2.2,color:'c27aff'});
   tell('A CONDESSA ACORDOU · queima ela com a lanterna',3);
   sound(70,1.2,'sawtooth');sound(105,.9,'triangle');sound(1400,.4,'sine');
 }else if(id===arsenalTrialId){
   startTrial('arsenal',{hits:0,goal:14,limit:35,live:[],next:1.2,harass:5});
   tell('CAÇADA · acerta 14 alvos em 35 s',2.6);
   sound(660,1.2,'sine');sound(990,.9,'sine');sound(330,1.4,'triangle');
 }else{
   startTrial('chapel',{fill:0,limit:90,call:3,spot:0,move:9,next:-1,rain:5.5,drinkHint:false});
   tell('OFERENDA · fica no círculo, segue ele e não deixa as vampiras beberem',3);
   sound(110,1,'sawtooth');sound(220,.8,'triangle');
 }
 return true;
}
function vigilStatus(id){
 if(id===daggerId)return countSlain?(perks.has(daggerId)?'Na tua mão':''):'Derrota o Conde';
 if(id===chaliceId&&!relics.has('chapel'))return 'Vazio · faz a oferenda';
 const kind=id===libraryTrialId?'library':id===cryptTrialId?'crypt':id===arsenalTrialId?'arsenal':id===chapelTrialId?'chapel':'';
 if(!kind)return '';
 if(relics.has(kind))return 'Relíquia conquistada';
 if(trial)return trial.kind===kind?'Em andamento':'Termina a outra prova';
 if(najaAlive())return 'A Naja Rainha está acordada';
 if(countFight)return 'O Conde está acordado';
 if((trialRest[kind]||0)>clock)return 'Descansando · '+Math.ceil(trialRest[kind]-clock)+' s';
 return '';
}

// ---------- Tiros (chamado pelo shootSigils no começo de cada disparo) ----------
// Devolve true quando o tiro acertou algo da vigília.
function shootVigil(origin,d,wallAt){
 const hitAt=(x,y,z,r)=>{const t=ellipsoid(origin,d,[x,y,z],r);return t<70&&t<=wallAt+.35?t:Infinity};
 // Morcegos do Conde (e do grimório).
 let best=Infinity,bat=null;
 for(const b of bats){const t=hitAt(b.x,b.y,b.z,[.42,.34,.42]);if(t<best){best=t;bat=b}}
 if(bat){
   bats.splice(bats.indexOf(bat),1);points+=10*pointScale();
   fx.push({x:bat.x,y:bat.y,z:bat.z,t:.3,life:.3,r:.45,color:'ff3048'});
   sound(1500,.06,'square');hud();return true;
 }
 // Caixões da Sala do Trono enquanto o Conde está escondido.
 const count=mobs.find(e=>e.count);
 if(count?.hidden){
   for(let i=0;i<countCoffins.length;i++){
     const c=countCoffins[i];
     if(count.spent?.has(i))continue;
     if(hitAt(c.x,.5,c.z,[1,.6,1.4])===Infinity)continue;
     if(i===count.coffin)countBurst(count,true);
     else{
       count.spent.add(i);
       trialSpawn([c],vampId,{});
       fx.push({x:c.x,y:.8,z:c.z,t:.5,life:.5,r:1.2,color:'8a5ab0'});
       tell('Caixão errado · uma vampira acordou',1.4);sound(180,.4,'sawtooth');
     }
     return true;
   }
 }
 // Grimório: as cinco placas da Biblioteca.
 if(trial?.kind==='library'&&book.shuffle<=0&&inLibrary(cam.x,cam.z)){
   for(const p of bookPlaques){
     if(book.lit.includes(p.glyph))continue;
     if(hitAt(p.x,p.y,p.z,[.36,.36,.36])===Infinity)continue;
     if(p.glyph===book.seq[book.step]){
       book.lit.push(p.glyph);book.step++;
       fx.push({x:p.x+p.n[0]*.2,y:p.y,z:p.z+p.n[1]*.2,t:.35,life:.35,r:.6,color:'ffd27a'});
       sound(660+book.step*220,.25,'triangle');
       if(book.step>=book.seq.length){
         endTrial(true);gainRelic('library');points+=800*pointScale();
         drops.push({x:lectern.x-1.2,z:lectern.z+.4,time:26,kind:'ammo'});
       }else tell('O grimório aceitou · '+book.step+'/'+book.seq.length,1.2);
     }else{
       book.step=0;book.lit=[];book.wrong=.8;book.shuffle=1.6;
       fx.push({x:p.x,y:p.y,z:p.z,t:.4,life:.4,r:.8,color:'ff3048'});
       trial.t+=6;
       tell('ORDEM ERRADA · o grimório soltou os morcegos · -6 s',2);
       sound(120,.6,'sawtooth');sound(90,.7,'square');
       spawnBats(lectern.x,2.6,lectern.z,3+Math.min(3,Math.floor(round/8)));
     }
     return true;
   }
 }
 // Alvos da Caçada.
 if(trial?.kind==='arsenal'){
   for(const target of trial.live){
     const t=huntTargets[target.i],pop=Math.min(1,target.t/.18);
     if(pop<.6||hitAt(t.x+t.nx*.1,t.y,t.z+t.nz*.1,[.72,.72,.72])===Infinity)continue;
     trial.live.splice(trial.live.indexOf(target),1);trial.hits++;
     points+=40*pointScale();
     fx.push({x:t.x+t.nx*.2,y:t.y,z:t.z+t.nz*.2,t:.35,life:.35,r:.7,color:'ffd27a'});
     sound(1200+trial.hits*40,.12,'square');sound(1800,.1,'sine');
     if(trial.hits>=trial.goal){
       silverRounds=true;endTrial(true);gainRelic('arsenal');
       setTimeout(()=>{if(mode==='live')tell('BALAS DE PRATA · +30% de dano em vampiras e no Conde',3)},3100);
       drops.push({x:hunterBell.x+1.4,z:hunterBell.z-1.2,time:26,kind:'ammo'});
     }else tell('ALVO · '+trial.hits+'/'+trial.goal,.7);
     hud();return true;
   }
 }
 return false;
}

// ---------- Morcegos e chuva de sangue ----------
function spawnBats(x,y,z,n){
 for(let i=0;i<n;i++){
   const a=i/n*TAU+Math.random()*.6;
   bats.push({x:x+Math.sin(a)*.4,y:y+Math.random()*.4,z:z+Math.cos(a)*.4,vx:Math.sin(a)*4,vy:1.5+Math.random(),vz:Math.cos(a)*4,t:0,life:9,phase:Math.random()*6});
 }
 sound(1700,.18,'square');sound(1300,.22,'square');
}
function updateBats(dt){
 for(const b of bats){
   b.t+=dt;b.phase+=dt*22;
   const tx=cam.x-b.x,ty=cam.y-.25-b.y,tz=cam.z-b.z,dist=Math.hypot(tx,ty,tz)||.01;
   const swirl=b.t<.8?0:1,speed=Math.min(1,b.t/.6)*(5.6+Math.min(2,round*.06));
   const wob=Math.sin(b.t*5+b.phase*.1)*2.2;
   b.vx=mix(b.vx,tx/dist*speed+(-tz/dist)*wob,Math.min(1,dt*3*swirl+dt));
   b.vy=mix(b.vy,ty/dist*speed+Math.sin(b.t*7)*.8,Math.min(1,dt*3));
   b.vz=mix(b.vz,tz/dist*speed+(tx/dist)*wob,Math.min(1,dt*3*swirl+dt));
   b.x+=b.vx*dt;b.y=clamp(b.y+b.vy*dt,.5,castleH-.4);b.z+=b.vz*dt;
   if(dist<.75&&b.t>.4){b.t=b.life;wound('Morcegos do Conde',13)}
 }
 bats=bats.filter(b=>b.t<b.life);
}
function updateRain(dt){
 for(const r of bloodRain){
   const before=r.t;r.t+=dt;
   if(before<r.warn&&r.t>=r.warn){
     fx.push({x:r.x,y:.2,z:r.z,t:.4,life:.4,r:1.7,color:'ff2a40',ring:true});
     sound(240,.12,'triangle');
     if(Math.hypot(cam.x-r.x,cam.z-r.z)<1.6)wound('Chuva de sangue',22);
   }
 }
 bloodRain=bloodRain.filter(r=>r.t<r.warn+.25);
}

// ---------- O Conde ----------
function summonCount(){
 if(countFight||countSlain||najaAlive())return false;
 banishHorde();
 countFight=true;countIntro=1.4;
 const maxHp=Math.round(bossMaxHP(Math.max(round,10))*1.25);
 mobs.push({x:0,z:93.3,type:vampId,boss:true,count:true,hp:maxHp,maxHp,phase:0,spit:99,spawnAt:clock,
   heading:Math.atan2(cam.x,cam.z-93.3),act:'move',actT:0,phaseSeen:1,lunge:0,dip:0,sink:0,hurt:0,wing:0,
   cdStrike:2.5,cdBats:3.5,cdMist:2,cdRain:3,cdDash:4,spent:new Set()});
 // Duas filhas acordam com ele.
 for(let i=0;i<2;i++)trialSpawn(countCoffins,vampId,{});
 fx.push({x:0,y:.1,z:93.3,t:1.4,life:1.4,r:7,color:'ff2a40',ring:true});
 tell('O CONDE DESPERTOU',3.2);
 sound(48,1.6,'sawtooth');sound(72,1.2,'sawtooth');sound(1600,.6,'sine');addPunch(.06,.04,.03);
 return true;
}
// Mesmo esqueleto da Rainha (pro acerto de tiro funcionar igual), um pouco mais esguio e mais alto.
function countParts(e){
 const s=2.05,angle=e.heading??Math.atan2(cam.x-e.x,cam.z-e.z),w=Math.sin(e.phase)*.06;
 const floor=e.y??floorHeight(e.x,e.z),lunge=e.lunge||0,dip=e.dip||0,headY=1.78+.06*Math.sin(e.phase*.7)-dip;
 const sink=(e.sink||0)*(headY+.6);
 const p=(a,y,b)=>[e.x+(a*Math.cos(angle)+b*Math.sin(angle))*s,floor+(y-sink)*s,e.z+(-a*Math.sin(angle)+b*Math.cos(angle))*s];
 const spine=t=>{const lift=Math.exp(-t*6);return p(w*(1-t)+Math.sin(e.phase-t*6)*(.05+.45*t),.22+(1.56-dip)*lift,.2-3.2*t+lunge*lift)};
 return {s,p,h:p(w,headY,.36+lunge),spine,w,headY,lunge};
}
function countLit(e){
 if(!flashlight||e.hidden)return false;
 const h=countParts(e).h,dx=h[0]-cam.x,dy=h[1]-cam.y,dz=h[2]-cam.z,d=Math.hypot(dx,dy,dz);
 if(d>16||d<.01)return false;
 const fx_=Math.sin(cam.yaw)*Math.cos(cam.pitch),fy=Math.sin(cam.pitch),fz=Math.cos(cam.yaw)*Math.cos(cam.pitch);
 if((dx*fx_+dy*fy+dz*fz)/d<.94)return false;
 return rayBlock([cam.x,cam.y,cam.z],[dx/d,dy/d,dz/d])>=d-.4;
}
function countBurst(e,stunned){
 const c=countCoffins[e.coffin];
 e.hidden=false;e.act=stunned?'stun':'recover';e.actT=stunned?3.6:.6;e.spent=new Set();
 const toward=Math.atan2(-c.x,92-c.z);
 e.x=c.x+Math.sin(toward)*2.2;e.z=c.z+Math.cos(toward)*2.2;e.y=floorHeight(e.x,e.z);e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);
 e.cdMist=stunned?17:12;e.sink=0;
 fx.push({x:c.x,y:.8,z:c.z,t:.7,life:.7,r:2.2,color:'ff2a40'});
 if(stunned){
   tell('ACHOU O CONDE · ele está atordoado, atira!',2.2);
   sound(880,.3,'square');sound(60,.8,'sawtooth');
 }else{
   bossWaves.push({x:e.x,z:e.z,t:0,life:.85,r:9,hit:false});
   for(let i=0;i<2;i++)trialSpawn(countCoffins,vampId,{});
   tell('O CONDE SAIU SOZINHO · pula a onda!',2);
   sound(55,.9,'sawtooth');addPunch(.05,.03,.02);
 }
}
function countThink(e,dt){
 e.shove=0;e.hurt=Math.max(0,e.hurt-dt);e.wing=(e.wing||0)+dt*(e.act==='cast'?14:4);
 if(countIntro>0){countIntro-=dt;e.heading=turnTo(e.heading,Math.atan2(cam.x-e.x,cam.z-e.z),dt*2);e.phase+=dt*2;if(countIntro<=0)tell('A luz da lanterna impede ele de regenerar',2.4);return}
 const dx=cam.x-e.x,dz=cam.z-e.z,dist=Math.hypot(dx,dz)||.01,phase=bossPhase(e),pace=phase===3?.65:phase===2?.82:1;
 if(e.hidden){
   e.actT-=dt;
   // Escondido, ele manda morcegos de um caixão qualquer (não entrega qual é o certo).
   if((e.batT=(e.batT??1.4)-dt)<=0){e.batT=phase===3?2:2.6;const c=countCoffins[Math.floor(Math.random()*4)];spawnBats(c.x,1.3,c.z,2)}
   if(e.actT<=0)countBurst(e,false);
   return;
 }
 if(e.act==='mistGo'){
   const c=countCoffins[e.coffin],tx=c.x-e.x,tz=c.z-e.z,gap=Math.hypot(tx,tz);
   if(gap<.4){e.hidden=true;e.actT=phase===3?5.5:7;e.batT=1.4;e.x=c.x;e.z=c.z;sound(150,.5,'triangle');return}
   const step=Math.min(gap,dt*11)/gap;e.x+=tx*step;e.z+=tz*step;e.phase+=dt*8;
   return;
 }
 if(phase>e.phaseSeen){
   e.phaseSeen=phase;e.act='roar';e.actT=1.4;e.lunge=0;
   if(phase===2){tell('O CONDE VIRA NÉVOA · acha o caixão certo e atira nele',3);e.cdMist=1.2}
   else{tell('LUA DE SANGUE NO TRONO · cuidado com a chuva',3);e.cdRain=1;for(let i=0;i<2;i++)trialSpawn(countCoffins,vampId,{elite:i===0})}
   sound(48,1.4,'sawtooth');sound(96,1,'sawtooth');addPunch(.05,.04,.03);
   return;
 }
 // Regenera no escuro: a lanterna no centro do facho segura a vida dele.
 if(countLit(e)){
   e.lit=.3;
   if(Math.random()<dt*10){const [x,y,z]=countParts(e).h;fx.push({x:x+Math.random()*.6-.3,y:y+.3,z:z+Math.random()*.6-.3,t:.3,life:.3,r:.2,color:'ffd0a0'})}
 }else{
   e.lit=Math.max(0,(e.lit||0)-dt);
   const cap=e.maxHp*(phase===1?1:phase===2?.6:.25);
   if(e.hp<cap)e.hp=Math.min(cap,e.hp+e.maxHp*(phase===3?.02:.012)*dt);
 }
 for(const k of ['cdStrike','cdBats','cdMist','cdRain','cdDash'])e[k]=Math.max(0,e[k]-dt);
 e.actT-=dt;
 const face=k=>{e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*k)};
 const settleHead=k=>{e.lunge=mix(e.lunge,0,Math.min(1,dt*k));e.dip=mix(e.dip,0,Math.min(1,dt*k))};
 const sight=()=>rayBlock([e.x,floorHeight(e.x,e.z)+1.4,e.z],[dx/dist,0,dz/dist])>=dist-.05;
 switch(e.act){
   case 'roar':settleHead(5);e.dip=mix(e.dip,-.4,Math.min(1,dt*6));e.phase+=dt*6;if(e.actT<=0)e.act='move';return;
   case 'stun':settleHead(3);e.dip=mix(e.dip,.55,Math.min(1,dt*4));e.phase+=dt*1.5;if(e.actT<=0){e.act='recover';e.actT=.4}return;
   case 'windStrike':face(4.5);e.lunge=mix(e.lunge,-.5,Math.min(1,dt*7));e.dip=mix(e.dip,-.3,Math.min(1,dt*7));
     if(e.actT<=0){e.act='strike';e.actT=.28;e.hitDone=false;e.reach=clamp(dist/2.05-.45,.7,3);sound(200,.25,'sawtooth')}return;
   case 'strike':{
     const u=clamp(1-e.actT/.28,0,1),ease=1-(1-u)**3;
     e.lunge=mix(-.5,e.reach,ease);e.dip=mix(-.3,1.12,ease);
     const head=countParts(e).h;
     if(!e.hitDone&&u>.5&&Math.hypot(cam.x-head[0],cam.z-head[2])<1.5&&jumpHeight<1.5){
       e.hitDone=true;const before=hp;wound('Mordida do Conde',44);
       if(hp<before)e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.05);
     }
     if(e.actT<=0){e.act='recover';e.actT=.6*pace+.15}
     return;
   }
   case 'recover':settleHead(4);if(e.actT<=0)e.act='move';return;
   // Investida: abaixa, brilha vermelho e dispara em linha reta. Dá pra desviar de lado ou com o dash.
   case 'dashWind':face(6);e.lunge=mix(e.lunge,-.7,Math.min(1,dt*6));e.dip=mix(e.dip,.35,Math.min(1,dt*6));e.phase+=dt*10;
     if(Math.random()<dt*20)fx.push({x:e.x+Math.random()*1.6-.8,y:.4+Math.random()*1.8,z:e.z+Math.random()*1.6-.8,t:.3,life:.3,r:.25,color:'ff2a40'});
     if(e.actT<=0){e.act='dash';e.dashX=dx/dist;e.dashZ=dz/dist;e.dashLeft=Math.min(13,dist+3.5);e.hitDone=false;sound(120,.5,'sawtooth');sound(60,.6,'square')}
     return;
   case 'dash':{
     const want=Math.min(e.dashLeft,dt*20),ox=e.x,oz=e.z;
     move(e,e.dashX*want,e.dashZ*want,.9);
     const moved=Math.hypot(e.x-ox,e.z-oz);e.dashLeft-=want;e.lunge=mix(e.lunge,.9,Math.min(1,dt*10));e.dip=mix(e.dip,.6,Math.min(1,dt*10));e.phase+=dt*16;
     fx.push({x:ox,y:1.2,z:oz,t:.25,life:.25,r:.9,color:'8a1428'});
     if(!e.hitDone&&Math.hypot(cam.x-e.x,cam.z-e.z)<1.7&&jumpHeight<1.4){
       e.hitDone=true;wound('Investida do Conde',38);bossKnock={x:e.dashX,z:e.dashZ,t:.3};addPunch(.06,.05,.04);
     }
     if(e.dashLeft<=0||moved<want*.4){e.act='recover';e.actT=.75;e.lunge=0}
     return;
   }
   case 'cast':face(3);e.dip=mix(e.dip,-.45,Math.min(1,dt*6));e.phase+=dt*4;
     if(e.actT<=0){const h=countParts(e).h;spawnBats(h[0],h[1]+.3,h[2],[4,5,6][phase-1]);e.act='recover';e.actT=.4}return;
   case 'rainCall':face(2);e.dip=mix(e.dip,-.6,Math.min(1,dt*5));e.phase+=dt*5;
     if(e.actT<=0){
       for(let i=0;i<9;i++){
         const a=Math.random()*TAU,r=i===0?0:1.4+Math.random()*4.2;
         const x=clamp(cam.x+velocityX*.5+Math.sin(a)*r,-12.4,12.4),z=clamp(cam.z+velocityZ*.5+Math.cos(a)*r,89,100.8);
         bloodRain.push({x,z,t:-i*.12,warn:1.15});
       }
       sound(330,.5,'triangle');e.act='recover';e.actT=.3;
     }
     return;
 }
 if(phase>=2&&!e.cdMist){
   const options=[0,1,2,3].filter(i=>i!==e.coffin);
   e.coffin=options[Math.floor(Math.random()*options.length)];
   e.act='mistGo';e.spent=new Set();
   fx.push({x:e.x,y:1.2,z:e.z,t:.5,life:.5,r:1.8,color:'8a5ab0'});
   sound(520,.4,'sine');sound(180,.5,'triangle');
   return;
 }
 if(!e.cdDash&&dist>4.5&&dist<15&&sight()){
   e.act='dashWind';e.actT=phase===3?.5:.65;e.cdDash=[6.5,5.5,4.2][phase-1];e.lunge=0;
   if(!e.dashHint){e.dashHint=true;tell('O CONDE VAI AVANÇAR · sai da frente (X)',1.6)}
   sound(70,.6,'sawtooth');return;
 }
 if(phase===3&&!e.cdRain){e.act='rainCall';e.actT=.8;e.cdRain=4.5;tell('Chuva de sangue!',1);return}
 if(!e.cdBats&&dist>3.5&&sight()){e.act='cast';e.actT=.75;e.cdBats=(phase===1?7:8.5)*pace;sound(900,.3,'square');return}
 if(!e.cdStrike&&dist<7&&sight()){e.act='windStrike';e.actT=phase===3?.5:.68;e.cdStrike=2.2*pace;sound(440,.2,'triangle');return}
 settleHead(3);
 if(dist>4.6)slither(e,cam.x,cam.z,[3,3.5,4.2][phase-1]*(e.slow>0?.75:1)*(silverRounds?.95:1),dt);
 else{face(3);e.phase+=dt*3}
 if(dist<2.4&&jumpHeight<1.4){if(!bossKnock)bossKnock={x:dx/dist,z:dz/dist,t:.22};if(dist<1.9)wound('Esmagado pelo Conde',28)}
}
function damageCount(e,qty,instant,impact){
 if(e.hidden||e.act==='mistGo'||countIntro>0)return false;
 if(bloodEnabled&&impact)emitBlood(e,impact);
 const mult=.65*(instant?2.2:1)*(e.mark>0?1.32:1)*(e.lit>0?1.35:1)*(e.act==='stun'?2:1)*(silverRounds?1.3:1);
 e.hp-=demoMode?e.hp:qty*mult;e.hurt=.1;
 if(e.hp>0)return false;
 mobs.splice(mobs.indexOf(e),1);kills++;
 countFight=false;countSlain=true;bats=[];bloodRain=[];
 const reward=6000*pointScale();points+=reward;
 hp=maxHP;grenades=grenadeLimit();
 if(!packed){packed=true;ammo=magazineCapacity();reserve=Math.max(reserve,baseReserve(weapon)*2);stopReloadSound();reloading=reloadTotal=0}
 offers[daggerId].cost=0;
 if(daggerLabel)daggerLabel.text='ADAGA DO DRÁCULA · É TUA';
 if(bloodGate)bloodGate.label.text=countGateLabel();
 drops.push({x:e.x+1.2,z:e.z,time:30,kind:'insta'},{x:e.x-1.2,z:e.z,time:30,kind:'ammo'},{x:e.x,z:e.z-1.2,time:30,kind:'double'});
 const y=floorHeight(e.x,e.z);
 for(let i=0;i<6;i++)fx.push({x:e.x+Math.sin(i*1.1)*1.4,y:y+1+i*.6,z:e.z+Math.cos(i*1.1)*1.4,t:.5+i*.12,life:.5+i*.12,r:1.6,color:i%2?'ff2a40':'c27aff',plasma:true});
 fx.push({x:e.x,y:y+.1,z:e.z,t:1.1,life:1.1,r:10,color:'ff2a40',ring:true});
 spawnBats(e.x,2,e.z,0);
 sound(392,.5);sound(523,.6);sound(784,1);sound(48,1.4,'sawtooth');
 tell('O CONDE VIROU PÓ · +'+reward+' PTS · tua arma foi abençoada',4);
 setTimeout(()=>{if(mode==='live')tell('A ADAGA DO DRÁCULA ESTÁ LIVRE NA PAREDE DO TRONO',3)},4100);
 hud();
 return true;
}

// ---------- Por quadro ----------
function updateVigil(dt){
 if(mode!=='live')return;
 book.wrong=Math.max(0,book.wrong-dt);
 if(book.shuffle>0&&(book.shuffle-=dt)<=0)book.seq=shuffleSeq();
 updateBats(dt);updateRain(dt);
 // Entrar na Sala do Trono com o portão aberto acorda o Conde.
 if(!countFight&&!countSlain&&bloodGate?.open>=1&&inThrone(cam.x,cam.z)&&!trial)summonCount();
 if(countFight&&!mobs.some(e=>e.count))countFight=false;
 if(trial){
   trial.t+=dt;
   if(trial.kind==='library'){
     if(!inLibrary(cam.x,cam.z)){
       const before=trial.leave;trial.leave+=dt;
       if(Math.ceil(5-before)!==Math.ceil(5-trial.leave))tell('Volta pra biblioteca · '+Math.max(0,Math.ceil(5-trial.leave))+' s',1);
       if(trial.leave>=5){tell('O grimório se fechou',2);endTrial(false)}
     }else trial.leave=0;
     if(trial&&trial.t>=trial.limit){tell('O tempo acabou · o grimório se fechou',2.2);endTrial(false)}
   }else if(trial.kind==='crypt'){
     if(!mobs.includes(trial.queen)){endTrial(true);updateVigilHud();return}
     if(!inCrypt(cam.x,cam.z)){
       const before=trial.leave;trial.leave+=dt;
       if(Math.ceil(5-before)!==Math.ceil(5-trial.leave))tell('Volta pra cripta · '+Math.max(0,Math.ceil(5-trial.leave))+' s',1);
       if(trial.leave>=5){tell('A Condessa voltou a dormir',2);endTrial(false)}
     }else trial.leave=0;
     if(trial&&(trial.call-=dt)<=0){
       trial.call=10;
       if(mobs.filter(e=>e.trial&&!e.condessa).length<3){trialSpawn(roomPoints('castleW').filter(p=>p.coffin),vampId,{});tell('A Condessa chamou as filhas',1.2)}
     }
   }else if(trial.kind==='arsenal'){
     for(const target of trial.live)target.t+=dt;
     const lifetime=Math.max(1.3,2.3-trial.hits*.07);
     trial.live=trial.live.filter(target=>target.t<lifetime);
     if((trial.next-=dt)<=0&&trial.live.length<2){
       const free=huntTargets.map((_,i)=>i).filter(i=>!trial.live.some(t=>t.i===i)&&i!==trial.last);
       const i=free[Math.floor(Math.random()*free.length)];
       trial.live.push({i,t:0});trial.last=i;trial.next=.45+Math.random()*.5;
       sound(520,.06,'square');
     }
     if((trial.harass-=dt)<=0){trial.harass=6.5;if(mobs.filter(e=>e.trial).length<3&&trialSpawn(roomPoints('castleE').filter(p=>!p.coffin),round>=3&&Math.random()<.4?3:0,{guard:true})&&!trial.guardHint){trial.guardHint=true;tell('GUARDAS DO ARSENAL · a prova solta algumas cobras pra te atrapalhar',2.4)}}
     if(trial.t>=trial.limit){tell('O tempo acabou · '+trial.hits+'/'+trial.goal+' alvos',2.2);endTrial(false)}
   }else if(trial.kind==='chapel'){
     const oc=offeringCircle;
     // O círculo anda: avisa 2,5 s antes com uma marca no chão, depois pula pro lugar novo.
     trial.move-=dt;
     if(trial.next<0&&trial.move<=2.5){
       const options=offeringSpots.map((_,i)=>i).filter(i=>i!==trial.spot);
       trial.next=options[Math.floor(Math.random()*options.length)];
       tell('O sangue vai escorrer pra outro lugar',1.4);sound(220,.3,'triangle');
     }
     if(trial.move<=0){
       trial.spot=trial.next;trial.next=-1;trial.move=Math.max(5.5,9-trial.fill/25);
       [oc.x,oc.z]=offeringSpots[trial.spot];
       fx.push({x:oc.x,y:.2,z:oc.z,t:.6,life:.6,r:oc.r+.6,color:'ff3048',ring:true});sound(150,.5,'sawtooth');
     }
     // Chuva de sangue em cima do círculo: tem que sair e voltar.
     if((trial.rain-=dt)<=0){
       trial.rain=Math.max(3.8,6.5-trial.fill/30);
       for(let i=0;i<3;i++){const a=Math.random()*TAU,r=i?.7+Math.random()*.9:Math.random()*.4;bloodRain.push({x:oc.x+Math.sin(a)*r,z:oc.z+Math.cos(a)*r,t:-i*.15,warn:1.2})}
       sound(330,.4,'triangle');
     }
     const inside=Math.hypot(cam.x-oc.x,cam.z-oc.z)<oc.r&&jumpHeight<.6;
     if(inside&&hp<=12&&!trial.dry){trial.dry=true;tell('Sem sangue pra oferecer · sai do círculo e recupera',2)}
     if(inside&&hp>12){
       trial.dry=false;
       hp=Math.max(12,hp-3.5*dt);regenDelay=Math.max(regenDelay,2.5);trial.fill+=100/22*dt;
       if(Math.random()<dt*8)fx.push({x:cam.x+Math.random()-.5,y:.3,z:cam.z+Math.random()-.5,t:.4,life:.4,r:.2,color:'ff2a40'});
       updateLifeHud();
     }else if(!inside)trial.fill=Math.max(0,trial.fill-2*dt);
     // Vampira dentro do círculo bebe a oferenda.
     const drinkers=mobs.filter(e=>e.trial&&e.type===vampId&&Math.hypot(e.x-oc.x,e.z-oc.z)<oc.r+.5).length;
     if(drinkers){
       trial.fill=Math.max(0,trial.fill-3.5*Math.min(2,drinkers)*dt);
       if(!trial.drinkHint){trial.drinkHint=true;tell('AS VAMPIRAS ESTÃO BEBENDO A OFERENDA · mata elas',2.2)}
     }
     if((trial.call-=dt)<=0){
       trial.call=2.6;
       if(mobs.filter(e=>e.trial).length<(trial.fill>50?5:4))trialSpawn(roomPoints('castleE').filter(p=>p.coffin),Math.random()<.7?vampId:(round>=3?3:0),{});
     }
     if(trial.fill>=100){
       endTrial(true);gainRelic('chapel');
       hp=maxHP;updateLifeHud();
       setTimeout(()=>{if(mode==='live')tell('O cálice da Capela agora vende um power-up por onda',3)},3100);
     }else if(trial.t>=trial.limit){tell('A oferenda secou',2);endTrial(false)}
   }
 }
 updateVigilHud();
}
// Abates contam pras provas.
function vigilKill(e){
 if(trial?.kind==='chapel'&&!e.nuked&&Math.hypot(e.x-offeringCircle.x,e.z-offeringCircle.z)<5)trial.fill=Math.min(100,trial.fill+5);
 if(e.condessa&&trial?.kind==='crypt'){gainRelic('crypt');trial.queen=null}
}

// ---------- HUD da vigília ----------
function vigilObjective(){
 const room=castleSpot;
 if(trial){
   if(trial.kind==='library')return 'GRIMÓRIO · '+book.step+'/'+book.seq.length+' livros · '+Math.max(0,Math.ceil(trial.limit-trial.t))+' s';
   if(trial.kind==='crypt'){const q=trial.queen;return 'CONDESSA · '+(q?Math.ceil(q.hp/q.maxHp*100):0)+'% · lanterna nela'}
   if(trial.kind==='arsenal')return 'CAÇADA · '+trial.hits+'/'+trial.goal+' alvos · '+Math.max(0,Math.ceil(trial.limit-trial.t))+' s';
   return 'OFERENDA · '+Math.floor(trial.fill)+'% · segue o círculo · '+Math.max(0,Math.ceil(trial.limit-trial.t))+' s';
 }
 if(countFight)return 'DERROTA O CONDE · lanterna nele';
 if(countSlain)return room==='SALA DO TRONO'&&!perks.has(daggerId)?'Pega a Adaga do Drácula na parede':'Vigília concluída';
 if(castleGate&&castleGate.open<1)return 'Ritual: mata cobras no círculo · '+ritualSouls+'/'+ritualNeed();
 const need=(key,text)=>relics.has(key)?'Relíquia desta ala já é tua':text;
 if(room==='BIBLIOTECA')return need('library','Abre o grimório no púlpito (E)');
 if(room==='CRIPTA')return need('crypt','Abre o sarcófago da Condessa (E)');
 if(room==='ARSENAL')return need('arsenal','Toca o sino do caçador (E)');
 if(room==='CAPELA DE SANGUE')return need('chapel','Começa a oferenda no círculo (E)');
 if(relics.size<4)return 'Junta as relíquias das quatro alas';
 return 'Leva as relíquias ao Portão do Conde';
}
function updateVigilHud(){
 const el=document.getElementById('vigil');if(!el)return;
 const show=mode==='live'&&(cam.z>39.8||trial||countFight);
 const text=show?vigilObjective():'';
 const key=show+'|'+text+'|'+[...relics].join(',');
 if(key===vigilHudKey)return;
 vigilHudKey=key;el.hidden=!show;if(!show)return;
 el.innerHTML='<div class="vg-head"><b>VIGÍLIA</b><span>'+relicKeys.map(k=>'<i class="'+(relics.has(k)?'on':'')+'" style="--c:#'+relicInfo[k].color+'" title="'+relicInfo[k].name+'"></i>').join('')+'</span></div><small>'+text+'</small>';
 el.classList.toggle('alert',!!(trial||countFight));
}

// ---------- Desenho ----------
function drawVigil(){
 const inside=cam.z>castleEdge-6;
 if(!inside&&!bats.length)return;
 // Grimório: símbolos flutuando sobre o púlpito e as placas dos livros.
 if(inside&&cam.x<-14&&cam.z<84){
   const done=relics.has('library');
   if(!done){
     const bob=Math.sin(clock*2)*.06,scramble=book.shuffle>0||trial?.kind!=='library';
     for(let i=0;i<book.seq.length;i++){
       const kind=glyphKinds[scramble?Math.floor(clock*9+i*2)%5:book.seq[i]];
       const lit=i<book.step,col=book.wrong>0?'ff3048':lit?'ffd27a':(Math.sin(clock*3+i)>.2?'8ad8ff':'5aa8ff');
       const z=lectern.z+(i-(book.seq.length-1)/2)*.8;
       glyph(kind,lectern.x+.05,2.75+bob,z,[0,1],[1,0],.58,col,1.25);
       for(let k=0;k<=i;k++)blob(lectern.x+.05,2.2+bob,z+(k-i/2)*.14,.035,.035,.035,lit?'ffd27a':'5aa8ff',4,2);
     }
   }
   for(const p of bookPlaques){
     const lit=done||book.lit.includes(p.glyph);
     const col=book.wrong>0&&!done?'ff5060':lit?'ffd27a':'b08a3a';
     face([[p.x-p.u[0]*.3,p.y+.3,p.z-p.u[1]*.3],[p.x+p.u[0]*.3,p.y+.3,p.z+p.u[1]*.3],[p.x+p.u[0]*.3,p.y-.3,p.z+p.u[1]*.3],[p.x-p.u[0]*.3,p.y-.3,p.z-p.u[1]*.3]].map(v=>[v[0]+p.n[0]*.02,v[1],v[2]+p.n[1]*.02]),'2a1a14',1,true);
     glyph(glyphKinds[p.glyph],p.x,p.y,p.z,p.u,p.n,.48,col,1.2,.04);
   }
 }
 // Cripta: tampa do sarcófago se abre durante o velório.
 if(inside&&cam.x<-14&&cam.z>80&&trial?.kind==='crypt'){
   const k=Math.min(1,trial.t/1.2);
   box(cryptTomb.x+1.15*k,1.5,cryptTomb.z,.5,.08,2.8,'6f687d');
 }
 // Caçada: escudos com o brasão do Conde.
 if(trial?.kind==='arsenal'){
   const lifetime=Math.max(1.3,2.3-trial.hits*.07);
   for(const target of trial.live){
     const t=huntTargets[target.i],pop=easeMotion(Math.min(1,target.t/.18)),fade=target.t>lifetime-.5&&Math.sin(clock*30)>0;
     const u=[t.nz?1:0,t.nx?1:0],n=[t.nx,t.nz],r=.72*pop;
     const ring=[];for(let i=0;i<10;i++){const a=i/10*TAU;ring.push([t.x+u[0]*Math.cos(a)*r+n[0]*.06,t.y+Math.sin(a)*r,t.z+u[1]*Math.cos(a)*r+n[1]*.06])}
     face(ring,fade?'fff0c0':'c9a048',1.1,true);
     const inner=ring.map(([x,y,z])=>[mix(t.x+n[0]*.08,x,.78),mix(t.y,y,.78),mix(t.z+n[1]*.08,z,.78)]);
     face(inner,'8c1428',1.1,true);
     if(pop>.5)glyph('morcego',t.x,t.y,t.z,u,n,.95*pop,'f2d38a',1.2,.1);
   }
 }
 // Oferenda: círculo no chão que acende conforme o cálice enche.
 if(inside&&cam.x>14&&cam.z>80&&!relics.has('chapel')){
   const {x:cx,z:cz,r}=offeringCircle,k=trial?.kind==='chapel'?trial.fill/100:0,segs=24,lit=Math.floor(k*segs);
   for(let i=0;i<segs;i++){
     const a=i*TAU/segs,b=(i+.8)*TAU/segs,pt=(ang,rr)=>[cx+Math.cos(ang)*rr,.075,cz+Math.sin(ang)*rr];
     face([pt(a,r),pt(b,r),pt(b,r-.22),pt(a,r-.22)],i<lit?(Math.sin(clock*6+i*.4)>0?'ff3d5e':'d81c3c'):'2a0a10',1.2);
   }
   const star=[0,2,4,1,3,0].map(i=>{const a=-Math.PI/2+i*TAU/5;return [cx+Math.cos(a)*(r-.3),cz+Math.sin(a)*(r-.3)]});
   for(let i=1;i<star.length;i++){
     const [ax,az]=star[i-1],[bx,bz]=star[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),nx=-dz/l*.05,nz=dx/l*.05;
     face([[ax+nx,.08,az+nz],[bx+nx,.08,bz+nz],[bx-nx,.08,bz-nz],[ax-nx,.08,az-nz]],k>=.5?'b0142c':'2e1418',1.2);
   }
   if(trial?.kind==='chapel'&&trial.next>=0){
     const [nx,nz]=offeringSpots[trial.next],pulse=Math.sin(clock*12)>0;
     for(let i=0;i<16;i++){const a=i*TAU/16,b=(i+.6)*TAU/16,pt=(ang,rr)=>[nx+Math.cos(ang)*rr,.07,nz+Math.sin(ang)*rr];face([pt(a,r),pt(b,r),pt(b,r-.14),pt(a,r-.14)],pulse?'ff6a7a':'8c1428',1.2)}
   }
   if(trial?.kind==='chapel'){const h=.4+k*.9;blob(31,1.25+h*.15,99,.17,.06+h*.06,.17,'d01030',8,3)}
 }
 // Relíquias nos pedestais.
 if(inside&&Math.abs(cam.x)<20&&cam.z>70){
   for(const key of relicKeys){
     if(!relics.has(key))continue;
     const [x,z]=relicPedestals[key],y=1.62+Math.sin(clock*2+x)*.07,c=relicInfo[key].color;
     if(key==='library'){box(x,y-.12,z,.36,.08,.28,'2a4a7a');box(x,y-.04,z,.32,.06,.24,'e6dcc0');}
     else if(key==='crypt'){for(let i=0;i<6;i++){const a=i/6*TAU+clock;blob(x+Math.cos(a)*.13,y,z+Math.sin(a)*.13,.04,.04,.04,'c9a048',4,2)}blob(x,y+.14,z,.07,.07,.07,c,6,3)}
     else if(key==='arsenal'){box(x,y-.16,z,.1,.2,.1,'c9a048');blob(x,y+.06,z,.05,.12,.05,c,6,3)}
     else{box(x,y-.18,z,.06,.16,.06,'c9a048');blob(x,y+.02,z,.14,.1,.14,'c9a048',8,3);blob(x,y+.06,z,.1,.03,.1,c,8,2)}
   }
 }
 // O Conde escondido: só o caixão certo treme.
 const count=mobs.find(e=>e.count);
 if(count?.hidden){
   const c=countCoffins[count.coffin],shake=Math.sin(clock*38)*.04;
   box(c.x+shake,.46,c.z,.95,.06,2.1,'4a2a30');
   if(Math.sin(clock*5)>0)blob(c.x,.5,c.z+(Math.random()-.5)*1.6,.05,.08,.05,'d01c34',4,2);
   for(let i=0;i<4;i++){const u=(clock*.7+i/4)%1;blob(c.x+Math.sin(i*2.1+clock)*.3,.5+u*1.8,c.z+Math.cos(i*1.7)*.6,.12*(1-u)+.04,.1*(1-u)+.03,.12*(1-u)+.04,i%2?'8a5ab0':'5a3a7a',5,2)}
 }else if(count?.act==='mistGo'&&Math.hypot(count.x-cam.x,count.z-cam.z)>2.4)drawMist({x:count.x,z:count.z,y:.4});
 for(const b of bats){
   const flap=Math.sin(b.phase)*.32,yaw=Math.atan2(b.vx,b.vz),cx=Math.cos(yaw),sx=Math.sin(yaw);
   blob(b.x,b.y,b.z,.12,.11,.15,'3a2448',6,3);
   for(const s of [-1,1]){
     const w=(a,y,f)=>[b.x+cx*a*s+sx*f,b.y+y,b.z-sx*a*s+cx*f];
     face([w(.06,0,.06),w(.5,.14+flap,.02),w(.4,-.02+flap*.6,-.16),w(.1,-.02,-.08)],'5a3070',1.1,true);
     face([w(.1,-.01,-.02),w(.4,-.02+flap*.6,-.16),w(.24,-.06+flap*.3,-.12)],'8c1428',1,true);
     blob(...w(.05,.04,.13),.04,.04,.04,'ff4050',4,2);
   }
 }
 for(const r of bloodRain){
   if(r.t<0)continue;
   const k=clamp(r.t/r.warn,0,1),rad=1.6;
   for(let i=0;i<16;i++){
     const a=i*TAU/16,b=(i+.75)*TAU/16,pt=(ang,rr)=>[r.x+Math.cos(ang)*rr,.07,r.z+Math.sin(ang)*rr];
     face([pt(a,rad),pt(b,rad),pt(b,rad-.12-k*.5),pt(a,rad-.12-k*.5)],Math.sin(clock*20)>0?'ff2a40':'a0101e',1);
   }
   if(k<1&&Math.hypot(r.x-cam.x,r.z-cam.z)>2.2)blob(r.x,.2+(1-k)*5.4,r.z,.05,.16,.05,'d01c34',5,3);
 }
}
// O Conde: corpo preto com faixas vinho, asas de morcego no capuz e olhos acesos.
function drawCount(e){
 if(e.hidden)return;
 if(e.act==='mistGo')return;
 const {s,p,h,spine,w,headY,lunge}=countParts(e),rings=[];
 const phase=bossPhase(e),flash=(e.act==='windStrike'||e.act==='cast'||e.act==='rainCall')&&Math.sin(clock*26)>0;
 const body=e.hurt>0?'6a5a7a':e.act==='stun'?(Math.sin(clock*18)>0?'4a3a5a':'2a2236'):'201a2c',band=phase===3?'d01c34':'7a1430',belly='5a1a2c';
 for(let j=0;j<=18;j++){
   const t=j/18,center=spine(t),next=spine(t+.01),dx=next[0]-center[0],dz=next[2]-center[2],len=Math.hypot(dx,dz)||1;
   const r=(.27*(1-t**1.5)+.03)*s*(t<.08?.8+t*2.5:1),ring=[];
   for(let i=0;i<9;i++){const ang=i*TAU/9,side=r*Math.cos(ang);ring.push([center[0]+side*dz/len,center[1]+r*.85*Math.sin(ang),center[2]-side*dx/len])}
   rings.push(ring);
   if(j)for(let i=0;i<9;i++){const k=(i+1)%9,col=i>4&&i<8?belly:j%3===1?band:body;face([rings[j-1][i],rings[j-1][k],ring[k],ring[i]],col,(j%2?.93:1)*(.9+.16*Math.sin((i+.5)*TAU/9)))}
 }
 // Capa/asas de morcego abertas atrás da cabeça, batendo devagar.
 const beat=Math.sin(e.wing||0)*.22,open=e.act==='cast'||e.act==='roar'||e.act==='rainCall'?1.25:1;
 for(const side of [-1,1]){
   const root=p(w+side*.18,headY-.25,.05+lunge*.8),tip=p(w+side*1.55*open,headY+.75+beat,-.35+lunge*.6);
   const mid=p(w+side*1.15*open,headY-.05+beat*.6,-.45+lunge*.6),low=p(w+side*.95*open,headY-.85+beat*.3,-.3+lunge*.6),base=p(w+side*.35,headY-1.05,-.15+lunge*.7);
   face([root,tip,mid],'2a1830',1.05);face([root,mid,low],'3d1f4f',1);face([root,low,base],'2a1830',.9);
   face([root,mid,low].map((v,i)=>i?[v[0],v[1]-.02,v[2]]:v),'7a1430',.7);
   for(const v of [tip,mid,low])blob(...v,.05,.05,.05,'15101c',4,2);
 }
 const mouth=e.act==='strike'||e.act==='windStrike'||e.act==='roar'?1:0;
 const detail=(a,yy,z,rx,ry,rz,c,n=8,m=4)=>blob(...p(a+w,yy,z+.36+lunge),rx*s,ry*s,rz*s,c,n,m);
 blob(...h,.44*s,.28*s,.56*s,flash?'ffd0e0':e.hurt>0?body:'2e2440',12,6);
 detail(0,headY-.16-mouth*.12,.05,.38,.12,.46,flash?'ffd0e0':'b8a8bc',10,5);
 // Gola alta do Conde.
 for(const side of [-1,1])face([p(w+side*.2,headY-.15,-.05+lunge),p(w+side*.62,headY+.42,-.25+lunge),p(w+side*.55,headY-.3,-.35+lunge)],'8c1428',1);
 const lit=e.lit>0;
 for(const side of [-1,1]){
   detail(side*.3,headY+.1,.18,.1,.09,.11,lit?'ffe0a0':'ff1a2e');
   detail(side*.3,headY+.12,.26,.035,.06,.03,'1a0a10');
   detail(side*.13,headY-.22-mouth*.1,.46,.028,.15*(.6+mouth*.6),.028,'fffaf0',6,3);
   detail(side*.24,headY+.36,-.08,.04,.14,.04,'c9a048',6,3);
 }
 detail(0,headY+.4,-.02,.05,.18,.05,'c9a048',6,3);
 blob(...p(w,headY+.5,.3+lunge),.06*s,.06*s,.06*s,'ff2a40',6,3);
}
function vigilLights(active){
 if(cam.z<castleEdge-6&&!bats.length)return;
 if(!relics.has('library')&&cam.x<-14&&cam.z<84){
   const k=book.wrong>0?1.3:.7+.2*Math.sin(clock*3);
   active.push({x:lectern.x,y:2.8,z:lectern.z,r2:16,inv:1/16,r:book.wrong>0?k:.3*k,g:book.wrong>0?.1:.6*k,b:book.wrong>0?.15:1*k});
 }
 if(trial?.kind==='arsenal')for(const target of trial.live){const t=huntTargets[target.i];active.push({x:t.x+t.nx*1.2,y:t.y,z:t.z+t.nz*1.2,r2:9,inv:1/9,r:1.2,g:.85,b:.45})}
 if(trial?.kind==='chapel'){const k=.4+trial.fill/100;active.push({x:offeringCircle.x,y:.6,z:offeringCircle.z,r2:12,inv:1/12,r:1*k,g:.1*k,b:.18*k})}
 if(trial?.kind==='crypt')active.push({x:cryptTomb.x,y:2,z:cryptTomb.z,r2:20,inv:1/20,r:.6,g:.25,b:.9});
 for(const b of bats.slice(0,6))active.push({x:b.x,y:b.y,z:b.z,r2:2.2,inv:1/2.2,r:.9,g:.15,b:.25});
 for(const r of bloodRain)if(r.t>0)active.push({x:r.x,y:.5,z:r.z,r2:4,inv:1/4,r:.9*r.t/r.warn,g:.05,b:.1});
 const count=mobs.find(e=>e.count);
 if(count&&!count.hidden){const h=countParts(count).h;active.push({x:h[0],y:h[1],z:h[2],r2:10,inv:1/10,r:.9,g:.08,b:.15})}
 if(count?.hidden){const c=countCoffins[count.coffin],k=.7+.5*Math.sin(clock*9);active.push({x:c.x,y:1.2,z:c.z,r2:9,inv:1/9,r:1.1*k,g:.08*k,b:.18*k})}
}
