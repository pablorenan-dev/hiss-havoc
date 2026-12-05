'use strict';
// Co-op etapa 2: mundo compartilhado. Caixa surpresa única pra todos, granadas, projéteis e chamas dos amigos
// visíveis (como "fantasmas" que não dão dano, porque o dano já vem pelo acerto do dono), onda de choque da Naja
// e rastro radioativo chegando nos clientes, e avisos de Pack-a-Punch e bebidas.

// ---------- Caixa surpresa ----------
let coopLastBox=null,coopLastBoxPhase='';
function coopBoxSync(){
 const b=boxDraw;
 if(b&&b!==coopLastBox&&b.phase==='spin'&&b.owner===undefined){
   // Giro começado aqui (o buy() já cobrou): avisa os outros.
   b.owner=coop.slot;
   const msg={t:'box',a:'roll',sel:b.selected,jk:b.joker?1:0,by:coop.slot,paid:b.paid};
   if(coop.role==='host')coopBroadcast(msg);else coopSend(msg);
 }
 if(coopLastBox&&coopLastBoxPhase==='ready'&&coopLastBox.owner===coop.slot&&b&&b!==coopLastBox&&b.phase==='close'&&!b.lost){
   const msg={t:'box',a:'take',by:coop.slot};
   if(coop.role==='host')coopBroadcast(msg);else coopSend(msg);
 }
 coopLastBox=b;coopLastBoxPhase=b?b.phase:'';
}
function coopBoxMessage(m,from){
 const host=coop.role==='host',who=coopFind(m.by)?.name||'Alguém';
 if(m.a==='roll'){
   if(host&&boxDraw&&boxDraw.phase!=='close'){coopSendTo(from,{t:'box',a:'no',paid:m.paid,cur:boxDraw.owner!==undefined?{sel:boxDraw.selected,jk:boxDraw.joker?1:0,by:boxDraw.owner,phase:boxDraw.phase,tt:boxDraw.t}:null});return}
   boxDraw={phase:'spin',t:0,selected:m.sel,shown:boxPool[Math.floor(Math.random()*boxPool.length)],nextFlip:0,joker:!!m.jk,paid:0,owner:m.by};
   coopLastBox=boxDraw;coopLastBoxPhase='spin';
   if(host)coopBroadcast(m,from);
   if(Math.hypot(cam.x-chestSite.x,cam.z-chestSite.z)<14)tell(who+' girou a caixa',1.4);
 }else if(m.a==='no'){
   points+=m.paid||0;hud();
   boxDraw=m.cur?{phase:m.cur.phase,t:m.cur.tt,selected:m.cur.sel,shown:m.cur.sel,nextFlip:0,joker:!!m.cur.jk,paid:0,owner:m.cur.by}:null;coopLastBox=boxDraw;coopLastBoxPhase=boxDraw?boxDraw.phase:'';tell('A caixa já estava girando pra outro jogador · pontos devolvidos',2.2);
 }else if(m.a==='take'){
   if(host)coopBroadcast(m,from);
   if(boxDraw&&boxDraw.phase==='ready'&&boxDraw.owner===m.by){boxDraw={phase:'close',t:0,selected:boxDraw.selected,lift:boxDraw.lift};coopLastBox=boxDraw;coopLastBoxPhase='close'}
 }else if(m.a==='move'){
   moveChest(m.i);
 }
}

// ---------- Fantasmas: granadas, projéteis, chamas e campos elétricos dos outros ----------
const COOP_GHOST_LISTS=['bombs','projectiles','flames','electricFields'];
const coopGhosts={bombs:[],projectiles:[],flames:[],electricFields:[]};
let coopGhosting=false,coopNoMobDamage=false,coopMine=new WeakSet(),coopVisT=0;
function coopGetList(k){return k==='bombs'?bombs:k==='projectiles'?projectiles:k==='flames'?flames:electricFields}
function coopSetList(k,v){if(k==='bombs')bombs=v;else if(k==='projectiles')projectiles=v;else if(k==='flames')flames=v;else electricFields=v}
// Cópia só com números, textos e listas de números (sem referência a cobra ou ao jogador).
function coopPlain(o,depth=0){
 const out={};
 for(const k in o){
   const v=o[k],t=typeof v;
   if(t==='number'){if(Number.isFinite(v))out[k]=coopR(v)}
   else if(t==='string'||t==='boolean')out[k]=v;
   else if(Array.isArray(v)){if(v.length<=24&&v.every(n=>typeof n==='number'))out[k]=v.map(n=>coopR(n));else if(v.length<=24&&v.every(a=>Array.isArray(a)&&a.every(n=>typeof n==='number')))out[k]=v.map(a=>a.map(n=>coopR(n)))}
   else if(v&&t==='object'&&depth<1&&v.nid===undefined&&Object.getPrototypeOf(v)===Object.prototype)out[k]=coopPlain(v,depth+1);
 }
 return out;
}
function coopSendVisuals(){
 const pack={};let any=false;
 for(const k of COOP_GHOST_LISTS){
   const fresh=[];
   for(const item of coopGetList(k))if(!coopMine.has(item)){coopMine.add(item);if(k!=='electricFields')fresh.push(coopPlain(item))}
   if(fresh.length){pack[k]=fresh;any=true}
 }
 if(!any)return;
 const msg={t:'vis',by:coop.slot,b:pack};
 if(coop.role==='host')coopBroadcast(msg);else coopSend(msg);
}
function coopAddGhosts(m,from){
 if(coop.role==='host')coopBroadcast(m,from);
 for(const k of COOP_GHOST_LISTS)for(const o of m.b?.[k]||[]){o.coopGhost=true;if(k==='projectiles'&&o.kind==='saw')o.hits=new Map();coopGhosts[k].push(o)}
}
// Roda as listas fantasmas no lugar das reais, com dano desligado (o dano vem do acerto do dono).
function coopGhostPass(dt){
 if(!COOP_GHOST_LISTS.some(k=>coopGhosts[k].length))return;
 const real={};for(const k of COOP_GHOST_LISTS){real[k]=coopGetList(k);coopSetList(k,coopGhosts[k])}
 const fxBefore=new Set(fx);coopGhosting=true;let broken=false;
 try{coopBase.updateProjectiles(dt);coopBase.updateFlames(dt);coopBase.updateElectricFields(dt);coopBase.updateGrenades(dt)}
 catch(err){broken=true;console.warn('coop ghost',err)}
 finally{
   coopGhosting=false;
   for(const k of COOP_GHOST_LISTS){coopGhosts[k]=broken?[]:coopGetList(k);coopSetList(k,real[k])}
   for(const k of COOP_GHOST_LISTS)for(const item of coopGhosts[k])coopMine.add(item);
   for(const f of fx)if(!fxBefore.has(f))coopSeen.add(f);
 }
}
function coopWithGhosts(fn){
 if(!COOP_GHOST_LISTS.some(k=>coopGhosts[k].length))return fn();
 const real={};for(const k of COOP_GHOST_LISTS){real[k]=coopGetList(k);coopSetList(k,real[k].concat(coopGhosts[k]))}
 try{return fn()}finally{for(const k of COOP_GHOST_LISTS)coopSetList(k,real[k])}
}

// ---------- Avisos de compra ----------
let coopLastPacked=false,coopLastPerks='';
function coopShopNews(){
 const perkKey=[...perks].sort().join(',');
 if(packed&&!coopLastPacked)coopNews(coopMe()?.name+' melhorou a '+guns[weapon].name+' no Pack-a-Punch');
 if(perkKey!==coopLastPerks&&perkKey.length>coopLastPerks.length){const id=[...perks].find(p=>!coopLastPerks.split(',').includes(String(p)));if(id!==undefined&&offers[id])coopNews(coopMe()?.name+' bebeu '+offers[id].name)}
 coopLastPacked=packed;coopLastPerks=perkKey;
}
function coopNews(text){const msg={t:'news',text};if(coop.role==='host')coopBroadcast(msg);else coopSend(msg)}

const coopBase={};
function installCoopWorld(){
 for(const n of ['updateProjectiles','updateFlames','updateElectricFields','updateGrenades'])coopBase[n]=window[n];
 // Mensagens novas
 coopWrap('coopHandle',orig=>function(msg,from){
   if(msg.t==='box'){coopBoxMessage(msg,from);return}
   if(msg.t==='vis'){coopAddGhosts(msg,from);return}
   if(msg.t==='news'){if(coop.role==='host')coopBroadcast(msg,from);if(announcement<=.3)tell(msg.text,1.8);return}
   return orig.apply(this,arguments);
 });
 coopWrap('coopTick',orig=>function(dt){
   const r=orig.apply(this,arguments);
   if(!coop)return r;
   coopBoxSync();coopShopNews();
   coopVisT-=dt;if(coopVisT<=0){coopVisT=1/20;coopSendVisuals()}
   coopGhostPass(dt);
   return r;
 });
 // Dano e ferimentos desligados durante a passada dos fantasmas.
 coopWrap('damage',orig=>function(){if(coopGhosting||coopNoMobDamage)return false;return orig.apply(this,arguments)});
 coopWrap('wound',orig=>function(){if(coopGhosting)return;return orig.apply(this,arguments)});
 coopWrap('render',orig=>function(){return coopOn()?coopWithGhosts(()=>orig.apply(this,arguments)):orig.apply(this,arguments)});
 // A arma da caixa é de quem girou.
 coopWrap('takeBoxWeapon',orig=>function(){
   if(coopOn()&&boxDraw&&boxDraw.owner!==undefined&&boxDraw.owner!==coop.slot){tell('Essa arma é de '+(coopFind(boxDraw.owner)?.name||'outro jogador'),1.4);return}
   return orig.apply(this,arguments);
 });
 // Cobra dourada: o host sorteia o lugar novo e manda pra todos.
 coopWrap('moveChest',orig=>function(index){
   if(coopIsClient()&&index===undefined)return;
   const r=orig.apply(this,arguments);
   if(coopIsHost()&&index===undefined)coopBroadcast({t:'box',a:'move',i:boxSiteIndex});
   return r;
 });
 // Fusão da radioativa no cliente: machuca o jogador local, mas o dano nas cobras é do host.
 coopWrap('meltdownBlast',orig=>function(){
   if(!coopIsClient())return orig.apply(this,arguments);
   coopNoMobDamage=true;
   try{return orig.apply(this,arguments)}finally{coopNoMobDamage=false}
 });
 // Onda de choque da Naja e rastro radioativo: o host manda os novos e cada um calcula o próprio dano.
 coopWrap('coopHostSnapshot',orig=>function(){
   const s=orig.apply(this,arguments);
   s.bw=coopFresh(bossWaves).map(w=>coopPlain(w));
   s.sl=coopFresh(sludge).map(p=>coopPlain(p));
   return s;
 });
 coopWrap('coopApplySnapshot',orig=>function(s){
   const r=orig.apply(this,arguments);
   for(const w of s.bw||[])bossWaves.push({...w,hit:false});
   for(const p of s.sl||[]){sludge.push(p);if(sludge.length>140)sludge.shift()}
   return r;
 });
 coopWrap('reset',orig=>function(){const r=orig.apply(this,arguments);for(const k of COOP_GHOST_LISTS)coopGhosts[k]=[];coopLastBox=null;coopLastPacked=packed;coopLastPerks=[...perks].sort().join(',');return r});
}
