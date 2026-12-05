'use strict';
// Base: versão do jogo, atalhos ($, clamp, mix), canvas, câmera e listas do mapa.
// Versão do jogo (versionamento semântico). Mudou algo? Atualiza aqui e no CHANGELOG.md.
const GAME_VERSION='1.19.0';
const $=id=>document.getElementById(id), canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false}),TAU=2*Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
let cam={x:0,y:2.25,z:-15,yaw:.035,pitch:-.035},width,height,focal,pixels,depth,weaponDepth,img,cy,sy,cp,sp;
let layer=[],map=[],blockers=[],shops=[],labels=[];
const districts=[],walkways=[];
const obstacleBuckets=new Map(),mapBlockers=blockers;
const obstacleBucketSize=4,obstaclePadding=1.65;
const mapWest=-46,mapEast=46,mapSouth=-40,mapNorth=102;
const obstacleKey=(column,row)=>column+128*row;
