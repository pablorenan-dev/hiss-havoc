'use strict';
// Co-op: conexão direta entre navegadores (PeerJS/WebRTC), salas por código e troca de mensagens.
// O host cria a sala (o código vira o id dele no sinalizador público do PeerJS) e os amigos se conectam a ele.
// Só o host fala com todo mundo: os clientes mandam pra ele e ele repassa. O PeerJS só carrega quando o Co-op abre.
const COOP_MAX=4,COOP_PREFIX='hisshavoc-v1-',COOP_LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COOP_COLORS=['5ad1ff','ffb347','c48cff','7dff8a'];
// 1.22.0: cada um escolhe a cor do boneco na sala (sem repetir). As 4 primeiras são as cores padrão das vagas.
const COOP_PALETTE=['5ad1ff','ffb347','c48cff','7dff8a','ff5d73','ffe14d','ff8ad8','e8e8e8','2a2632']; // (1.36) preto (puxado pro cinza bem escuro)
let coop=null;
function coopLoadLib(){
 if(window.Peer)return Promise.resolve();
 return new Promise((ok,fail)=>{const s=document.createElement('script');s.src='vendor/peerjs.min.js';s.onload=()=>ok();s.onerror=()=>fail(new Error('Não deu pra carregar o PeerJS'));document.head.appendChild(s)});
}
// Retransmissão (TURN): quando a conexão direta não passa (4G, rede de empresa), o tráfego vai pelo servidor
// público aberto do Open Relay (Metered), sem conta. Ele usa um segredo público: a senha é um HMAC-SHA1 do
// usuário (validade + nome), gerado aqui mesmo. O navegador tenta direto primeiro e só usa o servidor se precisar.
// ?relay=1 força tudo pelo servidor (pra testar se ele está funcionando).
const COOP_TURN_HOST='staticauth.openrelay.metered.ca',COOP_TURN_SECRET='openrelayprojectsecret';
let coopTurn=null;
// 1.22.2: servidor de retransmissão da conta grátis do Lobo na Metered (plano Free 20 GB/mês, credencial
// "hiss-havoc-coop"). A chave é a de front-end que a Metered manda usar no site: só busca os servidores dessa
// credencial. Se a Metered não responder, cai no Open Relay sem conta.
const COOP_METERED={app:'hisshavoc',key:'1a54d3a4d732b8da58115ef46f0ca3f64549'};
async function coopMeteredServers(){
 if(!COOP_METERED.app||!COOP_METERED.key)return [];
 try{
   const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),5000);
   const r=await fetch('https://'+COOP_METERED.app+'.metered.live/api/v1/turn/credentials?apiKey='+encodeURIComponent(COOP_METERED.key),{signal:ctl.signal});
   clearTimeout(t);const list=r.ok?await r.json():[];
   return Array.isArray(list)?list.filter(s=>s&&s.urls):[];
 }catch{return []}
}
async function coopPrepareTurn(){
 if(coopTurn&&coopTurn.until>Date.now()+3600e3)return;
 const metered=await coopMeteredServers();
 try{
   const until=Date.now()+86400e3,username=Math.floor(until/1000)+':hisshavoc',enc=new TextEncoder();
   const key=await crypto.subtle.importKey('raw',enc.encode(COOP_TURN_SECRET),{name:'HMAC',hash:'SHA-1'},false,['sign']);
   const credential=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(username)))));
   // Com a conta da Metered funcionando, usa só ela (o Open Relay sem conta parou de passar em dez/2026).
   if(metered.length){coopTurn={until:Date.now()+6*3600e3,servers:metered};return}
   coopTurn={until,servers:[{urls:['turn:'+COOP_TURN_HOST+':80','turn:'+COOP_TURN_HOST+':80?transport=tcp','turn:'+COOP_TURN_HOST+':443','turns:'+COOP_TURN_HOST+':443?transport=tcp'],username,credential}]};
 }catch{coopTurn=metered.length?{until:Date.now()+6*3600e3,servers:metered}:null}
}
// ?peerhost=localhost:9000 usa um sinalizador local (testes). Sem isso, usa o servidor público grátis do PeerJS.
// 1.22.1: se a conexão direta com o host não abrir, o amigo tenta de novo sozinho só pelo servidor (coopForceRelay).
let coopForceRelay=false;
function coopPeerOptions(){
 const q=new URLSearchParams(location.search),local=q.get('peerhost'),relay=q.has('relay')||coopForceRelay;
 const iceServers=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
 if(coopTurn&&(!local||relay))iceServers.push(...coopTurn.servers);
 const opts={debug:0,config:{iceServers}};
 if(relay)opts.config.iceTransportPolicy='relay';
 if(local){const [host,port]=local.split(':');Object.assign(opts,{host,port:+port||9000,path:'/',secure:false})}
 return opts;
}
function coopNewCode(){let c='';for(let i=0;i<5;i++)c+=COOP_LETTERS[Math.floor(Math.random()*COOP_LETTERS.length)];return c}
function coopCleanName(name){return String(name||'').replace(/[<>&"]/g,'').trim().slice(0,14)||'Sobrevivente'}
function coopPlayer(slot,name){return {slot,name:coopCleanName(name),color:COOP_COLORS[slot],x:0,y:1.83,z:-15,jump:0,yaw:0,pitch:0,weapon:0,packed:false,crouch:false,dead:false,hp:100,maxHp:100,shots:0,flash:0,walk:0,inv:0,seen:0,tx:0,tz:0,tyaw:0,tpitch:0,tjump:0}}
// Cria a sala. Resolve com o código quando o sinalizador aceita o id.
async function coopHost(name){
 await coopLoadLib();await coopPrepareTurn();coopLeave();
 return new Promise((ok,fail)=>{
   let tries=0;
   const attempt=()=>{
     const code=coopNewCode(),peer=new Peer(COOP_PREFIX+code,coopPeerOptions());
     peer.on('open',()=>{const me=coopPlayer(0,name);me.color=coopPickColor(coopSavedColor(),0,[]);me.look=coopSavedLook();coop={role:'host',code,peer,slot:0,conns:new Map(),players:[me],started:false,cfg:coopSavedCfg()};coopLobbyChanged();ok(code)});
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
 conn.on('open',()=>{try{coopAcceptOpen(conn)}catch(err){console.error('coop: erro ao aceitar jogador',err);try{conn.send({t:'refuse',why:'O host deu erro ao te receber. Pede pro host recarregar o jogo.'})}catch{}}});
 conn.on('data',msg=>{if(coop&&conn.slot!==undefined&&msg&&typeof msg==='object')coopHandle(msg,conn.slot)});
 conn.on('close',()=>coopDropSlot(conn.slot));
 conn.on('error',()=>coopDropSlot(conn.slot));
}
function coopAcceptOpen(conn){
   if(!coop||coop.role!=='host'){conn.close();return}
   const token=String(conn.metadata?.token||'');let slot=-1;
   // Voltou antes do host perceber que caiu: a conexão velha sai e guarda armas/pontos pra devolver agora.
   if(token)for(const [s,c] of [...coop.conns])if(c!==conn&&c.token===token){coopDropSlot(s,true);try{c.close()}catch{}}
   const used=new Set(coop.players.map(p=>p.slot));
   // Quem caiu da internet volta pro mesmo lugar (o token fica guardado 2 min); quem é novo pega uma vaga livre.
   const back=token&&coop.reserved?.[token];
   if(back&&!used.has(back.slot)&&Date.now()-back.at<120000)slot=back.slot;
   const reservedSlots=new Set(Object.values(coop.reserved||{}).filter(r=>Date.now()-r.at<120000&&r.token!==token).map(r=>r.slot));
   if(slot<0)for(let s=1;s<COOP_MAX;s++)if(!used.has(s)&&!reservedSlots.has(s)){slot=s;break}
   if(slot<0)for(let s=1;s<COOP_MAX;s++)if(!used.has(s)){slot=s;break}
   if(slot<0){conn.send({t:'refuse',why:'A sala está cheia (4 jogadores).'});setTimeout(()=>conn.close(),300);return}
   conn.slot=slot;conn.token=token;coop.conns.set(slot,conn);
   const p=coopPlayer(slot,conn.metadata?.name);p.heard=performance.now();
   p.color=coopPickColor(conn.metadata?.color,slot,coop.players);p.look=coopCleanLook(conn.metadata?.look);
   coop.players.push(p);coop.players.sort((a,b)=>a.slot-b.slot);
   conn.send({t:'welcome',slot,code:coop.code,players:coopRoster(),cfg:coop.cfg});
   coopBroadcast(coopLobbyMsg(),slot);coopLobbyChanged();
   if(coop.started&&(mode==='live'||mode==='paused')){
     coopResumeFor(conn,back&&back.slot===slot?back:null);
     tell(p.name+(back?' voltou pra partida':' entrou na partida'),2.4);
     if(back)delete coop.reserved[token];
   }else tell(p.name+' entrou na sala',2);
}
function coopDropSlot(slot,quiet=false){
 if(!coop||coop.role!=='host'||slot===undefined||!coop.conns.has(slot))return;
 const conn=coop.conns.get(slot);coop.conns.delete(slot);
 const p=coopFind(slot);coop.players=coop.players.filter(q=>q.slot!==slot);
 if(p&&conn?.token&&coop.started)(coop.reserved??={})[conn.token]={token:conn.token,slot,name:p.name,at:Date.now(),points:p.points||0,kills:p.kills||0,downs:p.downs||0,revives:p.revives||0};
 if(quiet)return;
 if(p)tell(p.name+' saiu da partida',2.4);
 coopBroadcast({t:'left',slot,players:coopRoster(),cfg:coop.cfg});coopLobbyChanged();
 if(coop.started)coopCheckWipe();
}
// Entra na sala do código. Resolve quando o host aceita.
function coopToken(code){
 const key='hissCoopToken';let saved=null;try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 if(saved&&saved.code===code&&saved.token)return saved.token;
 const token=Math.random().toString(36).slice(2,12);
 try{localStorage.setItem(key,JSON.stringify({code,token,at:Date.now()}))}catch{}
 return token;
}
async function coopJoin(code,name,rejoin=false,viaRelay=false){
 await coopLoadLib();await coopPrepareTurn();
 // Primeira tentativa: direto (ou pelo servidor se o navegador precisar). Se o canal não abrir em 9 s,
 // a segunda tentativa força a retransmissão TURN, que passa por 4G, rede de empresa e roteador chato.
 if(!viaRelay&&!rejoin&&coopTurn){
   try{return await coopJoinOnce(code,name,false,9000)}
   catch(err){if(!err.coopNoChannel)throw err;coopShowJoinStatus?.('Conexão direta não passou, tentando pelo servidor…')}
   return coopJoinOnce(code,name,false,20000,true);
 }
 return coopJoinOnce(code,name,rejoin,rejoin?7000:15000,viaRelay);
}
function coopJoinOnce(code,name,rejoin,wait,viaRelay=false){
 const keep=rejoin&&coop?coop:null;
 if(!rejoin)coopLeave();
 code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(code.length!==5)throw new Error('O código tem 5 letras.');
 return new Promise((ok,fail)=>{
   coopForceRelay=viaRelay;
   let peer;try{peer=new Peer(coopPeerOptions())}finally{coopForceRelay=false}
   let done=false,opened=false;
   const finish=(err)=>{if(done)return;done=true;clearTimeout(timer);if(err){peer.destroy();if(coop&&coop.peer===peer&&!keep)coop=null;fail(err)}else{if(coop)coop.rejoining=false;ok()}};
   const timer=setTimeout(()=>{
     if(opened){finish(new Error('Achou a sala, mas o host não respondeu. Pede pro host recarregar o jogo (os dois na mesma versão) e tenta de novo.'));return}
     const err=new Error(viaRelay?'Achou a sala, mas a conexão não passou nem pelo servidor. Tenta outra rede (Wi-Fi ↔ 4G) e pede pro host tentar também.':'O host não respondeu. Confere o código e tenta de novo.');
     err.coopNoChannel=true;finish(err);
   },wait);
   peer.on('open',()=>{
     const conn=peer.connect(COOP_PREFIX+code,{reliable:true,serialization:'json',metadata:{name:coopCleanName(name),token:coopToken(code),color:coopSavedColor(),look:coopSavedLook()}});
     if(keep){try{keep.peer.destroy()}catch{}coop=keep;coop.peer=peer;coop.conn=conn;coop.rejoining=true}
     else coop={role:'client',code,peer,conn,slot:-1,players:[],started:false};
     conn.on('open',()=>{opened=true});
     conn.on('data',msg=>{
       if(!coop||coop.conn!==conn||!msg||typeof msg!=='object')return;
       if(msg.t==='refuse'){finish(new Error(msg.why));return}
       if(msg.t==='welcome'){coop.slot=msg.slot;if(msg.cfg)coop.cfg=msg.cfg;coopSetRoster(msg.players);coopLobbyChanged();finish();return}
       coopHandle(msg,0);
     });
     conn.on('close',()=>{if(!done)finish(new Error('A conexão com o host fechou.'));else if(coop&&coop.conn===conn)coopConnectionLost()});
     conn.on('error',()=>{if(!done)finish(new Error('Não deu pra conectar no host.'))});
   });
   peer.on('error',err=>{if(!done)finish(new Error(coopErrorText(err)));else if(err.type==='network'||err.type==='disconnected')coopNetProblem(coopErrorText(err))});
   peer.on('disconnected',()=>{if(done&&!peer.destroyed)try{peer.reconnect()}catch{}});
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
function coopRoster(){return coop.players.map(p=>({slot:p.slot,name:p.name,color:p.color,look:p.look}))}
function coopSetRoster(list){
 const old=new Map(coop.players.map(p=>[p.slot,p]));
 coop.players=list.map(r=>{const p=old.get(r.slot)||coopPlayer(r.slot,r.name);p.name=r.name;if(COOP_PALETTE.includes(r.color))p.color=r.color;if(r.look)p.look=coopCleanLook(r.look);return p});
}
// Mensagem da sala: quem está nela, cor de cada um e o que o host escolheu (dificuldade e PvP).
function coopLobbyMsg(){return {t:'lobby',players:coopRoster(),cfg:coop.cfg}}
function coopSavedColor(){try{const c=localStorage.getItem('hissCoopColor');return COOP_PALETTE.includes(c)?c:''}catch{return ''}}
// A cor que o jogador quer, se ninguém estiver com ela; senão a cor padrão da vaga, ou a primeira livre.
function coopPickColor(want,slot,others){
 const used=new Set(others.filter(p=>p.slot!==slot).map(p=>p.color));
 for(const c of [want,COOP_COLORS[slot],...COOP_PALETTE])if(c&&COOP_PALETTE.includes(c)&&!used.has(c))return c;
 return COOP_COLORS[slot];
}
function coopSend(msg){if(coop?.role==='client'&&coop.conn.open)try{coop.conn.send(msg)}catch{}}
function coopSendTo(slot,msg){const conn=coop?.conns?.get(slot);if(conn&&conn.open)try{conn.send(msg)}catch{}}
function coopBroadcast(msg,except=-1){if(coop?.role!=='host')return;for(const [slot,conn] of coop.conns)if(slot!==except&&conn.open)try{conn.send(msg)}catch{}}

// Caiu a conexão com o host sem ele ter saído: tenta voltar pra mesma partida por 30 s, sem perder armas e pontos.
let coopRejoinTry=0;
async function coopConnectionLost(){
 if(!coop||coop.role!=='client'||coop.rejoining)return;
 if(!coop.started){coopHostGone();return}
 const started=performance.now(),name=coopMe()?.name||'';
 coop.rejoining=true;document.body.classList.add('coop-reconnecting');
 const attempt=++coopRejoinTry;
 while(coop&&attempt===coopRejoinTry&&performance.now()-started<30000){
   try{await coopJoin(coop.code,name,true);document.body.classList.remove('coop-reconnecting');tell('Conexão de volta!',2);return}
   catch{await new Promise(r=>setTimeout(r,2500))}
 }
 document.body.classList.remove('coop-reconnecting');
 if(coop)coopHostGone();
}
// Host: manda pra quem entrou no meio (ou voltou) tudo que precisa pra cair dentro da partida que já está rolando.
function coopResumeFor(conn,back){
 for(const e of mobs)e.coopSent=null;
 const msg={t:'resume',players:coopRoster(),cfg:coop.cfg,c:clock,r:round,site:typeof boxSiteIndex==='number'?boxSiteIndex:undefined,interlude:interlude>0?interlude:0};
 if(back)Object.assign(msg,{pts:back.points,kills:back.kills,downs:back.downs,revives:back.revives});
 try{conn.send(msg)}catch{}
}
// Cliente: entra numa partida em andamento (amigo novo, ou quem recarregou a página) ou só segue se nunca saiu dela.
function coopResume(m){
 coopSetRoster(m.players);
 if(coop.started&&mode!=='intro'){coopHeard=performance.now();return}
 coop.started=true;clock=m.c;coopBeginLocal();
 coopRestarting=true;try{start()}finally{coopRestarting=false}
 round=m.r;
 if(m.site!==undefined)try{moveChest(m.site)}catch{}
 if(m.pts!==undefined){points=m.pts;kills=m.kills||0;coopDowns=m.downs||0;coopRevives=m.revives||0}
 const mate=coop.players.find(p=>p.slot!==coop.slot&&p.seen&&!p.dead)||coopFind(0);
 if(mate&&mate.seen){cam.x=mate.x+.9;cam.z=mate.z+.9}else coopPlaceSpawn();
 inv=3;hud();updateLifeHud();
 tell(m.pts!==undefined?'De volta na partida · Onda '+round:'Entrou na partida · Onda '+round,2.6);
 $('dsAgain').textContent='▶ JOGAR NOVAMENTE';
}
