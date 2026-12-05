'use strict';
// Co-op: o host simula as cobras, as ondas e os power-ups; os clientes mandam o que fazem e recebem o estado.
// Tudo se liga embrulhando funções globais, então o singleplayer continua igual quando não há sala.
// Cada navegador mantém a própria vida, armas, munição, perks e pontos. O host só manda os pontos dos abates.
const coopOn=()=>!!(coop&&coop.started);
const coopIsHost=()=>coopOn()&&coop.role==='host';
const coopIsClient=()=>coopOn()&&coop.role==='client';
const COOP_SNAP=1/15,COOP_SEND=1/20,COOP_SMOOTH=['x','z','y','heading'];
let coopDead=false,coopDeathAt=null,coopSnapT=0,coopSendT=0,coopNextId=1,coopShots=0,coopSpectate=-1;
let coopKilled=new Map(),coopSeen=new WeakSet(),coopOpenSent=new Set(),coopLastHit=0,coopSpawnHost=null;
const coopR=(v,k=1000)=>Math.round(v*k)/k;
function coopWrap(name,fn){const orig=window[name];if(typeof orig!=='function')throw new Error('coop: falta '+name);window[name]=fn(orig);return orig}

// ---------- Início, quedas e fim ----------
function coopStartMatch(){
 if(coop?.role!=='host')return;
 coop.started=true;coop.reserved={};coopBroadcast({t:'start',players:coopRoster(),c:clock,cfg:coop.cfg});
 coopBeginLocal();start();coopPlaceSpawn();
}
function coopBeginLocal(){
 coopDead=false;coopDeathAt=null;coopSpectate=-1;coopHeard=performance.now();coopKilled.clear();coopOpenSent.clear();coopSeen=new WeakSet();
 for(const p of coop.players){Object.assign(p,{dead:false,inv:0,seen:clock,heard:performance.now()});p.hp=p.maxHp=100}
 document.body.classList.add('coop');document.body.classList.remove('coop-dead');
 coopHideLobby();coopHudBuild();
}
// Cada jogador nasce um pouco ao lado do outro na praça.
function coopPlaceSpawn(){const i=coop.players.findIndex(p=>p.slot===coop.slot);cam.x=(i-(coop.players.length-1)/2)*1.7}
// Em co-op ninguém leva a partida junto quando cai: espera a próxima onda assistindo um amigo.
function coopFall(){
 if(coopDead)return;
 coopDead=true;hp=0;coopDeathAt={x:cam.x,z:cam.z,y:cam.y,jump:jumpHeight};
 held=touchFire=aimed=false;keys={};stopReloadSound();reloading=0;pumpLoad=null;
 document.body.classList.add('coop-dead');updateLifeHud();
 tell('TU MORREU · volta na próxima onda',4);sound(70,.9,'sawtooth');
 if(coop.role==='client')coopSend({t:'dead'});else coopCheckWipe();
 coopSpectate=coopNextAlive(-1);
}
function coopRespawn(){
 if(!coopDead)return;
 coopDead=false;document.body.classList.remove('coop-dead');
 const mate=coopFind(coopSpectate);
 if(mate&&!mate.dead){cam.x=mate.x+.8;cam.z=mate.z+.8;jumpHeight=mate.jump}else if(coopDeathAt){cam.x=coopDeathAt.x;cam.z=coopDeathAt.z;jumpHeight=coopDeathAt.jump}
 coopSpectate=-1;hp=maxHP;inv=2.5;regenDelay=0;updateLifeHud();hud();
 tell('DE VOLTA NA LUTA',2);sound(520,.25,'triangle');
}
function coopAliveSlots(){const list=[];if(coopIsHost()&&!coopDead)list.push(0);for(const p of coop.players)if(p.slot!==coop.slot&&!p.dead)list.push(p.slot);return list}
function coopCheckWipe(){
 if(!coopIsHost()||mode==='over')return;
 if(!(coopDead||coopDowned)||coop.players.some(p=>p.slot!==0&&!p.dead&&!p.downed))return;
 coopBroadcast({t:'over',r:round});coopGameOver();
}
let coopEnding=false;
function coopGameOver(){
 coopDead=false;document.body.classList.remove('coop-dead');hp=0;
 coopEnding=true;try{setMode('over')}finally{coopEnding=false}
 tell('Fim de jogo · Onda '+round,999);
}
function coopNextAlive(from){
 const mates=coop.players.filter(p=>p.slot!==coop.slot&&!p.dead).map(p=>p.slot);
 if(!mates.length)return -1;
 const i=mates.indexOf(from);return mates[(i+1)%mates.length];
}

// ---------- Mensagens ----------
function coopHandle(msg,from){
 const host=coop.role==='host';
 if(host){const p=coopFind(from);if(p)p.heard=performance.now()}else coopHeard=performance.now();
 switch(msg.t){
   case 'lobby':case 'left':if(!host){coopSetRoster(msg.players);coopLobbyChanged();if(msg.t==='left'&&coop.started)tell('Um jogador saiu',2)}break;
   case 'start':if(!host){coop.started=true;coopSetRoster(msg.players);clock=msg.c;coopBeginLocal();coopRestarting=true;try{start()}finally{coopRestarting=false}coopPlaceSpawn();$('dsAgain').textContent='▶ JOGAR NOVAMENTE'}break;
   case 'p':if(host)coopReadPlayer(coopFind(from),msg);break;
   case 's':if(!host)coopApplySnapshot(msg);break;
   case 'hit':if(host)coopRemoteHit(msg,from);break;
   case 'need':if(host&&Array.isArray(msg.ids))for(const e of mobs)if(msg.ids.includes(e.nid))e.coopSent=null;break;
   case 'fx':if(host)coopRemoteStatus(msg);break;
   case 'rage':if(host){const e=mobs.find(x=>x.nid===msg.id);if(e&&e.type===redId&&!e.rage)enrage(e)}break;
   case 'open':if(host)coopRemoteOpen(msg);break;
   case 'grab':if(host){const d=drops.find(x=>x.nid===msg.id&&x.time>0);if(d){d.coopWho=from;collectDrop(d)}}break;
   case 'dead':if(host){const p=coopFind(from);if(p){p.dead=true;tell(p.name+' caiu!',2.2)}coopCheckWipe()}break;
   case 'pts':if(!host){points+=msg.n;kills+=msg.k||0;hud()}break;
   case 'w':if(!host&&mode!=='intro')wound(msg.m,msg.a);break;
   case 'drop':if(!host)coopClientDrop(msg);break;
   case 'corpse':if(!host)coopClientCorpse(msg);break;
   case 'wave':if(!host){grenades=Math.min(grenadeLimit(),grenades+1);if(!coopDead)hp=Math.min(maxHP,hp+15);tell(msg.text,2.7);hud()}break;
   case 'round':if(!host){round=msg.r;beginRound();coopRespawn()}break;
   case 'over':if(!host){round=msg.r;coopGameOver()}break;
   case 'tell':if(!host)tell(msg.text,msg.d||2);break;
   case 'resume':if(!host)coopResume(msg);break;
   case 'bye':if(host){const c=coop.conns.get(from);coopDropSlot(from);try{c?.close()}catch{}}else coopHostGone();break;
 }
}

// ---------- Jogadores ----------
function coopReadPlayer(p,m){
 if(!p)return;
 const first=!p.seen;p.seen=clock;
 p.tx=m.x;p.tz=m.z;p.ty=m.y;p.tjump=m.j;p.tyaw=m.yw;p.tpitch=m.pt;
 if(first||Math.hypot(p.x-m.x,p.z-m.z)>6){p.x=m.x;p.z=m.z;p.y=m.y;p.jump=m.j;p.yaw=m.yw;p.pitch=m.pt}
 if(m.sh>p.shots)p.flash=.09;p.shots=m.sh;
 p.weapon=m.w;p.packed=!!m.pk;p.crouch=!!m.cr;p.hp=m.hp;p.maxHp=m.mh;p.aim=!!m.am;
 if(coop.role==='client')p.dead=!!m.dd;
 p.downed=!!m.dn;p.bleed=m.bl||0;p.kills=m.ki||0;p.points=m.po||0;p.downs=m.dw||0;p.revives=m.rv||0;
}
function coopMyState(){
 const at=coopDead&&coopDeathAt?coopDeathAt:{x:cam.x,z:cam.z,y:cam.y,jump:jumpHeight};
 return {x:coopR(at.x,100),z:coopR(at.z,100),y:coopR(at.y,100),j:coopR(at.jump,100),yw:coopR(cam.yaw),pt:coopR(cam.pitch),w:weapon,pk:packed?1:0,cr:crouching()?1:0,dd:coopDead?1:0,hp:Math.ceil(hp),mh:maxHP,sh:coopShots,am:aimed?1:0,dn:coopDowned?1:0,bl:coopR(coopBleed,10),ki:kills,po:Math.round(points),dw:coopDowns,rv:coopRevives};
}
function coopSmoothPlayers(dt){
 const k=1-Math.exp(-dt*14);
 for(const p of coop.players){
   if(p.slot===coop.slot)continue;
   const ox=p.x,oz=p.z;
   p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;p.y+=((p.ty??p.y)-p.y)*k;p.jump+=(p.tjump-p.jump)*k;
   p.yaw+=Math.atan2(Math.sin(p.tyaw-p.yaw),Math.cos(p.tyaw-p.yaw))*k;p.pitch+=(p.tpitch-p.pitch)*k;
   const moved=Math.hypot(p.x-ox,p.z-oz)/Math.max(dt,1e-4);
   if(moved>.5){const m=Math.hypot(p.x-ox,p.z-oz)||1,b=Math.min(1,dt*10);p.dirX=mix(p.dirX||0,(p.x-ox)/m,b);p.dirZ=mix(p.dirZ||0,(p.z-oz)/m,b)}
   p.speed=mix(p.speed||0,moved,Math.min(1,dt*8));p.walk+=dt*Math.min(p.speed,7)*1.7;
   p.flash=Math.max(0,p.flash-dt);p.inv=Math.max(0,p.inv-dt);
 }
}

// ---------- Host: cobras atrás de todos os jogadores ----------
// A IA das cobras só conhece a câmera local. Pra mirar num amigo, o host troca a câmera pela posição dele
// durante a vez daquela cobra, e o "wound" vira uma mensagem pro amigo.
function coopTargetFor(e){
 let best=null,bestD=Infinity,cur=null;
 if(!coopDead&&!coopDowned){bestD=Math.hypot(cam.x-e.x,cam.z-e.z);best='me'}
 for(const p of coop.players){
   if(p.slot===0||p.dead||p.downed||!p.seen)continue;
   const d=Math.hypot(p.x-e.x,p.z-e.z);
   if(e.coopTarget===p.slot)cur={p,d};
   if(d<bestD){bestD=d;best=p}
 }
 if(e.coopTarget==='me'&&!coopDead&&!coopDowned&&best!=='me'&&Math.hypot(cam.x-e.x,cam.z-e.z)<bestD*1.25)best='me';
 else if(cur&&best!==cur.p&&cur.d<bestD*1.25)best=cur.p;
 e.coopTarget=best==='me'?'me':best?best.slot:null;
 return best;
}
function coopAsPlayer(p,fn){
 const saved={x:cam.x,y:cam.y,z:cam.z,yaw:cam.yaw,pitch:cam.pitch},j=jumpHeight,i=inv,w=window.wound,a=antiCreeperCharges,h=hp;
 cam.x=p.x;cam.y=p.y;cam.z=p.z;cam.yaw=p.yaw;cam.pitch=p.pitch;jumpHeight=p.jump;inv=p.inv;antiCreeperCharges=0;
 window.wound=(message,amount=32)=>{if(p.inv>0||p.dead||p.downed)return;p.inv=.75;coopSendTo(p.slot,{t:'w',m:message,a:amount})};
 try{return fn()}finally{cam.x=saved.x;cam.y=saved.y;cam.z=saved.z;cam.yaw=saved.yaw;cam.pitch=saved.pitch;jumpHeight=j;inv=i;window.wound=w;antiCreeperCharges=a;hp=h}
}
function coopRemoteHit(m,from){
 const e=mobs.find(x=>x.nid===m.id);if(!e)return;
 const pts=points,k=kills,ks=killStyle;killStyle=m.ks??null;
 let dead=false;
 // Blindagem da Creeper depende de onde o tiro saiu: usa a posição de quem atirou, não a câmera do host.
 const shooter=coopFind(from),origin=m.o?{x:m.o[0],z:m.o[1]}:shooter?{x:shooter.x,z:shooter.z}:cam;
 try{dead=coopBaseDamage(e,m.q,!!m.i,!!m.s,origin,m.imp||null)===true}finally{killStyle=ks}
 const gain=points-pts;points=pts;kills=k;
 if(gain||dead)coopSendTo(from,{t:'pts',n:gain,k:dead?1:0});
}
function coopRemoteStatus(m){
 const e=mobs.find(x=>x.nid===m.id);if(!e)return;
 for(const [k,v] of Object.entries(m.v||{}))if(['burn','burnDps','burnBlue','slow','mark','lit','shove','pushX','pushZ'].includes(k)){
   if(k==='pushX'||k==='pushZ'||k==='burnBlue'||k==='burnDps')e[k]=v;else e[k]=Math.max(e[k]||0,v);
 }
}
function coopRemoteOpen(m){
 for(const i of m.doors||[])if(doors[i]&&doors[i].open<1)doors[i].opening=true;
 for(const [i,what,v] of m.dist||[]){const d=districts[i];if(!d)continue;if(what==='gate')d.opening=true;else if(what==='trap'){d.trap=Math.max(d.trap,v);d.nextShock=0}else if(what==='turret'){d.turret=Math.max(d.turret,v);d.nextShot=0}}
}

// ---------- Host: retrato do mundo ----------
function coopPackMob(e){
 if(!e.nid)e.nid=coopNextId++;
 const now={},sent=e.coopSent||(e.coopSent={}),delta={};let any=false;
 for(const k in e){
   if(k==='coopSent'||k==='coopTarget'||k==='wounds')continue;
   const v=e[k],t=typeof v;let out;
   if(t==='number'){if(!Number.isFinite(v))continue;out=coopR(v)}
   else if(t==='boolean'||t==='string')out=v;
   else if(Array.isArray(v)&&v.length<=32&&v.every(n=>typeof n==='number'&&Number.isFinite(n)))out=v.map(n=>coopR(n));
   else continue;
   now[k]=out;
   const was=sent[k];
   if(Array.isArray(out)?!Array.isArray(was)||was.length!==out.length||out.some((n,i)=>n!==was[i]):was!==out){delta[k]=out;any=true}
 }
 for(const k in sent)if(!(k in now)){delta[k]=null;any=true}
 e.coopSent=now;
 return any?[e.nid,delta]:[e.nid];
}
function coopFresh(list){const out=[];for(const item of list)if(!coopSeen.has(item)){coopSeen.add(item);out.push(item)}return out}
function coopHostSnapshot(){
 const players=[[0,...Object.values(coopMyState())]];
 for(const p of coop.players)if(p.slot!==0)players.push([p.slot,coopR(p.tx??p.x,100),coopR(p.tz??p.z,100),coopR(p.ty??p.y,100),coopR(p.tjump??p.jump,100),coopR(p.tyaw??p.yaw),coopR(p.tpitch??p.pitch),p.weapon,p.packed?1:0,p.crouch?1:0,p.dead?1:0,p.hp,p.maxHp,p.shots,p.aim?1:0,p.downed?1:0,p.bleed||0,p.kills||0,p.points||0,p.downs||0,p.revives||0]);
 for(const d of drops)if(!d.nid)d.nid=coopNextId++;
 const venomNew=coopFresh(venom).map(s=>{if(!s.nid)s.nid=coopNextId++;return {id:s.nid,src:s.src.map(n=>coopR(n,100)),x:coopR(s.x,100),z:coopR(s.z,100),t:coopR(s.t),duration:coopR(s.duration),arc:s.arc,size:s.size,radius:s.radius,color:s.color,ring:s.ring,rad:s.rad}});
 const emberNew=coopFresh(embers).map(e=>{const o={};for(const k in e)if(typeof e[k]==='number')o[k]=coopR(e[k],100);return o});
 const fxNew=coopFresh(fx).map(f=>{const o={};for(const k in f){const v=f[k];if(typeof v==='number')o[k]=coopR(v,100);else if(typeof v==='string'||typeof v==='boolean')o[k]=v}return o});
 return {t:'s',c:coopR(clock),r:round,fz:coopR(freezeTime,10),
   m:mobs.map(coopPackMob),p:players,
   d:drops.filter(d=>d.time>0).map(d=>[d.nid,coopR(d.x,100),coopR(d.z,100),d.kind,coopR(d.time,10)]),
   o:doors.map(d=>d.opening||d.open>=1?1:0).join(''),
   ds:districts.map(d=>[d.opening||d.open>=1?1:0,coopR(d.trap||0,10),coopR(d.turret||0,10),coopR(d.heading||0,100)]),
   v:venomNew,e:emberNew,f:fxNew};
}

// ---------- Cliente: aplica o retrato ----------
function coopApplySnapshot(s){
 if(Math.abs(clock-s.c)>.5)clock=s.c;else clock+=(s.c-clock)*.1;
 if(s.r!==round){round=s.r;hud()}
 freezeTime=s.fz;
 const byId=new Map(mobs.map(e=>[e.nid,e])),next=[],now=performance.now();
 for(const [id,at] of coopKilled)if(now-at>1500)coopKilled.delete(id);
 const need=[];
 for(const [id,delta] of s.m){
   if(coopKilled.has(id))continue;
   let e=byId.get(id),fresh=false;
   // Cobra que eu não tenho e que veio só com o que mudou (achei que tinha matado e o host discordou,
   // ou perdi o começo dela): sem o tipo ela travaria o desenho. Pede o estado inteiro dela pro host.
   if(!e&&(!delta||delta.type===undefined)){need.push(id);continue}
   if(!e){e={nid:id,coopHost:{}};fresh=true}
   // Cobra que eu estou executando (glory kill) ou arremessando: a animação local manda, o host só confirma.
   const mine=!fresh&&(glory&&glory.e===e||e.flight);
   if(delta)for(const k in delta){
     if(mine){if(delta[k]!==null)e.coopHost[k]=delta[k];continue}
     const v=delta[k];
     if(v===null){delete e[k];delete e.coopHost[k];continue}
     e.coopHost[k]=v;
     if(!fresh&&COOP_SMOOTH.includes(k))e['coopN'+k]=v;
     else if(k==='hp'&&!fresh&&now-coopLastHit<400)e.hp=Math.min(e.hp,v);
     else e[k]=v;
   }
   if(fresh)for(const k of COOP_SMOOTH)e['coopN'+k]=e[k];
   next.push(e);
 }
 mobs=next;
 if(need.length)coopSend({t:'need',ids:need.slice(0,40)});
 // Power-ups
 const oldDrops=new Map(drops.map(d=>[d.nid,d]));
 drops=s.d.map(([id,x,z,kind,time])=>{const d=oldDrops.get(id)||{nid:id,x,z,kind,time};d.x=x;d.z=z;d.kind=kind;if(!d.grabbed)d.time=time;return d}).filter(d=>d.time>0);
 // Portas e pátios
 for(let i=0;i<doors.length;i++)if(s.o[i]==='1'&&!doors[i].opening&&doors[i].open<1)doors[i].opening=true;
 s.ds.forEach(([open,trap,turret,heading],i)=>{const d=districts[i];if(!d)return;if(open&&!d.opening&&d.open<1)d.opening=true;d.trap=trap;d.turret=turret;d.heading=heading;d.coopTrap=trap;d.coopTurret=turret});
 // Jogadores
 for(const row of s.p){
   const [slot,x,z,y,j,yw,pt,w,pk,cr,dd,hpv,mh,sh,am,dn,bl,ki,po,dw,rv]=row;
   const p=coopFind(slot);if(!p||slot===coop.slot)continue;
   coopReadPlayer(p,{x,z,y,j,yw,pt,w,pk,cr,dd,hp:hpv,mh,sh,am,dn,bl,ki,po,dw,rv});
 }
 // Cuspes, brasas e efeitos novos
 for(const v of s.v)venom.push({...v,from:null});
 for(const e of s.e)embers.push(e);
 for(const f of s.f)fx.push(f);
}
function coopClientCorpse(m){
 if(coopKilled.has(m.id))return;
 const e=mobs.find(x=>x.nid===m.id);if(!e)return;
 coopKilled.set(m.id,performance.now());mobs.splice(mobs.indexOf(e),1);
 const ks=killStyle;killStyle=m.ks??null;
 try{coopBaseAddCorpse(e,m.imp||null)}finally{killStyle=ks}
}
function coopClientDrop(m){
 const shown={kind:m.kind,x:m.x,z:m.z,time:1};
 coopApplyingDrop=true;try{coopBaseCollect(shown)}finally{coopApplyingDrop=false}
 if(m.who!==undefined&&m.who!==coop.slot){const p=coopFind(m.who);if(p)tell(p.name+' pegou: '+dropKinds[m.kind].label.replace(/^\S+\s/,''),1.8)}
}
// O cliente avisa o host de status que ele mesmo pôs nas cobras (fogo, lentidão, marca, empurrão).
function coopSendStatus(){
 for(const e of mobs){
   const h=e.coopHost||{},v={};let any=false;
   for(const k of ['burn','slow','mark','lit','shove'])if((e[k]||0)>(h[k]||0)+.05){v[k]=coopR(e[k]);h[k]=v[k];any=true}
   if(!any)continue;
   if(v.burn){v.burnDps=e.burnDps;v.burnBlue=e.burnBlue}
   if(v.shove){v.pushX=e.pushX;v.pushZ=e.pushZ}
   coopSend({t:'fx',id:e.nid,v});
 }
}
function coopSendOpenings(){
 const ds=[],dd=[];
 doors.forEach((d,i)=>{const key='d'+i;if(d.opening&&!coopOpenSent.has(key)){coopOpenSent.add(key);dd.push(i)}});
 districts.forEach((d,i)=>{
   if(d.opening&&!coopOpenSent.has('g'+i)){coopOpenSent.add('g'+i);ds.push([i,'gate',1])}
   if((d.trap||0)>(d.coopTrap||0)+1){ds.push([i,'trap',d.trap]);d.coopTrap=d.trap}
   if((d.turret||0)>(d.coopTurret||0)+1){ds.push([i,'turret',d.turret]);d.coopTurret=d.turret}
 });
 if(dd.length||ds.length)coopSend({t:'open',doors:dd,dist:ds});
}

// Quem some por 10 s (aba fechada, internet caiu) sai da partida, mesmo que a conexão ainda não tenha fechado.
let coopHeard=0,coopLastSave=0;
function coopWatchdog(){
 const now=performance.now();
 if(coop.role==='host'){for(const p of [...coop.players])if(p.slot!==0&&p.heard&&now-p.heard>10000){const c=coop.conns.get(p.slot);coopDropSlot(p.slot);try{c?.close()}catch{}}}
 else if(coopHeard&&now-coopHeard>10000&&!coop.rejoining){coopHeard=now;coopConnectionLost()}
}
addEventListener('pagehide',()=>{if(!coop)return;if(coop.role==='host')coopBroadcast({t:'bye'});else coopSend({t:'bye'})});
// ---------- Laço por quadro ----------
function coopTick(dt){
 coopSmoothPlayers(dt);
 coopWatchdog();
 if(!coop)return;
 if(coopIsHost()){
   if(mode==='over')return;
   coopSnapT-=dt;if(coopSnapT<=0){coopSnapT=COOP_SNAP;if(coop.conns.size)coopBroadcast(coopHostSnapshot())}
 }else{
   coopSendT-=dt;if(coopSendT<=0){coopSendT=COOP_SEND;coopSend({t:'p',...coopMyState()})}
   if((coopLastSave-=dt)<=0){coopLastSave=4;try{localStorage.setItem('hissCoopLast',JSON.stringify({code:coop.code,at:Date.now()}))}catch{}}
   coopSendStatus();coopSendOpenings();
 }
 if(coopDead){
   let mate=coopFind(coopSpectate);
   if(!mate||mate.dead){coopSpectate=coopNextAlive(coopSpectate);mate=coopFind(coopSpectate)}
   if(mate){cam.x=mate.x-Math.sin(mate.yaw)*.2;cam.z=mate.z-Math.cos(mate.yaw)*.2;cam.y=mate.y;cam.yaw=mate.yaw;cam.pitch=mate.pitch}
 }
 coopHudUpdate();
}
let coopApplyingDrop=false,coopBaseDamage,coopBaseAddCorpse,coopBaseCollect;
function installCoop(){
 coopBaseDamage=window.damage;coopBaseAddCorpse=window.addCorpse;coopBaseCollect=window.collectDrop;
 coopWrap('update',orig=>function(dt){
   if(!coopOn())return orig.call(this,dt);
   // A partida em grupo não para: na pausa o mundo continua, só o jogador local fica parado.
   const paused=mode==='paused';
   if(paused){mode='live';keys={};held=touchFire=false;stick={x:0,z:0}}
   if(coopDead){keys={};held=touchFire=aimed=false;stick={x:0,z:0}}
   if(coopIsClient()){spawnLeft=1;spawnDelay=Infinity;bossPending=0}
   const r0=round,i0=interlude;
   try{orig.call(this,dt);if(mode==='live')coopTick(dt)}
   finally{if(paused&&mode==='live')mode='paused'}
   if(coopIsHost()){
     if(!i0&&interlude>0)coopBroadcast({t:'wave',text:$('notice').textContent||'Onda concluída! +1 granada'});
     if(round!==r0){coopBroadcast({t:'round',r:round});coopRespawn();for(const p of coop.players)if(p.slot!==0)p.dead=false}
   }
 });
 coopWrap('chase',orig=>function(e,dt){
   if(coopIsClient())return coopFollow(e,dt);
   if(!coopIsHost())return orig.call(this,e,dt);
   const p=coopTargetFor(e);
   if(!p)return;
   if(p==='me')return orig.call(this,e,dt);
   return coopAsPlayer(p,()=>orig.call(this,e,dt));
 });
 coopWrap('spawn',orig=>function(){
   if(coopIsClient())return false;
   if(!coopIsHost())return orig.apply(this,arguments);
   const alive=coop.players.filter(p=>p.slot!==0&&!p.dead&&!p.downed&&p.seen);
   const pick=Math.floor(Math.random()*(alive.length+(coopDead||coopDowned?0:1)));
   if(pick>=alive.length)return orig.apply(this,arguments);
   const p=alive[pick],x=cam.x,z=cam.z;cam.x=p.x;cam.z=p.z;
   coopSpawnHost=coopDead?null:{x,z};
   try{return orig.apply(this,arguments)}finally{cam.x=x;cam.z=z;coopSpawnHost=null}
 });
 // Bueiro perto de qualquer jogador (vivo ou caído esperando reviver) não solta cobra.
 coopWrap('spawnWatchers',orig=>function(){
   const list=orig.apply(this,arguments);
   if(!coopIsHost())return list;
   if(coopSpawnHost)list.push(coopSpawnHost);
   for(const p of coop.players)if(p.slot!==0&&!p.dead&&p.seen)list.push(p);
   return list;
 });
 coopWrap('damage',orig=>function(e,qty,instant=false,sniper=false,origin=cam,impact=null){
   if(!coopIsClient())return orig.apply(this,arguments);
   if(!e||!e.nid)return false;
   if(spawnProgress(e)<1||e.mist>0&&!demoMode||e.glory===true)return false;
   if(demoMode)instant=true;
   coopLastHit=performance.now();
   coopSend({t:'hit',id:e.nid,q:coopR(qty),i:instant?1:0,s:sniper?1:0,o:origin?[coopR(origin.x,100),coopR(origin.z,100)]:null,imp:impact?impact.map(n=>coopR(n,100)):null,ks:killStyle||null});
   if(e.boss){if(bloodEnabled&&impact)emitBlood(e,impact);return false}
   if(bloodEnabled&&impact)emitBlood(e,impact);
   if(impact)markWound(e,impact);
   const resistance=armor(e,origin)&&!sniper?.35:1;
   e.hp-=instant?e.hp:qty*resistance*(e.mark>0?1.32:1)*(e.lit>0?1.35:1);
   if(e.hp<=0){
     coopKilled.set(e.nid,performance.now());mobs.splice(mobs.indexOf(e),1);coopBaseAddCorpse(e,impact);
     sound(180,.16,'triangle');sound(860,.24,'sine');return true;
   }
   return false;
 });
 coopWrap('addCorpse',orig=>function(e,impact){
   if(coopIsHost()&&e&&e.nid)coopBroadcast({t:'corpse',id:e.nid,ks:killStyle||null,imp:impact?impact.map(n=>coopR(n,100)):null});
   return orig.apply(this,arguments);
 });
 // Lança-chamas na cobra vermelha: no cliente avisa o host, que é quem manda na fúria.
 coopWrap('flameEnrage',orig=>function(e){
   if(coopGhosting)return;
   if(!coopIsClient()||!e||e.rage)return orig.apply(this,arguments);
   if(e.nid)coopSend({t:'rage',id:e.nid});
   return orig.apply(this,arguments);
 });
 coopWrap('collectDrop',orig=>function(drop){
   if(coopIsClient()&&!coopApplyingDrop){if(!drop.grabbed){drop.grabbed=true;drop.time=0;coopSend({t:'grab',id:drop.nid})}return}
   const r=orig.apply(this,arguments);
   if(coopIsHost())coopBroadcast({t:'drop',kind:drop.kind,x:drop.x,z:drop.z,who:drop.coopWho??0});
   return r;
 });
 coopWrap('nuke',orig=>function(drop){
   if(!coopIsClient())return orig.apply(this,arguments);
   fx.push({x:drop.x,y:floorHeight(drop.x,drop.z)+.1,z:drop.z,t:.9,life:.9,r:18,color:'ffb38a',ring:true});
   nukeFlash=.9;points+=400;sound(62,.9,'sawtooth');sound(94,.7,'triangle');return mobs.length;
 });
 coopWrap('wound',orig=>function(message,amount){
   if(!coopOn())return orig.apply(this,arguments);
   if(coopDead)return;
   const realSetMode=window.setMode;
   window.setMode=m=>{if(m==='over'&&!coopEnding){coopFall();return}return realSetMode(m)};
   try{return orig.apply(this,arguments)}finally{window.setMode=realSetMode;if(mode!=='over'){if(coopDead)tell('TU MORREU · volta na próxima onda',4);else if(typeof coopDowned!=='undefined'&&coopDowned)tell('DERRUBADO · um amigo pode te levantar',3)}}
 });
 // Quem caiu não anda, não atira e não compra.
 for(const name of ['movePlayer','fire','knife','boot','toss','dash','slide','jump','buy','reload','drawFirstPerson'])
   coopWrap(name,orig=>function(){if(coopOn()&&coopDead)return;return orig.apply(this,arguments)});
 // F4 (pular pra onda do chefe) só no host: no cliente apagava as cobras e mudava a onda só na tela dele.
 coopWrap('handleDevKey',orig=>function(event){if(coopIsClient()&&event&&event.code==='F4'){event.preventDefault();if(!event.repeat)tell('Só o host pula de onda',1.4);return true}return orig.apply(this,arguments)});
 coopWrap('applyRecoil',orig=>function(){coopShots++;return orig.apply(this,arguments)});
 // No cliente quem cuida das cobras é o host: sem chefe local, sem cobras perdidas, sem execução (por enquanto).
 coopWrap('summonBoss',orig=>function(){if(coopIsClient())return true;return orig.apply(this,arguments)});
 coopWrap('recoverStragglers',orig=>function(){if(coopIsClient())return;return orig.apply(this,arguments)});
 coopWrap('updateDistricts',orig=>function(dt){
   if(!coopIsClient())return orig.apply(this,arguments);
   const saved=districts.map(d=>[d.trap,d.turret]);for(const d of districts){d.trap=0;d.turret=0}
   try{return orig.apply(this,arguments)}finally{districts.forEach((d,i)=>{if(!d.trap)d.trap=saved[i][0];if(!d.turret)d.turret=saved[i][1]})}
 });
 coopWrap('drawMysteryBox',orig=>function(){const r=orig.apply(this,arguments);if(coopOn())coopDrawAvatars();return r});
 coopWrap('render',orig=>function(){const r=orig.apply(this,arguments);if(coopOn()){coopDrawWind();coopDrawNames()}return r});
 coopWrap('reset',orig=>function(){const r=orig.apply(this,arguments);if(coopOn()){coopDead=false;document.body.classList.remove('coop-dead')}return r});
 coopWrap('goreLights',orig=>function(active){const r=orig.apply(this,arguments);coopLights(active);return r});
 coopBackgroundTicker();
}
// Cliente: as cobras deslizam até a posição que o host mandou.
function coopFollow(e,dt){
 const k=1-Math.exp(-dt*12);
 for(const key of ['x','z','y']){
   const t=e['coopN'+key];if(t===undefined)continue;
   if(e[key]===undefined||Math.abs(t-e[key])>5)e[key]=t;else e[key]+=(t-e[key])*k;
 }
 if(e.coopNheading!==undefined){const h=e.heading??e.coopNheading;e.heading=h+Math.atan2(Math.sin(e.coopNheading-h),Math.cos(e.coopNheading-h))*k}
}
// Aba do host em segundo plano: o navegador para o requestAnimationFrame, então um worker mantém o mundo rodando.
function coopBackgroundTicker(){
 let last=performance.now();
 try{
   const src='setInterval(()=>postMessage(0),33)';
   const worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
   worker.onmessage=()=>{
     const now=performance.now(),dt=Math.min(.08,(now-last)/1000);last=now;
     if(document.hidden&&coopOn()&&mode!=='intro'&&mode!=='over')update(dt);
   };
 }catch{}
}
