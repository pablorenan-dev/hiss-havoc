// Roda a versão antiga e a nova lado a lado, com o mesmo aleatório e os mesmos comandos, e compara tudo.
// Uso: node compare.js <url antiga> <url nova>
const {chromium,devices}=require('playwright');
const [OLD,NEW]=process.argv.slice(2);
const init=()=>{let s=12345;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  window.requestAnimationFrame=()=>0;let t=1000;performance.now=()=>(t+=16.6667);
  try{localStorage.clear()}catch{}};

async function open(url,opts={}){
  const browser=await chromium.launch();const ctx=await browser.newContext({viewport:{width:1280,height:720},...opts});
  const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|AudioContext|net::/.test(m.text()))errors.push('console: '+m.text())});
  await page.addInitScript(init);await page.goto(url);await page.waitForTimeout(400);
  return {browser,page,errors};
}
const domSig=()=>[...document.querySelectorAll('*')].filter(e=>!['SCRIPT','LINK'].includes(e.tagName)).map(e=>e.tagName+'#'+e.id+'.'+e.className.baseVal??e.className).join('|')+'::'+document.body.innerText.replace(/\s+/g,' ');
const domSig2=()=>[...document.querySelectorAll('*')].filter(e=>!['SCRIPT','LINK','HTML','HEAD','BODY','META','TITLE'].includes(e.tagName)).map(e=>e.tagName+[...e.attributes].map(a=>a.name+'='+a.value).join(',')+':'+(e.children.length?'':e.textContent.replace(/\s+/g,' '))).join('|');
const rects=()=>[...document.querySelectorAll('body *')].filter(e=>!['SCRIPT'].includes(e.tagName)).map(e=>{const r=e.getBoundingClientRect();return e.tagName+(e.id?'#'+e.id:'')+':'+[r.x,r.y,r.width,r.height].map(v=>v.toFixed(2)).join(',')});
function hashFn(){return (s)=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}}

// Simulação determinística: devolve uma lista de "fotos" do estado a cada N quadros.
async function simulate(page,scenario){
  return page.evaluate(([scenario,hs])=>{const H=eval(hs)();
    const shot=label=>{renderView();const st={label,mode,round,points,hp:Math.round(hp*1000),ammo,weapon,cam:[cam.x,cam.y,cam.z,cam.yaw,cam.pitch].map(v=>+v.toFixed(5)),
      mobs:mobs.map(e=>[e.type,+e.x.toFixed(4),+e.z.toFixed(4),+(e.hp||0).toFixed(3)]),drops:drops.length,near:near?.id??null,kills};
      return {label,state:H(JSON.stringify(st)),pix:H(canvas.toDataURL()),summary:`${label} modo=${mode} onda=${round} pts=${points} vida=${Math.round(hp)} cobras=${mobs.length} kills=${kills}`}};
    const out=[];const press=c=>{keys[c]=true},rel=c=>{keys[c]=false};
    const aimAt=()=>{let best=null,bd=1e9;for(const e of mobs){const d=Math.hypot(e.x-cam.x,e.z-cam.z);if(d<bd){bd=d;best=e}}
      if(best){const want=Math.atan2(best.x-cam.x,best.z-cam.z);cam.yaw=want}};
    const frames=(n,opts={})=>{for(let i=0;i<n;i++){
      if(opts.move){const ph=Math.floor(i/90)%4;for(const k of ['KeyW','KeyA','KeyS','KeyD'])rel(k);press(['KeyW','KeyD','KeyS','KeyA'][ph])}
      if(opts.shoot&&i%7===0){aimAt();fire(true)}
      if(opts.knife&&i%40===20)knife();
      if(opts.boot&&i%55===30)boot();
      if(opts.grenade&&i%200===100)toss();
      if(opts.reload&&i%150===149)reload();
      update(1/60)}
      for(const k of ['KeyW','KeyA','KeyS','KeyD'])rel(k)};
    if(scenario==='menu'){for(let i=0;i<120;i++)update(1/60);out.push(shot('menu'));return out}
    start();out.push(shot('inicio'));
    if(scenario==='waves'){
      for(let c=0;c<20;c++){frames(120,{move:true,shoot:true,knife:true,boot:true,grenade:true,reload:true});out.push(shot('onda '+c))}
    }
    if(scenario==='weapons'){setDemo(true);
      for(let w=0;w<guns.length;w++){slots[active]={weapon:w,ammo:guns[w].cap};equipSlot(active);frames(40);
        frames(240,{shoot:true,move:true});out.push(shot('arma '+w+' '+guns[w].name));packed=true;frames(120,{shoot:true});out.push(shot('arma PaP '+w));packed=false}
    }
    if(scenario==='boss'){setDemo(true);
      round=Math.ceil((round+1)/bossEvery)*bossEvery;mobs=[];venom=[];bossWaves=[];interlude=0;beginRound();
      for(let c=0;c<14;c++){frames(150,{shoot:c>6,move:true});out.push(shot('chefe '+c))}
    }
    if(scenario==='late'){setDemo(true);
      for(const r of [7,8,11,12,16,19,20,21]){round=r-1;mobs=[];venom=[];bossWaves=[];interlude=0;beginRound();
        frames(700,{shoot:true,move:true,grenade:true});out.push(shot('onda alta '+r))}
    }
    if(scenario==='shops'){setDemo(true);points=DEMO_CASH;
      const list=shops.slice();
      for(let i=0;i<list.length;i++){const s=list[i];cam.x=s.x+(s.w?0:1.2);cam.z=s.z+(s.d?0:1.2);near=s;try{buy()}catch(e){out.push({label:'erro buy '+i,state:String(e),pix:'',summary:'ERRO '+e})}
        frames(90,{shoot:true});out.push(shot('loja '+i+' id='+(s.id??s.name)))}
    }
    return out},[scenario,'('+hashFn.toString()+')']);
}

(async()=>{
  let fail=0;const report=[];
  const old=await open(OLD),neu=await open(NEW);
  const cmp=async(name,fn,arg)=>{const a=await old.page.evaluate(fn,arg),b=await neu.page.evaluate(fn,arg);
    const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok){fail++;
      if(Array.isArray(a)){for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i]){report.push(`  ${name} difere em ${i}: ${a[i]} vs ${b[i]}`);break}}else report.push(`  ${name} difere`)}
    report.push((ok?'OK   ':'FALHA ')+name)};
  await cmp('DOM (tags, atributos, textos)',domSig2);
  await cmp('layout menu desktop',rects);
  await old.page.evaluate(()=>$('instructions').click());await neu.page.evaluate(()=>$('instructions').click());
  await cmp('layout ajuda aberta',rects);
  await old.page.evaluate(()=>$('close').click());await neu.page.evaluate(()=>$('close').click());
  await cmp('CSS calculado de todos os elementos',()=>[...document.querySelectorAll('body *')].filter(e=>e.tagName!=='SCRIPT').map(e=>{const c=getComputedStyle(e);return [c.display,c.position,c.color,c.backgroundColor,c.fontFamily,c.fontSize,c.zIndex,c.opacity,c.transform,c.visibility].join(';')}));
  await old.browser.close();await neu.browser.close();
  for(const sc of ['menu','waves','weapons','boss','late','shops']){
    const o=await open(OLD),n=await open(NEW);
    const a=await simulate(o.page,sc),b=await simulate(n.page,sc);
    let first=-1;for(let i=0;i<Math.max(a.length,b.length);i++){if(!a[i]||!b[i]||a[i].state!==b[i].state||a[i].pix!==b[i].pix){first=i;break}}
    if(first>=0){fail++;report.push(`FALHA simulação ${sc}: difere na foto ${first}: ${a[first]?.summary} | ${b[first]?.summary}`)}
    else report.push(`OK   simulação ${sc}: ${a.length} fotos iguais (estado e pixels). Última: ${a[a.length-1].summary}`);
    if(o.errors.length||n.errors.length)report.push(`     erros antiga=${JSON.stringify(o.errors.slice(0,3))} nova=${JSON.stringify(n.errors.slice(0,3))}`);
    await o.browser.close();await n.browser.close();
  }
  // celular (iPhone em pé e deitado): layout e estado após iniciar
  for(const [nm,dev] of [['iPhone 13',devices['iPhone 13']],['iPhone 13 landscape',devices['iPhone 13 landscape']]]){
    const o=await open(OLD,dev),n=await open(NEW,dev);
    const ra=await o.page.evaluate(rects),rb=await n.page.evaluate(rects);
    await o.page.evaluate(()=>{start();for(let i=0;i<60;i++)update(1/60)});await n.page.evaluate(()=>{start();for(let i=0;i<60;i++)update(1/60)});
    const la=await o.page.evaluate(rects),lb=await n.page.evaluate(rects);
    const ok=JSON.stringify(ra)===JSON.stringify(rb)&&JSON.stringify(la)===JSON.stringify(lb);if(!ok)fail++;
    report.push((ok?'OK   ':'FALHA ')+'layout '+nm+' (menu e partida com controles de toque)');
    if(process.env.SHOT_DIR&&nm==='iPhone 13 landscape')await n.page.screenshot({path:process.env.SHOT_DIR+'/celular-paisagem.png'});
    if(o.errors.length||n.errors.length)report.push(`     erros antiga=${JSON.stringify(o.errors.slice(0,3))} nova=${JSON.stringify(n.errors.slice(0,3))}`);
    await o.browser.close();await n.browser.close();
  }
  console.log(report.join('\n'));console.log(fail?fail+' FALHA(S)':'TUDO IGUAL');
})();
