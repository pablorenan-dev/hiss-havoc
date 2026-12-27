'use strict';
// Agachar e parry. Carregado antes dos módulos do jogo: só declarações, o jogo chama os ganchos.

// ---------- Agachar ----------
// Segura Ctrl (ou C parado/andando, que alterna) pra agachar: câmera 0,62 m mais baixa,
// anda a 55% da velocidade, não corre e o recuo cai 30%.
let crouchHeld=false,crouchToggle=false,crouchBlend=0;
const crouchDrop=.62,crouchSpeed=.55,crouchRecoil=.7;
function crouching(){return mode==='live'&&(crouchHeld||crouchToggle)&&!slideTime&&!dashTime}
function setCrouchToggle(on){
 crouchToggle=on;
 document.querySelector('[data-act=crouch]')?.setAttribute('aria-pressed',String(on));
}
function updateCrouch(dt){
 crouchHeld=!!(keys.ControlLeft||keys.ControlRight);
 // Pular ou correr cancela o agachar alternado.
 if(crouchToggle&&(!onGround||keys.ShiftLeft||keys.ShiftRight||runTouch))setCrouchToggle(false);
 crouchBlend=mix(crouchBlend,crouching()&&onGround?1:0,1-Math.exp(-14*dt));
}
// C: correndo dá o slide de sempre; sem correr alterna o agachar.
function crouchKey(){
 const sprintHeld=keys.ShiftLeft||keys.ShiftRight||runTouch;
 if(sprintHeld||dashTime>0){slide();return}
 if(mode==='live'&&onGround)setCrouchToggle(!crouchToggle);
}
// Ctrl+W: o navegador fecha a aba antes do jogo ver a tecla. Durante a partida ele pergunta antes
// de fechar (rede de segurança, todos os navegadores). Se o jogador entrar em tela cheia por conta
// própria, o teclado fica travado (Chrome/Edge) e aí Ctrl+W nem chega a fechar.
const keyProtectOn=()=>{try{return HissUI.cfg().protectKeys!==false}catch{return true}};
function lockGameKeys(){
 try{if(document.fullscreenElement&&navigator.keyboard?.lock)navigator.keyboard.lock().catch(()=>{})}catch{}
}
window.addEventListener('beforeunload',e=>{
 if(!keyProtectOn()||(mode!=='live'&&mode!=='paused'))return;
 e.preventDefault();e.returnValue='';
});

// ---------- Parry ----------
// O golpe da faca (V, M4 ou botão de toque) rebate os cuspes da Cuspidora. Só pega no fim do voo do cuspe
// (últimos 0,32 s, já perto de ti); todos os cuspes que estiverem na janela voltam juntos. Como a própria
// faca já limita a cadência, errar o tempo não trava o parry.
const parryWindow=.32,parryPerfect=.14,parryGrace=.15,parryReach=5.2,parryWhiffCooldown=.6;
let parryActive=0,parryCooldown=0,parryHits=0,parryPerfects=0,parryFlash=0,parryTotal=0;
function parry(fromKnife=false){
 if(mode!=='live'||parryActive>0||drink||(!fromKnife&&parryCooldown>0))return;
 parryActive=parryGrace;parryHits=parryPerfects=0;parryCooldown=0;
 if(!fromKnife){sfxNamed('blade',.5);sound(620,.06,'triangle')}
 parryCheck();
}
function parryable(shot){
 if(!shot.from||shot.reflected||shot.croc)return false;
 const left=shot.duration-shot.t;
 if(left>parryWindow||left<0)return false;
 const p=venomPosition(shot),eyeY=cam.y-.25;
 return Math.hypot(p[0]-cam.x,p[1]-eyeY,p[2]-cam.z)<parryReach;
}
function venomPosition(shot){
 const u=clamp(shot.t/shot.duration,0,1);
 return [mix(shot.src[0],shot.x,u),mix(shot.src[1],shot.endY??floorHeight(shot.x,shot.z)+.07,u)+(shot.arc??3.7)*4*u*(1-u),mix(shot.src[2],shot.z,u)];
}
function parryCheck(){
 // (1.36) a bola do crocodilo não volta: o parry estoura ela ali mesmo, em radiação
 for(const shot of venom){if(!shot.croc||shot.reflected)continue;const left=shot.duration-shot.t;if(left<0||left>parryWindow)continue;const q=venomPosition(shot);if(Math.hypot(q[0]-cam.x,q[1]-(cam.y-.25),q[2]-cam.z)>parryReach)continue;shot.x=q[0];shot.z=q[2];shot.endY=q[1];shot.duration=shot.t}
 let caught=0;
 for(const shot of venom){
   if(!parryable(shot))continue;
   const perfect=shot.duration-shot.t<=parryPerfect;
   reflectVenom(shot,perfect);caught++;
   if(perfect)parryPerfects++;
 }
 if(!caught)return;
 parryHits+=caught;parryTotal+=caught;parryFlash=.22;
 points+=15*caught*(typeof pointScale==='function'?pointScale():1);
 addPunch(-.03,.025,.02);
 sfxNamed('metalhit',.6,1.3);sound(1320,.09,'square');sound(880,.16,'triangle');
 tell((parryPerfects?'PARRY PERFEITO':'PARRY')+(parryHits>1?' ×'+parryHits:'')+'!',1);
 hud();
}
// O cuspe volta pra Cuspidora que cuspiu (ou pra onde ela estava, se já morreu).
function reflectVenom(shot,perfect){
 // Sai um pouco à frente da câmera pra não tapar a visão.
 const at=venomPosition(shot),dx=at[0]-cam.x,dz=at[2]-cam.z,len=Math.hypot(dx,dz)||1;
 const from=[cam.x+dx/len*1.4,Math.max(at[1],cam.y-.35),cam.z+dz/len*1.4],target=mobs.includes(shot.from)?shot.from:null;
 const tx=target?target.x:shot.from.x,tz=target?target.z:shot.from.z;
 Object.assign(shot,{src:from,x:tx,z:tz,t:0,duration:clamp(Math.hypot(tx-from[0],tz-from[2])/22,.25,.7),reflected:true,perfect,target,arc:.9});
 fx.push({x:from[0],y:from[1],z:from[2],t:.2,life:.2,r:.3,color:perfect?'fff2a8':'d8f6ff'});
}
// Cuspe rebatido explode em quem estiver perto do ponto onde cai. Nunca fere o jogador.
function reflectedBlast(shot){
 const y=floorHeight(shot.x,shot.z);
 fx.push({x:shot.x,y:y+.4,z:shot.z,t:.45,life:.45,r:2.6,color:shot.perfect?'ffe27a':'66c6fa',plasma:true});
 sfxNamed('zap',.4);sound(240,.2,'sawtooth');
 const strength=snakeHealth(1,round)*(shot.perfect?6:3.2);
 for(const e of [...mobs]){
   if(e.boss)continue;
   const d=Math.hypot(e.x-shot.x,e.z-shot.z);
   if(d>2.6&&e!==shot.target)continue;
   const full=e===shot.target||d<1.2;
   damage(e,strength*(full?1:.5),false,false,{x:shot.x,z:shot.z},null);
 }
}
function updateParry(dt){
 parryFlash=Math.max(0,parryFlash-dt);
 // Cuspe rebatido persegue a Cuspidora enquanto ela estiver viva.
 for(const shot of venom)if(shot.reflected&&shot.target&&mobs.includes(shot.target)){shot.x=shot.target.x;shot.z=shot.target.z}
 if(parryActive>0){
   parryCheck();
   parryActive-=dt;
   if(parryActive<=0){parryActive=0;if(!parryHits)parryCooldown=parryWhiffCooldown}
 }else parryCooldown=Math.max(0,parryCooldown-dt);
}
function resetMoves(){
 crouchHeld=false;setCrouchToggle(false);crouchBlend=0;
 parryActive=parryCooldown=parryHits=parryPerfects=parryFlash=parryTotal=0;
}
