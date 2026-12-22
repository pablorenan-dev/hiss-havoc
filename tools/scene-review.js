// Revisão automática do cenário (1.27): procura lugares onde dá pra ver o vazio do mapa.
// Para cada espaço do jogo (vila, castelo do Solo, estrada do prólogo, masmorra e os três andares do castelo
// da campanha) pega pontos onde o jogador consegue ficar e lança raios a partir da altura dos olhos:
//  - buraco: em lugar fechado (masmorra, salões), um raio que sai sem bater em nada é teto/parede faltando
//    ou uma fresta entre paredes (dá pra ver o céu ou o vazio por ali);
//  - chão faltando: raio pra baixo que não acha chão (dá pra ver por baixo do mapa);
//  - câmera atravessa: tem desenho (parede, móvel) a menos de 13 cm da câmera (o motor corta o que fica a menos
//    de 12 cm) num lugar onde o jogador consegue ficar, ou seja, geometria sem colisão: chegando perto, a câmera entra nela e mostra o outro lado.
// No fim grava relatorio.json, relatorio.md e uma foto de cada problema (os piores de cada espaço).
//
// Uso: servir a pasta dist/ e rodar
//   node tools/scene-review.js http://localhost:8080/ ./revisao
// Precisa do Playwright (npm i -D playwright; npx playwright install chromium).
// Opcional: HISS_CHROMIUM=/caminho/do/chrome pra usar outro navegador; PASSO=1.5 muda a distância entre os pontos.
const fs=require('fs'),path=require('path');
let chromium;try{({chromium}=require('playwright'))}catch{({chromium}=require('/opt/node-tools/node_modules/playwright'))}
const [URL='http://localhost:8080/',OUT='revisao']=process.argv.slice(2);
const STEP=+(process.env.PASSO||1.5),SHOTS=+(process.env.FOTOS||4);

(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const launch={headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']};
 if(process.env.HISS_CHROMIUM)launch.executablePath=process.env.HISS_CHROMIUM;
 const browser=await chromium.launch(launch);
 const ctx=await browser.newContext({viewport:{width:960,height:600}});
 await ctx.addInitScript(()=>{try{localStorage.setItem('hissStorySeen','true');localStorage.setItem('hissTutorialDone','1')}catch{}});
 const page=await ctx.newPage();
 page.on('pageerror',e=>console.log('erro na página:',e.message));
 await page.goto(URL);await page.waitForTimeout(1500);
 // Funções de raio dentro da página (lá estão as faces do jogo).
 await page.evaluate(()=>{
  window.REV={};
  REV.prep=faces=>faces.filter(f=>f&&f.v&&f.v.length>=3).map(f=>{
    let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(const v of f.v){x0=Math.min(x0,v[0]);y0=Math.min(y0,v[1]);z0=Math.min(z0,v[2]);x1=Math.max(x1,v[0]);y1=Math.max(y1,v[1]);z1=Math.max(z1,v[2])}
    return {v:f.v,b:[x0-1e-3,y0-1e-3,z0-1e-3,x1+1e-3,y1+1e-3,z1+1e-3]}});
  // Grade 2D das faces (por x/z) pra não testar todas em cada raio.
  REV.grid=(list,cell=3)=>{const g=new Map();for(const f of list){for(let cx=Math.floor(f.b[0]/cell);cx<=Math.floor(f.b[3]/cell);cx++)for(let cz=Math.floor(f.b[2]/cell);cz<=Math.floor(f.b[5]/cell);cz++){const k=cx+','+cz;let a=g.get(k);if(!a)g.set(k,a=[]);a.push(f)}}return {g,cell}};
  const tri=(o,d,a,b,c)=>{const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const p=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],det=e1[0]*p[0]+e1[1]*p[1]+e1[2]*p[2];
    if(Math.abs(det)<1e-9)return Infinity;const inv=1/det,s=[o[0]-a[0],o[1]-a[1],o[2]-a[2]],u=(s[0]*p[0]+s[1]*p[1]+s[2]*p[2])*inv;if(u<-1e-4||u>1.0001)return Infinity;
    const q=[s[1]*e1[2]-s[2]*e1[1],s[2]*e1[0]-s[0]*e1[2],s[0]*e1[1]-s[1]*e1[0]],v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])*inv;if(v<-1e-4||u+v>1.0001)return Infinity;
    const t=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])*inv;return t>1e-4?t:Infinity};
  REV.cast=(G,o,d,max)=>{
    // Anda pela grade ao longo do raio (passos de meia célula) e testa as faces de cada célula uma vez.
    const seen=new Set();let best=Infinity;const step=G.cell*.5;
    for(let t=0;t<=max+G.cell;t+=step){
      if(t>best)break;
      const x=o[0]+d[0]*t,z=o[2]+d[2]*t,k=Math.floor(x/G.cell)+','+Math.floor(z/G.cell),list=G.g.get(k);if(!list)continue;
      for(const f of list){if(seen.has(f))continue;seen.add(f);
        const [bx0,by0,bz0,bx1,by1,bz1]=f.b;let tn=0,tf=best;
        for(const [oo,dd,lo,hi] of [[o[0],d[0],bx0,bx1],[o[1],d[1],by0,by1],[o[2],d[2],bz0,bz1]]){if(Math.abs(dd)<1e-9){if(oo<lo||oo>hi){tn=1;tf=0;break}continue}let a=(lo-oo)/dd,b=(hi-oo)/dd;if(a>b)[a,b]=[b,a];tn=Math.max(tn,a);tf=Math.min(tf,b);if(tn>tf)break}
        if(tn>tf)continue;
        const v=f.v;for(let i=1;i<v.length-1;i++){const h=tri(o,d,v[0],v[i],v[i+1]);if(h<best)best=h}}
    }
    return best;
  };
  REV.run=(spec)=>{
    const list=REV.prep(spec.faces()),G=REV.grid(list),out=[],seenCell=new Set();
    const dirs=[];for(let i=0;i<8;i++)for(const pitch of spec.indoor?[-1.2,-.5,0,.5,1.2]:[-1.3,-.7,-.35])dirs.push([i*Math.PI/4+.13,pitch]);
    if(spec.indoor)dirs.push([0,1.55],[0,-1.55]);
    let points=0;
    for(let x=spec.x0;x<=spec.x1;x+=spec.step)for(let z=spec.z0;z<=spec.z1;z+=spec.step){
      if(blocked(x,z,.36))continue;points++;
      const o=[x,floorHeight(x,z)+1.75,z];
      for(const [yaw,pitch] of dirs){
        if(spec.mixed&&pitch<.4&&pitch>-.3)continue; // no castelo do Solo, olhar reto pode sair por porta/janela pro jardim
        const d=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],max=spec.indoor?80:160;
        const t=REV.cast(G,o,d,max);
        if(t===Infinity||t>max){const kind=pitch<-.3?'chão faltando':'buraco',key=kind+Math.round(x/3)+','+Math.round(z/3);if(seenCell.has(key))continue;seenCell.add(key);out.push({kind,x:+x.toFixed(2),z:+z.toFixed(2),yaw:+yaw.toFixed(2),pitch})}
      }
      // Câmera atravessando: desenho muito perto da câmera num ponto onde o jogador cabe.
      for(let i=0;i<16;i++){const yaw=i*Math.PI/8,d=[Math.sin(yaw),0,Math.cos(yaw)];const t=REV.cast(G,o,d,.3);
        if(t<.13){const key='clip'+Math.round(x)+','+Math.round(z);if(seenCell.has(key))break;seenCell.add(key);out.push({kind:'câmera atravessa',x:+x.toFixed(2),z:+z.toFixed(2),yaw:+yaw.toFixed(2),pitch:0,dist:+t.toFixed(2)});break}}
    }
    return {points,faces:list.length,issues:out};
  };
 });
 const spaces=[
  {name:'castelo-solo',solo:true,indoor:true,mixed:true,x0:-44,x1:44,z0:66,z1:100,faces:'[...map,...castleInterior].filter(f=>f.v.some(v=>v[2]>60))'},
  {name:'vila',x0:-46,x1:46,z0:-38,z1:63,faces:'[...map,...(typeof campDecor!=="undefined"?campDecor:[])]'},
  {name:'estrada-do-prologo',tutorial:true,x0:-8,x1:8,z0:-330,z1:-196,faces:'tutFaces'},
  {name:'masmorra',crypt:true,indoor:true,x0:-24,x1:24,z0:-192,z1:-125,faces:'cryptFaces'},
  {name:'castelo-salao',space:'hall',indoor:true,x0:-26,x1:28,z0:-473,z1:-430,faces:'scFaces.hall'},
  {name:'castelo-andar-de-cima',space:'upper',indoor:true,x0:-25,x1:25,z0:-567,z1:-519,faces:'scFaces.upper'},
  {name:'castelo-torre',space:'tower',x0:-10,x1:10,z0:-620,z1:-600,faces:'scFaces.tower'}
 ];
 const report=[];
 let started=false,solo=false;
 for(const s of spaces){
  if(s.solo&&!solo){
    solo=true;
    await page.evaluate(()=>{document.getElementById('go').click()});await page.waitForTimeout(1200);
    await page.evaluate(()=>{muted=true;window.REVSOLO=setInterval(()=>{if(mode==='live'){hp=maxHP;inv=1;mobs=[];spawnLeft=0}},30)});
  }
  if(!s.solo&&!started){
    started=true;
    await page.evaluate(()=>{clearInterval(window.REVSOLO);setMode('intro')});await page.waitForTimeout(400);
    await page.evaluate(()=>{campTutorialOff=true;document.getElementById('campBtn').click()});await page.waitForTimeout(1200);
    await page.evaluate(()=>{muted=true;setInterval(()=>{if(campCut)campCutEnd(true);if(mode==='live'){hp=maxHP;inv=1;mobs=[];spawnLeft=0}},30)});
  }
  // Abre todas as portas, grades e estantes secretas: a revisão olha o cenário inteiro, aberto.
  await page.evaluate((s)=>{
    if(typeof camp!=='undefined'&&camp.on){
      camp.inCrypt=!!s.crypt;camp.tutorial=!!s.tutorial;camp.space=s.space||null;
      for(const b of [...(typeof cryptBlockers!=='undefined'?cryptBlockers:[]),...Object.values(scBlockers||{}).flat()])if(b&&b.open===false&&(b===cryptGate||Object.values(scDoors).includes(b)||cryptCells.some(c=>c.door===b)))b.open=true;
    }
    for(const d of doors){d.open=1;if(d.bounds)d.bounds.open=true}
  },s);
  const res=await page.evaluate((s)=>REV.run({...s,step:s.step,faces:()=>eval(s.faces)}),{...s,step:STEP});
  console.log(s.name.padEnd(24),'pontos',String(res.points).padStart(5),'faces',String(res.faces).padStart(6),'problemas',res.issues.length);
  const shots=[];
  for(const [i,it] of res.issues.slice(0,SHOTS).entries()){
    await page.evaluate((it)=>{window.REVCAM=it;if(!window.REVHOLD)window.REVHOLD=setInterval(()=>{const c=window.REVCAM;if(!c)return;Object.assign(cam,{x:c.x,z:c.z,yaw:c.yaw,pitch:c.pitch});jumpHeight=floorHeight(c.x,c.z)},10)},it);
    await page.waitForTimeout(350);
    const file=s.name+'-'+(i+1)+'.png';await page.screenshot({path:path.join(OUT,file)});shots.push(file);it.foto=file;
  }
  await page.evaluate(()=>{window.REVCAM=null});
  report.push({espaco:s.name,pontos:res.points,faces:res.faces,problemas:res.issues});
 }
 fs.writeFileSync(path.join(OUT,'relatorio.json'),JSON.stringify(report,null,1));
 const md=['# Revisão do cenário','',...report.flatMap(r=>[`## ${r.espaco}`,'',`${r.pontos} pontos onde dá pra ficar, ${r.faces} faces, ${r.problemas.length} problema(s).`,'',...r.problemas.slice(0,40).map(p=>`- **${p.kind}** em (${p.x}, ${p.z}), olhando ${Math.round(p.yaw*180/Math.PI)}°${p.pitch?' / '+Math.round(p.pitch*180/Math.PI)+'°':''}${p.dist?' · desenho a '+p.dist+' m':''}${p.foto?' · foto '+p.foto:''}`),''])];
 fs.writeFileSync(path.join(OUT,'relatorio.md'),md.join('\n'));
 console.log('relatório em',path.join(OUT,'relatorio.md'));
 await browser.close();
})();
