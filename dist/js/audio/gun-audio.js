'use strict';
// Sons das armas: samples (Freesound/OpenGameArt, ver sounds/credits.txt), recarga, besta, raygun e camadas procedurais de reserva.
// A short crack over a filtered noise tail and a low body layer.
const gunSampleNames=['pistol','smg','boomstick','carbine','sniper',null,'revolver','pump','lmg'];
const gunSamples=Array.from({length:gunSampleNames.length},()=>[]);
const sampleGainByWeapon=[.58,.48,.79,.63,.42,.46,.50,.70,.44];
let sampleLoadStarted=false,shotBus,pumpSample,crossbowSample,reloadVoice;
const reloadSamples={};
function loadGunSamples(){
 if(sampleLoadStarted)return;
 try{
   audio??=new AudioContext();
   sampleLoadStarted=true;
   shotBus=audio.createDynamicsCompressor();
   shotBus.threshold.value=-15;
   shotBus.ratio.value=4;
   shotBus.attack.value=.002;
   shotBus.release.value=.16;
   shotBus.connect(audio.destination);
 }catch{return}
 async function decode(name){
   const response=await fetch('sounds/'+name+'.ogg');
   if(!response.ok)throw Error('Audio unavailable');
   return await audio.decodeAudioData(await response.arrayBuffer());
 }
 for(const [index,name] of gunSampleNames.entries()){
   if(!name)continue;
   for(const take of [1,2]){
     decode(name+'-'+take).then(buffer=>{gunSamples[index].push(buffer)}).catch(()=>{});
   }
 }
 decode('pump-cycle').then(buffer=>{pumpSample=buffer}).catch(()=>{});
 decode('crossbow').then(buffer=>{crossbowSample=buffer}).catch(()=>{});
 for(const style of ['mag','rifle']){
   decode('reload-'+style).then(buffer=>{reloadSamples[style]=buffer}).catch(()=>{});
 }

}
function stopReloadSound(){
 if(!reloadVoice)return;
 reloadVoice.stop();
 reloadVoice=null;
}
function playReloadSound(duration){
 if(muted)return;
 stopReloadSound();
 const shotgun=weapon===2||weapon===7,rifle=weapon===3||weapon===4||weapon===lmgId;
 const buffer=shotgun?pumpSample:reloadSamples[rifle?'rifle':'mag'];
 if(!buffer){sound(240,.16,'triangle');return}
 const source=audio.createBufferSource(),gain=audio.createGain();
 source.buffer=buffer;
 source.playbackRate.value=clamp(buffer.duration/(duration*(shotgun?.55:.87)),.65,1.95);
 gain.gain.value=shotgun?.52:.46;
 source.connect(gain);gain.connect(shotBus);
 reloadVoice=source;
 source.onended=()=>{if(reloadVoice===source)reloadVoice=null};
 source.start();
}
function playRaygun(){
 // (1.34) escolha do Lobo: laser longo, tom 1,30 (mais agudo com Pack-a-Punch); os três apitos ficam de reserva
 if(typeof sfxNamed==='function'&&sfxNamed('raygun',.5,1.3*(packed?1.12:1)*(.97+Math.random()*.06)))return;
 try{
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const now=audio.currentTime,shift=(packed?1.18:1)*(.96+Math.random()*.08);
   const waves=[
     {type:'triangle',rise:1070,peak:1820,end:440,offset:0,length:.21,volume:.17},
     {type:'sine',rise:1730,peak:2460,end:610,offset:.012,length:.17,volume:.078},
     {type:'sine',rise:820,peak:1260,end:345,offset:.095,length:.19,volume:.038}
   ];
   for(const {type,rise,peak,end,offset,length,volume} of waves){
     const start=now+offset,osc=audio.createOscillator(),gain=audio.createGain();
     osc.type=type;
     osc.frequency.setValueAtTime(rise*shift,start);
     osc.frequency.exponentialRampToValueAtTime(peak*shift,start+.019);
     osc.frequency.exponentialRampToValueAtTime(end*shift,start+length);
     gain.gain.setValueAtTime(.001,start);
     gain.gain.exponentialRampToValueAtTime(volume,start+.012);
     gain.gain.exponentialRampToValueAtTime(.001,start+length);
     osc.connect(gain);gain.connect(shotBus||audio.destination);
     osc.start(start);osc.stop(start+length+.012);
   }
 }catch{}
}
function playShot(){
 if(muted)return;
 if(weapon===5){playRaygun();return}
 if(!sampleLoadStarted)loadGunSamples();
 if(audio?.state==='suspended')audio.resume().catch(()=>{});
 if(guns[weapon].projectile==='bolt'){
   if(!crossbowSample){sound(438,.14,'triangle');sound(134,.08);return}
   playSample(crossbowSample,.62,.97+Math.random()*.06);return;
 }
 // (1.34) escolha do Lobo na página de sons: serra girando + zuum, tom 1,40 (o bipe sintetizado fica de reserva)
 if(weapon===sawId&&!(typeof sfxNamed==='function'&&sfxNamed('sawshot',.55,1.4*(.97+Math.random()*.06)))){sound(1650,.12,'sawtooth');sound(820,.2,'triangle')}
 let takes=gunSamples[weapon]??[];
 if(weapon===lmgId&&!takes.length)takes=gunSamples[3];
 if(!takes.length){playSynthesizedShot();if(weapon===6)playMagnum();if(weapon===sniperId)playCannon();return}
 const lmgFallback=weapon===lmgId&&!gunSamples[lmgId].length;
 const rate=(lmgFallback?.86:1)*(packed?.95:1)*(.97+Math.random()*.06);
 playSample(takes[sprayIndex%takes.length],sampleGainByWeapon[weapon],rate);
 if(weapon===7&&pumpSample){
   const action=audio.createBufferSource(),actionGain=audio.createGain();
   action.buffer=pumpSample;actionGain.gain.value=.30;
   action.connect(actionGain);actionGain.connect(shotBus);action.start(audio.currentTime+.095);
 }
}
function playSample(buffer,volume,rate=1){
 const player=audio.createBufferSource(),gain=audio.createGain();
 player.buffer=buffer;player.playbackRate.value=rate;gain.gain.value=volume;
 player.connect(gain);gain.connect(shotBus);player.start();
}
// ---- Camadas procedurais: estrondo do revólver, trovão da sniper, clique seco e cartuchos da pump ----
let heavyNoise=null;
function noiseBuffer(){
 if(!heavyNoise){
   heavyNoise=audio.createBuffer(1,Math.ceil(audio.sampleRate*3),audio.sampleRate);
   const data=heavyNoise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 return heavyNoise;
}
function noiseBurst(t,length,type,freq,endFreq,volume,q=.8,attack=.002,out=audio.destination){
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=noiseBuffer();filter.type=type;filter.Q.value=q;
 filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(endFreq,t+length);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+attack);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 src.connect(filter);filter.connect(gain);gain.connect(out);
 src.start(t,Math.random()*1.5);src.stop(t+length+.02);
 return gain;
}
function thump(t,from,to,length,volume,type='sine',out=audio.destination){
 const osc=audio.createOscillator(),gain=audio.createGain();
 osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+length);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(gain);gain.connect(out);osc.start(t);osc.stop(t+length+.02);
}
// Revólver: estalo seco e um soco grave por baixo do sample.
function playMagnum(){
 try{
   const t=audio.currentTime,k=packed?1.12:1;
   noiseBurst(t,.09,'highpass',2600,900,.34*k,.7);
   noiseBurst(t,.42,'lowpass',2400,180,.42*k,.6,.003);
   thump(t,150,42,.34,.52*k);
   thump(t,82,30,.5,.32*k,'triangle');
 }catch{}
}
// Sniper: estouro de canhão e um trovão que rola por mais de um segundo.
function playCannon(){
 try{
   const t=audio.currentTime,k=packed?1.12:1;
   noiseBurst(t,.12,'highpass',3200,1100,.42*k,.6);
   noiseBurst(t,.55,'lowpass',3000,160,.55*k,.5,.002);
   thump(t,120,26,.75,.66*k);
   thump(t,60,22,1.1,.42*k,'triangle');
   // Rolagem do trovão: ruído grave com o volume ondulando.
   const roll=noiseBurst(t+.05,2.2,'lowpass',520,70,.30*k,.4,.18);
   const lfo=audio.createOscillator(),depth=audio.createGain();
   lfo.frequency.value=5+Math.random()*3;depth.gain.value=.13*k;
   lfo.connect(depth);depth.connect(roll.gain);lfo.start(t);lfo.stop(t+2.3);
   noiseBurst(t+.32,1.4,'bandpass',260,90,.16*k,1.2,.12);
 }catch{}
}
// Clique-clique do gatilho sem bala.
let lastDryFire=-Infinity;
function playDryFire(delay=0){
 if(muted||clock-lastDryFire<.28)return;
 lastDryFire=clock+delay;
 try{
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const t=audio.currentTime+delay;
   for(const [d,pitch] of [[0,1],[.12,.86]]){
     noiseBurst(t+d,.035,'bandpass',3800*pitch,2600*pitch,.22,4,.001);
     thump(t+d,1400*pitch,700*pitch,.025,.09,'square');
   }
 }catch{}
}
// Cartucho entrando no tubo da pump.
function playShellIn(){
 if(muted)return;
 try{
   audio??=new AudioContext();
   const t=audio.currentTime;
   noiseBurst(t,.05,'bandpass',2100,1500,.20,3,.001);
   thump(t+.01,240,120,.08,.16,'triangle');
   noiseBurst(t+.05,.04,'bandpass',3200,2400,.08,4,.001);
 }catch{}
}
function playPumpRack(){
 if(muted)return;
 try{
   audio??=new AudioContext();
   if(pumpSample){
     const action=audio.createBufferSource(),gain=audio.createGain();
     action.buffer=pumpSample;gain.gain.value=.42;action.connect(gain);gain.connect(shotBus||audio.destination);action.start();
   }else{const t=audio.currentTime;noiseBurst(t,.06,'bandpass',1800,1200,.2,3);noiseBurst(t+.16,.07,'bandpass',1500,1000,.22,3)}
 }catch{}
}
const shotAudio=[
 [.14,145,1650,.24],[.10,170,2200,.20],[.52,81,1250,.45],
 [.23,115,1850,.32],[.44,96,2400,.39],null,[.26,122,1700,.34],[.36,100,1550,.37],[.19,110,1830,.33],null,[.12,58,620,.07],[.26,190,2600,.2]
];
function playSynthesizedShot(){
 if(muted)return;
 try {
   audio??=new AudioContext();
   const [duration,bass,cutoff,volume]=shotAudio[weapon];
   if(!shotNoise){
     shotNoise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.57),audio.sampleRate);
     const samples=shotNoise.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   }
   const t=audio.currentTime,noise=audio.createBufferSource(),filter=audio.createBiquadFilter();
   const noiseGain=audio.createGain(),body=audio.createOscillator(),bodyGain=audio.createGain();
   noise.buffer=shotNoise;filter.type='lowpass';
   filter.frequency.setValueAtTime(cutoff*2.2,t);
   filter.frequency.exponentialRampToValueAtTime(cutoff*.22,t+duration);
   noiseGain.gain.setValueAtTime(volume,t);
   noiseGain.gain.exponentialRampToValueAtTime(volume*.24,t+.035);
   noiseGain.gain.exponentialRampToValueAtTime(.001,t+duration);
   noise.connect(filter);filter.connect(noiseGain);noiseGain.connect(audio.destination);
   body.type='sine';
   body.frequency.setValueAtTime(bass,t);
   body.frequency.exponentialRampToValueAtTime(bass*.46,t+duration*.65);
   bodyGain.gain.setValueAtTime(volume*.47,t);
   bodyGain.gain.exponentialRampToValueAtTime(.001,t+duration*.68);
   body.connect(bodyGain);bodyGain.connect(audio.destination);
   noise.start(t);noise.stop(t+duration);body.start(t);body.stop(t+duration*.7);
 }catch{}
}
