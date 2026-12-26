'use strict';
// Rasterizador 3D próprio: cores, faces, caixas, projeção na tela, triângulos e tamanho do canvas.
function tint(hex,k=1){let n=parseInt(hex.replace('#',''),16);return (255<<24)|(clamp((n&255)*k,0,255)<<16)|(clamp((n>>8&255)*k,0,255)<<8)|clamp((n>>16&255)*k,0,255)}
function face(v,col,k,precise=false){layer.push({v,col:tint(col,k),precise})}
function box(x,y,z,w,h,d,col){let a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;const n0=layer.length;
face([[a,t,l],[b,t,l],[b,t,r],[a,t,r]],col,1.12);face([[a,y,l],[b,y,l],[b,t,l],[a,t,l]],col,1);face([[a,y,r],[b,y,r],[b,t,r],[a,t,r]],col,.82);face([[a,y,l],[a,y,r],[a,t,r],[a,t,l]],col,.82);face([[b,y,l],[b,y,r],[b,t,r],[b,t,l]],col,.9);if(layer!==map||y>.02)face([[a,y,l],[b,y,l],[b,y,r],[a,y,r]],col,.7);
// (1.33) As faces de uma caixa sabem quem são as irmãs: no cenário fixo, a face de trás de uma caixa fechada nunca aparece.
const sib=layer.slice(n0);for(const f of sib)f.bx=sib}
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
function triangle(a,b,c,color){const exact=a.length>3||b.length>3||c.length>3;triS(a[0],a[1],a[2],a[3]??a[0],a[4]??a[1],b[0],b[1],b[2],b[3]??b[0],b[4]??b[1],c[0],c[1],c[2],c[3]??c[0],c[4]??c[1],exact,color)}
// (1.33) Mesmo triângulo de sempre, com os vértices em números soltos (sem criar arrays a cada vértice). q* é a
// posição exata na tela (sem o arredondamento de meio pixel); exact diz se ela deve ser usada pra profundidade.
function triS(ax,ay,az,qax,qay,bx,by,bz,qbx,qby,cx,yy,cz,qcx,qcy,exact,color){let minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxX=Math.min(width-1,Math.floor(Math.max(ax,bx,cx))),minY=Math.max(0,Math.ceil(Math.min(ay,by,yy))),maxY=Math.min(height-1,Math.floor(Math.max(ay,by,yy)));if(minX>maxX||minY>maxY)return;
let det=(by-yy)*(ax-cx)+(cx-bx)*(ay-yy);if(Math.abs(det)<.00001)return;
if(!depthOrder||depthOrder.length!==depth.length)depthOrder=new Uint32Array(depth.length);const order=faceOrder;
let uX=(by-yy)/det,uY=(cx-bx)/det,vX=(yy-ay)/det,vY=(ax-cx)/det;
// Profundidade (1/z) tirada do plano exato do triângulo, sem o arredondamento da tela: assim duas faces paralelas
// bem próximas (chão sobre chão, faixa sobre parede) sempre ficam na mesma ordem e não piscam.
let zX=uX*(az-cz)+vX*(bz-cz),zY=uY*(az-cz)+vY*(bz-cz),zC=cz,zx0=cx,zy0=yy;
if(exact){const pd=(qby-qcy)*(qax-qcx)+(qcx-qbx)*(qay-qcy);
 if(Math.abs(pd)>.00001){zX=((qby-qcy)*(az-cz)+(qcy-qay)*(bz-cz))/pd;zY=((qcx-qbx)*(az-cz)+(qax-qcx)*(bz-cz))/pd;zx0=qcx;zy0=qcy}}
// (1.33) Em cada linha só percorre o trecho onde o triângulo pode estar (as três bordas resolvidas em x), com uma
// folga de 1 pixel de cada lado; o teste por pixel continua igual, então a cobertura não muda.
const wX=uX+vX,span=maxX-minX;
for(let y=minY;y<=maxY;y++){const u0=uX*(minX-cx)+uY*(y-yy),v0=vX*(minX-cx)+vY*(y-yy),w0=1.00001-u0-v0;let lo=0,hi=span,k;
 if(uX>1e-12){k=Math.ceil((-.00001-u0)/uX)-1;if(k>lo)lo=k}else if(uX<-1e-12){k=Math.floor((-.00001-u0)/uX)+1;if(k<hi)hi=k}else if(u0<-.00001)continue;
 if(vX>1e-12){k=Math.ceil((-.00001-v0)/vX)-1;if(k>lo)lo=k}else if(vX<-1e-12){k=Math.floor((-.00001-v0)/vX)+1;if(k<hi)hi=k}else if(v0<-.00001)continue;
 if(-wX>1e-12){k=Math.ceil((-.00001-w0)/-wX)-1;if(k>lo)lo=k}else if(-wX<-1e-12){k=Math.floor((-.00001-w0)/-wX)+1;if(k<hi)hi=k}else if(w0<-.00001)continue;
 if(lo>hi)continue;
 const sx=minX+lo;let u=u0+uX*lo,v=v0+vX*lo,z=zC+zX*(sx-zx0)+zY*(y-zy0),idx=y*width+sx;for(let x=sx,ex=minX+hi;x<=ex;x++,idx++,u+=uX,v+=vX,z+=zX){if(u<-.00001||v<-.00001||u+v>1.00001)continue;const d=depth[idx];if(z>d*depthTieHigh||z>=d*depthTieLow&&order>=depthOrder[idx]){depth[idx]=z;depthOrder[idx]=order;pixels[idx]=color}}}}
// (1.33) drawFace sem criar arrays: os vértices vão para buffers fixos (câmera, recorte no plano perto e tela).
// As contas são as mesmas e na mesma ordem, então a imagem sai igual.
const dfX=new Float64Array(64),dfY=new Float64Array(64),dfZ=new Float64Array(64),dcX=new Float64Array(64),dcY=new Float64Array(64),dcZ=new Float64Array(64),
 dsX=new Float64Array(64),dsY=new Float64Array(64),dsZ=new Float64Array(64),dqX=new Float64Array(64),dqY=new Float64Array(64);
let dfRoll=NaN,dfCos=1,dfSin=0;
function drawFace(f){faceOrder++;const v=f.v,n=v.length;
 if(n>30){drawFaceSlow(f);return}
 let behind=0;
 for(let i=0;i<n;i++){const p=v[i],dx=p[0]-cam.x,dy=p[1]-cam.y,dz=p[2]-cam.z,zz=dx*sy+dz*cy;dfX[i]=dx*cy-dz*sy;dfY[i]=dy*cp-zz*sp;dfZ[i]=zz*cp+dy*sp;if(dfZ[i]<.12)behind++}
 if(behind===n)return;
 let X=dfX,Y=dfY,Z=dfZ,m=n;
 if(behind){m=0;for(let i=0;i<n;i++){const j=(i+1)%n,az=dfZ[i],bz=dfZ[j];if(az>=.12){dcX[m]=dfX[i];dcY[m]=dfY[i];dcZ[m]=az;m++}
   if((az>=.12)!==(bz>=.12)){const t=(.12-az)/(bz-az);dcX[m]=mix(dfX[i],dfX[j],t);dcY[m]=mix(dfY[i],dfY[j],t);dcZ[m]=.12;m++}}
  X=dcX;Y=dcY;Z=dcZ}
 if(cameraRoll!==dfRoll){dfRoll=cameraRoll;dfCos=Math.cos(cameraRoll);dfSin=Math.sin(cameraRoll)}
 const cos=dfCos,sin=dfSin,hw=width*.5,hh=height*.5,precise=f.precise;
 for(let i=0;i<m;i++){const z=Z[i],x=X[i]*focal/z,y=-Y[i]*focal/z,px=hw+x*cos-y*sin,py=hh+x*sin+y*cos;dsZ[i]=1/z;
  if(precise){dsX[i]=px;dsY[i]=py;dqX[i]=px;dqY[i]=py}else{dsX[i]=Math.round(px*2)/2;dsY[i]=Math.round(py*2)/2;dqX[i]=px;dqY[i]=py}}
 const exact=!precise,col=f.col;
 for(let i=2;i<m;i++)triS(dsX[0],dsY[0],dsZ[0],dqX[0],dqY[0],dsX[i-1],dsY[i-1],dsZ[i-1],dqX[i-1],dqY[i-1],dsX[i],dsY[i],dsZ[i],dqX[i],dqY[i],exact,col)}
function drawFaceSlow(f){let vs=f.v.map(coords);if(vs.every(p=>p[2]<.12))return;if(vs.some(p=>p[2]<.12)){let out=[];for(let i=0;i<vs.length;i++){let a=vs[i],b=vs[(i+1)%vs.length];if(a[2]>=.12)out.push(a);if((a[2]>=.12)!==(b[2]>=.12)){let t=(.12-a[2])/(b[2]-a[2]);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.12])}}vs=out}
let ps=vs.map(v=>screen(v,f.precise));for(let i=2;i<ps.length;i++)triangle(ps[0],ps[i-1],ps[i],f.col)}
// (1.33) Faces fixas do cenário: uma esfera em volta de cada face (calculada uma vez) descarta as que estão atrás da
// câmera ou fora do quadro antes de transformar os vértices. As que ficam passam pelo drawFace de sempre.
function drawFaceStatic(f){
 let s=f._s;
 if(!s){let x=0,y=0,z=0;const v=f.v,n=v.length;for(const p of v){x+=p[0];y+=p[1];z+=p[2]}x/=n;y/=n;z/=n;let r=0;for(const p of v)r=Math.max(r,Math.hypot(p[0]-x,p[1]-y,p[2]-z));s=f._s=[x,y,z,r+.01]}
 const dx=s[0]-cam.x,dy=s[1]-cam.y,dz=s[2]-cam.z,zz=dx*sy+dz*cy,X=dx*cy-dz*sy,Y=dy*cp-zz*sp,Z=zz*cp+dy*sp,r=s[3];
 if(Z+r<.12)return;
 if(f.bx&&boxBack(f))return;
 const roll=Math.abs(cameraRoll)>.001,kx=roll?cullKd:cullKx,ky=roll?cullKd:cullKy;
 if((Math.abs(X)-Z*kx)*cullNx>r||(Math.abs(Y)-Z*ky)*cullNy>r)return;
 drawFace(f);
}
// Face de trás de caixa: a câmera está atrás do plano da face e fora da caixa. Calculado uma vez a partir dos
// vértices finais (depois de espelhar ou mover o cenário). Caixa achatada ou face torta não entra.
function boxBack(f){let b=f._bb;
 if(b===undefined){b=f._bb=null;const v=f.v;if(v.length>=3){let cx=0,cy=0,cz=0,k=0,x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(const g of f.bx)for(const p of g.v){cx+=p[0];cy+=p[1];cz+=p[2];k++;x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2])}
  cx/=k;cy/=k;cz/=k;const A=v[0],B=v[1],C=v[2],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],wx=C[0]-A[0],wy=C[1]-A[1],wz=C[2]-A[2];let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const len=Math.hypot(nx,ny,nz);
  if(len>1e-6&&f.bx.length>=5&&x1-x0>.02&&y1-y0>.02&&z1-z0>.02){nx/=len;ny/=len;nz/=len;let fx=0,fy=0,fz=0;for(const p of v){fx+=p[0];fy+=p[1];fz+=p[2]}fx/=v.length;fy/=v.length;fz/=v.length;
   let flat=true;for(const p of v)if(Math.abs((p[0]-fx)*nx+(p[1]-fy)*ny+(p[2]-fz)*nz)>1e-4)flat=false;
   if((fx-cx)*nx+(fy-cy)*ny+(fz-cz)*nz<0){nx=-nx;ny=-ny;nz=-nz}
   if(flat)b=f._bb=[nx,ny,nz,fx*nx+fy*ny+fz*nz,x0,y0,z0,x1,y1,z1]}}}
 if(!b)return false;
 if(cam.x>b[4]&&cam.x<b[7]&&cam.y>b[5]&&cam.y<b[8]&&cam.z>b[6]&&cam.z<b[9])return false;
 return cam.x*b[0]+cam.y*b[1]+cam.z*b[2]-b[3]<-.01}
let cullKx=1,cullKy=1,cullKd=1,cullNx=1,cullNy=1;
function cullSetup(){cullKx=width*.5/focal*1.02;cullKy=height*.5/focal*1.02;cullKd=Math.hypot(width*.5,height*.5)/focal*1.02;const rx=Math.abs(cameraRoll)>.001?cullKd:cullKx,ry=Math.abs(cameraRoll)>.001?cullKd:cullKy;cullNx=1/Math.hypot(1,rx);cullNy=1/Math.hypot(1,ry)}
function resize(){let r=canvas.getBoundingClientRect();let ratio=Math.min(1,480/r.width,300/r.height);width=canvas.width=Math.max(2,Math.round(r.width*ratio));height=canvas.height=Math.max(2,Math.round(r.height*ratio));focal=height*.83;img=ctx.createImageData(width,height);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(width*height);weaponDepth=new Float32Array(width*height)}
