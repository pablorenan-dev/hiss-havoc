'use strict';
// Campanha solo (teste): as Masmorras Esquecidas, ao sul do mapa (z ≈ -125 a -186), longe da vila.
// O alçapão da praça leva até a escada; dali um corredor de celas desce até a Sala dos Totens.
// Do corredor saem o Ossuário (oeste) e a Capela Esquecida (leste), cada um com uma alavanca:
// as duas juntas levantam a grade da Sala dos Totens, onde dorme o guardião. As Encapuzadas
// (campaign/hooded.js) andam pelas celas e salas e caçam pelo barulho.
// Lá dentro só a masmorra é desenhada, a colisão é a das salas e as tochas entram como luzes dinâmicas.
// Uma bancada, um encaixe: a peça vai numa arma da partida e só vale com ela na mão.

const cryptLimit=-100,cryptH=4.6;
// Salas e passagens. Salas que se ligam se sobrepõem (a parede some onde uma entra na outra).
const cryptRooms=[
 {name:'entrada',x0:-4.5,x1:4.5,z0:-134.5,z1:-125.5},
 {name:'corredor',x0:-2.2,x1:2.2,z0:-165.2,z1:-133.5},
 {name:'passagemO',x0:-11,x1:-.4,z0:-160.2,z1:-157.4},
 {name:'ossuario',x0:-21,x1:-10,z0:-163,z1:-147},
 {name:'passagemL',x0:.4,x1:11,z0:-160.2,z1:-157.4},
 {name:'capela',x0:10,x1:21,z0:-163,z1:-147},
 {name:'totens',x0:-12,x1:12,z0:-187,z1:-164.2},
 {name:'saida',x0:-1.6,x1:1.6,z0:-191,z1:-186.6} // passagem secreta (1.27): abre quando o guardião cai e sobe pro adro do castelo
];
// Celas dos dois lados do corredor (entram 1 m no corredor pra porta ficar dentro da parede dele).
const cryptCells=[];
for(const side of [-1,1])for(let i=0;i<4;i++){
 const z1=-135-i*5.2,z0=z1-4.4;
 cryptCells.push({side,i,z0,z1,x0:side<0?-8:1.2,x1:side<0?-1.2:8,open:side<0?i===1:i===2,door:null});
}
const cryptArrive=[0,-127.6],cryptExit=[0,-125.9],cryptBench=[8.6,-166.4];
const cryptTotemSpots=[[-9.4,-169],[9.4,-169],[0,-184.6]];
const cryptLevers=[{id:'osso',x:-19.6,z:-161.6,name:'Alavanca do Ossuário'},{id:'capela',x:19.6,z:-161.6,name:'Alavanca da Capela Esquecida'}];
const cryptGateZ=-164.2;
const cryptTorches=[[-4,-130],[4,-130],[-1.9,-140],[1.9,-150],[-1.9,-160],[-20.5,-150],[-11,-160],[20.5,-150],[11,-160],[-11.6,-168],[11.6,-168],[-11.6,-180],[11.6,-180],[-6,-186.6],[6,-186.6]];
let cryptFaces=[],cryptBlockers=[],cryptGate=null;

function buildCrypt(){
 const saved=layer;layer=cryptFaces=[];
 const all=[...cryptRooms,...cryptCells];
 const inside=(x,z)=>all.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);
 all.forEach((r,idx)=>{
   const cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2,w=r.x1-r.x0,d=r.z1-r.z0,lift=idx*.0004;
   const isCell=cryptCells.includes(r),floor=r.name==='totens'?'2a2430':isCell?'231f22':'26222a';
   ground(cx,cz,w,d,floor,lift);
   for(let x=Math.ceil(r.x0)+.5;x<r.x1;x+=2)ground(x,cz,.05,d,'1b181e',.006+lift);
   for(let z=Math.ceil(r.z0)+.5;z<r.z1;z+=2)ground(cx,z,w,.05,'1b181e',.006+lift);
   const h=isCell?3.2:r.name==='totens'?cryptH+1.2:cryptH;
   face([[r.x0,h+lift,r.z0],[r.x1,h+lift,r.z0],[r.x1,h+lift,r.z1],[r.x0,h+lift,r.z1]],isCell?'161316':'1a171f',1);
   // Paredes: em cada borda, só onde do outro lado não tem outra sala.
   const edges=[[r.x0,r.z0,r.x1,r.z0,0,-1],[r.x0,r.z1,r.x1,r.z1,0,1],[r.x0,r.z0,r.x0,r.z1,-1,0],[r.x1,r.z0,r.x1,r.z1,1,0]];
   for(const [ax,az,bx,bz,nx,nz] of edges){
     const len=Math.hypot(bx-ax,bz-az),steps=Math.max(1,Math.round(len/.25));let run=null;
     const flush=()=>{if(!run)return;const [s,e]=run,mx=mix(ax,bx,(s+e)/2/steps),mz=mix(az,bz,(s+e)/2/steps),seg=(e-s)/steps*len;
       const ww=nx?.5:seg,dd=nx?seg:.5,col=(Math.abs(mx*3+mz)|0)%3?'3a3542':'34303c';
       box(mx+nx*.25,0,mz+nz*.25,ww,h+.3,dd,col);
       box(mx+nx*.2,h-.25,mz+nz*.2,nx?.7:seg,.25,nx?seg:.7,'2e2a36');
       cryptBlockers.push(hitbox(mx+nx*.25,mz+nz*.25,ww,dd,h));run=null};
     for(let i=0;i<steps;i++){
       const u=(i+.5)/steps,px=mix(ax,bx,u)+nx*.06,pz=mix(az,bz,u)+nz*.06;
       if(!inside(px,pz)){if(run)run[1]=i+1;else run=[i,i+1]}else flush();
     }
     flush();
   }
 });
 // Escada de ferro (de mão) presa na parede norte, subindo até um buraco escuro no teto: o alçapão da praça.
 for(const sx of [-.32,.32]){box(sx,0,-125.62,.06,cryptH,.06,'5a5560');box(sx,cryptH-.4,-125.62,.1,.08,.12,'3a3640')}
 for(let y=.32;y<cryptH-.1;y+=.34)box(0,y,-125.62,.64,.04,.05,'7a7480');
 face([[-.75,cryptH-.002,-126.5],[.75,cryptH-.002,-126.5],[.75,cryptH-.002,-125.5],[-.75,cryptH-.002,-125.5]],'050407',1);
 for(const [dx,dz,w,d] of [[0,-126.55,1.6,.1],[-.8,-126,.1,1.1],[.8,-126,.1,1.1]])box(dx,cryptH-.12,dz,w,.12,d,'2e2a36');
 cryptBlockers.push(hitbox(0,-125.75,.9,.3,cryptH));
 // Vergas: onde uma sala baixa encosta numa alta, fecha o vão de cima (senão dá pra ver o céu por ali).
 for(const c of cryptCells){const x=c.side<0?-2.2:2.2,cz=(c.z0+c.z1)/2,d=c.z1-c.z0;box(x+(c.side<0?-.05:.05),3.15,cz,.6,cryptH+.35-3.15,d+.2,'34303c')}
 box(0,cryptH-.05,cryptGateZ,4.9,1.65,.5,'34303c');
 box(0,cryptH,-187,3.6,1.55,.5,'34303c');
 // Grades das celas: abertas têm um vão no meio (porta arrancada).
 for(const c of cryptCells){
   const x=c.side<0?-2.2:2.2,cz=(c.z0+c.z1)/2,d=c.z1-c.z0;
   for(let k=0;k<=8;k++){
     const z=c.z0+.2+k*(d-.4)/8;
     if(c.open&&k>=3&&k<=5)continue;
     box(x,0,z,.07,3.1,.07,'5a5560');
   }
   box(x,3,cz,.1,.12,d,'4a4550');box(x,1.4,cz,.08,.08,d,'4a4550');
   if(c.open){
     cryptBlockers.push(hitbox(x,c.z0+d*.17,.2,d*.34,3),hitbox(x,c.z1-d*.17,.2,d*.34,3));
     box(x+(c.side<0?-.8:.8),0,cz+1.1,.06,2.9,.06,'5a5560');box(x+(c.side<0?-.8:.8),0,cz+.4,.06,2.9,.06,'5a5560');
   }else{c.door=hitbox(x,cz,.2,d,3);cryptBlockers.push(c.door)}
   // Restos nas celas: palha, correntes e ossos.
   const inner=c.side<0?-5:5;
   ground(inner,cz,3,2.4,'3a3424',.012);
   box(c.side<0?-7.7:7.7,1.6,cz,.06,1.4,.06,'6a6a72');box(c.side<0?-7.7:7.7,1.5,cz+.3,.06,1.2,.06,'6a6a72');
   for(let k=0;k<3;k++)blob(inner+Math.sin(k*2+c.i)*.8,.08,cz+Math.cos(k*3+c.i)*.8,.18,.06,.07,'cfc4a8',5,3);
 }
 // Escada de volta (encostada na parede norte da entrada).
 // Ossuário: montes de ossos e crânios encostados nas paredes.
 for(const [x,z,s] of [[-19.5,-149,1],[-15,-148.2,.8],[-20,-155,1.2],[-12,-162,.9],[-17,-162.2,1]]){
   blob(x,.25*s,z,1.1*s,.45*s,.8*s,'b8ad92',8,4);
   for(let k=0;k<5;k++)blob(x+Math.sin(k*2.3)*.7*s,.5*s+Math.cos(k)*.15,z+Math.cos(k*1.7)*.5*s,.17*s,.16*s,.17*s,'d8ceb4',6,3);
 }
 for(let k=0;k<6;k++)box(-21+.3,1+k*.5,-152+k*.9,.2,.12,1.6,'4a4450');
 // Capela Esquecida: bancos tombados, altar e velas.
 for(const z of [-150,-153,-156])box(14,0,z,4,.5,.6,'4a3a2c');
 box(15.5,0,-161.6,4,1,1.2,'5a5462');box(15.5,1,-161.6,4.2,.12,1.4,'6a6472');
 for(let k=0;k<5;k++){box(14+k*.7,1.12,-161.4,.08,.3,.08,'e8dcc0')}
 // Sala dos Totens: pilares, sarcófagos e a bancada perto da grade.
 for(const x of [-5,5])for(const z of [-172,-180]){box(x,0,z,1.2,cryptH+1.2,1.2,'4a4452');box(x,0,z,1.5,.4,1.5,'3a3542');cryptBlockers.push(hitbox(x,z,1.2,1.2,cryptH))}
 for(const [x,z] of [[-9,-185],[9,-185]]){box(x,0,z,2.4,.8,1.1,'4a4452');box(x,.8,z,2.5,.12,1.2,'5a5462');cryptBlockers.push(hitbox(x,z,2.4,1.1,.9))}
 box(cryptBench[0],0,cryptBench[1],2.2,.9,1,'5a4a38');box(cryptBench[0],.9,cryptBench[1],2.4,.08,1.1,'7a6448');
 box(cryptBench[0]-.7,.98,cryptBench[1]+.1,.35,.25,.25,'6a6a72');box(cryptBench[0]+.6,.98,cryptBench[1]-.2,.5,.05,.3,'8a8a92');
 cryptBlockers.push(hitbox(cryptBench[0],cryptBench[1],2.2,1,1));
 for(const [x,z] of cryptTorches){box(x,2.2,z,.2,.5,.2,'3a2a1a');blob(x,2.85,z,.16,.24,.16,'ffb050',6,3)}
 // Grade da Sala dos Totens (levanta com as duas alavancas, baixa quando o guardião acorda).
 cryptGate=hitbox(0,cryptGateZ,4.4,.3,4);cryptBlockers.push(cryptGate);
 labels.push({x:cryptExit[0],y:2.4,z:cryptExit[1]-1.4,text:'ESCADA DE FERRO',range:6},{x:cryptBench[0],y:1.9,z:cryptBench[1],text:'BANCADA',range:6});
 for(const l of cryptLevers)labels.push({x:l.x,y:2.1,z:l.z,text:l.name.toUpperCase(),range:7});
 layer=saved;
}
function campCryptBlocked(x,z,r){
 if(z<tutLimit)return tutBlocked(x,z,r);
 if(!cryptRooms.some(R=>x>R.x0+r&&x<R.x1-r&&z>R.z0+r&&z<R.z1-r)&&!cryptCells.some(R=>x>R.x0+r&&x<R.x1-r&&z>R.z0+r&&z<R.z1-r))return true;
 return cryptBlockers.some(b=>!b.open&&!b.walkable&&Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r);
}
function campShieldUp(){return camp.totems.some(t=>t.lit)}
function campCryptReset(){
 for(const c of cryptCells)if(c.door)c.door.open=false;
 if(cryptGate)cryptGate.open=false;
 resetDungeonPaths();
}
function campSetGate(open){if(!cryptGate||cryptGate.open===open)return;cryptGate.open=open;resetDungeonPaths()}
// Passos na escada (pedra), marcados no relógio do áudio.
// Mão na escada de ferro: um estalo de metal por degrau.
function campLadderClank(n,gap){
 if(typeof sfxReady!=='function'||!sfxReady())return;
 const t=audio.currentTime;
 for(let k=0;k<n;k++){const s=t+k*gap;noiseBurst(s,.05,'bandpass',2600+Math.random()*600,2200,.16,6,.002,sfxBus);thump(s,620,540,.09,.09,'square',sfxBus);thump(s+.02,180,120,.06,.1,'sine',sfxBus)}
}
function campFootsteps(n,gap){
 if(typeof sfxReady!=='function'||!sfxReady())return;
 const t=audio.currentTime;
 for(let k=0;k<n;k++){noiseBurst(t+k*gap,.07,'lowpass',900,200,.22,.8,.003,sfxBus);thump(t+k*gap,110,60,.08,.18,'sine',sfxBus)}
}
// Descer: a câmera entra no alçapão, corta pra escada lá embaixo e desce os degraus.
function campEnterCrypt(){
 if(camp.inCrypt||camp.stairs)return;
 if(!camp.on||campCut){campEnterCryptNow();return}
 camp.stairs=true;
 const [hx,hz]=campHatch;
 sound(110,.8,'triangle');
 campPlay([
   {from:campLook(hx,2.3,hz-2.4,hx,0,hz),to:campLook(hx,1.4,hz-1,hx,-.4,hz+.1),dur:1.1,sfx:()=>{campNoise(.9,.05,0,500,.6);sound(140,.3,'square');campLadderClank(1,.1)}},
   {from:[0,4.3,-126.45,0,-.08],to:[0,1.8,-126.45,0,-.1],dur:2.4,ladder:true,sfx:()=>{campEnterCryptNow(true);campLadderClank(7,.33)}},
   {from:[0,1.8,-126.45,0,-.05],to:[0,1.8,cryptArrive[1],Math.PI,0],dur:1.1,sfx:()=>campFootsteps(2,.3)}
 ],()=>{camp.stairs=false;if(!camp.inCrypt)campEnterCryptNow(true);if(camp.introDue){camp.introDue=false;campPlayDungeonIntro()}});
}
function campEnterCryptNow(fromStairs=false){
 if(camp.inCrypt)return;
 camp.back={x:cam.x,z:cam.z,yaw:cam.yaw};
 camp.inCrypt=true;camp.radioQueue=[];
 Object.assign(cam,{x:cryptArrive[0],z:cryptArrive[1],yaw:Math.PI,pitch:0});
 if(fromStairs&&campCut)Object.assign(campCut.saved,{x:cryptArrive[0],z:cryptArrive[1],yaw:Math.PI,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 sound(110,.8,'triangle');campNoise(1.2,.05,0,400,.6);
 if(!camp.dungeonSeeded){
   camp.dungeonSeeded=true;camp.levers=new Set();camp.totems=[];
   // Encapuzadas: uma em cada cela, no corredor, no ossuário e na capela. As das celas fechadas saem com a primeira alavanca.
   for(const c of cryptCells)if((c.i+(c.side>0?1:0))%2===0||c.open)campSpawnHooded(c.side<0?-5:5,(c.z0+c.z1)/2);
   // No corredor: duas de ronda, cada uma encostada numa parede (dá pra passar pelo outro lado, agachado).
   campSpawnHooded(-1.5,-140,'idle',[[-1.5,-138],[-1.5,-160]]);campSpawnHooded(1.5,-158,'idle',[[1.5,-160],[1.5,-138]]);
   campSpawnHooded(-15,-153);campSpawnHooded(-17,-158);campSpawnHooded(15,-154);campSpawnHooded(18,-150);
   if(fromStairs)camp.introDue=true;else campPlayDungeonIntro();
 }else tell('AS MASMORRAS ESQUECIDAS',1.6);
 campObjective();
}
// Subir: a câmera sobe os degraus, corta pro alçapão e sai dele pra praça.
function campLeaveCrypt(){
 if(camp.guardianAwake&&!camp.guardianDone){tell('A escada está selada enquanto o guardião estiver de pé',1.8);return}
 if(camp.stairs)return;
 if(!camp.on||campCut){campLeaveCryptNow();return}
 camp.stairs=true;
 const [hx,hz]=campHatch;
 campPlay([
   {from:campLook(0,1.8,cryptExit[1]-3.2,0,2.2,cryptExit[1]),to:[0,1.8,-126.45,0,-.05],dur:1,sfx:()=>campFootsteps(3,.28)},
   {from:[0,1.8,-126.45,0,-.05],to:[0,4.3,-126.45,0,.1],dur:2.2,ladder:true,sfx:()=>campLadderClank(7,.3)},
   {from:campLook(hx,.2,hz,hx,1.6,hz-3),to:campLook(hx,1.75,hz-1.6,hx,1.6,hz-6),dur:1.1,sfx:()=>{campLeaveCryptNow(true);campLadderClank(2,.3)}}
 ],()=>{camp.stairs=false;if(camp.inCrypt)campLeaveCryptNow(true);if(camp.epilogueDue){camp.epilogueDue=false;campPlayEpilogue()}});
}
function campLeaveCryptNow(fromStairs=false){
 camp.inCrypt=false;
 Object.assign(cam,{x:campHatch[0],z:campHatch[1]-1.6,yaw:0,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 sound(330,.3,'triangle');tell('De volta à praça',1.4);
 if(fromStairs&&campCut)Object.assign(campCut.saved,{x:campHatch[0],z:campHatch[1]-1.6,yaw:0,pitch:0});
 campObjective();
}
function campPullLever(l){
 if(camp.levers.has(l.id))return;
 camp.levers.add(l.id);
 campMakeNoise(l.x,l.z,26);
 sound(90,.7,'sawtooth');sound(60,1,'square');addPunch(.03,.02,0);
 if(camp.levers.size===1){
   tell('A alavanca rangeu alto · as celas abriram',2.4);
   for(const c of cryptCells)if(c.door)c.door.open=true;
   resetDungeonPaths();
   campSay('Correntes caindo lá no corredor. Tudo que estava preso agora está solto. E ouviu.',5);
 }else{
   campSetGate(true);
   tell('AS DUAS ALAVANCAS · A GRADE DA SALA DOS TOTENS SUBIU',2.8);
   campSay('A grade lá no fundo do corredor subiu. Seja o que for que dorme na Sala dos Totens, agora está acordado.',5.5);
 }
 campObjective();
}
function campCryptInteractables(list){
 if(camp.guardianDone)list.push({x:0,z:-188.4,r:1.8,name:'Passagem secreta',desc:'Outra escada de ferro, atrás da parede que o guardião guardava. Sobe pro adro, na frente do castelo.',status:'',act:scExitCrypt});
 list.push({x:cryptExit[0],z:cryptExit[1]-1.6,r:2.4,name:'Escada pra praça',desc:'Volta pro alçapão da praça. As ondas seguem de onde pararam.',
   status:camp.guardianAwake&&!camp.guardianDone?'Selada':'',act:campLeaveCrypt});
 for(const l of cryptLevers)if(!camp.levers?.has(l.id))
   list.push({x:l.x,z:l.z,r:2.2,name:l.name,desc:'Uma alavanca enferrujada. Puxar faz barulho: tudo que estiver por perto vai ouvir.',status:'',act:()=>campPullLever(l)});
 const holding=guns[weapon].name;
 list.push({x:cryptBench[0],z:cryptBench[1],r:2.4,name:camp.partOwned?'Bancada · estabilizador na '+holding:'Bancada',
   desc:camp.partOwned?'Um encaixe só. Encaixa o estabilizador na arma da mão: cerca de 28% menos recuo, mas a mira demora cerca de 24% mais pra entrar. Só vale com essa arma na mão. Dá pra mover pra outra arma aqui.':'Uma bancada velha com um encaixe vazio. A peça está com o guardião.',
   status:!camp.partOwned?'Sem peça':camp.partWeapon===weapon?'Já está nessa arma':'',act:campFitPart});
}
// Totens quebram na faca: dois golpes cada (o primeiro racha).
function campKnifeTotems(){
 if(!camp.inCrypt||!camp.totems.length)return;
 const fx0=Math.sin(cam.yaw),fz0=Math.cos(cam.yaw);
 for(const t of camp.totems){
   if(!t.lit)continue;
   const dx=t.x-cam.x,dz=t.z-cam.z,d=Math.hypot(dx,dz);
   if(d>2.9||(dx*fx0+dz*fz0)<d*.45)continue;
   t.cracks=(t.cracks||0)+1;
   fx.push({x:t.x,y:1.4,z:t.z,t:.25,life:.25,r:.6,color:'b89aff'});sound(900,.06,'square');sfxCampAt(t.cracks>=2?'totemBreak':'totemCrack',t.x,t.z);addPunch(.02,-.03,-.03);
   if(t.cracks>=2){t.cracks=0;campBreakTotem(t)}else tell('O totem rachou · mais um golpe',1);
   return;
 }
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
function campWakeGuardian(){
 camp.guardianAwake=true;
 campSetGate(false);
 camp.totems=cryptTotemSpots.map(([x,z])=>({x,z,lit:true,relight:0}));
 const e=campMakeBoss('guardian',0,-178,Math.round(1400*(1+Math.max(0,round-8)*.06)));
 e.crypt=true;e.cdSpit=999;e.shockT=6;
 fx.push({x:e.x,y:.1,z:e.z,t:1.2,life:1.2,r:6,color:'9a7aff',ring:true});
 sound(60,1.2,'sawtooth');
 campPlayGuardianIntro(e);
}
// Acorda o guardião direto (usado nos testes e se a grade abrir por outro caminho).
function campSpawnGuardian(){if(!camp.guardianAwake)campWakeGuardian()}
// Linguada: mira onde tu VAI estar (posição + velocidade × tempo da língua), trava a mira no último
// instante e estica. Quem só faz bunny hop em linha reta toma; tem que mudar de direção.
const campTongueReach=13;
function campGuardianTongue(e,dt){
 const T=e.tongue;
 e.tongueCd=(e.tongueCd??3)-dt;
 if(!T){
   const d=Math.hypot(cam.x-e.x,cam.z-e.z);
   if(e.tongueCd<=0&&d<campTongueReach&&e.act==='move'){
     const fast=e.hp<e.maxHp*.5;
     e.tongue={phase:'aim',t:fast?.55:.8,shots:fast?2:1};e.tongueCd=fast?2.8:4;
     sound(300,.3,'sawtooth');sfxCampAt('tongueAim',e.x,e.z);
   }
   return false;
 }
 const h=bossParts(e).h;
 if(T.phase==='aim'){
   T.t-=dt;
   const speed=Math.hypot(velocityX,velocityZ),lead=.42+Math.min(.25,speed*.02);
   if(T.t>.14){T.tx=cam.x+velocityX*lead;T.tz=cam.z+velocityZ*lead}  // trava a mira 0,14 s antes
   e.heading=turnTo(e.heading,Math.atan2(T.tx-e.x,T.tz-e.z),dt*8);
   if(T.t<=0){T.phase='lash';T.t=.2;T.hit=false;sound(180,.12,'square');sfxCampAt('tongueLash',e.x,e.z)}
   return true;
 }
 // Esticando: confere se a língua passou por ti (distância até o segmento cabeça → alvo).
 T.t-=dt;const u=clamp(1-T.t/.2,0,1);
 const ex=mix(h[0],T.tx,u),ez=mix(h[2],T.tz,u);
 if(!T.hit){
   const ax=h[0],az=h[2],bx=ex-ax,bz=ez-az,L2=bx*bx+bz*bz||1,k=clamp(((cam.x-ax)*bx+(cam.z-az)*bz)/L2,0,1);
   const dist=Math.hypot(cam.x-(ax+bx*k),cam.z-(az+bz*k));
   if(dist<.85&&jumpHeight<2){
     T.hit=true;wound('Língua do guardião',26);
     const a=Math.atan2(e.x-cam.x,e.z-cam.z);bossKnock={x:Math.sin(a)*1.4,z:Math.cos(a)*1.4,t:.3};
     sound(140,.3,'sawtooth');sfxCampAt('tongueHit',cam.x,cam.z);
   }
 }
 if(T.t<=0){T.shots--;if(T.shots>0){T.phase='aim';T.t=.38}else e.tongue=null}
 return true;
}
function campGuardianThink(e,dt){
 if(campGuardianTongue(e,dt)){e.phase+=dt*3;return}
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
 campSetGate(true);
 if(scDoors.cryptSecret)scDoors.cryptSecret.open=true;
 campSay('A parede atrás do guardião desliza. Atrás dela, outra escada de ferro sobe. O ar que desce tem cheiro de vela e de sangue.',6.5);
 camp.partDrop={x:clamp(e.x,-10,10),z:clamp(e.z,-184,-167)};
 const reward=2500*pointScale();points+=reward;hp=maxHP;grenades=grenadeLimit();
 tell('O GUARDIÃO CAIU · +'+reward+' PTS · pega a peça',3.2);
 campSay('Uma peça de arma antiga: um estabilizador. A bancada perto da grade encaixa ela numa arma desta partida.',6);
 hud();campObjective();
}
function campCryptUpdate(dt){
 if(!camp.inCrypt)return;
 campHoodedTick();
 // Cruzar a grade aberta pela primeira vez acorda o guardião.
 if(!camp.guardianAwake&&cryptGate&&cryptGate.open&&cam.z<cryptGateZ-1.6)campWakeGuardian();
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
function campDrawTongue(e){
 const T=e.tongue;if(!T||T.tx===undefined)return;
 const h=bossParts(e).h;
 if(T.phase==='aim'){
   // Aviso: linha fina tremendo até onde ela vai acertar.
   const blink=Math.sin(clock*30)>0;
   for(let k=0;k<10;k++){if(k%2)continue;const u0=k/10,u1=(k+1)/10,x0=mix(h[0],T.tx,u0),z0=mix(h[2],T.tz,u0),x1=mix(h[0],T.tx,u1),z1=mix(h[2],T.tz,u1);
     face([[x0,.06,z0-.05],[x1,.06,z1-.05],[x1,.06,z1+.05],[x0,.06,z0+.05]],blink?'ff5a8a':'8a2040',1)}
   return;
 }
 const u=clamp(1-T.t/.2,0,1),ex=mix(h[0],T.tx,u),ez=mix(h[2],T.tz,u);
 for(let k=0;k<8;k++){const v=k/8,w=(k+1)/8,y0=mix(h[1],.9,v),y1=mix(h[1],.9,w);
   blob(mix(h[0],ex,v),y0,mix(h[2],ez,v),.12,.08,.12,'d8507a',6,3);
   if(k===7)blob(mix(h[0],ex,w),y1,mix(h[2],ez,w),.22,.14,.22,'e86a90',6,3)}
}
function campDrawCrypt(){
 const g=mobs.find(m=>m.campKind==='guardian');if(g)campDrawTongue(g);
 // Grade da Sala dos Totens (sobe e desce).
 camp.gateLift=mix(camp.gateLift||0,cryptGate&&cryptGate.open?1:0,.08);
 // A laje da passagem secreta desliza pro lado quando o guardião cai.
 camp.secretSlide=mix(camp.secretSlide||0,camp.guardianDone?1:0,.04);
 box(camp.secretSlide*3.3,0,-186.95,3.3,cryptH,.35,'3e3846');for(let k=0;k<3;k++)box(camp.secretSlide*3.3,.8+k*1.3,-186.76,2.6,.08,.04,'2e2a36');
 const lift=camp.gateLift*3.6;
 for(let k=0;k<=10;k++)box(-2.1+k*.42,lift,cryptGateZ,.08,4.2,.08,'6a6470');
 box(0,lift+1.2,cryptGateZ,4.4,.1,.12,'5a5460');box(0,lift+3.4,cryptGateZ,4.4,.1,.12,'5a5460');
 // Alavancas.
 for(const l of cryptLevers){
   const pulled=camp.levers?.has(l.id),a=pulled?-.7:.7;
   box(l.x,0,l.z,.5,1,.4,'4a4452');
   for(let k=0;k<5;k++){const t=k/5;box(l.x,1+Math.cos(a)*t*.9,l.z+Math.sin(a)*t*.9,.08,.12,.08,'7a6a5a')}
   blob(l.x,1+Math.cos(a)*.95,l.z+Math.sin(a)*.95,.1,.1,.1,pulled?'6a6a72':'c04040',5,3);
 }
 const guard=mobs.find(m=>m.campKind==='guardian');
 for(const t of camp.totems){
   box(t.x,0,t.z,.9,1.6,.9,'3a3542');
   blob(t.x,2.1+.08*Math.sin(clock*3+t.x),t.z,.32,.5,.32,t.lit?(t.cracks?(Math.sin(clock*20)>0?'d8c0ff':'6a4aaa'):(Math.sin(clock*8+t.z)>0?'b89aff':'8a6aff')):'2a2632',6,3);
   if(t.lit&&t.cracks)for(let k=0;k<3;k++)box(t.x+Math.sin(k*2)*.2,1.7+k*.25,t.z-.46,.04,.25,.02,'1a1420');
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
 // Velas da capela.
 for(let k=0;k<5;k++)blob(14+k*.7,1.48+.02*Math.sin(clock*9+k),-161.4,.04,.07,.04,Math.sin(clock*13+k)>0?'ffd080':'ffb050',4,2);
}
function campCryptLights(add){
 // Só as tochas mais perto entram (cada luz dinâmica custa em todos os pixels).
 const near=cryptTorches.map(([x,z])=>({x,z,d:Math.hypot(x-cam.x,z-cam.z)})).sort((a,b)=>a.d-b.d).slice(0,4);
 for(const t of near)add(t.x,2.8,t.z,'ff9a40',6.5,.75+.12*Math.sin(clock*9+t.x));
 for(const t of camp.totems)if(t.lit)add(t.x,2,t.z,'9a7aff',4,.7);
 if(camp.partDrop)add(camp.partDrop.x,1.2,camp.partDrop.z,'ffe08a',3,.8);
 campTapeLights(add);
 if(Math.hypot(cam.x-15.5,cam.z+161.5)<12)add(15.5,1.6,-161.5,'ffc070',4,.7);
}
function installCryptHooks(wrapG){
 wrapG('knife',orig=>function(){const before=knifeTime;const r=orig.apply(this,arguments);if(camp.on&&knifeTime>before)campKnifeTotems();return r});
 // Lá embaixo (e na estrada do tutorial) nada da vila aparece: nem a caixa, nem a coluna de luz dela, nem os bairros.
 for(const name of ['drawMysteryBox','drawBeaconOverlay','drawDistricts'])wrapG(name,orig=>function(){if(campaignInCrypt())return;return orig.apply(this,arguments)});
 wrapG('blocked',orig=>function(x,z,r){return z<cryptLimit?campCryptBlocked(x,z,r):orig.apply(this,arguments)});
 // Na masmorra não tem grade de navegação da vila: o guardião segue o campo de caminho da masmorra.
 wrapG('slither',orig=>function(e,tx,tz,speed,dt){
   if(!e.crypt)return orig.apply(this,arguments);
   const step=dungeonStep(e)||{x:tx,z:tz};
   dungeonWalk(e,step.x,step.z,speed,dt,.9);
 });
}
