'use strict';
// Modo história (1.27): o caminho pela vila. A Naja larga a chave velha; cada lugar trancado tem um chefe,
// e cada chefe dá um dente novo pra chave. Com os quatro dentes, a chave abre o alçapão da masmorra.
//  0 · chave velha (Naja, na praça) → abre a Capela e o Pack-a-Punch
//  1 · Posto (sudeste): crocodilo radioativo
//  2 · rua leste: o ninho da Mãe-Saltante e o enxame de filhotes
//  3 · Escola (sudoeste): a cobra-cérebro
// Entre um chefe e o próximo lugar: respiro e duas ondas (campaign.js). Os chefes novos ficam em
// campaign/path-bosses.js e os modelos deles em campaign/boss-models.js.

const campPathSteps=[
 {id:'croc',door:'Posto',x:12.3,z:-16.5,mark:[13.6,-16.5],place:'o Posto',at:'no Posto',where:'POSTO · SUDESTE',
   seek:'Chave: abre o portão do Posto, a sudeste da praça',
   fight:'Atira quando ele abrir a boca · sai do lodo verde',
   radio:['RÁDIO · …kshh… o tanque do posto vazou faz semanas. Tem uma coisa enorme morando naquele lodo verde.','A chave velha tem o desenho de uma bomba de gasolina. Serve no portão do Posto.']},
 {id:'ninho',door:null,x:17.6,z:-1.8,mark:[17.6,-1.8],place:'o ninho, na rua leste',at:'no ninho, na rua leste',where:'RUA LESTE',
   seek:'Chave: abre a grade do ninho, na rua leste',
   fight:'Faz ela errar o salto e atira enquanto ela está presa · cuidado com os filhotes',
   radio:['RÁDIO · …tum… tum… a grade do ninho na rua leste tem a mesma fechadura da chave.','O dente do Posto encaixou. A chave agora abre a grade do ninho.']},
 {id:'cerebro',door:'Escola',x:-12.3,z:-16.5,mark:[-13.6,-16.5],place:'a Escola',at:'na Escola',where:'ESCOLA · SUDOESTE',
   seek:'Chave: abre o portão da Escola, a sudoeste da praça',
   fight:'Ela aprende pra que lado tu foge · muda o jeito de desviar e pula a onda',
   radio:['RÁDIO · …a voz que imitava a gente vinha da Escola. Do laboratório. Ela não imita mais: ela aprende.','Com três dentes, a chave abre o portão da Escola.']}
];
const campPathStep=()=>campPathSteps[camp.step]||null;
function campPathNextPlace(){const s=campPathStep();return s?s.place:'o alçapão'}
function campPathObjective(){const s=campPathStep();return s?s.seek:'A chave está completa · o alçapão perto da fonte, na praça'}
function campPathFightHint(){
 if(camp.current==='voz')return 'Acha o rádio que é a cobra (chega perto) e ataca quando ela sair';
 const s=campPathSteps.find(x=>x.id===camp.current);return s?s.fight:'';
}
// Quando as ondas param: o rádio diz pra onde ir e a câmera mostra o lugar.
function campPathSeek(){
 const s=campPathStep();if(!s)return;
 for(const line of s.radio)campSay(line,6);
 tell('A CHAVE · '+s.where,3);
 campPlayPathReveal(s);
}
// Portões da vila na história: trancados, e só a chave abre o do próximo chefe (de graça).
function campPathDoorOffer(site,o){
 if(site.open>=1||site.opening||camp.tutorial)return;
 if(site.name!=='Posto'&&site.name!=='Escola'&&site.name!=='Beco')return;
 const s=campPathStep();
 if(s&&s.door===site.name&&camp.stage==='seek'){
   o.cost=0;o.name='Portão · '+site.name+' · usar a chave';o.desc='A chave encaixa. O chefe deste lugar dá o próximo dente.';o.status='';
   return;
 }
 o.status=site.name==='Beco'?'Trancado com corrente':camp.key<1?'Trancado · precisa da chave da Naja':'Trancado · a chave ainda não serve aqui';
}
function campPathFixtureOpened(site){
 const s=campPathStep();
 if(s&&s.door&&site.name===s.door&&site.opening&&camp.stage==='seek'){
   sound(900,.08,'square');sound(300,.2,'triangle');
   campStartEncounter(s.id);
 }
}
function campPathInteractables(list){
 const s=campPathStep();
 if(s&&!s.door&&camp.stage==='seek')list.push({x:s.mark[0],z:s.mark[1],r:2.6,name:'Grade do ninho',desc:'A chave abre a grade. Lá dentro, a Mãe-Saltante e os filhotes.',status:'',act:()=>campStartEncounter(s.id)});
}
// ---- A chave velha da Naja ----
function campPathDropKey(){
 const at=camp.najaAt||{x:0,z:-6};
 let x=at.x,z=at.z;if(blocked(x,z,.4)){x=0;z=-6}
 camp.keyDrop={x,z};camp.stage='key';
 campSay('RÁDIO · …uma chave. Ela tinha uma chave presa na coroa. Pega.',4.5);
 tell('A NAJA LARGOU UMA CHAVE',2.6);
 campObjective();
}
function campPathUpdate(dt){
 if(camp.stage==='key'&&camp.keyDrop&&Math.hypot(cam.x-camp.keyDrop.x,cam.z-camp.keyDrop.z)<1.4){
   camp.keyDrop=null;camp.key=1;
   const chapel=doors.find(d=>d.name==='Capela');if(chapel&&chapel.open<1)chapel.opening=true;
   sound(660,.25,'triangle');sound(990,.35,'triangle');sound(1320,.5,'sine');
   tell('CHAVE VELHA · a Capela e o Pack-a-Punch abriram',3.4);
   campSay('A chave abriu o portão da Capela. O Pack-a-Punch e as alas do castelo destravaram.',6);
   campSay('Ela tem espaço pra mais três dentes. Cada coisa grande desta vila guarda um.',6);
   camp.stage='respite';camp.respite=campRespite;
   campHud();campObjective();hud();campPlayKeyChapter();
 }
 campPathBossesUpdate(dt);
}
function campPathBossDone(id){
 camp.key=Math.min(4,camp.key+1);camp.step++;
 tell('DENTE NOVO NA CHAVE ('+camp.key+'/4)',3.2);
 sound(660,.25,'triangle');sound(990,.35,'triangle');sound(1320,.5,'sine');
 campHud();
 if(camp.key>=4&&!camp.cryptOpen){
   camp.cryptOpen=true;
   campSay('A chave está completa. O alçapão perto da fonte, na praça, tem a mesma fechadura. Lá embaixo as ondas esperam.',6.5);
   camp.cryptChapterDue=true;
 }else{const s=campPathStep();if(s)campSay('RÁDIO · O dente encaixou. Agora a chave abre '+s.place+'.',5)}
}
// ---- Desenho e luzes ----
function campDrawKey(x,y,z,spin,col='f2c94c'){
 const a=spin,c=Math.cos(a),s=Math.sin(a),P=(u,v)=>[x+u*c,y+v,z+u*s];
 // Argola, haste e dentes, de frente pra câmera girando.
 for(let i=0;i<10;i++){const t0=i*TAU/10,t1=(i+1)*TAU/10;face([P(-.32+Math.cos(t0)*.16,Math.sin(t0)*.16),P(-.32+Math.cos(t1)*.16,Math.sin(t1)*.16),P(-.32+Math.cos(t1)*.1,Math.sin(t1)*.1),P(-.32+Math.cos(t0)*.1,Math.sin(t0)*.1)],col,1.1)}
 face([P(-.17,.03),P(.34,.03),P(.34,-.03),P(-.17,-.03)],col,1.1);
 for(const u of [.16,.28])face([P(u,-.03),P(u+.06,-.03),P(u+.06,-.12),P(u,-.12)],col,1.1);
}
function campDrawPath(){
 if(camp.keyDrop){
   const {x,z}=camp.keyDrop,y=floorHeight(x,z)+.9+Math.sin(clock*2.4)*.12;
   campDrawKey(x,y,z,clock*1.8);
   for(let k=0;k<5;k++){const h=1.4+k*1.2;face([[x-.05,h,z],[x+.05,h,z],[x+.05,h+.9,z],[x-.05,h+.9,z]],'ffe08a',.75-k*.12)}
 }
 const s=campPathStep();
 if(s&&camp.stage==='seek'){
   const [x,z]=s.mark,blink=Math.sin(clock*5)>0;
   if(!s.door){box(x,0,z,.12,3.2,.12,'6a6a72');box(x,3.2,z,.9,.05,.05,'8a8a92')}
   blob(x,3.35,z,.16,.16,.16,blink?'ffd25a':'5a4a3a',6,3);
   campDrawKey(x,2.6,z,clock*1.4,'ffd25a');
   for(let k=0;k<6;k++){const h=3.5+k*1.4;face([[x-.06,h,z],[x+.06,h,z],[x+.06,h+1,z],[x-.06,h+1,z]],'ffe08a',.7-k*.09)}
 }
 campDrawPathBosses();
}
function campPathLights(add){
 if(camp.keyDrop)add(camp.keyDrop.x,1.2,camp.keyDrop.z,'ffd27a',4,.8+.2*Math.sin(clock*5));
 const s=campPathStep();
 if(s&&camp.stage==='seek')add(s.mark[0],3,s.mark[1],'ffd25a',5,.6+.4*Math.sin(clock*6));
 campPathBossLights(add);
}
