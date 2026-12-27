'use strict';
// ---- Castelo da Vigília: área extra ao norte da Vila Víbora ----
// Carregado antes dos módulos do jogo. Só tem declarações; tudo roda depois que o jogo define o mundo.
// Progressão: Jardins → Ritual de Sangue (50 almas perto do portão) → Salão Nobre e galerias →
// portões de ferro para as alas (Biblioteca/Cripta a oeste, Arsenal/Capela a leste) → uma prova em cada ala dá uma relíquia →
// as quatro relíquias abrem o Portão do Conde → Sala do Trono e a luta com o Conde. As provas e o Conde ficam no vigil.js.
const vampId=6,daggerId=11,chaliceId=12,leverId=13;
// Almas do ritual: 50 no clássico; a campanha solo (teste) pede menos (campaignRitualGoal).
const ritualGoalClassic=50,ritualNeed=()=>campaignRitualGoal(ritualGoalClassic),ritualRadius=12,castleEdge=64.8;
const ritualCenter=[0,59.8];
let chaliceBlessing=-1;
let castleGate=null,bloodGate=null,ritualSouls=0,souls=[],chaliceRound=0,vampHint=false,castleSpot='';
let castleInterior=[],interiorStart=0,chandelier=null,gateShut=0,gateDrop=0,gateRound=0,sigils=[],sigilsDone=false,crestFlash=0;

// ---------- Geometria ----------
function stoneArch(x,z,width,spring,peak,depth,color){
 const half=width/2,band=.38;
 const profile=Array.from({length:13},(_,i)=>{
   const t=1-i/6;
   return [x+t*half,spring+(peak-spring)*(1-Math.abs(t)**1.85)];
 });
 for(let i=1;i<profile.length;i++){
   const [a,b]=profile[i-1],[c,d]=profile[i];
   for(const plane of [z-depth/2,z+depth/2]){
     face([[a,b,plane],[c,d,plane],[c,d+band,plane],[a,b+band,plane]],color,i%2?1:.87);
   }
   face([[a,b,z-depth/2],[c,d,z-depth/2],[c,d,z+depth/2],[a,b,z+depth/2]],color,.72);
 }
 for(const side of [-1,1]){
   const px=x+side*(half+.22);
   wall(px,z,.46,depth,spring+.28,color,'77737a');
   box(px,0,z,.64,.29,depth+.17,'57525e');
 }
}
function rampart(x,z,width,depth,height){
 wall(x,z,width,depth,height,'494656','65616d');
 const along=width>depth,length=along?width:depth;
 for(let offset=-length/2+.6;offset<length/2;offset+=1.7){
   box(along?x+offset:x,height+.12,along?z:z+offset,
     along?.82:width,.69,along?depth:.82,'5d5767');
 }
}
function spire(x,z,height,solid=true){
 if(solid)wall(x,z,5,5,height,'4e495b','61596a');
 else box(x,6,z,5,height-6,5,'4e495b');
 for(const y of [solid?2.6:7,height-1.25])box(x,y,z,5.26,.19,5.26,'746877');
 box(x,height,z,5.45,.28,5.45,'71687a');
 const corners=[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]];
 for(let i=0;i<4;i++){
   const [a,b]=corners[i],[c,d]=corners[(i+1)%4];
   face([[x+a,height+.3,z+b],[x+c,height+.3,z+d],[x,height+6,z]],'44374d',i%2?.86:1.14);
 }
 box(x,height+5.9,z,.14,1.2,.14,'a3917a');
}
function pine(x,z,height){
 box(x,0,z,.44,2.4,.44,'46382c');
 hitbox(x,z,.52,.52,2.5);
 for(let tier=0;tier<3;tier++){
   // (1.27) A primeira camada de galhos começa mais alto: antes a câmera entrava na copa encostando no tronco.
   const radius=height*(.27-tier*.056),bottom=height*(.33+tier*.16);
   const tip=[x,bottom+height*.38,z];
   for(let i=0;i<6;i++){
     const a=i*TAU/6,b=(i+1)*TAU/6;
     face([[x+Math.sin(a)*radius,bottom,z+Math.cos(a)*radius],
       [x+Math.sin(b)*radius,bottom,z+Math.cos(b)*radius],tip],
       tier%2?'385546':'2d483c',i%2?.88:1.12);
   }
 }
}
function brazier(x,z,color,strength=1.35){
 box(x,0,z,.57,.26,.57,'5c5962');
 box(x,.26,z,.21,1.04,.21,'4c4855');
 box(x,1.26,z,.73,.27,.73,'6c5553');
 box(x,1.53,z,.47,.12,.47,color);
 blob(x,1.73,z,.2,.32,.2,color,6,3);
 hitbox(x,z,.6,.6,1.8);
 addLight(x,2,z,color,9,strength);
}
// Vitral pontudo. dir=-1 olha para -z (padrão), dir=1 olha para +z.
function castleWindow(x,z,base,w,h,colors,dir=-1){
 const point=(u,v,offset=0)=>[x+w*u,base+h*v,z+dir*offset];
 face([point(-.54,0),point(.54,0),point(.54,.66),point(0,1.02),point(-.54,.66)],'b19b9f',1,true);
 face([point(-.42,.06,.03),point(.42,.06,.03),point(.42,.64,.03),point(0,.91,.03),point(-.42,.64,.03)],colors[0],1,true);
 for(const s of [-1,1]){
   face([point(s*.39,.08,.06),point(s*.08,.16,.06),point(s*.08,.70,.06),point(s*.36,.60,.06)],colors[1],1,true);
 }
 face([point(0,.16,.08),point(.11,.52,.08),point(0,.76,.08),point(-.11,.52,.08)],colors[2],1,true);
}
const castleStone='4a4656',castleCap='5f5a6b',castleH=5.6;
// Parede interna do castelo, com rodapé e friso.
function castleWall(x,z,w,d,h=castleH){
 box(x,0,z,w,h,d,castleStone);
 box(x,0,z,w+.12,.32,d+.12,'3b3845');
 box(x,h-.02,z,w+.14,.22,d+.14,castleCap);
 hitbox(x,z,w,d,h+.2);
}
// Verga sobre uma passagem (sem colisão, fica acima da cabeça).
function lintel(x,z,w,d,y=3.7){box(x,y,z,w,castleH+.2-y,d,'544f60');box(x,y-.16,z,w+.08,.16,d+.08,'6d6578')}
function ceiling(x,z,w,d,y=castleH){ground(x,z,w,d,'2a2733',y+.2);for(let i=-d/2+1.5;i<d/2;i+=3)box(x,y-.06,z+i,w,.26,.3,'3a2f2c')}
function column(x,z,h=castleH){
 box(x,0,z,1.1,.4,1.1,'5e586a');box(x,.4,z,.8,h-.8,.8,'544f60');box(x,h-.4,z,1.1,.4,1.1,'6a6375');
 hitbox(x,z,1,1,h);
}
function banner(x,z,dir,color='8c1428'){
 // dir: lado para onde o pano olha (eixo e sinal) — 'x+','x-','z+','z-'.
 const axis=dir[0],s=dir[1]==='+'?1:-1,top=4.6,bottom=2.1;
 const at=(u,y)=>axis==='z'?[x+u,y,z+s*.04]:[x+s*.04,y,z+u];
 face([at(-.55,top),at(.55,top),at(.55,bottom+.3),at(0,bottom),at(-.55,bottom+.3)],color,1);
 face([at(-.2,3.7),at(.2,3.7),at(.2,3.2),at(-.2,3.2)].map(p=>axis==='z'?[p[0],p[1],p[2]+s*.02]:[p[0]+s*.02,p[1],p[2]]),'d9a640',1);
 box(axis==='z'?x:x+s*.02,top,axis==='z'?z+s*.02:z,axis==='z'?1.4:.08,.08,axis==='z'?.08:1.4,'2b2420');
}
function torch(x,z,color='ff9a4a',strength=.9){
 box(x,2.5,z,.14,.5,.14,'2b2420');blob(x,3.1,z,.12,.2,.12,color,6,3);
 addLight(x,2.8,z,color,7,strength);
}
function candelabra(x,z,color='ffb36a',strength=.95){
 box(x,0,z,.42,.12,.42,'6a5a3a');box(x,.12,z,.08,1.5,.08,'8a7444');box(x,1.6,z,.8,.06,.08,'8a7444');
 for(const o of [-.38,0,.38]){box(x+o,1.66,z,.07,.24,.07,'efe4c8');blob(x+o,1.98,z,.04,.08,.04,'ffd27a',5,3)}
 hitbox(x,z,.44,.44,2);
 addLight(x,2,z,color,8,strength);
}
// Caixão aberto: um ponto de surgimento. As vampiras preferem sair daqui.
function coffin(x,z,zone,along=false){
 spawnPoints.push({x,z,zone,coffin:true});
 const w=along?2.3:1.05,d=along?1.05:2.3;
 box(x,0,z,w,.42,d,'3a2228');
 ground(x,z,w-.2,d-.2,'7a1224',.43);
 ground(x,z,w*.4,d*.25,'a01a30',.435);
 // Tampa encostada ao lado.
 const lx=along?x:x+.8,lz=along?z+.8:z;
 face(along?[[lx-1.1,0,lz],[lx+1.1,0,lz],[lx+1.1,.9,lz+.35],[lx-1.1,.9,lz+.35]]:[[lx,0,lz-1.1],[lx,0,lz+1.1],[lx+.35,.9,lz+1.1],[lx+.35,.9,lz-1.1]],'4a2a30',1);
 box(along?x:x+.82,.5,along?z+.82:z,.3,.04,.3,'c9a048');
 addLight(x,.5,z,'c0204a',2.6,.7);
}
// Alçapão nas galerias e na biblioteca (bueiro com outro visual).
function trapdoor(x,z,zone){
 spawnPoints.push({x,z,zone});
 ground(x,z,1.5,1.5,'2c2224',.05,true);
 for(let i=-1;i<=1;i++)ground(x+i*.48,z,.4,1.36,'4a3328',.06,true);
 ground(x,z,1.42,.08,'8a7444',.07,true);
 addLight(x,.4,z,'9c4aff',2.4,.45);
}
function bookshelf(x,z,w,d){
 box(x,0,z,w,3.1,d,'3a2a22');
 const along=w>d,length=along?w:d,books=['6e1f2a','2f4a6e','5a6e2f','7a5a2a','4a2f6e'];
 for(const y of [.35,1.2,2.05]){
   for(let i=0,s=-length/2+.25;s<length/2-.2;i++,s+=.55){
     const h=.55+((i*7)%3)*.08;
     // Lombadas como faces únicas: barato pro rasterizador.
     for(const side of [-1,1]){
       const c=books[(i+Math.round(y*3)+side+5)%5];
       if(along){const pz=z+side*(d/2+.02);face([[x+s-.23,y,pz],[x+s+.23,y,pz],[x+s+.23,y+h,pz],[x+s-.23,y+h,pz]],c,side<0?1:.85)}
       else{const px=x+side*(w/2+.02);face([[px,y,z+s-.23],[px,y,z+s+.23],[px,y+h,z+s+.23],[px,y+h,z+s-.23]],c,side<0?.9:.8)}
     }
   }
 }
 box(x,3.1,z,w+.1,.12,d+.1,'2a1e18');
 hitbox(x,z,w,d,3.2);
}
function sarcophagus(x,z,along=false){
 const w=along?2.6:1.3,d=along?1.3:2.6;
 box(x,0,z,w,.95,d,'5e586a');box(x,.95,z,w-.1,.22,d-.1,'6f687d');
 blob(x,1.25,z,along?.9:.32,.16,along?.32:.9,'7d7690',8,3);
 hitbox(x,z,w,d,1.3);
}
function armorStand(x,z){
 box(x,0,z,.6,.12,.6,'4a4040');box(x,.12,z,.12,.9,.12,'6a6a72');
 box(x,1,z,.55,.7,.32,'8a8e98');blob(x,1.95,z,.2,.24,.2,'9aa0aa',6,3);box(x,1.9,z-.15,.24,.05,.04,'1a1a20');
 for(const s of [-1,1])box(x+s*.36,1.1,z,.14,.55,.16,'7a7e88');
 box(x+.45,.12,z,.06,2.2,.06,'8a7444');blob(x+.45,2.4,z,.05,.18,.05,'c9ced8',4,2);
 hitbox(x,z,.7,.6,2.4);
}
function weaponRack(x,z,along){
 box(x,0,z,along?3:.4,2.2,along?.4:3,'3a2a22');
 for(let i=-1;i<=1;i++){
   const px=along?x+i*.9:x,pz=along?z:z+i*.9;
   box(px,.3,pz,.08,1.7,.08,'9aa0aa');box(px,1.7,pz,along?.4:.08,.08,along?.08:.4,'c9a048');
 }
 hitbox(x,z,along?3:.4,along?.4:3,2.2);
}
function pew(x,z,w){box(x,0,z,w,.5,.55,'4a2f26');box(x,.5,z+.24,w,.6,.08,'4a2f26');hitbox(x,z,w,.6,1.1)}
function rug(x,z,w,d,c='6e1020',y=.06){ground(x,z,w,d,'c9a048',y,true);ground(x,z,w-.2,d-.2,c,y+.004,true)}
function throne(x,z){
 box(x,0,z,4,.3,3,'5e586a');box(x,.3,z,3.2,.25,2.4,'6a6375');
 box(x,.55,z,1.5,.6,1.3,'4a1020');box(x,.55,z+.6,1.6,3,.25,'4a1020');
 box(x,3.4,z+.6,1.9,.3,.3,'c9a048');
 for(const s of [-1,1]){box(x+s*.8,.55,z,.2,1.1,1.3,'c9a048');blob(x+s*.95,3.8,z+.6,.18,.28,.18,'c9a048',6,3)}
 // Asas de morcego no encosto.
 for(const s of [-1,1])face([[x+s*.8,3.3,z+.76],[x+s*2.2,4.4,z+.76],[x+s*1.8,3.6,z+.76],[x+s*2.0,2.9,z+.76],[x+s*1.2,2.6,z+.76]],'2a1830',1);
 hitbox(x,z,3.4,2.6,3.6);
}

// Portões do castelo. style: 'ritual' (abre com almas), 'iron' (pontos) ou 'count' (abre com as quatro relíquias).
function castleDoor(name,x,z,w,d,cost,links,style){
 const door={name,x,z,w,d,cost,links,open:0,opening:false,fixture:'door',style,speed:style==='ritual'?.42:.9,bounds:hitbox(x,z,w,d,5)};
 doors.push(door);shops.push(door);
 const text=style==='ritual'?ritualLabel():style==='count'?'PORTÃO DO CONDE · 0/4 RELÍQUIAS':name.toUpperCase()+' • '+cost;
 labels.push({x,y:style==='ritual'?5.2:4.1,z,text,range:style==='ritual'?22:14});
 door.label=labels[labels.length-1];
 if(style!=='ritual'){
   const along=w>d,length=along?w:d;
   for(const end of [-1,1]){
     const px=along?x+end*(length/2+.3):x,pz=along?z:z+end*(length/2+.3);
     box(px,0,pz,.7,4.2,.7,'5e586a');box(px,4.2,pz,.84,.24,.84,style==='count'?'8c1428':'c9a048');
   }
 }
 addLight(x,3.2,z,style==='count'?'ff2a40':style==='ritual'?'c02040':'ffb070',5.5,style==='ritual'?.6:.8);
 return door;
}
const ritualLabel=()=>'RITUAL DE SANGUE · '+ritualSouls+'/'+ritualNeed()+' ALMAS';
function buildCastleExpansion(){
 const stone='5d5968',paving='585660',soil='27382e';
 // Keep depth stable on the thin layers of paving.
 const pave=(x,z,w,d,c,y=0)=>ground(x,z,w,d,c,y,true);
 pave(0,70,90.4,62,soil);
 for(const side of [-1,1])wall(side*45.4,70.8,.8,63,3.2,'3f4147','56585e');
 // Openings in the old boundary lead to two routes around the forecourt.
 for(const [x,width] of [[-39.9,11.8],[0,52], [39.9,11.8]])rampart(x,39.4,width,.8,3.2);
 for(const [x,name] of [[-30,'Bosque dos Pinheiros'],[30,'Ruínas do Claustro']]){
   pave(x,43.5,7.8,11,paving,.014);
   addDoor(name,x,39.4,8,.65,950,['north','gardens']);
   stoneArch(x,39.4,8,3.35,5.8,.8,stone);
 }
 pave(-30,51,8,24,'5a5045',.012);
 pave(-21,54.7,31,5.6,'595147',.016);
 for(const [x,z,h] of [[-40,43,6],[-42,49,7],[-39,55,7],[-41,61,7],[-35,58,6],
   [-24,43,8],[-22,48,6],[-18,43,7],[-14,46,8],[-12,50,6],[-17,60,8],[-10,60,7],[-6,46,6]])pine(x,z,h);
 for(const [x,z] of [[-35,45],[-25,56],[-11,54]])brazier(x,z,'f2ac64');
 manhole(-39,58,'gardens');manhole(-19,46,'gardens');

 pave(29,52,30,21,'41464b',.009);
 pave(29,54.7,31,5.6,'646366',.016);
 for(const [x,z] of [[17,46],[40,47],[42,59]])rampart(x,z,4.7,.65,2.4);
 for(const [x,z] of [[18,50],[40,52]])stoneArch(x,z,4.2,2.7,4.6,.62,'77747c');
 for(const [x,z] of [[20,60],[39,55],[25,47]])brazier(x,z,'9fbbea');
 pave(31,48.5,5,4.5,'263e52',.021);
 for(const side of [-1,1])wall(31+side*2.55,48.5,.34,4.8,.5,'666471');
 manhole(36,59.4,'gardens');manhole(15,48.7,'gardens');

 // Adro do ritual: o círculo de sangue fica na frente do portão.
 pave(0,55,22,13,'4e4a4e',.018);
 pave(0,57,6.5,13,'67636a',.022);
 for(const x of [-7.5,7.5]){brazier(x,60.6,'c8384e',1.1);planter(x,50,4.2,2.4)}
 for(const [x,z] of [[-5,63.4],[5,63.4]])box(x,0,z,.5,1.2,.5,'5e586a');

 // ---- Fachada ----
 for(const side of [-1,1]){
   rampart(side*15.2,64.4,22.4,1.35,6.7);
   rampart(side*36.14,64.4,19.9,1.35,6.7);
   spire(side*11.4,64.4,11.5);
   rampart(side*44.9,82.7,.9,36.6,6.7);
   spire(side*42.6,99.2,12.5,false);
   castleWindow(side*24,63.68,2.6,1.8,3.6,['3a2450','8a2a4a','c84060']);
   castleWindow(side*34,63.68,2.6,1.8,3.6,['3a2450','8a2a4a','c84060']);
 }
 rampart(0,101.4,91.6,1,6.7);
 stoneArch(0,64.4,8,4.35,8.3,1.5,'827487');
 castleGate=castleDoor('Castelo da Vigília',0,64.4,8,.8,0,['gardens','castle'],'ritual');
 // Torre de menagem sobre a Sala do Trono (só silhueta, fica acima do teto).
 box(0,castleH,95,9,10,8,'443f50');
 for(let i=-4;i<=4;i+=1.6)box(i,15.6,91,.8,.7,.3,'5d5767');
 castleWindow(0,90.98,9,2.2,4,['5a1a2a','b02040','ff6070'],-1);
 spire(0,95,21,false);

 // Daqui pra baixo é o interior: fica numa lista à parte e só é desenhado quando o jogador está ao norte da capela.
 interiorStart=map.length;
 // Piso interno inteiro.
 pave(0,82.8,89.6,36.4,'34313c',.02);

 // ---- Vestíbulo: corredor estreito logo depois do portão ----
 for(const s of [-1,1]){castleWall(s*4.3,68.85,.6,8.3);ceiling(s*8.8,68.85,8.4,8.3);brazier(s*9,68.5,'ff8a3a',.8);for(const z of [66,67.2]){box(s*12,0,z,.8,1,.8,'4a3328');hitbox(s*12,z,.8,.8,1)}}
 ceiling(0,68.85,8,8.3);
 rug(0,69,2.6,8,'5a1020');
 for(const s of [-1,1]){torch(s*3.85,67,'ff8a3a',.7);banner(s*3.98,70.5,s<0?'x+':'x-')}

 // ---- Salão Nobre: x -13..13, z 73..88 ----
 for(const s of [-1,1]){
   castleWall(s*8.8,73,8.4,.6);
   castleWall(s*13,74,.6,2);castleWall(s*13,80.5,.6,5);castleWall(s*13,87.2,.6,2.4);
   lintel(s*13,76.5,.7,3);lintel(s*13,84.5,.7,3);
   castleWall(s*8,88.3,10,.6);
   column(s*7,76.5);column(s*7,84.5);
   torch(s*12.55,80.5,'ff9a4a',.75);
   banner(s*8,87.98,'z-');
   coffin(s*11,86.4,'castle');
 }
 lintel(0,88.3,6,.7,4.4);
 // Telhado de duas águas do salão.
 for(const s of [-1,1])face([[s*13.3,castleH,72.7],[0,10.4,72.7],[0,10.4,88.6],[s*13.3,castleH,88.6]],'3a3446',s<0?.92:1.08);
 for(const s of [-1,1])face([[s*13.3,castleH,72.7],[0,10.4,72.7],[0,castleH,72.7]],'4a4656',1);
 // Mesa do banquete com velas: cobertura no meio do salão.
 box(0,0,80.5,2,.8,6.4,'4a2f26');box(0,.8,80.5,2.2,.08,6.6,'4a0c18');hitbox(0,80.5,2,6.4,1);
 for(const z of [78.5,80.5,82.5])candelabra(0,z,'ffb36a',.7);
 // Lustre de ferro: só enfeite e luz do salão.
 chandelier={x:0,z:80.5,y:5.1,drop:0,round:0};
 // Alavanca do portão, na parede oeste do vestíbulo: baixa a grade de ferro e deixa as cobras da vila do lado de fora.
 shops.push({x:-3.55,z:69.6,id:leverId});
 box(-3.93,1,69.6,.15,.6,.4,'3b3845'); // a haste da alavanca mexe: é desenhada no drawGate
 labels.push({x:-3.6,y:2.4,z:69.6,text:'ALAVANCA DO PORTÃO',range:7});

 // ---- Galerias: corredores compridos dos dois lados ----
 for(const s of [-1,1]){
   castleWall(s*19,66.85,.6,4.3);castleWall(s*19,82.5,.6,19);castleWall(s*19,98.5,.6,5);
   lintel(s*19,71,.7,4);lintel(s*19,94,.7,4);
   castleWall(s*13,94.65,.6,12.7);
   ceiling(s*16,82.85,5.4,36.3);
   for(const z of [68,77,87,97])torch(s*18.5,z,z%2?'b070ff':'ff8a3a',.6);
   for(const z of [72.5,90])banner(s*13.32,z,s<0?'x-':'x+','5a1030');
   trapdoor(s*16,66.4,'castle');trapdoor(s*16,99.4,'castle');
   rug(s*16,82.8,1.8,34,'3a1020');
 }
 castleDoor('Biblioteca',-19,71,.6,4,1250,['castle','castleW'],'iron');
 castleDoor('Cripta',-19,94,.6,4,1250,['castle','castleW'],'iron');
 castleDoor('Arsenal',19,71,.6,4,1250,['castle','castleE'],'iron');
 castleDoor('Capela de Sangue',19,94,.6,4,1250,['castle','castleE'],'iron');

 // ---- Ala oeste: Biblioteca (sul) e Cripta (norte), ligadas por uma passagem ----
 castleWall(-38.7,82.5,11.4,.6);castleWall(-24.15,82.5,9.7,.6);lintel(-31,82.5,4,.7);
 ceiling(-31.9,73.6,25,17.6);ceiling(-31.9,91.9,25,18.2);
 for(const x of [-25,-31,-37])bookshelf(x,73.5,.9,7);
 bookshelf(-43.6,73.5,.9,9);
 box(-41,0,68,2.4,.8,1.2,'4a2f26');hitbox(-41,68,2.4,1.2,1);
 for(const [x,z] of [[-22,66.2],[-42,80.4],[-28,80.4]])candelabra(x,z,'ffb36a',.75);
 trapdoor(-41,77.5,'castleW');trapdoor(-28,66.6,'castleW');
 // Cripta: caixões, sarcófagos e luz roxa.
 for(const z of [86,92.5,98.6])coffin(-42.6,z,'castleW');
 coffin(-26,99.4,'castleW',true);
 sarcophagus(-25,88.4,true);sarcophagus(-39.5,99.2,true);
 for(const [x,z] of [[-36,85],[-22,98]])brazier(x,z,'a060ff',.9);
 castleWindow(-32,100.85,2.4,2,3.8,['24304a','4a2a6a','8060c0']);

 // ---- Ala leste: Arsenal (sul) e Capela de Sangue (norte) ----
 castleWall(38.7,82.5,11.4,.6);castleWall(24.15,82.5,9.7,.6);lintel(31,82.5,4,.7);
 ceiling(31.9,73.6,25,17.6);ceiling(31.9,91.9,25,18.2);
 weaponRack(44,70,false);weaponRack(44,77,false);weaponRack(26,65.5,true);
 for(const [x,z] of [[26,73],[32,73],[38,73]])armorStand(x,z);
 for(const [x,z] of [[19.75,77],[44,66.5]])torch(x,z,'ff9a4a',.8);
 trapdoor(41,80.4,'castleE');trapdoor(30,67,'castleE');
 // Capela de Sangue: bancos, altar com o cálice e vitral.
 for(const z of [87,90,93])for(const x of [24.5,37.5])pew(x,z,6);
 rug(31,92,2.4,14);
 box(31,0,99.2,3,1,1.2,'5e586a');box(31,1,99.2,3.1,.08,1.3,'8c1428');hitbox(31,99.2,3,1.2,1.2);
 box(31,1.08,99,.1,.35,.1,'c9a048');blob(31,1.5,99,.2,.14,.2,'c9a048',8,3);ground(31,99,.3,.3,'b01030',1.62);
 shops.push({x:31,z:98.2,id:chaliceId});
 labels.push({x:31,y:2.4,z:98.6,text:'CÁLICE DE SANGUE • 1500',range:6});
 for(const x of [27,35])candelabra(x,99.4,'ff5060',.9);
 castleWindow(31,100.85,2.6,2.4,4.2,['5a1a2a','b02040','ff8090']);
 coffin(42.6,86,'castleE');coffin(42.6,92.5,'castleE');coffin(21.4,99.4,'castleE');

 // ---- Sala do Trono: só com as quatro relíquias. O Conde dorme aqui e guarda a adaga. ----
 bloodGate=castleDoor('Sala do Trono',0,88.3,6,.6,0,['castle','throne'],'count');
 for(const s of [-1,1])face([[s*13.3,castleH,88.6],[0,9.8,88.6],[0,9.8,101],[s*13.3,castleH,101]],'3a3446',s<0?.92:1.08);
 rug(0,92,3,6.6);
 throne(0,95.8);
 for(const s of [-1,1]){column(s*8,91.6);column(s*8,97.6);candelabra(s*4.6,99.8,'ff3048',.8);coffin(s*11,99.6,'throne',true);banner(s*12.68,94.6,s<0?'x+':'x-')}
 castleWindow(-7,100.85,2.8,1.8,3.6,['5a1a2a','b02040','ff8090']);castleWindow(7,100.85,2.8,1.8,3.6,['5a1a2a','b02040','ff8090']);
 daggerWallBuy(0,100.86);
 buildVigil();

 // Segredo: três morcegos de pedra escondidos. Acertar os três com tiros desperta o Conde.
 sigils=[{x:-43.9,y:4.4,z:66,hit:false},{x:43.9,y:.5,z:96.5,hit:false},{x:-8.8,y:4.9,z:73.3,hit:false}];
 for(const s of sigils)drawSigilStatic(s);
 castleInterior=map.splice(interiorStart);
 // Dentro do castelo a fachada esconde a vila: guarda o z máximo de cada face pra pular as do sul.
 for(const f of map)f.zmax=Math.max(...f.v.map(v=>v[2]));
}
// Adaga na parede, estilo "compra de parede": placa, contorno de giz e a adaga.
function daggerWallBuy(x,wallZ){
 const z=wallZ-.08;
 box(x,1,z,2.4,1.6,.1,'2a0e16');
 for(const [dx,dy,w,h] of [[0,.8,2.6,.1],[0,-.8,2.6,.1],[-1.25,0,.1,1.7],[1.25,0,.1,1.7]])box(x+dx,1.8+dy-.05,z-.02,w,h,.08,'c9a048');
 const zz=z-.09,y=1.85;
 const q=(pts,c,k=1)=>face(pts.map(([a,b])=>[x+a,y+b,zz]),c,k);
 q([[-.95,-.035],[-.95,-.11],[-.2,-.13],[.32,-.06],[.32,.06],[-.2,.13],[-.95,.11],[-.95,.035]],'f0e6dc',.9);
 q([[-.9,0],[-.2,-.1],[.3,0],[-.2,.1]],'b3122e',1.1);
 q([[-.9,0],[-.2,.1],[.3,0]],'ff5a6a',1);
 q([[-.98,-.3],[-.9,-.3],[-.9,.3],[-.98,.3]],'d8a23a',1.1);
 q([[-1.18,-.05],[-.98,-.05],[-.98,.05],[-1.18,.05]],'3a1a20',1);
 blob(x-1.22,y,zz,.06,.06,.04,'d8a23a',6,3);
 shops.push({x,z:wallZ-.6,id:daggerId});
 labels.push({x,y:3.05,z:wallZ-.4,text:'ADAGA DO DRÁCULA · O CONDE GUARDA',range:10});daggerLabel=labels[labels.length-1];
 addLight(x,2,wallZ-1,'ff3048',5,1.1);
}
function drawSigilStatic(s){
 const dx=Math.abs(s.x)>40?-Math.sign(s.x)*.06:0,dz=Math.abs(s.x)>40?0:.06;
 const at=(u,v)=>Math.abs(s.x)>40?[s.x+dx,s.y+v,s.z+u]:[s.x+u,s.y+v,s.z+dz];
 face([at(-.42,.05),at(-.16,.18),at(0,.08),at(.16,.18),at(.42,.05),at(.18,-.06),at(0,-.16),at(-.18,-.06)],'56505e',1);
 s.label=null;
}
function initCastle(){
 breeds[vampId]={name:'Vampira',body:'2b2238',belly:'a31a33',hp:5,speed:3.15,size:1.08};
 offers[daggerId]={name:'Adaga do Drácula',cost:3000,desc:'Troca a faca (V) por uma adaga longa: quase o dobro do alcance, dano que cresce com as ondas e +5 de vida por acerto. Fere vampiras em dobro.'};
 offers[chaliceId]={name:'Cálice de Sangue',cost:1500,desc:'Depois da Oferenda de Sangue, o cálice dá a Bênção de Sangue até o fim da onda: cada abate cura 4 de vida, teu dano sobe 20% e as granadas enchem. Uma vez por onda.'};
 offers[leverId]={name:'Alavanca do Portão',cost:0,desc:'Abre e fecha a grade de ferro do portão, de graça. Quando tu entra no castelo a grade desce sozinha e as cobras da vila ficam lá fora (nenhuma nova entra: só as que já estão aqui dentro). Chega perto da grade por dentro e ela sobe pra tu sair.'};
 gateHooks();
 brews[daggerId]={color:'c8102e',deep:'5a0712',icon:'†',tag:'Alcance e dano de faca muito maiores'};
 // A adaga tem o próprio golpe: um swing largo da direita pra esquerda, diferente da facada.
 for(const [name,fn] of [['drawKnife',orig=>function(){return perks.has(daggerId)?drawDaggerSwing():orig.apply(this,arguments)}],
   ['knifeView',orig=>function(){return perks.has(daggerId)?daggerView():orig.apply(this,arguments)}],
   // Bênção de Sangue do cálice: +20% de dano em tudo até o fim da onda.
   ['damage',orig=>function(e,qty,...rest){return orig.call(this,e,chaliceBlessing===round&&!e.boss?qty*1.2:qty,...rest)}],
   ['damageBoss',orig=>function(e,qty,...rest){return orig.call(this,e,chaliceBlessing===round?qty*1.2:qty,...rest)}]]){
   const orig=window[name];if(typeof orig==='function')window[name]=fn(orig);
 }
 boxSites.push([31,81.4,0,'castleE']);
 initVigil();
}
function resetCastle(){
 ritualSouls=0;souls=[];chaliceRound=0;chaliceBlessing=-1;gateAuto=false;gateHold=false;vampHint=false;sigilsDone=false;crestFlash=0;
 for(const s of sigils)s.hit=false;
 if(castleGate)castleGate.label.text=ritualLabel();
 gateShut=0;gateDrop=0;gateRound=0;
 resetVigil();
 setLocation('');
}

// ---------- Regras ----------
const inCastle=(x,z)=>z>castleEdge;
function castleRoom(x,z){
 if(!inCastle(x,z))return '';
 const ax=Math.abs(x);
 if(ax<4.6&&z<73)return 'VESTÍBULO';
 if(ax<13)return z<88.3?'SALÃO NOBRE':'SALA DO TRONO';
 if(ax<19)return 'GALERIA';
 if(x<0)return z<82.5?'BIBLIOTECA':'CRIPTA';
 return z<82.5?'ARSENAL':'CAPELA DE SANGUE';
}
function setLocation(room){
 if(room===castleSpot)return;
 if(room&&mode==='live')tell('CASTELO · '+room,1.3);
 castleSpot=room;
 const el=document.querySelector('.location');
 if(el)el.innerHTML='<i></i> '+(room?'CASTELO · '+room:'VILA VÍBORA');
}
// Escurece o ambiente dentro do castelo.
const castleDim=()=>inCastle(cam.x,cam.z)?.72:1;
// Chamado por damage() quando uma cobra morre.
function castleKill(e){
 vigilKill(e);
 if(chaliceBlessing===round&&!e.nuked){hp=Math.min(maxHP,hp+4);fx.push({x:e.x,y:.8,z:e.z,t:.35,life:.35,r:.6,color:'ff3048'})}
 if(!e.nuked&&inCastle(e.x,e.z)){
   // Mais perigo, mais recompensa: abates no castelo valem 50% a mais.
   points+=Math.round((44+e.type*10)*pointScale()*.5);
 }
 if(e.elite&&!e.nuked){
   points+=500*pointScale();
   drops.push({x:e.x,z:e.z,time:26,kind:Math.random()<.5?'insta':'double'});
   tell('A CONDESSA CAIU · +500',2);sound(196,.5,'sawtooth');sound(392,.4,'triangle');
 }
 if(castleGate&&castleGate.open<1&&!castleGate.opening&&campaignRitualReady()&&Math.hypot(e.x-ritualCenter[0],e.z-ritualCenter[1])<ritualRadius){
   const y=(e.y??0)+.9;
   souls.push({x:e.x,y,z:e.z,sx:e.x,sy:y,sz:e.z,t:0});
 }
}
function absorbSoul(){
 ritualSouls=Math.min(ritualNeed(),ritualSouls+1);
 castleGate.label.text=ritualLabel();
 fx.push({x:0,y:3.4,z:64.2,t:.3,life:.3,r:.7,color:'ff3d5e'});
 sound(620+ritualSouls*9,.08,'triangle');
 if(ritualSouls%10===0&&ritualSouls<ritualNeed())tell('Ritual de Sangue · '+ritualSouls+'/'+ritualNeed(),1.4);
 if(ritualSouls>=ritualNeed()){
   castleGate.opening=true;castleGate.label.text='CASTELO DA VIGÍLIA';
   tell('O CASTELO DESPERTOU · cuidado com as vampiras',3.4);
   sound(55,1.6,'sawtooth');sound(82,1.2,'triangle');sound(110,1.4,'sine');
   fx.push({x:0,y:.2,z:ritualCenter[1],t:1.2,life:1.2,r:9,color:'ff3d5e',ring:true});
   campaignRitualDone();
 }
}
function updateCastle(dt){
 for(const s of souls){
   s.t+=dt/.95;
   const u=Math.min(1,s.t),k=easeMotion(u);
   s.x=mix(s.sx,0,k);s.z=mix(s.sz,64.2,k);s.y=mix(s.sy,3.4,k)+Math.sin(u*Math.PI)*2.4;
   if(u>=1)absorbSoul();
 }
 souls=souls.filter(s=>s.t<1);
 updateGate(dt);
 crestFlash=Math.max(0,crestFlash-dt);
 setLocation(castleRoom(cam.x,cam.z));
 updateVigil(dt);
}
// ---------- Swing da Adaga do Drácula ----------
// Tempo do golpe: armar (0–.09), varrer (.09–.24, o acerto cai no meio), acompanhar e voltar.
function daggerPose(t){
 const wind=span(t,0,.09),sweep=span(t,.09,.24),follow=span(t,.24,.31),back=span(t,.31,.44);
 const rest=[.5,-.62,.62],up=[.78,-.06,.56];
 let hand=lerp3(rest,up,wind);
 if(t>.09){
   hand=[mix(.78,-.8,sweep),mix(-.06,-.6,sweep)-.08*Math.sin(Math.PI*sweep),.56+.42*Math.sin(Math.PI*sweep)];
   if(t>.24)hand=lerp3(hand,[-.92,-.78,.58],follow);
   if(t>.31)hand=lerp3(hand,[.5,-.95,.55],back);
 }
 // Direção da lâmina: aponta pra direita-trás na armação e gira pro lado esquerdo na varrida.
 const phi=t<.09?mix(-.55,-1.25,wind):t<=.24?mix(-1.25,1.15,sweep):mix(1.15,1.35,follow)-back*1.6;
 const lift=t<.09?mix(.25,.75,wind):mix(.75,-.1,sweep)+back*.3;
 hand=[hand[0]*.85,hand[1],hand[2]+.32];
 return {hand,dir:norm3([-Math.sin(phi)*.9,lift,Math.cos(phi)]),sweep};
}
function bladeAt(pose,L){
 const {hand,dir}=pose,side=norm3([dir[2],0,-dir[0]]);
 const base=add3(hand,dir,.09),tip=add3(base,dir,L),mid=add3(base,dir,L*.62);
 return {base,tip,mid,side};
}
function drawDaggerSwing(){
 const t=knifeDuration-knifeTime,pose=daggerPose(t),L=.58,b=bladeAt(pose,L),w=.036;
 // Rastro carmesim: posições anteriores da lâmina, sumindo em faixas.
 if(t>.1&&t<.34){
   const cols=['ff6a7a','ff3048','d01c34','8c1428','5a0a18'];
   let prev=b;
   for(let k=1;k<=5;k++){
     const q=bladeAt(daggerPose(Math.max(.09,t-k*.016)),L);
     const fade=1-span(t,.24,.34);
     if(fade<=.05)break;
     face([lerp3(prev.base,prev.tip,.6),prev.tip,q.tip,lerp3(q.base,q.tip,.6)],cols[k-1],(1.15-k*.12)*(.5+.5*fade),true);
     prev=q;
   }
 }
 const sw=b.side;
 const blade=[add3(b.base,sw,-w),add3(b.mid,sw,-w*.95),b.tip,add3(b.mid,sw,w*.8),add3(b.base,sw,w)];
 face(blade,'b3122e',1,true);
 face([add3(b.base,sw,-w*.2),add3(b.mid,sw,-w*.15),b.tip,add3(b.mid,sw,w*.1)],'ff5a6a',1.15,true);
 face([add3(b.base,sw,w*.55),add3(b.mid,sw,w*.5),b.tip,add3(b.mid,sw,w*.8),add3(b.base,sw,w)],'5a0a18',1,true);
 if(knifeBloody>0)face([add3(b.mid,sw,-w*.7),b.tip,add3(b.mid,sw,w*.6)],'a3131f',1,true);
 // Guarda dourada com asas de morcego, cabo e pomo.
 const g=add3(pose.hand,pose.dir,.085);
 face([add3(add3(g,sw,-.1),[0,1,0],.02),add3(add3(g,sw,.1),[0,1,0],.02),add3(add3(g,sw,.1),[0,1,0],-.02),add3(add3(g,sw,-.1),[0,1,0],-.02)],'d8a23a',1.1,true);
 for(const k of [-1,1])face([add3(g,sw,k*.1),add3(add3(g,sw,k*.14),pose.dir,.04),add3(add3(g,sw,k*.07),pose.dir,.02)],'c9a048',1,true);
 const pommel=add3(pose.hand,pose.dir,-.06);
 face([add3(g,sw,-.022),add3(g,sw,.022),add3(pommel,sw,.022),add3(pommel,sw,-.022)],'3a1418',1,true);
 blob(...pommel,.022,.022,.022,'d8a23a',5,3);
 // Mão e manga seguindo o arco.
 const [hx,hy,hz]=pose.hand;
 blob(hx,hy,hz,.055,.048,.065,'b18769',6,3);
 const elbow=[hx+.32,hy-.36,hz-.28];
 for(const [r,c] of [[.075,'525c70']]){
   const side=norm3([elbow[1]-hy,-(elbow[0]-hx),0]);
   face([add3(pose.hand,side,-r),add3(pose.hand,side,r),add3(elbow,side,r*1.4),add3(elbow,side,-r*1.4)],c,1,true);
 }
 projectLayer(layer);
}
function daggerView(){
 const t=knifeDuration-knifeTime;
 const wind=bump(t,0,.08,.09,.16),cut=bump(t,.09,.17,.24,.42);
 return {pitch:.03*wind-.045*cut,roll:.09*wind-.14*cut,lunge:.26*cut,fov:.1*cut};
}
// ---------- Grade do portão ----------
const gateTime=40;
// Com a grade baixada o castelo some do mapa de zonas: nenhuma cobra nasce, e as de fora não acham caminho (nem são teleportadas pra dentro).
function gateHooks(){
 const orig=window.openZones;if(typeof orig!=='function')return;
 window.openZones=function(){
   if(!gateShut||!castleGate)return orig.apply(this,arguments);
   const was=castleGate.open;castleGate.open=0;
   try{return orig.apply(this,arguments)}finally{castleGate.open=was}
 };
 // As cobras de fora se amontoam na grade em vez de ficar paradas.
 const slide=window.slither;
 if(typeof slide==='function')window.slither=function(enemy,tx,tz,speed,dt){
   if(gateShut>0&&enemy.z<64&&tz>64.4&&!enemy.boss)return slide.call(this,enemy,clamp(enemy.x,-3.4,3.4),62.9,speed,dt);
   return slide.apply(this,arguments);
 };
}
// auto: grade baixada sozinha quando tu entra no castelo (fica baixada até tu chegar perto dela por dentro).
let gateAuto=false,gateHold=false;
const gateLabelFor=()=>gateAuto?'PORTÃO FECHADO · chega perto pra abrir':'PORTÃO FECHADO · '+Math.max(0,Math.ceil(gateShut))+' s';
function shutGate(auto=false){
 gateAuto=auto;gateShut=auto?Infinity:gateTime;gateRound=round;
 // Quem estiver embaixo do arco é empurrado pro lado mais perto; o jogador sempre pra dentro.
 for(const e of mobs){
   if(Math.abs(e.x)<4.6&&Math.abs(e.z-64.4)<1.3)e.z=e.z<64.4?62.9:65.9;
 }
 if(Math.abs(cam.x)<4.6&&Math.abs(cam.z-64.4)<1.1)cam.z=65.9;
 castleGate.bounds.open=false;resetNavigation();
 castleGate.label.text=gateLabelFor();
 sound(80,.9,'sawtooth');sound(160,.5,'square');sound(1200,.15,'square');addPunch(.04,.03,.02);
 tell(auto?'A GRADE DESCEU ATRÁS DE TI · as cobras da vila ficaram lá fora':'PORTÃO FECHADO · as cobras da vila ficaram lá fora · '+gateTime+' s',2.6);
}
function openGate(early){
 gateShut=0;gateAuto=false;
 if(castleGate){castleGate.bounds.open=true;castleGate.label.text='CASTELO DA VIGÍLIA'}
 resetNavigation();
 sound(140,.8,'sawtooth');sound(420,.3,'triangle');
 tell(early?'Tu ergueu a grade do portão':'A GRADE SUBIU · as cobras da vila voltaram',2);
}
function updateGate(dt){
 // Entrou no castelo (com o ritual feito): a grade desce sozinha. Chegou perto dela por dentro: ela sobe.
 // No Co-op fica como antes (só a alavanca), pra não desencontrar a grade entre os dois jogadores.
 const solo=!document.body.classList.contains('coop'); // a classe 'coop' entra no body quando a partida em dupla começa
 if(solo&&castleGate&&castleGate.open>=1){
   const deep=cam.z>68.5&&cam.z<96,atGate=cam.z>64.6&&cam.z<67.4&&Math.abs(cam.x)<4.6;
   if(cam.z<63)gateHold=false;
   if(!gateShut&&deep&&!gateHold)shutGate(true);
   else if(gateShut>0&&gateAuto&&atGate){openGate(true);gateHold=true}
 }
 if(gateShut>0){
   const before=gateShut;if(!gateAuto)gateShut-=dt;
   if(!gateAuto&&Math.ceil(before)!==Math.ceil(gateShut))castleGate.label.text=gateLabelFor();
   if(before>5&&gateShut<=5)tell('A grade vai subir · 5 s',1.4);
   if(gateShut<=0)openGate(false);
 }
 gateDrop=gateShut>0?Math.min(1,gateDrop+dt*3):Math.max(0,gateDrop-dt*.8);
}
function drawGate(){
 if(Math.abs(cam.x)>48||cam.z<30)return;
 // Haste da alavanca: em cima com a grade aberta, embaixo com ela baixada.
 {const a=mix(-.75,.75,easeMotion(gateDrop)),x=-3.8,y=1.3,z=69.6;for(let k=0;k<5;k++){const t=k/5;box(x,y+Math.cos(a)*t*.5,z+Math.sin(a)*t*.5,.08,.1,.08,'c9a048')}blob(x,y+Math.cos(a)*.55,z+Math.sin(a)*.55,.07,.07,.07,'ff3048',5,3)}
 if(gateDrop<=0)return;
 const top=4.3,bottom=top*(1-easeMotion(gateDrop)),z=64.4,h=top-bottom;
 for(let x=-3.75;x<=3.76;x+=.5){
   box(x,bottom,z,.1,h,.1,'2e2c36');
   blob(x,bottom-.06,z,.06,.12,.06,'4a4654',4,2);
 }
 for(const y of [.9,2.1,3.3])if(y>bottom)box(0,y,z,7.9,.1,.12,'3a3744');
}
// Compras do castelo que não são bebidas nem portões. Devolve true se tratou a compra.
function castleBuy(id){
 if(vigilBuy(id))return true;
 if(id===chaliceId){
   if(chaliceRound===round){tell('O cálice está seco até a próxima onda');return true}
   const cost=offers[chaliceId].cost;
   if(points<cost){tell('Faltam '+(cost-points)+' pontos');return true}
   points-=cost;chaliceRound=round;
   // Bênção de Sangue até o fim da onda: abate cura, dano +20% e granadas cheias (não é power-up comum, que já cai das cobras).
   chaliceBlessing=round;grenades=grenadeLimit();hp=Math.min(maxHP,hp+25);
   fx.push({x:cam.x,y:.2,z:cam.z,t:.8,life:.8,r:3,color:'ff3048',ring:true});
   tell('BÊNÇÃO DE SANGUE · abate cura, dano +20% até o fim da onda',2.6);sound(330,.4,'triangle');sound(990,.3,'sine');sound(165,.8,'sawtooth');hud();
   return true;
 }
 if(id===leverId){
   if(gateShut>0){openGate(true);gateHold=true;return true}
   if(!castleGate||castleGate.open<1){tell('O portão ainda está selado pelo ritual');return true}
   // No Co-op a grade segue com tempo (40 s), pra os dois jogadores verem a mesma coisa.
   const inCoop=document.body.classList.contains('coop');
   shutGate(!inCoop);gateHold=false;hud();
   return true;
 }
 return false;
}
function castleOfferStatus(id){
 const vigil=vigilStatus(id);if(vigil)return vigil;
 if(id===chaliceId&&chaliceBlessing===round)return 'Bênção ativa até o fim da onda';
 if(id===chaliceId&&chaliceRound===round)return 'Seco até a próxima onda';
 if(id===leverId){if(gateShut>0)return gateAuto?'Fechado · E abre':'Fechado · '+Math.ceil(gateShut)+' s · E abre';return 'Aberto · E fecha'}
 if(id===daggerId&&perks.has(daggerId))return 'Na tua mão';
 return '';
}
function castleDoorOffer(site){
 const status=site.style==='ritual'&&gateShut>0?(gateAuto?'Grade baixada':'Grade baixada · '+Math.ceil(gateShut)+' s'):site.open>=1?'Aberto':site.opening?'Abrindo…':'';
 if(site.style==='ritual')return {name:'Ritual de Sangue',cost:0,
   desc:'O portão não aceita pontos. Mate '+ritualNeed()+' cobras perto do círculo de sangue e as almas delas rompem o selo.',
   status:status||ritualSouls+'/'+ritualNeed()+' almas'};
 if(site.style==='count')return {name:'Portão do Conde',cost:0,price:'relíquias',
   desc:site.open>=1?(countSlain?'A Sala do Trono está livre. A adaga espera na parede.':'O portão está aberto. O Conde dorme lá dentro.'):'Coloca as quatro relíquias das alas nos pedestais pra abrir a Sala do Trono. O Conde dorme lá dentro.',
   status:status||(relics.size<4?'Relíquias '+relics.size+'/4':najaAlive()?'A Naja Rainha está acordada':trial?'Termina a prova primeiro':'')};
 return {name:'Portão de Ferro · '+site.name,cost:site.cost,
   desc:'Abre a ala do castelo. As vampiras saem dos caixões de lá.',status};
}
function castleDoorPaid(site){
 if(site.style!=='count')return;
 sound(70,1.2,'sawtooth');sound(140,.8,'triangle');sound(1046,.5,'sine');
 for(const key of relicKeys){const [x,z]=relicPedestals[key];fx.push({x,y:1.7,z,t:.8,life:.8,r:1,color:relicInfo[key].color})}
 fx.push({x:site.x,y:1.6,z:site.z,t:.8,life:.8,r:2,color:'ff2a40'});
 tell('AS RELÍQUIAS ACENDERAM · o Conde te espera',2.6);
 site.label.text='SALA DO TRONO';
}
// Caixa surpresa: o ponto do Arsenal só entra no sorteio depois que a ala leste abrir.
function chestSiteOpen(i){const zone=boxSites[i][3];return !zone||openZones().has(zone)}

// ---------- Vampiras ----------
function vampAllowed(){
 const cap=2+Math.floor(round/4)+(bloodMoon?3:0);
 return mobs.filter(e=>e.type===vampId).length<cap&&Math.random()<(bloodMoon?.85:.62);
}
// A lanterna queima: a vampira no centro do facho fica lenta e toma mais dano, mas pode virar névoa.
function vampLit(e){
 if(!flashlight)return false;
 const h=parts(e).h,dx=h[0]-cam.x,dy=h[1]-cam.y,dz=h[2]-cam.z,d=Math.hypot(dx,dy,dz);
 if(d>13||d<.01)return false;
 const fx_=Math.sin(cam.yaw)*Math.cos(cam.pitch),fy=Math.sin(cam.pitch),fz=Math.cos(cam.yaw)*Math.cos(cam.pitch);
 if((dx*fx_+dy*fy+dz*fz)/d<.95)return false;
 return rayBlock([cam.x,cam.y,cam.z],[dx/d,dy/d,dz/d])>=d-.3;
}
function vampThink(e,dt){
 e.mistCool=(e.mistCool??2+Math.random()*2)-dt;
 if(e.mist>0){
   e.mist-=dt;
   slither(e,cam.x,cam.z,10*(e.elite?1.15:1),dt);
   if(e.mist<=0){
     e.mistCool=5+Math.random()*2.5;
     fx.push({x:e.x,y:(e.y??0)+.8,z:e.z,t:.35,life:.35,r:1.1,color:'b07ad0'});
     sound(240,.2,'triangle');
   }
   return true;
 }
 const lit=vampLit(e);
 if(lit){
   e.lit=.3;e.slow=Math.max(e.slow||0,.2);e.litTime=(e.litTime||0)+dt;
   if(Math.random()<dt*9){const [x,y,z]=parts(e).h;fx.push({x:x+Math.random()*.4-.2,y:y+.2,z:z+Math.random()*.4-.2,t:.3,life:.3,r:.16,color:'ffd0a0'})}
   if(!vampHint){vampHint=true;tell('A luz da lanterna queima as vampiras!',2.2)}
 }else{
   e.litTime=0;e.lit=Math.max(0,(e.lit||0)-dt);
   e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.03*dt);
 }
 const dist=Math.hypot(cam.x-e.x,cam.z-e.z);
 if(e.mistCool<=0&&dist>4.5&&dist<18&&(e.litTime>.7||Math.random()<dt*.3)){
   e.mist=.8;e.litTime=0;
   fx.push({x:e.x,y:(e.y??0)+.8,z:e.z,t:.35,life:.35,r:1.2,color:'8a5ab0'});
   sound(520,.25,'sine');sound(180,.3,'triangle');
   return true;
 }
 return false;
}
// Mordida drena: a vampira recupera parte da vida.
function vampDrain(e){
 e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.35);
 const [x,y,z]=parts(e).h;
 fx.push({x,y,z,t:.4,life:.4,r:.5,color:'ff2a40'});
}
function vampExtras(e,p,y,w,s){
 const detail=(a,yy,z,rx,ry,rz,c)=>blob(...p(a+w,yy,z+.38),rx*s,ry*s,rz*s,c,6,3);
 // Presas.
 for(const side of [-1,1])detail(side*.09,y-.2,.62,.025,.1,.025,'fffaf0');
 // Capuz em forma de asa de morcego.
 for(const side of [-1,1]){
   const a=p(side*.18+w,y+.05,.1),b=p(side*.95+w,y+.55,-.2),c=p(side*.8+w,y-.05,-.35),d=p(side*.55+w,y+.15,-.55),f=p(side*.2+w,y-.25,-.3);
   face([a,b,c,d,f],'3d1f4f',1);
   face([a,c,f],'7a1430',.9);
 }
 if(e.elite){for(let i=-2;i<=2;i++)detail(i*.12,y+.5-Math.abs(i)*.04,.3,.04,.1+(i===0?.05:0),.04,'f2c04e')}
}
function drawMist(e){
 const y=(e.y??0)+.7;
 for(let i=0;i<9;i++){
   const a=clock*7+i*TAU/9,r=.45+.25*Math.sin(clock*11+i);
   blob(e.x+Math.cos(a)*r,y+Math.sin(clock*9+i*2)*.3,e.z+Math.sin(a)*r,.26,.22,.26,i%3?'5a3a7a':'a070c8',6,3);
 }
}

// ---------- Desenho dinâmico ----------
function drawCastleDoor(door){
 const along=door.w>door.d,len=along?door.w:door.d,ritual=door.style==='ritual',blood=door.style==='count';
 const H=ritual?4.3:3.8,rise=door.open*(H+.4);
 const at=(t,y,o=0)=>along?[door.x+t,y,door.z+o]:[door.x+o,y,door.z+t];
 const bar=(t,y,w,h,c)=>{const [x,yy,z]=at(t,y);box(x,yy,z,along?w:.14,h,along?.14:w,c)};
 const barColor=blood?'5a0d18':ritual?'2b2a33':'3a3a44';
 const n=Math.max(4,Math.round(len/.48));
 for(let i=0;i<=n;i++){
   const t=-len/2+.12+i*(len-.24)/n;
   bar(t,rise,.12,H,barColor);
   const [x,y,z]=at(t,rise-.18);box(x,y,z,.06,.2,.06,barColor);
 }
 for(const y of [.7,1.9,3.1])bar(0,y+rise,len,.14,ritual?'3a3540':blood?'7a1020':'c9a048');
 if(ritual){
   // Brasão no centro: brilha mais conforme as almas chegam.
   const k=ritualSouls/ritualNeed(),glow=Math.sin(clock*4)*.5+.5;
   const [x,y,z]=at(0,2.3+rise,-.14);
   blob(x,y,z,.62,.62,.12,k>=1?'ff3d5e':'4a2030',10,4);
   blob(x,y,z-.06,.38*(.35+k),.38*(.35+k),.1,glow>.5?'ff2a48':'c0182e',8,3);
   // Círculo de sangue no chão, aceso proporcionalmente ao ritual.
   const [cx,cz]=ritualCenter,segs=30,lit=Math.floor(k*segs);
   // Na campanha o círculo é outro (maior e animado, desenhado pela campanha depois do livro do ritual).
   if(!campaignOwnsRitualCircle())for(let i=0;i<segs;i++){
     const a=i*TAU/segs,b=(i+.8)*TAU/segs,pt=(ang,r)=>[cx+Math.cos(ang)*r,.06,cz+Math.sin(ang)*r];
     face([pt(a,3.4),pt(b,3.4),pt(b,3.05),pt(a,3.05)],i<lit?(Math.sin(clock*6+i*.4)>0?'ff3d5e':'d81c3c'):'3a1820',1.2);
   }
   const star=[0,2,4,1,3,0].map(i=>{const a=-Math.PI/2+i*TAU/5;return [cx+Math.cos(a)*2.9,cz+Math.sin(a)*2.9]});
   if(!campaignOwnsRitualCircle())for(let i=1;i<star.length;i++){
     const [ax,az]=star[i-1],[bx,bz]=star[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),nx=-dz/l*.06,nz=dx/l*.06;
     face([[ax+nx,.065,az+nz],[bx+nx,.065,bz+nz],[bx-nx,.065,bz-nz],[ax-nx,.065,az-nz]],k>=.5?'b0142c':'2e1418',1.2);
   }
 }else if(blood){
   const [x,y,z]=at(0,2.2+rise,-.12);
   blob(x,y,z,.36,.46,.1,'b0142c',8,3);
   // Quatro encaixes no brasão: cada relíquia acende o seu.
   relicKeys.forEach((key,i)=>{const [sx,sy,sz]=at(-.75+i*.5,3.25+rise,-.14);blob(sx,sy,sz,.11,.11,.06,relics.has(key)?relicInfo[key].color:'2a1418',6,3)});
   for(let i=0;i<5;i++){const t=-len/2+.6+i*(len-1.2)/4,drip=(clock*.6+i*.37)%1;const [dx,dy,dz]=at(t,3.1+rise-drip*1.4,-.1);blob(dx,dy,dz,.04,.08,.04,'d01c34',4,2)}
 }else{
   const [x,y,z]=at(0,1.3+rise,-.12);
   face([at(-.5,2.9+rise,-.1),at(.5,2.9+rise,-.1),at(.5,1+rise,-.1),at(0,.7+rise,-.1),at(-.5,1+rise,-.1)],'8c1428',1);
   blob(x,y+.9,z,.18,.18,.06,'c9a048',6,3);
 }
}
function drawCastle(){
 drawVigil();
 for(const s of souls){
   blob(s.x,s.y,s.z,.16,.2,.16,'ff4d6d',6,3);
   for(let i=1;i<4;i++){const k=Math.max(0,easeMotion(Math.max(0,s.t-i*.05)));blob(mix(s.sx,0,k),mix(s.sy,3.4,k)+Math.sin(Math.max(0,s.t-i*.05)*Math.PI)*2.4,mix(s.sz,64.2,k),.1-i*.02,.1-i*.02,.1-i*.02,'c0203c',4,2)}
 }
 drawGate();
 if(chandelier){
   const {x,z}=chandelier,y=chandelier.drop>0?mix(chandelier.y,.15,easeMotion(chandelier.drop/.8)):chandelier.y;
   if(chandelier.drop<=0)box(x,y+.6,z,.05,castleH+4-y,.05,'2b2a33');
   box(x,y,z,3.2,.14,.14,'3a3a44');box(x,y,z,.14,.14,3.2,'3a3a44');
   for(let i=0;i<8;i++){const a=i*TAU/8;box(x+Math.cos(a)*1.5,y+.14,z+Math.sin(a)*1.5,.08,.22,.08,'efe4c8');if(chandelier.drop<=0)blob(x+Math.cos(a)*1.5,y+.44,z+Math.sin(a)*1.5,.05,.1,.05,'ffd27a',4,2)}
   for(let i=0;i<4;i++){const a=i*TAU/4+.4;face([[x,y+1.4,z],[x+Math.cos(a)*1.5,y+.1,z+Math.sin(a)*1.5],[x+Math.cos(a+.08)*1.5,y+.1,z+Math.sin(a+.08)*1.5]],'4a4a54',1)}
 }
 for(const s of sigils){
   if(s.hit)continue;
   const pulse=Math.sin(clock*3+s.x)>.82;
   const dx=Math.abs(s.x)>40?-Math.sign(s.x)*.1:0,dz=Math.abs(s.x)>40?0:.1;
   blob(s.x+dx,s.y,s.z+dz,.05,.05,.05,pulse?'ff3048':'5a1020',4,2);
 }
}
function castleLights(active){
 vigilLights(active);
 for(const s of souls)active.push({x:s.x,y:s.y,z:s.z,r2:4,inv:1/4,r:1,g:.2,b:.3});
 if(castleGate&&castleGate.open<1&&Math.hypot(cam.x,cam.z-60)<26){
   const k=.2+ritualSouls/ritualNeed()*.8*(.8+.2*Math.sin(clock*4));
   active.push({x:0,y:.6,z:ritualCenter[1],r2:20,inv:1/20,r:1*k,g:.12*k,b:.2*k});
 }
 if(chandelier&&chandelier.drop<=0&&Math.hypot(cam.x,cam.z-80.5)<22)active.push({x:0,y:4.6,z:80.5,r2:64,inv:1/64,r:1,g:.7,b:.38});
 if(crestFlash>0)active.push({x:cam.x,y:cam.y,z:cam.z,r2:30,inv:1/30,r:crestFlash,g:.1*crestFlash,b:.2*crestFlash});
}
// Tiros nos morcegos de pedra (segredo). Chamado no começo de fire().
function shootSigils(origin){
 if(cam.z<castleEdge-8&&!bats.length)return;
 const d=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
 const wallAt=rayBlock(origin,d);
 if(shootVigil(origin,d,wallAt))return;
 if(sigilsDone||!inCastle(cam.x,cam.z))return;
 for(const s of sigils){
   if(s.hit)continue;
   const t=ellipsoid(origin,d,[s.x,s.y+.02,s.z],[.5,.3,.5]);
   if(t>60||t>wallAt+.4)continue;
   s.hit=true;crestFlash=.6;
   fx.push({x:s.x,y:s.y,z:s.z,t:.4,life:.4,r:.5,color:'ff3048'});
   sound(1200,.18,'square');sound(300,.4,'triangle');
   const left=sigils.filter(x=>!x.hit).length;
   if(left)tell('Um morcego de pedra se desfez · faltam '+left,1.8);
   else awakenCount();
   return;
 }
}
// Recompensa do segredo: o Conde abençoa a arma na mão (Pack-a-Punch grátis), solta Munição Máxima
// e uma horda de vampiras com uma Condessa sai da cripta.
function awakenCount(){
 sigilsDone=true;
 tell('O CONDE DESPERTOU · tua arma foi abençoada',3.4);
 sound(70,1.4,'sawtooth');sound(140,1,'triangle');sound(1760,.5,'sine');
 if(!packed){packed=true;ammo=magazineCapacity();reserve=weapon===crossbowId?12:ammo*3;stopReloadSound();reloading=reloadTotal=0}
 drops.push({x:cam.x+Math.sin(cam.yaw)*2,z:cam.z+Math.cos(cam.yaw)*2,time:26,kind:'ammo'});
 spawnLeft+=6;
 for(let i=0;i<3;i++)forceVampire(i===0);
 hud();
}
function forceVampire(elite){
 const reach=openZones();
 const options=spawnPoints.filter(p=>p.coffin&&reach.has(p.zone)&&Math.hypot(p.x-cam.x,p.z-cam.z)>8);
 if(!options.length)return;
 const p=options[Math.floor(Math.random()*options.length)];
 const health=Math.round(snakeHealth(vampId,round)*(elite?3:1)*2)/2;
 mobs.push({x:p.x,z:p.z,type:vampId,hp:health,maxHp:health,phase:Math.random()*6,spit:2,spawnAt:clock,elite});
}
