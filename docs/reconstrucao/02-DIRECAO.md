# Hiss Havoc: A Muda — direção

## A ideia em uma frase

Um neto volta a uma colônia alemã esquecida na serra gaúcha, numa noite de chuva de 1987, e descobre que a vila inteira está trocando de pele.

## Identidade

**Gótico colonial do sul.** Em vez de castelo europeu, a vila de imigrantes do Vale do Rio Pardo: casas enxaimel de cal e madeira escura, igreja de pedra com torre pontuda, estufa de tijolo pra secar fumo, araucárias recortadas contra um céu de tempestade, cemitério com sobrenomes alemães. É um lugar que existe de verdade no imaginário do Lobo (Santa Cruz do Sul), e nenhum jogo grande usa.

**O horror.** A Irmandade da Muda acredita que dá pra largar o corpo velho como a cobra larga a pele. Quem "troca" vira Mudado: uma serpente de cinco metros com o rosto da pessoa esticado sobre a cabeça, como uma máscara de pele seca, olhos vazios e a boca costurada. Embaixo da igreja dorme a Mãe, a cobra de onde tudo começou. Na estufa, as peles ficam penduradas pra secar junto com as folhas de fumo. Nos túmulos, a Irmandade enterra a pele velha com o nome de quem trocou.

**O que fica do Hiss Havoc.** Cobras, a Vila Víbora, a Naja (agora a Mãe), as Encapuzadas (a Irmandade), a lanterna, o revólver, o facão, enigmas de tranca e o ritual.

## Pilares de jogo

1. **O som chega antes do bicho.** Rastejar, chocalho e sibilo em som 3D dizem de onde vem o perigo. A trilha sobe com a tensão e some perto das velas.
2. **Cada bala pesa.** Seis tiros no tambor, recarga bala por bala (dá pra interromper), mira que firma se o jogador esperar, munição contada. O facão não gasta nada, mas exige chegar perto.
3. **O lugar se lê.** A história está nos bilhetes, nas peles penduradas, nos retratos raspados, na cova aberta. Nenhum texto explica o que a tela já mostra (regra do Lobo).
4. **Medo e respiro.** Velas acesas são lugares seguros: salvam, tocam um tema de caixinha de música e cortam o zumbido. Entre elas, escuridão.
5. **Ensinar jogando.** A tora caída ensina a agachar; o olho que brilha na lanterna ensina onde a criatura está; o bote vem depois de um aviso (chocalho, cabeça recolhida, boca aberta); depois do bote ela fica baixa e aberta (a janela do jogador); tiro na cabeça faz ela cambalear.

## Direção de arte

- **Paleta:** azul-esverdeado frio do luar e da chuva; âmbar quente das velas, lampiões e fornalha; ocre da folha de fumo; cal branca suja; madeira quase preta; sangue escuro, nunca vermelho de desenho animado; pele das criaturas cor de osso e oliva.
- **Luz:** ilhas de luz quente no escuro. A lanterna presa ao peito acompanha a mira com atraso (peso) e projeta sombra. Relâmpagos de vez em quando revelam o desenho inteiro da vila por um instante.
- **Superfícies:** tudo molhado. Calçamento com água nas juntas, poças na estrada, pedra da cripta brilhando. Materiais PBR (cor, normal, rugosidade e oclusão) gerados por código.
- **Câmera:** primeira pessoa com balanço da cabeça, respiração, recuo, tremor no golpe, puxão da cabeça quando é mordido, FOV que fecha ao mirar.
- **Pós-processo:** tone mapping filmico (ACES), bloom leve, grão de filme, vinheta, aberração cromática sutil, gradação fria nos pretos e quente nas luzes, sangue nas bordas quando ferido.
- **Interface mínima:** nenhuma barra de vida. Vida baixa = bordas vermelhas, coração, perna arrastando. Munição só aparece mirando ou recarregando (tambor com seis furos). O inventário mostra o batimento como uma linha que muda de cor e ritmo. Fonte IM Fell English.

## Tecnologia

**Escolha: Three.js (WebGL2) com módulos ES, sem build.**

| Opção | Prós | Contras | Veredito |
| --- | --- | --- | --- |
| Manter o rasterizador próprio | Nada a migrar | É o teto (sem luz por pixel, sombra, material) | Não |
| **Three.js (WebGL2)** | Placa de vídeo, PBR, sombras, pós-processo, roda no navegador com `py -m http.server` como hoje, JavaScript que o Lobo já conhece, dá pra testar automático num navegador sem tela | Ferramentas de edição de cena são por código | **Sim, pra demo e pra próxima fase** |
| Godot 4 | Editor visual, exporta pra Steam, física e navegação prontas | Reescrever tudo em GDScript; aqui no ambiente da reconstrução não dava pra baixar o motor nem testar o resultado | Bom candidato pra fase de produção (ver roadmap) |
| Unity / Unreal | Qualidade máxima | Pesado, licenças, C#/C++, nada reaproveitável | Não agora |

O que isso permite: luz e sombra em tempo real com a lanterna, superfícies molhadas que refletem, névoa, chuva, criaturas que se dobram de verdade, e o jogo usando a placa de vídeo. Pra chegar na Steam, a mesma base roda dentro do Electron ou do Tauri (ver roadmap).

## Arquitetura do código novo (`game/`)

```
game/
  index.html            página e mapa de importação (three.js local, sem CDN)
  vendor/three/         three.js r188 e os módulos de pós-processo (MIT)
  assets/tex/           texturas PBR geradas por tools/remake/texgen.py
  assets/audio/         sons reaproveitados do jogo antigo (com créditos)
  assets/fonts/         IM Fell English (OFL)
  src/main.js           monta tudo e roda o laço
  src/engine/           renderização e pós-processo, entrada, física, som, materiais, pool de luzes
  src/world/            construtor de cenário, peças (casa enxaimel, igreja, estufa, araucária...), mapa e atmosfera
  src/game/             jogador, armas, criaturas, itens, interação, fechadura, roteiro da demo, estados do jogo
  src/ui/               interface em HTML/CSS
```

Detalhes que valem a pena saber:
- **Luzes:** dezenas de luzes "virtuais" no mapa disputam um número fixo de luzes reais (6 na qualidade média); as mais perto e na frente ganham. Número fixo evita o travamento de recompilar shader no meio do jogo.
- **Cenário:** tudo é montado por código e juntado por material em blocos de 24 m (poucas chamadas de desenho, recorte por câmera funcionando).
- **Física:** caixas com giro, rampas e terreno por função. Simples e previsível; os tiros usam a mesma colisão.
- **Criaturas:** a cabeça anda com um zigue-zague e o corpo é uma corda de juntas que segue o rastro (o S da serpente sai sozinho). A malha é reconstruída a cada quadro.
- **Roteiro:** tudo guiado por bandeiras, então salvar numa vela grava só bandeiras, inventário e arma.
- **Agenda por tempo de jogo:** os eventos com atraso usam o relógio do jogo, não o do navegador, então a pausa congela tudo.
