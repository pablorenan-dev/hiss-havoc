'use strict';
// Pose da arma: recuo, ciclo da ação, coreografia da recarga, balanço e mira.
// ---- Weapon pose: recoil, action cycling, reload choreography, sway and aiming ----
// Height of each front sight above the bore line, so aiming lines the sights up with the reticle.
const adsRise=[.144,.14,.153,.138,.142,.055,.14,.158,.13,.144,.085,.075];
// Armas que miram de lado (direcional): lança-chamas, Ceifadora e, desde a 1.27, a Raygun, que antes ficava baixa
// no meio da tela tampando o alvo. A campanha embrulha estas duas pro RPG.
function adsSide(){return weapon===5?-.08:weapon===flameId||weapon===sawId?-.2:-.32}
function adsLift(){return weapon===5?.035:adsRise[weapon]}
function adsTurn(){return weapon===5?.22:0}
// Per-weapon recoil spring: peak pitch, rise time, decay, wobble frequency, push-back, roll, lift and shake.
const fireMotion=[
 {pitch:.26,rise:.028,decay:13,freq:10,back:.075,roll:.07,up:.01,shake:0},
 {pitch:.085,rise:.02,decay:24,freq:0,back:.05,roll:.03,up:0,shake:.03},
 {pitch:1.05,rise:.055,decay:6.2,freq:10.5,back:.22,roll:-.2,up:.08,shake:0},
 {pitch:.13,rise:.024,decay:18,freq:0,back:.08,roll:.035,up:0,shake:.016},
 {pitch:.64,rise:.07,decay:4.2,freq:4.5,back:.26,roll:.10,up:.045,shake:0},
 {pitch:.17,rise:.03,decay:11,freq:16,back:.06,roll:.09,up:.01,shake:.01},
 {pitch:.68,rise:.045,decay:7.5,freq:8,back:.13,roll:.14,up:.03,shake:0},
 {pitch:.36,rise:.04,decay:10,freq:7,back:.17,roll:.08,up:.02,shake:0},
 {pitch:.07,rise:.02,decay:22,freq:0,back:.055,roll:.025,up:0,shake:.035},
 {pitch:.12,rise:.03,decay:12,freq:10,back:.045,roll:.03,up:0,shake:0},
 {pitch:.012,rise:.02,decay:20,freq:0,back:.012,roll:.008,up:0,shake:.012},
 {pitch:.30,rise:.04,decay:9,freq:9,back:.12,roll:-.06,up:.02,shake:0}];
// Camera punch per shot (pitch, roll, field of view), layered over the permanent recoil.
const shotPunch=[[.012,.006,.006],[.006,.004,0],[.07,.03,.05],[.012,.005,.004],[.06,.02,.035],[.014,.01,.01],[.05,.02,.03],[.045,.016,.03],[.009,.006,0],[.01,.004,0],[.002,.002,0],[.03,.01,.015]];
const punch={p:0,vp:0,r:0,vr:0,f:0,vf:0};
let swayX=0,swayY=0,bootFreeze=0,viewFov=0;
// Screen shake after a heavy shot: a fast, fading jolt of the whole view (render only, the aim does not move).
function fireShake(){
 if(weapon!==sniperId||lastShotWeapon!==weapon)return {pitch:0,yaw:0,roll:0};
 const age=clock-lastShot;if(!(age>=0&&age<.5))return {pitch:0,yaw:0,roll:0};
 const a=.03*(1-age/.5)**2;
 return {pitch:a*Math.sin(age*62),yaw:a*.7*Math.sin(age*47+1.7),roll:a*1.4*Math.sin(age*39+.6)};
}
function addPunch(pitch,roll=0,fov=0){punch.vp+=pitch*34;punch.vr+=roll*34;punch.vf+=fov*34}
function updatePunch(dt){
 const steps=Math.max(1,Math.ceil(dt/.008)),h=dt/steps;
 for(let i=0;i<steps;i++)for(const [a,v] of [['p','vp'],['r','vr'],['f','vf']]){
   punch[v]+=(-170*punch[a]-19*punch[v])*h;punch[a]+=punch[v]*h;
 }
 const decay=Math.exp(-9*dt);swayX*=decay;swayY*=decay;
}
function recoilShape(age,m){
 if(!(age<.9))return 0;
 return age<m.rise?Math.sin(Math.PI/2*age/m.rise):Math.exp(-(age-m.rise)*m.decay)*Math.cos((age-m.rise)*m.freq);
}
function boltCycling(){
 return weapon===sniperId&&lastShotWeapon===weapon&&!reloading&&clock-lastShot>.1&&clock-lastShot<.72;
}
function reloadPose(p){
 const o={pitch:0,yaw:0,roll:0,dx:0,dy:0,dz:0};
 if(!reloading)return o;
 const R=bump(p,0,.14,.86,1);
 if(weapon===0){o.pitch=.10*R+.08*pulse(p,.56,.65);o.roll=.55*R;o.dx=-.12*R;o.dy=.15*R;o.dz=-.035*pulse(p,.73,.83)}
 else if(weapon===1){o.pitch=.06*R+.06*pulse(p,.54,.62)+.07*pulse(p,.77,.85);o.roll=.45*R;o.dx=-.09*R;o.dy=.13*R}
 else if(weapon===2){
   const open=bump(p,.02,.15,.74,.80);
   o.pitch=-.12*open+.22*pulse(p,.17,.27)+.42*pulse(p,.74,.89);o.yaw=-.62*open;o.roll=.55*open;o.dx=-.08*open;o.dy=.02*open;o.dz=.16*open;
 }else if(weapon===3){o.pitch=.06*R+.06*pulse(p,.54,.62)+.06*pulse(p,.72,.79);o.roll=.45*R;o.dx=-.09*R;o.dy=.13*R}
 else if(weapon===sniperId){
   // Tilted for the mag swap, a slap when the new mag seats, then rolled back towards the bolt.
   const bolt=bump(p,.58,.64,.82,.88);
   o.pitch=.10*R+.06*pulse(p,.52,.60)-.03*bolt;o.roll=.30*R-.12*bolt;o.dx=-.06*R;o.dy=.05*R;o.dz=-.02*pulse(p,.68,.78);
 }else if(weapon===5){o.pitch=.22*R+.05*Math.sin(p*60)*bump(p,.62,.66,.82,.86);o.roll=.32*R;o.dx=-.04*R;o.dy=.05*R}
 else if(weapon===6){
   const out=bump(p,0,.12,.86,1),up=bump(p,.14,.22,.32,.40),down=bump(p,.36,.44,.66,.74);
   o.pitch=1.0*up-.26*down;o.roll=-.42*out*(1-up*.5)+.38*pulse(p,.74,.85);o.dx=-.06*out;o.dy=.04*out+.07*up;o.dz=-.06*up;
 }else if(weapon===7){
   o.pitch=.10*R;o.roll=.52*R;o.dx=-.06*R;o.dy=.06*R;
   for(let k=0;k<4;k++)o.pitch+=.03*pulse(p,.18+k*.17,.24+k*.17);
   const rack=bump(p,.86,.90,.91,.95);o.pitch-=.05*rack;o.dz+=.03*rack;
 }else if(weapon===lmgId){o.pitch=.10*R-.07*pulse(p,.74,.80);o.roll=.30*R;o.dx=-.06*R;o.dy=.05*R}
 else if(weapon===crossbowId){const draw=bump(p,.22,.30,.60,.66);o.pitch=.18*R+.10*draw;o.roll=.16*R;o.dy=.05*R}
 else if(weapon===flameId){o.pitch=.16*R+.03*(pulse(p,.74,.80)+pulse(p,.82,.88));o.roll=.55*R+.12*pulse(p,.12,.28)-.1*pulse(p,.56,.68);o.dx=-.13*R;o.dy=.17*R}
 else if(weapon===sawId){const cord=bump(p,.76,.82,.84,.92);o.pitch=.10*R+.06*cord;o.roll=.42*R-.12*cord;o.yaw=-.10*R;o.dx=.02*R;o.dy=.07*R;o.dz=-.04*cord}
 return o;
}
function poseWeapon(age,p){
 const m=fireMotion[weapon],shape=recoilShape(age,m),pos=Math.max(0,shape);
 const o=reloadPose(p),ads=clamp(zoom,0,1),kickScale=1-ads*(weapon===2?.45:.62);
 const jx=Math.sin(sprayIndex*2.71+1.3),jy=Math.cos(sprayIndex*1.93+.4);
 o.pitch+=shape*m.pitch*kickScale;
 o.roll+=shape*m.roll*(weapon===2||jx>0?1:-.7)*kickScale;
 o.yaw+=pos*m.shake*jx;o.dx+=pos*m.shake*.6*jy;o.dy+=pos*m.up;
 o.dz-=pos*m.back*(1-ads*.4);
 if(!reloading&&weapon===7){const back=bump(age,.14,.27,.33,.46);o.pitch-=.05*back;o.dz+=.03*back;o.roll+=.05*back}
 if(!reloading&&weapon===sniperId){const cycle=bump(age,.10,.20,.52,.64);o.roll+=.24*cycle;o.pitch+=.05*cycle;o.dx-=.03*cycle;o.dy+=.02*cycle}
 if(!reloading&&weapon===6)o.roll+=.05*pulse(age,.0,.3);
 const offscreen=weaponSwap?(weaponSwap.elapsed<.14?easeMotion(weaponSwap.elapsed/.14):
   1-easeMotion((weaponSwap.elapsed-.14)/.20)):drinkLowered();
 o.pitch-=offscreen*.34;
 if(bootTime>0){const low=bump(bootDuration-bootTime,0,.08,.40,.60);o.pitch-=.55*low;o.roll+=.45*low;o.dy-=.32*low;o.dx+=.08*low}
 const calm=1-ads*.78;
 o.yaw-=swayX*calm;o.pitch+=swayY*calm;o.roll-=swayX*.7*calm;
 o.pitch+=Math.sin(clock*1.7)*.006*calm;o.dx+=Math.sin(clock*.85)*.004*calm;o.dy+=Math.sin(clock*1.7)*.003*calm;
 const arc=Math.sin(Math.PI*ads);o.roll-=arc*.14;o.dy-=arc*.03;o.dz-=arc*.025;
 o.roll+=sprintBlend*.16*(1-ads);o.yaw-=sprintBlend*.09;o.pitch-=sprintBlend*.07;
 const bob=walk*Math.sin(step)*mix(.015,.045,sprintBlend);
 o.yaw+=adsTurn()*ads;
 const side=bob*(1-ads)+offscreen*.19+mix(.018,adsSide(),ads)+o.dx;
 const rise=Math.abs(bob)*(1-ads)-offscreen*.55+o.dy+
   mix(-.065-sprintBlend*.075-(jumpHeight-floorHeight(cam.x,cam.z))*.030+landing*.3-slideBlend*.055,adsLift(),ads);
 xform(0,[.32,-.2,.65],o.pitch,o.yaw,o.roll,[side,rise,.18+o.dz]);
}
// Maps one model-space point through the current pose (used to place muzzle smoke).
function weaponPose(age,p){
 return v=>{const saved=layer;layer=[{v:[v]}];poseWeapon(age,p);const out=layer[0].v[0];layer=saved;return out};
}
function sniperScoped(){
 return weapon===sniperId&&zoom>.35&&!bootTime&&!knifeTime&&!reloading&&!weaponSwap&&!boltCycling();
}
function drawWeapon(){
 const geom=[];layer=geom;
 if(glory){drawGloryView();return}
 if(knifeTime>0){drawKnife();return}
 if(tossTime>0){drawThrow();return}
 const age=lastShotWeapon===weapon?clock-lastShot:Infinity;
 const reloadPhase=reloading&&reloadTotal?(weapon===7&&pumpLoad?pumpPhase():clamp(1-reloading/reloadTotal,0,1)):0;
 const reloadHandling=reloading?easeMotion(reloadPhase/.23)*(1-easeMotion((reloadPhase-.73)/.27)):0;
 makeWeaponModel(age,reloadPhase,reloadHandling);
 drawMuzzleFlash(age);
 drawCasing(age);
 poseWeapon(age,reloadPhase);
 if(bootTime>0)drawLeg();
 projectLayer(geom);
}

