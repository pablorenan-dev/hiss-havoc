// Campanha · inventário dos artefatos (tecla I, ou tocar no painel de itens no celular).
// Só os itens da história: chave, garrafas, Coração do Guardião, Necronomicon, pêndulo, cálices, página e diário.
// Cada um é um modelo 3D pequeno girando, desenhado com o mesmo tipo de caixa e prisma da chave do HUD.
// Inspecionar abre o item grande: o mouse (ou as setas) gira, a roda (ou + e −) aproxima.
let campInv=null;

// ---- Malhas: caixas e prismas (cilindros de poucos lados), já com a cor de cada face ----
function invBox(m,x,y,z,w,h,d,col){
 const X=[x-w/2,x+w/2],Y=[y-h/2,y+h/2],Z=[z-d/2,z+d/2],v=(i,j,k)=>[X[i],Y[j],Z[k]];
 m.push({p:[v(0,0,0),v(0,1,0),v(0,1,1),v(0,0,1)],col},{p:[v(1,0,0),v(1,0,1),v(1,1,1),v(1,1,0)],col},
   {p:[v(0,0,0),v(0,0,1),v(1,0,1),v(1,0,0)],col},{p:[v(0,1,0),v(1,1,0),v(1,1,1),v(0,1,1)],col},
   {p:[v(0,0,0),v(1,0,0),v(1,1,0),v(0,1,0)],col},{p:[v(0,0,1),v(0,1,1),v(1,1,1),v(1,0,1)],col});
}
// Prisma de n lados de y0 até y1 (r0 embaixo, r1 em cima). axis 'z' deita ele (pra discos e moedas).
function invCyl(m,x,y0,z,r0,y1,r1,n,col,axis='y'){
 const put=(px,py,pz)=>axis==='z'?[x+px,pz,z+py]:[x+px,py,z+pz];
 const ring=(y,r)=>Array.from({length:n},(_,k)=>{const a=k*TAU/n;return [Math.cos(a)*r,y,Math.sin(a)*r]});
 const A=ring(y0,r0),B=ring(y1,r1),nn=(a,b)=>axis==='z'?[a,0,b]:[a,b,0];
 for(let k=0;k<n;k++){const j=(k+1)%n,a=(k+.5)*TAU/n,c=Math.cos(a),s=Math.sin(a);
   m.push({p:[put(...A[k]),put(...A[j]),put(...B[j]),put(...B[k])],col})}
 m.push({p:A.slice().reverse().map(q=>put(...q)),col},{p:B.map(q=>put(...q)),col});
}
// Normal certa de cada face, a partir dos próprios cantos (assim os prismas deitados acendem certo também).
function invFixNormals(m){
 for(const f of m){const [a,b,c]=f.p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;f.n=n.map(q=>q/l)}
 return m;
}
const invModels={
 key(){const m=[];campKeyParts.forEach((list,i)=>{if(camp.key>i)for(const b of list)invBox(m,b.x,b.y,b.z,b.w,b.h,b.d,i===0?'cdaa5a':'e6c460')});return m},
 bottles(){const m=[],left=campBottlesLeft(),have=campBottlesHave();
   for(let i=0;i<have;i++){const x=(i-(have-1)/2)*.62,full=i<left;
     invCyl(m,x,-.7,0,.22,.1,.22,8,full?'7a1018':'4a4a52');invCyl(m,x,.1,0,.22,.3,.09,8,full?'8a2028':'5a5a62');
     invCyl(m,x,.3,0,.08,.55,.08,8,'b8c0c8');invCyl(m,x,.55,0,.1,.66,.1,8,'6a4a2a')}
   return m},
 heart(){const m=[];
   invCyl(m,0,-.75,0,.05,-.1,.55,7,'a01828');invCyl(m,0,-.1,0,.55,.25,.5,7,'b82030');
   for(const s of [-1,1])invCyl(m,s*.26,.25,0,.3,.55,.12,7,'c02838');
   invCyl(m,.06,.3,0,.12,.85,.08,6,'5a7486');invCyl(m,-.14,.4,.1,.08,.75,.05,6,'6e8a9c');invBox(m,.18,-.25,.4,.16,.16,.16,'8ab0c8');return m},
 necro(){const m=[];invBox(m,0,0,0,1.3,.3,1.7,'4a3026');invBox(m,.04,0,0,1.2,.22,1.6,'d8c8a0');invBox(m,-.66,0,0,.08,.32,1.7,'2e1c16');
   invBox(m,0,.17,-.12,.5,.03,.22,'c9a048');invBox(m,0,.19,-.12,.05,.03,.2,'0a0604');invBox(m,0,.16,.42,.5,.03,.05,'2a1410');
   for(const [x,z] of [[-.58,-.78],[.58,-.78],[-.58,.78],[.58,.78]])invBox(m,x,.17,z,.18,.04,.18,'5a4a3a');
   for(let k=0;k<6;k++)invBox(m,.67,0,-.7+k*.28,.06,.26,.1,'8a8478');return m},
 pendulo(){const m=[];invBox(m,0,.35,0,.06,1.3,.06,'c9a048');invCyl(m,0,-.06,-.45,.42,.06,.42,10,'d8b858','z');invCyl(m,0,-.08,-.45,.3,.08,.3,10,'b89838','z');invBox(m,0,1.02,0,.2,.08,.1,'8a6a2a');return m},
 prata(){return invChalice('c8ccd8','9aa0b0')},
 osso(){return invChalice('e8dcc0','b8a888')},
 ouro(){return invChalice('d8b858','a88a38')},
 pagina(){const m=[];invBox(m,0,0,0,1.1,.02,1.4,'d8ccb0');for(let k=0;k<7;k++)invBox(m,-.05,.015,-.5+k*.15,.8-(k%3)*.12,.01,.03,'5a4a3a');invBox(m,.5,.02,.62,.12,.01,.14,'c8b898');return m},
 diario(){const m=[];invBox(m,0,0,0,1,.24,1.3,'7a1018');invBox(m,.03,0,0,.92,.18,1.24,'e8dcc0');invBox(m,-.5,0,0,.06,.26,1.3,'5a0a10');invBox(m,0,.13,0,.3,.02,.3,'c9a048');invBox(m,.5,0,0,.06,.1,.2,'c9a048');return m},
 // (1.34) Fita cassete: casca, etiqueta com faixa vermelha, janela com os dois carretéis de fita marrom, recorte de baixo e parafusos.
 tapes(){const m=[];invBox(m,0,0,0,1.4,.88,.18,'2a2a32');invBox(m,0,.22,.1,1.2,.3,.02,'e8dcc0');invBox(m,0,.3,.115,1.2,.05,.01,'b8302a');
  for(let k=0;k<3;k++)invBox(m,-.25+k*.18,.17,.115,.12+k*.04,.02,.01,'5a4a3a');
  invBox(m,0,-.02,.1,.82,.26,.02,'101016');
  for(const x of [-.3,.3]){invCyl(m,x,.08,0,x<0?.17:.11,.1,x<0?.17:.11,12,'5a3a22','z');invCyl(m,x,.09,0,.07,.12,.07,8,'e8e8ec','z');invCyl(m,x,.1,0,.03,.13,.03,6,'15151a','z')}
  invBox(m,0,-.36,.1,.7,.14,.03,'3a3a44');for(const x of [-.2,.2])invBox(m,x,-.36,.12,.08,.08,.01,'15151a');
  for(const [x,y] of [[-.62,.36],[.62,.36],[-.62,-.36],[.62,-.36],[0,-.3]])invBox(m,x,y,.1,.06,.06,.02,'8a8a92');return m},
 part(){const m=[];invBox(m,0,0,0,1.2,.36,.36,'5a6a7a');invBox(m,.7,0,0,.2,.5,.5,'3a4a5a');invCyl(m,-.6,-.15,0,.12,.15,.12,8,'8a9aaa','z');invBox(m,0,.26,0,.5,.16,.2,'c9a048');return m}
};
function invChalice(col,dark){const m=[];invCyl(m,0,-.8,0,.42,-.7,.42,10,dark);invCyl(m,0,-.7,0,.1,.1,.08,8,col);invCyl(m,0,.1,0,.08,.25,.3,10,col);invCyl(m,0,.25,0,.3,.75,.5,10,col);invCyl(m,0,.7,0,.5,.76,.46,10,dark);return m}

// ---- Lista do que o jogador carrega agora ----
function campInvItems(){
 const S=camp.sc,out=[];
 const add=(id,name,desc,extra={})=>out.push({id,name,desc,...extra});
 if(camp.key>0&&!camp.keySpent)add('key',camp.key>=4?'Chave da cripta':'Chave velha da Naja · '+camp.key+'/4','Ferro escuro, com dentes que não são de ferro. Cada chefe deixou um.');
 if(campBottlesHave())add('bottles','Garrafas de sangue · '+campBottlesLeft()+'/'+campBottlesHave(),'Sangue grosso, quase preto, numa garrafa de vidro. Quando a vida acaba, ele devolve.');
 if(camp.heart)add('heart','Coração do Guardião','Ainda bate. Racha um cristal por dentro cada vez que segura um golpe por ti, e se fecha de novo depois de um tempo.');
 if(S?.items.has('necro'))add('necro','Necronomicon','Pele costurada, dentes de metal, um olho que não pisca. As páginas falam da Mãe das Escamas e da casa do Conde.',{read:true});
 if(S?.items.has('pendulo'))add('pendulo','Pêndulo do relógio','Um disco de latão numa haste comprida. Estava pregado num caixão pequeno.');
 if(S?.items.has('prata'))add('prata','Cálice de prata','Pesado, com uma lua gravada no pé.');
 if(S?.items.has('osso'))add('osso','Cálice de osso','Feito de osso, com um sol gravado na borda.');
 if(S?.items.has('ouro'))add('ouro','Cálice de ouro','Pesado, com uma estrela gravada. Estava deitado num caixão do salão.');
 if(S?.items.has('pagina'))add('pagina','Página do diário','"Papai diz que eu nasci quando o sino bateu nove vezes, e a lua já ia pela metade da hora. Por isso o relógio dele nunca mais andou."');
 if(S?.items.has('diario'))add('diario','Diário da Filha','"Papai esconde a escada da torre atrás daquilo que eu bebo toda noite. Ele acha que eu não sei ler as lombadas."');
 if(camp.partOwned&&camp.partWeapon<0)add('part','Estabilizador','Uma peça de arma, fria e pesada. Encaixa numa arma na bancada.');
 if(camp.tapes?.size){const heard=campTapes.filter(t=>camp.tapes.has(t.id));add('tapes','Gravações · '+heard.length+'/'+campTapes.length,heard.map(t=>t.text).join('\n\n'))}
 return out;
}

// ---- Desenho: projeta as faces, ordena pela profundidade e pinta com luz simples ----
function invDraw(g,W,H,mesh,yaw,tilt,zoom,glow=0){
 g.clearRect(0,0,W,H);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),scale=W*.3*zoom;
 const tr=([x,y,z])=>{const x1=x*cy+z*sy,z1=-x*sy+z*cy,y1=y*ct-z1*st,z2=y*st+z1*ct,p=4/(4+z2);return [W/2+x1*scale*p,H/2-y1*scale*p,z2]};
 const faces=[];
 for(const f of mesh){
   // A face vale dos dois lados: a normal vira pro lado da câmera, e a ordem de pintura cuida do resto.
   const [nx0,ny0,nz0]=f.n;let nx=nx0*cy+nz0*sy,nz=-nx0*sy+nz0*cy,ny=ny0*ct-nz*st,nz2=ny0*st+nz*ct;
   if(nz2>0){nx=-nx;ny=-ny;nz2=-nz2}
   const pts=f.p.map(tr);faces.push({pts,depth:Math.max(...pts.map(q=>q[2]))*.5+pts.reduce((s,q)=>s+q[2],0)/pts.length*.5,light:Math.max(0,-nx*.45+ny*.65-nz2*.6),col:f.col});
 }
 faces.sort((a,b)=>b.depth-a.depth);
 for(const f of faces){
   const n=parseInt(f.col,16),k=.38+.72*f.light+glow;
   g.fillStyle=`rgb(${Math.min(255,(n>>16)*k)|0},${Math.min(255,(n>>8&255)*k)|0},${Math.min(255,(n&255)*k)|0})`;
   g.beginPath();f.pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill();
 }
}

// ---- Tela do inventário ----
function invEnsureDom(){
 if($('campInv'))return;
 document.body.insertAdjacentHTML('beforeend','<div id="campInv" hidden><div class="inv-box"><div class="inv-head">ARTEFATOS</div><div id="invGrid"></div><div id="invLook" hidden><canvas id="invBig" width="150" height="150"></canvas><div class="inv-txt"><b id="invName"></b><p id="invDesc"></p><div id="invActs"></div></div></div><div class="inv-keys" id="invKeys"></div></div></div>');
 $('campInv').addEventListener('pointerdown',e=>{
   if(!campInv)return;e.stopPropagation();
   const slot=e.target.closest('[data-i]');
   if(slot){const i=+slot.dataset.i;if(campInv.look&&campInv.sel===i)return;campInv.sel=i;invInspect(true);return}
   const act=e.target.closest('[data-a]')?.dataset.a;
   if(act==='read')invRead();else if(act==='back')invInspect(false);else if(act==='close')campInvClose();
   else if(campInv.look){campInv.drag={x:e.clientX,y:e.clientY}}
 });
 window.addEventListener('pointermove',e=>{if(!campInv?.drag)return;invSpin(e.clientX-campInv.drag.x,e.clientY-campInv.drag.y);campInv.drag={x:e.clientX,y:e.clientY}});
 window.addEventListener('pointerup',()=>{if(campInv)campInv.drag=null});
 // a roda em cima do texto rola o texto; no modelo, aproxima
 $('campInv').addEventListener('wheel',e=>{if(!campInv?.look)return;if(e.target.closest?.('.inv-txt'))return;e.preventDefault();invZoom(e.deltaY<0?1:-1)},{passive:false});
}
function invSpin(dx,dy){campInv.yaw+=dx*.012;campInv.tilt=clamp(campInv.tilt+dy*.01,-1.3,1.3);campInv.auto=false}
function invZoom(d){campInv.zoom=clamp(campInv.zoom*(d>0?1.15:1/1.15),.6,2.6)}
function campInvOpen(){
 if(!camp.on||campInv||campCut||necro||mode!=='live')return;
 invEnsureDom();
 campInv={items:campInvItems(),sel:0,look:false,yaw:0,tilt:-.45,zoom:1,auto:true,meshes:{}};
 held=touchFire=false;keys={};aimed=false;
 $('campInv').hidden=false;document.body.classList.add('inv-open');
 // (1.36) solta o mouse: com ele preso o texto das gravações não rolava (a roda só aproximava o modelo)
 campInv.relock=!!document.pointerLockElement;if(document.pointerLockElement)document.exitPointerLock();
 invRenderList();sound(300,.06,'triangle');sound(180,.12,'sine');
 requestAnimationFrame(invFrame);
}
function campInvClose(){if(!campInv)return;const relock=campInv.relock;campInv=null;if(relock&&mode==='live'&&typeof lockPointer==='function')lockPointer();$('campInv').hidden=true;document.body.classList.remove('inv-open');keys={};held=false;sound(220,.06,'triangle')}
function invMesh(id){return campInv.meshes[id]??=invFixNormals(invModels[id]())}
function invRenderList(){
 const it=campInv.items;
 $('invGrid').innerHTML=it.length?it.map((x,i)=>'<button type="button" class="inv-slot'+(i===campInv.sel?' sel':'')+'" data-i="'+i+'"><canvas width="48" height="48"></canvas><span>'+x.name+'</span></button>').join(''):'<p class="inv-empty">Nada ainda.</p>';
 $('invKeys').textContent=campInv.look?'Arraste ou setas giram · + − aproxima · roda ou PgDn rola o texto · Esc volta':'Setas escolhem · E inspeciona · I fecha';
}
function invInspect(on){
 if(!campInv.items.length)return;
 campInv.look=on;$('invLook').hidden=!on;$('invGrid').hidden=on;
 if(on){const x=campInv.items[campInv.sel];campInv.yaw=-.6;campInv.tilt=-.45;campInv.zoom=1;campInv.auto=true;
   $('invName').textContent=x.name;$('invDesc').textContent=x.desc;
   $('invActs').innerHTML=(x.read?'<button type="button" data-a="read">Ler · E</button>':'')+'<button type="button" data-a="back">Voltar · Esc</button>';
   sound(420,.05,'triangle')}
 invRenderList();
}
function invRead(){campInvClose();necroOpen(null)}
function invFrame(){
 if(!campInv)return;
 const t=performance.now()/1000;
 if(campInv.look){
   if(campInv.auto)campInv.yaw+=.012;
   const x=campInv.items[campInv.sel],cv=$('invBig');
   invDraw(cv.getContext('2d'),cv.width,cv.height,invMesh(x.id),campInv.yaw,campInv.tilt,campInv.zoom,x.id==='heart'?.12*Math.max(0,Math.sin(t*6)):0);
 }else{
   document.querySelectorAll('#invGrid canvas').forEach((cv,i)=>{const x=campInv.items[i];if(x)invDraw(cv.getContext('2d'),48,48,invMesh(x.id),t*(i===campInv.sel?1.6:.7)+i,-.45,i===campInv.sel?1.35:1.2)});
 }
 requestAnimationFrame(invFrame);
}

function installInventoryHooks(wrapG){
 window.addEventListener('keydown',e=>{
   if(necro||campCut)return;
   if(!campInv){if(e.code==='KeyI'&&!e.repeat&&camp.on&&mode==='live'){e.preventDefault();e.stopImmediatePropagation();campInvOpen()}return}
   e.preventDefault();e.stopImmediatePropagation();
   const n=campInv.items.length,cols=4;
   if(campInv.look){
     if(['Escape','Backspace','KeyQ'].includes(e.code))invInspect(false);
     else if(e.code==='KeyI'||e.code==='Tab')campInvClose();
     else if((e.code==='KeyE'||e.code==='Enter')&&campInv.items[campInv.sel]?.read)invRead();
     else if(['ArrowLeft','KeyA'].includes(e.code))invSpin(-14,0);else if(['ArrowRight','KeyD'].includes(e.code))invSpin(14,0);
     else if(['ArrowUp','KeyW'].includes(e.code))invSpin(0,-14);else if(['ArrowDown','KeyS'].includes(e.code))invSpin(0,14);
     else if(['PageDown','PageUp'].includes(e.code)){const t=document.querySelector('#campInv .inv-txt p');if(t)t.scrollTop+=(e.code==='PageDown'?1:-1)*t.clientHeight*.8}
     else if(['Equal','NumpadAdd'].includes(e.code))invZoom(1);else if(['Minus','NumpadSubtract'].includes(e.code))invZoom(-1);
     return;
   }
   if(e.repeat&&!e.code.startsWith('Arrow'))return;
   if(['KeyI','Escape','Tab','KeyQ'].includes(e.code))campInvClose();
   else if((e.code==='KeyE'||e.code==='Enter'||e.code==='Space')&&n)invInspect(true);
   else if(n&&['ArrowRight','KeyD'].includes(e.code)){campInv.sel=(campInv.sel+1)%n;invRenderList();sound(500,.03,'square')}
   else if(n&&['ArrowLeft','KeyA'].includes(e.code)){campInv.sel=(campInv.sel+n-1)%n;invRenderList();sound(500,.03,'square')}
   else if(n&&['ArrowDown','KeyS'].includes(e.code)){campInv.sel=Math.min(n-1,campInv.sel+cols);invRenderList()}
   else if(n&&['ArrowUp','KeyW'].includes(e.code)){campInv.sel=Math.max(0,campInv.sel-cols);invRenderList()}
 },true);
 window.addEventListener('keyup',e=>{if(campInv)e.stopImmediatePropagation()},true);
 // Com o ponteiro preso, o próprio movimento do mouse gira o item na inspeção; clique não atira.
 window.addEventListener('mousemove',e=>{if(campInv?.look&&document.pointerLockElement)invSpin(e.movementX,e.movementY)},true);
 window.addEventListener('mousedown',e=>{if(campInv&&!e.target.closest?.('#campInv')){e.preventDefault();e.stopImmediatePropagation();if(campInv.look&&e.button===2)invInspect(false)}},true);
 window.addEventListener('wheel',e=>{if(campInv?.look&&document.pointerLockElement){const t=document.querySelector('#campInv .inv-txt p');if(t&&t.scrollHeight>t.clientHeight)t.scrollTop+=e.deltaY;else invZoom(e.deltaY<0?1:-1)}},{passive:true});
 // No celular: tocar no painel de itens (canto de cima) abre o inventário.
 document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.target.closest?.('#campFrags'))campInvOpen()});
 wrapG('update',orig=>function(){if(campInv)return;return orig.apply(this,arguments)});
 wrapG('look',orig=>function(){if(campInv)return;return orig.apply(this,arguments)});
 // soltar o mouse ao abrir o inventário não pausa o jogo (é o próprio inventário que solta)
 wrapG('setMode',orig=>function(m){if(campInv&&m==='paused'&&!document.pointerLockElement)return;if(campInv&&m!=='live')campInvClose();return orig.apply(this,arguments)});
}
