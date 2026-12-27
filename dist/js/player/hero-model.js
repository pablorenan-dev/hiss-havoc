'use strict';
// ---- (1.35) Boneco do jogador: formas do Blender + poses ----
// O boneco (o mesmo do Co-op, da prévia da sala e dos retratos do fim de partida) é desenhado em
// coopDrawAvatar (net/coop-avatar.js). Os pedaços do corpo usam as formas de HERO_SHAPES (hero-shapes.js,
// geradas pelo tools/blender/hero_shapes.py): heroPart() estica uma forma pra caixa do pedaço.
//
// Camadas, pensando nos perfis e cosméticos que vêm depois:
//   1. corpo  -> as formas daqui (pele, calça, botas), com as cores do visual
//   2. roupa  -> camisa e mangas (coopDrawShirt / coopDrawSleeve), escolhidas pelo id do visual
//   3. chapéu -> coopDrawHat, preso na cabeça
//   4. mãos   -> o que cada mão segura (HERO_HOLDS: arma, faca, garrafa, granada, dinheiro...)
//   5. pose   -> p.pose (HERO_POSES) sobrescreve os ângulos que o jogo calcularia; sem pose é o de sempre
//   6. cena   -> os objetos em volta do retrato (HERO_PROPS)
// Um cosmético novo é só mais um id na lista do visual (coop-look.js) e o desenho dele na camada certa;
// as poses e os retratos pegam ele sozinhos, porque tudo passa pelo mesmo coopDrawAvatar.
function heroPart(tr,shape,lx,ly,lz,w,h,d,cols,glow=1,mirror=false){
 const S=HERO_SHAPES[shape];if(!S){coopPart(tr,lx,ly,lz,w,h,d,cols[0],glow);return}
 const v=S.v,mx=mirror?-w:w,P=i=>tr(lx+v[i*3]*mx,ly+v[i*3+1]*h,lz+v[i*3+2]*d);
 for(const f of S.f){const pts=[];for(let k=2;k<f.length;k++)pts.push(P(f[k]));face(pts,cols[f[0]]||cols[0],f[1]*glow)}
}
// Lê um ângulo da pose (se existir) ou fica com o calculado.
function heroPose(p,path,fallback){
 let o=p.pose;if(!o)return fallback;
 for(const k of path.split('.')){o=o?.[k];if(o===undefined)return fallback}
 return typeof o==='number'?o:fallback;
}

// ---- Camada 4: o que a mão segura (desenhado no quadro do braço; a mão fica em (0,-.04,z)) ----
const HERO_HOLDS={
 gun(tr,z,p,right,id){const g=coopGunGeom(id??p.weapon??0,!!p.packed);if(g&&g.ok)coopDrawGun((x,y,zz)=>tr(x,y-.02,zz+z-.05),g)},
 knife(tr,z){coopPart(tr,0,-.04,z+.07,.05,.06,.08,'2a2530');coopPart(tr,0,-.04,z+.11,.09,.03,.02,'8a8f96');coopPart(tr,0,-.04,z+.26,.02,.05,.28,'d8dde3',1.1);coopPart(tr,0,-.02,z+.37,.015,.025,.08,'eef2f6',1.15)},
 knifeUp(tr,z){const t=(x,y,zz)=>tr(x,zz-z+.02,z+.02-y+.08);HERO_HOLDS.knife(t,0)},
 bottle(tr,z,p){const b=brews?.[p.pose?.brew??0]||{color:'c8323a',label:'f0e0c0',deep:'7a1a20',cap:'d9b25a'};coopPart(tr,0,.05,z+.02,.09,.2,.09,b.color);coopPart(tr,0,.06,z+.02,.095,.08,.095,b.label);coopPart(tr,0,.18,z+.02,.05,.07,.05,b.deep);coopPart(tr,0,.23,z+.02,.06,.03,.06,b.cap)},
 grenade(tr,z){const c=tr(0,.02,z+.06);blob(c[0],c[1],c[2],.07,.08,.07,'3f5a2a',8,4);coopPart(tr,0,.11,z+.06,.03,.04,.03,'8a8f96');coopPart(tr,.035,.1,z+.06,.05,.015,.015,'b9b4c2')},
 money(tr,z){for(let i=0;i<4;i++)coopPart(tr,(i-1.5)*.03,-.02+i*.012,z+.04,.16,.006,.08,i%2?'3e8a4a':'5aa860',1.05)},
 camera(tr,z){coopPart(tr,0,.02,z+.04,.2,.12,.08,'1b1a20');coopPart(tr,0,.02,z+.1,.07,.07,.06,'3a3842');coopPart(tr,.06,.09,z+.04,.04,.02,.03,'d8dde3',1.2)},
 watch(tr,z){const c=tr(0,.03,z+.05);blob(c[0],c[1],c[2],.07,.07,.025,'d9b25a',8,3);const d=tr(0,.03,z+.08);blob(d[0],d[1],d[2],.055,.055,.01,'f2f0ea',8,2)}
};
function heroDrawHold(tr,kind,z,p,right){
 if(!kind)return;const [name,arg]=String(kind).split(':');
 const fn=HERO_HOLDS[name];if(fn)fn(tr,z,p,right,arg!==undefined?+arg:undefined);
}

// ---- Camada 5: poses dos retratos ----
// Ângulos em radianos. leg/knee: perna pra frente é +, joelho dobra com -. arm: 0 é pra frente, + sobe, - desce.
// turn: braço gira pra dentro (direita -, esquerda +). bend: tronco pra frente +. head: cabeça pra cima +.
// hold: o que cada mão segura (ver HERO_HOLDS; "gun:4" = arma 4). props: a cena em volta (HERO_PROPS).
const HERO_POSES={
 boomstick:{free:1,legl:-.38,legr:.42,kneel:-.12,kneer:-.5,bend:-.1,head:.16,headTurn:.22,arml:-.55,turnl:-.85,armr:1.6,turnr:-.12,holdl:'gun:2',holdr:'knifeUp',props:['shells','snakesNear']},
 spender:{free:1,legl:-.18,legr:.22,kneer:-.2,bend:-.1,head:.35,arml:1.9,turnl:.5,armr:1.75,turnr:-.5,holdl:'money',holdr:'money',props:['moneyRain','moneyPile']},
 gambler:{free:1,legl:-.18,legr:.22,kneer:-.2,bend:-.1,head:.35,arml:1.9,turnl:.5,armr:1.75,turnr:-.5,holdl:'money',holdr:'money',props:['moneyRain','moneyPile','box']},
 miser:{free:1,hip:.64,legl:1.25,legr:1.25,kneel:-1.9,kneer:-1.9,bend:.35,head:-.1,arml:-.55,turnl:1.05,armr:-.55,turnr:-1.05,props:['bag','coins']},
 butcher:{free:1,legl:-.12,kneel:-.35,legr:1.45,kneer:-.05,bend:-.22,head:.05,arml:-.55,turnl:.25,armr:.45,turnr:-.25,holdr:'knife',props:['snakeFly']},
 sniper:{free:1,hip:.66,legl:1.3,kneel:-1.45,legr:-.35,kneer:-1.75,bend:.12,head:-.02,arml:.02,turnl:.75,armr:.02,turnr:-.2,holdr:'gun:4',props:['shells']},
 runner:{free:1,legl:-.85,kneel:-1.25,legr:.95,kneer:-.35,bend:.28,head:.15,arml:.55,turnl:.2,armr:-1.25,turnr:-.1,holdr:'gun:0',props:['dust']},
 boom:{free:1,legl:.45,kneel:-.25,legr:-.4,kneer:-.2,bend:-.18,head:.2,arml:.55,turnl:.3,armr:2.55,turnr:-.2,holdr:'grenade',props:['blast']},
 drinker:{free:1,legl:-.1,legr:.12,bend:-.12,head:.55,arml:-1.2,turnl:.3,armr:.95,turnr:-.95,holdr:'bottle',brew:0,props:['bottles']},
 tank:{free:1,legl:-.22,legr:.22,bend:-.02,head:.08,arml:-.15,turnl:1.25,armr:-.05,turnr:-1.25,props:['bandage','snakesDown']},
 exterm:{free:1,jump:.32,legl:-.25,legr:.3,kneer:-.3,bend:-.1,head:.25,arml:1.35,turnl:.1,armr:.85,turnr:-.15,holdr:'gun:1',props:['snakePile']},
 camper:{free:1,hip:.56,legl:1.5,legr:1.5,kneel:-1.8,kneer:-1.8,bend:.15,head:.02,arml:.1,turnl:.75,armr:.05,turnr:-.25,holdr:'gun:8',props:['crate','mug']},
 tourist:{free:1,legl:-.15,legr:.18,bend:.05,head:.05,arml:.35,turnl:.85,armr:.35,turnr:-.85,holdr:'camera',props:['snakeBehind']},
 speed:{free:1,legl:-.85,kneel:-1.25,legr:.95,kneer:-.35,bend:.28,head:.15,arml:.75,turnl:.3,armr:-1.2,turnr:-.1,holdl:'watch',holdr:'gun:0',props:['dust']}
};
