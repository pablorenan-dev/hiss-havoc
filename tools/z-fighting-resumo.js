// node summarize.js file.json [N] -> só pares visíveis (cores diferentes) de faces paralelas e quase no mesmo plano
const r=require(process.argv[2]);const g=new Map();
const key=f=>f.src.split(' < ').slice(0,2).join('<');
function plane(v){let n=[0,0,0];for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}const l=Math.hypot(...n)||1;n=n.map(c=>c/l);const c=v.reduce((s,p)=>[s[0]+p[0],s[1]+p[1],s[2]+p[2]],[0,0,0]).map(x=>x/v.length);return {n,d:n[0]*c[0]+n[1]*c[1]+n[2]*c[2]}}
const vis=r.list.filter(p=>{if(p.a.col===p.b.col)return false;const A=plane(p.a.v),B=plane(p.b.v);const dot=A.n[0]*B.n[0]+A.n[1]*B.n[1]+A.n[2]*B.n[2];if(Math.abs(dot)<.995)return false;p.gap=Math.abs(A.d-Math.sign(dot)*B.d);return p.gap<.08});
for(const p of vis){const k=[key(p.a),key(p.b)].sort().join('  VS  ');const e=g.get(k)||{n:0,ex:p,gaps:new Set()};e.n+=p.n;e.gaps.add(+p.gap.toFixed(3));g.set(k,e)}
console.log('frames',r.frames,'coplanar visible pairs',vis.length,'px',vis.reduce((s,p)=>s+p.n,0));
for(const [k,e] of [...g].sort((a,b)=>b[1].n-a[1].n).slice(0,+process.argv[3]||40))console.log(e.n,k,'| gap',[...e.gaps].slice(0,4).join(','),'|',e.ex.a.col.slice(2),e.ex.b.col.slice(2),'@',JSON.stringify(e.ex.where[0]));
