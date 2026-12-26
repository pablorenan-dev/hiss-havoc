'use strict';
// Morte dos chefes com o corpo da Naja (a Rainha e os chefes da campanha; o Conde tem o dele):
// o corpo fica vermelho, incha, treme e explode num banho de sangue. Extensão: o main.js chama
// installBossDeath() depois das outras. Só visual e som: prêmio, drops e o resto seguem iguais.
// Na campanha, a câmera corta pra explosão (campPlayBossDeath, em campaign/story.js).

const bossDeathTime=1.7;
let bossDeaths=[];
function bossDeathStart(e){
 if(e.count||e.dying)return;
 e.dying=true;e.act='roar';e.sink=0;e.lunge=0;
 bossDeaths.push({e,t:clock});
 addPunch(.04,.03,.02);
 if(typeof campPlayBossDeath==='function')campPlayBossDeath(e);
}
// Cor das faces já desenhadas puxada pro vermelho (a cor guardada é 0xAABBGGRR).
function bossDeathRed(col,a,pulse){
 const r=col&255,g=col>>8&255,b=col>>16&255,tr=pulse?235:170,tg=pulse?40:18,tb=pulse?50:30;
 return (255<<24)|(Math.round(b+(tb-b)*a)<<16)|(Math.round(g+(tg-g)*a)<<8)|Math.round(r+(tr-r)*a);
}
function bossDeathDraw(){
 for(const d of bossDeaths){
   const e=d.e,u=clamp((clock-d.t)/bossDeathTime,0,1),pulse=Math.sin(clock*(10+u*30))>0;
   const origin=layer.length;
   e.phase+=.02+u*.06;e.dip=-.25*u;
   drawBoss(e);
   // Incha em volta do centro, treme e fica vermelha.
   const cy=floorHeight(e.x,e.z)+1.6,swell=1+.42*u*u+.05*u*Math.sin(clock*41),jx=(Math.random()-.5)*.08*u,jz=(Math.random()-.5)*.08*u,a=.35+u*.6;
   for(let i=origin;i<layer.length;i++){
     const f=layer[i];
     f.v=f.v.map(([x,y,z])=>[e.x+jx+(x-e.x)*swell,cy+(y-cy)*swell,e.z+jz+(z-e.z)*swell]);
     f.col=bossDeathRed(f.col,a,pulse);
   }
 }
}
function bossDeathTick(){
 for(const d of bossDeaths){
   if(clock-d.t<bossDeathTime)continue;
   d.done=true;
   const e=d.e,y=floorHeight(e.x,e.z);
   bloodBurst(e.x,y+1.6,e.z,120,0,0,0,4.2);
   for(let k=0;k<12;k++){const a=k/12*TAU;addGib(e.x,y+1.6,e.z,Math.sin(a)*(4+Math.random()*3),3+Math.random()*4,Math.cos(a)*(4+Math.random()*3),.18+Math.random()*.16,k%2?'b01828':'e0505a')}
   for(let k=0;k<7;k++)addPool(e.x+Math.sin(k*2.1)*(1+k*.5),e.z+Math.cos(k*2.1)*(1+k*.5),1.2+Math.random()*1.4,k*.05,30,'8a0f1c');
   fx.push({x:e.x,y:y+1.5,z:e.z,t:.6,life:.6,r:5.5,color:'e0202c'},{x:e.x,y:y+.1,z:e.z,t:.9,life:.9,r:10,color:'a01020',ring:true});
   addPunch(.09,.06,.05);
   splatterScreen(Math.hypot(cam.x-e.x,cam.z-e.z),'blast');
   // (1.36) estouro de carne gravado (pedido do Lobo: mais gore); sem ele, o estrondo sintetizado de antes
   if(typeof sfxHas==='function'&&sfxHas('bossdeath')&&sfxReady()){sfxNamed('bossdeath',1,1,e.x,e.z);sfxBoom(sfxOut(e.x,e.z,1.4,14),audio.currentTime,.35,1)}
   else if(typeof sfxReady==='function'&&sfxReady()){const o=sfxOut(e.x,e.z,1.4,14),t=audio.currentTime;sfxBoom(o,t,.7,1);noiseBurst(t,.5,'bandpass',900,240,.5,1.2,.004,o);for(let k=0;k<8;k++)noiseBurst(t+.15+Math.random()*.7,.08,'bandpass',500+Math.random()*700,300,.18,3,.003,o)}
 }
 bossDeaths=bossDeaths.filter(d=>!d.done);
}
function installBossDeath(){
 const wrap=(name,fn)=>{const orig=window[name];if(typeof orig==='function')window[name]=fn(orig)};
 wrap('damageBoss',orig=>function(e){
   const r=orig.apply(this,arguments);
   if(r&&e&&!mobs.includes(e))bossDeathStart(e);
   return r;
 });
 wrap('drawCastle',orig=>function(){orig.apply(this,arguments);bossDeathDraw()});
 wrap('update',orig=>function(){const r=orig.apply(this,arguments);if(mode==='live')bossDeathTick();return r});
 wrap('reset',orig=>function(){bossDeaths=[];return orig.apply(this,arguments)});
}
