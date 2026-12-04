'use strict';
// Modelos 3D das armas em primeira pessoa (makeWeaponModel) e as formas que eles usam.
function gunFrame(x,y,z,width,height,length,color,sides=8){
 const ring=(plane,i)=>{
   const a=TAU*(i+.5)/sides;
   return [x+Math.cos(a)*width/2,y+Math.sin(a)*height/2,plane];
 };
 const back=z-length/2,front=z+length/2;
 for(let i=0;i<sides;i++){
   const j=(i+1)%sides;
   face([ring(back,i),ring(back,j),ring(front,j),ring(front,i)],color,
     .77+.27*(Math.sin(TAU*(i+1)/sides)+1)/2);
 }
 face(Array.from({length:sides},(_,i)=>ring(back,i)),color,.82);
 face(Array.from({length:sides},(_,i)=>ring(front,i)),color,.66);
}
function pulse(age,start,end){
 return age>start&&age<end?Math.sin(Math.PI*(age-start)/(end-start)):0;
}
// Side profile (z,y) extruded across x. Each profile must be convex.
function prism(x,w,pts,col){
 const a=x-w/2,b=x+w/2;let area=0;
 for(let i=0;i<pts.length;i++){const [z0,y0]=pts[i],[z1,y1]=pts[(i+1)%pts.length];area+=z0*y1-z1*y0}
 const s=area>0?1:-1;
 for(let i=0;i<pts.length;i++){
   const [z0,y0]=pts[i],[z1,y1]=pts[(i+1)%pts.length];
   const ny=-s*(z1-z0)/(Math.hypot(z1-z0,y1-y0)||1);
   face([[a,y0,z0],[b,y0,z0],[b,y1,z1],[a,y1,z1]],col,ny>=0?.86+.26*ny:.86+.16*ny);
 }
 face(pts.map(([z,y])=>[a,y,z]),col,.82);
 face(pts.map(([z,y])=>[b,y,z]),col,.92);
}
// Tapered round tube along z, from z0 (width w0) to z1 (width w1).
function tube(x,y,z0,z1,w0,w1,col,sides=8,h0=w0,h1=w1){
 const ring=(z,w,h,i)=>{const a=TAU*(i+.5)/sides;return [x+Math.cos(a)*w/2,y+Math.sin(a)*h/2,z]};
 for(let i=0;i<sides;i++){
   const j=(i+1)%sides;
   face([ring(z0,w0,h0,i),ring(z0,w0,h0,j),ring(z1,w1,h1,j),ring(z1,w1,h1,i)],col,
     .77+.27*(Math.sin(TAU*(i+1)/sides)+1)/2);
 }
 face(Array.from({length:sides},(_,i)=>ring(z0,w0,h0,i)),col,.82);
 face(Array.from({length:sides},(_,i)=>ring(z1,w1,h1,i)),col,.66);
}
// Rounded stock lofted through cross-sections [z, top, bottom, width].
function loft(x,sections,col,sides=12){
 const ring=([z,top,bottom,w],i)=>{
   const a=TAU*(i+.5)/sides,c=Math.cos(a),n=Math.sin(a);
   const r=(v)=>Math.sign(v)*Math.abs(v)**.6;
   return [x+r(c)*w/2,(top+bottom)/2+r(n)*(top-bottom)/2,z];
 };
 for(let k=0;k<sections.length-1;k++)for(let i=0;i<sides;i++){
   const j=(i+1)%sides;
   face([ring(sections[k],i),ring(sections[k],j),ring(sections[k+1],j),ring(sections[k+1],i)],col,
     .77+.33*(Math.sin(TAU*(i+1)/sides)+1)/2);
 }
 const last=sections[sections.length-1];
 face(Array.from({length:sides},(_,i)=>ring(last,i)),col,.8);
}
// Raked pistol grip under the receiver, where the trigger hand closes.
function pistolGrip(x,w,col,top=-.25){
 prism(x,w,[[.555,top],[.675,top],[.635,-.43],[.52,-.43]],col);
}
function triggerGuard(x,z0,z1,top,col){
 box(x,top-.062,(z0+z1)/2,.02,.012,z1-z0,col);
 box(x,top-.062,z1-.006,.02,.062,.012,col);
 box(x,top-.05,z0+.045,.012,.05,.012,'1b1f26');
}
let breakAngle=0;
// Magazine swap shared by the pistol, SMG and carbine: hand presses the release, the old mag falls,
// a fresh one comes up from the pouch and seats, then the hand moves on to the weapon's own action.
function magSwap(p,rest,seat,action,rake=0){
 const pouch=[seat[0]-.22,-.80,.45];
 const hand=keyPath(p,[[0,rest],[.10,add3(seat,[-.04,-.02,0])],[.14,add3(seat,[-.06,-.12,-.02])],[.26,pouch],[.32,pouch],
   [.44,add3(seat,[-.01,-.24,-.03-.24*rake])],[.50,add3(seat,[0,-.12,-.12*rake])],[.56,seat],[.60,seat],...action]);
 const dropped=p>=.14?fall((p-.14)*reloadTotal):0;
 return {hand,dropped,carried:p>=.30&&p<.56,offset:[hand[0]-seat[0],hand[1]-seat[1],hand[2]-seat[2]],empty:p>=.14&&p<.30};
}
function makeWeaponModel(age,p,handling,bare=false){
 const x=.32,muzzle=.78+barrelLengths[weapon],r=reloading>0,T=reloadTotal||1;
 const metal=packed?'544161':'45505a',steel=packed?'7ca6ae':'727e87',black='222832';
 const wood=packed?'8161a4':'9a6141',accent=packed?'90ecff':'c7a981';
 const darkWood=packed?'6a4f8f':'6e4530',polymer=packed?'4a3d5c':'2c333d';
 const fireSlide=age<.075?Math.sin(Math.PI*age/.075):0;
 let support=null,glowWidth=.09,work=null,grip=[0,0,0];
 breakAngle=0;

 if(weapon===0){
   // Compact striker pistol: the slide snaps back on every shot, locks open on empty and is racked after a reload.
   const seat=[x-.005,-.50,.585];
   const swap=r?magSwap(p,[x-.26,-.78,.45],seat,[[.68,[x-.035,-.12,.64]],[.74,[x-.035,-.12,.64]],[.79,[x-.035,-.12,.53]],[.83,[x-.08,-.09,.49]],[.96,[x-.26,-.78,.45]]],.21):null;
   const fire=age<.032?age/.032*.12:age<.11?.12*(1-(age-.032)/.078):0;
   const locked=ammo===0&&!(r&&p>.80)?.12:0;
   const rack=r?.12*span(p,.74,.79)*(1-span(p,.80,.815)):0;
   const s=Math.max(fire,locked,rack);
   prism(x,.092,[[.52-s,-.245],[.975-s,-.245],[.975-s,-.182],[.958-s,-.166],[.537-s,-.166],[.52-s,-.18]],steel);
   for(let i=0;i<6;i++)for(const side of [-1,1])box(x+side*.047,-.236,.545+i*.018-s,.004,.06,.007,black);
   box(x+.046,-.205,.80-s,.004,.034,.11,black);
   if(s>.03)box(x,-.2,.86,.05,.03,.1,'c9a35a');
   tube(x,-.207,.94,.98,.046,.046,metal,8);
   prism(x,.086,[[.535,-.245],[.95,-.245],[.95,-.278],[.72,-.288],[.6,-.292],[.545,-.27]],polymer);
   for(let i=0;i<3;i++)box(x,-.285,.80+i*.045,.074,.01,.022,black);
   pistolGrip(x,.084,polymer);
   triggerGuard(x,.655,.76,-.286,polymer);
   box(x,-.166,.95-s,.014,.022,.02,black);
   box(x,-.145,.95-s,.008,.004,.012,accent);
   for(const side of [-1,1])box(x+side*.024,-.166,.56-s,.016,.022,.024,black);
   // Raked to follow the grip so the magazine stays inside it.
   const mag=o=>{
     prism(x+o[0],.066,[[.575+o[2],-.27+o[1]],[.655+o[2],-.27+o[1]],[.618+o[2],-.445+o[1]],[.538+o[2],-.445+o[1]]],'3b4350');
     prism(x+o[0],.076,[[.533+o[2],-.445+o[1]],[.623+o[2],-.445+o[1]],[.623+o[2],-.457+o[1]],[.533+o[2],-.457+o[1]]],black);
   };
   if(!swap||p<.14)mag([0,0,0]);
   else{
     if(swap.dropped<1.4)mag([-.02*swap.dropped,-swap.dropped,-.21*Math.min(swap.dropped,.25)]);
     if(swap.carried)mag(swap.offset);else if(!swap.empty)mag([0,0,0]);
     if(p<.96)work=swap.hand;
   }
   glowWidth=.094;
 }else if(weapon===1){
   // Roller-delayed SMG: mag swap, then the cocking handle is pulled back, locked and slapped home.
   const rest=[x-.062,-.35,1.115],seat=[x-.01,-.56,.93];
   const swap=r?magSwap(p,rest,seat,[[.65,[x-.10,-.165,1.125]],[.71,[x-.10,-.165,1.01]],[.745,[x-.11,-.08,1.0]],[.78,[x-.10,-.165,1.11]],[.92,rest]]):null;
   const pull=r?span(p,.65,.71)*(1-span(p,.765,.78)):0;
   tube(x,-.215,.57,1.03,.098,.098,metal,10,.102,.102);
   prism(x,.084,[[.56,-.25],[.80,-.25],[.80,-.285],[.66,-.30],[.56,-.28]],polymer);
   tube(x,-.232,1.03,1.20,.12,.112,black,8,.136,.126);
   for(let i=0;i<4;i++)box(x,-.288,1.06+i*.035,.096,.01,.016,'2d343d');
   tube(x-.03,-.172,.93,1.19,.034,.034,metal,6);
   box(x-.072,-.18,1.12-.11*pull,.05,.016,.022,black);
   tube(x,-.215,1.20,1.265,.05,.05,steel,8);
   tube(x,-.215,1.215,1.265,.066,.066,black,8);
   for(const side of [-1,1])box(x+side*.026,-.172,1.17,.012,.05,.018,black);
   box(x,-.172,1.17,.006,.032,.006,accent);
   box(x,-.172,.64,.07,.012,.04,black);
   for(const side of [-1,1])box(x+side*.022,-.164,.64,.014,.024,.04,black);
   box(x,-.31,.875,.084,.05,.082,polymer);
   const mag=o=>{
     prism(x+o[0],.066,[[.84+o[2],-.30+o[1]],[.92+o[2],-.30+o[1]],[.94+o[2],-.43+o[1]],[.855+o[2],-.435+o[1]]],'384756');
     prism(x+o[0],.066,[[.855+o[2],-.435+o[1]],[.94+o[2],-.43+o[1]],[.985+o[2],-.52+o[1]],[.90+o[2],-.53+o[1]]],'384756');
   };
   if(!swap||p<.14)mag([0,0,0]);
   else{
     if(swap.dropped<1.4)mag([0,-swap.dropped,.04*swap.dropped]);
     if(swap.carried)mag(swap.offset);else if(!swap.empty)mag([0,0,0]);
     work=swap.hand;
   }
   box(x+.05,-.218,.80-fireSlide*.07-pull*.08,.012,.03,.08,steel);
   for(const side of [-1,1])tube(x+side*.036,-.232,.44,.58,.022,.022,'59636c',6);
   prism(x,.09,[[.425,-.2],[.445,-.2],[.445,-.33],[.425,-.33]],black);
   triggerGuard(x,.655,.77,-.285,polymer);
   pistolGrip(x,.084,polymer);
   support=[1.115,-.35];glowWidth=.104;
 }else if(weapon===2){
   // Side-by-side coach gun: breaks open, flicks the spent shells out, loads two fresh ones and snaps shut.
   const start=layer.length,hinge=[x,-.25,.86];
   const open=r?bump(p,.02,.15,.74,.80):0;
   breakAngle=open*.8;
   for(const side of [-1,1]){
     tube(x+side*.036,-.205,.85,muzzle,.074,.066,steel,10);
     tube(x+side*.036,-.205,muzzle-.02,muzzle,.072,.072,metal,10);
   }
   box(x,-.175,(muzzle+.85)/2,.026,.012,muzzle-.85,metal);
   box(x,-.25,(muzzle+.85)/2,.03,.012,muzzle-.85,metal);
   box(x,-.165,muzzle-.03,.012,.012,.012,accent);
   prism(x,.12,[[.86,-.232],[1.17,-.232],[1.17,-.252],[1.13,-.275],[.88,-.282]],wood);
   const spent=r&&p<.19,loaded=[!r||p>=.47,!r||p>=.67];
   if(breakAngle>.01)[1,-1].forEach((side,i)=>{
     if(!spent&&!loaded[i]){tube(x+side*.036,-.205,.849,.851,.05,.05,'101216',8);return}
     tube(x+side*.036,-.205,.838,.852,.072,.072,spent?'8a6d3e':'d2a85e',8);
     tube(x+side*.036,-.205,.852,.87,.06,.06,spent?'6f3328':'b0452f',8);
   });
   if(breakAngle>.01)xform(start,hinge,-breakAngle,0,0);
   const chamber=side=>rotate3([x+side*.036,-.205,.85],hinge,-breakAngle,0,0);
   const axis=[0,Math.sin(-breakAngle),Math.cos(breakAngle)];
   // Spent shells kick up and back out of the breech.
   if(r&&p>.19){
     const te=(p-.19)*T;
     if(te<.7)for(const side of [1,-1]){
       const o=add3(chamber(side),[(side*.25+.35)*te,2.0*te-fall(te)*1.25,-.35*te]);
       const a=te*16*side,d=[Math.sin(a)*.3,Math.cos(a),-Math.sin(a)*.6];
       limb(o,add3(o,norm3(d),.11),.032,.032,'6f3328',6);
       limb(add3(o,norm3(d),-.012),o,.035,.035,'8a6d3e',6);
     }
   }
   const rest=[x-.062,-.335,1.03];
   if(r){
     const c1=chamber(1),c2=chamber(-1),pouch=[x-.24,-.78,.52];
     const behind=(c,k)=>add3(add3(c,axis,-k),[-.06,-.012,0]);
     work=keyPath(p,[[0,rest],[.10,[x-.07,-.44,.98]],[.18,[x-.12,-.52,.80]],[.27,pouch],[.32,pouch],[.42,behind(c1,.20)],[.47,behind(c1,.065)],
       [.52,pouch],[.62,behind(c2,.20)],[.67,behind(c2,.065)],[.72,[x-.10,-.46,.88]],[.77,[x-.07,-.40,1.0]],[.86,rest]]);
     for(const [a,b] of [[.30,.47],[.50,.67]])if(p>=a&&p<b){
       const rear=add3(add3(work,[.06,.012,0]),axis,.065);
       limb(rear,add3(rear,axis,.012),.036,.036,'d2a85e',8);
       limb(add3(rear,axis,.012),add3(rear,axis,.125),.031,.031,'b0452f',8);
     }
   }
   prism(x,.145,[[.62,-.19],[.86,-.19],[.86,-.25],[.80,-.30],[.67,-.31],[.62,-.29]],metal);
   const hammer=age<.05?1-age/.05:0;
   for(const side of [-1,1])prism(x+side*.032,.022,[[.6-.02*hammer,-.17],[.64,-.19],[.66,-.215],[.62,-.215]],black);
   box(x,-.192,.61,.03,.012,.05,black);
   prism(x,.11,[[.62,-.20],[.62,-.29],[.53,-.31],[.47,-.30],[.49,-.21]],wood);
   prism(x,.12,[[.49,-.205],[.47,-.31],[.36,-.37],[.36,-.212]],wood);
   triggerGuard(x,.645,.765,-.30,metal);
   box(x,-.34,.70,.012,.04,.012,'1b1f26');
   pistolGrip(x,.09,wood,-.29);
   support=[1.03,-.335];glowWidth=.15;
 }else if(weapon===5){
   // Raygun: coils flare outward on each shot; a reload swaps the glowing cell and the coils charge back up one by one.
   const rest=[x-.062,-.364,.93],seatHand=[x,-.105,.70];
   const charged=i=>!r||p>.64+i*.07;
   gunFrame(x,-.263,.76,.235,.194,.30,'643d68');
   gunFrame(x,-.23,1.02,.224,.172,.32,packed?'7d59b2':'3b6162');
   for(let i=0;i<3;i++){
     const flare=pulse(age,i*.035,.13+i*.035),glow=charged(i)?(packed?'b792ff':'61cfac'):'27413c';
     gunFrame(x,-.23,.89+i*.102,.249+flare*.035,.192+flare*.03,.040,flare>.3?'c8ffe9':glow);
   }
   gunFrame(x,-.23,muzzle-.012,.14,.133,.077,metal);
   gunFrame(x,-.23,muzzle+.025,.087,.085,.034,age<.12||!r||p>.85?'78ffcc':'2f5a4c');
   box(x,-.186,.65,.095,.021,.109,'548f94');
   box(x,-.160,muzzle-.028,.023,.041,.031,black);
   box(x,-.121,muzzle-.028,.017,.005,.032,'9effdc');
   for(const side of [-1,1]){box(x+side*.043,-.16,.62,.022,.038,.037,black);box(x+side*.043,-.123,.62,.013,.005,.038,accent)}
   box(x,-.40,.61,.109,.164,.134,black);
   const cell=(c,spin=0)=>{
     const d=[0,Math.sin(spin),Math.cos(spin)];
     limb(add3(c,d,-.06),add3(c,d,.06),.04,.04,packed?'c9a4ff':'78ffcc',8);
     limb(add3(c,d,-.072),add3(c,d,-.058),.044,.044,metal,8);
     limb(add3(c,d,.058),add3(c,d,.072),.044,.044,metal,8);
   };
   const seat=[x,-.14,.70];
   if(!r||p<.12)cell(seat);
   else{
     const te=(p-.12)*T;
     if(te<.8)cell(add3(seat,[-.25*te,1.5*te-fall(te)*1.3,-.4*te]),te*9);
     if(p>=.58)cell(seat);
     work=keyPath(p,[[0,rest],[.10,[x-.05,-.14,.74]],[.14,[x-.10,-.06,.70]],[.24,[x-.24,-.60,.6]],[.32,[x-.24,-.60,.6]],[.50,add3(seatHand,[-.02,.08,0])],[.58,seatHand],[.66,[x-.10,-.22,.84]],[.80,rest]]);
     if(p>=.32&&p<.58)cell(add3(work,[0,-.035,0]));
   }
   support=[.93,-.364];glowWidth=.25;
 }else if(weapon===6){
   // Magnum revolver: hammer and cylinder index on each shot; a reload swings the cylinder out, dumps the brass
   // muzzle-up and drops in six rounds with a speedloader before the cylinder is flicked shut.
   const chrome=packed?'a6d8e4':'c9d1d8',chromeDark=packed?'7fa9c4':'98a3ad',chromeLight=packed?'d4f4ff':'e8edf1';
   const rubber='1f2329';
   prism(x,.08,[[.65,-.178],[.91,-.178],[.91,-.315],[.72,-.32],[.65,-.28]],chrome);
   box(x-.041,-.27,.83,.006,.022,.04,chromeDark);
   const open=r?bump(p,.04,.14,.74,.80):0,ox=-.16*open,oy=-.05*open,cx=x+ox,cy=-.25+oy;
   tube(cx,cy,.70,.715,.15,.17,chromeDark,12);
   tube(cx,cy,.715,.875,.17,.17,chrome,12);
   tube(cx,cy,.875,.885,.17,.15,chromeDark,12);
   if(open>.05)tube(x-.02+ox*.5,-.31+oy*.5,.72,.86,.03,.03,chromeDark,6);
   const rotation=(sprayIndex+pulse(age,0,.16))*TAU/6+(r?span(p,.66,.74)*TAU/3:0);
   const state=!r||p>=.62?'live':p<.19?'spent':'empty';
   for(let i=0;i<6;i++){
     const a=i*TAU/6+rotation+TAU/12;
     box(cx+Math.cos(a)*.083,cy+Math.sin(a)*.083-.012,.80,.016,.024,.12,'7d8790');
     const b=a-TAU/12,hx=cx+Math.cos(b)*.048,hy=cy+Math.sin(b)*.048;
     tube(hx,hy,.694,.70,.03,.03,state==='live'?'c98a5a':state==='spent'?'8f6a45':'15181c',6);
   }
   if(r&&p>.19){
     const te=(p-.19)*T;
     if(te<.55)for(let i=0;i<6;i++){
       const b=i*TAU/6+rotation,hx=cx+Math.cos(b)*.048,hy=cy+Math.sin(b)*.048,slide=fall(te)*1.6+i*.004;
       limb([hx+Math.cos(b)*slide*.15,hy+Math.sin(b)*slide*.15,.70-slide],[hx+Math.cos(b)*slide*.15,hy+Math.sin(b)*slide*.15,.70-slide+.13],.014,.014,'b98a52',6);
     }
   }
   if(r){
     const loader=keyPath(p,[[.36,[cx-.18,cy-.40,.45]],[.54,[cx,cy,.53]],[.62,[cx,cy,.574]],[.66,[cx,cy,.574]],[.76,[cx-.2,cy-.42,.5]]]);
     work=keyPath(p,[[0,[x-.26,-.66,.5]],[.10,[x-.13,-.30,.78]],[.16,[x-.15,-.34,.76]],[.30,[x-.26,-.72,.45]],[.36,add3(loader,[0,-.035,-.06])],
       [.62,[cx,cy-.035,.514]],[.66,[cx,cy-.035,.514]],[.71,[x-.18,-.48,.62]],[.76,[x-.13,-.30,.80]],[.90,[x-.26,-.66,.5]]]);
     if(p>.32&&p<.66){
       const l=p<.36?add3(work,[0,.035,.06]):loader;
       box(l[0],l[1]-.006,l[2]-.025,.07,.012,.03,'2a2f36');
       tube(l[0],l[1],l[2]-.03,l[2],.105,.105,'2a2f36',10);
       for(let i=0;i<6;i++){const b=i*TAU/6+rotation;tube(l[0]+Math.cos(b)*.048,l[1]+Math.sin(b)*.048,l[2],l[2]+.12,.028,.026,'c98a5a',6)}
     }
     if(p>=.96)work=null;
   }
   tube(x,-.214,.91,muzzle,.068,.066,chrome,12);
   prism(x,.058,[[.91,-.235],[muzzle,-.235],[muzzle,-.272],[muzzle-.035,-.292],[.91,-.296]],chrome);
   box(x-.03,-.276,(muzzle+.91)/2,.004,.008,muzzle-.95,chromeDark);
   box(x,-.188,(muzzle+.91)/2,.026,.008,muzzle-.91,chrome);
   box(x,-.17,(muzzle+.92)/2,.03,.008,muzzle-.92,chromeLight);
   const vents=8,len=muzzle-.95;
   for(let i=0;i<=vents;i++)box(x,-.18,.94+i*len/vents,.026,.01,.026,chrome);
   prism(x,.014,[[muzzle-.075,-.162],[muzzle-.008,-.162],[muzzle-.008,-.14],[muzzle-.03,-.14]],chromeDark);
   box(x,-.178,.70,.034,.016,.06,'2a2f36');
   for(const side of [-1,1])box(x+side*.012,-.162,.69,.008,.022,.02,'2a2f36');
   const cock=age<.03?1:age<.3?.8*span(age,.12,.28):1;
   const hb=.04*(1-cock);
   prism(x,.024,[[.585+hb,-.16+hb*.4],[.62+hb,-.155+hb*.4],[.67,-.205],[.655,-.235],[.635,-.215]],chromeDark);
   prism(x,.086,[[.585,-.27],[.70,-.29],[.655,-.455],[.53,-.45],[.54,-.33]],rubber);
   for(let i=0;i<3;i++)box(x,-.40+i*.045,.668-i*.012,.088,.022,.026,rubber);
   triggerGuard(x,.71,.82,-.315,chrome);
   glowWidth=.085;
 }else if(weapon===3){
   // Gas carbine: bolt carrier cycles in the port; reload swaps the mag and racks the charging handle.
   const rest=[x-.062,-.325,1.12],seat=[x-.01,-.575,.82];
   const swap=r?magSwap(p,rest,seat,[[.66,[x-.09,-.29,.66]],[.71,[x-.09,-.27,.70]],[.73,[x-.06,-.25,.71]],[.78,[x-.11,-.31,.66]],[.92,rest]]):null;
   const charge=0,locked=r&&p<.73&&ammo===0;
   const carrier=Math.max(fireSlide*.08,locked?.08:0);
   prism(x,.084,[[.60,-.252],[.95,-.252],[.95,-.195],[.62,-.195],[.60,-.21]],metal);
   box(x,-.195,.79,.056,.018,.36,black);
   for(let i=0;i<9;i++)box(x,-.18,.63+i*.038,.06,.006,.012,'2d343d');
   prism(x,.08,[[.56,-.252],[.90,-.252],[.90,-.285],[.85,-.302],[.66,-.302],[.56,-.275]],metal);
   box(x+.043,-.232,.80-carrier,.006,.032,.10,black);
   box(x-.044-(r?.006*pulse(p,.70,.75):0),-.255,.70,.008,.03,.03,black);
   if(carrier>.02)box(x+.042,-.232,.80,.004,.026,.06,'c9a35a');
   tube(x+.046,-.205,.64,.69,.026,.026,metal,6);
   box(x,-.19,.595-charge,.05,.014,.04,black);
   if(charge>.01)box(x,-.19,.58-charge,.11,.012,.025,black);
   tube(x,-.218,.95,1.29,.104,.104,black,8);
   for(let i=0;i<7;i++)for(const side of [-1,1])box(x+side*.05,-.235,.98+i*.042,.006,.03,.016,'14181e');
   box(x,-.18,1.12,.05,.016,.34,'2d343d');
   prism(x,.03,[[1.29,-.24],[1.335,-.24],[1.32,-.15],[1.305,-.15]],black);
   tube(x,-.215,1.29,muzzle,.04,.036,steel,8);
   tube(x,-.215,muzzle-.06,muzzle,.052,.052,black,6);
   for(const side of [-1,1])box(x+side*.02,-.18,.645,.008,.042,.03,black);
   box(x,-.146,1.317,.006,.008,.006,accent);
   box(x,-.33,.795,.082,.05,.09,metal);
   const mag=o=>{
     prism(x+o[0],.064,[[.755+o[2],-.32+o[1]],[.84+o[2],-.32+o[1]],[.855+o[2],-.44+o[1]],[.77+o[2],-.45+o[1]]],black);
     prism(x+o[0],.064,[[.77+o[2],-.45+o[1]],[.855+o[2],-.44+o[1]],[.885+o[2],-.53+o[1]],[.80+o[2],-.545+o[1]]],black);
   };
   if(!swap||p<.14)mag([0,0,0]);
   else{
     if(swap.dropped<1.4)mag([0,-swap.dropped,.04*swap.dropped]);
     if(swap.carried)mag(swap.offset);else if(!swap.empty)mag([0,0,0]);
     work=swap.hand;
   }
   tube(x,-.215,.44,.60,.052,.052,black,8);
   prism(x,.07,[[.37,-.195],[.48,-.205],[.48,-.29],[.37,-.33]],polymer);
   triggerGuard(x,.645,.76,-.285,metal);
   pistolGrip(x,.08,polymer);
   support=[1.12,-.325];glowWidth=.106;
 }else if(weapon===sniperId){
   // .50 BMG anti-materiel rifle: big bolt-action with a 5-round box magazine, fluted barrel, double-chamber brake,
   // folded bipod and a long-range scope. After each shot the trigger hand runs the bolt; reloads swap the mag.
   const body=packed?'3e3352':'262c34',dark=packed?'2c2440':'171a20',edge=packed?'5a4a78':'3d4550',rubber='101215';
   let lift,back,onBolt,swap=null;
   if(r){
     const rest=[x-.062,-.33,1.16],seat=[x-.005,-.47,.81];
     swap=magSwap(p,rest,seat,[[.66,add3(rest,[-.02,-.05,-.12])],[.80,add3(rest,[-.02,-.05,-.12])],[.92,rest]],.1);
     lift=span(p,.63,.68)*(1-span(p,.80,.85));back=.17*span(p,.68,.73)*(1-span(p,.75,.80));
     onBolt=bump(p,.56,.63,.85,.93);
   }else{
     lift=span(age,.14,.21)*(1-span(age,.50,.57));back=.17*span(age,.22,.32)*(1-span(age,.38,.48));
     onBolt=bump(age,.06,.14,.57,.68);
   }
   // Butt: thick recoil pad, skeleton stock with cheek riser and a rear monopod.
   prism(x,.11,[[.27,-.15],[.31,-.145],[.31,-.41],[.27,-.415]],rubber);
   prism(x,.10,[[.31,-.145],[.58,-.15],[.58,-.205],[.31,-.215]],body);
   prism(x,.086,[[.36,-.118],[.52,-.118],[.53,-.15],[.35,-.15]],edge);
   prism(x,.094,[[.31,-.34],[.52,-.27],[.56,-.27],[.56,-.31],[.31,-.41]],body);
   prism(x,.07,[[.31,-.215],[.35,-.215],[.35,-.34],[.31,-.355]],body);
   limb([x,-.37,.43],[x,-.455,.43],.014,.014,dark,6);box(x,-.47,.43,.05,.016,.05,rubber);
   // Receiver block, ejection port and the bolt.
   prism(x,.116,[[.56,-.268],[1.03,-.268],[1.03,-.16],[1.01,-.148],[.58,-.148],[.56,-.16]],body);
   box(x+.058,-.232,.74,.004,.05,.16,dark);
   for(let i=0;i<4;i++)box(x-.058,-.25,.62+i*.028,.004,.07,.01,dark);
   tube(x,-.205,.66-back,.80-back,.07,.07,packed?'7ca6ae':'59636c',10);
   if(back>.03)tube(x+.02,-.205,.80-back,.80,.05,.05,'b8c2c9',8);
   const a=lift*1.35,root=[x+.06,-.205,.70-back],dir=[Math.cos(a),Math.sin(a),0];
   limb(root,add3(root,dir,.085),.012,.012,steel,6);
   const knob=add3(root,dir,.105);
   gunFrame(knob[0],knob[1],knob[2],.05,.05,.05,black,8);
   // Full-length rail on top.
   box(x,-.148,.89,.05,.014,.66,dark);
   for(let i=0;i<22;i++)box(x,-.134,.585+i*.029,.054,.008,.012,edge);
   // Free-floated handguard with lightening slots and a folded bipod underneath.
   prism(x,.13,[[1.03,-.27],[1.40,-.265],[1.40,-.16],[1.03,-.15]],body);
   for(let i=0;i<5;i++)for(const side of [-1,1])box(x+side*.066,-.235,1.08+i*.065,.004,.05,.035,dark);
   box(x,-.288,1.36,.07,.02,.05,dark);
   for(const side of [-1,1]){
     tube(x+side*.03,-.295,1.38,1.66,.02,.017,dark,6);
     box(x+side*.03,-.305,1.68,.03,.02,.04,rubber);
   }
   // Heavy fluted barrel and the big double-chamber muzzle brake.
   tube(x,-.205,1.40,muzzle-.17,.088,.078,body,10);
   for(let i=0;i<4;i++){const ang=i*Math.PI/2+Math.PI/4;box(x+Math.cos(ang)*.041,-.209+Math.sin(ang)*.041,(1.44+muzzle-.2)/2,.012,.008,muzzle-1.66,dark)}
   tube(x,-.205,muzzle-.17,muzzle-.15,.078,.096,dark,10);
   prism(x,.145,[[muzzle-.15,-.255],[muzzle,-.25],[muzzle,-.16],[muzzle-.15,-.155]],body);
   for(let i=0;i<2;i++)for(const side of [-1,1])box(x+side*.073,-.24,muzzle-.12+i*.07,.006,.07,.04,'0b0d10');
   box(x,-.258,muzzle-.075,.12,.006,.13,dark);
   // Box magazine ahead of the trigger.
   box(x,-.30,.81,.10,.034,.17,dark);
   const mag=o=>{
     prism(x+o[0],.082,[[.735+o[2],-.30+o[1]],[.885+o[2],-.30+o[1]],[.875+o[2],-.425+o[1]],[.745+o[2],-.425+o[1]]],'2a3038');
     prism(x+o[0],.09,[[.735+o[2],-.425+o[1]],[.885+o[2],-.425+o[1]],[.885+o[2],-.445+o[1]],[.735+o[2],-.445+o[1]]],rubber);
     for(let i=0;i<3;i++)box(x+o[0]-.042,-.40+o[1]+i*.03,.81+o[2],.004,.012,.11,dark);
   };
   if(!swap||p<.14)mag([0,0,0]);
   else{
     if(swap.dropped<1.4)mag([-.02*swap.dropped,-swap.dropped,.04*swap.dropped]);
     if(swap.carried)mag(swap.offset);else if(!swap.empty)mag([0,0,0]);
     work=swap.hand;
   }
   triggerGuard(x,.645,.76,-.268,dark);
   pistolGrip(x,.094,body,-.268);
   // Long-range scope: rings, big turrets, wide objective bell and sunshade.
   const sy=-.095;
   for(const z of [.72,.98]){box(x,-.13,z,.07,.012,.04,dark);box(x,-.12,z,.075,.06,.03,body)}
   tube(x,sy,.52,.60,.09,.09,dark,12);
   tube(x,sy,.60,.66,.09,.062,body,12);
   tube(x,sy,.66,1.04,.062,.062,body,12);
   tube(x,sy,1.04,1.13,.062,.12,body,12);
   tube(x,sy,1.13,1.26,.12,.12,body,12);
   tube(x,sy,1.26,1.34,.124,.124,dark,12);
   tube(x,sy,.519,.52,.07,.07,'1f3a46',10);
   tube(x,sy,1.27,1.271,.10,.10,'6fb3c9',12);
   limb([x,sy+.02,.85],[x,sy+.07,.85],.026,.026,edge,10);
   limb([x+.02,sy,.85],[x+.07,sy,.85],.024,.024,edge,10);
   limb([x-.02,sy,.82],[x-.055,sy,.82],.02,.02,dark,8);
   grip=[(knob[0]+.025-(x+.048))*onBolt,(knob[1]-.05-(-.426))*onBolt,(knob[2]-.035-.572)*onBolt];
   support=[1.16,-.32];glowWidth=.13;
 }else if(weapon===7){
   // Pump shotgun: racks the forend after every shot; reloads shell by shell through the loading port.
   const rest=[x-.062,-.365,1.12];
   let pump=.17*bump(age,.14,.27,.33,.46);
   if(r){
     pump=.17*bump(p,.86,.90,.91,.95);
     const pouch=[x-.22,-.72,.56],entry=[x+.005,-.375,.73],pushed=[x+.005,-.335,.86];
     const keys=[[0,rest],[.12,pouch]];
     for(let k=0;k<4;k++){const s=.12+k*.17;keys.push([s+.077,entry],[s+.11,pushed],[s+.17,pouch])}
     keys.push([.86,rest]);
     work=keyPath(p,keys);
     if(p>=.12&&p<.80){
       const u=((p-.12)%.17)/.17;
       if(u<.62){const o=add3(work,[0,.035,.03]);tube(o[0],o[1],o[2],o[2]+.012,.036,.036,'d2a85e',8);tube(o[0],o[1],o[2]+.012,o[2]+.12,.031,.031,'b0452f',8)}
     }
   }
   prism(x,.10,[[.62,-.19],[.92,-.19],[.92,-.295],[.64,-.30],[.62,-.29]],metal);
   box(x+.051,-.235,.79,.004,.044,.12,black);
   if(pump>.06)box(x+.045,-.235,.79,.004,.03,.07,'b0452f');
   box(x,-.302,.80,.05,.004,.10,'15181c');
   tube(x,-.205,.92,muzzle,.062,.058,steel,10);
   box(x,-.178,(muzzle+.92)/2,.018,.01,muzzle-.92,metal);
   for(let i=0;i<8;i++)box(x,-.176,.97+i*(muzzle-1.02)/7,.012,.01,.008,metal);
   box(x,-.17,muzzle-.025,.012,.012,.012,'d7af77');
   tube(x,-.264,.92,1.45,.052,.052,metal,8);
   tube(x,-.264,1.45,1.49,.058,.058,black,8);
   box(x,-.275,1.43,.064,.11,.03,metal);
   for(const side of [-1,1])box(x+side*.03,-.262,(1.0-pump+.92)/2,.006,.014,1.0-pump-.92+.2,black);
   const f=1.13-pump;
   gunFrame(x,-.266,f,.118,.092,.26,wood,10);
   for(let i=0;i<7;i++)gunFrame(x,-.266,f-.105+i*.035,.124,.098,.012,darkWood,10);
   loft(x,[[.625,-.198,-.296,.095],[.57,-.203,-.305,.086],[.51,-.206,-.322,.098],[.44,-.21,-.348,.114],[.37,-.216,-.372,.124],[.355,-.218,-.374,.124]],wood);
   loft(x,[[.355,-.218,-.374,.124],[.34,-.219,-.376,.124]],darkWood);
   triggerGuard(x,.645,.765,-.295,metal);
   pistolGrip(x,.09,wood,-.29);
   support=[f+.01,-.365];glowWidth=.104;
   if(r&&p>=.86)work=keyPath(p,[[.86,rest],[.9,[x-.062,-.365,f+.01]]]);
 }else if(weapon===lmgId){
   // Belt-fed LMG: feed cover lifts, box and belt are replaced, cover is slammed and the handle racked.
   const rest=[x-.062,-.355,1.09],boxHand=[x-.04,-.475,.86];
   const cover=r?1.05*span(p,.10,.20)*(1-span(p,.70,.75)):0;
   const charge=r?.15*span(p,.80,.85)*(1-span(p,.85,.87)):0;
   const shudder=age<.14?Math.sin(age*90)*(1-age/.14)*.004:0;
   prism(x,.13,[[.56,-.18],[.99,-.18],[.99,-.32],[.60,-.32],[.56,-.29]],metal);
   const start=layer.length;
   prism(x,.12,[[.58,-.162+shudder],[.86,-.162+shudder],[.92,-.18],[.58,-.18]],'3a4248');
   for(const side of [-1,1])box(x+side*.018,-.162+shudder,.72,.01,.032,.04,black);
   if(cover>.01)xform(start,[x,-.17,.58],cover,0,0);
   if(cover>.3)box(x,-.184,.75,.10,.004,.30,'2a3036');
   prism(x,.12,[[.99,-.19],[1.22,-.195],[1.22,-.27],[1.18,-.29],[.99,-.30]],black);
   for(let i=0;i<4;i++)for(const side of [-1,1])box(x+side*.061,-.26,1.03+i*.045,.004,.04,.02,'14181e');
   tube(x,-.21,.99,muzzle-.06,.064,.058,steel,10);
   tube(x,-.255,1.22,1.36,.036,.036,metal,6);
   tube(x,-.21,muzzle-.06,muzzle,.074,.074,black,6);
   box(x,-.18,muzzle-.15,.012,.05,.012,black);
   for(const z of [1.00,1.13])box(x-.05,-.18,z,.02,.04,.02,black);
   box(x-.05,-.145,1.065,.024,.018,.17,black);
   for(const side of [-1,1])box(x+side*.028,-.27,1.42,.01,.016,.26,black);
   box(x+.07,-.24,.76-Math.max(fireSlide*.03,charge),.02,.02,.05,black);
   const ammoBox=o=>{box(x-.04+o[0],-.44+o[1],.86+o[2],.17,.13,.22,'657054');box(x-.04+o[0],-.31+o[1],.86+o[2],.12,.01,.16,'4e5741')};
   const belt=!r||p<.22||p>.66;
   if(!r||p<.22)ammoBox([0,0,0]);
   if(r){
     const dropped=p>=.22?fall((p-.22)*T):0;
     if(p>=.22&&dropped<1.5)ammoBox([-.03*dropped,-dropped,0]);
     work=keyPath(p,[[0,rest],[.10,[x-.05,-.13,.84]],[.20,[x-.05,-.0,.80]],[.27,[x-.20,-.62,.72]],[.36,[x-.24,-.78,.66]],[.54,add3(boxHand,[-.02,-.08,0])],[.58,boxHand],
       [.61,[x-.02,-.16,.72]],[.67,[x+.03,-.16,.78]],[.70,[x-.05,-.0,.80]],[.75,[x-.05,-.13,.84]],[.80,[x+.11,-.235,.78]],[.85,[x+.11,-.235,.63]],[.89,[x+.07,-.32,.72]],[.97,rest]]);
     if(p>=.36&&p<.58)ammoBox([work[0]-boxHand[0],work[1]-boxHand[1],work[2]-boxHand[2]]);
     else if(p>=.58)ammoBox([0,0,0]);
     if(p>.62&&p<.76)for(let i=0;i<5;i++)if(p>.62+i*.01)box(x-.05+i*.026,-.182,.75,.02,.02,.07,'bf9c61');
   }
   if(belt)for(let i=0;i<5;i++)box(x+.072,-.272,.79+i*.032-fireSlide*.032,.03,.035,.022,'bf9c61');
   prism(x,.08,[[.40,-.19],[.56,-.2],[.56,-.30],[.40,-.35]],'495045');
   triggerGuard(x,.645,.76,-.32,metal);
   pistolGrip(x,.09,polymer,-.32);
   support=[1.09,-.355];glowWidth=.134;
 }else if(weapon===crossbowId){
   // Crossbow: string slaps forward and the limbs shiver; reload draws the string back and seats a new bolt.
   const rest=[x-.062,-.325,1.0];
   let stringZ=ammo>0?.83:1.32,flex=0;
   if(age<.7&&!r){stringZ=age<.03?mix(.83,1.35,age/.03):1.32+Math.sin(age*70)*Math.exp(-age*14)*.03;flex=Math.sin(age*55)*Math.exp(-age*9)*.035}
   if(r){
     const draw=span(p,.24,.60);stringZ=mix(1.32,.83,draw);flex=-.05*draw;
     work=keyPath(p,[[0,rest],[.14,[x,-.17,1.31]],[.24,[x,-.17,1.31]]]);
     if(p>=.24)work=[x,-.17,stringZ-.015];
     if(p>=.60)work=keyPath(p,[[.60,[x,-.17,.815]],[.70,[x-.2,-.55,.8]],[.80,[x-.05,-.25,1.0]],[.88,[x-.03,-.23,1.07]],[.96,rest]]);
     if(p>=.70&&p<.88){const b=add3(work,[.03,.03,.04]);limb(add3(b,[0,0,-.19]),add3(b,[0,0,.19]),.014,.014,'e6b77d',6)}
   }
   const armColor=packed?'a982da':'8e6245';
   const stringColor=packed?'9ce5ff':'dac7a7';
   prism(x,.09,[[.36,-.185],[.50,-.205],[.53,-.30],[.36,-.36]],armColor);
   prism(x,.10,[[.50,-.205],[1.20,-.212],[1.22,-.24],[1.18,-.27],[.53,-.30]],armColor);
   box(x,-.222,.86,.052,.024,.70,metal);
   box(x,-.199,.86,.012,.004,.70,'14181e');
   box(x,-.19,.70,.036,.04,.08,black);
   tube(x,-.162,.70,.74,.036,.036,'d94b4b',8);
   for(const side of [-1,1])box(x+side*.06,-.29,1.39,.012,.09,.012,metal);
   box(x,-.29,1.39,.13,.012,.012,metal);
   for(const side of [-1,1]){
     const arm=x+side*.38,limbPts=(dy)=>[[x,-.227+dy,1.23],[x+side*.24,-.212+dy,1.32+flex*.4],[arm,-.214+dy,1.23+flex],
       [arm,-.214+dy,1.265+flex],[x+side*.24,-.212+dy,1.39+flex*.4],[x,-.227+dy,1.32]];
     const top=limbPts(.012),bottom=limbPts(-.012);
     face(top,armColor,1.1);face(bottom,armColor,.72);
     for(let i=0;i<top.length;i++){const j=(i+1)%top.length;face([top[i],top[j],bottom[j],bottom[i]],armColor,.86)}
     face([[x,-.205,stringZ],[arm,-.207,1.24+flex],[arm,-.207,1.251+flex],[x,-.205,stringZ+.012]],stringColor,1);
   }
   if((ammo>0&&!r&&age>.12)||(r&&p>=.88))gunFrame(x,-.198,1.10,.024,.031,.38,'e6b77d',6);
   triggerGuard(x,.645,.76,-.30,metal);
   pistolGrip(x,.085,armColor,-.29);
   support=[1.0,-.325];glowWidth=.10;
 }else if(weapon===flameId){
   // Flamethrower: the jet shivers on its nozzle; a reload unscrews the fuel tank, drops it,
   // screws a fresh one in and pumps the pressure plunger twice.
   const enamel=packed?'6d4aa3':'b8392b',brass=packed?'9fd8ff':'c8a04a',tankCol=packed?'7d5cc4':'d9752e';
   const rest=[x-.062,-.355,1.17],tankAxis=[x,-.355,.95],seat=[x-.02,-.43,.95];
   const firing=age<.11&&!r?1:0,buzz=firing?Math.sin(clock*90)*.004:0;
   prism(x,.11,[[.42,-.165],[.97,-.165],[.97,-.285],[.50,-.30],[.42,-.255]],enamel);
   tube(x,-.222,.40,.43,.06,.1,black,10,.05,.1);
   for(let i=0;i<3;i++)box(x,-.165,.52+i*.14,.115,.012,.05,black);
   tube(x,-.2+buzz,.96,muzzle-.11,.07,.06,steel,10);
   tube(x,-.2+buzz,1.0,1.29,.112,.112,metal,10);
   for(let i=0;i<5;i++)for(const side of [-1,1])box(x+side*.057,-.2+buzz,1.03+i*.052,.004,.03,.022,'14181e');
   tube(x,-.2+buzz,muzzle-.12,muzzle,.085,.135,brass,10);
   tube(x,-.2+buzz,muzzle-.06,muzzle+.002,.10,.10,'1a1c20',10);
   for(let i=0;i<4;i++){const a=i*TAU/4+TAU/8;box(x+Math.cos(a)*.06,-.2+buzz+Math.sin(a)*.06,muzzle-.02,.022,.022,.05,brass)}
   box(x,-.155+buzz,1.24,.012,.024,.012,black);
   box(x,-.145+buzz,1.24,.006,.006,.008,accent);
   for(const side of [-1,1])box(x+side*.02,-.157,.50,.012,.022,.02,black);
   // Pressure gauge facing the player, needle jumps while firing.
   gunFrame(x-.07,-.155,.70,.075,.075,.02,brass,10);
   gunFrame(x-.07,-.155,.689,.06,.06,.004,'f2ead2',10);
   const needle=-.9+(r?-.6*bump(p,.3,.35,.66,.72):0)+firing*(.6+Math.sin(clock*40)*.15);
   box(x-.07+Math.cos(needle)*.012,-.155+Math.sin(needle)*.012,.684,.004,.004,.004,'c0392b');
   for(let i=1;i<4;i++)box(x-.07+Math.cos(needle)*.006*i,-.155+Math.sin(needle)*.006*i,.684,.006,.006,.003,'c0392b');
   limb([x-.07,-.19,.70],[x-.03,-.22,.74],.012,.012,black,6);
   const tank=(o,twist)=>{
     const start=layer.length;
     tube(x+o[0],-.355+o[1],.80+o[2],1.10+o[2],.13,.13,tankCol,12);
     for(const z of [.84,1.06])tube(x+o[0],-.355+o[1],z+o[2],z+.018+o[2],.136,.136,black,12);
     box(x+o[0],-.29+o[1],.95+o[2],.022,.012,.20,'f2d16b');
     tube(x+o[0],-.355+o[1],1.10+o[2],1.14+o[2],.06,.05,metal,8);
     box(x+o[0]+.068,-.355+o[1],.95+o[2],.006,.05,.09,'f5efe0');
     if(twist)xform(start,add3(tankAxis,o),0,0,twist);
   };
   limb([x,-.30,1.12],[x,-.235,1.16],.016,.016,black,6);
   const plunge=r?.05*(pulse(p,.74,.80)+pulse(p,.82,.88)):0;
   tube(x,-.355,1.14-plunge,1.19-plunge,.022,.022,steel,6);
   box(x,-.355,1.20-plunge,.06,.022,.022,'c0392b');
   prism(x,.05,[[1.15,-.285],[1.20,-.285],[1.19,-.43],[1.15,-.43]],black);
   if(!r)tank([0,0,0],0);
   else{
     const twistOff=span(p,.12,.28)*2.2,dropped=p>=.30?fall((p-.30)*T):0;
     if(p<.30)tank([0,-.012*span(p,.2,.3),0],twistOff);
     else if(dropped<1.5)tank([-.02*dropped,-dropped,0],2.2+dropped*3);
     const pouch=[x-.24,-.80,.62];
     const bring=keyPath(p,[[.36,pouch],[.42,pouch],[.52,add3(seat,[-.02,-.14,0])],[.56,seat]]);
     if(p>=.40&&p<.56)tank([bring[0]-seat[0],bring[1]-seat[1],bring[2]-seat[2]],-1.4);
     else if(p>=.56)tank([0,0,0],-1.4*(1-span(p,.56,.68)));
     work=keyPath(p,[[0,rest],[.10,add3(seat,[0,-.01,-.04])],[.12,seat],[.28,add3(seat,[0,0,0])],[.30,add3(seat,[-.04,-.06,0])],[.36,pouch],[.42,pouch],
       [.52,add3(seat,[-.02,-.14,0])],[.56,seat],[.68,seat],[.72,[x-.02,-.36,1.23]],[.77,[x-.02,-.36,1.18]],[.80,[x-.02,-.36,1.23]],[.85,[x-.02,-.36,1.18]],[.88,[x-.02,-.36,1.23]],[.97,rest]]);
   }
   triggerGuard(x,.645,.76,-.30,metal);
   pistolGrip(x,.088,black,-.29);
   support=[1.17,-.355];glowWidth=.12;
 }else if(weapon===sawId){
   // Saw launcher: the chambered disc leaves the mouth and the drum feeds the next one; a reload
   // opens the drum lid, drops in a new stack, shuts it and yanks the starter cord.
   const yellow=packed?'8a62c9':'d8a82b',motor=packed?'5fd0e8':'b83228';
   const rest=[x-.062,-.355,1.02],drum=[x-.135,-.21,.80];
   const sinceShot=age,feeding=!r&&sinceShot<.45;
   prism(x,.13,[[.44,-.158],[1.0,-.158],[1.03,-.19],[1.03,-.255],[1.0,-.29],[.48,-.30],[.44,-.26]],yellow);
   tube(x,-.225,.40,.45,.06,.11,black,8,.05,.1);
   for(let i=0;i<4;i++)box(x,-.158,.56+i*.1,.132,.008,.035,black);
   // Wide horizontal mouth for the flat discs.
   box(x,-.2,muzzle-.09,.30,.016,.18,yellow);
   box(x,-.248,muzzle-.09,.30,.016,.18,yellow);
   for(const side of [-1,1])box(x+side*.15,-.224,muzzle-.09,.016,.064,.18,black);
   box(x,-.224,1.04,.27,.05,.03,'1a1c20');
   for(let i=0;i<3;i++)box(x-.08+i*.08,-.19,muzzle-.012,.012,.012,.02,'eef3f5');
   const chambered=!r&&ammo>0&&!(sinceShot<.24)||r&&p>.92&&ammo>=0;
   const slide=feeding&&sinceShot>=.24?1-span(sinceShot,.24,.42):0;
   if(chambered)drawSawBlade([x-.12*slide,-.224,muzzle-.11-.15*slide],0,clock*(sinceShot<1.5?28:2),.11,packed);
   box(x,-.142,.98,.01,.03,.01,black);
   box(x,-.128,.98,.006,.006,.006,accent);
   for(const side of [-1,1])box(x+side*.024,-.15,.50,.014,.02,.02,black);
   // Side motor with a cooling fan that whirs after every shot.
   tube(x+.09,-.235,.52,.78,.075,.075,motor,10);
   for(let i=0;i<5;i++)tube(x+.09,-.235,.55+i*.045,.565+i*.045,.088,.088,'2b2f35',10);
   const fanSpin=clock*(sinceShot<1.2?60*(1-sinceShot/1.2)+4:4);
   for(let i=0;i<3;i++){const a=fanSpin+i*TAU/3;box(x+.09+Math.cos(a)*.022,-.235+Math.sin(a)*.022,.51,.012+Math.abs(Math.cos(a))*.025,.012+Math.abs(Math.sin(a))*.025,.008,'9aa4ad')}
   // Drum on the left side; the lid hinges open towards the player during a reload.
   limb(add3(drum,[0,-.06,0]),add3(drum,[0,.045,0]),.12,.12,'3a3f45',14);
   const lidOpen=r?bump(p,.12,.22,.58,.66):0;
   const lid=layer.length;
   limb(add3(drum,[0,.045,0]),add3(drum,[0,.062,0]),.125,.125,yellow,14);
   box(drum[0],drum[1]+.07,drum[2]-.06,.04,.014,.04,black);
   if(lidOpen>.01)xform(lid,add3(drum,[0,.06,.12]),-1.6*lidOpen,0,0);
   const discs=r?(p>.5?4:p>.12?0:Math.max(0,ammo-1)):Math.max(0,ammo-1);
   for(let i=0;i<Math.min(discs,4);i++)limb(add3(drum,[0,-.048+i*.022,0]),add3(drum,[0,-.036+i*.022,0]),.108,.108,i%2?'d6dde2':'b8c2c8',12);
   if(!r)box(drum[0]-.122,drum[1],drum[2],.006,.07,.03,ammo>1?'7be38a':'d9534f');
   // Starter cord T-handle at the rear of the motor.
   let cord=[x+.09,-.235,.47];
   if(r&&p>=.74&&p<.92){const yank=bump(p,.76,.82,.84,.92);cord=add3(cord,[.06*yank,.04*yank,-.26*yank]);limb([x+.09,-.235,.50],cord,.004,.004,'eae0c8',4)}
   box(cord[0],cord[1],cord[2],.07,.022,.022,black);
   if(r){
     const pouch=[x-.26,-.78,.6],stackAt=add3(drum,[0,.02,0]);
     work=keyPath(p,[[0,rest],[.08,add3(drum,[.02,.06,-.13])],[.12,add3(drum,[.02,.08,-.12])],[.22,add3(drum,[.03,.18,0])],[.30,pouch],[.36,pouch],
       [.46,add3(stackAt,[0,.16,0])],[.52,add3(stackAt,[0,.03,0])],[.56,add3(drum,[.03,.2,0])],[.60,add3(drum,[.03,.2,.04])],[.66,add3(drum,[.02,.08,-.1])],
       [.72,[x+.04,-.235,.47]],[.76,[x+.08,-.235,.47]],[.82,add3(cord,[0,0,0])],[.84,[x+.15,-.195,.21]],[.92,[x+.09,-.235,.47]],[.98,rest]]);
     if(p>=.76&&p<.92)work=[cord[0]-.03,cord[1]-.01,cord[2]];
     if(p>=.34&&p<.52)for(let i=0;i<4;i++)limb(add3(work,[.02,.02+i*.022,.04]),add3(work,[.02,.032+i*.022,.04]),.108,.108,i%2?'d6dde2':'b8c2c8',12);
   }
   prism(x,.05,[[.98,-.29],[1.04,-.29],[1.03,-.43],[.98,-.43]],black);
   triggerGuard(x,.645,.76,-.30,metal);
   pistolGrip(x,.088,black,-.29);
   support=[1.01,-.355];glowWidth=.14;
 }
 if(!bare){
   const hand=[x+.048+grip[0],-.426+grip[1],.572+grip[2]],elbow=[x+.06+grip[0]*.6,-.50+grip[1]*.6,.32+grip[2]*.6];
   gunFrame(hand[0],hand[1],hand[2],.165,.149,.207,'33363c');
   gunFrame(hand[0],hand[1]+.06,hand[2]+.01,.12,.04,.13,'4a4f58');
   gunFrame(hand[0]+(elbow[0]-hand[0])*.45,hand[1]-.02,hand[2]-.105,.17,.15,.04,'1d1f23');
   gunFrame(x+.048+grip[0]*.6,-.453+grip[1]*.6,.422+grip[2]*.6,.186,.155,.184,'41485b');
 }
 if(bare){}
 else if(work)drawHand(work);
 else if(support)drawHand([x-.05,support[1]+.012,support[0]]);
 if(packed){
   for(const side of [-1,1]){
     box(x+side*(glowWidth/2+.006),-.247,.79,.012,.05,.16,'89d9ed');
     box(x+side*(glowWidth/2+.012),-.262,.85,.006,.02,.09,'c0a1f8');
   }
 }
}

