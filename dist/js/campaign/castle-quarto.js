// ---- (1.33) Quarto da Filha do Drácula ----
// O quarto ganhou cara de quarto: tapete, guarda-roupa, manequim com vestido, mesinha de chá, criado-mudo
// e quatro retratos dela em idades diferentes. Em cima do criado-mudo, uma caixinha de música com quatro
// tambores (lua, rosa, morcego e gota). A ordem certa está nos retratos: em cada um ela segura um desses
// símbolos, e embaixo de cada retrato há uma prateleirinha com de uma a quatro velas acesas. Na ordem das
// velas (1, 2, 3, 4) os símbolos abrem a caixinha, e dentro dela está a chave em forma de rosa que destranca
// o alçapão no alto da escada da torre. Nenhum texto diz isso: só os retratos, as velas e a fechadura.
const qtSymbols=['lua','rosa','morcego','gota'];
// retratos: posição na parede, para onde olham e o símbolo (as velas são sorteadas, ver qtCandles)
const qtPortraits=[
 {x:23.94,z:-545.4,nx:-1,nz:0,sym:'lua'},
 {x:14.2,z:-534.06,nx:0,nz:-1,sym:'rosa'},
 {x:19.4,z:-534.06,nx:0,nz:-1,sym:'morcego'},
 {x:14.6,z:-553.94,nx:0,nz:1,sym:'gota'}
];
// (1.35) As velas de cada retrato são sorteadas a cada partida; a resposta sai delas.
function qtCandles(S){if(!S.qtCandles){const c=[1,2,3,4];for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[c[i],c[j]]=[c[j],c[i]]}S.qtCandles=c}return S.qtCandles}
function qtAnswerFor(S){const c=qtCandles(S);return qtPortraits.map((p,i)=>({p,n:c[i]})).sort((a,b)=>a.n-b.n).map(o=>qtSymbols.indexOf(o.p.sym))}
function qtStartDials(S){const a=qtAnswerFor(S);return a.map((d,i)=>(d+1+i%3)%4)}
const qtBox={x:21.7,z:-552.85};
let musicBox=null;

// Desenha um retângulo numa parede: u vai ao longo da parede, v pra cima. (x,z) é o meio, y o centro.
function qtWallQuad(p,u,y,w,h,col,shade=1,off=0){
 const tx=-p.nz,tz=p.nx,ox=p.x+p.nx*off,oz=p.z+p.nz*off;
 const a=[ox+tx*(u-w/2),oz+tz*(u-w/2)],b=[ox+tx*(u+w/2),oz+tz*(u+w/2)];
 face([[a[0],y-h/2,a[1]],[b[0],y-h/2,b[1]],[b[0],y+h/2,b[1]],[a[0],y+h/2,a[1]]],col,shade);
}
// Símbolo pequeno pintado no retrato (ela segurando na frente do vestido).
function qtSymbolOnWall(p,sym,y,off,k=1.8){
 const Q=(u,yy,w,h,col,o)=>qtWallQuad(p,u*k,y+(yy-y)*k,w*k,h*k,col,1,o);
 if(sym==='lua'){
   // (1.34) Meia-lua de verdade, em quadradinhos (antes eram dois retângulos e parecia um livro).
   const n=12,R=.11,c=R*2/n;
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
     const u=-R+(i+.5)*c,v=-R+(j+.5)*c;
     if(u*u+v*v>R*R||(u-.055)**2+(v-.03)**2<(R*.85)**2)continue;
     Q(u,y+v,c+.002,c+.002,(u+v)<-.05?'fff4d8':'e8dcc0',off);
   }
   Q(.05,y+.07,.012,.012,'fff8e8',off+.001);Q(.075,y-.06,.01,.01,'fff8e8',off+.001);
 }
 else if(sym==='rosa'){Q(0,y,.16,.16,'c01830',off);Q(0,y,.07,.07,'7a0818',off+.002);Q(0,y-.17,.03,.2,'3a6a2a',off)}
 else if(sym==='morcego'){Q(0,y,.08,.12,'0e0a10',off);for(const s of [-1,1]){Q(s*.1,y+.02,.12,.06,'0e0a10',off);Q(s*.17,y-.01,.06,.05,'0e0a10',off)}}
 else{Q(0,y-.03,.14,.14,'a00818',off);Q(0,y+.07,.08,.08,'a00818',off);Q(0,y+.13,.03,.05,'a00818',off)}
}
function scBuildQuarto(){
 // tapete grande com barra dourada
 ground(17.2,-544,6.2,8.6,'c9a048',.009,true);ground(17.2,-544,5.9,8.3,'4a0a18',.011,true);ground(17.2,-544,4.6,7,'5a0e1e',.012,true);
 for(let k=0;k<5;k++)ground(17.2,-547.2+k*1.6,.5,.5,'8a6a2a',.013,true);
 // guarda-roupa na parede oeste, longe da porta
 box(11.1,0,-550.6,.9,3,2,'2a1610');box(11.1,3,-550.6,1,.14,2.1,'3a2018');box(11.55,.2,-551.1,.02,2.6,.92,'3a2418');box(11.55,.2,-550.1,.02,2.6,.92,'3a2418');
 for(const z of [-550.72,-550.48])box(11.58,1.4,z,.03,.24,.04,'d8b058');
 blockers.push(hitbox(11.1,-550.6,.9,2,3));
 // manequim com vestido vermelho perto do guarda-roupa
 box(11.6,0,-537.4,.5,.06,.5,'2a1a14');box(11.6,.06,-537.4,.05,.6,.05,'2a1a14');
 face(Array.from({length:10},(_,i)=>{const a=i*TAU/10;return [11.6+Math.cos(a)*.42,.66,-537.4+Math.sin(a)*.42]}),'5a0a14',1);
 blob(11.6,1.05,-537.4,.32,.42,.3,'7a0c1a',10,5);blob(11.6,1.5,-537.4,.18,.2,.15,'7a0c1a',8,4);blob(11.6,1.74,-537.4,.08,.08,.08,'d8ccc0',6,3);
 blockers.push(hitbox(11.6,-537.4,.7,.7,1.8));
 // mesinha de chá com duas cadeiras e as xícaras
 box(15.6,0,-537.2,1,.66,1,'3a2418');box(15.6,.66,-537.2,1.1,.05,1.1,'4a2e1a');
 for(const [dx,dz] of [[-.2,-.15],[.22,.18]]){box(15.6+dx,.71,-537.2+dz,.14,.07,.14,'e8e0d8');box(15.6+dx,.78,-537.2+dz,.1,.01,.1,'6a0a14')}
 box(15.6,.71,-537.2,.18,.18,.18,'e8e0d8');box(15.6,.89,-537.2,.06,.04,.06,'d8b058');
 for(const dx of [-.95,.95]){box(15.6+dx,0,-537.2,.5,.45,.5,'2a1610');box(15.6+dx,.45,-537.2+(dx>0?.22:-.22)*0,.5,.9,.08,'2a1610')}
 blockers.push(hitbox(15.6,-537.2,2.4,1.1,.9));
 // criado-mudo e a caixinha de música
 box(qtBox.x,0,qtBox.z,.62,.7,.62,'2a1610');box(qtBox.x,.7,qtBox.z,.7,.04,.7,'3a2018');box(qtBox.x,.32,qtBox.z+.315,.4,.18,.02,'3a2418');box(qtBox.x,.4,qtBox.z+.33,.06,.03,.02,'d8b058');
 blockers.push(hitbox(qtBox.x,qtBox.z,.7,.7,.9));
 // retratos dela, cada um com a prateleira de velas embaixo
 for(const p of qtPortraits){
   qtWallQuad(p,0,2.45,1.4,1.9,'8a6a2a',1,.01);qtWallQuad(p,0,2.45,1.24,1.74,'5a1420',1,.02);
   qtWallQuad(p,0,2.98,.36,.42,'e8dcd8',1,.03);qtWallQuad(p,0,3.23,.48,.18,'0e0a10',1,.031);   // rosto e cabelo
   for(const s of [-1,1])qtWallQuad(p,s*.07,3.0,.06,.05,'c01830',1,.032);                     // olhos vermelhos
   qtWallQuad(p,0,2.22,.7,1.06,'1a0a10',1,.03);                                               // vestido
   qtSymbolOnWall(p,p.sym,2.3,.035);
   const sx=p.x+p.nx*.12,sz=p.z+p.nz*.12;box(sx,1.28,sz,p.nx?.24:.9,.05,p.nx?.9:.24,'3a2418');
   for(let k=0;k<4;k++){const u=(k-1.5)*.18,cx=sx-p.nz*u,cz=sz+p.nx*u;box(cx,1.33,cz,.05,.16,.05,'e8dcc0')}
 }
}
function scDrawQuarto(S){
 // chamas só nas velas acesas de cada retrato
 const lit=qtCandles(S);
 qtPortraits.forEach((p,pi)=>{
   const sx=p.x+p.nx*.12,sz=p.z+p.nz*.12;
   for(let k=0;k<lit[pi];k++){const u=(k-1.5)*.18,cx=sx-p.nz*u,cz=sz+p.nx*u,f=Math.sin(clock*13+k*2+p.x)>0;blob(cx,1.53+.02*Math.sin(clock*9+k),cz,.025,.05,.025,f?'ffd080':'ffb050',4,2)}
 });
 // caixinha de música: corpo, tambores com o símbolo virado pra frente e a tampa (abre quando acerta)
 const {x,z}=qtBox,y=.74,open=S.qtOpenAt?clamp((clock-S.qtOpenAt)/.8,0,1):0,dials=S.qtDials||qtStartDials(S);
 box(x,y,z,.46,.16,.3,'3a1018');box(x,y+.15,z,.48,.02,.32,'d8b058');
 const col={lua:'e8dcc0',rosa:'c01830',morcego:'1a1018',gota:'a00818'};
 for(let i=0;i<4;i++){const dx=x-.165+i*.11;box(dx,y+.03,z+.16,.08,.1,.02,'2a1a14');box(dx,y+.05,z+.172,.05,.06,.006,col[qtSymbols[dials[i]]])}
 const a=open*1.9,hz=z-.16;
 face([[x-.24,y+.17,hz],[x+.24,y+.17,hz],[x+.24,y+.17+Math.sin(a)*.32,hz+Math.cos(a)*.32],[x-.24,y+.17+Math.sin(a)*.32,hz+Math.cos(a)*.32]],'5a1824',1);
 if(open>.3){
   face([[x-.2,y+.165,z-.13],[x+.2,y+.165,z-.13],[x+.2,y+.165,z+.13],[x-.2,y+.165,z+.13]],'7a0c1a',1);
   // a bailarina girando e a chave em forma de rosa
   const sp=clock*2.4;blob(x,y+.26,z,.025,.07,.025,'e8dcd8',6,3);blob(x+Math.sin(sp)*.04,y+.22,z+Math.cos(sp)*.04,.05,.012,.05,'c01830',6,2);
   if(!S.items?.has('rosa')&&!S.qtKeyTaken){blob(x+.12,y+.19,z,.03,.03,.03,'d8b058',6,3);box(x+.06,y+.18,z,.08,.015,.015,'d8b058')}
 }
}
function scQuartoInteractables(list,S){
 if(!(S.quartoOpen>0))return;
 if(!S.qtOpenAt)list.push({x:qtBox.x,z:qtBox.z+1,r:1.3,name:'Caixinha de música',desc:'Quatro tambores com figuras, e uma fechadura sem buraco de chave.',status:'',act:musicBoxOpen});
 else if(!S.qtKeyTaken&&clock-S.qtOpenAt>.9)list.push({x:qtBox.x,z:qtBox.z+1,r:1.3,name:'Chave em forma de rosa',desc:'Pequena, de latão, com pétalas no lugar dos dentes.',status:'',act:()=>{S.qtKeyTaken=true;S.items.add('rosa');camp.grab={at:clock,rose:true};sfxNamed('pickup',.6,1.1);tell('CHAVE EM FORMA DE ROSA',2);campHud()}});
}
// O alçapão no alto da escada da torre só abre com a chave da rosa.
function scTowerLocked(S){
 if(S.items.has('rosa')||S.towerUnlocked)return false;
 campSay('Lá em cima, o alçapão tem uma fechadura em forma de rosa.',4);sfxNamed('lock',.5,1.1,-20.5,-565.6);
 return true;
}

// ---- Tela da caixinha de música ----
function musicBoxEnsureDom(){
 if($('musicBox'))return;
 document.body.insertAdjacentHTML('beforeend','<div id="musicBox" hidden aria-hidden="true"><canvas id="musicBoxCv" width="280" height="200"></canvas>'+
   '<div class="cg-keys"><span><kbd>A</kbd><kbd>D</kbd> escolher</span><span><kbd>W</kbd><kbd>S</kbd> girar</span><span><kbd>E</kbd> girar a manivela</span><span><kbd>Esc</kbd> sair</span></div></div>');
}
function musicBoxOpen(){
 const S=scState();if(musicBox||S.qtOpenAt)return;
 musicBoxEnsureDom();S.qtDials??=qtStartDials(S);
 musicBox={sel:0,t:0,last:performance.now(),win:null,shake:0,turn:[0,0,0,0]};
 held=touchFire=false;keys={};aimed=false;
 $('musicBox').hidden=false;$('musicBox').setAttribute('aria-hidden','false');document.body.classList.add('necro-open');
 sfxNamed('lid',.5,1.2);requestAnimationFrame(musicBoxFrame);
}
function musicBoxClose(){
 if(!musicBox)return;
 musicBox=null;$('musicBox').hidden=true;$('musicBox').setAttribute('aria-hidden','true');document.body.classList.remove('necro-open');keys={};held=false;
}
function musicBoxTurn(dir){
 const g=musicBox,S=scState();if(!g||g.win)return;
 S.qtDials[g.sel]=(S.qtDials[g.sel]+dir+4)%4;g.turn[g.sel]=dir;sfxNamed('click',.35,1.3);sound(900+g.sel*120,.03,'square');
 musicBoxCheck(false);
}
// (1.34) Abre sozinha quando a combinação fica certa; com E a manivela gira e, errada, trava com um clunk.
function musicBoxCheck(crank){
 const g=musicBox,S=scState();if(!g||g.win)return;
 if(!S.qtDials.every((d,i)=>d===qtAnswerFor(S)[i])){if(crank){g.shake=.35;g.crank=.5;sfxNamed('lock',.5,.8);sound(120,.12,'square')}return}
 {
   g.win={t:0};
   // cantiga de ninar da caixinha
   // (1.36) no lugar das notas soltas, a caixinha começa a tocar a música dela (mbLoop, abaixo)
   sfxNamed('chime',.35,1.1);mbWant=true;
 }
}
function musicBoxFrame(now){
 const g=musicBox;if(!g)return;
 const dt=Math.min(.2,(now-g.last)/1000);g.last=now;g.t+=dt;g.turn=g.turn.map(v=>v*Math.max(0,1-dt*8));g.shake=Math.max(0,g.shake-dt);g.crank=Math.max(0,(g.crank||0)-dt);
 if(g.win){g.win.t+=dt;if(g.win.t>=2.4){const S=scState();S.qtOpenAt=clock;musicBoxClose();sfxNamed('lid',.6,.9,qtBox.x,qtBox.z);return}}
 musicBoxDraw();requestAnimationFrame(musicBoxFrame);
}
function musicBoxDraw(){
 const g=musicBox,cv=$('musicBoxCv'),c=cv.getContext('2d'),W=cv.width,H=cv.height,S=scState();
 c.imageSmoothingEnabled=false;c.clearRect(0,0,W,H);
 c.save();if(g.shake>0)c.translate(Math.round(Math.sin(g.t*70)*3*g.shake/.35),0);
 c.fillStyle='#2a0a10';c.fillRect(10,40,260,140);c.fillStyle='#4a1420';c.fillRect(16,46,248,128);
 c.fillStyle='#d8b058';c.fillRect(10,40,260,6);c.fillRect(10,174,260,6);
 c.fillStyle='#3a1018';c.fillRect(30,0,220,42);c.fillStyle='#d8b058';c.fillRect(30,36,220,4);
 const open=g.win?Math.min(1,g.win.t/1):0;
 if(open>0){c.fillStyle='#7a0c1a';c.fillRect(40,8,200,30);c.fillStyle='#e8dcd8';c.fillRect(138-Math.sin(g.t*5)*6,10,4,22)}
 for(let i=0;i<4;i++){
   const x=34+i*56,y=70,sel=i===g.sel&&!g.win;
   c.fillStyle=sel?'#d8b058':'#2a1a14';c.fillRect(x-4,y-4,52,82);
   c.fillStyle='#1a0e10';c.fillRect(x,y,44,74);
   const off=g.turn[i]*14;
   c.save();c.beginPath();c.rect(x,y,44,74);c.clip();
   for(const k of [-1,0,1]){const s=qtSymbols[(S.qtDials[i]+k+4)%4];musicBoxSymbol(c,s,x+22,y+37+k*40+off,k?.45:1)}
   c.restore();
   c.fillStyle=sel?'#d8b058':'#6a4a2a';c.fillRect(x,y+18,44,2);c.fillRect(x,y+54,44,2);
   c.fillStyle='#ffffff10';c.fillRect(x,y,8,74);
 }
 // manivela do lado direito (gira um pouco quando o E é apertado)
 {const a=(g.crank||0)*9+(g.win?g.t*6:0),cx=266,cy=110;c.fillStyle='#d8b058';c.fillRect(cx-2,cy-2,8,4);c.fillRect(cx+4+Math.round(Math.cos(a)*7)-2,cy+Math.round(Math.sin(a)*7)-2,4,4)}
 c.restore();
 if(g.win){c.fillStyle='rgba(255,220,150,'+(.12*Math.sin(g.t*8)+.12)+')';c.fillRect(0,0,W,H)}
}
function musicBoxSymbol(c,s,x,y,a){
 c.globalAlpha=a;
 if(s==='lua'){c.fillStyle='#e8dcc0';c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill();c.fillStyle='#1a0e10';c.beginPath();c.arc(x+6,y-3,11,0,Math.PI*2);c.fill()}
 else if(s==='rosa'){c.fillStyle='#3a6a2a';c.fillRect(x-1,y+4,3,12);c.fillStyle='#c01830';c.beginPath();c.arc(x,y-2,9,0,Math.PI*2);c.fill();c.fillStyle='#7a0818';c.beginPath();c.arc(x,y-2,4,0,Math.PI*2);c.fill()}
 else if(s==='morcego'){c.fillStyle='#6a5a70';c.fillRect(x-4,y-6,8,12);c.beginPath();c.moveTo(x-4,y-4);c.lineTo(x-16,y-8);c.lineTo(x-12,y+2);c.lineTo(x-4,y+4);c.fill();c.beginPath();c.moveTo(x+4,y-4);c.lineTo(x+16,y-8);c.lineTo(x+12,y+2);c.lineTo(x+4,y+4);c.fill()}
 else{c.fillStyle='#c01020';c.beginPath();c.arc(x,y+4,8,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(x-7,y+1);c.lineTo(x,y-12);c.lineTo(x+7,y+1);c.fill()}
 c.globalAlpha=1;
}
// (1.36) A música da caixinha: depois de aberta ela fica tocando a valsa em loop, com som de lugar: vai
// abaixando com a distância, vem do lado certo, e para quando o jogador se afasta (volta do começo ao chegar perto).
let mbSrc=null,mbGain=null,mbPan=null,mbWant=false;
function mbStop(){if(mbSrc){try{mbSrc.stop()}catch{}mbSrc=null}}
function mbTick(){
 const S=typeof camp!=='undefined'&&camp.on&&camp.sc;
 const open=S&&(S.qtOpenAt||mbWant);
 if(!open||camp.space!=='upper'||muted||mode==='over'||mode==='intro'||typeof audio==='undefined'||!audio){mbStop();return}
 const ox=qtBox.x,oz=qtBox.z,dx=ox-cam.x,dz=oz-cam.z,d=Math.hypot(dx,dz);
 if(d>13){mbStop();return}
 if(!mbSrc){
   const buf=typeof sfxPick==='function'&&sfxPick('musicbox');if(!buf)return;
   mbGain=audio.createGain();mbPan=audio.createStereoPanner?audio.createStereoPanner():null;
   mbSrc=audio.createBufferSource();mbSrc.buffer=buf;mbSrc.loop=true;
   mbSrc.connect(mbGain);if(mbPan){mbGain.connect(mbPan);mbPan.connect(typeof sfxBus!=='undefined'&&sfxBus?sfxBus:audio.destination)}else mbGain.connect(typeof sfxBus!=='undefined'&&sfxBus?sfxBus:audio.destination);
   mbGain.gain.value=0;mbSrc.start();
 }
 const paused=mode!=='live';
 const vol=paused?0:.75*clamp(1-(d-1.5)/11,0,1)**1.6;
 mbGain.gain.setTargetAtTime(vol,audio.currentTime,.08);
 if(mbPan){let a=Math.atan2(dx,dz)-cam.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));mbPan.pan.setTargetAtTime(clamp(Math.sin(a)*Math.min(1,d/3)*.85,-.85,.85),audio.currentTime,.05)}
}
function installMusicBoxHooks(wrapG){
 wrapG('update',orig=>function(){const r=orig.apply(this,arguments);try{mbTick()}catch(err){}return r});
 setInterval(()=>{try{if(typeof mode!=='undefined'&&mode!=='live')mbTick()}catch{}},200);
 wrapG('reset',orig=>function(){mbStop();mbWant=false;return orig.apply(this,arguments)});
 window.addEventListener('keydown',e=>{
   if(!musicBox)return;
   e.preventDefault();e.stopImmediatePropagation();
   const k=e.code;
   if(k==='Escape'||k==='KeyQ'){musicBoxClose();return}
   if(musicBox.win)return;
   if(k==='KeyA'||k==='ArrowLeft'){musicBox.sel=(musicBox.sel+3)%4;sound(500,.03,'square')}
   else if(k==='KeyD'||k==='ArrowRight'){musicBox.sel=(musicBox.sel+1)%4;sound(500,.03,'square')}
   else if(k==='KeyW'||k==='ArrowUp')musicBoxTurn(1);
   else if(k==='KeyS'||k==='ArrowDown')musicBoxTurn(-1);
   else if(k==='KeyE'||k==='Enter'||k==='Space')musicBoxCheck(true);
 },true);
 window.addEventListener('keyup',e=>{if(musicBox){e.preventDefault();e.stopImmediatePropagation()}},true);
 window.addEventListener('mousedown',e=>{if(!musicBox)return;e.preventDefault();e.stopImmediatePropagation()},true);
 window.addEventListener('wheel',e=>{if(!musicBox)return;e.preventDefault();musicBoxTurn(e.deltaY>0?-1:1)},{capture:true,passive:false});
 wrapG('update',orig=>function(){if(musicBox)return;return orig.apply(this,arguments)});
 wrapG('look',orig=>function(){if(musicBox)return;return orig.apply(this,arguments)});
 wrapG('setMode',orig=>function(m){if(musicBox&&m!=='live')musicBoxClose();return orig.apply(this,arguments)});
}
