'use strict';
// city(): monta a Vila Víbora inteira com as peças de props.js.
function city(){layer=map;
 // Ground and outer boundary
 for(const s of [-1,1]){ground(0,s*82,240,84,'1f2a22',-.08);ground(s*90,0,88,80,'1f2a22',-.08)}
 wall(0,-39.4,91.6,.8,3.2,'3f4147','56585e');
 for(const s of [-1,1])wall(s*45.4,0,.8,79.6,3.2,'3f4147','56585e');
 for(let i=0;i<28;i++){
   const t=i/28*TAU,ox=Math.sin(t)*55,oz=Math.cos(t)*48;
   const x=clamp(ox,-49,49)+Math.sin(i*7)*1.4,z=(oz>0&&Math.abs(ox)<48?mapNorth+5:clamp(oz,-43,43))+Math.cos(i*5)*1.4;
   box(x,0,z,.5,2.6,.5,'231c18');blob(x,4.2,z,2.6,2.8,2.4,i%2?'1b2c20':'213426',6,3);
 }
 for(let side=0;side<4;side++){
   const a=side*Math.PI/2,outer=side===0?mapNorth+16:side%2?58:52;
   for(let i=-7;i<=7;i++){
     const along=i*7.5,away=outer+Math.cos(i*9)*2.4,x=along*Math.cos(a)+away*Math.sin(a),z=away*Math.cos(a)-along*Math.sin(a);
     const h=7+Math.abs(Math.sin(i*23+side))*9;
     box(x,0,z,5,h,5,['2b2f38','30343c','272b33'][Math.abs(i+side)%3]);
     if((i+side)%3===0)box(x,h*.6,z,1,1,5.05,'6b5a3a');
   }
 }

 // Praça inicial: x -12..12, z -25..-8
 ground(0,-16.6,24.6,17.2,'4c4944',.004);
 for(let x=-11;x<=11;x+=2)ground(x,-16.6,.06,17,'3f3c38',.012);
 for(let z=-24;z<=-9;z+=2)ground(0,z,24.4,.06,'3f3c38',.012);
 for(const s of [-1,1]){
   brickWall(s*12.3,-22.25,.6,5.5);
   brickWall(s*12.3,-10.75,.6,5.5);
 }
 storefront(-8.4,-25.1,8.4,5.6,'5b4440','7a2f35',8);
 storefront(0,-25.1,8,6.6,'3f4a4f','2f5b6b',8);
 storefront(8.2,-25.1,8.4,5.2,'4d4537','6b5a2a',8);
 backAlley();
 planter(-10,-8.6,4.2,1.2);planter(0,-8.6,5,1.2);planter(10,-8.6,4.2,1.2);
 fountain(0,-19.6);
 facingNorth(-24.6,()=>shop(-6,-24.6,0,'c26873','VITALIDADE • '+offers[0].cost));
 facingNorth(-24.6,()=>shop(6,-24.6,1,'79c491','SPEEDRELOAD • '+offers[1].cost));
 shop(0,-9.72,2,'a381cb','CAIXA • '+offers[2].cost);
 shop(-10,-9.66,antiCreeperId,'98dbad','ANTI-CREEPER • '+offers[8].cost);
 lamp(-12.3,-14,5,-1);lamp(12.3,-20,5,1);lamp(12.3,-13,5,1);lamp(-12.3,-21,5,-1);
 manhole(-10.4,-23.4,'start');manhole(10.4,-23.4,'start');

 // Quarteirão em anel: rua de 8 a 9 m em volta das casas, com um beco estreito no meio
 ground(0,-4,45.2,8.6,'30343b',.004);ground(0,19.2,45.2,8.2,'30343b',.004);
 ground(-17.8,7.5,9.6,31.6,'30343b',.005);ground(17.8,7.5,9.6,31.6,'30343b',.005);
 for(let x=-19;x<=19;x+=3.4){ground(x,-4,1.5,.12,'b3a57a',.02);ground(x,19.2,1.5,.12,'b3a57a',.02)}
 for(let z=-1;z<=16;z+=3.4){ground(-17.8,z,.12,1.5,'b3a57a',.02);ground(17.8,z,.12,1.5,'b3a57a',.02)}
 ground(0,7.5,28.4,17.4,'4a4842',.008);
 ground(0,7.5,26,15,'22301f',.012);
 ground(0,7.5,3.7,15,'44413c',.016);
 for(const s of [-1,1]){
   brickWall(s*22.9,7.6,.6,32);
 }
 brickWall(-12.95,23.3,19.9,.6);brickWall(12.95,23.3,19.9,.6);
 brickWall(-17.45,-8.3,10.3,.6);brickWall(17.45,-8.3,10.3,.6);
 // Travessa: passagem leste-oeste entre as duas casas de cada lado, cruzando o beco do meio.
 // Cria laços menores em volta de cada casa (bom pra treinar cobra e fugir quando a rua enche).
 for(const s of [-1,1]){
   wall(s*7.4,.3,11.1,.4,1,'5a3a35','6e6a66');
   wall(s*7.4,14.7,11.1,.4,1,'5a3a35','6e6a66');
   for(const [z,d] of [[3.075,5.95],[11.925,5.95]])wall(s*12.75,z,.4,d,1,'5a3a35','6e6a66');
   for(const [z,d] of [[3.275,5.55],[11.725,5.55]])wall(s*2.1,z,.4,d,2.6,'4a3a34','5e5853');
   for(const z of [6.05,8.95]){box(s*2.1,0,z,.62,2.9,.62,'4a302c');box(s*12.75,0,z,.6,1.3,.6,'4a302c')}
   ground(s*7.4,7.5,10.5,2.9,'44413c',.016);
   for(let x=3.2;x<12;x+=1.6)ground(s*x,7.5,.06,2.8,'3a3733',.02);
   // Canteiros fecham as frestas entre a casa e a cerca (sem becos sem saída).
   for(const z of [3.4,11.6]){hedge(s*2.99,z,1.38,5.4,1.1);hedge(s*12.04,z,1.02,5.4,1.1)}
   addLight(s*7.4,2.2,7.5,'ffb870',3.6,.55);
   for(let i=0;i<6;i++){box(s*(2.4+i*1.9),1,.3,.06,.9,.06,'2a2b2e');box(s*(2.4+i*1.12),1,14.7,.06,.9,.06,'2a2b2e')}
   box(s*7.4,1.82,.3,11,.06,.06,'2a2b2e');box(s*7.4,1.82,14.7,11,.06,.06,'2a2b2e');
 }
 house(-7.6,3.4,7.4,4.1,'8a6e58','6a3a37');house(7.6,3.4,7.4,4.5,'5d7468','3a5354');
 facingNorth(11.6,()=>{house(-7.6,11.6,7.4,4.4,'7a5f63','4a3a4d');house(7.6,11.6,7.4,4,'84655a','6b3c3a')});
 addLight(0,2.6,7.5,'ffb870',4.5,.8);
 car(-21.2,13,false,'4b5d6e');car(21.2,1,false,'6e4b4b');car(15.8,-7.25,true,'5e5a3e');
 lamp(-22.9,-4,5,-1);lamp(-22.9,8,5,-1);lamp(-22.9,19,5,-1);
 lamp(22.9,-4,5,1);lamp(22.9,8,5,1);lamp(22.9,19,5,1);
 lamp(-9,23.3,5,1);lamp(9,23.3,5,-1);
 for(const [x,z] of [[-20.4,21.3],[20.4,21.3],[-20.4,-6.2],[20.4,-6.2],[-20.6,6],[20.6,6]])manhole(x,z,'start');
}
