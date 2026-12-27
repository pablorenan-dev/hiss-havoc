'use strict';
// ---- (1.37) Controles, Arsenal e Itens dentro de Configurações ----
// Antes isso tudo ficava na tela "Controles e arsenal", um texto corrido da primeira versão do jogo, com dicas
// e números velhos. Agora são abas das Configurações, no mesmo estilo das outras:
//   Controles -> o que já tinha (sensibilidade, eixo Y, atalhos editáveis) e embaixo o que não muda de tecla;
//   Arsenal   -> cada arma com o desenho do próprio modelo 3D do jogo, o pente e o que o Pack-a-Punch faz;
//   Itens     -> bebidas e máquinas com o preço e o efeito, e os power-ups que as cobras derrubam.
// Os nomes, pentes, preços e textos saem dos dados do jogo (guns, specials, offers, dropKinds), então não
// ficam velhos de novo quando uma arma ou um preço mudar.

// O que não está nos atalhos editáveis (mouse, toque e teclas fixas).
// As combinações usam as teclas que estiverem nos atalhos (se tu trocar o dash, muda aqui também).
function cfgFixedKeys(){
 const names={Space:'Espaço',ShiftLeft:'Shift',ShiftRight:'Shift',ControlLeft:'Ctrl',ControlRight:'Ctrl',AltLeft:'Alt',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
 const k=a=>{const c=(typeof bindCode==='function'&&bindCode(a))||'';return names[c]||c.replace(/^Key|^Digit/,'')||a};
 return [['Atirar','Clique esquerdo'],['Mirar','Segura o direito'],['Pausar','P ou Esc'],
  ['Impulso',k('dash')+', '+k('slide')+' e '+k('dash')+' na mesma direção'],['Manter a velocidade',k('jump')+' de novo ao pousar']];
}
// Uma linha curta do que cada arma faz (na ordem de guns). O resto (pente, PaP) vem dos dados.
const CFG_GUN_INFO=[
 'Semiautomática. É a arma com que tu começa.',
 'Automática e leve, dispara rápido.',
 'Espingarda de dois canos. De perto mata na hora e espalha estilhaços num cone.',
 'Automática, de tiro médio e pouco coice.',
 'Atravessa até três cobras e ignora blindagem.',
 'Tiro de plasma que explode em área.',
 'Bala pesada que atravessa duas cobras.',
 'Cinco chumbos por tiro, com bom alcance.',
 'Pente grande e recarga longa. Deixa a corrida um pouco mais lenta.',
 'O virote solta um campo elétrico que fere e segura as cobras.',
 'Lança-chamas de curto alcance. As cobras saem queimando e passam o fogo pras vizinhas.',
 'Serras teleguiadas que cortam uma cobra atrás da outra e ricocheteiam.'
];
// Corpo a corpo e lançáveis, que não estão em guns.
const CFG_MELEE=[
 ['Faca','Corta as cobras num cone à frente. Na hora certa, rebate o bote (parry).'],
 ['Chute','Empurra as cobras pra longe.'],
 ['Granada','Explode em área. A reserva enche entre as ondas.']
];
const CFG_DROP_INFO={ammo:'Enche a reserva de todas as armas e as granadas.',insta:'Qualquer tiro mata, por 15 s.',double:'Pontos em dobro, por 30 s.',freeze:'As cobras param, por 8 s.',nuke:'Elimina as cobras do mapa e dá +400.'};

function cfgEsc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function cfgFixedKeysHtml(){
 return '<div class="cfg-fixed">'+cfgFixedKeys().map(([a,k])=>'<div><span>'+cfgEsc(a)+'</span><b>'+cfgEsc(k)+'</b></div>').join('')+'</div>';
}
function cfgArsenalHtml(){
 const cards=guns.map((g,i)=>'<div class="cfg-gun" style="--c:#'+g.color+'"><canvas class="cfg-gun-pic" width="120" height="56" data-gun="'+i+'" aria-hidden="true"></canvas>'+
  '<div class="cfg-gun-txt"><b>'+cfgEsc(g.name)+'</b><small>'+cfgEsc(CFG_GUN_INFO[i]||'')+'</small>'+
  '<em><i>PENTE '+(i===2?2:g.cap)+'</i>'+(specials[i]?'<i class="pap">PACK-A-PUNCH · '+cfgEsc(specials[i])+'</i>':'')+'</em></div></div>').join('');
 const melee=CFG_MELEE.map(([n,d])=>'<div class="cfg-gun mini"><div class="cfg-gun-txt"><b>'+n+'</b><small>'+d+'</small></div></div>').join('');
 return '<div class="cfg-guns">'+cards+'</div><h4 class="cfg-sub">CORPO A CORPO E GRANADA</h4><div class="cfg-guns">'+melee+'</div>';
}
function cfgItemsHtml(){
 const icon=id=>typeof hudIcon==='function'&&HUD_PERK_ICON[id]?hudIcon(HUD_PERK_ICON[id]):'';
 const list=[];
 offers.forEach((o,i)=>{if(!o||!o.cost||i>10)return;const col=(typeof brews!=='undefined'&&brews[i]?.color)||'c5ff75';
   list.push('<div class="cfg-item" style="--c:#'+col+'"><span class="cfg-ic">'+(icon(i)||'<b class="cfg-q">?</b>')+'</span><div><b>'+cfgEsc(o.name)+'</b><small>'+cfgEsc(o.desc||'')+'</small></div><i>'+o.cost.toLocaleString('pt-BR')+'</i></div>')});
 const pap='<div class="cfg-item" style="--c:#b07cff"><span class="cfg-ic">'+(typeof hudIcon==='function'?hudIcon('bullets'):'')+'</span><div><b>Pack-a-Punch</b><small>Melhora a arma na mão e enche a munição. O que cada arma ganha está no Arsenal.</small></div><i>'+(typeof packCost!=='undefined'?packCost:4500).toLocaleString('pt-BR')+'</i></div>';
 const drops=Object.entries(typeof dropKinds!=='undefined'?dropKinds:{}).map(([k,d])=>'<div class="cfg-item drop" style="--c:#'+d.color+'"><span class="cfg-ic">'+(typeof hudIcon==='function'?hudIcon({ammo:'ammo',insta:'skull',double:'double',freeze:'freeze',nuke:'nuke'}[k]||'ammo'):'')+'</span><div><b>'+cfgEsc(String(d.label).replace(/^[^A-Za-zÀ-ú]+/,''))+'</b><small>'+cfgEsc(CFG_DROP_INFO[k]||'')+'</small></div></div>').join('');
 return '<h4 class="cfg-sub">BEBIDAS E MÁQUINAS</h4><div class="cfg-items">'+list.join('')+pap+'</div><h4 class="cfg-sub">POWER-UPS</h4><div class="cfg-items">'+drops+'</div>';
}
// Desenha o modelo da arma (o mesmo da mão e do Co-op) de lado, um pouco de três quartos, pixelado.
function cfgDrawGunPics(){
 if(typeof coopGunGeom!=='function')return;
 for(const cv of document.querySelectorAll('#settings canvas[data-gun]')){
   const g=coopGunGeom(+cv.dataset.gun,false);if(!g||!g.ok)continue;
   const ctx=cv.getContext('2d'),W=cv.width,H=cv.height,yw=.42,cs=Math.cos(yw),sn=Math.sin(yw);
   const pts=g.faces.map(f=>f.v.map(([x,y,z])=>[z*cs+x*sn,-y,x*cs-z*sn]));
   let lo=[1e9,1e9],hi=[-1e9,-1e9];for(const f of pts)for(const p of f){lo[0]=Math.min(lo[0],p[0]);lo[1]=Math.min(lo[1],p[1]);hi[0]=Math.max(hi[0],p[0]);hi[1]=Math.max(hi[1],p[1])}
   const s=Math.min((W-10)/(hi[0]-lo[0]),(H-8)/(hi[1]-lo[1])),ox=(W-(hi[0]-lo[0])*s)/2-lo[0]*s,oy=(H-(hi[1]-lo[1])*s)/2-lo[1]*s;
   const list=pts.map((f,i)=>({v:f,d:f.reduce((a,p)=>a+p[2],0)/f.length,c:g.faces[i].col})).sort((a,b)=>a.d-b.d);
   ctx.clearRect(0,0,W,H);
   for(const q of list){const c=q.c;ctx.fillStyle=typeof c==='number'?'rgb('+(c&255)+','+(c>>8&255)+','+(c>>16&255)+')':'#'+c;
     ctx.beginPath();q.v.forEach((p,k)=>k?ctx.lineTo(p[0]*s+ox,p[1]*s+oy):ctx.moveTo(p[0]*s+ox,p[1]*s+oy));ctx.closePath();ctx.fill()}
 }
}
