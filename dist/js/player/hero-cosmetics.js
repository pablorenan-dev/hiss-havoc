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
   sleeve(tr,c,extra){heroTeeSleeve(tr,c,extra,'17151b');heroMesh(tr,'wristband',['0d0b10','b9b4c2'],{y:-.02,z:.4+extra})}}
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
