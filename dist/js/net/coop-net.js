'use strict';
// Co-op: conexão direta entre navegadores (PeerJS/WebRTC), salas por código e troca de mensagens.
// O host cria a sala (o código vira o id dele no sinalizador público do PeerJS) e os amigos se conectam a ele.
// Só o host fala com todo mundo: os clientes mandam pra ele e ele repassa. O PeerJS só carrega quando o Co-op abre.
const COOP_MAX=4,COOP_PREFIX='hisshavoc-v1-',COOP_LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COOP_COLORS=['5ad1ff','ffb347','c48cff','7dff8a'];
let coop=null;
function coopLoadLib(){
 if(window.Peer)return Promise.resolve();
 return new Promise((ok,fail)=>{const s=document.createElement('script');s.src='vendor/peerjs.min.js';s.onload=()=>ok();s.onerror=()=>fail(new Error('Não deu pra carregar o PeerJS'));document.head.appendChild(s)});
}
// ?peerhost=localhost:9000 usa um sinalizador local (testes). Sem isso, usa o servidor público grátis do PeerJS.
function coopPeerOptions(){
 const q=new URLSearchParams(location.search),local=q.get('peerhost'),opts={debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]}};
 if(local){const [host,port]=local.split(':');Object.assign(opts,{host,port:+port||9000,path:'/',secure:false})}
 return opts;
}
function coopNewCode(){let c='';for(let i=0;i<5;i++)c+=COOP_LETTERS[Math.floor(Math.random()*COOP_LETTERS.length)];return c}
function coopCleanName(name){return String(name||'').replace(/[<>&"]/g,'').trim().slice(0,14)||'Sobrevivente'}
function coopPlayer(slot,name){return {slot,name:coopCleanName(name),color:COOP_COLORS[slot],x:0,y:1.83,z:-15,jump:0,yaw:0,pitch:0,weapon:0,packed:false,crouch:false,dead:false,hp:100,maxHp:100,shots:0,flash:0,walk:0,inv:0,seen:0,tx:0,tz:0,tyaw:0,tpitch:0,tjump:0}}
// Cria a sala. Resolve com o código quando o sinalizador aceita o id.
async function coopHost(name){
 await coopLoadLib();coopLeave();
 return new Promise((ok,fail)=>{
   let tries=0;
   const attempt=()=>{
     const code=coopNewCode(),peer=new Peer(COOP_PREFIX+code,coopPeerOptions());
     peer.on('open',()=>{coop={role:'host',code,peer,slot:0,conns:new Map(),players:[coopPlayer(0,name)],started:false};coopLobbyChanged();ok(code)});
     peer.on('error',err=>{
       if(err.type==='unavailable-id'&&++tries<5){peer.destroy();attempt();return}
       if(!coop||coop.peer!==peer){peer.destroy();fail(new Error(coopErrorText(err)));return}
       coopNetProblem(coopErrorText(err));
     });
     peer.on('connection',conn=>coopAccept(conn));
     peer.on('disconnected',()=>{if(coop&&coop.peer===peer&&!peer.destroyed)peer.reconnect()});
   };
   attempt();
 });
}
function coopAccept(conn){
 conn.on('open',()=>{
   if(!coop||coop.role!=='host'){conn.close();return}
   if(coop.started){conn.send({t:'refuse',why:'A partida já começou.'});setTimeout(()=>conn.close(),300);return}
   const used=new Set(coop.players.map(p=>p.slot));let slot=-1;
   for(let s=1;s<COOP_MAX;s++)if(!used.has(s)){slot=s;break}
   if(slot<0){conn.send({t:'refuse',why:'A sala está cheia (4 jogadores).'});setTimeout(()=>conn.close(),300);return}
   conn.slot=slot;coop.conns.set(slot,conn);
   coop.players.push(coopPlayer(slot,conn.metadata?.name));coop.players.sort((a,b)=>a.slot-b.slot);
   conn.send({t:'welcome',slot,code:coop.code,players:coopRoster()});
   coopBroadcast({t:'lobby',players:coopRoster()},slot);coopLobbyChanged();
   tell(coopFind(slot).name+' entrou na sala',2);
 });
 conn.on('data',msg=>{if(coop&&conn.slot!==undefined&&msg&&typeof msg==='object')coopHandle(msg,conn.slot)});
 conn.on('close',()=>coopDropSlot(conn.slot));
 conn.on('error',()=>coopDropSlot(conn.slot));
}
function coopDropSlot(slot){
 if(!coop||coop.role!=='host'||slot===undefined||!coop.conns.has(slot))return;
 coop.conns.delete(slot);
 const p=coopFind(slot);coop.players=coop.players.filter(q=>q.slot!==slot);
 if(p)tell(p.name+' saiu da partida',2.4);
 coopBroadcast({t:'left',slot,players:coopRoster()});coopLobbyChanged();
 if(coop.started)coopCheckWipe();
}
// Entra na sala do código. Resolve quando o host aceita.
async function coopJoin(code,name){
 await coopLoadLib();coopLeave();
 code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(code.length!==5)throw new Error('O código tem 5 letras.');
 return new Promise((ok,fail)=>{
   const peer=new Peer(coopPeerOptions());let done=false;
   const finish=(err)=>{if(done)return;done=true;clearTimeout(timer);if(err){peer.destroy();if(coop&&coop.peer===peer)coop=null;fail(err)}else ok()};
   const timer=setTimeout(()=>finish(new Error('O host não respondeu. Confere o código e tenta de novo.')),15000);
   peer.on('open',()=>{
     const conn=peer.connect(COOP_PREFIX+code,{reliable:true,serialization:'json',metadata:{name:coopCleanName(name)}});
     coop={role:'client',code,peer,conn,slot:-1,players:[],started:false};
     conn.on('data',msg=>{
       if(!coop||coop.conn!==conn||!msg||typeof msg!=='object')return;
       if(msg.t==='refuse'){finish(new Error(msg.why));return}
       if(msg.t==='welcome'){coop.slot=msg.slot;coopSetRoster(msg.players);coopLobbyChanged();finish();return}
       coopHandle(msg,0);
     });
     conn.on('close',()=>{if(!done)finish(new Error('A conexão com o host fechou.'));else if(coop&&coop.conn===conn)coopHostGone()});
     conn.on('error',()=>{if(!done)finish(new Error('Não deu pra conectar no host.'))});
   });
   peer.on('error',err=>{if(!done)finish(new Error(coopErrorText(err)));else if(err.type==='network'||err.type==='disconnected')coopNetProblem(coopErrorText(err))});
 });
}
function coopErrorText(err){
 return {'peer-unavailable':'Sala não encontrada. Confere o código.','network':'Sem conexão com o servidor de salas.','server-error':'O servidor de salas não respondeu.','browser-incompatible':'Este navegador não suporta o co-op.','unavailable-id':'Não deu pra criar a sala, tenta de novo.','socket-error':'Sem conexão com o servidor de salas.','webrtc':'A conexão direta falhou (a rede pode estar bloqueando).'}[err&&err.type]||'Erro de conexão'+(err&&err.type?' ('+err.type+')':'');
}
function coopNetProblem(text){tell(text,3)}
function coopLeave(){
 if(!coop)return;
 const c=coop;coop=null;
 try{if(c.role==='host')for(const conn of c.conns.values())conn.close();else c.conn?.close()}catch{}
 setTimeout(()=>{try{c.peer.destroy()}catch{}},120);
 coopLobbyChanged();
}
const coopFind=slot=>coop?.players.find(p=>p.slot===slot);
const coopMe=()=>coop&&coopFind(coop.slot);
function coopRoster(){return coop.players.map(p=>({slot:p.slot,name:p.name}))}
function coopSetRoster(list){
 const old=new Map(coop.players.map(p=>[p.slot,p]));
 coop.players=list.map(r=>{const p=old.get(r.slot)||coopPlayer(r.slot,r.name);p.name=r.name;return p});
}
function coopSend(msg){if(coop?.role==='client'&&coop.conn.open)try{coop.conn.send(msg)}catch{}}
function coopSendTo(slot,msg){const conn=coop?.conns?.get(slot);if(conn&&conn.open)try{conn.send(msg)}catch{}}
function coopBroadcast(msg,except=-1){if(coop?.role!=='host')return;for(const [slot,conn] of coop.conns)if(slot!==except&&conn.open)try{conn.send(msg)}catch{}}
