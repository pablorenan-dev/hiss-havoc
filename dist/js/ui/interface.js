// ---- Interface 1.1: fonte pixelada, menu com câmera pelo mapa, história, tela de morte com resumo,
// configurações, intro pixelada das bebidas e rasgos pixelados. Carregado antes dos módulos do jogo; tudo fica
// dentro do HissUI e só roda quando o js/main.js chama initUI() no fim do carregamento. As ligações com o
// jogo são feitas embrulhando funções globais do jogo (damage, wound, setMode...), assim o jogo
// quase não precisa mudar. ----
const HissUI=(()=>{
const $=id=>document.getElementById(id);
const FONT='"Vibora Pixel"';
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>1-(1-clampN(t,0,1))**3;
const hex=c=>{c=c.replace('#','');return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]};
const mixC=(a,b,t)=>[0,1,2].map(i=>Math.round(a[i]+(b[i]-a[i])*t));
const css=c=>'rgb('+c[0]+','+c[1]+','+c[2]+')';
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ================= CONFIGURAÇÕES =================
const DEFAULT_BINDS={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft',jump:'Space',knife:'KeyV',kick:'KeyB',grenade:'KeyG',dash:'KeyX',slide:'KeyC',reload:'KeyR',use:'KeyE',light:'KeyF',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',lookLeft:'ArrowLeft',lookRight:'ArrowRight'};
const BIND_LABELS={forward:'Mover para frente',back:'Mover para trás',left:'Mover à esquerda',right:'Mover à direita',run:'Correr',jump:'Pular',knife:'Faca / parry',kick:'Chute',grenade:'Granada',dash:'Dash',slide:'Deslizar/agachar',reload:'Recarregar',use:'Usar/comprar',light:'Lanterna',slot1:'Arma 1',slot2:'Arma 2',slot3:'Arma 3',lookLeft:'Olhar à esquerda',lookRight:'Olhar à direita'};
const DEFAULTS={volume:80,sfxVol:100,ambVol:55,musicVol:80,voiceVol:100,sens:1,invertY:false,fov:100,res:'normal',fps:false,story:'first',protectKeys:true,binds:{...DEFAULT_BINDS}};
let cfg={...DEFAULTS,...store.get('hissSettings',{})};
cfg.binds={...DEFAULT_BINDS,...(cfg.binds||{})};
delete cfg.binds.parry; // o parry saiu dos atalhos: agora é o próprio golpe da faca
let bindingAction=null,bindingError='';
const LEGACY_FOV={estreito:88,normal:100,amplo:116};
if(typeof cfg.fov==='string')cfg.fov=LEGACY_FOV[cfg.fov]||DEFAULTS.fov;
cfg.fov=Number.isFinite(Number(cfg.fov))?clampN(Number(cfg.fov),80,150):DEFAULTS.fov;
const RES={leve:[360,225],normal:[480,300],nitida:[640,400]};
function saveCfg(){store.set('hissSettings',cfg);applyCfg()}
function applyCfg(){
 masterGains.forEach(g=>{try{g.gain.value=volumeGain()}catch{}});
 audioBusSync();
 $('fpsMeter').hidden=!cfg.fps;
 resize();
}
const volumeGain=()=>(cfg.volume/100)**1.6;
// (1.32) Volumes separados: efeitos, som ambiente, música e rádio/vozes têm cada um seu ganho antes do mestre.
const BUS_KEYS={sfx:'sfxVol',amb:'ambVol',music:'musicVol',voice:'voiceVol'};
const busGain=kind=>((cfg[BUS_KEYS[kind]]??100)/100)**1.6;
const busNodes=[];
const busKey=Symbol('buses');
// Saída de um grupo (amb, music, voice) já passando pelo volume geral. O resto do jogo cai no grupo 'sfx'.
function audioBus(kind,ctx=audio){
 if(!ctx)return null;
 const sfxOut=ctx.destination,buses=ctx[busKey];
 if(!buses)return sfxOut;
 if(!buses[kind]){const g=ctx.createGain();g.gain.value=busGain(kind);g.connect(buses.master);buses[kind]=g;busNodes.push([kind,g])}
 return buses[kind];
}
function audioBusSync(){busNodes.forEach(([k,g])=>{try{g.gain.value=busGain(k)}catch{}})}
window.audioBus=audioBus;window.busGain=busGain;window.volumeGain=volumeGain;
// Volume geral: toda saída de som do jogo passa por um ganho mestre (o jogo liga tudo em audio.destination).
const masterGains=[];
(()=>{
 const proto=window.BaseAudioContext?.prototype||window.AudioContext?.prototype;
 const desc=proto&&Object.getOwnPropertyDescriptor(proto,'destination');
 if(!desc?.get)return;
 const key=Symbol('master');
 Object.defineProperty(proto,'destination',{configurable:true,get(){
   const real=desc.get.call(this);
   if(!this[key]){
     const g=this.createGain();g.gain.value=volumeGain();g.connect(real);this[key]=g;masterGains.push(g);
     const s=this.createGain();s.gain.value=busGain('sfx');s.connect(g);this[busKey]={master:g,sfx:s};busNodes.push(['sfx',s]);
   }
   return this[busKey].sfx;
 }});
})();

// ================= ESTATÍSTICAS DA PARTIDA =================
let S=null,cause=null;
function newStats(){
 S={time:0,dist:0,lastX:cam.x,lastZ:cam.z,shots:0,hitShots:0,lastShotHit:-1,earned:0,spent:0,lastPoints:points,
  taken:0,lastHit:'',drinks:0,revives:0,powerups:0,dashes:0,slides:0,box:0,perksMax:0,byWeapon:{},byRound:{},melee:0,explosive:0,head:0};
}
function recordKill(e){
 if(!S)return;
 let c=cause||(e?.nuked?'Dedetização':guns[weapon]?.name)||'Outros';
 S.byWeapon[c]=(S.byWeapon[c]||0)+1;
 S.byRound[round]=(S.byRound[round]||0)+1;
 if(cause==='Faca'||cause==='Chute')S.melee++;
 if(cause==='Granada')S.explosive++;
}
function trackFrame(dt){
 if(!S)return;
 S.time+=dt;
 const d=Math.hypot(cam.x-S.lastX,cam.z-S.lastZ);
 if(d<4)S.dist+=d;
 S.lastX=cam.x;S.lastZ=cam.z;
 if(points>S.lastPoints)S.earned+=points-S.lastPoints;else S.spent+=S.lastPoints-points;
 S.lastPoints=points;
 S.box=Math.max(S.box,boxRolls||0);S.perksMax=Math.max(S.perksMax,perks.size);
}

// ================= GANCHOS NO JOGO =================
function wrap(name,fn){const orig=window[name];if(typeof orig!=='function')return;window[name]=fn(orig)}
function withCause(name,label){wrap(name,o=>function(...a){const prev=cause;cause=label;try{return o.apply(this,a)}finally{cause=prev}})}
function installHooks(){
 wrap('damage',o=>function(e,...a){
   const hp0=e?.hp,r=o.call(this,e,...a);
   if(S&&!cause&&(r||e?.hp!==hp0)&&S.lastShotHit!==S.shots){S.lastShotHit=S.shots;S.hitShots++}
   if(r===true)recordKill(e);
   return r;
 });
 withCause('knifeImpact','Faca');withCause('bootImpact','Chute');
 withCause('updateGrenades','Granada');withCause('updateElectricFields','Grade elétrica');
 wrap('applyRecoil',o=>function(...a){if(S)S.shots++;return o.apply(this,a)});
 wrap('wound',o=>function(message,...a){
   const h0=hp;if(S)S.lastHit=message;
   const r=o.call(this,message,...a);
   if(S&&hp<h0)S.taken+=h0-hp;
   return r;
 });
 wrap('startDrink',o=>function(...a){if(S)S.drinks++;return o.apply(this,a)});
 wrap('playRevive',o=>function(...a){if(S)S.revives++;return o.apply(this,a)});
 wrap('collectDrop',o=>function(...a){if(S)S.powerups++;return o.apply(this,a)});
 wrap('dash',o=>function(...a){const b=dashTime;const r=o.apply(this,a);if(S&&dashTime>b)S.dashes++;return r});
 wrap('slide',o=>function(...a){const b=slideTime;const r=o.apply(this,a);if(S&&slideTime>b)S.slides++;return r});
 wrap('reset',o=>function(...a){const r=o.apply(this,a);newStats();endDeath();return r});
 wrap('setMode',o=>function(m){const prev=mode;const r=o.call(this,m);onMode(m,prev);return r});
 wrap('update',o=>function(dt){const r=o.call(this,dt);frame(dt);return r});
 wrap('look',o=>function(dx,dy){return o.call(this,dx*cfg.sens,dy*cfg.sens*(cfg.invertY?-1:1))});
 // Arma some da mão durante a queda.
 wrap('sniperScoped',o=>function(){return mode==='over'||o.call(this)});
 // renderView atualiza viewFov antes de renderizar, então ajusta no render.
 wrap('render',o=>function(){const v=viewFov;viewFov=(1+v)/(cfg.fov/100)-1;try{return o.call(this)}finally{viewFov=v}});
 // Resolução interna configurável (o original é fixo em 480×300).
 window.resize=function(){const [mw,mh]=RES[cfg.res]||RES.normal;const r=canvas.getBoundingClientRect();const ratio=Math.min(1,mw/r.width,mh/r.height);width=canvas.width=Math.max(2,Math.round(r.width*ratio));height=canvas.height=Math.max(2,Math.round(r.height*ratio));focal=height*.83;img=ctx.createImageData(width,height);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(width*height);weaponDepth=new Float32Array(width*height)};
 window.showPerkIntro=showPerkIntro;
 window.addSlash=addPixelSlash;
}
function onMode(m,prev){
 if(m==='over')startDeath();
 if(m==='intro'){enterMenu();endDeath();announcement=0;$('notice').textContent=''}
 if(m==='live'){if(menuSavedLight!==null){flashlight=menuSavedLight;menuSavedLight=null}$('deathScreen').hidden=true;$('arena').classList.remove('dying')}
 if(m!=='live')closeSettings(false);
 updateMenuButtons();
}

// ================= FRAME =================
let fpsAcc=0,fpsN=0,fpsShow=0;
function frame(dt){
 if(mode==='live')trackFrame(dt);
 if(mode==='intro'&&!storyOn)menuFrame(dt);
 if(mode==='over')deathFrame(dt);
 if(perkAnim)drawPerkIntro();
 if(storyOn)storyFrame(dt);
 if(cfg.fps){fpsAcc+=dt;fpsN++;if(fpsAcc>=.5){fpsShow=Math.round(fpsN/fpsAcc);fpsAcc=fpsN=0;$('fpsMeter').textContent=fpsShow+' FPS'}}
}

// ================= INTRO PIXELADA DAS BEBIDAS =================
let perkAnim=null;
const PERK_LIFE=2.9;
function showPerkIntro(id){
 const el=$('perkIntro'),b=brews[id];
 if(!el||!b)return;
 const scale=Math.max(2,Math.min(6,Math.round(innerWidth/300)));
 const lines=String(b.tag||'').split('\n').length;
 const W=Math.ceil(innerWidth/scale),H=56+(lines-1)*12,cv=el.querySelector('canvas');
 cv.width=W;cv.height=H;cv.style.width=W*scale+'px';cv.style.height=H*scale+'px';
 const sparks=[];
 perkAnim={id,t0:performance.now(),W,H,cv,P:hex(b.color),D:hex(b.deep),icon:HUD_ICONS[HUD_PERK_ICON[id]],
  name:offers[id].name.toUpperCase(),tag:String(b.tag||'').toUpperCase(),sparks,popped:false};
 el.classList.remove('active');void el.offsetWidth;el.classList.add('active');
}
function drawPerkIntro(){
 const a=perkAnim,el=$('perkIntro');
 const t=(performance.now()-a.t0)/1000;
 if(t>PERK_LIFE||!el.classList.contains('active')){el.classList.remove('active');perkAnim=null;return}
 const {W,H,cv,P,D}=a,g=cv.getContext('2d');
 g.imageSmoothingEnabled=false;g.clearRect(0,0,W,H);
 const L=mixC(P,[255,255,255],.45),O=mixC(D,[0,0,0],.55),cream=[255,244,220];
 const exitT=clampN((t-2.3)/.6,0,1),shift=Math.round(exitT*28/4)*4;
 // Faixa: entra da esquerda em passos de 2px, com listras diagonais e um brilho que corre.
 const top=10,bh=24,reveal=Math.round(ease(t/.32)*(W+20)/2)*2;
 const img=g.createImageData(W,H),px=img.data;
 const put=(x,y,c,al=255)=>{if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*4;px[i]=c[0];px[i+1]=c[1];px[i+2]=c[2];px[i+3]=al};
 const scroll=Math.floor(t*24),shine=Math.round((t-.35)*W*1.6);
 for(let y=top-1;y<=top+bh+2;y++){
   const row=y-top,inset=Math.abs(row-bh/2)>bh/2-1?0:0;
   for(let x=0;x<W;x++){
     const sx=x-shift;
     // pontas em degrau (paralelogramo)
     const left=Math.round(W*.03)+Math.max(0,row),right=Math.round(W*.97)-Math.max(0,bh-row);
     if(sx<left||sx>right||sx>reveal)continue;
     let c;
     if(row<0||row===bh+1||row===bh+2){ // sombra pontilhada embaixo e contorno em cima
       if(row<0)c=O;else{if((x+y)%2)continue;c=O}
     }else if(row===0||row===bh)c=O;
     else if(row<=2)c=L;
     else if(row>=bh-3)c=D;
     else c=((sx+row+scroll)%14)<4?mixC(P,D,.3):P;
     if(sx>=reveal-2&&t<.4)c=cream;
     const d=sx-row-shine;
     if(d>=0&&d<6&&row>0&&row<bh)c=mixC(c,[255,255,255],d<2?.75:.4);
     put(x,y,c);
   }
 }
 g.putImageData(img,0,0);
 // Selo redondo com o ícone do HUD.
 const nameW=(()=>{g.font='20px '+FONT;return g.measureText(a.name).width})();
 const R=17,gap=8,total=R*2+gap+nameW,bx=Math.round(W/2-total/2+R)+shift,by=top+bh/2;
 const pop=t<.1?0:t<.24?ease((t-.1)/.14)*1.25:t<.34?lerp(1.25,1,(t-.24)/.1):1;
 const r=Math.round(R*pop);
 if(r>2){
   const disc=(rad,c)=>{g.fillStyle=css(c);for(let y=-rad;y<=rad;y++){const w=Math.floor(Math.sqrt(rad*rad+rad*.8-y*y));g.fillRect(bx-w,by+y,w*2+1,1)}};
   disc(r,O);disc(r-1,cream);disc(r-3,D);
   const ir=r-4;
   for(let y=-ir;y<=ir;y++){const w=Math.floor(Math.sqrt(ir*ir+ir*.8-y*y));for(let x=-w;x<=w;x++){const k=(x+y)/(ir*2)+.5+BAYER[((y+64)%4)*4+(x+64)%4]/40;g.fillStyle=css(k<.38?L:k<.85?P:D);g.fillRect(bx+x,by+y,1,1)}}
   if(a.icon&&pop>.75){
     const s=r>=15?2:1,o=4.5*s;
     a.icon.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch==='.')return;g.fillStyle=ch==='d'?css(D):ch==='w'?css(cream):'#fff';g.fillRect(Math.round(bx-o+i*s),Math.round(by-o+j*s),s,s)}));
   }
   if(!a.popped&&pop>=1.2){a.popped=true;for(let i=0;i<18;i++){const ang=Math.random()*Math.PI*2,v=30+Math.random()*60;a.sparks.push({x:bx,y:by,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v-20,life:.5+Math.random()*.4,t:0,c:Math.random()<.5?L:cream})}}
 }
 // Nome: letras caem uma por uma e batem no lugar.
 g.font='20px '+FONT;g.textBaseline='alphabetic';
 let x=bx+R+gap;
 for(let i=0;i<a.name.length;i++){
   const ch=a.name[i],cw=g.measureText(ch).width,lt=t-.34-i*.035;
   if(lt>0){
     const dy=lt<.08?Math.round(-10*(1-lt/.08)/2)*2:lt<.14?2:0;
     const yy=by+7+dy;
     g.fillStyle=css(O);for(const [ox,oy] of [[-2,0],[2,0],[0,-2],[0,2],[2,4],[0,4]])g.fillText(ch,x+ox,yy+oy);
     g.fillStyle=css(D);g.fillText(ch,x+2,yy+2);
     g.fillStyle=lt<.1?css(L):'#fff';g.fillText(ch,x,yy);
   }
   x+=cw;
 }
 // Faixinha de descrição embaixo.
 if(a.tag&&t>.55){
   // Fonte pixelada só fica nítida em múltiplos de 10px; cada linha extra ganha 12px de altura.
   const lines=a.tag.split('\n');g.font='10px '+FONT;
   const tw=Math.ceil(Math.max(...lines.map(line=>g.measureText(line).width))),tx=Math.round(W/2-tw/2)+shift,ty=top+bh+5,rowH=12,th=lines.length*rowH,typed=Math.floor((t-.55)*60);
   g.fillStyle='rgba(12,16,22,.9)';g.fillRect(tx-6,ty,tw+12,th);
   g.fillStyle=css(P);g.fillRect(tx-6,ty,2,th);
   g.fillStyle=css(cream);lines.forEach((line,i)=>g.fillText(line.slice(0,typed),tx,ty+9+i*rowH));
 }
 // Faíscas quadradas.
 for(const s of a.sparks){s.t+=1/60;s.vy+=140/60;s.x+=s.vx/60;s.y+=s.vy/60;if(s.t<s.life){g.fillStyle=css(s.c);g.fillRect(Math.round(s.x),Math.round(s.y),s.t<s.life*.5?2:1,s.t<s.life*.5?2:1)}}
 // Some com dissolve pontilhado (Bayer), sem transparência suave.
 if(exitT>0){
   const id=g.getImageData(0,0,W,H),d=id.data,cut=exitT*16;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(BAYER[(y%4)*4+x%4]<cut)d[(y*W+x)*4+3]=0;
   g.putImageData(id,0,0);
 }
}

// ================= RASGOS PIXELADOS =================
function addPixelSlash(amount=32){
 const box=$('slashes');if(!box)return;
 while(box.children.length>3)box.firstChild.remove();
 const W=80,H=60,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const g=cv.getContext('2d'),claws=amount>=45?4:3,rnd=(a,b)=>a+Math.random()*(b-a);
 const ang=rnd(-.7,.7),ca=Math.cos(ang),sa=Math.sin(ang);
 const dark=[74,0,7],mid=[179,18,31],hi=[255,107,94];
 const plot=(x,y,c)=>{g.fillStyle=css(c);g.fillRect(x,y,1,1)};
 for(let c=0;c<claws;c++){
   const off=(c-(claws-1)/2)*rnd(10.5,12.5),bend=rnd(-4,4),Wd=rnd(2.2,3.2);
   for(let i=0;i<=60;i++){
     const t=i/60,u=(t-.5)*W*.9,v=off+bend*Math.sin(Math.PI*t);
     const w=Wd*Math.sin(Math.PI*Math.min(1,t*1.1))**.7;
     for(let k=-Math.ceil(w);k<=Math.ceil(w);k++){
       const x=Math.round(W/2+u*ca-(v+k)*sa),y=Math.round(H/2+u*sa+(v+k)*ca);
       const edge=Math.abs(k)>=w-1;plot(x,y,edge?dark:Math.abs(k)<=.5&&t>.15&&t<.85?hi:mid);
     }
   }
   for(let d=0;d<2;d++){ // gotas escorrendo
     const t=rnd(.3,.75),u=(t-.5)*W*.9,v=off+bend*Math.sin(Math.PI*t);
     const x=Math.round(W/2+u*ca-v*sa),y0=Math.round(H/2+u*sa+v*ca),l=Math.round(rnd(3,8));
     for(let j=1;j<=l;j++)plot(x,y0+j,j===l?mid:dark);
   }
 }
 cv.className='pixel-slash';
 cv.style.left=rnd(22,78)+'%';cv.style.top=rnd(25,72)+'%';
 cv.addEventListener('animationend',()=>cv.remove());
 box.appendChild(cv);
}

// ================= MENU: CÂMERA PELO MAPA =================
// Pontos da câmera (x,y,z) e pra onde ela olha, em laço. Catmull-Rom suaviza.
const ROUTE=[
 {p:[0,3.6,-21],l:[0,2.2,0],name:'Praça da Vila'},
 {p:[-12,5,-13],l:[-22,1.5,0],name:'Praça da Vila'},
 {p:[-28,6,-8],l:[-34,2,8],name:'Subestação'},
 {p:[-30,5.5,15],l:[-14,1.5,28],name:'Rua Norte'},
 {p:[-9,10.5,21],l:[0,6,60],name:'Castelo da Vigília'},
 {p:[9,10.5,21],l:[0,6,60],name:'Castelo da Vigília'},
 {p:[30,5.5,15],l:[34,2,4],name:'Oficina'},
 {p:[27,9.5,-9],l:[8,1,-24],name:'Oficina'},
 {p:[16,10.5,-22],l:[0,1,-30],name:'Bairro Sul'},
 {p:[-4,12,-10],l:[-14,1,-30],name:'Bairro Sul'},
 {p:[-10,6,-22],l:[0,2,-6],name:'Praça da Vila'}
];
const SEG=5.6;
let menuT=0,menuSavedLight=null,menuSnakes=[],caption='';
function cr(p0,p1,p2,p3,t){const t2=t*t,t3=t2*t;return p1.map((_,i)=>.5*(2*p1[i]+(-p0[i]+p2[i])*t+(2*p0[i]-5*p1[i]+4*p2[i]-p3[i])*t2+(-p0[i]+3*p1[i]-3*p2[i]+p3[i])*t3))}
function routeAt(time){
 const n=ROUTE.length,s=(time/SEG)%n,i=Math.floor(s),f=s-i,k=j=>ROUTE[(i+j+n)%n];
 return {p:cr(k(-1).p,k(0).p,k(1).p,k(2).p,f),l:cr(k(-1).l,k(0).l,k(1).l,k(2).l,f),name:(f<.5?k(0):k(1)).name};
}
const SNAKE_HOMES=[[0,-22],[-6,-30],[8,-28],[-17,2],[18,8],[-18,20],[18,-3],[0,30],[-30,30],[30,32],[-36,-16],[36,-20],[-10,54],[10,58],[-28,-34],[26,-8]];
function enterMenu(){
 if(menuSavedLight===null){menuSavedLight=flashlight;flashlight=false}
 cameraRoll=0;$('arena').classList.remove('dying');
 if(!menuSnakes.length){
   menuSnakes=SNAKE_HOMES.map(([x,z],i)=>({x,z,hx:x,hz:z,tx:x,tz:z,heading:Math.random()*6.28,type:[0,1,2,3,5,0,1,3][i%8],phase:Math.random()*6,speed:1.2+Math.random()*1.4,wait:Math.random()*2}));
 }
 mascots.length=0;mascots.push(...menuSnakes);
}
function menuFrame(dt){
 menuT+=dt;
 const r=routeAt(menuT);
 cam.x=r.p[0];cam.y=r.p[1];cam.z=r.p[2];
 const dx=r.l[0]-cam.x,dy=r.l[1]-cam.y,dz=r.l[2]-cam.z;
 cam.yaw=Math.atan2(dx,dz);cam.pitch=Math.atan2(dy,Math.hypot(dx,dz));cameraRoll=Math.sin(menuT*.35)*.025;
 if(r.name!==caption){caption=r.name;const el=$('menuCaption');el.querySelector('b').textContent=caption.toUpperCase();el.classList.remove('swap');void el.offsetWidth;el.classList.add('swap')}
 for(const e of menuSnakes){
   const d=Math.hypot(e.tx-e.x,e.tz-e.z);
   if(e.wait>0){e.wait-=dt;continue}
   if(d<.6){e.tx=e.hx+(Math.random()-.5)*14;e.tz=e.hz+(Math.random()-.5)*14;e.wait=Math.random()*1.5;continue}
   const want=Math.atan2(e.tx-e.x,e.tz-e.z);let diff=want-e.heading;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
   e.heading+=clampN(diff,-2.2*dt,2.2*dt);
   const nx=e.x+Math.sin(e.heading)*e.speed*dt,nz=e.z+Math.cos(e.heading)*e.speed*dt;
   if(typeof blocked==='function'&&blocked(nx,nz,.5)){e.tx=e.hx;e.tz=e.hz;e.heading+=Math.PI*.5}else{e.x=nx;e.z=nz}
   e.phase+=dt*e.speed*2.6;
 }
}

// ================= MORTE =================
let deathT=-1,deathFrom=null,dripCols=[],deathShown=false,deathAudio=[];
function startDeath(){
 deathT=0;deathShown=false;
 deathFrom={y:cam.y,roll:cameraRoll,pitch:cam.pitch,side:Math.random()<.5?-1:1};
 $('notice').textContent='';
 const ds=$('deathScreen');ds.hidden=false;ds.classList.remove('show');ds.classList.add('falling');
 $('dsTitle').innerHTML=[...'VOCÊ MORREU'].map((c,i)=>'<span style="--i:'+i+'">'+(c===' '?'&nbsp;':c)+'</span>').join('');
 $('arena').classList.add('dying');
 setupDrips();
 deathSound();
 const cv=$('dsCause');
 cv.textContent=S?.lastHit?(S.lastHit.replace(/ · .*/,'')+' · onda '+round):'Onda '+round;
}
// (1.30) Botão provisório da tela de morte: levanta no mesmo lugar, com a vida cheia, e a partida segue.
// As cobras grudadas no corpo são empurradas pra trás e tu tem 3 s de folga. Não aparece no Co-op.
function deathRevive(){
 if(mode!=='over'||(typeof coopOn==='function'&&coopOn()))return;
 const f=deathFrom;endDeath();
 if(f){cam.y=f.y;cam.pitch=f.pitch}cameraRoll=0;
 for(const e of mobs){if(e.boss)continue;const dx=e.x-cam.x,dz=e.z-cam.z,d=Math.hypot(dx,dz)||.01;if(d<4.5){const k=(4.5-d)/d;if(typeof move==='function')move(e,dx*k,dz*k,.4)}}
 hp=maxHP;inv=3;regenDelay=0;tell('',0);
 setMode('live');canvas.focus();if(matchMedia('(any-pointer:fine)').matches)lockPointer();
 if(typeof playRevive==='function')playRevive();hud();
}
function endDeath(){deathT=-1;$('deathScreen').hidden=true;$('arena').classList.remove('dying');deathAudio.forEach(o=>{try{o.stop()}catch{}});deathAudio=[]}
function deathFrame(dt){
 if(deathT<0)return;
 deathT+=dt;
 const f=deathFrom,k=ease(deathT/.85),bounce=deathT>.85&&deathT<1.15?Math.sin((deathT-.85)/.3*Math.PI)*.06:0;
 cam.y=lerp(f.y,.34,k)+bounce;cameraRoll=lerp(f.roll,1.22*f.side,k);cam.pitch=lerp(f.pitch,.2,k);
 // As cobras chegam perto do corpo.
 for(const e of mobs){if(e.boss)continue;const dx=cam.x-e.x,dz=cam.z-e.z,d=Math.hypot(dx,dz);e.phase=(e.phase||0)+dt*4;if(d>2.3&&d<16){e.x+=dx/d*dt*1.3;e.z+=dz/d*dt*1.3}}
 drawDrips(dt);
 if(deathT>2.5&&!deathShown){deathShown=true;fillDeathScreen();$('dsRevive').classList.toggle('hide',typeof coopOn==='function'&&coopOn());const ds=$('deathScreen');ds.classList.add('show');setTimeout(()=>$('dsAgain').focus({preventScroll:true}),50)}
}
function setupDrips(){
 const cv=$('deathDrips'),s=Math.max(3,Math.floor(innerWidth/220));
 cv.width=Math.ceil(innerWidth/s);cv.height=Math.ceil(innerHeight/s);
 cv.getContext('2d').clearRect(0,0,cv.width,cv.height);
 dripCols=[];for(let x=0;x<cv.width;x+=1+Math.floor(Math.random()*3)){if(Math.random()<.55)dripCols.push({x,w:1+(Math.random()<.3),len:0,speed:8+Math.random()*40,delay:Math.random()*.9,max:cv.height*(.15+Math.random()*.7)})}
}
function drawDrips(dt){
 const cv=$('deathDrips'),g=cv.getContext('2d');
 for(const d of dripCols){
   if(deathT<d.delay||d.len>=d.max)continue;
   const y0=Math.floor(d.len);d.len=Math.min(d.max,d.len+d.speed*dt*(d.len<6?3:1));d.speed*=.995;
   for(let y=y0;y<=d.len;y++){g.fillStyle='#5c000b';g.fillRect(d.x,y,d.w,1)}
   g.fillStyle='#a3101f';g.fillRect(d.x,Math.floor(d.len),d.w,2);g.fillStyle='#ff5d5d';g.fillRect(d.x,Math.floor(d.len),1,1);
 }
}
function deathSound(){
 if(muted)return;
 if(typeof sfxDeath==='function'&&sfxDeath())return; // 1.28: gravação (sample-sfx.js)
 try{
   audio??=new AudioContext();const t=audio.currentTime;
   const thump=(at,f,v)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(f*.4,t+at+.22);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+.25);o.connect(g);g.connect(audio.destination);o.start(t+at);o.stop(t+at+.3);deathAudio.push(o)};
   thump(0,95,.5);thump(.22,80,.35);thump(.9,90,.3);thump(1.1,75,.2);thump(2.1,85,.12);
   const o=audio.createOscillator(),g=audio.createGain();o.type='square';o.frequency.value=880;g.gain.setValueAtTime(0,t);g.gain.setValueAtTime(.025,t+2.6);g.gain.linearRampToValueAtTime(0,t+4.4);o.connect(g);g.connect(audio.destination);o.start(t+2.6);o.stop(t+4.5);deathAudio.push(o);
 }catch{}
}
const fmtTime=s=>{s=Math.floor(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const fmtDist=m=>m>=1000?(m/1000).toFixed(2).replace('.',',')+' km':Math.round(m)+' m';
const nf=n=>Math.round(n).toLocaleString('pt-BR');
function profileOf(st,extra){
 const boomK=Object.entries(st.byWeapon||{}).filter(([n])=>/Boomstick/i.test(n)).reduce((a,[,v])=>a+v,0);
 const min=Math.max(st.time/60,.25),k=kills,acc=st.shots>8?st.hitShots/st.shots:0,kpm=k/min,dpm=st.dist/min;
 const melee=k?st.melee/k:0,boom=k?st.explosive/k:0,spentRatio=st.earned?st.spent/st.earned:0;
 const A=[
  {id:'butcher',icon:'dagger',name:'Açougueiro',desc:'Prefere a faca e a bota. Cobra perto é cobra morta.',score:melee*3+(st.melee>=8?.5:0)},
  {id:'sniper',icon:'bullets',name:'Olho de Águia',desc:'Quase toda bala acha uma cobra. Mira de quem treinou.',score:acc>.5&&st.shots>30?acc*2.2:0},
  {id:'runner',icon:'stamina',name:'Maratonista',desc:'Não para quieto. As cobras cansam antes de ti.',score:dpm/90},
  {id:'boom',icon:'grenade',name:'Demolidor',desc:'Resolve tudo na base da granada. Barulho é contigo.',score:boom*5},
  {id:'gambler',icon:'double',name:'Apostador',desc:'Gastou os pontos na caixa surpresa atrás da arma perfeita.',score:st.box*.45},
  {id:'drinker',icon:'revive',name:'Sommelier de Bebidas',desc:'Coleciona bebida da máquina como quem coleciona figurinha.',score:st.drinks*.42},
  {id:'tank',icon:'shield',name:'Tanque',desc:'Apanhou muito e continuou de pé. Couro grosso.',score:st.taken/Math.max(1,maxHP)/min*1.1},
  {id:'exterm',icon:'skull',name:'Exterminador',desc:'Ritmo de abate absurdo. Elas fugiam de ti.',score:kpm/9},
  {id:'camper',icon:'heart',name:'Dono do Canto',desc:'Achou um canto bom e não saiu mais dele.',score:dpm<35&&st.time>60?1.3:0},
  {id:'miser',icon:'ammo',name:'Mão de Vaca',desc:'Juntou ponto e quase não gastou. O banco agradece.',score:st.earned>3000&&spentRatio<.3?1.4:0},
  {id:'tourist',icon:'freeze',name:'Turista',desc:'Veio conhecer a Vila Víbora e virou almoço.',score:k<8?2.5:0},
  // (1.35) perfis novos, cada um com a sua pose no retrato
  {id:'boomstick',icon:'bullets',name:'Dois Canos',desc:'A Boomstick numa mão, a faca na outra. Resolveu quase tudo de perto.',score:k>=15?boomK/k*3.2:0},
  {id:'spender',icon:'double',name:'Gastador',desc:'Ponto que entrava já saía: portas, bebidas, armas, tudo.',score:st.spent>12000?Math.min(2.4,st.spent/14000)*(spentRatio>.7?1:.6):0},
  ...(extra||[])
 ].sort((a,b)=>b.score-a.score);
 const traits=[
  ['Agressividade',clampN(kpm/14,0,1)],['Precisão',clampN(acc/.7,0,1)],['Mobilidade',clampN(dpm/140,0,1)],
  ['Sobrevivência',clampN(round/20,0,1)],['Economia',clampN(st.earned/40000,0,1)]
 ];
 return {main:A[0],second:A[1],traits,acc};
}
function fillDeathScreen(){
 const st=S||{};
 const best=store.get('hissBest',{round:0,kills:0,games:0,allKills:0});
 const isRecord=round>best.round||round===best.round&&kills>best.kills;
 const pr=profileOf(st);
 store.set('hissBest',{round:Math.max(best.round,round),kills:Math.max(best.kills,kills),games:(best.games||0)+1,allKills:(best.allKills||0)+kills});
 $('dsRound').textContent=String(round).padStart(2,'0');
 $('dsRecord').hidden=!isRecord||best.games===0&&round<2;
 $('dsBest').textContent=isRecord?'Teu melhor até agora!':'Recorde: onda '+best.round+' · '+nf(best.kills)+' abates';
 const cards=[
  ['ABATES',nf(kills),'skull'],['TEMPO',fmtTime(st.time||0),'stamina'],['DISTÂNCIA',fmtDist(st.dist||0),'stamina'],
  ['PRECISÃO',st.shots?Math.round(pr.acc*100)+'%':'-','bullets'],['PONTOS GANHOS',nf(st.earned||0),'double'],['DANO SOFRIDO',nf(st.taken||0),'heart'],
  ['BEBIDAS',String(st.drinks||0),'revive'],['CHEFES',String(bossesSlain||0),'skull']
 ];
 $('dsStats').innerHTML=cards.map(([l,v,ic],i)=>'<div class="ds-stat" style="--i:'+i+'"><span class="ds-ic">'+hudIcon(ic)+'</span><small>'+l+'</small><b>'+esc(v)+'</b></div>').join('');
 // Abates por onda (barras pixeladas).
 const rounds=Math.max(1,round),vals=[];for(let r=1;r<=rounds;r++)vals.push((st.byRound||{})[r]||0);
 const shown=vals.slice(-14),off=rounds-shown.length,mx=Math.max(1,...shown);
 $('dsWaves').innerHTML=shown.map((v,i)=>'<div class="ds-bar'+(off+i+1===rounds?' last':'')+'" title="Onda '+(off+i+1)+': '+v+'"><i style="--h:'+Math.max(v?1:0,Math.round(v/mx*10))+'"></i><small>'+(off+i+1)+'</small></div>').join('');
 // Abates por arma.
 const wl=Object.entries(st.byWeapon||{}).sort((a,b)=>b[1]-a[1]).slice(0,5),wm=Math.max(1,...wl.map(w=>w[1]));
 $('dsWeapons').innerHTML=wl.length?wl.map(([n,v],i)=>'<div class="ds-w'+(i===0?' fav':'')+'" style="--i:'+i+'"><span>'+esc(n)+(i===0?' ★':'')+'</span><i style="--w:'+Math.max(1,Math.round(v/wm*12))+'"></i><b>'+v+'</b></div>').join(''):'<p class="ds-empty">Nenhuma cobra caiu dessa vez.</p>';
 // Perfil do jogador.
 $('dsArch').textContent=pr.main.name.toUpperCase();
 $('dsArchDesc').textContent=pr.main.desc;
 $('dsArch2').textContent=pr.second&&pr.second.score>0?'Também tem um quê de '+pr.second.name:'';
 $('dsIcon').innerHTML=hudIcon(pr.main.icon);
 try{heroRender($('dsPose'),{pose:heroPoseFor(pr.main.id)})}catch(err){console.error('retrato',err)}
 $('dsTraits').innerHTML=pr.traits.map(([n,v],ti)=>{const f=Math.round(v*10);return '<div class="ds-tr" style="--i:'+ti+'"><small>'+n+'</small><span>'+'<i class="on"></i>'.repeat(f)+'<i></i>'.repeat(10-f)+'</span></div>'}).join('');
}

// ================= HISTÓRIA (CUTSCENE) =================
let storyOn=false,storyT=0,storyScene=0,storyDone=null,storyAudio=null,typed=0;
const SCENES=[
 {d:4.6,text:'Vila Víbora, 23h47. Um caminhão de lixo radioativo tombou na entrada da cidade.'},
 {d:4.6,text:'O lixo escorreu pros bueiros. As cobras beberam aquilo... e cresceram.'},
 {d:4.2,text:'Em uma noite, a cidade inteira foi evacuada.'},
 {d:3.6,text:'Mas tu ficou pra trás.'},
 {d:4.6,text:'Agora é tu contra elas. Acaba com todas e sobrevive o máximo que der.'},
 {d:2.8,text:''}
];
const SW=320,SH=180;
let sg=null,simg=null;
function playStory(done){
 storyOn=true;storyT=0;storyScene=0;storyDone=done;typed=0;
 const el=$('story');el.hidden=false;el.classList.remove('out');
 document.body.classList.add('story-on');
 const cv=$('storyCanvas');cv.width=SW;cv.height=SH;sg=cv.getContext('2d');sg.imageSmoothingEnabled=false;
 fitStory();setLine();storySound(true);
 store.set('hissStorySeen',true);
}
function fitStory(){const cv=$('storyCanvas'),s=Math.max(1,Math.min(Math.floor(innerWidth/SW),Math.floor(innerHeight/SH))||1),fs=Math.min(innerWidth/SW,innerHeight/SH);const sc=s>=2?s:fs;cv.style.width=SW*sc+'px';cv.style.height=SH*sc+'px'}
function setLine(){$('storyLine').textContent='';typed=0;$('storyBar').style.setProperty('--n',SCENES.length);$('storyBar').style.setProperty('--k',storyScene)}
function endStory(skipped){
 if(!storyOn)return;storyOn=false;storySound(false);
 const el=$('story');el.classList.add('out');
 setTimeout(()=>{el.hidden=true;document.body.classList.remove('story-on')},skipped?150:400);
 const d=storyDone;storyDone=null;d?.();
}
function nextScene(){storyScene++;storyT=0;if(storyScene>=SCENES.length)endStory(false);else{setLine();if(storyScene===2)siren()}}
function storyFrame(dt){
 storyT+=dt;const sc=SCENES[storyScene];
 if(!sc)return;
 const n=Math.min(sc.text.length,Math.floor(storyT*42));
 if(n!==typed){typed=n;$('storyLine').textContent=sc.text.slice(0,n);if(n%3===0&&sc.text[n-1]!==' ')blip()}
 drawScene(storyScene,storyT,sc.d);
 if(storyT>=sc.d)nextScene();
}
// --- desenho em baixa resolução ---
const R_=(x,y,w,h,c)=>{sg.fillStyle=c;sg.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function dither(x,y,w,h,c,level){sg.fillStyle=c;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(BAYER[((y+j)&3)*4+((x+i)&3)]<level)sg.fillRect(x+i,y+j,1,1)}
function sky(top,bottom,h){for(let y=0;y<h;y++){const k=y/h;sg.fillStyle=css(mixC(hex(top),hex(bottom),Math.round(k*6)/6));sg.fillRect(0,y,SW,1)}}
function stars(seed,h){for(let i=0;i<40;i++){const x=(i*73+seed*31)%SW,y=(i*41+seed*17)%h;R_(x,y,1,1,i%5?'#5a6283':'#cfd6ff')}}
function moon(x,y,r){for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j));R_(x-w,y+j,w*2+1,1,'#d8def0')}R_(x-2,y-1,2,2,'#aab2cc');R_(x+2,y+2,3,2,'#aab2cc')}
function skyline(y,seed,col,lit,t){let x=0,i=0;while(x<SW){const w=14+((i*37+seed)%18),h=20+((i*53+seed)%38);R_(x,y-h,w,h,col);for(let wy=y-h+4;wy<y-4;wy+=6)for(let wx=x+3;wx<x+w-3;wx+=5){const on=((wx*7+wy*13+seed)%11)<3;if(on&&lit)R_(wx,wy,2,3,((wx+wy+Math.floor(t*2))%17===0)?'#3b3a2c':'#f4d77a')}x+=w+1;i++}}
function person(x,y,c,frame){R_(x+1,y,2,2,c);R_(x,y+2,4,4,c);if(frame%2){R_(x,y+6,1,3,c);R_(x+3,y+6,1,3,c)}else{R_(x+1,y+6,1,3,c);R_(x+2,y+6,1,3,c)}}
function car(x,y,body,frame,police){R_(x,y+3,22,5,body);R_(x+4,y,13,4,body);R_(x+6,y+1,4,2,'#9fc4d8');R_(x+11,y+1,4,2,'#9fc4d8');R_(x+3,y+7,4,3,'#111');R_(x+15,y+7,4,3,'#111');R_(x+21,y+4,1,2,'#ffe9a0');R_(x,y+4,1,2,'#c2241b');if(police){R_(x+8,y-1,3,1,frame%2?'#ff2a3a':'#3a2a5a');R_(x+11,y-1,3,1,frame%2?'#2a3a5a':'#2a8cff')}}
function snakeSeg(x,y,len,size,t,body,eye){for(let i=len;i>=0;i--){const px=x-i*size*.9,py=y+Math.sin(t*6-i*.8)*size*.6,s=Math.max(1,Math.round(size*(1-i/len*.5)));R_(px,py,s,s,body)}if(eye){R_(x+size-1,y,1,1,eye)}}
function rotSprite(spr,cx,cy,ang){const w=spr.width,h=spr.height,src=spr.getContext('2d').getImageData(0,0,w,h).data,c=Math.cos(ang),s=Math.sin(ang),r=Math.ceil(Math.hypot(w,h)/2);for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const sx=Math.round(x*c+y*s+w/2),sy=Math.round(-x*s+y*c+h/2);if(sx<0||sy<0||sx>=w||sy>=h)continue;const i=(sy*w+sx)*4;if(src[i+3]<128)continue;sg.fillStyle='rgb('+src[i]+','+src[i+1]+','+src[i+2]+')';sg.fillRect(Math.round(cx+x),Math.round(cy+y),1,1)}}
// Sobrevivente em silhueta (pés em x,y), com pistola e boné.
function survivor(x,y,k,c,fr){const r=(a,b,w,h,col=c)=>R_(x+a*k,y-b*k,w*k,h*k,col);r(3,24,6,5);r(2,25,9,2);r(1,18,9,8);r(2,10,3,8);r(6,10,3,8);r(1,2,3,1);r(6,2,3,1);r(9,16,6,2);r(14,17,2,3);r(15,16,1,1,'#ffe9a0');if(fr%8<4)r(4,22,1,1,'#3a3a4a')}
let truckSpr=null;
function truck(){if(truckSpr)return truckSpr;const c=document.createElement('canvas');c.width=64;c.height=24;const g=c.getContext('2d');const r=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 r(0,2,44,16,'#8b929c');r(0,2,44,2,'#b7bec7');r(0,16,44,2,'#5b616a');for(let i=6;i<44;i+=8)r(i,4,1,12,'#727983');
 r(16,6,12,9,'#f2c22c');r(20,7,4,4,'#1b1b1b');r(17,12,3,2,'#1b1b1b');r(24,12,3,2,'#1b1b1b');r(21,8,2,2,'#f2c22c');
 r(45,6,15,12,'#d23b2c');r(52,8,7,5,'#9fc4d8');r(45,6,15,1,'#ff6b55');r(59,14,3,2,'#ffe9a0');
 r(4,17,6,6,'#111');r(32,17,6,6,'#111');r(49,17,6,6,'#111');r(6,19,2,2,'#555');r(34,19,2,2,'#555');r(51,19,2,2,'#555');
 return truckSpr=c}
function barrel(x,y,t){R_(x,y,5,7,'#2f8a3a');R_(x,y+1,5,1,'#1b4d21');R_(x,y+5,5,1,'#1b4d21');R_(x+1,y+2,1,2,'#7dff8a');const gl=(Math.sin(t*8+x)>0);if(gl)dither(x-2,y-2,9,11,'#7dff8a',3)}
function drawScene(i,t,d){
 const g=sg;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,SW,SH);
 const fr=Math.floor(t*8);
 // sobe a cena pra deixar a legenda embaixo sem cobrir a ação
 if(i<5){g.fillStyle='#07070c';g.fillRect(0,0,SW,SH);g.setTransform(1,0,0,1,0,-26)}
 if(i===0){ // caminhão tomba
   sky('#05060f','#1c1a3a',110);stars(1,90);moon(262,30,10);
   skyline(118,5,'#141529',true,t);skyline(124,19,'#0d0e1d',true,t);
   R_(0,124,SW,56,'#22232e');for(let x=0;x<SW;x+=24)R_(x+(Math.floor(t*4)%2),150,12,2,'#d7c46a');R_(0,124,SW,2,'#3a3b4a');
   R_(0,124,SW,1,'#4a4b5c');
   const tx=t<1.8?lerp(-70,140,ease(t/1.8)):140+Math.min(14,(t-1.8)*30),rt=clampN((t-1.8)/.55,0,1),tilt=rt*Math.PI,hop=Math.sin(rt*Math.PI)*16;
   if(t>1.4&&t<2.3)for(let k=0;k<6;k++)R_(tx+60-Math.random()*30,147+Math.random()*4,1,1,Math.random()<.5?'#ffd25a':'#ff7a2a');
   rotSprite(truck(),tx+32,140-hop,tilt);if(rt>=1&&t<2.6)for(let k=0;k<8;k++)R_(tx+10+Math.random()*50,128+Math.random()*16,2,2,Math.random()<.5?'#8a8f99':'#ffd25a');
   if(t>2.1){const n=Math.min(5,Math.floor((t-2.1)*4)+1);for(let k=0;k<n;k++){const bt=t-2.1-k*.22;if(bt<0)continue;const bx=tx+20+bt*(18+k*9),by=150+Math.abs(Math.sin(bt*7))*-4*Math.max(0,1-bt);barrel(bx,by,t)}
     const pw=Math.min(90,(t-2.4)*40);if(pw>0){for(let y=0;y<5;y++){const w=pw*(1-Math.abs(y-2)/3);dither(Math.round(tx+40-w/2+pw/2),157+y,Math.round(w),1,'#57ff6a',y===2?14:9)}}}
   if(t>1.8&&t<2.05)R_(0,0,SW,SH,'rgba(255,255,255,.18)');
 }else if(i===1){ // bueiro e cobras crescendo
   sky('#05060f','#121428',40);stars(4,36);R_(0,40,SW,10,'#22232e');R_(0,40,SW,1,'#4a4b5c');
   R_(146,40,28,3,'#0b0b10');
   for(let y=50;y<180;y+=1){sg.fillStyle=y<95?((y*7)%5?'#3a2a1f':'#33251b'):'#2a1f17';sg.fillRect(0,y,SW,1)}
   dither(0,50,SW,45,'#4a3626',4);
   R_(156,43,8,52,'#15161d');for(let y=46;y<94;y+=5)R_(155,y,10,1,'#555b66');
   for(let y=96;y<170;y++){const w=Math.floor(Math.sqrt(Math.max(0,37*37-(y-133)**2))*4.2);R_(160-w,y,w*2,1,'#0e1016')}
   const lvl=148;R_(10,lvl,300,20,'#0f2326');
   const spread=clampN((t-1)*70,0,150);R_(160-spread,lvl,spread*2,20,'#1d5c2a');dither(160-spread-6,lvl,spread*2+12,20,'#57ff6a',spread>0?3:0);
   for(let k=0;k<6;k++){const dy=((t*60+k*22)%90);if(t<3.6)R_(159+(k%2),43+dy,2,3,'#7dff8a')}
   for(let k=0;k<5;k++){const sx=60+k*52,touched=Math.abs(sx-160)<spread,grow=touched?clampN((t-1.2-Math.abs(sx-160)/70)*1.1,0,1):0,size=lerp(1.5,5,grow);
     snakeSeg(sx+Math.sin(t*1.5+k)*10,lvl-2-size,6+Math.round(grow*6),size,t+k,grow>.5?'#5fbf4a':'#3d7b33',grow>.6?(fr%4?'#ff3a3a':'#ffd23a'):null)}
 }else if(i===2){ // evacuação
   const flash=fr%2;sky(flash?'#1a0710':'#070a1c','#2a1330',120);stars(7,60);
   skyline(122,33,'#151427',false,t);
   const hx=lerp(-40,360,t/d);R_(hx,22,26,7,'#2b2f3a');R_(hx+22,24,10,2,'#2b2f3a');R_(hx-12+(fr%2)*6,19,40,1,'#8a8f99');R_(hx+8,29,1,3,'#2b2f3a');
   for(let y=30;y<124;y++){const w=Math.floor((y-30)*.35);dither(Math.round(hx+10-w),y,w*2+1,1,'#f7e9a0',3)}
   R_(0,122,SW,58,'#1d1e28');R_(0,122,SW,2,'#3a3b4a');for(let x=-((t*120)%30);x<SW;x+=30)R_(x,152,14,2,'#d7c46a');
   for(let k=0;k<9;k++){const px=((k*41+t*(46+k*6))%380)-30;person(px,128+(k%3)*3,k%3?'#c9c3d6':'#e2a96b',fr+k)}
   car(((t*150)%420)-60,140,'#4a7bd1',fr,false);car(((t*120+200)%420)-60,156,'#d1d4dc',fr,true);car(((t*170+90)%420)-60,148,'#c93e3e',fr,false);
   R_(0,0,SW,SH,flash?'rgba(255,40,60,.07)':'rgba(40,90,255,.07)');
 }else if(i===3){ // ficou pra trás
   sky('#04050c','#14152a',110);stars(9,90);moon(60,34,12);skyline(124,51,'#0e0f1e',false,t);
   R_(0,124,SW,56,'#191a24');R_(0,124,SW,1,'#3a3b4a');
   const bx=lerp(170,300,t/d),bs=Math.max(4,Math.round(lerp(26,10,t/d)));R_(bx,128-bs/2.6,bs,bs/2.6,'#c9a43a');R_(bx+1,128-bs/2.6+1,bs-2,2,'#f4e3a0');R_(bx+bs-2,127,1,1,'#ff3a3a');
   const sx=96,sy=138;
   for(let y=0;y<26;y++){const w=Math.floor(y*1.6);dither(sx+14,sy-6+y-13,Math.round(80+y*2),1,'#f7e9a0',2+((y+fr)%3===0))}
   survivor(sx-6,sy+8,2,'#050509',fr);
   for(let k=0;k<4;k++){const px=((k*90+t*30)%340)-10,py=160+Math.sin(t*3+k)*3;R_(px,py,3,2,'#c8c3b0')}
 }else if(i===4){ // cobras saindo
   R_(0,0,SW,SH,'#06070d');for(let y=0;y<SH;y++)if(y>100)R_(0,y,SW,1,y%2?'#0b0c14':'#0d0e17');
   const holes=[[50,150],[110,128],[220,130],[275,155],[160,168]];
   holes.forEach(([x,y],k)=>{R_(x-10,y-2,20,4,'#000');R_(x-11,y-2,1,4,'#2a2b33');R_(x+10,y-2,1,4,'#2a2b33');const st=t-.4-k*.5;if(st>0){const h=Math.min(30,st*40);for(let s=0;s<h;s+=2){const ox=Math.sin(s*.25+t*5)*3;R_(x-3+ox,y-s,6,3,'#3e7a34')}R_(x-5+Math.sin(h*.25+t*5)*3,y-h-4,10,6,'#4f9a43');const ex=x-3+Math.sin(h*.25+t*5)*3;R_(ex,y-h-3,2,2,fr%3?'#ff3a3a':'#ffd23a');R_(ex+4,y-h-3,2,2,fr%3?'#ff3a3a':'#ffd23a');if(fr%6<2)R_(ex+2,y-h+2,1,3,'#ff4a6a')}});
   for(let k=0;k<Math.floor(t*12);k++){const x=(k*67)%SW,y=20+(k*37)%80;if((fr+k)%9)R_(x,y,1,1,'#ff3a3a'),R_(x+3,y,1,1,'#ff3a3a')}
   const sx=150,sy=118;survivor(sx-4,sy+8,2,'#1c1c2a',fr);
   for(let y=0;y<14;y++)dither(sx+5-y*2,sy-8+y*0,y*4+2,1,'#f7e9a0',0);
   if(t>3.6&&t<3.8)R_(0,0,SW,SH,'rgba(255,20,40,.25)');
 }else{ // título
   R_(0,0,SW,SH,'#06070d');stars(13,SH);
   const k=ease(t/.6);g.textAlign='center';g.textBaseline='alphabetic';
   g.font='40px '+FONT;g.fillStyle='#173214';g.fillText('HISS',SW/2+4,78+4);g.fillStyle='#fffbf0';g.fillText('HISS',SW/2,78-(1-k)*20);
   g.fillStyle='#173214';g.fillText('HAVOC',SW/2+4,122+4);g.fillStyle='#c5ff75';g.fillText('HAVOC',SW/2,122+(1-k)*20);
   if(t>1){g.font='10px '+FONT;g.fillStyle=fr%2?'#ffd23a':'#fff4dc';g.fillText('ONDA 01 · SOBREVIVA',SW/2,150)}
   g.textAlign='left';
 }
 g.setTransform(1,0,0,1,0,0);
 // vinheta pontilhada
 for(let y=0;y<SH;y+=1){const e=Math.min(y,SH-1-y);if(e<6)dither(0,y,SW,1,'#000',16-e*2.6)}
}
function blip(){if(muted)return;if(typeof sfxBlip==='function'&&sfxBlip())return;try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.type='square';o.frequency.value=520+Math.random()*80;g.gain.setValueAtTime(.012,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0005,audio.currentTime+.04);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.05)}catch{}}
function siren(){if(muted)return;try{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';for(let i=0;i<8;i++){o.frequency.setValueAtTime(620,t+i*.5);o.frequency.linearRampToValueAtTime(880,t+i*.5+.25);o.frequency.linearRampToValueAtTime(620,t+i*.5+.5)}g.gain.setValueAtTime(.02,t);g.gain.linearRampToValueAtTime(0,t+4);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+4.1)}catch{}}
function storySound(on){
 try{
   if(on){if(muted)return;audio??=new AudioContext();audio.resume?.();const o=audio.createOscillator(),o2=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.value=55;o2.type='sine';o2.frequency.value=82.4;const f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=260;g.gain.setValueAtTime(0,audio.currentTime);g.gain.linearRampToValueAtTime(.05,audio.currentTime+1.5);o.connect(f);o2.connect(f);f.connect(g);g.connect(audio.destination);o.start();o2.start();storyAudio={o,o2,g}}
   else if(storyAudio){const {o,o2,g}=storyAudio;g.gain.cancelScheduledValues(audio.currentTime);g.gain.setValueAtTime(g.gain.value,audio.currentTime);g.gain.linearRampToValueAtTime(0,audio.currentTime+.4);o.stop(audio.currentTime+.45);o2.stop(audio.currentTime+.45);storyAudio=null}
 }catch{}
}

// ================= CONFIGURAÇÕES (TELA) =================
let settingsOpen=false;
function openSettings(){
 settingsOpen=true;$('settings').hidden=false;renderSettings();
 setTimeout(()=>$('settings').querySelector('button,input')?.focus({preventScroll:true}),30);
}
function closeSettings(focus=true){if(!settingsOpen)return;settingsOpen=false;$('settings').hidden=true;if(focus)$('settingsBtn')?.focus({preventScroll:true})}
function seg(key,opts){return '<div class="cfg-seg" role="radiogroup">'+opts.map(([v,l])=>'<button type="button" role="radio" data-key="'+key+'" data-val="'+v+'" aria-checked="'+(cfg[key]===v)+'">'+l+'</button>').join('')+'</div>'}
function tog(key,on,label){return '<button type="button" class="cfg-tog" data-tog="'+key+'" aria-pressed="'+on+'"><span><i></i></span>'+(on?'LIGADO':'DESLIGADO')+'</button>'}
// (1.32) O menu ficou em abas: Som, Imagem, Controles e Jogo, cada aba só com o que é dela.
const CFG_TABS=[['som','Som'],['imagem','Imagem'],['controles','Controles'],['arsenal','Arsenal'],['itens','Itens'],['jogo','Jogo']];
let cfgTab='som';
function volRow(label,key,hint){return [label,'<input type="range" min="0" max="100" step="5" data-range="'+key+'" value="'+cfg[key]+'" aria-label="'+label+'"><output>'+cfg[key]+'%</output>',null,hint]}
function renderSettings(){
 const tabs={
  som:[
   volRow('Volume geral','volume'),
   volRow('Efeitos','sfxVol','Tiros, cobras, passos, caixa e chefes'),
   volRow('Som ambiente','ambVol','Grilos, vento e o fundo de cada lugar'),
   volRow('Música','musicVol','Trilha do castelo e dos chefes'),
   volRow('Rádio e vozes','voiceVol','Chiado e voz do rádio'),
  ],
  imagem:[
   ['Campo de visão','<input type="range" min="80" max="150" step="1" data-range="fov" value="'+cfg.fov+'" aria-label="Campo de visão"><output>'+cfg.fov+'%</output>'],
   ['Resolução',seg('res',[['leve','Leve'],['normal','Normal'],['nitida','Nítida']])],
   ['Sangue nos acertos',tog('blood',bloodEnabled)],
   ['Mostrar FPS',tog('fps',cfg.fps)],
   ['Tela cheia','<button type="button" class="cfg-tog" data-act="full" aria-pressed="'+!!document.fullscreenElement+'"><span><i></i></span>'+(document.fullscreenElement?'LIGADA':'DESLIGADA')+'</button>'],
  ],
  controles:[
   ['Sensibilidade do mouse','<input type="range" min="0.3" max="2.5" step="0.1" data-range="sens" value="'+cfg.sens+'" aria-label="Sensibilidade"><output>'+Number(cfg.sens).toFixed(1).replace('.',',')+'×</output>'],
   ['Inverter eixo Y',tog('invertY',cfg.invertY)],
  ['Atalhos do teclado','<div class="bind-grid">'+Object.entries(BIND_LABELS).map(([key,label])=>'<button type="button" class="bind-key'+(bindingAction===key?' listening':'')+'" data-bind="'+key+'"><span>'+label+'</span><b>'+esc(bindingAction===key?(bindingError||'Aperte uma tecla'):bindName(cfg.binds[key]))+'</b></button>').join('')+'</div><small class="bind-note">O golpe da faca também dá o parry (V ou o botão lateral M4 do mouse). Esc cancela a troca.</small>','binds'],
   ['Mouse e teclas fixas',cfgFixedKeysHtml(),'binds']
  ],
  // (1.37) o que era a tela Controles e arsenal
  arsenal:[['',cfgArsenalHtml(),'block']],
  itens:[['',cfgItemsHtml(),'block']],
  jogo:[
   ['História ao jogar',seg('story',[['always','Sempre'],['first','1ª vez'],['never','Nunca']])],
   ['Avisar antes de fechar a aba (Ctrl+W)',tog('protectKeys',cfg.protectKeys)],
   ['Créditos de áudio','<a class="cfg-link" href="sounds/credits.txt" target="_blank" rel="noopener">ABRIR</a>','','Gravações CC0 e trilhas usadas no jogo'],
  ],
 };
 if(!tabs[cfgTab])cfgTab='som';
 const bar='<div class="cfg-tabs" role="tablist">'+CFG_TABS.map(([id,l])=>'<button type="button" role="tab" data-tab="'+id+'" aria-selected="'+(cfgTab===id)+'">'+l+'</button>').join('')+'</div>';
 $('cfgRows').innerHTML=bar+'<div class="cfg-page" role="tabpanel">'+tabs[cfgTab].map(([l,c,k,h])=>'<div class="cfg-row'+(k?' cfg-'+k:'')+'"><label>'+l+(h?'<small>'+h+'</small>':'')+'</label><div class="cfg-ctl">'+c+'</div></div>').join('')+'</div>';
 if(cfgTab==='arsenal')cfgDrawGunPics();
}
function bindName(code){return ({KeyW:'W',KeyA:'A',KeyS:'S',KeyD:'D',ShiftLeft:'Shift',ShiftRight:'Shift',Space:'Espaço',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Digit1:'1',Digit2:'2',Digit3:'3',ControlLeft:'Ctrl',ControlRight:'Ctrl'})[code]||code.replace(/^Key/,'').replace(/^Digit/,'')}
function settingsClick(e){
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab){cfgTab=b.dataset.tab;bindingAction=null;renderSettings();sound(640,.05,'square');$('settings').querySelector('[data-tab="'+cfgTab+'"]')?.focus();return}
 if(b.dataset.bind){bindingAction=b.dataset.bind;bindingError='';renderSettings();$('settings').querySelector('[data-bind="'+bindingAction+'"]')?.focus();return}
 if(b.dataset.key){cfg[b.dataset.key]=b.dataset.val;saveCfg();renderSettings();sound(640,.05,'square')}
 else if(b.dataset.tog){const k=b.dataset.tog;if(k==='blood')toggleBlood();else{cfg[k]=!cfg[k];saveCfg()}renderSettings();sound(700,.05,'square');$('settings').querySelector('[data-tog="'+k+'"]')?.focus()}
 else if(b.dataset.act==='full'){(async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}renderSettings()})();sound(700,.05,'square')}
 else if(b.id==='cfgReset'){cfg={...DEFAULTS,binds:{...DEFAULT_BINDS}};saveCfg();renderSettings()}
 else if(b.id==='cfgClose')closeSettings();
}
function settingsInput(e){
 const r=e.target.dataset.range;if(!r)return;
 cfg[r]=Number(e.target.value);store.set('hissSettings',cfg);
 if(r==='volume')masterGains.forEach(g=>{try{g.gain.value=volumeGain()}catch{}});
 if(r.endsWith('Vol'))audioBusSync();
 e.target.nextElementSibling.textContent=r==='sens'?cfg.sens.toFixed(1).replace('.',',')+'×':cfg[r]+'%';
}

// Ao soltar o controle de volume, toca uma amostra daquele grupo pra ouvir o nível.
function settingsPreview(e){
 const r=e.target.dataset.range;if(!r||muted||!audio||!(r==='volume'||r.endsWith('Vol')))return;
 try{
   audio.resume?.();
   if(r==='ambVol'&&typeof sfxHas==='function'&&sfxHas('ambcrickets'))sfxPlayAt('ambcrickets',audioBus('amb'),audio.currentTime,{vol:.8,len:1.4,jitter:0});
   else if(r==='voiceVol'&&typeof campVoice==='function')campVoice(0,.05,false);
   else if(r==='musicVol'&&typeof sfxHas==='function'&&sfxHas('gong'))sfxPlayAt('gong',audioBus('music'),audio.currentTime,{vol:.35,len:1,jitter:0});
   else blip();
 }catch{}
}

// ================= MONTAGEM =================
function inject(){
 const arena=$('arena');
 arena.insertAdjacentHTML('beforeend','<div id="screenGore" aria-hidden="true"></div>');
 $('perkIntro').innerHTML='<canvas class="pi-canvas"></canvas>';
 const go=$('go');
 go.insertAdjacentHTML('afterend','<button id="storyBtn" type="button">História</button><button id="settingsBtn" type="button">Configurações</button>');
 $('settingsBtn').insertAdjacentHTML('afterend','<button id="quitBtn" type="button">Sair pro menu</button><p id="menuBest"></p>');
 arena.insertAdjacentHTML('beforeend',
 '<div id="menuCaption" aria-hidden="true"><small>SOBREVOANDO</small><b></b></div>'+
 '<div id="fpsMeter" hidden></div>'+
 '<section id="deathScreen" hidden aria-live="polite"><canvas id="deathDrips"></canvas><div class="ds-scroll"><div class="ds-top"><h2 id="dsTitle" aria-label="Você morreu"></h2><p id="dsCause"></p><button id="dsRevive" type="button">♥ REVIVER AQUI</button></div>'+
  // (1.36) o retrato é o destaque; os números ficam em volta e a tela vai se montando aos poucos
  '<div class="ds-panel"><div class="ds-layout">'+
  '<div class="ds-hero"><div class="ds-pose-wrap"><canvas id="dsPose" class="ds-pose" width="128" height="160" aria-hidden="true"></canvas></div><span id="dsIcon" class="ds-pf-ic" hidden></span>'+
  '<div class="ds-pf"><small>PERFIL DE JOGADOR</small><b id="dsArch"></b><p id="dsArchDesc"></p><small id="dsArch2"></small></div><div id="dsTraits"></div></div>'+
  '<div class="ds-side"><div class="ds-head"><div class="ds-round"><small>SOBREVIVESTE ATÉ A</small><b>ONDA <span id="dsRound"></span></b><em id="dsBest"></em></div><span id="dsRecord" class="ds-badge">★ NOVO RECORDE</span></div>'+
  '<div class="ds-grid" id="dsStats"></div>'+
  '<div class="ds-cols"><div class="ds-card"><h3>ABATES POR ONDA</h3><div id="dsWaves" class="ds-bars"></div></div>'+
  '<div class="ds-card"><h3>ARMAS</h3><div id="dsWeapons"></div></div></div></div></div>'+
  '<div class="ds-actions"><button id="dsAgain" type="button">▶ JOGAR NOVAMENTE</button><button id="dsMenu" type="button">MENU PRINCIPAL</button></div></div></div></section>'+
 '<section id="story" hidden aria-label="História"><canvas id="storyCanvas"></canvas><div class="st-text"><p id="storyLine" aria-live="polite"></p></div><div id="storyBar"></div><button id="storySkip" type="button">PULAR ▶▶</button><small class="st-hint">ESC · ENTER</small></section>'+
 '<section id="settings" hidden role="dialog" aria-label="Configurações"><div class="cfg-box"><h2>CONFIGURAÇÕES</h2><div id="cfgRows"></div><div class="cfg-actions"><button id="cfgReset" type="button">Restaurar padrão</button><button id="cfgClose" type="button">▶ Voltar</button></div></div></section>');
}
function updateMenuButtons(){
 const best=store.get('hissBest',null);
 $('menuBest').textContent=best&&best.games?'★ RECORDE: ONDA '+best.round+' · '+nf(best.kills)+' ABATES':'';
 if(mode==='intro')$('go').textContent='▶ JOGAR';
 $('storyBtn').hidden=mode!=='intro';$('quitBtn').hidden=mode!=='paused';
}
function goPressed(){
 if(mode==='intro'){
   const seen=store.get('hissStorySeen',false);
   if(cfg.story==='always'||cfg.story==='first'&&!seen){playStory(()=>start());return}
 }
 start();
}
function keyCapture(e){
 if(bindingAction){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.repeat)return;
   if(e.code==='Escape'){bindingAction=null;bindingError='';renderSettings();return}
   const conflict=Object.entries(cfg.binds).find(([key,code])=>key!==bindingAction&&BIND_LABELS[key]&&code===e.code);
   if(conflict){bindingError='Já usado: '+(BIND_LABELS[conflict[0]]||conflict[0]);renderSettings();$('settings').querySelector('[data-bind="'+bindingAction+'"]')?.focus();return}
   cfg.binds[bindingAction]=e.code;bindingAction=null;bindingError='';saveCfg();renderSettings();return;
 }
 if(storyOn){if(['Escape','Enter','Space','KeyP'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(e.code==='Space')nextScene();else endStory(true)}}else e.stopImmediatePropagation();return}
 if(settingsOpen&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeSettings();return}
 if(mode==='over'&&deathShown&&e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();start()}
}
function init(){
 inject();installHooks();
 document.fonts?.load('20px '+FONT);document.fonts?.load('40px '+FONT);
 $('go').onclick=goPressed;
 $('storyBtn').onclick=()=>playStory(()=>{});
 $('settingsBtn').onclick=openSettings;
 $('quitBtn').onclick=()=>setMode('intro');
 $('dsAgain').onclick=()=>start();
 $('dsRevive').onclick=deathRevive;
 $('dsMenu').onclick=()=>setMode('intro');
 $('storySkip').onclick=()=>endStory(true);
 $('storyCanvas').onclick=()=>nextScene();
 $('settings').addEventListener('click',settingsClick);$('settings').addEventListener('input',settingsInput);$('settings').addEventListener('change',settingsPreview);
 $('settings').addEventListener('click',e=>{if(e.target.id==='settings')closeSettings()});
 window.addEventListener('keydown',keyCapture,true);
 window.addEventListener('resize',()=>{if(storyOn)fitStory()});
 newStats();
 $('fpsMeter').hidden=!cfg.fps;
 enterMenu();updateMenuButtons();
}
return {init,playStory,stats:()=>S,cfg:()=>cfg,profileOf,fmtDist,fmtTime,setMenuTime:t=>{menuT=t}};
})();
function initUI(){HissUI.init()}
