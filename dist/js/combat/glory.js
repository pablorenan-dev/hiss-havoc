'use strict';
// Glory kills (1.12.0): cobra com pouca vida pode ficar atordoada (pisca laranja, losango em cima da cabeça).
// Com a faca (V, M4 ou botão de toque) perto dela, o jogador dá uma investida até a cobra e executa:
// fica invulnerável durante a animação, ganha vida e munição, e no fim empurra as cobras em volta.
// Ganchos no jogo: tryStagger em damage(), staggerThink em chase(), droop em parts(), staggerLook em snake(),
// tryGlory em knife(), updateGlory em update(), drawGloryView em drawWeapon(), resetGlory em reset().
const staggerLine=.3,staggerChance=.55,staggerTime=5,gloryRange=7.5,gloryHeal=20,gloryLunge=.2;
const gloryDurations={rip:1.5,stomp:1.2,jaw:1.65,dagger:1.55,toss:1.25};
let glory=null,lastGloryKind='',gloryReadyTarget=null;

// ---- Atordoamento ----
function staggerable(e){
 return !e.boss&&!e.condessa&&!(e.mist>0)&&!(e.fuse>0)&&!e.glory&&!e.flight&&!e.staggerUsed&&spawnProgress(e)>=1;
}
function tryStagger(e){
 if(!staggerable(e)||e.hp>e.maxHp*staggerLine)return;
 e.staggerUsed=true;
 if(Math.random()>=staggerChance)return;
 e.staggered=staggerTime;e.leap=0;e.windup=0;e.lift=0;e.shove=0;
 fx.push({x:e.x,y:floorHeight(e.x,e.z)+1.1*breeds[e.type].size,z:e.z,t:.3,life:.3,r:.9,color:'ffb347'});
 sound(520,.12,'square');sound(260,.22,'triangle');
}
function staggerThink(e,dt){
 e.staggered=Math.max(0,e.staggered-dt);
 e.phase=(e.phase||0)+dt*1.6;
 const wobble=Math.sin(clock*3.1+e.x)*.5+.5;
 e.droop=e.staggered>0?.32+wobble*.14:0;
 e.heading=(e.heading??0)+Math.sin(clock*2.3+e.z)*dt*.6;
 if(!e.staggered){e.droop=0;sound(300,.12,'triangle')}
}
// Pisca laranja e branco, como a cobra "pedindo" a execução.
function staggerLook(e,b){
 const k=.35+.35*Math.sin(clock*13),white=Math.sin(clock*13)>.7;
 return {...b,body:mixHex(b.body,white?'fff0c8':'ff8a1e',k),belly:mixHex(b.belly,'ffd08a',k*.6)};
}
// Losango girando em cima da cabeça. Fica maior e mais forte quando dá pra executar.
function drawStaggerMark(e,h,s){
 const ready=gloryReadyTarget===e,y=h[1]+(.75+.08*Math.sin(clock*5))*s,r=(ready?.22:.15)*s,spin=clock*3;
 const pts=[0,1,2,3].map(i=>[h[0]+Math.cos(spin+i*Math.PI/2)*r,y,h[2]+Math.sin(spin+i*Math.PI/2)*r]);
 const top=[h[0],y+r*1.5,h[2]],bottom=[h[0],y-r*1.5,h[2]],col=ready?(Math.sin(clock*16)>0?'ffffff':'ff6a1e'):'ffb347';
 for(let i=0;i<4;i++){const n=(i+1)%4;face([pts[i],pts[n],top],col,1.3-i*.08);face([pts[n],pts[i],bottom],col,1-i*.08)}
}

// ---- Achar a cobra e começar ----
function gloryCandidate(){
 if(mode!=='live'||glory)return null;
 const fx0=Math.sin(cam.yaw),fz0=Math.cos(cam.yaw);let best=null,score=Infinity;
 for(const e of mobs){
   if(!(e.staggered>0)||e.glory)continue;
   const head=parts(e).h,dx=head[0]-cam.x,dz=head[2]-cam.z,d=Math.hypot(dx,dz);
   if(d>gloryRange||Math.abs(floorHeight(e.x,e.z)-jumpHeight)>1.3)continue;
   const facing=d<.01?1:(dx*fx0+dz*fz0)/d;
   if(d>2.4&&facing<.55)continue;
   if(d>.01&&rayBlock([cam.x,jumpHeight+.72,cam.z],[dx/d,0,dz/d])<d-.3)continue;
   const value=d*(1.6-facing);
   if(value<score){score=value;best=e}
 }
 return best;
}
function pickGloryKind(e){
 if(e.type===4)return 'toss';
 if(perks.has(daggerId))return 'dagger';
 const options=e.type===2?['jaw','jaw','stomp']:e.type===redId||e.type===vampId?['jaw','rip','stomp']:['rip','stomp','jaw'];
 const pool=options.filter(k=>k!==lastGloryKind);
 return lastGloryKind=pool[Math.floor(Math.random()*pool.length)];
}
// Ponto onde o jogador para, na linha entre ele e a cabeça da cobra, sem entrar em parede.
function gloryStand(head,kind,s){
 let dx=cam.x-head[0],dz=cam.z-head[2],d=Math.hypot(dx,dz);
 if(d<.01){dx=-Math.sin(cam.yaw);dz=-Math.cos(cam.yaw);d=1}
 const want=kind==='stomp'?.85:kind==='toss'?.5+.3*s:kind==='jaw'?.75+.7*s:.62+.5*s;
 for(let k=want;k<=Math.max(want,d);k+=.15){
   const x=head[0]+dx/d*k,z=head[2]+dz/d*k;
   if(!blocked(x,z,.3))return [x,z];
 }
 return [cam.x,cam.z];
}
function tryGlory(){
 const e=gloryCandidate();
 if(!e)return false;
 startGlory(e);
 return true;
}
function startGlory(e){
 const kind=pickGloryKind(e),s=breeds[e.type].size*(e.elite?1.3:1);
 e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);
 e.glory=true;e.staggered=0;e.droop=kind==='stomp'?.45:.15;e.shove=0;e.lift=0;e.leap=0;e.windup=0;
 const head=parts(e).h,stand=gloryStand(head,kind,s);
 glory={e,kind,s,t:0,dur:gloryDurations[kind],fromX:cam.x,fromZ:cam.z,fromYaw:cam.yaw,fromPitch:cam.pitch,stand,
   headW:head,corpse:null,killed:false,thrown:false,dagger:perks.has(daggerId),bloody:0};
 held=false;touchFire=false;aimed=false;knifeTime=bootTime=0;
 inv=Math.max(inv,glory.dur+.9);
 tell('',0);
 sound(140,.18,'sawtooth');if(!muted)try{audio??=new AudioContext();noiseBurst(audio.currentTime,.22,'bandpass',1400,500,.16,1.2)}catch{}
}

// ---- Vida, munição e empurrão no fim ----
function gloryReward(){
 hp=Math.min(maxHP,hp+gloryHeal);regenDelay=0;
 const gun=guns[weapon];
 if(!gun.flame&&gun.projectile!=='saw')reserve=Math.min(fullReserve({weapon,packed}),reserve+Math.max(2,Math.ceil(magazineCapacity()*.5)));
 points+=100*pointScale();
 updateLifeHud();hud();
 const pickup=$('pickup');pickup.className='';void pickup.offsetWidth;
 pickup.innerHTML='<span>GLORY KILL</span>';pickup.className='drop-glory';
 tell('+'+gloryHeal+' de vida · munição · +'+100*pointScale(),1.6);
}
function gloryShockwave(){
 for(const enemy of mobs){
   if(enemy===glory.e||enemy.boss)continue;
   const dx=enemy.x-cam.x,dz=enemy.z-cam.z,d=Math.hypot(dx,dz);
   if(d>4.6)continue;
   enemy.pushX=d>.01?dx/d:Math.sin(cam.yaw);enemy.pushZ=d>.01?dz/d:Math.cos(cam.yaw);
   enemy.shove=Math.max(enemy.shove||0,6*(1-d/5.5));enemy.slow=Math.max(enemy.slow||0,1.6);enemy.leap=0;enemy.windup=0;
 }
 fx.push({x:cam.x,y:jumpHeight+.12,z:cam.z,r:4.6,t:.32,life:.32,color:'ff9a5a',ring:true});
}
function gloryKill(style){
 const e=glory.e;
 if(glory.killed||!mobs.includes(e))return;
 glory.killed=true;e.glory='end';
 killStyle=style;
 const last=corpses[corpses.length-1];
 damage(e,0,true,false,cam,null);
 killStyle=null;
 glory.corpse=corpses[corpses.length-1]!==last?corpses[corpses.length-1]:null;
 // Muito sangue: tela, chão e espirro extra.
 for(let i=0;i<3;i++)splatterScreen(1,'blast');
 screenBlood=Math.min(.3,screenBlood+.05);
 glory.bloody=1;
 gloryReward();
 hitFlash=.2;$('hitmarker').classList.toggle('critical',true);
}

// ---- Câmera e eventos ----
// De ponto da vista (x direita, y cima, z frente) pro mundo, com a câmera atual.
function viewToWorld(v){
 const c=Math.cos(cam.yaw),sn=Math.sin(cam.yaw),pc=Math.cos(cam.pitch),ps=Math.sin(cam.pitch);
 const dy=v[1]*pc+v[2]*ps,zz=v[2]*pc-v[1]*ps;
 return [cam.x+v[0]*c+zz*sn,cam.y+dy,cam.z+zz*c-v[0]*sn];
}
function worldToView(w){
 const c=Math.cos(cam.yaw),sn=Math.sin(cam.yaw),pc=Math.cos(cam.pitch),ps=Math.sin(cam.pitch);
 const dx=w[0]-cam.x,dy=w[1]-cam.y,dz=w[2]-cam.z,zz=dx*sn+dz*c;
 return [dx*c-dz*sn,dy*pc-zz*ps,zz*pc+dy*ps];
}
const passed=(prev,now,mark)=>prev<mark&&now>=mark;
function updateGlory(dt){
 if(!glory){
   gloryReadyTarget=mode==='live'?gloryCandidate():null;
   gloryHint(!!gloryReadyTarget);
   return;
 }
 gloryHint(false);gloryReadyTarget=null;
 const g=glory,e=g.e,prev=g.t;g.t+=dt;const t=g.t,s=g.s;
 inv=Math.max(inv,.5);
 // Investida rápida até a cobra.
 const u=1-(1-clamp(t/gloryLunge,0,1))**3;
 cam.x=mix(g.fromX,g.stand[0],u);cam.z=mix(g.fromZ,g.stand[1],u);
 if(passed(prev,t,gloryLunge*.5)){jumpHeight=floorHeight(cam.x,cam.z);jumpSpeed=0;onGround=true}
 const head=g.headW,dx=head[0]-cam.x,dz=head[2]-cam.z,flat=Math.max(.2,Math.hypot(dx,dz));
 let rise=0,dip=0;
 if(g.kind==='stomp'){rise=.45*bump(t,.2,.42,.5,.62);dip=.25*bump(t,.58,.64,.8,1.05)}
 cam.y=1.83+jumpHeight+rise-dip;
 const yaw=Math.atan2(dx,dz),aimHead=g.kind==='stomp'?head[1]-.1:head[1]+.05;
 let pitch=Math.atan2(aimHead-cam.y,flat);
 if(g.kind==='stomp')pitch-=.12*bump(t,.3,.5,.75,1.1);
 if(g.kind==='toss')pitch=mix(pitch,-.06,easeMotion((t-.4)/.3));
 const turn=easeMotion(t/(gloryLunge*.9)),dyaw=Math.atan2(Math.sin(yaw-g.fromYaw),Math.cos(yaw-g.fromYaw));
 cam.yaw=g.fromYaw+dyaw*turn;cam.pitch=mix(g.fromPitch,pitch,turn);
 // A cobra fica parada de frente pro jogador; na execução de pisão a cabeça desaba no chão.
 if(!g.killed&&mobs.includes(e)){
   e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);
   if(g.kind==='stomp')e.droop=mix(.45,1,easeMotion((t-.15)/.3));
   else e.droop=.15;
   e.phase+=dt*(t<.3?3:1.2);
   if(g.kind!=='toss'||t<.3)g.headW=parts(e).h;
 }
 if(t<=gloryLunge+.02||!g.hv0)g.hv0=worldToView(g.headW);
 if(passed(prev,t,gloryLunge)){addPunch(.02,0,-.03);playGore('slam')}
 gloryEvents(prev,t);
 if(t>=g.dur)endGlory();
}
function gloryEvents(prev,t){
 const g=glory,e=g.e,s=g.s,h=g.headW;
 if(g.kind==='rip'){
   if(passed(prev,t,.34)){addPunch(.015,-.02,.01);playGore('slam')}
   if(passed(prev,t,.56)){
     // Facada atravessando o pescoço e a cabeça sai na mão.
     const neck=lerp3(h,parts(e).spine(.08),.6);
     bloodBurst(neck[0],neck[1],neck[2],60,-Math.cos(cam.yaw),Math.sin(cam.yaw),2.6,2.4);
     playGore('stab');playGore('knife');addPunch(.03,.05,-.04);
     gloryKill('gloryRip');
   }
   if(t>.56&&t<1.12&&bloodEnabled&&g.hv0){const w=viewToWorld(add3(heldHeadView(t),[0,-.35*s,0]));for(let i=0;i<3;i++)blood.push({x:w[0],y:w[1],z:w[2],vx:(Math.random()-.5)*.8,vy:-.2-Math.random(),vz:(Math.random()-.5)*.8,t:0,life:.5,size:.035+Math.random()*.03,color:i?'a52436':'f04448'})}
   if(passed(prev,t,.8)){playGore('knife');bloodBurst(h[0],h[1]-.3*s,h[2],40,0,0,1.5,3)}
   if(passed(prev,t,1.12)&&g.corpse?.head){
     const hd=g.corpse.head,w=viewToWorld(heldHeadView(t));
     Object.assign(hd,{held:false,x:w[0],y:w[1],z:w[2],vx:-Math.cos(cam.yaw)*5.5+Math.sin(cam.yaw)*1.5,vy:2.6,vz:Math.sin(cam.yaw)*5.5+Math.cos(cam.yaw)*1.5,vyaw:9,vpitch:-11});
     sound(160,.12,'triangle');
   }
 }else if(g.kind==='stomp'){
   if(passed(prev,t,.62)){
     bloodBurst(h[0],h[1],h[2],90,0,0,0,2.2);
     if(bloodEnabled){
       const look=breeds[e.type];
       for(let i=0;i<16;i++){const a=i*TAU/16+Math.random()*.3,sp=2+Math.random()*3.5;
         addGib(h[0],h[1],h[2],Math.sin(a)*sp,1+Math.random()*2.6,Math.cos(a)*sp,(.05+Math.random()*.07)*s,['e7a3b0','d8c7b2','8f1424',look.body,'f4ecd8','c46b7c'][i%6])}
       addPool(h[0],h[2],1.6*s,0,16);addPool(h[0]+.6,h[2]-.4,.7*s,.1,14);addPool(h[0]-.5,h[2]+.5,.6*s,.15,14);
     }
     playGore('blast');playGore('slam');addPunch(.07,.03,.06);
     gloryKill('gloryStomp');
   }
 }else if(g.kind==='jaw'){
   if(passed(prev,t,.36)){addPunch(.015,0,.01);playGore('slam')}
   if(passed(prev,t,.48)){g.split=parts(e).h;gloryKill('gloryJaw');playGore('knife')}
   if(passed(prev,t,.78)){
     const p=g.split||h;bloodBurst(p[0],p[1],p[2],110,0,0,0,3.6);playGore('blast');addPunch(.04,-.04,-.05);
     for(let i=0;i<3;i++)splatterScreen(1,'blast');
   }
   if(passed(prev,t,1.3)){
     const look=breeds[e.type],p=g.split||h,side=[Math.cos(cam.yaw),-Math.sin(cam.yaw)];
     for(const k of [-1,1])addGib(p[0]+side[0]*k*.3,p[1],p[2]+side[1]*k*.3,side[0]*k*2.4,1.6,side[1]*k*2.4,.3*s,look.body);
     sound(130,.12,'triangle');
   }
 }else if(g.kind==='dagger'){
   if(passed(prev,t,.32)){addPunch(.015,-.02,.01);playGore('slam')}
   if(passed(prev,t,.6)){bloodBurst(h[0],h[1]+.3*s,h[2],50,0,0,0,3.4);playGore('stab');addPunch(.05,0,-.03)}
   if(passed(prev,t,.75)||passed(prev,t,.88)){bloodBurst(h[0],h[1],h[2],22,0,0,1.5,1.6);playGore('knife')}
   if(passed(prev,t,1.0)){gloryKill('dagger');bloodBurst(h[0],h[1],h[2],70,0,0,0,4.2);addPunch(.04,.05,-.05)}
 }else if(g.kind==='toss'){
   if(passed(prev,t,.32)){addPunch(.015,0,.01);playGore('slam')}
   if(t>.3&&t<.72&&mobs.includes(e)){
     // A Creeper sobe presa nas duas mãos e vai pra trás do ombro.
     const target=viewToWorld(tossHands(t).mid),floor=floorHeight(e.x,e.z);
     e.x=target[0]-Math.sin(e.heading)*.38*s;e.z=target[2]-Math.cos(e.heading)*.38*s;
     e.lift=Math.max(0,target[1]-(floor+1.19*s));
   }
   if(passed(prev,t,.72)&&mobs.includes(e)){
     const f=[Math.sin(cam.yaw),Math.cos(cam.yaw)];
     e.glory=false;e.flight={vx:f[0]*15,vy:4.5,vz:f[1]*15,y:floorHeight(e.x,e.z)+e.lift};
     glory.killed=true;gloryReward();playGore('swish');sound(110,.2,'sawtooth');addPunch(-.03,0,-.04);
   }
 }
}
function endGlory(){
 const e=glory.e;
 if(!glory.killed&&mobs.includes(e)){e.glory=false;e.droop=0}
 gloryShockwave();
 cam.y=1.83+jumpHeight;
 inv=Math.max(inv,.6);
 glory=null;
}
// Câmera mais aberta durante a execução, pra caber a cobra e as duas mãos.
function gloryView(){
 const t=glory.t,open=easeMotion(t/gloryLunge)*(1-easeMotion((t-(glory.dur-.25))/.25));
 return {pitch:0,roll:0,lunge:0,fov:-.32*open};
}
function resetGlory(){glory=null;gloryReadyTarget=null;gloryHint(false)}
// Creeper arremessada: voa girando e explode onde cair, pegando as cobras em volta (não fere o jogador).
function gloryFlight(e,dt){
 const f=e.flight;
 f.vy-=14*dt;f.y+=f.vy*dt;
 const nx=e.x+f.vx*dt,nz=e.z+f.vz*dt,floor=floorHeight(nx,nz);
 e.phase+=dt*28;e.heading=(e.heading||0)+dt*14;
 const hitWall=blocked(nx,nz,.25),hitSnake=mobs.some(o=>o!==e&&!o.boss&&Math.hypot(o.x-nx,o.z-nz)<.9);
 if(!hitWall){e.x=nx;e.z=nz}
 e.lift=Math.max(0,f.y-floor);
 if(f.y<=floor||hitWall||hitSnake)creeperGloryBlast(e);
}
function creeperGloryBlast(e){
 const y=floorHeight(e.x,e.z),radius=4.8;
 e.flight=null;
 fx.push({x:e.x,y:y+.32,z:e.z,t:.6,life:.6,r:radius,color:'b6d36c',ring:true});
 fx.push({x:e.x,y:y+.64,z:e.z,t:.3,life:.3,r:1.6,color:'c5e17a',plasma:true});
 sound(82,.35,'sawtooth');playGore('blast');
 const d=Math.hypot(e.x-cam.x,e.z-cam.z);if(d<16)addPunch(.05*(1-d/16),(Math.random()-.5)*.05,.04);
 for(const other of [...mobs]){
   if(other===e||!mobs.includes(other))continue;
   const dist=Math.hypot(other.x-e.x,other.z-e.z);
   if(dist>radius)continue;
   killStyle='blast';damage(other,other.boss?6:(other.maxHp||10)*1.2,false,true,{x:e.x,z:e.z},null);killStyle=null;
 }
 if(mobs.includes(e)){killStyle='blast';damage(e,0,true);killStyle=null}
}

// ---- Aviso na tela ----
let gloryHintShown=null;
function gloryHint(show){
 if(gloryHintShown===show)return;
 gloryHintShown=show;
 const hint=$('gloryHint'),button=document.querySelector('[data-act=knife]');
 if(hint){
   const code=typeof bindCode==='function'?bindCode('knife'):'KeyV';
   hint.querySelector('b').textContent=String(code||'KeyV').replace(/^Key|^Digit/,'');
   hint.classList.toggle('show',show);
 }
 if(button){button.classList.toggle('glory-ready',show);button.textContent=show?'Executar':'Faca'}
}

// ---- Primeira pessoa: braços, faca/adaga, cabeça arrancada e mandíbulas ----
const gloryBlood='8a0d18';
function gloryArm(p,d,side,k=1.45){
 const dn=norm3(d),wrist=add3(p,dn,-.09*k),elbow=add3(wrist,[side*.22,-.45,-.36]);
 limb(add3(elbow,[side*.08,-.3,-.25]),elbow,.1,.09,'46546b',8);
 limb(elbow,wrist,.09,.07,'46546b',8);
 glove(p,dn,k);
 // Luva suja de sangue depois do golpe.
 if(glory?.bloody){
   blob(...add3(p,[side*.02,.03,0]),.035*k,.02*k,.04*k,gloryBlood,6,3);
   blob(...add3(wrist,[0,.035,0]),.03*k,.015*k,.03*k,'a52436',6,3);
 }
}
// Lâmina reta: cabo, guarda e lâmina no plano (dir, up).
function gloryBlade(p,dir,up,dagger,bloody){
 const f=norm3(dir),u=norm3(up),L=dagger?.55:.4,w=dagger?.07:.06;
 limb(add3(p,f,-.07),add3(p,f,.05),.026,.024,'343a40',6);
 const g=add3(p,f,.06);
 limb(add3(g,u,-.07),add3(g,u,.07),.014,.014,dagger?'d8a23a':'81939a',5);
 const at=(a,b)=>add3(add3(g,f,a),u,b);
 const blade=[at(.01,-w*.5),at(L*.75,-w*.55),at(L,0),at(L*.8,w*.5),at(.01,w*.45)];
 face(blade,dagger?'b3122e':'cedee2',1.05);
 face([at(.01,0),at(L,0),at(L*.8,w*.5),at(.01,w*.45)],dagger?'ff5a6a':'edf6fa',1.1);
 if(bloody){face([at(L*.35,-w*.45),at(L*.75,-w*.5),at(L,0),at(L*.7,w*.4),at(L*.4,w*.35)],'a3131f',1);face([at(L*.15,-w*.2),at(L*.4,-w*.3),at(L*.45,w*.25),at(L*.2,w*.2)],'6e0b16',1)}
}
// Posição da cabeça arrancada na mão esquerda.
function heldHeadView(t){
 const g=glory,hv=g.hv0,s=g.s;
 return keyPath(t,[[.56,hv],[.8,add3(hv,[-.22,.08,-.08])],[1.0,add3(hv,[-.42,-.02,-.12])],[1.12,add3(hv,[-.75,.12,.15])]]);
}
function tossHands(t){
 const g=glory,hv=g.hv0,s=g.s;
 const mid=keyPath(t,[[0,add3(hv,[0,-.15*s,.05])],[.32,add3(hv,[0,-.15*s,0])],[.5,add3(hv,[0,.15,-.2])],[.66,[.1,.42,.45]],[.74,[0,.2,1.1]]]);
 return {mid,left:add3(mid,[-.13*s-.03,.04,0]),right:add3(mid,[.13*s+.03,.04,0])};
}
function drawSeveredHead(at,c){
 const P={glow:null,char:0,headHole:false};
 drawDeadHead(c,P,at,1,true);
}
// Meia cabeça (de cima ou de baixo) cortada na boca, com carne, dentes e língua.
function drawJawHalf(at,top,c){
 const look=breeds[c.type],R=[.6,.45,.55],N=10,M=4,rings=[];
 for(let j=0;j<=M;j++){
   const lat=(j/M)*Math.PI/2*(top?1:-1),ring=[];
   for(let i=0;i<N;i++){const a=TAU*i/N;ring.push(at(R[0]*Math.cos(lat)*Math.cos(a),R[1]*Math.sin(lat),R[2]*Math.cos(lat)*Math.sin(a)))}
   rings.push(ring);
 }
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const n=(i+1)%N;face([rings[j][i],rings[j][n],rings[j+1][n],rings[j+1][i]],top?look.body:look.belly,.85+.2*(j/M)*(top?1:.3))}
 // Corte: carne viva por dentro, céu da boca e osso no meio.
 const o=at(0,top?-.005:.005,0),lift=top?-.012:.012;
 face(rings[0],'6e0b16',1);face(rings[0].map(v=>lerp3(o,v,.78)),top?'c4283a':'b02236',1);
 // Garganta escura no fundo, nervuras do céu da boca e o osso partido.
 face(rings[0].map(v=>lerp3(at(0,lift,-.25),v,.32)),'2a0408',1);
 for(let k=-1;k<=1;k+=2)face([at(k*.08,lift,.35),at(k*.3,lift,.05),at(k*.26,lift,.0),at(k*.05,lift,.3)],'7a0f1c',1);
 face([at(-.07,lift*1.5,-.5),at(.07,lift*1.5,-.5),at(.05,lift*1.5,-.3),at(-.05,lift*1.5,-.3)],'f1e4cc',1.1);
 for(let i=-3;i<=3;i++){const a=i*.1,b=.47-Math.abs(i)*.035,fang=Math.abs(i)===2&&top,long=fang?.24:.09;face([at(a-.035,0,b),at(a+.035,0,b),at(a,top?-long:long,b-.01)],'fff4e0',1.25);face([at(a+.035,0,b),at(a,0,b-.05),at(a,top?-long:long,b-.01)],'d8c7b2',1)}
 const feat=(a,y,b,rx,ry,rz,color)=>blob(...at(a,y,b),rx*c.s,ry*c.s,rz*c.s,color,8,4);
 if(top){
   for(const side of [-1,1]){feat(side*.30,.12,.42,.11,.12,.1,'f4ecd8');feat(side*.30,.14,.5,.04,.04,.03,'140a10')}
   if(c.type===2)for(let j=-1;j<=1;j++)feat(j*.23,.40,-.04,.10,.13,.10,'e3c1f2');
   if(c.type===redId)for(const side of [-1,1])feat(side*.24,.36,.12,.07,.19,.07,'3a0c0c');
 }else feat(.03,-.03,.4,.05,.025,.16,'ed839a');
}
function headFrame(center,s,pitch=0,roll=0,yaw=0){
 // Cabeça de frente pra câmera: b (frente da cobra) aponta pra -z da vista.
 return (a,y,b)=>add3(center,rotate3([a*s,y*s,-b*s],[0,0,0],pitch,yaw,roll));
}
function drawGloryView(){
 const g=glory,t=g.t,s=g.s;
 if(!g.hv0)g.hv0=worldToView(g.headW);
 const hv=g.hv0,off=[[-.55,-.95,.35],[.55,-.95,.35]];
 const corpseInfo={s,type:g.e.type};
 if(g.kind==='rip'){
   const grab=add3(hv,[-.03,.4*s,.02]);
   let left=keyPath(t,[[0,off[0]],[.18,add3(off[0],[.1,.3,.1])],[.34,grab],[.56,grab]]);
   if(t>.56){const hh=heldHeadView(t);left=add3(hh,[-.03,.4*s,.02])}
   if(t>1.12)left=keyPath(t,[[1.12,add3(heldHeadView(1.12),[-.03,.4*s,.02])],[1.5,off[0]]]);
   gloryArm(left,[.1,-.35,1],-1);
   if(t>.56&&t<1.12){const hh=heldHeadView(t);drawSeveredHead(headFrame(hh,s,.35*easeMotion((t-.56)/.3),-.3*easeMotion((t-.8)/.3),-1.1*easeMotion((t-.56)/.35)),corpseInfo)}
   const neckY=hv[1]-.42*s;
   const right=keyPath(t,[[0,off[1]],[.25,[.42,-.5,.5]],[.44,[.42,neckY+.05,hv[2]-.12]],[.58,[-.2,neckY-.02,hv[2]+.02]],[.8,[-.25,neckY-.1,hv[2]-.1]],[1.2,off[1]]]);
   gloryArm(right,[-.6,.2,.75],1);
   gloryBlade(add3(right,[-.02,.02,.04]),[-1,.05,.25],[0,1,0],false,t>.56);
 }else if(g.kind==='stomp'){
   // Braços abertos pro equilíbrio e a bota descendo na cabeça.
   const l=keyPath(t,[[0,off[0]],[.4,[-.62,-.35,.45]],[.7,[-.66,-.55,.4]],[1.2,off[0]]]),r=keyPath(t,[[0,off[1]],[.4,[.62,-.32,.45]],[.7,[.66,-.5,.42]],[1.2,off[1]]]);
   if(t>.25&&t<1.05){gloryArm(l,[.3,.2,1],-1);gloryArm(r,[-.3,.2,1],1)}
   drawStompLeg(t);
 }else if(g.kind==='jaw'){
   const open=easeMotion((t-.48)/.32),gone=t>1.3;
   const top=add3(hv,[-.1*open,.4*s+.45*open,.1*open]),bot=add3(hv,[.1*open,-.32*s-.4*open,.1*open]);
   const lHand=t<.48?keyPath(t,[[0,off[0]],[.2,add3(off[0],[.1,.4,.1])],[.36,add3(hv,[-.02,.42*s,.02])]]):gone?keyPath(t,[[1.3,add3(top,[0,0,0])],[1.65,off[0]]]):add3(top,[0,.02,.02]);
   const rHand=t<.48?keyPath(t,[[0,off[1]],[.2,add3(off[1],[-.1,.1,.1])],[.36,add3(hv,[.04,-.34*s,.0])]]):gone?keyPath(t,[[1.3,bot],[1.65,off[1]]]):add3(bot,[0,-.02,.02]);
   gloryArm(lHand,[.1,-.4,1],-1);gloryArm(rHand,[-.1,.5,1],1);
   if(t>=.48&&!gone){
     drawJawHalf(headFrame(add3(top,[0,-.4*s,0]),s,-.6*open,.3*open),true,corpseInfo);
     drawJawHalf(headFrame(add3(bot,[0,.32*s,0]),s,.5*open,-.25*open),false,corpseInfo);
     if(open>.1&&open<.98&&bloodEnabled)for(let i=0;i<4;i++){const v=lerp3(top,bot,Math.random());blob(v[0]+(Math.random()-.5)*.2,v[1],v[2],.03,.03,.03,i%2?'a52436':'f04448',5,3)}
   }
 }else if(g.kind==='dagger'){
   const neck=add3(hv,[-.18*s,-.32*s,.02]);
   const left=keyPath(t,[[0,off[0]],[.2,add3(off[0],[.1,.3,.1])],[.32,neck],[1.0,neck],[1.4,off[0]]]);
   gloryArm(left,[.4,.1,1],-1);
   const topY=hv[1]+.45*s;
   const right=keyPath(t,[[0,off[1]],[.3,[.2,topY+.55,hv[2]-.2]],[.5,[.08,topY+.6,hv[2]-.15]],[.6,[.02,topY+.12,hv[2]-.02]],[.98,[.02,topY+.1,hv[2]-.02]],[1.12,[.08,topY+.75,hv[2]-.2]],[1.55,off[1]]]);
   const twist=easeMotion((t-.68)/.25)*1.6;
   gloryArm(right,[0,-.15,1],1);
   gloryBlade(add3(right,[0,-.03,.03]),[0,-1,.12],[Math.cos(twist),0,Math.sin(twist)],true,t>.6);
 }else if(g.kind==='toss'){
   const {left,right}=tossHands(t);
   const l=t<.32?keyPath(t,[[0,off[0]],[.32,left]]):t>.74?keyPath(t,[[.74,left],[1.25,off[0]]]):left;
   const r=t<.32?keyPath(t,[[0,off[1]],[.32,right]]):t>.74?keyPath(t,[[.74,right],[1.25,off[1]]]):right;
   gloryArm(l,[.5,0,1],-1);gloryArm(r,[-.5,0,1],1);
 }
 projectLayer(layer);
}
// Bota de cima pra baixo: pisão na cabeça, com a perna montada em coordenadas do mundo e passada pra vista.
function drawStompLeg(t){
 if(t<.22||t>1.05)return;
 const g=glory,yaw=cam.yaw,F=[Math.sin(yaw),0,Math.cos(yaw)],R=[Math.cos(yaw),0,-Math.sin(yaw)],U=[0,1,0];
 const at=(r,u,f)=>add3(add3(add3([cam.x,cam.y,cam.z],R,r),U,u),F,f);
 const h=g.headW,toLocal=w=>{const d=sub3(w,[cam.x,cam.y,cam.z]);return [d[0]*R[0]+d[2]*R[2],d[1],d[0]*F[0]+d[2]*F[2]]};
 const top=toLocal(add3(h,[0,.38*g.s,0]));
 const foot=[top[0]*.6+.04,top[1]+.1,top[2]],kneeHit=add3(foot,[.02,.55,-.18]);
 const ankle=keyPath(t,[[.22,[.2,-1.6,.05]],[.42,[.12,-.6,foot[2]*.75]],[.56,[.08,-.45,foot[2]*.85]],[.64,foot],[.86,foot],[1.05,[.2,-1.6,.05]]]);
 const knee=keyPath(t,[[.22,[.22,-1.2,.2]],[.42,[.14,-.1,foot[2]*.6]],[.56,[.1,0,foot[2]*.65]],[.64,kneeHit],[.86,kneeHit],[1.05,[.22,-1.2,.2]]]);
 const hip=add3(knee,[.04,.25,-.3]);
 const V=v=>worldToView(at(...v)),dir=d=>{const o=worldToView([cam.x,cam.y,cam.z]),w=worldToView(add3([cam.x,cam.y,cam.z],d));return sub3(w,o)};
 drawLegAt(V(hip),V(knee),V(ankle),dir(F),dir(U),dir(R),1.45);
 if(t>.62&&bloodEnabled){const a=V(ankle);blob(a[0],a[1]-.06,a[2],.16,.03,.2,gloryBlood,8,3)}
}
