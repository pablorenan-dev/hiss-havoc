'use strict';
// Co-op 1.22.0: combate em grupo.
// - Cair (derrubado) perde a arma que estava na mão e fica só com a pistola inicial até levantar.
// - Derrubado ou morto perde todas as bebidas (perks), como no CoD.
// - Tiro dos amigos com som de verdade e direcional: mais baixo de longe, abafado atrás de parede, do lado certo.
// - PvP (se o host ligou na sala): tiros, projéteis, chamas, granadas e faca acertam os outros jogadores.
//   Quem atira calcula o acerto no próprio navegador e manda o dano pra vítima (pelo host).
// - Glory kill vista de fora: os órgãos e pedaços que ficam no chão também aparecem pra quem só assistiu.

// ---------- Cair: perde a arma da mão e as bebidas ----------
function coopLoseHeldWeapon(){
 weaponSwap=null;stopReloadSound();reloading=reloadTotal=0;pumpLoad=null;
 if(weapon===0)return null;
 const lost=weapon,other=slots.findIndex((s,i)=>i!==active&&s&&s.weapon===0);
 if(other>=0){slots[active]=null;active=other;({weapon,ammo,reserve,packed}=slots[other])}
 else{weapon=0;ammo=guns[0].cap;reserve=36;packed=false;slots[active]={weapon:0,ammo,reserve,packed}}
 return lost;
}
function coopLosePerks(){
 if(!perks.size)return false;
 perks.clear();drink=null;maxHP=100;hp=Math.min(hp,maxHP);antiCreeperCharges=0;
 grenades=Math.min(grenades,grenadeLimit());stamina=Math.min(stamina,maxStamina());
 return true;
}
function coopFallLosses(downed){
 const lost=downed?coopLoseHeldWeapon():null,hadPerks=coopLosePerks();
 hud();updateLifeHud();
 const parts=[];if(lost!==null)parts.push('perdeu a '+guns[lost].name);if(hadPerks)parts.push('perdeu as bebidas');
 if(parts.length)setTimeout(()=>{if(coopOn())tell((downed?'DERRUBADO · ':'')+parts.join(' e '),2.6)},900);
}

// ---------- Som dos tiros dos amigos ----------
// Toca o mesmo som da arma dele, passando por um volume (distância), um filtro (parede ou de costas) e um pan
// (esquerda/direita). Pra reaproveitar o playShot(), troca por um instante a saída de som e a arma local.
function coopShotVoice(p){
 if(muted||mode==='intro')return;
 const dx=p.x-cam.x,dz=p.z-cam.z,d=Math.hypot(dx,dz);
 if(d>80)return;
 try{
   audio??=new AudioContext();if(!sampleLoadStarted)loadGunSamples();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const side=d>.01?(dx*Math.cos(cam.yaw)-dz*Math.sin(cam.yaw))/d:0,front=d>.01?(dx*Math.sin(cam.yaw)+dz*Math.cos(cam.yaw))/d:1;
   const eye=[cam.x,cam.y,cam.z],dir=d>.01?[dx/d,((p.jump+1.6)-cam.y)/d,dz/d]:[0,0,1];
   const wall=d>1.5&&rayBlock(eye,dir)<d-.6;
   const input=audio.createGain(),filter=audio.createBiquadFilter(),pan=audio.createStereoPanner(),vol=audio.createGain();
   filter.type='lowpass';filter.frequency.value=wall?850:front<-.3?5200:Math.max(2600,16000-d*190);
   pan.pan.value=clamp(side*.85,-.85,.85);
   vol.gain.value=clamp(1/(1+(d/9)**1.25),0,1)*(wall?.55:1)*.9;
   input.connect(filter);filter.connect(pan);pan.connect(vol);vol.connect(shotBus||audio.destination);
   const w=p.weapon??0,sampled=w===5||(w===crossbowId?!!crossbowSample:!!(gunSamples[w]?.length||w===lmgId&&gunSamples[3].length));
   if(sampled){
     // Com o som gravado carregado, tudo do playShot() passa pelo shotBus: troca ele pela corrente do amigo.
     const saved={weapon,packed,sprayIndex,bus:shotBus};
     weapon=w;packed=!!p.packed;sprayIndex=p.shots|0;shotBus=input;
     try{playShot()}finally{weapon=saved.weapon;packed=saved.packed;sprayIndex=saved.sprayIndex;shotBus=saved.bus}
   }else{
     // Sem gravação (ainda carregando, Ceifadora, lança-chamas): estampido procedural na mesma corrente.
     const t=audio.currentTime,[len,bass,cut,v]=shotAudio[w]||[.22,120,1800,.3];
     noiseBurst(t,len,'lowpass',cut*2.2,cut*.22,v*1.3,.7,.002,input);
     thump(t,bass,bass*.46,len*.7,v*.6,'sine',input);
   }
   setTimeout(()=>{try{input.disconnect();vol.disconnect()}catch{}},3500);
 }catch{}
}
// Chegou um pacote com mais tiros do que o último: toca cada um no ritmo da arma (no máximo 3 por pacote).
function coopHeardShots(p,count){
 const gap=Math.max(.06,(guns[p.weapon]?.delay||.2)*(p.packed?.75:1))*1000;
 for(let i=0;i<Math.min(3,count);i++)setTimeout(()=>coopShotVoice(p),i*gap);
}

// ---------- PvP ----------
const COOP_PVP_K=12;
// Corpo do boneco: cabeça, tronco e pernas (elipsoides), mais baixo agachado.
function coopBodyHit(o,d,p,limit){
 const low=p.crouch?.62:1,y=p.jump;
 const head=ellipsoid(o,d,[p.x,y+(p.crouch?1.36:1.95),p.z],[.2,.2,.2]);
 const body=Math.min(ellipsoid(o,d,[p.x,y+1.38*low,p.z],[.32,.42*low,.3]),ellipsoid(o,d,[p.x,y+.55*low,p.z],[.27,.55*low,.25]));
 const t=Math.min(head,body);
 return t<limit?{t,head:head<=body}:null;
}
function coopPvpTargets(){return coopPvpOn()&&!coopDead&&!coopDowned?coop.players.filter(p=>p.slot!==coop.slot&&p.seen&&!p.dead&&!p.downed):[]}
function coopPvpSend(p,amount,head,kind){
 if(!(amount>0))return;
 const msg={t:'pvp',to:p.slot,by:coop.slot,a:coopR(amount,10),h:head?1:0,k:kind,w:weapon};
 if(coop.role==='host')coopSendTo(p.slot,msg);else coopSend(msg);
 showHit(!!head);hitFlash=Math.max(hitFlash,.15);
 p.hurt=.25;
}
let coopRays=null;
// Raios dos tiros de bala (pistola, fuzis, escopetas, sniper): o fire() pede a parede de cada raio,
// então anotamos os raios e depois vemos se algum passou por um amigo antes da parede e antes de uma cobra.
function coopPvpBullets(rays,w,pk){
 const targets=coopPvpTargets();if(!targets.length||!rays.length)return;
 const gun=guns[w],sum=new Map(),seen=new Set();
 for(const [o,d] of rays){
   const key=d.map(n=>n.toFixed(4)).join();if(seen.has(key))continue;seen.add(key);
   let reach=Math.min(shotSurface(o,d),gun.range??(w===2?13:100));
   if(w!==sniperId)for(const e of mobs){if(spawnProgress(e)<1)continue;const c=traceSnake(o,d,e,reach);if(c)reach=c.distance}
   let best=null,bt=reach;
   for(const p of targets){const h=coopBodyHit(o,d,p,bt);if(h){best={p,head:h.head};bt=h.t}}
   if(!best)continue;
   const amount=gun.damage*.76*(pk?1.5:1)*(best.head?1.8:1)*COOP_PVP_K;
   const cur=sum.get(best.p)||{a:0,head:false};cur.a+=amount;cur.head||=best.head;sum.set(best.p,cur);
   const at=o.map((v,k)=>v+d[k]*bt);fx.push({x:at[0],y:at[1],z:at[2],t:.18,life:.18,r:.2,color:'ff4a5a'});
 }
 for(const [p,{a,head}] of sum)coopPvpSend(p,Math.min(a,140),head,'bala');
}
// Projéteis (raygun, besta, Ceifadora): o trecho que andou neste quadro passou perto de um amigo?
function coopSegDist(a,b,p){
 const c=[p.x,p.jump+(p.crouch?.8:1.1),p.z],ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l2=ab[0]**2+ab[1]**2+ab[2]**2;
 let t=l2>1e-9?((c[0]-a[0])*ab[0]+(c[1]-a[1])*ab[1]+(c[2]-a[2])*ab[2])/l2:0;t=clamp(t,0,1);
 const q=[a[0]+ab[0]*t,a[1]+ab[1]*t,a[2]+ab[2]*t],dy=Math.max(0,Math.abs(q[1]-c[1])-(p.crouch?.45:.75));
 return Math.hypot(q[0]-c[0],dy,q[2]-c[2]);
}
function coopPvpProjectiles(before){
 const targets=coopPvpTargets();if(!targets.length)return;
 for(const [shot,from] of before){
   const to=shot.position;if(!to)continue;
   for(const p of targets){
     if(coopSegDist(from,to,p)>(shot.kind==='saw'?.55:.45))continue;
     shot.pvp??=new Map();const last=shot.pvp.get(p.slot);
     if(last!==undefined&&(shot.kind!=='saw'||clock-last<.5))continue;
     shot.pvp.set(p.slot,clock);
     const w=shot.kind==='saw'?sawId:shot.kind==='bolt'?crossbowId:5;
     coopPvpSend(p,guns[w].damage*.76*(shot.packed?1.5:1)*COOP_PVP_K,false,shot.kind==='saw'?'serra':shot.kind==='bolt'?'flecha':'raio');
   }
 }
}
function coopPvpFlame(){
 const targets=coopPvpTargets();if(!targets.length)return;
 const range=packed?11:8,cone=packed?.915:.93,{forward,origin}=flameMuzzle();
 for(const p of targets){
   const t=[p.x,p.jump+1.1,p.z],dx=t[0]-origin[0],dy=t[1]-origin[1],dz=t[2]-origin[2],dist=Math.hypot(dx,dy,dz);
   if(dist>range+.4)continue;
   const dir=[dx/dist,dy/dist,dz/dist];
   if(dir[0]*forward[0]+dir[1]*forward[1]+dir[2]*forward[2]<cone-.05*dist/range)continue;
   if(rayBlock(origin,dir)<dist-.3)continue;
   coopPvpSend(p,guns[flameId].damage*(packed?1.6:1)*COOP_PVP_K*.5,false,'fogo');
 }
}
function coopPvpBlast(b,radius){
 for(const p of coopPvpTargets()){
   const d=Math.hypot(p.x-b.x,p.z-b.z,Math.max(0,b.y-(p.jump+1)));
   if(d>radius)continue;
   coopPvpSend(p,10+100*(1-d/radius)*(b.upgraded?1.3:1),false,'granada');
 }
}
function coopPvpKnife(){
 const dagger=perks.has(daggerId),range=dagger?5.6:2.85,f=[Math.sin(cam.yaw),Math.cos(cam.yaw)];let any=false;
 for(const p of coopPvpTargets()){
   const dx=p.x-cam.x,dz=p.z-cam.z,d=Math.hypot(dx,dz);
   if(d>range||Math.abs(p.jump-jumpHeight)>1.4)continue;
   if(d>.3&&(dx*f[0]+dz*f[1])/d<(dagger?.42:.49))continue;
   if(d>.6&&rayBlock([cam.x,cam.y-.4,cam.z],[dx/d,0,dz/d])<d-.45)continue;
   coopPvpSend(p,dagger?90:45,false,'faca');any=true;
   if(bloodEnabled)bloodBurst(p.x,p.jump+1.2,p.z,18,dx/(d||1),dz/(d||1),1.6,1.6);
 }
 return any;
}
// Vítima: aplica o dano do amigo. Bala não para o tempo de invencibilidade das mordidas e vice-versa.
function coopPvpHurt(m){
 if(!coopPvpOn()||coopDead||coopDowned||mode!=='live')return;
 const by=coopFind(m.by),name=by?.name||'Alguém';
 damageFlash=Math.max(damageFlash,.25+Math.min(.3,m.a/150));
 if(demoMode){sound(98,.1,'triangle');return}
 const amount=m.a*(perks.has(vestId)?.75:1);
 regenDelay=5.5;sound(120,.14,'square');
 if(hp-amount>0){hp-=amount;updateLifeHud();tell(name+' te acertou'+(m.h?' na cabeça':''),.7);return}
 const before={inv},wasDown=coopDowned;
 coopPvpWound=true;inv=0;
 try{wound(name+' te derrubou',1e6)}finally{coopPvpWound=false;if(inv<before.inv)inv=before.inv}
 if(coopDowned&&!wasDown||coopDead){const msg={t:'pvpk',to:m.by,v:coop.slot};if(coop.role==='host')coopSendTo(m.by,msg);else coopSend(msg)}
}

// ---------- Glory kill vista de fora: órgãos que ficam no chão ----------
// Quem executa solta órgãos e pedaços que duram ~25 s (gloryOrgans, skullGibs, metades da cabeça).
// Até a 1.21 isso só acontecia no navegador de quem executou; agora quem assiste recria os mesmos pedaços.
function coopGloryOrgans(m){
 if(!bloodEnabled||!m.ks||!String(m.ks).startsWith('glory'))return;
 const e=mobs.find(x=>x.nid===m.id);if(!e||Math.hypot(cam.x-e.x,cam.z-e.z)>40)return;
 const look=breeds[e.type],s=look.size*(e.elite?1.3:1),{h,spine}=parts(e),mid=spine(.3);
 if(m.ks==='gloryGuts'){
   const y=floorHeight(e.x,e.z),organs=['7e1525','a52b3b','5d1422','c34b55','d8c7b2','e7a3b0'];
   for(let i=0;i<34;i++){const a=Math.random()*TAU,sp=2+Math.random()*6;addGib(e.x,y+.5,e.z,Math.sin(a)*sp,2+Math.random()*5,Math.cos(a)*sp,.06+Math.random()*.1,organs[i%organs.length],20+Math.random()*8)}
   gloryOrgans([e.x,y+.5,e.z],s,16,4);
   return;
 }
 gloryOrgans(mid,s,16);
 if(m.ks==='gloryStomp')skullGibs(h,s,24,look);
 else if(m.ks==='glorySplit'){skullGibs(h,s,26,look,2.6);dropHalves(h,s,look)}
 else if(m.ks==='gloryHalve')gloryOrgans(spine(6/13),s,22,4);
}

function installCoopCombat(){
 coopWrap('coopGoDown',orig=>function(){const r=orig.apply(this,arguments);coopFallLosses(true);return r});
 coopWrap('coopFall',orig=>function(){const was=coopDead,r=orig.apply(this,arguments);if(coopDead&&!was)coopFallLosses(false);return r});
 // Caído só usa a pistola: não troca de arma nem pega a da caixa.
 coopWrap('equipSlot',orig=>function(){if(coopOn()&&(coopDowned||coopDead))return;return orig.apply(this,arguments)});
 coopWrap('takeBoxWeapon',orig=>function(){if(coopOn()&&coopDowned){tell('Caído não pega arma',1.2);return}return orig.apply(this,arguments)});
 // Tiro do amigo: recuo no boneco e som direcional.
 coopWrap('coopReadPlayer',orig=>function(p,m){
   const had=p?p.shots:0,first=p&&!p.seen,r=orig.apply(this,arguments);
   if(p&&!first&&m.sh>had&&m.sh-had<=6){p.recoil=1;p.casings=(p.casings||0)+1;coopHeardShots(p,m.sh-had)}
   return r;
 });
 coopWrap('coopSmoothPlayers',orig=>function(dt){
   for(const p of coop.players){
     if(p.slot===coop.slot)continue;
     const oj=p.jump;
     p.recoil=Math.max(0,(p.recoil||0)-dt*7);p.hurt=Math.max(0,(p.hurt||0)-dt);
     p.land=Math.max(0,(p.land||0)-dt);
     p._oj=oj;
   }
   const r=orig.apply(this,arguments);
   coopUpdateCasings(dt);
   for(const p of coop.players){
     if(p.slot===coop.slot)continue;
     // Pulo: altura acima do chão e velocidade vertical (pra encolher as pernas subindo e esticar caindo).
     const air=Math.max(0,p.jump-floorHeight(p.x,p.z)),vy=(p.jump-(p._oj??p.jump))/Math.max(dt,1e-4);
     if((p.air||0)>.3&&air<.05)p.land=.22;
     p.air=air;p.vy=mix(p.vy||0,clamp(vy,-12,12),Math.min(1,dt*12));
   }
   return r;
 });
 // PvP: tiros de bala.
 coopWrap('shotSurface',orig=>function(o,d){if(coopRays)coopRays.push([o.slice(),d.slice()]);return orig.apply(this,arguments)});
 coopWrap('fire',orig=>function(){
   const gun=guns[weapon],track=coopPvpOn()&&!gun.flame&&!gun.projectile&&weapon!==5;
   const w=weapon,pk=packed,shots=coopShots;
   if(track)coopRays=[];
   let r;try{r=orig.apply(this,arguments)}finally{const rays=coopRays;coopRays=null;if(track&&coopShots>shots)coopPvpBullets(rays.filter(([o])=>Math.abs(o[0]-cam.x)<3),w,pk)}
   return r;
 });
 coopWrap('updateProjectiles',orig=>function(dt){
   if(!coopPvpOn()||coopGhosting)return orig.apply(this,arguments);
   const before=projectiles.map(s=>[s,s.position.slice()]);
   const r=orig.apply(this,arguments);
   coopPvpProjectiles(before);
   return r;
 });
 coopWrap('fireFlame',orig=>function(){const r=orig.apply(this,arguments);if(coopPvpOn()&&!coopGhosting)coopPvpFlame();return r});
 coopWrap('grenadeBlast',orig=>function(b,radius){const r=orig.apply(this,arguments);if(coopPvpOn()&&!coopGhosting&&!b.coopGhost)coopPvpBlast(b,radius);return r});
 coopWrap('knifeImpact',orig=>function(){const r=orig.apply(this,arguments);if(coopPvpOn())return coopPvpKnife()||r;return r});
 coopWrap('coopHandle',orig=>function(msg,from){
   const host=coop.role==='host';
   if(msg.t==='pvp'||msg.t==='pvpk'){
     if(host&&msg.by!==undefined&&msg.by!==from&&msg.t==='pvp')return;
     if(host&&msg.to!==coop.slot){coopSendTo(msg.to,msg);return}
     if(msg.t==='pvp')coopPvpHurt(msg);
     else{const v=coopFind(msg.v);points+=100;hud();tell('Tu derrubou '+(v?.name||'um amigo')+' · +100',2);sound(300,.2,'square')}
     return;
   }
   if(msg.t==='corpse'&&!host&&!coopKilled.has(msg.id))coopGloryOrgans(msg);
   return orig.apply(this,arguments);
 });
 coopWrap('coopRemoteHit',orig=>function(m){
   if(m.ks&&String(m.ks).startsWith('glory')&&mobs.some(x=>x.nid===m.id&&x.hp>0))coopGloryOrgans(m);
   return orig.apply(this,arguments);
 });
}
