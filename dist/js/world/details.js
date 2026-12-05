'use strict';
// details(): enfeites do mapa e cobras-mascote do menu.
function details(){layer=map;
 // Escola (sudoeste)
 ground(-28.8,-23.7,32.4,30.6,'3b3833',.004);ground(-34,-4,22.2,8.6,'3b3833',.004);
 for(const [x,z,w,d] of [[-35,-13.5,12,7]]){ground(x,z,w,d,'5a4030',.01);ground(x,z,w-.4,.08,'cfc2a0',.02);ground(x,z,.08,d-.4,'cfc2a0',.02)}
 bigBuilding(-30,-25,12,12,6.4,'5b4a40','3a3432','ESCOLA');
 lookout(-1);
 facingNorth(-18.45,()=>shop(-26,-18.45,6,'7cb8da','REVIVE • '+offers[6].cost));
 elevate(3.2,()=>shop(-42,-10.2,grenadeId,'91c3dc','GRANADAS DE PULSO • '+offers[10].cost));
 bus(-21,-37.55);
 tree(-44.55,-31,1.25);tree(-30,-38.55,1.2);
 lamp(-45.4,-28,5,-1);lamp(-12.6,-31,5,1);
 for(const [x,z] of [[-43.2,-37.2],[-38.5,-5],[-14.4,-37.6],[-27.5,-37],[-43.2,-1.2],[-24.8,-1.4]])manhole(x,z,'sw');

 // Posto (sudeste)
 ground(28.8,-23.7,32.4,30.6,'2c3036',.004);ground(34,-4,22.2,8.6,'2c3036',.004);
 bigBuilding(30,-25,12,12,6,'464b52','2b2e33','OFICINA DO POSTO','garage');
 facingNorth(-18.45,()=>shop(34,-18.45,vestId,'87a9dc','COLETE • '+offers[9].cost));
 elevate(3.2,()=>shop(42,-10.2,7,'77c8bc','STAMINA+ • 800'));
 lookout(1);
 box(19,0,-13.5,4.4,.9,1.4,'5b5e64');box(19,.9,-13.5,1,1.6,.6,'b84a3a');hitbox(19,-13.5,4.4,1.4,2.5);
 box(19,4.6,-13.5,8,.35,6,'d8d2c4');box(19,0,-13.5,.5,4.6,.5,'7a7d82');
 addLight(19,4,-13.5,'eaf4ff',7.5,.8);
 car(28,-12.6,true,'3d5a4f');car(17.6,-31,false,'59494f');
 tree(44.55,-31,1.25);tree(30,-38.55,1.2);
 lamp(45.4,-28,5,1);lamp(12.6,-31,5,-1);
 for(const [x,z] of [[43.2,-37.2],[38.5,-5],[14.4,-37.6],[22,-37.6],[43.2,-1.2],[24.8,-1.4]])manhole(x,z,'se');

 // Portões compráveis
 addDoor('Escola',-12.3,-16.5,.6,6,1000,['start','sw']);
 addDoor('Posto',12.3,-16.5,.6,6,1000,['start','se']);
 addDoor('Capela',0,23.3,6,.6,1250,['start','north']);
 addDoor('Beco',0,-36.05,.6,5.9,1000,['sw','se']);

 // Setores fechados ligam o sul ao norte pelo lado de fora
 addDistrict('Subestação',-33.95,8,'90b2a6');
 addDistrict('Oficina',33.95,8,'b5ae83');
 districts[0].links=['sw','north'];districts[0].inner='dw';
 districts[1].links=['se','north'];districts[1].inner='de';
 for(const s of [-1,1]){
   hedge(s*43.93,8,2.15,15.6,2.4);hedge(s*23.98,8,2.15,15.6,2.4);
   hitbox(s*42.25,8,.9,13.6,2.4);
   manhole(s*27.2,13.6,s<0?'dw':'de');
   addLight(s*33.95,3,8,'9fe0c8',6,.5);
 }

 // Capela e cemitério (norte)
 ground(0,31.3,90.8,15.4,'1e2a1f',.004);ground(-34,19.7,22.2,7.8,'1e2a1f',.004);ground(34,19.7,22.2,7.8,'1e2a1f',.004);
 ground(0,27,3.4,7.4,'4a453d',.01);ground(0,25.6,80,2.4,'3a3631',.009);
 chapel(0,35.5);
 shop(0,29.3,3,'7797db','PACK-A-PUNCH • '+packCost);
 shop(-16,38.55,4,'e0a24e','DOUBLE BULLETS • '+offers[4].cost);
 shop(16,38.55,5,'a780bd','BULL POTION • '+offers[5].cost);
 graveyard(-16,31,10,5);graveyard(16,31,10,5);
 shed(-34,30.5,7,4.5);shed(34,30.5,7,4.5);
 for(const [x,z] of [[-44.55,26],[44.55,26],[-26,38.6],[26,38.6]])tree(x,z,1.2);
 lamp(-23,23.3,4.6,1);lamp(23,23.3,4.6,-1);lamp(-45.4,34,5,-1);lamp(45.4,34,5,1);
 for(const [x,z] of [[-43.2,37.4],[43.2,37.4],[-43.2,17.6],[43.2,17.6],[-24.6,37.5],[24.6,37.5],[-9.4,37.6],[9.4,37.6],[-12,25.4],[12,25.4]])manhole(x,z,'north');
}
const mascots=[{x:-2.7,z:-11.4,heading:-2.40,type:0,phase:.4},{x:4.55,z:-7.6,heading:-2.68,type:2,phase:2},{x:.9,z:1,type:1,phase:3.4}];
