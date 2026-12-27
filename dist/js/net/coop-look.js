'use strict';
// Co-op 1.23.0: visual do boneco escolhido na sala. Chapéu (boné, touca, mago, mago vermelho ou nada),
// camisa (jaqueta, camiseta lisa, camisa colorada estilo Inter, camiseta de banda de metal) e as cores do
// chapéu, da camisa, da calça e da pele. Fica salvo no navegador (hissCoopLook), vai junto quando entra
// na sala e o host repassa pra todo mundo na lista da sala, igual à cor. O desenho fica no coop-avatar.js.
const COOP_HATS=[
 {id:'cap',name:'Boné'},{id:'beanie',name:'Touca'},{id:'wizard',name:'Mago'},{id:'wizardRed',name:'Mago vermelho'},{id:'tophat',name:'Cartola'},{id:'cowboy',name:'Cowboy'},{id:'crown',name:'Coroa'},{id:'none',name:'Nenhum'}
];
const COOP_SHIRTS=[
 {id:'jacket',name:'Jaqueta'},{id:'tee',name:'Camiseta'},{id:'suit',name:'Terno'},{id:'inter',name:'Colorada (Inter)'},{id:'metal',name:'Banda de metal'},{id:'feroz',name:'Traço Feroz'}
];
// (1.36.2) acessório por cima da roupa
const COOP_ACCS=[{id:'none',name:'Nenhum'},{id:'blacknote',name:'The Black Note'}];
// '' = usa a cor do boneco (a da lista de cores da sala).
const COOP_HAT_COLORS=['','b81d24','3b3a9e','5a2d82','1f6b3a','d9a521','1b1820','e8e3d6','8a5a2e'];
const COOP_SHIRT_COLORS=['','b81d24','2e4fa8','1f6b3a','d9a521','5a2d82','2b2730','e8e3d6'];
const COOP_PANTS=['2f3344','3d5a8a','1b1a20','5b5a3a','8a6a44','e8e8e8','b81d24','4a2f5e'];
const COOP_SKINS=['c08c62','f0c8a0','e0a878','a8714a','7a4a2e','4e2f1e'];
const COOP_LOOK_DEFAULT={hat:'cap',hatColor:'',shirt:'jacket',shirtColor:'',pants:'2f3344',skin:'c08c62',acc:'none'};
// Só aceita o que existe nas listas (o que chega pela rede passa por aqui).
function coopCleanLook(l){
 const d=COOP_LOOK_DEFAULT,o=l&&typeof l==='object'?l:{};
 const pick=(v,list,def)=>list.includes(v)?v:def;
 return {
  hat:pick(o.hat,COOP_HATS.map(h=>h.id),d.hat),hatColor:pick(o.hatColor,COOP_HAT_COLORS,d.hatColor),
  shirt:pick(o.shirt,COOP_SHIRTS.map(s=>s.id),d.shirt),shirtColor:pick(o.shirtColor,COOP_SHIRT_COLORS,d.shirtColor),
  pants:pick(o.pants,COOP_PANTS,d.pants),skin:pick(o.skin,COOP_SKINS,d.skin),acc:pick(o.acc,COOP_ACCS.map(a=>a.id),d.acc)
 };
}
function coopLookOf(p){return p.lookClean&&p.lookClean.src===p.look?p.lookClean.v:(p.lookClean={src:p.look,v:coopCleanLook(p.look)}).v}
function coopSavedLook(){try{return coopCleanLook(JSON.parse(localStorage.getItem('hissCoopLook')||'null'))}catch{return {...COOP_LOOK_DEFAULT}}}
function coopChooseLook(key,value){
 const look=coopCleanLook({...coopSavedLook(),[key]:value});
 try{localStorage.setItem('hissCoopLook',JSON.stringify(look))}catch{}
 coopLookPreview.look=look;
 if(coop){
   const me=coopMe();if(me)me.look=look;
   if(coop.role==='host'){coopBroadcast(coopLobbyMsg());coopLobbyChanged()}
   else{coopSend({t:'look',l:look});coopLookUI()}
 }else coopLookUI();
}
function installCoopLook(){
 coopWrap('coopHandle',orig=>function(msg,from){
   if(msg.t==='look'){
     if(coop.role==='host'){const p=coopFind(from);if(p){p.look=coopCleanLook(msg.l);coopBroadcast(coopLobbyMsg());coopLobbyChanged()}}
     return;
   }
   return orig.apply(this,arguments);
 });
 coopWrap('coopLobbyChanged',orig=>function(){const r=orig.apply(this,arguments);coopLookUI();return r});
}

// ---------- Tela: escolhas + boneco girando ----------
const coopLookPreview={look:null,yaw:.5,drag:null,raf:0,last:0};
function coopLookSwatches(key,list,auto){
 const cur=coopLookPreview.look[key];
 return list.map(c=>{
   const on=cur===c,label=c?'Cor '+c:'Cor do boneco';
   return '<button type="button" class="coop-swatch'+(c?'':' auto')+(on?' on':'')+'" style="--c:#'+(c||auto)+'" data-look="'+key+'" data-v="'+c+'" aria-pressed="'+on+'" title="'+label+'" aria-label="'+label+'"></button>';
 }).join('');
}
function coopLookChoices(key,list){
 const cur=coopLookPreview.look[key];
 return list.map(o=>'<button type="button" class="coop-pick'+(cur===o.id?' on':'')+'" data-look="'+key+'" data-v="'+o.id+'" aria-pressed="'+(cur===o.id)+'">'+o.name+'</button>').join('');
}
function coopLookUI(){
 const box=$('coopLookOpts');if(!box)return;
 const L=coopLookPreview.look=coopMe()?.look?coopCleanLook(coopMe().look):coopSavedLook(),me=coopMe(),auto=me?.color||COOP_COLORS[0];
 const fixedHat=L.hat==='wizardRed'||L.hat==='none'||L.hat==='crown',fixedShirt=L.shirt==='inter'||L.shirt==='metal'||L.shirt==='feroz';
 const row=(label,inner,off)=>'<div class="look-row'+(off?' off':'')+'"><span>'+label+'</span><div>'+inner+'</div></div>';
 // (1.36) As escolhas ficam numa tela própria, com abas; na sala só um resumo e o botão Personalizar.
 const tab=coopLookPreview.tab||'hat',tabs=[['hat','CHAPÉU'],['shirt','ROUPA'],['pants','CALÇA'],['skin','PELE'],['acc','EXTRA']];
 const panes={hat:row('CHAPÉU',coopLookChoices('hat',COOP_HATS))+row('COR'+(fixedHat?' · não muda neste':''),coopLookSwatches('hatColor',COOP_HAT_COLORS,L.hat==='wizard'?'3b3a9e':auto),fixedHat),
  shirt:row('ROUPA',coopLookChoices('shirt',COOP_SHIRTS))+row('COR'+(fixedShirt?' · não muda nesta':''),coopLookSwatches('shirtColor',COOP_SHIRT_COLORS,auto),fixedShirt),
  pants:row('CALÇA',coopLookSwatches('pants',COOP_PANTS,'')),skin:row('PELE',coopLookSwatches('skin',COOP_SKINS,'')),acc:row('ACESSÓRIO',coopLookChoices('acc',COOP_ACCS))};
 const html='<div class="dress-tabs">'+tabs.map(([id,n])=>'<button type="button" class="dress-tab'+(tab===id?' on':'')+'" data-tab="'+id+'">'+n+'</button>').join('')+'</div><div class="dress-pane">'+panes[tab]+'</div>';
 if(box.dataset.html!==html){box.innerHTML=html;box.dataset.html=html}
 const nm=(list,id)=>(list.find(o=>o.id===id)||{}).name||'';
 const sum=$('coopLookSum');if(sum)sum.textContent=nm(COOP_HATS,L.hat)+' · '+nm(COOP_SHIRTS,L.shirt)+(L.acc&&L.acc!=='none'?' · '+nm(COOP_ACCS,L.acc):'');
 coopLookLoop();
}
// Desenha o boneco do jogo num canvas pequeno: gera as faces com o mesmo coopDrawAvatar, projeta e pinta
// do fundo pra frente (algoritmo do pintor), em baixa resolução pra ficar pixelado como o jogo.
function coopLookRender(cv,look,color,yaw){
 const g=cv.getContext('2d'),W=cv.width,H=cv.height,saved=layer,faces=[];
 const p={x:0,z:0,jump:0,yaw,pitch:-.05,weapon:0,packed:false,walk:0,speed:0,color,look,hp:100,maxHp:100};
 layer=faces;try{coopDrawAvatar(p)}catch(err){console.error('coop: prévia do visual',err)}finally{layer=saved}
 const D=5.2,f=H*1.75,cy=1.3,proj=([x,y,z])=>{const zz=D-z;return [W/2+x*f/zz,H*.5-(y-cy)*f/zz,zz]};
 const list=faces.map(fc=>{const v=fc.v.map(proj);let d=0;for(const q of v)d+=q[2];return {v,d:d/v.length,c:fc.col}});
 list.sort((a,b)=>b.d-a.d);
 g.clearRect(0,0,W,H);
 g.fillStyle='#0d0b13';g.beginPath();g.ellipse(W/2,H*.5+cy*f/D,W*.24,H*.035,0,0,TAU);g.fill();
 for(const q of list){
   const c=q.c;g.fillStyle='rgb('+(c&255)+','+(c>>8&255)+','+(c>>16&255)+')';
   g.beginPath();g.moveTo(q.v[0][0],q.v[0][1]);for(let i=1;i<q.v.length;i++)g.lineTo(q.v[i][0],q.v[i][1]);g.closePath();g.fill();
 }
}
function coopLookLoop(){
 if(coopLookPreview.raf)return;
 const tick=t=>{
   coopLookPreview.raf=0;
   const cv=$('coopLookView'),big=$('coopDressView'),dress=$('coopDress');
   if(!cv||$('coopPanel').hidden||$('coopLobby').hidden||!coopLookPreview.look){coopLookPreview.last=0;if(dress)dress.hidden=true;return}
   const dt=coopLookPreview.last?Math.min(.1,(t-coopLookPreview.last)/1000):0;coopLookPreview.last=t;
   if(!coopLookPreview.drag&&!matchMedia('(prefers-reduced-motion: reduce)').matches)coopLookPreview.yaw+=dt*.9;
   coopLookRender(cv,coopLookPreview.look,coopMe()?.color||COOP_COLORS[0],Math.PI+coopLookPreview.yaw);
   if(big&&dress&&!dress.hidden)coopLookRender(big,coopLookPreview.look,coopMe()?.color||COOP_COLORS[0],Math.PI+coopLookPreview.yaw);
   coopLookPreview.raf=requestAnimationFrame(tick);
 };
 coopLookPreview.raf=requestAnimationFrame(tick);
}
function installCoopLookUI(){
 $('coopOpts').insertAdjacentHTML('afterend',
  '<div id="coopLook" class="coop-opt"><small>TEU VISUAL · todo mundo na sala vê</small>'+
  '<div class="look-wrap"><canvas id="coopLookView" width="90" height="128" aria-label="Prévia do teu boneco"></canvas><div class="look-side"><b id="coopLookSum"></b><button type="button" id="coopDressBtn" class="coop-pick">Personalizar</button></div></div></div>');
 $('coopPanel').insertAdjacentHTML('beforeend','<div id="coopDress" hidden><div class="dress-box"><small>PERSONALIZAR · arrasta o boneco pra girar</small><div class="dress-body"><canvas id="coopDressView" width="150" height="214" aria-label="Teu boneco"></canvas><div id="coopLookOpts"></div></div><button type="button" id="coopDressDone" class="coop-pick on">Pronto</button></div></div>');
 $('coopDressBtn').onclick=()=>{$('coopDress').hidden=false;coopLookUI()};
 $('coopDressDone').onclick=()=>{$('coopDress').hidden=true};
 $('coopDress').addEventListener('click',e=>{if(e.target.id==='coopDress')$('coopDress').hidden=true});
 $('coopLookOpts').addEventListener('click',e=>{
   const t=e.target.closest('button[data-tab]');if(t){coopLookPreview.tab=t.dataset.tab;coopLookUI();return}
   const b=e.target.closest('button[data-look]');if(!b)return;
   coopChooseLook(b.dataset.look,b.dataset.v);
 });
 for(const cv of [$('coopLookView'),$('coopDressView')]){
 cv.addEventListener('pointerdown',e=>{coopLookPreview.drag={x:e.clientX,yaw:coopLookPreview.yaw};try{cv.setPointerCapture(e.pointerId)}catch{}});
 cv.addEventListener('pointermove',e=>{const d=coopLookPreview.drag;if(d)coopLookPreview.yaw=d.yaw+(e.clientX-d.x)*.02});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,()=>{coopLookPreview.drag=null});
 }
}
