// ---- HUD: ícones em SVG e os blocos de melhorias e power-ups. Carregado antes dos módulos do jogo; as funções só rodam depois que o jogo define perks, brews, offers etc. ----
// Ícones em pixel art 9×9: X = cor do ícone, w = brilho, d = sombra, . = vazio.
const HUD_ICONS={
 heart:['.XX...XX.','XwXX.XXXX','XwXXXXXXX','XXXXXXXXX','XXXXXXXXd','.XXXXXXd.','..XXXXd..','...XXd...','....d....'],
 reload:['..XXXXX.X','.X.....XX','X.....XXX','X........','.........','........X','XXX.....X','XX.....X.','X.XXXXX..'],
 bullets:['..X...X..','.XwX.XwX.','.XwX.XwX.','.XXX.XXX.','.XXX.XXX.','.ddd.ddd.','.XXX.XXX.','.XXX.XXX.','.XXX.XXX.'],
 bull:['X.......X','X.......X','XX.....XX','.XXXXXXX.','..XwXXX..','..XdXdX..','..XXXXX..','...XXX...','...XdX...'],
 revive:['...XXX...','...XwX...','...XXX...','XXXXXXXXX','XwXXXXXXX','XXXXXXXXd','...XXX...','...XXX...','...ddd...'],
 stamina:['.....XX..','....XX...','...XX....','..XXXXXX.','.XXXXXX..','....XX...','...XX....','..XX.....','..X......'],
 spray:['...XX....','...XX.X.X','..XXXX.X.','..XwXX..X','..XwXX...','..XXXX...','..XddX...','..XXXX...','..XXXX...'],
 shield:['XXXXXXXXX','XwXXXXXXX','XwXXXXXXX','XwXXXXXXX','XXXXXXXXX','.XXXXXXd.','.XXXXXXd.','..XXXXd..','....d....'],
 pulse:['...XX.X..','....XX...','..XXXX.X.','.XwXXXX.X','.XwXXXX.X','.XXXXXX.X','.XXXXXd.X','..XXdd.X.','.........'],
 grenade:['....XX.X.','.....XX..','...XXXX..','..XwXXXX.','..XwXXXX.','..XXdXXX.','..XXXXXd.','...XXdd..','.........'],
 skull:['..XXXXX..','.XXXXXXX.','XwXXXXXXX','XddXXXddX','XddXXXddX','XXXXdXXXX','.XXXXXXX.','..XdXdX..','..XXXXX..'],
 double:['.........','.........','X..X.XXX.','.XX.....X','..X...XX.','.XX..X...','X..X.XXXX','.........','.........'],
 freeze:['....X....','.X..X..X.','..X.X.X..','...XXX...','XXXXwXXXX','...XXX...','..X.X.X..','.X..X..X.','....X....'],
 ammo:['.X..X..X.','XwXXwXXwX','XXXXXXXXX','XXXXXXXXX','ddXddXddX','XX.XX.XX.','XX.XX.XX.','XX.XX.XX.','XX.XX.XX.'],
 dagger:['.......wX','......XwX','.....XwX.','....XwX..','.d.XwX...','..dXX....','..XdX....','.X..d....','X........'],
 nuke:['..XX.XX..','.XXX.XXX.','XXXX.XXXX','XXX...XXX','....X....','.........','...XXX...','..XXXXX..','...XXX...']
};
// Ícone de cada melhoria (mesmos ids de offers/brews).
const HUD_PERK_ICON={0:'heart',1:'reload',4:'bullets',5:'bull',6:'revive',7:'stamina',8:'spray',9:'shield',10:'pulse',11:'dagger'};
const HUD_POWERS=[
 {key:'insta',icon:'skull',name:'Insta-kill',full:15,color:'#ffd36b'},
 {key:'double',icon:'double',name:'Pontos em dobro',full:30,color:'#ffe066'},
 {key:'freeze',icon:'freeze',name:'Congelamento',full:8,color:'#9fe2ff'}
];
const hudIconCache={};
function hudIcon(name){
 if(hudIconCache[name])return hudIconCache[name];
 const fill={X:'currentColor',w:'#fff',d:'#0000008c'};let rects='';
 (HUD_ICONS[name]||[]).forEach((row,y)=>[...row].forEach((c,x)=>{if(fill[c])rects+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+fill[c]+'"/>'}));
 return hudIconCache[name]='<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">'+rects+'</svg>';
}
let hudPerkKey='';
function renderPerkHud(){
 const list=[...perks],key=list.join(',')+'|'+antiCreeperCharges;
 if(key===hudPerkKey)return;hudPerkKey=key;
 $('perkHud').replaceChildren(...list.map(id=>{
  const b=brews[id]||{color:'c5ff75',deep:'4a7a2a'},el=document.createElement('span');
  el.className='perk';el.title=offers[id].name;el.setAttribute('aria-label',offers[id].name);
  el.style.setProperty('--perk','#'+b.color);el.style.setProperty('--perk-deep','#'+b.deep);
  el.innerHTML=hudIcon(HUD_PERK_ICON[id])+(id===antiCreeperId?'<b>'+antiCreeperCharges+'</b>':'');
  return el;
 }));
}
let hudPowerKey='';
function renderPowerHud(){
 const left={insta,double:doublePoints,freeze:freezeTime},on=HUD_POWERS.filter(p=>left[p.key]>0),box=$('powerHud');
 const key=on.map(p=>p.key).join(',');
 if(key!==hudPowerKey){
  hudPowerKey=key;
  box.replaceChildren(...on.map(p=>{
   const el=document.createElement('span');el.className='power';el.dataset.kind=p.key;el.title=p.name;
   el.style.setProperty('--c',p.color);el.innerHTML='<i>'+hudIcon(p.icon)+'</i><b></b>';return el;
  }));
 }
 for(const el of box.children){
  const p=HUD_POWERS.find(q=>q.key===el.dataset.kind),t=left[p.key];
  el.style.setProperty('--p',Math.min(1,t/p.full).toFixed(3));
  el.classList.toggle('ending',t<4);
  const s=Math.ceil(t)+'s';if(el.lastChild.textContent!==s)el.lastChild.textContent=s;
 }
}
