'use strict';
// ---- (1.36) Pés em primeira pessoa ----
// Olhando pro chão dá pra ver as próprias pernas: canela, calça e as botas do boneco do Blender (as mesmas formas
// de hero-shapes.js e as cores do visual escolhido na sala). As pernas ficam um pouco atrás da câmera, então só
// as pontas das botas aparecem quando tu olha bem pra baixo, e nada entra na frente da mira. Andando, elas
// balançam no ritmo dos passos; agachado, os joelhos dobram. Some nas cenas, na luneta, morto e no menu.
function fpFeetDraw(){
 if(mode!=='live'||typeof heroPart!=='function'||typeof HERO_SHAPES==='undefined')return;
 if((window.camp&&camp.on&&campCut)||zoom>.3||(typeof coopDead!=='undefined'&&coopDead))return;
 if(cam.pitch>-.35)return; // olhando pra frente não aparece nada: poupa o desenho
 if(typeof campCryptLadderOn==='function'&&campCryptLadderOn())return;
 const L=typeof coopLookOf==='function'?coopLookOf({look:typeof coopSavedLook==='function'?coopSavedLook():undefined,color:'5ad1ff'}):{pants:'3a4a5a'};
 const pants=L.pants||'3a4a5a',pantsDark=coopShade(pants,.8),boots='1b1820';
 const back=.18,s=Math.sin(cam.yaw),c=Math.cos(cam.yaw);
 const p={x:cam.x-s*back,z:cam.z-c*back,jump:jumpHeight,yaw:cam.yaw};
 const limb=coopFrame(p,0);
 const cr=clamp(crouchBlend||0,0,1),sb=clamp((typeof slideBlend!=='undefined'?slideBlend:0),0,1);
 const hip=mix(1.02,.62,cr),legLen=mix(1.02,.6,cr),thighLen=legLen*.5;
 const sw=Math.sin(step)*clamp(walk,0,1)*.42;
 for(const side of [-1,1]){
   const A=side*sw+cr*.9+sb*.9,K=-(cr*.2);
   const tr=limb(side*.13,hip,0,A);
   // coxa fica de fora: colada na câmera ela tapava metade da tela olhando reto pra baixo
   const shin=limb(side*.13,hip-thighLen*Math.cos(A),thighLen*Math.sin(A),A+K);
   heroPart(shin,'limbY',0,-legLen*.3,0,.18,legLen*.28,.2,[pantsDark]);
   heroPart(shin,'boot',0,-thighLen+.06,.07,.2,.13,.34,[boots,'0f0d12']);
 }
}
(function(){const orig=window.drawMysteryBox;if(typeof orig!=='function')return;
 window.drawMysteryBox=function(){const r=orig.apply(this,arguments);try{fpFeetDraw()}catch(err){}return r}})();
