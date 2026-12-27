// (1.37.1) Renderiza a cabeça da cobra do jogo de frente, com o próprio modelo (snake() de enemies/snakes.js,
// a jiboia verde do menu), num PNG grande e transparente. O tools/snake_icon.py transforma esse PNG no ícone
// do menu e nos favicons, em pixel art.
// Uso, com o jogo servido em http://localhost:8000/:
//   node tools/snake-icon-render.js http://localhost:8000/ cabeca.png
//   py tools/snake_icon.py cabeca.png
// Precisa do Playwright (npm i -D playwright; npx playwright install chromium). HISS_CHROMIUM troca o navegador.
const fs=require('fs');
let chromium;try{({chromium}=require('playwright'))}catch{({chromium}=require('/opt/node-tools/node_modules/playwright'))}
(async()=>{
 const url=process.argv[2]||'http://localhost:8000/',out=process.argv[3]||'cabeca.png';
 const launch={headless:true,args:['--no-sandbox']};if(process.env.HISS_CHROMIUM)launch.executablePath=process.env.HISS_CHROMIUM;
 const browser=await chromium.launch(launch),page=await browser.newPage({viewport:{width:600,height:400}});
 await page.goto(url);await page.waitForTimeout(1000);
 const data=await page.evaluate(()=>{
  // Uma jiboia parada na origem; as faces que snake() desenha vão pra uma lista nossa em vez da tela.
  const e={...mascots[0],x:0,z:0,heading:0,type:0,phase:0,hp:10,maxHp:10,spawnAt:-99,walk:0,speed:0};
  const saved=layer,faces=[];layer=faces;let P;
  try{P=parts(e);snake(e)}finally{layer=saved}
  // A frente da cabeça é a direção do heading (com phase 0 o rosto fica bem no meio, sem balanço).
  const h=P.h,fx=Math.sin(e.heading),fz=Math.cos(e.heading);
  // Só a cabeça e o rosto (olhos, bochechas, boca, língua), sem o pescoço e o corpo atrás.
  const sc=P.s,inHead=q=>((q[0]-h[0])/(.62*sc))**2+((q[1]-h[1])/(.47*sc))**2+((q[2]-h[2])/(.57*sc))**2<=1.06;
  const front=q=>((q[0]-h[0])*fx+(q[2]-h[2])*fz)>.05*sc;
  const keep=faces.filter(fc=>fc.v.every(inHead)||fc.v.every(q=>front(q)&&Math.abs(q[1]-h[1])<.5*sc&&Math.hypot(q[0]-h[0],q[2]-h[2])<.9*sc));
  // Câmera de frente, na altura da cabeça e longe (quase sem perspectiva); pinta do fundo pra frente.
  const S=512,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');
  const D=6,cam=[h[0]+fx*D,h[1]+.05,h[2]+fz*D],rx=fz,rz=-fx,f=S*3.6;
  const pr=q=>{const d=[q[0]-cam[0],q[1]-cam[1],q[2]-cam[2]];const z=-(d[0]*fx+d[2]*fz);return [S/2+(d[0]*rx+d[2]*rz)*f/z,S/2-d[1]*f/z,z]};
  const list=keep.map(fc=>{const v=fc.v.map(pr);return {v,d:v.reduce((a,q)=>a+q[2],0)/v.length,c:fc.col}}).sort((a,b)=>b.d-a.d);
  for(const q of list){const c=q.c;g.fillStyle='rgb('+(c&255)+','+(c>>8&255)+','+(c>>16&255)+')';g.beginPath();q.v.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()}
  return cv.toDataURL();
 });
 fs.writeFileSync(out,Buffer.from(data.split(',')[1],'base64'));console.log('ok',out);await browser.close();
})();
