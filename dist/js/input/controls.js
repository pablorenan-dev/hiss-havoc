'use strict';
// Controles: mouse, teclado, código dev, modo demo e controles de toque.
// Mouse travado (Pointer Lock) sem flick falso (1.14.1).
// Chrome/Edge no Windows às vezes mandam um movementX/Y gigante e falso num único evento
// (pior com mouse de 1000 Hz+, aceleração do Windows ligada, alt+tab ou logo após travar o mouse).
// 1) Pede o movimento cru do mouse (unadjustedMovement), com volta pro modo normal se o navegador não suportar.
// 2) Um salto grande que aparece do nada fica segurando por 1 evento: se o próximo continuar no mesmo
//    sentido, era um flick de verdade e entra inteiro; se não vier nada parecido, é descartado.
// 3) Ignora os primeiros eventos logo depois de travar o mouse, voltar pra janela ou trocar de aba.
const MOUSE_SPIKE=200,mouseFix={skip:0,avg:0,last:0,pend:null,timer:0};
function resetMouseFix(skip){mouseFix.skip=skip||0;mouseFix.avg=0;mouseFix.pend=null;clearTimeout(mouseFix.timer)}
function lockPointer(){if(!canvas.requestPointerLock||document.pointerLockElement===canvas)return;let plain=()=>{try{canvas.requestPointerLock()?.catch?.(()=>{})}catch{}};try{let p=canvas.requestPointerLock({unadjustedMovement:true});if(p&&p.catch)p.catch(err=>{if(err&&err.name==='NotSupportedError')plain()})}catch{plain()}}
function mouseLook(e){if('pointerLockElement' in document&&document.pointerLockElement!==canvas)return;let dx=e.movementX||0,dy=e.movementY||0;if(!dx&&!dy)return;if(mouseFix.skip>0){mouseFix.skip--;return}let now=e.timeStamp||performance.now(),m=Math.hypot(dx,dy),p=mouseFix.pend;if(now-mouseFix.last>80)mouseFix.avg=0;mouseFix.last=now;if(p){mouseFix.pend=null;clearTimeout(mouseFix.timer);if(m>=p.m*.2&&dx*p.dx+dy*p.dy>0){look(p.dx,p.dy);mouseFix.avg=p.m}}if(m>MOUSE_SPIKE&&m>Math.max(mouseFix.avg,15)*8){mouseFix.pend={dx,dy,m};mouseFix.timer=setTimeout(()=>{mouseFix.pend=null},45);return}mouseFix.avg=mouseFix.avg*.6+m*.4;look(dx,dy)}
function look(dx,dy){if(glory)return;let gain=.003*(1-.42*zoom);cam.yaw+=dx*gain;turnLean=clamp(turnLean+dx*.00075,-.065,.065);swayX=clamp(swayX+dx*.00045,-.07,.07);swayY=clamp(swayY+dy*.00045,-.05,.05);cam.pitch=clamp(cam.pitch-dy*gain,-verticalLimit,verticalLimit)}
canvas.onpointerdown=e=>{if(mode!=='live')return;if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};return}};canvas.onmousedown=e=>{if(mode!=='live'||e.sourceCapabilities?.firesTouchEvents)return;if(e.button===2){aimed=true;return}if(e.button===3){e.preventDefault();knife();return}if(e.button!==0)return;held=true;fire(true);if(!document.pointerLockElement)lockPointer()};
document.onpointermove=e=>{if(mode!=='live')return;if(e.pointerType==='touch'){if(drag&&drag.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY}}else mouseLook(e)};
window.onpointerup=e=>{if(!drag||drag.id===e.pointerId)drag=null;};window.onmouseup=e=>{if(e.button===2)aimed=false;else if(e.button===0)held=false};document.onpointerlockchange=()=>{resetMouseFix(2);if(!document.pointerLockElement&&mode==='live'&&matchMedia('(pointer:fine)').matches)setMode('paused')};
window.addEventListener('focus',()=>resetMouseFix(2));document.addEventListener('visibilitychange',()=>resetMouseFix(2));
let devEnabled=false,devSequence='';
function handleDevKey(event){
 if(event.altKey||event.ctrlKey||event.metaKey)return false;
 if(mode==='intro'&&!devEnabled&&!event.repeat){
   const key=event.key;
   devSequence=/^\d$/.test(key)?(devSequence+key).slice(-4):'';
   if(devSequence==='9818'){
     devEnabled=true;
     tell('Modo dev ativado · F3 pontos · F4 onda do chefe',3);
   }
 }
 if(demoMode&&mode==='live'&&event.code==='F2'){event.preventDefault();if(!event.repeat)skipRound();return true}
 if(!(devEnabled||demoMode)||mode!=='live'||event.code!=='F3'&&event.code!=='F4')return false;
 event.preventDefault();
 if(event.code==='F4'){
   if(!event.repeat){round=Math.ceil((round+1)/bossEvery)*bossEvery;mobs=[];venom=[];bossWaves=[];interlude=0;beginRound()}
   return true;
 }
 if(!event.repeat){
   points+=5000;
   hud();
   tell('Modo dev · +5.000 pontos',1.2);
 }
 return true;
}
window.onkeydown=e=>{if(handleDevKey(e))return;if(!e.repeat){if(e.code==='KeyP'||e.code==='Escape'){if(!$('help').hidden)$('close').click();else if(e.code==='KeyP'||mode==='live')pause()}if(e.code===bindCode('jump')&&mode==='live')jump();if(e.code===bindCode('kick'))boot();if(e.code===bindCode('knife'))knife();if(e.code===bindCode('slide'))crouchKey();if(e.code===bindCode('dash'))dash();if(e.code===bindCode('reload'))reload();if(e.code===bindCode('grenade'))toss();if(e.code===bindCode('use'))buy();if(e.code===bindCode('light'))toggleFlashlight();if(e.code===bindCode('slot1'))equipSlot(0);if(e.code===bindCode('slot2'))equipSlot(1);if(e.code===bindCode('slot3')&&slotLimit()===3)equipSlot(2)}keys[e.code]=true;if(mode==='live'&&(e.code==='Space'||e.code.startsWith('Arrow')||e.ctrlKey||e.code.startsWith('Control')))e.preventDefault()};document.addEventListener('fullscreenchange',lockGameKeys);window.onkeyup=e=>keys[e.code]=false;window.onblur=()=>{if(mode==='live')setMode('paused')};
canvas.oncontextmenu=e=>e.preventDefault();$('menu').onclick=pause;$('instructions').onclick=()=>$('guide').click();$('slot0').onclick=()=>equipSlot(0);$('slot1').onclick=()=>equipSlot(1);$('slot2').onclick=()=>equipSlot(2);$('go').onclick=start;$('pause').onclick=pause;$('use').onclick=buy;$('guide').onclick=()=>{if(mode==='live')setMode('paused');$('help').hidden=false};$('close').onclick=()=>$('help').hidden=true;$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'♩':'♪';$('sound').setAttribute('aria-pressed',String(muted));if(muted)stopReloadSound();else sound(640,.12)};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tell('Tela cheia indisponível')}};
$('blood-effect').onclick=toggleBlood;updateBloodSetting();
function setDemo(on){demoMode=on;try{localStorage.setItem('hissDemo',on?'on':'off')}catch{}$('demo').setAttribute('aria-pressed',String(on));$('demo-state').textContent=on?'Ligado':'Desligado';document.body.classList.toggle('demo',on);if(on){hp=maxHP;if(mode!=='intro')points=Math.max(points,DEMO_CASH)}else if(points>=DEMO_CASH)points=500;updateLifeHud();$('score').textContent=on?'∞':points.toLocaleString('pt-BR')}
$('demo').onclick=()=>{setDemo(!demoMode);sound(demoMode?640:320,.1);if(typeof updateMenuButtons==='function')updateMenuButtons()};setDemo(demoMode);
function setRevive(on){infiniteRevive=on;try{localStorage.setItem('hissRevive',on?'on':'off')}catch{}$('revive').setAttribute('aria-pressed',String(on));$('revive-state').textContent=on?'Ligado':'Desligado'}
$('revive').onclick=()=>{setRevive(!infiniteRevive);sound(infiniteRevive?640:320,.1)};setRevive(infiniteRevive);
// Pular onda (só no modo demo): some com as cobras comuns e começa a próxima onda. Com chefe vivo, só limpa as comuns.
function skipRound(){
 if(!demoMode||mode==='intro'||mode==='over')return;
 for(const e of [...mobs])if(!e.boss)mobs.splice(mobs.indexOf(e),1);
 venom=[];bossWaves=[];spawnLeft=0;
 if(mobs.some(e=>e.boss)||bossPending){tell('Cobras comuns fora · o chefe fica',1.4);return}
 interlude=0;round++;beginRound();sound(660,.08,'square');
}
$('skipRound').onclick=()=>{skipRound();if(mode==='paused')pause()};
let stickId=null;function joystick(e){let r=$('stick').getBoundingClientRect();stick.x=clamp((e.clientX-r.left-r.width/2)/(r.width*.4),-1,1);stick.z=clamp(-(e.clientY-r.top-r.height/2)/(r.height*.4),-1,1);moveKnob()}
function moveKnob(){const k=$('stick').firstElementChild;if(k)k.style.transform=`translate(calc(-50% + ${stick.x*32}px),calc(-50% + ${-stick.z*32}px))`}
$('stick').onpointerdown=e=>{stickId=e.pointerId;e.target.setPointerCapture(e.pointerId);joystick(e)};$('stick').onpointermove=e=>{if(stickId===e.pointerId)joystick(e)};$('stick').onlostpointercapture=()=>{stickId=null;stick={x:0,z:0};moveKnob()};
for(let b of document.querySelectorAll('[data-act]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);switch(b.dataset.act){case'aim':aimed=!aimed;b.setAttribute('aria-pressed',String(aimed));break;case'run':runTouch=!runTouch;b.setAttribute('aria-pressed',String(runTouch));break;case'fire':touchFire=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY};fire(true);break;case'boot':boot();break;case'knife':knife();break;case'dash':dash();break;case'slide':slide();break;case'crouch':if(mode==='live'&&onGround)setCrouchToggle(!crouchToggle);break;case'parry':knife();break;case'jump':jumpTouch=true;jump();break;case'grenade':toss();break;case'light':toggleFlashlight();break;case'reload':reload()}};b.onlostpointercapture=()=>{if(b.dataset.act==='fire')touchFire=false;if(b.dataset.act==='jump')jumpTouch=false}}
