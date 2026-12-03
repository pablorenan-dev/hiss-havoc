# Changelog

Todas as mudanças importantes do Hiss Havoc ficam aqui.
O jogo segue [versionamento semântico](https://semver.org/lang/pt-BR/): `MAIOR.MENOR.CORREÇÃO`.

- **MAIOR** (2.0.0): mudança grande que muda o jeito de jogar ou quebra saves/configurações.
- **MENOR** (1.1.0): conteúdo novo (arma, mapa, chefe, mecânica).
- **CORREÇÃO** (1.0.1): ajuste de balanceamento, bug ou detalhe visual.

A versão aparece no menu inicial e fica em `GAME_VERSION`, no topo do `dist/game.js`.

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
