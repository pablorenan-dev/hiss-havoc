'use strict';
// (1.34) Últimas cobras da onda marcadas. Quando a onda já soltou todas as cobras, sobram 3 ou menos vivas
// (muitas vezes Creepers escondidas atrás de ti) e passam 20 s sem nenhuma morte, cada uma ganha um losango
// vermelho por cima (1.36: um ícone de cobra em pixel art), visto através das paredes. Fora da tela, o losango fica preso na beirada apontando pra ela.
// Vale em todos os modos; chefes e as cópias da cobra-cérebro ficam de fora.
const stragglerWait=20,stragglerMax=3;
let stragglerBox=null,stragglerKills=-1,stragglerSince=0,stragglerOn=false;
const stragglerEls=new Map();
function stragglerInit(){
 if(stragglerBox)return;
 stragglerBox=document.createElement('div');stragglerBox.id='stragglerMarks';document.body.appendChild(stragglerBox);
 const st=document.createElement('style');
 st.textContent='#stragglerMarks{position:fixed;inset:0;pointer-events:none;z-index:6}'+
  // (1.36) ícone de cobra em pixel art, de uma cor só (antes era um losango vermelho)
  '#stragglerMarks i{position:absolute;left:-12px;top:-12px;width:24px;height:24px;image-rendering:pixelated;background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2012%2012%22%20shape-rendering%3D%22crispEdges%22%20fill%3D%22%23ff4a5a%22%3E%3Crect%20x%3D%224%22%20y%3D%220%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%220%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%220%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%220%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%223%22%20y%3D%221%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%224%22%20y%3D%221%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%221%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%221%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%221%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%221%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%223%22%20y%3D%222%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%222%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%222%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%222%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%229%22%20y%3D%222%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%223%22%20y%3D%223%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%224%22%20y%3D%223%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%223%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%223%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%223%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%223%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%224%22%20y%3D%224%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%224%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%224%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%224%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%225%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%225%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%222%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%223%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%224%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%226%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%221%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%222%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%229%22%20y%3D%227%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%221%22%20y%3D%228%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%222%22%20y%3D%228%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%228%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%228%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%222%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%223%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%224%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%229%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%229%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%2210%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%222%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%223%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%224%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%225%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%226%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%227%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%228%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3Crect%20x%3D%229%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%221%22/%3E%3C/svg%3E") center/contain no-repeat;will-change:transform;'+
  'filter:drop-shadow(1px 0 0 #2a0008) drop-shadow(-1px 0 0 #2a0008) drop-shadow(0 1px 0 #2a0008) drop-shadow(0 -1px 0 #2a0008) drop-shadow(0 0 6px rgba(255,60,80,.6));opacity:0;transition:opacity .4s}'+
  '#stragglerMarks i.on{opacity:.92}'+
  'body:not([data-state="live"]) #stragglerMarks{display:none}';
 document.head.appendChild(st);
 setInterval(stragglerTick,100);
 // (1.36) a posição anda a cada quadro (antes só a cada 50 ms, e o marcador ia aos pulos)
 const loop=()=>{try{stragglerPlace()}catch{}requestAnimationFrame(loop)};requestAnimationFrame(loop);
}
function stragglerTargets(){
 if(mode!=='live'||typeof spawnLeft==='undefined'||spawnLeft>0)return [];
 if(typeof campaignHoldsWaves==='function'&&campaignHoldsWaves())return [];
 const live=mobs.filter(e=>!e.boss&&!e.brainClone&&!e.dead&&e.hp>0);
 if(!live.length||live.length>stragglerMax||mobs.some(e=>e.boss))return [];
 return live;
}
function stragglerTick(){
 if(kills!==stragglerKills||mode!=='live'){stragglerKills=kills;stragglerSince=clock}
 // marcadas uma vez, ficam marcadas até a onda fechar (matar uma não esconde as outras)
 const list=stragglerOn||clock-stragglerSince>=stragglerWait?stragglerTargets():[];
 if(list.length&&!stragglerOn){stragglerOn=true;try{sfxNamed('select',.35,.8)}catch{}}
 if(!list.length)stragglerOn=false;
 for(const [e,el] of stragglerEls)if(!list.includes(e)){el.remove();stragglerEls.delete(e)}
 for(const e of list)if(!stragglerEls.has(e)){const el=document.createElement('i');stragglerBox.appendChild(el);stragglerEls.set(e,el);requestAnimationFrame(()=>el.classList.add('on'))}
}
function stragglerPlace(){
 if(!stragglerEls.size||mode!=='live')return;
 const cv=$('world'),R=cv.getBoundingClientRect(),kx=R.width/width,ky=R.height/height,pad=26;
 for(const [e,el] of stragglerEls){
   if(e.hp<=0||e.dead)continue;
   const v=coords([e.x,floorHeight(e.x,e.z)+1.9,e.z]);
   let px,py,edge=false;
   if(v[2]>.2){const s=screen(v,true);px=R.left+s[0]*kx;py=R.top+s[1]*ky}
   else{px=R.left+R.width/2+v[0]*1e4;py=R.top+R.height/2+1e4;edge=true}
   const cx=R.left+R.width/2,cy=R.top+R.height/2;
   if(edge||px<R.left+pad||px>R.right-pad||py<R.top+pad||py>R.bottom-pad){
     // presa na beirada, na direção da cobra
     const dx=px-cx,dy=py-cy,k=Math.min((R.width/2-pad)/Math.abs(dx||1e-6),(R.height/2-pad)/Math.abs(dy||1e-6));
     px=cx+dx*Math.min(1,k);py=cy+dy*Math.min(1,k);edge=true;
   }
   const beat=1+.08*Math.sin(clock*6+e.x),sz=edge?.8:1;
   el.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${(beat*sz).toFixed(3)})`;
 }
}
// Liga na primeira onda (o vigia só roda com o jogo já carregado).
window.beginRound=(o=>function(){stragglerInit();return o.apply(this,arguments)})(window.beginRound);
