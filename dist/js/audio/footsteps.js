'use strict';
// (1.29) Passos do jogador: uma pisada gravada em cada vale do balanço da câmera (o mesmo `step` que mexe a
// câmera e a arma), então o som anda junto com a tela. O chão embaixo decide o som: cada ground() do mapa fica
// anotado com a cor dele, e a cor diz se é grama, terra, asfalto, tapete ou água; dentro do castelo e da
// masmorra o lugar manda (mármore no salão, madeira no andar de cima, pedra na torre e na masmorra).
const footRects=[];
const footSets={
 concrete:{name:'footconcrete',vol:.5,rate:1},
 stone:{name:'footstone',vol:.6,rate:.9,echo:.32},
 marble:{name:'footstone',vol:.55,rate:1.14,echo:.26},
 grass:{name:'footgrass',vol:.62,rate:1},
 dirt:{name:'footdirt',vol:.5,rate:1.05},
 wood:{name:'footwood',vol:.6,rate:.95,echo:.12},
 carpet:{name:'footconcrete',vol:.42,rate:.82,muffle:700},
 wet:{name:'footwet',vol:.5,rate:1},
 metal:{name:'metalstep',vol:.45,rate:1.05,echo:.18}
};
let footBus=null,footEchoIn=null,footSide=1,footLastAt=-9,footSurfaceNow='concrete';

// Cada ground() vira um retângulo com altura e cor; o mais alto embaixo do pé ganha
// (o embrulho do ground() fica no fim do sample-sfx.js, que carrega depois do mapa).
function footRecord(x,z,w,d,c,y=0){footRects.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y:+y||0,c:String(c||''),i:footRects.length})}

function footKind(c){
 const m=/^#?([0-9a-f]{6})$/i.exec(c);if(!m)return 'hard';
 const n=parseInt(m[1],16),r=n>>16,g=n>>8&255,b=n&255;
 if(r>60&&r>g*2&&r>b*1.3)return 'carpet';
 if(b>r+35&&b>g+8)return 'wet';
 if(g>=r+8&&g>=b+6)return 'grass';
 if(r-b>=24&&r+g+b<330)return 'dirt';
 return 'hard';
}
function footUnder(x,z){
 const feet=typeof jumpHeight==='number'?jumpHeight:0;let best=null;
 for(const r of footRects){
   if(x<r.x0||x>r.x1||z<r.z0||z>r.z1||r.y>feet+.45)continue;
   if(!best||r.y>best.y+.003||(Math.abs(r.y-best.y)<=.003&&r.i>best.i))best=r;
 }
 return best;
}
function footSurface(){
 const r=footUnder(cam.x,cam.z),kind=r?footKind(r.c):'hard';
 const c=typeof camp!=='undefined'&&camp.on?camp:null;
 if(c){
   if(c.stairs)return 'metal';
   if(c.inCrypt)return kind==='wet'?'wet':'stone';
   if(c.space==='hall')return kind==='carpet'?'carpet':'marble';
   if(c.space==='upper')return kind==='carpet'?'carpet':'wood';
   if(c.space==='tower')return 'stone';
 }
 // Em cima das torres de vigia (deque de metal) o passo é de chapa.
 if(r&&r.y>1&&kind==='hard')return 'metal';
 return kind==='hard'?'concrete':kind;
}
function footOut(set,pan){
 if(!footBus){
   footBus=audio.createGain();footBus.gain.value=.85;footBus.connect(sfxUi());
   // Eco curto pra pedra e madeira: uma volta só, abafada, como corredor fechado.
   const delay=audio.createDelay(.5),fb=audio.createGain(),lp=audio.createBiquadFilter();
   delay.delayTime.value=.085;fb.gain.value=.28;lp.type='lowpass';lp.frequency.value=1600;
   footEchoIn=audio.createGain();footEchoIn.connect(delay);delay.connect(lp);lp.connect(fb);fb.connect(delay);lp.connect(footBus);
 }
 let node=audio.createGain();const first=node;
 if(audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=pan;node.connect(p);node=p}
 if(set.muffle){const f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=set.muffle;node.connect(f);node=f}
 node.connect(footBus);
 if(set.echo){const e=audio.createGain();e.gain.value=set.echo;node.connect(e);e.connect(footEchoIn)}
 return first;
}
// Toca uma pisada do chão de agora. Devolve true se tocou a gravação.
function footPlay(vol=1,rate=1,delay=0,surface){
 if(muted||typeof sfxBankLoad!=='function')return false;
 sfxBankLoad();
 const set=footSets[surface||footSurface()]||footSets.concrete;
 const name=sfxHas(set.name)?set.name:'footconcrete';
 if(!sfxHas(name))return false;
 try{
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   footSide=-footSide;
   return sfxPlayAt(name,footOut(set,footSide*.1),audio.currentTime+delay,{vol:set.vol*vol,rate:set.rate*rate,jitter:.06});
 }catch{return false}
}
// Chamado pelo movimento a cada quadro com o `step` de antes e de depois: o vale do balanço (sen = -1)
// cai em step = 3π/2 + 2πk, e é ali que o pé bate no chão.
function footStep(before,after,busy){
 if(mode!=='live'||busy||walk<.3||after<=before)return;
 const k0=Math.floor((before-1.5*Math.PI)/(2*Math.PI)),k1=Math.floor((after-1.5*Math.PI)/(2*Math.PI));
 if(k1<=k0||clock-footLastAt<.16)return;
 footLastAt=clock;footSurfaceNow=footSurface();
 footPlay(mix(.8,1.12,sprintBlend)*Math.min(1,walk*1.15),mix(1,1.05,sprintBlend));
}
// Pulo: o pé empurra o chão e a roupa farfalha.
function footJump(){
 if(mode!=='live')return;
 footPlay(.7,1.08);
 if(typeof sfxPlayAt==='function'&&sfxHas('jump'))try{sfxPlayAt('jump',footOut({},0),audio.currentTime+.02,{vol:.32,rate:1.05,jitter:.08})}catch{}
}
// Queda: quanto mais rápido cai, mais pesado; os dois pés batem com uma diferença pequena.
function footLand(impact){
 if(mode!=='live')return false;
 const hard=clamp((impact-2)/6,0,1);
 if(!footPlay(mix(.75,1.25,hard),mix(1,.82,hard)))return false;
 if(impact>3)footPlay(mix(.45,.8,hard),mix(1.04,.9,hard),mix(.07,.05,hard));
 if(hard>.4&&sfxHas('jump'))try{sfxPlayAt('jump',footOut({},0),audio.currentTime,{vol:.22,rate:.85})}catch{}
 footLastAt=clock;
 return true;
}
// Passos das cenas (descida da masmorra, entrada do castelo): mesmos sons, chão de pedra.
function footCut(n,gap){
 if(typeof sfxReady!=='function'||!sfxReady()||!sfxHas('footstone'))return false;
 for(let k=0;k<n;k++)footPlay(.85,.92,k*gap,'stone');
 return true;
}
