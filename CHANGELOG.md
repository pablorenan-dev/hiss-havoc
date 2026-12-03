# Changelog

Todas as mudanças importantes do Hiss Havoc ficam aqui.
O jogo segue [versionamento semântico](https://semver.org/lang/pt-BR/): `MAIOR.MENOR.CORREÇÃO`.

- **MAIOR** (2.0.0): mudança grande que muda o jeito de jogar ou quebra saves/configurações.
- **MENOR** (1.1.0): conteúdo novo (arma, mapa, chefe, mecânica).
- **CORREÇÃO** (1.0.1): ajuste de balanceamento, bug ou detalhe visual.

A versão aparece no menu inicial e fica em `GAME_VERSION`, no topo do `dist/game.js`.

## [1.1.0] - 2026-12-03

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
