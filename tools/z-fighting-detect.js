// Detector de z-fighting (faces que piscam): renderiza o mapa e o castelo de vários pontos onde dá pra andar,
// com tremores de câmera de milímetros, e lista pares de faces que trocam de vencedor no mesmo pixel.
// Uso: servir dist/ e rodar  node tools/z-fighting-detect.js http://localhost:8080/ saida.json 8  ;  depois  node tools/z-fighting-resumo.js ./saida.json
const {chromium}=require('playwright');
const [URL,OUT='pairs.json',STEP='8']=process.argv.slice(2);
const WRAP=`
const __face=face;
face=function(v,col,k,precise){__face(v,col,k,precise);const L=layer[layer.length-1];
 const st=(new Error().stack||'').split('\\n').slice(2).map(l=>l.match(/js\\/([\\w\\/.-]+):(\\d+)/)).filter(Boolean).map(m=>m[1]+':'+m[2]).filter(s=>!s.startsWith('engine/raster'));
 L.src=st.slice(0,3).join(' < ')};
`;
(async()=>{
 const browser=await chromium.launch();const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage();
 page.on('pageerror',e=>console.log('pageerror',e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;try{localStorage.clear()}catch{}});
 await page.route('**/js/main.js',async r=>{const res=await r.fetch();r.fulfill({response:res,body:WRAP+await res.text()})});
 await page.goto(URL);await page.waitForTimeout(500);
 const result=await page.evaluate((STEP)=>{
  const all=[...map,...castleInterior];all.forEach((f,i)=>f.id=i);
  let cur=-1,ids,comp;const _df=drawFace;drawFace=f=>{cur=f.id??-1;_df(f)};
  const TRACK="{const near=d>0&&Math.abs(z-d)<.01*d;if(WIN){comp[idx]=near&&ids[idx]!==cur?ids[idx]:(near?comp[idx]:-1);ids[idx]=cur;BODY}else if(near&&ids[idx]!==cur)comp[idx]=cur}";
  let src=triangle.toString();const OLD="if(z>=depth[idx]){depth[idx]=z;pixels[idx]=color}",NEW="const d=depth[idx];if(z>d*depthTieHigh||z>=d*depthTieLow&&order>=depthOrder[idx]){depth[idx]=z;depthOrder[idx]=order;pixels[idx]=color}";
  if(src.includes(OLD))src=src.replace(OLD,"const d=depth[idx];"+TRACK.replace("WIN","z>=d").replace("BODY","depth[idx]=z;pixels[idx]=color"));
  else if(src.includes(NEW))src=src.replace(NEW,"const d=depth[idx];"+TRACK.replace("WIN","z>d*depthTieHigh||z>=d*depthTieLow&&order>=depthOrder[idx]").replace("BODY","depth[idx]=z;depthOrder[idx]=order;pixels[idx]=color"));
  else throw new Error('triangle mudou');
  triangle=eval('('+src+')');
  const frame=()=>{ids=new Int32Array(width*height).fill(-1);comp=new Int32Array(width*height).fill(-1);render();return [ids,comp]};
  mode='intro';mascots.length=0;
  const pairs=new Map();const step=+STEP;let frames=0;
  const views=[];
  for(const b of blockers)if(doors.some(d=>d.bounds===b||d===b))b.open=true;
  for(let x=-45;x<=45;x+=step)for(let z=-39;z<=101;z+=step){if(blocked(x,z,.45))continue;for(let k=0;k<8;k++)for(const p of [-.035,-.32])views.push([x,z,k*Math.PI/4+.11,p])}
  for(const [x,z,yaw,pitch] of views){
   const y=(typeof floorHeight==='function'?floorHeight(x,z):0)+2.25;
   Object.assign(cam,{x,y,z,yaw,pitch});const [i0,c0]=frame();frames++;
   for(const [dx,dz,dy] of [[.003,.002,.001],[-.002,.003,-.002],[.001,-.003,.002]]){
    Object.assign(cam,{x:x+dx,y:y+dy,z:z+dz,yaw:yaw+dx*.01,pitch});const [i1,c1]=frame();frames++;
    for(let p=0;p<i0.length;p++){const a=i0[p],b=c0[p];if(a<0||b<0)continue;
     if(i1[p]===b&&c1[p]===a){const key=a<b?a+'|'+b:b+'|'+a;const e=pairs.get(key)||{n:0,where:[]};e.n++;if(e.where.length<4&&!e.where.some(w=>w[0]===x&&w[1]===z))e.where.push([x,z,+yaw.toFixed(2),pitch]);pairs.set(key,e)}}
   }
  }
  const desc=f=>({v:f.v.map(p=>p.map(c=>+c.toFixed(4))),src:f.src,col:(f.col>>>0).toString(16),ys:[...new Set(f.v.map(v=>+v[1].toFixed(3)))],xs:[Math.min(...f.v.map(v=>v[0])),Math.max(...f.v.map(v=>v[0]))].map(v=>+v.toFixed(2)),zs:[Math.min(...f.v.map(v=>v[2])),Math.max(...f.v.map(v=>v[2]))].map(v=>+v.toFixed(2)),precise:f.precise});
  const list=[...pairs].map(([k,e])=>{const [a,b]=k.split('|').map(Number);return {n:e.n,where:e.where,a:desc(all[a]),b:desc(all[b])}}).sort((p,q)=>q.n-p.n);
  return {frames,faces:all.length,list};
 },STEP);
 require('fs').writeFileSync(OUT,JSON.stringify(result,null,1));
 console.log('frames',result.frames,'faces',result.faces,'pairs',result.list.length,'total px',result.list.reduce((s,p)=>s+p.n,0));
 await browser.close();
})();
