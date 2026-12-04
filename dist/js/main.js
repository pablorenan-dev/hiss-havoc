'use strict';
// Início: logo, versão e partida do jogo (chama os init e começa o laço). Sempre o último script.
let lg=$('logo').getContext('2d');['    xxxxxxx','  xxxxxxxxxxx','  xx  xxx  xx','  xxxxxxxxxxx','    xxxxxxx',' xxx    xxx','xxxx    xxx',' xxxxxxxxx','   xxxxx'].forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='x'){lg.fillStyle='#baff69';lg.fillRect(i*2,j*3,2,3)}}));
$('version').textContent='v'+GAME_VERSION;initUI();initCastle();city();details();buildCastleExpansion();new ResizeObserver(resize).observe(canvas);resize();hud();let previous=0;function loop(now){let dt=Math.min(.08,(now-previous)/1000);previous=now;update(dt);if(mode==='intro')for(let e of mascots)e.phase+=dt*.92;renderView();requestAnimationFrame(loop)}requestAnimationFrame(loop);
