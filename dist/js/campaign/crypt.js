'use strict';
// Campanha solo (teste): cripta ao sul do mapa, guardião, totens, a peça (estabilizador) e a bancada.
// A cripta é uma sala separada, longe da vila (z ≈ -150), fora da grade de navegação e da luz assada:
// o alçapão da praça leva até lá e a escada traz de volta. Lá dentro só a sala é desenhada,
// a colisão usa as paredes da sala e as luzes das tochas entram como luzes dinâmicas.
// Uma bancada, um encaixe: a peça vai numa arma da partida e só vale com ela na mão.

const cryptRoom={x0:-12,x1:12,z0:-161,z1:-139},cryptLimit=-100;
const cryptArrive=[0,-141.4],cryptExit=[0,-139.9],cryptBench=[8.6,-141.6];
const cryptTotemSpots=[[-9.4,-146],[9.4,-146],[0,-158.6]];
const cryptTorches=[[-11.4,-143],[11.4,-143],[-11.4,-152],[11.4,-152],[-6,-160.4],[6,-160.4]];
let cryptFaces=[],cryptBlockers=[];

function buildCrypt(){
 const saved=layer;layer=cryptFaces=[];
 const {x0,x1,z0,z1}=cryptRoom,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0,h=5.2;
 ground(cx,cz,w,d,'26222c',0);
 for(let x=x0+1;x<x1;x+=2)ground(x,cz,.05,d,'1d1a22',.01);
 for(let z=z0+1;z<z1;z+=2)ground(cx,z,w,.05,'1d1a22',.01);
 // Teto e paredes.
 face([[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]],'1a171f',1);
 const wallBox=(x,z,ww,dd,col)=>{box(x,0,z,ww,h,dd,col);cryptBlockers.push(hitbox(x,z,ww,dd,h))};
 wallBox(cx,z0-.3,w+1.2,.6,'3a3542');wallBox(cx,z1+.3,w+1.2,.6,'3a3542');
 wallBox(x0-.3,cz,.6,d,'34303c');wallBox(x1+.3,cz,.6,d,'34303c');
 // Pilares.
 for(const x of [-5,5])for(const z of [-149,-155]){box(x,0,z,1.2,h,1.2,'4a4452');box(x,0,z,1.5,.4,1.5,'3a3542');box(x,h-.4,z,1.5,.4,1.5,'3a3542');cryptBlockers.push(hitbox(x,z,1.2,1.2,h))}
 // Escada de volta (encostada na parede norte) e bancada.
 for(let i=0;i<5;i++)box(cryptExit[0],i*.3,cryptExit[1]+.2+i*.0,3,.3,1.4-i*.25,'4c4652');
 box(cryptBench[0],0,cryptBench[1],2.2,.9,1,'5a4a38');box(cryptBench[0],.9,cryptBench[1],2.4,.08,1.1,'7a6448');
 box(cryptBench[0]-.7,.98,cryptBench[1]+.1,.35,.25,.25,'6a6a72');box(cryptBench[0]+.6,.98,cryptBench[1]-.2,.5,.05,.3,'8a8a92');
 cryptBlockers.push(hitbox(cryptBench[0],cryptBench[1],2.2,1,1));
 // Tochas e sarcófagos de enfeite nos cantos.
 for(const [x,z] of cryptTorches){box(x,2.2,z,.2,.5,.2,'3a2a1a');blob(x,2.85,z,.16,.24,.16,'ffb050',6,3)}
 for(const [x,z] of [[-9,-159],[9,-159]]){box(x,0,z,2.4,.8,1.1,'4a4452');box(x,.8,z,2.5,.12,1.2,'5a5462');cryptBlockers.push(hitbox(x,z,2.4,1.1,.9))}
 labels.push({x:cryptExit[0],y:2.4,z:cryptExit[1]-.6,text:'ESCADA PRA PRAÇA',range:6},{x:cryptBench[0],y:1.9,z:cryptBench[1],text:'BANCADA',range:6});
 layer=saved;
}
function campCryptBlocked(x,z,r){
 const {x0,x1,z0,z1}=cryptRoom;
 if(x<x0+r||x>x1-r||z<z0+r||z>z1-r)return true;
 return cryptBlockers.some(b=>!b.open&&!b.walkable&&Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r);
}
function campShieldUp(){return camp.totems.some(t=>t.lit)}
function campEnterCrypt(){
 if(camp.inCrypt)return;
 camp.back={x:cam.x,z:cam.z,yaw:cam.yaw};
 camp.inCrypt=true;camp.radioQueue=[];
 Object.assign(cam,{x:cryptArrive[0],z:cryptArrive[1],yaw:Math.PI,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 sound(110,.8,'triangle');campNoise(1.2,.05,0,400,.6);
 if(!camp.guardianDone&&!mobs.some(m=>m.campKind==='guardian')){
   camp.guardianWake=3;
   camp.totems=cryptTotemSpots.map(([x,z])=>({x,z,lit:true,relight:0}));
   tell('A CRIPTA · algo se mexe no fundo',2.6);
   campSay('RÁDIO · …kshh… (o sinal some aqui embaixo)',3.5);
 }else tell('A CRIPTA',1.6);
 campObjective();
}
function campLeaveCrypt(){
 if(mobs.some(m=>m.campKind==='guardian')||camp.guardianWake>0){tell('A escada está selada enquanto o guardião estiver de pé',1.8);return}
 camp.inCrypt=false;
 Object.assign(cam,{x:campHatch[0],z:campHatch[1]-1.6,yaw:0,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 sound(330,.3,'triangle');tell('De volta à praça',1.4);
 campObjective();
}
function campCryptInteractables(list){
 list.push({x:cryptExit[0],z:cryptExit[1]-1,r:2.4,name:'Escada pra praça',desc:'Volta pro alçapão da praça. As ondas seguem de onde pararam.',
   status:mobs.some(m=>m.campKind==='guardian')||camp.guardianWake>0?'Selada':'',act:campLeaveCrypt});
 if(mobs.some(m=>m.campKind==='guardian'))for(const t of camp.totems)if(t.lit)
   list.push({x:t.x,z:t.z,r:2.2,name:'Totem do guardião',desc:'Enquanto um totem estiver aceso, o guardião fica blindado. Derruba os três e ataca antes que eles reacendam.',status:'',act:()=>campBreakTotem(t)});
 const holding=guns[weapon].name;
 list.push({x:cryptBench[0],z:cryptBench[1],r:2.4,name:camp.partOwned?'Bancada · estabilizador na '+holding:'Bancada',
   desc:camp.partOwned?'Um encaixe só. Encaixa o estabilizador na arma da mão: cerca de 28% menos recuo, mas a mira demora cerca de 24% mais pra entrar. Só vale com essa arma na mão. Dá pra mover pra outra arma aqui.':'Uma bancada velha com um encaixe vazio. A peça está com o guardião.',
   status:!camp.partOwned?'Sem peça':camp.partWeapon===weapon?'Já está nessa arma':'',act:campFitPart});
}
function campBreakTotem(t){
 if(!t.lit)return;
 t.lit=false;t.relight=16;
 fx.push({x:t.x,y:1.2,z:t.z,t:.6,life:.6,r:2,color:'9a7aff',plasma:true});
 sound(196,.4,'square');sound(98,.6,'sawtooth');
 const left=camp.totems.filter(x=>x.lit).length;
 if(left)tell('Totem derrubado · faltam '+left,1.6);
 else{
   for(const x of camp.totems)x.relight=12;
   tell('OS TOTENS CAÍRAM · O GUARDIÃO ESTÁ EXPOSTO',2.4);sound(523,.3);sound(784,.4);
 }
}
function campFitPart(){
 if(!camp.partOwned||camp.partWeapon===weapon)return;
 const moved=camp.partWeapon>=0;
 camp.partWeapon=weapon;
 tell('Estabilizador '+(moved?'movido pra ':'encaixado na ')+guns[weapon].name+' · menos recuo, mira mais lenta',2.6);
 sound(880,.12,'square');sound(440,.2,'triangle');
 hud();campHud();
}
function campSpawnGuardian(){
 const e=campMakeBoss('guardian',0,-153.5,Math.round(1400*(1+Math.max(0,round-8)*.06)));
 e.crypt=true;e.cdSpit=999;e.shockT=6;
 fx.push({x:e.x,y:.1,z:e.z,t:1.2,life:1.2,r:6,color:'9a7aff',ring:true});
 tell('O GUARDIÃO DA CRIPTA ACORDOU',2.6);bossRoar();
 campSay('Três totens mantêm a couraça dele. Derruba os três (E) e ataca enquanto estão apagados.',6);
}
function campGuardianThink(e,dt){
 e.shockT-=dt;
 if(e.shockT<=0&&e.act==='move'){
   e.shockT=campShieldUp()?7:9;
   bossWaves.push({x:e.x,z:e.z,t:0,life:.9,r:10,hit:false});
   sound(70,.55,'sawtooth');addPunch(.03,.02,0);
   if(!camp.said.has('shock')){camp.said.add('shock');tell('Pula a onda de choque',1.6)}
 }
 campOrigBossThink(e,dt);
}
function campGuardianDown(e){
 camp.guardianDone=true;camp.totems=[];
 camp.partDrop={x:clamp(e.x,-10,10),z:clamp(e.z,-158,-142)};
 const reward=2500*pointScale();points+=reward;hp=maxHP;grenades=grenadeLimit();
 tell('O GUARDIÃO CAIU · +'+reward+' PTS · pega a peça',3.2);
 campSay('Uma peça de arma antiga: um estabilizador. A bancada perto da escada encaixa ela numa arma desta partida.',6);
 hud();campObjective();
}
function campCryptUpdate(dt){
 if(!camp.inCrypt)return;
 if(camp.guardianWake>0&&(camp.guardianWake-=dt)<=0){camp.guardianWake=0;campSpawnGuardian()}
 if(mobs.some(m=>m.campKind==='guardian')){
   const allDown=!camp.totems.some(t=>t.lit);
   for(const t of camp.totems){
     if(t.lit)continue;
     if((t.relight-=dt)<=0){
       if(allDown){for(const x of camp.totems)x.lit=true;tell('Os totens reacenderam',1.6);sound(300,.4,'triangle');break}
       t.lit=true;tell('Um totem reacendeu',1.4);sound(300,.3,'triangle');
     }
   }
 }
 if(camp.partDrop&&Math.hypot(cam.x-camp.partDrop.x,cam.z-camp.partDrop.z)<1.6){
   camp.partDrop=null;camp.partOwned=true;
   tell('ESTABILIZADOR · leva até a bancada e escolhe a arma',3);sound(990,.2,'triangle');sound(1480,.25,'triangle');
   campHud();
 }
}
function campDrawCrypt(){
 const guard=mobs.find(m=>m.campKind==='guardian');
 for(const t of camp.totems){
   box(t.x,0,t.z,.9,1.6,.9,'3a3542');
   blob(t.x,2.1+.08*Math.sin(clock*3+t.x),t.z,.32,.5,.32,t.lit?(Math.sin(clock*8+t.z)>0?'b89aff':'8a6aff'):'2a2632',6,3);
   if(t.lit&&guard){const g=bossParts(guard).h;for(let k=0;k<5;k++){const u=k/5,v=(k+1)/5,a=[mix(t.x,g[0],u),mix(2.1,g[1],u),mix(t.z,g[2],u)],b=[mix(t.x,g[0],v),mix(2.1,g[1],v),mix(t.z,g[2],v)];face([a,[a[0],a[1]+.08,a[2]],[b[0],b[1]+.08,b[2]],b],'a080ff',.55)}}
 }
 if(guard&&campShieldUp()){
   const R=3.2;for(let k=0;k<24;k++){const a=k*TAU/24+clock,b=(k+1)*TAU/24+clock;face([[guard.x+Math.cos(a)*R,.1,guard.z+Math.sin(a)*R],[guard.x+Math.cos(b)*R,.1,guard.z+Math.sin(b)*R],[guard.x+Math.cos(b)*R,.5,guard.z+Math.sin(b)*R],[guard.x+Math.cos(a)*R,.5,guard.z+Math.sin(a)*R]],'9a7aff',.6+.3*Math.sin(clock*6))}
 }
 if(camp.partDrop){
   const {x,z}=camp.partDrop,y=1.1+.15*Math.sin(clock*3);
   box(x,y,z,.7,.16,.22,'9aa0aa');box(x+.2,y+.16,z,.2,.12,.18,'c8a050');
   for(let k=0;k<6;k++)face([[x-.05,.2+k*.6,z],[x+.05,.2+k*.6,z],[x+.05,.7+k*.6,z],[x-.05,.7+k*.6,z]],'ffe08a',.8-k*.12);
 }
 if(camp.partOwned&&camp.partWeapon<0)blob(cryptBench[0],1.2,cryptBench[1],.18,.18,.18,Math.sin(clock*5)>0?'ffe08a':'b09a60',6,3);
}
function campCryptLights(add){
 for(const [x,z] of cryptTorches)add(x,2.8,z,'ff9a40',6.5,.75+.12*Math.sin(clock*9+x));
 for(const t of camp.totems)if(t.lit)add(t.x,2,t.z,'9a7aff',4,.7);
 if(camp.partDrop)add(camp.partDrop.x,1.2,camp.partDrop.z,'ffe08a',3,.8);
}
function installCryptHooks(wrapG){
 wrapG('blocked',orig=>function(x,z,r){return z<cryptLimit?campCryptBlocked(x,z,r):orig.apply(this,arguments)});
 // Na cripta não tem grade de navegação: o guardião anda direto até o alvo, contornando os pilares.
 wrapG('slither',orig=>function(e,tx,tz,speed,dt){
   if(!e.crypt)return orig.apply(this,arguments);
   const dx=tx-e.x,dz=tz-e.z,dist=Math.hypot(dx,dz);
   if(dist<.05)return;
   const step=Math.min(dist,speed*dt);
   e.heading=Math.atan2(dx,dz);
   move(e,dx/dist*step,dz/dist*step,.9);
   e.phase+=dt*speed*3.4;
 });
}
