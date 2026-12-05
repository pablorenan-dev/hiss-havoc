'use strict';
// Co-op etapa 3: regras de grupo. Derrubado em vez de morrer (rasteja e atira, sangra por 30 s), amigo segura E
// pra levantar, mais cobras e mais vida conforme o número de jogadores, e placar final por jogador.
const COOP_BLEED=30,COOP_REVIVE_TIME=3,COOP_REVIVE_RANGE=1.9,COOP_REVIVE_POINTS=100;
let coopDowned=false,coopBleed=0,coopDowns=0,coopRevives=0,coopReviving=null,coopReviveT=0,coopExtraSpawnT=0;
let coopBossOwed=0,coopBossSummon=null,coopBossRetry=0;
const coopCount=()=>coop?Math.max(1,coop.players.length):1;
// Quanto a partida cresce com cada jogador a mais, vezes a dificuldade escolhida na sala (coop-lobby.js).
// 1.22.0: bem mais difícil em grupo. Com 2 jogadores: ×1,9 de cobras na onda e ×1,45 de vida; com 4: ×3,7 e ×1,85.
const coopScale=()=>{
 const n=coopCount()-1,d=typeof coopDiff==='function'?coopDiff():{health:1,wave:1,pace:1};
 return {wave:(1+.9*n)*d.wave,cap:1+.4*n,health:(n?1.25+.2*n:1)*d.health,boss:(1+.2*n)*d.health,pace:(1+.03*n)*d.pace,
   drops:1/(1+.3*n),maxDrops:Math.max(2,maxDropsPerRound-n)};
};

// ---------- Derrubado ----------
function coopMateUp(){return coop.players.some(p=>p.slot!==coop.slot&&!p.dead&&!p.downed)}
function coopGoDown(){
 coopDowned=true;coopBleed=COOP_BLEED;coopDowns++;hp=0;regenDelay=999;
 held=touchFire=aimed=false;stopReloadSound();
 crouchToggle=false;slideTime=dashTime=0;
 document.body.classList.add('coop-downed');updateLifeHud();
 tell('DERRUBADO · um amigo pode te levantar',3);sound(90,.7,'sawtooth');sound(60,.9,'triangle');
 if(coop.role==='client')coopSend({t:'down'});else coopCheckWipe();
}
function coopGetUp(by){
 if(!coopDowned)return;
 coopDowned=false;coopBleed=0;regenDelay=0;hp=Math.ceil(maxHP*.5);inv=1.5;
 document.body.classList.remove('coop-downed');updateLifeHud();hud();
 tell(by?by+' te levantou!':'DE PÉ',2);sound(520,.25,'triangle');sound(780,.2,'sine');
}
function coopBleedOut(){
 coopDowned=false;document.body.classList.remove('coop-downed');
 coopBleedingOut=true;try{coopFall()}finally{coopBleedingOut=false}
}
let coopBleedingOut=false;
// Levantar: perto de um amigo caído, segura a tecla de usar (E) ou o botão de usar por 3 s.
function coopNearestDowned(){
 let best=null,bd=COOP_REVIVE_RANGE;
 for(const p of coop.players){if(p.slot===coop.slot||!p.downed||p.dead)continue;const d=Math.hypot(p.x-cam.x,p.z-cam.z);if(d<bd){bd=d;best=p}}
 return best;
}
let coopUseHeld=false;
function coopReviveTick(dt){
 const target=!coopDowned&&!coopDead?coopNearestDowned():null;
 const holding=target&&(bindDown('use')||coopUseHeld);
 if(target&&holding){
   if(coopReviving!==target.slot){coopReviving=target.slot;coopReviveT=0}
   coopReviveT+=dt;
   if(coopReviveT>=COOP_REVIVE_TIME){
     coopReviving=null;coopReviveT=0;coopRevives++;points+=COOP_REVIVE_POINTS;hud();
     tell('Levantou '+target.name+' · +'+COOP_REVIVE_POINTS,1.8);sound(660,.2,'triangle');
     target.downed=false;
     const msg={t:'rev',s:target.slot,by:coop.slot};
     if(coop.role==='host')coopSendTo(target.slot,msg);else coopSend(msg);
   }
 }else{coopReviving=null;coopReviveT=0}
 const bar=$('coopRevive');
 if(bar){
   bar.hidden=!target;
   if(target){bar.querySelector('b').textContent=holding?'Levantando '+target.name+'…':'Segura E pra levantar '+target.name;bar.querySelector('em').style.width=Math.round(coopReviveT/COOP_REVIVE_TIME*100)+'%'}
 }
}
function coopDownedTick(dt){
 if(!coopDowned)return;
 hp=0;regenDelay=999;
 // Ninguém tá levantando? Sangra. Um amigo do lado segurando E pausa o relógio.
 const helped=coop.players.some(p=>p.slot!==coop.slot&&!p.downed&&!p.dead&&Math.hypot(p.x-cam.x,p.z-cam.z)<COOP_REVIVE_RANGE+.4&&p.reviving===coop.slot);
 if(!helped)coopBleed=Math.max(0,coopBleed-dt);
 const t=$('coopBleedText');if(t)t.textContent=Math.ceil(coopBleed)+' s';
 const f=$('coopBleedFill');if(f)f.style.width=(coopBleed/COOP_BLEED*100)+'%';
 if(coopBleed<=0)coopBleedOut();
}

// ---------- Placar ----------
function coopBoardRows(){
 const rows=coop.players.map(p=>p.slot===coop.slot?{name:p.name,color:p.color,me:true,kills,points:Math.round(points),downs:coopDowns,revives:coopRevives}:{name:p.name,color:p.color,me:false,kills:p.kills||0,points:p.points||0,downs:p.downs||0,revives:p.revives||0});
 return rows.sort((a,b)=>b.kills-a.kills||b.points-a.points);
}
function coopFillBoard(){
 const box=$('coopBoard');if(!box)return;
 if(!coopOn()){box.hidden=true;return}
 box.hidden=false;
 box.innerHTML='<h3>PLACAR DO GRUPO</h3><table><tr><th></th><th>JOGADOR</th><th>ABATES</th><th>PONTOS</th><th>CAÍDAS</th><th>LEVANTOU</th></tr>'+
  coopBoardRows().map((r,i)=>'<tr style="--c:#'+r.color+'"'+(r.me?' class="me"':'')+'><td>'+(i===0?'★':i+1)+'</td><td><i></i>'+coopEsc(r.name)+'</td><td>'+r.kills+'</td><td>'+r.points.toLocaleString('pt-BR')+'</td><td>'+r.downs+'</td><td>'+r.revives+'</td></tr>').join('')+'</table>';
}

function installCoopRules(){
 coopWrap('coopFall',orig=>function(){
   if(!coopBleedingOut&&!coopDowned&&!coopDead&&coopMateUp()){coopGoDown();return}
   if(coopDowned){coopDowned=false;document.body.classList.remove('coop-downed')}
   return orig.apply(this,arguments);
 });
 coopWrap('coopRespawn',orig=>function(){if(coopDowned)coopGetUp(null);return orig.apply(this,arguments)});
 coopWrap('coopBeginLocal',orig=>function(){
   coopDowned=false;coopBleed=0;coopDowns=coopRevives=0;coopBossOwed=0;coopReviving=null;coopReviveT=0;document.body.classList.remove('coop-downed');
   return orig.apply(this,arguments);
 });
 coopWrap('coopHandle',orig=>function(msg,from){
   const host=coop.role==='host';
   if(msg.t==='down'){if(host){const p=coopFind(from);if(p){p.downed=true;tell(p.name+' foi derrubado!',2.2)}coopCheckWipe();coopBroadcast({t:'news',text:(p?.name||'Alguém')+' foi derrubado!'},from)}return}
   if(msg.t==='rev'){
     if(host&&msg.s!==0){coopSendTo(msg.s,msg);const p=coopFind(msg.s);if(p)p.downed=false;return}
     coopGetUp(coopFind(msg.by)?.name);return;
   }
   return orig.apply(this,arguments);
 });
 coopWrap('coopTick',orig=>function(dt){
   if(coopBossOwed>0&&coopIsHost()&&coopBossSummon&&(coopBossRetry-=dt)<=0){
     coopBossRetry=.5;const before=new Set(mobs);
     if(coopBossSummon()){coopBossOwed--;for(const e of mobs)if(e.boss&&!before.has(e)){const k=coopScale().boss;e.hp*=k;e.maxHp*=k}}
   }
   const r=orig.apply(this,arguments);
   if(!coop)return r;
   coopDownedTick(dt);
   if(coop)coopReviveTick(dt);
   if(coopIsHost())coopExtraSpawns(dt);
   return r;
 });
 // O estado manda também quem eu tô levantando (pra pausar o sangramento do amigo).
 coopWrap('coopMyState',orig=>function(){const s=orig.apply(this,arguments);s.rg=coopReviving??-1;return s});
 coopWrap('coopReadPlayer',orig=>function(p,m){const r=orig.apply(this,arguments);if(p&&m.rg!==undefined)p.reviving=m.rg;return r});
 coopWrap('coopHostSnapshot',orig=>function(){const s=orig.apply(this,arguments);s.rg=coop.players.map(p=>[p.slot,p.slot===0?(coopReviving??-1):(p.reviving??-1)]);return s});
 coopWrap('coopApplySnapshot',orig=>function(s){const r=orig.apply(this,arguments);for(const [slot,rg] of s.rg||[]){const p=coopFind(slot);if(p&&slot!==coop.slot)p.reviving=rg}return r});
 // Caído: rasteja devagar, fica baixo e não pula, não corre, não usa faca, chute, granada nem compra.
 coopWrap('movePlayer',orig=>function(dt,x,z,n,running,speed){
   if(!coopOn()||!coopDowned)return orig.apply(this,arguments);
   const r=orig.call(this,dt,x,z,n,false,speed*.28);cam.y-=1.15;return r;
 });
 for(const name of ['jump','dash','slide','knife','boot','toss','buy'])
   coopWrap(name,orig=>function(){if(coopOn()&&coopDowned)return;return orig.apply(this,arguments)});
 coopWrap('wound',orig=>function(){if(coopOn()&&coopDowned)return;return orig.apply(this,arguments)});
 // Escala com o número de jogadores (só o host simula).
 coopWrap('beginRound',orig=>function(){
   const r=orig.apply(this,arguments);
   if(coopIsHost())spawnLeft=Math.max(1,Math.round(spawnLeft*coopScale().wave));
   return r;
 });
 coopWrap('spawn',orig=>function(){
   const n=mobs.length,ok=orig.apply(this,arguments);
   if(ok&&coopIsHost()&&mobs.length>n){const e=mobs[mobs.length-1],sc=coopScale(),k=sc.health;e.hp=Math.max(.5,Math.round(e.hp*k*2)/2);e.maxHp=Math.max(.5,Math.round(e.maxHp*k*2)/2);if(sc.pace!==1)e.pace=sc.pace}
   return ok;
 });
 // Uma Naja Rainha por jogador: a primeira nasce perto do host, as outras perto de cada amigo vivo.
 coopWrap('summonBoss',orig=>function(){
   const before=new Set(mobs),ok=orig.apply(this,arguments);
   if(ok&&coopIsHost()&&coopCount()>1){
     const mates=coop.players.filter(p=>p.slot!==coop.slot&&!p.dead&&p.seen);
     for(let i=1;i<coopCount();i++){
       const p=mates[i-1];
       // Sem lugar livre perto do amigo: tenta perto do host; se nem assim, tenta de novo daqui a pouco.
       if(!(p&&coopAsPlayer(p,()=>orig.apply(this,arguments)))&&!orig.apply(this,arguments))coopBossOwed++;
     }
     coopBossSummon=orig;
     // Duas no mesmo ponto: afasta a nova pra um lado livre.
     const bosses=mobs.filter(e=>e.boss&&!e.count);
     for(let i=1;i<bosses.length;i++)for(let j=0;j<i;j++)if(Math.hypot(bosses[i].x-bosses[j].x,bosses[i].z-bosses[j].z)<3){
       for(let a=0;a<8;a++){const x=bosses[j].x+Math.sin(a*.785)*4,z=bosses[j].z+Math.cos(a*.785)*4;if(!blocked(x,z,1)){bosses[i].x=x;bosses[i].z=z;break}}
     }
     tell(coopCount()+' NAJAS RAINHAS DESPERTARAM',3.2);
   }
   if(ok&&coopIsHost())for(const e of mobs)if(e.boss&&!before.has(e)){const k=coopScale().boss;e.hp*=k;e.maxHp*=k}
   return ok;
 });
 // Menos power-ups: chance menor por abate e teto menor por onda a cada jogador a mais.
 coopWrap('rollDrop',orig=>function(){
   if(coopIsHost()&&coopCount()>1){const sc=coopScale();if(roundDrops>=sc.maxDrops||Math.random()>sc.drops)return}
   return orig.apply(this,arguments);
 });
 coopWrap('coopGameOver',orig=>function(){coopDowned=false;document.body.classList.remove('coop-downed');const b=$('coopRevive');if(b)b.hidden=true;return orig.apply(this,arguments)});
 coopWrap('setMode',orig=>function(m){const r=orig.apply(this,arguments);if(m==='over')coopFillBoard();return r});
}
// O jogo limita as cobras vivas ao mesmo tempo; com mais jogadores o host solta algumas a mais além do limite.
function coopExtraSpawns(dt){
 if(!spawnLeft||coopCount()<2||freezeTime>0||bossPending>0)return;
 const base=redWave?6:aliveCap(round)+(bloodMoon?4:0),cap=Math.min(base+16,Math.round(base*coopScale().cap));
 if(mobs.length<base||mobs.length>=cap)return;
 coopExtraSpawnT-=dt;
 if(coopExtraSpawnT>0)return;
 coopExtraSpawnT=spawnGap(round)*1.4;
 if(spawn())spawnLeft--;
}
