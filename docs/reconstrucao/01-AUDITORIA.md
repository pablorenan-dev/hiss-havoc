# Auditoria do Hiss Havoc 1.37.1

Feita em 30/12/2026 sobre a `main` (commit `05705ef`), antes de começar a reconstrução.

## O que existe hoje

| Parte | Como está |
| --- | --- |
| Gênero | FPS de ondas no estilo COD Zombies, com campanha solo encaixada depois (modo história). |
| Código | HTML, CSS e JS puro em `dist/`, sem build. 102 scripts globais carregados em ordem no `index.html`, ~1,4 MB de JS, ~21 mil linhas (muitas linhas muito longas). Tudo se fala por variáveis e funções globais; extensões "embrulham" funções umas das outras. |
| Motor 3D | Rasterizador próprio na CPU (`engine/raster.js`): monta faces planas com cor por face, projeta e preenche triângulos num canvas 2D. Luz "assada" por face, lanterna e névoa feitas no próprio rasterizador (`engine/lighting.js`). |
| Arte | Visual pixelado e chapado: cores sólidas, sem textura, sem normal map, sem sombra projetada de verdade, sem material (metal, madeira molhada e pele têm o mesmo tipo de superfície). |
| Som | Bom acervo de efeitos CC0/CC-BY (OpenGameArt e Freesound) com créditos completos em `dist/sounds/credits.txt`; música e ambientes por lugar; tudo mono e sem som 3D. |
| Rede | Co-op de até 4 pelo PeerJS. |
| Conteúdo | Vila, castelo, masmorra, ~10 chefes, ~10 armas, bebidas, caixa surpresa, Pack-a-Punch, glory kills, cosméticos. |
| Repositório | 469 MB, dos quais 224 MB são GIFs e PNGs de PRs antigos em `docs/` e 5 MB em `shots/`. |

## Arquitetura

**Pontos fortes**
- Roda em qualquer lugar sem instalar nada; dá pra publicar no GitHub Pages direto.
- Muita coisa testada na mão pelo Lobo; o CHANGELOG é detalhado (935 linhas).
- Ferramentas boas: `tools/scene-review.js` (procura buracos no cenário), detector de z-fighting, scripts de som.

**Problemas que travam a qualidade**
1. **O rasterizador na CPU é o teto.** Não tem como ter iluminação por pixel, sombras de várias luzes, materiais (rugosidade, metal, molhado), normal map, bloom, reflexo ou névoa volumétrica. O changelog da 1.33 mostra o esforço que foi ganhar 24 a 37% de desempenho só deixando de desenhar faces escondidas. Cada luz nova ou objeto detalhado custa CPU direto.
2. **Escopo global.** Com 102 scripts no mesmo escopo, qualquer nome repetido quebra o jogo, a ordem dos `<script>` importa e nada é isolado nem testável sozinho.
3. **Design de ondas.** Pontos, compra de armas, caixa surpresa e bebidas são o contrário do que um survival horror precisa (recurso escasso, medo, exploração).
4. **Tamanho do repositório.** 224 MB de mídia de PR deixam clone e push lentos.

## Gameplay

- O loop é sobreviver a ondas, gastar pontos e melhorar a arma. A campanha solo adicionou exploração e chefes, mas em cima das mesmas regras (munição farta, inimigos em massa, power-ups).
- Muita mecânica junta (dash, slide, parry, glory kill, rocket jump, 10 armas). Em survival horror, menos mecânicas e mais peso em cada uma.
- Tensão vem de quantidade (muitas cobras), não de espaço, som e escassez.

## Desempenho

- O custo é todo na CPU e cresce com a resolução e com o número de faces. Pra caber, o jogo desenha em resolução interna baixa (o que dá o visual pixelado).
- Sem como usar a placa de vídeo do PC do Lobo, que é exatamente o que faria um jogo bonito rodar a 185 Hz.

## O que fica, o que sai, o que é refeito

| Item | Decisão | Por quê |
| --- | --- | --- |
| Nome **Hiss Havoc** | Fica | É a marca do projeto. |
| Cobras como ameaça, a vila (Vila Víbora), a Naja como figura maior, as Encapuzadas, igreja e castelo como lugares de culto | Fica como DNA, reinterpretado | Viraram os Mudados, a Mãe e a Irmandade da Muda. O castelo fica pro roadmap. |
| Lanterna, revólver, facão/faca, chave e portões, enigmas estilo RE, cutscenes curtas, ritual de sangue | Fica a ideia | É o que já apontava pra survival horror na campanha. |
| Sons CC0 e CC-BY | Fica (52 conjuntos reaproveitados) | Bons, licenciados, com créditos. Copiados pra `game/assets/audio/` com a lista de créditos original. |
| Regra de design "sem texto óbvio" | Fica e vira pilar | Já era a direção certa. |
| Rasterizador próprio, iluminação assada, pós-processo do canvas | **Sai** | Teto de qualidade (ver acima). |
| 102 scripts globais | **Sai** | Trocado por módulos ES isolados. |
| Ondas, pontos, caixa surpresa, Pack-a-Punch, bebidas, power-ups, glory kills, cosméticos, co-op | **Sai da demo** | Não combinam com survival horror. O co-op pode voltar no futuro como modo separado (ver roadmap). |
| Visual pixelado e a fonte Vibora Pixel | **Refeito** | A nova identidade pede realismo sombrio. Fonte nova: IM Fell English (OFL), com cara de impresso antigo. Nada de Courier. |
| Mapa | **Refeito** | Vila menor, mais densa e interligada, com interiores de verdade. |
| Criaturas | **Refeitas** | Corpo contínuo que se dobra, cabeça esculpida, máscara de pele, olhos que brilham na lanterna. |

A versão antiga continua inteira em `dist/` e segue funcionando no link do GitHub Pages. A nova fica em `game/`.
