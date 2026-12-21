'use strict';
// Campanha solo (teste): cutscenes, telas de capítulo, gravações espalhadas pelo mapa, enfeites da vila
// (pichações, peles de cobra, velas, barricadas) e o marcador do objetivo no alto da tela.
// As cutscenes usam o próprio motor: a partida congela, a câmera anda entre pontos, aparecem
// as faixas pretas e a fala embaixo. E, Enter, Espaço ou clique pulam.

// ---- Cutscenes ----
let campCut=null;
const campEase=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;
// Uma tomada: from/to = [x,y,z,yaw,pitch]; card = tela de capítulo por cima; line = fala.
function campPlay(shots,onEnd){
 if(!camp.on)return;
 if(campCut)campCutEnd(true);
 campCut={shots,i:-1,t:0,onEnd,saved:{x:cam.x,y:cam.y,z:cam.z,yaw:cam.yaw,pitch:cam.pitch},roll:cameraRoll};
 held=touchFire=false;keys={};aimed=false;
 document.body.classList.add('cutscene');
 campNextShot();
}
function campNextShot(){
 const c=campCut;c.i++;c.t=0;
 const s=c.shots[c.i];
 if(!s){campCutEnd(false);return}
 const line=$('campCutLine'),card=$('campCard');
 line.textContent=s.line||'';line.classList.toggle('on',!!s.line);
 if(s.card){card.querySelector('small').textContent=s.card.kicker;card.querySelector('b').textContent=s.card.title;card.querySelector('p').textContent=s.card.sub||'';card.classList.remove('on');void card.offsetWidth;card.classList.add('on')}
 else card.classList.remove('on');
 s.sfx?.();
}
function campCutTick(dt){
 const c=campCut,s=c.shots[c.i];
 c.t+=dt;
 const u=campEase(clamp(c.t/s.dur,0,1)),a=s.from,b=s.to||s.from;
 cam.x=mix(a[0],b[0],u);cam.y=mix(a[1],b[1],u);cam.z=mix(a[2],b[2],u);
 let dy=b[3]-a[3];dy=Math.atan2(Math.sin(dy),Math.cos(dy));
 cam.yaw=a[3]+dy*u;cam.pitch=mix(a[4],b[4],u);cameraRoll=0;
 if(c.t>=s.dur)campNextShot();
}
function campCutEnd(skipped){
 const c=campCut;if(!c)return;
 campCut=null;
 Object.assign(cam,c.saved);cameraRoll=c.roll;
 document.body.classList.remove('cutscene');
 $('campCutLine').classList.remove('on');$('campCard').classList.remove('on');
 keys={};held=false;
 c.onEnd?.(skipped);
}
// Pontos de vista prontos.
const campLook=(x,y,z,tx,ty,tz)=>[x,y,z,Math.atan2(tx-x,tz-z),Math.atan2(ty-y,Math.hypot(tx-x,tz-z))];
const chapterCards={
 1:{kicker:'CAPÍTULO I',title:'A VOZ NA PRAÇA',sub:'Três semanas depois da evacuação, o rádio da praça ainda chama.'},
 2:{kicker:'CAPÍTULO II',title:'A RAINHA DEBAIXO DO CHÃO',sub:'O chão da vila está tremendo de baixo pra cima.'},
 3:{kicker:'CAPÍTULO III',title:'DOIS SINAIS',sub:'O rádio pegou duas coisas ao mesmo tempo. Nenhuma é gente.'},
 4:{kicker:'CAPÍTULO IV',title:'AS ESQUECIDAS',sub:'Debaixo da praça tem uma masmorra que a vila preferiu esquecer.'},
 5:{kicker:'EPÍLOGO',title:'A VILA AINDA ESCUTA',sub:'A peça está na tua arma. Agora é sobreviver o quanto der.'}
};
function campChapter(n){camp.chapter=n;$('campChapter').textContent=chapterCards[n].kicker+' · '+chapterCards[n].title}
function campPlayOpening(){
 campChapter(1);
 campPlay([
   {from:campLook(-30,26,-60,0,0,-15),to:campLook(-12,14,-36,0,0,-15),dur:4,card:chapterCards[1],sfx:()=>{sound(55,2,'sawtooth');campStatic(1.6,.04)}},
   {from:campLook(-12,14,-36,0,0,-15),to:campLook(4,3.2,-16,campRadioPos[0],1.4,campRadioPos[1]),dur:3.6,line:'Vila Víbora. A evacuação acabou faz três semanas. Ninguém devia estar aqui.'},
   {from:campLook(6.5,2.2,-12.6,campRadioPos[0],1.4,campRadioPos[1]),to:campLook(8,1.8,-11.2,campRadioPos[0],1.4,campRadioPos[1]),dur:3.4,line:'Mas o rádio da praça continua ligado. E alguém continua pedindo socorro.',sfx:()=>campVoice(0,.05)},
   {from:campLook(3,2.4,-13,8.6,3.6,-11.6),to:campLook(1,2,-15,0,1.6,-6),dur:3.2,line:'As cobras estão maiores. E estão aprendendo.'}
 ],()=>tell('ONDA 01',2));
}
function campPlayNajaChapter(){
 campChapter(2);
 campPlay([
   {from:campLook(0,9,-30,0,0,-12),to:campLook(0,6,-24,0,0,-10),dur:3.6,card:chapterCards[2],sfx:()=>{sound(48,2.4,'sawtooth');addPunch(.06,.04,.03)}},
   {from:campLook(-6,2.2,-20,0,0,-12),to:campLook(6,2.2,-20,0,0,-12),dur:2.6,line:'O chão da praça treme. Alguma coisa grande está subindo.'}
 ]);
}
function campPlayNajaRise(e){
 const h=floorHeight(e.x,e.z);
 campPlay([{from:campLook(e.x+Math.sin(e.heading)*12,3,e.z+Math.cos(e.heading)*12,e.x,h+2.5,e.z),to:campLook(e.x+Math.sin(e.heading)*9,2.4,e.z+Math.cos(e.heading)*9,e.x,h+3.4,e.z),dur:2.8,line:'A NAJA RAINHA.',sfx:bossRoar}]);
}
function campPlaySignalsChapter(){
 campChapter(3);
 campPlay([
   {from:campLook(0,12,-30,0,2,0),to:campLook(0,10,-22,0,2,0),dur:3.4,card:chapterCards[3],sfx:()=>campStatic(2.4,.05)},
   {from:campLook(-8,4,-12,campBeacons[0].x,3,campBeacons[0].z),to:campLook(-11,3.6,-9,campBeacons[0].x,3,campBeacons[0].z),dur:3.2,line:'Rua oeste: a mesma voz, repetindo o mesmo pedido de socorro, sem parar pra respirar.',sfx:()=>campVoice(-.6,.05,true)},
   {from:campLook(8,4,-12,campBeacons[1].x,3,campBeacons[1].z),to:campLook(11,3.6,-9,campBeacons[1].x,3,campBeacons[1].z),dur:3.2,line:'Rua leste: batidas no chão. Uma coisa grande pulando no escuro.',sfx:()=>{for(let i=0;i<4;i++)campNoise(.09,.09,.6,180,1,i*.5)}},
   {from:campLook(0,2.6,-15,0,1.8,-5),dur:2.2,line:'Escolhe qual sinal seguir primeiro. As ondas esperam.'}
 ]);
}
function campPlayEncounterIntro(id){
 if(id==='voz')campPlay([
   {from:campLook(-17.6,3,-6,-18,1.3,8),to:campLook(-17.4,2.4,-2,-18,1.3,10),dur:3,line:'Três rádios na rua. A mesma voz nos três. Um deles respira.'}
 ]);
 else campPlay([
   {from:campLook(17.6,2,-4,17.6,2,15),to:campLook(17.6,4.5,0,17.6,3,15),dur:3,line:'O ninho. A Mãe-Saltante sente o chão tremer quando tu anda.'}
 ]);
}
function campPlayCryptChapter(){
 campChapter(4);
 campPlay([
   {from:campLook(-1,4,-20,campHatch[0],0,campHatch[1]),to:campLook(-3,2.4,-17,campHatch[0],0,campHatch[1]),dur:3.6,card:chapterCards[4],sfx:()=>{sound(80,1.6,'sawtooth');campNoise(1.5,.05,0,300,.6)}},
   {from:campLook(-4.4,1.8,-15.6,campHatch[0],0,campHatch[1]),dur:2.6,line:'Os três fragmentos destrancaram o alçapão perto da fonte. Tem uma escada descendo.'}
 ]);
}
function campPlayDungeonIntro(){
 campPlay([
   {from:[0,3.8,-126.6,Math.PI,-.25],to:[0,1.9,-130.5,Math.PI,-.05],dur:3.2,line:'As Masmorras Esquecidas. Aqui embaixo a vila trancou o que não queria ver.',sfx:()=>campNoise(2,.04,0,250,.5)},
   {from:[0,1.9,-133,Math.PI,0],to:[0,1.8,-141,Math.PI,0],dur:3.6,line:'Elas usam capuz e têm os olhos costurados. Não enxergam nada. Mas ouvem tudo.',sfx:()=>sound(240,.4,'sawtooth')},
   {from:[0,1.8,-141,Math.PI,0],dur:2.6,line:'Anda agachado. Se atirar ou correr, todas vêm. Duas alavancas abrem a grade do fundo.'}
 ]);
}
function campPlayGuardianIntro(e){
 campPlay([
   {from:campLook(4,2.2,-167,0,1.4,-178),to:campLook(2,3,-169.5,0,2.6,-178),dur:3,line:'A grade desceu atrás de ti. O guardião da cripta acordou.',sfx:()=>{sound(55,1.4,'sawtooth');addPunch(.05,.03,.02)}},
   {from:campLook(-8,2.2,-170,-9.4,2,-169),to:campLook(8,2.2,-170,9.4,2,-169),dur:3.2,line:'Três totens deixam ele blindado. Derruba os três (E) e ataca enquanto estão apagados.'}
 ],()=>tell('O GUARDIÃO DA CRIPTA',2));
}
function campPlayEpilogue(){
 campChapter(5);
 campPlay([
   {from:campLook(0,10,-24,0,0,-12),to:campLook(0,16,-34,0,2,0),dur:4,card:chapterCards[5],sfx:()=>campStatic(2,.03)},
   {from:campLook(8,2,-12.5,campRadioPos[0],1.4,campRadioPos[1]),dur:3,line:'O rádio da praça ficou mudo. Mas lá fora, elas continuam vindo.'}
 ],()=>{tell('SOBREVIVÊNCIA',2.4)});
}
// ---- Gravações: fitas espalhadas que contam a história quando tu acha ----
const campTapes=[
 {id:1,x:3,z:-22,text:'GRAVAÇÃO 1 · PREFEITURA: Evacuação da Vila Víbora encerrada. Quem ficou, fique longe dos bueiros e não responda chamados no rádio.'},
 {id:2,x:-8,z:20.6,text:'GRAVAÇÃO 2 · DONA ILSE: Elas param quando a gente para. Ficam escutando. Juro por Deus que ficam escutando.'},
 {id:3,x:21,z:8,text:'GRAVAÇÃO 3 · RÁDIO AMADOR: Repeti o pedido de socorro no ar a noite toda. Hoje de manhã alguém respondeu. Com a minha voz.'},
 {id:4,x:-14.6,z:2,text:'GRAVAÇÃO 4 · PADRE DA CAPELA: As primeiras foram levadas pra cripta, encapuzadas, pra não verem a luz. Depois a vila trancou tudo e esqueceu delas.'},
 {id:5,x:-15,z:-151,text:'GRAVAÇÃO 5 · COVEIRO: Cegas, mas não surdas. Anda devagar, de cócoras. Um tiro aqui embaixo e todas vêm.'},
 {id:6,x:15.5,z:-150.5,text:'GRAVAÇÃO 6 · SEM NOME: O guardião não dorme. Quem dorme por ele são os totens.'}
];
function campTapeInteractables(list){
 for(const t of campTapes){
   if(camp.tapes.has(t.id)||(t.z<cryptLimit)!==camp.inCrypt)continue;
   list.push({x:t.x,z:t.z,r:2,name:'Gravação '+t.id+' de '+campTapes.length,desc:'Um gravador velho de fita. Ouve o que ficou gravado.',status:'',act:()=>{
     camp.tapes.add(t.id);campSay(t.text,7.5);campStatic(.8,.04);campHud();
     tell('GRAVAÇÃO '+camp.tapes.size+'/'+campTapes.length,1.6);
   }});
 }
}
function campDrawTapes(){
 for(const t of campTapes){
   if(camp.tapes.has(t.id)||(t.z<cryptLimit)!==camp.inCrypt)continue;
   const y=.05;
   box(t.x,y,t.z,.5,.22,.3,'3a3a40');box(t.x-.1,y+.22,t.z,.12,.02,.12,'8a8a92');box(t.x+.1,y+.22,t.z,.12,.02,.12,'8a8a92');
   blob(t.x+.2,y+.26,t.z-.1,.03,.03,.03,Math.sin(clock*4+t.id)>0?'ff5040':'5a2a2a',4,2);
 }
}
// ---- Enfeites da vila (só na campanha): montados uma vez numa lista e desenhados por cima ----
let campDecor=[];
// Letras de 3x5 pra pichação.
const campGlyphs={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',I:'111010010010111',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',Ã:'011110010101111',Ç:'011100100011010',' ':'000000000000000','.':'000000000000010','!':'010010010000010'};
function campText(text,ox,oy,oz,rx,rz,size,color){
 let pen=0;
 for(const ch of text){
   const g=campGlyphs[ch]||campGlyphs[' '];
   for(let row=0;row<5;row++)for(let col=0;col<3;col++){
     if(g[row*3+col]!=='1')continue;
     const u=(pen+col)*size,v=-row*size,x=ox+rx*u,z=oz+rz*u,y=oy+v;
     const j=Math.sin((pen+col)*7.3+row*3.1)*size*.15;
     face([[x,y+j,z],[x+rx*size,y+j,z+rz*size],[x+rx*size,y-size+j,z+rz*size],[x,y-size+j,z]],color,1);
   }
   pen+=4;
 }
}
function campSkin(points,width){
 for(let i=0;i<points.length-1;i++){
   const [ax,az]=points[i],[bx,bz]=points[i+1],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)||1,px=-dz/l,pz=dx/l;
   const w0=width*(1-i/points.length*.6),w1=width*(1-(i+1)/points.length*.6);
   for(let k=0;k<4;k++){const u0=k/4,u1=(k+1)/4,x0=mix(ax,bx,u0),z0=mix(az,bz,u0),x1=mix(ax,bx,u1),z1=mix(az,bz,u1),ww0=mix(w0,w1,u0),ww1=mix(w0,w1,u1);
     face([[x0-px*ww0,.03,z0-pz*ww0],[x1-px*ww1,.03,z1-pz*ww1],[x1+px*ww1,.03,z1+pz*ww1],[x0+px*ww0,.03,z0+pz*ww0]],(i*4+k)%2?'9a9478':'b3ad90',1);
     if((i*4+k)%3===0)face([[x0-px*ww0*.6,.035,z0-pz*ww0*.6],[x1,.035,z1],[x0+px*ww0*.6,.035,z0+pz*ww0*.6]],'7a7460',1)}
 }
}
function buildCampDecor(){
 const saved=layer;layer=campDecor=[];
 // Pichações: na fachada do meio da praça e no muro da rua oeste.
 campText('NÃO RESPONDA',4.3,4.6,-24.75,-1,0,.18,'b8202e');
 campText('O RÁDIO',2.4,3.5,-24.75,-1,0,.18,'b8202e');
 campText('ELAS IMITAM',-22.55,2.3,-4.2,0,1,.16,'c03040');
 campText('A VOZ',-22.55,1.25,-3.4,0,1,.16,'c03040');
 campText('CRIPTA',-11.9,2.3,-20.2,0,1,.12,'8a2030');
 // Peles trocadas de cobra gigante pelo chão.
 campSkin([[-9,-2],[-4,-3.2],[1,-2.4],[5,-3.6],[9,-2.6]],.55);
 campSkin([[-18.5,4],[-17.2,9],[-18.6,13],[-17.4,16]],.5);
 campSkin([[14,19.6],[8,18.8],[3,20],[-2,19]],.48);
 // Velas e fotos em volta da fonte (memorial).
 for(let k=0;k<9;k++){const a=k/9*TAU,x=Math.sin(a)*2.9,z=-19.6+Math.cos(a)*2.9;box(x,0,z,.09,.22+(k%3)*.06,.09,'e8dcc0');box(x+.22,0,z,.18,.02,.24,k%2?'d8d0c0':'a8b0c0')}
 // Barricada de sacos de areia na boca da rua norte e um carro de polícia largado.
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)box(-6+i*.9+j*.45,j*.36,22.4,.85,.36,.5,'8a7a58');
 box(19.6,0,-3.8,2,1,4.2,'2a3040');box(19.6,1,-3.4,1.8,.6,2.2,'1a2030');box(19.6,1.62,-3.4,.9,.12,.3,'c02030');box(19.6,1.62,-3.1,.9,.12,.3,'2040c0');
 layer=saved;
}
function campDrawDecor(){for(const f of campDecor)layer.push(f)}
function campDecorLights(add){
 if(Math.hypot(cam.x,cam.z+19.6)<26)add(0,.6,-19.6,'ffb060',3.6,.55+.15*Math.sin(clock*11));
 if(Math.hypot(cam.x-19.6,cam.z+3.6)<30){const blue=Math.sin(clock*7)>0;add(19.6,1.9,-3.3,blue?'3050ff':'ff2030',4,.7)}
}
// ---- Marcador do objetivo (seta no alto da tela com a distância) ----
function campMarkTarget(){
 if(!camp.on||campCut)return null;
 if(camp.tutorial)return tutMarkTarget();
 if(camp.inCrypt){
   if(camp.partDrop)return {x:camp.partDrop.x,z:camp.partDrop.z,label:'PEÇA'};
   if(camp.partOwned&&camp.partWeapon<0)return {x:cryptBench[0],z:cryptBench[1],label:'BANCADA'};
   if(camp.guardianDone)return {x:cryptExit[0],z:cryptExit[1]-1.6,label:'ESCADA'};
   if(camp.guardianAwake)return null;
   if(cryptGate&&cryptGate.open)return {x:0,z:cryptGateZ-2,label:'SALA DOS TOTENS'};
   const left=cryptLevers.filter(l=>!camp.levers?.has(l.id));
   if(!left.length)return null;
   const l=left.reduce((a,b)=>Math.hypot(a.x-cam.x,a.z-cam.z)<Math.hypot(b.x-cam.x,b.z-cam.z)?a:b);
   return {x:l.x,z:l.z,label:'ALAVANCA'};
 }
 if(camp.stage==='signals'){
   const left=campBeacons.filter(b=>!camp.done.has(b.id));
   if(!left.length)return null;
   const b=left.reduce((a,c)=>Math.hypot(a.x-cam.x,a.z-cam.z)<Math.hypot(c.x-cam.x,c.z-cam.z)?a:c);
   return {x:b.x,z:b.z,label:b.id==='voz'?'SINAL OESTE':'SINAL LESTE'};
 }
 if(camp.cryptOpen&&!camp.guardianDone)return {x:campHatch[0],z:campHatch[1],label:'ALÇAPÃO'};
 return null;
}
function campMarkTick(){
 const el=$('campMark'),t=campMarkTarget();
 if(!t){el.hidden=true;return}
 const d=Math.hypot(t.x-cam.x,t.z-cam.z);
 if(d<2.4){el.hidden=true;return}
 let a=Math.atan2(t.x-cam.x,t.z-cam.z)-cam.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));
 el.hidden=false;
 el.querySelector('i').style.transform='rotate('+(a*180/Math.PI).toFixed(0)+'deg)';
 el.querySelector('span').textContent=t.label+' · '+Math.round(d)+' m';
}
function installStoryHooks(wrapG){
 $('arena').insertAdjacentHTML('beforeend',
   '<div id="campBars" aria-hidden="true"><i></i><i></i></div><div id="campCard" aria-live="polite"><small></small><b></b><p></p></div>'+
   '<div id="campCutLine" aria-live="polite"></div><div id="campSkip">E · PULAR</div>'+
   '<div id="campMark" hidden><i>▲</i><span></span></div><div id="campChapter"></div>');
 buildCampDecor();
 // Durante a cutscene a partida fica parada; só o relógio anda (animações).
 wrapG('update',orig=>function(dt){
   if(campCut&&mode==='live'){clock+=dt;campCutTick(dt);if(announcement>0&&(announcement-=dt)<=0)tell('',0);return}
   const r=orig.apply(this,arguments);
   if(camp.on&&mode==='live')campMarkTick();else $('campMark').hidden=true;
   return r;
 });
 wrapG('drawFirstPerson',orig=>function(){if(campCut)return;return orig.apply(this,arguments)});
 // Sem etiquetas de preço flutuando durante a cutscene.
 wrapG('render',orig=>function(){if(!campCut)return orig.apply(this,arguments);const saved=labels;labels=[];try{return orig.apply(this,arguments)}finally{labels=saved}});
 const skip=e=>{
   if(!campCut)return;
   if(['KeyE','Enter','Space','Escape'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)campCutEnd(true)}
   else e.stopImmediatePropagation();
 };
 window.addEventListener('keydown',skip,true);
 $('arena').addEventListener('pointerdown',e=>{if(campCut){e.stopImmediatePropagation();campCutEnd(true)}},true);
}
