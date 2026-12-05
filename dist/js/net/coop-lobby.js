'use strict';
// Co-op 1.22.0: escolhas da sala. O host escolhe a dificuldade (Barbada a Impossível) e liga ou desliga o PvP;
// cada jogador escolhe a cor do boneco (sem repetir a de outro). Tudo vai junto com a lista da sala ('lobby').
// A dificuldade multiplica o que o coopScale() já faz por número de jogadores: vida, quantidade e velocidade
// das cobras (só o host simula) e o dano que cada um leva (cada navegador aplica no próprio jogador).
const COOP_DIFFS=[
 {name:'Barbada',info:'Cobras mais fracas e lentas, mordida dói menos.',health:.6,wave:.7,pace:.9,hurt:.6},
 {name:'Normal',info:'O jogo como ele é (mais difícil a cada jogador).',health:1,wave:1,pace:1,hurt:1},
 {name:'Difícil',info:'+35% de vida, +25% de cobras, mordida dói 25% mais.',health:1.35,wave:1.25,pace:1.06,hurt:1.25},
 {name:'Extremo',info:'+80% de vida, +50% de cobras, mais rápidas, dano ×1,5.',health:1.8,wave:1.5,pace:1.12,hurt:1.5},
 {name:'Impossível',info:'Vida ×2,5, quase o dobro de cobras, bem mais rápidas, dano ×2.',health:2.5,wave:1.85,pace:1.2,hurt:2}
];
function coopSavedCfg(){
 try{const c=JSON.parse(localStorage.getItem('hissCoopCfg')||'null');if(c&&COOP_DIFFS[c.diff])return {diff:c.diff,pvp:!!c.pvp}}catch{}
 return {diff:1,pvp:false};
}
const coopDiff=()=>COOP_DIFFS[coop?.cfg?.diff]||COOP_DIFFS[1];
const coopPvpOn=()=>coopOn()&&!!coop.cfg?.pvp;
// Host muda a dificuldade ou o PvP: guarda pra próxima sala e avisa todo mundo.
function coopSetCfg(key,value){
 if(coop?.role!=='host'||coop.started)return;
 coop.cfg={...coop.cfg,[key]:value};
 try{localStorage.setItem('hissCoopCfg',JSON.stringify(coop.cfg))}catch{}
 coopBroadcast(coopLobbyMsg());coopLobbyChanged();
}
// Troca de cor: o host decide (duas pessoas não ficam com a mesma).
function coopChooseColor(color){
 if(!coop||coop.started||!COOP_PALETTE.includes(color))return;
 try{localStorage.setItem('hissCoopColor',color)}catch{}
 if(coop.role==='host')coopApplyColor(0,color);
 else coopSend({t:'color',c:color});
}
function coopApplyColor(slot,color){
 const p=coopFind(slot);
 if(!p||!COOP_PALETTE.includes(color)||coop.players.some(q=>q.slot!==slot&&q.color===color))return;
 p.color=color;coopBroadcast(coopLobbyMsg());coopLobbyChanged();
}
function coopLobbyOptions(){
 const box=$('coopOpts');if(!box||!coop)return;
 const host=coop.role==='host',me=coopMe(),cfg=coop.cfg||{diff:1,pvp:false},taken=new Map(coop.players.filter(p=>p.slot!==coop.slot).map(p=>[p.color,p.name]));
 const colors=COOP_PALETTE.map(c=>{
   const who=taken.get(c),mine=me&&me.color===c;
   return '<button type="button" class="coop-swatch'+(mine?' on':'')+'" style="--c:#'+c+'" data-color="'+c+'" aria-pressed="'+!!mine+'"'+(who?' disabled title="Cor de '+coopEsc(who)+'"':'')+' aria-label="Cor '+c+(who?' (de '+coopEsc(who)+')':'')+'"></button>';
 }).join('');
 const diffs=COOP_DIFFS.map((d,i)=>'<button type="button" class="coop-diff d'+i+(cfg.diff===i?' on':'')+'" data-diff="'+i+'" aria-pressed="'+(cfg.diff===i)+'"'+(host?'':' disabled')+'>'+d.name+'</button>').join('');
 const html='<div class="coop-opt"><small>TUA COR</small><div class="coop-swatches">'+colors+'</div></div>'+
  '<div class="coop-opt"><small>PVP'+(host?'':' · o host escolhe')+'</small><button type="button" id="coopPvp" class="'+(cfg.pvp?'on':'')+'" aria-pressed="'+!!cfg.pvp+'"'+(host?'':' disabled')+'>'+(cfg.pvp?'⚔ PvP LIGADO':'PvP desligado')+'</button><p class="coop-hint">'+(cfg.pvp?'Tiro, faca, fogo e granada acertam os amigos. Derrubar um vale +100.':'Ninguém machuca os amigos.')+'</p></div>'+
  '<div class="coop-opt wide"><small>DIFICULDADE'+(host?'':' · o host escolhe')+'</small><div class="coop-diffs" role="group" aria-label="Dificuldade">'+diffs+'</div><p class="coop-hint">'+COOP_DIFFS[cfg.diff].info+'</p></div>';
 if(box.dataset.html!==html){box.innerHTML=html;box.dataset.html=html}
}
function coopCfgTag(){const cfg=coop?.cfg;if(!cfg)return '';return COOP_DIFFS[cfg.diff].name.toUpperCase()+(cfg.pvp?' · PVP':'')}
function installCoopLobby(){
 coopWrap('coopHandle',orig=>function(msg,from){
   const host=coop.role==='host';
   if(!host&&msg.cfg&&COOP_DIFFS[msg.cfg.diff])coop.cfg={diff:msg.cfg.diff,pvp:!!msg.cfg.pvp};
   if(msg.t==='color'){if(host&&!coop.started)coopApplyColor(from,msg.c);return}
   return orig.apply(this,arguments);
 });
 // Dano que o jogador leva das cobras muda com a dificuldade (o PvP passa direto, ver coop-combat.js).
 coopWrap('wound',orig=>function(message,amount=32){
   if(coopOn()&&!coopPvpWound)amount*=coopDiff().hurt;
   return orig.call(this,message,amount);
 });
 coopWrap('coopLobbyChanged',orig=>function(){const r=orig.apply(this,arguments);coopLobbyOptions();return r});
 coopWrap('coopHudUpdate',orig=>function(){
   const r=orig.apply(this,arguments),tag=$('coopTag');
   if(tag){const t=coopCfgTag();if(tag.textContent!==t){tag.textContent=t;tag.className='d'+(coop.cfg?.diff??1)+(coop.cfg?.pvp?' pvp':'')}}
   return r;
 });
}
let coopPvpWound=false;
function installCoopLobbyUI(){
 $('coopList').insertAdjacentHTML('afterend','<div id="coopOpts"></div>');
 $('arena').insertAdjacentHTML('beforeend','<div id="coopTag" aria-label="Dificuldade da partida"></div>');
 $('coopOpts').addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   if(b.dataset.color)coopChooseColor(b.dataset.color);
   else if(b.dataset.diff!==undefined)coopSetCfg('diff',+b.dataset.diff);
   else if(b.id==='coopPvp')coopSetCfg('pvp',!coop.cfg?.pvp);
 });
}
