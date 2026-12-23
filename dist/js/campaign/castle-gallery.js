// Quadros da Galeria das Serpentes: prints de verdade do jogo, reduzidos a 32x24 e 18 cores (tools: /tmp/gal/mkgal.py).
const scGalleryArt=[{"k":"croc","t":"O CROCODILO DO POSTO","w":32,"h":24,"pal":["f8ffef","baff9f","c9d5d4","7efc6e","72b3a2","807f78","507768","51535b","375155","353f49","2f3544","1f3935","1a2f34","242a3c","1f2a2b","182933","192334","0d1226"],"px":"hhhhhh855558dd7677dghhhhhhhhhhhh7ehhhg722226aa20115daadddgg979dhgfdddd8555568851115daaaaadg5557gbdc9888888666666666788878997777gedadd888666544445556666777799aa9eedahdaaa986665555667777999999aaeecaggdd77577555444558dda9aaaddgeecagddg77665422222447ad9999aaddeeeagga5544202222222469a979779adeeeagg9200402024442225899895557geee9gga200202024442225797795557deee9gga200000024442225787797559deee9ggd65200002222222477779addddeeeaggda94000013312224677799aaddeeeafga88204001333002477779aaddgeeeafgd99400331011313679adgggghheeeafgda8643331111133678adeeggggeeeadfd987631111111136789beeeeggeegbccbb88633111111136789bbeeeegegfffcbb9883311111133689bbbbeeeegffffccbb98633333333389bbbbbeeeefffffccbbbb83333333369bbbbbbeeeeffffeecccbbb663333366bbbbbbeeeeeffeeeefeece86b6666668bbbbbcceeee"},{"k":"leaper","t":"A MÃE-SALTANTE","w":32,"h":24,"pal":["ffffd8","fff920","bc9547","65515a","52343e","47272d","323547","25263e","171b35","0d122e","080f2c","060c27","050925","020622","01071e","01041c","00041c","00011d"],"px":"eeeggggggggggggggggggggggggggeeeeegfggggggggdeggfffgfggggggggeeedddddegggggdgdfgdggdggggggeddgdddeeeeedddeeg9ffcge9h9dedddeeebedddddfdddddh6639h9366hcdddddddaddcddb9ddddbh332222232gcdddddddddcccca9dcccbh322111113hbccccccccccbbbbdbbbbcb2111111119dbbbbbbbbbbbbbbbbbbbd21111111112habbbbbbbbbaabbba99ac21110010112d9bbbbbba9abbaa98989d21010000012d9aaaaa888877aa87987c611111111139999999888866a988887a601111111376a9999988888988888889600011011436c78a98888787787777786000000117767677754544454444544430000001233333445555555544445544300000021333344555555545444455444000000112333445555555754445554442000011123334455555559666767776660000111333344555555598999998776662002333336666555555998899998766666333333666677777558889999988766333233336666776667788999999877643333233344666666666"},{"k":"brain","t":"A COBRA-CÉREBRO","w":32,"h":24,"pal":["ffe0fe","eb9ff2","88597d","46424a","4e3438","383036","2a2833","201f29","241c28","18182b","141929","121a33","12182a","11132c","080f28","030923","020722","00051e"],"px":"ggggghhhhhhgehhhhhhhhhhgggggggggdeffggfdhgghhhhgghhgggfffffgggff779adeffgghgggghhfggggfgggggffff9778adeeefdegffddgfgffffffffffefccc933377e26heh23heffedffeeeeeee6799333aaa639993feeeeebfeghhfeee45568aaaac925833adeeeedbe633bfee4455555556a223136dedbbbbb5336eee44533333421111112ebbbbbbbbggedee44533333410011100bbbbbbbbbdddddd44555333300011101bbbbbbbbdeaaddd44454432220000001fbbbb6bccc77997555554332001000002e533569999aaaa468886541000000101333367aaaaaaaa468886541011111110233567aaaaaaaa468886541111111111333567aaaaaaaa468886542111111111333569aaaaaaaa488888642211111113335679aaaaaaaa58888864231000013335667aaaaaaaaa57888885332000023355679aaaaaaaca5888886533200002434456799aacccaa555555544431000144456888887777aa5544444444420001244588888866678755444444444410002444555556888888"},{"k":"guardian","t":"O GUARDIÃO DA CRIPTA","w":32,"h":24,"pal":["e4e0d3","777887","343658","212d45","181e31","0f1526","0b101f","070d1c","070a1a","040917","040616","030817","030712","030617","020412","000511","00040e","01020d"],"px":"bbcccceeeeeeehh31777beeeefeeceeeccccefeeeeeehc2112336gfhhheefeeeccefeeeeeff9221111112hhhffheeefeceeeeeffffh4211112112ghhhghfeeeefeeegghhheh32311112216hfhgfggfgefehgfgggfeh32211111116hegfgghhgheeeffffhgeh21110000004hegfghghgfeeceefhhfeh20000000003heffhhhhhf89999ehfffe61000000014fefffgffe9889999dec987h2000022556788d9ddb89aefe99998652000232234456889deee9aace9998956100001143445689ebdfd88ddd888994410014233344458ccaec99cbbd99865481000323334345798e9998cffeb887656200132333555657eb7df89ee99c88644200033333456569c989c89bc99c987543000333334456999eadd9cccefec975451003333344568cfecaacccccca9975432101122334569ccccccb999c9aa97543332112223456889999c77888876875543333333344556678888777786676654332333443445565555557778766855554433333433455555566666765566555544444444555565445566"},{"k":"daughter","t":"A FILHA","w":32,"h":24,"pal":["e4b195","4f3245","3e2634","32263e","41212e","2a1e33","231d33","1f192d","1f172d","ff042d","5b0c22","18152c","181221","18101e","131328","141022","120d1d","0c0c1e"],"px":"dddddddggggggggggggggggddddcffcchgggggdddddddddgggggggggdfffcccfhhhhhhhhhhhggggdddddddddddddffffgggghgggghhhhhhhhhhhgggdddddddddfffffccccccccccffggghhhhhhhhgc88eeeeeeebb88878888888ecffffffb876eeeeeebb8766655566667bbeeeebb875eeeeebb766533333335667bbeeeb8765eeeeeb86633333333333666bbeeb8755eeeee866333313a433333567bbbb8855eeeeb76533338100153333667bbb8755eeeeb66333150000013333366bbb7855eeee8653333800000133333668bb8855eeee76533312a0000433333567bb8855eeeb765334aad100d432333568bb7655fffeb8633444d100d4455567beeeb885hhfff7111122700051332233556778888b8775111111a0000111111122444442555552509999900000011111122422244444225099999999999001212222222244444250999999999999901222444444444442500999999999999990155444444444445009999999999999999015444422444250099999999999999999002224"},{"k":"dracula","t":"O CONDE","w":32,"h":24,"pal":["d44964","45395a","862240","26223e","1c2141","1d1e3c","161f3f","191d3a","151c3b","581633","111735","0f1530","0d122e","0a132e","090e2a","070d27","070c27","050c26"],"px":"ffffffbhfffffffhffffffffffffffffffffffgfgggggggffgcegfggfffffffeeeeeeeeeeeeefddfeeffeeeeeeeeeeddeeeeeeeeeeeeeabeeeeeeeeeeeeeeeeeddddddddddddddccccdddaddddddde8cccccccccccccbcdhdhabcccccccccc8cccccccccccbe3059910hbcccccccccccbbbbbbbbbbbba000002dabbbbbbbbbbbaaaaaaaaaaad20000009daaaaaaaaaaaaaaaaaaaaaaa20000002daaaaaaaaaaaaaaaaaa84a8a20022003a8aaaa8aaaaa888a7588888a3022223a888a57aa7888888885777888300000a7855755888888888668677538900000a3355786688888666663566682000000268666666666664444691646600000000143644444544444444533640000000000116444454444444447534100000002202113444554543555575349200000022021133555555555577a7549221110111294345777887735557775319111111119133577777778333333333311111111111335775577883333333333333331113333355555577733333333333333333333333353357775"},{"k":"naja","t":"A NAJA RAINHA","w":32,"h":24,"pal":["fffefb","b2afab","585a71","443e48","462f2c","3b3137","3e2827","29283c","242133","241d23","1e1a23","1c1822","16182b","0a102b","060b26","030922","010921","020621"],"px":"ggfggggghhhhhhhhhhhfhhhhhhhgh534gedgfggggggggggggggeggggggggg334ffgffffffffffffffffgffffffefc354ffeffffffffffffffffffffffffh8344deeeeeeeeeeeeeeeeeeeeeeeeeef53648cdeeeeeeeedeeeeeeeeeeeeeeed3464778cddeddddddddeha4ffeddddec364487778cdddddddde7722334ecdde756447787778ccddddd32222212e8ddd56644777777788cddd722111222377dc566447777777cdcdddd10000002337d7366447777777cddddch10000001323d33464499998888888dddh20001112228334444999bbbba973333100000000123334444999aaabba95321000000000012334444999aaabba95321111111111112334444999aaabba9533200000000012233444499aaaabbb9853210000000022335466499aaaabbba955222111111223336666499aaabbbbb985333720001123356666499aaabbbbba98553332222337789966499aaabbbbbbb985333333333779a96669abaabbbbbbbc8875533355788bb96669aaabbbbbbcccc88877777888ccb9966"},{"k":"vila","t":"VILA VÍBORA","w":40,"h":24,"pal":["9ba8a7","696a70","5b4c52","3a4255","313140","2c273a","1e2c42","1d253a","261c2c","1a1e36","141d36","131d31","121a32","10152d","070c26","030921","01061e","000114"],"px":"4bggfgggggggggggggggggggffgggggggggfffff445eggggggggfffgggggggggffggggggfegfffff5545dfffffffhhhfgfffffffgggfcagfffffffff44588cgffffg303hfffffffgfec666dgfffegfee44458bffeefe0003heffffedc766666efeefddfe444589eeddfe0000hdeffd7766666667efefddee444559d779dg3003gefc433336666666adecaade44457ac666ecceege93211133366666676c976ce4445777736976ded521111111336666676ca77ce44536ba66d897a73211111110013666677ca77aa44536b76dd876642222222110003343676a7776655547b79dd85584222222211001336665555555544534779dd857542222222110011366655555557444559cbdd877542222221000012489899997555444444644543432222222211112488558999aaaa55555888888543211122221112245999bbbcda9c88888888888853211111111111347bddddddc4378888888888885321110000011367ccb9664444468888888888885421110111111111233333347a778888889977775443333310000013469bdddddddd997777777999c9764300000013bdddcdc647cbbb777799acccbbcc93100000027cbbabc534acbccc9bbcbbbbbbbb63211221139c9bbbbbb77dbcccbcccbbbbbbb73221222113ad99abbbbbbcbbbbbbbb"},{"k":"hood","t":"A ENCAPUZADA","w":32,"h":24,"pal":["f37b64","b14c44","5b332f","362e33","452424","282126","211f28","201c24","201b22","2c1415","1b141a","17141d","140f16","10121d","0e0d17","0b0c15","0a0911","080308"],"px":"355888aaaaaaaccfgfcbcccccccccc5328888aa88aacccfggggffccccccca5332288a88aaccffggggggggffeccc53333328a88acaccfffffegggggffcb55333322558accbgfdddeeeeegggggcb55333322438cccbfdddbbbdddegeedcb75322244355cfebfeed7666bdb6367aa753333452278fd7fdd7dd7d6323357ab75b5h8231166fd6fddh22b2633333588b8c5ga224a67d77ghd1000000133335588b5gb433cb6d7dh200000000001333588b5fb433a8668f1000000000000135888b5fb433c776d50000000101100035888d5fe433c766f1000002ch9ch2002358ad5ef233c7bbd1000004c90199001557785ce435f8ddd200001999121441268abb5bf455gddb631001h999hh99c138abbe8cg455ggb66611019hhhhhhh9268cbbdabg43398555311112hch99hh426acbbb8bh43555555321244hhh919h24dacbddbbh358558a5522211249hh8424ddgcbba8g5855585334410000075559a8bdfccb7g5555583333410001755667bb787bcaac55555333333533bf5855555b86777baa"},{"k":"castelo","t":"O CASTELO","w":40,"h":24,"pal":["604666","433b57","4a2d50","372b4c","2a3352","262b48","252643","1a263b","212240","1c2242","182039","171c3b","131b34","121836","111633","0d1e28","0c1a28","0e172e"],"px":"heeehheehb99beeeehheheeeeehb99999ehheeeheeeeeeeeb9999beeh99edbeeeee999999eeeeeeeeeeeeeeeb99999eeeddeb9deeed999999deeeeeeddddddddb99999bddddd95bede5699999dddddddddddddddb99999bddddeb6bdbe44b9999bddddddccccbccd999999bdccd5469dde4486889bddb9ccbccbbbcb986656bbbd5444999895656669995555a99aa88996633331561694431133335555544444a55776596533311111555511111333335554444474577668633321110166663000122233344444448267765851122200016855900002223334444444c377a85631322200025533600002222334444444f75966663133220002533360000222223344444455103566532202000253336000002223345444445510356632222200035633600002223335444444757777865222222001323231012227f37757f5447777f782022222210000000112223ff77fafff44687aa86323365411000000011336cgghgfggfga7566886688aa9854110000001458acaaaaaaaaaccaaacccccccccca8541111111568aa77777777777ggggggggggggggffa77757777cccccccaaaaaaaagggggggggggggggfffa77afffgggggggggggggggggggggggggffggggfffffffffggfffgggggggggggggffffffggggffffffffffffffggggffffffggg"}];
const scArtBy=Object.fromEntries(scGalleryArt.map(a=>[a.k,a]));
// Ponto num plano de parede: u anda pra direita de quem olha a parede, v pra cima, o afasta da parede.
function scWallPt(cx,cy,cz,nx,nz){const rx=nz,rz=-nx;return (u,v,o=0)=>[cx+rx*u+nx*o,cy+v,cz+rz*u+nz*o]}
function scQuad(P,u0,v0,u1,v1,o,col,k=1){face([P(u0,v0,o),P(u1,v0,o),P(u1,v1,o),P(u0,v1,o)],col,k)}
// Quadro pixelado: cada linha vira faixas da mesma cor (bem menos faces que um quadradinho por pixel).
// Só desenha o que dá pra ver: o quadro precisa estar na frente da câmera e virado pra ela (economiza muitas faces).
function scFacing(cx,cz,nx,nz){const dx=cx-cam.x,dz=cz-cam.z;if(dx*nx+dz*nz>0)return false;return dx*Math.sin(cam.yaw)+dz*Math.cos(cam.yaw)>-1.5}
function scPainting(key,cx,cy,cz,nx,nz,width){
 const a=scArtBy[key];if(!a||!scFacing(cx,cz,nx,nz))return;
 const P=scWallPt(cx,cy,cz,nx,nz),cell=width/a.w,W=width/2,H=a.h*cell/2;
 scQuad(P,-W-.16,-H-.16,W+.16,H+.16,.03,'8a6a2a',1);            // moldura (dourado velho)
 scQuad(P,-W-.11,-H-.11,W+.11,H+.11,.045,'c9a048',1);            // filete dourado
 scQuad(P,-W-.04,-H-.04,W+.04,H+.04,.055,'1a1014',1);            // fundo escuro
 for(let y=0;y<a.h;y++){let x=0;while(x<a.w){const c=a.px[y*a.w+x];let e=x+1;while(e<a.w&&a.px[y*a.w+e]===c)e++;
   const col=a.pal[parseInt(c,36)];scQuad(P,-W+x*cell,H-(y+1)*cell,-W+e*cell,H-y*cell,.065,col,1);x=e}}
 // cantoneiras e o prego com a corrente
 for(const [su,sv] of [[-1,-1],[1,-1],[-1,1],[1,1]])scQuad(P,su*(W+.16)-.07,sv*(H+.16)-.07,su*(W+.16)+.07,sv*(H+.16)+.07,.075,'e0c070',1.1);
 face([P(-W*.5,H+.16,.035),P(0,H+.5,.02),P(W*.5,H+.16,.035)],'5a4a3a',.8);
}
// Tapeçaria: pano vinho com barra dourada, a serpente da família bordada e a ponta em ziguezague.
function scTapestry(cx,cz,nx,nz,seed=0){
 if(!scFacing(cx,cz,nx,nz))return;
 const P=scWallPt(cx,0,cz,nx,nz),top=5.3,bot=2.1,W=.7;
 box(cx+nx*.08,top+.05,cz+nz*.08,nz?1.8:.1,.08,nx?1.8:.1,'3a2a1a');
 scQuad(P,-W,bot,W,top,.04,'5a0a16',1);scQuad(P,-W+.08,bot+.1,W-.08,top-.08,.05,'7a1020',1);
 for(const s of [-1,1])scQuad(P,s*(W-.14)-.025,bot+.1,s*(W-.14)+.025,top-.1,.055,'c9a048',1);
 for(let k=0;k<5;k++){const u0=-W+k*W*2/5,u1=u0+W*2/5;face([P(u0,bot,.045),P(u1,bot,.045),P((u0+u1)/2,bot-.28,.045)],'5a0a16',1)}
 // serpente em S, feita de gomos
 for(let k=0;k<14;k++){const t=k/13,u=Math.sin(t*TAU*1.1+seed)*.32,v=bot+.55+t*2.1,r=.07+.03*Math.sin(t*3);scQuad(P,u-r,v-r,u+r,v+r,.06,k===13?'e0c070':'c9a048',1)}
 scQuad(P,Math.sin(TAU*1.1+seed)*.32-.02,bot+2.75,Math.sin(TAU*1.1+seed)*.32+.02,bot+2.86,.065,'c84a5a',1);
}
// Panóplia: escudo com a serpente e duas espadas cruzadas atrás.
function scArms(cx,cy,cz,nx,nz){
 if(!scFacing(cx,cz,nx,nz))return;
 const P=scWallPt(cx,cy,cz,nx,nz);
 for(const s of [-1,1]){const a=s*.75,c=Math.cos(a),sn=Math.sin(a),L=.85,w=.035;
   const pt=(t,o)=>[sn*t+c*o,c*t-sn*o];
   const q=(t0,t1,o0,o1,col,off)=>{const p0=pt(t0,o0),p1=pt(t1,o0),p2=pt(t1,o1),p3=pt(t0,o1);face([P(p0[0],p0[1],off),P(p1[0],p1[1],off),P(p2[0],p2[1],off),P(p3[0],p3[1],off)],col,1)};
   q(-L,L*.7,-w,w,'a8b0b8',.04);q(-L,L*.7,-w*.3,w*.3,'d8e0e8',.045);q(L*.7,L*.78,-.16,.16,'8a6a2a',.05);q(L*.78,L*1.05,-.03,.03,'3a2418',.05);q(L*1.05,L*1.1,-.06,.06,'c9a048',.05)}
 const sh=Array.from({length:12},(_,i)=>{const t=i/11*Math.PI;return [Math.cos(t)*.42,i<6?.32:.32]}).map(([u],i)=>u);void sh;
 const outline=[[-.42,.38],[.42,.38],[.42,0],[.3,-.3],[0,-.5],[-.3,-.3],[-.42,0]];
 face(outline.map(([u,v])=>P(u*1.12,v*1.12,.055)),'8a6a2a',1);face(outline.map(([u,v])=>P(u,v,.065)),'2a1a3a',1);
 face([[-.42,.38],[0,.38],[0,-.5],[-.3,-.3],[-.42,0]].map(([u,v])=>P(u*.98,v*.98,.07)),'5a0a16',1);
 for(let k=0;k<8;k++){const t=k/7,u=Math.sin(t*TAU*.9)*.16,v=.26-t*.6,r=.045;scQuad(P,u-r,v-r,u+r,v+r,.075,'c9a048',1.1)}
}
// Brasão em cima do batente: escudo pequeno com a serpente, sem descer até a passagem.
function scCrest(cx,cy,cz,nx,nz){
 if(!scFacing(cx,cz,nx,nz))return;
 const P=scWallPt(cx,cy,cz,nx,nz),o=[[-.32,.3],[.32,.3],[.32,0],[.22,-.24],[0,-.38],[-.22,-.24],[-.32,0]];
 face(o.map(([u,v])=>P(u*1.15,v*1.15,.04)),'c9a048',1);face(o.map(([u,v])=>P(u,v,.05)),'5a0a16',1);
 for(let k=0;k<7;k++){const t=k/6,u=Math.sin(t*TAU*.9)*.12,v=.2-t*.46,r=.035;scQuad(P,u-r,v-r,u+r,v+r,.06,'e0c070',1.1)}
 for(const s of [-1,1])face([P(s*.37,.1,.04),P(s*.62,.22,.04),P(s*.6,-.06,.04)],'7a1020',.9);
}
// Galeria das Serpentes (térreo): os chefes que a vila enfrentou, como quadros de família.
function scDrawGalleryArt(){
 if(cam.x<11)return; // só na Galeria e na passagem dela
 scPainting('croc',13.5,2.8,-437,1,0,2.4);scPainting('leaper',13.5,2.8,-452.4,1,0,2.4);
 scPainting('brain',27,2.8,-437.4,-1,0,2.3);scPainting('guardian',27,3,-445,-1,0,2.6);scPainting('naja',27,2.8,-452.6,-1,0,2.3);
 scPainting('vila',20.5,3.4,-458,0,1,3.8);
}
// Andar de cima: retratos da família do Conde, tapeçarias, panóplias e um brasão em cima de cada passagem.
function scDrawUpperDecor(){
 if(Math.abs(cam.x)>11.2)return; // da biblioteca e do quarto essas paredes não aparecem
 const W=-9,E=9;
 scPainting('daughter',W,2.9,-526,1,0,1.8);scTapestry(W,-534,1,0,0);scPainting('hood',W,2.9,-552,1,0,1.8);scArms(W,3,-558,1,0);
 scTapestry(E,-526,-1,0,1.6);scPainting('dracula',E,2.9,-534,-1,0,1.8);scPainting('castelo',E,3,-552,-1,0,2.3);scArms(E,3,-558,-1,0);
 scCrest(W,4.25,-544,1,0);scCrest(E,4.25,-544,-1,0);
}
// Penteadeira do quarto da Filha: corpo de madeira escura, espelho oval, três gavetas com puxador de latão.
// A de cima fica entreaberta (dá pra ver que abre); com E ela corre pra fora fazendo barulho e mostra o que tem:
// caixas de munição, duas granadas e um frasco. Pegando, a gaveta fica vazia.
function sfxDrawer(){
 if(muted||!audio)return;const t=audio.currentTime;
 try{noiseBurst(t,.45,'bandpass',420,260,.16,3,.04);thump(t+.02,140,95,.2,.12,'triangle');thump(t+.42,90,60,.18,.22,'sine');thump(t+.44,1200,900,.03,.06,'square')}catch{}
}
function scDrawDresser(){
 const S=camp.sc;if(!S||camp.space!=='upper')return;
 const x=23.25,z=-538,fx=x-.4,wood='3a2418',dark='241408',brass='d8b058';
 const out=S.drawerAt?Math.min(1,(clock-S.drawerAt)/.5):0,slide=.12+.42*(1-(1-out)*(1-out));
 box(x,0,z,.8,.12,1.7,dark);box(x,.12,z,.78,.86,1.62,wood);box(x-.02,.98,z,.84,.06,1.76,'4a2e1a');
 for(const zz of [z-.76,z+.76])box(x-.36,0,zz,.08,.98,.08,dark);
 // espelho oval com moldura
 face(Array.from({length:14},(_,i)=>{const a=i*TAU/14;return [x+.33,1.75+Math.cos(a)*.62,z+Math.sin(a)*.44]}),'8a6a2a',1);
 face(Array.from({length:14},(_,i)=>{const a=i*TAU/14;return [x+.31,1.75+Math.cos(a)*.55,z+Math.sin(a)*.38]}),'6a7a88',1);
 face([[x+.3,1.95,z-.18],[x+.3,2.05,z-.1],[x+.3,1.55,z+.16],[x+.3,1.45,z+.08]],'9aaab8',1);
 // gavetas de baixo (fechadas)
 for(const y of [.2,.48]){box(fx-.005,y,z,.04,.24,1.4,'4a2e1a');box(fx-.03,y+.1,z,.03,.04,.24,brass)}
 // gaveta de cima: corre no eixo x pra fora da cômoda
 const dx=fx-slide;
 box(dx+.2,.76,z,.4+.02,.03,1.3,dark);for(const zz of [z-.64,z+.64])box(dx+.2,.76,zz,.42,.16,.03,wood);box(dx+.4,.76,z,.03,.16,1.3,wood);
 box(dx,.74,z,.05,.22,1.44,'4a2e1a');box(dx-.035,.84,z,.03,.045,.3,brass);
 blob(dx-.05,.86,z,.02,.02,.02,Math.sin(clock*3)>.6&&!S.drawerAt?'fff0b0':brass,4,2);
 if(!S.quartoLoot&&out>.3){
   for(const [oz,c] of [[-.4,'4a6a3a'],[-.15,'4a6a3a'],[.12,'6a5a2a']]){box(dx+.2,.79,z+oz,.22,.1,.18,c);box(dx+.2,.892,z+oz,.18,.004,.12,'c8b878')}
   for(const oz of [.34,.48]){blob(dx+.2,.85,z+oz,.05,.06,.05,'3a4a2a',6,3);box(dx+.2,.91,z+oz,.02,.03,.02,'8a8a80')}
   box(dx+.12,.79,z+.56,.06,.12,.06,'8a1a2a');box(dx+.12,.91,z+.56,.03,.03,.03,'c8b878');
 }
}
