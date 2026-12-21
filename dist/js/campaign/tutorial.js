'use strict';
// Campanha solo (teste): prólogo jogável na estrada que chega na Vila Víbora (z ≈ -330 a -200,
// bem ao sul da masmorra). Ensina em ordem: andar, correr, pular, faca, chute, dash, slide, bunny hop,
// pegar a pistola na viatura, mirar e atirar. Cada passo arrebenta a fita de isolamento da frente.
// No fim, cutscene na placa da vila e a abertura do capítulo I na praça.
// Como na masmorra, lá só a estrada é desenhada, a colisão é a da estrada e as ondas esperam.
// O tutorial dá pra pular no menu de pausa ("Pular tutorial"). Roda só na primeira campanha ou
// no primeiro Solo deste navegador (campTutorialWanted, em campaign.js); no Co-op nunca.

const tutLimit=-195;
const tutRoad={x0:-4.2,x1:4.2,z0:-330,z1:-200};
const tutSpawn=[0,-322];
const tutCrash={x:-1.4,z:-326.6};
const tutLogZ=-298,tutPoleZ=-266,tutSignZ=-206;
const tutCar={x:2.3,z:-232};
const tutTrunk=[2.3,-234.6];
// Cobras de treino: presas em estacas, não andam nem mordem.
const tutDummySpots={knife:[0,-290],kick:[0,-281]};
const tutTargetSpots=[[-2.2,-214],[1.7,-211],[-.5,-208]];
// Fitas de isolamento: cada uma abre quando o passo dela termina.
const tutGates=[{z:-306,step:'run'},{z:-287,step:'knife'},{z:-278,step:'kick'},{z:-272,step:'dash'},{z:-238,step:'hop'},{z:-226,step:'shoot'}];
const tutLamps=[[-3.9,-316],[3.9,-300],[-3.9,-284],[3.9,-268],[-3.9,-252],[-3.9,-236],[3.9,-220],[-3.9,-204]];
let tutFaces=[];

// key: código da tecla configurada (nas Configurações dá pra trocar) → texto curto.
function tutKey(action){
 const code=bindCode(action)||'';
 const names={Space:'ESPAÇO',ShiftLeft:'SHIFT',ShiftRight:'SHIFT',ControlLeft:'CTRL',Enter:'ENTER',Tab:'TAB'};
 return names[code]||code.replace(/^Key|^Digit/,'').toUpperCase();
}
const tutSteps=[
 {id:'move',title:'Andar',keys:()=>tutKey('forward')+' '+tutKey('left')+' '+tutKey('back')+' '+tutKey('right'),hint:'Anda pela estrada. O mouse vira a câmera.'},
 {id:'run',title:'Correr',keys:()=>'segura '+tutKey('run'),hint:'Segura pra correr até a fita. Correr gasta a barra de fôlego.'},
 {id:'jump',title:'Pular',keys:()=>tutKey('jump'),hint:'Um tronco caiu na estrada. Pula por cima.'},
 {id:'knife',title:'Faca',keys:()=>tutKey('knife'),hint:'Uma cobra presa num laço. Chega perto e corta com a faca.'},
 {id:'kick',title:'Chute',keys:()=>tutKey('kick'),hint:'O chute empurra todas as cobras na tua frente. Chuta essa pra longe da cerca.'},
 {id:'dash',title:'Dash',keys:()=>tutKey('dash')+' + direção',hint:'Um impulso curto e rápido pra qualquer lado. Serve pra sair de um bote.'},
 {id:'slide',title:'Slide',keys:()=>'correndo, '+tutKey('slide'),hint:'Um poste caiu atravessado. Corre e desliza por baixo dele.'},
 {id:'hop',title:'Bunny hop',keys:()=>tutKey('jump')+' de novo ao pousar ×3',hint:'Pula de novo no instante em que tocar o chão. Três seguidos e tu não perde a velocidade.'},
 {id:'gun',title:'Pegar a arma',keys:()=>tutKey('use'),hint:'Uma viatura largada. Abre o porta-malas.'},
 {id:'aim',title:'Mirar',keys:()=>'botão direito',hint:'Segura a mira. Ela fecha a dispersão das balas.'},
 {id:'shoot',title:'Atirar',keys:()=>'botão esquerdo · '+tutKey('reload')+' recarrega',hint:'Três cobras presas no fim da estrada. Derruba as três.'},
 {id:'go',title:'Seguir',keys:()=>'',hint:'Segue até a placa da vila.'}
];

function buildTutorial(){
 const saved=layer;layer=tutFaces=[];
 const {z0,z1}=tutRoad,len=z1-z0,cz=(z0+z1)/2;
 // Chão: asfalto, acostamento de cascalho e mato.
 ground(0,cz,6,len,'2a2a2f');
 ground(-3.6,cz,1.2,len,'2f2b25',.002);ground(3.6,cz,1.2,len,'2f2b25',.002);
 ground(-3,cz,.12,len,'8c8a84',.004);ground(3,cz,.12,len,'8c8a84',.004);
 for(let z=z0+1;z<z1;z+=3)ground(0,z,.14,1.4,'b8a24a',.004);
 // Rachaduras e remendos no asfalto.
 for(let k=0;k<26;k++){const z=z0+3+k*4.9,x=Math.sin(k*2.7)*2.2;ground(x,z,1.1+Math.sin(k)*.4,.7,(k%2)?'26262a':'303036',.003)}
 // Mato: muro escuro dos dois lados, troncos e copas.
 for(const s of [-1,1]){
   box(s*4.75,0,cz,.6,5.5,len,'101610');
   for(let z=z0+1.2,k=0;z<z1;z+=2.7,k++){
     const x=s*(4.55+Math.abs(Math.sin(k*1.9))*.25),h=5.8+Math.sin(k*3.1)*1.4;
     box(x,0,z,.38,h,.38,(k%2)?'2a2018':'241c16');
     blob(x-s*.2,h-.3,z,1.4,1.5,1.4,(k%3)?'17251a':'1b2b1c',6,3);
     if(k%4===0)blob(x-s*.5,.35,z+1,.7,.45,.6,'1e2c1c',6,3);
   }
 }
 // Fundo sul (atrás do carro) e fundo norte (curva da estrada com o brilho da vila lá longe).
 box(0,0,z0-.3,10,5.5,.6,'0e140e');
 box(0,0,z1+.3,10,5.5,.6,'0d120d');
 for(let k=0;k<7;k++)blob(-3+k,2.6+Math.sin(k*2)*.5,z1-.05,.12,.08,.04,k%2?'ffb35a':'ffd08a',5,2);
 // Carro batido no começo.
 const c=tutCrash;
 box(c.x,.25,c.z,1.8,.75,4,'3a4a5a');box(c.x,1,c.z-.2,1.6,.6,2,'2a3a48');
 box(c.x,1.02,c.z+.9,1.5,.5,.06,'6a8090');
 for(const [dx,dz] of [[-.9,-1.3],[.9,-1.3],[-.9,1.3],[.9,1.3]])box(c.x+dx,0,c.z+dz,.25,.55,.6,'111114');
 box(c.x-.5,.55,c.z+2.02,.4,.2,.04,'f8f0c0');box(c.x+.5,.55,c.z+2.02,.4,.2,.04,'f8f0c0');
 box(c.x+.1,1.05,c.z+2.1,1.7,.06,.8,'4a5a6a');
 // Tronco caído (pula).
 box(0,0,tutLogZ,8.4,.42,.34,'4a3624');box(0,.42,tutLogZ,8.4,.04,.3,'5a4430');
 for(let k=0;k<6;k++)box(-3.5+k*1.4,.1,tutLogZ+.18,.3,.22,.02,'3a2a1c');
 // Estacas das cobras de treino.
 for(const [x,z] of Object.values(tutDummySpots)){box(x+.7,0,z,.12,1.1,.12,'6a5a40');ground(x,z,1.6,1.6,'2f2a22',.006)}
 box(-3.4,0,tutDummySpots.kick[1]+.2,.1,1.1,.1,'5a4a36');box(3.4,0,tutDummySpots.kick[1]+.2,.1,1.1,.1,'5a4a36');
 for(const h of [.45,.85])box(0,h,tutDummySpots.kick[1]+.2,6.8,.08,.06,'6a5a44');
 // Poste caído (desliza por baixo): apoiado num caixote e numa pedra.
 box(3.7,0,tutPoleZ,.9,.95,.9,'5a4a34');blob(-3.7,.4,tutPoleZ,.6,.55,.6,'4a4a50',6,3);
 box(0,.95,tutPoleZ,8.4,.3,.3,'5a4a3a');box(2.6,1.25,tutPoleZ,1.4,.08,.08,'3a3a3a');
 for(let k=0;k<5;k++){const x=-3+k*1.5;face([[x,1.05,tutPoleZ+.16],[x+1.5,1.05,tutPoleZ+.16],[x+1.5,.55+.2*Math.sin(k),tutPoleZ+1.4],[x,.6,tutPoleZ+1.4]],'1c1c1c',.6)}
 // Viatura largada (porta-malas virado pra quem vem do sul).
 const p=tutCar;
 box(p.x,.25,p.z,1.9,.7,4.4,'1a1a22');box(p.x,.25,p.z,1.92,.36,2,'e0e0e4');
 box(p.x,.95,p.z+.3,1.7,.6,2.1,'14141a');box(p.x,1.0,p.z-.78,1.55,.45,.05,'405060');
 for(const [dx,dz] of [[-.95,-1.4],[.95,-1.4],[-.95,1.4],[.95,1.4]])box(p.x+dx,0,p.z+dz,.25,.55,.6,'0e0e10');
 box(p.x-.6,.6,p.z-2.22,.35,.18,.04,'a02020');box(p.x+.6,.6,p.z-2.22,.35,.18,.04,'a02020');
 campText('POLICIA',p.x+.97,.85,p.z-.9,0,1,.07,'202030');
 // Linha de tiro: estacas e um morrinho de terra atrás.
 for(const [x,z] of tutTargetSpots){box(x+.6,0,z,.1,1,.1,'6a5a40');ground(x,z,1.4,1.4,'2f2a22',.006)}
 for(let k=0;k<5;k++)blob(-3+k*1.5,.3,-205.6,.9,.5,.6,'2e2a22',6,3);
 // Placa da vila.
 box(-1.6,0,tutSignZ+1.3,.12,2.6,.12,'5a5a60');box(1.6,0,tutSignZ+1.3,.12,2.6,.12,'5a5a60');
 box(0,1.75,tutSignZ+1.3,3.8,1,.08,'2a5a3a');box(0,1.75,tutSignZ+1.25,3.6,.86,.02,'e8e8e0');box(0,1.8,tutSignZ+1.23,3.4,.7,.02,'2a5a3a');
 campText('VILA VIBORA',-1.5,2.42,tutSignZ+1.2,1,0,.07,'e8e8e0');
 campText('VILA VIBORA',1.5,2.42,tutSignZ+1.38,-1,0,.07,'e8e8e0');
 for(const [x,z] of tutLamps){box(x,0,z,.14,4.2,.14,'4a4a52');box(x-Math.sign(x)*.5,4.1,z,1,.08,.1,'4a4a52');box(x-Math.sign(x)*.95,3.95,z,.3,.12,.22,'d8d0a8')}
 // Pichação no muro da curva: o mesmo aviso da vila.
 campText('NAO RESPONDA',-3.2,3.2,tutRoad.z1-.02,1,0,.12,'a82030');
 layer=saved;
}

// ---- Estado ----
function tutStepIndex(){return camp.tut?camp.tut.i:-1}
function tutStep(){return camp.tut&&tutSteps[camp.tut.i]}
function tutDone(id){return camp.tut&&camp.tut.done.has(id)}
function tutBegin(){
 camp.tutorial=true;
 camp.tut={i:0,done:new Set(),run:0,aim:0,slid:false,chain:0,land:-9,ground:true,prevJS:0,armed:false,raise:0,trunk:0,targets:0,gateOpen:{}};
 Object.assign(cam,{x:tutSpawn[0],z:tutSpawn[1],yaw:0,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 mobs.length=0;
 const dummy=(kind,x,z,hp)=>{const e={x,z,type:0,tutKind:kind,hp,maxHp:hp,phase:Math.random()*6,spit:99,heading:Math.PI};mobs.push(e);return e};
 dummy('knife',...tutDummySpots.knife,3);
 dummy('kick',...tutDummySpots.kick,999);
 for(const [x,z] of tutTargetSpots)dummy('target',x,z,1);
 camp.tut.targets=tutTargetSpots.length;
 tutPanel();campObjective();
 campPlay([
   {from:campLook(0,9,-334,0,1,-296),to:campLook(0,5.5,-330,0,1,-300),dur:4,card:{kicker:'PRÓLOGO',title:'A ESTRADA DA VILA',sub:'Três semanas depois da evacuação, alguém precisa ir até o rádio da praça.'},sfx:()=>{sound(70,1.2,'sawtooth');sound(52,1.6,'square');campNoise(1.4,.04,0,300,.7)}},
   {from:campLook(-4.2,1.5,-322,c0(),.7,tutCrash.z+1),to:campLook(-3.6,1.3,-323.6,c0(),.7,tutCrash.z+1),dur:3.2,line:'O carro morreu a um quilômetro da Vila Víbora.',sfx:()=>campNoise(.8,.05,-.4,900,.6)},
   {from:campLook(0,1.75,-323,0,1.6,-300),to:campLook(0,1.75,-321.5,0,1.6,-290),dur:3.2,line:'Sem rádio e sem arma. Só uma faca e o que aparecer pelo caminho.'}
 ],()=>tell('PRÓLOGO · A ESTRADA DA VILA',2.2));
}
const c0=()=>tutCrash.x;
function tutAdvance(){
 const t=camp.tut,s=tutSteps[t.i];
 t.done.add(s.id);
 sound(660,.08,'triangle');sound(990,.12,'triangle');
 if(s.id!=='go')tell('✓ '+s.title.toUpperCase(),1.3);
 for(const g of tutGates)if(g.step===s.id&&!t.gateOpen[g.z]){t.gateOpen[g.z]=clock;sound(240,.18,'sawtooth')}
 t.i=Math.min(tutSteps.length-1,t.i+1);
 if(tutSteps[t.i].id==='slide')t.slid=false;
 if(tutSteps[t.i].id==='hop')t.chain=0;
 tutPanel();
 if(s.id==='go')tutArrive();
}
function tutUpdate(dt){
 const t=camp.tut;if(!t||campCut)return;
 const s=tutSteps[t.i];
 // Pulo: conta o bunny hop (pulo de novo logo depois de pousar, sem parar). Segurando o pulo,
 // o jogo já pula de novo no mesmo quadro do pouso, então o pulo novo aparece como a velocidade
 // vertical subindo de repente.
 if(jumpSpeed-t.prevJS>2){
   const speed=Math.hypot(velocityX,velocityZ),chained=!t.ground||clock-t.land<.32;
   t.chain=chained&&speed>3?t.chain+1:1;
   if(s.id==='hop'&&t.chain>1)tell('HOP ×'+t.chain,.6);
 }
 if(!t.ground&&onGround)t.land=clock;
 t.ground=onGround;t.prevJS=jumpSpeed;
 if(slideTime>0)t.slid=true;
 switch(s.id){
   case 'move':if(cam.z>-317)tutAdvance();break;
   case 'run':if(sprintBlend>.6&&Math.hypot(velocityX,velocityZ)>4.5)t.run+=dt;if(t.run>.5)tutAdvance();break;
   case 'jump':if(cam.z>tutLogZ+.6)tutAdvance();break;
   case 'knife':case 'kick':case 'gun':if(t.done.has(s.id+'!'))tutAdvance();break;
   case 'dash':if(dashTime>0)tutAdvance();break;
   case 'slide':if(cam.z>tutPoleZ+.6){if(!t.slid)tell('Passou agachado · correndo, '+tutKey('slide')+' desliza bem mais rápido',2.4);tutAdvance()}break;
   case 'hop':if(t.chain>=3)tutAdvance();break;
   case 'aim':if(aimed&&zoom>.75)t.aim+=dt;if(t.aim>.6)tutAdvance();break;
   case 'shoot':if(t.targets<=0)tutAdvance();break;
   case 'go':if(cam.z>tutSignZ-1)tutAdvance();break;
 }
 if(s.id==='slide'&&!t.slid&&!t.saidSlide&&Math.abs(cam.z-tutPoleZ)<1.2){t.saidSlide=true;tell('Corre e aperta '+tutKey('slide')+' antes do poste · ou agacha com '+tutKey('slide')+' parado',2.6)}
 // Animação da arma subindo depois de pegar no porta-malas.
 if(t.raise>0)t.raise=weaponSwap?t.raise:0;
 t.trunk=mix(t.trunk,t.done.has('gun!')?1:0,.08);
}
// Sem a arma: não atira, não mira, não joga granada, não troca nem recarrega.
function tutUnarmed(){return camp.on&&camp.tutorial&&camp.tut&&!camp.tut.armed}

// ---- Colisão ----
function tutBlocked(x,z,r){
 const R=tutRoad;
 if(x<R.x0+r||x>R.x1-r||z<R.z0+r||z>R.z1-r)return true;
 const t=camp.tut;
 if(t)for(const g of tutGates)if(!t.gateOpen[g.z]&&Math.abs(z-g.z)<.12+r)return true;
 if(Math.abs(z-tutLogZ)<.17+r&&jumpHeight<.42)return true;
 if(Math.abs(z-tutPoleZ)<.15+r&&!(slideTime>0||crouching()))return true;
 if(Math.abs(x-tutCar.x)<.95+r&&Math.abs(z-tutCar.z)<2.2+r)return true;
 if(Math.abs(x-tutCrash.x)<.9+r&&Math.abs(z-tutCrash.z)<2+r)return true;
 if(Math.abs(x-3.7)<.45+r&&Math.abs(z-tutPoleZ)<.45+r)return true;
 return false;
}

// ---- Interação e marcador ----
function tutInteractables(list){
 const s=tutStep();
 if(s&&s.id==='gun')list.push({x:tutTrunk[0],z:tutTrunk[1],r:2.3,name:'Porta-malas da viatura',desc:'Uma viatura largada no meio da estrada. Deve ter alguma coisa aí dentro.',status:'',act:tutTakeGun});
}
function tutMarkTarget(){
 const s=tutStep();if(!s)return null;
 const gate=g=>({x:0,z:tutGates.find(x=>x.step===g).z,label:'FITA'});
 switch(s.id){
   case 'move':return {x:0,z:-317,label:'SEGUE A ESTRADA'};
   case 'run':return gate('run');
   case 'jump':return {x:0,z:tutLogZ,label:'TRONCO'};
   case 'knife':return {x:tutDummySpots.knife[0],z:tutDummySpots.knife[1],label:'COBRA PRESA'};
   case 'kick':return {x:tutDummySpots.kick[0],z:tutDummySpots.kick[1],label:'COBRA NA CERCA'};
   case 'dash':return gate('dash');
   case 'slide':return {x:0,z:tutPoleZ,label:'POSTE CAÍDO'};
   case 'hop':return gate('hop');
   case 'gun':return {x:tutTrunk[0],z:tutTrunk[1],label:'PORTA-MALAS'};
   case 'aim':case 'shoot':{const e=mobs.find(m=>m.tutKind==='target');return e?{x:e.x,z:e.z,label:'ALVO'}:null}
   case 'go':return {x:0,z:tutSignZ,label:'PLACA DA VILA'};
 }
 return null;
}

// ---- Pegar a arma (cutscene curta + a pistola subindo na mão) ----
function tutTakeGun(){
 const t=camp.tut;if(!t||t.done.has('gun!'))return;
 t.done.add('gun!');
 sound(180,.3,'square');campNoise(.4,.05,.3,1200,.8);
 const [tx,tz]=tutTrunk;
 campPlay([
   {from:campLook(tx-1.4,1.8,tz-2.6,tx,.9,tz+.3),to:campLook(tx-.8,1.6,tz-1.9,tx,.9,tz+.3),dur:2.6,line:'No porta-malas: uma pistola e dois pentes. Ainda tem o cheiro de quem saiu correndo.',sfx:()=>sound(140,.25,'triangle')},
   {from:campLook(tx-.5,1.3,tz-1.6,tx,.95,tz+.2),to:campLook(tx-.4,1.2,tz-1.3,tx,1.05,tz+.1),dur:1.6,line:'Agora dá pra se defender.',sfx:()=>{sound(520,.06,'square');sound(260,.1,'triangle')}}
 ],()=>{
   t.armed=true;
   slots[active]={weapon:0,ammo:12,reserve:36,packed:false};({weapon,ammo,reserve}=slots[active]);packed=false;
   weaponSwap={index:active,elapsed:.14,swapped:true};t.raise=1;
   Object.assign(cam,{yaw:0,pitch:.02});
   tell('PISTOLA · 12 + 36',1.8);sound(555,.065,'triangle');hud();tutPanel();
 });
}

// ---- Chegada: placa → câmera sobe → capítulo I na praça ----
function tutArrive(){
 campPlay([
   {from:campLook(1.4,1.7,tutSignZ+4,0,1.6,tutSignZ-6),to:campLook(1,1.8,tutSignZ+3,0,1.7,tutSignZ-8),dur:2.8,line:'Vila Víbora. Depois da curva, a praça.',sfx:()=>campNoise(1.8,.025,0,600,.5)},
   {from:campLook(0,2.4,tutSignZ+1,0,3,tutSignZ+40),to:campLook(0,9,tutSignZ+4,0,6,tutSignZ+60),dur:3,line:'E o rádio da praça ainda chamando por alguém.',sfx:()=>campVoice(0,.04)}
 ],()=>tutFinish());
}
function tutFinish(){
 if(!camp.tutorial)return;
 camp.tutorial=false;campTutorialSeen();
 const armed=camp.tut&&camp.tut.armed;camp.tut=null;
 for(let i=mobs.length-1;i>=0;i--)if(mobs[i].tutKind)mobs.splice(i,1);
 // Chega na praça como começa o Solo: 500 pontos, pistola cheia, nada no chão.
 Object.assign(cam,{x:0,z:-15,yaw:0,pitch:.035});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 points=500;corpses.length=0;drops.length=0;
 slots[active]={weapon:0,ammo:12,reserve:36,packed:false};({weapon,ammo,reserve}=slots[active]);packed=false;
 if(!armed)weaponSwap={index:active,elapsed:.14,swapped:true};
 hp=maxHP;stamina=100;camp.started=clock;
 // No Solo o tutorial acaba aqui: a campanha desliga e a partida segue como o Solo de sempre.
 if(camp.soloTutorial){camp=campFresh(false);document.body.classList.remove('campaign');tutPanel();hud();campHud();campObjective();campSyncLabels();tell('ONDA 01',2);return}
 tutPanel();hud();campHud();campObjective();
 campPlayOpening();
}
function tutSkip(){
 if(!camp.on||!camp.tutorial)return;
 if(campCut){campCut=null;document.body.classList.remove('cutscene');$('campCutLine').classList.remove('on');$('campCard').classList.remove('on')}
 tutFinish();
}

// ---- Painel com a lista de passos ----
function tutPanel(){
 const el=$('tutPanel');
 document.body.classList.toggle('tutorial',!!(camp.on&&camp.tutorial));
 document.body.classList.toggle('tut-unarmed',tutUnarmed());
 if(!camp.on||!camp.tutorial||!camp.tut){el.hidden=true;return}
 el.hidden=false;
 const t=camp.tut,cur=tutSteps[t.i];
 el.innerHTML='<small>PRÓLOGO · TUTORIAL</small><ol>'+tutSteps.filter(s=>s.id!=='go').map((s,i)=>{
   const state=t.done.has(s.id)?'done':i===t.i?'now':'';
   return '<li class="'+state+'">'+(state==='done'?'✓':state==='now'?'▸':'·')+' '+s.title+'</li>';
 }).join('')+'</ol><p><b></b><kbd></kbd><span></span></p><em>Já sabe jogar? Pausa e escolhe "Pular tutorial".</em>';
 el.querySelector('b').textContent=cur.title;
 const k=cur.keys();el.querySelector('kbd').textContent=k;el.querySelector('kbd').hidden=!k;
 el.querySelector('span').textContent=cur.hint;
}

// ---- Desenho e luzes ----
function tutDraw(){
 const t=camp.tut;if(!t)return;
 // Fitas de isolamento (zebradas; arrebentadas quando o passo termina).
 for(const g of tutGates){
   box(-4.05,0,g.z,.3,.9,.3,'d86a20');box(4.05,0,g.z,.3,.9,.3,'d86a20');box(-4.05,.55,g.z,.32,.1,.32,'e8e8e8');box(4.05,.55,g.z,.32,.1,.32,'e8e8e8');
   const opened=t.gateOpen[g.z];
   for(const h of [.82,1.12]){
     if(!opened){
       for(let k=0;k<12;k++){const x0=-3.9+k*.65,x1=x0+.65,sag=Math.sin((k+.5)/12*Math.PI)*.08+Math.sin(clock*2+k+g.z)*.012;
         face([[x0,h-sag,g.z],[x1,h-sag,g.z],[x1,h-sag-.08,g.z],[x0,h-sag-.08,g.z]],k%2?'e8c838':'1a1a1a',1)}
     }else{
       const fall=Math.min(1,(clock-opened)*2.4);
       for(const s of [-1,1]){const ax=s*3.9,ex=s*(3.9-.9),ey=h-.75*fall;
         face([[ax,h,g.z],[ex,ey,g.z+.15*fall],[ex,ey-.08,g.z+.15*fall],[ax,h-.08,g.z]],'e8c838',.9)}
     }
   }
 }
 // Cordas das cobras de treino.
 for(const e of mobs){
   if(!e.tutKind)continue;
   const sx=e.x+(e.tutKind==='kick'?0:.7),sz=e.tutKind==='kick'?e.z+.2:e.z;
   if(e.tutKind!=='kick'||!e.kicked)for(let k=0;k<4;k++){const u=k/4,v=(k+1)/4;
     face([[mix(sx,e.x,u),mix(.9,.35,u),mix(sz,e.z,u)],[mix(sx,e.x,v),mix(.9,.35,v),mix(sz,e.z,v)],[mix(sx,e.x,v),mix(.95,.4,v),mix(sz,e.z,v)],[mix(sx,e.x,u),mix(.95,.4,u),mix(sz,e.z,u)]],'b8a070',1)}
 }
 // Giroflex da viatura e porta-malas abrindo.
 const p=tutCar,blink=Math.sin(clock*7)>0;
 box(p.x-.35,1.56,p.z+.3,.6,.12,.3,blink?'ff2a3a':'5a1018');box(p.x+.35,1.56,p.z+.3,.6,.12,.3,blink?'2a3a9a':'3050ff');
 const a=t.trunk*1.25,hx=p.x,hy=.95,hz=p.z-1.4;
 face([[hx-.9,hy,hz],[hx+.9,hy,hz],[hx+.9,hy+Math.sin(a)*.9,hz-Math.cos(a)*.9],[hx-.9,hy+Math.sin(a)*.9,hz-Math.cos(a)*.9]],'1c1c24',1);
 if(!t.done.has('gun!')&&Math.sin(clock*4)>0)blob(tutTrunk[0],1.0,tutTrunk[1]+.6,.1,.05,.1,'ffe08a',5,2);
 // Fumaça do carro batido.
 for(let k=0;k<5;k++){const u=(clock*.35+k/5)%1;blob(tutCrash.x+Math.sin(k*2+clock*.5)*.3,1.2+u*3.2,tutCrash.z+1.8+u*.6,.3+u*.6,.25+u*.5,.3+u*.6,u>.6?'3a3a3e':'4a4a50',6,3)}
}
function tutLights(add){
 const near=tutLamps.map(([x,z])=>({x,z,d:Math.hypot(x-cam.x,z-cam.z)})).sort((a,b)=>a.d-b.d).slice(0,3);
 for(const l of near)add(l.x-Math.sign(l.x)*.95,3.8,l.z,'ffd8a0',8,.7+.18*Math.sin(clock*13+l.z)*(Math.sin(clock*1.3+l.z)>.8?1:0));
 if(Math.hypot(cam.x-tutCrash.x,cam.z-tutCrash.z)<20)add(tutCrash.x,.7,tutCrash.z+3,'fff0c0',6,.8);
 if(Math.abs(cam.z-tutCar.z)<28){const blue=Math.sin(clock*7)<=0;add(tutCar.x,1.8,tutCar.z+.3,blue?'3050ff':'ff2030',6,.85)}
 if(Math.abs(cam.z-tutSignZ)<24)add(0,3,tutSignZ+.2,'c8e0ff',5,.5);
}
function campaignFaces(){return camp.on&&camp.tutorial?tutFaces:cryptFaces}

// ---- Ganchos ----
function installTutorialHooks(wrapG){
 $('arena').insertAdjacentHTML('beforeend','<div id="tutPanel" hidden aria-live="polite"></div>');
 const after=$('quitBtn')||$('campBtn');
 after.insertAdjacentHTML('afterend','<button id="tutSkipBtn" type="button" hidden>Pular tutorial</button>');
 $('tutSkipBtn').onclick=()=>{tutSkip();start()};
 buildTutorial();
 wrapG('setMode',orig=>function(m){const r=orig.apply(this,arguments);$('tutSkipBtn').hidden=!(m==='paused'&&camp.on&&camp.tutorial);tutPanel();return r});
 // Cobras de treino: ficam paradas olhando pra ti; o chute arremessa, a faca e as balas matam.
 wrapG('chase',orig=>function(e,dt){
   if(!e.tutKind)return orig.apply(this,arguments);
   settle(e,dt);
   if(e.shove>0){const a=Math.min(e.shove,dt*10);move(e,e.pushX*a,e.pushZ*a,.4);e.shove-=a;
     if(e.tutKind==='kick'&&!e.kicked){e.kicked=true;e.kickT=.7;camp.tut?.done.add('kick!')}}
   if(e.kicked&&(e.kickT-=dt)<=0){tutKill(e,null);return}
   let want=Math.atan2(cam.x-e.x,cam.z-e.z),d=want-e.heading;d=Math.atan2(Math.sin(d),Math.cos(d));
   e.heading+=d*Math.min(1,dt*2.5);
   if(Math.hypot(cam.x-e.x,cam.z-e.z)<3&&Math.random()<dt*.6)sound(260+Math.random()*80,.18,'sawtooth');
 });
 wrapG('damage',orig=>function(e,qty,instant,sniper,origin,impact){
   if(!e||!e.tutKind)return orig.apply(this,arguments);
   if(bloodEnabled&&impact)emitBlood(e,impact);
   if(e.tutKind==='kick'){if(!e.kicked&&!camp.tut?.saidKick){camp.tut.saidKick=true;tell('Essa é pro chute · '+tutKey('kick'),1.6)}return false}
   e.hp-=instant?e.hp:qty;
   if(e.hp>0)return false;
   if(e.tutKind==='knife')camp.tut?.done.add('knife!');
   tutKill(e,impact);
   return true;
 });
 for(const name of ['fire','toss','reload','equipSlot'])wrapG(name,orig=>function(){if(tutUnarmed()){if(name==='fire'&&arguments[0])tell('Ainda sem arma · '+tutKey('knife')+' faca, '+tutKey('kick')+' chute',1.2);return}return orig.apply(this,arguments)});
 wrapG('update',orig=>function(dt){if(tutUnarmed()){aimed=false;held=false;touchFire=false}return orig.apply(this,arguments)});
 wrapG('updateWeaponSwap',orig=>function(dt){return orig.call(this,camp.on&&camp.tut&&camp.tut.raise?dt*.3:dt)});
 // Sem arma na mão: só a faca e a perna aparecem.
 wrapG('drawWeapon',orig=>function(){
   if(!tutUnarmed())return orig.apply(this,arguments);
   const geom=[];layer=geom;
   if(knifeTime>0){drawKnife();return}
   if(bootTime>0){drawLeg();projectLayer(geom)}
 });
}
function tutKill(e,impact){
 const i=mobs.indexOf(e);if(i<0)return;
 mobs.splice(i,1);addCorpse(e,impact);
 sound(180,.16,'triangle');sound(860,.24,'sine');showHit?.(true);
 if(e.tutKind==='target'&&camp.tut){camp.tut.targets--;if(camp.tut.targets>0)tell('Faltam '+camp.tut.targets,.9)}
}
