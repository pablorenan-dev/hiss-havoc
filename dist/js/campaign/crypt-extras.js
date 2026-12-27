'use strict';
// Campanha (1.27): coisas novas da masmorra, todas em volta da luta contra o guardião.
//  · Barris explosivos na Sala dos Totens: um tiro e eles explodem; machucam o guardião mesmo com os totens
//    acesos, fazem ele recuar e quebram o totem que estiver perto. Voltam depois de um tempo.
//  · Duas garrafas de sangue escondidas antes da luta (nicho secreto numa cela e ossuário; a da capela saiu na 1.35).
//    Cada uma vale uma volta quando a vida acaba. A luva pega e guarda a garrafa; elas ficam no painel.
//  · Nicho secreto: numa das celas abertas, uma pedra solta no fundo. Empurrada, a parede desce e mostra o nicho.
//  · Coração do Guardião: o que ele larga ao morrer. Um cristal que segura uma pancada a cada 12 s.
//  · Alavancas novas, com animação de puxar, e as portas das celas abrindo de verdade.
// Este arquivo carrega antes do núcleo: aqui só tem declarações; quem liga é o crypt.js e o campaign.js.

// ---- Barris ----
let cryptBarrels=[];
function cryptBuildBarrels(tot){
 cryptBarrels=[];
 for(const a of [.8,2.4,3.25,4.45,5.25]){
   const x=tot.x+Math.sin(a)*(tot.r-2.3),z=tot.z+Math.cos(a)*(tot.r-2.3);
   const hb=hitbox(x,z,.7,.7,1);cryptBlockers.push(hb);
   cryptBarrels.push({x,z,hb,alive:true,back:0});
 }
}
function campResetBarrels(){for(const b of cryptBarrels){b.alive=true;b.hb.open=false;b.back=0}}
function campShootBarrels(){
 if(!camp.inCrypt||!cryptBarrels.length)return false;
 const o=[cam.x,cam.y,cam.z],dir=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
 const wall=rayBlock(o,dir);
 let best=null,bd=1e9;
 for(const b of cryptBarrels){if(!b.alive)continue;const d=ellipsoid(o,dir,[b.x,.5,b.z],[.42,.55,.42]);if(d<wall&&d<40&&d<bd){bd=d;best=b}}
 if(best){campBarrelBoom(best);return true}
 return false;
}
function campBarrelBoom(b){
 if(!b.alive)return;
 b.alive=false;b.hb.open=true;b.back=clock+32;
 const y=.6;
 fx.push({x:b.x,y:y+.4,z:b.z,t:.7,life:.7,r:3.4,color:'ff9a3a',plasma:true},{x:b.x,y:y+1.2,z:b.z,t:.9,life:.9,r:2.4,color:'ffd07a',plasma:true},
   {x:b.x,y:.1,z:b.z,t:.8,life:.8,r:5,color:'ff6a2a',ring:true});
 for(let k=0;k<8;k++)fx.push({x:b.x+Math.sin(k*.8)*1.2,y:.4+k*.3,z:b.z+Math.cos(k*.8)*1.2,t:1.1,life:1.1,r:1.2,color:'5a5450'});
 sfxCampAt('rocketBoom',b.x,b.z);sound(55,.9,'sawtooth');
 const dp=Math.hypot(cam.x-b.x,cam.z-b.z);
 addPunch(.12*Math.max(.25,1-dp/14),.08,.05);
 campMakeNoise(b.x,b.z,30);
 if(dp<4.5)wound('',Math.round(30*(1-dp/5)));
 // O guardião: dano direto (a couraça dos totens não segura fogo), recua e perde a língua no meio.
 const g=mobs.find(m=>m.campKind==='guardian');
 if(g){const d=Math.hypot(g.x-b.x,g.z-b.z);if(d<5.2){
   const k=1-d/6;g.hp-=g.maxHp*.085*k;g.hurt=.2;g.tongue=null;g.tongueCd=Math.max(g.tongueCd||0,2.5);
   if(g.act==='move'||g.act==='recover'){g.act='roar';g.actT=1.1}
   fx.push({x:g.x,y:1.6,z:g.z,t:.4,life:.4,r:1.6,color:'ffb07a'});
   if(g.hp<=0){g.hp=1;damage(g,99,true)}
 }}
 for(const t of camp.totems||[])if(t.lit&&Math.hypot(t.x-b.x,t.z-b.z)<4.2)campBreakTotem(t);
 for(const m of [...mobs])if(m.hooded&&Math.hypot(m.x-b.x,m.z-b.z)<4)damage(m,99999,true);
 for(const o of cryptBarrels)if(o.alive&&Math.hypot(o.x-b.x,o.z-b.z)<3.2)setTimeout(()=>campBarrelBoom(o),160);
}
function campBarrelsTick(){
 if(!camp.inCrypt)return;
 const fight=mobs.some(m=>m.campKind==='guardian');
 for(const b of cryptBarrels)if(!b.alive&&fight&&clock>b.back&&Math.hypot(cam.x-b.x,cam.z-b.z)>3){
   b.alive=true;b.hb.open=false;fx.push({x:b.x,y:.3,z:b.z,t:.6,life:.6,r:1.4,color:'8a8478'});sound(140,.25,'triangle');
 }
}
function campDrawBarrels(){
 for(const b of cryptBarrels){
   if(!b.alive)continue;
   const {x,z}=b;
   box(x,0,z,.7,.95,.7,'7a2216');box(x,.02,z,.74,.08,.74,'3a3632');box(x,.44,z,.74,.08,.74,'3a3632');box(x,.86,z,.74,.08,.74,'3a3632');
   box(x,.95,z,.6,.05,.6,'5a1a12');box(x+.12,.99,z+.1,.12,.04,.12,'2a2622');
   // a marca de perigo: losango amarelo nos quatro lados
   for(const [dx,dz] of [[0,.36],[0,-.36],[.36,0],[-.36,0]])box(x+dx,.48,z+dz,dx?.01:.26,.26,dz?.01:.26,'e8b830');
   if(Math.sin(clock*2+x)>.96)blob(x,1.02,z,.06,.03,.06,'ffcf7a',4,2);
 }
}

// ---- Garrafas de sangue ----
// A cela aberta da direita (a terceira) tem o nicho secreto atrás do fundo.
const cryptNicheCell={side:1,i:2};
function cryptNicheZ(){const c=cryptCells.find(c=>c.side===cryptNicheCell.side&&c.i===cryptNicheCell.i);return (c.z0+c.z1)/2}
const cryptBottleSpots=[
 {id:'nicho',x:9.85,y:.82,z:0,where:'nicho'},
 {id:'osso',x:-19.0,y:.6,z:-151.8}
 // (1.35) a da capela saiu: eram 3 garrafas, agora são 2
];
function campBottlesHave(){return (camp.bottleIds||=new Set()).size}
function campBottlesLeft(){return campBottlesHave()-(camp.bottlesUsed||0)}
function cryptBottleAt(s){return s.where==='nicho'?{x:s.x,y:s.y,z:cryptNicheZ()}:s}
function campBottleInteractables(list){
 const have=camp.bottleIds||=new Set();
 for(const s of cryptBottleSpots){
   if(have.has(s.id))continue;
   if(s.where==='nicho'&&!camp.nicheOpen)continue;
   const p=cryptBottleAt(s);
   list.push({x:p.x,z:p.z,r:1.5,name:'Garrafa de sangue',desc:'Uma garrafinha de vidro grosso, quente na mão.',status:'',act:()=>campTakeBottle(s)});
 }
 if(!camp.nicheOpen){const z=cryptNicheZ();list.push({x:8.0,z,r:1.3,name:'Pedra solta',desc:'Uma pedra do fundo da cela mexe quando tu encosta.',status:'',act:campOpenNiche})}
}
function campTakeBottle(s){
 const have=camp.bottleIds||=new Set();if(have.has(s.id))return;
 have.add(s.id);
 camp.grab={at:clock,bottle:true};
 if(sfxNamed('clink',.5,1.1))setTimeout(()=>{if(camp.on)sfxNamed('clink',.3,.8)},800);
 else{sound(1180,.06,'triangle');sound(780,.12,'sine');setTimeout(()=>{if(camp.on)sound(240,.1,'triangle')},800)}
 campHud();
}
// A volta: quando a vida acaba, a luva tira uma garrafa da cintura e bebe.
function campBottleRevive(){
 if(!camp.on||campBottlesLeft()<=0)return false;
 camp.bottlesUsed=(camp.bottlesUsed||0)+1;
 hp=Math.ceil(maxHP*.7);inv=3;damageFlash=0;
 camp.grab={at:clock,bottle:true,drink:true};
 if(typeof playRevive==='function')playRevive();
 if(sfxNamed('pop',.55,.95))sfxGulps(.42,3,.22);else{sound(420,.2,'sine');sound(260,.3,'triangle')}
 campHud();
 return true;
}
// Mão pegando a garrafa e guardando (ou tirando e bebendo, quando drink).
function campDrawBottleGrab(){
 const drink=camp.grab.drink,len=drink?1.3:1.15,u=(clock-camp.grab.at)/len;
 if(u>=1){camp.grab=null;return false}
 let x,y,z,tilt=0;
 if(!drink){
   const reach=easeMotion(clamp(u/.3,0,1)),lift=easeMotion(clamp((u-.3)/.3,0,1)),away=easeMotion(clamp((u-.72)/.28,0,1));
   x=mix(mix(.46,.1,reach),.05,lift)+away*.3;y=mix(mix(-.8,-.5,reach),-.2,lift)-away*.75;z=mix(mix(.5,.72,reach),.5,lift)-away*.15;tilt=lift*.4;
 }else{
   const up=easeMotion(clamp(u/.3,0,1)),sip=clamp((u-.3)/.45,0,1),down=easeMotion(clamp((u-.78)/.22,0,1));
   x=mix(.4,.04,up);y=mix(-.75,-.12,up)-down*.8;z=mix(.45,.36,up);tilt=up*.9+sip*.7;
 }
 drawHand([x,y,z],[x+.22,y-.36,z-.3]);
 if(drink||u>.24){
   const bx=x-.01,by=y+.1,bz=z+.05,c=Math.cos(tilt),s=Math.sin(tilt);
   blob(bx,by,bz,.045,.065,.045,'8a1020',8,4);                       // corpo
   blob(bx+.015,by+.02,bz-.02,.012,.03,.012,'e06070',4,2);           // brilho no vidro
   box(bx,by+.06*c,bz+.06*s,.022,.05,.022,'6a1018');                // gargalo
   box(bx,by+.09*c,bz+.09*s,.026,.02,.026,'b08a5a');                // rolha
 }
 return true;
}
function campDrawBottles(){
 const have=camp.bottleIds||=new Set();
 for(const s of cryptBottleSpots){
   if(have.has(s.id))continue;
   const {x,y,z}=cryptBottleAt(s);
   if(s.where==='nicho'&&!camp.nicheOpen&&clock-(camp.nicheAt||-9)<0)continue;
   blob(x,y+.16,z,.1,.15,.1,'7a0c18',8,4);blob(x+.03,y+.2,z-.04,.025,.06,.025,'e06070',4,2);
   box(x,y+.3,z,.05,.1,.05,'5a0c14');box(x,y+.37,z,.06,.04,.06,'b08a5a');
   if(Math.sin(clock*3+x)>.6)blob(x,y+.22,z,.13,.17,.13,'c02030',6,3);
 }
}

// ---- Nicho secreto ----
let cryptNichePlug=[];
function campOpenNiche(){
 if(camp.nicheOpen)return;
 camp.nicheOpen=true;camp.nicheAt=clock;
 sound(70,1.4,'sawtooth');sound(110,.9,'square');addPunch(.05,.03,.02);
 for(let k=0;k<6;k++)fx.push({x:8.9,y:.3+k*.35,z:cryptNicheZ()+Math.sin(k*2)*.5,t:.9,life:.9,r:.8,color:'7a7468'});
 campMakeNoise(8,cryptNicheZ(),14);
 resetDungeonPaths();
}
function campDrawNiche(){
 const z=cryptNicheZ();
 // a pedra solta, um pouco pra fora e mais clara
 if(!camp.nicheOpen)box(8.72,1.05,z,.16,.3,.42,Math.sin(clock*1.3)>.94?'7a7466':'686256');
 const t=camp.nicheOpen?clock-camp.nicheAt:-1;
 if(t<0){for(const q of cryptNichePlug)face(q.v,q.col,q.k);return}
 if(t<1.6){const dy=-easeMotion(clamp(t/1.5,0,1))*3.4,sh=Math.sin(clock*60)*.01;for(const q of cryptNichePlug)face(q.v.map(([x,y,zz])=>[x+sh,y+dy,zz]),q.col,q.k)}
 // dentro: prateleira de pedra, ossos e a garrafa
 box(9.85,0,z,.8,.8,1,'4a4640');box(9.85,.8,z,.9,.06,1.1,'5a5650');
 for(let k=0;k<4;k++)blob(9.5+Math.sin(k*2)*.25,.05,z-.4+k*.25,.16,.05,.06,'cfc4a8',5,3);
 blob(9.4,.12,z+.42,.12,.1,.1,'d8ccb0',6,3);
}

// ---- Coração do Guardião ----
function campDropHeart(x,z){camp.heartDrop={x:clamp(x,-10,10),z:clamp(z,-187,-168)}}
function campHeartTick(){
 const d=camp.heartDrop;if(!d)return;
 if(Math.hypot(cam.x-d.x,cam.z-d.z)<1.6){
   camp.heartDrop=null;camp.heart=true;camp.heartReady=clock;hp=maxHP;
   camp.grab={at:clock,heart:true};
   sound(660,.3,'triangle');sound(990,.4,'triangle');sound(1320,.6,'sine');
   tell('CORAÇÃO DO GUARDIÃO',2.6);
   campSay('Um cristal do tamanho de um punho, batendo devagar.',6);
   campHud();
 }
}
// O cristal segura uma pancada inteira e depois leva 12 s pra acender de novo.
function campHeartBlock(amount){
 if(!camp.on||!camp.heart||amount<8||clock<(camp.heartReady||0))return false;
 camp.heartReady=clock+12;inv=Math.max(inv,.6);
 fx.push({x:cam.x,y:1.2,z:cam.z,t:.45,life:.45,r:1.4,color:'b89aff',ring:true},{x:cam.x,y:1.2,z:cam.z,t:.25,life:.25,r:.9,color:'e0d0ff',plasma:true});
 sound(1600,.08,'triangle');sound(800,.2,'sine');addPunch(.02,.02,0);
 campHud();
 return true;
}
function campDrawHeartDrop(){
 const d=camp.heartDrop;if(!d)return;
 const y=1.15+.15*Math.sin(clock*2.4),beat=1+.12*Math.max(0,Math.sin(clock*7));
 blob(d.x,y,d.z,.2*beat,.26*beat,.2*beat,'9a7aff',6,3);blob(d.x,y+.05,d.z,.12,.16,.12,'e0d0ff',5,2);
 for(let k=0;k<6;k++)face([[d.x-.05,.2+k*.6,d.z],[d.x+.05,.2+k*.6,d.z],[d.x+.05,.7+k*.6,d.z],[d.x-.05,.7+k*.6,d.z]],'b89aff',.8-k*.12);
}
// (1.29) Pegando o pêndulo: a mão desce na fresta, puxa a haste, o pêndulo balança na frente do olho e vai pro bolso.
function campDrawPendulumGrab(){
 const u=(clock-camp.grab.at)/1.9;
 if(u>=1){camp.grab=null;return false}
 const reach=easeMotion(clamp((u-.12)/.22,0,1)),lift=easeMotion(clamp((u-.36)/.22,0,1)),away=easeMotion(clamp((u-.84)/.16,0,1));
 const x=mix(mix(.46,.1,reach),.16,lift)+away*.25,y=mix(mix(-.8,-.62,reach),.13,lift)-away*1.1,z=mix(mix(.5,.78,reach),.62,lift)-away*.1;
 drawHand([x,y,z],[x+.22,y-.36,z-.3]);
 if(u>.3){
   // balança mais forte logo que sai e vai parando
   const t=Math.max(0,u-.5),sw=Math.sin(t*14)*.55*Math.exp(-t*3.2)*(1-away),len=.27;
   const bx=x+Math.sin(sw)*len,by=y-Math.cos(sw)*len;
   for(let k=0;k<7;k++){const v=k/7,w=(k+1)/7;face([[mix(x,bx,v)-.008,mix(y,by,v),z],[mix(x,bx,v)+.008,mix(y,by,v),z],[mix(x,bx,w)+.008,mix(y,by,w),z],[mix(x,bx,w)-.008,mix(y,by,w),z]],'c9a048',1.1)}
   blob(bx,by,z,.075,.075,.02,'d8b858',10,3);blob(bx-.015,by+.015,z-.012,.03,.03,.01,'fff0b0',6,2);
 }
 return true;
}
function campDrawHeartGrab(){
 const u=(clock-camp.grab.at)/1.3;
 if(u>=1){camp.grab=null;return false}
 const reach=easeMotion(clamp(u/.3,0,1)),lift=easeMotion(clamp((u-.3)/.35,0,1)),away=easeMotion(clamp((u-.8)/.2,0,1));
 const x=mix(mix(.46,.08,reach),0,lift),y=mix(mix(-.8,-.5,reach),-.12,lift)-away*.8,z=mix(mix(.5,.72,reach),.48,lift);
 drawHand([x,y,z],[x+.22,y-.36,z-.3]);
 if(u>.24){const beat=1+.15*Math.max(0,Math.sin(clock*9));blob(x-.01,y+.11,z+.05,.05*beat,.065*beat,.05*beat,'9a7aff',6,3);blob(x-.02,y+.13,z+.03,.02,.03,.02,'e8deff',4,2)}
 return true;
}
// (1.33) Cálice na mão: ao pegar, a mão vai até ele, levanta na frente da vista e guarda;
// ao colocar no altar, ele vem na mão, desce pra frente e a mão solta.
function campDrawChaliceGrab(){
 const g=camp.grab,len=g.put?1.25:1.45,u=g.hold??(clock-g.at)/len;   // hold: quadro fixo (revisão de cena)
 if(u>=1){camp.grab=null;return false}
 let x,y,z,show;
 if(!g.put){
   const reach=easeMotion(clamp(u/.3,0,1)),lift=easeMotion(clamp((u-.3)/.3,0,1)),away=easeMotion(clamp((u-.82)/.18,0,1));
   x=mix(mix(.46,.08,reach),.03,lift);y=mix(mix(-.8,-.52,reach),-.24,lift)-away*.9;z=mix(mix(.5,.74,reach),.56,lift);
   show=u>.27;
 }else{
   const come=easeMotion(clamp(u/.25,0,1)),place=easeMotion(clamp((u-.3)/.3,0,1)),release=easeMotion(clamp((u-.62)/.2,0,1)),away=easeMotion(clamp((u-.82)/.18,0,1));
   x=mix(.42,.05,come);y=mix(-.9,-.3,come)-place*.24-away*.6;z=mix(.45,.58,come)+place*.24-release*.12;
   show=u<.66;
 }
 if(show){
   const first=layer.length,cx=x-.03,cy=y-.06,cz=z+.04;
   scDrawChalice(cx,cy,cz,g.chalice,false,false);
   for(let i=first;i<layer.length;i++)layer[i].v=layer[i].v.map(([a,b,c])=>[cx+(a-cx)*.62,cy+(b-cy)*.62,cz+(c-cz)*.62]);
 }
 drawHand([x,y,z],[x+.22,y-.36,z-.3]);
 return true;
}

// ---- Alavancas e portas das celas ----
// Alavanca de parede: placa de ferro com rebites, caixa da engrenagem, braço com cabo de madeira e uma corrente
// que sobe pela parede. Puxar leva 0,7 s; no fim a corrente corre pra cima.
function cryptLeverPose(l){
 const pulledAt=camp.leverAt?.[l.id];
 if(pulledAt===undefined)return 0;
 return easeMotion(clamp((clock-pulledAt)/.7,0,1));
}
function campDrawLever(l){
 const n=l.x<0?1:-1,wx=l.x-n*.32,P=(a,y,b)=>[wx+n*a,y,l.z+b];
 // placa e rebites
 box(wx,.6,l.z,.08,1.4,1.0,'3a3a40');
 for(const [y,b] of [[.7,-.4],[.7,.4],[1.9,-.4],[1.9,.4]]){const [x,,z]=P(.05,0,b);box(x,y,z,.04,.06,.06,'6a6a72')}
 // caixa da engrenagem
 {const [x,,z]=P(.14,0,0);box(x,1.05,z,.2,.36,.36,'4a4650');blob(x+n*.1,1.23,z,.09,.09,.09,'5a5660',6,3)}
 // braço: gira de cima (encostado na parede) pra baixo (na direção de quem puxa)
 const pose=cryptLeverPose(l),phi=mix(-.35,2.25,pose),L=.85,[px,,pz]=P(.24,0,0),py=1.23;
 for(let k=0;k<=6;k++){const t=k/6,x=px+n*Math.sin(phi)*L*t,y=py+Math.cos(phi)*L*t;box(x,y-.04,pz,.07,.08,.07,'5e5a62')}
 {const x=px+n*Math.sin(phi)*(L+.12),y=py+Math.cos(phi)*(L+.12);box(x,y-.07,pz,.11,.14,.11,'6a4a2c');box(x,y-.03,pz,.12,.03,.12,'4a321e')}
 // a corrente subindo pela parede até o teto; corre pra cima depois do puxão
 const run=pose>=1?(clock-(camp.leverAt[l.id]+.7)):0,shift=pose>=1&&run<1.4?run*1.6:0;
 for(let k=0;k<12;k++){const y=1.5+((k*.28+shift)%3.3),[x,,z]=P(.08,0,-.32);box(x,y,z,k%2?.05:.03,.12,k%2?.03:.05,k%2?'5e5a54':'77736b')}
 // lâmpada vermelha de "travado" no alto da placa: apaga quando puxa
 {const [x,,z]=P(.06,0,.36);blob(x,2.05,z,.05,.05,.05,pose>=1?'3a2a2a':(Math.sin(clock*3)>0?'c03030':'8a2020'),4,2)}
}
// Porta de cada cela: uma folha de grade com dobradiça, que gira pra dentro quando a primeira alavanca solta as celas.
function cryptCellGap(c){const d=c.z1-c.z0,step=(d-.5)/9;return {za:c.z0+.25+3*step,zb:c.z0+.25+6*step}}
function campDrawCellDoors(){
 for(const c of cryptCells){
   const x=c.side<0?-2.6:2.6,{za,zb}=cryptGap(c),L=zb-za;
   // aberta desde o começo: largada pra dentro, torta, com o cadeado quebrado no chão
   const opened=c.open?1:camp.cellsAt?easeMotion(clamp((clock-camp.cellsAt-(c.i*.15+(c.side>0?.08:0)))/.9,0,1)):0;
   const a=opened*(c.open?1.45:1.5),dirx=c.side*Math.sin(a),dirz=Math.cos(a);
   for(let k=0;k<=3;k++){const t=k/3,bx=x+dirx*L*t,bz=za+dirz*L*t;box(bx,0,bz,.07,3.05,.07,'4e4a54')}
   for(const y of [.25,1.3,2.9])for(let k=0;k<6;k++){const t=(k+.5)/6,bx=x+dirx*L*t,bz=za+dirz*L*t;box(bx,y,bz,.05,.07,.05,'3e3a44')}
   if(opened<.05){const bx=x+dirx*L*.85-c.side*.07,bz=za+dirz*L*.85;box(bx,1.05,bz,.1,.22,.18,'8a6a34');box(bx,1.2,bz,.06,.1,.12,'9a9a9e')}
   else if(c.open){box(x+c.side*.6,0,za+.4,.18,.08,.14,'6a5228');box(x+c.side*.5,.03,za+.6,.12,.04,.04,'9a9a9e')}
 }
}
function cryptGap(c){return cryptCellGap(c)}
