'use strict';
// Regras e números: ofertas da loja, power-ups, curva de dificuldade por onda, ids de armas e raças de cobra.
const offers=[
 {name:'Vitalidade',cost:2000,desc:'Aumenta a vida máxima de 100 para 160 e enche a barra.'},
 {name:'Speedreload',cost:1500,desc:'Reduz o tempo de recarga em 45%.'},
 {name:'Caixa surpresa',cost:950,desc:'Sorteia uma arma diferente da equipada. Ela sai da caixa e tu tens alguns segundos pra pegar com E.'},
 null,
 {name:'Double Bullets',cost:2000,desc:'Cada tiro dispara o dobro de projéteis com uma bala do carregador.'},
 {name:'Bull Potion',cost:2500,desc:'Libera o terceiro slot para uma arma da caixa.'},
 {name:'Revive',cost:1500,desc:'Ao cair, volta com 65% da vida e 3 segundos de proteção. Consome a bebida.'},
 {name:'Stamina+',cost:1200,desc:'Aumenta a stamina máxima de 100 para 155 e enche a barra.'},
 {name:'Anti-Creeper',cost:1500,desc:'Três cargas de spray. Elimina automaticamente Creepers que armarem uma explosão atrás de ti.'},
 {name:'Colete balístico',cost:2000,desc:'Reduz em 25% o dano das cobras pelo resto da partida.'},
 {name:'Granadas de pulso',cost:1500,desc:'Mais dano em área, desacelera as cobras e aumenta a capacidade para cinco.'}
];
let boxDraw=null,boostLanding=false,chestSite=null;
const specials=['Balas explodem no impacto','Ralentiza a cobra atingida','Atirando pra baixo no ar dá um salto propulsado; o dano sobe 2,5 vezes','Perfura uma segunda cobra','Perfura até cinco cobras e marca as sobreviventes','Explosão de plasma ampliada','Atravessa até três cobras e restaura 8 de vida em eliminações','Chumbo pesado desacelera os alvos','Estabiliza o recuo em 35%','Campo elétrico maior, com um pulso a mais','Chama azul com mais alcance e queimadura mais longa','Serras maiores que ricocheteiam três vezes'];
let reserve=36,packed=false,insta=0,drops=[],kills=0;
// Power-ups das cobras: timers globais e o último tipo sorteado.
let doublePoints=0,freezeTime=0,nukeFlash=0,lastDropKind='';
const slotLimit=()=>perks.has(5)?3:2;
const maxStamina=()=>perks.has(7)?155:100;
const antiCreeperId=8,vestId=9,grenadeId=10;
const grenadeLimit=()=>perks.has(grenadeId)?5:4;
const bloodMoonRound=12;
let bloodMoon=false;
// Difficulty curve. Health grows by a flat amount per wave and, after wave 8, by 8% compounding per wave.
const redId=5,redRage=.55,redWaveEvery=8;
let redWave=false,embers=[],roundDrops=0,dryKills=0;
const isRedWave=r=>r>=redWaveEvery&&r%redWaveEvery===0&&r!==bloodMoonRound;
// Até a Naja (onda 10) a curva é a mesma de antes. Depois dela tudo cresce bem mais devagar:
// vida composta 5% por onda (era 8%), velocidade sobe pouco e para em 1,78x (abaixo da corrida),
// e o dano recebido para de subir na onda 20.
const lateRound=10;
const healthScale=r=>(r<=lateRound?Math.pow(1.08,Math.max(0,r-8)):1.08**2*1.05**(r-lateRound))*(r>20?1.035**(r-20):1);
// 1.21.1: a Couraçada (roxa) tem +30% de vida em todas as ondas.
const purpleHpMul=1.3;
const snakeHealth=(type,r)=>type===4?breeds[4].hp+(r-1)*.35:(breeds[type].hp+(r-1)*.75)*healthScale(r)*(type===2?purpleHpMul:1);
const snakePace=r=>(r<=lateRound?1+(r-1)*.07:1.63+Math.min(r-lateRound,12)*.0125)*(r>20?1+Math.min(.32,(r-20)*.018):1);
const woundScale=r=>1+Math.max(0,Math.min(r,20)-5)*.03+Math.max(0,r-20)*.018;
// Armas "de bala" ganham 5% de dano por onda depois da Naja, pra não ficarem pra trás.
// Boomstick, Raygun e Bafo de Dragão ficam de fora (já escalam com mata-na-hora, explosão e queimadura).
const gunScale=(w,r=round)=>w===2||w===5||w===flameId?1:1+Math.max(0,r-lateRound)*.05;
// Quantas cobras vivas ao mesmo tempo, quantas na onda e o intervalo entre cada uma.
const aliveCap=r=>r<=lateRound?Math.min(24,13+r):Math.min(26,16+Math.floor((r-lateRound-1)/3)+Math.floor(Math.max(0,r-20)/3));
const waveSize=r=>r<=lateRound?Math.round(6+r*3.6+r*r*.08):52+(r-lateRound)*3+Math.max(0,r-20);
const spawnGap=r=>r<=lateRound?Math.max(.26,.96-r*.06):Math.max(.28,.6-(r-lateRound-1)*.015-Math.max(0,r-20)*.008);
// Respiro entre ondas: 3 s no começo, 10 s depois da Naja e 40 s de trégua depois de matar um chefe.
const breather=r=>bossRound(r)?40:r>=lateRound?10:3;
const packCost=4500,pulseRefillCost=600;
const sniperId=4,lmgId=8,crossbowId=9;
const verticalLimit=Math.PI/2;
let regenDelay=0,weaponSwap=null,reloadTotal=0;
const spawnDuration=.68,creeperFuse=1.25,creeperBlastRadius=3.5;
let antiCreeperCharges=0,knifeTime=0;
let perks=new Set(),slots=[{weapon:0,ammo:12},null],active=0,maxHP=100,damageFlash=0,hitFlash=0;
const breeds=[{name:'Jiboia',body:'96d867',belly:'f6ddb0',hp:2,speed:2.70,size:1.17},{name:'Cuspidora',body:'69c0f0',belly:'f7e7b7',hp:1,speed:3.50,size:.88},{name:'Couraçada',body:'b891d1',belly:'f3cadb',hp:9,speed:2.05,size:1.43},{name:'Saltante',body:'f5ce52',belly:'fff0a1',hp:3,speed:3.1,size:1.04},{name:'Creeper',body:'385b36',belly:'4a5635',hp:3,speed:8,size:.68},{name:'Vermelha',body:'b3222a',belly:'ffb067',hp:6,speed:2.85,size:1.12}];
