'use strict';
// ---- (1.35) Vida nas cenas da campanha ----
// As cenas eram só a câmera andando em silêncio. Agora toda cena ganha, sem texto nenhum:
// - um zumbido grave por baixo enquanto ela dura e um "vush" a cada troca de câmera;
// - o som da coisa que a câmera mostra (chiado no rádio, rangido em porta e portão, página no livro,
//   clique no toca-fitas, máquina na Pack-a-Punch, sino na torre, tampa nos caixões);
// - poeira flutuando na frente da câmera, um balanço leve de câmera na mão, vinheta e granulado,
//   e um piscar escuro rápido em cada corte.
let cutLife={bed:null,lastShot:-1,shown:new Set()};
function cutLifeTargets(){
 const L=[];
 if(typeof campRadioPos!=='undefined')L.push({x:campRadioPos[0],z:campRadioPos[1],y:1.4,sfx:'static',vol:.5,fx:'radio'});
 if(typeof scLectern!=='undefined')L.push({x:scLectern[0],z:scLectern[1],y:.6,sfx:'book',vol:.5});
 if(typeof tapeDeck!=='undefined')L.push({x:tapeDeck.x,z:tapeDeck.z,y:.4,sfx:'click',vol:.6});
 if(typeof papSeal!=='undefined')L.push({x:papSeal.x,z:papSeal.z,y:1.2,sfx:'machine',vol:.4});
 if(typeof castleGate!=='undefined'&&castleGate)L.push({x:0,z:64.4,y:2,sfx:'gate',vol:.5});
 if(typeof scCoffins!=='undefined')for(const [x,z] of scCoffins)L.push({x,z,y:1.2,sfx:'coffin',vol:.4});
 if(typeof scTowerBells!=='undefined')for(const b of scTowerBells)L.push({x:b.x,z:b.z,y:4.2,sfx:'bell',vol:.35});
 if(typeof relicSpot!=='undefined')L.push({x:relicSpot.x,z:relicSpot.z,y:1.4,sfx:'chain',vol:.5});
 for(const ds of districts||[])for(const g of ds.gates||[])L.push({x:g.x,z:g.z,y:1.3,sfx:'creak',vol:.45});
 return L;
}
// o que a câmera está olhando: o ponto mais perto da linha de visão, até 14 m
function cutLifeLookAt(s){
 const b=s.to||s.from,[x,y,z,yaw,pitch]=b,d=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
 let best=null,bd=1e9;
 for(const T of cutLifeTargets()){const vx=T.x-x,vy=T.y-y,vz=T.z-z,along=vx*d[0]+vy*d[1]+vz*d[2];if(along<.5||along>14)continue;
   const off=Math.hypot(vx-d[0]*along,vy-d[1]*along,vz-d[2]*along);if(off<1.8&&off+along*.05<bd){bd=off+along*.05;best=T}}
 return best;
}
function cutLifeShot(c){
 const s=c.shots[c.i];if(!s)return;
 // corte: piscar escuro e vush (menos no primeiro plano)
 if(c.i>0){sfxNamed('whoosh',.22,.8+Math.random()*.2);const el=$('cutFx');if(el){el.classList.remove('dip');void el.offsetWidth;el.classList.add('dip')}}
 const T=cutLifeLookAt(s);
 if(T){const key=T.sfx+T.x.toFixed(1)+T.z.toFixed(1)+c.i;if(!cutLife.shown.has(key)){cutLife.shown.add(key);setTimeout(()=>{if(campCut)sfxNamed(T.sfx,T.vol,.9+Math.random()*.15,T.x,T.z)},250)}
   if(T.fx==='radio'){for(let k=0;k<10;k++)motes.push({x:T.x+(Math.random()-.5)*.4,y:T.y+Math.random()*.3,z:T.z+(Math.random()-.5)*.4,vx:(Math.random()-.5)*.6,vy:.4+Math.random(),vz:(Math.random()-.5)*.6,t:0,life:.6,size:.02,color:'fff6c0',grav:-.2})}}
}
function cutLifeStart(){
 cutLife.shown=new Set();
 try{if(!muted&&audio){const now=audio.currentTime,o=audio.createOscillator(),o2=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter();
   o.type='sawtooth';o.frequency.value=41;o2.type='sine';o2.frequency.value=61.5;f.type='lowpass';f.frequency.value=180;
   g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.05,now+1.2);
   o.connect(f);o2.connect(f);f.connect(g);g.connect(typeof sfxUi==='function'?sfxUi():audio.destination);o.start(now);o2.start(now);cutLife.bed={o,o2,g}}}catch{}
 sfxNamed('ambwoosh',.25,.7);
}
function cutLifeStop(){
 const B=cutLife.bed;cutLife.bed=null;
 if(B)try{const now=audio.currentTime;B.g.gain.cancelScheduledValues(now);B.g.gain.setValueAtTime(Math.max(.0001,B.g.gain.value),now);B.g.gain.exponentialRampToValueAtTime(.0001,now+.8);B.o.stop(now+.9);B.o2.stop(now+.9)}catch{}
}
function cutLifeTick(dt){
 const c=campCut;if(!c)return;
 // poeira passando na frente da câmera
 if(Math.random()<dt*9){const a=cam.yaw+(Math.random()-.5)*1.2,r=1.5+Math.random()*3;
   motes.push({x:cam.x+Math.sin(a)*r,y:cam.y+(Math.random()-.5)*1.4,z:cam.z+Math.cos(a)*r,vx:(Math.random()-.5)*.25,vy:-.05+Math.random()*.1,vz:(Math.random()-.5)*.25,t:0,life:2.5,size:.012+Math.random()*.012,color:Math.random()<.5?'c8c0b0':'a89c8c',grav:0})}
}
// (1.35) As portas dos enigmas do castelo também andam durante a cena (antes só abriam depois, com a câmera já fora).
function cutLifeDoors(dt){
 const S=camp.sc;if(!S)return;
 for(const k of ['clockOpen','statuesOpen','altarOpen','booksOpen','quartoOpen'])if(S[k]>0&&S[k]<1)S[k]=Math.min(1,S[k]+dt*.5);
 if(S.statuesOpen>0)S.motherLid=Math.min(1,S.motherLid+dt*.6);
}
function installCutLifeHooks(wrapG){
 if(!$('cutFx'))document.body.insertAdjacentHTML('beforeend','<div id="cutFx" aria-hidden="true"></div>');
 wrapG('campPlay',orig=>function(){const r=orig.apply(this,arguments);if(campCut&&!cutLife.bed)cutLifeStart();return r});
 wrapG('campNextShot',orig=>function(){const r=orig.apply(this,arguments);if(campCut&&campCut.i!==cutLife.lastShot){cutLife.lastShot=campCut.i;cutLifeShot(campCut)}return r});
 wrapG('campCutEnd',orig=>function(){cutLifeStop();cutLife.lastShot=-1;return orig.apply(this,arguments)});
 // balanço de câmera na mão, bem leve, quando o plano não tem tremida própria
 wrapG('campCutTick',orig=>function(dt){const r=orig.apply(this,arguments);const c=campCut;if(c){const s=c.shots[c.i];if(s&&!s.shake&&!s.glory&&!s.ladder){cam.yaw+=Math.sin(clock*.9)*.0035+Math.sin(clock*2.3)*.0015;cam.pitch+=Math.sin(clock*1.3)*.0025}cutLifeTick(dt);cutLifeDoors(dt)}return r});
}
