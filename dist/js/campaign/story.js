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
 campCut={shots,i:-1,t:0,onEnd,saved:{x:cam.x,y:cam.y,z:cam.z,yaw:cam.yaw,pitch:cam.pitch},roll:cameraRoll,light:flashlight};
 flashlight=false; // a lanterna estourava em parede e chão perto da câmera
 held=touchFire=false;keys={};aimed=false;zoom=0;hitFlash=0;{const hm=document.getElementById('hitmarker');if(hm)hm.hidden=true} // (1.30) a luneta da sniper ficava na tela durante a cena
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
 if(s.shake){const k=s.shake;cam.x+=Math.sin(clock*41)*k;cam.y+=Math.sin(clock*53)*k*.7;cam.z+=Math.sin(clock*37)*k;cameraRoll=Math.sin(clock*29)*k*.35}
 if(c.t>=s.dur)campNextShot();
}
function campCutEnd(skipped){
 const c=campCut;if(!c)return;
 campCut=null;
 Object.assign(cam,c.saved);cameraRoll=c.roll;flashlight=c.light;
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
 3:{kicker:'CAPÍTULO III',title:'A CHAVE DA VILA',sub:'Cada coisa grande desta vila guarda um dente.'},
 4:{kicker:'CAPÍTULO IV',title:'AS ESQUECIDAS',sub:'Debaixo da praça tem uma masmorra que a vila preferiu esquecer.'},
 5:{kicker:'CAPÍTULO V',title:'O CASTELO',sub:'A masmorra era só a porta dos fundos.'},
 6:{kicker:'CAPÍTULO VI',title:'O SALÃO DO CONDE',sub:'Tudo aqui dentro está esperando alguém.'},
 7:{kicker:'CAPÍTULO VII',title:'A FILHA',sub:'Ela não gosta de visita.'},
 8:{kicker:'CAPÍTULO VIII',title:'O CONDE',sub:'Ele já viu muita gente subir aquela escada.'},
 9:{kicker:'EPÍLOGO',title:'A VILA AINDA ESCUTA',sub:'A peça está na tua arma. Agora é sobreviver o quanto der.'}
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
// Um ponto pra câmera que enxerga o alvo: sem parede no meio e fora de casa.
function campClearView(tx,ty,tz,dist=10,h=3,pref=0){
 for(let k=0;k<24;k++){
   const a=pref+(k%2?1:-1)*Math.ceil(k/2)*TAU/24;
   for(const d of [dist,dist*.75,dist*.55]){
     const cx=tx+Math.sin(a)*d,cz=tz+Math.cos(a)*d;
     if(blocked(cx,cz,.7))continue;
     const dx=tx-cx,dy=ty-h,dz=tz-cz,L=Math.hypot(dx,dy,dz);
     if(rayBlock([cx,h,cz],[dx/L,dy/L,dz/L])<L-1.2)continue;
     return [cx,cz];
   }
 }
 return [tx+Math.sin(pref)*dist*.4,tz+Math.cos(pref)*dist*.4];
}
// Câmera entre o jogador e o alvo, alta (passa por cima dos muros baixos), sem parede no meio.
// Começa perto do alvo e vem voltando até o jogador (que quase sempre está num lugar aberto).
function campViewFromPlayer(tx,tz,ty=2.5,h=4.6,minDist=7){
 const dx=cam.x-tx,dz=cam.z-tz,L=Math.hypot(dx,dz)||1;
 for(const f of [.35,.5,.65,.8,1]){
   const d=Math.max(minDist,L*f);if(d>L&&f<1)continue;
   const cx=tx+dx/L*Math.min(d,L),cz=tz+dz/L*Math.min(d,L);
   if(blocked(cx,cz,.6))continue;
   const vx=tx-cx,vy=ty-h,vz=tz-cz,V=Math.hypot(vx,vy,vz);
   if(rayBlock([cx,h,cz],[vx/V,vy/V,vz/V])<V-1.5)continue;
   return [cx,cz];
 }
 return campClearView(tx,ty,tz,10,h,Math.atan2(dx,dz));
}
// Morte de um chefe (fx/boss-death.js): a câmera vai pra ele enquanto ele incha e estoura.
function campPlayBossDeath(e){
 if(!camp.on||campCut)return;
 const y=floorHeight(e.x,e.z),[cx,cz]=camp.inCrypt?campClearView(e.x,y+2,e.z,8,2.6,Math.atan2(cam.x-e.x,cam.z-e.z)):campViewFromPlayer(e.x,e.z);
 const h=camp.inCrypt?2.6:4.4;
 campPlay([{from:campLook(cx,h,cz,e.x,y+2.2,e.z),to:campLook(mix(cx,e.x,.2),h-.4,mix(cz,e.z,.2),e.x,y+2.4,e.z),dur:bossDeathTime+.7,shake:.03,
   line:e.campKind==='guardian'?'':e.campKind?'':''}]);
 if(campCut)campCut.eOnly=true; // (1.36) morte de chefe: o clique não pula, só a tecla E
}
// Terra mexendo: montinhos andando em volta de pontos fixos da praça antes da Naja subir.
const campQuakeSpots=[[-8,-6],[7,-4],[-3,4],[9,8],[-10,10]];
function campQuakeOn(){return camp.quakeT&&clock-camp.quakeT<14&&!mobs.some(m=>m.boss)}
function campDrawQuake(){
 if(!campQuakeOn())return;
 campQuakeSpots.forEach(([x0,z0],i)=>{
   const a=clock*1.3+i*1.7,x=x0+Math.sin(a)*2.2,z=z0+Math.cos(a*.8)*2.2,bump=.3+.1*Math.sin(clock*9+i);
   blob(x,.02,z,1,bump,1,'4a3a2a',8,3);blob(x-Math.cos(a)*1.1,.02,z+Math.sin(a)*1.1,.7,bump*.6,.7,'3e3022',6,3);
   for(let k=0;k<4;k++){const hop=(clock*2.2+k*.25+i)%1;blob(x+Math.sin(k*2.3+i)*.7,.1+Math.sin(hop*Math.PI)*.6,z+Math.cos(k*2.3+i)*.7,.08,.08,.08,'6a5a44',4,2)}
 });
}
function campPlayNajaChapter(){
 campChapter(2);
 camp.quakeT=clock;
 campPlay([
   {shake:.06,from:campLook(-9,6.5,-21.5,0,0,-8),to:campLook(9,5.5,-21.5,0,0,-8),dur:3.6,card:chapterCards[2],sfx:()=>{sound(48,2.4,'sawtooth');addPunch(.06,.04,.03)}},
   {shake:.05,from:campLook(-2,1.4,-14,-8,0,-6),to:campLook(2,1.6,-13,7,0,-4),dur:2.8}
 ]);
}
function campPlayNajaRise(e){
 const h=floorHeight(e.x,e.z),[cx,cz]=campViewFromPlayer(e.x,e.z);
 camp.quakeT=0;
 campPlay([{shake:.04,from:campLook(cx,4.6,cz,e.x,h+2.5,e.z),to:campLook(mix(cx,e.x,.2),4,mix(cz,e.z,.2),e.x,h+3.4,e.z),dur:2.8,line:'A NAJA RAINHA.',sfx:bossRoar}]);
}
function campPlayKeyChapter(onEnd){
 campChapter(3);
 campPlay([
   {from:campLook(0,12,-30,0,2,0),to:campLook(0,10,-22,0,2,0),dur:3.4,card:chapterCards[3],sfx:()=>campStatic(2.4,.05)},
   {from:campLook(0,9,-6,0,1,-17),to:campLook(0,7.5,-9,0,1,-17),dur:3,line:'Posto, rua leste, Escola. Cada lugar trancado guarda um dente da chave.'},
   {from:campLook(-2.6,2.4,-10.8,campHatch[0],0,campHatch[1]),to:campLook(-3.6,1.8,-11.6,campHatch[0],0,campHatch[1]),dur:2.6,line:'E com a chave inteira, o alçapão da praça abre.'}
 ],onEnd);
}
function campPlayEncounterIntro(id){
 if(id==='voz')campPlay([
   {from:campLook(-17.6,3,-6,-18,1.3,8),to:campLook(-17.4,2.4,-2,-18,1.3,10),dur:3,line:'Cinco rádios na rua. A mesma voz em todos. Um deles chega atrasado.'}
 ]);
 else if(id==='croc')campPlay([
   {from:campLook(22,3.2,-9,36,.6,-12.4),to:campLook(25,2.8,-9.4,36,.4,-12.4),dur:2.6,line:'O lodo do tanque vazado. Alguma coisa respira ali dentro.',sfx:()=>sfxCampAt('burrow',36,-12)},
   {from:campLook(27.6,1.2,-18.6,33,1,-15.5),to:campLook(28.8,1.6,-18,33,1.1,-15.5),dur:2.6,line:'O crocodilo radioativo.',sfx:bossRoar}
 ]);
 else if(id==='cerebro')campPlay([
   {from:campLook(-16,2.4,-10,-30,1.6,-13),to:campLook(-21,2,-11,-30,1.8,-13),dur:2.8,line:'O laboratório da Escola. A voz que imitava a gente saía daqui.'},
   {from:campLook(-26,1.7,-11.5,-30,2.1,-13),to:campLook(-27,1.9,-12,-30,2.2,-13),dur:2.6,line:'Pequena. Mas pensa. E guarda tudo o que tu faz.',sfx:()=>sound(900,.4,'sine')}
 ]);
 else campPlay([
   {from:campLook(17.6,1.7,-1,17.6,1.4,15),to:campLook(17.6,1.9,1.5,17.6,2.2,15),dur:2,line:'',shake:.05,sfx:()=>{sound(55,1.6,'sawtooth');addPunch(.05,.04,.03)}},
   {from:campLook(15.6,2.4,9,17.6,2.4,15),to:campLook(16.4,3.2,10.5,17.6,3,15),dur:2.6,line:'',shake:.03,sfx:bossRoar}
 ]);
}
// O caminho: quando as ondas param, a câmera mostra o próximo lugar trancado.
function campPlayPathReveal(s){
 const [x,z]=s.mark,cx=x*.55,cz=z*.55-6;
 campPlay([{from:campLook(cx,5,cz,x,1.6,z),to:campLook(mix(cx,x,.35),3.6,mix(cz,z,.35),x,1.6,z),dur:2.8,line:''}]);
}
function campPlayCryptChapter(){
 campChapter(4);
 campPlay([
   {from:campLook(-1,4,-20,campHatch[0],0,campHatch[1]),to:campLook(-3,2.4,-17,campHatch[0],0,campHatch[1]),dur:3.6,card:chapterCards[4],sfx:()=>{sound(80,1.6,'sawtooth');campNoise(1.5,.05,0,300,.6)}},
   {from:campLook(-4.4,1.8,-15.6,campHatch[0],0,campHatch[1]),dur:2.6,line:'A chave inteira destrancou o alçapão perto da fonte. Tem uma escada descendo.'}
 ]);
}
function campPlayDungeonIntro(){
 campPlay([
   {from:[0,3.8,-126.6,Math.PI,-.25],to:[0,1.9,-130.5,Math.PI,-.05],dur:3.2,line:'As Masmorras Esquecidas. Aqui embaixo a vila trancou o que não queria ver.',sfx:()=>campNoise(2,.04,0,250,.5)},
   {from:[0,1.9,-133,Math.PI,0],to:[0,1.8,-141,Math.PI,0],dur:3.6,line:'Elas usam capuz e têm os olhos costurados.',sfx:()=>sound(240,.4,'sawtooth')},
   {from:[0,1.8,-141,Math.PI,0],dur:2.6}
 ]);
}
function campPlayGuardianIntro(e){
 campPlay([
   {from:campLook(4,2.2,-167,0,1.4,-178),to:campLook(2,3,-169.5,0,2.6,-178),dur:3,line:'',sfx:()=>{sound(55,1.4,'sawtooth');addPunch(.05,.03,.02)}},
   {from:campLook(-8,2.2,-170,-9.4,2,-169),to:campLook(8,2.2,-170,9.4,2,-169),dur:3.2,line:''}
 ],()=>tell('O GUARDIÃO DA CRIPTA',2));
}
function campPlayEpilogue(){
 campChapter(9);
 campPlay([
   {from:campLook(0,10,-24,0,0,-12),to:campLook(0,16,-34,0,2,0),dur:4,card:chapterCards[9],sfx:()=>campStatic(2,.03)},
   {from:campLook(9.6,2.1,-13.8,campRadioPos[0],1.4,campRadioPos[1]),dur:3,line:'O rádio da praça ficou mudo. Mas lá fora, elas continuam vindo.'}
 ],()=>{tell('SOBREVIVÊNCIA',2.4)});
}
// ---- Gravações: fitas espalhadas que contam a história quando tu acha ----
const campTapes=[
 {id:1,x:3,z:-22,text:'GRAVAÇÃO 1 · PREFEITURA: Evacuação da Vila Víbora encerrada. Quem ficou, fique longe dos bueiros e não responda chamados no rádio.'},
 {id:2,x:-8,z:20.6,text:'GRAVAÇÃO 2 · DONA ILSE: Elas param quando a gente para. Ficam escutando. Juro por Deus que ficam escutando.'},
 {id:3,x:17.5,z:10.5,text:'GRAVAÇÃO 3 · RÁDIO AMADOR: Repeti o pedido de socorro no ar a noite toda. Hoje de manhã alguém respondeu. Com a minha voz.'},
 {id:4,x:-14.6,z:2,text:'GRAVAÇÃO 4 · PADRE DA CAPELA: As primeiras foram levadas pra cripta, encapuzadas, pra não verem a luz. Depois a vila trancou tudo e esqueceu delas.'},
 {id:5,x:-15,z:-151,text:'GRAVAÇÃO 5 · COVEIRO: Cegas, mas não surdas. Anda devagar, de cócoras. Um tiro aqui embaixo e todas vêm.'},
 {id:6,x:20.3,z:-154.3,y:1.12,text:'GRAVAÇÃO 6 · SEM NOME: O guardião não dorme. Quem dorme por ele são os totens.'}
];
function campTapeInteractables(list){
 for(const t of campTapes){
   if(camp.tapes.has(t.id)||(t.z<cryptLimit)!==camp.inCrypt)continue;
   list.push({x:t.x,z:t.z,r:2,name:'Gravação '+t.id+' de '+campTapes.length,desc:'Um gravador velho de fita. Ouve o que ficou gravado.',status:'',act:()=>{
     camp.tapes.add(t.id);campSay(t.text,7.5);campStatic(.8,.04);sfxNamed('tapehiss',.55,1.04); // (1.35) fita rebobinando ao pegar (escolha do Lobo: 55%, tom 1,04)
    campHud();camp.grab={at:clock,id:t.id};sound(1400,.04,'square');
     tell('GRAVAÇÃO '+camp.tapes.size+'/'+campTapes.length,1.6);
   }});
 }
}
function campDrawTapes(){
 for(const t of campTapes){
   if(camp.tapes.has(t.id)||(t.z<cryptLimit)!==camp.inCrypt)continue;
   campDrawRecorder(t.x,t.y||.05,t.z,t.id);
 }
}
// (1.34) Gravador portátil deitado no chão: corpo prateado e preto, grade do alto-falante, a janela da tampa mostrando
// a fita com os dois carretéis, as teclas (a de gravar vermelha), a alça e a luz vermelha piscando.
function campDrawRecorder(x,y,z,id){
 const W=.46,D=.28,H=.1,top=y+H,ft=z+D/2,bk=z-D/2;
 box(x,y,z,W,H*.55,D,'2a2a30');box(x,y+H*.55,z,W,H*.45,D,'9a9ca4');                 // base preta e tampa prateada
 box(x,y+H*.5,z,W+.008,.012,D+.008,'5a5c64');                                     // friso do meio
 // grade do alto-falante (esquerda)
 const gx=x-W*.27;box(gx,top,z-.01,.17,.004,.17,'3a3a42');
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)box(gx-.064+i*.032,top+.004,z-.074+j*.032,.012,.002,.012,'15151a');
 // tampa da fita com janela (direita): a fita, os carretéis e a fita marrom entre eles
 const cx=x+W*.2,cz=z-.015;box(cx,top,cz,.2,.004,.13,'1e1e24');
 box(cx,top+.004,cz+.035,.17,.002,.035,'d8ccb0');box(cx,top+.0045,cz+.035,.17,.002,.008,'b8302a'); // etiqueta da fita
 box(cx,top+.004,cz-.02,.15,.002,.055,'0e0e12');                                  // janela
 for(const s of [-1,1]){const rx=cx+s*.042,rr=s<0?.026:.018;
  for(let k=0;k<6;k++){const a=k/6*TAU+(s<0?clock*.0:0);box(rx+Math.cos(a)*rr*.6,top+.0062,cz-.02+Math.sin(a)*rr*.6,.01,.002,.01,'5a3a22')}
  box(rx,top+.0066,cz-.02,.016,.002,.016,'e8e8ec');box(rx,top+.0072,cz-.02,.006,.002,.006,'15151a')}
 box(cx,top+.006,cz-.004,.05,.002,.006,'5a3a22');                                  // fita marrom passando
 // teclas na frente (piano keys), a de gravar vermelha
 for(let k=0;k<6;k++){const kx=x-W*.36+k*.06,pressed=k===0;box(kx,top-.012,ft-.03,.05,pressed?.008:.016,.05,k===0?'b8241e':'1a1a20');box(kx,top+(pressed?-.004:.004),ft-.046,.044,.002,.012,'c8c8d0')}
 // alça atrás
 for(const s of [-1,1])box(x+s*W*.36,top,bk+.022,.025,.03,.025,'5a5c64');box(x,top+.03,bk+.022,W*.76,.016,.02,'2a2a30');
 // luz de gravação
 box(x+W*.42,top,ft-.03,.022,.006,.022,Math.sin(clock*4+id)>0?'ff3a30':'4a1a1a');
}
// ---- Enfeites da vila (só na campanha): montados uma vez numa lista e desenhados por cima ----
let campDecor=[];
// Letras de 3x5 pra pichação.
const campGlyphs={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',I:'111010010010111',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',Ã:'011110010101111',Ç:'011100100011010',' ':'000000000000000','.':'000000000000010','!':'010010010000010'};
function campText(text,ox,oy,oz,rx,rz,size,color,plain=false){
 let pen=0;
 for(const ch of text){
   const g=campGlyphs[ch]||campGlyphs[' '];
   for(let row=0;row<5;row++)for(let col=0;col<3;col++){
     if(g[row*3+col]!=='1')continue;
     const u=(pen+col)*size,v=-row*size,x=ox+rx*u,z=oz+rz*u,y=oy+v;
     const j=plain?0:Math.sin((pen+col)*7.3+row*3.1)*size*.15; // pichação treme; placa fica reta
     face([[x,y+j,z],[x+rx*size,y+j,z+rz*size],[x+rx*size,y-size+j,z+rz*size],[x,y-size+j,z]],color,1);
   }
   pen+=4;
 }
}
// Letras pintadas no chão (lidas por quem olha pro norte, +z).
function campGroundText(text,ox,oz,size,color){
 let pen=0;
 for(const ch of text){
   const g=campGlyphs[ch]||campGlyphs[' '];
   for(let row=0;row<5;row++)for(let col=0;col<3;col++){
     if(g[row*3+col]!=='1')continue;
     const x=ox+(pen+col)*size,z=oz-row*size;
     face([[x,.035,z],[x+size,.035,z],[x+size,.035,z-size],[x,.035,z-size]],color,1);
   }
   pen+=4;
 }
}
// Mão pegando o gravador (0,9 s), no lugar da arma.
// Descendo ou subindo a escada de ferro: as duas luvas trocando de degrau, na frente da câmera.
function campDrawLadderHands(t,up){
 const ph=t*Math.PI/.33*(up?1:-1);
 for(const side of [-1,1]){
   const y=-.12+.16*Math.sin(ph+(side>0?Math.PI:0)),x=side*.2;
   drawHand([x,y,.6],[x*1.5,y-.42,.22]);
 }
}
function campDrawGrab(){
 if(camp.grab.key||camp.grab.rose)return campDrawKeyGrab();
 if(camp.grab.bottle)return campDrawBottleGrab();
 if(camp.grab.heart)return campDrawHeartGrab();
 if(camp.grab.pendulum)return campDrawPendulumGrab();
 if(camp.grab.chalice)return campDrawChaliceGrab();
 const u=(clock-camp.grab.at)/.9;
 if(u>=1){camp.grab=null;return false}
 const reach=easeMotion(clamp(u/.35,0,1)),back=easeMotion(clamp((u-.5)/.25,0,1)),away=easeMotion(clamp((u-.78)/.22,0,1));
 const x=mix(mix(.5,.06,reach),.12,back),y=mix(mix(-.75,-.36,reach),-.2,back)-away*.7,z=mix(mix(.5,.78,reach),.56,back);
 const holding=u>.38;
 // A mesma mão de luva cinza das armas (drawHand), vindo da direita.
 drawHand([x,y,z],[x+.2,y-.34,z-.3]);
 if(holding){
   // (1.34) Fita cassete de verdade: casca escura, etiqueta com faixa, janela com os carretéis e o recorte de baixo.
   const fx=x,fy=y+.07,fz=z+.07,f=fz-.017;
   box(fx,fy-.05,fz,.17,.105,.026,'26262c');
   box(fx,fy+.012,f,.15,.034,.003,'e8dcc0');box(fx,fy+.022,f-.0005,.15,.006,.003,'b8302a');
   box(fx,fy-.022,f,.1,.03,.003,'101014');
   for(const s of [-1,1]){box(fx+s*.032,fy-.02,f-.001,.022,.022,.003,s<0?'4a3020':'5a3a22');box(fx+s*.032,fy-.014,f-.002,.01,.01,.003,'e8e8ec')}
   box(fx,fy-.05,f,.09,.018,.003,'3a3a42');
   for(const [u,v] of [[-.075,.045],[.075,.045],[-.075,-.045],[.075,-.045]])box(fx+u,fy+v-.005,f-.0005,.006,.006,.003,'8a8a92');
 }
 return true;
}
// (1.27) Mão pegando a chave do chão: a luva desce, fecha na chave, sobe girando ela na frente do rosto e guarda.
function campDrawKeyGrab(){
 const u=(clock-camp.grab.at)/1.25;
 if(u>=1){camp.grab=null;return false}
 const reach=easeMotion(clamp(u/.3,0,1)),lift=easeMotion(clamp((u-.32)/.3,0,1)),away=easeMotion(clamp((u-.8)/.2,0,1));
 const x=mix(mix(.46,.1,reach),.02,lift),y=mix(mix(-.8,-.5,reach),-.16,lift)-away*.8,z=mix(mix(.5,.7,reach),.5,lift);
 drawHand([x,y,z],[x+.22,y-.36,z-.3]);
 if(u>.26){
   const rose=camp.grab.rose,a=lift*Math.PI*1.4,c=Math.cos(a),s=Math.sin(a),kx=x-.02,ky=y+.1,kz=z+.04,col=rose?'e8a0b0':camp.key>=4?'ffb07a':'d8b25a';
   const B=(u0,v0,w,h)=>box(kx+u0*c,ky+v0,kz+u0*s,Math.max(.012,Math.abs(w*c)+.012),h,Math.max(.012,Math.abs(w*s)+.012),col);
   for(let i=0;i<8;i++){const t=i*TAU/8;B(-.07+Math.cos(t)*.035,Math.sin(t)*.035,.018,.018)}
   B(0,0,.11,.014);
   if(rose){for(let i=0;i<5;i++){const t=i*TAU/5;B(.05+Math.cos(t)*.022,Math.sin(t)*.022,.016,.016)}B(.05,0,.012,.012)} // (1.35) a chave rosa: pétalas no lugar dos dentes
   else for(let i=0;i<Math.max(1,camp.key);i++)B(.035+i*.022,-.018,.012,.022);
 }
 return true;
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
 // Vila evacuada (1.27): tábuas pregadas em janelas, vidros quebrados e mato subindo nas paredes de algumas casas.
 houseList.forEach((hs,i)=>{
   const f=hs.z-2.45-.13,k=(i*7+3)%5;
   for(const s of [-1,1]){
     const wx=hs.x+s*hs.w*.3;
     if((k+s*2+i+6)%3===0){for(const [dy,ang] of [[1.85,.18],[2.35,-.14],[2.8,.1]])face([[wx-.86,dy-.08+ang,f-.3],[wx+.86,dy-.08-ang,f-.3],[wx+.86,dy+.08-ang,f-.3],[wx-.86,dy+.08+ang,f-.3]],'7a5a3a',1)}
     else if((k+s*2+i+6)%3===1){face([[wx-.5,1.6,f-.29],[wx+.2,2.6,f-.29],[wx-.1,1.7,f-.29]],'0a0c10',1);face([[wx+.3,2.9,f-.29],[wx+.6,1.9,f-.29],[wx+.1,2.3,f-.29]],'0a0c10',1)}
   }
   if(k<2)for(let j=0;j<6;j++)face([[hs.x-hs.w/2+.3+j*.25,0,f-.02],[hs.x-hs.w/2+.42+j*.25,1+((j*3)%4)*.4,f-.02],[hs.x-hs.w/2+.52+j*.25,0,f-.02]],j%2?'3f5a3a':'4a6a40',1);
 });
 // Pichações: na fachada do meio da praça e no muro da rua oeste.
 campText('NÃO RESPONDA',4.3,4.6,-24.75,-1,0,.18,'b8202e');
 campText('O RÁDIO',2.4,3.5,-24.75,-1,0,.18,'b8202e');
 campText('ELAS IMITAM',-22.55,2.3,-4.2,0,1,.16,'c03040');
 campText('A VOZ',-22.55,1.25,-3.4,0,1,.16,'c03040');
 campGroundText('CRIPTA',campHatch[0]-1.5,campHatch[1]+2.6,.14,'8a2030');
 // Peles trocadas de cobra gigante pelo chão.
 campSkin([[-9,-2],[-4,-3.2],[1,-2.4],[5,-3.6],[9,-2.6]],.55);
 campSkin([[-18.5,4],[-17.2,9],[-18.6,13],[-17.4,16]],.5);
 campSkin([[14,19.6],[8,18.8],[3,20],[-2,19]],.48);
 // Velas e fotos em volta da fonte (memorial).
 for(let k=0;k<9;k++){const a=k/9*TAU,x=Math.sin(a)*2.9,z=-19.6+Math.cos(a)*2.9;box(x,0,z,.09,.22+(k%3)*.06,.09,'e8dcc0');box(x+.22,0,z,.18,.02,.24,k%2?'d8d0c0':'a8b0c0')}
 // Barricada de sacos de areia na boca da rua norte e um carro de polícia largado.
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)box(-6+i*.9+j*.45,j*.36,22.4,.85,.36,.5,'8a7a58');
 // A viatura fica longe dos bueiros (cobra sai de lá e não pode ficar presa embaixo de nada).
 // (1.27) Antes ela ficava na rua leste, colada num carro e na frente de um bueiro; agora fica de lado na rua norte,
 // junto da barricada, deitada no sentido da rua (frente pro leste).
 const [px,pz]=campPolice,S=CAR_S;
 carModel(px,pz,true,'20242e',{roof:'e8e8ee',trim:'e8e8ee'});
 box(px,1.52*S,pz-.3*S,.3*S,.14*S,.55*S,'c02030');box(px,1.52*S,pz+.3*S,.3*S,.14*S,.55*S,'2040c0');
 for(const s of [-1,1])box(px+.2*S,.62*S,pz+s*.97*S,1.2*S,.2*S,.02*S,'e8e8ee');
 layer=saved;
}
function campDrawDecor(){for(const f of campDecor)layer.push(f)}
// O gravador mais perto que ainda não foi pego brilha um pouco (vermelho, piscando).
function campTapeLights(add){
 let best=null,bd=14;
 for(const t of campTapes){if(camp.tapes.has(t.id)||(t.z<cryptLimit)!==camp.inCrypt)continue;const d=Math.hypot(t.x-cam.x,t.z-cam.z);if(d<bd){bd=d;best=t}}
 if(best)add(best.x,(best.y||0)+.6,best.z,'ff6050',2.6,.55+.35*Math.sin(clock*4+best.id));
}
function campDecorLights(add){
 campTapeLights(add);
 if(Math.hypot(cam.x,cam.z+19.6)<26)add(0,.6,-19.6,'ffb060',3.6,.55+.15*Math.sin(clock*11));
 if(Math.hypot(cam.x-campPolice[0],cam.z-campPolice[1])<30){const blue=Math.sin(clock*7)>0;add(campPolice[0],1.9*CAR_S,campPolice[1],blue?'3050ff':'ff2030',4,.7)}
}
// ---- Marcador do objetivo (seta no alto da tela com a distância) ----
function campMarkTarget(){
 if(!camp.on||campCut)return null;
 if(camp.tutorial)return tutMarkTarget();
 if(camp.inCrypt){
   if(camp.partDrop)return {x:camp.partDrop.x,z:camp.partDrop.z,label:'PEÇA'};
   if(camp.partOwned&&camp.partWeapon<0)return {x:cryptBench[0],z:cryptBench[1],label:'BANCADA'};
   // (1.27) Depois do guardião a seta vai pra passagem secreta (antes apontava pra escada da praça e o castelo sumia do caminho).
   if(camp.guardianDone)return camp.sc?.toCastle?{x:cryptExit[0],z:cryptExit[1]-1.6,label:'ESCADA'}:{x:cryptCastleLadder[0]-.9,z:cryptCastleLadder[1],label:'PASSAGEM'};
   if(camp.guardianAwake)return null;
   if(cryptGate&&cryptGate.open)return {x:0,z:cryptGateZ-2,label:'SALA DOS TOTENS'};
   const left=cryptLevers.filter(l=>!camp.levers?.has(l.id));
   if(!left.length)return null;
   const l=left.reduce((a,b)=>Math.hypot(a.x-cam.x,a.z-cam.z)<Math.hypot(b.x-cam.x,b.z-cam.z)?a:b);
   return {x:l.x,z:l.z,label:'ALAVANCA'};
 }
 if(camp.stage==='key'&&camp.keyDrop)return {x:camp.keyDrop.x,z:camp.keyDrop.z,label:'CHAVE'};
 if(camp.stage==='seek'){const s=campPathStep();if(s)return {x:s.mark[0],z:s.mark[1],label:s.where.split(' ·')[0]}}
 if(camp.cryptOpen&&!camp.guardianDone)return {x:campHatch[0],z:campHatch[1],label:'ALÇAPÃO'};
 // Voltou pra praça sem pegar a passagem: a seta leva de novo pro alçapão.
 if(camp.guardianDone&&!camp.sc?.toCastle)return {x:campHatch[0],z:campHatch[1],label:'ALÇAPÃO'};
 // No adro: livro, depois o círculo, depois o portão.
 if(camp.sc?.toCastle&&!camp.space){const S=camp.sc;
   if(!S.book)return {x:scLectern[0],z:scLectern[1],label:'LIVRO'};
   if(!S.ritualDone)return null;
   return {x:0,z:63,label:'PORTÃO'};
 }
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
 // Painéis da direita numa pilha só (castelo, fragmentos, objetivo), pra não ficarem uns por cima dos outros.
 $('arena').insertAdjacentHTML('beforeend','<div id="campStack"></div>');
 for(const id of ['vigil','campFrags','campGoal']){const el=$(id);if(el)$('campStack').appendChild(el)}
 // Durante a cutscene a partida fica parada; só o relógio anda (animações).
 wrapG('update',orig=>function(dt){
   if(campCut&&mode==='live'){clock+=dt;campCutTick(dt);window.ambFrame?.(dt);aimed=false;zoom=0;// (1.30) som de fundo e tremor seguem na cena
if(announcement>0&&(announcement-=dt)<=0)tell('',0);return}
   const r=orig.apply(this,arguments);
   if(camp.on&&mode==='live'){campMarkTick();campKeyHudTick()}else $('campMark').hidden=true;
   return r;
 });
 wrapG('drawFirstPerson',orig=>function(){if(campCut&&!campCut.shots[campCut.i]?.ladder&&!campCut.shots[campCut.i]?.glory)return;return orig.apply(this,arguments)});
 wrapG('drawWeapon',orig=>function(){if(camp.on&&campCut&&campCut.shots[campCut.i]?.glory){const geom=[];layer=geom;campDrawGloryEnd();projectLayer(geom);return}if(camp.on&&campCut&&campCut.shots[campCut.i]?.ladder){const geom=[];layer=geom;campDrawLadderHands(campCut.t,campCut.shots[campCut.i].to[1]>campCut.shots[campCut.i].from[1]);projectLayer(geom);return}if(camp.on&&camp.grab){const geom=[];layer=geom;if(campDrawGrab()){projectLayer(geom);return}}return orig.apply(this,arguments)});
 // Sem etiquetas de preço flutuando durante a cutscene.
 wrapG('render',orig=>function(){if(!campCut)return orig.apply(this,arguments);const saved=labels;labels=[];try{return orig.apply(this,arguments)}finally{labels=saved}});
 const skip=e=>{
   if(!campCut)return;
   if(campCut.holdSkip){e.preventDefault();e.stopImmediatePropagation();return} // (1.34) cena final: só segurando Esc (count134.js)
   if(campCut.eOnly){e.preventDefault();e.stopImmediatePropagation();if(e.code==='KeyE'&&!e.repeat)campCutEnd(true);return}
   if(['KeyE','Enter','Space','Escape'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)campCutEnd(true)}
   else e.stopImmediatePropagation();
 };
 window.addEventListener('keydown',skip,true);
 $('arena').addEventListener('pointerdown',e=>{if(campCut){e.stopImmediatePropagation();if(!campCut.holdSkip&&!campCut.eOnly)campCutEnd(true)}},true);
}
