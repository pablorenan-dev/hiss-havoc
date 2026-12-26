'use strict';
// (1.34) Duas cenas novas da campanha.
// 1) A Pack-a-Punch da praça fica apagada até a Naja Rainha cair. Depois da morte dela, uma cena mostra a
//    máquina ligando (estalo, faíscas, as luzes piscando e acendendo, um tranco grave).
// 2) Com as 6 gravações, ao sair da masmorra no adro, aparece um toca-fitas ao lado do Necronomicon. Tocar a fita
//    acorda o ritual vermelho: o portão do castelo fecha com grades de sangue, vem uma onda de cobras vermelhas e
//    é preciso matar 66. No fim, a Adaga do Drácula (a mesma do Solo) sobe do meio do círculo e fica pra pegar com E.

// ---- 1) Pack-a-Punch ligando ----
const papSeal={x:0,z:29.3};
function papSealLit(){
 if(!camp.on)return 1;
 if(!camp.najaDown)return 0;
 if(camp.papOnAt===undefined)return 1;          // jogo carregado depois da Naja: já acesa
 const t=clock-camp.papOnAt;
 if(t<0)return 0;
 if(t>1.4)return 1;
 return Math.sin(t*38)>.1-t*.4?1:0;              // pisca cada vez mais até firmar
}
function papDrawSeal(){
 if(!camp.on||camp.space||camp.inCrypt)return;
 if(Math.hypot(cam.x-papSeal.x,cam.z-papSeal.z)>40)return;
 const lit=papSealLit();if(lit>=1)return;
 // Apagada: as três luzes e a lâmpada do lado ficam escuras por cima das coloridas.
 const {x,z}=papSeal,fz=z-.625;
 face([[x-.51,.12,z-.485],[x+.51,.12,z-.485],[x+.51,2.29,z-.485],[x-.51,2.29,z-.485]],'2a3048',1);
 for(let n=0;n<3;n++){const cx=x+(n-1)*.24;face([[cx-.065,1.69,fz],[cx+.065,1.69,fz],[cx+.065,1.99,fz],[cx-.065,1.99,fz]],'1c2230',1)}
 face([[x+.265,1.18,fz+.05],[x+.395,1.18,fz+.05],[x+.395,1.41,fz+.05],[x+.265,1.41,fz+.05]],'2a2a26',1);
 face([[x-.43,1.61,fz+.06],[x+.43,1.61,fz+.06],[x+.43,2.2,fz+.06],[x-.43,2.2,fz+.06]],'141824',1);
}
function papPowerCut(){
 const {x,z}=papSeal,fz=z-.6;
 camp.papOnAt=clock+99;
 campPlay([
   {from:campLook(x-3.4,2,z-5.4,x,1.6,z),to:campLook(x-1.6,1.85,z-3.6,x,1.7,z),dur:1.4,sfx:()=>{sfxNamed('switch',.8,.8)||sound(220,.08,'square')}},
   {from:campLook(x-1.6,1.85,z-3.6,x,1.7,z),to:campLook(x-.9,1.8,z-2.7,x,1.75,z),dur:2.8,shake:.015,sfx:()=>{
     camp.papOnAt=clock+.25;
     for(let k=0;k<3;k++)setTimeout(()=>{if(camp.on){sfxNamed('zap',.55,1+k*.15)||sound(900,.05,'sawtooth')}},250+k*260);
     setTimeout(()=>{if(!camp.on)return;sfxNamed('bigboom',.75,1.25);sfxNamed('machine',.95,.85);sfxNamed('chime',.7,.75);sound(65,1.2,'sawtooth');addPunch(.04,.02,.02);
       fx.push({x,y:1.8,z:fz,t:.6,life:.6,r:1.4,color:'9ab8ff',ring:true});
       for(let i=0;i<22;i++){const a=Math.random()*TAU;motes.push({x:x+(Math.random()-.5)*.8,y:1.7+Math.random()*.5,z:fz,vx:Math.cos(a)*2,vy:1.5+Math.random()*2.5,vz:-1-Math.random()*2,t:0,life:.6+Math.random()*.5,size:.035,color:Math.random()<.5?'cfe0ff':'ffe08a',grav:7})}
     },1150)}},
   {from:campLook(x-.9,1.8,z-2.7,x,1.75,z),dur:.9}
 ]);
}

// ---- 2) Toca-fitas, ritual vermelho e a adaga ----
const tapeDeck={x:1.5,z:54.5},tapeNeed=66;
function tapeAll(){return camp.tapes&&camp.tapes.size>=campTapes.length}
function tapeDeckCut(){
 const S=scState();S.deckAt=clock+1.1;
 const {x,z}=tapeDeck;
 campPlay([
   {from:campLook(x-1.2,1.7,z-3.4,x-.6,.3,z),to:campLook(x-.5,1.2,z-2.2,x-.4,.3,z),dur:2.6,sfx:()=>{campStatic(.9,.05);sound(70,1.6,'sawtooth')}},
   {from:campLook(x+.3,.75,z-1.1,x,.3,z),to:campLook(x+.15,.6,z-.85,x,.32,z),dur:1.8,sfx:()=>{sfxNamed('click',.7,.9)||sound(1400,.04,'square')}}
 ]);
}
function tapeStart(){
 const S=scState();if(S.tapeRitual)return;
 S.tapeRitual={at:clock,k0:kills,done:false,spawnCd:2.4};
 S.tapeBars=clock;
 for(const m of [...mobs])if(!m.boss&&!m.castle){mobs.splice(mobs.indexOf(m),1)}
 redWave=true;$('arena').classList.add('red-wave');
 campStatic(1.4,.06);sfxNamed('click',.8,.8);
 const [cx,cz]=ritualCenter;
 campPlay([
   // (1.35) o toca-fitas solta uma gravação ao contrário (voz grave invertida, com eco e chiado de fita gasta)
   {from:campLook(tapeDeck.x-.8,1.2,tapeDeck.z-1.8,tapeDeck.x,.3,tapeDeck.z),to:campLook(tapeDeck.x-.5,.9,tapeDeck.z-1.2,tapeDeck.x,.3,tapeDeck.z),dur:3.4,sfx:()=>{sfxNamed('backmask',1,1,tapeDeck.x,tapeDeck.z);sfxNamed('tapehiss',.5,.8)}},
   {from:campLook(cx+7,3.2,cz-7,cx,.2,cz),to:campLook(cx-7,3.2,cz-7,cx,.2,cz),dur:3.2,shake:.008},
   {from:campLook(tapeDeck.x+.6,.7,tapeDeck.z-.9,tapeDeck.x,.35,tapeDeck.z),to:campLook(tapeDeck.x+.4,.6,tapeDeck.z-.6,tapeDeck.x,.35,tapeDeck.z),dur:2.2,shake:.012,sfx:()=>campStatic(1.2,.05)},
   {from:campLook(9,7,49,cx,0,cz),to:campLook(-6,6,50,cx,0,cz),dur:2.8,shake:.02,sfx:()=>{sfxCampAt('ritual',cx,cz);sfxNamed('gong',.8,.5);sound(55,2,'sawtooth')}},
   {from:campLook(0,2.4,57,0,2.2,63.8),to:campLook(0,2.2,58.6,0,2.2,63.8),dur:1.8,sfx:()=>{sfxNamed('gate',.8,.6);sfxNamed('chain',.6,.8)}}
 ],()=>campObjective());
}
function tapeProgress(S){return Math.min(tapeNeed,kills-S.tapeRitual.k0)}
function tapeTick(dt){
 if(!camp.on||!camp.sc)return;
 const S=camp.sc;
 // A cena do toca-fitas: com as 6 gravações e de volta no adro, assim que não tiver outra cena tocando.
 if(tapeAll()&&S.toCastle&&!S.deckAt&&!camp.inCrypt&&!camp.space&&!campCut&&!camp.stairs&&mode==='live')tapeDeckCut();
 // Pack-a-Punch: a cena entra quando a cena da morte da Naja acaba.
 if(camp.papCutDue&&!campCut&&mode==='live'&&!camp.space&&!camp.inCrypt){camp.papCutDue=false;papPowerCut()}
 const R=S.tapeRitual;if(!R||R.done||campCut)return;
 if(mode!=='live')return;
 if(tapeProgress(S)>=tapeNeed){tapeFinish(S);return}
 // Cobras vermelhas, muitas de uma vez, até fechar a conta.
 const alive=mobs.filter(m=>!m.boss&&!m.castle).length,left=tapeNeed-tapeProgress(S);
 if((R.spawnCd-=dt)<=0&&alive<Math.min(18,left)){
   if(tapeRise())R.spawnCd=.38+Math.random()*.2;else R.spawnCd=.15;
 }
}
// As cobras do ritual sobem do sangue, na beira do círculo, longe o bastante do jogador.
function tapeRise(){
 const [cx,cz]=ritualCenter;
 for(let k=0;k<12;k++){
  const a=Math.random()*TAU,r=ritualRadius*(.75+Math.random()*.5),x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;
  if(Math.hypot(x-cam.x,z-cam.z)<4.5||blocked(x,z,.6)||mobs.some(e=>Math.hypot(x-e.x,z-e.z)<1.4))continue;
  const hp=Math.round(snakeHealth(redId,round)*.8*2)/2;
  mobs.push({x,z,type:redId,hp,maxHp:hp,elite:false,phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock,tapeRitual:true});
  fx.push({x,y:.1,z,t:.5,life:.5,r:1.1,color:'a01020',ring:true});
  if(Math.random()<.35)sfxNamed('growl',.35,.9+Math.random()*.2,x,z);
  return true;
 }
 return false;
}
function tapeFinish(S){
 const R=S.tapeRitual;R.done=true;S.tapeBars=-clock;
 redWave=false;$('arena').classList.remove('red-wave');
 const [cx,cz]=ritualCenter;
 campPlay([
   {from:campLook(cx+5,3.2,cz-6,cx,1.2,cz),to:campLook(cx+3,2.4,cz-4.2,cx,1.4,cz),dur:3.4,shake:.025,sfx:()=>{
     S.daggerAt=clock+.5;sfxCampAt('ritual',cx,cz);sfxNamed('gong',.9,.4);sound(48,2.4,'sawtooth');
     setTimeout(()=>{if(camp.on){sfxNamed('bellring',.7,.7);fx.push({x:cx,y:.3,z:cz,t:1,life:1,r:4,color:'ff2a4a',ring:true})}},1600)}},
   {from:campLook(cx+1.6,1.6,cz-2.2,cx,1.5,cz),dur:1.4}
 ],()=>{campObjective();
   // (1.36) se o portão ainda estava fechado, quem abre é o fim do ritual das 66
   if(typeof castleGate!=='undefined'&&castleGate&&castleGate.open<1&&!castleGate.opening&&S.book){ritualSouls=ritualNeed()-1;absorbSoul()}});
}
function tapeDaggerPos(S){
 const [cx,cz]=ritualCenter,u=clamp((clock-S.daggerAt)/2.2,0,1),e=1-(1-u)*(1-u);
 return {x:cx,y:mix(-1.2,1.15,e)+(u>=1?Math.sin(clock*1.8)*.06:0),z:cz,spin:clock*1.4};
}
function tapeTakeDagger(){
 const S=scState();if(S.daggerTaken)return;
 S.daggerTaken=true;grantPerk(daggerId);
 sfxNamed('reward',.7,.8);sfxNamed('blade',.7,.9);sound(330,.4,'triangle');addPunch(.02,.02,0);
 campHud();campObjective();
}

// ---- Desenho ----
function tapeDrawDeck(S){
 // (1.36) Antes subia do chão. Agora uma fumaça se forma no lugar, fica densa e, quando ela se desfaz, o toca-fitas
 // já está ali (aparece no meio da fumaça mais grossa).
 const {x,z}=tapeDeck,t=clock-S.deckAt;
 if(t>-1.1&&t<1.4){
   const k=t<.3?clamp((t+1.1)/1.4,0,1):clamp(1-(t-.3)/1.1,0,1);
   for(let i=0;i<14;i++){const a=i*2.39+clock*(.6+i%3*.2),r=(.18+.35*k)*(1+.25*Math.sin(clock*2+i)),yy=.12+((i*.37+clock*.35)%1)*(.5+.6*k);
     const s=(.12+.16*k)*(.7+.3*Math.sin(i+clock*3));blob(x+Math.cos(a)*r,yy,z+Math.sin(a)*r*.7,s,s*.8,s,i%3?'5a5462':'3e3a48',6,3)}
   if(t>.2&&t<.35&&!S.deckPuff){S.deckPuff=true;sfxNamed('whoosh',.5,.7,x,z);sfxNamed('magic',.4,.6,x,z)}
 }
 if(t<.3)return;
 const u=1,y=0,W=.78,H=.4,D=.2,fz=z-D/2-.002,playing=!!S.tapeRitual&&!S.tapeRitual.done;
 box(x,y,z,W,H,D,'2a2a32');box(x,y+H,z,W*.92,.02,D*.9,'8a8c94');
 for(const s of [-1,1])box(x+s*W*.36,y+H+.02,z,.04,.1,.04,'5a5c64');box(x,y+H+.1,z,W*.76,.035,.04,'3a3a42');   // alça
 box(x+W*.3,y+H+.12,z+.05,.012,.42,.012,'b8b8c0');                                                        // antena
 for(const s of [-1,1]){const sx=x+s*W*.3,sy=y+H*.48,r=.13;
   const ring=(rr,col,dz)=>{const p=[];for(let i=0;i<10;i++){const a=i*TAU/10;p.push([sx+Math.cos(a)*rr,sy+Math.sin(a)*rr,fz-dz])}face(p,col,1)};
   ring(r,'4a4a52',.001);ring(r*.82,'15151a',.003);ring(r*.32,playing&&Math.sin(clock*18)>0?'3a3a44':'2a2a32',.005)}
 // fita na janela do meio
 const wx=x,wy=y+H*.52;
 face([[wx-.11,wy-.07,fz-.001],[wx+.11,wy-.07,fz-.001],[wx+.11,wy+.07,fz-.001],[wx-.11,wy+.07,fz-.001]],'0e0e12',1);
 face([[wx-.1,wy+.025,fz-.002],[wx+.1,wy+.025,fz-.002],[wx+.1,wy+.06,fz-.002],[wx-.1,wy+.06,fz-.002]],'e8dcc0',1);
 face([[wx-.1,wy+.04,fz-.003],[wx+.1,wy+.04,fz-.003],[wx+.1,wy+.048,fz-.003],[wx-.1,wy+.048,fz-.003]],'b8302a',1);
 for(const s of [-1,1]){const rx=wx+s*.05,ry=wy-.02,spin=playing?clock*6:0;
   for(let k=0;k<4;k++){const a=k*TAU/4+spin;face([[rx,ry,fz-.004],[rx+Math.cos(a)*.022,ry+Math.sin(a)*.022,fz-.004],[rx+Math.cos(a+.5)*.022,ry+Math.sin(a+.5)*.022,fz-.004]],'e8e8ec',1)}}
 // teclas e a luz
 for(let k=0;k<5;k++)box(x-.12+k*.06,y+H,z-.05,.045,.025,.05,k===0?'b8241e':'1a1a20');
 const led=playing?(Math.sin(clock*8)>0?'ff3a30':'5a1a1a'):'5a1a1a';
 face([[x+.14,y+.06,fz-.001],[x+.18,y+.06,fz-.001],[x+.18,y+.09,fz-.001],[x+.14,y+.09,fz-.001]],led,1);
}
function tapeDrawBars(S){
 if(!S.tapeBars)return;
 const up=S.tapeBars>0?clamp((clock-S.tapeBars)/1.1,0,1):1-clamp((clock+S.tapeBars)/1.4,0,1);if(up<=0)return;
 const h=4.6*up,z=63.6;
 for(let i=0;i<9;i++){const bx=-3.6+i*.9,w=Math.sin(clock*3+i)*.03;
   face([[bx-.09,0,z],[bx+.09,0,z],[bx+.09+w,h,z],[bx-.09+w,h,z]],i%2?'8a0a18':'a01020',1);
   if(up>=1)for(let d=0;d<2;d++){const dy=((clock*1.3+i*.37+d*.5)%1)*h;face([[bx-.04,h-dy,z-.02],[bx+.04,h-dy,z-.02],[bx+.04,h-dy-.18,z-.02],[bx-.04,h-dy-.18,z-.02]],'ff2a3a',1)}}
 face([[-4,h-.12,z-.01],[4,h-.12,z-.01],[4,h,z-.01],[-4,h,z-.01]],'5a0410',1);
}
function tapeDrawDagger(S){
 if(!S.daggerAt||S.daggerTaken||clock<S.daggerAt)return;
 const p=tapeDaggerPos(S);
 // Lâmina vermelha com fio claro, guarda dourada e cabo escuro, de ponta pra baixo; dois planos cruzados
 // pra nunca sumir de lado enquanto gira.
 for(const off of [0,Math.PI/2]){
   const c=Math.cos(p.spin+off),s=Math.sin(p.spin+off),P=(u,v)=>[p.x+c*v,p.y+u,p.z+s*v];
   face([P(.02,-.05),P(.02,.05),P(-.5,.012),P(-.62,0),P(-.5,-.012)],'b3122e',1.1);
   face([P(.02,0),P(.02,.03),P(-.55,.004),P(-.62,0)],'ff5a6a',1);
   face([P(.02,-.18),P(.02,.18),P(.07,.18),P(.07,-.18)],'d8a23a',1.1);
   face([P(.07,-.03),P(.07,.03),P(.3,.03),P(.3,-.03)],'3a1a20',1);
 }
 blob(p.x,p.y+.34,p.z,.045,.045,.045,'d8a23a',6,3);
}
function tapeDrawCourt(S){
 if(S.deckAt&&clock>=S.deckAt-1.1)tapeDrawDeck(S);
 tapeDrawBars(S);tapeDrawDagger(S);
}
function tapeLights(add){
 const S=camp.sc;if(!S||camp.space||camp.inCrypt)return;
 if(S.tapeRitual&&!S.tapeRitual.done){add(ritualCenter[0],1.2,ritualCenter[1],'ff1830',12,.5+.25*Math.sin(clock*5));add(0,2.4,63,'ff2030',7,.6)}
 if(S.daggerAt&&!S.daggerTaken&&clock>=S.daggerAt)add(ritualCenter[0],1.4,ritualCenter[1],'ff3048',5,.9+.2*Math.sin(clock*3));
 if(S.deckAt&&clock>=S.deckAt)add(tapeDeck.x,.6,tapeDeck.z-.4,S.tapeRitual&&!S.tapeRitual.done?'ff3a30':'b03030',2.6,.5);
}

function installTapeRitualHooks(wrapG){
 wrapG('update',orig=>function(dt){const r=orig.apply(this,arguments);try{tapeTick(dt)}catch(e){console.error(e)}return r});
 wrapG('campaignHoldsWaves',orig=>function(){const S=camp.sc;if(camp.on&&S&&S.tapeRitual&&!S.tapeRitual.done)return true;return orig.apply(this,arguments)});
 wrapG('scDrawCourt',orig=>function(S){const r=orig.apply(this,arguments);if(S)tapeDrawCourt(S);return r});
 wrapG('scCourtLights',orig=>function(add){const r=orig.apply(this,arguments);tapeLights(add);return r});
 wrapG('scEnterCastle',orig=>function(){const S=camp.sc;if(S&&S.tapeRitual&&!S.tapeRitual.done)return;return orig.apply(this,arguments)});
 wrapG('blocked',orig=>function(x,z,r){
   if(camp.on&&!camp.space&&!camp.inCrypt){const S=camp.sc;
     if(S&&S.tapeBars>0&&Math.abs(x)<4.2&&z>63.2-(r||0)&&z<64.6)return true;
     if(S&&S.deckAt&&clock>=S.deckAt&&Math.abs(x-tapeDeck.x)<.42+(r||0)&&Math.abs(z-tapeDeck.z)<.14+(r||0))return true}
   return orig.apply(this,arguments)});
 wrapG('scInteractables',orig=>function(list){
   const r=orig.apply(this,arguments),S=camp.sc;
   if(S&&!camp.space&&!camp.inCrypt){
     if(S.deckAt&&clock>=S.deckAt+1.2&&!S.tapeRitual)list.push({x:tapeDeck.x,z:tapeDeck.z-.3,r:1.7,name:'Toca-fitas',desc:'Seis fitas e um toca-fitas. A sétima já está lá dentro.',status:'',act:tapeStart});
     if(S.daggerAt&&!S.daggerTaken&&clock>=S.daggerAt+2.2)list.push({x:ritualCenter[0],z:ritualCenter[1],r:2.2,name:'Adaga do Drácula',desc:offers[daggerId].desc,status:'',act:tapeTakeDagger});
   }
   return r});
 wrapG('scObjective',orig=>function(){const S=camp.sc;
   if(camp.on&&S&&S.tapeRitual&&!S.tapeRitual.done&&!camp.space)return 'O ritual vermelho ('+tapeProgress(S)+'/'+tapeNeed+')';
   return orig.apply(this,arguments)});
 wrapG('campNajaDown',orig=>function(e){const r=orig.apply(this,arguments);camp.papCutDue=true;camp.papOnAt=clock+99;return r});
 wrapG('reset',orig=>function(){redWave=false;camp.papCutDue=false;$('arena')?.classList.remove('red-wave');return orig.apply(this,arguments)});
 wrapG('campDraw',orig=>function(){const r=orig.apply(this,arguments);papDrawSeal();return r});
}
