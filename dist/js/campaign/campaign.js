'use strict';
// Campanha solo (teste): modo próprio no menu, separado do Solo e do Co-op.
// Ritmo: ondas 1-2 → pista no rádio → caixa ou castelo nas ondas 3-5 → Naja na onda 5 →
// respiro com dois sinais → os dois encontros em qualquer ordem → três fragmentos → cripta ao sul →
// guardião → estabilizador numa arma, na bancada. Depois disso a partida segue em sobrevivência.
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
   speakers:[],totems:[],partDrop:null,objective:'',tapes:new Set(),levers:new Set(),chapter:0};
}
// ---- Números da campanha (experimento, provisórios) ----
const campRitualSouls=30;          // almas pro portão do castelo na campanha (no clássico são 50)
const campEarlyPointShare=.9;      // ondas 1-4 rendem 10% menos por abate: no fim da onda 2 não dá pra caixa + castelo
const campNajaRewardShare=.6;      // a Naja da campanha paga 60% do prêmio normal
const campRespite=22;              // respiro depois de cada encontro
const campStab={recoil:.72,aim:1/1.24}; // estabilizador: ~28% menos recuo, mira ~24% mais lenta

// ---- Ganchos chamados pelo jogo (definidos sempre; sem campanha devolvem o comportamento clássico) ----
function campaignBossRound(r){return camp.on&&r===5&&!camp.najaDown}
function campaignRitualGoal(classic){return camp.on?campRitualSouls:classic}
function campaignHoldsWaves(){
 if(!camp.on)return false;
 if(camp.inCrypt||camp.tutorial)return true;
 if(camp.stage==='between'&&!spawnLeft&&!mobs.length&&!bossPending){
   // A onda entre os encontros acabou: dá a recompensa de fim de onda e volta pro rádio.
   grenades=Math.min(grenadeLimit(),grenades+1);hp=Math.min(maxHP,hp+15);hud();
   campSetStage('signals');
   return true;
 }
 return camp.stage==='signals'||camp.stage==='encounter'||camp.stage==='respite'||camp.stage==='calm';
}
function campaignAimRate(){return campPartOnWeapon()?campStab.aim:1}
function campaignInCrypt(){return camp.on&&(camp.inCrypt||camp.tutorial)}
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
function campNoise(dur,gain=.05,pan=0,freq=1800,q=.8,delay=0){
 if(muted)return;
 try{
   audio??=new AudioContext();
   const n=Math.max(1,Math.floor(audio.sampleRate*dur)),buf=audio.createBuffer(1,n,audio.sampleRate),d=buf.getChannelData(0);
   for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(Math.random()<.9?.4:1);
   const src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime+delay;
   src.buffer=buf;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
   g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0004,t+dur);
   src.connect(f);f.connect(g);
   if(audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(audio.destination)}else g.connect(audio.destination);
   src.start(t);
 }catch{}
}
function campStatic(dur,gain=.05,pan=0){campNoise(dur,gain,pan,1600,.6)}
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
     if(audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(audio.destination)}else g.connect(audio.destination);
     o.start(t);o.stop(t+.23);
   }
   campNoise(1.3,gain*.5,pan,1500,.7);
   // A voz falsa tem um sibilo por baixo e repete a última sílaba.
   if(fake){campNoise(.9,gain*.9,pan,5200,2,.9);campTicks(6,1.2,gain*1.2,pan)}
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
 campSay('Caixa (950) dá poder agora. O portão da Capela (1250) adianta a rota do castelo. Não dá pros dois agora.',6.5);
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
 if(stage==='signals'){
   const left=campBeacons.filter(b=>!camp.done.has(b.id));
   if(left.length===2){
     campPlaySignalsChapter();
     campSay('Dois sinais: rua oeste (a voz) e rua leste (as batidas). Vai até uma antena e aperta E. As ondas esperam.',6);
   }else if(left.length===1){
     campSay('RÁDIO · Resta um sinal: '+left[0].name.toLowerCase()+'. As ondas esperam tu ir.',5.5);
   }
   tell('RESPIRO · siga um sinal de rádio',3);
 }
 campObjective();
}
function campObjective(){
 let text='';
 if(!camp.on)text='';
 else if(camp.tutorial)text='';
 else if(camp.inCrypt)text=camp.guardianDone?(camp.partDrop?'Pega a peça que o guardião largou':camp.partOwned&&camp.partWeapon<0?'Bancada: encaixa o estabilizador numa arma':'Sobe a escada pra voltar à praça'):camp.guardianAwake?'Quebra os três totens na faca ('+tutKey('knife')+') · e não corre em linha reta':cryptGate&&cryptGate.open?'A grade subiu · entra na Sala dos Totens':'Acha as duas alavancas ('+(camp.levers?camp.levers.size:0)+'/2) · anda agachado, elas ouvem';
 else if(camp.stage==='waves')text=camp.najaDown?'':round<3?'Sobrevive · o rádio na praça está chiando':round<5?'Caixa ou castelo? A Naja vem na onda 5':'A Naja Rainha';
 else if(camp.stage==='signals')text='Siga um sinal: '+campBeacons.filter(b=>!camp.done.has(b.id)).map(b=>b.id==='voz'?'rua oeste':'rua leste').join(' ou ');
 else if(camp.stage==='encounter')text=camp.current==='voz'?'Acha o rádio que é a cobra (chega perto) e ataca quando ela sair':'Faz ela errar o salto e atira enquanto ela está presa';
 else if(camp.stage==='calm')text='Calmaria · a vila ficou quieta ('+Math.ceil(camp.calm)+' s)';
 else if(camp.stage==='respite')text='Respiro · próxima onda em '+Math.ceil(camp.respite)+' s';
 else if(camp.stage==='between')text='Sobrevive a esta onda · depois o último sinal';
 else if(camp.stage==='survival')text=camp.guardianDone?'Sobrevivência':'A cripta abriu · alçapão perto da fonte, na praça';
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
 const names={coroa:'Coroa',voz:'Voz',ninho:'Ninho'};
 el.innerHTML='<small>FRAGMENTOS</small>'+['coroa','voz','ninho'].map(id=>'<i class="'+(camp.fragments.has(id)?'got':'')+'" title="'+names[id]+'">'+(camp.fragments.has(id)?'◆':'◇')+'</i>').join('')+
   (camp.partOwned?'<em>'+(camp.partWeapon>=0?'ESTAB. · '+guns[camp.partWeapon].name.toUpperCase():'ESTAB. · NA MOCHILA')+'</em>':'')+
   '<em class="tapes">GRAVAÇÕES '+camp.tapes.size+'/'+campTapes.length+'</em>';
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
 if(round===1&&clock-camp.started>4)campSayOnce('intro','RÁDIO · …kshh… alguém na escuta? Aqui é a praça da Vila Víbora. Elas estão diferentes… espertas.',6);
 if(round===2)campSayOnce('help1','RÁDIO · …socorro… tô perto da fonte… venham… por favor…',5);
 if(round===4)campSayOnce('help2','RÁDIO · …socorro… tô perto da fonte… venham… por favor… (a mesma voz, as mesmas pausas)',5.5);
 if(round===5&&bossPending>0&&!camp.najaDown&&!camp.said.has('naja')){campSayOnce('naja','RÁDIO · [chiado] …o chão… ela tá embaixo da gente…',4.5);campPlayNajaChapter()}
 // Fim da onda 2: a pista chega no respiro, antes de tu gastar os pontos da onda.
 if(round===2&&!spawnLeft&&!mobs.length&&!camp.hinted)campGiveHint();
 // Calmaria depois da Naja: a vila fica quieta um pouco antes dos sinais.
 if(camp.stage==='calm'){camp.calm-=dt;if(camp.calm<campCalmTime-5)campSayOnce('calm','…silêncio. Pela primeira vez em semanas, a vila não faz barulho nenhum.',5);if(camp.calm<=0)campSetStage('signals');else if(campQuakeOn()&&Math.random()<dt*4)addPunch(.008,.006,0)}
 else if(campQuakeOn()&&Math.random()<dt*4)addPunch(.01,.008,0);
 if(camp.stage==='respite'){
   const before=Math.ceil(camp.respite);
   camp.respite-=dt;
   if(camp.respite<=0){
     camp.stage=camp.fragments.size>=3?'survival':'between';
     round++;beginRound();
   }else if(Math.ceil(camp.respite)<before&&before<=5)tell('Próxima onda em '+Math.ceil(camp.respite)+' s',.9);
 }
 // A peça volta pra mochila se a arma dela saiu do inventário (troca na caixa).
 if(camp.partWeapon>=0&&weapon!==camp.partWeapon&&!slots.some((s,i)=>s&&i!==active&&s.weapon===camp.partWeapon)){
   camp.partWeapon=-1;tell('O estabilizador voltou pra mochila · encaixa de novo na bancada da cripta',3);campHud();
 }
 if(camp.cryptChapterDue&&camp.stage!=='encounter'){camp.cryptChapterDue=false;campPlayCryptChapter()}
 campEncounterUpdate(dt);
 campCryptUpdate(dt);
 campObjective();campSyncLabels();
}

// ---- Interação (E): antenas, alçapão, bancada, totens e escada usam o mesmo painel das bancas ----
function campInteractables(){
 const list=[];
 if(camp.tutorial){tutInteractables(list);return list}
 if(!camp.inCrypt){
   if(camp.stage==='signals')for(const b of campBeacons)if(!camp.done.has(b.id))
     list.push({x:b.x,z:b.z,r:2.6,name:b.name,desc:b.desc,status:'',act:()=>campStartEncounter(b.id)});
   if(camp.cryptOpen)list.push({x:campHatch[0],z:campHatch[1],r:2.2,name:'Alçapão da cripta',
     desc:camp.guardianDone?'Desce pra bancada da cripta. As ondas esperam enquanto tu estiver lá embaixo.':'Os três fragmentos abriram o alçapão. Lá embaixo dorme o guardião. As ondas esperam enquanto tu estiver lá.',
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
   camp.started=clock;campCryptReset();$('campChapter').textContent='';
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
 wrapG('update',orig=>function(dt){const r=orig.apply(this,arguments);campUpdate(dt);return r});
 wrapG('spawn',orig=>function(){const r=orig.apply(this,arguments);if(r&&camp.on)campThreatSpawn();return r});
 // Ondas 1 a 4 rendem um pouco menos por abate na campanha (o resto do jogo não muda).
 wrapG('damage',orig=>function(e){
   if(!camp.on||round>4||e.boss)return orig.apply(this,arguments);
   const before=points,r=orig.apply(this,arguments);
   if(r&&points>before)points=before+Math.round((points-before)*campEarlyPointShare);
   return r;
 });
 wrapG('showNearbyOffer',orig=>function(){
   orig.apply(this,arguments);
   if(!camp.on)return;
   if(camp.inCrypt||camp.tutorial){near=null;$('use').style.display='none'}
   // Pack-a-Punch e alas do castelo ficam selados até a Naja cair.
   if(near&&near.id===3&&!camp.najaDown){$('offer').textContent='Pack-a-Punch · Selado até a Naja Rainha cair';$('desc').textContent='Na campanha, vencer a Naja muda o que tu pode comprar.'}
   const it=campNearby();
   if(!it)return;
   const shopDist=near?Math.hypot(near.x-cam.x,near.z-cam.z):Infinity;
   if(near&&shopDist<Math.hypot(it.x-cam.x,it.z-cam.z))return;
   near={camp:it,x:it.x,z:it.z};
   $('use').style.display='block';
   $('offer').textContent=it.name+' · '+(it.status||'E');
   $('desc').textContent=it.desc;
 });
 wrapG('buy',orig=>function(){
   if(camp.on&&mode==='live'&&near&&near.camp){if(!near.camp.status)near.camp.act();else tell(near.camp.status);return}
   if(camp.on&&near&&near.id===3&&!camp.najaDown){tell('O Pack-a-Punch está selado até a Naja Rainha cair');return}
   return orig.apply(this,arguments);
 });
 wrapG('fixtureOffer',orig=>function(site){
   const o=orig.apply(this,arguments);
   if(camp.on&&site.style==='iron'&&!camp.najaDown&&site.open<1)o.status='Selado até a Naja Rainha cair';
   return o;
 });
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
}

// ---- Desenho na vila: rádio, bandeira, antenas dos sinais e alçapão ----
function campDraw(){
 if(camp.tutorial){tutDraw();return}
 campDrawTapes();
 if(camp.inCrypt){campDrawCrypt();return}
 campDrawDecor();campDrawQuake();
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
 if(camp.stage==='signals')for(const b of campBeacons){
   if(camp.done.has(b.id))continue;
   box(b.x,0,b.z,.12,3.2,.12,'6a6a72');box(b.x,3.2,b.z,.9,.05,.05,'8a8a92');
   const blink=Math.sin(clock*6+(b.x>0?1:0))>0;
   blob(b.x,3.35,b.z,.16,.16,.16,blink?(b.id==='voz'?'ff7a6a':'ffd25a'):'5a4a3a',6,3);
   for(let k=0;k<6;k++){const h=3.5+k*1.4;face([[b.x-.06,h,b.z],[b.x+.06,h,b.z],[b.x+.06,h+1,b.z],[b.x-.06,h+1,b.z]],b.id==='voz'?'ff9a8a':'ffe08a',.7-k*.09)}
 }
 if(camp.cryptOpen){
   const [hx,hz]=campHatch;
   // Moldura de pedra baixa com grade e um brilho roxo saindo de baixo (não bloqueia o caminho).
   for(const [dx,dz,w,d] of [[0,-.85,1.9,.2],[0,.85,1.9,.2],[-.85,0,.2,1.5],[.85,0,.2,1.5]])box(hx+dx,0,hz+dz,w,.22,d,'5a5250');
   box(hx,.02,hz,1.5,.04,1.5,'1a1420');
   for(let k=-2;k<=2;k++)box(hx+k*.28,.06,hz,.06,.05,1.5,'6a6470');
   if(Math.sin(clock*3)>0)for(let k=0;k<4;k++)blob(hx+Math.sin(clock+k)*.4,.3+((clock*.6+k*.25)%1)*1.2,hz+Math.cos(clock*1.3+k)*.4,.07,.07,.07,'c9a0ff',5,3);
 }
 campDrawEncounter();
}
// Etiquetas flutuantes das antenas e do alçapão (entram e saem da lista conforme a etapa).
const campLabels={voz:{x:-17.6,y:4.2,z:-1.8,text:'SINAL OESTE · A VOZ',range:45},ninho:{x:17.6,y:4.2,z:-1.8,text:'SINAL LESTE · BATIDAS',range:45},hatch:{x:-6,y:1.2,z:-14,text:'ALÇAPÃO DA CRIPTA',range:14}};
function campSyncLabels(){
 const want=new Set();
 if(camp.on&&!camp.inCrypt){
   if(camp.stage==='signals')for(const b of campBeacons)if(!camp.done.has(b.id))want.add(campLabels[b.id]);
   if(camp.cryptOpen)want.add(campLabels.hatch);
 }
 for(const l of Object.values(campLabels)){
   const i=labels.indexOf(l);
   if(want.has(l)&&i<0)labels.push(l);else if(!want.has(l)&&i>=0)labels.splice(i,1);
 }
}
function campLights(active){
 const add=(x,y,z,hex,r,k)=>{const n=parseInt(hex,16);active.push({x,y,z,r2:r*r,inv:1/(r*r),r:(n>>16&255)/255*k,g:(n>>8&255)/255*k,b:(n&255)/255*k})};
 if(camp.tutorial){tutLights(add);return}
 if(camp.inCrypt){campCryptLights(add);return}
 if(camp.radioT>0)add(campRadioPos[0],1.6,campRadioPos[1],'ffb060',3.2,.7+.3*Math.sin(clock*20));
 if(camp.flagSign>0&&camp.threat)add(campFlagPos[0]+.8,3.6,campFlagPos[1],campThreats[camp.threat].sign,4.5,.55+.35*Math.sin(clock*8));
 if(camp.stage==='signals')for(const b of campBeacons)if(!camp.done.has(b.id))add(b.x,3.3,b.z,b.id==='voz'?'ff7a6a':'ffd25a',5,.6+.4*Math.sin(clock*6));
 if(camp.cryptOpen)add(campHatch[0],.5,campHatch[1],'a070ff',3,.6);
 campEncounterLights(add);
 campDecorLights(add);
}
