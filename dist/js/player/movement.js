'use strict';
// Movimento do jogador: atalhos, dash, slide, pulo e impulso.
let velocityX=0,velocityZ=0,jumpHeight=0,jumpSpeed=0,landing=0,cameraRoll=0,sprintBlend=0,turnLean=0;
const slideDuration=.79,dashBaseSpeed=16.2,momentumLimit=29;
let slideTime=0,slideCooldown=0,slideBlend=0,slideX=0,slideZ=0,slideSpeed=0;
let dashTime=0,dashCooldown=0,dashBlend=0,dashX=0,dashZ=0,dashSpeed=0;
let queuedJump=0,hopGrace=0,jumpTouch=false,onGround=true;
function bindCode(action){return (typeof HissUI!=='undefined'?HissUI.cfg().binds?.[action]:null)||({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',run:'ShiftLeft',jump:'Space',knife:'KeyV',kick:'KeyB',grenade:'KeyG',dash:'KeyX',slide:'KeyC',reload:'KeyR',use:'KeyE',light:'KeyF',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',lookLeft:'ArrowLeft',lookRight:'ArrowRight'})[action]}
function bindDown(action){const code=bindCode(action);return !!keys[code]||(action==='run'&&keys.ShiftRight)}
function movementInput(){
 return {
   x:(bindDown('right')?1:0)-(bindDown('left')?1:0)+stick.x,
   z:(bindDown('forward')?1:0)-(bindDown('back')?1:0)+stick.z
 };
}
function dash(){
 const fromSlide=slideTime>0;
 if(mode!=='live'||(dashCooldown>0&&!fromSlide)||stamina<22)return;
 const {x,z}=movementInput(),length=Math.hypot(x,z);
 const heading=cam.yaw+Math.atan2(x,z);
 dashX=length>.05?Math.sin(heading):fromSlide?slideX:Math.sin(cam.yaw);
 dashZ=length>.05?Math.cos(heading):fromSlide?slideZ:Math.cos(cam.yaw);
 const carry=Math.max(0,velocityX*dashX+velocityZ*dashZ);
 dashSpeed=clamp(carry*(fromSlide?1.30:1.14),dashBaseSpeed,momentumLimit);
 velocityX=dashX*dashSpeed;velocityZ=dashZ*dashSpeed;
 dashTime=.18;dashCooldown=.39;slideTime=0;stamina-=22;
 if(!sfxNamed('dash',.6,1))sfxNamed('whoosh',.45,1.2);sound(177,.18,'triangle');
}
function slide(){
 const sprintHeld=bindDown('run')||runTouch;
 const speed=Math.hypot(velocityX,velocityZ);
 const fromDash=dashTime>0;
 if(mode!=='live'||(!sprintHeld&&!fromDash)||aimed||!onGround||slideCooldown||
    (!fromDash&&speed<3.7)||stamina<12)return;
 slideX=fromDash?dashX:velocityX/speed;slideZ=fromDash?dashZ:velocityZ/speed;
 slideSpeed=clamp(speed*(fromDash?1.08:1.25),10.2,momentumLimit);
 velocityX=slideX*slideSpeed;velocityZ=slideZ*slideSpeed;
 slideTime=slideDuration;slideCooldown=.86;dashTime=0;stamina-=12;
 sfxNamed('whoosh',.4,.8);sound(135,.29,'triangle');
}
function jump(){
 if(mode!=='live')return;
 if(!onGround){queuedJump=.15;return}
 if(slideTime>0&&Math.hypot(velocityX,velocityZ)<7.1){
   velocityX=slideX*7.1;velocityZ=slideZ*7.1;
 }
 queuedJump=hopGrace=0;slideTime=0;onGround=false;jumpSpeed=5.7;
 if(typeof footJump==='function')footJump();
}
function steerMomentum(dt,x,z,n,speed){
 if(n<=.03)return;
 const current=Math.hypot(velocityX,velocityZ),desired=cam.yaw+Math.atan2(x,z);
 const heading=current<.05?desired:Math.atan2(velocityX,velocityZ);
 const turn=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));
 const angle=heading+clamp(turn,-2.55*dt,2.55*dt);
 const pace=current+clamp(speed*Math.min(n,1)-current,0,16*dt);
 velocityX=Math.sin(angle)*pace;velocityZ=Math.cos(angle)*pace;
}
function movePlayer(dt,x,z,n,running,speed){
 const airborne=!onGround;
 const dashing=dashTime>0,sliding=slideTime>0&&!airborne;
 const blend=1-Math.exp(-(n>.03?33:28)*dt);
 dashCooldown=Math.max(0,dashCooldown-dt);
 slideCooldown=Math.max(0,slideCooldown-dt);
 dashBlend=mix(dashBlend,dashing?1:0,1-Math.exp(-24*dt));
 slideBlend=mix(slideBlend,sliding?1:0,1-Math.exp(-16*dt));
 if(dashing){
   velocityX=dashX*dashSpeed;velocityZ=dashZ*dashSpeed;
   dashTime=Math.max(0,dashTime-dt);
   if(!dashTime&&!airborne)hopGrace=.12;
 }else if(sliding){
   const glideSpeed=mix(3.9,slideSpeed,(slideTime/slideDuration)**.65);
   velocityX=slideX*glideSpeed;velocityZ=slideZ*glideSpeed;
   slideTime=Math.max(0,slideTime-dt);
 }else if(airborne||hopGrace>0){
   steerMomentum(dt,x,z,n,speed);
 }else{
   const scale=speed/Math.max(1,n),cos=Math.cos(cam.yaw),sin=Math.sin(cam.yaw);
   velocityX=mix(velocityX,(x*cos+z*sin)*scale,blend);
   velocityZ=mix(velocityZ,(z*cos-x*sin)*scale,blend);
 }
 hopGrace=Math.max(0,hopGrace-dt);
 const oldX=cam.x,oldZ=cam.z,oldFloor=floorHeight(oldX,oldZ);
 move(cam,velocityX*dt,velocityZ*dt,.32);
 const floor=floorHeight(cam.x,cam.z);
 if(onGround&&oldFloor-floor>.18+Math.hypot(cam.x-oldX,cam.z-oldZ)*.8)onGround=false;
 if(onGround)jumpHeight=floor;
 const movedX=cam.x-oldX,movedZ=cam.z-oldZ;
 const distance=Math.hypot(movedX,movedZ);
 if(dt>0){
   if(Math.abs(movedX)<Math.abs(velocityX*dt)*.9)velocityX=movedX/dt;
   if(Math.abs(movedZ)<Math.abs(velocityZ*dt)*.9)velocityZ=movedZ/dt;
   if(distance<dt*.7){if(sliding)slideTime=0;if(dashing)dashTime=0}
 }
 sprintBlend=mix(sprintBlend,running&&!airborne?1:0,1-Math.exp(-12*dt));
 walk=mix(walk,!airborne&&!sliding&&!dashing&&distance>.001?Math.min(1,distance/(dt*2)):0,blend);
 const stepBefore=step;if(!airborne)step+=distance*mix(2.35,2.9,sprintBlend);
 if(typeof footStep==='function')footStep(stepBefore,step,sliding||dashing||airborne);
 if(!onGround){
   jumpSpeed-=17*dt;jumpHeight+=jumpSpeed*dt;
   if(jumpHeight<=floor&&jumpSpeed<=0){
     const impact=-jumpSpeed;jumpHeight=floor;jumpSpeed=0;onGround=true;hopGrace=.12;
     landing=boostLanding?.32:.17;
     if(boostLanding)landingWave();else if(!(typeof footLand==='function'&&footLand(impact))){sfxNamed('step',.5,.8);sound(103,.12,'triangle')}
     if(queuedJump>0||bindDown('jump')||jumpTouch)jump();
   }
 }
 queuedJump=Math.max(0,queuedJump-dt);
 landing*=Math.exp(-12*dt);
 turnLean*=Math.exp(-10*dt);
 const tilt=clamp(x,-1,1)*.052+turnLean+slideBlend*.082;
 cameraRoll=mix(cameraRoll,(tilt+Math.sin(step*.5)*walk*.018+kick*recoilByWeapon[weapon]*.14)*(1-zoom*.68),1-Math.exp(-12*dt));
 const bob=Math.sin(step)*walk*mix(.035,.086,sprintBlend)*(1-zoom*.68);
 cam.y=1.83+jumpHeight+bob-landing-slideBlend*.74-crouchBlend*crouchDrop;
}
