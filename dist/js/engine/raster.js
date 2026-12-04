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
 return precise?[px,py,1/v[2]]:[Math.round(px*2)/2,Math.round(py*2)/2,1/v[2]];
}
function triangle(a,b,c,color){let minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),maxX=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0]))),minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),maxY=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])));if(minX>maxX||minY>maxY)return;
let ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],yy=c[1],det=(by-yy)*(ax-cx)+(cx-bx)*(ay-yy);if(Math.abs(det)<.00001)return;
let uX=(by-yy)/det,uY=(cx-bx)/det,vX=(yy-ay)/det,vY=(ax-cx)/det;
for(let y=minY;y<=maxY;y++){let u=uX*(minX-cx)+uY*(y-yy),v=vX*(minX-cx)+vY*(y-yy),idx=y*width+minX;for(let x=minX;x<=maxX;x++,idx++,u+=uX,v+=vX){if(u<-.00001||v<-.00001||u+v>1.00001)continue;let z=c[2]+u*(a[2]-c[2])+v*(b[2]-c[2]);if(z>=depth[idx]){depth[idx]=z;pixels[idx]=color}}}}
function drawFace(f){let vs=f.v.map(coords);if(vs.every(p=>p[2]<.12))return;if(vs.some(p=>p[2]<.12)){let out=[];for(let i=0;i<vs.length;i++){let a=vs[i],b=vs[(i+1)%vs.length];if(a[2]>=.12)out.push(a);if((a[2]>=.12)!==(b[2]>=.12)){let t=(.12-a[2])/(b[2]-a[2]);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.12])}}vs=out}
let ps=vs.map(v=>screen(v,f.precise));for(let i=2;i<ps.length;i++)triangle(ps[0],ps[i-1],ps[i],f.col)}
function resize(){let r=canvas.getBoundingClientRect();let ratio=Math.min(1,480/r.width,300/r.height);width=canvas.width=Math.max(2,Math.round(r.width*ratio));height=canvas.height=Math.max(2,Math.round(r.height*ratio));focal=height*.83;img=ctx.createImageData(width,height);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(width*height);weaponDepth=new Float32Array(width*height)}
