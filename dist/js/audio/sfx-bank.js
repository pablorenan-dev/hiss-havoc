'use strict';
// Banco de sons gravados (1.28): carrega sounds/sfx/ e toca uma gravação por nome (sfxNamed). Fica cedo na
// ordem de carregamento pra qualquer arquivo poder chamar; quem troca os sons sintetizados pelas gravações é o
// js/audio/sample-sfx.js, que carrega antes do main.js. Créditos em sounds/credits.txt.
const sfxBank={growl:4,roar:3,grunt:3,hiss:2,rattle:2,whoosh:3,snap:3,boom:3,bigboom:2,rumble:3,gurgle:3,glob:3,flutter:3,screech:2,dizzy:2,boing:3,hurtcreature:2,die:1,squeak:3,slam:3,stone:3,rockbreak:2,glassbreak:2,metalhit:3,lid:2,chain:3,lock:3,dooropen:2,doorclose:2,creak:2,gate:2,book:3,bookopen:1,bookclose:1,wood:3,coffin:2,bell:2,gong:2,chime:2,reward:2,magic:2,fire:3,force:3,zap:3,psy:2,powerdown:1,weird:2,splash:3,drip:3,cannon:2,bang:2,thruster:1,click:2,select:2,tick:2,clocktick:1,open:1,close:1,error:1,switch:2,pickup:3,ammo:3,coins:3,knife:3,blade:2,step:3,metalstep:2,drop:1,hit:3,death:1,paper:2,static:2,machine:1,spit:2,footconcrete:10,footstone:6,footgrass:6,footdirt:6,footwood:4,footwet:3,jump:3,dash:3,snakehiss:5,quake:2,quakeloop:1,gulp:3,pop:2,clink:2,ambcrickets:1,ambwind:1,ambwoosh:1,velcro:3,headshot:1,sawshot:1,raygun:1,tapehiss:1,backmask:1,deathflesh:3,deathstone:1,deathbat:1,bossdeath:1,cloth:2,bellring:1,ambcrypt:1,ambdrips:1,ambhall:1,ambupper:1,ambtower:1,giggle:1,musicbox:1};
const sfxBuf={};
let sfxBankStarted=false,sfxUiBus=null,sfxNamedAt=-1;
let sfxRawSound=null; // (1.29) o sound() sintetizado original, guardado pelo sample-sfx.js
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
// (1.33) Som do headshot, em todos os modos: toca uma vez por tiro que pega na cabeça, por cima do tiro.
function headshotSound(){
 if(muted)return;
 try{sfxNamed('headshot',.8,1.06*(1+(Math.random()-.5)*.04))}catch{} // (1.34) escolha do Lobo: squish + clang, tom 1,06
}
