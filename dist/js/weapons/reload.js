'use strict';
// Recarga (pump cartucho por cartucho), granada e troca de arma.
// Recarga da pump, cartucho por cartucho: entrada, um ciclo por cartucho e a bombada no fim.
function reload(){
 if(mode!=='live'||weaponSwap||drink||reloading||ammo>=magazineCapacity())return;
 if(!reserve){playDryFire();return}
 pumpLoad=null;
 if(weapon===7){
   const speed=perks.has(1)?.55:1,shells=Math.min(magazineCapacity()-ammo,reserve);
   pumpLoad={shells,loaded:0,intro:.24*speed,shell:.34*speed,rack:.40*speed,racked:false};
   reloadTotal=reloading=pumpLoad.intro+shells*pumpLoad.shell+pumpLoad.rack;
   hud();return;
 }
 reloadTotal=guns[weapon].load*(perks.has(1)?.55:1);
 reloading=reloadTotal;
 playReloadSound(reloadTotal);hud();
}
function cancelPumpReload(){
 stopReloadSound();reloading=reloadTotal=0;pumpLoad=null;hud();
}
function updatePumpLoad(){
 const L=pumpLoad,e=reloadTotal-reloading;
 const due=clamp(Math.floor((e-L.intro-.65*L.shell)/L.shell)+1,0,L.shells);
 while(L.loaded<due&&reserve>0&&ammo<magazineCapacity()){ammo++;reserve--;L.loaded++;playShellIn();hud()}
 if(!L.racked&&e>=L.intro+L.shells*L.shell+L.rack*.4){L.racked=true;playPumpRack()}
}
// Fase da animação da pump: cada cartucho repete o mesmo ciclo do braço.
function pumpPhase(){
 const L=pumpLoad,e=reloadTotal-reloading,body=L.intro+L.shells*L.shell;
 if(e<L.intro)return .12*e/L.intro;
 if(e<body)return .12+((e-L.intro)%L.shell)/L.shell*.17;
 return clamp(.80+(e-body)/L.rack*.2,.80,1);
}
function toss(){startToss()}
function equipSlot(index){
 if(mode!=='live'||drink||index===active||weaponSwap?.index===index||!slots[index])return;
 stopReloadSound();reloading=reloadTotal=0;
 weaponSwap={index,elapsed:0,swapped:false};
 sfxNamed('ammo',.4);sound(410,.08,'triangle');hud();
}
function updateWeaponSwap(dt){
 if(!weaponSwap)return;
 weaponSwap.elapsed+=dt;
 if(!weaponSwap.swapped&&weaponSwap.elapsed>=.14){
   const {index}=weaponSwap;
   slots[active]={weapon,ammo,reserve,packed};
   active=index;
   ({weapon,ammo,reserve,packed}=slots[index]);
   weaponSwap.swapped=true;
   sfxNamed('ammo',.4,1.2);sound(555,.065,'triangle');hud();
 }
 if(weaponSwap.elapsed>=.34)weaponSwap=null;
}
