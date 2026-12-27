'use strict';
// ---- (1.36) Coração do Guardião com efeito na tela ----
// O cristal segurava um golpe, mas o anel do efeito nascia atrás da câmera e ninguém via (o Lobo nunca viu).
// Agora, quando ele segura: um escudo de cristal roxo racha na frente da tela, os cacos voam pras bordas,
// o coração bate forte e o golpe não tira vida. Rachado, ele fica escuro no HUD e as bordas da tela ficam
// com um roxo fraco. Quando fecha de novo (12 s), duas batidas e um brilho rápido nas bordas.
let heartFxEl=null,heartFxWasReady=true;
function heartFxInit(){
 if(heartFxEl)return;
 heartFxEl=document.createElement('div');heartFxEl.id='heartFx';heartFxEl.setAttribute('aria-hidden','true');
 let shards='';
 for(let k=0;k<14;k++){
   const a=k/14*Math.PI*2+(k%2?.18:-.1),d=34+(k*37%23),x=Math.cos(a)*d,y=Math.sin(a)*d*.7,r=(k*53%90)-45,w=46+(k*29%40),h=60+(k*41%60);
   shards+='<i style="--x:'+x.toFixed(1)+'vw;--y:'+y.toFixed(1)+'vh;--r:'+r+'deg;width:'+w+'px;height:'+h+'px;margin:'+(-h/2)+'px 0 0 '+(-w/2)+'px;clip-path:polygon('+['50% 0,100% 38%,70% 100%,0 70%','30% 0,100% 20%,80% 100%,0 60%','0 0,100% 30%,40% 100%','60% 0,100% 100%,0 80%'][k%4]+')"></i>';
 }
 heartFxEl.innerHTML='<b></b>'+shards;
 document.body.appendChild(heartFxEl);
 const st=document.createElement('style');
 st.textContent='#heartFx{position:fixed;inset:0;pointer-events:none;z-index:3}'+
  '#heartFx b{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,rgba(184,154,255,.0) 0,rgba(184,154,255,.18) 45%,rgba(150,110,255,.5) 80%,rgba(224,208,255,.75) 100%)}'+
  '#heartFx i{position:absolute;left:50%;top:50%;opacity:0;background:linear-gradient(135deg,rgba(240,230,255,.95),rgba(170,130,255,.75) 45%,rgba(90,60,200,.6));box-shadow:0 0 12px rgba(184,154,255,.8)}'+
  '#heartFx.block b{animation:hf-flash .7s ease-out both}'+
  '#heartFx.block i{animation:hf-shard .65s cubic-bezier(.2,.7,.3,1) both}'+
  '#heartFx.cracked b{opacity:.28;animation:none;background:radial-gradient(ellipse at center,transparent 62%,rgba(120,90,220,.35) 92%,rgba(120,90,220,.5) 100%)}'+
  '#heartFx.mend b{animation:hf-mend .9s ease-out both}'+
  '@keyframes hf-flash{0%{opacity:1;transform:scale(.96)}20%{opacity:.9}100%{opacity:0;transform:scale(1.04)}}'+
  '@keyframes hf-shard{0%{opacity:1;transform:translate(0,0) rotate(0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1.2)}}'+
  '@keyframes hf-mend{0%{opacity:0}15%{opacity:.8}30%{opacity:.2}45%{opacity:.7}100%{opacity:0}}'+
  '@media (prefers-reduced-motion:reduce){#heartFx i{display:none}}'+
  'body:not([data-state="live"]) #heartFx,body.cutscene #heartFx{display:none}';
 document.head.appendChild(st);
}
function heartFxSet(cls){
 heartFxInit();
 heartFxEl.classList.remove('block','mend','cracked');void heartFxEl.offsetWidth;
 heartFxEl.classList.add(cls);
}
function heartFxBeat(n,pitch=1){for(let k=0;k<n;k++)setTimeout(()=>{if(!camp.on)return;sound(55*pitch,.18,'sine');sound(110*pitch,.1,'triangle')},k*260)}
function heartFxBlock(){
 heartFxSet('block');
 setTimeout(()=>{if(camp.on&&clock<(camp.heartReady||0)&&heartFxEl.classList.contains('block')){heartFxEl.classList.remove('block');heartFxEl.classList.add('cracked')}},700);
 try{if(typeof sfxNamed==='function')sfxNamed('glassbreak',.7,1.15)}catch{}
 heartFxBeat(1,1.3);addPunch(.05,.04,.02);
 heartFxWasReady=false;
}
function heartFxTick(){
 if(!camp.on||!camp.heart)return;
 const ready=clock>=(camp.heartReady||0);
 if(ready&&!heartFxWasReady){heartFxWasReady=true;heartFxSet('mend');heartFxBeat(2);try{if(typeof sfxNamed==='function')sfxNamed('chime',.35,1.1)}catch{}}
 if(!ready)heartFxWasReady=false;
}
function installHeartFxHooks(wrapG){
 wrapG('campHeartBlock',orig=>function(){const ok=orig.apply(this,arguments);if(ok)heartFxBlock();return ok});
 wrapG('update',orig=>function(){const r=orig.apply(this,arguments);if(camp.on&&mode==='live')heartFxTick();return r});
 // ao pegar: a mesma batida dupla e o brilho, pra ligar o som ao objeto
 wrapG('campHeartTick',orig=>function(){const had=camp.heart;const r=orig.apply(this,arguments);if(!had&&camp.heart){heartFxWasReady=true;heartFxSet('mend');heartFxBeat(2)}return r});
}
