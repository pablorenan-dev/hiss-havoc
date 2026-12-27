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
 {id:'move',title:'Andar',keys:()=>[tutKey('forward'),tutKey('left'),tutKey('back'),tutKey('right')],hint:'Anda pela estrada. O mouse vira a câmera.'},
 {id:'run',title:'Correr',keys:()=>['~SEGURA',tutKey('run')],hint:'Segura pra correr até a fita. Correr gasta a barra de fôlego.'},
 {id:'jump',title:'Pular',keys:()=>[tutKey('jump')],hint:'Um tronco caiu na estrada. Pula por cima.'},
 {id:'knife',title:'Faca',keys:()=>[tutKey('knife')],hint:'Uma cobra saiu do chão, e uma árvore seca caiu na cabeça dela. Tonta assim ela não morde: chega perto e corta.'},
 {id:'kick',title:'Chute',keys:()=>[tutKey('kick')],hint:'O chute empurra todas as cobras na tua frente. Chuta essa contra a cerca.'},
 {id:'dash',title:'Dash',keys:()=>[tutKey('dash'),'~+ DIREÇÃO'],hint:'Um impulso curto e rápido pra qualquer lado. Serve pra sair de um bote.'},
 {id:'slide',title:'Slide',keys:()=>['~CORRENDO',tutKey('slide')],hint:'Um poste caiu atravessado. Corre e desliza por baixo dele.'},
 {id:'hop',title:'Bunny hop',keys:()=>[tutKey('jump'),'~AO POUSAR ×3'],hint:'Pula de novo no instante em que tocar o chão. Três seguidos e tu não perde a velocidade.'},
 {id:'gun',title:'Pegar a arma',keys:()=>[tutKey('use')],hint:'Uma viatura largada. Abre o porta-malas.'},
 {id:'aim',title:'Mirar',keys:()=>['BOTÃO DIR.'],hint:'Segura a mira. Ela fecha a dispersão das balas.'},
 {id:'shoot',title:'Atirar',keys:()=>['BOTÃO ESQ.','~RECARREGA',tutKey('reload')],hint:'Três cobras presas no fim da estrada. Derruba as três.'},
 {id:'go',title:'Seguir',keys:()=>[],hint:'Segue até a placa da vila.'}
];

function buildTutorial(){
 const saved=layer;layer=tutFaces=[];
 const {z0,z1}=tutRoad,len=z1-z0,cz=(z0+z1)/2;
 // Chão: asfalto, acostamento de cascalho e mato.
 ground(0,cz,6,len,'2a2a2f');
 // (1.27) O acostamento vai até o mato: antes ficava uma faixa de 25 cm sem chão encostada no muro de árvores.
 ground(-3.95,cz,1.9,len,'2f2b25',.002);ground(3.95,cz,1.9,len,'2f2b25',.002);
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
 box(0,0,z1+.3,40,24,.6,'10141c'); // fundo escuro e alto: a neblina pinta ele por baixo e some no céu, sem borda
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
 // Estacas das cobras de treino (a da faca não tem: ela sai do chão e leva uma árvore na cabeça).
 ground(tutDummySpots.knife[0],tutDummySpots.knife[1],1.6,1.6,'2f2a22',.006);
 box(tutDummySpots.kick[0]+.7,0,tutDummySpots.kick[1],.12,1.1,.12,'6a5a40');ground(tutDummySpots.kick[0],tutDummySpots.kick[1],1.6,1.6,'2f2a22',.006);
 box(-3.4,0,tutDummySpots.kick[1]+.2,.1,1.1,.1,'5a4a36');box(3.4,0,tutDummySpots.kick[1]+.2,.1,1.1,.1,'5a4a36');
 // (1.34) As tábuas da cerca são desenhadas no tutDraw, porque quebram quando a cobra é chutada contra elas.
 // Poste caído (desliza por baixo): apoiado num caixote e numa pedra.
 box(3.7,0,tutPoleZ,.9,.95,.9,'5a4a34');blob(-3.7,.4,tutPoleZ,.6,.55,.6,'4a4a50',6,3);
 box(0,.95,tutPoleZ,8.4,.3,.3,'5a4a3a');box(2.6,1.25,tutPoleZ,1.4,.08,.08,'3a3a3a');
 for(let k=0;k<5;k++){const x=-3+k*1.5;face([[x,1.05,tutPoleZ+.16],[x+1.5,1.05,tutPoleZ+.16],[x+1.5,.55+.2*Math.sin(k),tutPoleZ+1.4],[x,.6,tutPoleZ+1.4]],'1c1c1c',.6)}
 // Viatura largada (porta-malas virado pra quem vem do sul, aberto no tutDraw).
 const p=tutCar;
 box(p.x,.18,p.z,1.86,.5,4.5,'16161e');                                   // chassi
 box(p.x,.42,p.z+.3,1.9,.42,2.3,'e6e6ea');box(p.x,.42,p.z+.3,1.92,.08,2.3,'2a2a34'); // portas brancas e friso
 box(p.x,.84,p.z+.2,1.7,.06,3.2,'20202a');                                // linha da janela
 box(p.x,.9,p.z+.35,1.6,.58,2,'15151c');                                  // cabine
 box(p.x,.98,p.z-.66,1.5,.42,.06,'3a4a5a');box(p.x,.98,p.z+1.36,1.5,.4,.06,'4a5a6a'); // vidros traseiro e da frente
 for(const sd of [-1,1]){box(p.x+sd*.81,1,p.z+.35,.03,.38,1.8,'3a4a5a');box(p.x+sd*1,.95,p.z+1.25,.14,.1,.1,'1a1a22')} // vidros laterais e espelhos
 box(p.x,.36,p.z+2.26,1.8,.2,.08,'2a2a30');box(p.x,.36,p.z-2.26,1.8,.2,.08,'2a2a30'); // para-choques
 box(p.x,.48,p.z-2.3,.5,.16,.02,'e8e8d8');                                // placa
 for(const [dx,dz] of [[-.92,-1.45],[.92,-1.45],[-.92,1.45],[.92,1.45]]){box(p.x+dx,0,p.z+dz,.24,.6,.62,'0c0c0e');box(p.x+dx*1.08,.2,p.z+dz,.04,.2,.24,'8a8a92')} // rodas e calotas
 box(p.x-.6,.5,p.z+2.29,.36,.14,.04,'f0f0d0');box(p.x+.6,.5,p.z+2.29,.36,.14,.04,'f0f0d0');   // faróis
 box(p.x,1.48,p.z+.35,1.3,.06,.32,'2a2a30');                              // base do giroflex
 // (1.31) Porta-malas: poço com paredes e carpete; a maleta da pistola é desenhada no tutDraw.
 box(p.x,.64,p.z-1.9,1.66,.03,.72,'141418');                              // carpete
 for(const sd of [-1,1])box(p.x+sd*.8,.6,p.z-1.9,.06,.18,.72,'1a1a20');   // laterais do poço
 box(p.x,.6,p.z-2.22,1.66,.16,.06,'1a1a20');box(p.x,.6,p.z-1.56,1.66,.3,.06,'1a1a20');
 box(p.x,.76,p.z-2.24,1.7,.03,.1,'9a9aa4');                               // beirada do porta-malas
 box(p.x-.62,.52,p.z-2.3,.46,.2,.05,'7a1010');box(p.x-.62,.55,p.z-2.33,.36,.12,.02,'ff3030'); // lanternas maiores
 box(p.x+.62,.52,p.z-2.3,.46,.2,.05,'7a1010');box(p.x+.62,.55,p.z-2.33,.36,.12,.02,'ff3030');
 box(p.x,.52,p.z-2.31,.3,.1,.03,'d8d8d8');                                // luz de ré
 box(p.x,.24,p.z-2.3,1.84,.12,.12,'1a1a20');                             // degrau do para-choque
 campText('POLICIA',p.x+.97,.82,p.z-.6,0,1,.08,'1a2a6a');
 campText('POLICIA',p.x-.97,.82,p.z+1.2,0,-1,.08,'1a2a6a');
 // Linha de tiro: estacas e um morrinho de terra atrás.
 for(const [x,z] of tutTargetSpots){box(x+.6,0,z,.1,1,.1,'6a5a40');ground(x,z,1.4,1.4,'2f2a22',.006)}
 for(let k=0;k<5;k++)blob(-3+k*1.5,.3,-205.6,.9,.5,.6,'2e2a22',6,3);
 // Placa grande da vila (de estrada, atravessando a pista) e a neblina logo depois dela.
 const sz=tutSignZ+1.6;
 for(const sx of [-3.4,3.4]){box(sx,0,sz,.22,4.6,.22,'6a6a72');box(sx,0,sz,.4,.3,.4,'4a4a52')}
 // Placa: 7,4 x 2,8 (y 2,8 a 5,6). As letras ficam 4 cm na frente da moldura, sem tremer, centradas.
 box(0,2.8,sz,7.4,2.8,.12,'1f4a30');box(0,2.9,sz-.07,7.16,2.6,.02,'e8e8e0');box(0,2.98,sz-.09,6.96,2.44,.02,'1f4a30');
 const tw=(s,size)=>(s.length*4-1)*size; // largura do texto na fonte 3x5
 campText('VILA',-tw('VILA',.2)/2,5.36,sz-.14,1,0,.2,'f4f4ec',true);
 campText('VIBORA',-tw('VIBORA',.2)/2,4.0,sz-.14,1,0,.2,'f4f4ec',true);
 {const ix=-tw('VIBORA',.2)/2+4*.2; // acento em cima do I de VÍBORA
  face([[ix+.2,4.16,sz-.14],[ix+.44,4.3,sz-.14],[ix+.44,4.22,sz-.14],[ix+.2,4.08,sz-.14]],'f4f4ec',1)}
 campText('VILA VIBORA',tw('VILA VIBORA',.1)/2,4.6,sz+.1,-1,0,.1,'e8e8e0',true);
 // A neblina depois da placa é feita por pixel no nightPass (extraFogZ), não com paredes.
 for(const [x,z] of tutLamps){box(x,0,z,.14,4.2,.14,'4a4a52');box(x-Math.sign(x)*.5,4.1,z,1,.08,.1,'4a4a52');box(x-Math.sign(x)*.95,3.95,z,.3,.12,.22,'d8d0a8')}
 // Pichação no muro da curva: o mesmo aviso da vila.
 layer=saved;
}

// ---- Estado ----
// ---- A cobra da faca: sai do chão quando tu pula o tronco e uma árvore seca cai na cabeça dela ----
const tutTree={x:3.9,z:tutDummySpots.knife[1],len:4.05,rest:1.37};
function tutTreeAngle(){const t=camp.tut;if(!t||!t.treeT)return 0;const u=clamp((clock-t.treeT)/.62,0,1);return tutTree.rest*u*u}
function tutKnifeScene(t){
 const e=mobs.find(m=>m.tutKind==='knife');
 if(!e)return;
 if(!t.knifeRise&&t.done.has('jump')){
   t.knifeRise=clock;e.spawnAt=clock;
   sound(70,.6,'sawtooth');sfxReady()&&sfxRumble(sfxOut(e.x,e.z,1),audio.currentTime,.9,.3);
   
 }
 if(t.knifeRise&&!t.treeT&&clock-t.knifeRise>1.1){
   // A ponta da árvore para no alto da cabeça da cobra.
   const P=parts(e),top=P.h[1]+.3*P.s,dx=tutTree.x-P.h[0];tutTree.len=Math.hypot(dx,top);tutTree.rest=Math.atan2(dx,top);
   t.treeT=clock;sound(180,.5,'triangle');if(sfxReady())noiseBurst(audio.currentTime,.6,'bandpass',400,1400,.2,1,.05,sfxOut(tutTree.x,tutTree.z,1))}
 if(t.treeT&&!t.treeHit&&clock-t.treeT>=.62){
   t.treeHit=clock;e.tutStunned=true;e.squash=1;
   addPunch(.05,.03,.03);fx.push({x:e.x,y:.4,z:e.z,t:.5,life:.5,r:1.6,color:'b8a070',ring:true});
   if(sfxReady()){const o=sfxOut(e.x,e.z,1.2);thump(audio.currentTime,160,60,.25,.5,'triangle',o);sfxBoom(o,audio.currentTime,.3,.5);sfxDizzy(o,audio.currentTime+.25,.3)}
   tell('BONK!',1.1);
 }
}
// (1.31) Maleta da pistola no porta-malas: espuma com o molde da arma, a pistola deitada de lado,
// dois pentes e uma caixinha de balas. A pistola some quando a mão pega ela (fim da 1ª tomada da cena).
function tutDrawGunCase(p,t){
 const cx=p.x-.22,cz=p.z-1.9,y=.67;
 box(cx,y,cz,.7,.08,.44,'202024');box(cx,y+.08,cz,.66,.025,.4,'2c2c30');          // maleta e espuma
 const gone=t.done.has('gun!')&&!(campCut&&campCut.i===0),top=y+.106;
 // molde da pistola na espuma (sempre lá; com a arma em cima ele fica escondido)
 box(cx,top-.004,cz+.03,.34,.006,.085,'0c0c0e');box(cx+.11,top-.004,cz-.07,.09,.006,.14,'0c0c0e');
 if(!gone){
   box(cx,top,cz+.03,.32,.05,.075,'3d424c');                                        // ferrolho
   for(let k=0;k<5;k++)box(cx+.08+k*.016,top+.05,cz+.03,.006,.004,.07,'262a30');    // serrilhado
   box(cx-.17,top+.012,cz+.03,.03,.026,.03,'0e0e10');                               // boca do cano
   box(cx-.13,top+.05,cz+.03,.02,.012,.012,'9aa0a8');box(cx+.14,top+.05,cz+.03,.024,.012,.03,'9aa0a8'); // miras
   box(cx+.02,top,cz-.035,.24,.045,.06,'22242a');                                   // armação
   box(cx+.11,top,cz-.1,.085,.042,.15,'18181c');                                    // cabo
   for(let k=0;k<4;k++)box(cx+.11,top+.042,cz-.06-k*.03,.075,.004,.008,'101012');   // textura do cabo
   box(cx-.005,top,cz-.075,.06,.04,.012,'22242a');box(cx-.035,top,cz-.06,.012,.04,.04,'22242a'); // guarda-mato
   box(cx+.012,top+.004,cz-.06,.012,.03,.03,'5a5e66');                              // gatilho
 }
 for(const k of [0,1]){const mx=cx+.24+k*.07;box(mx,top,cz+.05,.045,.04,.15,'1c1c20');box(mx,top+.04,cz+.115,.03,.012,.02,'c8a040')} // pentes
 box(cx+.62,y,cz+.02,.22,.1,.14,'5a4a2a');box(cx+.62,y+.1,cz+.02,.2,.01,.12,'3a2e1a');  // caixa de balas
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(cx+.54+i*.05,y+.1,cz-.02+j*.06,.02,.03,.02,'d0a848');
}
// (1.31) Árvore seca de verdade: tronco contínuo afinando, com curva, casca em faixas, nós, raízes arrancadas
// e galhos tortos com gravetos. Gira inteira em volta da base (o pé da árvore) quando cai.
function tutLimb(at,a0,a1,r0,r1,cols,sides=7){
 const [ax,ay,az]=at(a0[0],a0[1],a0[2]),[bx,by,bz]=at(a1[0],a1[1],a1[2]);
 let dx=bx-ax,dy=by-ay,dz=bz-az;const L=Math.hypot(dx,dy,dz)||1;dx/=L;dy/=L;dz/=L;
 let ux=Math.abs(dy)<.9?0:1,uy=Math.abs(dy)<.9?1:0,uz=0;
 let px=dy*uz-dz*uy,py=dz*ux-dx*uz,pz=dx*uy-dy*ux;const pl=Math.hypot(px,py,pz)||1;px/=pl;py/=pl;pz/=pl;
 const qx=dy*pz-dz*py,qy=dz*px-dx*pz,qz=dx*py-dy*px;
 const ring=(cx,cy,cz,r,i)=>{const t=TAU*i/sides,c=Math.cos(t),s=Math.sin(t);return [cx+(px*c+qx*s)*r,cy+(py*c+qy*s)*r,cz+(pz*c+qz*s)*r]};
 for(let i=0;i<sides;i++){
   const t=TAU*(i+.5)/sides,ny=py*Math.cos(t)+qy*Math.sin(t),nx=px*Math.cos(t)+qx*Math.sin(t);
   const k=.62+.5*Math.max(0,ny*.8+nx*.35);
   face([ring(ax,ay,az,r0,i),ring(ax,ay,az,r0,i+1),ring(bx,by,bz,r1,i+1),ring(bx,by,bz,r1,i)],cols[i%cols.length],k);
 }
}
function tutDrawTree(){
 const a=tutTreeAngle(),{x,z,len}=tutTree,ca=Math.cos(a),sa=Math.sin(a);
 // local: u = ao longo do tronco (0 no pé, 1 na ponta), s = de lado no plano da queda, w = pra fora dele
 const at=(u,s,w)=>{const ly=u*len;return [x+s*ca-ly*sa,s*sa+ly*ca,z+w]};
 const bark=['5c4532','4a3727','6a5340','4a3727'],dry=['6a5442','574334'];
 const path=[[0,0,0],[.16,.06,.03],[.34,.02,-.05],[.52,.09,.02],[.7,.04,.07],[.86,.1,.03],[1,.06,-.02]];
 for(let k=0;k<path.length-1;k++){const [u0,s0,w0]=path[k],[u1,s1,w1]=path[k+1];tutLimb(at,[u0,s0,w0],[u1,s1,w1],mix(.33,.11,u0)*(k?1:1.25),mix(.33,.11,u1),bark,8)}
 // ponta quebrada em lascas
 {const [tx,ty,tz]=at(1,.06,-.02);for(const [s,w,h] of [[.06,.04,.22],[-.05,-.03,.15],[0,.07,.12]]){const [ex,ey,ez]=at(1+h/len,.06+s,-.02+w);face([[tx-.05,ty,tz],[tx+.05,ty,tz],[ex,ey,ez]],'8a7458',1);face([[tx,ty,tz-.05],[tx,ty,tz+.05],[ex,ey,ez]],'6a5442',.8)}}
 // nós na casca
 for(const [u,s,w] of [[.25,.2,.1],[.48,-.17,.06],[.66,.13,-.1]]){const [kx,ky,kz]=at(u,s,w);blob(kx,ky,kz,.07,.07,.07,'3a2a1c',6,3)}
 // raízes arrancadas, com terra
 for(const [s,w,l] of [[.45,.1,.45],[-.4,.18,.4],[.1,-.42,.42],[-.15,.4,.35]]){tutLimb(at,[.02,0,0],[-.04,s,w],.12,.03,dry,5);tutLimb(at,[-.04,s,w],[-.09,s*1.4,w*1.4],.03,.01,dry,4)}
 {const [gx,gy,gz]=at(-.01,0,0);blob(gx,gy,gz,.32,.2,.32,'3a3024',7,3)}
 // galhos tortos com gravetos
 for(const [u,s,w,l,tw] of [[.46,1,.25,.95,1],[.6,-1,-.2,.8,-1],[.74,1,-.35,.7,1],[.86,-1,.3,.55,-1],[.93,1,.1,.4,1]]){
   const b0=[u,0,0],b1=[u+l*.35/len*4,s*l*.6,w*l],b2=[u+l*.6/len*4,s*l*.95,w*l*1.4];
   tutLimb(at,b0,b1,.075,.045,dry,5);tutLimb(at,b1,b2,.045,.015,dry,4);
   tutLimb(at,b1,[b1[0]+.06,b1[1]+s*.1,b1[2]+tw*.25],.025,.008,dry,3);
 }
}
// Cabeça amassada: dentro do desenho da cobra, tudo que vem depois da cabeça fica achatado pra baixo.
function tutSquashDraw(orig,e){
 const P=parts(e),hy=P.h[1],s=P.s,realBlob=window.blob;let head=false;
 window.blob=function(x,y,z,rx,ry,rz,col,n,m){
   if(!head&&Math.abs(x-P.h[0])<1e-6&&Math.abs(y-hy)<1e-6)head=true;
   if(head){y=hy-.14*s+(y-hy)*.45;ry*=.55}
   return realBlob(x,y,z,rx,ry,rz,col,n,m);
 };
 try{orig(e)}finally{window.blob=realBlob}
 // Galo na cabeça e estrelinhas girando.
 blob(P.h[0],hy+.02*s,P.h[2],.2*s,.16*s,.2*s,'f4a0aa',6,3);
 for(let k=0;k<3;k++){const a=clock*4+k*TAU/3;blob(P.h[0]+Math.cos(a)*.42*s,hy+.4*s,P.h[2]+Math.sin(a)*.42*s,.07*s,.07*s,.07*s,k%2?'fff27a':'ffd23a',5,2)}
}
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
 dummy('knife',...tutDummySpots.knife,3).spawnAt=1e9;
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
 tutKnifeScene(t);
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
 if(Math.abs(x-tutTree.x)<.3+r&&Math.abs(z-tutTree.z)<.3+r)return true;
 // (1.34) Até a árvore cair na cabeça da cobra da faca, não dá pra chegar perto dela (parede invisível no meio do caminho).
 if(t&&!t.treeHit&&z>tutKnifeWall-r&&z<tutKnifeWall+.4)return true;
 return false;
}

// ---- (1.34) Cerca da cobra do chute: as duas tábuas se partem onde a cobra bate. Os pedaços do meio voam pra frente
// girando e caem na estrada; os dos lados ficam presos nos postes e despencam até a ponta quebrada bater no chão.
const tutFenceZ=tutDummySpots.kick[1]+.2,tutKnifeWall=tutDummySpots.knife[1]-2.6;
const tutFenceFly=[[-1.1,.1,-.9,1],[.1,1.3,.8,-1]];   // [x0,x1,vx,sentido do giro]
function tutFenceBreak(e){
 const t=camp.tut;if(!t||t.fenceAt)return;t.fenceAt=clock;
 sfxNamed('snap',.8,.9,e.x,tutFenceZ);sfxNamed('wood',.7,.8,e.x,tutFenceZ);setTimeout(()=>{if(camp.on)sfxNamed('wood',.45,1.1,e.x,tutFenceZ+2.2)},420);
 addPunch(.03,.02,.02);
 for(let i=0;i<18;i++){const h=Math.random()<.5?.45:.85,a=(Math.random()-.5)*1.6;
  motes.push({x:(Math.random()-.5)*1.6,y:h+.04,z:tutFenceZ,vx:Math.sin(a)*2.4,vy:1.4+Math.random()*2.6,vz:2+Math.random()*3,t:0,life:.8+Math.random()*.6,size:.035+Math.random()*.04,color:Math.random()<.5?'8a7458':'6a5a44',grav:9})}
}
function tutFencePlank(x0,x1,h,pivot,pitch,yaw,roll,move){const s=layer.length;box((x0+x1)/2,h,tutFenceZ,x1-x0,.08,.06,'6a5a44');xform(s,pivot,pitch,yaw,roll,move)}
function tutDrawFence(t){
 const z=tutFenceZ;
 if(!t.fenceAt){for(const h of [.45,.85])box(0,h,z,6.8,.08,.06,'6a5a44');return}
 const dt=clock-t.fenceAt;
 for(const h of [.45,.85]){
  // Lados: presos no poste, a ponta quebrada desce até o chão e quica um pouco.
  for(const [x0,x1,px,sg] of [[-3.4,-1.1,-3.4,1],[1.3,3.4,3.4,-1]]){
   const len=x1-x0,target=Math.asin(Math.min(.95,h/len)),u=clamp(dt/.32,0,1),b=dt>.32?Math.sin(Math.PI*clamp((dt-.32)/.28,0,1))*.14:0;
   const a=target*(u*u)*(1-b);tutFencePlank(x0,x1,h,[px,h+.04,z],0,-sg*.22*u,sg*a,[0,0,0])}
  // Meio: dois pedaços voam pra frente girando e param deitados na estrada.
  for(const [x0,x1,vx,sp] of tutFenceFly){
   const vy=1.8+h*1.4,vz=4.6,g=12,y0=h+.04,land=(vy+Math.sqrt(vy*vy+2*g*(y0-.05)))/g,tt=Math.min(dt,land);
   const spins=Math.max(1,Math.round(9*land/Math.PI)),rate=spins*Math.PI/land,cx=(x0+x1)/2;
   const move=[vx*tt,vy*tt-.5*g*tt*tt-(y0-.05)*(dt>=land?1:0)*0,vz*tt];if(dt>=land)move[1]=.05-y0;
   tutFencePlank(x0,x1,h,[cx,y0,z],rate*tt*sp,1.4*tt*sp,.5*tt,move)}
 }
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
   case 'knife':return {x:tutDummySpots.knife[0],z:tutDummySpots.knife[1],label:'COBRA TONTA'};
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
 t.done.add('gun!');t.gunAt=clock;
 sound(180,.3,'square');campNoise(.4,.05,.3,1200,.8);
 const [tx,tz]=tutTrunk;
 campPlay([
   {from:campLook(tx-1.3,2.1,tz-2.4,tx-.1,.7,tz+.75),to:campLook(tx-.7,1.9,tz-1.7,tx-.15,.68,tz+.7),dur:2.6,line:'No porta-malas: uma pistola e dois pentes. Ainda tem o cheiro de quem saiu correndo.',sfx:()=>sound(140,.25,'triangle')},
   {from:campLook(tx-.35,1.6,tz-.9,tx-.2,.72,tz+.7),to:campLook(tx-.3,1.45,tz-.7,tx-.2,.9,tz+.6),dur:1.6,line:'',sfx:()=>{sound(520,.06,'square');sound(260,.1,'triangle')}}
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
 for(let i=mobs.length-1;i>=0;i--)if(mobs[i].tutKind)mobs.splice(i,1);
 campPlay([
   {from:campLook(1.8,1.7,tutSignZ-5.5,0,3.9,tutSignZ+1.6),to:campLook(.9,1.8,tutSignZ-3.8,0,4.1,tutSignZ+1.6),dur:2.8,line:'Vila Víbora. Depois da curva, a praça.',sfx:()=>campNoise(1.8,.025,0,600,.5)},
   {from:campLook(0,2.2,tutSignZ-4.5,0,4,tutSignZ+4),to:campLook(0,6.5,tutSignZ-9,0,4.4,tutSignZ+9),dur:3,line:'E o rádio da praça ainda chamando por alguém.',sfx:()=>campVoice(0,.04)}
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
 if(campCut){flashlight=campCut.light;campCut=null;document.body.classList.remove('cutscene');$('campCutLine').classList.remove('on');$('campCard').classList.remove('on')}
 tutFinish();
}

// ---- Painel com a lista de passos ----
// Ícones pixelados do painel (9×9; 1 = pixel aceso, 2 = destaque).
const tutIcons={
 move:'000010000000111000001111100000010000010010010111111111010010010000010000000010000',
 run:'000011000000011000001110000010111100000110010001101000011000100110000110000000000',
 jump:'000010000000111000001111100000010000000010000000000000000000000222222222222222222',
 knife:'000000002000000022000000220000002200000022000000220000000200000001100000011000000',
 kick:'000110000000110000001111000000110000001101110001100000011000000110000000000000000',
 dash:'000000000000001000220001100002222222002222222220001100000001000000000000000000000',
 slide:'222222222000000000000000000000001100010011000011111110000111111000000000000000000',
 hop:'010000010010000010011000110011111110011020110011111110001111100000111000000101000',
 gun:'000000000000000000111111110111111110111110000011100000011000000011000000000000000',
 aim:'000010000000010000001222100012000210111202111012000210001222100000010000000010000',
 shoot:'000222000002000200020111020201111102201121102201111102020111020002000200000222000',
 go:'011111110010000010010202010010000010011111110000010000000010000000010000000010000'
};
function tutIcon(id){
 const bits=tutIcons[id]||tutIcons.go;
 let html='<i class="tut-icon" aria-hidden="true">';
 for(const c of bits)html+='<u class="p'+c+'"></u>';
 return html+'</i>';
}
function tutPanel(){
 const el=$('tutPanel');
 document.body.classList.toggle('tutorial',!!(camp.on&&camp.tutorial));
 document.body.classList.toggle('tut-unarmed',tutUnarmed());
 if(!camp.on||!camp.tutorial||!camp.tut){el.hidden=true;return}
 el.hidden=false;
 const t=camp.tut,cur=tutSteps[t.i];
 const total=tutSteps.length-1,doneCount=tutSteps.filter(x=>x.id!=='go'&&t.done.has(x.id)).length;
 const caps=cur.keys().map(k=>k.startsWith('~')?'<span class="tut-word">'+k.slice(1)+'</span>':'<kbd>'+k+'</kbd>').join('');
 el.innerHTML='<header><small>PRÓLOGO</small><em>'+(cur.id==='go'?'FIM':'PASSO '+Math.min(total,t.i+1)+'/'+total)+'</em></header>'+
   '<div class="tut-now">'+tutIcon(cur.id)+'<div><b>'+cur.title.toUpperCase()+'</b><div class="tut-keys">'+caps+'</div></div></div>'+
   '<p>'+cur.hint+'</p>'+
   '<div class="tut-bar">'+tutSteps.filter(x=>x.id!=='go').map((x,i)=>'<i class="'+(t.done.has(x.id)?'done':i===t.i?'now':'')+'"></i>').join('')+'</div>'+
   '<footer>P · PAUSA → PULAR TUTORIAL</footer>';
 if(t.flash!==doneCount){t.flash=doneCount;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
}

// ---- Desenho e luzes ----
function tutDraw(){
 const t=camp.tut;if(!t)return;
 tutDrawFence(t);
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
   if(e.tutKind==='knife')continue;
   if(e.tutKind!=='kick'||!e.kicked)for(let k=0;k<4;k++){const u=k/4,v=(k+1)/4;
     face([[mix(sx,e.x,u),mix(.9,.35,u),mix(sz,e.z,u)],[mix(sx,e.x,v),mix(.9,.35,v),mix(sz,e.z,v)],[mix(sx,e.x,v),mix(.95,.4,v),mix(sz,e.z,v)],[mix(sx,e.x,u),mix(.95,.4,u),mix(sz,e.z,u)]],'b8a070',1)}
 }
 // Giroflex da viatura e porta-malas abrindo.
 const p=tutCar,blink=Math.sin(clock*7)>0;
 box(p.x-.35,1.56,p.z+.3,.6,.12,.3,blink?'ff2a3a':'5a1018');box(p.x+.35,1.56,p.z+.3,.6,.12,.3,blink?'2a3a9a':'3050ff');
 // (1.31) Tampa com espessura (branca por fora, forro escuro por dentro) que abre quando tu pega a arma,
 // e a maleta com a pistola e dois pentes. Depois da cena fica o molde vazio da pistola na espuma.
 const open=t.gunAt?clamp((clock-t.gunAt)/.7,0,1):0,a=(1-(1-open)*(1-open))*1.25,hx=p.x,hy=.95,hz=p.z-1.46;
 const L=(u,w,h)=>[hx+u,hy+Math.sin(a)*w+Math.cos(a)*h,hz-Math.cos(a)*w+Math.sin(a)*h];
 for(const [h,col,k] of [[.06,'e6e6ea',1.05],[0,'15151a',.7]])face([L(-.88,0,h),L(.88,0,h),L(.88,.82,h),L(-.88,.82,h)],col,k);
 face([L(-.88,.82,0),L(.88,.82,0),L(.88,.82,.06),L(-.88,.82,.06)],'d0d0d4',.9);
 face([L(-.3,.5,.065),L(.3,.5,.065),L(.3,.62,.065),L(-.3,.62,.065)],'1a2a6a',1);   // faixa azul da tampa
 tutDrawGunCase(p,t);
 if(!t.done.has('gun!')&&Math.sin(clock*4)>0)blob(tutTrunk[0],1.0,tutTrunk[1]+.6,.1,.05,.1,'ffe08a',5,2);
 // A árvore seca que cai na cabeça da cobra da faca.
 tutDrawTree();
 // Exclamação vermelha pixelada em cima do porta-malas até tu pegar a arma.
 if(!t.done.has('gun!')){const bob=.12*Math.sin(clock*4),x0=tutTrunk[0],y0=2.3+bob,z0=tutTrunk[1]+.3,px=.13;
   for(const [r,c] of [[0,0],[1,0],[2,0],[3,0],[5,0]]){box(x0,y0-r*px,z0,px,px,px,Math.sin(clock*8)>0?'ff2030':'d01020')}
   box(x0,y0-6.2*px,z0,.5,.03,.03,'5a1018');}
 // Fumaça do carro batido.
 for(let k=0;k<5;k++){const u=(clock*.35+k/5)%1;blob(tutCrash.x+Math.sin(k*2+clock*.5)*.3,1.2+u*3.2,tutCrash.z+1.8+u*.6,.3+u*.6,.25+u*.5,.3+u*.6,u>.6?'3a3a3e':'4a4a50',6,3)}
}
function tutLights(add){
 // Neblina de verdade: depois da placa tudo vai sumindo aos poucos (ver nightPass).
 extraFogZ=tutSignZ+1.8; // a estrada acaba 4 m depois da placa: a neblina fecha tudo nesse trecho
 const near=tutLamps.map(([x,z])=>({x,z,d:Math.hypot(x-cam.x,z-cam.z)})).sort((a,b)=>a.d-b.d).slice(0,3);
 for(const l of near)add(l.x-Math.sign(l.x)*.95,3.8,l.z,'ffd8a0',8,.7+.18*Math.sin(clock*13+l.z)*(Math.sin(clock*1.3+l.z)>.8?1:0));
 if(Math.hypot(cam.x-tutCrash.x,cam.z-tutCrash.z)<20)add(tutCrash.x,.7,tutCrash.z+3,'fff0c0',6,.8);
 if(Math.abs(cam.z-tutCar.z)<28){const blue=Math.sin(clock*7)<=0;add(tutCar.x,1.8,tutCar.z+.3,blue?'3050ff':'ff2030',6,.85)}
 if(Math.abs(cam.z-tutSignZ)<26)add(0,5.4,tutSignZ,'e0ecff',7,.6);
 if(Math.abs(cam.z-tutCar.z)<14&&!camp.tut?.done.has('gun!'))add(tutTrunk[0],2.2,tutTrunk[1]+.3,'ff2030',3,.6+.3*Math.sin(clock*8));
 if(camp.tut&&camp.tut.treeHit&&clock-camp.tut.treeHit<.25)add(tutDummySpots.knife[0],1,tutDummySpots.knife[1],'ffe0a0',5,1.2);
}
function campaignFaces(){return camp.on&&camp.tutorial?tutFaces:camp.on&&camp.space?scFaces[camp.space]:cryptFaces}

// ---- Ganchos ----
function installTutorialHooks(wrapG){
 $('arena').insertAdjacentHTML('beforeend','<div id="tutPanel" hidden aria-live="polite"></div>');
 const after=$('quitBtn')||$('campBtn');
 after.insertAdjacentHTML('afterend','<button id="tutSkipBtn" type="button" hidden>Pular tutorial</button>');
 $('tutSkipBtn').onclick=()=>{tutSkip();start()};
 buildTutorial();
 wrapG('setMode',orig=>function(m){const r=orig.apply(this,arguments);$('tutSkipBtn').hidden=!(m==='paused'&&camp.on&&camp.tutorial);tutPanel();return r});
 wrapG('snake',orig=>function(e){if(e&&e.squash&&!e.boss)return tutSquashDraw(orig,e);return orig.apply(this,arguments)});
 // Cobras de treino: ficam paradas olhando pra ti; o chute arremessa, a faca e as balas matam.
 wrapG('chase',orig=>function(e,dt){
   if(!e.tutKind)return orig.apply(this,arguments);
   settle(e,dt);
   if(e.shove>0){const a=Math.min(e.shove,dt*10);move(e,e.pushX*a,e.pushZ*a,.4);e.shove-=a;
     if(e.tutKind==='kick'&&!e.kicked){e.kicked=true;e.kickT=.7;camp.tut?.done.add('kick!');tutFenceBreak(e)}}
   if(e.kicked&&(e.kickT-=dt)<=0){tutKill(e,null);return}
   let want=Math.atan2(cam.x-e.x,cam.z-e.z),d=want-e.heading;d=Math.atan2(Math.sin(d),Math.cos(d));
   e.heading+=d*Math.min(1,dt*2.5);
   if(Math.hypot(cam.x-e.x,cam.z-e.z)<3&&Math.random()<dt*.6)sound(260+Math.random()*80,.18,'sawtooth');
 });
 wrapG('damage',orig=>function(e,qty,instant,sniper,origin,impact){
   if(!e||!e.tutKind)return orig.apply(this,arguments);
   if(bloodEnabled&&impact)emitBlood(e,impact);
   if(e.tutKind==='kick'){if(!e.kicked&&!camp.tut?.saidKick){camp.tut.saidKick=true;tell('Essa é pro chute · '+tutKey('kick'),1.6)}return false}
   if(e.tutKind==='knife'&&!e.tutStunned)return false;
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
