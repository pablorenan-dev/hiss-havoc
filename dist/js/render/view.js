'use strict';
// Chute na vista, renderView() e desenho em primeira pessoa.
// ---- Front kick: a full leg in view space, driven by keyframes ----
// [time, knee, ankle, toe angle] where the toe angle tips the foot from forward (0) to straight up (π/2).
const legFrames=[
 [0,[.25,-1.0,.46],[.25,-1.48,.66],.3],
 [.11,[.19,-.37,.66],[.16,-.70,1.06],.75],
 [.18,[.13,-.63,.80],[.06,-.31,1.24],1.8],
 [.29,[.13,-.60,.84],[.06,-.28,1.30],1.78],
 [.42,[.19,-.39,.66],[.16,-.71,1.04],.75],
 [.62,[.25,-1.0,.46],[.25,-1.48,.66],.3]];
function legPose(t){
 let i=0;while(i<legFrames.length-2&&t>legFrames[i+1][0])i++;
 const [t0,k0,a0,r0]=legFrames[i],[t1,k1,a1,r1]=legFrames[i+1];
 let u=clamp((t-t0)/(t1-t0),0,1);
 u=i===1?1-(1-u)**3:easeMotion(u);
 return {knee:lerp3(k0,k1,u),ankle:lerp3(a0,a1,u),toe:mix(r0,r1,u)};
}
function drawLeg(){
 const t=bootDuration-bootTime,{knee,ankle,toe}=legPose(t);
 if(t>.6)return;
 const hip=[.29,-1.36,.16];
 // Foot frame: f runs heel to toe, n is the top of the foot, s across it.
 drawLegAt(hip,knee,ankle,[0,Math.sin(toe),Math.cos(toe)],[0,Math.cos(toe),-Math.sin(toe)],[1,0,0],1.3);
 // Speed streaks while the foot drives forward.
 const drive=bump(t,.12,.15,.17,.21);
 if(drive>.05)for(let i=0;i<3;i++){
   const o=add3(ankle,[(i-1)*.07,.04+i*.03,-.05]);
   face([o,add3(o,[0,0,-.30*drive]),add3(o,[0,.012,-.30*drive]),add3(o,[0,.012,0])],'d9d2c2',.9);
 }
}
// Perna inteira de hip a ankle, com a bota no referencial (f frente do pé, n de cima, s de lado). Usada no chute e no pisão do glory kill.
function drawLegAt(hip,knee,ankle,f,n,s,k){
 const pants='56603f',pantsDark='3f4730',boot='5a3e2b',bootDark='33241a',sole='17120e',lace='c9b28a';
 limb(hip,knee,.135,.112,pants,10);
 limb(lerp3(hip,knee,.92),lerp3(knee,ankle,.08),.118,.11,pantsDark,10);
 limb(knee,lerp3(knee,ankle,.68),.104,.084,pants,10);
 limb(lerp3(knee,ankle,.30),lerp3(knee,ankle,.46),.104,.1,pantsDark,10);
 limb(lerp3(knee,ankle,.64),lerp3(knee,ankle,.72),.088,.086,pantsDark,10);
 limb(ankle,lerp3(ankle,knee,.33),.082,.08,boot,10);
 limb(lerp3(ankle,knee,.30),lerp3(ankle,knee,.37),.088,.088,bootDark,10);
 const P=pts=>pts.map(([u,v])=>[u*k,v*k]);
 framePrism(ankle,f,n,s,.15,P([[-.075,-.075],[.20,-.075],[.235,-.045],[.215,-.005],[.10,.05],[0,.07],[-.075,.05]]),boot);
 framePrism(ankle,f,n,s,.156,P([[.15,-.078],[.203,-.078],[.239,-.046],[.218,-.002],[.15,.029]]),bootDark);
 framePrism(ankle,f,n,s,.164,P([[-.082,-.1],[.24,-.1],[.25,-.072],[-.082,-.072]]),sole);
 framePrism(ankle,f,n,s,.166,P([[-.086,-.1],[.0,-.1],[.0,-.035],[-.086,-.035]]),sole);
 framePrism(ankle,f,n,s,.152,P([[-.08,-.03],[-.01,-.03],[-.01,.058],[-.08,.046]]),bootDark);
 for(let i=0;i<4;i++){
   const u=.015+i*.032,v=(u<.10?.07-.2*u:.05-.478*(u-.10))+.004;
   framePrism(ankle,f,n,s,.10,P([[u-.007,v-.004],[u+.007,v-.004],[u+.007,v+.007],[u-.007,v+.007]]),lace);
 }
}
function kickView(){
 if(glory)return gloryView();
 if(bootTime<=0)return knifeTime>0?knifeView():tossTime>0?throwView():{pitch:0,roll:0,lunge:0,fov:0};
 const t=bootDuration-bootTime,chamber=bump(t,0,.11,.30,.58),strike=bump(t,.11,.18,.27,.52);
 return {pitch:-.075*chamber-.05*strike,roll:.05*bump(t,0,.10,.13,.30)-.04*strike,lunge:.22*strike,fov:.08*strike};
}
function renderView(){
 const kick=kickView(),shake=fireShake(),saved=[cam.x,cam.z,cam.pitch,cameraRoll,cam.yaw];
 cam.pitch+=punch.p+kick.pitch+shake.pitch;cameraRoll+=punch.r+kick.roll+shake.roll;cam.yaw+=shake.yaw;
 cam.x+=Math.sin(cam.yaw)*kick.lunge;cam.z+=Math.cos(cam.yaw)*kick.lunge;
 viewFov=punch.f+kick.fov;
 try{render()}finally{[cam.x,cam.z,cam.pitch,cameraRoll,cam.yaw]=saved}
}
function drawFirstPerson(){
 const sceneDepth=depth;
 weaponDepth.fill(0);
 depth=weaponDepth;
 drawWeapon();
 drawBottle();
 depth=sceneDepth;
}
