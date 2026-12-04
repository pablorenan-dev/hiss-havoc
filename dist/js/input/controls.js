'use strict';
// Controles: mouse, teclado, código dev, modo demo e controles de toque.
function look(dx,dy){if(glory)return;let gain=.003*(1-.42*zoom);cam.yaw+=dx*gain;turnLean=clamp(turnLean+dx*.00075,-.065,.065);swayX=clamp(swayX+dx*.00045,-.07,.07);swayY=clamp(swayY+dy*.00045,-.05,.05);cam.pitch=clamp(cam.pitch-dy*gain,-verticalLimit,verticalLimit)}
canvas.onpointerdown=e=>{if(mode!=='live')return;if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};return}};canvas.onmousedown=e=>{if(mode!=='live'||e.sourceCapabilities?.firesTouchEvents)return;if(e.button===2){aimed=true;return}if(e.button===3){e.preventDefault();knife();return}if(e.button!==0)return;held=true;fire(true);if(!document.pointerLockElement){try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}}};
document.onpointermove=e=>{if(mode!=='live')return;if(e.pointerType==='touch'){if(drag&&drag.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY}}else if(document.pointerLockElement===canvas||e.target===canvas)look(e.movementX||0,e.movementY||0)};
window.onpointerup=e=>{if(!drag||drag.id===e.pointerId)drag=null;};window.onmouseup=e=>{if(e.button===2)aimed=false;else if(e.button===0)held=false};document.onpointerlockchange=()=>{if(!document.pointerLockElement&&mode==='live'&&matchMedia('(pointer:fine)').matches)setMode('paused')};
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
$('demo').onclick=()=>{setDemo(!demoMode);sound(demoMode?640:320,.1)};setDemo(demoMode);
let stickId=null;function joystick(e){let r=$('stick').getBoundingClientRect();stick.x=clamp((e.clientX-r.left-r.width/2)/(r.width*.4),-1,1);stick.z=clamp(-(e.clientY-r.top-r.height/2)/(r.height*.4),-1,1);moveKnob()}
function moveKnob(){const k=$('stick').firstElementChild;if(k)k.style.transform=`translate(calc(-50% + ${stick.x*32}px),calc(-50% + ${-stick.z*32}px))`}
$('stick').onpointerdown=e=>{stickId=e.pointerId;e.target.setPointerCapture(e.pointerId);joystick(e)};$('stick').onpointermove=e=>{if(stickId===e.pointerId)joystick(e)};$('stick').onlostpointercapture=()=>{stickId=null;stick={x:0,z:0};moveKnob()};
for(let b of document.querySelectorAll('[data-act]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);switch(b.dataset.act){case'aim':aimed=!aimed;b.setAttribute('aria-pressed',String(aimed));break;case'run':runTouch=!runTouch;b.setAttribute('aria-pressed',String(runTouch));break;case'fire':touchFire=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY};fire(true);break;case'boot':boot();break;case'knife':knife();break;case'dash':dash();break;case'slide':slide();break;case'crouch':if(mode==='live'&&onGround)setCrouchToggle(!crouchToggle);break;case'parry':knife();break;case'jump':jumpTouch=true;jump();break;case'grenade':toss();break;case'light':toggleFlashlight();break;case'reload':reload()}};b.onlostpointercapture=()=>{if(b.dataset.act==='fire')touchFire=false;if(b.dataset.act==='jump')jumpTouch=false}}
