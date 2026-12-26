'use strict';
// Tabela das armas, recuo da câmera, dispersão e configuração de sangue.
// Upward camera kick in radians, indexed by equipped weapon.
const recoilByWeapon=[.055,.038,.36,.07,.16,.047,.13,.20,.11,.033,.012,.12];
let recoilX=0,recoilZ=0,sprayIndex=0,lastShot=-Infinity,lastShotWeapon=-1;
const sprayDrift=[.16,.24,.30,.18,-.24,-.34,-.24,-.12,.30,.35,.23,.12];
const barrelLengths=[.20,.485,.96,.74,1.26,.36,.64,.82,.84,.59,.62,.42];
let smoke=[],blood=[],projectiles=[],electricFields=[],shotNoise=null;
const bloodSettingKey='hiss-havoc:blood';
let bloodEnabled=false;
bloodEnabled=true;try{bloodEnabled=localStorage.getItem(bloodSettingKey)!=='off'}catch{}
function updateBloodSetting(){
 $('blood-effect').setAttribute('aria-pressed',String(bloodEnabled));
 $('blood-effect-state').textContent=bloodEnabled?'Ligado':'Desligado';
}
function toggleBlood(){
 bloodEnabled=!bloodEnabled;
 if(!bloodEnabled)blood=[];
 try{localStorage.setItem(bloodSettingKey,bloodEnabled?'on':'off')}catch{}
 updateBloodSetting();
}
function applyRecoil(){
 const shotPitch=cam.pitch;
 if(clock-lastShot>.45) sprayIndex=0;
 lastShot=clock;lastShotWeapon=weapon;
 const strength=recoilByWeapon[weapon]*(aimed?.86:1)*(weapon===lmgId&&packed?.65:1)*(crouchBlend>.5?crouchRecoil:1);
 cam.pitch=clamp(cam.pitch+strength,-verticalLimit,verticalLimit);
 cam.yaw+=strength*sprayDrift[sprayIndex++%sprayDrift.length];
 if(weapon===2){
   // (1.36) Rocket jump da Boomstick com Pack-a-Punch mais fraco (pedido do Lobo): ainda levanta, uns 2 m em vez
   // de 5,4 m, só uma vez por pulo, e atirando pro chão o empurrão pra trás quase some (antes atravessava o mapa).
   const rocket=packed&&!onGround&&!boostLanding&&jumpHeight>floorHeight(cam.x,cam.z)+.06&&shotPitch<-.52;
   const force=(packed?(onGround?37:22):12)*(rocket?.3:1);
   recoilX=-Math.sin(cam.yaw)*force;recoilZ=-Math.cos(cam.yaw)*force;
   if(rocket){jumpSpeed=Math.max(jumpSpeed,8.4);boostLanding=true}
 }
 if(weapon!==crossbowId&&weapon!==flameId)emitSmoke();
 const [pp,pr,pf]=shotPunch[weapon];addPunch(pp*(aimed?.7:1),pr*(sprayIndex%2?1:-1),pf);
}
function recoverRecoil(dt){

 const decay=Math.exp(-8*dt), travel=(1-decay)/8;
 move(cam,recoilX*travel,recoilZ*travel,.32);
 recoilX*=decay;recoilZ*=decay;
}
const guns=[{name:'Pistola',cap:12,damage:1,delay:.23,load:1.12,color:'b78cce'},{name:'Submetralhadora',cap:24,damage:2,delay:.13,load:1.35,color:'78c9a7'},{name:'Boomstick',cap:2,damage:2,delay:.63,load:1.55,color:'ed939b',reserve:36},{name:'Carabina',cap:18,damage:3.4,delay:.14,load:1.26,color:'a587eb'},
{name:'Sniper',cap:5,damage:8,delay:.92,load:1.8,color:'7cb9c5'},
{name:'Raygun',cap:10,damage:3,delay:.40,load:1.68,color:'65fdb1'},
{name:'Revólver',cap:6,damage:5,delay:.38,load:1.45,color:'e4ab6d'},
{name:'Pump Shotgun',cap:6,damage:1.24,delay:.66,load:1.8,color:'bf9973',range:21,pellets:5,spread:.029},
{name:'Metralhadora leve',cap:48,damage:2.8,delay:.135,load:2.85,color:'7f9973'},
{name:'Besta',cap:1,damage:7,delay:.52,load:.85,color:'d19063',projectile:'bolt',reservePerLoad:8},
{name:'Bafo de Dragão',cap:50,damage:.8,delay:.075,load:2.25,color:'f08a3c',flame:true,range:8},
// Ceifadora (nerf 1.14.3): damage 8→7, rehit .4→.5 s (tempo até a mesma serra poder cortar a mesma cobra de novo), packedMul 2.2→2.0.
// Autoaim mais fraco: seek 17→13 m (PaP 22→16), turn 8→5.5 (PaP 11→7), seekCone .15→.4 (só persegue cobra bem à frente). PaP solta 1 serra, não 2. Ricochetes 2→1 (PaP 5→3).
{name:'Ceifadora',cap:4,damage:7,delay:.62,load:2.1,color:'c9d3d8',projectile:'saw',reserve:32,rehit:.5,packedMul:2,flight:70,seek:13,packedSeek:16,turn:5.5,packedTurn:7,seekCone:.4,bounces:1,packedBounces:3}];
const flameId=10,sawId=11;
function magazineCapacity(){
 const base=guns[weapon].cap;
 if(weapon===2)return packed?4:2; // 1.28: Boomstick com 2 cartuchos, 4 com Pack-a-Punch
 return packed?Math.ceil(base*1.5):base;
}
