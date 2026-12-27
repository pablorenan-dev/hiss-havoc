'use strict';
// Campanha solo (teste): as Masmorras Esquecidas, ao sul do mapa (z ≈ -125 a -186), longe da vila.
// O alçapão da praça leva até a escada; dali um corredor de celas desce até a Sala dos Totens.
// Do corredor saem o Ossuário (oeste) e a Capela Esquecida (leste), cada um com uma alavanca:
// as duas juntas levantam a grade da Sala dos Totens, onde dorme o guardião. As Encapuzadas
// (campaign/hooded.js) andam pelas celas e salas e caçam pelo barulho.
// Lá dentro só a masmorra é desenhada, a colisão é a das salas e as tochas entram como luzes dinâmicas.
// Uma bancada, um encaixe: a peça vai numa arma da partida e só vale com ela na mão.

const cryptLimit=-100,cryptH=4.6;
// ---- (1.27) Masmorra refeita do zero ----
// Planta, de norte pra sul:
//  · o poço redondo da escada de ferro, que desce do alçapão da praça;
//  · o bloco das celas: um corredor abobadado com quatro celas de cada lado (grades de ferro);
//  · no fim do bloco, dois corredores curvos: o Ossuário (oeste, redondo, cheio de ossos) e a Capela
//    Esquecida (leste, com abside e altar). Cada ala tem uma alavanca; as duas juntas sobem a grade;
//  · a Sala dos Totens, redonda e com domo, no meio da masmorra: ali dorme o guardião;
//  · quando o guardião cai, a parede sudeste da sala desmorona e mostra a passagem antiga, um túnel de
//    rocha mais velho que a masmorra, que leva à cripta velha embaixo do castelo e à escada que sobe pro adro.
// O piso andável é a união de formas (retângulos, círculos e caminhos curvos). As paredes seguem as bordas com
// blocos de pedra, saliências e uma curva pra dentro no alto; a colisão e os tiros usam as mesmas formas
// (distância até a borda), então o que se vê é o que bloqueia.
const cryptShapes=[
 {n:'poco',k:'circle',x:0,z:-129,r:4,wallH:4.6,rise:1.4,ceil:'dome',st:'brick',pri:3},
 {n:'celas',k:'rect',x0:-2.6,x1:2.6,z0:-164.6,z1:-131.6,wallH:3.4,rise:1.7,ceil:'vaultX',st:'brick',pri:2},
 {n:'passagemO',k:'path',pts:[[-1.6,-158.8],[-5.6,-160],[-9.9,-157.8]],w:1.35,wallH:3.2,rise:.5,ceil:'vaultPath',st:'brick',pri:1},
 {n:'ossuario',k:'circle',x:-15.6,z:-155.6,r:6.2,wallH:4.2,rise:2.2,ceil:'dome',st:'rough',pri:3},
 {n:'passagemL',k:'path',pts:[[1.6,-158.8],[5.6,-160],[9.9,-157.6]],w:1.35,wallH:3.2,rise:.5,ceil:'vaultPath',st:'brick',pri:1},
 {n:'capela',k:'rect',x0:9.6,x1:18,z0:-160.6,z1:-150.4,wallH:4,rise:1.8,ceil:'vaultZ',st:'brick',pri:2},
 {n:'abside',k:'circle',x:18,z:-155.5,r:4.2,wallH:4,rise:1.8,ceil:'dome',st:'brick',pri:3},
 // (1.27) Sala dos Totens maior (era raio 11 com centro em -174,6), sem nada no meio que prenda o jogador.
 {n:'totens',k:'circle',x:0,z:-177,r:13.6,wallH:5.6,rise:3.4,ceil:'dome',st:'brick',pri:4},
 {n:'antiga',k:'path',pts:[[12.1,-180.6],[15.1,-182.2],[17.6,-183]],w:1.3,wallH:2.9,rise:.5,ceil:'vaultPath',st:'rough',pri:1,secret:true},
 {n:'criptaVelha',k:'circle',x:20,z:-183.2,r:4,wallH:3.6,rise:1.6,ceil:'dome',st:'rough',pri:3,secret:true},
 // (1.36) A toca: um buraco baixo entre os ossos, do poço até o Ossuário, por fora das celas. Só passa agachado
 // (a colisão fecha a entrada pra quem está de pé, crypt.js · campCryptBlocked). Desvia das duas de ronda do corredor.
 {n:'toca',k:'path',pts:[[-3.3,-130.3],[-7.6,-131.4],[-11.6,-134.2],[-11.8,-146.6],[-12.5,-150.2]],w:.72,wallH:1.5,rise:.22,ceil:'vaultPath',st:'brick',pri:1,crawl:true},
 // (1.27) Nicho secreto atrás do fundo da terceira cela da direita (abre com a pedra solta, crypt-extras.js).
 {n:'nicho',k:'rect',x0:8.0,x1:10.5,z0:-147.9,z1:-146.2,wallH:2.4,rise:.2,ceil:'flat',st:'rough',pri:1,secret:'nicho'}
];
// Celas: entram 1,2 m no corredor (pra dar passagem com folga) e o fundo é de rocha bruta.
const cryptCells=[];
for(const side of [-1,1])for(let i=0;i<4;i++){
 const z1=-134.2-i*5.3,z0=z1-4.5;
 cryptCells.push({side,i,z0,z1,x0:side<0?-8.8:1.4,x1:side<0?-1.4:8.8,open:side<0?i===1:i===2,door:null,
   n:'cela',k:'rect',wallH:3.2,rise:.3,ceil:'flat',st:'rough',pri:1});
}
const cryptAllShapes=[...cryptShapes,...cryptCells];
const cryptArrive=[0,-128.2],cryptExit=[0,-126.3],cryptBench=[9.2,-168.6];
const cryptTotemSpots=[[-8.4,-175],[8.4,-175],[0,-186.2]];
const cryptLevers=[{id:'osso',x:-20,z:-157.6,name:'Alavanca do Ossuário'},{id:'capela',x:20.8,z:-157.4,name:'Alavanca da Capela Esquecida'}];
const cryptGateZ=-162.8; // (1.27) a sala cresceu: a grade recuou pro corredor
const cryptCastleLadder=[23.3,-183.2]; // escada de ferro da cripta velha, na parede leste
const cryptPlugAt=[13,-181.1];          // onde a parede desmorona (boca da passagem antiga)
let cryptTorches=[],cryptBraziers=[],cryptFaces=[],cryptBlockers=[],cryptGate=null,cryptPlug=[],cryptRubble=[];

// ---- Formas: distância assinada (negativa dentro) ----
function cryptSegDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1,t=clamp(((px-ax)*dx+(pz-az)*dz)/l2,0,1);return Math.hypot(px-ax-dx*t,pz-az-dz*t)}
function cryptSdf(s,x,z){
 if(s.k==='circle')return Math.hypot(x-s.x,z-s.z)-s.r;
 if(s.k==='rect'){const dx=Math.max(s.x0-x,x-s.x1),dz=Math.max(s.z0-z,z-s.z1);return Math.hypot(Math.max(dx,0),Math.max(dz,0))+Math.min(Math.max(dx,dz),0)}
 let d=1e9;for(let i=0;i<s.pts.length-1;i++)d=Math.min(d,cryptSegDist(x,z,s.pts[i][0],s.pts[i][1],s.pts[i+1][0],s.pts[i+1][1]));return d-s.w;
}
const cryptOpen=s=>!s.secret||(s.secret==='nicho'?!!camp.nicheOpen:camp.guardianDone);
// Folga até a parede mais perto (positiva dentro da masmorra).
function cryptInside(x,z){let best=-1e9;for(const s of cryptAllShapes)if(cryptOpen(s)){const v=-cryptSdf(s,x,z);if(v>best)best=v}return best}
// Altura do teto de uma forma num ponto (abóbada, domo ou reto).
function cryptCeil(s,x,z){
 if(s.ceil==='dome'){const t=clamp(1-Math.hypot(x-s.x,z-s.z)/s.r,0,1);return s.wallH+s.rise*Math.sqrt(t*(2-t))}
 if(s.ceil==='vaultX'){const hw=(s.x1-s.x0)/2,t=clamp(1-Math.abs(x-(s.x0+s.x1)/2)/hw,0,1);return s.wallH+s.rise*Math.sqrt(t*(2-t))}
 if(s.ceil==='vaultZ'){const hw=(s.z1-s.z0)/2,t=clamp(1-Math.abs(z-(s.z0+s.z1)/2)/hw,0,1);return s.wallH+s.rise*Math.sqrt(t*(2-t))}
 if(s.ceil==='vaultPath'){const t=clamp(-cryptSdf(s,x,z)/s.w,0,1);return s.wallH+s.rise*Math.sqrt(t*(2-t))}
 return s.wallH;
}
// A forma "dona" de um ponto (a de maior prioridade que contém ele): só ela desenha chão e teto ali.
function cryptOwner(x,z,margin=0){
 let best=null,near=null,nd=margin;
 for(const s of cryptAllShapes){const d=cryptSdf(s,x,z);if(d<0&&(!best||s.pri>best.pri))best=s;else if(d>=0&&d<nd){nd=d;near=s}}
 // Fora de todas mas perto de uma borda: a laje ainda entra (fecha o vão entre a última laje e a parede curva).
 return best||near;
}
// Ruído suave e repetível (saliências da pedra e variação das cores).
function cryptHash(x,y,z){const h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)}
function cryptNoise(x,y,z){
 const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-xi),v=s(y-yi),w=s(z-zi),H=(a,b,c)=>cryptHash(xi+a,yi+b,zi+c);
 return mix(mix(mix(H(0,0,0),H(1,0,0),u),mix(H(0,1,0),H(1,1,0),u),v),mix(mix(H(0,0,1),H(1,0,1),u),mix(H(0,1,1),H(1,1,1),u),v),w);
}
const cryptPal={
 brick:['3d404a','363941','474a54','2e3139','50525a','3a3c45','2a2c33','44464e'],
 rough:['3c3a37','35332f','2f2d2a','43413c','393631','2a2926'],
 floorB:['2d2f35','33353b','292b30','37383d','2f3036'],floorR:['2b2824','312d28','27241f','34302a'],
 ceil:['1f2026','24252b','1b1c21']
};
const cryptPick=(list,a,b,c)=>list[Math.floor(cryptHash(a,b,c)*list.length)%list.length];

// ---- Bordas das formas (pontos com a normal pra fora) ----
function cryptBoundary(s,step){
 if(s.k==='circle'){const n=Math.max(16,Math.round(TAU*s.r/step)),pts=[];for(let i=0;i<=n;i++){const a=i/n*TAU;pts.push({x:s.x+Math.cos(a)*s.r,z:s.z+Math.sin(a)*s.r,nx:Math.cos(a),nz:Math.sin(a)})}return [pts]}
 if(s.k==='rect'){
   const runs=[];
   for(const [ax,az,bx,bz,nx,nz] of [[s.x0,s.z0,s.x1,s.z0,0,-1],[s.x1,s.z0,s.x1,s.z1,1,0],[s.x1,s.z1,s.x0,s.z1,0,1],[s.x0,s.z1,s.x0,s.z0,-1,0]]){
     const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/step)),r=[];
     for(let i=0;i<=n;i++)r.push({x:mix(ax,bx,i/n),z:mix(az,bz,i/n),nx,nz});
     runs.push(r);
   }
   return runs;
 }
 const P=s.pts,c=[];
 for(let i=0;i<P.length-1;i++){const [ax,az]=P[i],[bx,bz]=P[i+1],n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/step));for(let k=i?1:0;k<=n;k++)c.push([mix(ax,bx,k/n),mix(az,bz,k/n)])}
 // Suaviza o caminho (as curvas ficam redondas, sem quina).
 for(let it=0;it<3;it++)for(let i=1;i<c.length-1;i++)c[i]=[(c[i-1][0]+c[i][0]*2+c[i+1][0])/4,(c[i-1][1]+c[i][1]*2+c[i+1][1])/4];
 s.smooth=c;
 const res=[];
 for(const side of [-1,1]){
   const r=[];
   for(let i=0;i<c.length;i++){const a=c[Math.max(0,i-1)],b=c[Math.min(c.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*side,nz=dx/l*side;r.push({x:c[i][0]+nx*s.w,z:c[i][1]+nz*s.w,nx,nz})}
   res.push(r);
 }
 return res;
}

// ---- Parede: uma coluna de quadros de pedra entre dois pontos da borda, de y0 até y1 ----
function cryptWallStrip(s,A,B,y0,y1,u0,u1,list){
 const brick=s.st==='brick',rows=Math.max(1,Math.round((y1-y0)/(brick?.55:.7))),rough=brick?.05:.2,lean=brick?.16:.32;
 const H=Math.max(s.wallH,.1);
 const V=(P,y)=>{
   const n=cryptNoise(P.x*1.6,y*1.4,P.z*1.6)-.5,n2=cryptNoise(P.x*.45+7,y*.5,P.z*.45)-.5;
   const out=rough*n*2+(brick?0:n2*.5)-lean*(y/H)*(y/H);
   return [P.x+P.nx*out,y+(brick?0:n*.08),P.z+P.nz*out];
 };
 for(let j=0;j<rows;j++){
   const ya=mix(y0,y1,j/rows),yb=mix(y0,y1,(j+1)/rows),row=Math.round(ya/.55);
   let col,k;
   if(brick){
     const len=.95,blk=Math.floor(((u0+u1)/2+(row%2)*len*.5)/len);
     col=cryptPick(cryptPal.brick,blk,row,s.pri);k=.74+cryptHash(blk,row,3.3)*.4;
     if(ya<.06)k*=.8; // rodapé mais escuro (umidade)
   }else{
     const n=cryptNoise((A.x+B.x)*.8,(ya+yb)*.6,(A.z+B.z)*.8);
     col=cryptPick(cryptPal.rough,Math.round(A.x*3),Math.round(ya*2),Math.round(A.z*3));k=.78+n*.36;
     if(ya<.5&&cryptHash(A.x,A.z,ya)<.25)col='2e3a30'; // limo perto do chão
   }
   list.push({v:[V(A,ya),V(B,ya),V(B,yb),V(A,yb)],col,k});
 }
}
// ---- Monta a masmorra ----
function buildCrypt(){
 const saved=layer;layer=cryptFaces=[];
 cryptTorches=[];cryptBraziers=[];cryptPlug=[];
 const step=.6,quads=[];
 for(const s of cryptAllShapes){
   for(const run of cryptBoundary(s,step)){
     let u=0,prev=null;
     const jambs=[];
     for(let i=0;i<run.length-1;i++){
       const A=run[i],B=run[i+1],mx=(A.x+B.x)/2,mz=(A.z+B.z)/2,nx=(A.nx+B.nx)/2,nz=(A.nz+B.nz)/2,len=Math.hypot(B.x-A.x,B.z-A.z);
       // Do outro lado tem outra forma? Então é passagem: só fecha em cima (verga) se o teto dela for mais baixo.
       const px=mx+nx*.14,pz=mz+nz*.14;let other=null;
       for(const o of cryptAllShapes)if(o!==s&&cryptSdf(o,px,pz)<-.02&&(!other||cryptCeil(o,mx,mz)>cryptCeil(other,mx,mz)))other=o;
       // A parede começa um pouco abaixo do chão e passa um pouco do teto (sem fresta nas beiradas).
       // Onde a parede vira passagem (ou volta), um batente de pedra: fecha a quina e marca a porta.
       if(prev!==null&&prev!==!other)jambs.push(A);
       prev=!other;
       if(!other)cryptWallStrip(s,A,B,-.25,s.wallH+s.rise+.3,u,u+len,quads);
       else{
         const top=cryptCeil(other,mx,mz);
         if(top<s.wallH+s.rise-.05)cryptWallStrip(s,A,B,top-.35,s.wallH+s.rise+.3,u,u+len,quads);
         // A boca da passagem antiga fica tapada por um pedaço de parede até o guardião cair.
         if(other.secret&&!s.secret){const plug=[];cryptWallStrip(Object.assign({},s,{st:other.n==='nicho'?s.st:'brick'}),A,B,0,Math.min(top,s.wallH),u,u+len,plug);(other.n==='nicho'?cryptNichePlug:cryptPlug).push(...plug)}
       }
       u+=len;
     }
     for(const J of jambs){const top=s.k==='path'?s.wallH+s.rise:s.wallH+.2,dark=s.st==='brick'?'34363e':'3a3733';
       for(let y=0;y<top;y+=.55)box(J.x-J.nx*.1,y,J.z-J.nz*.1,.5,Math.min(.55,top-y),.5,(Math.round(y/.55)%2)?dark:s.st==='brick'?'3d3f48':'433f39')}
   }
 }
 for(const q of quads)face(q.v,q.col,q.k);
 // Chão e teto: grade de lajes; cada laje é desenhada só pela forma dona do ponto.
 const xs=[-23,25],zs=[-191.5,-124.5],T=.9;
 for(let gx=xs[0];gx<xs[1];gx+=T)for(let gz=zs[0];gz<zs[1];gz+=T){
   const cx=gx+T/2,cz=gz+T/2,s=cryptOwner(cx,cz,.8);if(!s)continue;
   const brick=s.st==='brick',ji=(a,b)=>(cryptHash(a,b,1.7)-.5)*(brick?.05:.18);
   const g=brick?.022:0,y=(x,z)=>(cryptHash(Math.round(x*10),Math.round(z*10),5)-.5)*(brick?.03:.06);
   const c=[[gx+g,gz+g],[gx+T-g,gz+g],[gx+T-g,gz+T-g],[gx+g,gz+T-g]].map(([x,z])=>[x+ji(x,z),z+ji(z,x)]);
   const col=brick?cryptPick(cryptPal.floorB,Math.round(cx*5),Math.round(cz*5),2):cryptPick(cryptPal.floorR,Math.round(cx*3),Math.round(cz*3),4);
   face(c.map(([x,z])=>[x,y(x,z)+.002,z]),col,.85+cryptHash(cx,cz,9)*.2);
   // O rejunte é a casca escura lá embaixo, que aparece pelas frestas entre as lajes.
   // Teto (abóbada/domo): os cantos seguem a curva do teto da forma dona.
   const cc=[[gx,gz],[gx+T,gz],[gx+T,gz+T],[gx,gz+T]];
   // Perto da parede o teto desce um pouco (entra na parede inclinada e não deixa fresta).
   face(cc.map(([x,z])=>[x,cryptCeil(s,x,z)+(cryptNoise(x*1.3,3,z*1.3)-.5)*(brick?.06:.22)-(cryptSdf(s,x,z)>-.9?.4:0),z]),cryptPick(cryptPal.ceil,Math.round(cx*2),Math.round(cz*2),7),.9+cryptHash(cx,cz,2)*.15);
 }
 cryptDecor();
 // Casca de rocha escura em volta de tudo: qualquer fresta mínima mostra pedra, nunca o céu.
 {const X0=-25,X1=26,Z0=-193,Z1=-123.5,Y0=-.35,Y1=9.6,c='0d0c0f';
  face([[X0,Y0,Z0],[X1,Y0,Z0],[X1,Y0,Z1],[X0,Y0,Z1]],c,1);face([[X0,Y1,Z0],[X1,Y1,Z0],[X1,Y1,Z1],[X0,Y1,Z1]],c,1);
  face([[X0,Y0,Z0],[X1,Y0,Z0],[X1,Y1,Z0],[X0,Y1,Z0]],c,1);face([[X0,Y0,Z1],[X1,Y0,Z1],[X1,Y1,Z1],[X0,Y1,Z1]],c,1);
  face([[X0,Y0,Z0],[X0,Y0,Z1],[X0,Y1,Z1],[X0,Y1,Z0]],c,1);face([[X1,Y0,Z0],[X1,Y0,Z1],[X1,Y1,Z1],[X1,Y1,Z0]],c,1)}
 // Grade da Sala dos Totens (levanta com as duas alavancas, baixa quando o guardião acorda).
 cryptGate=hitbox(0,cryptGateZ,5.4,.3,4);cryptBlockers.push(cryptGate);
 labels.push({x:cryptExit[0],y:2.4,z:cryptExit[1]-1.2,text:'ESCADA DE FERRO',range:6});
 for(const l of cryptLevers)labels.push({x:l.x,y:2.1,z:l.z,text:l.name.toUpperCase(),range:7});
 layer=saved;
}
// Tocha de parede: suporte de ferro, cabo e chama; a luz fica um pouco pra frente da parede.
function cryptSconce(x,z,nx,nz){
 const bx=x-nx*.12,bz=z-nz*.12;
 box(bx,2.3,bz,.12,.42,.12,'2a2622');box(bx-nx*.18,2.5,bz-nz*.18,.32*Math.abs(nx)+.06,.06,.32*Math.abs(nz)+.06,'2a2622');
 box(bx-nx*.3,2.48,bz-nz*.3,.1,.42,.1,'4a3422');
 cryptTorches.push([bx-nx*.3,bz-nz*.3]);
}
// Ponto da borda de um círculo (pra pôr coisas encostadas na parede).
const cryptOnCircle=(s,a,inset=0)=>({x:s.x+Math.cos(a)*(s.r-inset),z:s.z+Math.sin(a)*(s.r-inset),nx:Math.cos(a),nz:Math.sin(a)});
function cryptDecor(){
 const S=n=>cryptShapes.find(s=>s.n===n),poco=S('poco'),oss=S('ossuario'),abs=S('abside'),tot=S('totens'),velha=S('criptaVelha');
 // Poço: escada de ferro (de mão) presa na parede norte, subindo até o buraco do alçapão no domo.
 for(const sx of [-.32,.32]){box(sx,0,-125.45,.06,poco.wallH+poco.rise,.06,'5a5560');box(sx,poco.wallH+.9,-125.45,.1,.08,.14,'3a3640')}
 for(let y=.32;y<poco.wallH+poco.rise-.2;y+=.34)box(0,y,-125.45,.64,.04,.05,'7a7480');
 face([[-.7,poco.wallH+poco.rise*.55,-125.2],[.7,poco.wallH+poco.rise*.55,-125.2],[.7,poco.wallH+poco.rise*.85,-126.6],[-.7,poco.wallH+poco.rise*.85,-126.6]],'050407',1);
 cryptBlockers.push(hitbox(0,-125.5,.9,.3,cryptH));
 for(const a of [Math.PI*.15,Math.PI*.85]){const p=cryptOnCircle(poco,a+Math.PI,.02);cryptSconce(p.x,p.z,p.nx,p.nz)}
 // Bloco das celas: canaleta no meio, poças, arcos de pedra na abóbada e correntes penduradas.
 for(let z=-163.6;z<-132;z+=1.2)face([[-.22,.01,z],[.22,.01,z],[.22,.01,z+1],[-.22,.01,z+1]],'121318',1);
 for(const [x,z,r] of [[-.8,-141,.7],[1.1,-150.5,.9],[.2,-160,.6]])face(Array.from({length:8},(_,i)=>[x+Math.cos(i*TAU/8)*r,.012,z+Math.sin(i*TAU/8)*r*.6]),'18233a',1);
 for(let z=-133;z>-164;z-=5.3){for(let k=0;k<8;k++){const a0=k/8*Math.PI,a1=(k+1)/8*Math.PI,P=a=>[Math.cos(a)*2.55,3.4+Math.sin(a)*1.68];const [x0,y0]=P(a0),[x1,y1]=P(a1);face([[x0,y0,z-.16],[x1,y1,z-.16],[x1,y1,z+.16],[x0,y0,z+.16]],'2c2e35',1.05);face([[x0,y0-.14,z-.16],[x1,y1-.14,z-.16],[x1,y1,z-.16],[x0,y0,z-.16]],'262830',1)}}
 for(const [x,z,l] of [[-1.4,-137,1.6],[1.2,-146,2.2],[-.9,-153.5,1.3]])for(let k=0;k<l/.16;k++)box(x+(k%2)*.02,4.6-k*.16,z,.05,.12,.03,'5a5a62');
 for(const [side,z] of [[-1,-139.1],[-1,-149.7],[-1,-156],[1,-144.4],[1,-156],[1,-139.1]])cryptSconce(side*2.6,z,side,0);
 // Grades das celas: as abertas têm um vão no meio (porta arrancada).
 for(const c of cryptCells){
   const x=c.side<0?-2.6:2.6,cz=(c.z0+c.z1)/2,d=c.z1-c.z0;
   // (1.27) Grade fixa dos dois lados (com colisão) e, no meio, a porta de grade com dobradiça (crypt-extras.js).
   const {za,zb}=cryptCellGap(c);
   for(let k=0;k<=9;k++){if(k>=3&&k<=6)continue;const z=c.z0+.25+k*(d-.5)/9;box(x,0,z,.07,3.15,.07,'4e4a54')}
   for(const [a,b] of [[c.z0,za],[zb,c.z1]]){box(x,3.05,(a+b)/2,.1,.12,b-a,'3e3a44');box(x,1.3,(a+b)/2,.08,.08,b-a,'3e3a44');cryptBlockers.push(hitbox(x,(a+b)/2,.2,(b-a)+.1,3))}
   box(x,3.05,(za+zb)/2,.12,.14,zb-za,'34303a');
   if(!c.open){c.door=hitbox(x,(za+zb)/2,.2,zb-za,3);cryptBlockers.push(c.door)}
   // Restos: palha, corrente na parede do fundo, ossos e um balde.
   const inner=c.side<0?-5.8:5.8,back=c.side<0?-8.6:8.6;
   ground(inner,cz,2.6,2.2,'3a3424',.014);
   for(let k=0;k<6;k++)box(back,2.2-k*.14,cz+.3,.04,.1,.03,'6a6a72');box(back+(c.side<0?.08:-.08),1.4,cz+.3,.14,.18,.1,'4a4a52');
   for(let k=0;k<3;k++)blob(inner+Math.sin(k*2+c.i)*.8,.07,cz+Math.cos(k*3+c.i)*.8,.18,.06,.07,'cfc4a8',5,3);
   if((c.i+c.side)%2)box(inner+(c.side<0?-1:1),0,cz-1.2,.4,.45,.4,'4a3a2a');
 }
 // Ossuário: montes de ossos, nichos de crânios na parede e um poço de ossos no meio.
 for(let k=0;k<14;k++){const a=k/14*TAU+.2,p=cryptOnCircle(oss,a,.35);if(Math.cos(a)>.8)continue;
   for(let r=0;r<2;r++){blob(p.x,1.2+r*.7,p.z,.16,.15,.16,'d8ceb4',6,3);blob(p.x-p.nx*.12,1.16+r*.7,p.z-p.nz*.12,.05,.05,.05,'1a1614',4,2)}}
 for(const [x,z,s] of [[-19.4,-152.4,1.1],[-14,-150.6,.8],[-20.2,-158.6,.9],[-12.6,-160,.9],[-16.8,-161.2,1]]){
   blob(x,.22*s,z,1*s,.42*s,.75*s,'b8ad92',8,4);
   for(let k=0;k<5;k++)blob(x+Math.sin(k*2.3)*.6*s,.46*s+Math.cos(k)*.12,z+Math.cos(k*1.7)*.45*s,.16*s,.15*s,.16*s,'d8ceb4',6,3);
 }
 box(oss.x,0,oss.z,1.8,.7,1.8,'3a3632');box(oss.x,.7,oss.z,2,.1,2,'48443e');face(Array.from({length:10},(_,i)=>[oss.x+Math.cos(i*TAU/10)*.75,.81,oss.z+Math.sin(i*TAU/10)*.75]),'0a0808',1);
 cryptBlockers.push(hitbox(oss.x,oss.z,1.9,1.9,1));
 for(const a of [Math.PI*.6,Math.PI*1.45]){const p=cryptOnCircle(oss,a,.02);cryptSconce(p.x,p.z,p.nx,p.nz)}
 // Capela Esquecida: bancos tombados, altar na abside, velas e um relevo de serpente na parede do fundo.
 for(const [z,tilt] of [[-152.4,0],[-155.2,.25],[-158,0]]){box(13.4,0,z,4,.45+tilt,.6,'4a3a2c');box(13.4,.45,z-.28,4,.5,.08,'3e3024')}
 box(20.2,0,-155.5,1.2,1,3.4,'4e4a56');box(20.2,1,-155.5,1.4,.12,3.6,'605a68');cryptBlockers.push(hitbox(20.2,-155.5,1.2,3.4,1.1));
 for(let k=0;k<5;k++)box(20.1,1.12,-156.8+k*.6,.08,.3,.08,'e8dcc0');
 for(let k=0;k<12;k++){const t=k/11,y=.6+t*3.1,z=-155.5+Math.sin(t*TAU*1.3)*1.2;blob(22.05,y,z,.12,.22,.3,'4a4652',6,3)}
 blob(22.05,3.9,-155.5+Math.sin(TAU*1.3)*1.2,.16,.24,.4,'4a4652',6,3);
 cryptSconce(9.6,-151.6,-1,0);cryptSconce(9.6,-160,-1,0);
 // Sala dos Totens (1.27): pilares meio enterrados na parede, braseiros e o sarcófago encostados na borda,
 // e o meio livre pra correr da língua. Os barris explosivos ficam em crypt-extras.js.
 const ring=(a,d)=>({x:tot.x+Math.sin(a)*(tot.r-d),z:tot.z+Math.cos(a)*(tot.r-d)});
 for(const a of [.62,1.35,2.6,3.45,4.25,5.05,5.72]){
   const {x,z}=ring(a,.35);
   for(let k=0;k<11;k++){const y0=k*.55,w=1.25+(k===0||k===10?.35:0);box(x,y0,z,w,.55,w,cryptPick(cryptPal.brick,Math.round(x),k,Math.round(z)))}
   box(x,6.05,z,1.8,.35,1.8,'3a3c44');cryptBlockers.push(hitbox(x,z,1.3,1.3,cryptH));
 }
 for(const a of [.98,2.2,3.05,3.85,4.65,5.4]){
   const {x,z}=ring(a,1.25);
   box(x,0,z,.5,.9,.5,'3a3640');box(x,.9,z,.9,.2,.9,'2a2830');blob(x,1.22,z,.32,.22,.32,'ff8a30',6,3);cryptBraziers.push([x,z]);cryptBlockers.push(hitbox(x,z,.6,.6,1.1));
 }
 // Rachadura no alto do domo e o feixe de luz fria descendo (poeira no ar).
 // (1.36) o feixe ficava bem no meio, onde o guardião nasce, e parecia um pilar atravessando a cabeça dele:
 // agora desce em cima do sarcófago encostado na borda, longe do lugar onde ele levanta (e onde ninguém fica de pé,
 // pra câmera não entrar no feixe).
 {const sp=ring(4.95,1.6),cz=sp.z,cx=sp.x,top=tot.wallH+tot.rise-1.6;
  face([[cx-.5,top,cz-.8],[cx+.6,top,cz-.3],[cx+.3,top,cz+.9],[cx-.4,top,cz+.5]],'8aa0c8',1.2);
  for(let k=0;k<5;k++){const y=k*1.4;face([[cx-.45,y,cz],[cx+.45,y,cz],[cx+.6,y+1.3,cz],[cx-.6,y+1.3,cz]],'6a7a9a',.16+k*.03);face([[cx,y,cz-.45],[cx,y,cz+.45],[cx,y+1.3,cz+.6],[cx,y+1.3,cz-.6]],'6a7a9a',.16+k*.03)}}
 {const {x,z}=ring(4.95,1.6);box(x,0,z,1.1,.8,2.4,'4a4452');box(x,.8,z,1.2,.12,2.5,'5a5462');cryptBlockers.push(hitbox(x,z,1.1,2.4,.9))}
 // Lápide perto da parede que cai (dá pra ler).
 box(10.6,0,-184.2,1.1,1.05,.22,'55565e');for(let r=0;r<4;r++)for(let k=0;k<6;k++)if(cryptHash(k,r,1)>.3)box(10.15+k*.17,.35+r*.17,-184.08,.1,.04,.02,'2a2a30');
 cryptBlockers.push(hitbox(10.6,-184.2,1.1,.3,1.1));
 for(const a of [.25,2.05,2.9,3.9,4.6,6.0]){const p=cryptOnCircle(tot,a,.02);cryptSconce(p.x,p.z,p.nx,p.nz)}
 cryptBuildBarrels(tot);
 // Cripta velha: a escada de ferro na parede leste, sarcófagos velhos, velas acesas (alguém ainda usa) e sangue no chão até a escada.
 const [lx,lz]=cryptCastleLadder;
 for(const dz of [-.32,.32]){box(lx,0,lz+dz,.06,velha.wallH+velha.rise,.06,'5a5560')}
 for(let y=.32;y<velha.wallH+velha.rise-.2;y+=.34)box(lx,y,lz,.05,.04,.64,'7a7480');
 // (1.36) O buraco por onde a escada sobe: antes era uma placa escura que ficava escondida atrás do domo e
 // não aparecia (o Lobo via a escada sumir na pedra). Agora é um poço quadrado aberto no domo, com beirada de
 // pedra, paredes escuras subindo e um fio de luz de vela vindo lá de cima.
 {const hx=lx-.55,hz=lz,dd=Math.hypot(hx-velha.x,hz-velha.z)/velha.r,hy=velha.wallH+velha.rise*Math.sqrt(Math.max(0,1-dd*dd))-.18,R=.62,up=1.6;
  for(const [ax,az,bx,bz] of [[-R,-R,R,-R],[R,-R,R,R],[R,R,-R,R],[-R,R,-R,-R]]){
    face([[hx+ax,hy,hz+az],[hx+bx,hy,hz+bz],[hx+bx,hy+up,hz+bz],[hx+ax,hy+up,hz+az]],'0e0c10',1);
    face([[hx+ax,hy+up*.55,hz+az],[hx+bx,hy+up*.55,hz+bz],[hx+bx,hy+up,hz+bz],[hx+ax,hy+up,hz+az]],'2a1c14',1)}
  face([[hx-R,hy+up,hz-R],[hx+R,hy+up,hz-R],[hx+R,hy+up,hz+R],[hx-R,hy+up,hz+R]],'5a3a1e',1.3);
  for(let k=0;k<8;k++){const a=k/8*TAU,c=Math.cos(a),s=Math.sin(a),m=Math.max(Math.abs(c),Math.abs(s));box(hx+c/m*(R+.08),hy-.12,hz+s/m*(R+.08),.34,.2,.34,cryptPick(cryptPal.brick,k,3,1))}
  face([[hx-.04,hy+up-.05,hz],[hx+.04,hy+up-.05,hz],[hx+.12,.05,hz],[hx-.12,.05,hz]],'6a5030',.12);}
 cryptBlockers.push(hitbox(lx+.05,lz,.3,.9,cryptH));
 for(const [x,z] of [[19.6,-186],[19.6,-180.4]]){box(x,0,z,2.2,.7,1,'45403c');box(x,.7,z,2.3,.1,1.1,'55504a');cryptBlockers.push(hitbox(x,z,2.2,1,.8))}
 for(let k=0;k<7;k++)box(18.7+k*.3,.81,-180.4,.05,.18+cryptHash(k,2,2)*.1,.05,'e8dcc0');
 for(let k=0;k<9;k++){const t=k/8;ground(mix(15.6,22.6,t),mix(-185,-183.4,t)+Math.sin(k*1.7)*.2,.5+cryptHash(k,1,1)*.4,.3,'5a1418',.016)}
 {const p=cryptOnCircle(velha,Math.PI/2,.02);cryptSconce(p.x,p.z,p.nx,p.nz)}
}
function campCryptInToca(x,z){const s=cryptShapes.find(q=>q.n==='toca');if(!s||cryptSdf(s,x,z)>0)return false;for(const q of cryptAllShapes)if(q!==s&&cryptOpen(q)&&cryptSdf(q,x,z)<-.05)return false;return true}
function campCryptBlocked(x,z,r){
 if(z<tutLimit)return tutBlocked(x,z,r);
 if(cryptInside(x,z)<r)return true;
 if(campCryptInToca(x,z)&&!crouching())return true; // (1.36) a toca só pra quem está agachado
 return cryptBlockers.some(b=>!b.open&&!b.walkable&&Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r);
}
// Tiro e linha de visão param na parede de verdade (anda pelo raio usando a folga até a parede).
function cryptRayWall(o,d){
 const h=Math.hypot(d[0],d[2]);if(h<1e-4)return 150;
 let t=0;
 for(let i=0;i<160&&t<150;i++){
   const x=o[0]+d[0]*t,z=o[2]+d[2]*t,y=o[1]+d[1]*t;
   if(y<-.2||y>9)return t;
   const f=cryptInside(x,z);
   if(f<=0)return t;
   t+=Math.max(.06,f/h);
 }
 return 150;
}
function campShieldUp(){return camp.totems.some(t=>t.lit)}
function campCryptReset(){
 for(const c of cryptCells)if(c.door)c.door.open=false;
 if(cryptGate)cryptGate.open=false;
 resetDungeonPaths();
}
function campSetGate(open){if(!cryptGate||cryptGate.open===open)return;cryptGate.open=open;resetDungeonPaths()}
// Passos na escada (pedra), marcados no relógio do áudio.
// Mão na escada de ferro: um estalo de metal por degrau.
function campLadderClank(n,gap){
 if(typeof sfxReady!=='function'||!sfxReady())return;
 const t=audio.currentTime;
 for(let k=0;k<n;k++){const s=t+k*gap;noiseBurst(s,.05,'bandpass',2600+Math.random()*600,2200,.16,6,.002,sfxBus);thump(s,620,540,.09,.09,'square',sfxBus);thump(s+.02,180,120,.06,.1,'sine',sfxBus)}
}
function campFootsteps(n,gap){
 if(typeof sfxReady!=='function'||!sfxReady())return;
 if(typeof footCut==='function'&&footCut(n,gap))return;
 const t=audio.currentTime;
 for(let k=0;k<n;k++){noiseBurst(t+k*gap,.07,'lowpass',900,200,.22,.8,.003,sfxBus);thump(t+k*gap,110,60,.08,.18,'sine',sfxBus)}
}
// Descer: a câmera entra no alçapão, corta pra escada lá embaixo e desce os degraus.
function campEnterCrypt(){
 if(camp.inCrypt||camp.stairs)return;
 if(!camp.on||campCut){campEnterCryptNow();return}
 camp.stairs=true;
 const [hx,hz]=campHatch;
 sound(110,.8,'triangle');
 campPlay([
   {from:campLook(hx,2.3,hz-2.4,hx,0,hz),to:campLook(hx,1.4,hz-1,hx,-.4,hz+.1),dur:1.1,sfx:()=>{campNoise(.9,.05,0,500,.6);sound(140,.3,'square');campLadderClank(1,.1)}},
   {from:[0,4.3,-126.45,0,-.08],to:[0,1.8,-126.45,0,-.1],dur:2.4,ladder:true,sfx:()=>{campEnterCryptNow(true);campLadderClank(7,.33)}},
   {from:[0,1.8,-126.45,0,-.05],to:[0,1.8,cryptArrive[1],Math.PI,0],dur:1.1,sfx:()=>campFootsteps(2,.3)}
 ],()=>{camp.stairs=false;if(!camp.inCrypt)campEnterCryptNow(true);if(camp.introDue){camp.introDue=false;campPlayDungeonIntro()}});
}
function campEnterCryptNow(fromStairs=false){
 if(camp.inCrypt)return;
 // A chave completa fica na fechadura do alçapão: some do canto da tela e do inventário.
 if(camp.key>=4&&!camp.keySpent){camp.keySpent=true;campHud()}
 camp.back={x:cam.x,z:cam.z,yaw:cam.yaw};
 camp.inCrypt=true;camp.radioQueue=[];
 Object.assign(cam,{x:cryptArrive[0],z:cryptArrive[1],yaw:Math.PI,pitch:0});
 if(fromStairs&&campCut)Object.assign(campCut.saved,{x:cryptArrive[0],z:cryptArrive[1],yaw:Math.PI,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 sound(110,.8,'triangle');campNoise(1.2,.05,0,400,.6);
 if(!camp.dungeonSeeded){
   camp.dungeonSeeded=true;camp.levers=new Set();camp.totems=[];
   // Encapuzadas: uma em cada cela, no corredor, no ossuário e na capela. As das celas fechadas saem com a primeira alavanca.
   for(const c of cryptCells)if((c.i+(c.side>0?1:0))%2===0||c.open)campSpawnHooded(c.side<0?-5.8:5.8,(c.z0+c.z1)/2);
   // No corredor: duas de ronda, cada uma encostada numa parede (dá pra passar pelo outro lado, agachado).
   campSpawnHooded(-1.5,-140,'idle',[[-1.5,-138],[-1.5,-157.5]]);campSpawnHooded(1.5,-157,'idle',[[1.5,-157.5],[1.5,-138]]);
   campSpawnHooded(-13.4,-152.6);campSpawnHooded(-18.2,-157.6);campSpawnHooded(13.6,-154);campSpawnHooded(16.6,-151.6);
   if(fromStairs)camp.introDue=true;else campPlayDungeonIntro();
 }else tell('AS MASMORRAS ESQUECIDAS',1.6);
 campObjective();
}
// Subir: a câmera sobe os degraus, corta pro alçapão e sai dele pra praça.
function campLeaveCrypt(){
 if(camp.guardianAwake&&!camp.guardianDone){tell('Selada',1.8);return}
 if(camp.stairs)return;
 if(!camp.on||campCut){campLeaveCryptNow();return}
 camp.stairs=true;
 const [hx,hz]=campHatch;
 campPlay([
   {from:campLook(0,1.8,cryptExit[1]-3.2,0,2.2,cryptExit[1]),to:[0,1.8,-126.45,0,-.05],dur:1,sfx:()=>campFootsteps(3,.28)},
   {from:[0,1.8,-126.45,0,-.05],to:[0,4.3,-126.45,0,.1],dur:2.2,ladder:true,sfx:()=>campLadderClank(7,.3)},
   {from:campLook(hx,.2,hz,hx,1.6,hz-3),to:campLook(hx,1.75,hz-1.6,hx,1.6,hz-6),dur:1.1,sfx:()=>{campLeaveCryptNow(true);campLadderClank(2,.3)}}
 ],()=>{camp.stairs=false;if(camp.inCrypt)campLeaveCryptNow(true);if(camp.epilogueDue){camp.epilogueDue=false;campPlayEpilogue()}});
}
function campLeaveCryptNow(fromStairs=false){
 camp.inCrypt=false;
 Object.assign(cam,{x:campHatch[0],z:campHatch[1]-1.6,yaw:0,pitch:0});
 velocityX=velocityZ=slideTime=dashTime=0;jumpHeight=0;
 sound(330,.3,'triangle');tell('De volta à praça',1.4);
 if(fromStairs&&campCut)Object.assign(campCut.saved,{x:campHatch[0],z:campHatch[1]-1.6,yaw:0,pitch:0});
 campObjective();
}
// (1.27) O braço desce em 0,7 s (crypt-extras.js desenha), a corrente corre pela parede e aí acontece:
// a primeira alavanca solta as portas das celas, a segunda sobe a grade da Sala dos Totens. Nos dois casos
// a tela treme e uma cena curta mostra o que abriu.
function campPullLever(l){
 if(camp.levers.has(l.id))return;
 camp.levers.add(l.id);(camp.leverAt||={})[l.id]=clock;
 campMakeNoise(l.x,l.z,9); // (1.36) era 26: a alavanca só chama quem está na mesma sala
 sound(160,.25,'square');setTimeout(()=>{if(!camp.on)return;sound(70,.6,'sawtooth');addPunch(.03,.02,0)},450);
 const first=camp.levers.size===1;
 setTimeout(()=>{
   if(!camp.on||!camp.inCrypt)return;
   sound(55,1.4,'sawtooth');sound(90,1,'square');addPunch(.09,.06,.04);campNoise(1.6,.06,0,240,.7);
   campMakeNoise(l.x,l.z,10); // (1.36) era (0,-150,40): acordava a masmorra inteira
   if(first){
     campMakeNoise(0,-148,6); // as portas das celas rangem: só as de perto ouvem
     camp.cellsAt=clock;
     for(const c of cryptCells)if(c.door)c.door.open=true;
     resetDungeonPaths();
     for(let k=0;k<8;k++)setTimeout(()=>{if(camp.on)sound(1500+Math.random()*600,.05,'square')},k*110);
     campPlay([{from:campLook(0,1.8,-135.6,-.6,1.2,-150),to:campLook(0,1.7,-138.4,.6,1.2,-152),dur:2.6,line:'',shake:.025}]);
   }else{
     camp.gateAt=clock;campSetGate(true);
     campPlay([{from:campLook(0,1.9,-154.6,0,1.6,cryptGateZ-2),to:campLook(0,1.6,-157.8,0,1.8,cryptGateZ-3),dur:2.8,line:'',shake:.035}]);
   }
   campObjective();
 },780);
 campObjective();
}
function campCryptInteractables(list){
 if(camp.guardianDone)list.push({x:cryptCastleLadder[0]-.9,z:cryptCastleLadder[1],r:1.8,name:'Escada de ferro',desc:'Uma escada velha presa na rocha. Lá em cima, um cheiro de vela e de sangue.',status:'',act:scExitCrypt});
 list.push({x:10.6,z:-183.4,r:1.6,name:'Lápide',desc:'Uma pedra com letras riscadas.',status:'',act:()=>campSay(camp.guardianDone?'"…e quando ele cair, a parede cai com ele, e o caminho do Conde se abre."':'"Aqui dorme o guardião da passagem. Enquanto ele respirar, a parede não cede."',6)});
 list.push({x:cryptExit[0],z:cryptExit[1]-1.6,r:2.4,name:'Escada pra praça',desc:'Volta pro alçapão da praça. As ondas seguem de onde pararam.',
   status:camp.guardianAwake&&!camp.guardianDone?'Selada':'',act:campLeaveCrypt});
 campBottleInteractables(list);
 for(const l of cryptLevers)if(!camp.levers?.has(l.id))
   list.push({x:l.x,z:l.z,r:2.2,name:l.name,desc:'Uma alavanca enferrujada.',status:'',act:()=>campPullLever(l)});
 const holding=guns[weapon].name;
 if(camp.partOwned)list.push({x:cryptBench[0],z:cryptBench[1],r:2.4,name:camp.partOwned?'Bancada · estabilizador na '+holding:'Bancada',
   desc:camp.partOwned?'Um encaixe só. Encaixa o estabilizador na arma da mão: cerca de 28% menos recuo, mas a mira demora cerca de 24% mais pra entrar. Só vale com essa arma na mão. Dá pra mover pra outra arma aqui.':'Uma bancada velha com um encaixe vazio. A peça está com o guardião.',
   status:!camp.partOwned?'Sem peça':camp.partWeapon===weapon?'Já está nessa arma':'',act:campFitPart});
}
// Totens quebram na faca: dois golpes cada (o primeiro racha).
function campKnifeTotems(){
 if(!camp.inCrypt||!camp.totems.length)return;
 const fx0=Math.sin(cam.yaw),fz0=Math.cos(cam.yaw);
 for(const t of camp.totems){
   if(!t.lit)continue;
   const dx=t.x-cam.x,dz=t.z-cam.z,d=Math.hypot(dx,dz);
   if(d>2.9||(dx*fx0+dz*fz0)<d*.45)continue;
   t.cracks=(t.cracks||0)+1;
   fx.push({x:t.x,y:1.4,z:t.z,t:.25,life:.25,r:.6,color:'b89aff'});sound(900,.06,'square');sfxCampAt(t.cracks>=2?'totemBreak':'totemCrack',t.x,t.z);addPunch(.02,-.03,-.03);
   if(t.cracks>=2){t.cracks=0;campBreakTotem(t)}
   return;
 }
}
// (1.27) Tiro também racha o cristal do totem (três tiros valem um golpe de faca), com faísca roxa e estalo:
// o jogador descobre o totem atirando nele, sem texto na tela.
function campShootTotems(){
 if(campShootBarrels())return;
 if(!camp.inCrypt||!camp.totems.length)return;
 const o=[cam.x,cam.y,cam.z],dir=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
 const wall=rayBlock(o,dir);
 for(const t of camp.totems){
   if(!t.lit)continue;
   const d=ellipsoid(o,dir,[t.x,2.1,t.z],[.55,.75,.55]);
   if(!(d<wall&&d<30))continue;
   t.shot=(t.shot||0)+1;
   fx.push({x:t.x,y:2.1,z:t.z,t:.16,life:.16,r:.45,color:'d8c0ff'});sound(1700,.04,'square');
   if(t.shot>=3){t.shot=0;t.cracks=(t.cracks||0)+1;sfxCampAt(t.cracks>=2?'totemBreak':'totemCrack',t.x,t.z);if(t.cracks>=2){t.cracks=0;campBreakTotem(t)}}
   return;
 }
}
function campBreakTotem(t){
 if(!t.lit)return;
 t.lit=false;t.relight=16;
 fx.push({x:t.x,y:1.2,z:t.z,t:.6,life:.6,r:2,color:'9a7aff',plasma:true});
 sound(196,.4,'square');sound(98,.6,'sawtooth');
 const left=camp.totems.filter(x=>x.lit).length;
 if(left){}
 else{
   for(const x of camp.totems)x.relight=12;
   sound(523,.3);sound(784,.4);
 }
}
function campFitPart(){
 if(!camp.partOwned||camp.partWeapon===weapon)return;
 const moved=camp.partWeapon>=0;
 camp.partWeapon=weapon;
 tell('Estabilizador '+(moved?'movido pra ':'encaixado na ')+guns[weapon].name+' · menos recuo, mira mais lenta',2.6);
 sound(880,.12,'square');sound(440,.2,'triangle');
 hud();campHud();
}
function campWakeGuardian(){
 camp.guardianAwake=true;
 campSetGate(false);
 camp.totems=cryptTotemSpots.map(([x,z])=>({x,z,lit:true,relight:0}));
 campResetBarrels();
 const e=campMakeBoss('guardian',0,-178,Math.round(1150*(1+Math.max(0,round-8)*.05))); // (1.27) era 1400
 e.crypt=true;e.cdSpit=999;e.shockT=6;
 fx.push({x:e.x,y:.1,z:e.z,t:1.2,life:1.2,r:6,color:'9a7aff',ring:true});
 // (1.36) Quem chegou sem nenhuma Encapuzada ter caçado acha o guardião dormindo: ele respira fundo, enrolado,
 // e a primeira facada nele tira um quarto da vida. Barulho perto, encostar de pé ou qualquer dano acordam.
 if(!camp.stealthBroken){e.sleeping=true;e.sink=.18;e.breathT=0;e.spawnAt=clock-9;return}
 sound(60,1.2,'sawtooth');
 campPlayGuardianIntro(e);
}
function campGuardianWake(e,stabbed=false){
 if(!e.sleeping)return;e.sleeping=false;e.sink=0;
 sound(60,1.2,'sawtooth');sound(45,1.4,'square');addPunch(.05,.04,.03);
 if(stabbed){for(let k=0;k<3;k++)setTimeout(()=>{if(camp.on)sfxNamed('deathflesh',.6,.8,e.x,e.z)},k*120)}
 setTimeout(()=>{if(camp.on&&mobs.includes(e))campPlayGuardianIntro(e)},stabbed?500:150);
}
// Acorda o guardião direto (usado nos testes e se a grade abrir por outro caminho).
function campSpawnGuardian(){if(!camp.guardianAwake)campWakeGuardian()}
// Linguada: mira onde tu VAI estar (posição + velocidade × tempo da língua), trava a mira no último
// instante e estica. Quem só faz bunny hop em linha reta toma; tem que mudar de direção.
const campTongueReach=11; // (1.27) era 13
function campGuardianTongue(e,dt){
 const T=e.tongue;
 e.tongueCd=(e.tongueCd??3)-dt;
 if(!T){
   const d=Math.hypot(cam.x-e.x,cam.z-e.z);
   if(e.tongueCd<=0&&d<campTongueReach&&e.act==='move'){
     // (1.27, nerf) uma linguada por vez (eram duas seguidas abaixo da metade) e mais tempo entre elas.
     const fast=e.hp<e.maxHp*.5;
     e.tongue={phase:'aim',t:fast?.7:.85,shots:1};e.tongueCd=fast?3.8:4.8;
     sfxCampAt('guardTongue',e.x,e.z);
   }
   return false;
 }
 const h=bossParts(e).h;
 if(T.phase==='aim'){
   T.t-=dt;
   const speed=Math.hypot(velocityX,velocityZ),lead=.42+Math.min(.25,speed*.02);
   if(T.t>.14){T.tx=cam.x+velocityX*lead;T.tz=cam.z+velocityZ*lead}  // trava a mira 0,14 s antes
   e.heading=turnTo(e.heading,Math.atan2(T.tx-e.x,T.tz-e.z),dt*8);
   if(T.t<=0){T.phase='lash';T.t=.2;T.hit=false;sound(180,.12,'square');sfxCampAt('tongueLash',e.x,e.z)}
   return true;
 }
 // (1.29) Recolhendo: a língua volta pra boca antes da próxima (antes ela sumia de uma vez).
 if(T.phase==='back'){T.t-=dt;if(T.t<=0){T.shots--;if(T.shots>0){T.phase='aim';T.t=.38}else e.tongue=null}return true}
 // Esticando: confere se a língua passou por ti (distância até o segmento cabeça → alvo).
 T.t-=dt;const u=clamp(1-T.t/.2,0,1);
 const ex=mix(h[0],T.tx,u),ez=mix(h[2],T.tz,u);
 if(!T.hit){
   const ax=h[0],az=h[2],bx=ex-ax,bz=ez-az,L2=bx*bx+bz*bz||1,k=clamp(((cam.x-ax)*bx+(cam.z-az)*bz)/L2,0,1);
   const dist=Math.hypot(cam.x-(ax+bx*k),cam.z-(az+bz*k));
   if(dist<.85&&jumpHeight<2){
     T.hit=true;wound('',22);
     // Puxa menos e dá uma janela pra fugir: sem dano por 1,5 s e sem bote logo em seguida.
     const a=Math.atan2(e.x-cam.x,e.z-cam.z);bossKnock={x:Math.sin(a)*.7,z:Math.cos(a)*.7,t:.3};
     inv=Math.max(inv,1.5);e.tongueCd=Math.max(e.tongueCd,4);e.cdStrike=Math.max(e.cdStrike||0,2);e.cdSlam=Math.max(e.cdSlam||0,2.5);
     sound(140,.3,'sawtooth');sfxCampAt('tongueHit',cam.x,cam.z);
   }
 }
 if(T.t<=0){T.phase='back';T.t=.16}
 return true;
}
function campGuardianThink(e,dt){
 if(e.sleeping){
   e.breathT-=dt;if(e.breathT<=0){e.breathT=3.2;sound(48,1.4,'sine');sound(70,.9,'triangle')}
   e.phase+=dt*.6;e.sink=.18+.03*Math.sin(clock*2);
   const d=Math.hypot(cam.x-e.x,cam.z-e.z);
   if((d<3.2&&!crouching())||campNoiseEvents.some(ev=>clock-ev.t<.2&&Math.hypot(ev.x-e.x,ev.z-e.z)<Math.min(ev.radius,14)))campGuardianWake(e);
   return;
 }
 if(campGuardianTongue(e,dt)){e.phase+=dt*3;return}
 e.shockT-=dt;
 if(e.shockT<=0&&e.act==='move'){
   e.shockT=campShieldUp()?8.5:10.5;
   bossWaves.push({x:e.x,z:e.z,t:0,life:.9,r:7,hit:false}); // (1.27) raio era 10
   sound(70,.55,'sawtooth');addPunch(.03,.02,0);
   if(!camp.said.has('shock')){camp.said.add('shock')}
 }
 const was=e.act;
 campOrigBossThink(e,dt);
 // Som próprio do bote (pedra e osso, grave), bem diferente do chiado molhado da língua.
 if(e.act!==was&&(e.act==='windStrike'||e.act==='windSlam'))sfxCampAt(e.act==='windSlam'?'guardSlam':'guardBite',e.x,e.z);
}
function campGuardianDown(e){
 camp.guardianDone=true;camp.totems=[];
 campSetGate(true);resetDungeonPaths();
 // Ele cai pesado contra a parede sudeste: ela racha e desmorona, e atrás aparece a passagem antiga.
 camp.plugBreak=clock+.9;
 setTimeout(()=>{if(!camp.on)return;sound(55,1.8,'sawtooth');sound(80,1.2,'square');campNoise(1.8,.07,0,260,.7);addPunch(.08,.06,.04);
   for(let k=0;k<10;k++)fx.push({x:cryptPlugAt[0]+Math.sin(k)*1.2,y:.4+k*.25,z:cryptPlugAt[1]+Math.cos(k*1.7)*.8,t:.7,life:.7,r:1.4,color:'8a8478'})},900);
 campPlay([
   {from:campLook(5.8,2.1,-171.8,cryptPlugAt[0],1.4,cryptPlugAt[1]),to:campLook(6.4,1.9,-175.6,cryptPlugAt[0],1.5,cryptPlugAt[1]),dur:3.2,line:'',shake:.03},
   {from:campLook(7.1,1.7,-181.8,10.4,1.5,-184.6),to:campLook(9.6,1.6,-183.9,14.6,1.5,-185.8),dur:2.6,line:'O ar que vem de lá tem cheiro de vela e de sangue.'}
 ]);
 campDropHeart(e.x,e.z);
 const reward=2500*pointScale();points+=reward;hp=maxHP;grenades=grenadeLimit();
 tell('O GUARDIÃO CAIU · +'+reward+' PTS',3.2);
 hud();campObjective();
}
function campCryptUpdate(dt){
 if(!camp.inCrypt)return;
 campHoodedTick();campBarrelsTick();campHeartTick();
 // Cruzar a grade aberta pela primeira vez acorda o guardião.
 if(!camp.guardianAwake&&cryptGate&&cryptGate.open&&cam.z<cryptGateZ-1.6)campWakeGuardian();
 if(mobs.some(m=>m.campKind==='guardian')){
   const allDown=!camp.totems.some(t=>t.lit);
   for(const t of camp.totems){
     if(t.lit)continue;
     if((t.relight-=dt)<=0){
       if(allDown){for(const x of camp.totems)x.lit=true;sound(300,.4,'triangle');break}
       t.lit=true;sound(300,.3,'triangle');
     }
   }
 }
 if(camp.partDrop&&Math.hypot(cam.x-camp.partDrop.x,cam.z-camp.partDrop.z)<1.6){
   camp.partDrop=null;camp.partOwned=true;
   tell('ESTABILIZADOR',2.4);sound(990,.2,'triangle');sound(1480,.25,'triangle');
   campHud();
 }
}
function campDrawTongue(e){
 const T=e.tongue;if(!T||T.tx===undefined)return;
 const h=bossParts(e).h;
 if(T.phase==='aim'){
   // Aviso: linha fina tremendo até onde ela vai acertar.
   const blink=Math.sin(clock*30)>0;
   for(let k=0;k<10;k++){if(k%2)continue;const u0=k/10,u1=(k+1)/10,x0=mix(h[0],T.tx,u0),z0=mix(h[2],T.tz,u0),x1=mix(h[0],T.tx,u1),z1=mix(h[2],T.tz,u1);
     face([[x0,.06,z0-.05],[x1,.06,z1-.05],[x1,.06,z1+.05],[x0,.06,z0+.05]],blink?'ff5a8a':'8a2040',1)}
   // a língua já sai um pouco da boca e chicoteia, provando o ar
   const d=Math.hypot(T.tx-h[0],T.tz-h[2])||1,r=.9+.25*Math.sin(clock*22);
   campTongueRibbon(h,h[0]+(T.tx-h[0])/d*r,h[2]+(T.tz-h[2])/d*r,.15,1.6);
   return;
 }
 const u=T.phase==='back'?clamp(T.t/.16,0,1):clamp(1-T.t/.2,0,1);
 campTongueRibbon(h,mix(h[0],T.tx,u),mix(h[2],T.tz,u),u,T.phase==='back'?.6:1);
}
// (1.29) Língua de verdade: uma fita grossa e carnuda que afina até a ponta, com o sulco escuro no meio, um
// brilho molhado, uma onda de chicote que some quando estica e a ponta bifurcada. Antes era um colar de bolinhas.
function campTongueRibbon(h,ex,ez,ext,whip){
 const dx=ex-h[0],dz=ez-h[2],L=Math.hypot(dx,dz)||.01,fx=dx/L,fz=dz/L,sx=-fz,sz=fx,N=16;
 const pt=v=>{const wave=Math.sin(v*Math.PI*3-clock*28)*(1-ext*.7)*whip*.28*Math.sin(v*Math.PI),sag=Math.sin(v*Math.PI)*.25*(1-ext*.5);
   return [h[0]+dx*v+sx*wave,mix(h[1]-.05,.85,v)-sag,h[2]+dz*v+sz*wave]};
 const wid=v=>mix(.2,.09,v),thick=v=>mix(.09,.045,v);
 for(let k=0;k<N;k++){
   const v0=k/N,v1=(k+1)/N,a=pt(v0),b=pt(v1),w0=wid(v0),w1=wid(v1),t0=thick(v0),t1=thick(v1);
   const L0=[a[0]+sx*w0,a[1],a[2]+sz*w0],R0=[a[0]-sx*w0,a[1],a[2]-sz*w0],L1=[b[0]+sx*w1,b[1],b[2]+sz*w1],R1=[b[0]-sx*w1,b[1],b[2]-sz*w1];
   const dn=(p,t)=>[p[0],p[1]-t,p[2]];
   face([L0,L1,R1,R0],k%2?'c8406c':'d04a74',1);                                   // em cima
   face([dn(L0,t0),dn(L1,t1),dn(R1,t1),dn(R0,t0)],'8a2448',.8);                     // embaixo
   face([L0,L1,dn(L1,t1),dn(L0,t0)],'a8325a',.9);face([R0,R1,dn(R1,t1),dn(R0,t0)],'a8325a',.9);
   const g0=w0*.18,g1=w1*.18,up=.004;                                               // sulco do meio
   face([[a[0]+sx*g0,a[1]+up,a[2]+sz*g0],[b[0]+sx*g1,b[1]+up,b[2]+sz*g1],[b[0]-sx*g1,b[1]+up,b[2]-sz*g1],[a[0]-sx*g0,a[1]+up,a[2]-sz*g0]],'7a1c3e',1);
   if(k%3===1){const o=w0*.55;face([[a[0]+sx*o,a[1]+up*2,a[2]+sz*o],[b[0]+sx*o,b[1]+up*2,b[2]+sz*o],[b[0]+sx*(o-.03),b[1]+up*2,b[2]+sz*(o-.03)],[a[0]+sx*(o-.03),a[1]+up*2,a[2]+sz*(o-.03)]],'f4a0bc',1.15)} // brilho
 }
 // ponta bifurcada: duas pontas abrindo pros lados
 const e=pt(1);
 for(const sd of [-1,1]){const ang=Math.atan2(fx,fz)+sd*.42,tx=e[0]+Math.sin(ang)*.5,tz=e[2]+Math.cos(ang)*.5,ww=.05;
   const px=-Math.cos(ang),pz=Math.sin(ang);
   face([[e[0]+px*ww*sd*0+sx*sd*.02,e[1],e[2]+sz*sd*.02],[e[0]+sx*sd*.09,e[1],e[2]+sz*sd*.09],[tx,e[1]-.03,tz]],'d04a74',1);
   face([[e[0]+sx*sd*.02,e[1]-.04,e[2]+sz*sd*.02],[e[0]+sx*sd*.09,e[1]-.04,e[2]+sz*sd*.09],[tx,e[1]-.05,tz]],'8a2448',.8)}
}
function campDrawCrypt(){
 const g=mobs.find(m=>m.campKind==='guardian');if(g)campDrawTongue(g);
 // Grade da Sala dos Totens (sobe e desce).
 if(cryptGate&&cryptGate.open&&camp.gateAt!==undefined&&clock-camp.gateAt<3)camp.gateLift=easeMotion(clamp((clock-camp.gateAt)/2.4,0,1)); // sobe devagar
 else camp.gateLift=mix(camp.gateLift||0,cryptGate&&cryptGate.open?1:0,.08);
 // A laje da passagem secreta desliza pro lado quando o guardião cai.
 campDrawPlug();
 const lift=camp.gateLift*3.3;
 for(let k=0;k<=12;k++)box(-2.52+k*.42,lift,cryptGateZ,.08,3.4,.08,'5a5660');
 box(0,lift+1.1,cryptGateZ,5.2,.1,.12,'4a4650');box(0,lift+3.1,cryptGateZ,5.2,.1,.12,'4a4650');
 // Alavancas, portas das celas, barris, garrafas, nicho e o coração (crypt-extras.js).
 for(const l of cryptLevers)campDrawLever(l);
 campDrawCellDoors();campDrawBarrels();campDrawBottles();campDrawNiche();campDrawHeartDrop();
 const guard=mobs.find(m=>m.campKind==='guardian');
 for(const t of camp.totems){
   box(t.x,0,t.z,.9,1.6,.9,'3a3542');
   blob(t.x,2.1+.08*Math.sin(clock*3+t.x),t.z,.32,.5,.32,t.lit?(t.cracks?(Math.sin(clock*20)>0?'d8c0ff':'6a4aaa'):(Math.sin(clock*8+t.z)>0?'b89aff':'8a6aff')):'2a2632',6,3);
   if(t.lit&&t.cracks)for(let k=0;k<3;k++)box(t.x+Math.sin(k*2)*.2,1.7+k*.25,t.z-.46,.04,.25,.02,'1a1420');
   if(t.lit&&guard){const g=bossParts(guard).h;for(let k=0;k<5;k++){const u=k/5,v=(k+1)/5,a=[mix(t.x,g[0],u),mix(2.1,g[1],u),mix(t.z,g[2],u)],b=[mix(t.x,g[0],v),mix(2.1,g[1],v),mix(t.z,g[2],v)];face([a,[a[0],a[1]+.08,a[2]],[b[0],b[1]+.08,b[2]],b],'a080ff',.55)}}
 }
 if(guard&&campShieldUp()){
   const R=3.2;for(let k=0;k<24;k++){const a=k*TAU/24+clock,b=(k+1)*TAU/24+clock;face([[guard.x+Math.cos(a)*R,.1,guard.z+Math.sin(a)*R],[guard.x+Math.cos(b)*R,.1,guard.z+Math.sin(b)*R],[guard.x+Math.cos(b)*R,.5,guard.z+Math.sin(b)*R],[guard.x+Math.cos(a)*R,.5,guard.z+Math.sin(a)*R]],'9a7aff',.6+.3*Math.sin(clock*6))}
 }
 if(camp.partDrop){
   const {x,z}=camp.partDrop,y=1.1+.15*Math.sin(clock*3);
   box(x,y,z,.7,.16,.22,'9aa0aa');box(x+.2,y+.16,z,.2,.12,.18,'c8a050');
   for(let k=0;k<6;k++)face([[x-.05,.2+k*.6,z],[x+.05,.2+k*.6,z],[x+.05,.7+k*.6,z],[x-.05,.7+k*.6,z]],'ffe08a',.8-k*.12);
 }
 if(camp.partOwned&&camp.partWeapon<0)blob(cryptBench[0],1.2,cryptBench[1],.18,.18,.18,Math.sin(clock*5)>0?'ffe08a':'b09a60',6,3);
 // Velas da capela.
 for(let k=0;k<5;k++)blob(20.1,1.48+.02*Math.sin(clock*9+k),-156.8+k*.6,.04,.07,.04,Math.sin(clock*13+k)>0?'ffd080':'ffb050',4,2);
 for(let k=0;k<7;k++)blob(18.7+k*.3,1.05+.02*Math.sin(clock*8+k),-180.4,.035,.06,.035,Math.sin(clock*11+k)>0?'ffd080':'ffb050',4,2);
 // Chama das tochas e brasa dos braseiros.
 for(const [x,z] of cryptTorches)blob(x,2.82+.03*Math.sin(clock*12+x),z,.11,.2+.03*Math.sin(clock*17+z),.11,Math.sin(clock*15+x*3)>0?'ffb050':'ff8a30',6,3);
 for(const [x,z] of cryptBraziers)for(let k=0;k<3;k++)blob(x+Math.sin(k*2.1)*.15,1.38+.12*Math.abs(Math.sin(clock*7+k)),z+Math.cos(k*2.1)*.15,.1,.18,.1,k%2?'ffb050':'ff7a20',5,3);
}
function campCryptLights(add){
 // Só as tochas mais perto entram (cada luz dinâmica custa em todos os pixels).
 const near=cryptTorches.map(([x,z])=>({x,z,d:Math.hypot(x-cam.x,z-cam.z)})).sort((a,b)=>a.d-b.d).slice(0,4);
 for(const t of near)add(t.x,2.8,t.z,'ffa860',6,.8+.14*Math.sin(clock*9+t.x)+.06*Math.sin(clock*23+t.z));
 const brz=cryptBraziers.map(([x,z])=>({x,z,d:Math.hypot(x-cam.x,z-cam.z)})).sort((a,b)=>a.d-b.d).slice(0,3);
 for(const t of brz)if(t.d<16)add(t.x,1.6,t.z,'ff7a30',7,.85+.15*Math.sin(clock*7+t.x));
 if(Math.hypot(cam.x-19.5,cam.z+182)<9)add(19.2,1.3,-180.6,'ffc070',4,.7);
 // Uma rachadura no domo da Sala dos Totens deixa passar uma luz fria (lua lá de cima).
 if(Math.hypot(cam.x,cam.z+174.6)<13)add(0,6.5,-174.6,'9ab4ff',10,.42);
 for(const t of camp.totems)if(t.lit)add(t.x,2,t.z,'9a7aff',4,.7);
 if(camp.partDrop)add(camp.partDrop.x,1.2,camp.partDrop.z,'ffe08a',3,.8);
 campTapeLights(add);
 if(Math.hypot(cam.x-19,cam.z+155.5)<12)add(19.8,1.6,-155.5,'ffc070',4,.7);
}
function installCryptHooks(wrapG){
 wrapG('knife',orig=>function(){const before=knifeTime;const r=orig.apply(this,arguments);if(camp.on&&knifeTime>before)campKnifeTotems();return r});
 wrapG('fire',orig=>function(){const c0=cool;const r=orig.apply(this,arguments);if(camp.on&&camp.inCrypt&&cool>c0)campShootTotems();return r});
 // Lá embaixo (e na estrada do tutorial) nada da vila aparece: nem a caixa, nem a coluna de luz dela, nem os bairros.
 for(const name of ['drawMysteryBox','drawBeaconOverlay','drawDistricts'])wrapG(name,orig=>function(){if(campaignInCrypt())return;return orig.apply(this,arguments)});
 wrapG('blocked',orig=>function(x,z,r){return z<cryptLimit?campCryptBlocked(x,z,r):orig.apply(this,arguments)});
 // Tiros e linhas de visão param nas paredes curvas da masmorra (elas não são caixas de colisão).
 wrapG('rayBlock',orig=>function(o,d){const hit=orig.apply(this,arguments);return camp.on&&camp.inCrypt&&!camp.space&&!camp.tutorial&&o[2]<cryptLimit&&o[2]>tutLimit?Math.min(hit,cryptRayWall(o,d)):hit});
 // Na masmorra não tem grade de navegação da vila: o guardião segue o campo de caminho da masmorra.
 wrapG('slither',orig=>function(e,tx,tz,speed,dt){
   // (1.29) Fora da masmorra (Encapuzadas que a onda puxa pra vila, ou que te seguem pra fora) a grade da
   // masmorra não existe: sem isso elas iam em linha reta e empacavam na primeira parede da vila.
   if(!e.crypt||e.z>cryptLimit)return orig.apply(this,arguments);
   const step=dungeonStep(e)||{x:tx,z:tz};
   dungeonWalk(e,step.x,step.z,speed,dt,.9);
 });
}
// O pedaço de parede que tapa a passagem antiga: inteiro até o guardião cair; aí cada bloco cai pra frente,
// quica no chão e some, e ficam pedras soltas na boca do túnel.
function campDrawPlug(){
 const t=camp.guardianDone&&camp.plugBreak?clock-camp.plugBreak:-1;
 if(t<0){for(const q of cryptPlug)face(q.v,q.col,q.k);return}
 if(t<2.2)cryptPlug.forEach((q,i)=>{
   const r=cryptHash(i,3,7),delay=r*.35,u=Math.max(0,t-delay);
   if(u>1.8)return;
   const vx=(cryptPlugAt[0]>0?-1:1)*(1.2+r*2.2),vz=1.6+r*1.8,vy=1+r*2,drop=Math.max(-((q.v[0][1]+q.v[2][1])/2)+.1,vy*u-4.9*u*u);
   face(q.v.map(([x,y,z])=>[x+vx*u*.7,y+drop,z+vz*u*.7]),q.col,q.k*(1-u*.25));
 });
 if(!cryptRubble.length)for(let k=0;k<14;k++){const a=k*2.4,r=.4+cryptHash(k,5,5)*1.6;cryptRubble.push([cryptPlugAt[0]-Math.sin(.87)*r*.8+Math.cos(a)*.6,cryptPlugAt[1]+Math.cos(.87)*r*.5+Math.sin(a)*.6,.16+cryptHash(k,1,9)*.26])}
 for(const [x,z,s] of cryptRubble)blob(x,s*.55,z,s,s*.7,s*.9,cryptPick(cryptPal.brick,Math.round(x*7),Math.round(z*7),1),6,3);
}
