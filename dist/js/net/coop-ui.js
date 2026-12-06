'use strict';
// Co-op: botão no menu, tela de sala (criar, entrar com código, sala de espera), HUD do grupo e aviso de queda.
let coopBusy=false,coopRestarting=false;
const coopEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function coopSavedName(){try{return localStorage.getItem('hissCoopName')||''}catch{return ''}}
function coopInjectUI(){
 $('go').insertAdjacentHTML('afterend','<button id="coopBtn" type="button">Co-op · até 4</button>');
 $('arena').insertAdjacentHTML('beforeend',
  '<section id="coopPanel" hidden role="dialog" aria-label="Co-op"><div class="cfg-box coop-box">'+
   '<h2>CO-OP</h2><p class="coop-sub">Até 4 amigos contra as cobras. Um cria a sala e manda o código pros outros.</p>'+
   '<div id="coopStart">'+
    '<label class="coop-field">TEU NOME<input id="coopName" maxlength="14" autocomplete="nickname" spellcheck="false"></label>'+
    '<div class="coop-cols"><div class="coop-card"><h3>CRIAR SALA</h3><p>Tu é o host: a partida roda no teu navegador.</p><button id="coopCreate" type="button">▶ Criar sala</button></div>'+
    '<div class="coop-card"><h3>ENTRAR</h3><p>Digita o código que teu amigo mandou.</p><input id="coopCode" maxlength="5" placeholder="ABCDE" autocomplete="off" spellcheck="false" aria-label="Código da sala"><button id="coopJoinBtn" type="button">▶ Entrar</button></div></div>'+
   '</div>'+
   '<div id="coopLobby" hidden>'+
    '<div class="coop-code"><small>CÓDIGO DA SALA</small><b id="coopCodeShow"></b><button id="coopCopy" type="button">Copiar</button></div>'+
    '<ol id="coopList"></ol><p id="coopWait"></p>'+
    '<button id="coopGo" type="button">▶ Começar partida</button>'+
   '</div>'+
   '<p id="coopError" role="alert"></p>'+
   '<div class="cfg-actions"><button id="coopBack" type="button">◀ Voltar</button><button id="coopLeaveBtn" type="button" hidden>Sair da sala</button></div>'+
  '</div></section>'+
  '<div id="coopHud" aria-label="Grupo"></div>'+
  '<div id="coopDowned" aria-live="polite"><b>DERRUBADO</b><span>Um amigo pode te levantar segurando E</span><div class="coop-bleed"><i id="coopBleedFill"></i></div><small id="coopBleedText"></small></div>'+
  '<button id="coopRevive" type="button" hidden><b></b><span><em></em></span></button>'+
  '<div id="coopReconnect" role="status"><b>RECONECTANDO…</b><span>A conexão com o host caiu. Voltando pra mesma partida.</span></div>'+
  '<div id="coopDown" aria-live="polite"><b>TU MORREU</b><span id="coopWatch"></span><small>Volta na próxima onda · clique troca de amigo</small></div>');
 $('coopName').value=coopSavedName();
 $('coopBtn').onclick=coopOpenPanel;
 $('coopBack').onclick=()=>{if(coop&&!coop.started)coopLeave();coopClosePanel()};
 $('coopLeaveBtn').onclick=()=>{coopLeave();coopShowError('')};
 $('coopCreate').onclick=()=>coopTry(async()=>{const code=await coopHost(coopNameValue());coopShowError('');return code});
 $('coopJoinBtn').onclick=()=>coopTry(()=>coopJoin($('coopCode').value,coopNameValue()));
 $('coopCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')});
 $('coopCode').addEventListener('keydown',e=>{if(e.key==='Enter')$('coopJoinBtn').click()});
 $('coopCopy').onclick=async()=>{try{await navigator.clipboard.writeText(coop.code);$('coopCopy').textContent='Copiado!'}catch{$('coopCopy').textContent=coop.code}setTimeout(()=>$('coopCopy').textContent='Copiar',1500)};
 $('coopGo').onclick=()=>{if(coop?.role==='host'&&coop.players.length>=2)coopStartMatch()};
 // Teclas do jogo não disparam enquanto digita na tela de sala.
 $('coopPanel').addEventListener('keydown',e=>e.stopPropagation());
 canvas.addEventListener('mousedown',()=>{if(coopOn()&&coopDead){coopSpectate=coopNextAlive(coopSpectate)}});
 // Fim de jogo: só o host recomeça; os outros esperam.
 $('dsAgain').addEventListener('click',e=>{if(coopOn()&&coop.role==='client'){e.stopImmediatePropagation();$('dsAgain').textContent='ESPERANDO O HOST…'}},true);
 $('dsMenu').addEventListener('click',()=>{if(coop)coopLeave()},true);
 $('dsStats').insertAdjacentHTML('beforebegin','<div id="coopBoard" hidden></div>');
 const rv=$('coopRevive');
 rv.addEventListener('pointerdown',e=>{e.preventDefault();coopUseHeld=true;try{rv.setPointerCapture(e.pointerId)}catch{}});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])rv.addEventListener(ev,()=>{coopUseHeld=false});
}
function coopNameValue(){const n=coopCleanName($('coopName').value);try{localStorage.setItem('hissCoopName',n)}catch{}return n}
async function coopTry(fn){
 if(coopBusy)return;coopBusy=true;coopShowError('Conectando…');
 try{await fn();coopShowError('')}catch(err){coopShowError(err.message||String(err))}finally{coopBusy=false;coopLobbyChanged()}
}
function coopShowError(text){$('coopError').textContent=text}
function coopShowJoinStatus(text){if(coopBusy)coopShowError(text)}
// Quem recarregou a página ou caiu acha o código da última partida já preenchido (vale por 2 min).
function coopLastMatch(){try{const l=JSON.parse(localStorage.getItem('hissCoopLast')||'null');return l&&Date.now()-l.at<120000?l.code:''}catch{return ''}}
function coopOpenPanel(){
 $('coopPanel').hidden=false;
 const last=coop?'':coopLastMatch();
 if(last&&!$('coopCode').value){$('coopCode').value=last;$('coopJoinBtn').textContent='▶ Voltar pra partida'}
 else if(!last)$('coopJoinBtn').textContent='▶ Entrar';
 coopLobbyChanged();setTimeout(()=>($('coopName').value?$('coopCode'):$('coopName')).focus(),0)}
function coopClosePanel(){$('coopPanel').hidden=true}
function coopHideLobby(){$('coopPanel').hidden=true}
function coopLobbyChanged(){
 if(!$('coopPanel'))return;
 const inRoom=!!coop&&(coop.role==='host'||coop.slot>=0);
 $('coopStart').hidden=inRoom;$('coopLobby').hidden=!inRoom;$('coopLeaveBtn').hidden=!inRoom;
 if(!inRoom)return;
 $('coopCodeShow').textContent=coop.code;
 let rows='';
 for(let s=0;s<COOP_MAX;s++){
   const p=coop.players.find(q=>q.slot===s);
   rows+=p?'<li style="--c:#'+p.color+'"><i></i><b>'+coopEsc(p.name)+'</b>'+(s===0?'<small>HOST</small>':'')+(s===coop.slot?'<small>TU</small>':'')+'</li>':'<li class="empty"><i></i><b>vaga livre</b></li>';
 }
 $('coopList').innerHTML=rows;
 const host=coop.role==='host',n=coop.players.length;
 $('coopGo').hidden=!host;$('coopGo').disabled=n<2;
 $('coopWait').textContent=host?(n<2?'Manda o código pros amigos. Precisa de pelo menos 2 pra começar.':n+' jogadores na sala. Começa quando todo mundo entrar.'):'Esperando o host começar a partida…';
}
function coopHostGone(){
 try{localStorage.removeItem('hissCoopLast')}catch{}
 coopLeave();document.body.classList.remove('coop','coop-dead','coop-reconnecting');
 if(mode!=='intro')setMode('intro');
 coopOpenPanel();coopShowError('O host saiu da partida.');
}
// ---------- HUD do grupo ----------
function coopHudBuild(){$('coopHud').innerHTML=''}
function coopHudUpdate(){
 const box=$('coopHud');if(!box)return;
 let html='';
 for(const p of coop.players){
   const me=p.slot===coop.slot,hpNow=me?(coopDead?0:hp):p.hp,mx=me?maxHP:(p.maxHp||100),dead=me?coopDead:p.dead,down=me?coopDowned:p.downed;
   html+='<div class="coop-row'+(dead?' dead':down?' down':'')+'" style="--c:#'+p.color+'"><i></i><b>'+coopEsc(p.name)+(me?' (tu)':'')+'</b><span><em style="width:'+Math.round(clamp(hpNow/mx,0,1)*100)+'%"></em></span>'+(dead?'<small>✝</small>':down?'<small class="dn">✚ '+Math.ceil(me?coopBleed:(p.bleed||0))+'s</small>':'')+'</div>';
 }
 if(box.dataset.html!==html){box.innerHTML=html;box.dataset.html=html}
 if(coopDead){const m=coopFind(coopSpectate);$('coopWatch').textContent=m?'Assistindo '+m.name:'Todo mundo caiu…'}
}
function installCoopUI(){
 coopInjectUI();installCoopLobbyUI();installCoopLookUI();
 // Voltar pro menu sai da sala. Recomeçar depois do fim é coisa do host.
 coopWrap('setMode',orig=>function(m){const r=orig.apply(this,arguments);if(m==='intro'&&coop&&coop.started){try{localStorage.removeItem('hissCoopLast')}catch{}coopLeave();document.body.classList.remove('coop','coop-dead')}if(m==='intro')$('coopBtn').hidden=false;else $('coopBtn').hidden=true;return r});
 coopWrap('start',orig=>function(){
   if(coopOn()&&mode==='over'&&!coopRestarting){if(coop.role==='host'){coopRestarting=true;try{coopStartMatch()}finally{coopRestarting=false}}return}
   return orig.apply(this,arguments);
 });
}
// Liga tudo: os ganchos do jogo agora, a tela de sala quando a interface monta o menu.
installCoop();installCoopWorld();installCoopRules();installCoopExtras();installCoopLobby();installCoopLook();installCoopCombat();
coopWrap('initUI',orig=>function(){const r=orig.apply(this,arguments);installCoopUI();return r});
