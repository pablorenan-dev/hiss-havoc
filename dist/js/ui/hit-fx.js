'use strict';
// ---- (1.36) Dano sem texto ----
// Antes, cada dano escrevia na tela o motivo ("Brasas da cobra vermelha", "Salto da cobra"...). Pela regra do
// Lobo (nada de texto óbvio), o motivo não aparece mais: o nome só fica guardado pras estatísticas da morte.
// No lugar, o próprio dano mostra o que foi: fogo e brasa acendem labaredas nas bordas da tela e deixam
// tudo meio vermelho; o resto fica com o clarão vermelho de sempre.
let hitFxEl=null,hitFxT=0;
function hitFxInit(){
 if(hitFxEl)return;
 hitFxEl=document.createElement('div');hitFxEl.id='burnFx';hitFxEl.setAttribute('aria-hidden','true');document.body.appendChild(hitFxEl);
 const st=document.createElement('style');
 st.textContent='#burnFx{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s;'+
  'background:radial-gradient(ellipse at 50% 50%,rgba(255,30,20,.07) 0,rgba(255,30,20,.1) 50%,rgba(255,60,10,.3) 72%,rgba(255,140,20,.55) 90%,rgba(255,210,80,.7) 100%)}'+
  '#burnFx::before,#burnFx::after{content:"";position:absolute;inset:0;'+
  'background:'+
  'radial-gradient(ellipse at 50% 120%,rgba(255,170,40,.85) 0,rgba(255,80,10,.45) 22%,transparent 46%),'+
  'radial-gradient(ellipse at 50% -20%,rgba(255,120,20,.5) 0,transparent 34%),'+
  'radial-gradient(ellipse at -15% 50%,rgba(255,110,20,.6) 0,transparent 32%),radial-gradient(ellipse at 115% 50%,rgba(255,110,20,.6) 0,transparent 32%);'+
  '-webkit-mask:radial-gradient(ellipse at center,transparent 58%,#000 88%);mask:radial-gradient(ellipse at center,transparent 58%,#000 88%);animation:burn-lick .28s steps(3) infinite}'+
  '#burnFx::after{animation-duration:.41s;animation-direction:reverse;opacity:.7}'+
  '#burnFx.on{opacity:1;transition:opacity .08s}'+
  '@keyframes burn-lick{0%{transform:translateY(0) scaleY(1)}33%{transform:translateY(-6px) scaleY(1.04)}66%{transform:translateY(3px) scaleY(.98)}100%{transform:translateY(0)}}'+
  '@media (prefers-reduced-motion:reduce){#burnFx::before,#burnFx::after{animation:none}}'+
  'body:not([data-state="live"]) #burnFx{display:none}';
 document.head.appendChild(st);
 setInterval(()=>{if(hitFxT>0&&performance.now()>hitFxT){hitFxT=0;hitFxEl.classList.remove('on')}},60);
}
function hitFx(message){
 if(!/brasa|fogo|sopro|chama|queim|lava|bafo|fireball/i.test(message||''))return;
 hitFxInit();hitFxEl.classList.add('on');hitFxT=performance.now()+900;
 try{if(typeof sfxNamed==='function')sfxNamed('fire',.35,1.3)}catch{}
}
