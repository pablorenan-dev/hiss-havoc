'use strict';
// (1.36) Barrinha do pente embaixo do número de munição (HUD de armas, css/hud-arm.css). Atualiza sozinha.
setInterval(()=>{
 const bar=document.getElementById('ammoBar');if(!bar||typeof guns==='undefined'||typeof weapon==='undefined')return;
 let cap=1;try{cap=typeof magazineCapacity==='function'?magazineCapacity():guns[weapon].cap}catch{}
 const u=Math.max(0,Math.min(1,(typeof ammo==='number'?ammo:0)/(cap||1)));
 bar.firstChild.style.width=(u*100).toFixed(1)+'%';
 bar.classList.toggle('low',u<=.25);bar.classList.toggle('pk',!!(typeof packed!=='undefined'&&packed));
},90);
