// ---- HUD: ícones em SVG e os blocos de melhorias e power-ups. Carregado antes do game.js; as funções só rodam depois que o jogo define perks, brews, offers etc. ----
const HUD_ICONS={
 heart:'<path d="M12 20.5 4.2 12.9A4.9 4.9 0 0 1 11.1 6l.9.9.9-.9a4.9 4.9 0 0 1 6.9 6.9z" fill="currentColor"/>',
 reload:'<path d="M19 8.5A7.5 7.5 0 0 0 5.2 9M5 15.5A7.5 7.5 0 0 0 18.8 15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19.6 3.6v5.6H14M4.4 20.4v-5.6H10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
 bullets:'<path d="M6 21V10c0-3 1.5-5.5 2.5-7 1 1.5 2.5 4 2.5 7v11zM13 21V10c0-3 1.5-5.5 2.5-7 1 1.5 2.5 4 2.5 7v11z" fill="currentColor"/><path d="M5 17.5h7M12 17.5h7" stroke="#0007" stroke-width="1.6"/>',
 bull:'<path d="M3 5c0 4 2.5 6 5.5 6M21 5c0 4-2.5 6-5.5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7.5 10.5h9l-1 6.5L12 20.5 8.5 17z" fill="currentColor"/><circle cx="10.2" cy="14" r="1" fill="#0008"/><circle cx="13.8" cy="14" r="1" fill="#0008"/>',
 revive:'<path d="M9.2 3h5.6v6.2H21v5.6h-6.2V21H9.2v-6.2H3V9.2h6.2z" fill="currentColor"/>',
 stamina:'<path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2z" fill="currentColor"/>',
 spray:'<path d="M8 8h7v13H8z" fill="currentColor"/><path d="M9.5 4.5h4V8h-4z" fill="currentColor"/><path d="M15.5 4.5h2M18.5 2.5v.1M19.5 5v.1M18.5 7.5v.1M21 4.2v.1M21 6.6v.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 shield:'<path d="M12 2.5 20 5.5v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="currentColor"/><path d="M12 6v12" stroke="#0006" stroke-width="1.8"/>',
 pulse:'<circle cx="11" cy="14" r="6" fill="currentColor"/><path d="M9.5 6.5h3V8h-3zM13 7.5l3-3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 11a6 6 0 0 1 0 6M21.3 9a9 9 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
 grenade:'<path d="M12 7.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z" fill="currentColor"/><path d="M10 5h4v2.8h-4zM14 5.5l3.5-2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="currentColor"/><path d="M7 14h10M12 9v11" stroke="#0005" stroke-width="1.4"/>',
 skull:'<path d="M12 2.5c-4.8 0-8 3.2-8 7.6 0 2.6 1.1 4.3 2.6 5.3V19h2.2v-2h1.6v2h3.2v-2h1.6v2h2.2v-3.6c1.5-1 2.6-2.7 2.6-5.3 0-4.4-3.2-7.6-8-7.6z" fill="currentColor"/><circle cx="8.6" cy="10.6" r="2.2" fill="#000a"/><circle cx="15.4" cy="10.6" r="2.2" fill="#000a"/><path d="M12 13l-1.2 2h2.4z" fill="#000a"/>',
 double:'<text x="12" y="16.8" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-style="italic" font-size="13" fill="currentColor">×2</text>',
 freeze:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.8l3 2.5 3-2.5M9 20.2l3-2.5 3 2.5M3.3 10.6l3.6-1.1-.7-3.8M20.7 13.4l-3.6 1.1.7 3.8M3.3 13.4l3.6 1.1-.7 3.8M20.7 10.6l-3.6-1.1.7-3.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
 ammo:'<path d="M5 21V11c0-2.6 1.2-4.8 2-6 .8 1.2 2 3.4 2 6v10zM10 21V11c0-2.6 1.2-4.8 2-6 .8 1.2 2 3.4 2 6v10zM15 21V11c0-2.6 1.2-4.8 2-6 .8 1.2 2 3.4 2 6v10z" fill="currentColor"/>',
 nuke:'<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 9.8 8.6 4a9 9 0 0 1 6.8 0zM13.9 13.1l6.7.1a9 9 0 0 1-3.4 5.9zM10.1 13.1l-3.3 5.9a9 9 0 0 1-3.4-5.9z" fill="currentColor"/>'
};
// Ícone de cada melhoria (mesmos ids de offers/brews).
const HUD_PERK_ICON={0:'heart',1:'reload',4:'bullets',5:'bull',6:'revive',7:'stamina',8:'spray',9:'shield',10:'pulse'};
const HUD_POWERS=[
 {key:'insta',icon:'skull',name:'Insta-kill',full:15,color:'#ffd36b'},
 {key:'double',icon:'double',name:'Pontos em dobro',full:30,color:'#ffe066'},
 {key:'freeze',icon:'freeze',name:'Congelamento',full:8,color:'#9fe2ff'}
];
function hudIcon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(HUD_ICONS[name]||'')+'</svg>'}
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
