'use strict';
// Campanha solo (teste), 1.27: o castelo da história. A masmorra é a entrada secreta: depois do guardião,
// a Sala dos Totens abre uma passagem com outra escada de ferro que sai no adro, na frente do castelo.
// No adro tem o livro do ritual; depois de ler, o círculo de sangue aceita as almas e abre o portão.
// Lá dentro o castelo da campanha é outro lugar (não é o do Solo): três espaços separados, longe da vila,
// cada um desenhado sozinho (como a masmorra), porque o chão do motor não empilha andares.
//   Salão (z ≈ -430 a -473): tapete vermelho, caixões que abrem, escadaria com patamar, altar dos cálices,
//     Sala do Relógio (oeste, com sala secreta atrás da estante) e Galeria das Serpentes (leste).
//   Andar de cima (z ≈ -519 a -567): galeria da Filha do Drácula, biblioteca com os livros vermelhos,
//     quarto dela e a passagem secreta pra escada da torre.
//   Torre (centro 0,-610): o alto, a céu aberto, onde o Drácula espera. Os chefes ficam no castle-bosses.js.
// Os enigmas pedem ler as pistas: o pêndulo e a hora do relógio, as estátuas das irmãs, a ordem dos cálices
// pela rosa dos ventos e a palavra dos livros vermelhos.

const scLimit=-380,scH=8;
const scSpaceOf=z=>z>-485?'hall':z>-585?'upper':'tower';
const scRoomsBySpace={
 hall:[
   {name:'salao',x0:-12,x1:12,z0:-472,z1:-430,h:scH},
   {name:'passO',x0:-14,x1:-11,z0:-447,z1:-443,h:3.6},
   {name:'relogio',x0:-25,x1:-13.5,z0:-454,z1:-436,h:5},
   {name:'passS',x0:-23,x1:-20.5,z0:-456,z1:-453.5,h:3.4},
   {name:'segredo',x0:-25,x1:-18,z0:-463,z1:-455.5,h:3.6},
   {name:'passL',x0:11,x1:14,z0:-447,z1:-443,h:3.6},
   {name:'galeria',x0:13.5,x1:27,z0:-458,z1:-432,h:6},
   // Atrás do Portão de Sangue: a escada de pedra que sobe pro andar de cima (só se vê pelas grades).
   {name:'escadaria',x0:-2,x1:2,z0:-481,z1:-472,h:13}
 ],
 upper:[
   {name:'galeria2',x0:-9,x1:9,z0:-562,z1:-520,h:6.5},
   {name:'passB',x0:-11,x1:-8.5,z0:-546,z1:-542,h:3.4},
   {name:'biblioteca',x0:-24,x1:-10.5,z0:-556,z1:-532,h:5.5},
   {name:'passT',x0:-22,x1:-19.5,z0:-558.5,z1:-555.5,h:3.2},
   {name:'escadaT',x0:-23,x1:-18,z0:-566,z1:-558,h:4},
   {name:'passQ',x0:8.5,x1:11,z0:-546,z1:-542,h:3.4},
   {name:'quarto',x0:10.5,x1:24,z0:-554,z1:-534,h:4.5}
 ]
};
const scTower={x:0,z:-610,R:9.2};
const scTowerCover=[[-3.6,-606.2,1.4,1,2.6],[3.8,-606.6,1.1,1.3,2.9],[-4,-614.1,1.3,1.1,2.4],[3.6,-614.3,1.4,1,2.7]];
const scTowerBells=[0,1,2].map(i=>{const a=i*Math.PI*2/3+.5;return {x:scTower.x+Math.sin(a)*7.3,z:scTower.z+Math.cos(a)*7.3,a,ring:0,cd:0}});
const scArrive={hall:[0,-433,Math.PI],upper:[0,-523,Math.PI],tower:[0,-603.2,Math.PI]};
const scGrids={hall:{x0:-26,z0:-473,step:.75,cols:73,rows:58},upper:{x0:-25,z0:-567,step:.75,cols:68,rows:66},tower:{x0:-10,z0:-620,step:.75,cols:28,rows:28}};
const scLanding={z0:-472,z1:-469,h:4.5},scRamp={x:4,z0:-469,z1:-461};
// O segundo do oeste ficava na boca da passagem pra Sala do Relógio (z -447 a -443); foi pra perto da janela.
const scCoffins=[[-10.8,-438],[-10.8,-450.8],[-10.8,-455],[10.8,-438],[10.8,-455],[10.8,-462]];
const scColumns=[];for(const x of [-8.6,8.6])for(const z of [-436,-442.5,-449,-455.5])scColumns.push([x,z]);
const scAltar={x:0,z:-450,slots:[-1.1,0,1.1]};
const scClock={x:-24.4,z:-441};
const scStatues=[{x:17.2,z:-440.6,name:'MIRELA'},{x:23.8,z:-440.6,name:'LÍVIA'},{x:17.2,z:-449.4,name:'DORA'},{x:23.8,z:-449.4,name:'ÁGATA'}];
const scMother={x:20.5,z:-445};
const scBookLetters=['G','V','E','S','R','A','U','N']; // só o tamanho e as posições da fileira (as letras da partida vêm de scLib)
// (1.35) A palavra da estante é sorteada a cada partida. Na mesa de leitura fica um livro aberto com um
// desenho (o que a palavra é) e uma fileira de traços, um por letra, com uma letra já escrita em dourado.
// A estante tem as letras da palavra e algumas a mais pra confundir; errar a ordem chama cobras.
const scLibWords=[
 {w:'SANGUE',pic:['...#...','..###..','.#####.','.#####.','#######','.#####.','..###..'],col:'a00818'},
 {w:'MORCEGO',pic:['#.....#','##.#.##','#######','.##.##.','.#####.','..#.#..','.......'],col:'1a1018'},
 {w:'CAVEIRA',pic:['.#####.','#######','#..#..#','#######','.##.##.','..###..','..#.#..'],col:'2a2018'},
 {w:'CAIXAO',pic:['..###..','.#####.','#######','.#####.','.#####.','..###..','...#...'],col:'3a2016'},
 {w:'CORVO',pic:['.......','....##.','...####','.####..','######.','..###..','..#.#..'],col:'1a1a22'},
 {w:'COBRA',pic:['.....##','....#.#','...##..','..##...','.##....','##.....','#......'],col:'2a8a3a'}
];
function scLib(S){
 if(!S.lib){const o=scLibWords[Math.floor(Math.random()*scLibWords.length)],L=[...o.w];
   const pool='BDEGILMNPRSTU'.split('').filter(c=>!o.w.includes(c));
   while(L.length<scBookLetters.length)L.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
   for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]]}
   S.lib={word:o.w,pic:o.pic,col:o.col,letters:L,shown:1+Math.floor(Math.random()*(o.w.length-1))}}
 return S.lib;
}
const scShelf={x:-23.6,z0:-549.5,step:1.5};
const scCandles=[[-3,-433.5],[3,-433.5],[-6.2,-460],[6.2,-460],[-1.8,-448.6],[1.8,-448.6],[-24,-450],[-14.4,-437.5],[24.6,-433.5],[26.2,-452.4],
 [-21.5,-461.8],[-7,-524],[7,-524],[-7,-540],[7,-540],[-7,-556],[7,-556],[-22.6,-534],[-11.6,-554],[22.6,-536],[22.6,-552],[-22.2,-565.1],[-18.8,-565.1]];   // (1.33) os dois da escada da torre ficam dos lados dela
const scTowerTorches=[];for(let k=0;k<8;k++){const a=(k+.5)*Math.PI/4;scTowerTorches.push([Math.sin(a)*8.4,-610+Math.cos(a)*8.4])}
const scChandeliers=[{sp:'hall',x:0,y:6.6,z:-445,r:15},{sp:'hall',x:-19,y:4.2,z:-445,r:9},{sp:'hall',x:20.5,y:5.2,z:-445,r:11},{sp:'upper',x:0,y:5.4,z:-536,r:12},{sp:'upper',x:0,y:5.4,z:-552,r:12},{sp:'upper',x:-17,y:4.6,z:-544,r:10},{sp:'upper',x:17,y:3.8,z:-544,r:9}];
let scFaces={hall:[],upper:[],tower:[]},scBlockers={hall:[],upper:[],tower:[]},scDoors={};
let scNav={};

function scState(){
 return camp.sc??=({stage:'ritual',book:false,items:new Set(),pendulum:false,clock:180,clockOpen:0,statues:[1,6,7,0],statuesOpen:0,motherLid:0,
   altar:[null,null,null],goldCoffin:Math.floor(Math.random()*scCoffins.length),gotOuro:false,altarOpen:0,coffins:scCoffins.map(()=>({open:0,t:0})), // (1.35) o cálice de ouro vem sorteado num caixão do salãostairBudget:0,stairT:0,hallActive:false,
   books:[],booksOpen:0,pulled:[],dagDone:false,diary:false,rpgDrop:null,relicTaken:false,quartoOpen:0,galCoffin:0,pendCoffin:0,
   ritualDone:false,ritualAnim:0,hatchOpen:0,toCastle:false,shown:new Set()});
}

// ---- Construção ----
function scWalls(rooms,list,palette){
 const inside=(x,z)=>rooms.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);
 rooms.forEach((r,idx)=>{
   const cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2,w=r.x1-r.x0,d=r.z1-r.z0,lift=idx*.0004,h=r.h;
   ground(cx,cz,w,d,palette.floor(r),lift);
   // Piso em lajotas (mármore escuro em xadrez no salão; tábuas no resto).
   for(let x=Math.ceil(r.x0)+.5;x<r.x1;x+=2)ground(x,cz,.04,d,palette.seam,.006+lift);
   for(let z=Math.ceil(r.z0)+.5;z<r.z1;z+=2)ground(cx,z,w,.04,palette.seam,.006+lift);
   face([[r.x0,h+lift,r.z0],[r.x1,h+lift,r.z0],[r.x1,h+lift,r.z1],[r.x0,h+lift,r.z1]],palette.ceil,1);
   for(let z=Math.ceil(r.z0)+1;z<r.z1;z+=3)box(cx,h-.22,z,w,.22,.26,palette.beam);
   const edges=[[r.x0,r.z0,r.x1,r.z0,0,-1],[r.x0,r.z1,r.x1,r.z1,0,1],[r.x0,r.z0,r.x0,r.z1,-1,0],[r.x1,r.z0,r.x1,r.z1,1,0]];
   for(const [ax,az,bx,bz,nx,nz] of edges){
     const len=Math.hypot(bx-ax,bz-az),steps=Math.max(1,Math.round(len/.25));let run=null;
     const flush=()=>{if(!run)return;const [s,e]=run,mx=mix(ax,bx,(s+e)/2/steps),mz=mix(az,bz,(s+e)/2/steps),seg=(e-s)/steps*len;
       const ww=nx?.5:seg,dd=nx?seg:.5,col=(Math.abs(mx*3+mz)|0)%3?palette.wall:palette.wall2;
       box(mx+nx*.25,0,mz+nz*.25,ww,h+.3,dd,col);
       box(mx+nx*.2,.0,mz+nz*.2,nx?.62:seg,.5,nx?seg:.62,palette.skirt);
       box(mx+nx*.2,h-.3,mz+nz*.2,nx?.7:seg,.3,nx?seg:.7,palette.trim);
       list.push(hitbox(mx+nx*.25,mz+nz*.25,ww,dd,h));run=null};
     for(let i=0;i<steps;i++){
       const u=(i+.5)/steps,px=mix(ax,bx,u)+nx*.06,pz=mix(az,bz,u)+nz*.06;
       if(!inside(px,pz)){if(run)run[1]=i+1;else run=[i,i+1]}else flush();
     }
     flush();
   }
 });
 // Vergas: onde uma passagem baixa encosta numa sala alta, fecha o vão de cima. A parede atravessada é a do lado
 // em que a sobreposição é fina (antes uma passagem quadrada pegava o lado errado e deixava uma fresta pro vazio).
 for(const r of rooms)if(r.name.startsWith('pass')){
   for(const o of rooms){if(o===r||o.h<=r.h+.05)continue;
     const ix0=Math.max(r.x0,o.x0),ix1=Math.min(r.x1,o.x1),iz0=Math.max(r.z0,o.z0),iz1=Math.min(r.z1,o.z1);
     if(ix1<=ix0||iz1<=iz0)continue;
     if(iz1-iz0<ix1-ix0){const ez=r.z0<o.z0?o.z0:o.z1;box((r.x0+r.x1)/2,r.h,ez,r.x1-r.x0+.3,o.h-r.h+.15,.6,palette.wall)}
     else{const ex=r.x0<o.x0?o.x0:o.x1;box(ex,r.h,(r.z0+r.z1)/2,.6,o.h-r.h+.15,r.z1-r.z0+.3,palette.wall)}
   }
 }
}
function scCandle(x,z,y=0){blockers.push(hitbox(x,z,.45,.45,1.5));box(x,y,z,.18,1.3,.18,'2a1a14');box(x,y+1.3,z,.5,.08,.5,'8a6a2a');for(const dx of [-.16,0,.16])box(x+dx,y+1.38,z,.06,.24+Math.abs(dx),.06,'efe4c8')}
function scChandelier(c){
 const {x,y,z}=c,top=scRoomsBySpace[c.sp].find(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)?.h??y+1;
 box(x,y+.2,z,.05,top-y-.2,.05,'2b2a33');
 for(let i=0;i<8;i++){const a=i*TAU/8;box(x+Math.cos(a)*1.1,y,z+Math.sin(a)*1.1,.08,.2,.08,'efe4c8');box(x+Math.cos(a)*.55,y-.02,z+Math.sin(a)*.55,1.1,.06,.06,'3a3440')}
 blob(x,y,z,.3,.18,.3,'4a3a2a',8,3);
}
// (1.36) Caixão de seis lados (pé estreito, ombro largo), num quadro qualquer: o = centro da base, U = eixo do
// comprimento (pé → cabeça), V = largura, N = pra cima/pra fora (espessura). Desenha o corpo (laterais e fundo),
// faixa de latão e cantoneiras. Serve pros caixões do salão (em pé) e pro da mãe (deitado).
function scHexPts(o,U,V,L,W,t){const h=L/2;return [[-.32,-h],[.32,-h],[.5,h*.38],[.4,h],[-.4,h],[-.5,h*.38]].map(([a,b])=>[o[0]+V[0]*a*W+U[0]*b+t[0],o[1]+V[1]*a*W+U[1]*b+t[1],o[2]+V[2]*a*W+U[2]*b+t[2]])}
function scHexCoffinBody(o,U,V,N,L,W,H,wood,dark,brass){
 const n=k=>[N[0]*k,N[1]*k,N[2]*k],base=scHexPts(o,U,V,L,W,n(0)),rim=scHexPts(o,U,V,L,W,n(H));
 face(base,dark,.7);
 for(let i=0;i<6;i++){const j=(i+1)%6;face([base[i],base[j],rim[j],rim[i]],i%2?wood:dark,.95);
   const b0=scHexPts(o,U,V,L,W,n(H-.1))[i],b1=scHexPts(o,U,V,L,W,n(H-.1))[j],up=n(.045);
   face([b0,b1,[b1[0]+up[0],b1[1]+up[1],b1[2]+up[2]],[b0[0]+up[0],b0[1]+up[1],b0[2]+up[2]]],brass,1)}
 for(const p of rim)blob(p[0],p[1],p[2],.05,.05,.05,brass,4,2);
 return rim;
}
// Tampa: placa de seis lados com moldura, cruz de latão e duas alças de cada lado.
function scHexCoffinLid(o,U,V,N,L,W,T,wood,trim,brass){
 const n=k=>[N[0]*k,N[1]*k,N[2]*k],bot=scHexPts(o,U,V,L*1.03,W*1.04,n(0)),top=scHexPts(o,U,V,L*1.03,W*1.04,n(T));
 face(top,wood,1.05);for(let i=0;i<6;i++){const j=(i+1)%6;face([bot[i],bot[j],top[j],top[i]],trim,.9)}
 const fr=scHexPts(o,U,V,L*.86,W*.84,n(T+.01));for(let i=0;i<6;i++){const j=(i+1)%6,a=fr[i],b=fr[j],m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
   face([a,b,[m[0]+N[0]*.02,m[1]+N[1]*.02,m[2]+N[2]*.02]],trim,1.15)}
 const c=(u,v,k)=>[o[0]+U[0]*u+V[0]*v+N[0]*k,o[1]+U[1]*u+V[1]*v+N[1]*k,o[2]+U[2]*u+V[2]*v+N[2]*k],q=T+.025;
 face([c(-L*.28,-.035,q),c(-L*.28,.035,q),c(L*.3,.035,q),c(L*.3,-.035,q)],brass,.9);
 face([c(L*.12,-W*.2,q),c(L*.12,W*.2,q),c(L*.18,W*.2,q),c(L*.18,-W*.2,q)],brass,.9);
}
function scCoffinMesh(x,z,lid,open){
 // (1.36) agora com cara de caixão: seis lados, tampa com moldura e cruz, latão e alças
 const side0=x<0?1:-1;
 {const o=[x-side0*.22,0,z],U=[0,1,0],V=[0,0,1],N=[side0,0,0],L=2.2,W=.95,H=.42;
  scHexCoffinBody([o[0],L/2+.02,o[2]],U,V,N,L,W,H,'2a1612','1e100c','8a6a2a');
  for(const s of [-1,1])for(const y of [.7,1.5])box(x-side0*.02,y,z+s*.47,.06,.05,.04,'c9a048');
  const lo=[o[0]+side0*(H+open*.9),L/2+.02+open*.02,o[2]+open*.4];
  if(open<1)scHexCoffinLid(lo,U,V,N,L,W,.08,'3a2016','2a160e','8a6a30');
  else{scHexCoffinLid([x+side0*1.1,.06,z+.6],[0,0,1],[1,0,0],[0,1,0],L,W,.08,'3a2016','2a160e','8a6a30');ground(x+side0*.6,z,1.2,1.1,'4a0810',.012)}
  if(open>0){const inner=scHexPts([o[0]+side0*.02,L/2+.02,o[2]],U,V,L*.92,W*.88,[0,0,0]);face(inner,'0a0406',1)}}
 return;
 // Caixão de pé, encostado na parede, virado pro salão; a tampa desliza pra frente quando abre.
 // Caixão de pé, encostado na parede, virado pro salão; a tampa desliza pra frente quando abre.
 const side=x<0?1:-1,w=.9,h=2.2;
 box(x,0,z,.5,h,w,'2a1612');box(x+side*.02,h-.05,z,.56,.12,w+.08,'4a2a1e');
 if(open<1){const dx=side*(.32+open*.9),dz=open*.4;box(x+dx,0+open*.02,z+dz,.12,h-.1,w-.1,'3a2016');box(x+dx+side*.07,1.2,z+dz,.04,.7,.08,'c9a048');box(x+dx+side*.07,1.45,z+dz,.04,.08,.36,'c9a048')}
 else{box(x+side*1.1,0,z+.6,.12,.25,w-.1,'3a2016');ground(x+side*.6,z,1.2,1.1,'4a0810',.012)}
 if(open>0)box(x+side*.2,.05,z,.05,h-.2,w-.2,'0a0406');
}
function buildStoryCastle(){
 const saved=layer,savedB=blockers;
 // ---- Salão ----
 layer=scFaces.hall=[];blockers=scBlockers.hall=[];
 scWalls(scRoomsBySpace.hall,blockers,{floor:r=>r.name==='salao'?'2a2228':r.name==='galeria'?'262028':'2a2420',seam:'1a1418',ceil:'140f14',beam:'2a1c18',wall:'3a2c34',wall2:'342830',skirt:'2a1c20',trim:'4a2a2c'});
 // Mármore em xadrez no meio do salão.
 for(let x=-10;x<10;x+=2)for(let z=-460;z<-431;z+=2)if(((x+z)/2|0)%2)ground(x+1,z+1,2,2,'332a32',.003);
 // Tapete vermelho da porta até a escadaria, subindo os degraus e no patamar.
 ground(0,-445.5,3.4,29,'c9a048',.009,true);ground(0,-445.5,3,28.6,'7a0c1a',.011,true);
 for(let k=0;k<12;k++){const z0=scRamp.z1-k*(scRamp.z1-scRamp.z0)/12,z1=z0-(scRamp.z1-scRamp.z0)/12,y0=scLanding.h*k/12,y1=scLanding.h*(k+1)/12;
   box(0,0,(z0+z1)/2,8,y1,z0-z1,k%2?'3a2c34':'342830');
   face([[-1.5,y1+.01,z0],[1.5,y1+.01,z0],[1.5,y1+.01,z1],[-1.5,y1+.01,z1]],'7a0c1a',1);
   face([[-1.5,y0,z0-.002],[1.5,y0,z0-.002],[1.5,y1,z0-.002],[-1.5,y1,z0-.002]],'6a0a16',.8)}
 terrain.push({x0:-scRamp.x,x1:scRamp.x,z0:scRamp.z0,z1:scRamp.z1,axis:'z',h0:scLanding.h,h1:0});
 terrain.push({x0:-12,x1:12,z0:scLanding.z0,z1:scLanding.z1,axis:'z',h0:scLanding.h,h1:scLanding.h});
 box(0,0,(scLanding.z0+scLanding.z1)/2,24,scLanding.h,scLanding.z1-scLanding.z0,'342830');
 ground(0,-470.5,3,3,'7a0c1a',scLanding.h+.012,true);
 // Balaústres do patamar e dos lados da escada (bloqueiam: não dá pra subir pela lateral nem cair do patamar).
 for(const s of [-1,1]){
   blockers.push(hitbox(s*8.1,-469.2,7.8,.4,scLanding.h),hitbox(s*4.15,-465,.3,8,scLanding.h));
   for(let x=4.4;x<12;x+=.8)box(s*x,scLanding.h,-469.1,.12,1,.12,'6a4a3a');box(s*8.1,scLanding.h+1,-469.1,7.8,.12,.2,'7a5a4a');
   for(let k=0;k<=10;k++){const z=scRamp.z1-k*.8,y=scLanding.h*k/10;box(s*4.15,y,z,.12,1,.12,'6a4a3a')}
   face([[s*4.15,1,scRamp.z1],[s*4.15,1,scRamp.z1-.1],[s*4.15,scLanding.h+1,scRamp.z0],[s*4.15,scLanding.h+1,scRamp.z0+.1]],'7a5a4a',1);
   box(s*4.15,0,(scRamp.z0+scRamp.z1)/2,.3,.6,8,'3a2c34');
 }
 // Atrás do Portão de Sangue: escada de pedra subindo, com tochas, até o retrato do Conde lá no alto.
 {const top=scLanding.h+12*.4;
   box(0,0,-476.5,4,scLanding.h,9,'2a2026');
   for(let k=0;k<12;k++){const z0=-472-k*.6,y=scLanding.h+(k+1)*.4;box(0,scLanding.h+k*.4,z0-.3,4,.4,.6,k%2?'3a2c34':'342830');face([[-1.3,y+.01,z0],[1.3,y+.01,z0],[1.3,y+.01,z0-.6],[-1.3,y+.01,z0-.6]],'6a0a16',1)}
   box(0,scLanding.h,-480.1,4,top-scLanding.h,1.8,'342830');face([[-1.3,top+.01,-479.2],[1.3,top+.01,-479.2],[1.3,top+.01,-481],[-1.3,top+.01,-481]],'6a0a16',1);
   for(const s of [-1,1])for(const z of [-474.5,-478.5]){const y=scLanding.h+(-472-z)/.6*.4+1.6;box(s*1.82,y,z,.16,.12,.4,'2a2018');box(s*1.8,y+.12,z,.1,.3,.1,'3a2a20');blob(s*1.8,y+.55,z,.07,.14,.07,'ffb040',5,2)}
   // (1.36) Lá no alto a escada não termina mais num quadro: tem um arco de pedra aberto, com as portas de
   // ferro entreabertas, e por dentro os degraus continuam subindo pro andar de cima (com luz de vela lá no fundo).
   // O retrato do Conde ficou pequeno, em cima do arco.
   {const zw=-480.86,ay=top+2.6;
    face([[-1.05,top+.01,zw+.02],[1.05,top+.01,zw+.02],[1.05,ay,zw+.02],[-1.05,ay,zw+.02]],'070406',1);
    for(let k=0;k<5;k++)face([[-1,top+.01+k*.32,zw+.015],[1,top+.01+k*.32,zw+.015],[1,top+.01+k*.32+.05,zw+.015],[-1,top+.01+k*.32+.05,zw+.015]],k<4?'1e1418':'3a2410',1);
    face([[-.5,top+1.7,zw+.012],[.5,top+1.7,zw+.012],[.4,top+2.3,zw+.012],[-.4,top+2.3,zw+.012]],'4a2a10',.6);
    for(const s of [-1,1]){box(s*1.22,top,zw+.1,.36,ay-top,.28,'4a3a40');box(s*1.22,top,zw+.1,.5,.3,.36,'3e3038');
      box(s*.74,top,zw+.32,.08,ay-top-.15,.62,'2a2228');for(let k=0;k<3;k++)box(s*.74,top+.4+k*.7,zw+.32,.1,.06,.66,'5a5058')}
    for(let k=0;k<7;k++){const a=Math.PI*k/6,x=Math.cos(a)*1.22,y=ay+Math.sin(a)*.55;box(x,y-.16,zw+.1,.34,.32,.3,k%2?'4a3a40':'54444a')}
    box(0,ay+.85,zw+.06,1.1,.8,.08,'c9a048');box(0,ay+.9,zw+.1,.96,.68,.05,'2a1418');blob(0,ay+1.3,zw+.14,.2,.26,.04,'d8c8b8',8,3);box(0,ay+.98,zw+.13,.6,.32,.04,'5a0a14');}
   blockers.push(hitbox(0,-476.6,4,9.2,13));}
 // Colunas, caixões, bandeiras, janelas góticas com vitral vermelho e o lustre.
 for(const [x,z] of scColumns){box(x,0,z,1.1,scH,1.1,'3e3038');box(x,0,z,1.5,.5,1.5,'2e2228');box(x,scH-.6,z,1.4,.4,1.4,'4a3a40');blockers.push(hitbox(x,z,1.1,1.1,scH))}
 for(const [x,z] of scCoffins)blockers.push(hitbox(x,z,.6,1,2.2));
 for(const s of [-1,1])for(const z of [-440,-452,-464]){
   box(s*11.7,3,z,.06,3.4,1.5,'6a0a14');box(s*11.68,3,z,.08,.2,1.6,'c9a048');face([[s*11.66,3,z-.75],[s*11.66,3,z+.75],[s*11.66,2.4,z]],'6a0a14',.9);
 }
 for(const s of [-1,1])for(const z of [-436,-449]){
   const wx=s*11.74;face([[wx,3,z-.9],[wx,3,z+.9],[wx,6.6,z+.9],[wx,6.6,z-.9]],'1a0a10',1);
   for(let k=0;k<3;k++)face([[wx-s*.01,3.2+k*1.1,z-.8],[wx-s*.01,3.2+k*1.1,z+.8],[wx-s*.01,4.1+k*1.1,z+.8],[wx-s*.01,4.1+k*1.1,z-.8]],k===1?'8a1a2a':'4a0a18',1);
   face([[wx-s*.02,6.6,z-.9],[wx-s*.02,6.6,z+.9],[wx-s*.02,7.4,z]],'5a0a1a',1);
 }
 // Altar dos três cálices.
 box(scAltar.x,0,scAltar.z,3.8,.95,1.2,'4a3a40');box(scAltar.x,.95,scAltar.z,4,.1,1.35,'6a5a60');blockers.push(hitbox(scAltar.x,scAltar.z,3.8,1.2,1));
 for(const dx of scAltar.slots)face(Array.from({length:8},(_,i)=>[scAltar.x+dx+Math.cos(i*TAU/8)*.22,1.06,scAltar.z+Math.sin(i*TAU/8)*.22]),'2a1a1e',1);
 // Rosa dos ventos no piso: as letras vêm como placas (N aponta pra escadaria, L pra Galeria).
 for(let k=0;k<16;k++){const a=k*TAU/16,b=(k+1)*TAU/16;face([[Math.sin(a)*2.2,.013,-440+Math.cos(a)*2.2],[Math.sin(b)*2.2,.013,-440+Math.cos(b)*2.2],[Math.sin(b)*2.5,.013,-440+Math.cos(b)*2.5],[Math.sin(a)*2.5,.013,-440+Math.cos(a)*2.5]],'c9a048',1)}
 for(const [dx,dz,c] of [[0,-1,'d8b858'],[1,0,'9a8a6a'],[0,1,'9a8a6a'],[-1,0,'9a8a6a']])face([[dx*2.1,.016,-440+dz*2.1],[dz*.35,.016,-440-dx*.35],[-dz*.35,.016,-440+dx*.35]],c,1);
 // Sangue no chão e nos degraus.
 for(const [x,z,w,d] of [[-9.6,-446.4,1.4,.9],[9.4,-438.6,1.1,.7],[.6,-463,.8,2.2],[-1.2,-457,.9,.6],[2.4,-452.5,.6,.5]])ground(x,z,w,d,'4a0810',.014);
 for(const [x,z] of scCandles)if(scSpaceOf(z)==='hall')scCandle(x,z);
 for(const c of scChandeliers)if(c.sp==='hall')scChandelier(c);
 // Sala do Relógio: estantes, relógio de pêndulo (o vidro mostra se o pêndulo está lá) e a estante que esconde a sala secreta.
 for(const [x,z,w,d] of [[-24.6,-447,.7,5],[-18.7,-453.6,3.4,.7],[-16,-436.4,4,.7],[-24.6,-436.8,.7,1.2]]){box(x,0,z,w,3.6,d,'3a2418');for(let k=0;k<4;k++)box(x,.5+k*.82,z,w*.98+.02,.06,d*.98+.02,'2a1810');blockers.push(hitbox(x,z,w,d,3.6))}
 box(scClock.x,0,scClock.z,.7,3.5,1.2,'4a2a1c');box(scClock.x+.02,3.5,scClock.z,.8,.16,1.3,'5a3a28');
 // Mostrador grande: aro dourado, fundo claro, doze marcas (as do 12, 3, 6 e 9 maiores) e o miolo de latão.
 {const fx=scClock.x+.36,fy=2.65,fz=scClock.z;
   face(Array.from({length:16},(_,k)=>[fx,fy+Math.cos(k*TAU/16)*.55,fz-Math.sin(k*TAU/16)*.55]),'c9a048',1);
   face(Array.from({length:16},(_,k)=>[fx+.01,fy+Math.cos(k*TAU/16)*.48,fz-Math.sin(k*TAU/16)*.48]),'e8dcc0',1);
   for(let k=0;k<12;k++){const a=k*TAU/12,big=k%3===0,r0=big?.33:.38,r1=.45,w=big?.035:.018,ca=Math.cos(a),sa=Math.sin(a);
     face([[fx+.02,fy+ca*r0-sa*w,fz-sa*r0-ca*w],[fx+.02,fy+ca*r0+sa*w,fz-sa*r0+ca*w],[fx+.02,fy+ca*r1+sa*w,fz-sa*r1+ca*w],[fx+.02,fy+ca*r1-sa*w,fz-sa*r1-ca*w]],'1a1410',1)}
 }
 // Mesinha ao lado do relógio com a página solta do diário.
 box(-21.4,0,-437.4,.55,1.05,.55,'3a2418');box(-21.4,1.05,-437.4,.8,.08,.7,'5a3a28');box(-21.4,1.14,-437.4,.42,.02,.32,'d8ccb0');
 box(-21.4,1.14,-437.4,.3,.021,.02,'5a4a3a');box(-21.4,1.14,-437.33,.3,.021,.02,'5a4a3a');box(-21.4,1.14,-437.47,.24,.021,.02,'5a4a3a');blockers.push(hitbox(-21.4,-437.4,.6,.6,1.1));box(scClock.x+.2,.4,scClock.z,.3,1.4,.6,'1a100c');blockers.push(hitbox(scClock.x,scClock.z,.7,1.2,3.5));
 scDoors.bookcase=hitbox(-21.75,-454.4,2.5,.4,3);blockers.push(scDoors.bookcase);
 // Sala secreta: pedestal do cálice de prata e um baú.
 box(-21.5,0,-460,.8,1,.8,'4a3a40');box(-24,0,-462,1.2,.7,.7,'4a2a1c');blockers.push(hitbox(-21.5,-460,.8,.8,1));
 // Galeria das Serpentes: o caixão da mãe no meio, as quatro irmãs em pedestais, o caixão do pêndulo.
 box(scMother.x,0,scMother.z,1.6,.12,2.9,'1e1416');blockers.push(hitbox(scMother.x,scMother.z,1.4,2.6,.9)); // (1.36) o caixão em si é desenhado no draw (seis lados)
 for(const s of scStatues){box(s.x,0,s.z,1,.9,1,'4a4452');blockers.push(hitbox(s.x,s.z,1,1,2.6))}
 blockers.push(hitbox(25.8,-455.5,1,2.2,.8)); // (1.29) o caixão do pêndulo é desenhado no scDraw (scDrawPendulumCoffin)
 // Os quadros da Galeria (prints do jogo em pixel) são desenhados em castle-gallery.js.
 // Portas de ferro: patamar (Portão de Sangue, sobe pro andar de cima).
 scDoors.blood=hitbox(0,-471.6,4,.4,scLanding.h+4);blockers.push(scDoors.blood);
 labels.push({x:0,y:2.2,z:-440,text:'N ↑ · L →',range:5});
 labels.push({x:-21,y:2.6,z:-444,text:'SALA DO RELÓGIO',range:7},{x:20.5,y:3,z:-436,text:'GALERIA DAS SERPENTES',range:8});
 for(const s of scStatues)labels.push({x:s.x,y:2.9,z:s.z,text:s.name,range:4.5});

 scBuildPerkShrines('hall');scBuildBottleStands();

 // ---- Andar de cima ----
 layer=scFaces.upper=[];blockers=scBlockers.upper=[];
 scWalls(scRoomsBySpace.upper,blockers,{floor:r=>r.name==='galeria2'?'2a2024':r.name==='biblioteca'?'2e2218':'2a2228',seam:'1a1214',ceil:'120c10',beam:'2a1a16',wall:'3a2a30',wall2:'34262c',skirt:'2a1a1c',trim:'4a2228'});
 ground(0,-541,3,40,'c9a048',.009,true);ground(0,-541,2.6,39.6,'7a0c1a',.011,true);
 // Retratos, tapeçarias, panóplias e brasões das paredes: castle-gallery.js (longe das passagens de z -546 a -542).
 for(const [x,z] of [[-7.5,-532],[7.5,-532],[-7.5,-548],[7.5,-548]]){box(x,0,z,1,6.5,1,'3e3038');blockers.push(hitbox(x,z,1,1,6.5))}
 // Caixão da Filha no fim da galeria, num estrado.
 box(0,0,-559.5,4,.4,3,'3a2a30');box(0,.4,-559.5,1.2,.8,2.4,'1a0a10');box(0,1.2,-559.5,1.3,.1,2.5,'5a0a14');blockers.push(hitbox(0,-559.5,1.6,2.6,1.3));
 // Biblioteca: estantes altas, mesa de leitura e a estante dos livros vermelhos (parede oeste).
 for(const [x,z,w,d] of [[-23.7,-543.75,.6,12.5],[-17,-532.5,5,.6],[-13.4,-555.4,4,.6],[-17,-547,4,.5],[-17,-538,4,.5]]){box(x,0,z,w,4.6,d,'3a2418');for(let k=0;k<5;k++)box(x,.4+k*.85,z,w+.02,.06,d+.02,'2a1810');blockers.push(hitbox(x,z,w,d,4.6))}
 // Livros nas estantes do meio da sala: deitados ao longo da prateleira, um do lado do outro, com alturas variadas.
 for(const [x,z,d] of [[-17,-547,4],[-17,-538,4]])for(let row=0;row<4;row++){let bx=x-d/2+.12;const r=(row*7+z)|0;
   while(bx<x+d/2-.15){const w=.07+((bx*31+r)%3+3)%3*.02,h=.36+((bx*17+row)%4+4)%4*.05,c=['4a2a1c','2a3a4a','3a4a2a','5a4a2a','3a2a3a','5a2a1c'][((((bx*13+row*3)|0)%6)+6)%6];
     for(const s of [-1,1])box(bx+w/2,.46+row*.85,z+s*.19,w,h,.14,c);bx+=w+.012}}
 // Prateleira da parede oeste: livros comuns em volta dos oito vermelhos (que ficam no meio da fileira, um a cada 1,5 m).
 for(let z=-549.85;z<-537.6;z+=.1){const near=scBookLetters.some((_,i)=>Math.abs(z-(scShelf.z0+i*scShelf.step))<.17);if(near)continue;
   const h=.34+((z*37)%4+4)%4*.05;box(scShelf.x+.3,1.37,z,.2,h,.085,['4a2a1c','2a3a4a','3a4a2a','5a4a2a','3a2a3a'][((((z*10)|0)%5)+5)%5])}
 // (1.36) As estantes das paredes estavam vazias (só as tábuas): agora todas as prateleiras têm livro.
 {const cols=['4a2a1c','2a3a4a','3a4a2a','5a4a2a','3a2a3a','5a2a1c','2a2a2a'],hsh=(a,b)=>((Math.sin(a*12.9898+b*78.233)*43758.5453)%1+1)%1;
  for(const k of [0,2,3,4])for(let z=-549.85;z<-537.6;z+=.1){const y=.46+k*.85,h=.3+hsh(z,k)*.22;if(hsh(z*3,k)<.06)continue;box(scShelf.x+.3,y,z,.2,h,.085,cols[(hsh(z,k*7)*7)|0])}
  for(const [x0,x1,zf] of [[-19.4,-14.6,-532.5-.22],[-15.3,-11.5,-555.4+.22]])for(let k=0;k<5;k++){let bx=x0;while(bx<x1){const w=.07+hsh(bx,k)*.06,h=.3+hsh(bx*2,k)*.24;if(hsh(bx*5,k)>.07)box(bx+w/2,.46+k*.85,zf,w,h,.16,cols[(hsh(bx,k*3)*7)|0]);bx+=w+.012}}}
 box(-14,0,-545,2.2,.8,1.1,'4a2a1c');blockers.push(hitbox(-14,-545,2.2,1.1,.9));
 scDoors.shelf=hitbox(-20.75,-556,2.5,.4,3);blockers.push(scDoors.shelf);
 // Escada da torre (de ferro, presa na parede norte da sala escondida).
 for(const sx of [-20.82,-20.18]){box(sx,0,-565.62,.06,4,.06,'5a5560')}
 for(let y=.32;y<3.9;y+=.34)box(-20.5,y,-565.62,.64,.04,.05,'7a7480');
 face([[-21.25,3.998,-566],[-19.75,3.998,-566],[-19.75,3.998,-565],[-21.25,3.998,-565]],'050407',1);
 blockers.push(hitbox(-20.5,-565.75,.9,.3,4));
 // (1.33) Antessala da torre: tapete vermelho até a escada, moldura dourada em volta dela, estandartes
 // do Conde nas paredes e duas serpentes de pedra guardando a entrada.
 ground(-20.5,-561.8,1.9,7.4,'c9a048',.009,true);ground(-20.5,-561.8,1.5,7.2,'7a0c1a',.011,true);
 for(let z=-564.9;z<-558.6;z+=.9)ground(-20.5,z,.5,.08,'c9a048',.013,true);
 for(const sx of [-21.18,-19.82])box(sx,0,-565.8,.22,4,.2,'8a6a2a');
 box(-20.5,3.55,-565.8,1.6,.3,.22,'8a6a2a');box(-20.5,3.62,-565.7,.5,.5,.08,'c9a048');
 blob(-20.5,3.87,-565.62,.12,.12,.04,'7a0c1a',6,3);
 for(const [wx,dir] of [[-22.97,1],[-18.03,-1]])for(const bz of [-563.2,-560.4]){
   const f=wx+dir*.01;
   face([[f,3.5,bz-.42],[f,3.5,bz+.42],[f,1.3,bz+.42],[f,.95,bz],[f,1.3,bz-.42]],'6a0a16',1);
   face([[f+dir*.005,3.5,bz-.42],[f+dir*.005,3.5,bz+.42],[f+dir*.005,3.38,bz+.42],[f+dir*.005,3.38,bz-.42]],'c9a048',1);
   face([[f+dir*.006,2.7,bz-.16],[f+dir*.006,2.7,bz+.16],[f+dir*.006,2.1,bz+.16],[f+dir*.006,2.1,bz-.16]],'c9a048',.9);
   face([[f+dir*.007,2.62,bz-.1],[f+dir*.007,2.62,bz+.1],[f+dir*.007,2.18,bz+.1],[f+dir*.007,2.18,bz-.1]],'2a0a10',1);
   box(wx+dir*.06,3.52,bz,.06,.06,1,'3a2a1c');
 }
 for(const sx of [-22.35,-18.65]){
   box(sx,0,-558.9,.7,.9,.7,'4a4452');box(sx,.9,-558.9,.8,.08,.8,'5a5462');
   blob(sx,1.2,-558.9,.28,.24,.28,'5a5462',8,4);blob(sx,1.62,-558.95,.16,.24,.14,'5a5462',8,4);blob(sx,1.84,-559.08,.15,.09,.2,'5a5462',8,3);
   for(const dx of [-.06,.06])box(sx+dx,1.86,-559.27,.03,.03,.02,'c02030');
   blockers.push(hitbox(sx,-558.9,.7,.7,1.9));
 }
 // Quarto dela: cama com dossel, penteadeira com espelho, baú.
 box(19,0,-550,3,.6,2.2,'3a1a22');box(19,.6,-550,3,.2,2.2,'8a1a2a');for(const [dx,dz] of [[-1.4,-1],[1.4,-1],[-1.4,1],[1.4,1]])box(19+dx,0,-550+dz,.1,3,.1,'2a1a14');box(19,3,-550,3,.1,2.2,'5a0a14');
 blockers.push(hitbox(19,-550,3,2.2,1));blockers.push(hitbox(23.2,-538,.8,1.7,1)); // a penteadeira é desenhada em castle-gallery.js (a gaveta abre)
 scDoors.quarto=hitbox(9.75,-544,.4,4,3);blockers.push(scDoors.quarto);
 scBuildQuarto();   // (1.33) móveis, retratos e a caixinha de música (castle-quarto.js)
 for(const [x,z] of scCandles)if(scSpaceOf(z)==='upper')scCandle(x,z);
 for(const c of scChandeliers)if(c.sp==='upper')scChandelier(c);
 // (1.36) o rótulo "BIBLIOTECA" que ficava solto no ar saiu (texto óbvio)

 scBuildPerkShrines('upper');

 // ---- Torre ----
 layer=scFaces.tower=[];blockers=scBlockers.tower=[];
 const {x:tx,z:tz,R}=scTower;
 for(let k=0;k<24;k++){const a=k*TAU/24,b=(k+1)*TAU/24;face([[tx,0,tz],[tx+Math.sin(a)*(R+.4),0,tz+Math.cos(a)*(R+.4)],[tx+Math.sin(b)*(R+.4),0,tz+Math.cos(b)*(R+.4)]],k%2?'3a3440':'34303a',1)}
 for(let r=2;r<R;r+=2.2)for(let k=0;k<24;k++){const a=k*TAU/24,b=(k+1)*TAU/24;face([[tx+Math.sin(a)*r,.008,tz+Math.cos(a)*r],[tx+Math.sin(b)*r,.008,tz+Math.cos(b)*r],[tx+Math.sin(b)*(r+.06),.008,tz+Math.cos(b)*(r+.06)],[tx+Math.sin(a)*(r+.06),.008,tz+Math.cos(a)*(r+.06)]],'26222c',1)}
 // Parapeito com ameias, e a pedra da torre descendo até se perder lá embaixo.
 for(let k=0;k<32;k++){const a=k*TAU/32,b=(k+1)*TAU/32,o=R+.4,i=R;
   if(k===7||k===8||k===23||k===24){const p=(ang,rad,y)=>[tx+Math.sin(ang)*rad,y,tz+Math.cos(ang)*rad];face([p(a,o,-40),p(b,o,-40),p(b,o,0),p(a,o,0)],'363040',1);continue} // (1.34) vão das pontes pras torrinhas
   const p=(ang,rad,y)=>[tx+Math.sin(ang)*rad,y,tz+Math.cos(ang)*rad];
   face([p(a,o,-40),p(b,o,-40),p(b,o,1.1),p(a,o,1.1)],k%2?'3a3442':'363040',1);
   face([p(a,i,0),p(b,i,0),p(b,i,1.1),p(a,i,1.1)],'443e4c',.9);
   face([p(a,i,1.1),p(b,i,1.1),p(b,o,1.1),p(a,o,1.1)],'504a58',1.1);
   if(k%2===0){const m=(a+b)/2;box(tx+Math.sin(m)*(R+.2),1.1,tz+Math.cos(m)*(R+.2),.7,.8,.7,'4a4452')}
 }
 // Lá embaixo: telhados do castelo e a vila escura, só silhueta, pra não parecer que a torre flutua.
 for(let k=0;k<40;k++){const a=k*TAU/40,b=(k+1)*TAU/40,r0=26,r1=140;face([[tx+Math.sin(a)*r0,-24,tz+Math.cos(a)*r0],[tx+Math.sin(b)*r0,-24,tz+Math.cos(b)*r0],[tx+Math.sin(b)*r1,-30,tz+Math.cos(b)*r1],[tx+Math.sin(a)*r1,-30,tz+Math.cos(a)*r1]],k%3?'0e1014':'101418',1)}
 for(const [dx,dz,w,h] of [[-16,10,10,6],[15,8,9,8],[-18,-12,8,7],[17,-14,10,5],[0,18,14,4]]){box(tx+dx,-24,tz+dz,w,h+12,w*.7,'1a1820');face([[tx+dx-w/2,h-12,tz+dz-w*.35],[tx+dx+w/2,h-12,tz+dz-w*.35],[tx+dx,h-8,tz+dz]],'14121a',1)}
 for(let k=0;k<26;k++){const a=k*2.39,r=50+(k*37%70);box(tx+Math.sin(a)*r,-28.5,tz+Math.cos(a)*r,2.4,1.4,2,'15141a');if(k%3===0)box(tx+Math.sin(a)*r+.6,-27.6,tz+Math.cos(a)*r-1.01,.4,.4,.02,'c08a3a')}
 // Altar da Boomstick anciã, braseiros e o alçapão por onde a escada chega.
 box(tx,0,tz-6.4,1.6,1,1,'4a4452');box(tx,1,tz-6.4,1.8,.1,1.2,'6a6472');blockers.push(hitbox(tx,tz-6.4,1.6,1,1.1));
 face([[tx-.75,.004,-601.6],[tx+.75,.004,-601.6],[tx+.75,.004,-603],[tx-.75,.004,-603]],'0a080c',1);
 for(const [x,z] of scTowerTorches){box(x,0,z,.4,1.6,.4,'3a3440');box(x,1.6,z,.6,.2,.6,'5a5462')}
 // (1.27) A arena deixou de ser um círculo liso: quatro pilares quebrados servem de abrigo contra as bolas
 // de fogo, e três postes de ferro seguram os sinos de prata (campaign/castle-bosses.js).
 for(const [x,z,w,d,h] of scTowerCover){box(x,0,z,w,h,d,'4a4452');box(x,h,z,w*.8,.25,d*.8,'565060');box(x+w*.2,h+.25,z-d*.1,w*.35,.3,d*.4,'4a4452');blockers.push(hitbox(x,z,w,d,h+.4))}
 for(const b of scTowerBells){box(b.x,0,b.z,.22,4.9,.22,'2a2830');box(b.x,4.9,b.z,1,.12,.12,'3a3840');box(b.x,0,b.z,.6,.3,.6,'3a3440');blockers.push(hitbox(b.x,b.z,.3,.3,5))}
 scBuildTurrets(); // (1.34) duas torrinhas com telhado ligadas por pontes (count134.js)
 // postes de ferro dos cadeados que prendem a Boomstick anciã (relic-chains.js)
 for(const L of relicLocks){box(L.x,0,L.z,.24,L.y+.1,.24,'2a2830');blockers.push(hitbox(L.x,L.z,.15,.15,4))}
 layer=saved;blockers=savedB;
 // (1.27) A passagem antiga e a escada pro adro agora são parte da masmorra (campaign/crypt.js).
}

// ---- Colisão e caminho ----
function scBlocked(x,z,r){
 const sp=scSpaceOf(z);
 if(sp==='tower'){
   if(Math.hypot(x-scTower.x,z-scTower.z)>scTower.R-.35-r)return true;
 }else{
   // (1.27) A folga é medida contra a união das salas, não sala por sala: as passagens entram só meio metro
   // nas salas, e com a margem de cada uma sozinha sobrava uma faixa onde ninguém cabia (prendia na Sala do Relógio).
   const rooms=scRoomsBySpace[sp],inAny=(px,pz)=>rooms.some(R=>px>R.x0&&px<R.x1&&pz>R.z0&&pz<R.z1),d=r*.71;
   if(!inAny(x,z)||!inAny(x+r,z)||!inAny(x-r,z)||!inAny(x,z+r)||!inAny(x,z-r)||!inAny(x+d,z+d)||!inAny(x-d,z+d)||!inAny(x+d,z-d)||!inAny(x-d,z-d))return true;
 }
 return scBlockers[sp].some(b=>!b.open&&!b.walkable&&Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r);
}
function scNavFor(sp){
 const g=scGrids[sp],n=g.cols*g.rows;
 let nav=scNav[sp];
 if(!nav){nav=scNav[sp]={free:new Uint8Array(n),dist:new Int16Array(n),at:-9};for(let i=0;i<n;i++)nav.free[i]=scBlocked(g.x0+(i%g.cols)*g.step,g.z0+Math.floor(i/g.cols)*g.step,.42)?0:1}
 if(clock-nav.at<.4)return nav;
 nav.at=clock;nav.dist.fill(-1);
 const id=(x,z)=>{const c=Math.round((x-g.x0)/g.step),r=Math.round((z-g.z0)/g.step);return c<0||r<0||c>=g.cols||r>=g.rows?-1:r*g.cols+c};
 let start=id(cam.x,cam.z);
 if(start<0||!nav.free[start]){let best=-1,bd=9;for(let dc=-3;dc<=3;dc++)for(let dr=-3;dr<=3;dr++){const k=start+dc+dr*g.cols;if(k>=0&&k<n&&nav.free[k]){const d=Math.hypot(dc,dr);if(d<bd){bd=d;best=k}}}start=best}
 if(start<0)return nav;
 const queue=[start];nav.dist[start]=0;
 for(let q=0;q<queue.length;q++){
   const cur=queue[q],c=cur%g.cols;
   for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
     if(c+dc<0||c+dc>=g.cols)continue;const k=cur+dc+dr*g.cols;
     if(k<0||k>=n||!nav.free[k]||nav.dist[k]>=0)continue;nav.dist[k]=nav.dist[cur]+1;queue.push(k);
   }
 }
 return nav;
}
function scResetNav(){scNav={}}
function scStep(e){
 const sp=scSpaceOf(e.z),g=scGrids[sp],nav=scNavFor(sp);
 const c=Math.round((e.x-g.x0)/g.step),r=Math.round((e.z-g.z0)/g.step),here=r*g.cols+c;
 let best=null,bd=nav.dist[here]>=0?nav.dist[here]:9999;
 for(let dc=-1;dc<=1;dc++)for(let dr=-1;dr<=1;dr++){
   if(!dc&&!dr)continue;const cc=c+dc,rr=r+dr;if(cc<0||rr<0||cc>=g.cols||rr>=g.rows)continue;
   const k=rr*g.cols+cc;if(nav.dist[k]<0||nav.dist[k]>=bd)continue;bd=nav.dist[k];best={x:g.x0+cc*g.step,z:g.z0+rr*g.step};
 }
 return best;
}

// ---- Espaços: entrar, sair e onde a câmera fica ----
function scGo(sp,fromCut=false){
 camp.space=sp;camp.inCrypt=false;
 const [x,z,yaw]=scArrive[sp];
 Object.assign(cam,{x,z,yaw,pitch:0});velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 if(fromCut&&campCut)Object.assign(campCut.saved,{x,z,yaw,pitch:0});
 mobs=mobs.filter(m=>m.castle&&scSpaceOf(m.z)===sp);spawnLeft=0;scResetNav();
 campObjective();
}
// Saída secreta da masmorra: sobe a escada e sai num alçapão no adro, na frente do castelo.
const scCourtHatch=[-3.6,51.2];
function scExitCrypt(){
 if(camp.stairs)return;
 const S=scState();camp.stairs=true;
 const [hx,hz]=scCourtHatch;
 campPlay([
   {from:campLook(cryptCastleLadder[0]-3.6,1.8,cryptCastleLadder[1]+.4,cryptCastleLadder[0],2,cryptCastleLadder[1]),to:[cryptCastleLadder[0]-.5,1.8,cryptCastleLadder[1],Math.PI/2,-.05],dur:1,sfx:()=>campFootsteps(3,.28)},
   {from:[cryptCastleLadder[0]-.5,1.8,cryptCastleLadder[1],Math.PI/2,-.05],to:[cryptCastleLadder[0]-.55,4.75,cryptCastleLadder[1],Math.PI/2,.35],dur:2.6,ladder:true,sfx:()=>campLadderClank(8,.3)},
   {from:campLook(hx,.3,hz,hx+2,1.8,hz+6),to:campLook(hx,1.75,hz-.4,0,4,64),dur:1.4,sfx:()=>{scLeaveCryptToCourt(true);campLadderClank(2,.3);sound(90,.6,'sawtooth')}},
   {from:campLook(0,3,46,0,6,64),to:campLook(0,5,52,0,7,64.4),dur:3.4,card:chapterCards[5],sfx:()=>{campStatic(1.2,.03);sound(55,2,'sawtooth')}},
   {from:campLook(-2.4,1.5,52.4,0,.1,54.2),dur:2.6,line:''}
 ],()=>{camp.stairs=false;if(camp.inCrypt)scLeaveCryptToCourt(true);campChapter(5);tell('O CASTELO',2)});
}
function scLeaveCryptToCourt(fromStairs){
 const S=scState();
 camp.inCrypt=false;S.toCastle=true;S.hatchOpen=1;
 Object.assign(cam,{x:scCourtHatch[0],z:scCourtHatch[1]+.8,yaw:0,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 if(fromStairs&&campCut)Object.assign(campCut.saved,{x:scCourtHatch[0],z:scCourtHatch[1]+.8,yaw:0,pitch:0});
 // Os portões dos jardins abrem: a vila continua ligada ao adro e as ondas voltam.
 for(const d of doors)if((d.name==='Bosque dos Pinheiros'||d.name==='Ruínas do Claustro')&&d.open<1)d.opening=true;
 camp.epilogue=true;camp.stage='castle';
 campObjective();
}
// O Necronomicon caído no chão do adro: abre na tela (necronomicon.js) e, ao fechar, acorda o círculo de sangue.
const scLectern=[0,54.2];
function scReadBook(){
 const S=scState();
 necroOpen(()=>{
   if(!S.necroTaken){S.necroTaken=true;S.items.add('necro');campHud()}
   if(!S.book)scBookRitual();
 });
}
function scBookRitual(){
 const S=scState();if(S.book)return;
 S.book=true;
 campPlay([
   {from:campLook(0,1.6,52.6,0,.1,54.3),to:campLook(0,1.2,53.3,0,.1,54.3),dur:2.4,line:'',sfx:()=>sound(160,.5,'triangle')},
   {from:campLook(9,6,50,0,0,59.8),to:campLook(-9,6,50,0,0,59.8),dur:3.4,line:'',sfx:()=>{S.ritualAnim=.01;sound(55,1.4,'sawtooth')}},
   {from:campLook(0,13,48,0,0,59.8),to:campLook(0,12,51,0,0,59.8),dur:2.6,line:''}
 ],()=>{S.ritualAnim=Math.max(S.ritualAnim,.01);tell('RITUAL DE SANGUE',2.6);campObjective()});
}
// (1.36) durante o ritual das 66 (as fitas) as mortes não contam pras 30 almas do portão: o portão só abre no fim dele
function campaignRitualReady(){return !camp.on||(!!camp.sc?.book&&!(camp.sc.tapeRitual&&!camp.sc.tapeRitual.done))}
function campaignRitualDone(){
 if(!camp.on)return;
 const S=scState();S.ritualDone=true;S.ritualAnim=Math.max(S.ritualAnim,1);
 campPlay([
   {from:campLook(10,7,48,0,0,59.8),to:campLook(4,4,52,0,1,62),dur:3,line:'',shake:.02,sfx:()=>sfxCampAt('ritual',0,59.8)},
   {from:campLook(0,1.8,56,0,3,64.4),to:campLook(0,2.4,60,0,3.4,64.4),dur:2.6,line:''}
 ],()=>campObjective());
}
// Portão aberto: entrar leva pro salão (na campanha o castelo do Solo fica fechado).
function scEnterCastle(){
 const S=scState();if(camp.stairs||camp.space)return;
 camp.stairs=true;S.stage='hall';
 mobs=[];spawnLeft=0;
 campPlay([
   {from:campLook(0,1.8,60,0,2.2,66),to:campLook(0,1.8,63.4,0,2,68),dur:1.4,sfx:()=>{campFootsteps(4,.3);sound(70,1,'sawtooth')}},
   {from:campLook(0,6,-431,0,2,-470),to:campLook(0,4.2,-436,0,3,-470),dur:3.6,card:chapterCards[6],sfx:()=>{scGo('hall',true);sound(55,2.4,'triangle');campStatic(.8,.02)}},
   {from:campLook(-6,2,-444,-10.8,1.4,-446),dur:2.4,line:'Caixões encostados nas paredes. Alguns estão com a tampa entreaberta.',sfx:()=>sound(140,.3,'square')},
   {from:campLook(0,2.6,-455,0,scLanding.h+1,-471),to:campLook(0,3.6,-458,0,scLanding.h+2,-471),dur:2.6},
   {from:campLook(-2,2.2,-446,0,1,-450),dur:2.4}
 ],()=>{camp.stairs=false;if(camp.space!=='hall')scGo('hall',true);S.hallActive=true;S.stairBudget=18;campChapter(6);tell('O SALÃO DO CONDE',2.2);campObjective()});
}
// Portão de sangue aberto: sobe pro andar de cima.
function scGoUpstairs(){
 const S=scState();if(camp.stairs)return;
 camp.stairs=true;
 campPlay([
   {from:campLook(0,2.6,-459,0,scLanding.h+2,-472),to:campLook(0,scLanding.h+1.9,-468.6,0,scLanding.h+2.2,-472),dur:1.8,line:'O portão de sangue aberto. Lá em cima, alguém cantarola.',sfx:()=>{sfxCampAt('gate',0,-471.6);campFootsteps(5,.3)}},
   {from:campLook(0,scLanding.h+4.2,-475.5,0,scLanding.h+6.6,-481),to:campLook(0,scLanding.h+6.5,-479.9,0,scLanding.h+7.2,-482),dur:1.6,sfx:()=>{campFootsteps(5,.26);sfxNamed('creak',.5,.8)}},
   {from:campLook(0,2,-521,0,1.6,-540),to:campLook(0,1.8,-523,0,1.4,-556),dur:2.2,sfx:()=>scGo('upper',true)}
 ],()=>{camp.stairs=false;if(camp.space!=='upper')scGo('upper',true);S.stage='upper';if(!S.dagDone&&!S.dagStarted){S.dagStarted=true;campStartDaughter()}campObjective()});
}
function scGoTower(){
 const S=scState();if(camp.stairs)return;
 camp.stairs=true;
 campPlay([
   {from:campLook(-20.5,1.8,-560,-20.5,2.2,-566),to:[-20.5,1.8,-565,Math.PI,-.05],dur:1,sfx:()=>campFootsteps(3,.28)},
   // (1.35) a câmera para logo abaixo do teto (antes passava dele e mostrava o céu), olhando pro alçapão
   {from:[-20.5,1.8,-564.8,Math.PI,-.05],to:[-20.5,3.55,-564.95,Math.PI,.5],dur:2.6,ladder:true,sfx:()=>campLadderClank(9,.29)},
   {from:campLook(0,.4,-602.3,0,1.6,-610),to:campLook(0,1.8,-603.4,0,1.6,-612),dur:1.4,sfx:()=>{scGo('tower',true);sound(60,1.4,'sawtooth')}}
 ],()=>{camp.stairs=false;if(camp.space!=='tower')scGo('tower',true);S.stage='tower';campStartDracula()});
}

// ---- Enigmas ----
const scClockText=m=>{const h=Math.floor(m/60)%12||12,mm=m%60;return h+':'+String(mm).padStart(2,'0')};
function scTurnClock(){
 const S=scState();
 if(!S.pendulum){sound(220,.08,'square');return}
 if(S.items.has('pendulo')){S.items.delete('pendulo');campHud();sfxCampAt('tick',scClock.x,scClock.z);return}
 if(S.clockOpen)return;
 clockGameOpen(); // (1.27) acertar a hora virou o minigame do mostrador (campaign/clock-game.js)
}
function scClockSolved(){
 const S=scState();
 S.clock=570;
 if(!S.clockOpen){
   S.clockOpen=.01;scDoors.bookcase.open=true;scResetNav();
   sfxCampAt('chime',scClock.x,scClock.z);sfxCampAt('gate',-21.75,-454.4);
   campPlay([{from:campLook(-17,1.8,-446,-21.75,1.6,-454.4),to:campLook(-19,1.7,-450,-21.75,1.4,-456),dur:3,line:'',shake:.01}]);
 }
}
function scTraitor(){const S=scState();if(S.traitor===undefined)S.traitor=Math.floor(Math.random()*4);return S.traitor}
function scRotateStatue(i){
 const S=scState();if(S.statuesOpen)return;
 S.statues[i]=(S.statues[i]+1)%8;sfxCampAt('stone',scStatues[i].x,scStatues[i].z);addPunch(.006,.004,0);
 const ok=scStatues.every((s,k)=>{const toMother=Math.atan2(scMother.x-s.x,scMother.z-s.z),want=k===scTraitor()?toMother+Math.PI:toMother;
   const a=S.statues[k]*TAU/8;return Math.cos(a-want)>.95});
 if(ok){
   S.statuesOpen=.01;sfxCampAt('stone',scMother.x,scMother.z);sfxCampAt('gate',scMother.x,scMother.z);
   campPlay([{from:campLook(16,3,-438,scMother.x,.8,scMother.z),to:campLook(18,2.4,-441,scMother.x,.8,scMother.z),dur:2.8,line:'',shake:.015}],()=>{
     scSpawnAround(scMother.x,scMother.z,3,[2,3,0])});
 }
}
function scAltarSlot(i){
 const S=scState();if(S.altarOpen)return;
 const chCol=c=>c==='prata'?'c8ccd8':c==='ouro'?'d8b858':'e8dcc0';
 if(S.altar[i]){camp.grab={at:clock,chalice:chCol(S.altar[i])};sfxNamed('clink',.45,1.1);S.items.add(S.altar[i]);S.altar[i]=null;sound(500,.05,'triangle');campHud();return}
 const mine=['prata','ouro','osso'].filter(c=>S.items.has(c));
 if(!mine.length){campSay('Placa no altar: "O osso descansa onde o sol nasce. A prata, onde ele morre. O ouro, no meio, entre os dois."',6);return}
 const pick=mine[0];S.items.delete(pick);S.altar[i]=pick;sound(700,.06,'triangle');campHud();
 camp.grab={at:clock,chalice:chCol(pick),put:true};setTimeout(()=>{if(camp.on){sfxNamed('clink',.6,.9);sfxNamed('stone',.35,1.3)}},420);
 if(S.altar[0]&&S.altar[1]&&S.altar[2]){
   const ok=S.altar[0]==='prata'&&S.altar[1]==='ouro'&&S.altar[2]==='osso';
   if(ok){
     S.altarOpen=.01;scDoors.blood.open=true;scResetNav();sfxCampAt('gate',0,-471.6);sfxCampAt('ritual',0,scAltar.z);S.stairBudget=Math.max(S.stairBudget,6);S.stairT=1;
     campPlay([
       {from:campLook(0,2.4,-445,0,1,-450),to:campLook(0,2,-447,0,1.1,-450),dur:2.4,line:'',sfx:()=>sound(110,1.2,'sawtooth')},
       {from:campLook(0,3,-458,0,scLanding.h+1.5,-471.6),to:campLook(0,scLanding.h+1,-466,0,scLanding.h+2,-471.6),dur:2.8,line:'',shake:.02,sfx:()=>sound(55,1.6,'sawtooth')}
     ],()=>campObjective());
   }else{
     sound(70,.7,'sawtooth');addPunch(.03,.02,0);
     for(const k of [0,1,2])if(S.altar[k]){S.items.add(S.altar[k]);S.altar[k]=null}
     fx.push({x:0,y:1.4,z:scAltar.z,t:.6,life:.6,r:1.6,color:'ff2040'});
     S.stairBudget+=4;S.stairT=.5;campHud();
   }
 }
}
function scBookAimed(){
 // A estante é uma fila de livros ao longo da parede oeste; vale o livro que a mira aponta.
 const dirX=Math.sin(cam.yaw),dirZ=Math.cos(cam.yaw);
 if(dirX>-.2)return -1;
 const t=(scShelf.x+.3-cam.x)/dirX;if(t<0||t>4)return -1;
 const z=cam.z+dirZ*t,i=Math.round((z-scShelf.z0)/scShelf.step);
 return i>=0&&i<scBookLetters.length?i:-1;
}
function scPullBook(i=scBookAimed()){
 const S=scState();if(S.booksOpen)return;
 if(i<0)return;
 if(S.pulled.includes(i))return;
 S.pulled.push(i);sfxCampAt('book',cam.x-1,cam.z);
 const lib=scLib(S),word=S.pulled.map(k=>lib.letters[k]).join('');
 if(!lib.word.startsWith(word)){
   S.pulled=[];sound(60,.6,'sawtooth');
   scSpawnAround(-13,-544,3,[0,1,2]);return;
 }
 if(word===lib.word){
   S.booksOpen=.01;scDoors.shelf.open=true;scResetNav();sfxCampAt('gate',-20.75,-556);
   campPlay([{from:campLook(-16,1.8,-550,-20.75,1.6,-556),to:campLook(-18.5,1.7,-552.5,-20.75,1.4,-558),dur:3,line:'',shake:.01}],()=>campObjective());
 }
}
function scSpawnAround(x,z,n,types){
 let made=0;
 for(let k=0;k<n*4&&made<n;k++){
   const a=Math.random()*TAU,r=1.6+Math.random()*2.2,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
   if(scBlocked(px,pz,.5)||Math.hypot(px-cam.x,pz-cam.z)<2.5)continue;
   scSpawn(types[made%types.length],px,pz);made++;
 }
}
function scSpawn(type,x,z){
 const hpv=Math.round(snakeHealth(type,Math.max(round,14))*2)/2;
 const e={x,z,type,hp:hpv,maxHp:hpv,phase:Math.random()*6,spit:1.5+Math.random(),spawnAt:clock,castle:true};
 mobs.push(e);return e;
}

// ---- Atualização ----
function scUpdate(dt){
 if(!camp.on)return;
 const S=camp.sc;if(!S)return;
 if(S.ritualAnim>0&&!S.ritualDone)S.ritualAnim=Math.min(1,S.ritualAnim+dt*.6);
 for(const k of ['clockOpen','statuesOpen','altarOpen','booksOpen','quartoOpen'])if(S[k]>0&&S[k]<1)S[k]=Math.min(1,S[k]+dt*.5);
 if(S.statuesOpen>0)S.motherLid=Math.min(1,S.motherLid+dt*.6);
 // No adro, com o portão aberto: chegar perto dele entra no castelo.
 if(!camp.space&&!camp.inCrypt&&S.ritualDone&&castleGate&&castleGate.open>=1&&Math.abs(cam.x)<3.6&&cam.z>62.6)scEnterCastle();
 if(camp.space==='hall'){
   // Caixões abrem quando tu passa perto, um de cada vez.
   S.coffins.forEach((c,i)=>{
     const [x,z]=scCoffins[i];
     if(!c.open&&!c.t&&S.hallActive&&Math.hypot(cam.x-x,cam.z-z)<4.2){c.t=.01;sfxCampAt('coffin',x,z)}
     if(c.t>0&&c.open<1){c.open=Math.min(1,c.open+dt*1.6);if(c.open>=1){campBatSpawn(x+(x<0?.6:-.6),1.6,z,4,true); // (1.35) morcegos saem do caixão
       const e=scSpawn(Math.random()<.35?vampId:[0,2,3][i%3],x+(x<0?1.2:-1.2),z);e.spawnAt=clock-.6;if(i%2)scSpawn(0,x+(x<0?1.6:-1.6),z+.9)}}
   });
   // Elas descem a escadaria enquanto o salão estiver acordado.
   if(S.hallActive&&S.stairBudget>0){
     S.stairT-=dt;
     if(S.stairT<=0&&mobs.filter(m=>m.castle).length<6){
       S.stairT=S.altarOpen?1.2:4.5;S.stairBudget--;
       const e=scSpawn(Math.random()<.3?1:Math.random()<.5?2:0,(Math.random()-.5)*2.6,-470.4);
       if(!S.shown.has('stairs')){S.shown.add('stairs');}
       void e;
     }
   }
 }
 if(camp.space==='upper'&&S.dagDone&&S.quartoOpen===0){S.quartoOpen=.01;scDoors.quarto.open=true;scResetNav()}
}

// ---- Interações ----
function scInteractables(list){
 const S=scState();
 if(!camp.space){
   if(S.toCastle&&!S.necroTaken)list.push({x:scLectern[0],z:scLectern[1],r:2,name:'Necronomicon',desc:'Um livro de pele costurada, caído no chão do adro.',status:'',act:scReadBook});
   return;
 }
scPerkInteractables(list);scBottleInteractables(list);
 if(camp.space==='hall'){
   list.push({x:-21.4,z:-438.2,r:1.6,name:'Página solta do diário',desc:'Uma folha arrancada, com letra de menina.',status:'',act:()=>{S.items.add('pagina');campSay('"Papai diz que eu nasci quando o sino bateu nove vezes, e a lua já ia pela metade da hora. Por isso o relógio dele nunca mais andou."',8);campHud()}});
   list.push({x:scClock.x+1.1,z:scClock.z,r:1.9,name:'Relógio de pêndulo · '+scClockText(S.clock),desc:!S.pendulum||S.items.has('pendulo')?'O vidro de baixo está vazio.':'O pêndulo bate, e os ponteiros teimam em voltar.',status:S.clockOpen?'Parado nas 9:30':'',act:scTurnClock});
   if(!S.pendulum)list.push({x:25.8,z:-455.5,r:1.8,name:'Caixão pequeno',desc:'A tampa está pregada pela metade. Tem algo de metal lá dentro.',status:'',act:()=>{
     // (1.29) a tampa é arrancada (rangido e pregos), a mão tira o pêndulo, ele balança na frente do olho e vai pro bolso
     S.pendulum=true;S.coffinOpenAt=clock;S.items.add('pendulo');camp.grab={at:clock,pendulum:true};
     sfxCampAt('coffin',25.8,-455.5);sfxNamed('creak',.6,.9,25.8,-455.5);setTimeout(()=>{if(camp.on)sfxNamed('metalhit',.4,1.6)},700);
     tell('PÊNDULO DO RELÓGIO',2);campHud();scSpawnAround(25,-452,2,[3,0])}});
   if(S.clockOpen>=1&&!S.items.has('prata')&&S.altar[0]!=='prata'&&S.altar[2]!=='prata'&&!S.gotPrata)list.push({x:-21.5,z:-459,r:1.8,name:'Cálice de prata',desc:'Um cálice pesado, com uma lua gravada.',status:'',act:()=>{S.gotPrata=true;S.items.add('prata');camp.grab={at:clock,chalice:'c8ccd8'};sfxNamed('clink',.5,1);tell('CÁLICE DE PRATA',2);sound(880,.2,'triangle');campHud()}});
   scStatues.forEach((s,i)=>list.push({x:s.x,z:s.z,r:1.45,name:'Estátua · '+s.name,desc:'Uma serpente de pedra. Ela gira no pedestal.',status:S.statuesOpen?'Travada':'',act:()=>scRotateStatue(i)}));
   list.push({x:20.5,z:-432.8,r:1.8,name:'Placa da galeria',desc:'Letras gastas na pedra.',status:'',act:()=>campSay('"Três velam a mãe. A quarta não consegue olhar pra ela."',6)});
   {const gi=S.goldCoffin??0,gc=S.coffins[gi];if(gc&&gc.open>=1&&!S.gotOuro){const [x,z]=scCoffins[gi];list.push({x:x+(x<0?1:-1),z,r:1.7,name:'Cálice de ouro',desc:'Um cálice pesado, com uma estrela gravada.',status:'',act:()=>{S.gotOuro=true;S.items.add('ouro');camp.grab={at:clock,chalice:'d8b858'};sfxNamed('clink',.5,1);campHud()}})}}
   if(S.motherLid>=1&&!S.gotOsso)list.push({x:scMother.x,z:scMother.z,r:2,name:'Cálice de osso',desc:'Um cálice feito de osso, com um sol gravado.',status:'',act:()=>{S.gotOsso=true;S.items.add('osso');camp.grab={at:clock,chalice:'e8dcc0'};sfxNamed('wood',.5,1.3);tell('CÁLICE DE OSSO',2);sound(880,.2,'triangle');campHud()}});
   scAltar.slots.forEach((dx,i)=>list.push({x:scAltar.x+dx,z:scAltar.z+.95,r:.9,name:'Altar · '+['oeste','meio','leste'][i],desc:S.altar[i]?'Aqui está o cálice de '+S.altar[i]+'. E de novo tira ele.':'Um lugar vazio pra um cálice.',status:S.altarOpen?'Cheio de sangue':'',act:()=>scAltarSlot(i)}));
   if(S.altarOpen>=1)list.push({x:0,z:-470.4,r:2,name:'Portão de sangue',desc:'Sobe pro andar de cima.',status:'',act:scGoUpstairs});
 }else if(camp.space==='upper'){
   // Cada livro vermelho é o seu próprio ponto de E, na frente da lombada (antes só os do meio da estante pegavam).
   scLib(S).letters.forEach((L,i)=>{const z=scShelf.z0+i*scShelf.step;
     list.push({x:scShelf.x+1.1,z,r:.85,name:'Livro vermelho · '+L,desc:'Uma lombada vermelha com uma letra dourada.',status:S.booksOpen?'Aberto':S.pulled.includes(i)?'Puxado':'',act:()=>scPullBook(i)})});
   if(S.rpgDrop&&!(S.rpgDrop.at!==undefined&&clock-S.rpgDrop.at<2.2))list.push({x:S.rpgDrop.x,z:S.rpgDrop.z,r:1.6,name:'RPG',desc:'O lança-foguetes que ela guardava. Pegar troca pela arma da mão (ou ocupa um espaço vazio).',status:'',act:()=>{S.rpgDrop=null;campGiveSpecial('rpg')}});
   if(S.diaryDrop&&!S.diary)list.push({x:S.diaryDrop.x,z:S.diaryDrop.z,r:1.6,name:'Diário da Filha',desc:'Um diário de capa vermelha.',status:'',act:()=>{S.diary=true;S.items.add('diario');campSay('"Papai esconde a escada da torre atrás daquilo que eu bebo toda noite. Ele acha que eu não sei ler as lombadas."',8);campHud()}});
   if(S.booksOpen>=1)list.push({x:-20.5,z:-564.6,r:1.8,name:'Escada da torre',desc:'Sobe pro alto da torre.',status:'',act:()=>{if(!scTowerLocked(S)){if(S.items.delete('rosa')){S.towerUnlocked=true;sfxNamed('lock',.6,.9,-20.5,-565.6);campHud()}scGoTower()}}});
   scQuartoInteractables(list,S);
   if(S.quartoOpen>0&&!S.quartoLoot){
     if(!S.drawerAt)list.push({x:22.2,z:-538,r:1.8,name:'Penteadeira',desc:'A gaveta de cima tem um puxador de latão.',status:'',act:()=>{S.drawerAt=clock;sfxDrawer()}});
     else if(clock-S.drawerAt>.55)list.push({x:22.2,z:-538,r:1.8,name:'Munição e granadas',desc:'Caixas de munição, duas granadas e um frasco.',status:'',act:()=>{S.quartoLoot=true;hp=maxHP;reserve=Math.max(reserve,magazineCapacity()*4);grenades=grenadeLimit();hud();tell('MUNIÇÃO E GRANADAS',1.8);sound(880,.12,'triangle');sound(660,.1,'triangle')}});
   }
 }else if(camp.space==='tower'){
   if(!S.relicTaken&&relicFree(relicState())&&clock-(S.relicFreeAt??-99)>1.4)list.push({x:scTower.x,z:scTower.z-5.4,r:1.8,name:'Boomstick anciã',desc:'Uma espingarda velha, de cano gravado, com cartuchos de prata. Pegar troca pela arma da mão (ou ocupa um espaço vazio).',status:'',act:()=>{S.relicTaken=true;campGiveSpecial('relic');camp.relicInspect=clock+.3}});
 }
}

// ---- Desenho ----
// Letras de 3×5 pontos pras lombadas dos livros vermelhos.
const scGlyphs={A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['111','100','100','100','111'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],
 G:['111','100','101','101','111'],I:['111','010','010','010','111'],L:['100','100','100','100','111'],M:['101','111','111','101','101'],N:['101','111','111','111','101'],
 O:['111','101','101','101','111'],P:['110','101','110','100','100'],R:['110','101','110','101','101'],S:['111','100','111','001','111'],T:['111','010','010','010','010'],
 U:['101','101','101','101','111'],V:['101','101','101','101','010'],X:['101','101','010','101','101']};
// (1.35) O livro aberto na mesa de leitura: o desenho na página da esquerda; na da direita, um traço por
// letra e uma das letras já escrita em dourado.
function scDrawReadingBook(S){
 const lib=scLib(S),x=-14,z=-545,y=.81;
 box(x,y-.01,z,1.1,.03,.8,'4a1a14');                       // capa aberta
 box(x-.27,y+.02,z,.5,.02,.72,'d8ccb0');box(x+.27,y+.02,z,.5,.02,.72,'d8ccb0');box(x,y+.02,z,.03,.03,.72,'8a7a60');
 const px=.055;
 // quem lê está do lado sul da mesa, olhando pro norte: pra essa pessoa, +x é a esquerda
 lib.pic.forEach((row,r)=>[...row].forEach((c,k)=>{if(c==='#')box(x+.27-(k-3)*px,y+.04,z+(r-3)*px,px*.92,.006,px*.92,lib.col)}));
 const n=lib.word.length,gap=.075,x0=x-.27+(n-1)*gap/2;
 for(let i=0;i<n;i++){const bx=x0-i*gap;box(bx,y+.04,z+.12,.05,.005,.012,'3a2a1a');
   if(i===lib.shown||(lib.extra||[]).includes(i)){const g=scGlyphs[lib.word[i]],q=.015;g.forEach((row,r)=>[...row].forEach((c,k)=>{if(c==='1')box(bx-(k-1)*q,y+.042,z+.04+(r-2)*q,q*.9,.004,q*.9,'c9a048')}))}}
}
function scDrawRedBook(i,L,S){
 const z=scShelf.z0+i*scShelf.step,pulled=S.pulled.includes(i)||S.booksOpen,out=pulled?.2:0,x=scShelf.x+.3+out,y=1.37,h=.6,w=.2,d=.15;
 // Capa de couro vinho, cantos mais escuros, faixas douradas e a letra em relevo dourado na lombada.
 box(x,y,z,w,h,d,pulled?'9a1424':'6a0c18');box(x+.002,y+.03,z,w+.004,.02,d+.004,'c9a048');box(x+.002,y+h-.05,z,w+.004,.02,d+.004,'c9a048');
 box(x+.002,y+.06,z,w+.004,.008,d+.004,'8a6a2a');box(x+.002,y+h-.07,z,w+.004,.008,d+.004,'8a6a2a');
 const fx=x+w/2+.003,g=scGlyphs[L],px=.022;
 g.forEach((row,r)=>[...row].forEach((c,k)=>{if(c==='1')box(fx,y+h-.17-r*px,z+(k-1)*px,.006,px*.9,px*.9,'e8c860')}));
 if(pulled)face([[x+w/2+.004,y+.12,z-d/2],[x+w/2+.004,y+.12,z+d/2],[x+w/2+.004,y+h-.12,z+d/2],[x+w/2+.004,y+h-.12,z-d/2]],'ff6070',.12+.08*Math.sin(clock*4));
}
function scDraw(){
 const S=scState();
 if(!camp.space){scDrawCourt(S);return}
 scDrawPerkShrines();scDrawBottles();
 for(const c of scChandeliers)if(c.sp===camp.space)for(let i=0;i<8;i++){const a=i*TAU/8;blob(c.x+Math.cos(a)*1.1,c.y+.28+.02*Math.sin(clock*9+i),c.z+Math.sin(a)*1.1,.04,.08,.04,Math.sin(clock*13+i)>0?'ffd080':'ffb050',4,2)}
 if(camp.space==='hall'){
   scDrawGalleryArt();
   S.coffins.forEach((c,i)=>scCoffinMesh(scCoffins[i][0],scCoffins[i][1],0,c.open));
 {const gi=S.goldCoffin??0,gc=S.coffins[gi];if(gc&&gc.open>.6&&!S.gotOuro){const [x,z]=scCoffins[gi];scDrawChalice(x+(x<0?.3:-.3),.55,z,'d8b858',false,false);if(Math.sin(clock*3)>.6)blob(x+(x<0?.3:-.3),1.05,z,.03,.03,.03,'fff0b0',4,2)}}
   // Ponteiros do relógio e o pêndulo balançando quando está no lugar.
   const cx=scClock.x+.4,cy=2.65,cz=scClock.z,h=(S.clock/60)%12,m=S.clock%60;
   // Ponteiro das horas curto e grosso, o dos minutos comprido e fino, com uma pontinha atrás do eixo.
   for(const [ang,len,w,col] of [[h/12*TAU,.26,.045,'1a1410'],[m/60*TAU,.42,.022,'2a1a14']]){const ca=Math.cos(ang),sa=Math.sin(ang),bx=-.07;
     face([[cx,cy+ca*bx-sa*w,cz+sa*bx-ca*w],[cx,cy+ca*bx+sa*w,cz+sa*bx+ca*w],[cx,cy+ca*len+sa*w*.4,cz+sa*len+ca*w*.4],[cx,cy+ca*(len+.05),cz+sa*(len+.05)],[cx,cy+ca*len-sa*w*.4,cz+sa*len-ca*w*.4]],col,1)}
   blob(cx+.005,cy,cz,.012,.045,.045,'c9a048',6,2);
   // (1.33) Depois de acertada a hora o mostrador fica vermelho e sangra pela frente do relógio.
   if(S.clockOpen>0){
     const k=S.clockBledAt!=null?clamp((clock-S.clockBledAt)/1.2,0,1):1,fx=scClock.x+.371;
     face(Array.from({length:16},(_,i)=>[fx,cy+Math.cos(i*TAU/16)*.48,cz-Math.sin(i*TAU/16)*.48]),'9a1414',.25+.75*k);
     for(const [dz,d,sp] of [[-.3,0,1],[-.12,.3,.8],[.05,.1,1.15],[.22,.45,.9],[.34,.2,1]]){
       const len=S.clockBledAt!=null?clamp((clock-S.clockBledAt-.3-d)*sp*.9,0,1.75):1.6,y0=cy-Math.sqrt(Math.max(0,.48*.48-dz*dz))+.04;
       if(len<=0)continue;
       face([[fx+.005,y0,cz+dz-.022],[fx+.005,y0,cz+dz+.022],[fx+.005,y0-len,cz+dz+.016],[fx+.005,y0-len,cz+dz-.016]],'7a0808',1);
       blob(fx+.01,y0-len,cz+dz,.012,.03,.025,'8a0a0a',5,2);
     }
   }
   if(S.pendulum){const sw=Math.sin(clock*3)*.18;box(scClock.x+.37,.7,scClock.z+sw,.03,.7,.03,'c9a048');blob(scClock.x+.38,.65,scClock.z+sw*1.4,.03,.12,.12,'d8b858',6,3)}
   // A estante desliza pro lado.
   const bo=S.clockOpen;box(-21.75-bo*2.4,0,-454.3,2.5,3,.45,'3a2418');for(let k=0;k<4;k++)box(-21.75-bo*2.4,.5+k*.7,-454.08,2.4,.06,.04,'2a1810');
   if(S.clockOpen>=1&&!S.gotPrata)scDrawChalice(-21.5,1,-460,'c8ccd8',true);
   // Estátuas das irmãs (a cabeça aponta pra onde ela olha).
   // (1.36) a traidora é sorteada; o único sinal é a fuligem no pedestal dela (o livro diz que ela tentou queimá-lo)
   {const s=scStatues[scTraitor()];for(const [ox,oz,r] of [[-.42,.2,.32],[.3,-.44,.26],[.46,.36,.2],[-.1,.5,.22]])ground(s.x+ox,s.z+oz,r,r*.8,'141010',.012);
    for(const [ax,az,bx,bz] of [[-.5,.5,.5,.5],[.5,-.5,-.5,-.5],[.5,.5,.5,-.5],[-.5,-.5,-.5,.5]])for(let k=0;k<3;k++){const u=.2+k*.28,x=mix(s.x+ax,s.x+bx,u),z=mix(s.z+az,s.z+bz,u),nx=(az===bz?0:Math.sign(ax)),nz=(az===bz?Math.sign(az):0);face([[x-.06*Math.abs(nz),0,z-.06*Math.abs(nx)],[x+.06*Math.abs(nz),0,z+.06*Math.abs(nx)],[x+.03*Math.abs(nz),.55+k*.08,z+.03*Math.abs(nx)],[x-.03*Math.abs(nz),.55+k*.08,z-.03*Math.abs(nx)]].map(([px,py,pz])=>[px+nx*.012,py,pz+nz*.012]),'1a1414',1)}}
   scStatues.forEach((s,i)=>{const a=S.statues[i]*TAU/8,fx0=Math.sin(a),fz0=Math.cos(a);
     // Serpente de pedra enrolada: três voltas, o pescoço subindo e a cabeça comprida apontando pra onde ela olha.
     for(let k=0;k<3;k++)blob(s.x,1.02+k*.2,s.z,.42-k*.08,.11,.42-k*.08,k%2?'6a6672':'726e7a',10,3);
     const nk=[s.x-fx0*.08,1.6,s.z-fz0*.08];box(nk[0],1.4,nk[2],.16,.62,.16,'6a6672');
     blob(s.x+fx0*.12,2.08,s.z+fz0*.12,.22,.16,.22,'7a7682',8,3);blob(s.x+fx0*.36,2.04,s.z+fz0*.36,.14,.1,.16,'8a8692',8,3);
     for(const sd of [-1,1])blob(s.x+fx0*.24+fz0*.12*sd,2.16,s.z+fz0*.24-fx0*.12*sd,.035,.035,.035,'1a1820',4,2);
     face([[s.x+fx0*.48,2.02,s.z+fz0*.48],[s.x+fx0*.62+fz0*.04,2.0,s.z+fz0*.62-fx0*.04],[s.x+fx0*.62-fz0*.04,2.0,s.z+fz0*.62+fx0*.04]],'a01020',1)});
   // Tampa do caixão da mãe.
   const lid=S.motherLid;
   // (1.36) caixão da mãe de seis lados sobre um estrado, tampa com moldura e cruz que desliza de lado
   scHexCoffinBody([scMother.x,.12,scMother.z],[0,0,1],[1,0,0],[0,1,0],2.7,1.5,.68,'3a2428','2a1a1e','8a6a2a');
   {const inner=scHexPts([scMother.x,.78,scMother.z],[0,0,1],[1,0,0],2.7*.9,1.5*.86,[0,0,0]);face(inner,'5a0a14',1)}
   for(const s of [-1,1])for(const zz of [-.6,.4])box(scMother.x+s*.74,.48,scMother.z+zz,.05,.06,.22,'c9a048');
   scHexCoffinLid([scMother.x+lid*1.45,.8+lid*.02,scMother.z],[0,0,1],[1,0,0],[0,1,0],2.7,1.5,.1,'3a2428','2a1a1e','8a6a30');
   if(lid>=1&&!S.gotOsso)scDrawChalice(scMother.x,.95,scMother.z,'e8dcc0',true);
   // Caixãozinho do pêndulo: a tampa pregada pela metade deixa uma fresta, e o latão brilha lá dentro.
   scDrawPendulumCoffin(S);
   // Cálices no altar.
   S.altar.forEach((c,i)=>{if(c)scDrawChalice(scAltar.x+scAltar.slots[i],1.06,scAltar.z,c==='ouro'?'d8b858':c==='prata'?'c8ccd8':'e8dcc0',false,S.altarOpen>0)});
   // Portão de sangue (grade) sobe quando o altar está certo.
   const up=easeMotion(S.altarOpen)*4;
   for(let k=-4;k<=4;k++)box(k*.24,scLanding.h+up,-471.6,.08,4,.08,'5a0d18');
   for(const y of [.8,2,3.2])box(0,scLanding.h+y+up,-471.6,2.2,.1,.1,'7a1020');
   box(0,scLanding.h+4,-471.65,2.6,.4,.3,'4a2a2c');
   // Velas acesas.
   for(const [x,z] of scCandles)if(scSpaceOf(z)==='hall'){const f=Math.sin(clock*13+x*3)>0;for(const dx of [-.16,0,.16])blob(x+dx,1.66+Math.abs(dx)+.03*Math.sin(clock*9+dx),z,.035,.07,.035,f?'ffd080':'ffb050',4,2)}
 }else if(camp.space==='upper'){
   scDrawUpperDecor();scDrawDresser();
   const sh=S.booksOpen;box(-20.75-sh*2.4,0,-555.9,2.5,3,.45,'3a2418');
   // Livros vermelhos: os puxados ficam pra fora.
   scLib(S).letters.forEach((L,i)=>scDrawRedBook(i,L,S));scDrawReadingBook(S);
   const q=easeMotion(S.quartoOpen);box(9.75,0,-544-q*1.9,.3,3,2*(1-q)+.05,'3a1a14');
   if(S.rpgDrop&&S.rpgDrop.at!==undefined&&clock-S.rpgDrop.at<2.4){const d=S.rpgDrop,t=clock-d.at,fall=Math.min(1,t/.85),x=mix(d.fx??d.x,d.x,fall),z=mix(d.fz??d.z,d.z,fall);
     let y,tilt,spin;
     if(t<.85){y=mix(d.fy,.12,fall*fall);tilt=t*9;spin=t*5}
     else if(t<1.35){const u=(t-.85)/.5;y=.12+Math.sin(u*Math.PI)*.35;tilt=1.6+u*1.4;spin=4.25+u*2;if(!d.thud){d.thud=true;sfxNamed('metalhit',.8,.7,x,z);sfxNamed('drop',.6,.8,x,z);addPunch(.02,.01,0)}}
     else if(t<1.9){y=.12;tilt=Math.PI*.98;spin=6.25;if(!d.thud2&&t>1.36){d.thud2=true;sfxNamed('metalhit',.4,.9,x,z)}}
     else{const u=easeMotion((t-1.9)/.5);y=mix(.12,.9,u);tilt=mix(Math.PI,TAU,u);spin=6.25+u*.5}
     campDrawRpgWorld(x,y+.1,z,spin,tilt)}
   else if(S.rpgDrop){const {x,z}=S.rpgDrop,y=.9+.12*Math.sin(clock*3);campDrawRpgWorld(x,y,z);for(let k=0;k<5;k++)face([[x-.04,.2+k*.6,z],[x+.04,.2+k*.6,z],[x+.04,.7+k*.6,z],[x-.04,.7+k*.6,z]],'ff6060',.8-k*.14)}
   if(S.diaryDrop&&!S.diary){const {x,z}=S.diaryDrop;box(x,.05,z,.4,.08,.3,'7a1020')}
   // (1.33) espinhos de sangue da Filha (desenhados no mundo, fora do corpo dela)
   for(const m of mobs)if(m.campKind==='daughter')campDrawDagSpikes(m);
   scDrawQuarto(S);
   for(const [x,z] of scCandles)if(scSpaceOf(z)==='upper'){const f=Math.sin(clock*13+x*3)>0;for(const dx of [-.16,0,.16])blob(x+dx,1.66+Math.abs(dx),z,.035,.07,.035,f?'ffd080':'ffb050',4,2)}
 }else if(camp.space==='tower'){
   campDrawTowerBells();
   relicDraw(relicState()); // (1.34) a arma de verdade, presa por três correntes (relic-chains.js)
   for(const [x,z] of scTowerTorches)blob(x,2.1+.05*Math.sin(clock*8+x),z,.22,.34,.22,Math.sin(clock*11+z)>0?'ff9a40':'ff7020',6,3);
 }
}
function scDrawChalice(x,y,z,col,glow,full){
 box(x,y,z,.2,.04,.2,col);box(x,y+.04,z,.05,.22,.05,col);
 for(let k=0;k<6;k++){const a=k*TAU/6,b=(k+1)*TAU/6;face([[x+Math.cos(a)*.06,y+.26,z+Math.sin(a)*.06],[x+Math.cos(b)*.06,y+.26,z+Math.sin(b)*.06],[x+Math.cos(b)*.14,y+.44,z+Math.sin(b)*.14],[x+Math.cos(a)*.14,y+.44,z+Math.sin(a)*.14]],col,k%2?1:.85)}
 if(full)face(Array.from({length:6},(_,k)=>[x+Math.cos(k*TAU/6)*.13,y+.42,z+Math.sin(k*TAU/6)*.13]),'a00818',1);
 if(glow)for(let k=0;k<4;k++)face([[x-.04,y+.5+k*.5,z],[x+.04,y+.5+k*.5,z],[x+.04,y+.9+k*.5,z],[x-.04,y+.9+k*.5,z]],'ffe8a0',.7-k*.15);
}
function scDrawCourt(S){
 if(!S.toCastle)return;
 // Alçapão aberto no adro (a saída da masmorra) e o Necronomicon caído no chão.
 const [hx,hz]=scCourtHatch;
 face([[hx-.7,.03,hz-.7],[hx+.7,.03,hz-.7],[hx+.7,.03,hz+.7],[hx-.7,.03,hz+.7]],'050407',1);
 box(hx-.8,.02,hz,.12,.12,1.6,'3a3640');box(hx+.8,.02,hz,.12,.12,1.6,'3a3640');box(hx,.02,hz+.85,1.6,.7,.08,'4a4450');
 if(!S.necroTaken)scDrawNecroBook(scLectern[0],scLectern[1],S);
 // O círculo de sangue: só aparece depois do livro; as runas acendem conforme as almas entram,
 // o anel gira devagar e, quando fecha, pulsa e o sangue corre até o portão.
 if(S.ritualAnim<=0)return;
 const [cx,cz]=ritualCenter,k=S.ritualDone?1:ritualSouls/ritualNeed(),grow=easeMotion(Math.min(1,S.ritualAnim)),R=ritualRadius*.92*grow,spin=clock*.15;
 for(let i=0;i<48;i++){const a=i*TAU/48+spin,b=(i+1)*TAU/48+spin;
   face([[cx+Math.sin(a)*R,.04,cz+Math.cos(a)*R],[cx+Math.sin(b)*R,.04,cz+Math.cos(b)*R],[cx+Math.sin(b)*(R-.22),.04,cz+Math.cos(b)*(R-.22)],[cx+Math.sin(a)*(R-.22),.04,cz+Math.cos(a)*(R-.22)]],'5a0a14',1)}
 const runes=12;
 for(let i=0;i<runes;i++){
   const a=i*TAU/runes-spin*1.6,lit=i<Math.floor(k*runes),pul=lit?.7+.3*Math.sin(clock*6+i):1,rr=R-.9;
   const c=lit?(Math.sin(clock*5+i)>0?'ff2a4a':'d01030'):'3a0a10';
   const px=cx+Math.sin(a)*rr,pz=cz+Math.cos(a)*rr;
   face([[px+Math.sin(a)*.35*pul,.05,pz+Math.cos(a)*.35*pul],[px+Math.sin(a+1.57)*.25,.05,pz+Math.cos(a+1.57)*.25],[px-Math.sin(a)*.35*pul,.05,pz-Math.cos(a)*.35*pul],[px+Math.sin(a-1.57)*.25,.05,pz+Math.cos(a-1.57)*.25]],c,1);
 }
 // Estrela de cinco pontas no meio, ligando as runas.
 for(let i=0;i<5;i++){const a=i*TAU/5*2+spin*.5,b=(i+1)*TAU/5*2+spin*.5,r=R*.62;
   const ax=cx+Math.sin(a)*r,az=cz+Math.cos(a)*r,bx=cx+Math.sin(b)*r,bz=cz+Math.cos(b)*r,nx=(bz-az),nz=-(bx-ax),l=Math.hypot(nx,nz)||1,w=.08;
   face([[ax+nx/l*w,.045,az+nz/l*w],[bx+nx/l*w,.045,bz+nz/l*w],[bx-nx/l*w,.045,bz-nz/l*w],[ax-nx/l*w,.045,az-nz/l*w]],k>i/5?'b01028':'4a0a12',1)}
 if(S.ritualDone){
   // Rio de sangue do círculo até o portão.
   const flow=Math.min(1,(clock*.5)%1+.2);
   face([[-.4,.05,cz+R*.3],[.4,.05,cz+R*.3],[.4,.05,mix(cz+R*.3,64.2,flow)],[-.4,.05,mix(cz+R*.3,64.2,flow)]],'a00818',1);
 }
}
function scLights(add){
 const S=scState(),near=(list)=>list.map(([x,z])=>({x,z,d:Math.hypot(x-cam.x,z-cam.z)})).sort((a,b)=>a.d-b.d);
 if(camp.space==='tower'){
   for(const t of near(scTowerTorches).slice(0,4))add(t.x,2.3,t.z,'ff8a3a',7,.8+.15*Math.sin(clock*9+t.x));
   add(0,30,-610,'8aa0d8',40,.35);
   if(!S.relicTaken)add(scTower.x,1.6,scTower.z-6.4,'e8f0ff',3.5,.8);
 }else{
   for(const t of near(scCandles.filter(([x,z])=>scSpaceOf(z)===camp.space)).slice(0,4))add(t.x,1.9,t.z,'ffb060',7,.85+.12*Math.sin(clock*9+t.x));
   // Lustres acesos no meio de cada salão (luz quente e larga) e o luar entrando pelos vitrais.
   const ch=scChandeliers.filter(c=>c.sp===camp.space).map(c=>({...c,d:Math.hypot(c.x-cam.x,c.z-cam.z)})).sort((a,b)=>a.d-b.d)[0];
   if(ch)add(ch.x,ch.y-.6,ch.z,'ffc890',ch.r,.9);
   if(camp.space==='hall'){add(0,7,-445,'b03040',18,.45);if(!S.pendulum)add(25.8,1.2,-455.5,'ffc060',3.2,.35+.15*Math.sin(clock*2.2));if(S.altarOpen>0)add(0,2,scAltar.z,'ff2040',4,.8);if(cam.x>9)add(20.5,4.6,-445,'ffe2b8',13,.6)}
   if(camp.space==='upper'){add(0,5,-540,'8a3050',16,.4);if(cam.x>10.5)add(17.2,3.4,-544,'b05060',11,.55);   // (1.33) luz do quarto dela
add(cam.x<0?-6:6,4.2,clamp(cam.z,-556,-524),'ffd8a8',9,.45)}
 }
 if(typeof scGalleryLights==='function')scGalleryLights(add);
 campBossCastleLights(add);
}
// (1.29) Caixão do pêndulo de verdade: seis lados (mais largo nos ombros), madeira escura com tábuas, cantoneiras de
// latão, pregos e uma cruz de latão na tampa. A tampa está pregada pela metade e torta, com uma fresta onde o latão
// brilha. Quando tu pega o pêndulo, ela é arrancada e cai encostada do lado; dentro fica o veludo vermelho com o
// formato do pêndulo marcado.
function scCoffinOutline(cx,cz,len,wid,y){
 // pontos do contorno: pé estreito, ombro largo, cabeça média (eixo z, cabeça pro norte)
 const h=len/2,pts=[[-.32,-h],[.32,-h],[.5,h*.38],[.4,h],[-.4,h],[-.5,h*.38]];
 return pts.map(([x,z])=>[cx+x*wid,y,cz+z]);
}
function scDrawPendulumCoffin(S){
 const cx=25.8,cz=-455.5,L=2.2,W=1.05,H=.62,top=.66,wood='3a2016',dark='26140e',brass='c9a048';
 const base=scCoffinOutline(cx,cz,L,W,0),rim=scCoffinOutline(cx,cz,L,W,H);
 for(let i=0;i<6;i++){const j=(i+1)%6;face([base[i],base[j],rim[j],rim[i]],i%2?wood:'332016',.9);
   // faixa de latão em volta, perto da borda
   const b0=[base[i][0],H-.1,base[i][2]],b1=[base[j][0],H-.1,base[j][2]];face([[b0[0],b0[1],b0[2]],[b1[0],b1[1],b1[2]],[b1[0],b1[1]+.04,b1[2]],[b0[0],b0[1]+.04,b0[2]]],brass,1)}
 for(const p of rim)box(p[0],H-.06,p[2],.09,.1,.09,'d8b858'); // cantoneiras
 const open=S.pendulum?clamp((clock-(S.coffinOpenAt??-9))/.55,0,1):0,ease=easeMotion(open);
 // dentro: veludo vermelho e o formato do pêndulo marcado
 const inner=scCoffinOutline(cx,cz,L*.9,W*.86,H-.08);face(inner,'5a0a14',1);
 face([[cx-.05,H-.075,cz-.6],[cx+.05,H-.075,cz-.6],[cx+.05,H-.075,cz+.35],[cx-.05,H-.075,cz+.35]],'3a0610',1);
 face(Array.from({length:10},(_,i)=>[cx+Math.cos(i*TAU/10)*.16,H-.074,cz+.5+Math.sin(i*TAU/10)*.16]),'3a0610',1);
 if(!S.pendulum){
   // pêndulo lá dentro, brilhando pela fresta
   box(cx,H-.07,cz-.12,.04,.02,.95,'c9a048');blob(cx,H-.05,cz+.5,.15,.03,.15,'d8b858',8,2);
   const gl=.5+.35*Math.sin(clock*2.6);face(Array.from({length:10},(_,i)=>[cx+Math.cos(i*TAU/10)*.1,H-.02,cz+.5+Math.sin(i*TAU/10)*.1]),'ffd060',gl);
 }
 // tampa: pregada torta (fresta do lado da cabeça) até ser arrancada; aí gira pro lado e encosta no chão
 const lid=scCoffinOutline(0,0,L*1.02,W*1.04,0),piv=[cx+W*.55,0,cz];
 const tilt=S.pendulum?mix(.06,1.85,ease):.06,shift=S.pendulum?ease*.15:0,yaw=S.pendulum?0:.05;
 const P=([x,,z],up=0)=>{let px=x*Math.cos(yaw)-z*Math.sin(yaw),pz=x*Math.sin(yaw)+z*Math.cos(yaw);let lx=cx+px+(S.pendulum?0:-.02),ly=H+.04+up+(z>0&&!S.pendulum?.07:0),lz=cz+pz+(S.pendulum?0:.1);
   // gira em volta da borda leste (x de piv)
   const dx=lx-piv[0],dy=ly-H;return [piv[0]+dx*Math.cos(tilt)-dy*Math.sin(tilt)+shift,H+dx*Math.sin(tilt)+dy*Math.cos(tilt),lz]};
 face(lid.map(p=>P(p,.06)),'3e2218',1.05);face(lid.map(p=>P(p,0)),dark,.8);
 for(let i=0;i<6;i++){const j=(i+1)%6;face([P(lid[i],0),P(lid[j],0),P(lid[j],.06),P(lid[i],.06)],wood,.9)}
 // cruz de latão e os pregos (os do lado da cabeça soltos)
 face([P([-.04,0,-.55],.065),P([.04,0,-.55],.065),P([.04,0,.6],.065),P([-.04,0,.6],.065)],brass,1.1);
 face([P([-.24,0,.25],.065),P([.24,0,.25],.065),P([.24,0,.33],.065),P([-.24,0,.33],.065)],brass,1.1);
 for(const [x,z,loose] of [[-.3,-.85,0],[.3,-.85,0],[-.42,.2,1],[.42,.2,0],[-.32,.95,1],[.32,.95,1]]){const q=P([x,0,z],.07+(loose&&!S.pendulum?.05:0));box(q[0],q[1],q[2],.035,.035,.035,'8a8478')}
}
function scCourtLights(add){
 const S=camp.sc;if(!S||!S.toCastle)return;
 add(scLectern[0],1.6,scLectern[1],'ffb070',3,.6);
 if(S.ritualAnim>0){const k=S.ritualDone?1:ritualSouls/ritualNeed();add(ritualCenter[0],.8,ritualCenter[1],'ff2040',9,.3+k*.6*(.8+.2*Math.sin(clock*4)))}
}
function scObjective(){
 const S=camp.sc;if(!S)return null;
 if(!camp.space){
   if(!S.toCastle)return null;
   if(!S.book)return 'O adro, na frente do portão do castelo';
   if(!S.ritualDone)return 'Ritual: mata cobras dentro do círculo de sangue ('+ritualSouls+'/'+ritualNeed()+')';
   return 'O portão abriu · entra no castelo';
 }
 if(camp.space==='hall'){
   if(S.altarOpen>=1)return 'Sobe a escadaria · o portão de sangue abriu';
   const need=[];
   if(!S.pendulum)need.push('o pêndulo do relógio');
   else if(!S.clockOpen)need.push('a hora certa no relógio');
   if(!S.gotPrata&&S.clockOpen)need.push('o cálice da sala secreta');
   if(!S.gotOsso)need.push(S.statuesOpen?'o cálice no caixão da mãe':'as estátuas da Galeria');
   return need.length?'Salão: '+need.join(' · '):'Altar: põe os cálices na ordem da placa';
 }
 if(camp.space==='upper'){
   if(!S.dagDone)return 'A Filha do Drácula';
   // (1.33) Sem dizer o que fazer: só pra onde ir.
   return 'A torre do Conde';
 }
 return campDraculaObjective();
}
function scItemsText(){
 const S=camp.sc;if(!S)return '';
 const names={pendulo:'pêndulo',prata:'cálice de prata',osso:'cálice de osso',diario:'diário',pagina:'página do diário',necro:'Necronomicon',rosa:'chave em forma de rosa'};
 return [...S.items].map(i=>names[i]).filter(Boolean).join(' · ');
}
function installCastleStoryHooks(wrapG){
 buildStoryCastle();
 wrapG('blocked',orig=>function(x,z,r){
   if(z<scLimit)return scBlocked(x,z,r);
   // Na campanha, o castelo do Solo fica fechado: só o portão do adro (que leva pro castelo da história).
   if(camp.on&&!camp.space&&z>castleEdge-.4&&z<120)return true;
   if(camp.on&&!camp.space&&!camp.tutorial&&Math.abs(x-campPolice[0])<2.15*CAR_S+r&&Math.abs(z-campPolice[1])<.98*CAR_S+r)return true;
   return orig.apply(this,arguments);
 });
 wrapG('slither',orig=>function(e,tx,tz,speed,dt){
   if(!e.castle||e.z>scLimit)return orig.apply(this,arguments);
   if(scSpaceOf(e.z)==='tower'){dungeonWalk(e,tx,tz,speed,dt,e.boss?.9:.42);return}
   const step=scStep(e)||{x:tx,z:tz};
   dungeonWalk(e,step.x,step.z,speed,dt,e.boss?.9:.42);
 });
 // O círculo de sangue do Solo não aparece na campanha antes do livro.
}
