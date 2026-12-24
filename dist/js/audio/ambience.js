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
 // (1.30) Também na cena do capítulo 2, que mostra a praça tremendo antes da Naja subir.
 const cut=typeof campCut!=='undefined'&&campCut;
 const want=muted||(mode!=='live'&&!cut)?0:ambQuakeWanted();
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
 try{ambHissTick();ambQuakeTick(dt);ambFarTick();ambBedsTick(dt)}catch(err){console.error('ambiente',err)}
}
// Goles gravados (perk e garrafa da campanha): n goles começando em t0 segundos a partir de agora.
function sfxGulps(t0,n,gap=.2){
 if(muted||!sfxReady()||!sfxHas('gulp'))return false;
 for(let k=0;k<n;k++)sfxPlayAt('gulp',sfxUi(),audio.currentTime+t0+k*gap,{vol:.55,rate:1.02-k*.05,jitter:.04});
 return true;
}

// (1.30) Som ambiente de cada lugar da campanha: um fundo gravado em laço, que troca devagar quando o
// jogador passa de um lugar pro outro. Estrada e vila: grilos e vento. Masmorra: o ronco da pedra e goteiras.
// Castelo: o salão, o andar de cima e a torre têm cada um o seu ar (e na torre, vento forte).
// Fica embaixo da trilha do castelo e baixa quando o jogo está pausado ou numa cena. Solo e Co-op não usam.
const ambPlaces={
 road:{ambcrickets:.55,ambwind:.45},
 village:{ambcrickets:.5,ambwind:.22},
 crypt:{ambcrypt:.5,ambdrips:.55},
 hall:{ambhall:.5},
 upper:{ambupper:.55},
 tower:{ambtower:.4,ambwind:.75},
};
const ambBeds={};let ambBedOut=null;
function ambPlace(){
 if(typeof camp==='undefined'||!camp.on||mode==='intro'||mode==='over')return null;
 if(camp.tutorial)return 'road';
 if(camp.inCrypt)return 'crypt';
 if(camp.space==='hall'||camp.space==='upper'||camp.space==='tower')return camp.space;
 return 'village';
}
function ambBedsTick(dt){
 if(!audio||(!muted&&!sfxReady()))return;
 const place=muted?null:ambPlace(),bedMix=place?ambPlaces[place]:{},quiet=mode==='live'?1:.45;
 if(!ambBedOut){ambBedOut=audio.createGain();ambBedOut.gain.value=.8;ambBedOut.connect(audio.destination)}
 const names=new Set([...Object.keys(bedMix),...Object.keys(ambBeds)]);
 for(const name of names){
   const want=(bedMix[name]||0)*quiet;let b=ambBeds[name];
   if(!b){
     if(want<=0||!sfxHas(name))continue;
     try{
       const src=audio.createBufferSource(),g=audio.createGain();
       src.buffer=sfxPick(name);src.loop=true;g.gain.value=0;src.connect(g);g.connect(ambBedOut);
       // começa num ponto qualquer do laço, pra não ouvir sempre o mesmo começo
       src.start(0,Math.random()*src.buffer.duration);
       b=ambBeds[name]={src,g,level:0};
     }catch{continue}
   }
   // entra em ~1,5 s e sai em ~1 s
   b.level+=(want-b.level)*(1-Math.exp(-(want>b.level?1.4:2.2)*dt));
   b.g.gain.setTargetAtTime(b.level,audio.currentTime,.05);
   if(want<=0&&b.level<.004){try{b.src.stop()}catch{}delete ambBeds[name]}
 }
}
