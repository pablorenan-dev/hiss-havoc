'use strict';
// Sons do lança-chamas e dos chefes (Naja Rainha, Conde e os chefes da campanha), todos sintetizados
// com Web Audio, sem arquivo novo. Extensão: só declara funções; o main.js chama installBossAudio()
// depois das outras extensões, então estes embrulhos ficam por fora de todos.
// - Lança-chamas: chiado contínuo enquanto o gatilho está apertado, ignição no começo, estalos
//   e um "fwump" no fim. Cobras queimando perto chiam.
// - Chefes: cada golpe tem som próprio (bote, pancada no chão, cuspe, enterrar, emergir, rugido,
//   morte), com posição estéreo e volume pela distância. Os bipes antigos dos golpes (abaixo de
//   1000 Hz, tocados dentro do bossThink) ficam mudos pra não embolar com os novos.

let sfxBus=null,sfxMuteLegacy=0;
function sfxReady(){
 if(muted)return false;
 try{
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   if(!sfxBus){
     sfxBus=audio.createDynamicsCompressor();
     sfxBus.threshold.value=-18;sfxBus.ratio.value=3.5;sfxBus.attack.value=.003;sfxBus.release.value=.2;
     // Um pouco abaixo dos tiros, pra o rugido não tapar a arma.
     const level=audio.createGain();level.gain.value=.7;sfxBus.connect(level);level.connect(audio.destination);
   }
   return true;
 }catch{return false}
}
// Saída com posição: o lado vem do ângulo até a câmera, o volume cai com a distância.
function sfxOut(x,z,volume=1,near=7){
 const gain=audio.createGain(),dx=x-cam.x,dz=z-cam.z,d=Math.hypot(dx,dz);
 let angle=Math.atan2(dx,dz)-cam.yaw;angle=Math.atan2(Math.sin(angle),Math.cos(angle));
 gain.gain.value=volume/(1+Math.max(0,d-2)/near);
 if(audio.createStereoPanner){const pan=audio.createStereoPanner();pan.pan.value=clamp(Math.sin(angle)*Math.min(1,d/3),-.85,.85);gain.connect(pan);pan.connect(sfxBus)}
 else gain.connect(sfxBus);
 return gain;
}
// Rosnado: três serras desafinadas num passa-baixa, com tremido de amplitude (a "garganta").
function sfxGrowl(out,t,length,base,volume,tremble=17){
 const filter=audio.createBiquadFilter(),gain=audio.createGain(),lfo=audio.createOscillator(),depth=audio.createGain();
 filter.type='lowpass';filter.frequency.setValueAtTime(base*9,t);filter.frequency.exponentialRampToValueAtTime(base*3,t+length);filter.Q.value=2.2;
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+Math.min(.12,length*.2));gain.gain.setValueAtTime(volume,t+length*.6);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 lfo.frequency.value=tremble;depth.gain.value=volume*.45;lfo.connect(depth);depth.connect(gain.gain);
 for(const detune of [-14,0,11]){
   const osc=audio.createOscillator();osc.type='sawtooth';osc.detune.value=detune;
   osc.frequency.setValueAtTime(base*1.12,t);osc.frequency.exponentialRampToValueAtTime(base*.72,t+length);
   osc.connect(filter);osc.start(t);osc.stop(t+length+.05);
 }
 filter.connect(gain);gain.connect(out);lfo.start(t);lfo.stop(t+length+.05);
 noiseBurst(t,length*.9,'bandpass',base*6,base*3,volume*.55,1.4,.08,out); // o ar passando
}
function sfxHiss(out,t,length,volume){noiseBurst(t,length,'highpass',3000,5200,volume,.7,Math.min(.15,length*.3),out)}
function sfxRattle(out,t,length,volume,rate=24){for(let k=0;k<length*rate;k++)noiseBurst(t+k/rate,.022,'bandpass',5400,4300,volume*(.6+k/(length*rate)*.4),5,.001,out)}
function sfxWhoosh(out,t,length,volume,from=320,to=2600){noiseBurst(t,length,'bandpass',from,to,volume,1.3,length*.45,out)}
function sfxSnap(out,t,volume){
 noiseBurst(t,.05,'highpass',2200,1800,volume,.8,.001,out);
 thump(t,230,85,.14,volume*.9,'triangle',out);
 for(let k=0;k<3;k++)noiseBurst(t+.02+k*.03,.04,'bandpass',1500-k*200,900,volume*.5,3,.001,out);
}
function sfxBoom(out,t,volume,length=.9){
 thump(t,74,26,length,volume,'sine',out);thump(t,120,40,length*.5,volume*.6,'triangle',out);
 noiseBurst(t,length*.85,'lowpass',1100,110,volume*.9,.7,.004,out);
 for(let k=0;k<7;k++)noiseBurst(t+.06+Math.random()*.5,.05,'bandpass',900+Math.random()*1800,500,volume*.28,4,.001,out); // pedrinhas
}
function sfxRumble(out,t,length,volume){noiseBurst(t,length,'lowpass',180,90,volume,.9,length*.3,out);thump(t,52,38,length,volume*.7,'sine',out)}
function sfxGurgle(out,t,count,volume){for(let k=0;k<count;k++){const s=t+k*.07;thump(s,170+k*30,320+k*40,.08,volume*.6,'sine',out);noiseBurst(s,.07,'bandpass',700,1100,volume*.35,3,.004,out)}}
function sfxGlob(out,t,volume){noiseBurst(t,.2,'bandpass',2600,450,volume,1.6,.004,out);thump(t,520,140,.14,volume*.7,'triangle',out)}
function sfxFlutter(out,t,length,volume){for(let k=0;k<length*30;k++)noiseBurst(t+k/30+Math.random()*.01,.03,'bandpass',600+Math.random()*500,400,volume*(.5+Math.random()*.5),2,.002,out)}
function sfxScreech(out,t,length,volume){
 const osc=audio.createOscillator(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 osc.type='sawtooth';osc.frequency.setValueAtTime(1400,t);osc.frequency.exponentialRampToValueAtTime(620,t+length);
 filter.type='bandpass';filter.frequency.value=1800;filter.Q.value=3;
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.04);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(filter);filter.connect(gain);gain.connect(out);osc.start(t);osc.stop(t+length+.03);
 sfxHiss(out,t,length*.8,volume*.5);
}
function sfxDizzy(out,t,volume){for(let k=0;k<4;k++)thump(t+k*.16,1200-k*120,900-k*120,.12,volume*.4,'sine',out)}

// Tipo de chefe pelo jeito que ele foi criado.
function sfxBossKind(e){return e.count?'count':e.campKind||'naja'}
// Voz de cada chefe (altura do rosnado).
const sfxVoice={naja:46,count:70,mimic:58,leaper:40,guardian:34,croc:30,brain:96,daughter:120,dracula:38};
function sfxBossAct(e,act){
 if(!sfxReady())return;
 const t=audio.currentTime,kind=sfxBossKind(e),base=sfxVoice[kind]||46;
 const h=e.boss?bossParts(e).h:[e.x,0,e.z],out=sfxOut(h[0],h[2],1);
 const len=Math.max(.2,e.actT||.5);
 switch(act){
   case 'windStrike':sfxHiss(out,t,len,.18);sfxRattle(out,t,len,.12);sfxGrowl(out,t,len,base*1.6,.08,22);break;
   case 'strike':sfxWhoosh(out,t,.24,.3,500,3200);sfxSnap(out,t+.12,.45);break;
   case 'windSlam':sfxGrowl(out,t,len,base,.16,13);sfxRumble(out,t,len,.12);break;
   case 'spit':sfxGurgle(out,t,Math.min(6,(e.globs||3)+1),.34);break;
   case 'sink':sfxRumble(out,t,.9,.3);for(let k=0;k<6;k++)noiseBurst(t+k*.12,.1,'bandpass',600,300,.12,2,.01,out);break;
   case 'rise':sfxBoom(out,t,.5,.7);sfxGrowl(out,t+.1,.8,base,.14);break;
   case 'roar':sfxBossRoar(e);break;
   case 'dashWind':sfxScreech(out,t,len,.12);sfxFlutter(out,t,len,.08);break;
   case 'dash':sfxWhoosh(out,t,.5,.38,200,2200);sfxFlutter(out,t,.45,.12);break;
   case 'cast':sfxFlutter(out,t,.9,.16);sfxScreech(out,t+.1,.4,.08);break;
   case 'mistGo':noiseBurst(t,1.1,'bandpass',900,2600,.18,.6,.3,out);break;
   case 'rainCall':sfxGrowl(out,t,len,base*.8,.12,8);noiseBurst(t+.2,1.2,'highpass',2000,6000,.12,.5,.4,out);break;
   case 'stun':case 'campStun':sfxBoom(out,t,.4,.6);sfxDizzy(out,t+.3,.25);break;
   case 'campWind':sfxRattle(out,t,len,.2,30);sfxGrowl(out,t,len,base,.12,26);break;
   case 'campLeap':sfxWhoosh(out,t,.6,.36,180,1800);sfxGrowl(out,t,.5,base*1.3,.1);break;
   // 1.27: crocodilo, cobra-cérebro, Filha do Drácula e o Conde.
   case 'crocWind':sfxGrowl(out,t,len,base,.22,9);noiseBurst(t,len,'lowpass',500,240,.12,.8,.1,out);break;
   case 'crocCharge':sfxRumble(out,t,1.1,.3);for(let k=0;k<7;k++)thump(t+k*.15,90,60,.1,.22,'sine',out);break;
   case 'crocStun':sfxBoom(out,t,.6,.7);sfxDizzy(out,t+.3,.3);break;
   case 'crocTail':sfxWhoosh(out,t,.45,.4,150,1400);sfxSnap(out,t+.3,.4);break;
   case 'crocBounce':sfxBoom(out,t,.35,.4);sfxGrowl(out,t+.05,.3,base*1.2,.14,14);break;
   case 'crocClimb':for(let k=0;k<10;k++)thump(t+k*.2,80,55,.12,.2,'sine',out);sfxGrowl(out,t,1.4,base,.12,8);break;
   case 'crocRear':sfxGrowl(out,t,1.1,base*.9,.3,7);sfxRumble(out,t,1,.2);break;
   case 'crocSpew':sfxGurgle(out,t,14,.42);noiseBurst(t,2.4,'bandpass',600,2200,.22,1,.2,out);break;
   case 'brainBlink':thump(t,1800,300,.25,.22,'sine',out);thump(t+.05,2400,600,.2,.14,'triangle',out);noiseBurst(t,.3,'highpass',4000,7000,.12,.5,.05,out);break;
   case 'brainPulse':for(let k=0;k<3;k++)thump(t+k*.12,220-k*40,90,.5,.18,'sine',out);sfxScreech(out,t+.1,.6,.06);break;
   case 'dagWind':sfxHiss(out,t,len,.16);thump(t,1200,1800,len,.1,'triangle',out);break;
   case 'dagDash':sfxWhoosh(out,t,.5,.42,300,3600);sfxFlutter(out,t,.4,.12);break;
   case 'dagMist':noiseBurst(t,1.4,'bandpass',800,2400,.2,.6,.4,out);thump(t,600,180,1,.08,'sine',out);break;
   case 'dagStrike':sfxScreech(out,t,.4,.16);sfxSnap(out,t+.35,.45);break;
   case 'dracHop':case 'dracRise':sfxFlutter(out,t,.9,.24);sfxWhoosh(out,t,.6,.3,120,900);break;
   case 'dracHover':sfxFlutter(out,t,1.2,.18);sfxGrowl(out,t,1.2,base*1.4,.1,12);break;
   case 'dracDive':sfxScreech(out,t,.45,.2);sfxWhoosh(out,t,.45,.45,200,3000);break;
   case 'dracBite':sfxGrowl(out,t,.4,base*1.6,.16,20);sfxSnap(out,t+.3,.5);break;
   case 'dying':sfxGrowl(out,t,2.4,base*.8,.3,7);break;
 }
}
function sfxBossRoar(e){
 if(!sfxReady())return;
 if(e){if(clock-(e.sfxRoarAt??-9)<.4)return;e.sfxRoarAt=clock}
 const t=audio.currentTime,kind=e?sfxBossKind(e):'naja',base=sfxVoice[kind]||46;
 const h=e&&e.boss?bossParts(e).h:[cam.x,0,cam.z+6],out=sfxOut(h[0],h[2],1.1,12);
 sfxGrowl(out,t,1.5,base,.32,15);sfxGrowl(out,t+.05,1.3,base*1.5,.14,19);
 noiseBurst(t,1.3,'lowpass',900,180,.2,.8,.1,out);
 if(kind==='count')sfxScreech(out,t+.15,.9,.1);
}
function sfxBossDeath(e){
 if(!sfxReady())return;
 const t=audio.currentTime,base=sfxVoice[sfxBossKind(e)]||46,out=sfxOut(e.x,e.z,1.2,14);
 sfxGrowl(out,t,2.2,base*1.3,.3,9);
 sfxBoom(out,t+1.1,.55,1.2);sfxRumble(out,t+1.3,1.4,.25);
}
// Sons da 1.26: minas da Imitadora, ela andando por baixo da terra e a língua do guardião.
function sfxCamp(kind,x,z){
 if(!sfxReady())return;
 const t=audio.currentTime,out=sfxOut(x,z,1,8);
 switch(kind){
   case 'mineSet':for(let k=0;k<3;k++)thump(t+k*.28,900+k*240,900+k*240,.07,.16,'square',out);break;
   case 'mineBoom':sfxBoom(out,t,.5,.6);sfxGlob(out,t+.02,.3);break;
   case 'burrow':sfxRumble(out,t,2.4,.16);for(let k=0;k<8;k++)noiseBurst(t+k*.3,.18,'bandpass',420,220,.09,2,.02,out);break;
   case 'tongueAim':sfxRattle(out,t,.6,.14,32);sfxHiss(out,t,.5,.1);break;
   case 'tongueLash':sfxWhoosh(out,t,.2,.4,800,4000);sfxSnap(out,t+.15,.35);break;
   case 'tongueHit':sfxGlob(out,t,.5);thump(t,140,60,.25,.35,'sawtooth',out);break;
   // Guardião (1.27): a língua avisa com um chiado molhado que sobe de tom; o bote, com pedra raspando e osso.
   case 'guardTongue':sfxRattle(out,t,.75,.16,34);for(let k=0;k<6;k++)thump(t+k*.11,700+k*220,900+k*260,.1,.12,'sine',out);sfxGurgle(out,t+.1,6,.25);break;
   case 'guardBite':sfxGrowl(out,t,.55,30,.3,6);for(let k=0;k<3;k++)thump(t+.05+k*.09,160,70,.08,.3,'square',out);noiseBurst(t,.5,'lowpass',500,140,.22,.8,.02,out);break;
   case 'guardSlam':sfxRumble(out,t,.9,.3);sfxGrowl(out,t,.8,26,.28,5);break;
   case 'totemCrack':sfxSnap(out,t,.4);noiseBurst(t,.25,'bandpass',1800,600,.2,2,.004,out);break;
   case 'totemBreak':sfxBoom(out,t,.35,.5);for(let k=0;k<5;k++)noiseBurst(t+k*.05,.12,'bandpass',2400-k*200,900,.16,3,.004,out);break;
   // 1.27
   // Aviso do Conde antes de atirar: chiado subindo e um grave puxando o ar.
   case 'dracCharge':thump(t,220,880,.7,.09,'sawtooth',out);thump(t,60,90,.7,.14,'sine',out);noiseBurst(t,.6,'bandpass',600,2400,.06,2,.25,out);break;
   // Sino de prata da torre: badalada com harmônicos longos.
   case 'bell':for(const [f,v,l] of [[392,.16,2.4],[784,.08,2],[1175,.06,1.6],[1568,.04,1.2],[2350,.025,.8]])thump(t,f,f*.997,l,v,'sine',out);noiseBurst(t,.05,'highpass',3000,6000,.12,.6,.001,out);break;
   case 'bloodFan':for(let k=0;k<3;k++)sfxWhoosh(out,t+k*.04,.25,.18,900,4200);sfxGlob(out,t,.22);break;
   case 'psyBolt':thump(t,1400,700,.3,.14,'triangle',out);thump(t,2100,1050,.25,.08,'sine',out);break;
   case 'fireball':noiseBurst(t,.4,'bandpass',600,1600,.24,.8,.05,out);thump(t,160,80,.3,.18,'sawtooth',out);break;
   case 'rainCall':for(let k=0;k<5;k++)thump(t+k*.1,1500-k*150,900,.1,.08,'sine',out);break;
   case 'rainHit':sfxGlob(out,t,.3);break;
   case 'summon':sfxGrowl(out,t,.8,90,.12,18);sfxHiss(out,t+.1,.6,.12);break;
   case 'rocket':noiseBurst(t,.6,'bandpass',300,1800,.4,.7,.02,out);thump(t,120,50,.4,.3,'sawtooth',out);break;
   case 'rocketBoom':sfxBoom(out,t,.9,1);sfxRumble(out,t+.1,1.1,.3);break;
   case 'coffin':noiseBurst(t,.6,'bandpass',300,180,.24,2,.05,out);thump(t+.5,90,50,.3,.3,'sine',out);sfxHiss(out,t+.4,.4,.1);break;
   case 'stone':noiseBurst(t,.5,'lowpass',400,160,.22,1.2,.05,out);thump(t,70,50,.4,.2,'sine',out);break;
   case 'gate':sfxRumble(out,t,1.6,.26);for(let k=0;k<10;k++)thump(t+k*.14,300+k*20,280,.06,.08,'square',out);break;
   case 'chime':for(let k=0;k<9;k++){thump(t+k*.42,330,329,.9,.12,'sine',out);thump(t+k*.42,660,659,.6,.05,'sine',out)}break;
   case 'tick':thump(t,2400,2400,.03,.12,'square',out);break;
   // Saltante pequena no bueiro: chiado curto e o chocalho do rabo batendo no ferro.
   case 'peek':sfxHiss(out,t,.45,.07);for(let k=0;k<7;k++)noiseBurst(t+.06+k*.045,.03,'bandpass',4200,3000,.06,2,.002,out);thump(t+.4,700,500,.05,.04,'square',out);break;
   // tampa do bueiro batendo de volta no aro
   case 'peekLid':thump(t,620,480,.06,.1,'square',out);thump(t+.07,520,420,.05,.07,'square',out);noiseBurst(t,.05,'highpass',2000,4000,.05,.8,.001,out);break;
   case 'peekDuck':noiseBurst(t,.18,'bandpass',900,400,.08,1.5,.01,out);thump(t+.05,180,120,.12,.06,'sine',out);break;
   case 'book':noiseBurst(t,.12,'bandpass',1200,600,.18,2,.004,out);thump(t,200,140,.1,.12,'sine',out);break;
   case 'rune':thump(t,520,780,.4,.1,'sine',out);thump(t,1040,1560,.3,.05,'sine',out);break;
   case 'ritual':sfxRumble(out,t,2.4,.3);for(let k=0;k<6;k++)thump(t+k*.3,180+k*60,180+k*60,.5,.1,'sine',out);break;
   case 'transform':sfxGrowl(out,t,2,30,.3,6);sfxBoom(out,t+.6,.5,1);for(let k=0;k<8;k++)sfxSnap(out,t+.2+k*.18,.25);break;
   // Boomstick anciã: estrondo grave, um sino de prata que fica soando e um chiado de brasa por cima.
   case 'relicShot':sfxBoom(out,t,1.15,1.1);thump(t,95,38,.5,.4,'sine',out);noiseBurst(t,.18,'lowpass',2400,300,.35,.7,.002,out);
     for(const [f,v,l] of [[523,.1,1.6],[784,.07,1.3],[1046,.06,1.1],[1568,.035,.8],[2093,.02,.6]])thump(t+.03,f,f*.995,l,v,'sine',out);
     noiseBurst(t+.05,.9,'highpass',5000,9000,.07,.6,.05,out);break;
   case 'silverShot':sfxBoom(out,t,1,1.4);noiseBurst(t,.3,'highpass',3000,8000,.3,.5,.01,out);thump(t+.05,1760,1760,1.2,.12,'sine',out);break;
 }
}
const sfxCampAt=(kind,x,z)=>{if(typeof sfxCamp==='function')sfxCamp(kind,x,z)};
function sfxShockwave(w){if(!sfxReady())return;sfxBoom(sfxOut(w.x,w.z,1,10),audio.currentTime,.85)}
function sfxBossGlob(e){if(!sfxReady())return;const h=bossParts(e).h;sfxGlob(sfxOut(h[0],h[2],.9),audio.currentTime,.48)}

// ---- Lança-chamas: laço de chiado que acompanha o gatilho ----
let flameLoop=null,flameLast=0;
function flameLoopStart(){
 if(flameLoop||!sfxReady())return;
 const t=audio.currentTime,blue=packed;
 const src=audio.createBufferSource();src.buffer=noiseBuffer();src.loop=true;
 const roar=audio.createBiquadFilter();roar.type='bandpass';roar.frequency.value=blue?1300:820;roar.Q.value=.55;
 const low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=260;
 const gain=audio.createGain(),lowGain=audio.createGain();
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(blue?.26:.3,t+.09);
 lowGain.gain.setValueAtTime(.0001,t);lowGain.gain.exponentialRampToValueAtTime(.28,t+.12);
 // O jato "respira": um oscilador lento mexe no filtro.
 const wobble=audio.createOscillator(),depth=audio.createGain();wobble.frequency.value=5.5;depth.gain.value=blue?260:180;
 wobble.connect(depth);depth.connect(roar.frequency);
 src.connect(roar);roar.connect(gain);gain.connect(sfxBus);
 src.connect(low);low.connect(lowGain);lowGain.connect(sfxBus);
 src.start(t,Math.random()*2);wobble.start(t);
 // Ignição.
 noiseBurst(t,.32,'lowpass',2600,380,.34,.7,.004,sfxBus);thump(t,95,48,.3,.3,'sine',sfxBus);
 flameLoop={src,gain,lowGain,wobble,crackle:0};
}
function flameLoopStop(){
 const f=flameLoop;if(!f)return;flameLoop=null;
 try{
   const t=audio.currentTime;
   for(const g of [f.gain,f.lowGain]){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),t);g.gain.exponentialRampToValueAtTime(.0001,t+.22)}
   f.src.stop(t+.25);f.wobble.stop(t+.25);
   if(!muted)noiseBurst(t,.4,'lowpass',700,140,.2,.8,.01,sfxBus); // fwump do fim
 }catch{}
}
function flameLoopTick(){
 const firing=flameLoop&&mode==='live'&&!muted&&performance.now()-flameLast<150;
 if(flameLoop&&!firing){flameLoopStop();return}
 if(!flameLoop)return;
 // Estalos do fogo.
 const t=audio.currentTime;
 for(let k=0;k<2;k++)if(Math.random()<.55)noiseBurst(t+Math.random()*.08,.025,'highpass',3500+Math.random()*2500,3000,.08+Math.random()*.08,1,.001,sfxBus);
}
// Cobras queimando por perto chiam (com ou sem lança-chamas: granada incendiária também queima).
let sizzleNext=0;
function sfxBurnTick(){
 if(muted||mode!=='live'||clock<sizzleNext)return;
 const burning=mobs.filter(e=>e.burn>0&&Math.hypot(e.x-cam.x,e.z-cam.z)<14);
 if(!burning.length)return;
 sizzleNext=clock+.18+Math.random()*.2;
 if(!sfxReady())return;
 const e=burning[Math.floor(Math.random()*burning.length)];
 noiseBurst(audio.currentTime,.22+Math.random()*.2,'highpass',4200,6500,.09,.6,.03,sfxOut(e.x,e.z,1,6));
}

function installBossAudio(){
 const wrap=(name,fn)=>{const orig=window[name];if(typeof orig==='function')window[name]=fn(orig)};
 wrap('fireFlame',orig=>function(){flameLast=performance.now();flameLoopStart();return orig.apply(this,arguments)});
 setInterval(flameLoopTick,90);
 // Bipes antigos dos golpes dos chefes ficam mudos dentro do bossThink (os agudos de aviso continuam).
 wrap('sound',orig=>function(f){if(sfxMuteLegacy&&f<1000)return;return orig.apply(this,arguments)});
 wrap('bossThink',orig=>function(e){sfxMuteLegacy++;try{return orig.apply(this,arguments)}finally{sfxMuteLegacy--}});
 wrap('bossRoar',orig=>function(){sfxMuteLegacy++;try{orig.apply(this,arguments)}finally{sfxMuteLegacy--}sfxBossRoar(mobs.find(m=>m.boss&&!m.count)||null)});
 wrap('bossGlob',orig=>function(e){const r=orig.apply(this,arguments);sfxBossGlob(e);return r});
 // A cada quadro: golpe novo de cada chefe, onda de choque nova e chefe que morreu.
 const alive=new Set();
 wrap('update',orig=>function(){
   const wavesBefore=typeof bossWaves!=='undefined'?bossWaves.length:0;
   const r=orig.apply(this,arguments);
   if(mode!=='live')return r;
   for(const e of mobs){
     if(!e.boss)continue;
     alive.add(e);
     if(e.sfxAct!==e.act){const from=e.sfxAct;e.sfxAct=e.act;if(from!==undefined)sfxBossAct(e,e.act)}
   }
   for(const e of alive)if(!mobs.includes(e)){alive.delete(e);if(e.hp<=0)sfxBossDeath(e)}
   if(typeof bossWaves!=='undefined')for(let i=wavesBefore;i<bossWaves.length;i++)if(bossWaves[i].t===0)sfxShockwave(bossWaves[i]);
   sfxBurnTick();
   return r;
 });
 wrap('reset',orig=>function(){flameLoopStop();alive.clear();return orig.apply(this,arguments)});
}
