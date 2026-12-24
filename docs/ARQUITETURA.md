# Arquitetura do Hiss Havoc

O jogo é HTML, CSS e JavaScript puro, sem build. Tudo que vai pro ar fica em `dist/`:

```
dist/
  index.html      a página: HUD, menus, ajuda e a lista de scripts na ordem de carregamento
  css/            estilos, um arquivo por parte da tela (a ordem dos <link> importa)
  js/             o jogo, um arquivo por assunto (a ordem dos <script> importa)
  fonts/ sounds/  fonte pixelada e sons
```

## Como os scripts conversam

Os arquivos de `js/` são scripts comuns (não são módulos ES). Tudo o que um arquivo declara no nível de cima (`function`, `const`, `let`) fica visível pros outros, como se fosse um arquivo só. Por isso:

- **A ordem no `index.html` importa.** Código que roda na hora que o arquivo carrega só pode usar o que já foi carregado antes. Funções podem chamar funções de arquivos que vêm depois, desde que só sejam chamadas depois que tudo carregou.
- **`js/main.js` é sempre o último.** Ele chama os `init` (interface, castelo), monta o mapa (`city()`, `details()`) e começa o laço do jogo.
- **Extensões** (`ui/`, `dlc/`, `fx/gore.js`, `player/moves.js`) carregam antes do jogo e só declaram funções. Elas se ligam ao jogo embrulhando funções globais (por exemplo `damage`, `spawn`, `update`) quando o `main.js` chama os `init`.
- **Não dá pra repetir nome** de função ou variável de nível de cima em dois arquivos.

## Onde fica cada coisa

| Pasta / arquivo | O que tem |
| --- | --- |
| `core/base.js` | `GAME_VERSION`, `$`, `clamp`, `mix`, canvas, câmera (`cam`) e listas do mapa |
| `engine/raster.js` | rasterizador 3D próprio: `face`, `box`, `blob`, projeção, triângulos, `resize` |
| `engine/lighting.js` | céu, Lua de Sangue, luzes assadas no chão, lanterna, `nightPass` |
| `world/props.js` | peças do cenário e colisão (`hitbox`, `house`, `addDoor`, `manhole`, `addLight`, `lookout`...) |
| `world/city.js` | `city()`: monta a Vila Víbora |
| `world/collision.js` | `blocked`, `floorHeight`, `move` |
| `world/districts.js` | Oficina e Subestação (torres, grade elétrica, torreta), `showNearbyOffer`, granadas |
| `world/details.js` | `details()`: enfeites do mapa e cobras-mascote do menu |
| `game/rules.js` | `offers` (preços), power-ups, curva de dificuldade (`snakeHealth`, `aliveCap`, `waveSize`, `breather`, `gunScale`...), `breeds` |
| `game/state.js` | estado da partida (`mode`, `round`, `points`, `hp`), `sound`, `tell`, modo demo, `hud`, `reset`, `beginRound`, `start`, `pause` |
| `game/update.js` | `update(dt)`: o que acontece a cada quadro |
| `enemies/spawn.js` | `spawn`, `openZones`, cobras perdidas |
| `enemies/navigation.js` | caminhos das cobras (`pathStep`, `slither`) |
| `enemies/snakes.js` | comportamento e desenho das cobras (`chase`, Creeper, cobra vermelha, `snake`) |
| `enemies/boss-naja.js` | Naja Rainha (`summonBoss`, `bossThink`, `damageBoss`, `drawBoss`) |
| `combat/damage.js` | `rayBlock`, `damage`, power-ups derrubados (`rollDrop`, `collectDrop`), `baseReserve` |
| `combat/glory.js` | glory kills: atordoamento (`tryStagger`, `staggerThink`), investida e execução (`tryGlory`, `updateGlory`), animações em primeira pessoa (`drawGloryView`), Creeper arremessada e sons reais (`glorySound`, `sounds/glory/`) |
| `player/damage.js` | dano no jogador (`wound`), rasgos de garra |
| `player/movement.js` | atalhos (`bindCode`), dash, slide, pulo, `movePlayer` |
| `player/moves.js` | agachar e parry |
| `weapons/guns.js` | tabela `guns`, recuo, configuração de sangue |
| `weapons/fire.js` | `fire()` e a sniper |
| `weapons/projectiles.js` | raygun, besta e campo elétrico |
| `weapons/saw-flame.js` | Ceifadora e Bafo de Dragão |
| `weapons/melee.js` | chute (`boot`) e faca (`knife`) |
| `weapons/reload.js` | `reload` (pump cartucho por cartucho), granada, troca de arma |
| `shop/perks.js` | bebidas, Revive e `buy()` |
| `shop/mystery-box.js` | caixa surpresa e cobra dourada |
| `audio/gun-audio.js` | sons das armas (samples e camadas procedurais) |
| `fx/particles.js` | sangue dos acertos e fumaça |
| `fx/gore.js` | feridas, cadáveres, fogo, mortes animadas |
| `render/view-helpers.js` | faca na vista, curvas de animação, membros e luvas |
| `render/weapon-pose.js` | pose da arma (recuo, recarga, mira) |
| `render/view.js` | chute na vista e `renderView()` |
| `render/weapon-models.js` | modelos 3D das armas (`makeWeaponModel`) |
| `render/world-draw.js` | caixa surpresa, power-ups, projéteis e efeitos no mundo |
| `render/frame.js` | `render()`: monta o quadro inteiro |
| `render/ambient-occlusion.js` | oclusão de ambiente da campanha: escurece cantos lendo o buffer de profundidade, antes do `nightPass` |
| `input/controls.js` | mouse, teclado, código dev (9818, F3, F4) e toque |
| `ui/hud.js` | ícones e blocos de melhorias/power-ups do HUD |
| `ui/interface.js` | menu, história, morte, configurações e fonte pixelada (`HissUI`) |
| `dlc/castle.js` | Castelo da Vigília: mapa, ritual, vampiras, portões, adaga |
| `dlc/vigil.js` | as quatro provas, relíquias e o Conde |
| `enemies/radioactive.js` | cobra radioativa (rastro tóxico, fusão ao morrer). Carrega logo antes do `main.js` e se liga embrulhando `spawn`, `update`, `reset`, `addCorpse`, `snake`, `goreLights`, `drawGore` e `drawSlideWind` |
| `net/coop-net.js` | co-op: PeerJS (carrega `vendor/peerjs.min.js` só ao abrir o Co-op), criar sala, entrar com código, mensagens host ↔ clientes. Reconexão (`coopConnectionLost`, vaga guardada por token 2 min em `coop.reserved`), entrar no meio (`coopResumeFor`/`coopResume`) e retransmissão TURN do Open Relay (`coopPrepareTurn`, `?relay=1` força) |
| `net/coop-game.js` | co-op: host simula cobras e ondas e manda retratos (só o que mudou); clientes mandam posição, tiros e compras. Se liga embrulhando `update`, `chase`, `spawn`, `damage`, `wound`, `collectDrop` e outras. Pra a cobra atacar um amigo, o host troca a câmera pela posição dele durante a vez daquela cobra (`coopAsPlayer`) |
| `net/coop-world.js` | co-op etapa 2: caixa surpresa única (dono do giro, recusa, cobra dourada), "fantasmas" das granadas/projéteis/chamas dos outros (rodam com dano desligado), onda de choque da Naja e rastro radioativo pros clientes, avisos de PaP e bebidas |
| `net/coop-rules.js` | co-op etapa 3: derrubado (`coopGoDown`, sangramento de 30 s), levantar segurando E (`coopReviveTick`), escala por número de jogadores (`coopScale`, `coopExtraSpawns`; uma Naja por jogador no `summonBoss`, menos power-ups no `rollDrop`) e placar do grupo (`coopFillBoard`) |
| `net/coop-extras.js` | co-op etapa 4: glory kill de qualquer jogador (`coopGloryMessage`, o host congela a cobra e confirma a morte) chute que empurra amigos (`coopKickFriends`/`coopGetKicked`, msg `kick`), tempos de faca/chute no estado (`kn`/`bt`) e Castelo da Vigília em grupo (`coopCastleState`/`coopApplyCastle` no retrato, pedidos `cbuy`/`cshot` que o host executa como o jogador, morcegos e chuva atrás de todos) |
| `net/coop-avatar.js` | co-op: boneco em 3ª pessoa (~2 m), arma de verdade na mão (`coopGunGeom` gera o modelo da primeira pessoa uma vez e reduz), facada, chute e bebida animados (`p.kn`/`p.bt`/`p.dk`), vento nos rápidos (`coopDrawWind`, `p.ws`) e pose de slide (`p.sb`), nome em cima da cabeça e luz da lanterna dos amigos |
| `net/coop-lobby.js` | co-op 1.22: escolhas da sala. Dificuldade (`COOP_DIFFS`, `coopDiff()`, multiplica o `coopScale()` e o dano no `wound`), PvP (`coopPvpOn()`), cor do boneco (`coopChooseColor`, msg `color`, o host não deixa repetir). Vai em `coop.cfg` junto com a mensagem `lobby` |
| `net/coop-look.js` | co-op 1.23: visual do boneco. Catálogo (`COOP_HATS`, `COOP_SHIRTS`, cores), `coopCleanLook` valida o que chega pela rede, `coopLookOf(p)`, salvo em `hissCoopLook`, msg `look` e campo `look` na lista da sala. Prévia girando no lobby (`coopLookRender` gera as faces com o `coopDrawAvatar` e pinta com algoritmo do pintor). Desenho das roupas em `coopDrawShirt`/`coopDrawSleeve`/`coopDrawHat` no `coop-avatar.js` |
| `net/coop-combat.js` | co-op 1.22: cair perde a arma da mão (`coopLoseHeldWeapon`) e as bebidas (`coopLosePerks`); som direcional dos tiros dos amigos (`coopShotVoice` troca o `shotBus` por ganho+filtro+pan); PvP calculado por quem atira (raios anotados no `shotSurface` durante o `fire`, projéteis, chamas, granada, faca → msg `pvp`/`pvpk`); órgãos das glory kills pra quem assiste (`coopGloryOrgans`) |
| `net/coop-ui.js` | co-op: botão do menu, sala de espera, HUD do grupo, aviso de queda. Chama `installCoop()` |
| `campaign/campaign.js` | campanha solo (teste): botão no menu, estado `camp` (só age com `camp.on`), etapas (`campSetStage`), pista do fim da onda 2 (`campGiveHint`, ameaça das ondas 3-5), economia da campanha, rádio com legenda (`campSay`) e chiado, bandeira e rádio da praça, antenas dos sinais, alçapão, fragmentos e objetivo no HUD. Ganchos chamados pelo jogo: `campaignHoldsWaves` (`update.js`), `campaignAimRate` (`update.js`), `campaignBossRound` (`boss-naja.js`), `campaignRitualGoal` (`castle.js`), `campaignInCrypt` (`frame.js`). Embrulha `reset`, `setMode`, `update`, `spawn`, `damage`, `showNearbyOffer`, `buy`, `fixtureOffer`, `applyRecoil`, `hud`, `drawCastle` e `castleLights` |
| `campaign/encounters.js` | Naja da onda 5 da campanha e os dois encontros dos sinais (A Imitadora na rua oeste, a Mãe-Saltante na rua leste), com o corpo da Naja e regras próprias. Embrulha `bossThink`, `damageBoss`, `summonBoss`, `updateBossHud`, `drawBoss` e `chase` |
| `campaign/crypt-extras.js` | masmorra: barris explosivos da arena, garrafas de sangue (revive com animação de beber), nicho da pedra solta, Coração do Guardião (segura um golpe a cada 12 s), alavancas com braço girando e as portas das celas abrindo. |
| `campaign/crypt.js` | masmorra (1.27, refeita): planta feita de formas (círculos, retângulos e caminhos com distância com sinal em `cryptSdf`/`cryptInside`), paredes curvas com calombos, chão e teto em lajes, decoração de cada sala, a parede que desmorona (`campDrawPlug`) e o túnel secreto até a escada do castelo. Faces em `cryptFaces`, colisão própria (`campCryptBlocked`) e raio de parede (`cryptRayWall`, embrulha `rayBlock`). Também guardião, totens (embrulha `fire`), a peça (estabilizador) e a bancada. Embrulha `blocked` (só abaixo de z -100) e `slither` |
| `campaign/hooded.js` | as Encapuzadas da masmorra: grade de caminho própria (BFS, `dungeonStep`/`dungeonWalk`), barulho do jogador e de eventos (`campPlayerNoise`, `campMakeNoise`), estados parada/caçando/procurando e o desenho do capuz. Embrulha `snake` e `chase` só pra elas. |
| `campaign/story.js` | cutscenes (`campPlay`, faixas pretas, fala, pular com E), telas de capítulo, as seis gravações, enfeites da vila (`campDecor`) e o marcador do objetivo (`campMark`). Embrulha `update` (congela durante a cena), `drawFirstPerson` e `render`. |
| `campaign/tutorial.js` | prólogo jogável na estrada (z ≈ -330 a -200): faces em `tutFaces`, colisão própria (`tutBlocked`, chamada por `campCryptBlocked`), passos do tutorial, cobras de treino (`tutKind`), a pistola no porta-malas e a chegada na praça. Embrulha `chase`, `damage` (só as de treino), `fire`/`toss`/`reload`/`equipSlot` e `drawWeapon` (sem arma, só faca e chute), `updateWeaponSwap` (arma subindo mais devagar) e `setMode` (botão Pular tutorial). `render/frame.js` desenha `campaignFaces()` quando o jogador está na masmorra ou na estrada. |
| `audio/boss-audio.js` | sons do lança-chamas (laço contínuo, ignição, estalos, fim) e dos chefes (Naja, Conde e os da campanha) feitos com Web Audio, com estéreo e distância (`sfxOut`). `installBossAudio()` é chamada no `main.js` depois de `initCampaign()` pra ficar por fora de todos os embrulhos. Embrulha `fireFlame`, `bossThink` (cala os bipes antigos abaixo de 1000 Hz), `bossRoar`, `bossGlob`, `update` (golpe novo, onda de choque e morte de chefe) e `reset`. |
| `campaign/boss-models.js` | modelo próprio de cada chefe da campanha (Imitadora, Mãe-Saltante, guardião, crocodilo, cobra-cérebro, Filha do Drácula e o Conde nas cinco fases), desenhado com `bossParts(e)` e as cores de `bossLook`. `campBossModel(kind)` devolve a função; o embrulho de `drawBoss` em `encounters.js` chama ela no lugar do desenho da Naja. |
| `campaign/path.js` | caminho da chave (1.27): a chave que a Naja larga, os passos (Posto, rua leste, Escola) com portões trancados que só a chave abre, objetivos, marcador e luz de cada passo. Chamado por `campaign.js` (`campPathSeek`, `campPathUpdate`, `campPathDoorOffer`, `campPathFixtureOpened`). |
| `campaign/key-hud.js` | chave 3D do HUD (1.27): desenha num canvas pequeno a chave girando, peça por peça (`campKeyParts`), com contorno das peças que faltam e brilho quando está inteira. Chamado por `campMarkTick` (`campKeyHudTick`). |
| `campaign/path-bosses.js` | chefes do caminho: crocodilo radioativo e cobra-cérebro (IA, dano, partes do corpo) e o enxame de filhotes (raça 9). Embrulha `snake` (cópias da cérebro) e `bossParts`. |
| `campaign/castle-story.js` | castelo da campanha (1.27): três espaços separados (salão z ≈ -430 a -473, andar de cima z ≈ -519 a -567, torre em 0,-610), com faces em `scFaces`, colisão (`scBlocked`, ligada no `blocked` abaixo de z -380) e grade de caminho própria (`scStep`). Saída secreta da masmorra pro adro, livro e círculo do ritual, enigmas (relógio, estátuas, altar dos cálices, livros vermelhos), caixões e cobras descendo a escadaria. Ganchos chamados pelo `castle.js`: `campaignRitualReady`, `campaignRitualDone`, `campaignOwnsRitualCircle`. Embrulha `blocked` e `slither`. |
| `campaign/castle-bosses.js` | Filha do Drácula, o Conde em cinco fases, RPG e Boomstick anciã (marcas por espaço do inventário em cima da Besta e da Boomstick, em `camp.specials`), glory kill final e tela de estatísticas. Embrulha `bossParts`, `bossThink`, `fire`, `reload`, `makeWeaponModel` e `hud`. |
| `campaign/castle-perks.js` | castelo da campanha: Pack-a-Punch, Double Bullets e Bull Potion nos dois andares (`scPerkSpots`, modelos góticos em `scBuildPerkShrines`/`scDrawPerkShrines`; a compra chama o `buy` normal com `near` trocado) e as duas garrafas de sangue do salão antes da Filha (`scBottleSpots`). |
| `campaign/necronomicon.js` | o Necronomicon do adro: livro 3D no chão (`scDrawNecroBook`) e a tela do livro aberto, um canvas em pixel com 16 páginas de pergaminho desenhadas por código (bestiário, chefes, demônios, lore e o ritual), folhear com animação e som (`necroOpen`, `necroTurn`, `necroClose`). Enquanto aberto, `update` e `look` param. |
| `campaign/inventory.js` | inventário dos artefatos (tecla I, ou tocar no painel no celular): lista o que o jogador carrega (`campInvItems`), cada item com uma malha própria de caixas e prismas (`invModels`) girando, e a inspeção grande (mouse/setas giram, roda ou + − aproxima; o Necronomicon dá pra ler dali). Para o jogo enquanto aberto. |
| `fx/boss-death.js` | morte dos chefes (fora o Conde): o chefe fica vermelho, incha e explode em sangue depois de `bossDeathTime`. Embrulha `damageBoss` (guarda o chefe que morreu), `drawCastle` (redesenha e incha as faces), `update` (explosão) e `reset`. `installBossDeath()` é chamada no `main.js` depois de `installBossAudio()`. |
| `main.js` | início do jogo (sempre o último) |

## Arquivo novo

1. Cria o arquivo na pasta do assunto, começando com `'use strict';` e um comentário dizendo o que tem nele.
2. Adiciona o `<script>` no `index.html` no lugar certo da ordem (antes de quem usa ele no carregamento).
3. CSS novo: cria em `css/` e adiciona o `<link>`. Caminhos de `url()` são relativos à pasta `css/` (ex.: `../fonts/`).

## Ferramentas de conferência (`tools/`)

- `tools/check-order.js` procura código que roda no carregamento e usa algo de um script que vem depois. Precisa de `npm i acorn`. Uso: `node tools/check-order.js dist` (lê a ordem dos scripts no `index.html`). Os avisos de `moves.js` e `interface.js` são falsos: estão dentro de funções de evento, que só rodam depois.
- `tools/compare-versions.js` roda duas versões do jogo lado a lado (mesmo aleatório, mesmos comandos) e compara estado e pixels: serve pra provar que uma refatoração não mudou nada. Precisa de Playwright. Uso: servir a versão antiga e a nova em duas portas e rodar `node tools/compare-versions.js http://localhost:8001/ http://localhost:8002/`.
- `tools/scene-review.js` (1.27) revisa o cenário: anda por todos os espaços (vila, castelo do Solo, estrada do prólogo, masmorra e os três andares do castelo da campanha), lança raios da altura dos olhos de cada ponto onde o jogador cabe e lista buracos (raio que sai sem bater em nada num lugar fechado), chão faltando (raio pra baixo sem chão) e câmera atravessando (desenho a menos de 13 cm, que o motor corta). Grava `relatorio.md`, `relatorio.json` e uma foto de cada problema. Precisa de Playwright. Uso: servir `dist/` e rodar `node tools/scene-review.js http://localhost:8080/ ./revisao`. No castelo do Solo os raios retos são ignorados (saem pelas portas pro jardim).

## Co-op

- Sem sala (`coop` nulo), todos os embrulhos do co-op chamam a função original direto: o singleplayer roda igual.
- Pra testar sem internet: rodar um servidor PeerJS local (`npx peerjs --port 9000`) e abrir o jogo com `?peerhost=127.0.0.1:9000` em várias abas ou instâncias do Playwright (Chromium com `--disable-features=WebRtcHideLocalIpsWithMdns`).
- `?relay=1` força a conexão pelo servidor de retransmissão (TURN). Com `?peerhost`, a retransmissão só entra se `?relay` também estiver na URL.
