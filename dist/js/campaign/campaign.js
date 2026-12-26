'use strict';
// Campanha solo (teste): modo próprio no menu, separado do Solo e do Co-op.
// Modo história (1.27): ondas 1-6 na praça (pista no rádio no fim da onda 2) → Naja na onda 7 → ela larga a
// chave velha (abre a Capela e o Pack-a-Punch) → cada lugar trancado tem um chefe, e cada chefe dá um dente
// novo pra chave: Posto (crocodilo radioativo) → rua leste (Mãe-Saltante e o enxame) → Escola (cobra-cérebro).
// Entre um chefe e outro: respiro e duas ondas. Chave completa abre o alçapão → masmorra → castelo.
// O caminho (lugares, portões e chave) fica em campaign/path.js.
// Tudo aqui só age com camp.on: no Solo clássico e no Co-op os embrulhos chamam a função original direto.
// Encontros em campaign/encounters.js, cripta e peça em campaign/crypt.js.

let campaignNext=false;
// O prólogo (tutorial) roda na primeira partida de campanha ou de Solo neste navegador (não no Co-op);
// dá pra pular no menu de pausa. Os testes desligam com campTutorialOff.
let campTutorialOff=false;
const campTutorialKey='hissTutorialDone';
function campTutorialWanted(){if(campTutorialOff)return false;try{return localStorage.getItem(campTutorialKey)!=='1'}catch{return false}}
function campTutorialSeen(){try{localStorage.setItem(campTutorialKey,'1')}catch{}}
let camp=campFresh(false);
function campFresh(on){
 return {on,stage:'waves',threat:null,hinted:false,fragments:new Set(),done:new Set(),current:null,
   respite:0,calm:0,najaDown:false,cryptOpen:false,inCrypt:false,guardianDone:false,partOwned:false,partWeapon:-1,
   said:new Set(),radioQueue:[],radioT:0,radioLine:'',flagSign:0,lastPulse:0,back:null,warned:{},
   speakers:[],totems:[],partDrop:null,objective:'',tapes:new Set(),levers:new Set(),chapter:0,
   key:0,step:0,betweenLeft:0,betweenDone:0,keyDrop:null,space:null,sc:null,specials:null,playTime:0,gloryEnd:null,dracula:null};
}
// ---- Números da campanha (experimento, provisórios) ----
const campRitualSouls=30;          // almas pro portão do castelo na campanha (no clássico são 50)
const campEarlyPointShare=.9;      // ondas 1-5 rendem 10% menos por abate: no fim da onda 2 não dá pra caixa + castelo
const campNajaRound=7;             // a Naja da história vem na onda 7 (era 5: ficava rápido demais)
const campBetweenWaves=2;          // ondas entre um chefe e o próximo lugar
const campBreather=r=>r<=2?8:r<=6?10:12; // respiro entre ondas na história (o Solo usa 3 s no começo)
const campNajaRewardShare=.6;      // a Naja da campanha paga 60% do prêmio normal
const campRespite=22;              // respiro depois de cada encontro
const campStab={recoil:.72,aim:1/1.24}; // estabilizador: ~28% menos recuo, mira ~24% mais lenta

// ---- Ganchos chamados pelo jogo (definidos sempre; sem campanha devolvem o comportamento clássico) ----
// Na história os chefes vêm pelo caminho, não pela Naja do Solo a cada 10 ondas.
function campaignStoryBosses(){return camp.on}
function campaignBossRound(r){return camp.on&&r===campNajaRound&&!camp.najaDown}
function campaignRitualGoal(classic){return camp.on?campRitualSouls:classic}
function campaignOwnsRitualCircle(){return camp.on}
function campaignHoldsWaves(){
 if(!camp.on)return false;
 if(camp.inCrypt||camp.tutorial||camp.space)return true;
 if(camp.stage==='between'&&!spawnLeft&&!mobs.length&&!bossPending){
   // Acabou uma onda entre os chefes: conta; na última, as ondas param e o caminho abre.
   if(camp.betweenDone!==round){camp.betweenDone=round;camp.betweenLeft--}
   if(camp.betweenLeft>0)return false;
   grenades=Math.min(grenadeLimit(),grenades+1);hp=Math.min(maxHP,hp+15);hud();
   campSetStage('seek');
   return true;
 }
 // Ritmo da história: nas primeiras ondas cabem menos cobras vivas ao mesmo tempo.
 if(camp.stage==='waves'&&round<campNajaRound&&spawnLeft&&mobs.length>=Math.max(6,aliveCap(round)-5))return true;
 // (1.27) Procurando o próximo lugar as ondas seguem; só param com a chave no chão e na luta com o chefe.
 return camp.stage==='key'||camp.stage==='encounter'||camp.stage==='respite'||camp.stage==='calm';
}
function campaignAimRate(){return campPartOnWeapon()?campStab.aim:1}
// (1.27) Masmorra: ambiente frio, azulado e escuro, com neblina quase preta (as tochas fazem a luz quente).
const campCryptTone={amb:[.22,.25,.35],fog:[7,9,16],density:.045};
function campaignTone(){return camp.on&&camp.inCrypt&&!camp.space&&!camp.tutorial?campCryptTone:null}
function campaignInCrypt(){return camp.on&&(camp.inCrypt||camp.tutorial||!!camp.space)}
function campPartOnWeapon(){return camp.on&&camp.partWeapon>=0&&camp.partWeapon===weapon}

// ---- Rádio: legenda curta na tela + chiado. Nada para a partida. ----
function campSay(text,time=5.2){camp.radioQueue.push({text,time})}
function campSayOnce(key,text,time){if(camp.said.has(key))return;camp.said.add(key);campSay(text,time)}
function campRadioTick(dt){
 const el=$('campRadio');
 if(camp.radioT>0){camp.radioT-=dt;if(camp.radioT<=0){el.classList.remove('on')}return}
 const next=camp.radioQueue.shift();
 if(!next)return;
 camp.radioT=next.time;camp.radioLine=next.text;
 el.querySelector('span').textContent=next.text.replace(/^RÁDIO · /,'');
 el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
 campStatic(.55,.05,campPanTo(campRadioPos[0],campRadioPos[1]));
}
// Áudio: chiado (ruído filtrado), estalos tipo contador Geiger e uma "voz" de rádio sintética.
function campNoise(dur,gain=.05,pan=0,freq=1800,q=.8,delay=0,bus=null){
 if(muted)return;
 try{
   audio??=new AudioContext();
   const n=Math.max(1,Math.floor(audio.sampleRate*dur)),buf=audio.createBuffer(1,n,audio.sampleRate),d=buf.getChannelData(0);
   for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(Math.random()<.9?.4:1);
   const src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime+delay;
   src.buffer=buf;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
   g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0004,t+dur);
   src.connect(f);f.connect(g);
   const out=bus?audioBus(bus):audio.destination;
   if(audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(out)}else g.connect(out);
   src.start(t);
 }catch{}
}
function campStatic(dur,gain=.05,pan=0){campNoise(dur,gain,pan,1600,.6,0,'voice')}
function campTicks(count,spread,gain=.07,pan=0){for(let i=0;i<count;i++)campNoise(.012,gain,pan,3200,1.2,Math.random()*spread)}
function campVoice(pan=0,gain=.05,fake=false){
 if(muted)return;
 try{
   audio??=new AudioContext();
   const t0=audio.currentTime;
   for(let i=0;i<5;i++){
     const o=audio.createOscillator(),f=audio.createBiquadFilter(),g=audio.createGain(),t=t0+i*.24;
     o.type='sawtooth';const base=fake?150:175;
     o.frequency.setValueAtTime(base+Math.sin(i*2.1)*40,t);o.frequency.linearRampToValueAtTime(base+Math.cos(i*1.7)*55,t+.2);
     f.type='bandpass';f.frequency.value=950+i*120;f.Q.value=3;
     g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.04);g.gain.exponentialRampToValueAtTime(.0003,t+.21);
     o.connect(f);f.connect(g);
     const out=audioBus('voice');
     if(audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(out)}else g.connect(out);
     o.start(t);o.stop(t+.23);
   }
   campNoise(1.3,gain*.5,pan,1500,.7,0,'voice');
   // A voz falsa tem um sibilo por baixo e repete a última sílaba.
   if(fake){campNoise(.9,gain*.9,pan,5200,2,.9,'voice');campTicks(6,1.2,gain*1.2,pan)}
 }catch{}
}
// Lado do som (esquerda/direita) de um ponto do mapa, pela direção da câmera.
function campPanTo(x,z){const a=Math.atan2(x-cam.x,z-cam.z)-cam.yaw;return clamp(Math.sin(a),-1,1)}
function campGainAt(x,z,base=.06){return base*clamp(1-Math.hypot(x-cam.x,z-cam.z)/40,.15,1)}

// ---- Rádio velho e bandeira na praça (só desenhados na campanha; não mexem na colisão do mapa) ----
const campRadioPos=[9.6,-8.9],campFlagPos=[8.6,-11.2];
const campBeacons=[
 {id:'voz',x:-17.6,z:-1.8,label:'SINAL OESTE · A VOZ',name:'Sinal oeste: a voz que repete',
   desc:'Um pedido de socorro que se repete igualzinho, vindo da rua oeste. Cinco rádios, uma voz. O dela toca atrasado, como um eco: acha de onde ela vem de verdade.'},
 {id:'ninho',x:17.6,z:-1.8,label:'SINAL LESTE · BATIDAS',name:'Sinal leste: as batidas',
   desc:'Batidas no chão da rua leste, como algo grande pulando. A Mãe-Saltante tem couraça: só cai de verdade quando erra o salto.'}
];
const campHatch=[-6,-14];
const campPolice=[-7.5,19.2]; // viatura largada de lado na rua norte, junto da barricada e longe dos bueiros (decoração da campanha, com colisão própria)

// ---- Pista do fim da onda 2: ameaça das ondas 3 a 5 ----
// spit: Cuspidoras (azuis) pressionam a rua aberta. leap: Saltantes (amarelas) tornam a passagem estreita mais arriscada.
// A pista fala da ameaça e do terreno, nunca de um ponto de nascimento, e não escolhe a compra por ti.
const campThreats={
 spit:{breed:1,share:.42,sign:'5ab4e8',lines:['RÁDIO · …kshh… as azuis cospem de longe… na rua aberta não tem onde se esconder…','A bandeira treme e pinga: as Cuspidoras vêm nas próximas ondas. Rua aberta e praça viram alvo.']},
 leap:{breed:3,share:.38,sign:'f2c94c',lines:['RÁDIO · …tum… tum… as amarelas pulam… num corredor estreito não dá pra desviar…','A bandeira bate em trancos: as Saltantes vêm nas próximas ondas. Passagem estreita vira armadilha.']}
};
function campGiveHint(){
 if(camp.hinted)return;
 camp.hinted=true;camp.threat=Math.random()<.5?'spit':'leap';
 // Respiro maior depois da onda 2, pra dar tempo de ouvir a pista e decidir antes da onda 3.
 interlude=Math.max(interlude,18);
 const t=campThreats[camp.threat];
 camp.flagSign=60;
 campSay(t.lines[0],6);campSay(t.lines[1],6.5);
 
 campTicks(camp.threat==='spit'?26:10,2.6,.08,campPanTo(campRadioPos[0],campRadioPos[1]));
 if(camp.threat==='leap')for(let i=0;i<4;i++)campNoise(.09,.09,campPanTo(...campRadioPos),180,1,.5+i*.55);
}
// Mais da raça da pista nas ondas 3 a 5 (troca algumas cobras comuns na hora em que nascem).
function campThreatSpawn(){
 if(!camp.threat||round<3||round>5)return;
 const e=mobs[mobs.length-1],t=campThreats[camp.threat];
 if(!e||e.boss||e.type>3||e.type===t.breed||Math.random()>t.share)return;
 e.type=t.breed;e.hp=e.maxHp=Math.round(snakeHealth(t.breed,round)*2)/2;
}

// ---- Etapas ----
function campSetStage(stage){
 camp.stage=stage;
 if(stage==='seek')campPathSeek();
 campObjective();
}
function campObjective(){
 let text='';const sc=camp.on&&!camp.tutorial&&!camp.inCrypt?scObjective():null;
 if(!camp.on)text='';
 else if(camp.tutorial)text='';
 else if(sc!==null)text=sc;
 else if(camp.inCrypt)text=camp.guardianDone?(camp.partDrop?'Pega a peça que o guardião largou':camp.partOwned&&camp.partWeapon<0?'Bancada: encaixa o estabilizador numa arma':'A passagem secreta atrás da Sala dos Totens sobe pro castelo'):camp.guardianAwake?'O guardião':cryptGate&&cryptGate.open?'A grade subiu · entra na Sala dos Totens':'Acha as duas alavancas ('+(camp.levers?camp.levers.size:0)+'/2)';
 else if(camp.stage==='waves')text=camp.najaDown?'':round<3?'Sobrevive · o rádio na praça está chiando':round<campNajaRound?'Sobrevive':'A Naja Rainha';
 else if(camp.stage==='key')text='';
 else if(camp.stage==='seek')text=campPathObjective();
 else if(camp.stage==='encounter')text=campPathFightHint();
 else if(camp.stage==='calm')text='Calmaria · a vila ficou quieta ('+Math.ceil(camp.calm)+' s)';
 else if(camp.stage==='respite')text='Respiro · próxima onda em '+Math.ceil(camp.respite)+' s';
 else if(camp.stage==='between')text='Sobrevive '+(camp.betweenLeft>1?'mais '+camp.betweenLeft+' ondas':'a esta onda')+' · depois a chave abre '+campPathNextPlace();
 else if(camp.stage==='survival')text=camp.guardianDone?(camp.sc?.toCastle?'':'Volta pelo alçapão · a passagem atrás da Sala dos Totens sobe pro castelo'):'A chave está completa · o alçapão perto da fonte, na praça';
 if(text!==camp.objective){camp.objective=text;$('campGoal').textContent=text;$('campGoal').hidden=!text}
}
function campGiveFragment(id,name){
 if(camp.fragments.has(id))return;
 camp.fragments.add(id);
 tell('FRAGMENTO · '+name.toUpperCase()+' ('+camp.fragments.size+'/3)',3.4);
 sound(660,.25,'triangle');sound(990,.35,'triangle');sound(1320,.5,'sine');
 campHud();
 if(camp.fragments.size>=3&&!camp.cryptOpen){
   camp.cryptOpen=true;
   campSay('Os três fragmentos se encaixam. O alçapão perto da fonte, na praça, destrancou. Lá embaixo as ondas esperam.',6.5);
   camp.cryptChapterDue=true;
 }
}
function campHud(){
 const el=$('campFrags');
 el.hidden=!camp.on;
 if(!camp.on)return;
 // (1.27) A chave é um modelo 3D girando (campaign/key-hud.js); o resto do painel fica ao lado dela.
 if(!$('campKey3d'))el.innerHTML='<canvas id="campKey3d" width="44" height="44"></canvas><span id="campFragsTxt"></span>';
 $('campKey3d').hidden=(camp.key<1&&!camp.keyDrop)||camp.keySpent;
 $('campFragsTxt').innerHTML=
   (camp.partOwned?'<em>'+(camp.partWeapon>=0?'ESTAB. · '+guns[camp.partWeapon].name.toUpperCase():'ESTAB. · NA MOCHILA')+'</em>':'')+
   (campBottlesHave()?'<em class="bottles" title="Garrafas de sangue">'+Array.from({length:Math.max(2,campBottlesHave())},(_,i)=>i).map(i=>'<i class="cb'+(i<campBottlesLeft()?' full':i<campBottlesHave()?' used':'')+'"></i>').join('')+'</em>':'')+
   (camp.heart?'<em class="heart'+(clock>=(camp.heartReady||0)?' ready':'')+'" title="Coração do Guardião"><i></i></em>':'')+
   '<em class="tapes">GRAVAÇÕES '+camp.tapes.size+'/'+campTapes.length+'</em>'+(campInvItems().length?'<em class="items">I · ITENS '+campInvItems().length+'</em>':'');
}

// ---- A cada quadro ----
function campUpdate(dt){
 if(!camp.on||mode!=='live')return;
 campRadioTick(dt);
 camp.flagSign=Math.max(0,camp.flagSign-dt);
 // Lore em falas curtas, sem parar a partida.
 // Abertura (capítulo I) no primeiro quadro da partida.
 // Primeiro o prólogo na estrada (tutorial); ele termina na abertura do capítulo I.
 if(!camp.openingPlayed){camp.openingPlayed=true;if(campTutorialWanted())tutBegin();else campPlayOpening();return}
 if(camp.tutorial){tutUpdate(dt);return}
 campBossAmmoTick(dt);
 campPeekTick(dt);
 if(camp.heart){const r=clock>=(camp.heartReady||0);if(r!==camp.heartLit){camp.heartLit=r;campHud()}}
 if(round===1&&clock-camp.started>4)campSayOnce('intro','RÁDIO · …kshh… alguém na escuta? Aqui é a praça da Vila Víbora. Elas estão diferentes… espertas.',6);
 if(round===2)campSayOnce('help1','RÁDIO · …socorro… tô perto da fonte… venham… por favor…',5);
 if(round===4)campSayOnce('help2','RÁDIO · …socorro… tô perto da fonte… venham… por favor… (a mesma voz, as mesmas pausas)',5.5);
 if(round===6)campSayOnce('help3','RÁDIO · …kshh… isso não é gente. É uma delas imitando a gente. E tem uma bem maior embaixo da praça.',6);
 if(round===campNajaRound&&bossPending>0&&!camp.najaDown&&!camp.said.has('naja')){campSayOnce('naja','RÁDIO · [chiado] …o chão… ela tá embaixo da gente…',4.5);campPlayNajaChapter()}
 // Fim da onda 2: a pista chega no respiro, antes de tu gastar os pontos da onda.
 if(round===2&&!spawnLeft&&!mobs.length&&!camp.hinted)campGiveHint();
 // Calmaria depois da Naja: a vila fica quieta um pouco antes dos sinais.
 if(camp.stage==='calm'){camp.calm-=dt;if(camp.calm<campCalmTime-5)campSayOnce('calm','…silêncio. Pela primeira vez em semanas, a vila não faz barulho nenhum.',5);if(camp.calm<=0)campDropKey((camp.najaAt||{x:0}).x,(camp.najaAt||{z:-6}).z,'naja');else if(campQuakeOn()&&Math.random()<dt*4)addPunch(.008,.006,0)}
 else if(campQuakeOn()&&Math.random()<dt*4)addPunch(.01,.008,0);
 if(camp.stage==='respite'){
   const before=Math.ceil(camp.respite);
   camp.respite-=dt;
   if(camp.respite<=0){
     camp.stage=camp.key>=4?'survival':'between';camp.betweenLeft=campBetweenWaves;camp.betweenDone=0;
     round++;beginRound();
   }else if(Math.ceil(camp.respite)<before&&before<=5)tell('Próxima onda em '+Math.ceil(camp.respite)+' s',.9);
 }
 // A peça volta pra mochila se a arma dela saiu do inventário (troca na caixa).
 if(camp.partWeapon>=0&&weapon!==camp.partWeapon&&!slots.some((s,i)=>s&&i!==active&&s.weapon===camp.partWeapon)){
   camp.partWeapon=-1;campHud();
 }
 if(camp.cryptChapterDue&&camp.stage!=='encounter'&&!(camp.grab&&camp.grab.key)&&!campCut){camp.cryptChapterDue=false;campPlayCryptChapter()}
 campPathUpdate(dt);
 campEncounterUpdate(dt);
 campCryptUpdate(dt);
 scUpdate(dt);campRocketsUpdate(dt);campStatsTrack(dt);
 campObjective();campSyncLabels();
}

// ---- Interação (E): antenas, alçapão, bancada, totens e escada usam o mesmo painel das bancas ----
function campInteractables(){
 const list=[];
 if(camp.tutorial){tutInteractables(list);return list}
 if(camp.space)scInteractables(list);
 else if(!camp.inCrypt){
   campPathInteractables(list);scInteractables(list);
   if(camp.cryptOpen)list.push({x:campHatch[0],z:campHatch[1],r:2.2,name:'Alçapão da cripta',
     desc:camp.guardianDone?'Desce pra bancada da cripta. As ondas esperam enquanto tu estiver lá embaixo.':'A chave completa abriu o alçapão. Uma escada de ferro desce pra masmorra. As ondas esperam enquanto tu estiver lá.',
     status:'',act:campEnterCrypt});
 }else campCryptInteractables(list);
 campTapeInteractables(list);
 return list;
}
function campNearby(){
 let best=null,dist=Infinity;
 for(const it of campInteractables()){
   const d=Math.hypot(it.x-cam.x,it.z-cam.z);
   if(d<it.r&&d<dist){best=it;dist=d}
 }
 return best;
}

// ---- Menu e reinício ----
function campStartFromMenu(){campaignNext=true;$('go').onclick?.()}
function initCampaign(){
 $('go').insertAdjacentHTML('afterend','<button id="campBtn" type="button">Campanha solo (teste)</button>');
 $('arena').insertAdjacentHTML('beforeend','<div id="campRadio" aria-live="polite"><b>RÁDIO</b><span></span></div><div id="campGoal" hidden></div><div id="campFrags" hidden></div>');
 // O botão normal sempre começa o Solo clássico; "Jogar de novo" repete o modo da última partida.
 $('go').addEventListener('click',()=>{if(mode==='intro')campaignNext=false},true);
 $('campBtn').onclick=campStartFromMenu;
 buildCrypt();
 const wrapG=(name,fn)=>{window[name]=fn(window[name])};
 wrapG('reset',orig=>function(){
   if(campCut){flashlight=campCut.light;campCut=null;document.body.classList.remove('cutscene')}
   const inCoop=typeof coop!=='undefined'&&coop;
   camp=campFresh(campaignNext&&!inCoop);
   // Solo clássico na primeira vez: liga só o tutorial; no fim dele a campanha desliga e segue o Solo de sempre.
   if(!camp.on&&!inCoop&&!demoMode&&campTutorialWanted()){camp=campFresh(true);camp.soloTutorial=true}
   camp.started=clock;campCryptReset();campReviveOn();$('campChapter').textContent='';
   const r=orig.apply(this,arguments);
   document.body.classList.toggle('campaign',camp.on);
   $('campRadio').classList.remove('on');campObjective();campHud();campSyncLabels();
   return r;
 });
 wrapG('setMode',orig=>function(m){
   const r=orig.apply(this,arguments);
   // Voltar pro menu encerra a campanha: nada dela vaza pra próxima partida (Solo ou Co-op).
   if(m==='intro'){if(campCut){flashlight=campCut.light;campCut=null;document.body.classList.remove('cutscene')}campaignNext=false;camp=campFresh(false);document.body.classList.remove('campaign');campSyncLabels();campHud();campObjective()}
   $('campBtn').hidden=m!=='intro';
   if(m!=='live')$('campRadio').classList.remove('on');
   return r;
 });
 wrapG('update',orig=>function(dt){
   const wasBreak=interlude>0,r=orig.apply(this,arguments);
   // Respiro maior entre as ondas da história (o jogo põe 3 s no começo).
   if(camp.on&&!wasBreak&&interlude>0&&interlude<campBreather(round))interlude=campBreather(round);
   campUpdate(dt);return r});
 wrapG('activateFixture',orig=>function(site){const r=orig.apply(this,arguments);if(camp.on)campPathFixtureOpened(site);return r});
 wrapG('spawn',orig=>function(){const r=orig.apply(this,arguments);if(r&&camp.on){campThreatSpawn();if(!camp.tutorial&&round<campNajaRound)spawnDelay*=1.35}return r});
 // Ondas 1 a 4 rendem um pouco menos por abate na campanha (o resto do jogo não muda).
 wrapG('damage',orig=>function(e){
   if(!camp.on||round>5||e.boss)return orig.apply(this,arguments);
   const before=points,r=orig.apply(this,arguments);
   if(r&&points>before)points=before+Math.round((points-before)*campEarlyPointShare);
   return r;
 });
 wrapG('showNearbyOffer',orig=>function(){
   orig.apply(this,arguments);
   if(!camp.on)return;
   if(camp.inCrypt||camp.tutorial||camp.space){near=null;$('use').style.display='none'}
   // Pack-a-Punch e alas do castelo ficam selados até a Naja cair.
   if(near&&near.id===3&&!camp.najaDown){$('offer').textContent='Pack-a-Punch · Selado';$('desc').textContent=''}
   if(near&&near.id===6&&camp.reviveSold){near=null;$('use').style.display='none'}
   const it=campNearby();
   if(!it)return;
   const shopDist=near?Math.hypot(near.x-cam.x,near.z-cam.z):Infinity;
   if(near&&shopDist<Math.hypot(it.x-cam.x,it.z-cam.z))return;
   near={camp:it,x:it.x,z:it.z};
   $('use').style.display='block';
   $('offer').textContent=it.name+' · '+(it.status||'E');
   $('desc').textContent=it.desc;
 });
 // (1.33) Pedido do Lobo: na campanha o Revive se compra uma vez só; depois a máquina apaga.
 wrapG('buy',orig=>function(){
   if(!camp.on||!near||near.camp||near.id!==6)return orig.apply(this,arguments);
   if(camp.reviveSold)return;
   const before=points,r=orig.apply(this,arguments);
   if(points<before){camp.reviveSold=true;campReviveOff()}
   return r;
 });
 wrapG('buy',orig=>function(){
   if(camp.on&&mode==='live'&&near&&near.camp){if(!near.camp.status)near.camp.act();else tell(near.camp.status);return}
   if(camp.on&&near&&near.id===3&&!camp.najaDown){tell('Selado');return}
   return orig.apply(this,arguments);
 });
 wrapG('fixtureOffer',orig=>function(site){
   const o=orig.apply(this,arguments);
   if(camp.on&&site.style==='iron'&&!camp.najaDown&&site.open<1)o.status='Selado até a Naja Rainha cair';
   if(camp.on&&site.fixture==='door')campPathDoorOffer(site,o);
   if(camp.on&&(site.fixture==='gate'||site.fixture==='trap'||site.fixture==='turret')){const lock=campDistrictLock(site.district);if(lock)o.status=site.fixture==='gate'?lock:'Abra o portão'}
   return o;
 });
 // (1.27) Coração do Guardião: segura uma pancada a cada 12 s.
 wrapG('wound',orig=>function(message,amount=32){if(inv<=0&&mode==='live'&&!demoMode&&campHeartBlock(amount))return;return orig.apply(this,arguments)});
 wrapG('applyRecoil',orig=>function(){
   if(!campPartOnWeapon())return orig.apply(this,arguments);
   const p=cam.pitch,y=cam.yaw,vp=punch.vp,vr=punch.vr;
   const r=orig.apply(this,arguments);
   cam.pitch=p+(cam.pitch-p)*campStab.recoil;cam.yaw=y+(cam.yaw-y)*campStab.recoil;
   punch.vp=vp+(punch.vp-vp)*campStab.recoil;punch.vr=vr+(punch.vr-vr)*campStab.recoil;
   return r;
 });
 wrapG('hud',orig=>function(){const r=orig.apply(this,arguments);if(campPartOnWeapon())$('weapon').textContent+=' ◈';return r});
 wrapG('drawCastle',orig=>function(){orig.apply(this,arguments);if(camp.on)campDraw()});
 wrapG('castleLights',orig=>function(active){orig.apply(this,arguments);if(camp.on)campLights(active)});
 installEncounterHooks(wrapG);
 installCryptHooks(wrapG);
 installHoodedHooks(wrapG);
 installStoryHooks(wrapG);
 installTutorialHooks(wrapG);
 installPathHooks(wrapG);
 installCastleStoryHooks(wrapG);
 installCastleBossHooks(wrapG);
 installNecroHooks(wrapG);installClockGameHooks(wrapG);installMusicBoxHooks(wrapG);installTapeRitualHooks(wrapG);installRelicHooks(wrapG);installCount134Hooks(wrapG);installBatHooks(wrapG);installCutLifeHooks(wrapG);installHeartFxHooks(wrapG);installCampReportHooks(wrapG);installLibHintHooks(wrapG);installBossSmartHooks(wrapG);
 installInventoryHooks(wrapG);
}

// ---- Desenho na vila: rádio, bandeira, antenas dos sinais e alçapão ----
function campDraw(){
 if(camp.tutorial){tutDraw();return}
 campDrawTapes();
 // A morte própria das Encapuzadas (cristal, queda e pó) vale em qualquer lugar: masmorra, vila e castelo.
 campDrawHoodDeaths();
 if(camp.inCrypt){campDrawCrypt();return}
 campDrawRockets();
 if(camp.space){scDraw();return}
 scDraw();campDrawDecor();campDrawLocks();campDrawQuake();campDrawReviveOff();
 const [rx,rz]=campRadioPos,y=1.32;
 box(rx,y,rz,.7,.38,.32,'4a3b2c');box(rx,y+.06,rz-.17,.5,.22,.02,'2b2620');
 box(rx-.17,y+.14,rz-.18,.14,.14,.02,camp.radioT>0&&Math.sin(clock*30)>0?'ffcf7a':'7a5a32');
 box(rx+.2,y+.38,rz,.03,.9,.03,'9a9aa0');
 // Bandeira vinho rasgada num mastro. Quando a pista está ativa, ela treme e mostra um símbolo
 // (gota para as Cuspidoras, ziguezague para as Saltantes): forma e cor, não só cor.
 const [fx0,fz0]=campFlagPos,top=4.4;
 box(fx0,0,fz0,.09,top+.2,.09,'5a5650');
 const sign=camp.flagSign>0&&camp.threat?campThreats[camp.threat]:null,shake=sign?2.6:1;
 // O pano abre virado pra praça (dá pra ler de frente vindo do começo da partida).
 const cloth=(u,v)=>{const wave=Math.sin(clock*(sign?7:2.2)+u*3.2)*.16*u*shake,along=u*2.2;return [fx0+along*.42+wave*.91,top-v*1.3+Math.sin(u*2+clock)*.03,fz0-along*.91+wave*.42]};
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
   if(i===5&&j===1||i===4&&j===2)continue; // rasgos
   const u0=i/6,u1=(i+1)/6,v0=j/3,v1=(j+1)/3;
   const dark=(i+j)%2?'5a1424':'6e1a2c';
   face([cloth(u0,v0),cloth(u1,v0),cloth(u1,v1),cloth(u0,v1)],sign&&Math.sin(clock*9)>.6?'8a2a3a':dark,1);
 }
 if(sign){
   const c=sign.sign,pt=(u,v,d=.04)=>{const q=cloth(u,v);return [q[0]-d*.91,q[1],q[2]-d*.42]};
   if(camp.threat==='spit'){face([pt(.45,.25),pt(.55,.45),pt(.5,.72),pt(.4,.45)],c,1.3);for(const u of [.3,.65,.72])blob(...pt(u,.8),.05,.05,.05,c,5,3)}
   else for(const o of [0,.3]){face([pt(.25,.45+o),pt(.47,.2+o),pt(.47,.32+o),pt(.25,.57+o)],c,1.3);face([pt(.47,.2+o),pt(.69,.45+o),pt(.69,.57+o),pt(.47,.32+o)],c,1.3)}
 }
 // Antenas dos sinais: mastro com luz piscando e feixe, só enquanto o sinal espera.
 campDrawPath();
 if(camp.cryptOpen){
   const [hx,hz]=campHatch;
   // Moldura de pedra baixa com grade e um brilho roxo saindo de baixo (não bloqueia o caminho).
   for(const [dx,dz,w,d] of [[0,-.85,1.9,.2],[0,.85,1.9,.2],[-.85,0,.2,1.5],[.85,0,.2,1.5]])box(hx+dx,0,hz+dz,w,.22,d,'5a5250');
   box(hx,.02,hz,1.5,.04,1.5,'1a1420');
   // Descendo: a grade abre e aparece o topo da escada de ferro; fechado, a grade fica no lugar.
   if(camp.stairs){box(hx,.03,hz,1.4,.03,1.4,'050407');for(const sx of [-.32,.32])box(hx+sx,-1.2,hz+.62,.06,1.6,.06,'5a5560');for(let y=-1;y<.35;y+=.34)box(hx,y,hz+.62,.64,.04,.05,'7a7480');box(hx-.9,.05,hz,.06,.05,1.5,'6a6470')}
   else for(let k=-2;k<=2;k++)box(hx+k*.28,.06,hz,.06,.05,1.5,'6a6470');
   if(Math.sin(clock*3)>0)for(let k=0;k<4;k++)blob(hx+Math.sin(clock+k)*.4,.3+((clock*.6+k*.25)%1)*1.2,hz+Math.cos(clock*1.3+k)*.4,.07,.07,.07,'c9a0ff',5,3);
 }
 campDrawEncounter();
}
// Etiquetas flutuantes das antenas e do alçapão (entram e saem da lista conforme a etapa).
const campLabels={voz:{x:-17.6,y:4.2,z:-1.8,text:'SINAL OESTE · A VOZ',range:45},ninho:{x:17.6,y:4.2,z:-1.8,text:'SINAL LESTE · BATIDAS',range:45},hatch:{x:-6,y:1.2,z:-14,text:'ALÇAPÃO DA CRIPTA',range:14}};
function campSyncLabels(){
 const want=new Set();
 if(camp.on&&!camp.inCrypt){
   if(camp.cryptOpen)want.add(campLabels.hatch);
 }
 for(const l of Object.values(campLabels)){
   const i=labels.indexOf(l);
   if(want.has(l)&&i<0)labels.push(l);else if(!want.has(l)&&i>=0)labels.splice(i,1);
 }
 // (1.30) Na campanha o Posto, a Escola e o Beco só abrem com a chave (ou nunca): a placa não mostra preço.
 for(const d of doors){
   if(d.name!=='Posto'&&d.name!=='Escola'&&d.name!=='Beco')continue;
   d.label??=labels.find(l=>l.x===d.x&&l.z===d.z&&l.text.startsWith(d.name.toUpperCase()+' • '));
   if(d.label)d.label.text=d.name.toUpperCase()+(camp.on?'':' • '+d.cost);
 }
}
function campLights(active){
 const add=(x,y,z,hex,r,k)=>{const n=parseInt(hex,16);active.push({x,y,z,r2:r*r,inv:1/(r*r),r:(n>>16&255)/255*k,g:(n>>8&255)/255*k,b:(n&255)/255*k})};
 if(camp.tutorial){tutLights(add);return}
 if(camp.inCrypt){campCryptLights(add);return}
 if(camp.space){scLights(add);return}
 scCourtLights(add);campBossCastleLights(add);
 if(camp.radioT>0)add(campRadioPos[0],1.6,campRadioPos[1],'ffb060',3.2,.7+.3*Math.sin(clock*20));
 if(camp.flagSign>0&&camp.threat)add(campFlagPos[0]+.8,3.6,campFlagPos[1],campThreats[camp.threat].sign,4.5,.55+.35*Math.sin(clock*8));
 campPathLights(add);
 if(camp.cryptOpen)add(campHatch[0],.5,campHatch[1],'a070ff',3,.6);
 campEncounterLights(add);
 campDecorLights(add);
}
// (1.33) Máquina de Revive apagada na campanha depois da única compra: frente escura, sem placa e sem luz.
const campReviveSpot={x:-26,z:-18.45};
let campReviveSaved=null;
function campReviveParts(){
 const label=labels.find(l=>/^REVIVE/.test(l.text||'')&&Math.abs(l.x-campReviveSpot.x)<.1);
 const light=lights.find(L=>Math.abs(L.x-campReviveSpot.x)<.1&&Math.abs(L.z-campReviveSpot.z)<.1);
 return {label,light};
}
function campReviveOff(){
 const {label,light}=campReviveParts();
 if(!campReviveSaved)campReviveSaved={text:label?.text,rgb:light?[light.r,light.g,light.b]:null};
 if(label)label.text='';
 if(light){light.r=light.g=light.b=0}
 sfxNamed('powerdown',.6,1,campReviveSpot.x,campReviveSpot.z);
}
function campReviveOn(){
 if(!campReviveSaved)return;
 const {label,light}=campReviveParts();
 if(label&&campReviveSaved.text)label.text=campReviveSaved.text;
 if(light&&campReviveSaved.rgb)[light.r,light.g,light.b]=campReviveSaved.rgb;
 campReviveSaved=null;
}
function campDrawReviveOff(){
 if(!camp.reviveSold)return;
 const {x,z}=campReviveSpot,f=z+.49;
 face([[x-.52,.12,f],[x+.52,.12,f],[x+.52,2.3,f],[x-.52,2.3,f]],'15141b',.9);
 // tela e lâmpadas apagadas (ficam um pouco à frente da porta)
 face([[x-.45,1.56,z+.63],[x+.45,1.56,z+.63],[x+.45,2.24,z+.63],[x-.45,2.24,z+.63]],'1b1b24',.9);
 for(let n=0;n<3;n++)face([[x+(n-1)*.24-.06,1.72,z+.64],[x+(n-1)*.24+.06,1.72,z+.64],[x+(n-1)*.24+.06,1.98,z+.64],[x+(n-1)*.24-.06,1.98,z+.64]],'2a3340',.8);
}
