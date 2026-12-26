'use strict';
// Rasterizador 3D próprio: cores, faces, caixas, projeção na tela, triângulos e tamanho do canvas.
function tint(hex,k=1){let n=parseInt(hex.replace('#',''),16);return (255<<24)|(clamp((n&255)*k,0,255)<<16)|(clamp((n>>8&255)*k,0,255)<<8)|clamp((n>>16&255)*k,0,255)}
function face(v,col,k,precise=false){layer.push({v,col:tint(col,k),precise})}
function box(x,y,z,w,h,d,col){let a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;
face([[a,t,l],[b,t,l],[b,t,r],[a,t,r]],col,1.12);face([[a,y,l],[b,y,l],[b,t,l],[a,t,l]],col,1);face([[a,y,r],[b,y,r],[b,t,r],[a,t,r]],col,.82);face([[a,y,l],[a,y,r],[a,t,r],[a,t,l]],col,.82);face([[b,y,l],[b,y,r],[b,t,r],[b,t,l]],col,.9);if(layer!==map||y>.02)face([[a,y,l],[b,y,l],[b,y,r],[a,y,r]],col,.7)}
function blob(x,y,z,rx,ry,rz,col,n=10,m=5){let rings=[];for(let j=0;j<=m;j++){let lat=(j/m-.5)*Math.PI;let ring=[];for(let i=0;i<n;i++){let a=TAU*i/n;ring.push([x+rx*Math.cos(lat)*Math.cos(a),y+ry*Math.sin(lat),z+rz*Math.cos(lat)*Math.sin(a)])}rings.push(ring)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){let k=(i+1)%n,a=TAU*(i+.5)/n,lat=((j+.5)/m-.5)*Math.PI;face([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],col,.91+.22*Math.sin(lat)-.1*Math.sin(a)*Math.cos(lat)-.09*Math.cos(a)*Math.cos(lat))}}
function coords(v){let dx=v[0]-cam.x,dy=v[1]-cam.y,dz=v[2]-cam.z,zz=dx*sy+dz*cy;return [dx*cy-dz*sy,dy*cp-zz*sp,zz*cp+dy*sp]}
function screen(v,precise=false){
 const x=v[0]*focal/v[2],y=-v[1]*focal/v[2],cos=Math.cos(cameraRoll),sin=Math.sin(cameraRoll);
 const px=width*.5+x*cos-y*sin,py=height*.5+x*sin+y*cos;
 // O arredondamento de meio pixel só vale para o contorno; [3],[4] guardam a posição exata para a profundidade.
 return precise?[px,py,1/v[2]]:[Math.round(px*2)/2,Math.round(py*2)/2,1/v[2],px,py];
}
// Desempate de faces no mesmo plano: se duas profundidades ficam a menos de 0,002% uma da outra, vence a face
// desenhada por último (como um polygonOffset). Sem isso, paredes e chãos coincidentes piscam conforme a câmera mexe.
const depthTieHigh=1+2e-5,depthTieLow=1-2e-5;let faceOrder=0,depthOrder=null;
function triangle(a,b,c,color){let minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),maxX=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0]))),minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),maxY=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])));if(minX>maxX||minY>maxY)return;
let ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],yy=c[1],det=(by-yy)*(ax-cx)+(cx-bx)*(ay-yy);if(Math.abs(det)<.00001)return;
if(!depthOrder||depthOrder.length!==depth.length)depthOrder=new Uint32Array(depth.length);const order=faceOrder;
let uX=(by-yy)/det,uY=(cx-bx)/det,vX=(yy-ay)/det,vY=(ax-cx)/det;
// Profundidade (1/z) tirada do plano exato do triângulo, sem o arredondamento da tela: assim duas faces paralelas
// bem próximas (chão sobre chão, faixa sobre parede) sempre ficam na mesma ordem e não piscam.
let zX=uX*(a[2]-c[2])+vX*(b[2]-c[2]),zY=uY*(a[2]-c[2])+vY*(b[2]-c[2]),zC=c[2],zx0=cx,zy0=yy;
if(a.length>3||b.length>3||c.length>3){const pax=a[3]??ax,pay=a[4]??ay,pbx=b[3]??bx,pby=b[4]??by,pcx=c[3]??cx,pcy=c[4]??yy,pd=(pby-pcy)*(pax-pcx)+(pcx-pbx)*(pay-pcy);
 if(Math.abs(pd)>.00001){zX=((pby-pcy)*(a[2]-c[2])+(pcy-pay)*(b[2]-c[2]))/pd;zY=((pcx-pbx)*(a[2]-c[2])+(pax-pcx)*(b[2]-c[2]))/pd;zx0=pcx;zy0=pcy}}
// (1.33) Em cada linha só percorre o trecho onde o triângulo pode estar (as três bordas resolvidas em x), com uma
// folga de 1 pixel de cada lado; o teste por pixel continua igual, então a cobertura não muda.
const wX=uX+vX;
for(let y=minY;y<=maxY;y++){const u0=uX*(minX-cx)+uY*(y-yy),v0=vX*(minX-cx)+vY*(y-yy);let lo=0,hi=maxX-minX;
 const edge=(a,s)=>{if(s>1e-12){const k=Math.ceil((-.00001-a)/s)-1;if(k>lo)lo=k}else if(s<-1e-12){const k=Math.floor((-.00001-a)/s)+1;if(k<hi)hi=k}else if(a<-.00001){lo=1;hi=0}};
 edge(u0,uX);edge(v0,vX);edge(1.00001-u0-v0,-wX);
 if(lo>hi)continue;
 const sx=minX+lo;let u=u0+uX*lo,v=v0+vX*lo,z=zC+zX*(sx-zx0)+zY*(y-zy0),idx=y*width+sx;for(let x=sx,ex=minX+hi;x<=ex;x++,idx++,u+=uX,v+=vX,z+=zX){if(u<-.00001||v<-.00001||u+v>1.00001)continue;const d=depth[idx];if(z>d*depthTieHigh||z>=d*depthTieLow&&order>=depthOrder[idx]){depth[idx]=z;depthOrder[idx]=order;pixels[idx]=color}}}}
function drawFace(f){faceOrder++;let vs=f.v.map(coords);if(vs.every(p=>p[2]<.12))return;if(vs.some(p=>p[2]<.12)){let out=[];for(let i=0;i<vs.length;i++){let a=vs[i],b=vs[(i+1)%vs.length];if(a[2]>=.12)out.push(a);if((a[2]>=.12)!==(b[2]>=.12)){let t=(.12-a[2])/(b[2]-a[2]);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.12])}}vs=out}
let ps=vs.map(v=>screen(v,f.precise));for(let i=2;i<ps.length;i++)triangle(ps[0],ps[i-1],ps[i],f.col)}
// (1.33) Faces fixas do cenário: uma esfera em volta de cada face (calculada uma vez) descarta as que estão atrás da
// câmera ou fora do quadro antes de transformar os vértices. As que ficam passam pelo drawFace de sempre.
function drawFaceStatic(f){
 let s=f._s;
 if(!s){let x=0,y=0,z=0;const v=f.v,n=v.length;for(const p of v){x+=p[0];y+=p[1];z+=p[2]}x/=n;y/=n;z/=n;let r=0;for(const p of v)r=Math.max(r,Math.hypot(p[0]-x,p[1]-y,p[2]-z));s=f._s=[x,y,z,r+.01]}
 const dx=s[0]-cam.x,dy=s[1]-cam.y,dz=s[2]-cam.z,zz=dx*sy+dz*cy,X=dx*cy-dz*sy,Y=dy*cp-zz*sp,Z=zz*cp+dy*sp,r=s[3];
 if(Z+r<.12)return;
 const roll=Math.abs(cameraRoll)>.001,kx=roll?cullKd:cullKx,ky=roll?cullKd:cullKy;
 if((Math.abs(X)-Z*kx)*cullNx>r||(Math.abs(Y)-Z*ky)*cullNy>r)return;
 drawFace(f);
}
let cullKx=1,cullKy=1,cullKd=1,cullNx=1,cullNy=1;
function cullSetup(){cullKx=width*.5/focal*1.02;cullKy=height*.5/focal*1.02;cullKd=Math.hypot(width*.5,height*.5)/focal*1.02;const rx=Math.abs(cameraRoll)>.001?cullKd:cullKx,ry=Math.abs(cameraRoll)>.001?cullKd:cullKy;cullNx=1/Math.hypot(1,rx);cullNy=1/Math.hypot(1,ry)}
function resize(){let r=canvas.getBoundingClientRect();let ratio=Math.min(1,480/r.width,300/r.height);width=canvas.width=Math.max(2,Math.round(r.width*ratio));height=canvas.height=Math.max(2,Math.round(r.height*ratio));focal=height*.83;img=ctx.createImageData(width,height);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(width*height);weaponDepth=new Float32Array(width*height)}
