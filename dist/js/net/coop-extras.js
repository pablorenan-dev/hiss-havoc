'use strict';
// Co-op, etapa 4: glory kill de qualquer jogador (todos veem) e o Castelo da Vigília em grupo.

// ---------- Glory kill ----------
// O host decide quem fica atordoada (o número "staggered" vai no retrato). Qualquer jogador pode executar:
// a animação roda no navegador dele, o host congela a cobra e confirma a morte com o estilo da execução.
// Os outros veem a cobra parada, o boneco do amigo dando a investida e o cadáver com o sangue da glory kill.
function coopGloryMessage(m,from){
 const e=mobs.find(x=>x.nid===m.id);if(!e)return;
 if(m.a==='start'){
   if(e.glory&&e.coopGloryBy!==from)return;
   e.glory=true;e.staggered=0;e.leap=0;e.windup=0;e.shove=0;e.lift=0;e.droop=m.k==='stomp'?.3:.15;e.coopGloryBy=from;e.coopGloryAt=clock;
   if(typeof e.heading==='number'&&typeof m.h==='number')e.heading=m.h;
   const p=coopFind(from);if(p)p.inv=Math.max(p.inv||0,(gloryDurations[m.k]||1.6)+.9);
   if(Math.hypot(cam.x-e.x,cam.z-e.z)<22)sound(140,.18,'sawtooth');
 }else if(m.a==='fly'){
   // Creeper arremessada: o host leva a cobra até onde ela caiu antes dos golpes da explosão chegarem.
   e.x=m.x;e.z=m.z;e.lift=0;e.glory='end';
 }else if(m.a==='cancel'&&e.coopGloryBy===from){e.glory=false;e.droop=0}
}
// Golpes da execução do amigo: a cobra estava congelada (glory=true), libera pra morrer com o estilo certo.
function coopGloryHit(m){
 if(!m.ks||!String(m.ks).startsWith('glory'))return;
 const e=mobs.find(x=>x.nid===m.id);if(e&&e.glory===true)e.glory='end';
}
// Sangue e som pra quem só assistiu: o cadáver já vem com o estilo da execução (gore.js faz o grosso).
function coopGloryWatch(m){
 if(!m.ks||!String(m.ks).startsWith('glory'))return;
 const e=mobs.find(x=>x.nid===m.id);if(!e)return;
 const d=Math.hypot(cam.x-e.x,cam.z-e.z);if(d>26)return;
 const s=breeds[e.type]?.size||1,y=floorHeight(e.x,e.z);
 if(bloodEnabled){bloodBurst(e.x,y+.6*s,e.z,60,0,0,1.2,3);gloryPools(e.x,e.z,s,5,1.6)}
 glorySound(m.ks==='gloryGuts'?'burst':m.ks==='gloryHalve'?'slice':'crunch');glorySound('gush',.06);
 if(d<6)gloryScreen(2);
}
function installCoopExtras(){
 installCoopCastle();installCoopMoves();
 // Cliente começa a execução: avisa o host. Se a cobra já é de outro amigo, não dá.
 coopWrap('startGlory',orig=>function(e){
   const r=orig.apply(this,arguments);
   if(coopIsClient()&&glory)coopSend({t:'glory',a:'start',id:e.nid,k:glory.kind,h:coopR(e.heading||0)});
   return r;
 });
 coopWrap('gloryCandidate',orig=>function(){
   if(!coopOn())return orig.apply(this,arguments);
   if(coopDead||coopDowned)return null;
   return orig.apply(this,arguments);
 });
 coopWrap('creeperGloryBlast',orig=>function(e){
   if(coopIsClient()&&e&&e.nid)coopSend({t:'glory',a:'fly',id:e.nid,x:coopR(e.x,100),z:coopR(e.z,100)});
   return orig.apply(this,arguments);
 });
 // No cliente a cobra que eu estou executando ou arremessando segue a animação local, não o host.
 coopWrap('chase',orig=>function(e,dt){
   // Amigo caiu da internet no meio da execução: a cobra não fica congelada pra sempre.
   if(coopIsHost()&&e.glory===true&&e.coopGloryAt&&clock-e.coopGloryAt>6){e.glory=false;e.droop=0;e.coopGloryAt=0}
   if(coopIsClient()){
     if(e.flight){gloryFlight(e,dt);return}
     if(glory&&glory.e===e)return;
   }
   return orig.apply(this,arguments);
 });
 coopWrap('coopHandle',orig=>function(msg,from){
   if(coop.role==='host'){
     if(msg.t==='glory'){coopGloryMessage(msg,from);return}
     if(msg.t==='hit')coopGloryHit(msg);
   }else if(msg.t==='corpse'&&!coopKilled.has(msg.id))coopGloryWatch(msg);
   return orig.apply(this,arguments);
 });
 // Host vê a execução de um cliente: o cadáver nasce aqui no coopRemoteHit, então o sangue extra vem junto.
 coopWrap('coopRemoteHit',orig=>function(m,from){
   const e=mobs.find(x=>x.nid===m.id),watch=e&&m.ks&&String(m.ks).startsWith('glory');
   if(watch)coopGloryWatch(m);
   return orig.apply(this,arguments);
 });
}

// ---------- Castelo da Vigília ----------
// O host roda o castelo inteiro (ritual, grade, provas, morcegos, Conde) e manda o estado quando muda.
// O que um amigo faz no castelo (abrir uma prova, puxar a alavanca, usar o cálice, atirar em placa/alvo/morcego)
// vira um pedido pro host, que executa como se fosse aquele jogador e devolve os pontos.
// A prova é do grupo: quem abriu é o "dono" (sair da sala, ficar no círculo), as relíquias valem pra todos.
const coopTrialIds=[cryptTrialId,arsenalTrialId,chapelTrialId,libraryTrialId];
let coopCastleKey='',coopCastlePrev=null,coopHadBats=false,coopCastleTelling=0,coopSkipVigilFx=false,coopDrain=new Map();
const coopCastleLoud=fn=>{coopCastleTelling++;try{return fn()}finally{coopCastleTelling--}};
function coopCastleState(){
 const t=trial;
 const tr=t?{k:t.kind,t:coopR(t.t,10),l:t.limit,h:t.hits,g:t.goal,f:t.fill===undefined?undefined:coopR(t.fill,10),
   lv:t.live?t.live.map(x=>[x.i,coopR(x.t,10)]):undefined,sp:t.spot,nx:t.next,q:t.queen?.nid,by:t.coopBy??0}:null;
 return {rs:ritualSouls,go:castleGate&&(castleGate.open>=1||castleGate.opening)?1:0,gs:Math.ceil(Math.max(0,gateShut)),gr:gateRound,ch:chaliceRound,
   sg:sigils.map(s=>s.hit?1:0).join(''),sd:sigilsDone?1:0,rl:[...relics],cs:countSlain?1:0,cf:countFight?1:0,sr:silverRounds?1:0,tr,
   bk:[book.seq.join(''),book.step,book.lit.join(''),book.shuffle>0?1:0,book.wrong>0?1:0],oc:[offeringCircle.x,offeringCircle.z],
   rest:Object.fromEntries(Object.entries(trialRest).filter(([,v])=>v>clock).map(([k,v])=>[k,coopR(v,10)]))};
}
// Cliente: aplica o estado e toca os efeitos das viradas (grade, relíquia, Conde derrotado).
function coopApplyCastle(c){
 const was=coopCastlePrev||{};coopCastlePrev=c;
 if(c.rs!==ritualSouls){ritualSouls=c.rs;if(castleGate&&!c.go)castleGate.label.text=ritualLabel()}
 if(c.go&&!was.go&&castleGate&&castleGate.label.text!=='CASTELO DA VIGÍLIA'){
   castleGate.label.text='CASTELO DA VIGÍLIA';
   if(was.rs!==undefined){tell('O CASTELO DESPERTOU · cuidado com as vampiras',3.4);sound(55,1.6,'sawtooth');sound(82,1.2,'triangle')}
 }
 if(c.gs>0&&!(was.gs>0)&&gateShut<=0)shutGate();
 else if(c.gs<=0&&was.gs>0&&gateShut>0)openGate(false);
 if(c.gs>0&&Math.abs(gateShut-c.gs)>1.5)gateShut=c.gs;
 gateRound=c.gr;chaliceRound=c.ch;
 sigils.forEach((s,i)=>{s.hit=c.sg[i]==='1'});sigilsDone=!!c.sd;
 if(c.rl.length<relics.size||[...relics].some(k=>!c.rl.includes(k))){relics=new Set(c.rl);if(bloodGate)bloodGate.label.text=countGateLabel()}
 for(const k of c.rl)if(!relics.has(k))gainRelic(k);
 silverRounds=!!c.sr;countFight=!!c.cf;
 if(c.cs&&!countSlain){
   // O Conde caiu: a bênção vale pro grupo todo.
   countSlain=true;bats=[];bloodRain=[];hp=maxHP;grenades=grenadeLimit();
   if(!packed){packed=true;ammo=magazineCapacity();reserve=Math.max(reserve,baseReserve(weapon)*2);stopReloadSound();reloading=reloadTotal=0}
   offers[daggerId].cost=0;if(daggerLabel)daggerLabel.text='ADAGA DO DRÁCULA · É TUA';
   if(bloodGate)bloodGate.label.text=countGateLabel();updateLifeHud();hud();
 }else if(!c.cs&&countSlain)countSlain=false;
 if(c.tr){
   if(!trial||trial.kind!==c.tr.k)trial={kind:c.tr.k,horde:true};
   Object.assign(trial,{t:c.tr.t,limit:c.tr.l,hits:c.tr.h,goal:c.tr.g,fill:c.tr.f,spot:c.tr.sp,next:c.tr.nx,coopBy:c.tr.by});
   if(c.tr.lv)trial.live=c.tr.lv.map(([i,t])=>({i,t}));
   trial.queen=c.tr.q?mobs.find(e=>e.nid===c.tr.q)||trial.queen||null:null;
 }else trial=null;
 const [seq,step,lit,shuffle,wrong]=c.bk;
 book.seq=[...seq].map(Number);book.step=step;book.lit=[...lit].map(Number);book.shuffle=shuffle?1:0;if(wrong)book.wrong=Math.max(book.wrong,.3);
 offeringCircle.x=c.oc[0];offeringCircle.z=c.oc[1];
 trialRest=c.rest;
}
// Cliente: o castelo não se simula aqui, só anda o que é visual (morcegos batendo asa, chuva caindo, HUD).
function coopClientVigil(dt){
 if(mode!=='live')return;
 book.wrong=Math.max(0,book.wrong-dt);
 for(const b of bats)b.phase=(b.phase||0)+dt*22;
 for(const r of bloodRain){const before=r.t;r.t+=dt;if(before<r.warn&&r.t>=r.warn)sound(240,.12,'triangle')}
 bloodRain=bloodRain.filter(r=>r.t<r.warn+.25);
 updateVigilHud();
}
// Host: cada morcego vai atrás do jogador vivo mais perto; a chuva de sangue machuca qualquer um embaixo dela.
function coopCastleTargets(){
 const list=[];if(!coopDead&&!coopDowned)list.push(null);
 for(const p of coop.players)if(p.slot!==coop.slot&&!p.dead&&!p.downed&&p.seen)list.push(p);
 return list;
}
function coopHostBats(origBats,dt){
 const all=bats,keep=[],targets=coopCastleTargets();
 for(const b of all){
   let best=null,bd=Infinity;
   for(const t of targets){const d=t?Math.hypot(t.x-b.x,t.z-b.z):Math.hypot(cam.x-b.x,cam.z-b.z);if(d<bd){bd=d;best=t}}
   bats=[b];
   if(best)coopAsPlayer(best,()=>origBats(dt));else if(targets.length)origBats(dt);else b.t+=dt;
   keep.push(...bats);
 }
 bats=keep;
}
function coopHostRain(origRain,dt){
 const crossing=bloodRain.filter(r=>r.t<r.warn&&r.t+dt>=r.warn);
 origRain(dt);
 for(const r of crossing)for(const p of coop.players)
   if(p.slot!==coop.slot&&!p.dead&&!p.downed&&Math.hypot(p.x-r.x,p.z-r.z)<1.6)coopAsPlayer(p,()=>wound('Chuva de sangue',22));
}
// Host: pedido de um amigo no castelo.
function coopCastleRequest(m,from){
 const p=coopFind(from);if(!p||p.dead)return;
 const pts=points;
 coopCastleLoud(()=>coopAsPlayer(p,()=>{
   if(m.t==='cbuy'){
     if(coopTrialIds.includes(m.id)){if(!vigilStatus(m.id)){vigilBuy(m.id);if(trial)trial.coopBy=from}}
     else if(m.id===leverId){if(m.a==='open'&&gateShut>0)openGate(true);else if(m.a==='shut'&&gateShut<=0&&castleGate?.open>=1)shutGate()}
     else if(m.id===chaliceId&&relics.has('chapel')){const cr=chaliceRound;chaliceRound=-1;points=1e9;castleBuy(chaliceId);points=pts;if(chaliceRound!==round)chaliceRound=cr}
   }else if(m.t==='cshot'){
     cam.x=m.o[0];cam.y=m.o[1];cam.z=m.o[2];cam.yaw=m.yw;cam.pitch=m.pt;
     const kept={packed,ammo,reserve,reloading,reloadTotal},sd=sigilsDone;
     shootSigils(m.o);
     if(!sd&&sigilsDone){packed=kept.packed;ammo=kept.ammo;reserve=kept.reserve;reloading=kept.reloading;reloadTotal=kept.reloadTotal;coopSendTo(from,{t:'bless'})}
   }
 }));
 const gain=points-pts;points=pts;
 if(gain)coopSendTo(from,{t:'pts',n:gain,k:0});
 hud();
}
function installCoopCastle(){
 if(typeof updateVigil!=='function'||typeof castleBuy!=='function')return;
 // Avisos do castelo que o host vê também aparecem pros amigos.
 coopWrap('tell',orig=>function(text){
   if(coopCastleTelling&&coopIsHost()&&text&&!String(text).startsWith('CASTELO · '))coopBroadcast({t:'tell',text:String(text),d:arguments[1]});
   return orig.apply(this,arguments);
 });
 coopWrap('updateCastle',orig=>function(){return coopIsHost()?coopCastleLoud(()=>orig.apply(this,arguments)):orig.apply(this,arguments)});
 coopWrap('castleKill',orig=>function(){return coopIsHost()?coopCastleLoud(()=>orig.apply(this,arguments)):orig.apply(this,arguments)});
 coopWrap('updateBats',orig=>function(dt){if(coopSkipVigilFx)return;return orig.apply(this,arguments)});
 coopWrap('updateRain',orig=>function(dt){if(coopSkipVigilFx)return;return orig.apply(this,arguments)});
 const baseBats=window.updateBats,baseRain=window.updateRain;
 coopWrap('updateVigil',orig=>function(dt){
   if(coopIsClient())return coopClientVigil(dt);
   if(!coopIsHost())return orig.apply(this,arguments);
   if(mode!=='live')return orig.apply(this,arguments);
   // O Conde acorda com qualquer jogador entrando na Sala do Trono.
   if(!countFight&&!countSlain&&bloodGate?.open>=1&&!trial&&!inThrone(cam.x,cam.z)){
     const p=coop.players.find(q=>q.slot!==coop.slot&&!q.dead&&q.seen&&inThrone(q.x,q.z));
     if(p)coopAsPlayer(p,()=>summonCount());
   }
   if(trial&&trial.coopBy!==undefined){const o=coopFind(trial.coopBy);if(!o||o.dead)trial.coopBy=undefined}
   const owner=trial&&trial.coopBy!==undefined?coopFind(trial.coopBy):null,hadChapel=relics.has('chapel');
   coopSkipVigilFx=true;
   try{
     if(owner)coopAsPlayer(owner,()=>{
       hp=owner.hp;const before=hp;
       orig.call(this,dt);
       if(hp<before)coopDrain.set(owner.slot,(coopDrain.get(owner.slot)||0)+before-hp);
     });else orig.call(this,dt);
   }finally{coopSkipVigilFx=false}
   if(owner&&!hadChapel&&relics.has('chapel'))coopSendTo(owner.slot,{t:'heal'});
   for(const [slot,n] of coopDrain)if(n>=1){coopSendTo(slot,{t:'drain',n:coopR(n,10)});coopDrain.set(slot,0)}
   coopHostBats(baseBats,dt);coopHostRain(baseRain,dt);
 });
 // Cliente: compras e tiros do castelo viram pedidos pro host.
 coopWrap('castleBuy',orig=>function(id){
   if(coopIsHost())return coopCastleLoud(()=>orig.apply(this,arguments));
   if(!coopIsClient())return orig.apply(this,arguments);
   if(coopTrialIds.includes(id)){const st=vigilStatus(id);if(st){tell(st);return true}coopSend({t:'cbuy',id});return true}
   if(id===leverId){
     if(gateShut>0){coopSend({t:'cbuy',id,a:'open'});return true}
     if(!castleGate||castleGate.open<1){tell('O portão ainda está selado pelo ritual');return true}
     if(gateRound===round){tell('A alavanca volta na próxima onda');return true}
     const cost=offers[leverId].cost;if(points<cost){tell('Faltam '+(cost-points)+' pontos');return true}
     points-=cost;gateRound=round;coopSend({t:'cbuy',id,a:'shut'});hud();return true;
   }
   if(id===chaliceId){
     if(!relics.has('chapel')){tell('O cálice está vazio · faz a Oferenda de Sangue');return true}
     if(chaliceRound===round){tell('O cálice está seco até a próxima onda');return true}
     const cost=offers[chaliceId].cost;if(points<cost){tell('Faltam '+(cost-points)+' pontos');return true}
     points-=cost;chaliceRound=round;coopSend({t:'cbuy',id});tell('O cálice transbordou…',1.6);sound(330,.4,'triangle');hud();return true;
   }
   return orig.apply(this,arguments);
 });
 coopWrap('shootSigils',orig=>function(origin){
   if(coopIsHost())return coopCastleLoud(()=>orig.apply(this,arguments));
   if(!coopIsClient())return orig.apply(this,arguments);
   if(cam.z<castleEdge-8&&!bats.length)return;
   coopSend({t:'cshot',o:origin.map(n=>coopR(n,100)),yw:coopR(cam.yaw),pt:coopR(cam.pitch)});
 });
 coopWrap('coopHandle',orig=>function(msg,from){
   if(coop.role==='host'){if(msg.t==='cbuy'||msg.t==='cshot'){coopCastleRequest(msg,from);return}}
   else switch(msg.t){
     case 'bless':if(!packed){packed=true;ammo=magazineCapacity();reserve=weapon===crossbowId?12:ammo*3;stopReloadSound();reloading=reloadTotal=0}tell('O CONDE DESPERTOU · tua arma foi abençoada',3.4);hud();return;
     case 'drain':hp=Math.max(12,hp-msg.n);regenDelay=Math.max(regenDelay,2.5);updateLifeHud();return;
     case 'heal':hp=maxHP;updateLifeHud();return;
   }
   return orig.apply(this,arguments);
 });
 // Retrato: estado do castelo só quando muda; morcegos e chuva enquanto existem.
 coopWrap('coopHostSnapshot',orig=>function(){
   const s=orig.apply(this,arguments),c=coopCastleState(),key=JSON.stringify(c);
   if(key!==coopCastleKey){coopCastleKey=key;s.cs=c}
   if(bats.length||coopHadBats){s.bt=bats.map(b=>[coopR(b.x,100),coopR(b.y,100),coopR(b.z,100)]);coopHadBats=bats.length>0}
   const rain=coopFresh(bloodRain);if(rain.length)s.br=rain.map(r=>[coopR(r.x,100),coopR(r.z,100),coopR(r.t,100),r.warn]);
   return s;
 });
 coopWrap('coopApplySnapshot',orig=>function(s){
   const r=orig.apply(this,arguments);
   if(s.cs)coopApplyCastle(s.cs);
   if(s.bt)bats=s.bt.map(([x,y,z],i)=>Object.assign(bats[i]||{phase:Math.random()*6,t:1,life:9,vx:0,vy:0,vz:0},{x,y,z}));
   if(s.br)for(const [x,z,t,warn] of s.br)bloodRain.push({x,z,t,warn});
   return r;
 });
 // Quem entra no meio recebe o castelo inteiro de novo.
 coopWrap('coopResumeFor',orig=>function(){coopCastleKey='';return orig.apply(this,arguments)});
 coopWrap('coopBeginLocal',orig=>function(){coopCastleKey='';coopCastlePrev=null;coopDrain.clear();return orig.apply(this,arguments)});
}

// ---------- Faca e chute visíveis, chute empurra o amigo ----------
// Cada um manda quanto falta da facada e do chute; o boneco anima e o tempo anda sozinho entre os pacotes.
// O chute que pega um amigo no cone da frente empurra ele (sem dano), como empurra as cobras.
let coopKnock=null;
// Bebida do amigo: id da garrafa e quanto já bebeu. Entre os pacotes o tempo anda sozinho.
function coopReadDrink(p,dk,dt){
 if(dk<0){if(p.dk>=0&&(p.dt||0)<drinkDuration-.2)p.dk=-1;return}
 if(p.dk!==dk||Math.abs((p.dt||0)-dt)>.3){p.dk=dk;p.dt=dt}
}
function coopKickFriends(){
 const fx0=Math.sin(cam.yaw),fz0=Math.cos(cam.yaw),hits=[];
 for(const p of coop.players){
   if(p.slot===coop.slot||p.dead||!p.seen)continue;
   const dx=p.x-cam.x,dz=p.z-cam.z,d=Math.hypot(dx,dz);
   if(d>=2.6||Math.abs(p.jump-jumpHeight)>1.2)continue;
   if(d>.01&&dx*fx0+dz*fz0<d*.5)continue;
   if(d>.01&&rayBlock([cam.x,jumpHeight+.72,cam.z],[dx/d,0,dz/d])<d)continue;
   const nx=d>.01?dx/d:fx0,nz=d>.01?dz/d:fz0,msg={t:'kick',to:p.slot,x:coopR(nx),z:coopR(nz),by:coop.slot};
   if(coop.role==='host')coopSendTo(p.slot,msg);else coopSend(msg);
   fx.push({x:p.x,y:p.jump+.9,z:p.z,r:.6,t:.2,life:.2,color:'e2c3a2',ring:true});
   hits.push(p);
 }
 if(hits.length){sound(82,.19,'triangle');addPunch(.02,(Math.random()<.5?-1:1)*.03,-.05)}
 return hits.length>0;
}
function coopGetKicked(m){
 if(coopDead||mode!=='live')return;
 coopKnock={x:m.x,z:m.z,t:.28};
 if(onGround&&!coopDowned){onGround=false;jumpSpeed=3.4}
 addPunch(-.03,(Math.random()<.5?-1:1)*.04,.05);sound(110,.15,'triangle');
 const p=coopFind(m.by);if(p)tell(p.name+' te chutou',1);
}
function installCoopMoves(){
 coopWrap('coopMyState',orig=>function(){const s=orig.apply(this,arguments);s.kn=coopR(knifeTime,100);s.bt=coopR(bootTime,100);s.ws=coopR(Math.max(slideBlend,dashBlend,momentumStrength()*.8),100);s.sb=coopR(slideBlend,100);s.dk=drink?drink.id:-1;s.dt=drink?coopR(drink.t,100):0;return s});
 coopWrap('coopReadPlayer',orig=>function(p,m){
   const r=orig.apply(this,arguments);
   if(p){if(m.kn!==undefined&&(m.kn>(p.kn||0)+.05||m.kn===0))p.kn=m.kn;if(m.bt!==undefined&&(m.bt>(p.bt||0)+.05||m.bt===0))p.bt=m.bt;if(m.ws!==undefined){p.ws=m.ws;p.sb=m.sb||0}if(m.dk!==undefined)coopReadDrink(p,m.dk,m.dt)}
   return r;
 });
 coopWrap('coopHostSnapshot',orig=>function(){
   const s=orig.apply(this,arguments);
   s.mv=coop.players.map(p=>p.slot===coop.slot?[p.slot,coopR(knifeTime,100),coopR(bootTime,100),coopR(Math.max(slideBlend,dashBlend,momentumStrength()*.8),100),coopR(slideBlend,100),drink?drink.id:-1,drink?coopR(drink.t,100):0]:[p.slot,coopR(p.kn||0,100),coopR(p.bt||0,100),p.ws||0,p.sb||0,p.dk??-1,coopR(p.dt||0,100)]);
   return s;
 });
 coopWrap('coopApplySnapshot',orig=>function(s){
   const r=orig.apply(this,arguments);
   for(const [slot,kn,bt,ws,sb,dk,dt] of s.mv||[]){const p=coopFind(slot);if(!p||slot===coop.slot)continue;p.ws=ws||0;p.sb=sb||0;if(dk!==undefined)coopReadDrink(p,dk,dt);if(kn>(p.kn||0)+.05||kn===0)p.kn=kn;if(bt>(p.bt||0)+.05||bt===0)p.bt=bt}
   return r;
 });
 coopWrap('coopSmoothPlayers',orig=>function(dt){
   for(const p of coop.players)if(p.slot!==coop.slot){p.kn=Math.max(0,(p.kn||0)-dt);p.bt=Math.max(0,(p.bt||0)-dt);if(p.dk>=0){p.dt+=dt;if(p.dt>=drinkDuration)p.dk=-1}}
   if(coopKnock){const k=Math.min(dt,coopKnock.t),speed=9*coopKnock.t/.28+2;move(cam,coopKnock.x*speed*k,coopKnock.z*speed*k,.32);coopKnock.t-=dt;if(coopKnock.t<=0)coopKnock=null}
   return orig.apply(this,arguments);
 });
 coopWrap('bootImpact',orig=>function(){
   const hitSnakes=orig.apply(this,arguments);
   if(!coopOn())return hitSnakes;
   return coopKickFriends()||hitSnakes;
 });
 coopWrap('coopHandle',orig=>function(msg,from){
   if(msg.t==='kick'){
     if(coop.role==='host'&&msg.to!==coop.slot){if(msg.by===from)coopSendTo(msg.to,msg);return}
     if(coop.role==='host'&&msg.by!==from)return;
     coopGetKicked(msg);return;
   }
   return orig.apply(this,arguments);
 });
}
