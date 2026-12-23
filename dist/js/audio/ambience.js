'use strict';
// (1.29) Sons de fundo que vêm do mundo:
// - as cobras sibilam de vez em quando (cada uma tem o próprio relógio, as grandes mais grave);
// - antes da Naja Rainha subir, o chão da praça ronca e vai crescendo até ela sair da terra.
let ambHissNext=0,ambQuake=null,ambRumbleNext=0;

function ambHissTick(){
 if(mode!=='live'||muted||!sfxReady()||!sfxHas('snakehiss'))return;
 if(clock<ambHissNext)return;
 // Escolhe uma cobra viva perto (até 20 m) que ainda não sibilou faz tempo.
 let pick=null,best=0;
 for(const e of mobs){
   if(!e||e.hp<=0||e.act==='dying'||e.peek||e.tutKind||e.boss||e.y<-.2)continue;
   const d=Math.hypot(e.x-cam.x,e.z-cam.z);if(d>20)continue;
   if(e.hissAt&&clock-e.hissAt<5)continue;
   const score=Math.random()/(1+d*.08);
   if(score>best){best=score;pick=e}
 }
 // Com muitas cobras o intervalo encurta, mas nunca vira um coral.
 const near=mobs.length;
 ambHissNext=clock+mix(4.2,1.4,clamp(near/14,0,1))*(.6+Math.random()*.8);
 if(!pick)return;
 pick.hissAt=clock;
 const size=(typeof breeds!=='undefined'&&breeds[pick.type]?.size)||1;
 try{
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   sfxPlayAt('snakehiss',sfxOut(pick.x,pick.z,.55,6),audio.currentTime,{vol:1,rate:clamp(1.18/size,.78,1.5),jitter:.07});
 }catch{}
}

function ambQuakeWanted(){
 if(typeof camp==='undefined'||!camp.on||typeof campQuakeOn!=='function')return 0;
 if(!campQuakeOn())return 0;
 // Cresce nos 14 s da praça tremendo, do começo até a Naja sair da terra.
 return clamp(.35+(clock-camp.quakeT)/14*.65,0,1);
}
function ambQuakeTick(dt){
 if(!sfxReady()||!sfxHas('quakeloop'))return;
 const want=muted||mode!=='live'?0:ambQuakeWanted();
 if(want>0&&!ambQuake){
   try{
     const src=audio.createBufferSource(),g=audio.createGain(),lp=audio.createBiquadFilter();
     src.buffer=sfxPick('quakeloop');src.loop=true;src.loopStart=0;src.loopEnd=Math.min(src.buffer.duration,9.8);
     lp.type='lowpass';lp.frequency.value=420;g.gain.value=0;
     src.connect(lp);lp.connect(g);g.connect(sfxBus);src.start();
     ambQuake={src,g,lp,level:0};
     sfxPlayAt('quake',sfxBus,audio.currentTime,{vol:.5,rate:.9});
   }catch{return}
 }
 if(!ambQuake)return;
 const q=ambQuake;
 q.level+=(want-q.level)*(1-Math.exp(-(want>q.level?1.6:2.4)*dt));
 q.g.gain.setTargetAtTime(q.level*.9,audio.currentTime,.05);
 q.lp.frequency.setTargetAtTime(300+q.level*500,audio.currentTime,.1);
 // Tremidas soltas no meio do ronco: pedra rolando e terra caindo.
 if(want>0&&clock>ambRumbleNext){ambRumbleNext=clock+1.6+Math.random()*2.2;sfxPlayAt('rumble',sfxBus,audio.currentTime,{vol:.25+q.level*.35,rate:.75})}
 if(want<=0&&q.level<.01){try{q.src.stop()}catch{}ambQuake=null}
}
// Nas ondas antes da Naja (3 a 6) o chão já dá umas tremidas longe, cada vez mais fortes.
let ambFarNext=0;
function ambFarTick(){
 if(typeof camp==='undefined'||!camp.on||camp.stage!=='waves'||camp.najaDown||camp.tutorial||mode!=='live'||muted)return;
 if(typeof campNajaRound==='undefined'||round<3||round>=campNajaRound||!sfxReady()||!sfxHas('quake'))return;
 if(!ambFarNext){ambFarNext=clock+12+Math.random()*10;return}
 if(clock<ambFarNext)return;
 const grow=clamp((round-2)/(campNajaRound-3),0,1);
 ambFarNext=clock+mix(34,18,grow)*(.75+Math.random()*.5);
 try{sfxPlayAt('quake',sfxBus,audio.currentTime,{vol:mix(.14,.34,grow),rate:.8,len:2.2})}catch{}
 if(typeof addPunch==='function')addPunch(mix(.003,.007,grow),.004,0);
}
function ambFrame(dt){
 try{ambHissTick();ambQuakeTick(dt);ambFarTick()}catch(err){console.error('ambiente',err)}
}
// Goles gravados (perk e garrafa da campanha): n goles começando em t0 segundos a partir de agora.
function sfxGulps(t0,n,gap=.2){
 if(muted||!sfxReady()||!sfxHas('gulp'))return false;
 for(let k=0;k<n;k++)sfxPlayAt('gulp',sfxUi(),audio.currentTime+t0+k*gap,{vol:.55,rate:1.02-k*.05,jitter:.04});
 return true;
}
