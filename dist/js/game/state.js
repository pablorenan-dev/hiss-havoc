'use strict';
// Estado da partida (modo, onda, pontos, vida), som simples, avisos, modo demo, HUD, início, reset, ondas e pausa.
let mode='intro',round=1,points=500,hp=100,stamina=100,weapon=0,ammo=12,grenades=2,clock=0,walk=0,step=0,inv=0,kick=0,cool=0,reloading=0,pumpLoad=null,announcement=0,interlude=0,held=false,muted=false,audio,near=null,keys={},stick={x:0,z:0},runTouch=false,drag=null,touchFire=false,spawnLeft=0,spawnDelay=0;
let aimed=false,zoom=0,venom=[];
let mobs=[],bombs=[],fx=[];function sound(f,d,w='sine'){if(muted)return;try{audio??=new AudioContext();let o=audio.createOscillator(),g=audio.createGain();o.type=w;o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(f*.45,audio.currentTime+d);g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
function tell(s,t=1.6){$('notice').textContent=s;announcement=t}
// Modo demo: vida infinita e todo acerto mata (inclusive chefe e vampiras). Fica salvo no navegador.
const DEMO_CASH=999999;let demoMode=false;try{demoMode=localStorage.getItem('hissDemo')==='on'}catch{}
// Revive infinito (opção do menu, ao lado do modo demo): a vida acaba e tu levanta na hora.
let infiniteRevive=false;try{infiniteRevive=localStorage.getItem('hissRevive')==='on'}catch{}
function updateLifeHud(){
 const shown=Math.ceil(hp);
 $('lifeFill').style.width=(hp/maxHP*100)+'%';
 $('lifeText').textContent=demoMode?'∞':shown;
 if(!$('lifeIcon').firstChild)$('lifeIcon').innerHTML=hudIcon('heart');
 // A barra cresce com a Vitalidade e pisca em vermelho com pouca vida.
 $('arena').style.setProperty('--hp-max',maxHP/100);
 $('arena').classList.toggle('low-hp',hp>0&&hp<=maxHP*.3);
}
function recoverHealth(dt){
 // Demo: pontos infinitos. Toda compra é paga e o saldo volta ao máximo no frame seguinte.
 if(demoMode&&points<DEMO_CASH){points=DEMO_CASH;hud()}
 if(demoMode&&hp<maxHP){hp=maxHP;updateLifeHud();return}
 const elapsed=Math.max(0,dt-regenDelay);
 regenDelay=Math.max(0,regenDelay-dt);
 if(!elapsed||hp>=maxHP)return;
 const before=Math.ceil(hp);
 hp=Math.min(maxHP,hp+6*elapsed);
 if(Math.ceil(hp)!==before)updateLifeHud();
}
function hud(){
 renderPerkHud();
$('wave').textContent=String(round).padStart(2,'0');$('score').textContent=demoMode?'∞':points.toLocaleString('pt-BR');updateLifeHud();for(let i=0;i<3;i++){$('slot'+i).hidden=i>=slotLimit();$('slot'+i).innerHTML='<kbd>'+(i+1)+'</kbd>'+(i===active?guns[weapon].name:slots[i]?guns[slots[i].weapon].name:'Vazio');$('slot'+i).setAttribute('aria-pressed',String(active===i))}$('weapon').textContent=guns[weapon].name.toUpperCase()+(packed?' ★':'');$('ammo').innerHTML=(reloading&&!pumpLoad?'··':ammo)+'<i>/ '+reserve+'</i>';$('ammo').classList.toggle('empty',(!reloading||pumpLoad)&&ammo===0);$('ammo').classList.toggle('low',!reloading&&ammo>0&&ammo<=magazineCapacity()*.25);$('bombs').innerHTML=hudIcon(perks.has(grenadeId)?'pulse':'grenade')+'<b>×'+grenades+'</b>';$('bombs').title=perks.has(grenadeId)?'Granadas de pulso':'Granadas';renderPowerHud()}
function setMode(m){mode=m;document.body.dataset.state=m;aimed=false;zoom=0;document.querySelector('[data-act=aim]').setAttribute('aria-pressed','false');$('headline').innerHTML=m==='paused'?'PAUSA':m==='over'?'FIM DE<br><em>JOGO</em>':'HISS<br><em>HAVOC</em>';$('summary').textContent=m==='over'?'Tu chegou à onda '+round+'.':m==='paused'?'Partida pausada na onda '+round+'.':'Sobrevive às ondas de cobras gigantes pelas ruas da vila.';held=touchFire=runTouch=jumpTouch=false;document.querySelector('[data-act=run]').setAttribute('aria-pressed','false');keys={};stick={x:0,z:0};$('go').hidden=m==='live';$('touch').classList.toggle('live',m==='live');$('arena').classList.toggle('livearena',m==='live');$('go').textContent=m==='over'?'↻  JOGAR DE NOVO':m==='paused'?'▶  CONTINUAR':'▶  JOGAR';if(m!=='live'){stopReloadSound();if(document.pointerLockElement)document.exitPointerLock();$('use').style.display='none'}}
function reset(){stopReloadSound();$('slashes')?.replaceChildren();pumpLoad=null;resetDistricts();weaponSwap=null;reloadTotal=0;dashTime=dashCooldown=dashBlend=dashSpeed=queuedJump=hopGrace=0;onGround=true;regenDelay=0;antiCreeperCharges=0;$('spray-effect').classList.remove('active');$('reviveEffect').classList.remove('active');$('arena').classList.remove('reviving');$('perkIntro').classList.remove('active');drink=null;knifeTime=bootTime=bootFreeze=0;Object.assign(punch,{p:0,vp:0,r:0,vr:0,f:0,vf:0});swayX=swayY=viewFov=0;slideTime=slideCooldown=slideBlend=slideX=slideZ=slideSpeed=0;boxDraw=null;if(chestSite&&boxSiteIndex!==0)moveChest(0);boxRolls=0;boostLanding=false;$('pickup').className='';velocityX=velocityZ=jumpHeight=jumpSpeed=landing=cameraRoll=sprintBlend=turnLean=0;recoilX=recoilZ=sprayIndex=0;lastShot=-Infinity;lastShotWeapon=-1;smoke=[];flames=[];blood=[];projectiles=[];embers=[];roundDrops=dryKills=0;electricFields=[];Object.assign(cam,{x:0,y:1.8,z:-15,yaw:0,pitch:.035});round=1;points=500;reserve=36;packed=false;insta=kills=0;drops=[];doublePoints=freezeTime=nukeFlash=0;lastDropKind='';maxHP=hp=100;damageFlash=hitFlash=0;perks.clear();active=0;slots=[{weapon:0,ammo:12},null];weapon=0;ammo=12;grenades=2;stamina=100;walk=step=inv=cool=reloading=interlude=0;mobs=[];bombs=[];venom=[];fx=[];bossWaves=[];bossPending=0;bossesSlain=0;bossKnock=null;resetCastle();resetGore();resetGlory();resetMoves();beginRound();hud()}
function beginRound(){
 bloodMoon=round===bloodMoonRound;redWave=isRedWave(round)&&!bossRound(round);
 spawnLeft=redWave?Math.round(5+round*.75):waveSize(round)+(bloodMoon?10:0);
 spawnDelay=redWave?1.5:.3;interlude=0;roundDrops=0;nextStragglerCheck=0;
 $('arena').classList.toggle('blood-moon',bloodMoon);
 $('arena').classList.toggle('red-wave',redWave);
 $('moonTag').hidden=!bloodMoon&&!redWave;
 $('moonTag').textContent=redWave?'ONDA VERMELHA':'LUA DE SANGUE';
 if(redWave){
   tell('ONDA VERMELHA · '+String(round).padStart(2,'0'),3.2);
   sfxNamed('gong',.7,.55);sound(130,.8,'sawtooth');sound(196,.6,'triangle');
 }else if(bloodMoon){
   tell('LUA DE SANGUE · ONDA 12',3.2);
   sfxNamed('gong',.8,.45);sound(97,.72,'triangle');sound(147,.58,'sine');
 }else{
   tell('ONDA '+String(round).padStart(2,'0'),2);
   sfxNamed('bell',.45,.7);sound(470,.2);
 }
 bossPending=0;
 if(bossRound(round)){spawnLeft=Math.round(spawnLeft*.4);bossPending=4.5;tell('ONDA '+round+' · O CHÃO ESTÁ TREMENDO…',3.2);sound(55,1.4,'sawtooth')}
 hud();
}
function start(){loadGunSamples();if(mode!=='paused')reset();setMode('live');canvas.focus();if(matchMedia('(pointer:fine)').matches)lockPointer()}
function pause(){if(!$('help').hidden)return;if(mode==='live')setMode('paused');else if(mode==='paused')start()}
