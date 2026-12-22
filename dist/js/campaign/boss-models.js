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
 // Corpo mais curto e mais gordo (vai até 60% da espinha da Naja); o resto vira a mola.
 const spine=t=>B.spine(t*.6);
 campBossBody(e,spine,s,t=>.42*(1-t**1.6)+.12,(j,i)=>i>5&&i<9?L.belly:j%4===2?L.band:body,14,11);
 // Carapaça: placas sobrepostas nas costas.
 for(let k=1;k<7;k++){const c=spine(k/8);blob(c[0],c[1]+(.32-k*.025)*s,c[2],(.3-k*.02)*s,.1*s,.17*s,k%2?L.hood:L.crown,7,3)}
 // Cauda em mola: encolhe quando ela carrega o salto e estica no salto.
 const end=spine(1),wind=e.act==='campWind'?1:0,leap=e.act==='campLeap'?1:0,stun=e.act==='campStun'?1:0;
 const tall=(.75-wind*.35+leap*.45-stun*.2)*s;
 for(let k=0;k<22;k++){
   const u=k/21,a=u*TAU*3.2+clock*(wind?9:2),r=(.3-u*.12)*s;
   blob(end[0]+Math.cos(a)*r,Math.max(end[1]-.2*s,floorHeight(e.x,e.z)+.08*s)+u*tall,end[2]+Math.sin(a)*r,.11*s,.09*s,.11*s,k%3?body:L.band,6,3);
 }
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

function campBossModel(kind){return kind==='mimic'?campDrawMimic:kind==='leaper'?campDrawLeaper:kind==='guardian'?campDrawGuardian:null}
