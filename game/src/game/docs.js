// Documentos achados no mundo (história; nenhum deles ensina a jogar) e os túmulos do cemitério.

export const DOCS = {
  carta: {
    title: 'Carta da Oma',
    text: `Vila Víbora, 3 de junho de 1987.

Meu querido,

O inverno chegou cedo aqui na Linha. A chuva não parou desde a Páscoa e o arroio já cobriu a ponte velha.

Sei que faz muito que tu não vens. Não precisa trazer nada. Só vem.

Na igreja estão dizendo que este ano a Mãe troca de pele, e que quem estiver na vila troca junto. O padre Anselm fala bonito disso. Eu já não sei o que pensar.

Tem coisa que é melhor a gente olhar junto.

Acende a vela do oratório quando chegares, que daqui de casa eu vejo.

Tua Oma,
Ilse`,
  },
  recado: {
    title: 'Recado na porta da cozinha',
    text: `Hedwig,

a chave da estufa fica no gancho, que o Bruno vive perdendo.
Sexta tem reunião na sacristia. Leva as peles que já secaram e deixa as úmidas na vara de cima.

Não abre a janela de noite.

— A.`,
  },
  bilhete: {
    title: 'Bilhete embrulhado no pano',
    text: `Era do teu avô.

Ele dizia que não adiantava contra eles, que eles não sentem como a gente sente.

Mentira. Sentem, sim. Só que de outro jeito.

Não deixa que te mordam. Quem é mordido sonha com a pele.

— I.`,
  },
  caderno: {
    title: 'Caderno da estufa',
    text: `JUNHO

Folhas: 420 varas. Lenha pra mais duas semanas.

Peles: 13.
A do Emil ainda úmida, pendurar no alto.
A do Bruno rasgou na nuca. Não serve.

O padre diz que pele rasgada não volta e que não é pra chorar por isso.

A Frida chorou.`,
  },
  sermao: {
    title: 'Folha de sermão',
    text: `"A serpente não morre: troca.
Deixa no chão o que foi e sai nova, sem dor e sem nome.
Assim nós."

Quem trocou não precisa mais do nome. O nome fica embaixo da terra, com a pele velha.
A pedra guarda o sinal, e o sinal abre a porta da Mãe.

Pe. Anselm Kroeff`,
  },
};

// túmulos (pele velha enterrada com o nome). Símbolos: ovo, lua, presa, pele, olho
export const GRAVES = [
  { name: 'Hedwig Wiesner', years: '1921 — 1986', sym: 'lua' },
  { name: 'Bruno Wiesner', years: '1948 — 1987', sym: 'ovo' },
  { name: 'Frida Kroeff', years: '1930 — 1985', sym: 'pele' },
  { name: 'Otto Hartmann', years: '1915 — 1979', sym: 'lua' },
  { name: 'Marta Lenz', years: '1939 — 1986', sym: 'presa' },
  { name: 'Anselm Kroeff', years: '1926 — 1987', sym: 'presa' },
  { name: 'Emil Lenz', years: '1961 — 1987', sym: 'ovo' },
  { name: 'Karl Wiesner', years: '1919 — 1982', sym: 'pele' },
  { name: 'Greta Lenz', years: '1958 — 1984', sym: 'olho' },
  { name: 'Paulo Kroeff', years: '1952 — 1983', sym: 'lua' },
];
export const OPEN_GRAVE = { name: 'Ilse Hartmann', years: '1924 —', sym: 'olho' };

export const SYMBOLS = ['ovo', 'lua', 'presa', 'pele', 'olho'];
export const LOCK = { names: ['HEDWIG', 'ANSELM', 'ILSE'], answer: ['lua', 'presa', 'olho'] };

// desenha um símbolo entalhado num canvas (traço escuro com borda clara, como pedra)
export function drawSymbol(x, sym, cx, cy, s, color = '#1a1712', light = 'rgba(255,250,235,0.25)') {
  const pass = (col, off) => {
    x.save();
    x.translate(cx + off, cy + off);
    x.strokeStyle = col; x.fillStyle = col;
    x.lineWidth = s * 0.09; x.lineCap = 'round';
    x.beginPath();
    if (sym === 'ovo') { x.ellipse(0, 0, s * 0.3, s * 0.42, 0, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(0, s * 0.05, s * 0.08, 0, Math.PI * 2); x.fill(); }
    if (sym === 'lua') { x.arc(0, 0, s * 0.4, Math.PI * 0.25, Math.PI * 1.75); x.arc(s * 0.16, 0, s * 0.3, Math.PI * 1.6, Math.PI * 0.4, true); x.closePath(); x.fill(); }
    if (sym === 'presa') {
      for (const sx of [-1, 1]) { x.moveTo(sx * s * 0.22, -s * 0.38); x.quadraticCurveTo(sx * s * 0.3, s * 0.1, sx * s * 0.08, s * 0.42); x.quadraticCurveTo(sx * s * 0.12, 0, sx * s * 0.06, -s * 0.38); }
      x.fill();
    }
    if (sym === 'pele') {
      x.moveTo(-s * 0.4, -s * 0.3);
      for (let i = 0; i < 6; i++) x.lineTo(-s * 0.4 + (i + 1) * s * 0.8 / 6, i % 2 ? -s * 0.3 : -s * 0.05);
      x.moveTo(-s * 0.4, s * 0.05);
      for (let i = 0; i < 6; i++) x.lineTo(-s * 0.4 + (i + 1) * s * 0.8 / 6, i % 2 ? s * 0.05 : s * 0.3);
      x.stroke();
    }
    if (sym === 'olho') {
      x.moveTo(-s * 0.45, 0); x.quadraticCurveTo(0, -s * 0.42, s * 0.45, 0); x.quadraticCurveTo(0, s * 0.42, -s * 0.45, 0); x.stroke();
      x.beginPath(); x.ellipse(0, 0, s * 0.06, s * 0.18, 0, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  };
  pass(light, s * 0.03);
  pass(color, 0);
}
