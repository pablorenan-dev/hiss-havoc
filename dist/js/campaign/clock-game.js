// ---- Minigame do relógio (1.27) ----
// Com o pêndulo no lugar, E abre o mostrador grande. A/D (ou ←/→, ou a roda do mouse) giram o ponteiro dos minutos
// em cliques de 5 minutos; segurar acelera. A pegadinha: o pêndulo puxa o tempo pra trás sozinho, um clique de cada
// vez, e puxa mais rápido quando tu solta. Então tem que girar até a hora e travar (E ou Espaço) no instante certo.
// Travar fora da hora: o relógio bate errado e os ponteiros voltam correndo pras 3:00. Esc ou Q saem sem travar.
let clockGame=null;
function clockGameEnsureDom(){
 if($('clockGame'))return;
 document.body.insertAdjacentHTML('beforeend','<div id="clockGame" hidden aria-hidden="true"><canvas id="clockGameCv" width="240" height="300"></canvas>'+
   '<div class="cg-keys"><span><kbd>A</kbd><kbd>D</kbd> girar</span><span><kbd>E</kbd> travar</span><span><kbd>Esc</kbd> sair</span></div></div>');
}
function clockGameOpen(){
 if(clockGame)return;
 const S=scState();clockGameEnsureDom();
 clockGame={min:S.clock,dir:0,holdT:0,stepT:0,backT:.6,idle:0,spin:null,shake:0,t:0,last:performance.now(),pend:0};
 held=touchFire=false;keys={};aimed=false;
 $('clockGame').hidden=false;$('clockGame').setAttribute('aria-hidden','false');document.body.classList.add('necro-open');
 sound(140,.2,'triangle');requestAnimationFrame(clockGameFrame);
}
function clockGameClose(save=true){
 if(!clockGame)return;
 const S=scState();if(save&&!clockGame.spin)S.clock=clockGame.min;
 clockGame=null;$('clockGame').hidden=true;$('clockGame').setAttribute('aria-hidden','true');document.body.classList.remove('necro-open');
 keys={};held=false;
}
function clockGameTick(back){sfxCampAt('tick',scClock.x,scClock.z);if(back)sound(180,.04,'square')}
function clockGameLock(){
 const g=clockGame;if(!g||g.spin||g.win)return;
 if(g.min===570){
   // (1.33) Acertou: um sino longo e o mostrador fica vermelho, sangrando, antes de fechar.
   g.win={t:0};
   if(!sfxNamed('bellring',.9,1))sfxCampAt('chime',scClock.x,scClock.z);
   sfxNamed('bell',.45,.7);sound(52,1.6,'sine');
   return;
 }
 // Batida errada: um acorde desafinado e os ponteiros voltam correndo pras 3:00.
 sound(233,.5,'sawtooth');sound(247,.5,'sawtooth');g.shake=.4;g.spin={from:g.min,t:0};
}
function clockGameFrame(now){
 const g=clockGame;if(!g)return;
 const dt=Math.min(.2,(now-g.last)/1000);g.last=now;g.t+=dt;g.pend+=dt;g.shake=Math.max(0,g.shake-dt);
 if(g.win){
   g.win.t+=dt;
   if(g.win.t>=2.4){clockGameClose();scState().clockBledAt=clock;scClockSolved();return}
   clockGameDraw();requestAnimationFrame(clockGameFrame);return;
 }
 if(g.spin){
   g.spin.t+=dt;const u=Math.min(1,g.spin.t/.8);
   let to=180;if(to>g.spin.from)to-=720;
   g.min=((Math.round((g.spin.from+(to-g.spin.from)*(u*u*(3-2*u)))/5)*5)%720+720)%720;
   if(u>=1){g.min=180;g.spin=null;g.backT=.8}
 }else{
   if(g.dir){
     g.holdT+=dt;g.idle=0;g.stepT-=dt;
     while(g.stepT<=0){g.stepT+=g.holdT>1?.03:g.holdT>.35?.055:.1;g.min=(g.min+5*g.dir+720)%720;clockGameTick(false)}
   }else{g.holdT=0;g.stepT=0;g.idle+=dt}
   // o pêndulo puxando pra trás: devagar enquanto tu gira, mais rápido parado
   g.backT-=dt;
   if(g.backT<=0){g.backT=g.dir?.42:Math.max(.16,.36-g.idle*.06);g.min=(g.min-5+720)%720;clockGameTick(true)}
 }
 clockGameDraw();
 requestAnimationFrame(clockGameFrame);
}
function clockGameDraw(){
 const g=clockGame,cv=$('clockGameCv'),c=cv.getContext('2d'),W=cv.width,H=cv.height;
 c.imageSmoothingEnabled=false;c.clearRect(0,0,W,H);
 const sx=g.shake>0?Math.round(Math.sin(g.t*80)*3*g.shake/.4):0;
 c.save();c.translate(sx,0);
 // caixa de madeira e a coroa em cima
 c.fillStyle='#2a1810';c.fillRect(20,6,200,288);c.fillStyle='#4a2a1c';c.fillRect(26,12,188,276);
 c.fillStyle='#5a3a28';c.fillRect(60,0,120,12);c.fillStyle='#c9a048';c.fillRect(112,0,16,6);
 // mostrador
 const cx=120,cy=100,R=78;
 const disc=(r,col)=>{c.fillStyle=col;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill()};
 const red=g.win?Math.min(1,g.win.t/1.1):0,mixC=(a,b)=>'#'+[0,1,2].map(i=>Math.round(parseInt(a.substr(1+i*2,2),16)*(1-red)+parseInt(b.substr(1+i*2,2),16)*red).toString(16).padStart(2,'0')).join('');
 disc(R+8,'#8a6a2a');disc(R+4,mixC('#c9a048','#8a1010'));disc(R,mixC('#e8dcc0','#9a1414'));disc(R-16,mixC('#efe4ca','#b01a1a'));
 c.fillStyle='#1a1410';c.textAlign='center';c.textBaseline='middle';c.font='10px "Vibora Pixel",monospace';
 const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
 for(let k=0;k<12;k++){const a=k/12*Math.PI*2;c.fillText(roman[k],cx+Math.sin(a)*(R-9),cy-Math.cos(a)*(R-9)+1)}
 for(let k=0;k<60;k++){const a=k/60*Math.PI*2,r0=k%5?R-19:R-23;c.fillStyle=k%5?'#8a7a60':'#1a1410';c.fillRect(Math.round(cx+Math.sin(a)*r0)-1,Math.round(cy-Math.cos(a)*r0)-1,k%5?1:2,k%5?1:2)}
 // ponteiros: o das horas curto e grosso, o dos minutos comprido; vermelho quando está voltando
 const h=(g.min/60)%12,m=g.min%60,back=!g.dir&&!g.spin;
 const hand=(ang,len,w,col)=>{c.save();c.translate(cx,cy);c.rotate(ang);c.fillStyle=col;c.fillRect(-w/2,-len,w,len+8);c.restore()};
 hand(h/12*Math.PI*2,40,6,'#1a1410');hand(m/60*Math.PI*2,62,3,back&&Math.sin(g.t*10)>0?'#7a1a1a':'#2a1a14');
 disc(5,'#c9a048');disc(2,'#1a1410');
 // vidro de baixo com o pêndulo balançando (ele puxa pra trás a cada ida e volta)
 c.fillStyle='#120a08';c.fillRect(70,196,100,86);c.fillStyle='#22160e';c.fillRect(74,200,92,78);
 const sw=Math.sin(g.pend*Math.PI/.42)*.32,px=120+Math.sin(sw)*58,py=206+Math.cos(sw)*58;
 c.strokeStyle='#8a7a5a';c.lineWidth=2;c.beginPath();c.moveTo(120,204);c.lineTo(px,py);c.stroke();
 c.fillStyle='#c9a048';c.beginPath();c.arc(px,py,9,0,Math.PI*2);c.fill();c.fillStyle='#e8c870';c.fillRect(px-3,py-4,3,3);
 c.fillStyle='#ffffff14';c.fillRect(76,202,10,72);
 // (1.33) sangue escorrendo do mostrador pela caixa, gota por gota
 if(g.win){
   const drips=[[78,.0,1],[96,.25,.8],[118,.1,1.2],[139,.4,.9],[160,.18,1.05],[104,.55,.6],[148,.7,.7]];
   for(const [x,d,sp] of drips){
     const u=Math.max(0,g.win.t-.35-d)*sp,len=Math.min(150,u*95),y0=cy+Math.sqrt(Math.max(0,R*R-(x-cx)*(x-cx)))-6;
     if(len<=0)continue;
     c.fillStyle='#7a0808';c.fillRect(x-2,y0,4,len);c.fillStyle='#b01818';c.fillRect(x-1,y0,2,len);
     c.fillStyle='#7a0808';c.beginPath();c.arc(x,y0+len,3.2,0,Math.PI*2);c.fill();
   }
   c.fillStyle='rgba(120,0,0,'+(.18*Math.min(1,g.win.t))+')';c.fillRect(0,0,W,H);
 }
 c.restore();
}
function installClockGameHooks(wrapG){
 window.addEventListener('keydown',e=>{
   if(!clockGame)return;
   e.preventDefault();e.stopImmediatePropagation();
   if(['ArrowRight','KeyD'].includes(e.code))clockGame.dir=1;
   else if(['ArrowLeft','KeyA'].includes(e.code))clockGame.dir=-1;
   else if(!e.repeat&&['KeyE','Space','Enter'].includes(e.code))clockGameLock();
   else if(!e.repeat&&['Escape','KeyQ','Tab'].includes(e.code))clockGameClose();
 },true);
 window.addEventListener('keyup',e=>{
   if(!clockGame)return;e.stopImmediatePropagation();
   if((['ArrowRight','KeyD'].includes(e.code)&&clockGame.dir>0)||(['ArrowLeft','KeyA'].includes(e.code)&&clockGame.dir<0))clockGame.dir=0;
 },true);
 window.addEventListener('wheel',e=>{if(!clockGame)return;e.preventDefault();clockGame.min=(clockGame.min+(e.deltaY>0?5:-5)+720)%720;clockGame.idle=0;clockGameTick(false)},{capture:true,passive:false});
 window.addEventListener('mousedown',e=>{if(!clockGame)return;e.preventDefault();e.stopImmediatePropagation();if(e.button===0)clockGameLock()},true);
 wrapG('update',orig=>function(){if(clockGame)return;return orig.apply(this,arguments)});
 wrapG('look',orig=>function(){if(clockGame)return;return orig.apply(this,arguments)});
 wrapG('setMode',orig=>function(m){if(clockGame&&m!=='live')clockGameClose();return orig.apply(this,arguments)});
}
