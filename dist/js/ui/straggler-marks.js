'use strict';
// (1.34) Últimas cobras da onda marcadas. Quando a onda já soltou todas as cobras, sobram 3 ou menos vivas
// (muitas vezes Creepers escondidas atrás de ti) e passam 20 s sem nenhuma morte, cada uma ganha um losango
// vermelho por cima, visto através das paredes. Fora da tela, o losango fica preso na beirada apontando pra ela.
// Vale em todos os modos; chefes e as cópias da cobra-cérebro ficam de fora.
const stragglerWait=20,stragglerMax=3;
let stragglerBox=null,stragglerKills=-1,stragglerSince=0,stragglerOn=false;
const stragglerEls=new Map();
function stragglerInit(){
 if(stragglerBox)return;
 stragglerBox=document.createElement('div');stragglerBox.id='stragglerMarks';document.body.appendChild(stragglerBox);
 const st=document.createElement('style');
 st.textContent='#stragglerMarks{position:fixed;inset:0;pointer-events:none;z-index:6}'+
  '#stragglerMarks i{position:absolute;left:-9px;top:-9px;width:18px;height:18px;background:#ff3d4d;border:2px solid #ffe1e4;box-sizing:border-box;'+
  'filter:drop-shadow(0 0 3px #400) drop-shadow(0 0 8px rgba(255,60,80,.7));opacity:0;transition:opacity .4s}'+
  '#stragglerMarks i.on{opacity:.92}'+
  'body:not([data-state="live"]) #stragglerMarks{display:none}';
 document.head.appendChild(st);
 setInterval(stragglerTick,50);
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
 if(!list.length)return;
 const cv=$('world'),R=cv.getBoundingClientRect(),kx=R.width/width,ky=R.height/height,pad=26;
 for(const e of list){
   let el=stragglerEls.get(e);
   if(!el){el=document.createElement('i');stragglerBox.appendChild(el);stragglerEls.set(e,el);requestAnimationFrame(()=>el.classList.add('on'))}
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
   const beat=1+.12*Math.sin(clock*6+e.x),sz=edge?.8:1;
   el.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) rotate(45deg) scale(${(beat*sz).toFixed(3)})`;
 }
}
// Liga na primeira onda (o vigia só roda com o jogo já carregado).
window.beginRound=(o=>function(){stragglerInit();return o.apply(this,arguments)})(window.beginRound);
