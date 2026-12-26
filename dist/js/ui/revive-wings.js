'use strict';
// (1.34) Animação de revive com asinhas em pixel art, no lugar da linha de batimento e dos anéis.
// Desenhada numa tela pequena (uns 200 pixels de largura) e esticada sem suavizar, então cada pixel aparece.
// As asas abrem de dentro pra fora, batem duas vezes, uma auréola acende em cima, penas caem e tudo sobe sumindo.
let rvWings=null;
function rvWingsCanvas(){
 const host=$('reviveEffect');
 let cv=host.querySelector('canvas.rv-wings');
 if(!cv){cv=document.createElement('canvas');cv.className='rv-wings';host.appendChild(cv)}
 const W=200,H=Math.max(90,Math.round(200*innerHeight/Math.max(1,innerWidth)));
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 return cv;
}
// Uma asa (a da direita; a da esquerda é espelhada): um braço que sobe do ombro e cai na ponta, com penas
// penduradas nele. Perto do ombro elas caem retas; na ponta, as compridas apontam pra fora.
function rvDrawWing(g,open,flap){
 g.rotate(-flap);g.scale(.25+.75*open,.55+.45*open);
 const N=11,arm=u=>[u*34,-Math.sin(u*Math.PI*.85)*15+u*u*4];
 const layers=[{k:1,col:'#cfdcff',w:3.4},{k:.68,col:'#eef3ff',w:3.6},{k:.4,col:'#fffaf0',w:3.8}];
 for(const L of layers)for(let i=N-1;i>=0;i--){
   const u=i/(N-1),[x,y]=arm(u),a=Math.PI/2-u*1.05,len=(9+u*u*24)*L.k+2;
   g.save();g.translate(x,y);g.rotate(a);
   g.fillStyle='#24305a';g.beginPath();g.ellipse(len/2,0,len/2+1,L.w/2+1,0,0,Math.PI*2);g.fill();
   g.fillStyle=L.col;g.beginPath();g.ellipse(len/2,0,len/2,L.w/2,0,0,Math.PI*2);g.fill();
   if(L.k===1&&u>.55){g.fillStyle='#ffd76a';g.fillRect(Math.round(len*.8),-1,Math.round(len*.18),1)}
   g.restore();
 }
 // borda de cima (o braço da asa)
 g.fillStyle='#24305a';for(let i=0;i<=24;i++){const [x,y]=arm(i/24);g.fillRect(Math.round(x)-1,Math.round(y)-2,3,4)}
 g.fillStyle='#fffaf0';for(let i=0;i<=24;i++){const [x,y]=arm(i/24);g.fillRect(Math.round(x),Math.round(y)-1,2,2)}
}
function rvWingsFrame(now){
 const a=rvWings;if(!a)return;
 const t=(now-a.start)/1000,dur=2.7;
 const cv=rvWingsCanvas(),g=cv.getContext('2d'),W=cv.width,H=cv.height;
 g.clearRect(0,0,W,H);
 if(t>=dur){rvWings=null;return}
 const ease=x=>1-(1-x)*(1-x);
 const open=t<.2?0:t<.75?ease((t-.2)/.55)*1.08:1+.08*Math.cos((t-.75)*9)*Math.exp(-(t-.75)*3);
 const flap=t>.75&&t<2.05?Math.sin((t-.75)/1.3*Math.PI*2*2)*.38:0;
 const rise=t>1.9?ease((t-1.9)/.8)*H*.22:0,fade=t>2.05?1-(t-2.05)/.65:1;
 const cx=W/2,cy=H*.47-rise;
 // raios de luz atrás das asas
 g.globalAlpha=Math.max(0,fade)*Math.min(1,t/.3)*.5;
 for(let k=0;k<7;k++){const x=cx+(k-3)*9+Math.sin(t*3+k)*1.5,w=k%2?2:3;g.fillStyle=k%2?'#bff2ff':'#fff6e0';g.fillRect(Math.round(x-w/2),0,w,Math.round(cy+4))}
 g.globalAlpha=Math.max(0,fade);
 for(const s of [-1,1]){g.save();g.translate(cx+s*3,cy);g.scale(s,1);rvDrawWing(g,open,flap);g.restore()}
 // auréola
 if(t>.55){const k=Math.min(1,(t-.55)/.3),hy=cy-14-2*Math.sin(t*4);g.fillStyle='#8a6a1a';g.beginPath();g.ellipse(cx,hy,9*k+1,3*k+1,0,0,Math.PI*2);g.fill();
   g.fillStyle='#ffd76a';g.beginPath();g.ellipse(cx,hy,9*k,3*k,0,0,Math.PI*2);g.fill();g.fillStyle='#fffbe8';g.beginPath();g.ellipse(cx,hy,6*k,1.6*k,0,0,Math.PI*2);g.fill();
   g.clearRect(Math.round(cx-5*k),Math.round(hy-.5),Math.round(10*k),1)}
 // penas caindo
 for(const f of a.feathers){if(t<f.at)continue;const ft=t-f.at,x=f.x+Math.sin(ft*2.4+f.ph)*6,y=f.y+ft*f.v;if(y>H)continue;
   g.fillStyle='#24305a';g.fillRect(Math.round(x)-1,Math.round(y)-1,5,3);g.fillStyle=f.col;g.fillRect(Math.round(x),Math.round(y),3,1)}
 g.globalAlpha=1;
 // Pixels firmes: sem meio-termo de transparência nas bordas.
 const img=g.getImageData(0,0,W,H),d=img.data,keep=fade>0?Math.round(255*Math.max(0,Math.min(1,fade))):0;
 for(let i=3;i<d.length;i+=4)d[i]=d[i]>70?keep:0;
 g.putImageData(img,0,0);
 requestAnimationFrame(rvWingsFrame);
}
function rvWingsPlay(){
 const effect=$('reviveEffect'),arena=$('arena');
 effect.classList.add('wings');
 effect.classList.remove('active');arena.classList.remove('reviving');void effect.offsetWidth;
 effect.classList.add('active');arena.classList.add('reviving');
 const cv=rvWingsCanvas(),W=cv.width,H=cv.height,feathers=[];
 for(let i=0;i<14;i++)feathers.push({at:.8+Math.random()*1.1,x:W/2+(Math.random()-.5)*W*.5,y:H*.4+(Math.random()-.5)*20,v:12+Math.random()*16,ph:Math.random()*6,col:Math.random()<.3?'#ffd76a':'#f2f6ff'});
 const fresh=!rvWings;rvWings={start:performance.now(),feathers};if(fresh)requestAnimationFrame(rvWingsFrame);
 sfxNamed('coins',.5);sound(70,.5,'sine');
 setTimeout(()=>{sfxNamed('magic',.55,1.2);sound(523,.16,'triangle');sound(784,.3,'triangle')},220);
 for(const [ms,r] of [[780,1],[1100,.9],[1420,1.05],[1740,.95]])setTimeout(()=>sfxNamed('flutter',.5,r),ms);
 setTimeout(()=>sound(1046,.4),900);
 const y=floorHeight(cam.x,cam.z)+.08;
 for(let i=0;i<3;i++)fx.push({x:cam.x,y:y+i*.25,z:cam.z,r:3.2+i*1.4,t:.55+i*.12,life:.55+i*.12,color:i?'fff1c0':'ffffff',ring:true});
}
