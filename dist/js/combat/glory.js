'use strict';
// Glory kills (1.13.0): cobra com pouca vida pode ficar atordoada (pisca laranja, losango em cima da cabeça).
// Com a faca (V, M4 ou botão de toque) perto dela, o jogador dá uma investida até a cobra e executa:
// fica invulnerável durante a animação, ganha vida e munição, e no fim empurra as cobras em volta.
// Ganchos no jogo: tryStagger em damage(), staggerThink em chase(), droop em parts(), staggerLook em snake(),
// tryGlory em knife(), updateGlory em update(), drawGloryView em drawWeapon(), resetGlory em reset().
// 1.14.0: bem mais raro. 1.21.1: um pouco menos raro, 16% das cobras abaixo de 22% de vida, uma atordoada por vez e 28 s de espera depois de cada atordoamento.
const staggerLine=.33,staggerChance=.22,staggerCooldown=28,staggerTime=5,gloryRange=7.5,gloryHeal=20,gloryLunge=.2;
const gloryDurations={rip:1.6,stomp:1.6,split:2.35,skull:1.65,slash:1.35,toss:1.55};
let glory=null,lastGloryKind='',gloryReadyTarget=null,staggerCool=0;

// ---- Atordoamento ----
function staggerable(e){
 return !e.boss&&!e.condessa&&!(e.mist>0)&&!(e.fuse>0)&&!e.glory&&!e.flight&&!e.staggerUsed&&spawnProgress(e)>=1;
}
function tryStagger(e){
 if(!staggerable(e)||e.hp>e.maxHp*staggerLine)return;
 if(staggerCool>0||glory||mobs.some(m=>m.staggered>0))return;
 e.staggerUsed=true;
 if(Math.random()>=staggerChance)return;
 staggerCool=staggerCooldown;loadGlorySamples();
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
 if(perks.has(daggerId)&&Math.random()<.6)return lastGloryKind='slash';
 const options=e.type===2?['split','stomp','skull']:e.type===redId||e.type===vampId?['split','rip','skull','stomp']:['rip','stomp','skull','split'];
 const pool=options.filter(k=>k!==lastGloryKind);
 return lastGloryKind=pool[Math.floor(Math.random()*pool.length)];
}
// Ponto onde o jogador para, na linha entre ele e a cabeça da cobra, sem entrar em parede.
function gloryStand(head,kind,s){
 let dx=cam.x-head[0],dz=cam.z-head[2],d=Math.hypot(dx,dz);
 if(d<.01){dx=-Math.sin(cam.yaw);dz=-Math.cos(cam.yaw);d=1}
 const want=kind==='slash'?1.1+.5*s:kind==='stomp'?.9:kind==='toss'?.55+.3*s:kind==='split'?.75+.6*s:.62+.5*s;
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
 e.glory=true;e.staggered=0;e.droop=kind==='stomp'?.3:.15;e.shove=0;e.lift=0;e.leap=0;e.windup=0;
 const head=parts(e).h,stand=gloryStand(head,kind,s);
 glory={e,kind,s,t:0,dur:gloryDurations[kind],fromX:cam.x,fromZ:cam.z,fromYaw:cam.yaw,fromPitch:cam.pitch,stand,
   headW:head,ex:e.x,ez:e.z,corpse:null,killed:false,thrown:false,dagger:perks.has(daggerId),bloody:0};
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
 const last=corpses[corpses.length-1],mid=parts(e).spine(.3);
 damage(e,0,true,false,cam,null);
 gloryOrgans(mid,glory.s,16);
 killStyle=null;
 glory.corpse=corpses[corpses.length-1]!==last?corpses[corpses.length-1]:null;
 // Muito sangue: tela, chão e espirro extra.
 for(let i=0;i<3;i++)splatterScreen(1,'blast');
 screenBlood=Math.min(.3,screenBlood+.05);
 glory.bloody=1;
 gloryReward();
 hitFlash=.2;$('hitmarker').classList.toggle('critical',true);
}

// Sangue grosso na tela: manchas grandes que escorrem, bem mais fortes que as dos abates normais.
function gloryScreen(count){
 if(!bloodEnabled)return;
 screenBlood=Math.min(.42,screenBlood+.035*count);
 const overlay=document.getElementById('screenGore');if(!overlay)return;
 overlay.style.setProperty('--blood-opacity',screenBlood.toFixed(3));
 for(let i=0;i<count;i++){
   const stain=paintBloodSplat(true),size=16+Math.random()*20;
   stain.className='gore-splat px wet heavy'+(i%2?' stay':'');
   stain.style.left=(Math.random()*80)+'%';stain.style.top=(Math.random()*70)+'%';
   stain.style.width=size+'vmin';stain.style.height=(size*1.15)+'vmin';
   stain.style.transform='rotate('+((Math.random()-.5)*30|0)+'deg)';
   stain.style.setProperty('--drip',(30+Math.random()*90|0)+'%');
   overlay.appendChild(stain);
 }
 while(overlay.childElementCount>34)overlay.firstElementChild.remove();
}
// Chão todo vermelho em volta: uma poça enorme no meio e várias por cima, vivas e duradouras.
function gloryPools(x,z,s,count,spread=1.6){
 if(!bloodEnabled)return;
 const pool=(px,pz,r,delay)=>{pools.push({x:px,z:pz,r,t:-delay,life:40,seed:Math.random(),color:null,vivid:true});if(pools.length>poolLimit)pools.shift()};
 pool(x,z,2.3*s,0);pool(x+.4,z-.3,1.8*s,.08);
 const n=count*2+6;
 for(let i=0;i<n;i++){const a=i*TAU/n+Math.random()*.7,d=(.3+Math.random()*1.1)*spread*1.4;pool(x+Math.cos(a)*d,z+Math.sin(a)*d,(.5+Math.random()*.8)*s,.04+i*.03)}
 for(let i=0;i<10;i++){const a=Math.random()*TAU,d=(1.2+Math.random()*1.6)*spread*1.4;addPool(x+Math.cos(a)*d,z+Math.sin(a)*d,.12+Math.random()*.22,.1+Math.random()*.5,30)}
}
// Órgãos que ficam no chão: pedaços, coração, fígado e tripas em fila.
function gloryOrgans(p,s,count,spread=3){
 if(!bloodEnabled)return;
 const colors=['7e1525','a52b3b','5d1422','c34b55','e7a3b0','d48a99','4a0a12'];
 for(let i=0;i<count;i++){const a=Math.random()*TAU,sp=1+Math.random()*spread;addGib(p[0],p[1],p[2],Math.sin(a)*sp,1.5+Math.random()*3,Math.cos(a)*sp,(.07+Math.random()*.1)*s,colors[i%colors.length],25+Math.random()*8)}
 for(let k=0;k<2;k++){const a=Math.random()*TAU,sp=1.2+Math.random()*1.5;for(let i=0;i<6;i++)addGib(p[0],p[1]+i*.03,p[2],Math.sin(a)*sp*(1+i*.12),2+i*.15,Math.cos(a)*sp*(1+i*.12),.075*s,i%2?'e7a3b0':'d48a99',25+Math.random()*5)}
}
// Pedaços de cabeça: osso, miolo, olho e carne.
function skullGibs(p,s,count,look,push=3.2){
 if(!bloodEnabled)return;
 const colors=['e7a3b0','d8c7b2','8f1424','f4ecd8','c46b7c','6e0b16',look.body];
 for(let i=0;i<count;i++){const a=Math.random()*TAU,sp=1.4+Math.random()*push;addGib(p[0],p[1],p[2],Math.sin(a)*sp,1+Math.random()*3,Math.cos(a)*sp,(.04+Math.random()*.07)*s,colors[i%colors.length],18+Math.random()*8)}
}
function gloryRain(p,count){if(bloodEnabled)for(let i=0;i<count;i++)blood.push({x:p[0]+(Math.random()-.5)*.2,y:p[1],z:p[2]+(Math.random()-.5)*.2,vx:(Math.random()-.5)*2.4,vy:.5+Math.random()*2.6,vz:(Math.random()-.5)*2.4,t:0,life:.7,size:.035+Math.random()*.04,color:i%3?'a52436':'f04448'})}

// ---- Sons do glory kill (procedurais) ----
// crunch: osso quebrando · squelch: carne molhada · tear: carne rasgando · gush: jato de sangue
// grunt: esforço do personagem · punch: soco · slice: lâmina cortando o ar e a carne.
// Sons reais (1.14.0, Freesound, ver sounds/credits.txt) em sounds/glory/. Cada tipo sorteia uma gravação;
// squelch e grunt continuam sintetizados, e sem os arquivos tudo volta pro som procedural.
const glorySampleBank={
 crunch:['crush-1','crush-2','crush-3','crush-4'],
 punch:['punch-1','punch-2','punch-3','punch-4','punch-5','punch-6','punch-7','punch-8','crush-1','crush-2','crush-3'],
 gush:['gush-1','gush-2'],
 slice:['slice-1','slice-2'],
 tear:['tear-1','tear-2','tear-3','tear-4','tear-5','tear-6'],
 burst:['burst-1','tear-2']
};
const glorySampleGain={crunch:.95,punch:.9,gush:.75,slice:.85,tear:.9,burst:1.05};
const glorySamples={},gloryLastSample={},gloryLastAt={};
let glorySamplesLoading=false,gloryBus=null;
function loadGlorySamples(){
 if(glorySamplesLoading)return;
 try{audio??=new AudioContext()}catch{return}
 glorySamplesLoading=true;
 gloryBus=audio.createDynamicsCompressor();
 gloryBus.threshold.value=-12;gloryBus.ratio.value=3;gloryBus.attack.value=.003;gloryBus.release.value=.2;
 gloryBus.connect(audio.destination);
 for(const name of new Set(Object.values(glorySampleBank).flat()))
   fetch('sounds/glory/'+name+'.ogg').then(r=>{if(!r.ok)throw Error('sem som');return r.arrayBuffer()})
     .then(b=>audio.decodeAudioData(b)).then(buf=>{glorySamples[name]=buf}).catch(()=>{});
}
// Toca uma gravação do tipo; devolve false se nenhuma carregou ou se o mesmo tipo acabou de tocar (evita embolar).
function playGlorySample(kind,t){
 const ready=(glorySampleBank[kind]||[]).filter(n=>glorySamples[n]);
 if(!ready.length||t-(gloryLastAt[kind]??-9)<.14)return false;
 let name=ready[Math.floor(Math.random()*ready.length)];
 if(name===gloryLastSample[kind]&&ready.length>1)name=ready[(ready.indexOf(name)+1)%ready.length];
 gloryLastSample[kind]=name;gloryLastAt[kind]=t;
 const src=audio.createBufferSource(),gain=audio.createGain();
 src.buffer=glorySamples[name];src.playbackRate.value=.9+Math.random()*.18;
 gain.gain.value=glorySampleGain[kind]*(.9+Math.random()*.15);
 src.connect(gain);gain.connect(gloryBus);src.start(t);
 return true;
}
function glorySound(kind,delay=0){
 if(muted)return;
 try{
   audio??=new AudioContext();const t=audio.currentTime+delay;
   loadGlorySamples();
   if(playGlorySample(kind,t)){
     if(kind==='crunch'||kind==='punch')thump(t,120,42,.16,.28);
     return;
   }
   if(kind==='crunch'){for(let i=0;i<5;i++)noiseBurst(t+i*.018+Math.random()*.01,.05,'bandpass',2600+Math.random()*1800,900,.32,3);thump(t,140,45,.18,.4);noiseBurst(t,.12,'lowpass',900,150,.25,.8)}
   else if(kind==='squelch'){noiseBurst(t,.35,'lowpass',700,140,.38,2.4);noiseBurst(t+.03,.22,'bandpass',1100,320,.22,4);thump(t,90,40,.2,.25)}
   else if(kind==='tear'){noiseBurst(t,.42,'bandpass',380,2200,.34,2.2,.04);for(let i=0;i<6;i++)noiseBurst(t+.05+i*.055,.04,'bandpass',1500+Math.random()*1500,700,.18,4);thump(t+.3,110,50,.15,.25)}
   else if(kind==='gush'){noiseBurst(t,1.1,'highpass',2400,900,.16,.7,.02);noiseBurst(t,.6,'bandpass',800,300,.14,1.5,.01)}
   else if(kind==='grunt'){const f=85+Math.random()*25;thump(t,f*1.2,f,.22,.16,'sawtooth');thump(t,f*2.4,f*2,.18,.06,'square')}
   else if(kind==='punch'){thump(t,150,48,.16,.55);noiseBurst(t,.09,'lowpass',1400,220,.35,.9)}
   else if(kind==='slice'||kind==='whoosh'){noiseBurst(t,.22,'highpass',5200,1600,.2,.9,.01);if(kind==='slice'){thump(t,2100,1700,.35,.05,'sine');noiseBurst(t+.12,.25,'lowpass',900,160,.32,1.6)}}
   else if(kind==='burst'){thump(t,70,28,.6,.6);noiseBurst(t,.8,'lowpass',600,90,.45,.9)}
 }catch{}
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
 if(staggerCool>0&&!glory)staggerCool=Math.max(0,staggerCool-dt);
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
 if(g.kind==='stomp'){
   // Depois do chute, um passo pra frente e o pulo pro pisão.
   const step=.38*easeMotion((t-.5)/.3),f=[Math.sin(cam.yaw),Math.cos(cam.yaw)];
   if(t>.5){const nx=g.stand[0]+f[0]*step,nz=g.stand[1]+f[1]*step;if(!blocked(nx,nz,.3)){cam.x=nx;cam.z=nz}}
   rise=.32*bump(t,.55,.78,.84,.9);dip=.2*bump(t,.86,.9,1.05,1.3);
 }
 cam.y=1.83+jumpHeight+rise-dip;
 const yaw=Math.atan2(dx,dz),aimHead=g.kind==='stomp'?head[1]-.05:g.kind==='slash'?head[1]-.45*s:head[1]+.05;
 let pitch=Math.atan2(aimHead-cam.y,Math.max(flat,g.kind==='stomp'?1.15:.2));
 if(g.kind==='toss')pitch=mix(pitch,-.06,easeMotion((t-.55)/.3));
 const turn=easeMotion(t/(gloryLunge*.9)),dyaw=Math.atan2(Math.sin(yaw-g.fromYaw),Math.cos(yaw-g.fromYaw));
 cam.yaw=g.fromYaw+dyaw*turn;cam.pitch=mix(g.fromPitch,pitch,turn);
 // A cobra fica parada de frente pro jogador; na execução de pisão a cabeça desaba no chão.
 if(!g.killed&&mobs.includes(e)){
   if(g.kind==='stomp'){
     // O chute joga a cobra pra trás e ela desaba no chão.
     const k=easeMotion((t-.33)/.17),ax=Math.sin(g.yaw0??cam.yaw),az=Math.cos(g.yaw0??cam.yaw);
     if(t<.33)g.yaw0=cam.yaw;
     if(!e.inHole){e.x=g.ex+ax*.75*k;e.z=g.ez+az*.75*k} // (1.29) a do bueiro não sai do buraco
     e.droop=mix(.3,1,easeMotion((t-.34)/.16));
     if(passed(prev,t,.5))e.land=.3;
     e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);
   }else{e.heading=Math.atan2(cam.x-e.x,cam.z-e.z);e.droop=.15}
   e.phase+=dt*(t<.3?3:1.2);
   if(g.kind!=='toss'||t<.4)g.headW=parts(e).h;
 }
 if(t<=gloryLunge+.02||!g.hv0)g.hv0=worldToView(g.headW);
 if(passed(prev,t,gloryLunge)){addPunch(.02,0,-.03);playGore('slam')}
 if(g.kind==='split'&&t>.4&&t<1.25){const k=.004+.012*easeMotion((t-.4)/.85);addPunch((Math.random()-.5)*k,(Math.random()-.5)*k*1.5,0);if(mobs.includes(e))e.phase+=dt*9}
 gloryEvents(prev,t);
 if(t>=g.dur)endGlory();
}
function gloryEvents(prev,t){
 const g=glory,e=g.e,s=g.s,h=g.headW,look=breeds[e.type];
 if(g.kind==='rip'){
   if(passed(prev,t,.34)){addPunch(.015,-.02,.01);playGore('slam');glorySound('grunt')}
   if(passed(prev,t,.56)){
     // Facada atravessando o pescoço e a cabeça sai na mão.
     const neck=lerp3(h,parts(e).spine(.08),.6);
     bloodBurst(neck[0],neck[1],neck[2],120,-Math.cos(cam.yaw),Math.sin(cam.yaw),2.8,2.8);
     bloodBurst(neck[0],neck[1],neck[2],60,-Math.sin(cam.yaw),-Math.cos(cam.yaw),3.2,1.4);
     playGore('stab');glorySound('slice');glorySound('gush',.05);addPunch(.03,.05,-.04);
     gloryKill('gloryRip');gloryScreen(5);gloryPools(e.x,e.z,s,7,1.8);
   }
   if(t>.56&&t<1.12&&bloodEnabled&&g.hv0){const w=viewToWorld(add3(heldHeadView(t),[0,-.35*s,0]));for(let i=0;i<5;i++)blood.push({x:w[0],y:w[1],z:w[2],vx:(Math.random()-.5)*1.2,vy:-.2-Math.random()*1.4,vz:(Math.random()-.5)*1.2,t:0,life:.55,size:.04+Math.random()*.035,color:i%3?'a52436':'f04448'})}
   if(passed(prev,t,.8)){glorySound('tear');glorySound('crunch',.12);glorySound('gush',.2);bloodBurst(h[0],h[1]-.3*s,h[2],80,0,0,1.8,3.4);gloryScreen(3);if(bloodEnabled)addPool(cam.x+Math.sin(cam.yaw)*.4,cam.z+Math.cos(cam.yaw)*.4,.7,0,18)}
   if(passed(prev,t,1.12)&&g.corpse?.head){
     const hd=g.corpse.head,w=viewToWorld(heldHeadView(t));
     Object.assign(hd,{held:false,x:w[0],y:w[1],z:w[2],vx:-Math.cos(cam.yaw)*5.5+Math.sin(cam.yaw)*1.5,vy:2.6,vz:Math.sin(cam.yaw)*5.5+Math.cos(cam.yaw)*1.5,vyaw:9,vpitch:-11});
     sound(160,.12,'triangle');
   }
 }else if(g.kind==='stomp'){
   if(passed(prev,t,.33)){addPunch(.03,-.02,-.03);playGore('slam');glorySound('punch');glorySound('grunt');bloodBurst(h[0],h[1]-.2*s,h[2],18,Math.sin(cam.yaw),Math.cos(cam.yaw),2,1.2)}
   if(passed(prev,t,.5)){playGore('slam');fx.push({x:e.x,y:floorHeight(e.x,e.z)+.08,z:e.z,r:1.3*s,t:.3,life:.3,color:'d9c3a0',ring:true})}
   if(passed(prev,t,.88)){
     bloodBurst(h[0],h[1],h[2],140,0,0,0,2.6);bloodBurst(h[0],h[1],h[2],60,Math.sin(cam.yaw),Math.cos(cam.yaw),4,1);
     skullGibs(h,s,24,look);gloryPools(h[0],h[2],s,8,1.5);
     glorySound('crunch');glorySound('squelch',.04);glorySound('gush',.1);playGore('slam');addPunch(.08,.03,.07);
     gloryKill('gloryStomp');gloryScreen(6);
   }
   if(t>.9&&t<1.25&&Math.random()<.5)gloryRain([h[0],h[1],h[2]],4);
   if(passed(prev,t,1.05)){glorySound('squelch');glorySound('crunch',.08);addPunch(.02,.03,0)}
 }else if(g.kind==='split'){
   if(passed(prev,t,.36)){addPunch(.015,0,.01);playGore('slam')}
   // Luta: puxa, a cabeça resiste, começa a rachar e pingar, e o barulho de esforço vai subindo.
   for(const m of [.5,.68,.84,.97,1.08,1.17])if(passed(prev,t,m)){glorySound('grunt');if(m>.8)glorySound('crunch',.05)}
   if(t>.8&&t<1.25&&Math.random()<.5)gloryRain(h,2);
   if(passed(prev,t,1.25)){g.split=parts(e).h;gloryKill('glorySplit');glorySound('tear');glorySound('crunch');glorySound('gush',.08);gloryScreen(4);addPunch(.07,-.05,-.08)}
   if(t>1.25&&t<2)gloryRain(g.split||h,7);
   if(passed(prev,t,1.4)){
     const p=g.split||h;bloodBurst(p[0],p[1],p[2],180,0,0,0,3.8);skullGibs(p,s,26,look,2.6);glorySound('squelch');addPunch(.04,-.04,-.05);
     gloryScreen(6);gloryPools(p[0],p[2],s,8,1.8);
   }
   if(passed(prev,t,1.95))dropHalves(g.split||h,s,look);
 }else if(g.kind==='skull'){
   if(passed(prev,t,.32)){addPunch(.015,-.02,.01);playGore('slam')}
   if(passed(prev,t,.6)){bloodBurst(h[0],h[1]+.3*s,h[2],70,0,0,0,3.6);glorySound('crunch');glorySound('squelch',.05);addPunch(.05,0,-.03);gloryScreen(2)}
   if(passed(prev,t,.75)||passed(prev,t,.88)){bloodBurst(h[0],h[1],h[2],30,0,0,1.5,1.8);glorySound('crunch');glorySound('grunt')}
   if(passed(prev,t,1.0)){g.split=h;gloryKill('glorySplit');bloodBurst(h[0],h[1],h[2],130,0,0,0,4.4);skullGibs(h,s,18,look);addPunch(.04,.05,-.05);glorySound('tear');glorySound('gush',.06);gloryScreen(5);gloryPools(h[0],h[2],s,7,1.6)}
   if(t>1&&t<1.35)gloryRain(h,6);
   if(passed(prev,t,1.35))dropHalves(h,s,look);
 }else if(g.kind==='slash'){
   if(passed(prev,t,.3)){glorySound('whoosh');glorySound('grunt')}
   if(passed(prev,t,.44)){
     // Um golpe da adaga e a cobra explode no meio.
     const q=parts(e).spine(6/13);
     playGore('blast');glorySound('slice');glorySound('tear',.02);glorySound('squelch');glorySound('crunch',.03);glorySound('gush',.08);addPunch(.06,-.08,-.07);
     gloryKill('gloryHalve');
     bloodBurst(q[0],q[1],q[2],200,0,0,0,4.6);bloodBurst(q[0],q[1],q[2],80,-Math.cos(cam.yaw),Math.sin(cam.yaw),5,1.2);
     gloryOrgans(q,s,22,4);gloryPools(q[0],q[2],s,9,2);gloryScreen(7);
     fx.push({x:q[0],y:q[1],z:q[2],t:.25,life:.25,r:1.2*s,color:'ff3048'});
   }
   if(t>.44&&t<1.2)gloryRain(g.headW,3);
 }else if(g.kind==='toss'){
   if(passed(prev,t,.33)){
     // Soco na cara antes de agarrar.
     addPunch(.05,.04,-.05);glorySound('punch');glorySound('crunch',.02);glorySound('grunt');
     bloodBurst(h[0],h[1],h[2],30,Math.sin(cam.yaw),Math.cos(cam.yaw),2.4,1.4);gloryScreen(1);e.phase+=1.2;
   }
   if(passed(prev,t,.48)){addPunch(.015,0,.01);playGore('slam')}
   if(t>.46&&t<.88&&mobs.includes(e)){
     // A Creeper sobe presa nas duas mãos e vai pra trás do ombro.
     const target=viewToWorld(tossHands(t).mid),floor=floorHeight(e.x,e.z);
     e.x=target[0]-Math.sin(e.heading)*.38*s;e.z=target[2]-Math.cos(e.heading)*.38*s;
     e.lift=Math.max(0,target[1]-(floor+1.19*s));
   }
   if(passed(prev,t,.88)&&mobs.includes(e)){
     const f=[Math.sin(cam.yaw),Math.cos(cam.yaw)];
     e.glory=false;e.flight={vx:f[0]*15,vy:5.5,vz:f[1]*15,y:floorHeight(e.x,e.z)+e.lift};
     glory.killed=true;gloryReward();playGore('swish');glorySound('grunt');addPunch(-.03,0,-.04);
   }
 }
}
// As duas metades da cabeça caem no chão como pedaços grandes.
function dropHalves(p,s,look){
 const side=[Math.cos(cam.yaw),-Math.sin(cam.yaw)];
 for(const k of [-1,1]){addGib(p[0]+side[0]*k*.3,p[1],p[2]+side[1]*k*.3,side[0]*k*2.2,1.2,side[1]*k*2.2,.26*s,look.body,20);addGib(p[0]+side[0]*k*.3,p[1]+.05,p[2]+side[1]*k*.3,side[0]*k*2.3,1.4,side[1]*k*2.3,.16*s,'c4283a',20)}
 sound(130,.12,'triangle');playGore('slam');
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
function resetGlory(){glory=null;staggerCool=0;gloryReadyTarget=null;gloryHint(false)}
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
 sound(82,.35,'sawtooth');playGore('blast');glorySound('burst');glorySound('squelch',.03);glorySound('gush',.08);
 const d=Math.hypot(e.x-cam.x,e.z-cam.z);if(d<16)addPunch(.05*(1-d/16),(Math.random()-.5)*.05,.04);
 for(const other of [...mobs]){
   if(other===e||!mobs.includes(other))continue;
   const dist=Math.hypot(other.x-e.x,other.z-e.z);
   if(dist>radius)continue;
   killStyle='blast';damage(other,other.boss?6:(other.maxHp||10)*1.2,false,true,{x:e.x,z:e.z},null);killStyle=null;
 }
 if(mobs.includes(e)){killStyle='gloryGuts';damage(e,0,true);killStyle=null}
 // Explode em MUITO sangue: chuva vermelha, órgãos e poças pra todo lado.
 bloodBurst(e.x,y+.5,e.z,200,0,0,0,4.5);bloodBurst(e.x,y+.3,e.z,90,0,0,0,1.5);
 if(bloodEnabled){for(let i=0;i<140;i++){const a=Math.random()*TAU,sp=1+Math.random()*5.5;blood.push({x:e.x,y:y+.5,z:e.z,vx:Math.sin(a)*sp,vy:1+Math.random()*5,vz:Math.cos(a)*sp,t:0,life:.8+Math.random()*.5,size:.07+Math.random()*.09,color:i%3?'a52436':i%2?'f04448':'6e0b16'})}if(blood.length>420)blood.splice(0,blood.length-420)}
 if(bloodEnabled){
   const organs=['7e1525','a52b3b','5d1422','c34b55','d8c7b2','e7a3b0'];
   for(let i=0;i<34;i++){const a=Math.random()*TAU,sp=2+Math.random()*6;addGib(e.x,y+.5,e.z,Math.sin(a)*sp,2+Math.random()*5,Math.cos(a)*sp,.06+Math.random()*.1,organs[i%organs.length])}
 }
 gloryPools(e.x,e.z,1,12,3.2);
 if(d<9)gloryScreen(d<5?6:3);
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
 const mid=keyPath(t,[[0,add3(hv,[0,-.15*s,.05])],[.48,add3(hv,[0,-.15*s,0])],[.64,add3(hv,[0,.15,-.2])],[.8,[.1,.42,.45]],[.9,[0,.2,1.1]]]);
 return {mid,left:add3(mid,[-.13*s-.03,.04,0]),right:add3(mid,[.13*s+.03,.04,0])};
}
function drawSeveredHead(at,c){
 const P={glow:null,char:0,headHole:false};
 drawDeadHead(c,P,at,1,true);
}
// Meia cabeça (esquerda ou direita) partida no meio, de cima a baixo: osso, miolo e carne no corte.
function drawHeadHalf(at,side,c){
 const look=breeds[c.type],R=[.6,.45,.55],N=10,M=4,rings=[];
 for(let j=0;j<=M;j++){
   const phi=(j/M)*Math.PI/2,ring=[];
   for(let i=0;i<N;i++){const th=TAU*i/N;ring.push(at(side*R[0]*Math.sin(phi),R[1]*Math.cos(phi)*Math.cos(th),R[2]*Math.cos(phi)*Math.sin(th)))}
   rings.push(ring);
 }
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const n=(i+1)%N,down=Math.cos(TAU*(i+.5)/N)<-.3;face([rings[j][i],rings[j][n],rings[j+1][n],rings[j+1][i]],down?look.belly:look.body,.84+.22*(j/M))}
 // Corte: borda de osso, carne, miolo em dobras e o buraco do olho por dentro.
 const cut=(k,off)=>rings[0].map(v=>{const c0=at(-side*off,0,0);return lerp3(c0,add3(v,sub3(at(-side*off,0,0),at(0,0,0))),k)});
 face(cut(1,.004),'f1e4cc',1.05);
 face(cut(.86,.009),'7a0f1c',1);
 face(cut(.7,.014),'c4283a',1);
 const brain=(y,b,r,col)=>{const o=at(-side*.02,y,b),pts=[];for(let i=0;i<7;i++){const a=i*TAU/7;pts.push(add3(o,sub3(at(-side*.02,y+Math.sin(a)*r*.75,b+Math.cos(a)*r),at(-side*.02,y,b))))}face(pts,col,1.1)};
 brain(.16,-.05,.2,'e7a3b0');brain(.18,.16,.13,'d48a99');brain(.05,-.22,.14,'c46b7c');
 face([at(-side*.022,.1,-.1),at(-side*.022,.24,.05),at(-side*.022,.22,.08),at(-side*.022,.08,-.07)],'9a4a5a',1);
 brain(-.18,.1,.12,'4a0810');
 const feat=(a,y,b,rx,ry,rz,color)=>blob(...at(a,y,b),rx*c.s,ry*c.s,rz*c.s,color,8,4);
 feat(side*.30,.07,.42,.11,.14,.1,'f4ecd8');feat(side*.32,.08,.5,.045,.05,.03,'140a10');feat(side*.43,-.08,.34,.10,.06,.075,'f4a0aa');
 if(c.type===2)feat(side*.23,.40,-.04,.10,.13,.10,'e3c1f2');
 if(c.type===redId)feat(side*.24,.36,.12,.07,.19,.07,'3a0c0c');
}
function headFrame(center,s,pitch=0,roll=0,yaw=0){
 // Cabeça de frente pra câmera: b (frente da cobra) aponta pra -z da vista.
 return (a,y,b)=>add3(center,rotate3([a*s,y*s,-b*s],[0,0,0],pitch,yaw,roll));
}
// Duas metades separadas: open vai de 0 (inteira) a 1 (aberta), pose dá deslocamento e giro de cada uma.
function drawSplitHead(hv,s,c,open,mode){
 for(const side of [-1,1]){
   let center,yaw=0,roll=0;
   if(mode==='pull'){center=add3(hv,[side*(.02+.55*open),.04*open,.05*open]);yaw=-side*.62*open;roll=side*.3*open}
   else{center=add3(hv,[side*(.02+.22*open),-.12*open,0]);roll=side*1.1*open;yaw=-side*.35*open}
   drawHeadHalf(headFrame(center,s,0,roll,yaw),side,c);
 }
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
   gloryBlade(add3(right,[-.02,.02,.04]),[-1,.05,.25],[0,1,0],g.dagger,t>.56);
 }else if(g.kind==='stomp'){
   // Braços abertos pro equilíbrio e a bota descendo na cabeça.
   const l=keyPath(t,[[0,off[0]],[.6,[-.62,-.35,.45]],[.9,[-.66,-.55,.4]],[1.4,off[0]]]),r=keyPath(t,[[0,off[1]],[.6,[.62,-.32,.45]],[.9,[.66,-.5,.42]],[1.4,off[1]]]);
   if(t>.5&&t<1.3){gloryArm(l,[.3,.2,1],-1);gloryArm(r,[-.3,.2,1],1)}
   drawStompLeg(t);
 }else if(g.kind==='split'){
   // As duas mãos pegam a cabeça pelos lados e partem ela ao meio, uma metade pra cada lado.
   const open=easeMotion((t-1.25)/.2),gone=t>1.95,strain=t>.4&&t<1.25?.006+.02*easeMotion((t-.4)/.85):0;
   const shake=()=>[(Math.random()-.5)*strain,(Math.random()-.5)*strain,(Math.random()-.5)*strain*.5];
   const tug=t>.4&&t<1.25?.035*Math.max(0,Math.sin((t-.4)*16)):0;
   const grabL=add3(add3(hv,[-.6*s-tug,.02,.05]),shake()),grabR=add3(add3(hv,[.6*s+tug,.02,.05]),shake());
   const pullL=add3(hv,[-.6*s-.55*open,.06*open,.05]),pullR=add3(hv,[.6*s+.55*open,.06*open,.05]);
   const lHand=t<1.25?(t<.36?keyPath(t,[[0,off[0]],[.2,add3(off[0],[.05,.35,.1])],[.36,grabL]]):grabL):gone?keyPath(t,[[1.95,pullL],[2.35,off[0]]]):pullL;
   const rHand=t<1.25?(t<.36?keyPath(t,[[0,off[1]],[.2,add3(off[1],[-.05,.35,.1])],[.36,grabR]]):grabR):gone?keyPath(t,[[1.95,pullR],[2.35,off[1]]]):pullR;
   if(t>=1.25&&!gone){
     drawSplitHead(hv,s,corpseInfo,open,'pull');
     if(open>.05&&bloodEnabled)for(let i=0;i<6;i++){const v=add3(hv,[(Math.random()-.5)*.8*open,(Math.random()-.5)*.5*s,(Math.random()-.3)*.2]);blob(v[0],v[1],v[2],.025+Math.random()*.03,.03+Math.random()*.04,.025,i%2?'a52436':'f04448',5,3)}
   }
   gloryArm(lHand,[1,.1,.35],-1);gloryArm(rHand,[-1,.1,.35],1);
 }else if(g.kind==='skull'){
   // Faca ou adaga (a que tu tiver) cravada no topo do crânio, torcida, e a cabeça abre ao meio.
   const neck=add3(hv,[-.18*s,-.32*s,.02]);
   const left=keyPath(t,[[0,off[0]],[.2,add3(off[0],[.1,.3,.1])],[.32,neck],[1.0,neck],[1.4,off[0]]]);
   gloryArm(left,[.4,.1,1],-1);
   const topY=hv[1]+.45*s,L=g.dagger?.55:.4;
   const right=keyPath(t,[[0,off[1]],[.3,[.2,topY+.55,hv[2]-.2]],[.5,[.08,topY+.6,hv[2]-.15]],[.6,[.02,topY+L*.55,hv[2]-.02]],[.98,[.02,topY+L*.55,hv[2]-.02]],[1.15,[.08,topY+.8,hv[2]-.2]],[1.6,off[1]]]);
   const twist=easeMotion((t-.68)/.25)*1.6;
   gloryArm(right,[0,-.15,1],1);
   gloryBlade(add3(right,[0,-.03,.03]),[0,-1,.12],[Math.cos(twist),0,Math.sin(twist)],g.dagger,t>.6);
   if(t>=1&&t<1.35){
     drawSplitHead(hv,s,corpseInfo,easeMotion((t-1)/.25),'fall');
     if(bloodEnabled)for(let i=0;i<5;i++){const v=add3(hv,[(Math.random()-.5)*.4,(Math.random()-.2)*.5*s,0]);blob(v[0],v[1],v[2],.03,.04,.03,i%2?'a52436':'f04448',5,3)}
   }
 }else if(g.kind==='slash'){
   // Adaga girando da direita pra esquerda num golpe só, com rastro vermelho.
   const sw=easeMotion((t-.3)/.16),a=mix(.5,3.3,sw);
   const c0=[.05,-.25,.62],path=ang=>add3(c0,[Math.cos(ang)*.62,Math.sin(ang)*.22+.08,Math.sin(ang)*.12]);
   const hand=t<.3?keyPath(t,[[0,off[1]],[.3,path(.5)]]):t<.46?path(a):keyPath(t,[[.46,path(3.3)],[.75,add3(path(3.3),[0,-.15,-.05])],[1.35,off[0]]]);
   const bladeDir=t<.3?[-.25,.95,.2]:t<.46?norm3([-Math.sin(a)*.9,Math.cos(a)*.4+.25,.5]):[-.3,-.7,.4];
   gloryArm(hand,[-.3,.3,1],1);
   gloryBlade(add3(hand,[0,.02,.03]),bladeDir,[0,0,1],g.dagger,t>.44);
   if(t>.31&&t<.6){
     const fade=1-easeMotion((t-.46)/.14),end=t<.46?a:3.3,start=Math.max(.5,end-1.6);
     for(let k=0;k<6;k++){const u0=mix(start,end,k/6),u1=mix(start,end,(k+1)/6),w=.06*fade*(.4+k/6);
       const p0=path(u0),p1=path(u1);face([add3(p0,[0,w,0]),add3(p1,[0,w,0]),add3(p1,[0,-w,0]),add3(p0,[0,-w,0])],k>3?'ffd0d6':'ff3048',1.2)}
   }
 }else if(g.kind==='toss'){
   // Soco com a direita, depois as duas mãos agarram e arremessam.
   const {left,right}=tossHands(t),face0=add3(hv,[.02,0,-.25*s]);
   const r=t<.48?keyPath(t,[[0,off[1]],[.22,[.35,-.45,.35]],[.33,face0],[.4,add3(face0,[.1,-.05,-.12])],[.48,right]]):t>.9?keyPath(t,[[.9,right],[1.4,off[1]]]):right;
   const l=t<.48?keyPath(t,[[0,off[0]],[.3,add3(off[0],[.1,.25,.1])],[.48,left]]):t>.9?keyPath(t,[[.9,left],[1.4,off[0]]]):left;
   gloryArm(l,[.5,0,1],-1);gloryArm(r,t<.45?[0,.05,1]:[-.5,0,1],1);
 }
 projectLayer(layer);
}
// Bota em coordenadas do mundo passada pra vista: chute que derruba e o pisão na cabeça.
function drawStompLeg(t){
 if(t<.22||t>1.45)return;
 const g=glory,yaw=cam.yaw,F=[Math.sin(yaw),0,Math.cos(yaw)],R=[Math.cos(yaw),0,-Math.sin(yaw)],U=[0,1,0];
 const at=(r,u,f)=>add3(add3(add3([cam.x,cam.y,cam.z],R,r),U,u),F,f);
 const h=g.headW,toLocal=w=>{const d=sub3(w,[cam.x,cam.y,cam.z]);return [d[0]*R[0]+d[2]*R[2],d[1],d[0]*F[0]+d[2]*F[2]]};
 const top=toLocal(add3(h,[0,.38*g.s,0])),hip=[.2,-.95,.05];
 const kick=[.12,-1.0,.85],foot=[top[0]*.7+.03,top[1]+.1,top[2]];
 const ankle=keyPath(t,[[.22,[.2,-1.65,.1]],[.28,[.18,-1.15,.45]],[.34,kick],[.42,kick],[.52,[.2,-1.6,.15]],[.68,[.16,-1.0,.55]],[.8,[.12,-.75,foot[2]*.7]],[.88,foot],[1.15,foot],[1.45,[.2,-1.65,.1]]]);
 const knee=keyPath(t,[[.22,[.22,-1.3,.25]],[.28,[.2,-.8,.5]],[.34,[.16,-.9,.5]],[.42,[.16,-.9,.5]],[.52,[.22,-1.3,.3]],[.68,[.18,-.55,.6]],[.8,[.15,-.4,.62]],[.88,[.13,(foot[1]-.95)/2+.2,foot[2]*.55]],[1.15,[.13,(foot[1]-.95)/2+.2,foot[2]*.55]],[1.45,[.22,-1.3,.25]]]);
 const V=v=>worldToView(at(...v)),dir=d=>{const o=worldToView([cam.x,cam.y,cam.z]),w=worldToView(add3([cam.x,cam.y,cam.z],d));return sub3(w,o)};
 const kicking=t<.5,toe=kicking?[0,.55,.85]:[0,0,1],up=kicking?[0,.85,-.55]:[0,1,0];
 const fw=[F[0]*toe[2],toe[1],F[2]*toe[2]],nw=[F[0]*up[2],up[1],F[2]*up[2]];
 drawLegAt(V(hip),V(knee),V(ankle),dir(fw),dir(nw),dir(R),1.45);
 if(t>.88&&bloodEnabled){const a=V(ankle);blob(a[0],a[1]-.06,a[2],.18,.03,.22,gloryBlood,8,3);blob(a[0]+.12,a[1]-.04,a[2]+.1,.06,.02,.06,'a52436',6,3)}
}
