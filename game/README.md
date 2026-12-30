# Hiss Havoc: A Muda (demonstração)

Survival horror em primeira pessoa, uma fatia jogável de 10 a 15 minutos. Feito com Three.js (WebGL2), roda no navegador, sem instalar nada.

## Como rodar

O jogo precisa de um servidor local (o navegador não carrega módulos direto do disco).

**Windows**

```
cd game
py -m http.server 8000
```

**Linux ou Mac**

```
cd game
python3 -m http.server 8000
```

Depois abra http://localhost:8000 no Chrome, Edge ou Firefox, de preferência em tela cheia (F11) e com fone de ouvido. Placa de vídeo dedicada ajuda bastante; em notebook, escolha a qualidade "baixa" em Configurações.

## Controles

| Ação | Tecla |
| --- | --- |
| Andar | W A S D |
| Correr | Shift |
| Agachar | C ou Ctrl |
| Mirar | botão direito |
| Atirar (mirando) | botão esquerdo |
| Golpe de facão (sem mirar) | botão esquerdo |
| Recarregar | R |
| Lanterna | F |
| Interagir | E |
| Meia-volta | Q |
| Inventário | Tab ou I |
| Pausa | Esc ou P |

Na fechadura: A e D escolhem o tambor, W e S giram, E confirma, Esc sai.

## Configurações

Qualidade (baixa, média, alta), escala de resolução, brilho (com tela de calibração), sensibilidade, inverter Y, campo de visão, volumes separados, grão de filme e contador de quadros.

## Endereço com opções (pra testar)

- `?q=baixa`, `?q=media`, `?q=alta`: força a qualidade.
- `?debug=bright`: luz de estúdio, pra ver o cenário sem a escuridão.

## Pastas

- `src/engine`: renderização, pós-processo, entrada, física, som, materiais, luzes.
- `src/world`: construtor de cenário, peças (casa enxaimel, igreja, estufa, araucária), mapa e atmosfera.
- `src/game`: jogador, armas, criaturas, itens, documentos, interação, fechadura, roteiro da demo e estados do jogo.
- `src/ui`: interface (HTML e CSS).
- `assets`: texturas geradas por `tools/remake/texgen.py`, sons (créditos em `assets/audio/CREDITOS.txt`) e fonte IM Fell English (OFL).
- `vendor/three`: three.js r188 (licença MIT).

O progresso fica salvo no navegador (velas acesas). "Novo jogo" apaga o salvamento.
