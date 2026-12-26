// Campanha · castelo: Pack-a-Punch, Double Bullets e Bull Potion também dentro do castelo.
// A Capela fica pra trás quando o portão do castelo fecha, então cada andar ganha a sua versão
// gótica das três máquinas, encostada na parede da entrada. Comprar usa a mesma regra da vila.
const scPerkSpots={
 hall:[{id:3,x:-6.8,z:-430.75},{id:4,x:5.4,z:-430.75},{id:5,x:7.7,z:-430.75}],
 upper:[{id:3,x:-5.8,z:-520.75},{id:4,x:4.6,z:-520.75},{id:5,x:6.9,z:-520.75}]
};
const scPerkName={3:'Pack-a-Punch',4:'Double Bullets',5:'Bull Potion'};
function scPerkCost(id){return id===3?packCost:offers[id].cost}
function scPerkStatus(id){
 if(id===3)return packed?'Arma já melhorada':'';
 return perks.has(id)?'Ativa':'';
}
// Chamado dentro de buildStoryCastle, com o layer e os blockers do andar já escolhidos.
function scBuildPerkShrines(space){
 for(const s of scPerkSpots[space]){
   const {x,z}=s;
   if(s.id===3){
     // Forja da Serpente: bloco de pedra, bigorna de ferro e uma laje com a boca da serpente.
     box(x,0,z,1.5,.95,.95,'2e2830');box(x,.95,z,1.62,.1,1.05,'4a4048');
     box(x,1.05,z-.05,.7,.26,.42,'26242c');box(x,1.31,z-.05,1,.12,.5,'3a3842');box(x-.55,1.31,z-.05,.3,.08,.26,'3a3842');
     box(x,1.05,z+.34,1.3,2.3,.22,'2a2430');box(x,3.35,z+.34,1.5,.18,.3,'4a4048');
     blob(x,2.55,z+.18,.34,.3,.2,'3a3442',8,4);blob(x,2.38,z+.02,.26,.08,.14,'2a2432',8,3);
     for(const dx of [-.16,.16])box(x+dx,2.6,z,.06,.06,.04,'0a0a12');
     for(const dx of [-.1,.1])face([[x+dx,2.32,z-.02],[x+dx+.03,2.32,z-.02],[x+dx+.015,2.18,z-.04]],'e8e0d0',1);
     hitbox(x,z,1.5,1,3.4);
   }else if(s.id===4){
     // Relicário de balas: armário de madeira com moldura de latão e uma vitrine escura.
     box(x,0,z,1.15,2.15,.7,'3a2418');box(x,2.15,z,1.3,.14,.82,'5a3a24');box(x,0,z,1.25,.16,.8,'2a1a12');
     box(x,.55,z-.36,.9,1.3,.04,'0e0a0c');
     for(const dx of [-.46,.46])box(x+dx,.5,z-.37,.05,1.4,.05,'c9a048');
     for(const y of [.5,1.86])box(x,y,z-.37,.97,.05,.05,'c9a048');
     for(const dx of [-.18,.18]){box(x+dx,.7,z-.24,.16,.62,.16,'b88a3a');box(x+dx,.66,z-.24,.18,.06,.18,'8a6a2a');blob(x+dx,1.4,z-.24,.08,.16,.08,'d8a85a',6,3)}
     hitbox(x,z,1.25,.8,2.3);
   }else{
     // Caldeirão do touro: panela de ferro em três pés, com um crânio de touro pendurado em cima.
     for(let k=0;k<3;k++){const a=k*TAU/3+.5;box(x+Math.cos(a)*.42,0,z-.05+Math.sin(a)*.42,.08,.36,.08,'1e1c22')}
     blob(x,.72,z-.05,.55,.42,.55,'24222a',10,5);
     box(x,1.05,z-.05,1.14,.06,1.14,'34323a');
     box(x,0,z+.32,.1,2.9,.1,'2a2018');box(x,2.8,z+.1,.08,.08,.5,'2a2018');
     blob(x,2.35,z+.1,.2,.24,.16,'d8ccb0',6,3);box(x,2.12,z+.02,.16,.12,.1,'c8bca0');
     for(const s2 of [-1,1]){box(x+s2*.24,2.42,z+.1,.16,.08,.08,'c8bca0');box(x+s2*.34,2.48,z+.1,.07,.18,.07,'d8ccb0');box(x+s2*.37,2.64,z+.1,.05,.12,.05,'e8dcc0')}
     for(const dx of [-.08,.08])box(x+dx,2.38,z-.06,.05,.05,.03,'1a0a10');
     hitbox(x,z,1.2,1.2,1.2);
   }
 }
}
function scPerkInteractables(list){
 const spots=scPerkSpots[camp.space];
 if(!spots)return;
 for(const s of spots){
   const id=s.id,cost=scPerkCost(id);
   // (1.32) Arma na forja: some o aviso enquanto ela trabalha; quando sai, só pegar.
   if(id===3&&typeof papRun!=='undefined'&&papRun){
     if(papRun.ready&&papRun.site.x===s.x&&papRun.site.z===s.z)list.push({x:s.x,z:s.z-1,r:1.7,name:'Pegar '+(camp.specials?.[papRun.slot]?campSpecialName[camp.specials[papRun.slot]]:guns[papRun.w].name),desc:'',status:'',act:()=>scPerkBuy(s)});
     continue;
   }
   list.push({x:s.x,z:s.z-1,r:1.7,name:scPerkName[id]+' · '+cost+' pontos',
     desc:id===3?'Mais balas e disparos mais rápidos. '+specials[weapon]:offers[id].desc,
     status:scPerkStatus(id),act:()=>scPerkBuy(s)});
 }
}
function scPerkBuy(s){
 const keep=near;near={x:s.x,z:s.z,id:s.id};
 try{buy()}finally{near=keep}
 if(s.id===3&&typeof papRun!=='undefined'&&papRun)s.flash=clock;
}
// Partes vivas: brasa azul na boca da serpente, brilho da vitrine e o líquido roxo borbulhando.
function scDrawPerkShrines(){
 const spots=scPerkSpots[camp.space];
 if(!spots)return;
 for(const s of spots){
   const {x,z}=s,p=.5+.5*Math.sin(clock*3+x);
   if(s.id===3){
     const hot=s.flash&&clock-s.flash<1.2?1-(clock-s.flash)/1.2:0,col=packed?'4a6aa8':'6aa8ff';
     blob(x,2.3,z-.06,.09+.03*p+hot*.12,.09+.03*p+hot*.12,.09,hot>0?'e8f4ff':col,6,3);
     for(let k=0;k<5;k++)box(x-.5+k*.25,1.5+(k%2)*.5,z+.22,.06,.22,.02,k%2?'3a5a9a':col);
     face([[x-.45,1.32,z-.32],[x+.45,1.32,z-.32],[x+.45,1.32,z+.2],[x-.45,1.32,z+.2]],'3a6ab8',.25+.25*p+hot*.5);
   }else if(s.id===4){
     face([[x-.42,.6,z-.385],[x+.42,.6,z-.385],[x+.42,1.8,z-.385],[x-.42,1.8,z-.385]],'e0a24e',.12+.1*p);
     box(x,2.29,z-.2,.08,.18,.08,'efe4c8');blob(x,2.52+.02*Math.sin(clock*11),z-.2,.04,.07,.04,'ffd27a',5,2);
   }else{
     face(Array.from({length:10},(_,k)=>[x+Math.cos(k*TAU/10)*.48,1.08,z-.05+Math.sin(k*TAU/10)*.48]),'a780bd',.9);
     for(let k=0;k<4;k++){const t=(clock*.8+k*.25)%1;blob(x+Math.cos(k*2.1)*.22,1.1+t*.35,z-.05+Math.sin(k*2.1)*.22,.04+.04*(1-t),.04+.04*(1-t),.04+.04*(1-t),'c8a0e0',5,2)}
     for(let k=0;k<3;k++){const a=clock*2+k*2.1;blob(x+Math.cos(a)*.14,.12,z-.05+Math.sin(a)*.14,.06,.08+.04*p,.06,k?'d86a20':'ffb040',5,2)}
     for(const dx of [-.08,.08])blob(x+dx,2.39,z-.075,.025,.025,.02,'c060ff',4,2);
   }
 }
}

// ---- Garrafas de sangue no castelo (antes da Filha) ----
// Duas a mais, no mesmo jeito das da masmorra: uma na sala secreta atrás do relógio, outra na Galeria das Serpentes.
const scBottleSpots=[
 {id:'segredo',x:-24.1,y:.62,z:-461.9},
 {id:'galeria',x:26.2,y:.86,z:-433.1}
];
function scBottleInteractables(list){
 if(camp.space!=='hall')return;
 const have=camp.bottleIds||=new Set(),S=scState();
 for(const s of scBottleSpots){
   if(have.has(s.id))continue;
   if(s.id==='segredo'&&!(S.clockOpen>=1))continue;
   list.push({x:s.x,z:s.z,r:1.5,name:'Garrafa de sangue',desc:'Uma garrafinha de vidro grosso, quente na mão.',status:'',act:()=>campTakeBottle(s)});
 }
}
function scBuildBottleStands(){
 // Banquinho na sala secreta e mesinha no canto da Galeria, onde as garrafas ficam.
 for(const s of scBottleSpots){box(s.x,0,s.z,.5,s.y,.5,'3a2418');box(s.x,s.y-.06,s.z,.62,.06,.62,'5a3a28');hitbox(s.x,s.z,.55,.55,s.y)}
}
function scDrawBottles(){
 if(camp.space!=='hall')return;
 const have=camp.bottleIds||=new Set();
 for(const s of scBottleSpots){
   if(have.has(s.id))continue;
   const {x,y,z}=s;
   blob(x,y+.16,z,.1,.15,.1,'7a0c18',8,4);blob(x+.03,y+.2,z-.04,.025,.06,.025,'e06070',4,2);
   box(x,y+.3,z,.05,.1,.05,'5a0c14');box(x,y+.37,z,.06,.04,.06,'b08a5a');
   if(Math.sin(clock*3+x)>.6)blob(x,y+.22,z,.13,.17,.13,'c02030',6,3);
 }
}
