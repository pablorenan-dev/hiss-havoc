'use strict';
// render(): monta o quadro inteiro (mundo, efeitos, arma, mira e filtros).
function render(){focal=height*.83*(1+zoom*(weapon===4?1.48:.44)-sprintBlend*.09-Math.max(dashBlend*.12,momentumStrength()*.10))*(1+viewFov);cy=Math.cos(cam.yaw);sy=Math.sin(cam.yaw);cp=Math.cos(cam.pitch);sp=Math.sin(cam.pitch);sky();cullSetup();const insideCastle=cam.z>66;if(campaignInCrypt()){for(const f of campaignFaces())drawFaceStatic(f)}else{for(let f of map)if(!insideCastle||f.zmax>38)drawFaceStatic(f);if(cam.z>36)for(const f of castleInterior)drawFaceStatic(f)}layer=[];for(let e of mode==='intro'?mascots:mobs){if(coords([e.x,1,e.z])[2]<-2)continue;drawSpawningSnake(e);if(e.burn>0)drawBurning(e)}drawMysteryBox();
for(let shot of venom){const u=clamp(shot.t/shot.duration,0,1),x=mix(shot.src[0],shot.x,u),z=mix(shot.src[2],shot.z,u),y=mix(shot.src[1],shot.endY??floorHeight(shot.x,shot.z)+.07,u)+(shot.arc??3.7)*4*u*(1-u);
 blob(x,y,z,.21*(shot.size??1),.24*(shot.size??1),.21*(shot.size??1),shot.reflected?(shot.perfect?'ffe27a':'d8f6ff'):shot.color??'3caff4',8,4);const R=shot.radius??2.15;
 for(let i=0;i<24;i++){let a=i*TAU/24,b=(i+1)*TAU/24;let mark=(a,r)=>{const x=shot.x+Math.cos(a)*r,z=shot.z+Math.sin(a)*r;return [x,floorHeight(x,z)+.075,z]};face([mark(a,R-.16),mark(b,R-.16),mark(b,R),mark(a,R)],shot.reflected?'7be8ff':shot.ring??'7be8ff',.86+.14*Math.cos(u*20))}
}for(const ember of embers){
 const fade=1-ember.t/ember.life,grow=Math.min(1,ember.t*5),r=.62*grow*(.55+.45*fade);
 if(r<.05)continue;
 const y=floorHeight(ember.x,ember.z)+.06,hot=Math.sin(clock*13+ember.spin)>0;
 const corner=(a,rr)=>[ember.x+Math.cos(ember.spin+a)*rr,y,ember.z+Math.sin(ember.spin+a)*rr];
 face([corner(0,r),corner(1.4,r*.8),corner(3.1,r),corner(4.6,r*.85)],fade>.5?(hot?'ff8a2a':'ff5a1a'):'8a2a12',1.25);
 if(fade>.3)face([corner(.7,r*.45),corner(2.2,r*.4),corner(3.8,r*.5),corner(5.3,r*.4)].map(([x,yy,z])=>[x,yy+.01,z]),hot?'ffe07a':'ffb347',1.3);
}drawDistricts();drawCastle();drawBossWaves();
for(const drop of drops)drawDrop(drop);
for(const field of electricFields)drawElectricField(field);
drawBlood();drawGore();
for(const shot of projectiles)drawProjectile(shot);
for(const f of flames)drawFlame(f);
for(const b of bombs)drawBomb(b);for(let f of fx){let s=f.r*(.2+.8*(f.shrink?f.t/f.life:1-f.t/f.life));if(f.ring){for(let i=0;i<28;i++){
 const a=i*TAU/28,b=(i+1)*TAU/28,at=(ang,r)=>[f.x+Math.cos(ang)*r,f.y,f.z+Math.sin(ang)*r];
 face([at(a,s),at(b,s),at(b,s-.24),at(a,s-.24)],f.color,1);
 }}else if(f.plasma){for(let i=0;i<9;i++){const a=i*TAU/9;blob(f.x+Math.cos(a)*s*.70,f.y+Math.sin(a*2)*s*.23,f.z+Math.sin(a)*s*.70,s*.19,s*.19,s*.19,f.color,6,3)}}else blob(f.x,f.y,f.z,s,s,s,f.color,8,4)}for(let f of layer)drawFace(f);nightPass();drawBloodMoon();const showWeapon=mode!=='intro'&&!sniperScoped();
if(showWeapon)drawFirstPerson();
retroColors();ctx.putImageData(img,0,0);drawBeaconOverlay();drawSmoke(showWeapon);drawSlideWind();
{const ret=$('reticle'),holo=weapon===5&&zoom>.45;ret.style.opacity=String(weapon===5||adsSide()>-.25?1:1-clamp((zoom-.36)*3,0,1));if(ret.classList.contains('ray-holo')!==holo)ret.classList.toggle('ray-holo',holo)}
if(mode==='live'&&sniperScoped()){
 const radius=height*.43;ctx.fillStyle='#0a0e13';ctx.beginPath();ctx.rect(0,0,width,height);ctx.arc(width/2,height/2,radius,0,TAU);ctx.fill('evenodd');
 ctx.strokeStyle='#151922';ctx.beginPath();ctx.moveTo(width/2-radius,height/2);ctx.lineTo(width/2+radius,height/2);ctx.moveTo(width/2,height/2-radius);ctx.lineTo(width/2,height/2+radius);ctx.stroke();
}
for(let l of mode==='intro'||weapon===4&&zoom>.35?[]:labels){if(l.box&&boxDraw)continue;if(l.range&&Math.hypot(l.x-cam.x,l.z-cam.z)>l.range)continue;let v=coords([l.x,l.y,l.z]);if(v[2]<1)continue;let [x,y,z]=screen(v);if(x<0||x>=width||y<0||y>=height||depth[(y|0)*width+(x|0)]>z+.018)continue;let size=clamp(focal*.28/v[2],7,12);ctx.font='bold '+size+'px monospace';let w=ctx.measureText(l.text).width;ctx.fillStyle='#24212cd9';ctx.fillRect(x-w/2-4,y-size,w+8,size+5);ctx.fillStyle='#fff0ca';ctx.fillText(l.text,x-w/2,y+1)}
if(nukeFlash>0){ctx.fillStyle='rgba(255,236,206,'+Math.min(1,nukeFlash*1.25)+')';ctx.fillRect(0,0,width,height)}
if(freezeTime>0){ctx.fillStyle='rgba(140,210,255,'+(.10+.04*Math.sin(clock*3))+')';ctx.fillRect(0,0,width,height)}
if(damageFlash>0){ctx.fillStyle='rgba(220,18,39,'+(damageFlash*1.12)+')';ctx.fillRect(0,0,width,height)}}
