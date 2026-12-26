'use strict';
// (1.32) Animação da Pack-a-Punch, em todos os modos. (1.33) E a de vestir o colete, mais embaixo.
// Ao pagar, a arma sai da mão, entra na máquina (ou na boca da Forja da Serpente, no castelo da campanha),
// a máquina trabalha com faíscas e sons, a arma volta melhorada e fica flutuando na frente até o jogador
// apertar E. Enquanto ela está lá dentro não dá pra atirar, recarregar nem trocar de arma (a faca e o
// chute seguem valendo). No Co-op cada jogador vê só a própria arma: a compra é local, como antes.
let papRun=null;
const papT={lower:.3,enter:1.05,work:3.5,leave:4.1};

// Onde a arma entra: a abertura da máquina da vila ou a boca da serpente na forja do castelo.
function papSiteFor(n){
 const forge=typeof camp!=='undefined'&&camp.on&&typeof scPerkSpots!=='undefined'&&scPerkSpots[camp.space]?.some(s=>s.id===3&&s.x===n.x&&s.z===n.z);
 if(forge)return {x:n.x,z:n.z,forge:true,mouth:[n.x,2.38,n.z-.32],inside:[n.x,2.42,n.z+.24]};
 return {x:n.x,z:n.z,forge:false,mouth:[n.x,1.06,n.z-.66],inside:[n.x,1.06,n.z-.06]};
}
function papStart(n){
 stopReloadSound();reloading=reloadTotal=0;aimed=false;
 papRun={t:0,w:weapon,slot:active,site:papSiteFor(n),ready:false,from:null,cues:new Set()};
 const s=papRun.site;
 sfxNamed('coins',.6,1,s.x,s.z);sound(70,.4,'sine');
}
// A arma some da mão e só volta quando o jogador pega.
function papLowered(){
 if(!papRun)return 0;
 return clamp(papRun.t/papT.lower,0,1);
}
function papCue(name,at,fn){
 if(papRun.t>=at&&!papRun.cues.has(name)){papRun.cues.add(name);try{fn()}catch{}}
}
function papTick(dt){
 // (1.36) enquanto a arma está na máquina ela some do HUD de armas (volta quando o jogador pega)
 document.body.classList.toggle('pap-busy',!!papRun);
 if(!papRun)return;
 if(mode!=='live'||typeof campCut!=='undefined'&&campCut)return;
 papRun.t+=dt;aimed=false;
 const r=papRun,s=r.site,t=r.t;
 // Ponto de partida: na frente da câmera, onde a arma estava na mão.
 if(!r.from&&t>=papT.lower){
   const f=[Math.sin(cam.yaw),Math.cos(cam.yaw)];
   r.from=[cam.x+f[0]*.55+Math.cos(cam.yaw)*.18,cam.y-.3,cam.z+f[1]*.55-Math.sin(cam.yaw)*.18];
 }
 papCue('in',papT.enter-.25,()=>{sfxNamed('whoosh',.35,1.3,s.x,s.z)});
 papCue('slam',papT.enter,()=>{sfxNamed(s.forge?'metalhit':'slam',.6,.9,s.x,s.z);sfxNamed('machine',.55,1,s.x,s.z);addPunch?.(.01,.008,0)});
 papCue('z1',1.45,()=>{sfxNamed('zap',.45,1,s.x,s.z);sound(220,.3,'sawtooth')});
 papCue('m1',1.8,()=>{sfxNamed(s.forge?'fire':'magic',.5,.9,s.x,s.z)});
 papCue('z2',2.2,()=>{sfxNamed('zap',.5,1.2,s.x,s.z);sound(330,.25,'sawtooth')});
 papCue('k1',2.55,()=>{sfxNamed('metalhit',.45,1.2,s.x,s.z)});
 papCue('z3',2.9,()=>{sfxNamed('zap',.55,1.45,s.x,s.z);sound(440,.25,'square')});
 papCue('ding',papT.work,()=>{sfxNamed('chime',.6,1,s.x,s.z);sound(523,.16,'triangle');sound(784,.3,'triangle');setTimeout(()=>sound(1046,.4,'triangle'),180)});
 papCue('out',papT.work+.05,()=>{sfxNamed('machine',.35,1.3,s.x,s.z)});
 if(!r.ready&&t>=papT.leave){r.ready=true;sfxNamed('reward',.45,1.1,s.x,s.z)}
}
function papTake(){
 if(!papRun?.ready)return false;
 const r=papRun;papRun=null;
 if(active!==r.slot&&slots[r.slot])active=r.slot;
 weapon=r.w;packed=true;ammo=magazineCapacity();reserve=Math.max(reserve,baseReserve(weapon)*2);
 stopReloadSound();reloading=reloadTotal=0;
 slots[active]={weapon,ammo,reserve,packed};
 weaponSwap={index:active,elapsed:.14,swapped:true};   // a arma sobe na mão
 tell(specials[weapon],2);
 sfxNamed('pickup',.6,1);sfxNamed('ammo',.45,1);
 hud();
 return true;
}
function papEase(u){u=clamp(u,0,1);return u*u*(3-2*u)}
function papLerp(a,b,u){return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}

// Desenha a arma no caminho e a máquina trabalhando (luz na abertura, faíscas, tela piscando).
function papDraw(){
 const r=papRun;if(!r||!r.from)return;
 const s=r.site,t=r.t,[mx,my,mz]=s.mouth,inside=s.inside;
 const working=t>=papT.enter&&t<papT.work;
 let pos=null,pk=false,spin=0,size=.9; // (1.36) a arma voltava pequena (.82), parecendo miniatura
 if(t<papT.enter-.25){
   // Voa da mão até a frente da abertura.
   const u=papEase((t-papT.lower)/(papT.enter-.25-papT.lower));
   pos=papLerp(r.from,s.mouth,u);pos[1]+=Math.sin(u*Math.PI)*.18;size=1.25-.35*u;
 }else if(t<papT.enter){
   pos=papLerp(s.mouth,inside,papEase((t-(papT.enter-.25))/.25));
 }else if(t>=papT.work){
   // Volta melhorada e fica flutuando na frente da abertura.
   pk=true;
   const u=papEase((t-papT.work)/(papT.leave-papT.work));
   pos=papLerp(inside,s.mouth,u);
   // Sai de ponta e vira de lado pra mostrar a arma nova; pronta, sobe um pouco e balança.
   spin=Math.PI/2*papEase((t-papT.work-.3)/.5);
   pos[1]+=.12*papEase((t-papT.work-.3)/.5);size=.9+.42*papEase((t-papT.work-.2)/.6);
   if(r.ready){pos[1]+=.04*Math.sin(clock*2.2);spin+=.18*Math.sin(clock*1.3)}
 }
 if(pos)drawBoxWeapon(r.w,pos,spin,size,pk);
 // Luz da abertura: roxa e ciano batendo enquanto trabalha, depois um brilho calmo com a arma pronta.
 const glow=working?.55+.45*Math.sin(clock*22):t>=papT.work?.35+.15*Math.sin(clock*4):0;
 const col=working&&Math.sin(clock*9)>0?'6fe8ff':'c46bff';
 if(glow>0){
   if(s.forge){
     blob(mx,my,s.z+.02,.12+glow*.12,.12+glow*.12,.1,col,6,3);
   }else{
     face([[mx-.36,my-.1,s.z-.49],[mx+.36,my-.1,s.z-.49],[mx+.36,my+.1,s.z-.49],[mx-.36,my+.1,s.z-.49]],col,.4+glow*.9);
     if(working)face([[mx-.4,1.32,s.z-.56],[mx+.4,1.32,s.z-.56],[mx+.4,1.88,s.z-.56],[mx-.4,1.88,s.z-.56]],Math.sin(clock*13)>0?'e8f8ff':'b070ff',.35+.3*glow);
   }
 }
 if(working){
   // Faíscas saindo da abertura.
   for(let i=0;i<12;i++){
     const k=(clock*1.7+i/12)%1,a=i*2.4+Math.floor(clock*1.7+i/12)*1.3;
     const sx=mx+Math.cos(a)*.5*k,sy=my+Math.sin(a*1.7)*.12+k*(.5-k)*1.4,sz=(s.forge?s.z-.15:s.z-.55)-k*.5;
     const rr=.035*(1-k)+.01;
     blob(sx,sy,sz,rr,rr,rr,i%3?'ffe08a':(i%2?'c46bff':'6fe8ff'),4,2);
   }
 }
 if(r.ready){
   // Brilho em volta da arma pronta.
   for(let i=0;i<6;i++){const a=clock*1.4+i*TAU/6;blob(mx+Math.cos(a)*.42,my+.05*Math.sin(clock*3+i),mz-.05+Math.sin(a)*.18,.025,.025,.025,i%2?'c46bff':'6fe8ff',4,2)}
 }
}

// ---- (1.33) Vestir o colete ----
// Ao comprar o colete a arma desce, as mãos trazem o colete de baixo, passam por cima da cabeça,
// puxam as tiras do velcro e a arma volta. A melhoria entra no meio, quando o colete fecha no peito.
let vestRun=null;
const vestT={grant:1.02,end:1.65};
function vestStart(){
 stopReloadSound();reloading=reloadTotal=0;aimed=false;
 vestRun={t:0,cues:new Set(),granted:false};
 sfxNamed('cloth',.55,1);
}
function vestLowered(){
 if(!vestRun)return 0;
 const t=vestRun.t;
 return clamp(t/.22,0,1)*(1-clamp((t-1.38)/.24,0,1));
}
function vestTick(dt){
 if(!vestRun||mode!=='live'||typeof campCut!=='undefined'&&campCut)return;
 const r=vestRun;r.t+=dt;aimed=false;
 const cue=(n,at,fn)=>{if(r.t>=at&&!r.cues.has(n)){r.cues.add(n);try{fn()}catch{}}};
 cue('over',.62,()=>{sfxNamed('cloth',.6,.9);addPunch?.(.012,0,.006)});
 cue('v1',.98,()=>{if(!sfxNamed('velcro',.7,1))sound(900,.12,'sawtooth')});
 cue('v2',1.22,()=>{if(!sfxNamed('velcro',.6,1.1))sound(1100,.1,'sawtooth');addPunch?.(.006,0,-.004)});
 if(!r.granted&&r.t>=vestT.grant){r.granted=true;grantPerk(vestId);tell(offers[vestId].name+' ativa')}
 if(r.t>=vestT.end)vestRun=null;
}
// Colete em primeira pessoa: placa verde-oliva com bolsos, tiras nos ombros e as mãos de luva nas bordas.
function drawVest(){
 const r=vestRun;if(!r||r.t<.12||r.t>1.45)return;
 const t=r.t,geom=[];layer=geom;
 const keys=[[.12,[0,-1.1,.85],.35],[.42,[0,-.32,.8],.12],[.7,[0,.2,.6],-.35],[.92,[0,.8,.4],-.9]];
 let pos=keys[0][1],tilt=keys[0][2];
 for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const a=keys[i-1],b=keys[i],u=papEase((t-a[0])/(b[0]-a[0]));pos=papLerp(a[1],b[1],u);tilt=a[2]+(b[2]-a[2])*u;break}
 if(t>keys[keys.length-1][0])pos=null;
 if(pos){
   // placa e bolsos (coordenadas locais: x pro lado, y pra cima, z pra frente)
   box(0,-.26,0,.5,.52,.05,'3f4a32');
   box(0,-.26,-.03,.46,.48,.01,'4a5a3a');
   for(let i=0;i<3;i++){box(-.15+i*.15,-.24,-.05,.12,.16,.04,'4b5a3a');box(-.15+i*.15,-.1,-.075,.12,.03,.01,'2f3826')}
   box(0,.05,-.045,.2,.08,.01,'b59a6a');               // tira de velcro
   for(const sd of [-1,1])box(sd*.18,.24,.02,.09,.24,.04,'2f3826');   // alças dos ombros
   box(0,.2,.02,.2,.06,.04,'2f3826');                  // gola
   for(const sd of [-1,1]){blob(sd*.27,-.1,-.01,.06,.065,.06,'33363c',9,5);blob(sd*.29,-.18,.0,.05,.05,.05,'1d1f23',7,4)}
   const c=Math.cos(tilt),s=Math.sin(tilt);
   for(const part of geom)part.v=part.v.map(([x,y,z])=>[pos[0]+x,pos[1]+y*c-z*s,pos[2]+y*s+z*c]);
 }else if(t<1.42){
   // mãos puxando as tiras do velcro na frente do peito
   const pull=Math.sin(clamp((t-.95)/.45,0,1)*Math.PI);
   for(const sd of [-1,1]){
     const hx=sd*(.2+.06*pull),hy=-.2+.05*pull,hz=.55;
     blob(hx,hy,hz,.065,.07,.065,'33363c',9,5);blob(hx-sd*.05,hy+.02,hz-.03,.04,.03,.04,'4a4f58',7,4);
     box(hx-sd*.07,hy-.02,hz+.02,.1,.04,.02,'2f3826');
   }
 }
 projectLayer(geom);
}

// ---- Ligações com o jogo ----
// Instaladas pelo main.js, depois que todos os scripts carregaram (o arquivo vem cedo, logo depois do perks.js).
function papInstall(){
 const W=(name,fn)=>{window[name]=fn(window[name])};
 W('drawMysteryBox',o=>function(){const r=o.apply(this,arguments);try{papDraw()}catch(err){console.error('pap',err)}return r});
 W('drinkLowered',o=>function(){return Math.max(o.apply(this,arguments),papLowered(),vestLowered())});
 // (1.34) Com a arma toda abaixada (dentro da Pack-a-Punch, vestindo o colete ou bebendo), ela não é desenhada:
 // só abaixar não bastava com o campo de visão alto, a arma ainda aparecia no canto de baixo.
 // (1.35) com a arma toda abaixada só ela some: o chute (perna) continua aparecendo; a faca já desenha por fora daqui
 W('drawWeapon',o=>function(){if(!weaponSwap&&!glory&&!(knifeTime>0)&&!(tossTime>0)&&drinkLowered()>=.999){const geom=[];layer=geom;if(bootTime>0)drawLeg();projectLayer(geom);return}return o.apply(this,arguments)});
 W('drawBottle',o=>function(){const r=o.apply(this,arguments);try{drawVest()}catch(err){console.error('colete',err)}return r});
 W('update',o=>function(dt){const r=o.apply(this,arguments);papTick(dt);vestTick(dt);return r});
 W('reset',o=>function(){papRun=null;vestRun=null;return o.apply(this,arguments)});
 // Sem arma na mão: nada de tiro, recarga ou troca enquanto ela está na máquina.
 for(const name of ['fire','reload','equipSlot','campFireRocket'])if(typeof window[name]==='function')W(name,o=>function(){if(papRun||vestRun)return;return o.apply(this,arguments)});
}
