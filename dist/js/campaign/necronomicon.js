// Campanha · o Necronomicon Serpentis, o livro de pele costurada caído no adro.
// Pegar abre o livro na tela inteira: páginas de pergaminho desenhadas em pixel, com o bestiário das cobras,
// os chefes, os demônios e a história da casa do Conde. A/D ou setas folheiam, E fecha.
// Fechar o livro pela primeira vez acorda o círculo de sangue (o mesmo efeito do antigo livro do púlpito)
// e o livro vai pro inventário, pra ler de novo quando quiser.
const necroW=480,necroH=300,necroPW=214,necroPH=270,necroPY=15,necroLX=24,necroRX=242;
const necroInk='3a2416',necroInk2='5a3a22',necroBlood='7a1018',necroFont='"Vibora Pixel",monospace';
let necro=null,necroCache=null;

// ---- Ferramentas de desenho (tudo em pixel inteiro, em cima do pergaminho) ----
function necroRng(seed){let s=seed*9301+49297;return()=>{s=(s*9301+49297)%233280;return s/233280}}
function nkCol(c,a=1){if(a>=1)return'#'+c;const n=parseInt(c,16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`}
function nkRect(g,x,y,w,h,c,a){g.fillStyle=nkCol(c,a);g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function nkDot(g,x,y,r,c,a){g.fillStyle=nkCol(c,a);g.beginPath();g.arc(Math.round(x),Math.round(y),Math.max(.6,r),0,TAU);g.fill()}
function nkLine(g,pts,c,w=1,a=1){g.strokeStyle=nkCol(c,a);g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
function nkPoly(g,pts,c,a){g.fillStyle=nkCol(c,a);g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
function nkText(g,t,x,y,size=8,c=necroInk,align='left'){g.font=size+'px '+necroFont;g.fillStyle='#'+c;g.textAlign=align;g.textBaseline='top';g.fillText(t,Math.round(x),Math.round(y))}
// Quebra o parágrafo em linhas que cabem na largura e devolve o y depois da última.
function nkPara(g,text,x,y,w,size=8,c=necroInk,lead=10){
 g.font=size+'px '+necroFont;
 for(const block of text.split('\n')){
   let line='';
   for(const word of block.split(' ')){
     const test=line?line+' '+word:word;
     if(g.measureText(test).width>w&&line){nkText(g,line,x,y,size,c);y+=lead;line=word}else line=test;
   }
   if(line){nkText(g,line,x,y,size,c);y+=lead}
 }
 return y;
}
function nkTitle(g,roman,title,y){
 nkText(g,roman,necroPW/2,y,8,necroBlood,'center');
 nkText(g,title,necroPW/2,y+11,16,necroInk,'center');
 nkLine(g,[[34,y+31],[necroPW-34,y+31]],necroInk,1,.6);
 nkDot(g,necroPW/2,y+31,2,necroBlood);
 return y+40;
}
// Corpo de cobra em tinta: círculos seguindo uma curva, contorno escuro, aguada de cor por dentro e hachura na barriga.
// (1.36) Encapuzada pra ilustração: corpo pálido enrolado em três voltas, pescoço subindo e o capuz de pano
// escuro em forma de sino caindo até o pescoço, com a ponta caída pra trás, a boca do capuz no escuro e a faixa
// suja nos olhos. back = mais apagada (fica atrás).
function nkHooded(g,cx,by,s,back){
 const a=back?.45:1,body=back?'a09a88':'cfc6ae',belly='e6dcc4',cloth=back?'5a3838':'4a2424',dark='2a1212';
 for(let k=2;k>=0;k--){const ry=(5.5-k)*s,rx=(22-k*4.5)*s,yy=by-k*7*s;
   g.globalAlpha=a;g.fillStyle='#'+necroInk;g.beginPath();g.ellipse(cx,yy,rx+1.2,ry+1.2,0,0,TAU);g.fill();
   g.fillStyle=nkCol(k%2?body:'bdb49c');g.beginPath();g.ellipse(cx,yy,rx,ry,0,0,TAU);g.fill();
   g.strokeStyle='#'+necroInk;g.lineWidth=1;g.globalAlpha=a*.35;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(cx+i*rx*.35,yy-ry*.6);g.lineTo(cx+i*rx*.35+2*s,yy+ry*.6);g.stroke()}g.globalAlpha=1}
 // pescoço
 const nx=cx+2*s,top=by-46*s;g.globalAlpha=a;
 nkPoly(g,[[nx-7*s,by-18*s],[nx+7*s,by-18*s],[nx+5*s,top+10*s],[nx-5*s,top+10*s]],necroInk);
 nkPoly(g,[[nx-5.6*s,by-18*s],[nx+5.6*s,by-18*s],[nx+3.8*s,top+10*s],[nx-3.8*s,top+10*s]],body);
 nkPoly(g,[[nx-1.6*s,by-18*s],[nx+2.2*s,by-18*s],[nx+1.6*s,top+10*s],[nx-1*s,top+10*s]],belly);
 // capuz: sino com a ponta caída pra trás, abas dos lados
 const hx=nx,hy=top;
 nkPoly(g,[[hx-15*s,hy+14*s],[hx-13*s,hy-2*s],[hx-6*s,hy-12*s],[hx+4*s,hy-14*s],[hx+12*s,hy-8*s],[hx+15*s,hy+2*s],[hx+16*s,hy+15*s],[hx+6*s,hy+19*s],[hx-6*s,hy+19*s]],necroInk);
 nkPoly(g,[[hx-13.6*s,hy+13*s],[hx-11.8*s,hy-1*s],[hx-5.4*s,hy-10.8*s],[hx+3.6*s,hy-12.6*s],[hx+10.8*s,hy-7*s],[hx+13.6*s,hy+2*s],[hx+14.6*s,hy+13.6*s],[hx+5.4*s,hy+17.6*s],[hx-5.4*s,hy+17.6*s]],cloth);
 nkPoly(g,[[hx+4*s,hy-12*s],[hx+14*s,hy-16*s],[hx+24*s,hy-12*s],[hx+28*s,hy-4*s],[hx+22*s,hy-6*s],[hx+12*s,hy-6*s]],necroInk);
 nkPoly(g,[[hx+5*s,hy-11*s],[hx+14*s,hy-14.6*s],[hx+23*s,hy-11*s],[hx+26*s,hy-5*s],[hx+21*s,hy-7*s],[hx+12*s,hy-7*s]],'3a1c1c');
 // boca do capuz (rosto no escuro), faixa dos olhos e língua
 g.fillStyle='#120808';g.beginPath();g.ellipse(hx-1*s,hy+5*s,7.6*s,8.4*s,0,0,TAU);g.fill();
 nkPoly(g,[[hx-8*s,hy+1*s],[hx+6.4*s,hy+1*s],[hx+6.4*s,hy+3.6*s],[hx-8*s,hy+3.6*s]],back?'5e5646':'8a7e64');
 nkPoly(g,[[hx-9.6*s,hy+1.6*s],[hx-7.6*s,hy+2.2*s],[hx-10*s,hy+6*s]],back?'5e5646':'8a7e64');
 if(!back){nkPoly(g,[[hx-1.2*s,hy+9*s],[hx+.6*s,hy+9*s],[hx+.2*s,hy+14*s],[hx-.8*s,hy+14*s]],'a83040');nkPoly(g,[[hx-.8*s,hy+14*s],[hx-2.4*s,hy+17*s],[hx-.4*s,hy+15*s]],'a83040');nkPoly(g,[[hx,hy+14*s],[hx+1.6*s,hy+17*s],[hx+.2*s,hy+15*s]],'a83040')}
 // pontos do pano e uma costura
 g.globalAlpha=a*.5;g.fillStyle='#'+necroInk;for(let i=0;i<9;i++)g.fillRect(Math.round(hx-11*s+i*2.6*s),Math.round(hy+15*s+(i%2)),1,1);g.globalAlpha=1;
}
function nkSnakePath(n,fn){const pts=[];for(let i=0;i<=n;i++)pts.push(fn(i/n));return pts}
function nkSnake(g,pts,o={}){
 const thick=o.thick??5,tint=o.tint??'8aa060',n=pts.length;
 const r=i=>thick*(o.taper===false?1:.35+.65*Math.sin(Math.min(1,(i/(n-1))*1.15)*Math.PI*.5+.0001))*(i>n-3?1.05:1);
 for(let i=0;i<n;i++)nkDot(g,pts[i][0],pts[i][1],r(i)+1.2,necroInk);
 for(let i=0;i<n;i++)nkDot(g,pts[i][0],pts[i][1],r(i),tint,.85);
 for(let i=1;i<n;i+=2){const [x,y]=pts[i],rr=r(i);nkLine(g,[[x-rr*.5,y+rr*.2],[x+rr*.1,y+rr*.75]],necroInk,1,.5)}
 if(o.plates)for(let i=2;i<n;i+=3){const [x,y]=pts[i],rr=r(i);nkPoly(g,[[x-rr*.6,y-rr*.4],[x,y-rr*1.5],[x+rr*.6,y-rr*.4]],necroInk2)}
 if(o.spots)for(let i=3;i<n;i+=4){const [x,y]=pts[i];nkDot(g,x,y,r(i)*.35,o.spots)}
 const [hx,hy]=pts[n-1],[px,py]=pts[n-2],ang=Math.atan2(hy-py,hx-px),hr=(o.head??1.25)*thick;
 const fx=Math.cos(ang),fy=Math.sin(ang);
 if(o.hood){
   // Capelo aberto: um leque largo atrás da cabeça, com as marcas de óculos da naja.
   g.save();g.translate(hx-fx*hr*.6,hy-fy*hr*.6);g.rotate(ang);
   g.fillStyle='#'+necroInk;g.beginPath();g.ellipse(0,0,hr*1.3,hr*2.5,0,0,TAU);g.fill();
   g.fillStyle=nkCol(o.hood,.95);g.beginPath();g.ellipse(0,0,hr*1.1,hr*2.25,0,0,TAU);g.fill();
   g.strokeStyle='#'+necroInk;g.lineWidth=1;for(const s of [-1,1]){g.beginPath();g.arc(-hr*.2,s*hr*1.1,hr*.45,0,TAU);g.stroke()}
   g.restore()}
 nkDot(g,hx+fx*hr*.4,hy+fy*hr*.4,hr+1.2,necroInk);nkDot(g,hx+fx*hr*.4,hy+fy*hr*.4,hr,tint,.9);
 if(o.cloth){nkPoly(g,[[hx-fx*hr*.8-fy*hr*1.3,hy-fy*hr*.8+fx*hr*1.3],[hx+fx*hr*1.5,hy+fy*hr*1.5-1],[hx-fx*hr*.8+fy*hr*1.3,hy-fy*hr*.8-fx*hr*1.3]],o.cloth);return}
 const ex=hx+fx*hr*.7-fy*hr*.45,ey=hy+fy*hr*.7+fx*hr*.45;
 nkDot(g,ex,ey,Math.max(1.2,hr*.28),o.eye??'f0e0a0');nkRect(g,ex-.5,ey-hr*.25,1,hr*.5,necroInk);
 if(o.tongue!==false)nkLine(g,[[hx+fx*hr*1.3,hy+fy*hr*1.3],[hx+fx*hr*2.3,hy+fy*hr*2.3],[hx+fx*hr*2.8-fy*2,hy+fy*hr*2.8+fx*2]],necroBlood,1);
 if(o.fangs)for(const s of [-1,1])nkLine(g,[[hx+fx*hr*1.1+s*fy*2,hy+fy*hr*1.1-s*fx*2],[hx+fx*hr*1.2+s*fy*2+3,hy+fy*hr*1.2-s*fx*2+4]],'f0e8d8',1.4);
 if(o.brain){const bx=hx+fx*hr*.2,by=hy-hr*.9;nkDot(g,bx,by,hr*.95+1,necroInk);nkDot(g,bx,by,hr*.95,'d89aa8');for(let k=0;k<4;k++)nkLine(g,[[bx-hr*.7+k*hr*.45,by-hr*.5],[bx-hr*.5+k*hr*.45,by+hr*.1],[bx-hr*.6+k*hr*.45,by+hr*.5]],'8a4a58',1)}
}
// Moldura de ilustração, como uma gravura colada na página.
function nkFrame(g,x,y,w,h){nkRect(g,x-2,y-2,w+4,h+4,necroInk,.85);nkRect(g,x,y,w,h,'cbb284');nkRect(g,x+1,y+1,w-2,h-2,'d6bf92');}
function nkHatch(g,x,y,w,h,step=3,a=.35){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();for(let k=-h;k<w;k+=step)nkLine(g,[[x+k,y+h],[x+k+h,y]],necroInk,1,a);g.restore()}
function nkCaption(g,name,lines,x,y,w){nkText(g,name,x,y,8,necroBlood);return nkPara(g,lines,x,y+10,w,8,necroInk,9)}

// ---- Pergaminho de cada página ----
function necroPaper(seed,side){
 const c=document.createElement('canvas');c.width=necroPW;c.height=necroPH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const rnd=necroRng(seed+7);
 nkRect(g,0,0,necroPW,necroPH,'d9c49a');
 for(let k=0;k<260;k++)nkRect(g,rnd()*necroPW,rnd()*necroPH,1+rnd()*3,1+rnd()*2,rnd()<.5?'cdb588':'e2cfa6',.6);
 for(let k=0;k<5;k++){const x=rnd()*necroPW,y=rnd()*necroPH,r=8+rnd()*22;for(let j=0;j<3;j++)nkDot(g,x+rnd()*6,y+rnd()*6,r*(1-j*.25),'b89a68',.08)}
 // Bordas queimadas e escurecidas, mais forte perto da lombada.
 for(let y=0;y<necroPH;y+=2){const e=3+rnd()*4;nkRect(g,0,y,e,2,'8a6a3e',.5);nkRect(g,necroPW-e,y,e,2,'8a6a3e',.5);if(rnd()<.08)nkRect(g,side<0?necroPW-e-2:0,y,e+2,3,'3a2416',.5)}
 for(let x=0;x<necroPW;x+=2){const e=3+rnd()*4;nkRect(g,x,0,2,e,'8a6a3e',.5);nkRect(g,x,necroPH-e,2,e,'8a6a3e',.5)}
 const sp=side<0?necroPW:0,grad=g.createLinearGradient(sp,0,side<0?necroPW-34:34,0);grad.addColorStop(0,'rgba(60,36,18,.45)');grad.addColorStop(1,'rgba(60,36,18,0)');g.fillStyle=grad;g.fillRect(0,0,necroPW,necroPH);
 return {c,g,rnd};
}
function nkPageNo(g,n){nkText(g,'· '+n+' ·',necroPW/2,necroPH-16,8,necroInk2,'center')}

// ---- As páginas ----
// Cada página é uma função que desenha num pergaminho já pronto (214 × 270).
const necroPagesDef=[
 // Contracapa por dentro: a mão de sangue e o aviso do padre.
 (g,rnd)=>{
   // Mão de sangue espalmada, com os dedos escorrendo.
   const hx=necroPW/2,hy=128;
   g.save();g.translate(hx,hy);g.rotate(-.12);
   g.fillStyle=nkCol(necroBlood,.78);g.beginPath();g.ellipse(0,8,22,25,0,0,TAU);g.fill();
   for(const [dx,len,a] of [[-17,30,-.28],[-6,38,-.08],[6,40,.06],[17,33,.22]]){g.save();g.translate(dx,-10);g.rotate(a);g.beginPath();g.ellipse(0,-len/2,5.2,len/2+2,0,0,TAU);g.fill();g.restore()}
   g.save();g.translate(-22,12);g.rotate(-1.05);g.beginPath();g.ellipse(0,-14,5.5,15,0,0,TAU);g.fill();g.restore();
   for(const [dx,len] of [[-8,28],[4,44],[14,22]])nkRect(g,dx,24,2.4,len,necroBlood,.7);
   g.restore();
   for(let k=0;k<16;k++)nkDot(g,hx-50+rnd()*100,hy+34+rnd()*44,.8+rnd()*2,necroBlood,.65);
   nkText(g,'Larga isto.',necroPW/2,206,8,necroInk,'center');
   nkText(g,'Não lê em voz alta.',necroPW/2,217,8,necroInk,'center');
   nkText(g,'— Pe. Anselmo, capela da Vila Víbora',necroPW/2,234,8,necroInk2,'center');
 },
 // Folha de rosto com o selo: a serpente que come o próprio rabo, com um olho no meio.
 (g)=>{
   nkText(g,'NECRONOMICON',necroPW/2,34,16,necroInk,'center');
   nkText(g,'SERPENTIS',necroPW/2,54,16,necroBlood,'center');
   nkText(g,'o Livro das Escamas',necroPW/2,76,8,necroInk2,'center');
   const cx=necroPW/2,cy=146;
   nkSnake(g,nkSnakePath(40,t=>[cx+Math.cos(-t*TAU*.92+1.4)*44,cy+Math.sin(-t*TAU*.92+1.4)*44]),{thick:5,tint:'6a7a48',head:1.4,tongue:false,taper:false});
   for(let k=0;k<12;k++){const a=k*TAU/12;nkLine(g,[[cx+Math.cos(a)*30,cy+Math.sin(a)*30],[cx+Math.cos(a)*34,cy+Math.sin(a)*34]],necroInk,1,.8)}
   nkDot(g,cx,cy,15,necroInk);nkDot(g,cx,cy,13,'e8d8a8');nkDot(g,cx,cy,9,'c9a048');nkRect(g,cx-1.5,cy-9,3,18,necroInk);
   nkText(g,'escrito em sangue pela',necroPW/2,206,8,necroInk,'center');
   nkText(g,'casa do Conde',necroPW/2,217,8,necroInk,'center');
   nkText(g,'no ano da primeira muda',necroPW/2,236,8,necroInk2,'center');
 },
 // I · A Mãe das Escamas
 (g)=>{
   let y=nkTitle(g,'I','A Mãe das Escamas',24);
   y=nkPara(g,'Antes da vila, antes da estrada, havia o ninho. Debaixo do morro dorme a Mãe das Escamas, mais velha que o rio.',18,y,necroPW-36);
   y=nkPara(g,'Ela não morre: ela troca de pele. Cada pele que larga vira uma cria, e cada cria leva um pedaço da fome dela.',18,y+6,necroPW-36);
   y=nkPara(g,'Quem dá sangue à Mãe ganha anos. Quem dá muito sangue ganha séculos.',18,y+6,necroPW-36);
   y=nkPara(g,'Por isso as crias sobem quando a lua enche. Vêm buscar o que é dela.',18,y+6,necroPW-36);
   nkPageNo(g,1);
 },
 (g,rnd)=>{
   nkFrame(g,16,22,necroPW-32,198);
   nkRect(g,17,23,necroPW-34,196,'2a1c12');
   for(let k=0;k<6;k++){const yy=60+k*26;nkSnake(g,nkSnakePath(30,t=>[10+t*(necroPW-20),yy+Math.sin(t*9+k*1.7)*10]),{thick:6+k,tint:k%2?'3a3424':'4a4230',tongue:false,head:.8,taper:false,eye:'2a1c12'})}
   const cx=necroPW/2,cy=118;
   nkPoly(g,[[cx-60,cy],[cx,cy-30],[cx+60,cy],[cx,cy+30]],necroInk);nkPoly(g,[[cx-54,cy],[cx,cy-25],[cx+54,cy],[cx,cy+25]],'c9a048');
   for(let k=0;k<30;k++){const a=rnd()*TAU,r=10+rnd()*20;nkLine(g,[[cx+Math.cos(a)*8,cy+Math.sin(a)*6],[cx+Math.cos(a)*r,cy+Math.sin(a)*r*.6]],'8a6020',1,.6)}
   nkPoly(g,[[cx-5,cy-24],[cx+5,cy-24],[cx+3,cy+24],[cx-3,cy+24]],'0a0604');
   nkText(g,'Ela abre um olho a cada cem anos.',necroPW/2,232,8,necroInk2,'center');
   nkPageNo(g,2);
 },
 // II · A Casa do Conde
 (g)=>{
   let y=nkTitle(g,'II','A Casa do Conde',24);
   y=nkPara(g,'O Conde chegou num navio sem nome e subiu o morro a pé. Fez o pacto na primeira noite: a vila seria o pasto da Mãe, e ele viveria enquanto o castelo tivesse sangue.',18,y,necroPW-36);
   y=nkPara(g,'Teve uma esposa e quatro filhas: Mirela, Lívia, Dora e Ágata.',18,y+6,necroPW-36);
   y=nkPara(g,'Uma das filhas tentou queimar este livro. O fogo pegou nela antes de pegar nas páginas, e a mãe pagou pelo que ela fez. Desde então as três irmãs velam o caixão, e a quarta dá as costas.',18,y+6,necroPW-36);
   y=nkPara(g,'A caçula nasceu depois de tudo, e nunca envelheceu.',18,y+6,necroPW-36);
   nkPageNo(g,3);
 },
 (g,rnd)=>{
   nkFrame(g,16,22,necroPW-32,128);
   nkRect(g,17,23,necroPW-34,126,'1e1828');
   nkDot(g,150,48,13,'e8dcb0');nkDot(g,155,45,11,'1e1828');
   for(let k=0;k<26;k++)nkRect(g,20+rnd()*170,26+rnd()*60,1,1,'e8dcb0');
   nkPoly(g,[[17,148],[60,104],[94,112],[124,90],[160,110],[196,104],[196,148]],'120e18');
   // Castelo: torres com telhado em ponta e janelas acesas.
   for(const [x,w,h] of [[78,16,46],[96,30,34],[128,14,56],[144,22,30]]){nkRect(g,x,112-h,w,h+4,'2a2232');nkPoly(g,[[x-2,112-h],[x+w/2,112-h-12],[x+w+2,112-h]],'2a2232');nkRect(g,x+w/2-1,112-h+8,2,4,'c9a048')}
   for(let k=0;k<5;k++){const x=40+k*28+rnd()*8,y=40+rnd()*30;nkPoly(g,[[x-5,y],[x,y+2],[x+5,y],[x,y-1]],'0a0810')}
   // Retrato da família: o Conde, a esposa e as quatro filhas (uma de costas).
   nkFrame(g,26,162,necroPW-52,70);
   const fig=(x,h,col,back)=>{nkDot(g,x,190-h*.5,4,back?'2a1c12':'e8d8c0');nkPoly(g,[[x-6,226],[x-4,192-h*.4],[x+4,192-h*.4],[x+6,226]],col);if(!back)for(const dx of [-1.5,1.5])nkRect(g,x+dx-.5,189-h*.5,1,1,necroBlood)};
   fig(58,20,'2a1418');fig(78,14,'5a2a3a');[100,116,132,148].forEach((x,i)=>fig(x,8,i===1?'3a2a2a':'6a3a4a',i===1));fig(166,4,'7a3a4a');
   nkText(g,'a casa do Conde, antes da primeira muda',necroPW/2,238,8,necroInk2,'center');
   nkPageNo(g,4);
 },
 // III · As Crias (bestiário, parte 1)
 (g)=>{
   let y=nkTitle(g,'III','As Crias',12)-2;
   const entry=(name,text,tint,opt={})=>{
     nkFrame(g,16,y,62,40);
     nkSnake(g,nkSnakePath(14,t=>[22+t*48,y+26+Math.sin(t*7)*6]),{thick:4.2,tint,...opt});
     nkCaption(g,name,text,86,y+2,necroPW-104);y+=51;
   };
   entry('Jiboia','A mais comum. Lenta, teimosa. Morde e não larga.','8ab060');
   entry('Cuspidora','Pequena e azul. Cospe de longe o que a Mãe digeriu.','69a0d0',{thick:3.4});
   entry('Couraçada','Escama de casco. Pede muito chumbo pra cair.','9a80b8',{plates:true,thick:5});
   entry('Saltante','Amarela. Se enrola antes de pular.','d8b048',{spots:'8a6a20'});
   nkPageNo(g,5);
 },
 (g)=>{
   let y=22;
   const entry=(name,text,tint,opt={},draw)=>{
     nkFrame(g,16,y,62,40);
     if(draw)draw(y);else nkSnake(g,nkSnakePath(14,t=>[22+t*48,y+26+Math.sin(t*7)*6]),{thick:4.2,tint,...opt});
     nkCaption(g,name,text,86,y+2,necroPW-104);y+=58;
   };
   entry('Creeper','Verde-musgo e rápida. Quando chega perto, estoura.','4a6a40',{thick:3.2},yy=>{
     nkSnake(g,nkSnakePath(14,t=>[22+t*40,yy+26+Math.sin(t*7)*5]),{thick:3.2,tint:'4a6a40'});
     for(let k=0;k<8;k++){const a=k*TAU/8;nkLine(g,[[66+Math.cos(a)*3,yy+20+Math.sin(a)*3],[66+Math.cos(a)*8,yy+20+Math.sin(a)*8]],necroBlood,1)}});
   entry('Vermelha','Na noite de sangue ela fica furiosa e vem com as outras.','a83028',{thick:4.6});
   entry('Radioativa','Bebeu do lodo da usina. Onde passa, o chão queima.','98c040',{},yy=>{
     for(let k=0;k<6;k++)nkDot(g,24+k*8,yy+34,2.5,'98c040',.6);
     nkSnake(g,nkSnakePath(14,t=>[22+t*48,yy+24+Math.sin(t*7)*6]),{thick:4.6,tint:'98c040',eye:'e8ff80'})});
   entry('Vampira','Cria do castelo. Bebe de quem morde.','5a2a3a',{fangs:true,eye:'ff4040'});
   nkPageNo(g,6);
 },
 (g)=>{
   let y=22;
   nkFrame(g,16,y,necroPW-32,92);
   nkHatch(g,17,y+1,necroPW-34,90,4,.25);
   // (1.36) desenho refeito: uma Encapuzada grande de pé, com o capuz em sino, a boca do capuz escura e a faixa
   // nos olhos, e duas mais atrás, apagadas, como no jogo
   nkHooded(g,50,y+84,.58,true);nkHooded(g,164,y+82,.62,true);nkHooded(g,104,y+86,.86,false);
   y+=100;
   nkText(g,'As Encapuzadas',18,y,16,necroInk);y+=22;
   y=nkPara(g,'As primeiras. Foram levadas pra cripta com capuz, pra não verem a luz, e a vila trancou tudo e esqueceu delas.',18,y,necroPW-36);
   y=nkPara(g,'Cegas, mas sentem a luz no rosto, e não são surdas. Quando morrem, viram cristal e depois pó.',18,y+6,necroPW-36);
   nkPageNo(g,7);
 },
 // IV · As que Guardam (chefes)
 (g)=>{
   let y=nkTitle(g,'IV','As que Guardam',18);
   nkFrame(g,16,y,necroPW-32,112);
   nkSnake(g,nkSnakePath(34,t=>[30+t*120,y+96-t*50+Math.sin(t*8)*10]),{thick:8,tint:'c8a040',hood:'9a7a28',head:1.3});
   const hx=150,hy=y+40;for(let k=0;k<5;k++)nkPoly(g,[[hx-10+k*5,hy-12],[hx-8+k*5,hy-22],[hx-6+k*5,hy-12]],'c9a048');
   y+=122;
   nkText(g,'A Naja Rainha',18,y,16,necroInk);y+=22;
   nkPara(g,'A primeira filha da Mãe. Abre o capelo e chama as outras. Leva no ventre o primeiro pedaço da chave.',18,y,necroPW-36);
   nkPageNo(g,8);
 },
 (g)=>{
   let y=22;
   nkFrame(g,16,y,necroPW-32,96);
   const cx=80,cy=y+60;
   nkSnake(g,nkSnakePath(40,t=>[cx+Math.cos(t*TAU*1.6)*(36-t*22),cy+Math.sin(t*TAU*1.6)*(20-t*12)]),{thick:7,tint:'d8b048',spots:'8a6a20',head:1.3});
   for(let k=0;k<5;k++){const x=134+k*11,yy=y+70-(k%2)*12;nkSnake(g,nkSnakePath(8,t=>[x+t*9,yy+Math.sin(t*6)*3]),{thick:2.2,tint:'e8c860',tongue:false})}
   for(const x of [120,170])nkLine(g,[[x,y+90],[x+6,y+84],[x+12,y+90]],necroInk,1,.7);
   y+=106;
   nkText(g,'A Mãe-Saltante',18,y,16,necroInk);y+=22;
   y=nkPara(g,'Pare em ninhada. Cada salto dela sacode a terra, e a ninhada vem atrás.',18,y,necroPW-36);
   y+=10;
   nkFrame(g,16,y,62,40);
   const cy2=y+22;nkPoly(g,[[20,cy2+4],[40,cy2-6],[66,cy2-4],[74,cy2+2],[66,cy2+8],[40,cy2+10]],necroInk);nkPoly(g,[[22,cy2+4],[40,cy2-4],[64,cy2-2],[72,cy2+2],[64,cy2+6],[40,cy2+8]],'7a9a40');
   for(let k=0;k<6;k++)nkRect(g,30+k*6,cy2-7,3,3,'4a5a28');for(const x of [34,56])nkRect(g,x,cy2+9,3,5,necroInk);nkDot(g,66,cy2-2,1.2,'e8ff80');
   for(let k=0;k<5;k++)nkLine(g,[[24+k*10,y+2],[22+k*10,y+10]],'98c040',1,.8);
   nkCaption(g,'O Crocodilo do Lodo','Comeu tanta cria que virou uma. Do alto, chove ácido.',86,y+2,necroPW-104);
   nkPageNo(g,9);
 },
 (g)=>{
   let y=22;
   nkFrame(g,16,y,necroPW-32,78);
   nkSnake(g,nkSnakePath(30,t=>[26+t*130,y+64-t*28+Math.sin(t*7)*7]),{thick:7,tint:'9a7a8a',brain:true,head:1.4});
   for(let k=0;k<6;k++){const a=k*.5-1.2;nkLine(g,[[170,y+26],[170+Math.cos(a)*18,y+26+Math.sin(a)*18]],'d89aa8',1,.6)}
   y+=86;
   nkText(g,'A Cobra-Cérebro',18,y,16,necroInk);y+=22;
   y=nkPara(g,'A Mãe pensou demais numa cria só. Ela pensa por todas, e as outras obedecem.',18,y,necroPW-36);
   y+=6;
   nkFrame(g,16,y,necroPW-32,54);
   nkSnake(g,nkSnakePath(30,t=>[26+t*150,y+44-Math.sin(t*3.1)*22]),{thick:6.5,tint:'7a7468',plates:true,head:1.5,eye:'ff6030'});
   for(const x of [40,182])nkPoly(g,[[x-5,y+52],[x,y+36],[x+5,y+52]],'5a5248');
   nkLine(g,[[180,y+22],[196,y+26],[200,y+22]],necroBlood,1.5);
   y+=60;
   nkCaption(g,'O Guardião da Cripta','Não dorme. Quem dorme por ele são os totens.',18,y,necroPW-36);
   nkPageNo(g,10);
 },
 (g,rnd)=>{
   let y=nkTitle(g,'V','Os Demônios',18);
   nkFrame(g,16,y,72,58);
   nkRect(g,24,y+18,54,32,'3a3028');nkRect(g,28,y+22,30,24,'2a2018');for(let k=0;k<5;k++)nkLine(g,[[30,y+24+k*4],[56,y+24+k*4]],'5a4a38',1);
   nkDot(g,68,y+30,5,'5a4a38');nkLine(g,[[60,y+18],[74,y+4]],necroInk,1.4);
   nkPoly(g,[[32,y+40],[54,y+40],[50,y+46],[36,y+46]],necroBlood);for(let k=0;k<5;k++)nkRect(g,34+k*4,y+40,2,3,'f0e8d8');
   nkCaption(g,'A Imitadora','Ninguém viu. Fala no rádio com a voz de quem já morreu, e às vezes com a tua.',96,y+2,necroPW-114);
   y+=72;
   nkFrame(g,16,y,72,70);
   nkPoly(g,[[30,y+68],[40,y+26],[64,y+26],[74,y+68]],'2a1420');nkDot(g,52,y+20,9,'e8dcd0');
   for(const dx of [-3,3])nkRect(g,52+dx-1,y+18,2,2,'c01818');nkLine(g,[[48,y+26],[48,y+30]],necroBlood,1);
   for(const s of [-1,1])nkLine(g,[[52+s*12,y+36],[52+s*22,y+48],[52+s*26,y+46]],'e8dcd0',1.4);
   nkCaption(g,'A Filha','A caçula do Conde. Garras compridas e um diário de capa vermelha. Guarda o que o pai mais teme.',96,y+2,necroPW-114);
   y+=84;
   for(let k=0;k<14;k++)nkDot(g,30+rnd()*150,y+rnd()*30,1+rnd()*2,necroBlood,.6);
   nkPageNo(g,11);
 },
 (g)=>{
   let y=22;
   nkFrame(g,16,y,necroPW-32,118);
   nkRect(g,17,y+1,necroPW-34,116,'2a1c18');
   // O Conde de capa, e atrás dele a sombra do dragão abrindo as asas.
   nkPoly(g,[[20,y+90],[60,y+30],[96,y+60],[106,y+20],[116,y+60],[150,y+30],[194,y+90],[150,y+70],[106,y+96],[64,y+70]],'4a1820',.85);
   for(let k=0;k<6;k++)nkLine(g,[[106,y+60],[24+k*34,y+88]],'2a0a10',1,.6);
   nkPoly(g,[[84,y+116],[96,y+54],[118,y+54],[130,y+116]],'0e0a0c');nkPoly(g,[[80,y+116],[90,y+58],[106,y+66],[94,y+116]],necroBlood);nkPoly(g,[[134,y+116],[124,y+58],[108,y+66],[120,y+116]],necroBlood);
   nkDot(g,107,y+46,9,'e8dcd0');for(const dx of [-3,3])nkRect(g,107+dx-1,y+44,2,2,'ff2020');nkPoly(g,[[98,y+40],[107,y+34],[116,y+40],[107,y+37]],'0e0a0c');
   y+=126;
   nkText(g,'O Conde',18,y,16,necroInk);y+=22;
   y=nkPara(g,'Quando a pele dele racha, sai o dragão cheio de veias. Chumbo não mata o Conde.',18,y,necroPW-36);
   y=nkPara(g,'Só a prata. E a prata ele guarda perto de si, no alto, onde ninguém sobe.',18,y+6,necroPW-36);
   nkPageNo(g,12);
 },
 // VI · O Ritual de Sangue
 (g)=>{
   let y=nkTitle(g,'VI','O Ritual de Sangue',18);
   y=nkPara(g,'Sangue chama sangue. Quem quiser entrar na casa do Conde, que traga as almas pra dentro do círculo.',18,y,necroPW-36);
   y=nkPara(g,'Mata dentro do círculo. Cada alma que entra acende uma runa.',18,y+6,necroPW-36);
   y=nkPara(g,'Quando o círculo fechar, o portão abre.',18,y+6,necroPW-36,8,necroBlood);
   const cx=necroPW/2,cy=y+54;
   for(let k=0;k<36;k++){const a=k*TAU/36;nkDot(g,cx+Math.cos(a)*41,cy+Math.sin(a)*41,2.3,necroBlood,.85)}
   for(let k=0;k<5;k++){const a=-Math.PI/2+k*TAU*2/5,b=-Math.PI/2+(k+1)*TAU*2/5;nkLine(g,[[cx+Math.cos(a)*36,cy+Math.sin(a)*36],[cx+Math.cos(b)*36,cy+Math.sin(b)*36]],necroBlood,1.4,.8)}
   for(let k=0;k<8;k++){const a=k*TAU/8+TAU/16,x=cx+Math.cos(a)*51,yy=cy+Math.sin(a)*49;nkLine(g,[[x-3,yy-4],[x,yy+4],[x+3,yy-4]],necroInk,1.2);nkRect(g,x-.5,yy-6,1,3,necroInk)}
   nkSnake(g,nkSnakePath(24,t=>[cx-26+t*52,cy+Math.sin(t*8)*6]),{thick:3.6,tint:'8a1820',tongue:true});
   nkPageNo(g,13);
 },
 // Fim: as páginas arrancadas.
 (g,rnd)=>{
   for(let k=0;k<6;k++){const x=8+k*4;nkPoly(g,[[x,20],[x+3,20+rnd()*6],[x+2,necroPH-30],[x-1,necroPH-30]],'c8b088',.8)}
   nkText(g,'As últimas folhas foram',necroPW/2,110,8,necroInk2,'center');
   nkText(g,'arrancadas.',necroPW/2,121,8,necroInk2,'center');
   nkText(g,'No toco, alguém escreveu:',necroPW/2,140,8,necroInk2,'center');
   nkText(g,'"ela ainda está com fome"',necroPW/2,160,8,necroBlood,'center');
   for(let k=0;k<10;k++)nkDot(g,80+rnd()*60,190+rnd()*40,1+rnd()*2,necroBlood,.5);
 }
];

// ---- Capa (livro fechado): pele costurada, um rosto de serpente e dentes de metal na borda ----
function necroCover(){
 const c=document.createElement('canvas');c.width=230;c.height=280;const g=c.getContext('2d');const rnd=necroRng(3);
 nkRect(g,0,0,230,280,'2a1a14');nkRect(g,6,6,218,268,'6a4a3a');
 for(let k=0;k<500;k++)nkRect(g,6+rnd()*218,6+rnd()*268,1+rnd()*2,1,rnd()<.5?'5a3a2c':'7a5848',.7);
 for(let k=0;k<7;k++){const y=30+rnd()*220,x=20+rnd()*60;nkLine(g,[[x,y],[x+20+rnd()*40,y+rnd()*20-10]],'4a2a20',1,.7)}
 // Costuras em cruz.
 for(const pts of [[[26,40],[80,90],[70,150]],[[200,60],[170,120],[196,200]],[[60,220],[120,250],[180,236]]]){nkLine(g,pts,'3a2018',1.4);
   for(let i=0;i<pts.length-1;i++){const [ax,ay]=pts[i],[bx,by]=pts[i+1];for(let t=.1;t<1;t+=.18){const x=ax+(bx-ax)*t,y=ay+(by-ay)*t,nx=-(by-ay),ny=bx-ax,l=Math.hypot(nx,ny);nkLine(g,[[x-nx/l*4,y-ny/l*4],[x+nx/l*4,y+ny/l*4]],'c8b088',1)}}}
 // Rosto: olho de pupila em fenda, narinas e a boca costurada.
 const cx=115,cy=126;
 nkPoly(g,[[cx-46,cy],[cx,cy-26],[cx+46,cy],[cx,cy+26]],'3a2018');nkPoly(g,[[cx-40,cy],[cx,cy-21],[cx+40,cy],[cx,cy+21]],'c9a048');
 nkPoly(g,[[cx-4,cy-20],[cx+4,cy-20],[cx+2,cy+20],[cx-2,cy+20]],'0a0604');nkDot(g,cx+12,cy-8,3,'f0e0a0');
 for(const dx of [-8,8])nkDot(g,cx+dx,cy+48,2.5,'2a1410');
 nkLine(g,[[cx-34,cy+70],[cx-12,cy+76],[cx+12,cy+76],[cx+34,cy+70]],'2a1410',2);
 for(let k=-3;k<=3;k++)nkLine(g,[[cx+k*9,cy+66],[cx+k*9,cy+80]],'c8b088',1);
 // Dentes de metal e cantoneiras enferrujadas.
 for(let x=14;x<220;x+=10){nkPoly(g,[[x,6],[x+5,16],[x+10,6]],'8a8478');nkPoly(g,[[x,274],[x+5,264],[x+10,274]],'8a8478')}
 for(const [x,y] of [[6,6],[194,6],[6,244],[194,244]]){nkRect(g,x,y,30,30,'5a4a3a');nkRect(g,x+3,y+3,24,24,'7a6a52');nkDot(g,x+15,y+15,3,'3a2a20')}
 nkRect(g,224,110,6,60,'5a4a3a');nkRect(g,218,124,12,32,'7a6a52');
 return c;
}

function necroBuild(){
 necroCache={cover:necroCover(),pages:necroPagesDef.map((fn,i)=>{const p=necroPaper(i*31+5,i%2?1:-1);fn(p.g,p.rnd);return p.c})};
}
const necroSpreads=()=>Math.ceil(necroPagesDef.length/2);

// ---- Tela do livro ----
function necroEnsureDom(){
 if($('necro'))return;
 document.body.insertAdjacentHTML('beforeend','<div id="necro" hidden aria-hidden="true"><canvas id="necroCv" width="'+necroW+'" height="'+necroH+'"></canvas><div id="necroBar"><button type="button" data-n="prev" aria-label="Página anterior">‹</button><span id="necroPg"></span><button type="button" data-n="next" aria-label="Próxima página">›</button><button type="button" data-n="close" aria-label="Fechar o livro">✕</button></div></div>');
 $('necro').addEventListener('pointerdown',e=>{
   if(!necro)return;e.preventDefault();e.stopPropagation();
   const act=e.target.closest('[data-n]')?.dataset.n;
   if(act==='close')necroClose();else if(act==='prev')necroTurn(-1);else if(act==='next')necroTurn(1);
   else necroTurn(e.clientX<innerWidth/2?-1:1);
 });
}
function necroFlipSound(dir){
 if(muted)return;
 try{audio??=new AudioContext();const t=audio.currentTime;noiseBurst(t,.22,'bandpass',dir>0?2600:2000,900,.05,.7,.04);noiseBurst(t+.12,.16,'highpass',3800,2400,.025,.5,.02);thump(t+.2,140,90,.08,.03)}catch{}
}
function necroOpen(onClose){
 if(necro)return;
 necroEnsureDom();
 document.fonts.load('8px "Vibora Pixel"').finally(()=>{
   if(necro)return;
   necroBuild();
   necro={spread:-1,flip:null,onClose,read:new Set(),t0:performance.now()};
   held=touchFire=false;keys={};aimed=false;
   $('necro').hidden=false;$('necro').setAttribute('aria-hidden','false');document.body.classList.add('necro-open');
   necroFlipSound(1);sound(70,.8,'sawtooth');
   setTimeout(()=>{if(necro&&necro.spread<0)necroTurn(1)},650);
   requestAnimationFrame(necroFrame);
 });
}
function necroClose(){
 if(!necro)return;
 const done=necro.onClose;necro=null;
 $('necro').hidden=true;$('necro').setAttribute('aria-hidden','true');document.body.classList.remove('necro-open');
 keys={};held=false;sound(60,.4,'triangle');
 done?.();
}
function necroTurn(dir){
 if(!necro||necro.flip)return;
 const to=necro.spread+dir;
 if(to<-1)return;
 if(to>=necroSpreads()){necroClose();return}
 necro.flip={from:necro.spread,to,dir,t:performance.now()};
 necroFlipSound(dir);
}
// Desenha um lado aberto (ou a capa, quando spread é -1).
function necroSpreadImgs(s){
 if(s<0)return null;
 return [necroCache.pages[s*2]??null,necroCache.pages[s*2+1]??null];
}
function necroDrawBase(g,open=1){
 // Mesa escura e a capa de couro aberta por baixo das folhas (o lado esquerdo só aparece com a capa aberta).
 nkRect(g,0,0,necroW,necroH,'0c0808');
 const lw=Math.round((necroPW+12)*Math.max(0,-Math.cos(open*Math.PI)));
 if(lw>0){nkRect(g,necroW/2-lw-3,necroPY-8,lw+3,necroPH+16,'2a1a14');nkRect(g,necroW/2-lw+1,necroPY-5,lw-1,necroPH+10,'5a3a2c')}
 nkRect(g,necroW/2,necroPY-8,necroPW+15,necroPH+16,'2a1a14');nkRect(g,necroW/2,necroPY-5,necroPW+11,necroPH+10,'5a3a2c');
 nkRect(g,necroW/2-3,necroPY-8,6,necroPH+16,'1a100c');
}
function necroFrame(){
 if(!necro)return;
 const cv=$('necroCv'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 const f=necro.flip,now=performance.now();
 let k=f?Math.min(1,(now-f.t)/(480*(window.necroSlow||1))):1;
 if(f&&k>=1){necro.spread=f.to;necro.flip=null;necro.read.add(f.to)}
 const cur=necro.flip?necro.flip.from:necro.spread;
 nkRect(g,0,0,necroW,necroH,'0c0808');
 if(!necro.flip&&necro.spread<0){necroDrawCover(g,1);}
 else if(necro.flip&&(necro.flip.from<0||necro.flip.to<0)){
   // Capa abrindo (ou fechando): a capa gira pela lombada.
   const opening=necro.flip.to>=0,e=easeMotion(k),open=opening?e:1-e;
   necroDrawBase(g,open);const r=necroCache.pages[1];if(r)g.drawImage(r,necroRX,necroPY);
   necroDrawCover(g,Math.cos(open*Math.PI));
 }else{
   const [l,r]=necroSpreadImgs(cur);
   necroDrawBase(g,1);
   if(!necro.flip){if(l)g.drawImage(l,necroLX,necroPY);if(r)g.drawImage(r,necroRX,necroPY)}
   else{
     const {from,to,dir}=necro.flip,[nl,nr]=necroSpreadImgs(to),e=easeMotion(k);
     // Por baixo: o lado que fica parado e o que vai aparecer.
     if(dir>0){if(l)g.drawImage(l,necroLX,necroPY);if(nr)g.drawImage(nr,necroRX,necroPY)}
     else{if(nl)g.drawImage(nl,necroLX,necroPY);if(r)g.drawImage(r,necroRX,necroPY)}
     // A folha virando: primeiro encolhe sobre a lombada, depois abre do outro lado com a página nova.
     const spine=necroW/2,half=e<.5,w=Math.max(1,Math.round(necroPW*Math.abs(Math.cos(e*Math.PI)))),lift=Math.round(Math.sin(e*Math.PI)*10);
     const img=dir>0?(half?r:nl):(half?l:nr),onRight=dir>0?half:!half;
     if(img){
       const x=onRight?spine+2:spine-2-w;
       g.drawImage(img,x,necroPY-lift,w,necroPH+lift*2);
       g.fillStyle=`rgba(20,10,4,${.35*Math.sin(e*Math.PI)})`;g.fillRect(x,necroPY-lift,w,necroPH+lift*2);
       g.fillStyle=`rgba(0,0,0,${.25*Math.sin(e*Math.PI)})`;g.fillRect(onRight?x+w:x-8,necroPY,8,necroPH);
     }
   }
 }
 const total=necroSpreads(),s=necro.flip?necro.flip.to:necro.spread;
 $('necroPg').textContent=s<0?'NECRONOMICON':(s+1)+' / '+total;
 requestAnimationFrame(necroFrame);
}
// A capa gira pela lombada: de frente fica à direita; virada, mostra por dentro a primeira página, à esquerda.
function necroDrawCover(g,scaleX){
 const c=necroCache.cover,w=Math.max(1,Math.round(c.width*Math.abs(scaleX))),y=Math.round((necroH-c.height)/2);
 if(scaleX>=0){g.drawImage(c,necroW/2,y,w,c.height);if(scaleX<.98){g.fillStyle=`rgba(0,0,0,${.4*(1-scaleX)})`;g.fillRect(necroW/2,y,w,c.height)}}
 else{const l=necroCache.pages[0],pw=Math.max(1,Math.round(necroPW*-scaleX));g.drawImage(l,necroW/2-2-pw,necroPY,pw,necroPH);g.fillStyle=`rgba(20,10,4,${.4*(1+scaleX)})`;g.fillRect(necroW/2-2-pw,necroPY,pw,necroPH)}
}

// ---- Teclas, mouse e o resto do jogo parado enquanto o livro está aberto ----
function installNecroHooks(wrapG){
 window.addEventListener('keydown',e=>{
   if(!necro)return;
   e.preventDefault();e.stopImmediatePropagation();
   if(e.repeat)return;
   if(['ArrowRight','KeyD','Space','Enter'].includes(e.code))necroTurn(1);
   else if(['ArrowLeft','KeyA','Backspace'].includes(e.code))necroTurn(-1);
   else if(['KeyE','Escape','KeyQ','Tab','KeyI'].includes(e.code))necroClose();
 },true);
 window.addEventListener('keyup',e=>{if(necro){e.stopImmediatePropagation()}},true);
 window.addEventListener('mousedown',e=>{if(!necro||e.target.closest?.('#necro'))return;e.preventDefault();e.stopImmediatePropagation();necroTurn(e.button===2?-1:1)},true);
 wrapG('update',orig=>function(){if(necro)return;return orig.apply(this,arguments)});
 wrapG('look',orig=>function(){if(necro)return;return orig.apply(this,arguments)});
 wrapG('setMode',orig=>function(m){if(necro&&m!=='live')necroClose();return orig.apply(this,arguments)});
}

// ---- O livro no chão do adro (3D) ----
// Fechado, meio torto, numa poça de sangue seco, com duas velas derretidas do lado.
function scDrawNecroBook(x,z){
 ground(x,z,1.6,1.2,'2a0608',.012);ground(x+.3,z-.2,.7,.5,'3a080c',.014);
 const y=.02,w=.62,d=.8,th=.11;
 box(x,y,z,w,th,d,'4a3026');box(x-.01,y+.015,z,w-.06,th-.03,d-.04,'d8c8a0');box(x,y+th,z,w,.012,d,'4a3026');
 box(x-w/2,y,z,.05,th+.015,d,'2e1c16');
 // Rosto na capa: olho dourado de pupila em fenda, boca costurada e dentes de metal na borda.
 const t=y+th+.014;
 face([[x-.16,t,z+.06],[x,t,z+.17],[x+.16,t,z+.06],[x,t,z-.05]],'3a2018',1);
 face([[x-.12,t+.002,z+.06],[x,t+.002,z+.14],[x+.12,t+.002,z+.06],[x,t+.002,z-.02]],'c9a048',1);
 face([[x-.012,t+.004,z+.13],[x+.012,t+.004,z+.13],[x+.008,t+.004,z-.01],[x-.008,t+.004,z-.01]],'0a0604',1);
 box(x,t,z-.2,.26,.004,.02,'2a1410');for(let k=-3;k<=3;k++)box(x+k*.036,t+.002,z-.2,.008,.004,.06,'c8b088');
 for(let k=0;k<6;k++){const zz=z-d/2+.07+k*.13;face([[x+w/2,y+th,zz],[x+w/2+.04,y+th*.5,zz+.04],[x+w/2,y+.01,zz+.08]],'8a8478',1)}
 for(const [dx,dz] of [[-w/2+.04,-d/2+.04],[w/2-.04,-d/2+.04],[-w/2+.04,d/2-.04],[w/2-.04,d/2-.04]])box(x+dx,y+th,z+dz,.08,.02,.08,'5a4a3a');
 const glow=.5+.5*Math.sin(clock*2.3);
 face([[x-.1,t+.006,z+.06],[x,t+.006,z+.12],[x+.1,t+.006,z+.06],[x,t+.006,z]],'ffd060',.15+.2*glow);
 for(const [cx,cz,h] of [[x+.62,z-.3,.22],[x-.55,z+.42,.14]]){box(cx,0,cz,.09,h,.09,'e8dcc0');box(cx,h,cz,.012,.04,.012,'1a1410');blob(cx,h+.07,cz,.025,.05+.01*Math.sin(clock*12+cx),.025,'ffb040',5,2);ground(cx,cz,.2,.2,'d8ccb0',.016)}
}
