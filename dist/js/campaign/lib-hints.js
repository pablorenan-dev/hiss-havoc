'use strict';
// ---- (1.36) Livros que brilham na biblioteca ----
// Três livros espalhados pelas estantes brilham de leve, numa cor fria que nenhum outro livro tem. Um tiro num
// deles e ele se desfaz em faíscas: no livro aberto da mesa aparece mais uma letra dourada da palavra, no lugar
// certo. São no máximo 3 letras a mais, e a palavra nunca fica inteira de graça (sobra pelo menos uma pra pensar).
const libHintSpots=[[-23.2,2.42,-546.4],[-23.2,3.27,-539.2],[-23.2,.72,-548.6],[-23.2,4.12,-542.8],[-18.6,1.57,-532.76],[-15.4,3.27,-532.76],[-17.2,2.42,-532.76],[-14.8,.72,-555.14],[-12.2,2.42,-555.14],[-13.6,4.12,-555.14]];
function libHintState(){
 const S=scState();
 if(!S.libHints){const pool=[...libHintSpots.keys()];S.libHints=[];for(let k=0;k<3;k++)S.libHints.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])}
 return S;
}
function libHintDraw(){
 if(!camp.on||camp.space!=='upper')return;
 const S=libHintState();if(S.booksOpen)return;
 for(const id of S.libHints){const [x,y,z]=libHintSpots[id],side=x<-22?1:0,pulse=.5+.5*Math.sin(clock*2.6+id);
   const c=pulse>.7?'bff4ff':pulse>.35?'7ad8f0':'4aa8d0';
   if(side)box(x,y-.12,z,.22,.42,.1,c);else box(x,y-.12,z,.1,.42,.22,c);
   blob(x+(side?.14:0),y+.1,z+(side?0:(z<-550?.14:-.14)),.05,.05,.05,'e8ffff',4,2);
   if(Math.random()<.04)motes.push({x:x+(Math.random()-.5)*.3,y:y+Math.random()*.4,z:z+(Math.random()-.5)*.3,vx:0,vy:.4,vz:0,t:0,life:.8,size:.02,color:'bff4ff',grav:-.2});
 }
}
function libHintShot(){
 if(!camp.on||camp.space!=='upper')return;
 const S=libHintState();if(S.booksOpen||!S.libHints.length)return;
 const o=[cam.x,cam.y,cam.z],dir=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)],wall=rayBlock(o,dir);
 for(const id of [...S.libHints]){
   const [x,y,z]=libHintSpots[id],d=ellipsoid(o,dir,[x,y,z],[.32,.38,.32]);
   if(!(d<wall+.5&&d<30))continue;
   S.libHints.splice(S.libHints.indexOf(id),1);
   const lib=scLib(S);lib.extra??=[];
   const hidden=[...lib.word].map((_,i)=>i).filter(i=>i!==lib.shown&&!lib.extra.includes(i));
   if(hidden.length>1)lib.extra.push(hidden[Math.floor(Math.random()*hidden.length)]);
   for(let k=0;k<22;k++){const a=Math.random()*TAU,sp=1+Math.random()*3;motes.push({x,y,z,vx:Math.cos(a)*sp,vy:Math.random()*3,vz:Math.sin(a)*sp,t:0,life:.5+Math.random()*.4,size:.03,color:k%2?'bff4ff':'e8c860',grav:6})}
   fx.push({x,y,z,t:.35,life:.35,r:.8,color:'bff4ff'});
   sfxNamed('magic',.6,1.2,x,z)||sound(1320,.2,'sine');setTimeout(()=>sfxNamed('book',.5,1.3,-14,-545),350);
   break;
 }
}
function installLibHintHooks(wrapG){
 wrapG('campDraw',orig=>function(){const r=orig.apply(this,arguments);try{libHintDraw()}catch(err){console.error('livros',err)}try{campCutSelfDraw()}catch(err){}return r});
 wrapG('campShootBells',orig=>function(){const r=orig.apply(this,arguments);try{libHintShot()}catch(err){console.error('livros',err)}return r});
}
// ---- (1.36) O jogador aparece nas cenas ----
// Antes, quando a câmera saía da cabeça do jogador numa cena, ele ficava invisível. Agora o boneco dele (o
// modelo do Blender com o visual escolhido na sala) fica de pé onde ele estava, com a arma na mão. Nas cenas em
// primeira pessoa (escada, glory kill) ou com a câmera colada nele, não aparece.
function campCutSelfDraw(){
 if(!camp.on||!campCut||typeof coopDrawAvatar!=='function')return;
 const sh=campCut.shots[campCut.i];if(!sh||sh.ladder||sh.glory)return;
 const s=campCut.saved;if(!s)return;
 if(Math.hypot(cam.x-s.x,cam.z-s.z)<1.6)return;
 const look=typeof coopSavedLook==='function'?coopSavedLook():undefined;
 const p={x:s.x,z:s.z,jump:floorHeight(s.x,s.z),yaw:s.yaw,pitch:0,weapon,packed,walk:0,speed:0,color:(typeof COOP_COLORS!=='undefined'?COOP_COLORS[0]:'5ad1ff'),look,hp:100,maxHp:100};
 try{coopDrawAvatar(p)}catch(err){}
}
