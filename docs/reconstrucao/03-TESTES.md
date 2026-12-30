# Testes, mudanças e pendências

## Como testei

Não dá pra jogar com mouse aqui, então o jogo expõe `window.HH` e os testes rodam num Chromium sem tela (SwiftShader, placa de vídeo emulada na CPU). O laço do jogo fica pausado e o teste avança quadro a quadro, aperta teclas, mexe a câmera e tira fotos.

Ferramentas em `tools/remake/` (precisam de `playwright-core` e `@sparticuz/chromium` numa pasta `node_modules`, fora do git):

- `playtest.mjs URL pasta 0|1`: joga a demo inteira do começo ao fim e confere 24 pontos.
- `beats.mjs URL pasta lista`: tira fotos de momentos marcados (estrada, tora, portal, praça, casa, cozinha, estufa, cemitério, fechadura, igreja, cripta, túnel, criatura, bote, Mãe).
- `chase.mjs URL`: mede a distância da Mãe durante a fuga.
- `shot.mjs URL saída largura altura quadros`: uma foto só.

## Roteiro automático (resultado da última rodada)

24 de 24 checagens ok, nenhum erro de página:

1. começa na estrada; 2. a tora bloqueia em pé; 3. a travessia no campo acontece; 4. agachado passa por baixo da tora; 5. chega no portal; 6. título da vila; 7. vela do oratório acende e salva; 8. porta da casa abre; 9. lê o bilhete e volta a jogar; 10. pega o revólver com 4 balas; 11. pega balas, garrafada, chave e recado; 12. a criatura cai do alçapão; 13. mata a criatura da casa; 14. a estufa abre com a chave; 15. pega a manivela e dispara a emboscada; 16. mata as duas da estufa; 17. vela do ossuário salva; 18. resolve a fechadura de tambores; 19. a sacristia abre; 20. desce até a cripta; 21. título da cripta; 22. a Mãe acorda; 23. corre pelo túnel com a Mãe atrás e sobrevive; 24. tela de fim.

## Bugs achados e corrigidos jogando

- Terreno passando por cima da escada da cripta e do poço (o chão do morro virava piso dentro da igreja): buracos na física e no desenho do terreno.
- A estrada tinha ondulação do morro: estrada plana.
- O jogador agachava sozinho em qualquer teto baixo: só força agachar quando realmente não cabe.
- A emboscada da casa às vezes não disparava (gatilho de um quadro só): gatilho contínuo.
- A Mãe ficava presa na borda da piscina da cripta: ela ignora as bordas baixas.
- Eventos com `setTimeout` andavam com o jogo pausado: agenda própria no tempo do jogo.
- Som procedural quebrava antes do primeiro clique: proteção quando o áudio ainda não começou.
- Lanterna estourava paredes de perto: intensidade se adapta à distância e o foco saiu de dentro da arma.
- Criatura com o corpo preto (faces viradas), máscara parecendo barbatana, cor de meia: corrigido o modelo, máscara colada na cabeça, cor mais escura, capelo que abre antes do bote.
- O revólver tapava a mira: pose de mira mais baixa.
- A luta da estufa tirava 96 de vida mesmo vencendo: bote das duas com aviso mais longo e mordida 20 (no teste automático, que não desvia, caiu pra 80).

## Desempenho

Medido no Chromium sem placa de vídeo (SwiftShader), então os números de tempo não valem pra um PC de verdade. O que dá pra medir aqui é o tamanho da cena:

- 400 a 765 chamadas de desenho por quadro, contando as sombras.
- Cerca de 1,6 milhão de triângulos por quadro, contando as sombras (grama e araucárias instanciadas).
- No máximo 5, 8 ou 10 luzes reais (baixa, média, alta); as outras luzes do mapa trocam de lugar com elas conforme a distância, sem recompilar sombreador.
- Sombra da lua atualiza a cada 2 quadros; cenário estático juntado por material em blocos de 24 m.

**Pendente:** medir em placa de vídeo real (a do Lobo e uma integrada). A meta é 60 quadros na média e 30 na baixa.

## Pontos ainda pendentes

- Desempenho em hardware real não medido.
- Sem controle (gamepad) e sem troca de teclas pela interface (o mapa existe no código).
- Criaturas animadas por código (coluna que segue a cabeça). Funciona, mas falta peso nas viradas e uma animação de morte melhor.
- A borda da lanterna ainda é um pouco dura em parede próxima.
- Igreja e corredores ficam muito escuros em monitor mal calibrado; a tela de brilho ajuda, mas vale revisar a luz.
- Texturas são procedurais: coerentes, mas sem o detalhe de fotos escaneadas.
- Sons reaproveitados do jogo antigo, mais síntese. Falta trilha original gravada e foley próprio (passos na madeira, pano, chuva no telhado).
- Sem dublagem e sem legendas de som.
- Um único espaço de salvamento.
- Textos só em português.
