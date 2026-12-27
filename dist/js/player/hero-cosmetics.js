'use strict';
// ---- (1.36) Catálogo de cosméticos do boneco ----
// Cada cosmético é uma peça separada, feita no Blender (HERO_COS_SHAPES, tools/blender/hero_cosmetics.py),
// com um id e o desenho dele. O boneco (coopDrawAvatar) só pergunta ao catálogo: "qual chapéu, qual camisa?".
// Pros perfis que vêm depois: um item ganho na campanha vira mais uma entrada aqui (e o nome dele na lista da
// sala, em coop-look.js); as poses, a prévia da sala e o Co-op pegam ele sozinhos.
// Partes de cada camisa: torso (tronco e o que vai nele) e sleeve (manga, com o "extra" do braço esticado).
const HERO_HAIR='3a2a22',HERO_WHITE='f2f0ea';
// Desenha uma peça já nas medidas do jogo. o: {x,y,z} desloca, s escala (número ou [sx,sy,sz]).
function heroMesh(tr,shape,cols,o={}){
 const S=HERO_COS_SHAPES[shape];if(!S)return;
 const v=S.v,s=o.s??1,[sx,sy,sz]=Array.isArray(s)?s:[s,s,s],ox=o.x||0,oy=o.y||0,oz=o.z||0,g=o.glow||1;
 for(const f of S.f){const pts=[];for(let k=2;k<f.length;k++){const i=f[k]*3;pts.push(tr(ox+v[i]*sx,oy+v[i+1]*sy,oz+v[i+2]*sz))}face(pts,cols[f[0]]||cols[0],f[1]*g)}
}
const HERO_COSMETICS={
 hat:{
  cap:{name:'Boné',draw(head,L,col){const hc=L.hatColor||col;heroMesh(head,'hairBack',[HERO_HAIR]);heroMesh(head,'cap',[hc,coopShade(hc,.55),coopShade(hc,.8)])}},
  beanie:{name:'Touca',draw(head,L,col){const hc=L.hatColor||col;heroMesh(head,'hairBack',[HERO_HAIR]);heroMesh(head,'beanie',[hc,coopShade(hc,.72),coopShade(hc,1.25)])}},
  wizard:{name:'Mago',draw(head,L,col){heroWizard(head,L.hatColor||'3b3a9e','d9a521','fff0a0')}},
  wizardRed:{name:'Mago vermelho',draw(head){heroWizard(head,'b81d24',HERO_WHITE,'ffd84a')}},
  // (1.36) cartola, chapéu de cowboy e coroa
  tophat:{name:'Cartola',draw(head,L){const hc=L.hatColor||'1b1820';heroMesh(head,'hairBack',[HERO_HAIR]);heroMesh(head,'tophat',[coopShade(hc,.8),hc,hc==='b81d24'?'1b1820':'b81d24'])}},
  cowboy:{name:'Cowboy',draw(head,L){const hc=L.hatColor||'8a5a2e';heroMesh(head,'hairBack',[HERO_HAIR]);heroMesh(head,'cowboy',[coopShade(hc,.85),hc,coopShade(hc,.45)])}},
  crown:{name:'Coroa',draw(head){heroMesh(head,'hairFull',[HERO_HAIR]);heroMesh(head,'crown',['d9a521','c4161c'])}},
  none:{name:'Nenhum',draw(head){heroMesh(head,'hairFull',[HERO_HAIR])}}
 },
 shirt:{
  jacket:{name:'Jaqueta',
   torso(b,c){heroPart(b,'torso',0,.36,0,.52,.72,.29,[c.jacket]);coopPart(b,0,.36,.15,.04,.66,.01,c.dark);coopPart(b,-.15,.44,.15,.12,.1,.02,c.light);
     heroMesh(b,'jacketCollar',[c.light]);heroMesh(b,'shoulders',[c.light]);heroMesh(b,'straps',[c.strap]);heroMesh(b,'backpack',[c.dark,coopShade(c.col,.3)]);heroBelt(b,c)},
   sleeve(tr,c,extra){heroPart(tr,'limbZ',0,-.02,.12,.14,.14,.26,[c.jacket]);heroPart(tr,'limbZ',0,-.02,.3+extra*.5,.115,.115,.16+extra,[c.jacket]);heroMesh(tr,'cuff',[c.cuff||'2a2530'],{y:-.02,z:.42+extra,s:[1.05,1.05,1.3]})}},
  tee:{name:'Camiseta',
   torso(b,c){const base=coopShade(c.shirt,.85);heroPart(b,'torso',0,.38,0,.5,.68,.28,[base]);heroMesh(b,'collar',[coopShade(c.shirt,.6)]);heroBelt(b,c)},
   sleeve(tr,c,extra){heroTeeSleeve(tr,c,extra,coopShade(c.shirt,.85))}},
  inter:{name:'Colorada (Inter)',
   torso(b,c){heroPart(b,'torso',0,.38,0,.5,.68,.28,['cf1420']);heroMesh(b,'collar',[HERO_WHITE]);
     // gola em V branca, frisos dos lados e o 10 nas costas (sem escudo nem marca)
     for(const side of [-1,1]){coopPart(b,side*.055,.665,.142,.11,.03,.01,HERO_WHITE);coopPart(b,side*.251,.4,0,.01,.6,.1,HERO_WHITE)}
     coopPart(b,0,.18,.142,.5,.025,.01,'a80f19');coopDigit(b,1,-.06,.42,-.143,HERO_WHITE,1);coopDigit(b,0,.06,.42,-.143,HERO_WHITE,1);
     coopPart(b,.14,.56,.142,.07,.07,.01,HERO_WHITE);coopPart(b,.14,.56,.148,.045,.045,.006,'cf1420');heroBelt(b,c)},
   sleeve(tr,c,extra){heroTeeSleeve(tr,c,extra,'cf1420');heroMesh(tr,'cuff',[HERO_WHITE],{y:-.02,z:.215,s:[1.25,1.25,.5]})}},
  suit:{name:'Terno',
   torso(b,c){const col=c.L.shirtColor||'26232c';heroPart(b,'torso',0,.37,0,.51,.7,.285,[col]);heroMesh(b,'suit',[coopShade(col,.72),HERO_WHITE,'8a1020']);
     for(const y of [.36,.26])coopPart(b,.03,y,.148,.025,.025,.008,'c9b080');heroMesh(b,'belt',['17151b','c9a35a',col])},
   sleeve(tr,c,extra){const col=c.L.shirtColor||'26232c';heroPart(tr,'limbZ',0,-.02,.12,.14,.14,.26,[col]);heroPart(tr,'limbZ',0,-.02,.3+extra*.5,.115,.115,.16+extra,[col]);heroMesh(tr,'cuff',[HERO_WHITE],{y:-.02,z:.42+extra,s:[1,1,.8]})}},
  metal:{name:'Banda de metal',
   torso(b,c){const F=.142,red='c4161c',bone='e6e1d3';heroPart(b,'torso',0,.38,0,.5,.68,.28,['17151b']);heroMesh(b,'collar',['2a262e']);
     // estampa inventada: letreiro pontudo, caveira com chifres, chamas; turnê nas costas
     [.05,.09,.035,.11,.04,.1,.035,.09,.05].forEach((h,i)=>coopPart(b,-.16+i*.04,.6,F,.034,h,.01,red,1.1));
     coopPart(b,0,.42,F,.19,.13,.01,bone,1.05);coopPart(b,0,.33,F,.13,.06,.01,bone,1.05);
     for(const side of [-1,1]){coopPart(b,side*.048,.425,F+.004,.05,.045,.008,'0d0b10');coopPart(b,side*.11,.5,F,.03,.06,.01,bone);coopPart(b,side*.125,.54,F,.02,.04,.01,bone)}
     coopPart(b,0,.38,F+.004,.025,.03,.008,'0d0b10');for(let i=-2;i<=2;i++)coopPart(b,i*.025,.325,F+.004,.008,.04,.008,'0d0b10');
     [.06,.1,.05,.12,.07,.11,.05].forEach((h,i)=>{coopPart(b,-.15+i*.05,.13+h/2,F,.04,h,.01,'ff7a1a',1.1);coopPart(b,-.15+i*.05,.12+h/4,F+.003,.022,h/2,.008,'ffd34a',1.15)});
     coopPart(b,0,.62,-F,.3,.06,.01,red,1.05);[.26,.2,.24,.18,.22].forEach((w,i)=>coopPart(b,0,.5-i*.075,-F,w,.028,.01,'8d8796'));heroBelt(b,c)},
   sleeve(tr,c,extra){heroTeeSleeve(tr,c,extra,'17151b');heroMesh(tr,'wristband',['0d0b10','b9b4c2'],{y:-.02,z:.4+extra})}},
  // (1.36.2) Traço Feroz: homenagem aos mangás de ação dos anos 90, com arte toda inventada. Na frente, um lutador
  // em silhueta numa pose torta pra frente (punho esticado, perna dobrada), um estouro dourado atrás dele, linhas
  // de velocidade em leque e uma onomatopeia de traços angulosos no canto. Nas costas, o nome em blocos dourados
  // com sombra roxa. Fundo roxo escuro, dourado e branco nos detalhes.
  feroz:{name:'Traço Feroz',
   torso(b,c){const F=.142,base='2a1840',gold='d9a521',gold2='f2cf5a',lilac='7a4aa8',ink='0d0a14';
     heroPart(b,'torso',0,.38,0,.5,.68,.28,[base]);heroMesh(b,'collar',[gold]);
     // linhas de velocidade em leque, saindo do canto de baixo
     for(let i=0;i<7;i++){const a=-.35+i*.17,len=.16+(i%2)*.06;for(let k=0;k<4;k++){const t=(k+.5)/4;coopPart(b,-.19+Math.cos(a)*t*len*1.6,.2+Math.sin(a+.9)*t*len,F,.018,.012,.008,i%2?lilac:'4e2f72',1.05)}}
     // estouro dourado (estrela de pontas tortas) atrás do lutador
     // (o desenho todo é ampliado 1,3x em volta do peito, um pouco mais baixo, pra aparecer por baixo dos braços)
     const Q=(x,y,w,h,col,gl=1,dz=0)=>coopPart(b,.03+(x-.03)*1.3,.34+(y-.42)*1.3,F+dz,w*1.3,h*1.3,.008,col,gl);
     for(let i=0;i<8;i++){const a=i*Math.PI/4+.2,r=i%2?.085:.13;Q(.02+Math.cos(a)*r*.55,.42+Math.sin(a)*r*.55,.05,.05,i%2?gold:gold2,1.15)}
     Q(.02,.42,.15,.15,gold,1.12);
     // lutador inventado: tronco inclinado, cabeça pra frente, punho esticado pro canto, perna de apoio dobrada
     const P=(x,y,w,h)=>Q(x,y,w,h,ink,1,.004);
     P(-.005,.47,.06,.06);P(.02,.41,.07,.08);P(.04,.35,.06,.06);P(.075,.31,.05,.05);
     P(-.04,.45,.05,.025);P(-.085,.475,.05,.022);P(-.125,.49,.035,.035);
     P(.075,.44,.05,.022);P(.1,.4,.025,.05);
     P(.0,.29,.03,.07);P(-.035,.245,.06,.025);P(.1,.26,.03,.07);P(.12,.215,.05,.025);
     Q(-.003,.475,.012,.008,gold2,1.3,.009);
     // onomatopeia inventada: três traços angulosos com contorno, em cima à direita
     for(const [x,y,w,h] of [[.14,.6,.035,.075],[.18,.61,.03,.05],[.2,.56,.045,.02],[.175,.53,.02,.045]]){coopPart(b,x,y,F+.002,w+.014,h+.014,.008,ink);coopPart(b,x,y,F+.006,w,h,.008,'f4f0e6',1.2)}
     coopPart(b,-.14,.62,F+.004,.06,.012,.006,gold2,1.2);coopPart(b,-.1,.6,F+.004,.03,.012,.006,gold2,1.2);
     // costas: o nome em blocos dourados com sombra roxa, e duas faixas angulosas
     [.06,.045,.07,.05,.065,.04].forEach((w,i)=>{const x=-.15+i*.06;coopPart(b,x+.008,.5-.008,-F,w*.8,.07,.01,lilac);coopPart(b,x,.5,-F-.003,w*.8,.07,.01,gold,1.1)});
     coopPart(b,0,.38,-F,.34,.025,.01,gold2,1.05);coopPart(b,.03,.33,-F,.26,.018,.01,lilac);heroBelt(b,c)},
   sleeve(tr,c,extra){heroTeeSleeve(tr,c,extra,'2a1840');heroMesh(tr,'cuff',['d9a521'],{y:-.02,z:.215,s:[1.25,1.25,.5]})}}
 },
 // (1.36.2) Acessórios: um a mais por cima da roupa. Por enquanto: nada ou The Black Note.
 acc:{
  none:{name:'Nenhum',draw(){}},
  // The Black Note (o jogo do Lobo): caderno de couro marrom-escuro com cantoneiras de latão, preso no lado direito
  // do cinto por uma correia. Na capa, uma grade de casinhas em relevo (o campo minado) com uma marcada em vermelho,
  // runas inventadas em volta e um fio vermelho saindo das páginas, pela Átropos que corta o fio.
  blacknote:{name:'The Black Note',draw(b){
   const x=.29,y=-.06,z=.03,leather='3a2418',dark='241610',brass='b8913a',red='a8202a',page='d8cfb4';
   coopPart(b,x,y,z,.045,.22,.16,leather);
   coopPart(b,x-.004,y,z,.04,.21,.15,page,.9);
   coopPart(b,x+.024,y,z,.006,.22,.16,dark);
   for(const sy of [-1,1])for(const sz of [-1,1])coopPart(b,x+.026,y+sy*.095,z+sz*.065,.006,.03,.03,brass,1.2);
   for(let r=0;r<3;r++)for(let k=0;k<3;k++)coopPart(b,x+.028,y+.04-r*.035,z-.035+k*.035,.004,.026,.026,r===1&&k===2?red:'4a3022',r===1&&k===2?1.25:1);
   for(const [yy,zz,h,w] of [[.075,-.04,.012,.03],[.08,.01,.03,.008],[.075,.045,.012,.02],[-.075,-.03,.024,.008],[-.08,.02,.01,.035],[-.07,.055,.02,.008]])coopPart(b,x+.029,y+yy,z+zz,.003,h,w,brass,1.15);
   coopPart(b,x,y+.115,z+.04,.05,.04,.02,dark);coopPart(b,x,y+.15,z+.04,.03,.05,.012,dark);
   coopPart(b,x-.01,y-.13,z-.05,.004,.05,.004,red,1.2);coopPart(b,x-.01,y-.16,z-.045,.004,.02,.008,red,1.2);
  }}
 }
};
function heroBelt(b,c){heroMesh(b,'belt',['2b2730','c9a35a',c.strap])}
function heroTeeSleeve(tr,c,extra,col){heroPart(tr,'limbZ',0,-.02,.1,.14,.14,.22,[col]);heroPart(tr,'limbZ',0,-.02,.3+extra*.5,.1,.1,.2+extra,[c.skin])}
// Chapéu de mago: aba, cone que entorta pra trás, faixa e estrelinhas por cima do cone.
function heroWizard(head,cone,band,star){
 heroMesh(head,'wizard',[coopShade(cone,.82),cone,band]);
 for(const [t,a] of [[.18,.2],[.35,-.5],[.55,.9],[.7,-1.3],[.3,1.9],[.5,-2.2]]){
   const y=.36+.6*t,zc=-.01-.28*t*t,r=.17*(1-t)+.012,p=head(Math.sin(a)*r,y,zc+Math.cos(a)*r);blob(p[0],p[1],p[2],.022,.022,.022,star,5,2)}
}
