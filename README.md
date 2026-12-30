# Hiss Havoc

Hiss Havoc é um FPS 3D de sobrevivência por ondas. A partida acontece na Vila Víbora, um mapa noturno onde tu enfrenta cobras gigantes, abre rotas e gasta pontos em armas e melhorias.

[**Jogar online**](https://pablorenan-dev.github.io/hiss-havoc/dist/)

## Hiss Havoc: A Muda (reconstrução em teste)

Na pasta `game/` está uma demonstração nova, separada do jogo de ondas: um survival horror em primeira pessoa de 10 a 15 minutos, numa colônia alemã da serra gaúcha em 1987. Pra jogar, `cd game` e `py -m http.server 8000` (Windows) e abra http://localhost:8000. Detalhes em [game/README.md](game/README.md) e em [docs/reconstrucao](docs/reconstrucao).

## Como funciona

- Sobrevive às ondas e usa os pontos pra abrir portões, comprar melhorias e sortear armas na caixa surpresa.
- Explora a vila com a lanterna, pega os power-ups que as cobras derrubam e melhora tua arma no Pack-a-Punch, perto da Capela.
- Enfrenta a Naja Rainha a cada 10 ondas e a Lua de Sangue na onda 12.
- Joga em co-op com até 4 amigos: um cria a sala no menu Co-op e os outros entram com o código (conexão direta entre navegadores, com servidor público de retransmissão quando a rede bloqueia). Dá pra voltar se a internet cair, entrar no meio da partida e jogar o Castelo da Vigília em grupo.
- Desbloqueia o Castelo da Vigília com um ritual de 50 almas: corredores, alas fechadas, cobras vampiras, a Adaga do Drácula e segredos.
- **Campanha solo (teste):** modo separado no menu, contado como história. Começa com um prólogo jogável (tutorial na estrada, dá pra pular na pausa) e segue com cutscenes e capítulos: a Naja na onda 7, uma chave que abre a vila lugar por lugar (crocodilo radioativo, Mãe-Saltante com enxame, cobra-cérebro), as Masmorras Esquecidas com as Encapuzadas e o guardião, a saída secreta pro castelo, o ritual de sangue, um castelo só da campanha com enigmas, a Filha do Drácula (RPG) e o Conde em cinco fases, que só morre com a Boomstick anciã.

## Controles

| Tecla | Ação |
| --- | --- |
| WASD e mouse | Mover e olhar |
| Clique esquerdo / direito | Atirar / mirar |
| Shift / Espaço | Correr / pular |
| X / C | Dash / deslizar |
| R / G | Recarregar / lançar granada |
| B / V | Chutar / usar a faca |
| E / F | Interagir / alternar a lanterna |
| 1, 2, 3 / P | Trocar de arma / pausar |

No celular, usa os controles na tela.

## Rodar localmente

O jogo foi feito em HTML, CSS e JavaScript. Com Python 3 instalado, roda este comando na raiz do repositório:

```bash
python3 -m http.server 8000 --directory dist
```

Depois abre [http://localhost:8000](http://localhost:8000) no navegador.

## Organização do código

Sem build: o que está em `dist/` vai direto pro ar. O jogo fica dividido por assunto em `dist/js/` (motor 3D, mapa, cobras, chefe, armas, loja, jogador, desenho, controles, castelo) e os estilos em `dist/css/`. O mapa de onde fica cada coisa está em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

[Créditos de áudio](dist/sounds/credits.txt)
