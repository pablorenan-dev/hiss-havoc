'use strict';
// Campanha solo: um modelo próprio pra cada chefe da campanha (antes eram a Naja com outra cor).
// Todos usam bossParts(e) (mesma cabeça e mesma espinha), então mira, acerto e câmeras continuam iguais.
// As cores vêm de bossLook (encounters.js troca a paleta antes de desenhar), então piscar,
// fúria e os poderes copiados da Imitadora continuam funcionando.
//  - A Imitadora: corpo fino de cabo, cabeça larga de rádio com grade na boca, antena e dois alto-falantes.
//  - A Mãe-Saltante: gorda e curta, carapaça nas costas, cabeça redonda de sapo e a cauda enrolada em mola
//    que encolhe quando ela carrega o salto.
//  - O guardião da cripta: blocos de pedra empilhados com correntes, máscara de pedra com três olhos e chifres.

// Corpo em anéis ao longo da espinha (raio por t, cor por anel e por lado).
function campBossBody(e,spine,s,radius,color,rings=18,sides=10){
 const list=[];
 for(let j=0;j<=rings;j++){
   const t=j/rings,c=spine(t),n=spine(t+.01),dx=n[0]-c[0],dz=n[2]-c[2],len=Math.hypot(dx,dz)||1,r=radius(t)*s,ring=[];
   for(let i=0;i<sides;i++){const a=i*TAU/sides,side=r*Math.cos(a);ring.push([c[0]+side*dz/len,c[1]+r*.85*Math.sin(a),c[2]-side*dx/len])}
   list.push(ring);
   if(j)for(let i=0;i<sides;i++){const k=(i+1)%sides;face([list[j-1][i],list[j-1][k],ring[k],ring[i]],color(j,i),(j%2?.93:1)*(.9+.16*Math.sin((i+.5)*TAU/sides)))}
 }
}
function campBossLookBody(e,L){return e.hurt>0?L.bodyHurt:L.body}

// ---- A Imitadora ----
function campDrawMimic(e){
 const L=bossLook,{s,p,h,spine,w,headY,lunge}=bossParts(e),body=campBossLookBody(e,L);
 campBossBody(e,spine,s,t=>.22*(1-t**1.4)+.03,(j,i)=>i>5&&i<9?L.belly:j%3===0?L.band:(j+i)%4===0?'2a3230':body);
 const at=(a,y,z)=>p(a+w,y,z+.38+lunge);
 const d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 const open=e.act==='rise'||e.act==='roar'||e.cdSpit<.4?1:0;
 // Cabeça larga e achatada (um rádio velho com cara).
 blob(...h,.6*s,.28*s,.5*s,body,12,6);
 d(0,headY-.16-open*.1,.06,.5,.1,.44,L.belly,10,5);
 // Grade de alto-falante na boca: quatro faixas escuras.
 for(let k=0;k<4;k++)d(-.24+k*.16,headY-.05,.44,.045,.09,.03,'1a1e1c',6,3);
 // Dois alto-falantes redondos nas laterais, com o cone escuro no meio, pulsando quando ela fala.
 const talk=1+.12*Math.max(0,Math.sin(clock*16))*(e.act==='campHidden'?0:1);
 for(const side of [-1,1]){
   d(side*.6,headY+.02,.02,.06,.22*talk,.22*talk,L.band,10,5);
   d(side*.66,headY+.02,.02,.03,.12*talk,.12*talk,'1a1e1c',8,4);
 }
 // Seis olhinhos (três de cada lado), o de cima maior.
 for(const side of [-1,1])for(let k=0;k<3;k++){
   const a=side*(.18+k*.12),y=headY+.17-k*.05;
   d(a,y,.32-k*.04,.07-k*.012,.07-k*.012,.06,L.eye,6,3);
   d(a,y+.01,.38-k*.04,.028,.032,.02,'fff6f0',5,3);
 }
 // Antena em cima da cabeça, com a ponta piscando.
 for(let k=0;k<6;k++)d(.12,headY+.3+k*.13,-.12-k*.02,.025,.08,.025,'8a9490',5,3);
 d(.12,headY+1.08,-.24,.07,.07,.07,Math.sin(clock*6)>0?L.mark:'5a2026',6,3);
 // Ponta da cauda: um fio enrolado com o plugue.
 const tail=spine(1);
 for(let k=0;k<5;k++){const a=k*1.3+clock;blob(tail[0]+Math.cos(a)*.12*s,tail[1]+.05*s+k*.03*s,tail[2]+Math.sin(a)*.12*s,.04*s,.04*s,.04*s,'2a3230',5,3)}
 blob(tail[0],tail[1]+.22*s,tail[2],.07*s,.05*s,.09*s,'c9a048',6,3);
}

// ---- A Mãe-Saltante ----
function campDrawLeaper(e){
 const L=bossLook,B=bossParts(e),{s,p,w,headY,lunge}=B,body=campBossLookBody(e,L);
 // Corpo gordo que vai até 80% da espinha da Naja; o resto vira a mola.
 const spine=t=>B.spine(t*.8);
 campBossBody(e,spine,s,t=>.4*(1-t**1.4)+.15,(j,i)=>i>5&&i<9?L.belly:j%4===2?L.band:body,14,11);
 // Carapaça: placas sobrepostas nas costas.
 for(let k=1;k<7;k++){const c=spine(k/8);blob(c[0],c[1]+(.32-k*.025)*s,c[2],(.3-k*.02)*s,.1*s,.17*s,k%2?L.hood:L.crown,7,3)}
// (1.27) Cauda em mola: antes eram 22 bolinhas soltas e parecia que o rabo acabava curto. Agora o corpo continua
 // num tubo só, afinando, enrolado em espiral como uma mola: aperta quando ela carrega o salto, estica no salto
 // e termina numa pontinha. As faixas do corpo seguem pela mola, então dá pra ver que é o rabo dela.
 const end=spine(1),wind=e.act==='campWind'?1:0,leap=e.act==='campLeap'?1:0,stun=e.act==='campStun'?1:0;
 const tall=(1.05-wind*.5+leap*.55-stun*.25)*s,fl=floorHeight(e.x,e.z),spin=clock*(wind?6:1.2),turns=2.3;
 const r0=.5*s,a0=spin,cx=end[0]-Math.cos(a0)*r0,cz=end[2]-Math.sin(a0)*r0,y0=Math.max(end[1]-.1*s,fl+.14*s);
 const coil=u=>{const a=a0+u*TAU*turns,r=r0*(1-u*.45);return [cx+Math.cos(a)*r,y0+u*tall,cz+Math.sin(a)*r]};
 const tubeR=u=>(.15*(1-u)+.04);
 campBossBody(e,u=>coil(Math.min(u,1)),1,u=>tubeR(u)*s,(j,i)=>i>5&&i<9?L.belly:j%3===1?L.band:body,30,8);
 {const tip=coil(1),pre=coil(.97);blob(tip[0]+(tip[0]-pre[0])*1.2,tip[1]+(tip[1]-pre[1])*1.2,tip[2]+(tip[2]-pre[2])*1.2,.05*s,.05*s,.05*s,L.band,5,2)}
 // Cabeça redonda de sapo: boca larga, olhos grandes em cima e bochechas.
 const h=B.h;
 blob(...h,.62*s,.5*s,.58*s,(e.act==='campWind'&&Math.sin(clock*24)>0)?'fff2a8':body,12,6);
 const at=(a,y,z)=>p(a+w,y,z+.38+lunge);
 const d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 const open=e.act==='campLeap'||e.act==='roar'?1:0;
 d(0,headY-.2-open*.12,.06,.5,.12,.5,L.belly,10,5);
 d(0,headY-.08,.5,.32,.025+open*.06,.04,'3a1a10',8,3); // sorriso
 for(const side of [-1,1]){
   const dizzy=stun?Math.sin(clock*8+side)*.05:0;
   d(side*.3,headY+.44,.18,.19,.19,.17,'fffaf0',8,4);
   d(side*.3+dizzy,headY+.46,.32,.09,.1,.05,stun?'6a4a8a':'1a1020',6,3);
   d(side*.27+dizzy,headY+.5,.35,.03,.03,.02,'ffffff',5,3);
   d(side*.46,headY-.02,.36,.1,.06,.06,'f4a0aa',6,3);
 }
 // Estrelinhas girando quando ela erra o salto e fica presa.
 if(stun)for(let k=0;k<3;k++){const a=clock*5+k*TAU/3;d(Math.cos(a)*.5,headY+.85,Math.sin(a)*.4,.06,.06,.06,'ffe066',5,3)}
}

// ---- O guardião da cripta ----
function campDrawGuardian(e){
 const L=bossLook,{s,p,h,spine,w,headY,lunge}=bossParts(e),body=campBossLookBody(e,L);
 const shield=typeof campShieldUp==='function'&&campShieldUp();
 // Corpo de blocos de pedra (poucos lados, cara de pedra talhada), com musgo e correntes.
 const n=15;
 for(let j=0;j<n;j++){
   const t=j/(n-1),c=spine(t),r=(.36*(1-t**1.3)+.08)*s;
   blob(c[0],c[1],c[2],r,r*.9,r*1.05,j%2?body:'9a8e78',5,3);
   if(j%3===1)blob(c[0],c[1]+r*.75,c[2],r*.45,r*.18,r*.4,'4f6a3a',5,2); // musgo
   if(j%4===2)for(let i=0;i<8;i++){const a=i*TAU/8,b=(i+1)*TAU/8,R=r*1.06;
     face([[c[0]+Math.cos(a)*R,c[1]+Math.sin(a)*R*.9,c[2]],[c[0]+Math.cos(b)*R,c[1]+Math.sin(b)*R*.9,c[2]],[c[0]+Math.cos(b)*R,c[1]+Math.sin(b)*R*.9,c[2]+.08*s],[c[0]+Math.cos(a)*R,c[1]+Math.sin(a)*R*.9,c[2]+.08*s]],'3a3640',1)}
 }
 // Escudo dos totens: anel de runas roxas girando em volta do corpo enquanto algum totem está aceso.
 if(shield){const c=spine(.25),R=.95*s;for(let i=0;i<16;i++){if(i%2)continue;const a=i*TAU/16+clock*1.6,b=a+TAU/16;
   face([[c[0]+Math.cos(a)*R,c[1]+.2*s,c[2]+Math.sin(a)*R],[c[0]+Math.cos(b)*R,c[1]+.2*s,c[2]+Math.sin(b)*R],[c[0]+Math.cos(b)*R,c[1]+.34*s,c[2]+Math.sin(b)*R],[c[0]+Math.cos(a)*R,c[1]+.34*s,c[2]+Math.sin(a)*R]],L.mark,1)}}
 // Cabeça: pedra com máscara clara, três olhos acesos e dois chifres pra trás.
 blob(...h,.58*s,.44*s,.62*s,body,6,3);
 const at=(a,y,z)=>p(a+w,y,z+.38+lunge);
 const d=(a,y,z,rx,ry,rz,c,nn=6,m=3)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,nn,m);
 const aim=e.tongue&&e.tongue.phase==='aim';
 d(0,headY+.02,.3,.46,.34,.2,'6e6458',6,3); // máscara mais escura, pros olhos acesos aparecerem
 const glow=aim&&Math.sin(clock*30)>0?'ffffff':L.eye;
 for(const side of [-1,1]){
   d(side*.2,headY+.06,.46,.14,.07,.03,glow,5,2);d(side*.2,headY+.06,.43,.2,.12,.02,'3a2a5a',5,2);
   for(let k=0;k<3;k++)d(side*(.3+k*.06),headY+.32+k*.12,-.1-k*.14,.07-k*.012,.08,.07-k*.012,L.crown,5,3);
 }
 d(0,headY+.26,.46,.08,.08,.03,glow,5,2);
 // Boca: fenda escura que abre quando ele vai dar a linguada.
 d(0,headY-.2,.44,.28,aim?.08:.025,.03,'120e16',6,2);
}

// ---- O crocodilo radioativo ----
function campDrawCroc(e){
 const L=bossLook,{s,p,spine,lunge}=bossParts(e),body=campBossLookBody(e,L),glow=Math.sin(clock*4)>0?'9dff3a':'6adf2a';
 // Corpo baixo e largo (achatado), cauda fina no fim.
 campBossBody(e,spine,s,t=>.34*(1-t**1.2)+.04,(j,i)=>i>5&&i<9?L.belly:j%3===0?'2f5a2c':body,16,10);
 // Placas brilhando nas costas (o lodo dentro dele).
 for(let k=0;k<9;k++){const c=spine(k/10);blob(c[0],c[1]+(.27-k*.02)*s,c[2],.07*s,.08*s,.09*s,k%2?glow:'2a4a26',5,3)}
 // Quatro patas curtas.
 const step=Math.sin(e.phase*1.6);
 // (1.36) nadando no chão as patas ficam escondidas
 if(!(e.sink>.05))for(const t of [.12,.5])for(const side of [-1,1]){const c=spine(t),n=spine(t+.02),dx=n[0]-c[0],dz=n[2]-c[2],l=Math.hypot(dx,dz)||1,off=.3*s;
   blob(c[0]+dz/l*off*side,Math.max(floorHeight(c[0],c[2])+.1*s,c[1]-.18*s),c[2]-dx/l*off*side+step*side*.06*s,.1*s,.09*s,.13*s,body,6,3)}
 // Cabeça: focinho comprido, olhos em cima, dentes e a boca que abre (o ponto fraco, vermelho por dentro).
 const at=(a,y,z)=>p(a,y,z+lunge),d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 const open=Math.max(e.mouth||0,e.act==='crocStun'?.6:0);
 d(0,.42,.78,.3,.16,.36,body,10,5);
 d(0,.46+open*.08,1.18,.18,.07,.34,body,8,4);
 d(0,.32-open*.12,1.14,.17,.05,.32,L.belly,8,4);
 if(open>.2)d(0,.38-open*.03,1.08,.14,.05*open,.26,'c8304a',8,3);
 for(let k=0;k<5;k++)for(const side of [-1,1])d(side*.15,.39,.92+k*.1,.02,.035,.02,'fffaf0',5,3);
 for(const side of [-1,1]){d(side*.16,.6,.76,.08,.08,.08,body,6,3);d(side*.17,.64,.8,.05,.05,.04,e.act==='crocWind'&&Math.sin(clock*24)>0?'ff4a3d':L.eye,6,3);d(side*.17,.645,.835,.015,.04,.01,'1a1020',4,2)}
}
// ---- A cobra-cérebro ----
function campDrawBrain(e){
 const L=bossLook.body&&e.campKind==='brain'&&campLooks.brain?Object.assign({},bossLook,campLooks.brain):bossLook;
 const {s,p,h,spine,w,headY}=bossParts(e),body=e.hurt>0?L.bodyHurt:L.body,dim=e.clone;
 campBossBody(e,spine,s,t=>.24*(1-t**1.5)+.03,(j,i)=>i>5&&i<9?L.belly:j%4===1?L.band:body,16,9);
 blob(...h,.5*s,.4*s,.5*s,body,12,6);
 const at=(a,y,z)=>p(a+w,y,z+.38),d=(a,y,z,rx,ry,rz,c,n=8,m=4)=>blob(...at(a,y,z),rx*s,ry*s,rz*s,c,n,m);
 // Cérebro enorme por cima da cabeça, em gomos, pulsando; nas cópias o brilho é fraco.
 const charging=e.splitGlow>clock,beat=1+(charging?.16:.06)*Math.sin(clock*(charging?18:5)),glow=charging||Math.sin(clock*7)>.3;
 const lobe=dim?['8a6a84','6e5268']:charging?['ffb8f0','ff7ae0']:glow?['e86cbc','b8488e']:['d65aa8','a63c80'];
 // Dois hemisférios com gomos em arco (cores alternadas pra ler as dobras) e o sulco escuro no meio.
 for(const side of [-1,1])for(let k=0;k<4;k++)for(let r=0;r<2;r++){
  const a=-.9+k*.6,x=side*(.1+r*.13),y=headY+.38+Math.cos(a)*.2-r*.07,z=Math.sin(a)*.3;
  d(x,y,z,.13*beat,.11*beat,.13*beat,lobe[(k+r)%2],7,4)}
 d(0,headY+.47,0,.03,.2,.44,'4a1838',6,3);
 // Veias escuras por cima dos gomos.
 for(const side of [-1,1])for(let k=0;k<3;k++)d(side*.16,headY+.58-k*.03,-.18+k*.18,.09,.015,.02,'6a2050',5,2);
 // Antenas com luz na ponta.
 // (1.35) as luzes das antenas piscam juntas nas cópias; a de verdade pisca no contratempo (o único jeito de saber qual é)
 const blinkOn=e.campKind==='brain'&&Math.sin(clock*3.2+(e.brainClone?0:Math.PI))>.75;
 for(const side of [-1,1]){for(let k=0;k<4;k++)d(side*(.12+k*.04),headY+.72+k*.1,-.05,.02,.06,.02,'8a8a9a',5,3);d(side*.28,headY+1.12,-.05,.05,.05,.05,dim?'6a5a7a':blinkOn?'ffffff':L.mark,6,3)}
 // Olhos grandes e calmos (ela pensa antes de atacar).
 for(const side of [-1,1]){d(side*.22,headY+.06,.32,.11,.12,.08,'fffaf0',8,4);d(side*.22,headY+.06,.39,.05,.07,.03,dim?'3a3a4a':'4a2a6a',6,3);d(side*.2,headY+.1,.41,.02,.02,.01,'ffffff',4,2)}
 d(0,headY-.14,.4,.12,.02,.03,'3a2030',6,2);
}
function campBossModel(kind){return kind==='mimic'?campDrawMimic:kind==='leaper'?campDrawLeaper:kind==='guardian'?campDrawGuardian:kind==='croc'?campDrawCroc:kind==='brain'?campDrawBrain:kind==='daughter'?campDrawDaughter:kind==='dracula'?campDrawDracula:null}
