'use strict';
// ---- (1.36) Fim da campanha com gráficos e o mapa do caminho ----
// Durante a campanha a posição do jogador é guardada de meio em meio segundo, com o lugar (vila, masmorra ou
// castelo), e também os abates, o dano sofrido e o tempo de cada lugar. No fim, embaixo do retrato e dos números,
// aparecem: o mapa visto de cima com a trilha inteira (três quadros, um por lugar, a linha vai se desenhando
// da primeira à última posição) e três gráficos de barras (abates, dano e tempo por lugar) e as armas mais usadas.
const campAreas=[{id:'vila',name:'VILA',col:'#c5ff75'},{id:'masmorra',name:'MASMORRA',col:'#9a7aff'},{id:'castelo',name:'CASTELO',col:'#ff5a6e'}];
let campRepT=0,campRepLastKills=0,campRepLastTaken=0;
function campAreaNow(){return camp.space?'castelo':camp.inCrypt?'masmorra':'vila'}
function campReportTick(dt){
 if(!camp.on||mode!=='live'||camp.tutorial)return;
 const R=camp.report??={track:[],kills:{},taken:{},time:{}};
 const a=campAreaNow();
 R.time[a]=(R.time[a]||0)+dt;
 if(kills>campRepLastKills){R.kills[a]=(R.kills[a]||0)+(kills-campRepLastKills)}campRepLastKills=kills;
 const st=(typeof HissUI!=='undefined'&&HissUI.stats())||{};const tk=st.taken||0;
 if(tk>campRepLastTaken)R.taken[a]=(R.taken[a]||0)+(tk-campRepLastTaken);campRepLastTaken=tk;
 if((campRepT-=dt)>0)return;campRepT=.5;
 const last=R.track[R.track.length-1];
 if(last&&last.a===a&&Math.hypot(last.x-cam.x,last.z-cam.z)<.6)return;
 R.track.push({x:Math.round(cam.x*10)/10,z:Math.round(cam.z*10)/10,a});
 // passa de 6000 pontos: fica com um de cada dois (a trilha continua inteira, só mais grossa)
 if(R.track.length>6000)R.track=R.track.filter((p,i)=>i%2===0||p.a!==R.track[i-1]?.a);
}
function campReportHtml(){
 return '<div class="cs-rep"><div class="cs-card cs-map"><small>O CAMINHO</small><canvas id="repMap" width="600" height="230"></canvas><div class="cs-legend">'+
  campAreas.map(a=>'<span><i style="background:'+a.col+'"></i>'+a.name+'</span>').join('')+'</div></div>'+
  '<div class="cs-card cs-graphs"><small>POR LUGAR</small><canvas id="repBars" width="360" height="230"></canvas></div>'+
  '<div class="cs-card cs-wpn"><small>ARMAS</small><canvas id="repWpn" width="300" height="230"></canvas></div></div>';
}
function campPix(cv){const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.font='12px "Vibora Pixel",monospace';g.textBaseline='top';return g}
// Mapa: um quadro por lugar, cada um enquadrando a trilha dele.
function campDrawMap(u){
 const cv=$('repMap');if(!cv)return;const g=campPix(cv),W=cv.width,H=cv.height,R=camp.report||{track:[]};
 g.clearRect(0,0,W,H);
 const pw=(W-24)/3;
 campAreas.forEach((A,k)=>{
   const pts=R.track.filter(p=>p.a===A.id),x0=8+k*(pw+4),y0=18,h=H-26;
   g.fillStyle='#0b0a12';g.fillRect(x0,y0,pw,h);g.strokeStyle='#2a1c24';g.strokeRect(x0+.5,y0+.5,pw-1,h-1);
   g.fillStyle=A.col;g.fillText(A.name,x0+4,2);
   if(!pts.length){g.fillStyle='#5a4a52';g.fillText('—',x0+pw/2-4,y0+h/2-6);return}
   let mx=Infinity,Mx=-Infinity,mz=Infinity,Mz=-Infinity;for(const p of pts){mx=Math.min(mx,p.x);Mx=Math.max(Mx,p.x);mz=Math.min(mz,p.z);Mz=Math.max(Mz,p.z)}
   const sp=Math.max(Mx-mx,Mz-mz,8),sc=Math.min((pw-16)/sp,(h-16)/sp),cx=(mx+Mx)/2,cz=(mz+Mz)/2;
   const P=p=>[Math.round(x0+pw/2+(p.x-cx)*sc),Math.round(y0+h/2-(p.z-cz)*sc)];
   // grade fraca
   g.fillStyle='#16121c';for(let gx=x0+6;gx<x0+pw;gx+=12)for(let gy=y0+6;gy<y0+h;gy+=12)g.fillRect(gx,gy,1,1);
   const n=Math.max(1,Math.floor(pts.length*u));
   for(let i=1;i<n;i++){const [ax,ay]=P(pts[i-1]),[bx,by]=P(pts[i]);if(Math.hypot(bx-ax,by-ay)>pw*.4)continue;
     g.globalAlpha=.35+.65*(i/pts.length);g.strokeStyle=A.col;g.lineWidth=2;g.beginPath();g.moveTo(ax+.5,ay+.5);g.lineTo(bx+.5,by+.5);g.stroke()}
   g.globalAlpha=1;
   const [sx,sy]=P(pts[0]);g.fillStyle='#f4e6d4';g.fillRect(sx-2,sy-2,5,5);
   if(u>=1){const [ex,ey]=P(pts[pts.length-1]);g.fillStyle=A.col;g.fillRect(ex-3,ey-3,7,7);g.fillStyle='#0b0a12';g.fillRect(ex-1,ey-1,3,3)}
 });
}
function campDrawBars(u){
 const cv=$('repBars');if(!cv)return;const g=campPix(cv),W=cv.width,H=cv.height,R=camp.report||{kills:{},taken:{},time:{}};
 g.clearRect(0,0,W,H);
 const groups=[['ABATES',R.kills,v=>String(Math.round(v))],['DANO',R.taken,v=>String(Math.round(v))],['TEMPO',R.time,v=>Math.floor(v/60)+':'+String(Math.round(v%60)).padStart(2,'0')]];
 const gw=(W-16)/3;
 groups.forEach(([name,obj,fmt],k)=>{
   const x0=8+k*gw,max=Math.max(1,...campAreas.map(a=>obj[a.id]||0)),base=H-34;
   g.fillStyle='#a8957a';g.fillText(name,x0+4,0);
   campAreas.forEach((A,i)=>{
     const v=obj[A.id]||0,bh=Math.round((base-30)*v/max*Math.min(1,Math.max(0,u*3-k*.4-i*.15))),bw=Math.floor((gw-20)/3)-4,bx=x0+6+i*(bw+6);
     g.fillStyle='#1a1418';g.fillRect(bx,30,bw,base-30);
     for(let y=base-bh;y<base;y+=4){g.fillStyle=A.col;g.fillRect(bx,y,bw,3)}
     if(u>.6){g.fillStyle='#f4e6d4';const t=fmt(v);g.fillText(t,bx+Math.max(0,(bw-t.length*7)/2),base+4)}
   });
 });
}
function campDrawWpn(u){
 const cv=$('repWpn');if(!cv)return;const g=campPix(cv),W=cv.width,R=(typeof HissUI!=='undefined'&&HissUI.stats())||{};
 g.clearRect(0,0,W,cv.height);
 const list=Object.entries(R.byWeapon||{}).sort((a,b)=>b[1]-a[1]).slice(0,6),max=Math.max(1,...list.map(x=>x[1]));
 if(!list.length){g.fillStyle='#5a4a52';g.fillText('—',W/2,90);return}
 list.forEach(([name,v],i)=>{
   const y=8+i*36,w=Math.round((W-20)*v/max*Math.min(1,Math.max(0,u*2.2-i*.18)));
   g.fillStyle=i?'#e8dcc0':'#e8c070';g.fillText(name+(i?'':' ★'),6,y);g.fillStyle='#a8957a';const t=String(v);g.fillText(t,W-8-t.length*7,y);
   g.fillStyle='#1a1418';g.fillRect(6,y+16,W-20,9);
   for(let x=0;x<w;x+=5){g.fillStyle=i?'#7a8aa8':'#e8c070';g.fillRect(6+x,y+16,4,9)}
 });
}
function campReportShow(){
 const el=$('campStats');if(!el)return;
 el.querySelector('.cs-rep')?.remove();
 el.querySelector('.cs-body').insertAdjacentHTML('afterend',campReportHtml());
 const t0=performance.now()+3300; // espera o resto da tela montar
 const frame=now=>{if(el.hidden)return;const u=clamp((now-t0)/2600,0,1);campDrawMap(u);campDrawBars(clamp((now-t0+400)/2000,0,1));campDrawWpn(clamp((now-t0+700)/2000,0,1));if(u<1||now-t0<3000)requestAnimationFrame(frame)};
 requestAnimationFrame(frame);
}
function installCampReportHooks(wrapG){
 wrapG('update',orig=>function(dt){const r=orig.apply(this,arguments);try{campReportTick(dt)}catch(err){console.error('relatório',err)}return r});
 wrapG('campShowStats',orig=>function(){const r=orig.apply(this,arguments);try{campReportShow()}catch(err){console.error('relatório',err)}return r});
 wrapG('reset',orig=>function(){campRepLastKills=0;campRepLastTaken=0;campRepT=0;return orig.apply(this,arguments)});
}
