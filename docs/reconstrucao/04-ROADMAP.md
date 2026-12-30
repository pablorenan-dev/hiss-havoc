# Roadmap até um jogo completo

Estimativas pra uma pessoa estudando e trabalhando, com ajuda de agentes de IA. São ordens de grandeza, não promessa.

## Fase 0: fechar a demo (1 a 2 semanas)

- Medir desempenho em placa de vídeo real e ajustar as três qualidades.
- Controle (gamepad) e troca de teclas na interface.
- Revisar a luz da igreja e dos corredores; suavizar a borda da lanterna.
- Rodada de teste com 3 a 5 pessoas que nunca viram o jogo, observando onde travam (sem explicar nada).

## Fase 1: decidir a base de produção (2 a 4 semanas)

Duas saídas viáveis:

1. **Ficar no Three.js e empacotar com Electron ou Tauri.** Reaproveita tudo. Steam aceita jogos assim. Precisa de ferramenta de edição de cenário (hoje o mapa é código) e de um sistema de cenas maior.
2. **Migrar pra Godot 4.** Editor visual, navegação, animação e exportação prontas. Custa reescrever o código, mas a direção, os documentos, as texturas, os sons e o roteiro passam inteiros.

Recomendação: testar uma sala da demo no Godot por uma semana antes de decidir. Se o fluxo for mais rápido, migrar; se não, seguir no Three.js com um editor de cenário simples.

## Fase 2: ferramentas e assets (2 a 3 meses)

- Modelos feitos no Blender (casas, móveis, criaturas com esqueleto e animação de verdade) no lugar das peças geradas por código.
- Texturas escaneadas ou pintadas, com licença livre ou feitas sob medida.
- Trilha original e foley gravado (passos, pano, chuva no telhado, madeira rangendo).
- Editor de cenário ou cenas do Godot, com luzes e gatilhos posicionados à mão.

## Fase 3: conteúdo (6 a 10 meses)

Meta: 4 a 6 horas de jogo, mantendo a vila como centro.

- **Ato 1, a vila** (a demo expandida): mais casas abertas, a loja, o moinho, o rio.
- **Ato 2, a fazenda dos Kroeff e a estufa grande**: a Irmandade da Muda aparece em pessoa (as Encapuzadas), primeiro inimigo humano.
- **Ato 3, o seminário na serra**: espaço vertical interligado, atalhos que voltam pra vila, o caderno do pastor.
- **Ato 4, embaixo da igreja**: a Mãe em luta de verdade, com fases.
- Mais tipos de Mudado (um que sobe paredes, um que se finge de pele vazia, um enorme na água).
- Armas: espingarda e uma arma de ritual, com melhoria em bancada.
- Inventário com espaço limitado e baú, mais enigmas de chave e de mecanismo.
- Mapa desenhado à mão que o personagem vai completando.

## Fase 4: acabamento e lançamento (2 a 3 meses)

- Testes fechados, correção de bugs, desempenho, opções de acessibilidade (legendas de som, contraste, mira assistida).
- Português e inglês.
- Página na Steam, trailer e demo pública (decisão e custos do Lobo: a taxa da Steam é paga por jogo).

## Riscos

- Escopo: o maior risco é crescer antes de terminar. Fechar cada ato jogável antes do próximo.
- Arte 3D é o gargalo pra um time de uma pessoa; vale considerar parceria ou comprar pacotes com licença clara.
- Desempenho no navegador tem teto; se o jogo crescer muito, a migração pra Godot fica mais atraente.
