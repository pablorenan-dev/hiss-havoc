'use strict';
// Ajudantes da vista em primeira pessoa: faca, curvas de animação, rotação 3D, membros e luvas.
function easeMotion(value){
 const t=clamp(value,0,1);
 return t*t*(3-2*t);
}
function drawKnife(){
 const time=knifeDuration-knifeTime;
 const load=easeMotion(time/.078),slash=easeMotion((time-.078)/.138),recover=easeMotion((time-.24)/.20);
 const x=mix(.56+load*.14,-.34,slash)+recover*.72;
 const y=-.48+.26*Math.sin(Math.PI*slash)-recover*.26;
 const z=.67+Math.sin(Math.PI*slash)*.35;
 const angle=mix(.92,-.82,slash),sin=Math.sin(angle),cos=Math.cos(angle);
 const point=(a,b)=>[x+a*cos-b*sin,y+b*.55,z+a*sin+b*cos];
 const dagger=perks.has(daggerId),L=dagger?1.75:1;
 const blade=[point(-.041,.16),point(-.046,.16+.24*L),point(0,.16+.38*L),point(.040,.16+.22*L),point(.038,.16)];
 const edge=blade.map(([px,py,pz])=>[px,py-.017,pz]);
 face(blade,dagger?'b3122e':'cedee2',1);face(edge,dagger?'5a0a18':'81939a',1);
 face([blade[0],blade[1],blade[2],edge[2],edge[1],edge[0]],dagger?'ff5a6a':'edf6fa',1);
 if(dagger){face([point(-.12,.15),point(.12,.15),point(.12,.18),point(-.12,.18)],'d8a23a',1.1);blob(...point(0,.11),.025,.025,.025,'d8a23a',5,3)}
 if(slash>.05&&slash<.94){
   // Rastro largo do golpe em três faixas que vão sumindo.
   for(let k=1;k<=3;k++){const lag=angle+.32*k,ls=Math.sin(lag),lc=Math.cos(lag),back=(a,b)=>[x+.13*k+a*lc-b*ls,y-.04*k+b*.55,z+a*ls+b*lc];
     face([blade[1],blade[2],back(0,.16+.38*L),back(-.046,.16+.24*L)],dagger?['ff4a5e','c0203c','7a1020'][k-1]:['f2fbff','c2d4d4','8fa1a6'][k-1],1.1-k*.12)}
 }
 if(knifeBloody>0){
   const tip=[point(-.044,.16+.2*L),point(-.03,.16+.34*L),point(0,.16+.38*L),point(.036,.16+.2*L)];
   face(tip.map(([px,py,pz])=>[px,py+.002,pz-.004]),'a3131f',1);face([point(-.02,.16+.12*L),point(.01,.16+.12*L),point(.02,.16+.22*L),point(-.025,.16+.25*L)].map(([px,py,pz])=>[px,py+.002,pz-.004]),'6e0b16',1);
 }
 box(x,y-.035,z+.035,.13,.069,.19,'343a40');
 gunFrame(x+.013,y-.054,z-.05,.171,.115,.23,'b18769');
 gunFrame(x+.045,y-.123,z-.16,.178,.135,.224,'525c70');
 projectLayer(layer);
}
function projectLayer(geom){
 for(const part of geom){
   if(part.v.some(v=>v[2]<.05))continue;
   const projected=part.v.map(screen);
   for(let i=2;i<projected.length;i++)triangle(projected[0],projected[i-1],projected[i],part.col);
 }
}
// ---- Motion helpers shared by the weapon and leg animations ----
const span=(v,a,b)=>easeMotion((v-a)/(b-a));
const bump=(v,a,b,c,d)=>span(v,a,b)*(1-span(v,c,d));
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const add3=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const norm3=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
// Eased path through [phase,[x,y,z]] keys.
function keyPath(p,keys){
 if(p<=keys[0][0])return keys[0][1];
 for(let i=1;i<keys.length;i++)if(p<=keys[i][0]){
   const [t0,a]=keys[i-1],[t1,b]=keys[i];
   return lerp3(a,b,easeMotion((p-t0)/((t1-t0)||1)));
 }
 return keys[keys.length-1][1];
}
// Pitch lifts the muzzle (+z towards +y), yaw swings it right, roll tips the top to the right.
function rotate3(v,pivot,pitch,yaw,roll){
 let dx=v[0]-pivot[0],dy=v[1]-pivot[1],dz=v[2]-pivot[2];
 const cr=Math.cos(roll),sr=Math.sin(roll),ca=Math.cos(pitch),sa=Math.sin(pitch),cb=Math.cos(yaw),sb=Math.sin(yaw);
 let t=dx*cr+dy*sr;dy=dy*cr-dx*sr;dx=t;
 t=dy*ca+dz*sa;dz=dz*ca-dy*sa;dy=t;
 t=dx*cb+dz*sb;dz=dz*cb-dx*sb;dx=t;
 return [pivot[0]+dx,pivot[1]+dy,pivot[2]+dz];
}
function xform(start,pivot,pitch,yaw,roll,move=[0,0,0]){
 for(let i=start;i<layer.length;i++)layer[i].v=layer[i].v.map(v=>add3(rotate3(v,pivot,pitch,yaw,roll),move));
}
const keyLight=norm3([0,.75,-.66]);
const lit=n=>.74+.42*Math.max(-.3,n[0]*keyLight[0]+n[1]*keyLight[1]+n[2]*keyLight[2]);
// Tapered tube between two arbitrary points.
function limb(a,b,ra,rb,col,sides=8){
 const f=norm3([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
 const up=Math.abs(f[1])<.9?[0,1,0]:[1,0,0];
 const u=norm3([f[1]*up[2]-f[2]*up[1],f[2]*up[0]-f[0]*up[2],f[0]*up[1]-f[1]*up[0]]);
 const v=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];
 const ring=(c,r,i)=>{const t=TAU*(i+.5)/sides,cs=Math.cos(t)*r,sn=Math.sin(t)*r;return [c[0]+u[0]*cs+v[0]*sn,c[1]+u[1]*cs+v[1]*sn,c[2]+u[2]*cs+v[2]*sn]};
 for(let i=0;i<sides;i++){
   const j=(i+1)%sides,t=TAU*(i+1)/sides,c=Math.cos(t),s=Math.sin(t);
   face([ring(a,ra,i),ring(a,ra,j),ring(b,rb,j),ring(b,rb,i)],col,lit([u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s]));
 }
 face(Array.from({length:sides},(_,i)=>ring(a,ra,i)),col,lit(f.map(n=>-n)));
 face(Array.from({length:sides},(_,i)=>ring(b,rb,i)),col,lit(f));
}
// Convex (u,v) profile extruded along W, placed in an arbitrary frame.
function framePrism(o,U,V,W,width,pts,col){
 const P=(u,v,w)=>[o[0]+U[0]*u+V[0]*v+W[0]*w,o[1]+U[1]*u+V[1]*v+W[1]*w,o[2]+U[2]*u+V[2]*v+W[2]*w];
 const a=-width/2,b=width/2;let area=0;
 for(let i=0;i<pts.length;i++){const [u0,v0]=pts[i],[u1,v1]=pts[(i+1)%pts.length];area+=u0*v1-u1*v0}
 const s=area>0?1:-1;
 for(let i=0;i<pts.length;i++){
   const [u0,v0]=pts[i],[u1,v1]=pts[(i+1)%pts.length],l=Math.hypot(u1-u0,v1-v0)||1;
   const nu=s*(v1-v0)/l,nv=-s*(u1-u0)/l;
   face([P(u0,v0,a),P(u0,v0,b),P(u1,v1,b),P(u1,v1,a)],col,lit([U[0]*nu+V[0]*nv,U[1]*nu+V[1]*nv,U[2]*nu+V[2]*nv]));
 }
 face(pts.map(([u,v])=>P(u,v,a)),col,lit(W.map(n=>-n)));
 face(pts.map(([u,v])=>P(u,v,b)),col,lit(W));
}
// Support hand with its forearm, reaching from the elbow to p.
function drawHand(p,elbow=add3(p,lerp3([-.17,-.36,-.34],[-.20,-.30,-.10],clamp((p[1]+.30)/.15,0,1)))){
 const d=norm3([p[0]-elbow[0],p[1]-elbow[1],p[2]-elbow[2]]);
 limb(elbow,add3(p,d,-.075),.06,.052,'46546b',8);
 limb(add3(p,d,-.09),add3(p,d,-.055),.058,.056,'1d1f23',8);
 gunFrame(p[0],p[1],p[2],.13,.10,.19,'33363c');
 gunFrame(p[0]+d[0]*.03,p[1]+.035,p[2]+d[2]*.03,.10,.03,.11,'4a4f58');
}
// Simple tactical glove: cuff, padded back of the hand, four curled fingers and a thumb.
function glove(p,d,k=1,sleeve='46546b'){
 const ref=Math.abs(d[1])<.92?[0,1,0]:[1,0,0];
 const s=norm3([d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]]);
 const u=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]];
 const at=(a,b,c)=>[p[0]+(d[0]*a+u[0]*b+s[0]*c)*k,p[1]+(d[1]*a+u[1]*b+s[1]*c)*k,p[2]+(d[2]*a+u[2]*b+s[2]*c)*k];
 const leather='2e3136',pad='474c55',cuff='1d1f23',seam='5b616b';
 limb(at(-.088,0,0),at(-.052,0,0),.055*k,.054*k,cuff,8);
 limb(at(-.093,0,0),at(-.086,0,0),.06*k,.06*k,sleeve,8);
 framePrism(at(-.008,0,0),d,u,s,.074*k,[[-.05*k,-.02*k],[.045*k,-.02*k],[.05*k,.012*k],[.035*k,.026*k],[-.04*k,.026*k],[-.052*k,.01*k]],leather);
 framePrism(at(.008,.021,0),d,u,s,.058*k,[[-.03*k,-.006*k],[.032*k,-.006*k],[.028*k,.01*k],[-.026*k,.01*k]],pad);
 // Fingers fan out ahead of the palm and curl up around the far side of whatever the hand holds.
 for(let i=0;i<4;i++){
   const a=.012+i*.019,base=at(a,.018,-.03),mid=at(a+.006,.028,-.058),tip=at(a+.004,.058,-.066);
   limb(base,mid,.0125*k,.0118*k,leather,6);
   limb(mid,tip,.0118*k,.0105*k,leather,6);
   limb(at(a,.02,-.03),at(a,.024,-.04),.0128*k,.0128*k,seam,6);
 }
 limb(at(-.02,.02,.034),at(.018,.04,.044),.015*k,.013*k,leather,6);
 limb(at(.018,.04,.044),at(.04,.06,.038),.013*k,.012*k,leather,6);
}
const fall=t=>t>0?4.9*t*t:0;

