'use strict';
// (1.30) Oclusão de ambiente na campanha: escurece os cantos onde duas superfícies se encontram (pé da parede,
// quina de sala, debaixo de mesa, junta de degrau). Feita na tela, depois do mundo e antes da luz e da neblina,
// a partir do próprio buffer de profundidade (que guarda 1/z): numa superfície plana 1/z varia em linha reta na tela,
// então a média de dois vizinhos opostos dá o valor do meio; num canto côncavo o meio fica mais longe que a média.
// Vizinho com salto grande de profundidade (borda de objeto na frente de uma parede) é ignorado, pra não fazer halo.
// Calcula em meia resolução, borra 3x3 e multiplica a cor. Solo e Co-op não usam.
let aoBuf=null,aoTmp=null,aoW=0,aoH=0;
const aoDirs=[[1,0],[0,1],[.71,.71],[.71,-.71],[.92,.38],[.38,.92],[-.38,.92],[-.92,.38]];
function aoWanted(){return typeof camp!=='undefined'&&camp.on&&mode!=='intro'}
function aoPass(){
 const W=width,H=height,hw=W>>1,hh=H>>1;if(hw<2||hh<2)return;
 if(aoW!==hw||aoH!==hh){aoW=hw;aoH=hh;aoBuf=new Float32Array(hw*hh);aoTmp=new Float32Array(hw*hh)}
 const Rw=.6;
 for(let by=0;by<hh;by++){
   const y=by*2;
   for(let bx=0;bx<hw;bx++){
     const x=bx*2,dc=depth[y*W+x],k=by*hw+bx;
     if(dc<=.055){aoBuf[k]=1;continue}// mais longe que 18 m (e o céu): a neblina já cobre
     const rp=Math.min(16,Math.max(1.5,Rw*focal*dc)),rw=rp/(focal*dc),norm=1/(dc*dc*rw),lim=2.6*rw*dc*dc;
     let occ=0,n=0;
     for(let j=0;j<8;j++){
       const r=j<4?rp:rp*.55,ox=Math.round(aoDirs[j][0]*r),oy=Math.round(aoDirs[j][1]*r);
       const x1=x+ox,y1=y+oy,x2=x-ox,y2=y-oy;
       if(x1<0||x1>=W||x2<0||x2>=W||y1<0||y1>=H||y2<0||y2>=H)continue;
       const s1=depth[y1*W+x1],s2=depth[y2*W+x2];
       if(s1<=0||s2<=0||Math.abs(s1-dc)>lim||Math.abs(s2-dc)>lim)continue;
       const m=((s1+s2)*.5-dc)*norm;n++;if(m>0)occ+=m;
     }
     aoBuf[k]=n?1-Math.min(.62,occ/n*1.15):1;
   }
 }
 // borrão 3x3 (separável)
 for(let by=0;by<hh;by++){const o=by*hw;for(let bx=0;bx<hw;bx++){const a=aoBuf[o+(bx>0?bx-1:bx)],b=aoBuf[o+bx],c=aoBuf[o+(bx<hw-1?bx+1:bx)];aoTmp[o+bx]=(a+b+b+c)*.25}}
 for(let by=0;by<hh;by++){const o=by*hw,u=(by>0?by-1:by)*hw,d=(by<hh-1?by+1:by)*hw;for(let bx=0;bx<hw;bx++)aoBuf[o+bx]=(aoTmp[u+bx]+aoTmp[o+bx]*2+aoTmp[d+bx])*.25}
 for(let y=0;y<H;y++){
   const row=Math.min(hh-1,y>>1)*hw;
   for(let x=0,i=y*W;x<W;x++,i++){
     const a=aoBuf[row+Math.min(hw-1,x>>1)];if(a>.995||depth[i]<=0)continue;
     const p=pixels[i];
     pixels[i]=(255<<24)|(((p>>16&255)*a)<<16)|(((p>>8&255)*a)<<8)|((p&255)*a);
   }
 }
}
window.nightPass=(orig=>function(){if(aoWanted())aoPass();return orig.apply(this,arguments)})(window.nightPass);
