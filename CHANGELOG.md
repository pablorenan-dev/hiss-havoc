# Changelog

Todas as mudanças importantes do Hiss Havoc ficam aqui.
O jogo segue [versionamento semântico](https://semver.org/lang/pt-BR/): `MAIOR.MENOR.CORREÇÃO`.

- **MAIOR** (2.0.0): mudança grande que muda o jeito de jogar ou quebra saves/configurações.
- **MENOR** (1.1.0): conteúdo novo (arma, mapa, chefe, mecânica).
- **CORREÇÃO** (1.0.1): ajuste de balanceamento, bug ou detalhe visual.

A versão aparece no menu inicial e fica em `GAME_VERSION`, no `dist/js/core/base.js` (até a 1.9.3 ficava no topo do `dist/game.js`).

## [1.37.1] - 2026-12-26

### Todos os modos
- Ícone da cobra refeito a partir do próprio modelo da cobra do jogo: a jiboia verde, só a cabeça e de frente, com os olhos, as bochechas e a língua dela, em pixel art. Vale pro menu e pros favicons (16, 32, 48 e o do celular). O render sai de tools/snake-icon-render.js e o pixel art de tools/snake_icon.py.
- Mouse saindo da tela no meio da partida: quando o navegador recusava a trava do mouse (no Chrome, ao sair com Esc e voltar em menos de 1 s, ou quando a janela perde o foco no meio do pedido), o jogo seguia rodando com o cursor solto e a câmera parada. Agora ele pausa, e o Continuar tenta de novo. Notebook com tela de toque também passa a travar o mouse ao começar.

## [1.37.0] - 2026-12-26

### Todos os modos
- A tela "Controles e arsenal" (a da primeira versão do jogo, um texto corrido com números velhos) saiu do menu. O conteúdo foi pras Configurações, em abas no mesmo estilo das outras:
  - **Controles:** sensibilidade, eixo Y e atalhos editáveis, como antes, e embaixo o que não muda de tecla (atirar, mirar, pausar, trocar de arma, impulso).
  - **Arsenal:** cada arma com o desenho do próprio modelo 3D do jogo, o pente, uma linha do que ela faz e o que o Pack-a-Punch dá. Faca, chute e granada no fim.
  - **Itens:** bebidas e máquinas com ícone, preço e efeito, o Pack-a-Punch e os power-ups.
  Os nomes, pentes, preços e efeitos saem dos dados do jogo, então não ficam desatualizados de novo.
- Tela cheia foi pra Configurações > Imagem e os créditos de áudio pra Configurações > Jogo.
- Pack-a-Punch: o texto da Boomstick fala do salto propulsado e do dano 2,5 vezes maior, e o da Ceifadora diz três ricochetes (dizia cinco).
- Ícone da cobra refeito: a cabeça de frente, em pixel art, com olhos grandes, bochecha rosada e a língua bifurcada. Vale pro menu e pros favicons (tools/snake_icon.py).

## [1.36.2] - 2026-12-26

### Todos os modos
- Saíram o Modo demo e o Revive infinito: os botões do menu, a opção na pausa, o "Pular onda" (F2), o selo DEMO no HUD e o código dos dois. O botão REVIVER AQUI na morte continua.
- Camiseta nova, "Traço Feroz", liberada pra todos: homenagem aos mangás de ação dos anos 90 com arte inventada (lutador em silhueta numa pose torta, estouro dourado, linhas de velocidade e uma onomatopeia de traços angulosos; o nome nas costas), em roxo e dourado.
- Aba nova EXTRA na tela de Personalizar, com o primeiro acessório: o caderno "The Black Note" (do jogo The Black Note), de couro escuro com cantoneiras de latão, preso no cinto, com o campo minado e runas na capa e um fio vermelho saindo das páginas.

## [1.36.1] - 2026-12-26

### Todos os modos
- Golpe de faca com o som "Silvo rápido" (escolha na página de sons; na 1.36.0 era o corte seco).

## [1.36.0] - 2026-12-26

### Todos os modos
- Cosméticos do boneco refeitos no Blender (tools/blender/hero_cosmetics.py): boné com copa redonda e aba curva, touca com barra e pompom, os dois chapéus de mago com aba, cone torto e faixa, cabelo, mochila com aba e bolso, alças, ombreiras, gola, cinto com fivela e bolsas, punho da jaqueta e munhequeira com tachas. As estampas (zíper, o 10 da colorada, a camiseta de banda) seguem como estavam.
- Cada cosmético é uma peça separada num catálogo (player/hero-cosmetics.js), pronta pros perfis: um item novo é só mais uma entrada ali.
- Nariz, orelhas e sobrancelha com a pele mais escura e bota com sola escura (na 1.35 saíam da mesma cor).
- Música no menu: "Névoa", feita no próprio projeto (piano velho meio desafinado, drone grave, vento e metal arrastando ao longe), em laço. Some ao começar a partida.
- Cobra amarela prepara o pulo em 1,4 s (era 1,65 s).
- Últimas cobras da onda: o marcador agora é um ícone de cobra em pixel art, de uma cor só, e acompanha a cobra a cada quadro (antes pulava de 50 em 50 ms).
- Dano sem texto: a tela pisca vermelha e, na lava e no fogo, as bordas da tela pegam fogo (ui/hit-fx.js).
- Tela de morte do Solo refeita: o retrato do boneco fica em destaque e a tela se monta em etapas.
- HUD de armas refeito (css/hud-arm.css e ui/ammo-bar.js): nome, munição com barrinha de pente e as duas armas em fichas.
- Arma do Pack-a-Punch no tamanho certo na máquina, e ela some do canto da tela enquanto está lá dentro.
- Golpe de faca com som novo, um corte seco (opção "Golpe de faca" na página de sons).
- Pés em primeira pessoa: olhando pro chão aparecem as canelas e as botas do boneco do Blender, balançando no passo.
- Cartola, chapéu de cowboy, coroa e terno, também feitos no Blender.
- Co-op: tela de Personalizar própria (botão na sala), com abas pra cada parte do visual; preto entrou nas cores.
- Menu com o ícone da cabeça da cobra.
- Todas as caixinhas de interação seguem um estilo só, num arquivo só (css/prompt.css).
- Chefes desviam pro lado quando tu mira neles por um tempo.

### Campanha
- Vento da vila mais alto: o arquivo era uns 10 dB mais baixo que os outros fundos e quase não se ouvia.
- Morte dos chefes com mais carne (som "chefe-explode-carne") e, pra pular, só E (o clique não pula mais); a do Conde pula segurando E.
- Fim da campanha no estilo da tela de morte, com o mapa do caminho visto de cima (um quadro por lugar) e gráficos de abates, dano e tempo em cada lugar, mais as armas mais usadas.
- Boomstick com Pack-a-Punch: o tiro pra baixo ainda levanta, mas uns 2 m (era quase 6), uma vez por pulo.
- Crocodilo: nada pelo chão a 15 m/s com rastro de radiação, não atravessa mais parede (sem caminho ele mergulha e sai na rampa) e cospe uma bola de radiação reta e rápida que tira bastante vida e deixa lento. Com a boca aberta, tiro dentro dela dá 2,2x; parry faz a bola explodir.
- Ilusões da cobra-cérebro soltam powerups falsos.
- Masmorra: luz da lanterna numa Encapuzada faz ela desconfiar ("?" na cabeça) e, se tu segue iluminando, ela vem atrás. No escuro dá pra passar. Alavancas fazem barulho só na sala delas. Uma toca de agachar liga o poço ao Ossuário. Se nenhuma te caçou, o guardião está dormindo e a primeira facada tira 25%.
- Feixe de luz da sala do totem saiu de cima do chefe; hitmarker e HUD de combate somem nas cenas.
- Coração do guardião com animação própria na tela.
- Buraco no teto pra escada de ferro do castelo; a câmera da subida entra por ele.
- Ritual das 6 fitas: as 66 cobras não contam mais pras 30 do portão, e a porta abre só no fim do ritual.
- Toca-fitas do ritual surge de uma fumaça que se forma e se desfaz.
- Inventário solta o mouse; roda e PgDn rolam o texto das fitas.
- Enigma das estatuetas: a traidora é sorteada, a pista é a fuligem nela e o Necronomicon não diz mais o nome.
- Correntes da Boomstick anciã quebram com tiro na corrente.
- RPG: tiro direto no chefe 204→112.
- Morcegos param na pausa, no inventário e no Necronomicon.
- Filha do Drácula: espinhos maiores (círculos de 2 m, 5 a 6 por vez, segunda onda, 32 de dano e arremesso); a RPG cai dela quando morre; a escada da luta termina num arco com portas entreabertas, não num quadro.
- Conde: sem alcançar a torrinha, ele chega perto, cospe fogo nela e se afasta.
- Biblioteca: o rótulo solto saiu, as estantes vazias ganharam livros e 3 livros brilhando dão até 3 letras a mais quando tu atira neles.
- Caixinha de música toca uma valsa, com o som vindo dela e sumindo quando tu te afasta.
- Caixões refeitos com 6 lados (o da Mãe e os do salão).
- Necronomicon: as Encapuzadas ganharam desenho novo, com capuz em sino e faixa nos olhos.
- O boneco do jogador aparece nas cenas, onde ele estava, com o visual da sala.

## [1.35.0] - 2026-12-26

### Campanha
- Cenas com vida: um zumbido grave por baixo, um "vush" a cada troca de câmera e o som da coisa que a câmera mostra (chiado no rádio, rangido em porta e portão, página no livro, clique no toca-fitas, máquina na Pack-a-Punch). Também ganharam poeira passando na frente, câmera na mão bem leve, vinheta com granulado e um piscar escuro em cada corte. Nenhum texto.
- Portas dos enigmas do castelo (estante, relógio, altar, estatuetas) abrem durante a cena, não depois.
- Gravações: som de fita rebobinando ao pegar (escolha na página de sons: volume 55%, tom 1,04). Quando as 6 tocam na frente do castelo, sai do toca-fitas uma mensagem ao contrário, com mais eco.
- Som de morte das cobras por lugar: carne na vila, pedra na cripta (Pedra 1), carne com asas e guincho no castelo.
- Morcegos: 8 saem da Filha do Drácula quando ela morre e 4 de cada caixão do salão ao abrir. Rodeiam e mergulham em você um de cada vez; tiro ou faca mata.
- Crocodilo: no dash ele bate no barranco e fica tonto, em vez de subir qualquer parede. A rampa do mirante ele ainda sobe.
- Cobra-cérebro mais difícil: a verdadeira tem a mesma sombra e o mesmo tiro das cópias, troca de lugar com uma cópia a cada 1,6 a 3 s, anda mais de lado e tem 400 de vida (era 560). A pista que fica são as luzinhas das antenas, que piscam fora do ritmo das cópias.
- Garrafas de sangue na cripta: 2 (eram 3; a da capela saiu).
- Cálice de ouro: não fica mais no altar. Vem num dos 6 caixões do salão, sorteado a cada partida, e vai no meio do altar.
- Quarto da Filha: as velas embaixo dos retratos são sorteadas a cada partida, então a ordem da caixinha de música muda.
- Chave em forma de rosa: animação própria ao pegar (mostrava uma fita).
- Biblioteca: a palavra dos livros vermelhos é sorteada entre SANGUE, MORCEGO, CAVEIRA, CAIXAO, CORVO e COBRA. A estante tem as letras dela e algumas a mais. Na mesa de leitura fica um livro aberto com o desenho da coisa, um traço por letra e uma das letras já escrita em dourado.
- Escada da torre: a câmera para logo abaixo do teto (passava dele e mostrava o céu).
- Super sopro do Conde: a primeira carga dura 6 s, com um ronco que sobe, a câmera tremendo cada vez mais e o Conde rugindo; as próximas duram 2,4 s. O sopro na torre agora tem um estouro grave bem forte e um clarão.

- Fim da campanha: mais números (precisão, arma favorita, pontos ganhos e gastos, dano, bebidas, faca e chute, distância) e o retrato do personagem numa pose que combina com o jeito de jogar. Quem fecha a campanha em menos de 30 min ganha o perfil Relâmpago.

### Todos os modos
- Pack-a-Punch: o chute não some mais enquanto a arma está na máquina.
- Boneco do jogador (Co-op, prévia da sala e retratos) com formas novas feitas no Blender: cabeça com nariz, orelhas e sobrancelha, tronco com ombro e cintura, braços e pernas redondos, mãos com polegar e botas com bico e sola. O script fica em tools/blender/hero_shapes.py.
- Tela de morte do Solo: o perfil de jogador mostra o personagem numa pose (14 poses: Dois Canos com a Boomstick e a faca, Gastador no meio do dinheiro voando, Mão de Vaca abraçado no saco, Açougueiro chutando, Olho de Águia ajoelhado na sniper e outras). Perfis novos: Dois Canos e Gastador.
- As poses são montadas em camadas (corpo, roupa, chapéu, o que cada mão segura, pose e cena), com o visual escolhido na sala do Co-op, pra os cosméticos dos perfis entrarem depois sem refazer nada.

## [1.34.0] - 2026-12-26

### Todos os modos
- Pistola com Pack-a-Punch: as balas viram mini explosivos que estouram onde batem (cobra, parede ou chão) e ferem as cobras em volta. Não queima mais.
- Pack-a-Punch: a arma some de vez da mão enquanto está na máquina, em qualquer campo de visão.
- Headshot: o som toca na hora (o arquivo tinha 100 ms de silêncio e o ding vinha aos 300 ms) e só quando o tiro na cabeça mata.
- Ceifadora: a cobra morta pela serra perde a cabeça, igual à faca.
- Revive: animação nova com asinhas em pixel art que abrem, batem, ganham auréola e soltam penas.
- Fim de onda: quando sobram até 3 cobras e passam 20 s sem nenhuma morte, cada uma ganha um losango vermelho visto através das paredes (fica até a onda fechar).

### Campanha
- Tutorial: a cerca quebra quando a cobra chutada bate nela; a cobra da faca tem uma barreira invisível até a árvore cair na cabeça dela.
- Fitas cassete com modelo novo (no chão, na mão e no inventário), e um gravador de mão ao lado de cada uma.
- Com as 6 fitas, uma cena mostra um toca-fitas ao lado do Necronomicon. Tocar a fita começa o ritual: grades de sangue fecham o portão, vem a onda vermelha e é preciso matar 66 cobras. No fim a Adaga do Drácula (a mesma do Solo) sobe do círculo e se pega com E.
- Pack-a-Punch fica apagada até a Naja morrer; aí uma cena mostra a máquina ligando com estrondo.
- RPG sai da Pack-a-Punch do castelo sem as mãos do personagem, e o aviso pra pegar diz RPG (dizia Besta).
- Crocodilo sobe o morro do mirante mais rápido.
- Cobra-cérebro: antes de se dividir ela para, o cérebro brilha, um zumbido sobe e um anel rosa fecha em volta do jogador. As cópias aparecem piscando, sem corpo, por 1 s; os tiros dela e das cópias têm um brilho antes e nunca chegam juntos.
- Caixinha de música: E gira a manivela (combinação errada trava com um clunk e a caixa treme), o símbolo que vale fica entre dois filetes dourados, e a lua do retrato agora é uma meia-lua.
- Boomstick anciã: na exposição atrás do Conde ela aparece com o mesmo modelo da mão, presa por três correntes a cadeados em postes de ferro; um tiro em cada cadeado arrebenta a corrente, e com as três soltas ela desce e se pega com E. Ao pegar, o personagem fica olhando a arma de lado antes de usar. O dano continua o mesmo.
- Conde: cada fase muda o corpo. Fase 1 com cabelo penteado pra trás, têmporas grisalhas, gola alta e medalhão; fase 2 com juba arrepiada, orelhas pontudas, capa rasgada e braços com garras; fase 3 com orelhonas, focinho e gola de pelo; fase 4 com chifres, rachaduras de brasa e névoa vermelha. Na troca de fase, fumaça escura gira em volta dele.
- Conde: parry na bola de fogo manda a bola de volta nele, onde ele estiver (até voando), e tira pouca vida.
- Torre: duas torrinhas com telhado ligadas por pontes. A partir da fase 2, de vez em quando o Conde sobe pro meio e carrega um sopro enorme (o chão vai ficando laranja de fora pra dentro); o fogo cobre a torre toda e só as torrinhas protegem.
- Morte do Conde refeita: ele cai, tu ergue a Boomstick anciã de verdade, a bala de prata voa em câmera lenta até a cabeça dele, ele racha em luz e vira cinza, sobrando a capa. A cena só pula segurando Esc por 1,5 s.
- Filha do Drácula: franja, mechas emoldurando o rosto, cabelo comprido balançando e laço vermelho.

### Sons (escolhas na página de sons)
- Headshot: squish + clang, tom 1,06, corte de 5 ms.
- Sibilo das cobras: sibilo com chocalho.
- Ceifadora: serra girando + zuum, tom 1,40 (antes era um bipe).
- Raygun: laser longo, tom 1,30 (antes eram apitos sintetizados).

## [1.33.0] - 2026-12-26

### Animações
- Pack-a-Punch: a arma desce, entra na máquina, ela trabalha com som e faísca, e a arma sai flutuando até tu pegar com E. Vale na vila e na forja do castelo.
- Colete: o personagem veste o colete em primeira pessoa, com som de pano e de velcro.
- Cálices: animação de pegar e de colocar no altar, com som de metal, osso e pedra.

### Campanha
- Revive: na campanha dá pra comprar uma vez só; depois a máquina apaga.
- Relógio: ao acertar a hora toca um sino longo, e o mostrador fica vermelho e escorre sangue, no relógio da parede e na tela do enigma.
- Quarto da Filha: tapete, guarda-roupa, manequim com vestido, mesinha de chá e criado-mudo. Quatro retratos com velas embaixo dão a ordem dos tambores de uma caixinha de música, que guarda a chave em forma de rosa. Sem ela o alçapão da torre não abre.
- Objetivos do andar de cima não dizem mais o que fazer (saiu "Pega o diário que ela deixou cair").
- Antessala da torre: o castiçal saiu da frente da escada e foi pros lados; a sala ganhou tapete com borda dourada, moldura na escada, estandartes e duas serpentes de pedra.

### Chefes
- Mãe-Saltante leva metade do dano fora do atordoamento; atordoada, leva o mesmo de antes.
- Filha do Drácula: espinhos de sangue saem do chão em anéis (com aviso antes), e abaixo da metade da vida ela dá dois avanços seguidos.
- Conde: 2900 de vida (era 2400).

### Som
- Headshot tem som próprio: estalo de osso com um ding curto (CC0, Zane Little Music e StarNinjas).
- Risadinha da cobra dourada da caixa mais aguda.

### Desempenho
- O desenho do cenário ficou de 24% a 37% mais rápido por quadro (Solo, vila, salão e andar de cima), com a mesma imagem: faces fora da visão e o lado de trás das caixas não são mais desenhados, e os triângulos não criam lixo de memória.

## [1.32.0] - 2026-12-26

### Tutorial
- A árvore que cai em cima da cobra virou um tronco inteiro: afina até a ponta quebrada, tem casca, nós, raízes arrancadas com terra e galhos tortos. Antes eram bolotas em fila.
- Viatura: o porta-malas tem fundo de verdade, a tampa abre com espessura e as lanternas são novas. A pistola fica numa maleta com espuma recortada, com dois pentes e uma caixa de balas, e a cena de pegar a arma mostra a maleta.

### Som
- Volumes separados nas configurações: geral, efeitos, som ambiente, música e rádio/vozes. O som ambiente começa mais baixo (55%).
- Ambiente escolhido pelo Lobo: a vila ficou só com o vento nas ruas vazias (sem grilos) e a torre com vento forte e rajadas ("wind whoosh loop", SketchMan3, CC0). Estrada, masmorra, salão e andar de cima seguem iguais.
- O ronco do chão toca só na cena da praça tremendo e para mesmo se o som for desligado no meio dele. O tremor longe que tocava sozinho entre a onda 3 e a Naja saiu.

### Interface
- Menu de configurações em abas (Som, Imagem, Controles e Jogo), com uma linha explicando cada volume e uma amostra do som ao soltar o controle.

## [1.31.0] - 2026-12-24

### Sons
- Som ambiente em cada lugar da campanha, gravado e em laço: grilos e vento na estrada e na vila, ronco de pedra e goteiras na masmorra, um ar próprio no salão, no andar de cima e na torre (na torre com vento forte). Troca devagar ao passar de um lugar pro outro e baixa no pause. Sons CC0 do OpenGameArt (créditos em `dist/sounds/credits.txt`).
- Cena do capítulo 2 (a praça tremendo antes da Naja): o ronco do chão já toca durante a cena e vai crescendo. Antes, as cenas da campanha paravam todos os sons de fundo.
- Cobra dourada da caixa de armas: risadinha travessa gravada ("Group giggling", CC0), um pouco mais aguda. Em todos os modos.

### Crocodilo
- Na tabela ele mira de novo em onde o jogador está na hora do quique, então a volta não erra mais. Sem linha livre e sem tabela ele não desiste: corre pela grade (mais rápido) até ter linha e investe com aviso curto. Sem caminho pela grade ele vai reto deslizando na parede. Chega mais perto pra morder.
- No teste com o jogador parado atrás de parede em 8 lugares da luta, a 1.30 alcançava em 6; agora alcança nos 8.

### Campanha
- Placas do Posto, da Escola e do Beco sem o preço: na campanha elas só abrem com a chave (o Beco nunca). Solo continua com o preço.
- A luneta da sniper some quando começa qualquer cena da campanha, inclusive a morte de um chefe (ela ficava na tela durante a cena).

### Tela de morte
- Botão provisório REVIVER AQUI logo embaixo do "VOCÊ MORREU": levanta no mesmo lugar com a vida cheia, empurra as cobras grudadas e dá 3 s de folga. Campanha e Solo; no Co-op não aparece.

## [1.30.0] - 2026-12-24

### Cenário
- Oclusão de ambiente na campanha: pé de parede, quinas de sala, base de pedestal, móveis e juntas de degrau ficam mais escuros, como no mundo de verdade. Feita na tela a partir do buffer de profundidade, em meia resolução, sem halo atrás de objetos (`render/ambient-occlusion.js`). Solo e Co-op não mudam.

### Sons
- Portões da vila: quando a chave abre um portão, o cadeado estala duas vezes, as correntes escorregam, batem no chão e ainda arrastam um pouco.
- Cobra dourada da caixa de armas: volta o som sintetizado original.

### Chefes do caminho
- Crocodilo: com parede entre ele e o jogador, ele não investe mais reto contra a parede (batia e ficava tonto na hora). Calcula uma tabela, uma direção que bate numa parede e, quicando, chega no jogador (até duas tabelas), e quica quase sem parar. Sem tabela possível, anda pela grade até ter linha livre. Encostado numa parede, o jogador é mordido em vez de o crocodilo ficar tonto.
- Mãe-Saltante, 3ª fase: volta a ter 3 saltos emendados; continuam o aviso maior (0,52 s) e os 14 de stamina por desvio.
- Cobra-cérebro: em 80%, 55% e 30% da vida ela some e volta com 2, 3 e 4 cópias idênticas em volta do jogador; todas andam, atiram (as cópias com tiro falso) e trocam de lugar juntas a cada 6,5 s (5 s abaixo de 35%). Acertar uma cópia estoura num clarão rosa, sacode a mira e tira 6 de vida. A verdadeira faz sombra no chão; as cópias não.
- Filhote do bueiro: não sai mais do buraco. Atordoada, o glory kill é sempre o pisão na cabeça, dentro do bueiro.

### Cripta e castelo
- Língua do guardião da cripta: fita grossa e afinando, com sulco no meio, brilho, ondulação de chicote e ponta bifurcada; aparece balançando na boca durante a mira e recolhe depois da chicotada.
- Galeria das Serpentes: os quadros do enigma das estatuetas só eram desenhados com o jogador dentro da Galeria (x > 11); agora aparecem vistos do salão também. O mesmo vale pro andar de cima.
- Caixão do pêndulo: caixão de 6 lados com acabamento de latão, veludo vermelho com o formato do pêndulo e tampa pregada torta com cruz. Ao abrir, a tampa gira pra fora e a mão tira o pêndulo, que balança antes de ir pro bolso.
- Encapuzadas: 4,8x a vida de uma cobra comum (era 3x), de frente levam 32% do dano (era 45%), por trás 160% (era 140%), e a faca pelas costas mata sempre.
- Boomstick anciã: empurrão no Conde menor e mais curto, e o Conde fica sempre dentro da torre (no chão ele não entra mais na parede).
- RPG: 4 foguetes de reserva (eram 8). Acerto direto dá 1,7x o dano da explosão; com Pack-a-Punch, 1,5x a mais e raio maior. RPG com Pack-a-Punch fica roxa e ciano, com foguete, rastro e explosão nas mesmas cores.

### Textos
- Revisão das frases da campanha: 28 frases que narravam o óbvio ou davam a dica saíram (ex.: as falas das fases do Conde, "Ele sobe e não desce mais", "ATRÁS DE TI", "Ela chama as irmãs") e 7 ficaram mais curtas.

## [1.29.0] - 2026-12-23

### Passos e movimento
- Passos gravados do jogador: uma pisada em cada vale do balanço da câmera, então o som anda junto com a tela, mais rápido correndo.
- O chão decide o som: asfalto e calçada, grama, terra, água da fonte, chapa de metal nas torres de vigia; no castelo, mármore no salão, madeira no andar de cima, tapete abafado e pedra na torre; pedra com eco curto na masmorra.
- Pulo com o pé empurrando e a roupa farfalhando; a queda pesa conforme a altura (os dois pés batem, e de alto tem baque).
- Dash com som novo: vento grave, roupa e o pé empurrando o chão.
- As cenas de descida da masmorra usam os mesmos passos de pedra.

### Sons do mundo
- Cobras sibilam de vez em quando, cada uma com o próprio relógio; as grandes mais grave, as pequenas mais agudo.
- Antes da Naja Rainha subir, o chão da praça ronca em laço e vai crescendo até ela sair da terra, com pedras rolando no meio. Nas ondas 3 a 6 da campanha o chão já dá umas tremidas longe, cada vez mais fortes.
- Beber perk ou a garrafa da campanha: tampa abrindo, três goles gravados e a garrafa batendo de volta.

### Campanha
- Mãe-Saltante, 3ª fase: 2 saltos emendados em vez de 3, mais tempo de aviso (0,4 → 0,52 s), salto mais lento, raio menor e mira menos adiantada. Desviar de um salto devolve 14 de stamina.
- Galeria das Serpentes: a parede norte, que ficava vazia, ganhou a Encapuzada e o castelo; cada quadro tem uma luminária acesa em cima, e as telas estão mais nítidas (40x30) e menos escuras.
- RPG mirando: o tubo fica reto no ombro direito apontando pra mira (antes ele girava 17° e cruzava a tela torto).
- Boomstick anciã: tiro novo com clarão dourado, feixe de luz até onde o chumbo chega, anel no chão e estrondo com sino; acertando o Conde no chão ele é jogado uns 2 m pra trás.
- Tela de vitória: um selo vermelho VILA SALVA cai, estampa com baque e a tela treme; as estatísticas e os botões aparecem depois.
- Encapuzadas na vila: usavam o mapa da masmorra também lá fora e empacavam no primeiro muro; agora contornam pela navegação da vila.

## [1.28.0] - 2026-12-23

### Sons gravados no lugar dos bipes
- **Sons reais em vez de sons montados no navegador:** quase tudo que antes era oscilador e chiado sintetizado agora toca uma gravação. São 165 gravações de 12 pacotes do OpenGameArt (Kenney e rubberduck), todos em domínio público (CC0). Fonte, autor e licença de cada arquivo estão em `dist/sounds/credits.txt`.
- **Chefes:** rugidos, botes, mordidas, estrondos, tremor de terra, cuspe borbulhando, asas batendo e gritos são gravações. A voz de cada chefe muda a altura: o crocodilo e o guardião ficam mais graves, a Filha e a cobra-cérebro mais agudas.
- **Campanha:** sino de prata da torre, portão com corrente, caixão, livros, pedra, tique do relógio, minas, foguete, bola de fogo, chuva ácida, runas, ritual, a transformação do Conde e os tiros da Boomstick anciã.
- **Jogo todo (Solo, Co-op e campanha):** morte das cobras (um guinchinho), ferida no jogador, chute e faca, dash, pulo e queda, troca de arma, power-ups, nuke, congelar, perks, caixa misteriosa, torreta, granada, lanterna, cobra-bomba, onda nova e onda vermelha, morte do jogador, chiado do rádio e a máquina de escrever da história. O lança-chamas usa uma gravação de jato de fogo em laço.
- Os bipes que sobraram sem gravação própria escolhem uma pelo jeito do bipe (grave e longo vira estrondo, agudo curto vira clique, acorde de vitória vira brilho), e um acorde inteiro vira uma gravação só. Enquanto os arquivos carregam, toca o som antigo.
- Continuam sintetizados: a voz chiada do rádio, a sirene e o zumbido da introdução, que não tinham gravação parecida nos pacotes livres.

### Trilha do castelo
- **Valsa assombrada no castelo da campanha:** dentro do salão, do andar de cima e da torre toca "Apparitions Ball" (bobjt, CC0), baixinha. Na luta com a Filha do Drácula e com o Conde ela troca pra "8-bit Monstervania" (Hydrogene, CC0) e volta quando o chefe cai. Pausado ou em cena a música abaixa; no menu, ela some. O castelo do Solo continua sem música.

### Armas e cobra azul
- **Boomstick:** 2 cartuchos por recarga (antes 4), e 4 com Pack-a-Punch (antes 6). A Boomstick anciã da torre também carrega 2.
- **Carabina automática de verdade:** segurando o gatilho ela já atirava sem parar, mas devagar (5 tiros por segundo) e com coice forte, e parecia semiautomática. Agora são 7 tiros por segundo, com dano por tiro de 4 pra 3,4 (no total ela mata um pouco mais rápido) e coice 20% menor.
- **Cuspidora (a cobra azul):** som de cuspe gravado quando ela lança o veneno e, se ela está do lado ou atrás de ti, uma setinha azul em volta da mira aponta de onde o cuspe vem enquanto ele voa.

### Caixa misteriosa
- **A cobra dourada não devolve mais os pontos:** quando a caixa dá a cobra dourada e muda de lugar, os pontos gastos ficam gastos. Vale pra campanha, Solo e multiplayer. (No multiplayer, se a caixa já estava girando pra outro jogador, o pedido recusado continua devolvendo os pontos.)

### Bueiro
- **A cobrinha do bueiro é um filhote da Mãe-Saltante de verdade:** o mesmo modelo dos filhotes, num amarelo dourado que aparece no escuro. Só a cabeça sai do buraco (o corpo e o rabo ficam escondidos embaixo da rua). Chegando perto ela olha pra cima com a tampa torta apoiada na cabeça (presa na beirada de trás do aro, sem a cabeça atravessar), cutuca a tampa e treme de leve, de medo. Quando sai pro glory kill continua dourada.

## [1.27.0] - 2026-12-22

### Campanha solo: modo história
- **Ritmo mais calmo:** a Naja Rainha chega na onda 7 (antes na 5). Até lá cabem menos cobras vivas ao mesmo tempo, elas nascem mais espaçadas e o respiro entre as ondas é maior (8 a 12 s).
- **Caminho com chave, no lugar da escolha entre dois sinais:** a Naja deixa cair uma chave velha que abre a Capela e o Pack-a-Punch. Cada chefe do caminho dá mais um dente pra chave e ela abre o próximo lugar: Posto → rua leste → Escola. Com a chave inteira, o alçapão da praça abre. A chave cai na hora em que o chefe morre, quica no chão com som de metal, e a mão com a luva pega e gira ela; o próximo portão já fica aberto, sem esperar ondas.
- **Chefes novos do caminho:**
  - **Crocodilo radioativo** (Posto): couraça nas costas (o tiro só entra na boca, quando ele abre, ou com ele tonto). Arranca em pingue-pongue: bate na parede, mira de novo e arranca outra vez, de três a cinco vezes seguidas, e só fica tonto na última pancada. Varre com a cauda e deixa poças de lodo verde. A cada terço da vida ele sobe a rampa do mirante do Posto e vomita lodo pro céu: chove ácido no Posto inteiro e na rua da frente, e quem está no descoberto se queima. Dá pra se abrigar embaixo da cobertura das bombas ou do toldo novo da oficina.
  - **Mãe-Saltante com enxame** (rua leste): além dos saltos, chama bandos de filhotes (cobrinhas pequenas e rápidas).
  - **Cobra-cérebro** (Escola): pequena, com um cérebro enorme. Guarda pra que lado tu foge e mira lá, some e aparece do lado, solta ondas mentais (tem que pular) e cria cópias falsas quando está perdendo. Menos vida (560), tiro mais lento e menos certeiro, some só a cada quarto da vida e espera um pouco antes de atacar de novo.
- **Portões trancados com corrente e cadeado:** o Posto, a Escola, o Beco e, antes da Naja, a Capela têm correntes em X e um cadeado grande. A Oficina (que liga o Posto ao norte) fica acorrentada até o crocodilo cair, e a Subestação (que liga a Escola ao norte) até a cobra-cérebro cair, então não dá mais pra contornar o portão trancado comprando outro setor.
- **Chave 3D no canto da tela:** no lugar dos losangos, uma chave em 3D gira no canto de cima, à direita, e vai se montando peça por peça (o cabo, depois cada dente). A peça que falta aparece só em contorno; quando a chave fica inteira ela brilha vermelha.
- **Masmorra refeita do zero, em pedra velha e escura** (o jeito do Lunacid): paredes curvas e tortas, com calombos, abóbadas, tijolo e rocha, chão de lajes, tochas e braseiros. Tem lógica de prisão: poço com a escada de ferro, um corredor de celas (duas abertas), o ossuário com nichos de crânios e a alavanca oeste, a capela com bancos, altar e a alavanca leste, a grade de ferro no fim do corredor e, no meio, a Sala dos Totens com cúpula rachada, onde dorme o guardião. Quando ele cai, a parede sudeste da sala desmorona e mostra um túnel de rocha mais velho, com rastro de sangue, até uma cripta antiga com velas e a escada de ferro que sobe pro adro, na frente do castelo.
- **Totens:** precisam de três tiros pra rachar e duas rachaduras pra quebrar, e voltam a acender com o tempo.
- **Encapuzadas refeitas:** mais duras (o capuz segura o tiro de frente; pelas costas dói mais), duas fazem ronda pelo corredor encostadas cada uma numa parede, e as paradas abrem caminho pra quem passa agachado. Chegar agachado por trás e dar uma facada mata na hora (facada silenciosa). Visual novo: a cabeça fica escura dentro de um capuz maior, com uma faixa suja nos olhos, e não atravessa mais o pano.
- **Ritual:** no adro, caído no chão, tem o Necronomicon (veja abaixo). Só depois de ler o livro o círculo de sangue aparece (maior, girando, com runas que acendem a cada alma e uma estrela no meio). Quando o círculo fecha, o sangue corre até o portão e ele abre.
- **Castelo novo, só da campanha** (o castelo do Solo não muda): três lugares separados, desenhados como a masmorra.
  - **Salão do Conde:** tapete vermelho, mármore, colunas, lustres, velas, vitrais vermelhos, sangue no chão e caixões encostados nas paredes que abrem quando tu passa perto. Uma escadaria de verdade sobe até um patamar, e cobras descem por ela.
  - **Enigmas no estilo Resident Evil:** o pêndulo do relógio está num caixão da Galeria das Serpentes; com ele no lugar, o relógio tem que marcar a hora do diário da Filha (9:30) pra estante abrir uma sala secreta com o cálice de prata. Na Galeria, quatro irmãs de pedra giram no pedestal: três olham pra mãe no caixão e a que traiu dá as costas pra ela, e aí o caixão abre com o cálice de osso. No altar, os cálices vão na ordem da placa ("o osso onde o sol nasce, a prata onde ele morre"), lida pela rosa dos ventos do chão. Errar a ordem derruba os cálices e chama cobras pela escadaria.
  - **Andar de cima:** galeria com retratos da família, biblioteca e o quarto da Filha. Na biblioteca, os livros vermelhos têm que ser puxados na ordem da palavra que o diário dela dá (SANGUE); errar faz barulho e chama cobras. A estante abre a escada da torre.
  - **Torre:** o alto, a céu aberto, com ameias, braseiros e a vila escura lá embaixo.
- **A Filha do Drácula:** joga adagas de sangue em leque, brilha vermelho e arranca em linha reta, vira névoa e aparece atrás de ti, e chama duas vampiras na metade da vida. Ao cair larga uma **RPG** (pegar troca pela arma da mão, ou ocupa um espaço vazio) e o diário.
- **RPG:** um foguete por vez, recarga lenta, explosão que acerta todo mundo em volta.
- **O Conde (Drácula), em cinco fases:** normal (leque de sangue, mordida, chama cobras); mutado e mais forte (onda de sangue pra pular); com asas, em voos curtos e mergulho num círculo marcado; voando o tempo todo em volta da torre (chuva de sangue marcada no chão, rajada de bolas de fogo e rasante); e a forma de **dragão musculoso com veias**, fazendo tudo junto. Cada fase tem uma cena curta, e a barra do chefe mostra "Fase X de 5".
- **Boomstick anciã:** fica no altar da torre, com cartuchos de prata. É a única arma que mata o Conde: com qualquer outra ele para com um fio de vida.
- **Fim:** glory kill com a Boomstick anciã (ele cai de joelhos e tu atira na boca dele), epílogo, tela com as estatísticas da campanha e o convite pra jogar o Solo.
- **Cutscenes:** cenas novas pra chave, cada chefe, a saída da masmorra, o livro, o ritual, o castelo, a Filha, a torre e as fases do Conde, com câmeras revistas quadro a quadro.
- **Sons dos chefes novos:** rugido, arrancada e mergulho do crocodilo; zumbido, sumiço e onda mental da cobra-cérebro; adagas, arrancada e névoa da Filha; asas, mergulho, mordida e transformação do Conde; e os sons dos enigmas (relógio, badaladas, pedra girando, caixões, livros, portões), da RPG e do tiro de prata.
- **Vila evacuada:** tábuas pregadas em algumas janelas, vidros quebrados e mato subindo nas paredes. A viatura largada na rua leste estava colada noutro carro e na frente de um bueiro: agora fica de lado na rua norte, junto da barricada, longe dos bueiros e fora do caminho da porta da Capela.
- **Cenas sem narração óbvia:** saíram as falas que só descreviam o que já está na tela ("ela incha, fica vermelha e...", "o portão do castelo sobe", "a chave serve no Posto" e outras). A cena de cada portão só começa depois que a mão termina de pegar e guardar a chave.
- **Sem textos de dica na tela** (no estilo Half-Life, o jogo ensina pelo desenho): saíram avisos como "queimou no rastro", "sem munição na reserva", "desvie do pulo", "destrua os cristais", "pula a onda", "só a prata", "use a lanterna" e as dicas do rádio sobre como matar cada chefe. No lugar, o tiro na couraça faz faísca e um "tink" de metal, e os objetivos ficaram curtos.
- **Necronomicon Serpentis:** o livro do ritual virou um livro de pele costurada, com um olho de pupila em fenda e dentes de metal na borda, caído numa poça de sangue no chão do adro, entre duas velas. Pegar abre o livro na tela inteira: a capa gira pela lombada e as páginas viram com som de papel (A/D, setas, clique ou toque; E fecha). São 16 páginas de pergaminho desenhadas em pixel: o aviso do padre, a folha de rosto, a Mãe das Escamas, a casa do Conde e a família, o bestiário das crias (Jiboia, Cuspidora, Couraçada, Saltante, Creeper, Vermelha, Radioativa, Vampira e as Encapuzadas), os chefes (Naja, Mãe-Saltante, Crocodilo, Cobra-Cérebro, Guardião), os demônios (a Imitadora, a Filha, o Conde e o dragão), o Ritual de Sangue e as folhas arrancadas. Fechar acorda o círculo de sangue, e o livro vai pro inventário.
- **Inventário de artefatos (tecla I; no celular, tocar no painel de itens):** chave, garrafas de sangue, Coração do Guardião, Necronomicon, pêndulo, cálices, página e diário da Filha, estabilizador e as gravações ouvidas. Cada item é um modelo 3D pequeno girando; inspecionar mostra o item grande pra girar com o mouse ou as setas e aproximar com a roda, com o texto dele (as gravações e o diário dá pra reler ali, e o Necronomicon abre de novo). O jogo para enquanto ele está aberto. No canto, a lista de itens em texto virou só "I · ITENS".
- **Ninho da Mãe-Saltante sem poste:** no lugar do poste de luz com a chave (que marcava uma grade que nunca foi desenhada), uma saltante pequena espia por um bueiro aberto na rua leste: sobe, olha pros lados e some de novo, com o chocalho do rabo batendo no ferro. Chegando perto ela sai tonta, pronta pro glory kill (faca ou E). Quando ela morre, o chão treme e a Mãe-Saltante acorda furiosa, já saltando. Saiu também a fala que explicava o ninho.
- **Depois de zerar (lista do jogador):**
  - **Encapuzadas fora da masmorra:** a morte de cristal e pó agora vale em qualquer lugar. Quando a onda puxa uma Encapuzada pra vila, ela caça como as outras cobras (antes ficava parada olhando pra parede até o jogador chegar perto).
  - **Galeria das Serpentes:** seis quadros de verdade nas paredes, feitos de prints do próprio jogo reduzidos a pixel art (o Crocodilo, a Mãe-Saltante, a Cobra-Cérebro, o Guardião da Cripta, a Naja Rainha e a vila), com moldura dourada e luz quente.
  - **Andar de cima do castelo:** os retratos repetidos que atravessavam o batente das portas saíram. Agora tem o retrato da Filha, do Conde, da Encapuzada e do castelo, duas tapeçarias com a serpente da família, duas panóplias (escudo e espadas cruzadas) e um brasão em cima de cada passagem.
  - **Caixão na passagem:** o caixão em pé que tampava a passagem do Salão pra Sala do Relógio foi pra perto da janela.
  - **Penteadeira do quarto:** cômoda nova com espelho oval e três gavetas de puxador de latão. A de cima abre com barulho de madeira e mostra caixas de munição, granadas e um frasco.
  - **Relógio vira minigame:** com o pêndulo no lugar, E abre o mostrador grande. A e D giram os ponteiros (segurar acelera), mas o pêndulo puxa o tempo pra trás o tempo todo, mais rápido quando tu solta. Tem que chegar nas 9:30 e travar com E no instante certo; travar errado faz o relógio bater desafinado e voltar pras 3:00.
  - **Mira do RPG e da Raygun:** mirando, o RPG vai pro ombro direito (como o lança-chamas) e não tampa mais o meio da tela. A Raygun mira de lado e ganha um anel verde de holograma no centro.
  - **RPG:** recarga com a mão trazendo a ogiva nova até a boca e empurrando, com som próprio (lona, metal raspando, o baque da ogiva e a trava). O foguete agora acerta o Conde voando (a conta usava só a altura do chão).
  - **Boomstick anciã:** cara própria de verdade (a recoloração antiga não pegava): prata acinzentada, coronha quase preta, flores de cinco pétalas e trepadeira gravadas nos canos, anéis dourados e uma pedra de sangue na dobradiça. O tiro é um estrondo grave com um sino de prata soando por cima.
  - **Luta do Conde:** a torre ganhou quatro pilares quebrados que seguram as bolas de fogo e o leque de sangue, e três sinos de prata em postes. Um tiro no sino solta um anel de luz e, se o Conde estiver perto, ele fica tonto: no ar, despenca e fica uns segundos no chão levando mais dano. Antes de cada leque e de cada rajada a boca dele acende com uma bola crescendo e um chiado, e os tiros saem mais devagar.
  - **Barra do chefe:** depois que o Conde morre, o nome e a vida dele não ficam mais na tela do menu.
  - **Favicon:** a aba do navegador mostra a cabeça da cobra verde, tirada de um render do próprio modelo do jogo.
  - **Menu principal:** em grade, com o Jogar grande, Campanha e Co-op lado a lado, História, Configurações e Controles numa linha, e as chaves de teste pequenas embaixo (a explicação fica ao parar o mouse em cima). O título não corta mais no alto da tela.
  - **Mãe-Saltante com rabo de verdade:** a ponta do rabo eram 22 bolinhas soltas e o corpo acabava curto. Agora o corpo vai mais longe e termina numa mola feita do próprio rabo, um tubo só que afina e enrola em espiral com as faixas do corpo: aperta quando ela carrega o salto e estica no pulo.
  - **Cobrinha do bueiro curiosa:** a tampa fica no lugar. De longe ela só levanta uma fresta e mostra dois olhos amarelos brilhando no escuro, te seguindo. Conforme o jogador chega perto, ela empurra a tampa pra cima e aparece mais, e de vez em quando dá uma cutucada (a tampa pula e bate no aro).
- **Chave some depois de usada:** quando a chave inteira abre o alçapão da cripta, ela fica na fechadura e sai do canto da tela e do inventário.
- **Chefes com munição:** todos os chefes da campanha (cobra-cérebro, Mãe-Saltante, crocodilo, guardião, a Filha e o Conde) fazem cair uma caixa de munição perto deles quando ela está acabando, como as cobras da Naja já faziam, e as cobras chamadas na luta largam munição com mais frequência.
- **Mãe-Saltante:** bem menos filhotes (no máximo cinco vivos, chamados de um em um ou dois), mais lentos, menores e com mordida fraca.
- **Encapuzadas morrem do jeito delas:** o corpo cristaliza, cai e se desfaz em pó.
- **Guardião da Cripta mais justo:** um som pra mordida, outro pra pancada e outro pra língua; a língua puxa uma vez só e dá tempo de sair de perto; menos vida e onda de choque menor. A arena ficou bem maior e redonda, sem mesas e tochas no meio prendendo, e tem barris explosivos que machucam ele (e quebram os totens perto) e voltam com o tempo.
- **Três garrafas de sangue antes da Cripta:** numa cela (atrás de uma pedra solta que abre um nicho), no ossuário e na capela. A mão pega e guarda cada uma, e elas aparecem no canto da tela. Quando a vida acaba, a mão tira uma garrafa e bebe, e tu volta com 70% da vida. Mais duas no castelo, antes da Filha do Drácula: na sala secreta do relógio e na Galeria.
- **Coração do Guardião:** o que a Cripta deixa cair agora (no lugar do estabilizador). Segura um golpe inteiro a cada 12 segundos e mostra no canto quando está pronto.
- **Celas e alavancas da masmorra:** as grades das celas têm colisão, e as portas das celas trancadas abrem girando quando tu puxa a primeira alavanca, com uma cena do corredor. A segunda alavanca abre a grade da Sala dos Totens. As alavancas foram refeitas (placa, caixa de engrenagem, braço que gira, corrente e lâmpada) e puxar balança a tela.
- **Castelo, Pack-a-Punch, Double Bullets e Bull Potion:** como a Capela fica do lado de fora, cada andar do castelo tem a sua versão gótica das três máquinas, encostada na parede da entrada (forja com a boca da serpente, relicário de balas e caldeirão com crânio de touro).
- **Sala do relógio:** mostrador grande e claro, com as doze marcas e ponteiros de verdade; a página do diário fica numa mesinha do lado do relógio; o caixãozinho do pêndulo, deitado no fundo da Galeria, brilha pela fresta da tampa.
- **Portão de Sangue:** atrás das grades agora tem uma escadaria de pedra com tochas subindo até o retrato do Conde, em vez de uma parede.
- **Biblioteca:** cada livro vermelho é o seu próprio ponto de E (antes só os do meio da estante respondiam à mira), com capa de couro, faixas douradas e a letra em relevo; as estantes do meio têm livros de verdade nas prateleiras, sem livros voando.
- **RPG refeito:** tubo de aço, guarda de madeira com cintas, cone de escape, punho de pistola com guarda-mato e gatilho, empunhadura da frente, luneta do lado, alça de lona e a ogiva verde na boca. O RPG caído no chão usa o mesmo desenho.
- **Passagens do castelo sem travar:** salas que se encostam só meio metro deixavam uma faixa onde o jogador ficava preso (na sala do relógio dava pra ficar trancado). A colisão agora vale pra junção das salas, e todas as passagens dos dois andares foram testadas andando, ida e volta.
- **Sangue na tela:** no lugar do borrão, respingos de sangue em pixel, com gotas escorrendo (também no glory kill).
- Tirado: a escolha entre dois sinais de rádio e a Imitadora como chefe (a voz falsa continua só como história no rádio).

### Todos os modos
- **Revive infinito:** opção nova no menu, embaixo do modo demo. Quando a vida acaba, tu levanta na hora com 65% de vida e segue a partida.
- **Pular onda no modo demo:** botão na pausa e tecla F2. Some com as cobras comuns e começa a próxima onda; com chefe vivo, só limpa as comuns.
- **Onda vermelha sem bipe:** cada cobra vermelha que nascia tocava um zumbido, e na onda vermelha (todas vermelhas, uma a cada 1,5 s) isso virava um bipe sem parar. Agora o zumbido só toca pra cobra vermelha solta numa onda comum. Saiu também o aviso "A cobra vermelha entrou em fúria!".

### Vila (todos os modos)
- **Carros novos:** para-choques, capô e porta-malas, cabine com vidros e colunas, rodas redondas com calota e caixa de roda, faróis, lanternas, grade, placa e retrovisores, e 30% maiores, na escala do jogador e das casas (a colisão cresceu junto).
- **Casas:** base de pedra, janelas laterais, beiral com acabamento e calha.

### Revisão do cenário
- **tools/scene-review.js:** script novo que percorre a vila, o castelo do Solo, a estrada do prólogo, a masmorra e o castelo da campanha, lança raios de onde o jogador consegue ficar e lista buracos (dá pra ver o vazio), chão faltando e lugares onde a câmera entra no desenho, com foto de cada um.
- Corrigido com ele: frestas em cima das portas do castelo (do Solo e da campanha), uma faixa de 10 cm sem chão atravessando a vila e a soleira do portão do Posto, o acostamento da estrada do prólogo, velas sem colisão no castelo, a câmera entrando na copa das árvores e dos pinheiros.

## [1.26.0] - 2026-12-21

### Campanha solo: ajustes depois da primeira zerada
- **Painel do tutorial novo:** maior, no estilo pixel do jogo, com ícone de cada passo, as teclas desenhadas, "PASSO n/11" e uma barra de progresso.
- **Cobra da faca:** depois do tronco ela sobe do chão, uma árvore cai na cabeça dela e ela fica tonta (cabeça amassada e estrelinhas girando). Por isso ela fica parada.
- **Viatura e placa:** viatura refeita (portas, rodas, giroflex, POLICIA dos lados) com o porta-malas aberto e um "!" vermelho em pixel piscando em cima até tu pegar a arma. A placa VILA VÍBORA ficou gigante em cima da estrada, com as letras retas e dentro da placa. Depois dela, uma neblina de verdade vai escondendo a estrada aos poucos (por distância, sem parede). A cutscene da chegada agora olha pra placa, não pra neblina.
- **Gravador:** pegar uma fita mostra a mão (a mesma luva cinza das armas) pegando o gravador. A sexta fita agora fica no altar da Capela Esquecida, na masmorra, e a fita mais perto brilha.
- **Bueiros livres:** viatura, antenas e uma fita saíram de cima ou de perto dos bueiros.
- **Naja Rainha:** o capítulo dela mostra o chão tremendo, com terra se mexendo e pedrinhas pulando em pontos fixos. As câmeras da chegada não ficam mais dentro da parede. Quando ela morre: fica vermelha, incha e explode em sangue, com câmera (vale pra todos os chefes fora o Conde, em todos os modos).
- **Calmaria:** 26 s de silêncio entre a Naja e os sinais de rádio.
- **Mãe-Saltante:** fica mais doida a cada terço da vida: salto mais rápido, mais longe e com raio maior, depois 2 e 3 saltos emendados, tremendo e piscando no fim. A vida baixou (700 em vez de 1150), o tiro fora do atordoamento entra 30% e atordoada ela fica um pouco mais e toma 60% a mais, pra luta durar uns 2 a 3 minutos.
- **A Imitadora:** cinco rádios espalhados pela rua oeste, sem brilho vermelho. Todos tocam a voz juntos e o dela chega atrasado, como um eco. O errado chama cobras e ela troca de rádio por baixo da terra (dá pra ver o chão mexendo). Cada vez que sai, ela imita o poder de outra cobra: cuspe, salto, casco, minas no chão ou fúria.
- **Masmorra:** o céu aberto em cima das celas e da grade foi fechado. A caixa de armas e a luz dela não aparecem mais lá embaixo. Descer e subir a escada tem animação com passos. A pichação CRIPTA foi pro chão, do lado do alçapão.
- **Guardião da cripta refeito:** os totens quebram na faca (duas facadas cada), não mais com E. Ele dá linguadas que miram onde tu vai estar pela tua velocidade, então pular reto não salva: tem que mudar de direção. Abaixo da metade da vida são duas linguadas seguidas.
- **Chefes com modelo próprio:** a Imitadora, a Mãe-Saltante e o guardião não são mais a Naja com outra cor. A Imitadora tem corpo fino de cabo, cabeça larga de rádio com grade na boca, seis olhinhos, dois alto-falantes e uma antena piscando. A Mãe-Saltante é gorda e curta, com carapaça nas costas, cabeça de sapo com olhão em cima e a cauda em mola, que encolhe quando ela carrega o salto. O guardião é feito de blocos de pedra com musgo e correntes, máscara com três olhos roxos e chifres, e um anel de runas girando enquanto algum totem está aceso.
- **Cutscenes:** a lanterna apaga durante as cenas (ela estourava a imagem em parede e chão perto da câmera). A escada da masmorra ganhou degraus e uma passagem escura, e as câmeras de subir e descer foram refeitas.
- **Painéis da tela:** a Vigília, os fragmentos e o objetivo ficam numa pilha só no canto direito; o rádio foi pro meio, embaixo.

### Castelo (todos os modos)
- **Alavanca do portão:** de graça, abre e fecha quando tu quiser, e a haste mexe. No Solo e na campanha a grade desce sozinha quando tu entra no castelo (as cobras da vila ficam lá fora) e sobe quando tu chega perto dela por dentro. No Co-op a grade segue com tempo (40 s).
- **Enigmas mais difíceis:** Grimório com 4 símbolos, 50 s e -6 s a cada erro. Caçada no Arsenal com 14 alvos que somem mais rápido. Oferenda com o círculo andando e a chuva de sangue mais seguidos. Condessa com mais vida.
- **Cálice de Sangue:** agora dá a Bênção de Sangue até o fim da onda: cada abate cura 4 de vida, +20% de dano, granadas cheias e 25 de vida na hora.

### Sons
- Minas da Imitadora (bipes e estouro), ela andando por baixo da terra, a língua do guardião (chocalho na mira, chicote, acerto) e os totens rachando e quebrando.

## [1.25.0] - 2026-12-21

### Campanha solo (teste): o update grande
- **Prólogo jogável (tutorial):** a campanha começa numa estrada à noite, um quilômetro antes da vila, com o carro batido e sem arma. Uma lista na tela ensina na ordem: andar, correr, pular um tronco, faca numa cobra presa, chute, dash, slide por baixo de um poste caído, bunny hop (três pulos seguidos), pegar a pistola no porta-malas de uma viatura (cutscene e a arma subindo na mão), mirar e acertar três cobras presas. Cada passo arrebenta a fita de isolamento da frente. A placa da vila fecha com uma cutscene que sobe até a praça e entra o capítulo I com 500 pontos e a pistola cheia. Roda só na primeira partida de campanha ou de Solo neste navegador (no Solo, no fim dele a partida segue como o Solo de sempre; no Co-op nunca). Dá pra pular no menu de pausa (**Pular tutorial**).
- **Cutscenes e capítulos:** abertura, a Naja subindo, os dois sinais, cada encontro, a masmorra, o guardião e o epílogo. A partida congela, aparecem as faixas pretas e a fala embaixo. E, Enter, Espaço ou clique pulam. Cinco telas de capítulo (I a IV e epílogo).
- **As Masmorras Esquecidas:** a cripta virou uma masmorra com escada, corredor de oito celas, Ossuário, Capela Esquecida e a Sala dos Totens. Duas alavancas: a primeira abre as celas, a segunda levanta a grade da Sala dos Totens, onde dorme o guardião. Tochas com luz que tremula.
- **As Encapuzadas:** cobras cegas de capuz e venda costurada que andam pelas celas e salas e caçam pelo barulho: tiro, corrida e alavanca chamam; agachado tu passa quase sem ser ouvido.
- **Mais coisa na vila:** seis gravações pra achar (duas na masmorra), pichações, peles trocadas de cobra gigante, memorial de velas na fonte, barricada e viatura largada com o giroflex ligado.
- **Marcador do objetivo:** uma seta no alto da tela com a distância até o próximo ponto.

### Sons (todos os modos)
- **Lança-chamas:** chiado contínuo enquanto o gatilho está apertado, ignição no começo, estalos do fogo e um "fwump" quando solta. Cobras queimando por perto chiam.
- **Chefes:** cada golpe tem som próprio, com lado (estéreo) e volume pela distância. Naja Rainha: aviso do bote (chiado e chocalho), bote com mordida, rosnado antes da pancada, estrondo da onda de choque, gorgolejo e cuspe, terra quando ela se enterra e explosão quando ela sai. Conde: grito antes do bote e da investida, asas na investida, morcegos, névoa e chuva de sangue. Chefes da campanha (Imitadora, Mãe-Saltante, guardião) também. Rugido novo na chegada e na fúria e um som de morte com o corpo caindo. Os bipes antigos desses golpes saíram.

## [1.24.0] - 2026-12-21

### Campanha solo (teste)
- Novo botão **Campanha solo (teste)** no menu. O Solo e o Co-op continuam iguais (a Naja deles segue a cada 10 ondas e o ritual do castelo segue pedindo 50 almas).
- **Caixa ou castelo (ondas 3 a 5):** no fim da onda 2 o respiro fica maior (18 s) e o rádio velho da praça dá uma pista da ameaça das próximas ondas antes de tu gastar: Cuspidoras (rua aberta perigosa) ou Saltantes (passagem estreita perigosa). A bandeira vinho rasgada do lado do rádio treme e mostra um símbolo (gota ou setas pra cima), com som e legenda junto. A pista fala da ameaça e do terreno, não de onde as cobras nascem.
- **Economia da campanha (experimento):** nas ondas 1 a 4 os abates rendem 10% menos, então no fim da onda 2 não dá pra pagar a caixa (950) e o portão da Capela (1250) juntos. O ritual do castelo pede 30 almas. O Pack-a-Punch e as alas do castelo ficam selados até a Naja cair.
- **Naja Rainha na onda 5** (só na campanha), com 70% da vida e 60% do prêmio. Ela dá o primeiro fragmento.
- **Dois sinais de rádio:** depois da Naja as ondas esperam. Tu escolhe qual antena seguir primeiro:
  - **A Imitadora (rua oeste):** três rádios tocam a mesma voz; ela está escondida no que treme, pisca vermelho e chia por baixo da voz. Chega perto do certo e ela sai; o errado atrai cobras. Ela volta pros rádios a cada terço da vida.
  - **Mãe-Saltante (rua leste):** couraçada (tiro quase não entra). Ela marca o chão e salta; se tu sair da marca, ela fica presa no chão e toma dano cheio.
  - Depois do primeiro encontro: respiro, uma onda e o outro sinal.
- **Três fragmentos** (Coroa, Voz, Ninho) abrem o alçapão da cripta, perto da fonte. Sem drop aleatório e sem fragmento repetido.
- **Cripta e guardião:** sala separada ao sul. Três totens deixam o guardião blindado; derruba os três com E e ataca antes que eles reacendam. As ondas esperam enquanto tu estiver lá.
- **Estabilizador na bancada:** uma peça, um encaixe. Na arma escolhida: cerca de 28% menos recuo e mira cerca de 24% mais lenta (valores provisórios). Só vale com aquela arma na mão; dá pra mover pra outra na bancada. Não passa pra próxima partida.
- **Lore jogando:** o rádio repete o mesmo pedido de socorro, com as mesmas pausas, até ficar claro que são as cobras imitando a voz.
- Depois da cripta a partida segue em sobrevivência.

## [1.23.0] - 2026-12-06

### Co-op: visual do boneco na sala
- Nova parte **TEU VISUAL** na sala do co-op, com o teu boneco girando (dá pra arrastar pra girar).
- **Chapéus:** boné, touca com pompom, **chapéu de mago** (aba larga, faixa dourada, estrelinhas e ponta entortada) e **chapéu de mago vermelho**, ou sem chapéu.
- **Camisas:** jaqueta (a de sempre, com mochila), camiseta lisa, **camisa colorada** no estilo do Inter (vermelha, gola e punhos brancos, friso branco dos lados, 10 nas costas; sem escudo nem marca oficial) e **camiseta de banda de metal** inventada (letreiro pontudo, caveira com chifres e chamas na frente, lista da turnê nas costas, munhequeira com tachas).
- **Cores:** do chapéu, da camisa, da calça e da pele. "Cor do boneco" usa a cor escolhida na sala.
- Todo mundo vê o visual de todo mundo: vai junto quando entra na sala, o host repassa na lista da sala e quem entra no meio da partida também recebe. O que chega pela rede é validado (só valores das listas).
- A escolha fica salva no navegador e volta na próxima sala. O nome em cima da cabeça sobe quando o amigo está de chapéu de mago.

## [1.22.4] - 2026-12-06

### Cabeça é morte certa: sniper e adaga do Drácula
- **Sniper** (normal e com Pack-a-Punch): acertou a cabeça, a cobra morre na hora, não importa a vida nem a onda. No corpo continua o dano de sempre. Vale também pra cada cobra atravessada pela perfuração.
- **Adaga do Drácula**: golpe com a mira na cabeça (ou no pescoço) mata na hora e aparece **DEGOLA!**. Golpe no corpo segue com o dano normal.
- **Chefes ficam de fora**: na Naja Rainha, no Conde e na Condessa a cabeça continua só multiplicando o dano (×3 da sniper), senão a luta acabava num tiro.
- Funciona no co-op: o tiro/golpe do amigo vai pro host como morte instantânea.

## [1.22.3] - 2026-12-05

### Lança-chamas não queima a cobra vermelha
- A cobra vermelha é cobra de fogo: o **Bafo do Dragão não dá dano nela** e não deixa ela pegando fogo. Em vez disso, a chama coloca ela **em fúria na hora** (mais rápida, mordida mais forte, rastro de brasas mais denso), mesmo com a vida cheia.
- O fogo que espalha dos cadáveres queimados também não acende a cobra vermelha.
- Funciona no co-op: quando um amigo usa o lança-chamas, o host recebe o aviso e deixa a cobra em fúria pra todo mundo.

## [1.22.2] - 2026-12-05

### Co-op: servidor de retransmissão próprio (Metered)
- O servidor público sem conta (Open Relay) parou de passar a conexão, e o amigo do Lobo não conseguia entrar nem pela retransmissão. Agora o jogo busca os servidores TURN da conta grátis da Metered do projeto (20 GB/mês) e usa eles quando a conexão direta não abre. Se a Metered não responder, volta pro Open Relay como antes.

## [1.22.1] - 2026-12-05

### Co-op: entrar na sala por redes que bloqueiam conexão direta
- **Amigo não conseguia entrar** ("O host não respondeu") quando a rede dele ou do host bloqueia conexão direta (4G, rede de empresa, alguns roteadores). Agora, se a conexão não abre em 9 s, o jogo tenta de novo sozinho **só pelo servidor de retransmissão** (TURN), por até 20 s, e mostra "tentando pelo servidor…".
- **Mensagens de erro mais claras:** diz se achou a sala mas o host não respondeu (versões diferentes, host precisa recarregar) ou se a conexão não passou nem pelo servidor (trocar de rede).
- Se der erro no host ao receber um jogador, o amigo recebe o aviso na hora em vez de esperar o tempo acabar.

## [1.22.0] - 2026-12-05

### Co-op: sala com dificuldade, cor e PvP; mais difícil em grupo; pulo e tiro no boneco
- **Sala do co-op:** cada jogador escolhe a **cor do boneco** (8 cores, sem repetir a de outro). O host escolhe a **dificuldade** (Barbada, Normal, Difícil, Extremo, Impossível) e liga ou desliga o **PvP**. A escolha aparece pra todo mundo na sala e num selo no canto da tela durante a partida, e fica guardada pra próxima sala.
  - Barbada: cobras com 60% da vida, 30% menos cobras, mais lentas, mordida dói 40% menos.
  - Difícil: +35% de vida, +25% de cobras, mordida +25%. Extremo: +80% de vida, +50% de cobras, mais rápidas, dano ×1,5. Impossível: vida ×2,5, quase o dobro de cobras, bem mais rápidas, dano ×2.
- **Bem mais difícil em grupo** (por cima da dificuldade): com 2 jogadores ×1,9 de cobras por onda e ×1,45 de vida; com 3, ×2,8 e ×1,65; com 4, ×3,7 e ×1,85. Mais cobras vivas ao mesmo tempo (+40% por jogador) e um pouco mais rápidas. Cada Naja Rainha ganha +20% de vida por jogador a mais.
- **PvP (quando ligado):** tiros, projéteis (raygun, besta, Ceifadora), Bafo de Dragão, granadas e faca acertam os outros jogadores; tiro na cabeça dói mais e o colete reduz. Quem derruba um amigo ganha +100. Caído não leva dano.
- **Cair no chão:** perde a arma que estava na mão e fica só com a pistola inicial (não dá pra trocar de arma nem pegar a da caixa até levantar). As outras armas continuam guardadas.
- **Derrubado ou morto perde todas as bebidas** (perks), como no CoD: vida máxima volta pra 100, cargas de spray e granadas extras somem.
- **Tiros dos amigos com som:** cada tiro de outro jogador toca o som da arma dele, mais baixo de longe, abafado atrás de parede, do lado certo (esquerda/direita) e mais fechado quando está atrás de ti.
- **Boneco em 3ª pessoa:** animação de **pulo** (encolhe os joelhos subindo, estica caindo e amortece no chão) e de **tiro** (a arma sobe com o coice, os braços e o tronco recuam, clarão maior e cápsulas pulando pro lado).
- **Correção:** quem não era o host não via os órgãos e pedaços das glory kills (só o sangue). Agora todo mundo vê os mesmos órgãos, pedaços de cabeça e metades que ficam no chão.
- Singleplayer: as 6 simulações do `tools/compare-versions.js` iguais à 1.21.1.
## [1.21.1] - 2026-12-05

### Balanceamento: cobra roxa, Creeper e glory kills
- **Couraçada (cobra roxa) com +30% de vida** em todas as ondas (multiplicador `purpleHpMul` em `snakeHealth`). Exemplos: onda 1 de 9 para 11,7; onda 10 de 18,4 para 23,9; onda 20 de 44 para 57.
- **Creeper explode mais rápido:** o pavio caiu de 1,55 s para 1,25 s (`creeperFuse`), sobra menos tempo pra fugir depois que ela começa a piscar.
- **Cobra radioativa mais forte, e o laço vira escalada:**
  - Sozinha: vida base de 8 para 10.
  - Laço de 2: vida ×1,6, mordida ×1,35 e cuspe a 15 m/s (a Cuspidora azul cospe a 9 m/s), dano do cuspe 10 → 14, a cada ~3,6 s, alcance 8 → 10 m.
  - Laço de 3 (mini-chefe): vida ×2,6, mordida ×1,75, cuspe a 23 m/s, dano 12 → 20, a cada ~2,6 s, alcance 18 m. Parry continua funcionando, só que a janela fica mais apertada.
  - A vida muda mantendo a porcentagem: se o laço se desfaz, ela volta ao normal com a mesma porcentagem de vida.
- **Glory kills um pouco menos raras:** chance de atordoar sobe de 12% para 16% das cobras abaixo de 22% de vida, e a espera depois de cada atordoamento cai de 35 s para 28 s. Continua uma atordoada por vez.

## [1.21.0] - 2026-12-05

### Mapa: novas rotas pra jogar em grupo
- **Beco dos Fundos** (portão de 1000 pontos): um corredor atrás das lojas da praça liga a Escola ao Posto. Com os portões da Escola, do Posto e do Beco abertos fica um anel completo em volta da praça, bom pra treinar cobra e pra um amigo vir pelo outro lado. Também dá pra chegar no Posto entrando pela Escola. O beco tem caçambas, caixotes, dois postes e um bueiro de cada lado do portão.
- **Co-op: cobra não nasce do lado de ninguém.** Antes o bueiro só respeitava a distância (13 m) do jogador sorteado pra aquele nascimento, e uma cobra podia sair a 3 m de outro amigo, até de quem estava caído esperando reviver. Agora vale pra todos os jogadores vivos ou caídos, e o mesmo vale pras cobras perdidas que voltam por um bueiro. No solo nada muda.


## [1.20.1] - 2026-12-05

### Co-op: correções da revisão do multiplayer
- **Tela do amigo congelava** quando ele achava que tinha matado uma cobra e o host discordava (por exemplo, Creeper blindada de longe): a cobra voltava sem os dados completos, o desenho dava erro e o jogo dele parava de vez. Agora o amigo pede o estado inteiro dessa cobra pro host e o jogo segue.
- **Creeper blindada em co-op:** o host calculava a blindagem pela posição dele, não pela de quem atirou. Agora usa a posição do atirador (o amigo vê o mesmo dano que o host aplica).
- **Pontos de outra partida:** quem saía e voltava depois do host recomeçar ganhava de volta os pontos da partida anterior. Partida nova limpa as vagas guardadas.
- **F4 no cliente** (modo dev/demo) apagava as cobras e mudava a onda só na tela dele; agora só o host pula de onda.
- **Rede de segurança no laço do jogo:** um erro num quadro não para mais o jogo inteiro (vale pro solo também; nada muda quando não há erro).

## [1.20.0] - 2026-12-05

### Co-op: armas maiores, vento, bebidas no boneco e mais difícil a cada jogador
- **Armas maiores** na mão dos bonecos (uns 45% maiores que na 1.19.0); a mão esquerda vai mais longe nas armas compridas.
- **Vento no boneco:** amigo correndo muito rápido, dando dash ou slide ganha riscos de ar passando por ele (some atrás de paredes e respeita "reduzir movimento"). No slide o boneco abaixa e inclina pra trás.
- **Bebendo as melhorias:** o boneco leva a garrafa (com a cor, o rótulo e a tampa da bebida) até a boca, inclina a cabeça no gole e baixa, com a arma abaixada na outra mão.
- **Mais difícil a cada jogador** (além do que já tinha: +50% de cobras por onda, +25% vivas ao mesmo tempo, +10% de vida nelas):
  - **Uma Naja Rainha por jogador** na onda de chefe, cada uma nascendo perto de um jogador (cada Naja com +15% de vida por jogador a mais, no lugar dos +60% de uma só).
  - **Menos power-ups:** a chance por abate cai (63% da normal com 3 jogadores) e o teto por onda baixa de 4 pra 3 com 2 jogadores e 2 com 3 ou 4.
- Singleplayer: as 6 simulações do `tools/compare-versions.js` iguais à 1.19.0.

## [1.19.0] - 2026-12-05

### Co-op: bonecos novos, armas de verdade, faca e chute visíveis
- **Boneco dos amigos mais alto** (uns 2 m, com os olhos na altura da câmera) e mais caprichado: joelheiras, botas com sola, jaqueta com zíper e bolso, cinto com bolsas, ombreiras, mochila com alças, pescoço, rosto com olhos e boné com aba. A cabeça acompanha a mira.
- **Cada arma com o próprio modelo:** o boneco segura o mesmo modelo da primeira pessoa (pistola, revólver, submetralhadora, boomstick, carabina, sniper, Raygun, pump, metralhadora leve, besta, Bafo de Dragão e Ceifadora), na versão roxa quando tem Pack-a-Punch. Mão direita na empunhadura e mão esquerda na frente, mais longe nas armas compridas.
- **Faca e chute aparecem pros outros:** na facada o braço sobe com a lâmina e desce; no chute a perna sobe e o corpo inclina pra trás.
- **Chute empurra o amigo:** se um amigo está no cone do chute (até 2,6 m), ele é empurrado uns 2 m e dá um pulinho, sem perder vida. Aparece "Fulano te chutou".
- Singleplayer: as 6 simulações do `tools/compare-versions.js` iguais à 1.18.0.

## [1.18.0] - 2026-12-05

### Co-op etapa 4: reconexão, entrar no meio, glory kill em grupo, Castelo em co-op e retransmissão
- **Caiu a internet? Volta sozinho:** se a conexão com o host cai no meio da partida, aparece "RECONECTANDO…" e o jogo tenta voltar pra mesma sala por 30 s, sem perder armas, perks nem pontos. O host guarda a vaga de quem caiu por 2 minutos.
- **Recarregou a página:** abrindo o Co-op de novo, o código da última partida já vem preenchido ("Voltar pra partida"). Volta na mesma vaga com os pontos, abates e placar de antes.
- **Amigo novo entra no meio:** dá pra entrar com o código numa partida que já começou. Cai do lado de um amigo vivo, na onda atual, com as portas e a caixa no lugar certo.
- **Glory kill de qualquer jogador:** os amigos também podem executar cobras atordoadas. Quem está perto vê a cobra parar, o amigo dar a investida, o cadáver com o estilo da execução, o sangue e o som. A Creeper arremessada explode onde cai pra todo mundo.
- **Castelo da Vigília em co-op:** o host roda o castelo e todos veem o mesmo estado: almas do ritual, grade do portão (qualquer um puxa a alavanca e paga), cálice, morcegos de pedra, as quatro provas e o Conde.
  - Qualquer jogador abre uma prova. Quem abriu é o "dono" (é a sala dele que conta, é a vida dele que o círculo da Oferenda bebe), mas a relíquia vale pro grupo todo.
  - Tiros em placas do grimório, alvos da Caçada, morcegos e caixões do Conde contam pra quem atirou, com os pontos.
  - Os morcegos vão atrás do jogador mais perto e a chuva de sangue machuca quem estiver embaixo.
  - O Conde acorda com qualquer um entrando na Sala do Trono. Quando ele cai, todo mundo ganha a bênção (vida cheia, granadas, arma com Pack-a-Punch e a adaga liberada), e os 6000 pontos vão pra quem deu o golpe final.
- **Retransmissão pra quem não conecta direto** (4G, rede de empresa): se a conexão direta falha, o tráfego passa pelo servidor público aberto do Open Relay (Metered), sem conta. A conexão direta continua sendo tentada primeiro. Pra testar se o servidor está funcionando, abre o jogo com `?relay=1` nos dois aparelhos (força tudo pelo servidor).
- Singleplayer: as 6 simulações do `tools/compare-versions.js` iguais à 1.17.0 (a única diferença de DOM é o aviso escondido de reconexão).

## [1.17.0] - 2026-12-05

### Co-op etapa 3: derrubado, levantar e escala por jogadores
- **Derrubado em vez de morrer:** com algum amigo de pé, quem zera a vida cai no chão. Dá pra rastejar devagar e continuar atirando, mas não corre, não pula, não usa faca, chute, granada nem compra. As cobras ignoram quem está caído. Tem 30 s até sangrar até morrer.
- **Levantar o amigo:** chega perto e segura E (no celular, segura o botão "Levantando…" que aparece) por 3 s. Quem levanta ganha +100 pontos, e o caído volta com metade da vida. Enquanto alguém está levantando, o relógio do caído para.
- **Quem sangra até morrer** fica assistindo e volta na próxima onda, como antes. Na virada da onda, quem estiver caído também levanta.
- **Fim de jogo** quando todo mundo está caído ou morto.
- **Boneco caído** deitado no chão, com "✚ Nome · 27s" piscando em vermelho em cima (aparece atrás das paredes), e a linha do HUD do grupo mostra o tempo que falta.
- **Dificuldade pelo número de jogadores** (o host aplica): cada jogador a mais põe +50% de cobras na onda, +25% de cobras vivas ao mesmo tempo (até +10), +10% de vida nas cobras e +60% de vida na Naja Rainha.
- **Placar do grupo** na tela de fim: abates, pontos, vezes que caiu e quantos levantou, de cada jogador.
- O Revive (bebida) continua te levantando sozinho antes de cair.
- Singleplayer: as 6 simulações do `tools/compare-versions.js` iguais à 1.16.0 (as diferenças de DOM são só os elementos novos escondidos do co-op).

## [1.16.0] - 2026-12-05

### Co-op etapa 2: mundo compartilhado
- **Caixa surpresa única pra todos:** quando alguém gira, todo mundo vê a caixa abrir, as armas trocando e a arma sorteada, com o aviso "Fulano girou a caixa". Só quem pagou pode pegar ("Essa arma é de Fulano"). Se dois giram ao mesmo tempo, o host aceita o primeiro e devolve os pontos do outro. A cobra dourada leva a caixa pro mesmo lugar novo na tela de todos e devolve os pontos só pra quem girou.
- **Armas dos amigos visíveis:** granadas, Raygun, Besta (com o campo elétrico), Ceifadora (serras) e Bafo de Dragão (chamas) aparecem na tela dos outros jogadores. São cópias só visuais: o dano continua vindo do acerto do dono, então nada conta em dobro.
- **Onda de choque da Naja Rainha** chega em todos os jogadores (pula pra escapar), não só no host.
- **Cobra radioativa:** o rastro tóxico agora envenena e deixa lento quem pisa, em qualquer jogador. A explosão da fusão machuca quem está perto, e o dano nas cobras fica com o host (sem contar em dobro).
- **Avisos de loja:** "Fulano melhorou a Sniper no Pack-a-Punch" e "Fulano bebeu Speedreload" aparecem pros outros. O boneco já mostrava a arma roxa quando melhorada.
- Torreta e grade elétrica compradas por qualquer jogador funcionam pra todos (já vinham da 1.15.0, agora conferidas em teste).
- Singleplayer idêntico à 1.15.0 (`tools/compare-versions.js`: TUDO IGUAL).
- Ainda falta (próximas etapas): derrubado e reviver, dificuldade pelo número de jogadores, placar final por jogador, cuspe do laço radioativo nos clientes, glory kill no cliente, Castelo da Vigília em co-op.

## [1.15.0] - 2026-12-05

### Co-op até 4 jogadores (etapa 1)
- **Menu Co-op:** botão novo no menu inicial. "Criar sala" gera um código de 5 letras; os amigos digitam o código em "Entrar". A sala de espera mostra quem entrou (cor por jogador) e o host aperta "Começar partida" (precisa de pelo menos 2).
- **Conexão direta entre navegadores** com PeerJS (WebRTC), usando o sinalizador público grátis do PeerJS só pra achar a sala. Não tem servidor pago e continua tudo no GitHub Pages. O PeerJS fica em `dist/vendor/` e só carrega quando alguém abre o Co-op. O singleplayer não muda nada (simulação conferida com `tools/compare-versions.js`).
- **Host autoritativo:** o navegador de quem criou a sala simula as cobras, as ondas, os power-ups e o chefe. Cada cobra persegue o jogador vivo mais perto, e mordida, salto, cuspe e explosão da Creeper acertam quem ela está atacando. As cobras nascem perto de um jogador sorteado.
- **Tiros de todo mundo valem:** o acerto do amigo tira vida da cobra no host e os pontos vão pra quem acertou. Fogo, lentidão, marca da sniper e chute também passam pro host.
- **Cada um com o seu:** vida, armas, munição, perks, granadas e pontos são de cada jogador.
- **Compartilhado:** onda, portas e pátios abertos (quem compra abre pra todos), power-ups (quem pega ativa pra todo mundo: Insta-kill, Pontos em dobro, Congelamento, Dedetização e Munição máxima), cuspes, brasas da cobra vermelha e explosões.
- **Boneco em 3ª pessoa** dos amigos: corpo com a cor do jogador, pernas andando, agachado, braços e arma seguindo a mira, clarão do tiro, luz da lanterna no chão, e nome com barra de vida em cima da cabeça.
- **HUD do grupo:** lista no canto com nome, cor e vida de cada um.
- **Regra provisória de queda:** quem morre fica assistindo um amigo (clique troca de amigo) e volta na próxima onda com vida cheia. Fim de jogo só quando todo mundo cai. No fim, só o host recomeça a partida pra todos.
- **A partida em grupo não para:** pausar só tira o jogador local da ação, e a aba do host em segundo plano continua rodando o mundo.
- **Saídas:** quem fecha a aba ou fica 10 s sem responder sai da sala; se o host sair, todo mundo volta pro menu com o aviso.
- Ainda não sincronizado (próximas etapas): caixa surpresa, Pack-a-Punch visto pelos outros, granadas/projéteis vistos pelos outros, torreta e grade dos pátios comprados por clientes, glory kill no cliente, cobra radioativa (rastro e fusão), Castelo da Vigília.
- Teste local: `?peerhost=127.0.0.1:9000` na URL usa um sinalizador PeerJS local em vez do público.

## [1.14.3] - 2026-12-05

### Balanceamento: Ceifadora bem mais fraca
- **Por quê:** as serras teleguiadas atravessavam todas as cobras, curvavam atrás de qualquer uma por perto e voltavam pra cortar de novo, então a Ceifadora limpava grupos inteiros sozinha, principalmente melhorada no Pack-a-Punch.
- **Dano (`weapons/guns.js`):**
  - Dano por corte: **8 → 7**.
  - Bônus do Pack-a-Punch por serra: **2,2x → 2,0x**.
  - A mesma serra só corta a mesma cobra de novo depois de **0,5 s** (antes 0,4 s).
- **Perseguição (autoaim) mais fraca (`fx/gore.js` `sawSeek`):**
  - Só persegue cobras que estão **bem à frente da serra** (até ~66° pra cada lado, antes ~81°), então não faz mais curva fechada atrás de cobra do lado.
  - Alcance da perseguição: **17 → 13 m** (melhorada: 22 → 16 m).
  - Curva mais lenta: **8 → 5,5** (melhorada: 11 → 7). Agora precisa mirar de verdade.
- **Quica menos:** ricochetes nas paredes **2 → 1** (melhorada: **5 → 3**).
- **Pack-a-Punch não duplica mais as serras (`weapons/fire.js`):** melhorada solta **1 serra por tiro** (antes 2). Continua com serra maior, mais dano, tiro mais rápido e 3 ricochetes. Com Double Bullets são 2 serras.
- **Resultado medido** (10 cobras agrupadas na frente, 4,5 s atirando): dano em grupo **cai ~40–50% na versão normal** e **~80% na melhorada** em relação à 1.14.2. Melhorada continua batendo bem mais que a normal.
- Os números da Ceifadora agora ficam todos no objeto dela em `guns.js` (`rehit`, `packedMul`, `seek`, `turn`, `seekCone`, `bounces`...), pra ajustar fácil depois.

## [1.14.2] - 2026-12-05

### Correção: torreta não funciona contra a Naja Rainha
- **O que acontecia:** a torreta da Oficina/Subestação mirava e dava dano na Naja Rainha, o que deixava a luta contra o chefe fácil demais.
- **Correção (`world/districts.js`):** a torreta agora ignora a Naja Rainha. Ela não vira alvo e não toma dano da torreta. Durante a luta, a torreta continua atirando nas outras cobras que estiverem à vista.
- A descrição da torreta na compra avisa que ela não afeta a Naja Rainha.

## [1.14.1] - 2026-12-04

### Correção: câmera dando flick do nada
- **O que acontecia:** de vez em quando, jogando com mouse, a câmera dava um giro gigante sozinha num único quadro, sem tu ter mexido o mouse daquele jeito.
- **Por quê:** é um bug conhecido do Chrome/Edge no Windows com o mouse travado na tela (Pointer Lock). Às vezes o navegador manda um movimento falso enorme num único evento, principalmente com mouse de 1000 Hz ou mais, com a aceleração do Windows ligada, depois de um alt+tab ou logo depois de travar o mouse. O jogo também aceitava movimento do mouse sem ele estar travado, e aí o cursor entrando na tela virava um salto.
- **Correção (`input/controls.js`):**
  - O jogo agora pede o **movimento cru do mouse** (`unadjustedMovement`), sem a aceleração do Windows no meio, que é onde o bug mais aparece. Se o navegador não suportar (Firefox, Safari, Linux), cai no modo normal sozinho.
  - **Filtro de salto falso:** um movimento enorme que aparece do nada fica segurado por um evento. Se o próximo continuar no mesmo sentido, era um flick de verdade e entra inteiro (atraso de poucos milissegundos, só nesses casos). Se não vier nada parecido, é descartado. Flicks rápidos de verdade continuam funcionando normalmente.
  - Ignora os 2 primeiros eventos logo depois de travar o mouse, voltar pra janela ou trocar de aba, e só gira a câmera com o mouse travado.
- **Obs.:** quem jogava com a aceleração do Windows ligada ("Aumentar precisão do ponteiro") pode sentir a mira um pouco diferente, porque agora o movimento é 1:1 com o mouse.

## [1.14.0] - 2026-12-04

### Glory kill mais raro e com som de verdade
- **Bem mais raro:** agora só 12% das cobras ficam atordoadas, e só quando o acerto deixa ela com 22% de vida ou menos (antes eram 55% abaixo de 30%). Também só fica uma cobra atordoada por vez, e depois de cada atordoamento há 35 s de espera até o próximo poder acontecer.
- **Sons reais e nojentos:** cada glory kill agora toca gravações de verdade do Freesound, escolhidas a dedo: osso sendo esmagado, carne rasgando e pele esticando, jorro de sangue, lâmina entrando na carne, soco e chute pesados na carne, e uma explosão de tripas quando a Creeper arremessada estoura. Cada tipo de som sorteia entre várias gravações, com leve variação de tom, pra não repetir. O grunhido de esforço e o "squelch" continuam sintetizados.
- O golpe da adaga agora tem um zunido no balanço e o som da lâmina rasgando no corte.
- Créditos das gravações em `dist/sounds/credits.txt` (CC0 e CC BY).

## [1.13.1] - 2026-12-04

### Correção: chão e paredes piscando (z-fighting)
- **O que acontecia:** em vários lugares do mapa o chão ou a parede ficava trocando de cor enquanto tu andava ou mexia a câmera. O pior era o caminho do meio da vila (piscava entre o marrom do caminho e o verde da grama), as ruas em volta do quarteirão, o chão da escola e do cemitério, os muros de tijolo encostados nos portões e as muralhas do castelo.
- **Por quê:** o motor arredonda os cantos de cada face para meio pixel na tela e usava esse valor arredondado também para calcular a profundidade. Duas superfícies quase coladas (caminho 4 mm acima da grama, muro encostado em outro muro) ganhavam erros diferentes e trocavam de ordem a cada quadro.
- **Correção no motor (`engine/raster.js`):** a profundidade agora sai do plano exato do triângulo (o contorno continua igual, então o visual não muda). Faces exatamente no mesmo plano têm um desempate fixo: vence a desenhada por último, como um polygonOffset. Vale para o mapa, o castelo e tudo que é desenhado por cima (sangue, marcas no chão etc.).
- **Resultado:** num teste automático que varre o mapa e o castelo inteiros (8.576 vistas com a câmera tremendo milímetros), os pixels piscando entre faces sobrepostas caíram de cerca de 1,2 milhão para 20. Desempenho igual.
- **Ferramenta nova:** `tools/z-fighting-detect.js` + `tools/z-fighting-resumo.js` para achar faces que piscam no futuro.

## [1.13.0] - 2026-12-04

### Glory kills
- **Atordoamento:** quando um acerto (de qualquer arma) deixa a cobra com 30% de vida ou menos, ela tem 55% de chance de ficar atordoada por 5 s (só um sorteio por cobra). Atordoada, ela para de andar e de morder, balança a cabeça meio caída, pisca laranja e branco e ganha um losango girando em cima da cabeça. Não vale pra Naja, o Conde, a Condessa, cobras em névoa nem Creeper com o pavio aceso.
- **Execução:** com uma cobra atordoada a até ~7 m e à vista, a faca (V, M4 ou o botão de toque) vira execução. Aparece **V EXECUTAR** na tela e, no celular, o botão Faca fica laranja pulsando e muda pra **Executar**. Tu dá uma investida rápida até a cobra (passa pelas outras) e fica invulnerável durante toda a animação.
- **Animações em primeira pessoa, com muito sangue:**
  - **Arrancar a cabeça:** agarra a cabeça, passa a lâmina no pescoço, arranca e joga longe. O corpo fica de pé jorrando sangue no ritmo do coração e desaba, a cabeça pinga na tua mão e a tela e o chão em volta ficam cheios de sangue.
  - **Pisão:** um chute derruba a cobra no chão, tu dá um passo e esmaga o crânio com a bota (a perna vem de baixo). Osso, olho e miolo pra todo lado e um mar de sangue.
  - **Partir a cabeça:** as duas mãos pegam a cabeça pelos lados e ficam quase um segundo forçando (mãos e tela tremendo, a cabeça rachando e pingando, o personagem gemendo de esforço), até arrancar com força e partir ela ao meio, uma metade pra cada lado, mostrando osso e miolo, com gêiser de sangue. Mais comum na Couraçada, na Vermelha e nas vampiras.
  - **Adaga do Drácula:** com a adaga, a execução mais comum é um golpe só que explode a cobra no meio: a metade da frente voa pro lado e os dois tocos ficam jorrando.
  - **Crânio:** a lâmina é cravada no topo do crânio, torcida, e a cabeça se abre ao meio.
  - **Lâmina:** as execuções com lâmina usam a faca normal ou a Adaga do Drácula, conforme o que tu tiver.
  - **Creeper:** um soco na cara, depois agarra, ergue e arremessa. Ela explode onde cair em muito sangue, mata as cobras em volta sem te ferir e o corpo fica no chão com as tripas e os órgãos pra fora.
- **Muito sangue:** o chão fica todo vermelho em volta da cobra (poças vivas que duram 40 s), órgãos e tripas espalhados que ficam no chão uns 25 s, e manchas grossas na tela que escorrem; metade delas fica de resquício por uns 30 s.
- **Sons próprios:** osso quebrando, carne molhada, carne rasgando, jato de sangue, soco, lâmina e o esforço do personagem, cada execução com a sua combinação.
- A Creeper arremessada vai bem mais longe.
- **Recompensa:** +20 de vida, meio pente de munição na reserva da arma na mão e +100 pontos. No fim, as cobras a até 4,6 m são empurradas e ficam lentas por um instante.
- Arquivo novo `js/combat/glory.js` (e `css/glory.css`). O chute em primeira pessoa passou a usar `drawLegAt`, que o pisão também usa.

## [1.12.0] - 2026-12-04

### Cobra radioativa (fim de jogo)
- **Inimiga nova:** depois da Naja Rainha (a partir da onda 11) algumas cobras comuns nascem **radioativas**: verde neon pulsando, olhos acesos, cristais brilhando nas costas e partículas flutuando em volta. Escorre radiação dos olhos (pupila em fenda, lágrimas verdes pela bochecha) e da boca (baba que estica e pinga); as gotas caem e espirram no chão. Ela ilumina a rua por onde passa e um contador Geiger estala cada vez mais rápido quanto mais perto ela está.
- **Aviso só uma vez:** a mensagem "Uma cobra radioativa saiu do esgoto!" aparece só na primeira radioativa que o jogador vê, e nunca mais (fica salvo no navegador).
- **Saída do bueiro própria:** demora mais pra sair (1,7 s): o bueiro chia e jorra um gêiser de lodo verde, gotas voam em volta e ela sobe girando e piscando, deixando uma poça no bueiro.
- **Rastro tóxico:** por onde ela passa fica uma poça de lodo verde borbulhando por 6,5 s. Pisar te deixa **lento** (55% da velocidade, sem correr) enquanto estiver em cima e **envenena** por 2,2 s (6 de vida por segundo, a tela fica com bordas verdes). Pular por cima não pega. Como ela persegue o jogador, o rastro vai fechando os caminhos atrás de ti.
- **Laço entre radioativas:** duas ou mais radioativas a até 8 m uma da outra (com visão entre elas) criam um laço: um raio verde liga as cabeças e aparece uma aura girando no chão. **Com 2** elas cospem radiação **de perto** (até 8 m, a cada ~4,5 s). **Com 3** (o máximo) cospem **de longe** (até 18 m, a cada ~4 s, área maior). O cuspe tira 10–12, deixa lento por 1,2 s, envenena por 2 s e deixa uma poça. **Dá pra dar parry** com a faca igual ao da Cuspidora: o cuspe volta e explode na radioativa. O aviso do laço também só aparece uma vez.
- **Fusão ao morrer:** quando morre, o cadáver pisca branco e verde cada vez mais rápido por 3 s, com bipes acelerando e um círculo de perigo no chão (raio 4,4) que vai fechando. Depois explode em radiação: carne, escamas brilhantes e sangue verde pra todo lado, clarão verde na tela, tranco na câmera e uma poça grande de radiação que fica 9 s no lugar (envenena mais forte, 9 por segundo).
- **Dá pra usar como arma:** a explosão mata quase toda cobra perto do centro e tira metade da vida das que estão na borda (as que sobram são empurradas). Uma radioativa morta perto de outra começa outra fusão, em cadeia. Se pegar o jogador: 40 de dano no centro, 15 na borda. A Naja não leva dano.
- **Balanceamento:** mais resistente que uma Jiboia (vida base 8, perto da Couraçada) e mais lenta (2,55). Até 1 viva por vez da onda 11 à 15, 2 da 16 à 24 e 3 a partir da 25; chance de 3,5% por cobra na onda 11, subindo até 7,5%. Não aparece na onda vermelha. Vale 114 pontos.
- Código novo em `dist/js/enemies/radioactive.js`, que se liga ao jogo embrulhando funções. Fora ele, só o `render/frame.js` ganhou cor e tamanho opcionais pro cuspe.

## [1.11.0] - 2026-12-04

### Headshot de sniper fura a cabeça
- Matar uma cobra com tiro de sniper **na cabeça** agora abre um túnel que entra no meio da testa e sai pela nuca, oco, com borda de carne viva: dá pra ver o outro lado pelo buraco.
- A cabeça dá um tranco pra trás com o impacto, o corpo desaba reto de frente pra quem atirou e o rabo ainda treme. O jato de sangue e pedaços saem pela nuca, e o sangue fica escorrendo pelas duas pontas do buraco.
- Tiro **no corpo** continua com a animação de antes (buraco no meio do corpo).
- Só muda a animação de morte: dano, pontos de headshot e perfuração são os mesmos.

## [1.10.0] - 2026-12-04

### Sniper com cara de .50 BMG (só o visual muda)
- **Modelo novo:** a sniper virou um rifle anti-material calibre .50, preto e bem maior: freio de boca grande de duas câmaras, cano grosso com estrias, guarda-mão com recortes, bipé dobrado embaixo, trilho em cima, luneta grande com torres e para-sol, coronha esqueletada com monopé, e carregador de 5 tiros na frente do gatilho.
- **Animações:** depois de cada tiro o ferrolho continua sendo puxado (alavanca maior). A recarga agora troca o carregador (tira o vazio, pega um novo, encaixa com um tapa) e no fim a mão do gatilho manobra o ferrolho, no lugar das balas empurradas por cima. O coice ficou bem mais pesado: a arma sobe mais e volta devagar, e a tela treme com o disparo (tranco rápido que some em meio segundo, sem mexer na mira). O freio de boca solta fogo pelos lados. O cartucho ejetado é maior.
- **Mira:** a luneta subiu junto com o trilho novo, e a altura da mira foi ajustada pra continuar centralizada.
- O nome continua "Sniper" e nada de jogo mudou: dano, perfuração, cadência, tempo de recarga, munição, preço e zoom são os mesmos. A versão no mundo (caixa surpresa) usa o modelo novo automaticamente.

## [1.9.5] - 2026-12-04

### Sons novos nas armas
- **SMG, Boomstick, Sniper, Revólver e Metralhadora leve** ganharam tiros novos, escolhidos pelo Lobo no Freesound: mais pancada e menos "estalo de longe". A metralhadora leve agora tem som próprio (antes usava o da carabina mais grave).
- Sniper e revólver não usam mais as camadas sintetizadas de trovão e estrondo por cima: os sons novos já têm esse peso.
- **Besta:** o bipe sintetizado virou o som de um gatilho de besta de verdade.
- **Recarga de pente** (pistola, SMG, revólver) e **bombeada da Pump** trocadas por gravações novas.
- Pistola, carabina, Pump (tiro), Raygun, Bafo de Dragão e Ceifadora continuam com o som de antes.
- Volumes reequilibrados pra nenhuma arma ficar estourada ou baixa demais. Créditos e licenças (CC0 e CC BY) em `dist/sounds/credits.txt`.

## [1.9.4] - 2026-12-04

### Código organizado em arquivos menores (o jogo não muda nada)
- O `dist/game.js` (4.200 linhas, 237 KB) virou 36 módulos em `dist/js/`, separados por assunto: motor 3D, mapa, regras, cobras, chefe, armas, loja, jogador, desenho e controles. Ver `docs/ARQUITETURA.md` pra saber onde fica cada coisa.
- Os arquivos que já existiam foram pra pastas: `js/ui/hud.js`, `js/ui/interface.js` (era `ui.js`), `js/dlc/castle.js`, `js/dlc/vigil.js`, `js/fx/gore.js`, `js/player/moves.js`.
- O `style.css` virou 11 arquivos em `dist/css/`, um por parte da tela, na mesma ordem.
- O `index.html`, que era uma linha só de 15 KB, agora é indentado e lista os scripts na ordem de carregamento.
- Continua sem build: é só servir a pasta `dist/` (GitHub Pages ou `python3 -m http.server`).
- Conferido com uma comparação lado a lado da versão antiga e da nova, com o mesmo aleatório e os mesmos comandos: ondas, armas (com e sem Pack-a-Punch), Naja Rainha, ondas altas (Lua de Sangue, onda vermelha, 20+), todas as bancas e provas do castelo, menu, ajuda e celular deram estado e pixels idênticos.

## [1.9.3] - 2026-12-04

### Correções do que quebrou na 1.8.2–1.9.2
- **Parry na faca (V):** o parry agora é o próprio golpe da faca/adaga (V, M4, botão de toque). Antes, errar um golpe travava o parry por 0,6 s, então o V seguinte cortava mas não rebatia; e faca e parry podiam ficar em teclas diferentes nas configurações. O atalho separado de parry saiu (configurações antigas migram sozinhas).
- **Morte da Ceifadora:** a 1.9.0 trocou as mortes animadas da Ceifadora por um estilo novo sem animação (a cobra caía dura). Agora ela se contorce e vai parando, com o corte aberto no meio do corpo, mantendo o gore novo.
- **Aviso da relíquia da Biblioteca:** a faixa usava fonte de 8px, que deixa a fonte pixelada ilegível (o "+800" virava "+888"). Voltou pra 10px, com as duas linhas alinhadas.
- **Recuperação de stamina da relíquia:** +25% (estava +55%).
- **Atalhos nas Configurações:** a lista ficava espremida ao lado do título, com nomes e teclas cortados (no celular quase sumia). Agora é um bloco de largura total, com a tecla em destaque.
- **Ajuda:** o texto ainda dizia "Q dá parry"; agora explica que o V faz os dois.

## [1.9.2] - 2026-12-04

### Atalhos e golpes
- O parry agora acompanha o atalho da faca: V e M4 acionam os dois, e remapear qualquer um atualiza ambos. Configurações antigas migram o parry de Q para V.
- A Boomstick não aplica mais morte instantânea de curta distância a chefes.
- A Adaga do Drácula volta a compartilhar a animação personalizada de decapitação da faca.
- O aviso da relíquia da Biblioteca mostra pontos/munição e recuperação de stamina em linhas separadas.
- O menu deixa explícito que o Modo Demo mata chefes com um tiro; o dano normal dos chefes não mudou.

## [1.9.1] - 2026-12-04

### Animação da sniper
- A morte personalizada da sniper voltou a abrir um buraco na barriga da cobra e a tombá-la de lado. O novo gore continua junto desse efeito.

## [1.9.0] - 2026-12-04

### Bloody Gore
- Mortes com boomstick, Adaga do Drácula, ceifadora e sniper agora soltam mais sangue, órgãos e fragmentos, com efeitos próprios por arma.
- Abates próximos sujam levemente as bordas da tela; sequências aumentam a sujeira, que desaparece aos poucos.
- A relíquia da Biblioteca acelera em 55% a recuperação de stamina.
- A partir da rodada 20, cobras ganham vida e velocidade, as ondas crescem e os intervalos de spawn diminuem.

## [1.8.2] - 2026-12-04

### Controles e Adaga do Drácula
- Os atalhos de teclado agora podem ser remapeados nas Configurações, com aviso de conflito e opção de restaurar o padrão.
- A faca e a Adaga do Drácula usam V por padrão. O botão lateral M4 do mouse também aciona o golpe.
- O parry não executa mais um golpe de faca. Aumentamos seu alcance e a janela para rebater projéteis.
- Cada morte com a Adaga do Drácula recupera 2 pontos de vida.

## [1.8.1] - 2026-12-03

### Ctrl+W no meio da partida
- Se Ctrl+W (agachar + andar) tentar fechar a aba durante a partida ou na pausa, o navegador pergunta antes se tu quer sair. É só cancelar e continuar jogando.
- Se tu entrar em tela cheia pelo botão do jogo, no Chrome e no Edge o teclado fica travado e Ctrl+W nem tenta fechar. O jogo não entra em tela cheia sozinho.
- Dá pra desligar o aviso em Configurações, em "Avisar antes de fechar a aba (Ctrl+W)".

## [1.8.0] - 2026-12-03

### O Conde ficou mais difícil
- **Investida nova:** ele abaixa, brilha vermelho por meio segundo e dispara em linha reta até uns 13 m, causando 38 de dano e te empurrando. Dá pra desviar de lado ou com o dash (X). A recarga é de 6,5 s, caindo para 4,2 s na fase 3.
- **Mais vida:** 1,25x a vida base de chefe (antes 0,9x).
- **Mais rápido:** anda a 3 / 3,5 / 4,2 nas fases 1, 2 e 3 (antes 2,5 / 2,9 / 3,5).
- **Acorda com duas vampiras.**
- **Regenera mais no escuro:** 1,2%/s, ou 2%/s na fase 3 (antes 1%/s). A mordida cura 5% (antes 3%).
- **Fase 2:** fica menos tempo no caixão (7 s, ou 5,5 s na fase 3) e, escondido, solta morcegos de um caixão qualquer a cada 2,6 s. Esses morcegos não mostram qual é o caixão certo.
- **Fase 3:** a chuva de sangue vem a cada 4,5 s (antes 6 s) e com 9 gotas (antes 6).

### Adaga do Drácula
- Alcance de 4,7 m para 5,6 m.

## [1.7.0] - 2026-12-03

### Agachar
- Segura Ctrl pra agachar, ou aperta C sem estar correndo pra alternar (correndo, o C continua dando slide).
- Agachado tu fica 0,62 m mais baixo, anda a 55% da velocidade, não corre e o recuo das armas cai 30%.
- No celular tem o botão Agachar ao lado de Correr e Luz.
- Fora da tela cheia o navegador não deixa o jogo segurar Ctrl+W (fecha a aba). Na tela cheia o jogo trava essas teclas, ou usa o C.

### Parry nos cuspes da Cuspidora
- Q dá parry (no celular, o botão Parry no arco). Só funciona no fim do voo do cuspe, nos últimos 0,22 s antes de cair em ti.
- O cuspe rebatido volta perseguindo a Cuspidora que cuspiu e explode nela, ferindo as cobras em volta. Tu não leva dano.
- Todos os cuspes que estiverem na janela voltam juntos (PARRY ×3!).
- Nos últimos 0,09 s é PARRY PERFEITO: a explosão é quase o dobro mais forte.
- Errar o tempo deixa o parry 0,6 s sem uso, então não dá pra ficar apertando sem parar. Cada cuspe rebatido dá +15 pontos.
- Os cuspes da Naja Rainha não dá pra rebater.

## [1.6.0] - 2026-12-03

### Grade do portão do castelo
- A Alavanca do Lustre virou a **Alavanca do Portão**, na parede do vestíbulo (750 pontos, uma vez por onda). Ela baixa uma grade de ferro no portão por 40 s.
- Com a grade baixada, as cobras da vila ficam do lado de fora (não são mais teleportadas pra dentro) e nenhuma cobra nova nasce: tu luta só com as que já estão no castelo. Puxar de novo ergue a grade antes do tempo.
- O lustre do Salão Nobre ficou só como enfeite e luz.

### Biblioteca vira prova de verdade
- O puzzle do grimório agora começa no púlpito (E), como as outras provas. Ao começar, as cobras da vila recuam e voltam depois.
- 60 s pra acertar as três placas, sem sair da Biblioteca por mais de 5 s. Os símbolos ficam embaralhados até abrir o grimório.

### Oferenda da Capela mais difícil
- O círculo anda: a cada 7 a 11 s ele escorre pra outro canto da Capela. Uma marca vermelha pisca no lugar novo 2,5 s antes.
- Chuva de sangue cai em cima do círculo de tempos em tempos, então tu precisa sair e voltar.
- Vampira dentro do círculo bebe a oferenda e o cálice esvazia: mata elas.
- Enche em 22 s parado no círculo (antes 16 s) e esvazia mais rápido fora dele. Abate perto do círculo vale +5 (antes +8 em qualquer lugar da Capela).

### Relíquias e adaga
- Cada relíquia mostra a faixa pixelada de recompensa (a mesma das bebidas) dizendo o que tu ganhou.
- Na Caçada do Arsenal, um aviso explica que as cobras que surgem na sala são guardas da prova.
- A Adaga do Drácula tem golpe próprio: arma por cima do ombro e varre a tela da direita pra esquerda com rastro carmesim, com a câmera girando junto.

### Condessa mais dura
- A vida subiu de 8x para 12x a de uma vampira.
- No escuro ela só sente 35% do dano, e cada intervalo de 0,3 s tem um teto de dano (2% da vida no escuro, 8% com a lanterna nela). Um tiro de escopeta com Pack-a-Punch não derruba mais ela de uma vez.

### Balanceamento
- Pack-a-Punch custa 4500 (antes 3500).

## [1.5.1] - 2026-12-03

### Modo demo com pontos infinitos
- Com o modo demo ligado, os pontos não acabam: o placar mostra ∞ e toda compra (portões, caixa, bebidas, Pack-a-Punch, castelo) sai de graça, porque o saldo volta ao máximo logo depois.
- Desligar o demo no meio da partida volta os pontos para 500.

## [1.5.0] - 2026-12-03

### Castelo da Vigília: rework completo ("A Noite do Conde")
- Cada ala agora tem uma prova com objetivo próprio, e cada prova dá uma relíquia. O HUD da Vigília (canto superior direito) mostra as 4 relíquias e o que fazer na sala onde tu está.
- **Biblioteca · Grimório (puzzle):** o púlpito na entrada mostra três símbolos (lua, morcego, caveira, serpente, cruz). Atira nas placas dos livros na mesma ordem. Errou, o grimório solta morcegos e embaralha a ordem. Dá a Página do Grimório.
- **Cripta · Velório da Condessa (mini-chefe):** abre o sarcófago no meio da cripta. A Condessa acorda, chama as filhas dos caixões e regenera no escuro: só cai se tu queimar ela com a lanterna. Sair da cripta por 5 s faz ela voltar a dormir. Insta-kill nela vira dano triplo. Dá o Anel da Condessa.
- **Arsenal · Caçada (precisão):** toca o Sino do Caçador e acerta 10 escudos com o brasão do Conde em 35 s. Os alvos aparecem nas paredes por poucos segundos e somem cada vez mais rápido. Dá a Bala de Prata: +30% de dano em vampiras e no Conde pelo resto da partida.
- **Capela de Sangue · Oferenda (resistência):** fica no círculo na frente do altar. Ele bebe tua vida (para em 12) e enche o cálice; abates perto do altar enchem mais rápido. Dá o Cálice Cheio, e o cálice de power-ups só funciona depois disso.
- **Portão do Conde:** as quatro relíquias acendem os pedestais e o brasão do portão do Salão Nobre (no lugar do antigo Portão de Sangue, que cobrava 40 de vida).
- **Chefe novo, o Conde:** acorda quando tu entra na Sala do Trono. Dá o bote e morde (recupera vida), solta enxames de morcegos que dá pra derrubar no tiro e regenera no escuro se a lanterna não estiver nele. Abaixo de 60% vira névoa e se esconde num dos quatro caixões da sala: o certo treme, brilha vermelho e solta névoa. Atira nele pra arrancar o Conde atordoado (dano em dobro); caixão errado acorda uma vampira, e se tu demorar ele sai sozinho com uma onda de choque. Abaixo de 25% faz chover sangue em volta de ti.
- Derrotar o Conde dá 6.000 pontos, vida cheia, granadas, Pack-a-Punch grátis na arma da mão, Insta-kill, Pontos em dobro, Munição máxima e libera a Adaga do Drácula de graça na parede do trono (antes custava 3.000 e não pedia nada).
- Mais dois caixões na Sala do Trono e um sarcófago ornamentado novo no meio da Cripta.

### Menos caos dentro do castelo
- Ao começar uma prova (e na luta com o Conde) o Sino da Vigília toca: as cobras da vila afundam e voltam pra fila da onda, sem perder nada. Só as cobras da prova atacam até ela terminar.
- A Naja Rainha espera a prova ou o Conde acabar antes de surgir.
- Dentro do castelo cabem menos cobras vivas ao mesmo tempo (de 8 a 14, conforme a onda; se o limite geral da onda for menor, usa 65% dele).
- Se uma prova falhar, ela descansa 15 s e pode ser tentada de novo.
## [1.4.0] - 2026-12-03

### Rebalanceamento do meio e do fim do jogo
- Até a Naja Rainha (onda 10) nada muda: mesma quantidade, velocidade e vida das cobras.
- Menos cobras ao mesmo tempo depois da Naja: no máximo 16 vivas na onda 11, subindo 1 a cada 3 ondas até 22 (antes eram sempre 24), e elas saem dos bueiros com mais calma (0,6 s a 0,45 s entre cada uma, antes 0,26 s).
- Ondas mais curtas no fim: a quantidade por onda cresce em linha reta depois da 10 (onda 20: 82 cobras, antes 110; onda 30: 112, antes 186).
- Velocidade com teto: depois da Naja as cobras quase não aceleram mais e param em 1,78x (antes 2,26x). A Jiboia fica abaixo da tua corrida e a Cuspidora no máximo empata.
- Vida cresce 5% por onda depois da 10 (antes 8%). Onda 20: Jiboia com 31 de vida (antes 41); onda 30: 74 (antes 129).
- Armas de bala ganham 5% de dano por onda depois da Naja (pistola, SMG, carabina, sniper, revólver, pump, metralhadora e besta), pra continuarem viáveis no fim. Boomstick, Raygun e Bafo de Dragão ficam como estão.
- O dano que tu recebe para de crescer na onda 20.

### Respiro entre ondas
- Depois de matar um chefe, 40 segundos de trégua antes da próxima onda, pra explorar o castelo e comprar coisas.
- Depois da onda 10, 10 segundos entre as ondas (antes 3), com contagem regressiva na tela.

## [1.3.1] - 2026-12-03

### Ceifadora
- Serras teleguiadas: cada serra curva sozinha atrás da cobra mais fácil de alcançar à frente e, depois de cortar, procura a próxima. Melhorada, ela vira mais rápido e procura mais longe.
- Mais dano: 5 para 8 por corte, e o dano cresce um pouco a cada onda. Com Pack-a-Punch, 2,2 vezes (antes 1,65).
- Com Pack-a-Punch solta 2 serras por tiro, em leque (4 com Double Bullets).
- Mais munição: 32 serras de reserva (antes 12), 64 com Pack-a-Punch.

## [1.3.0] - 2026-12-03

### Bafo de Dragão
- Morte especial pelo fogo: a cobra se contorce pegando fogo, vira carvão do rabo pra cabeça com brasas brilhando nas rachaduras, e depois esfarela num monte de cinza com fumaça.
- A cobra que morre queimando espalha o fogo pras cobras vizinhas.
- Mais forte: dano por jato de 0,5 para 0,8, alcance de 6,5 para 8 m (11 m melhorado), cone um pouco mais largo e queimadura mais longa (3,5 s, 5 s melhorado).
- A queimadura agora escala com a onda em vez de causar sempre 1,6 de dano por segundo, então continua útil nas ondas altas.

### Boomstick
- Mata na hora até 4,5 m (antes 3 m) e o alcance dos chumbos subiu de 10 para 13 m.
- Penetração de perto: até 5 m, cada chumbo atravessa mais 2 cobras em linha (3 com Pack-a-Punch).
- Estilhaços em área: cada disparo também fere as cobras num cone de 7 m à frente (9 m com Pack-a-Punch), mais forte quanto mais perto.
- Pack-a-Punch dá 2,5 vezes o dano (antes 1,65).

### Cobra pegando fogo
- Labaredas maiores pelo corpo todo, com miolo amarelo e casca vermelha, faíscas e fumaça subindo.
- O corpo fica alaranjado piscando enquanto queima, e a cobra ilumina o chão em volta à noite (azul com a arma melhorada).

## [1.2.0] - 2026-12-03

### Sangue
- Todo tiro deixa uma marca de sangue na cobra, no ponto exato onde acertou (corpo ou cabeça). As feridas escorrem e pingam enquanto ela se mexe.
- Mais respingos por acerto, pingos no chão e poças de sangue onde as cobras morrem.
- O sangue vem ligado por padrão (dá pra desligar em Controles e arsenal).

### Mortes das cobras
- As cobras não somem mais na hora: cada uma tem uma animação de morte com olhos em X e língua pra fora, e o corpo afunda no chão depois.
- Três mortes comuns sorteadas sem repetir: pula e cai de barriga pra cima, se debate batendo a cabeça no chão, ou empina e desaba de cara.
- Faca: a cabeça sai voando, quica e rola, e o corpo se debate sem cabeça jorrando sangue.
- Raygun: a cobra brilha verde, flutua e se desfaz do rabo pra cabeça em faíscas, deixando um montinho de cinzas.
- Boomstick: estoura a cobra. A frente vira pedaço voando e só o rabo fica, se mexendo no chão.
- Sniper: abre um buraco atravessando o meio da cobra, e ela cai de lado pra tu ver pelo buraco.

### Facada
- Golpe com mais impacto: a câmera avança e gira junto com o corte, tem um congelamento curto no acerto (como o chute), tremida, som de corte novo e um risco de corte na cobra.
- Rastro do golpe mais largo, a lâmina fica suja de sangue depois de acertar e a cobra é empurrada pra trás.

### Granada
- Modelo novo: granada de gomos com espoleta, alavanca e uma luz que pisca cada vez mais rápido até explodir. A de pulso é azul com faixas brilhantes.
- Animação de arremesso: a mão sobe com a granada, puxa o pino, arma o braço e lança. A granada gira no ar e deixa um rastro de fumaça.
- Explosão com faíscas, fumaça, marca queimada no chão e tremida na tela se tu estiver perto.

### Munição
- Boomstick começa com 36 balas de reserva (antes 12).
- O Pack-a-Punch agora dobra a reserva de todas as armas, tanto a que vem na hora quanto o máximo do power-up de munição (ex.: Boomstick 72, Ceifadora 24, Besta 16).

## [1.1.0] - 2026-12-03

### Menu
- Menu novo: a câmera sobrevoa a Vila Víbora em laço (praça, Subestação, Rua Norte, Castelo da Vigília, Oficina) com cobras andando pelas ruas, e o nome do lugar aparece no canto.
- Botões novos: História, Configurações e, na pausa, Sair pro menu. O menu mostra o teu recorde.

### História
- Cutscene curta em pixel art antes da primeira partida: o caminhão de lixo radioativo tomba, as cobras crescem no bueiro, a cidade é evacuada e tu fica pra trás.
- Dá pra pular com o botão PULAR, Esc ou Enter (Espaço avança uma cena). Também pode rever pelo botão História.

### Tela de morte
- Animação de morte: a câmera cai no chão, a tela escurece e fica vermelha, sangue pixelado escorre, batimento cardíaco e as cobras chegam perto do corpo.
- Resumo da partida: onda, abates, tempo, distância percorrida, precisão, pontos ganhos, dano sofrido, bebidas e chefes, gráfico de abates por onda e abates por arma.
- Perfil de jogador montado a partir do jeito que tu jogou (Exterminador, Açougueiro, Maratonista, Olho de Águia, Apostador e outros), com barras de agressividade, precisão, mobilidade, sobrevivência e economia.
- Botões Jogar novamente (ou Enter) e Menu principal. Recorde salvo no navegador.

### Configurações
- Volume geral, sensibilidade do mouse, inverter eixo Y, campo de visão, resolução interna, sangue nos acertos, modo demo, mostrar FPS e quando mostrar a história. Tudo salvo no navegador.

### Interface
- Fonte pixelada própria (Vibora Pixel, gerada por `tools/pixel-font.py`) no menu, pausa, avisos, história, resumo e configurações.
- A abertura das bebidas virou pixel art de verdade: faixa em degraus com listras e brilho, selo redondo com o ícone do HUD, letras que caem uma a uma e somem com dissolve pontilhado.
- Rasgos de garra na tela agora são pixelados.

## [1.0.0] - 2026-12-03

Primeira versão numerada. Inclui tudo que já existia (mapa noturno, Naja Rainha, Castelo da Vigília, caixa surpresa, bebidas, HUD em pixel art, modo demo) e estes ajustes:

### Armas
- Revólver mais forte: dano de 3,5 para 5, cadência e recarga um pouco mais rápidas, e a bala atravessa até 2 cobras (3 com Pack-a-Punch, que também cura 8 por eliminação).
- Som novo do revólver, com estalo e soco grave mais fortes.
- Sniper com som de canhão: estouro grave e um trovão que rola por mais de um segundo.
- Clique-clique de gatilho seco quando o pente esvazia ou quando tu aperta o gatilho sem bala.
- Pump Shotgun recarrega cartucho por cartucho. Cada cartucho já conta na hora, e um clique no gatilho cancela a recarga e atira.
- O chute acerta todas as cobras no cone à frente, não só a mais próxima.

### Bebidas
- A animação de beber usa as mãos de bolinha com luva, iguais às das armas.
- O gargalo agora vai até a boca (a garrafa sobe com o fundo pra cima) em vez de parecer que despeja no chão.
- A abertura da bebida mostra o ícone pixelado do HUD no lugar do símbolo antigo.

### Naja Rainha
- Recompensa maior: 5.000 pontos (mais 2.500 a cada nova Rainha) e também larga Pontos em dobro.
- Munição arriscada: com pouca bala na luta, a Rainha derruba uma caixa de munição colada no corpo dela (a cada 20 s, ou em 3 s se tu ficar zerado). Acaba o softlock sem bala.

### Interface
- Rasgos de garra na tela ao tomar dano.
- Versão do jogo no menu inicial.
