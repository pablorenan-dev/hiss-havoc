'use strict';
// Campanha solo (teste): as Encapuzadas, cobras esquecidas na masmorra. Estão de capuz e com os olhos
// costurados: não enxergam nada, caçam pelo barulho. Tiro chama todas por perto, correr chama as mais
// próximas, andar agachado quase não faz som. Quando perdem o barulho, vão até onde ouviram e ficam
// escutando, balançando a cabeça.
// (1.27) São duras: o capuz segura tiro de frente (45%), pelas costas o tiro entra mais (140%) e a faca
// pelas costas numa que não te ouviu mata na hora (facada silenciosa). Por isso agachar vale a pena.
// As que ficam no corredor andam de ronda encostadas numa parede, e as paradas abrem caminho pra quem passa agachado.
// Também tem aqui o campo de caminho da masmorra (fora da grade de navegação da vila), usado pelas
// Encapuzadas e pelo guardião.

const dungeonGrid={x0:-24,z0:-190,step:.75,cols:65,rows:92};
let dungeonFree=null,dungeonDist=null,dungeonDistAt=-9,dungeonTarget=-1;
function dungeonId(x,z){
 const c=Math.round((x-dungeonGrid.x0)/dungeonGrid.step),r=Math.round((z-dungeonGrid.z0)/dungeonGrid.step);
 return c<0||r<0||c>=dungeonGrid.cols||r>=dungeonGrid.rows?-1:r*dungeonGrid.cols+c;
}
const dungeonX=id=>dungeonGrid.x0+(id%dungeonGrid.cols)*dungeonGrid.step;
const dungeonZ=id=>dungeonGrid.z0+Math.floor(id/dungeonGrid.cols)*dungeonGrid.step;
function resetDungeonPaths(){dungeonFree=null;dungeonDistAt=-9}
function dungeonPaths(){
 const n=dungeonGrid.cols*dungeonGrid.rows;
 if(!dungeonFree){dungeonFree=new Uint8Array(n);for(let i=0;i<n;i++)dungeonFree[i]=campCryptBlocked(dungeonX(i),dungeonZ(i),.42)?0:1}
 if(clock-dungeonDistAt<.35&&dungeonDist)return dungeonDist;
 dungeonDistAt=clock;
 dungeonDist??=new Int16Array(n);dungeonDist.fill(-1);
 // Começa no nó livre mais perto do jogador.
 let start=dungeonId(cam.x,cam.z);
 if(start<0||!dungeonFree[start]){let best=-1,bd=9;for(let dc=-3;dc<=3;dc++)for(let dr=-3;dr<=3;dr++){const id=start+dc+dr*dungeonGrid.cols;if(id>=0&&id<n&&dungeonFree[id]){const d=Math.hypot(dc,dr);if(d<bd){bd=d;best=id}}}start=best}
 dungeonTarget=start;
 if(start<0)return dungeonDist;
 const queue=new Int32Array(n);let head=0,tail=0;queue[tail++]=start;dungeonDist[start]=0;
 const cols=dungeonGrid.cols;
 while(head<tail){
   const id=queue[head++],c=id%cols,d=dungeonDist[id]+1;
   for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
     if(c+dc<0||c+dc>=cols)continue;
     const next=id+dc+dr*cols;
     if(next<0||next>=n||!dungeonFree[next]||dungeonDist[next]>=0)continue;
     dungeonDist[next]=d;queue[tail++]=next;
   }
 }
 return dungeonDist;
}
// Próximo ponto no caminho até o jogador (ou null se não houver).
function dungeonStep(e){
 const dist=dungeonPaths(),id=dungeonId(e.x,e.z);
 if(id<0||dist[id]<0){
   for(let dc=-2;dc<=2;dc++)for(let dr=-2;dr<=2;dr++){const j=id+dc+dr*dungeonGrid.cols;if(j>=0&&j<dist.length&&dist[j]>=0)return {x:dungeonX(j),z:dungeonZ(j)}}
   return null;
 }
 if(dist[id]<=1)return {x:cam.x,z:cam.z};
 let best=id;
 for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const j=id+dc+dr*dungeonGrid.cols;
   if(j<0||j>=dist.length||dist[j]<0)continue;
   if(dc&&dr&&(dist[id+dc]<0||dist[id+dr*dungeonGrid.cols]<0))continue;
   if(dist[j]<dist[best]-(dc&&dr?.4:0))best=j;
 }
 return {x:dungeonX(best),z:dungeonZ(best)};
}
function dungeonWalk(e,tx,tz,speed,dt,r=.42){
 const dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz);
 if(d<.04)return;
 const step=Math.min(d,speed*dt);
 e.heading=turnTo(e.heading??0,Math.atan2(dx,dz),dt*6);
 move(e,dx/d*step,dz/d*step,r);
 e.phase+=dt*speed*3.4;
}
// ---- Barulho do jogador ----
let campNoiseEvents=[];
function campPlayerNoise(){
 if(clock-lastShot<.5)return weapon===crossbowId?.45:1;
 const moving=Math.hypot(velocityX,velocityZ)>.6;
 if(!moving)return 0;
 if(crouching())return .05;
 return sprintBlend>.5||dashTime>0||slideTime>0?.6:.24;
}
function campMakeNoise(x,z,radius){campNoiseEvents.push({x,z,radius,t:clock})}
// ---- Encapuzadas ----
function campSpawnHooded(x,z,state='idle',route=null){
 const hpv=Math.round((5+round*.9)*4.8*2)/2; // (1.29) era ×3: mais parruda, pra facada pelas costas valer a pena
 const e={x,z,type:0,hooded:true,crypt:true,hp:hpv,maxHp:hpv,phase:Math.random()*6,spit:99,spawnAt:clock,
   heading:Math.random()*TAU,hState:route?'patrol':state,homeX:x,homeZ:z,biteCd:0,listen:Math.random()*3,route,leg:0};
 mobs.push(e);
 return e;
}
function campHoodedThink(e,dt){
 if(freezeTime>0)return;
 if(e.burn>0){e.burn-=dt;killStyle='fire';const dead=damage(e,dt*(e.burnDps||1.6));killStyle=null;if(dead)return}
 if(e.shove>0){const a=Math.min(e.shove,dt*10);move(e,e.pushX*a,e.pushZ*a,.4);e.shove-=a;return}
 e.biteCd=Math.max(0,e.biteCd-dt);e.slow=(e.slow||0)-dt;e.mark=(e.mark||0)-dt;
 const d=Math.hypot(cam.x-e.x,cam.z-e.z);
 // Ouvido: o barulho do jogador e os eventos (alavanca, grade, explosão).
 const noise=campPlayerNoise(),hear=noise>0?2.2+noise*20:crouching()?.8:1.6; // agachado e parado dá pra chegar pertinho
 let heard=d<hear;
 for(const ev of campNoiseEvents)if(clock-ev.t<.2&&Math.hypot(ev.x-e.x,ev.z-e.z)<ev.radius){heard=true;e.lastX=ev.x;e.lastZ=ev.z}
 if(heard&&d<hear){e.lastX=cam.x;e.lastZ=cam.z}
 if(heard){
   if(e.hState!=='hunt'){e.hState='hunt';e.alert=.6;if(Math.random()<.6)sound(240+Math.random()*60,.3,'sawtooth')}
   e.huntT=3.5;
 }
 e.alert=Math.max(0,(e.alert||0)-dt);
 // (1.36) Luz: elas não enxergam, mas sentem a luz no rosto. Lanterna nelas acende um "?" e elas viram e
 // vêm devagar até a luz; mais de 1,5 s de luz e vira caça. Apagando antes, vão até onde sentiram, farejam e voltam.
 if(e.hState!=='hunt'){
   let lit=false;
   if(flashlight&&d<15&&d>.5){
     const fx0=Math.sin(cam.yaw)*Math.cos(cam.pitch),fy0=Math.sin(cam.pitch),fz0=Math.cos(cam.yaw)*Math.cos(cam.pitch);
     const hy=(e.y??floorHeight(e.x,e.z))+.9,vx=e.x-cam.x,vy=hy-cam.y,vz=e.z-cam.z,vl=Math.hypot(vx,vy,vz);
     if((vx*fx0+vy*fy0+vz*fz0)/vl>Math.cos(.33)&&(camp.inCrypt&&typeof cryptRayWall==='function'?cryptRayWall([cam.x,cam.y,cam.z],[vx/vl,vy/vl,vz/vl]):rayBlock([cam.x,cam.y,cam.z],[vx/vl,vy/vl,vz/vl]))>=vl-.4)lit=true; // grade de cela deixa a luz passar
   }
   if(lit){
     e.lit=(e.lit||0)+dt;e.lastX=cam.x;e.lastZ=cam.z;
     if(e.hState!=='sus'){e.hState='sus';e.susT=0;sound(320+Math.random()*40,.12,'sine')}
     e.susT=3.2;
     if(e.lit>1.5){e.hState='hunt';e.huntT=3.5;e.alert=.6;e.lit=0;sound(240+Math.random()*60,.3,'sawtooth')}
   }else e.lit=Math.max(0,(e.lit||0)-dt*.7);
 }
 if(e.hState==='sus'){
   // desconfiada: vira pra luz e anda devagar até onde sentiu
   e.susT-=dt;e.phase+=dt*1.4;
   const tx=e.lastX??e.x,tz=e.lastZ??e.z;e.heading=turnTo(e.heading??0,Math.atan2(tx-e.x,tz-e.z),dt*3);
   if(Math.hypot(tx-e.x,tz-e.z)>1.2&&e.lit>0)dungeonWalk(e,tx,tz,.55,dt);
   if(e.susT<=0){e.hState='search';e.searchT=4}
 }
 if(e.hState==='hunt')camp.stealthBroken=true;
 if(e.hState==='sus'){}
 else if(e.hState==='hunt'){
   e.huntT-=dt;
   if(e.huntT<=0){e.hState='search';e.searchT=5}
   if(e.alert>0){e.phase+=dt*8;return} // levanta a cabeça e sibila antes de avançar
   const speed=3.1*(e.slow>0?.6:1);
   const target=d<hear?dungeonStep(e):null;
   if(target)dungeonWalk(e,target.x,target.z,speed,dt);
   else if(e.lastX!==undefined)dungeonWalk(e,e.lastX,e.lastZ,speed*.8,dt);
 }else if(e.hState==='search'){
   e.searchT-=dt;
   if(e.lastX!==undefined&&Math.hypot(e.lastX-e.x,e.lastZ-e.z)>.8)dungeonWalk(e,e.lastX,e.lastZ,1.6,dt);
   else e.heading+=Math.sin(clock*1.7+e.listen)*dt*1.6;
   if(e.searchT<=0)e.hState=e.route?'patrol':'idle'; // (1.36) as de ronda voltam pra ronda
 }else if(e.hState==='patrol'){
   // Ronda: vai e volta encostada numa parede, devagar, parando pra escutar nas pontas.
   const [tx,tz]=e.route[e.leg%e.route.length];
   if(Math.hypot(tx-e.x,tz-e.z)<.4){e.listen-=dt;e.phase+=dt*.8;if(e.listen<=0){e.listen=1.5+Math.random()*1.5;e.leg++}}
   else dungeonWalk(e,tx,tz,1.05,dt);
 }else{
   // Parada, escutando: balança a cabeça devagar e às vezes dá uns passos.
   e.listen-=dt;e.phase+=dt*.8;
   if(e.listen<=0){e.listen=2+Math.random()*4;e.wander={x:e.homeX+Math.random()*3-1.5,z:e.homeZ+Math.random()*3-1.5}}
   if(e.wander&&!campCryptBlocked(e.wander.x,e.wander.z,.5)&&Math.hypot(e.wander.x-e.x,e.wander.z-e.z)>.3)dungeonWalk(e,e.wander.x,e.wander.z,.7,dt);
 }
 // Quem passa agachado perto de uma que não ouviu: ela encosta na parede e deixa passar.
 if(e.hState!=='hunt'&&crouching()&&d<2.2){const side=e.x<0?-1:1;if(!campCryptBlocked(e.x+side*.6,e.z,.42))move(e,side*dt*1.6,0,.42)}
 // Mordida: elas não precisam ver, só encostar. Uma que não te ouviu não morde quem chega agachado
 // por trás (é a hora da facada); de pé, encostar nela acorda.
 if(d<(e.hState==='hunt'?1.7:crouching()?.75:1.1)&&!e.biteCd&&Math.abs(jumpHeight-floorHeight(e.x,e.z))<1.3){
   e.biteCd=1.2;e.hState='hunt';e.huntT=3.5;
   wound('Mordida de uma Encapuzada',16);
   sound(150,.18,'sawtooth');
 }
}
// Desenho: corpo pálido de Jiboia, capuz de pano escuro com ponta caída e faixa costurada nos olhos.
const hoodedLook={body:'8f8a7a',belly:'cfc6ae'};
// (1.27) A cabeça agora é desenhada aqui, menor e por dentro do capuz (antes a cabeça da cobra comum atravessava
// o pano). O capuz é um sino de pano que cai até o pescoço, com a boca aberta na frente e o rosto no escuro dele.
function campDrawHoodExtras(e){
 const {s,p,w,headY}=parts(e),y=headY,listening=e.hState!=='hunt';
 const sway=listening?Math.sin(clock*1.3+e.listen)*.05:0;
 const at=(a,yy,z)=>p(a+w+sway,yy,z+.38);
 const cloth=e.burn>0?'6a2a14':'4a2424',dark='2e1414';
 blob(...at(0,y-.02,.02),.46*s,.36*s,.48*s,'1a1210',10,5);           // cabeça (escura, dentro do capuz)
 blob(...at(0,y+.18,-.02),.76*s,.6*s,.74*s,cloth,12,6);               // capuz
 blob(...at(0,y-.18,-.08),.7*s,.32*s,.66*s,dark,12,5);                // barra do capuz, caindo no pescoço
 blob(...at(0,y+.56,-.42),.36*s,.28*s,.4*s,'3a1c1c',8,4);             // dobra de trás
 blob(...at(0,y+.44,-.9),.16*s,.15*s,.28*s,'341818',6,3);             // ponta caída
 for(const side of [-1,1])blob(...at(side*.5,y-.26,.12),.16*s,.38*s,.24*s,'3e1e1e',6,3); // abas do pano
 blob(...at(0,y+.04,.6),.38*s,.4*s,.12*s,'0c0808',10,4);              // a boca do capuz (o rosto fica no escuro)
 blob(...at(0,y+.14,.64),.3*s,.05*s,.06*s,'6e6656',8,4);              // faixa suja nos olhos, quase sumindo no escuro
 blob(...at(-.13,y+.13,.69),.05*s,.07*s,.03*s,'4a2a24',5,2);          // nó da faixa
 // Língua bífida saindo do escuro quando está caçando ou ouviu alguma coisa.
 if(e.hState==='hunt'||e.alert>0){const f=.06*Math.sin(clock*18);blob(...at(0,y-.14,.74+f),.03*s,.016*s,.08*s,'c84a5a',4,2);for(const side of [-1,1])blob(...at(side*.025,y-.14,.84+f),.012*s,.01*s,.04*s,'c84a5a',3,2)}
 if(e.alert>0)for(let k=0;k<3;k++)blob(...at((k-1)*.22,y+.7+k*.04,.2),.05*s,.05*s,.05*s,'e8d8b0',4,2);
 // (1.36) o "?" da desconfiada, de pixel, virado pra câmera
 if(e.hState==='sus'){
   const top=p(w,y+1.05,0),ry=Math.atan2(cam.x-top[0],cam.z-top[2]),rx=Math.cos(ry),rz=-Math.sin(ry),q=.12*s*(1+.08*Math.sin(clock*6));
   const Q=['.##.','#..#','...#','..#.','.#..','....','.#..'];
   Q.forEach((row,r)=>[...row].forEach((c,k)=>{if(c==='#')blob(top[0]+rx*(k-1.5)*q,top[1]+(6-r)*q,top[2]+rz*(k-1.5)*q,q*.48,q*.48,q*.48,(e.lit||0)>.9?'ffb070':'f0e4c8',4,2)}));
 }
}
// ---- Morte das Encapuzadas (1.27) ----
// No lugar do corpo comum: o corpo vira cristal (do rabo até o capuz, rachando e clareando), tomba no chão
// em pedaços e os pedaços se desfazem em pó.
let campHoodDeaths=[];
function campHoodDeath(e){
 const {s,p,spine,headY}=parts(e),pts=[];
 for(let k=0;k<=9;k++){const q=spine(k/9);pts.push({x:q[0],y:q[1],z:q[2],r:(.17-.08*k/9)*s*2.2,k})}
 const h=p(0,headY+.18,.38);pts.push({x:h[0],y:h[1],z:h[2],r:.36*s,k:-1,hood:true});
 const floor=floorHeight(e.x,e.z);
 for(const q of pts){q.floor=floor+q.r*.55;q.vx=(Math.random()-.5)*1.1;q.vz=(Math.random()-.5)*1.1;q.spin=Math.random()*TAU}
 campHoodDeaths.push({t0:clock,pts,heading:e.heading??0,x:e.x,z:e.z,dusted:false});
 // estalo de cristal: agudos curtos, depois o farelo
 for(let k=0;k<5;k++)setTimeout(()=>sound(2200+Math.random()*1400,.05,'triangle'),k*90);
 setTimeout(()=>{if(camp.on){sound(180,.25,'triangle');sound(90,.35,'sine')}},1300);
 setTimeout(()=>{if(camp.on)try{if(!muted&&audio&&typeof noiseBurst==='function')noiseBurst(audio.currentTime,.9,'bandpass',1800,600,.12,.8,.02)}catch{}},1850);
}
function campDrawHoodDeaths(){
 if(!campHoodDeaths.length)return;
 const crystal=['5a7486','48616f','6e8a9c','3e5462'];
 campHoodDeaths=campHoodDeaths.filter(d=>clock-d.t0<3.3);
 for(const d of campHoodDeaths){
   const t=clock-d.t0;
   for(const q of d.pts){
     // 0 a 1 s: o cristal sobe do rabo pro capuz
     const reach=(t/1)*11-(q.k<0?10:q.k);
     const c=Math.max(0,Math.min(1,reach));
     let x=q.x,y=q.y,z=q.z,r=q.r;
     // 1 a 1,7 s: tomba (cada pedaço cai com um empurrãozinho)
     if(t>1.05){const u=Math.min(1,(t-1.05)/.6),ease=u*u;y=mix(q.y,q.floor,ease);x+=q.vx*u*.6;z+=q.vz*u*.6}
     // 1,8 s em diante: farela
     if(t>1.8){const u=Math.min(1,(t-1.8)/1.4);r*=1-u;if(!d.dusted&&u>.05){d.dusted=true;for(const w of d.pts)for(let k=0;k<3;k++)fx.push({x:w.x+(Math.random()-.5)*.6,y:w.floor+.05+Math.random()*.3,z:w.z+(Math.random()-.5)*.6,t:.9,life:.9,r:.5+Math.random()*.4,color:'a8a49a'})}}
     if(r<.02)continue;
     const col=c<1?(q.hood?'3a2020':'8f8a7a'):crystal[(q.k+5)%4];
     // pedaço facetado: losango de cristal (blob com poucas faces) e um brilho
     blob(x,y,z,r*(c<1?1:1.12),r*(c<1?.9:1.25),r*(c<1?1:1.05),c>=1&&Math.sin(clock*20+q.k)>.85?'ffffff':col,c<1?8:5,c<1?4:2);
     if(c>.3&&c<1)blob(x,y+r*.6,z,r*.5,r*.7,r*.5,crystal[(q.k+7)%4],4,2);
   }
 }
}
function installHoodedHooks(wrapG){
 wrapG('addCorpse',orig=>function(e){if(camp.on&&e&&e.hooded){campHoodDeath(e);return}return orig.apply(this,arguments)});
 wrapG('snake',orig=>function(e){
   if(!e.hooded)return orig.apply(this,arguments);
   const b=breeds[0],saved={body:b.body,belly:b.belly};Object.assign(b,hoodedLook);
   e.noHead=true;
   try{orig.apply(this,arguments)}finally{Object.assign(b,saved);e.noHead=false}
   campDrawHoodExtras(e);
 });
 wrapG('chase',orig=>function(e,dt){
   // A escuta, as rondas e o caminho por células só valem na masmorra. Quando a onda puxa uma Encapuzada
   // pra vila (ou tu sai e ela fica), ela caça como as outras cobras, senão fica olhando pra parede.
   if(e.hooded&&camp.inCrypt&&dungeonId(e.x,e.z)>=0&&!e.glory&&!e.flight&&!(e.staggered>0)&&spawnProgress(e)>=1){settle(e,dt);campHoodedThink(e,dt);return}
   if(e.hooded&&e.hState!=='hunt'){e.hState='hunt';e.route=null}
   return orig.apply(this,arguments);
 });
 wrapG('damage',orig=>function(e,qty,instant,...rest){
   if(!e||!e.hooded||!camp.on||instant)return orig.apply(this,arguments);
   const a=Math.atan2(cam.x-e.x,cam.z-e.z),front=Math.cos(a-(e.heading??0))>.2;
   const knifing=killStyle==='knife'||killStyle==='dagger';
   // (1.29) pelas costas a faca mata sempre, mesmo com ela caçando (de frente ela vira pra ti, então é difícil)
   if(knifing&&!front){
     if(e.hState!=='hunt')tell('FACADA SILENCIOSA',1);sound(180,.08,'triangle');
     return orig.call(this,e,99999,true,...rest);
   }
   if(e.hState!=='hunt'){e.hState='hunt';e.huntT=3.5;e.alert=.3;e.lastX=cam.x;e.lastZ=cam.z}
   if(front&&!camp.said.has('hoodArmor')){camp.said.add('hoodArmor');0}
   return orig.call(this,e,qty*(front?.32:1.6),instant,...rest);
 });
}
function campHoodedTick(){campNoiseEvents=campNoiseEvents.filter(ev=>clock-ev.t<.25)}
