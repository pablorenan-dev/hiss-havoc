'use strict';
// Sons gravados (1.28). Troca os sons montados com osciladores por gravações reais, todas CC0
// (pacotes da Kenney e do rubberduck no OpenGameArt, ver sounds/credits.txt), em sounds/sfx/.
// Como funciona:
// - As peças dos chefes (rosnado, chiado, bote, estrondo, asas...) viram gravações. Todo som de chefe
//   que é montado com essas peças passa a ser gravado sem mexer em cada golpe.
// - Os sons de campanha com nome (sino, livro, caixão, portão...) ganham receita própria.
// - O sound(freq,dur,onda) antigo, usado em quase todo o jogo, escolhe uma gravação pelo tipo de bipe
//   (grave e longo vira estrondo, agudo curto vira clique, acorde de vitória vira brilho...). Quem
//   chama sfxNamed('nome') logo antes manda no som, e os bipes do mesmo instante ficam mudos.
// - Enquanto os arquivos não carregaram (ou se faltar algum), cai no som sintetizado de antes.
// Carrega antes do main.js: os embrulhos do installBossAudio ficam por fora deste.

const sfxBank={growl:4,roar:3,grunt:3,hiss:2,rattle:2,whoosh:3,snap:3,boom:3,bigboom:2,rumble:3,gurgle:3,glob:3,flutter:3,screech:2,dizzy:2,boing:3,hurtcreature:2,die:1,squeak:3,slam:3,stone:3,rockbreak:2,glassbreak:2,metalhit:3,lid:2,chain:3,lock:3,dooropen:2,doorclose:2,creak:2,gate:2,book:3,bookopen:1,bookclose:1,wood:3,coffin:2,bell:2,gong:2,chime:2,reward:2,magic:2,fire:3,force:3,zap:3,psy:2,powerdown:1,weird:2,splash:3,drip:3,cannon:2,bang:2,thruster:1,click:2,select:2,tick:2,clocktick:1,open:1,close:1,error:1,switch:2,pickup:3,ammo:3,coins:3,knife:3,blade:2,step:3,metalstep:2,drop:1,hit:3,death:1,paper:2,static:2,machine:1,spit:2};
const sfxBuf={};
let sfxBankStarted=false,sfxUiBus=null,sfxNamedAt=-1;
function sfxBankLoad(){
 if(sfxBankStarted)return;
 try{audio??=new AudioContext()}catch{return}
 sfxBankStarted=true;
 for(const [name,count] of Object.entries(sfxBank))for(let i=1;i<=count;i++)
   fetch('sounds/sfx/'+name+'-'+i+'.ogg').then(r=>{if(!r.ok)throw Error('sem som');return r.arrayBuffer()})
     .then(b=>audio.decodeAudioData(b)).then(buf=>{(sfxBuf[name]??=[])[i-1]=buf}).catch(()=>{});
}
function sfxHas(name){const list=sfxBuf[name];return !!(list&&list.some(Boolean))}
function sfxPick(name){const list=(sfxBuf[name]||[]).filter(Boolean);return list[Math.floor(Math.random()*list.length)]}
// Saída sem posição (interface, coleta, avisos), com um compressor leve.
function sfxUi(){
 if(!sfxUiBus){
   sfxUiBus=audio.createDynamicsCompressor();sfxUiBus.threshold.value=-16;sfxUiBus.ratio.value=3;
   const level=audio.createGain();level.gain.value=.55;sfxUiBus.connect(level);level.connect(audio.destination);
 }
 return sfxUiBus;
}
// Toca uma gravação num nó. len corta com um fade curto; jitter varia a altura pra não soar repetido.
function sfxPlayAt(name,out,t,{vol=1,rate=1,len=0,jitter=.05}={}){
 const buf=sfxPick(name);if(!buf)return false;
 const src=audio.createBufferSource(),g=audio.createGain();
 src.buffer=buf;src.playbackRate.value=Math.max(.3,rate*(1+(Math.random()*2-1)*jitter));
 g.gain.setValueAtTime(vol,t);
 src.connect(g);g.connect(out);src.start(t);
 const natural=buf.duration/src.playbackRate.value;
 if(len&&len<natural){g.gain.setValueAtTime(vol,t+len*.75);g.gain.exponentialRampToValueAtTime(.0001,t+len);src.stop(t+len+.03)}
 return true;
}
// Som com nome, sem posição (ou com posição se vier x,z). Devolve true se tocou a gravação.
function sfxNamed(name,vol=1,rate=1,x,z){
 if(muted)return false;
 sfxBankLoad();
 if(!sfxHas(name))return false;
 try{
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   let out;
   if(x!==undefined&&typeof sfxOut==='function'&&sfxReady())out=sfxOut(x,z,1,8);else out=sfxUi();
   sfxPlayAt(name,out,audio.currentTime,{vol,rate});
   sfxNamedAt=audio.currentTime;
   return true;
 }catch{return false}
}

// ---- Peças dos chefes ----
const sfxSynth={growl:sfxGrowl,hiss:sfxHiss,rattle:sfxRattle,whoosh:sfxWhoosh,snap:sfxSnap,boom:sfxBoom,rumble:sfxRumble,gurgle:sfxGurgle,glob:sfxGlob,flutter:sfxFlutter,screech:sfxScreech,dizzy:sfxDizzy,camp:sfxCamp,flame:flameLoopStart};
// A voz de cada chefe (base do rosnado) vira a velocidade da gravação: Naja (46) fica natural.
const sfxVoiceRate=base=>clamp((base||46)/46,.55,1.9);
sfxGrowl=function(out,t,length,base,volume){
 if(!sfxHas('growl'))return sfxSynth.growl.apply(this,arguments);
 const rate=sfxVoiceRate(base),v=volume*2.6;
 if(length>1.2){sfxPlayAt('roar',out,t,{vol:v,rate,len:length+.3});if(length>1.8)sfxPlayAt('growl',out,t+length*.45,{vol:v*.7,rate:rate*.9,len:length*.6})}
 else sfxPlayAt(length<.45?'grunt':'growl',out,t,{vol:v,rate,len:length+.25});
};
sfxHiss=function(out,t,length,volume){if(!sfxHas('hiss'))return sfxSynth.hiss.apply(this,arguments);sfxPlayAt('hiss',out,t,{vol:volume*3,rate:1.25,len:length+.1})};
sfxRattle=function(out,t,length,volume){if(!sfxHas('rattle'))return sfxSynth.rattle.apply(this,arguments);sfxPlayAt('rattle',out,t,{vol:volume*3,rate:1.1,len:length+.1})};
sfxWhoosh=function(out,t,length,volume){if(!sfxHas('whoosh'))return sfxSynth.whoosh.apply(this,arguments);sfxPlayAt('whoosh',out,t,{vol:volume*2.2,rate:clamp(.5/Math.max(.1,length),.7,1.6),len:length+.15})};
sfxSnap=function(out,t,volume){if(!sfxHas('snap'))return sfxSynth.snap.apply(this,arguments);sfxPlayAt('snap',out,t,{vol:volume*2.2,rate:.9})};
sfxBoom=function(out,t,volume,length=.9){if(!sfxHas('boom'))return sfxSynth.boom.apply(this,arguments);sfxPlayAt(length>=.8&&sfxHas('bigboom')?'bigboom':'boom',out,t,{vol:volume*1.9})};
sfxRumble=function(out,t,length,volume){if(!sfxHas('rumble'))return sfxSynth.rumble.apply(this,arguments);sfxPlayAt('rumble',out,t,{vol:volume*3.2,rate:.8,len:length+.2})};
sfxGurgle=function(out,t,count,volume){
 if(!sfxHas('gurgle'))return sfxSynth.gurgle.apply(this,arguments);
 sfxPlayAt('gurgle',out,t,{vol:volume*2.2});if(count>6)sfxPlayAt('gurgle',out,t+.45,{vol:volume*1.8,rate:.9});if(count>10)sfxPlayAt('gurgle',out,t+.9,{vol:volume*1.6,rate:.8});
};
sfxGlob=function(out,t,volume){if(!sfxHas('glob'))return sfxSynth.glob.apply(this,arguments);sfxPlayAt('glob',out,t,{vol:volume*2})};
sfxFlutter=function(out,t,length,volume){
 if(!sfxHas('flutter'))return sfxSynth.flutter.apply(this,arguments);
 for(let k=0;k<Math.max(1,Math.round(length/.26));k++)sfxPlayAt('flutter',out,t+k*.26,{vol:volume*2.6,rate:.8});
};
sfxScreech=function(out,t,length,volume){if(!sfxHas('screech'))return sfxSynth.screech.apply(this,arguments);sfxPlayAt('screech',out,t,{vol:volume*3.4,rate:1.1,len:length+.2})};
sfxDizzy=function(out,t,volume){if(!sfxHas('dizzy'))return sfxSynth.dizzy.apply(this,arguments);sfxPlayAt('dizzy',out,t,{vol:volume*2.2})};

// ---- Sons de campanha com receita própria: [gravação, volume, velocidade, atraso, corte] ----
const sfxCampRecipe={
 mineSet:[['switch',.6,1],['lock',.5,1.2,.25]],
 mineBoom:[['boom',.9],['glob',.5,1,.03]],
 burrow:[['rumble',.7,.7],['stone',.5,.8,.5],['rumble',.5,.6,1.1]],
 tongueAim:[['rattle',.55,1.2]],
 tongueLash:[['whoosh',.8,1.4],['snap',.8,1,.15]],
 tongueHit:[['glob',.9],['hurtcreature',.4,.8,.05]],
 guardTongue:[['rattle',.6,.9],['gurgle',.6,.8,.1]],
 guardBite:[['growl',.7,.7],['snap',.9,.8,.05]],
 guardSlam:[['slam',.9,.7],['rumble',.7,.7,.05],['growl',.6,.6,.1]],
 totemCrack:[['rockbreak',.6,1.2]],
 totemBreak:[['rockbreak',.9],['glassbreak',.6,.9,.05]],
 dracCharge:[['force',.6,.7],['growl',.4,1.4,.1]],
 bell:[['bell',.9,.8],['gong',.35,1.4,.02]],
 bloodFan:[['whoosh',.6,1.5],['splash',.5,1.2,.04]],
 psyBolt:[['zap',.6,1.1]],
 fireball:[['fire',.8]],
 rainCall:[['drip',.6,.8],['growl',.4,.8,.1]],
 rainHit:[['splash',.6,1.1]],
 summon:[['magic',.7,.8],['hiss',.4,1.1,.1]],
 rocket:[['thruster',.7,1.3,0,.7],['bang',.6,.8]],
 rocketBoom:[['bigboom',1],['rumble',.5,.7,.1]],
 coffin:[['coffin',.9,.8],['wood',.6,.7,.5]],
 stone:[['stone',.9,.8]],
 gate:[['gate',.8,.9],['chain',.7,1,.1],['chain',.5,.9,.7]],
 chime:[['chime',.7,.7],['chime',.4,.6,.6]],
 tick:[['clocktick',.5,1.2]],
 peek:[['squeak',.55,1.15],['metalhit',.2,1.6,.35]],
 peekLid:[['lid',.55,1.3]],
 peekDuck:[['drip',.5,.8],['squeak',.3,1.3,.05]],
 book:[['book',.8]],
 rune:[['magic',.55,1.3]],
 ritual:[['force',.6,.6],['gong',.5,.6,.2],['rumble',.5,.6,.4]],
 transform:[['roar',.9,.6],['bigboom',.8,1,.6],['rockbreak',.5,.8,.3]],
 relicShot:[['cannon',1,.9],['bigboom',.5,1.1],['bell',.45,1.3,.03]],
 silverShot:[['cannon',1,.8],['bigboom',.6],['bell',.4,1.6,.05]],
};
sfxCamp=function(kind,x,z){
 const recipe=sfxCampRecipe[kind];
 sfxBankLoad();
 if(!recipe||!recipe.every(([n])=>sfxHas(n))||!sfxReady())return sfxSynth.camp.apply(this,arguments);
 const t=audio.currentTime,out=sfxOut(x,z,1,8);
 for(const [name,vol=1,rate=1,delay=0,len=0] of recipe)sfxPlayAt(name,out,t+delay,{vol,rate,len});
 sfxNamedAt=t;
};

// ---- Lança-chamas: o chiado vira uma gravação de jato de fogo em laço ----
flameLoopStart=function(){
 if(flameLoop||!sfxReady())return;
 const buf=sfxPick('thruster');if(!buf)return sfxSynth.flame.apply(this,arguments);
 const t=audio.currentTime,src=audio.createBufferSource(),gain=audio.createGain(),lowGain=audio.createGain(),wobble=audio.createOscillator();
 src.buffer=buf;src.loop=true;src.loopStart=.3;src.loopEnd=buf.duration-.3;src.playbackRate.value=packed?1.15:.95;
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.55,t+.08);lowGain.gain.value=0;
 src.connect(gain);gain.connect(sfxBus);src.start(t,.3+Math.random()*2);wobble.start(t);
 sfxPlayAt('fire',sfxBus,t,{vol:.6,rate:.8}); // ignição
 flameLoop={src,gain,lowGain,wobble,crackle:0};
};

// ---- sound(freq, dur, onda): escolhe uma gravação pelo jeito do bipe ----
// Acordes (vários sound() no mesmo instante) viram uma gravação só.
const sfxSynthSound=sound;
let sfxSoundAt=-1;
function sfxSoundPick(f,d,w){
 const saw=w==='sawtooth',sq=w==='square';
 if(saw){
   if(f<=75&&d>=1)return ['gong',.5,.45];          // cartões de capítulo, chão tremendo
   if(f<=100)return d>=.6?['rumble',.7,.7]:['slam',.6,.8];
   if(f<300)return d>=.4?['growl',.45,clamp(f/150,.6,1.6)]:['grunt',.45,clamp(f/150,.6,1.6)];
   if(f<1000)return ['screech',.3,1];
   return ['zap',.35,1.2];
 }
 if(sq){
   if(f>=1000)return ['tick',.45,1];
   if(f>=400)return ['click',.5,1];
   return f<130?['metalhit',.35,.8]:['switch',.5,1];
 }
 // seno e triângulo
 if(f>=1400)return d>=.3?['chime',.5,1.2]:['select',.45,1.2];
 if(f>=600)return d>=.2?['reward',.5,1]:['pickup',.6,1];
 if(f>=300)return d>=.3?['magic',.35,1]:['pickup',.5,1];
 if(f>=150)return d>=.4?['wood',.5,.8]:['hit',.4,1];
 return d>=.5?['stone',.6,.7]:['hit',.5,.8];
}
sound=function(f,d,w='sine'){
 if(muted)return;
 sfxBankLoad();
 try{
   const now=audio?audio.currentTime:0;
   if(audio&&now-sfxNamedAt<.06)return;                  // um som com nome acabou de tocar
   if(audio&&now-sfxSoundAt<.04)return;                   // parte do mesmo acorde
   const [name,vol,rate]=sfxSoundPick(f,d,w);
   if(sfxHas(name)){
     if(audio.state==='suspended')audio.resume().catch(()=>{});
     sfxPlayAt(name,sfxUi(),now,{vol,rate,len:Math.max(.25,d*2.2)});sfxSoundAt=now;return;
   }
 }catch{}
 return sfxSynthSound.apply(this,arguments);
};

// Começa a carregar no primeiro toque/tecla (o navegador só deixa tocar áudio depois disso).
for(const ev of ['pointerdown','keydown'])addEventListener(ev,()=>sfxBankLoad(),{once:true,capture:true});

// ---- Morte do jogador, máquina de escrever da história e chiado do rádio ----
// deathSound e blip moram dentro da interface (interface.js chama estas duas primeiro).
const sfxSynthStatic=campStatic;
function sfxDeath(){
 if(muted)return true;sfxBankLoad();
 if(!sfxHas('death')||!sfxHas('gong'))return false;
 try{const t=audio.currentTime,out=sfxUi();sfxPlayAt('hit',out,t,{vol:.7,rate:.6});sfxPlayAt('death',out,t+.15,{vol:.7,rate:.8});sfxPlayAt('gong',out,t+.9,{vol:.55,rate:.4,jitter:0});return true}catch{return false}
}
function sfxBlip(){
 if(muted)return true;sfxBankLoad();
 if(!sfxHas('click'))return false;
 try{sfxPlayAt('click',sfxUi(),audio.currentTime,{vol:.18,rate:1.3,jitter:.15});return true}catch{return false}
}
campStatic=function(dur,gain=.05){
 if(muted)return;sfxBankLoad();
 if(!sfxHas('static'))return sfxSynthStatic.apply(this,arguments);
 try{sfxPlayAt('static',sfxUi(),audio.currentTime,{vol:gain*5,rate:1,len:dur})}catch{}
};

// ---- Trilha do castelo (campanha): valsa de salão assombrado no castelo e música de chefe ----
// "Apparitions Ball" (bobjt) e "8-bit Monstervania" (Hydrogene), CC0. Toca só dentro do castelo da
// campanha; troca pra música de chefe enquanto a Filha do Drácula ou o Conde estão vivos.
const sfxTracks={castle:{src:'sounds/music/castelo.ogg',vol:.32},boss:{src:'sounds/music/conde.ogg',vol:.3}};
let sfxMusicOn=null;
function sfxMusicEl(id){
 const tr=sfxTracks[id];
 if(!tr.el){
   const el=new Audio(tr.src);el.loop=true;el.preload='auto';el.volume=1;tr.el=el;tr.level=0;
   try{const node=audio.createMediaElementSource(el);tr.gain=audio.createGain();tr.gain.gain.value=0;node.connect(tr.gain);tr.gain.connect(audio.destination)}catch{tr.gain=null}
 }
 return tr;
}
function sfxMusicWant(){
 if(muted||typeof camp==='undefined'||!camp.on||mode==='intro'||mode==='over')return null;
 if(!['hall','upper','tower'].includes(camp.space)||camp.inCrypt)return null;
 if(mobs.some(m=>m.boss&&(m.campKind==='dracula'||m.campKind==='daughter')))return 'boss';
 return 'castle';
}
setInterval(()=>{
 if(!audio)return;
 let want=null;try{want=sfxMusicWant()}catch{}
 const quiet=mode!=='live'?.35:1;   // pausado ou em cena: mais baixo
 for(const id of Object.keys(sfxTracks)){
   const tr=sfxTracks[id];
   if(!tr.el&&id!==want)continue;
   sfxMusicEl(id);
   const target=id===want?tr.vol*quiet:0;
   tr.level+=Math.sign(target-tr.level)*Math.min(Math.abs(target-tr.level),.03);
   if(tr.gain)tr.gain.gain.value=tr.level;else tr.el.volume=clamp(tr.level*volumeGain(),0,1);
   if(tr.level>.001&&tr.el.paused){if(id===want&&id!==sfxMusicOn)tr.el.currentTime=0;tr.el.play().catch(()=>{})}
   if(tr.level<=.001&&!tr.el.paused)tr.el.pause();
 }
 if(want)sfxMusicOn=want;
},100);
