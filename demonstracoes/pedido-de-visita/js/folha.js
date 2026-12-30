import { CORES, PAGINA, desenhar } from './desenho.js';

/** Pinta num canvas a página do campo em uso; o canvas vira a textura da folha 3D. */
export function criarFolha(escala = 2.4) {
  const tela = document.createElement('canvas');
  tela.width = PAGINA.L * escala; tela.height = PAGINA.A * escala;
  const g = tela.getContext('2d');
  const fonte = (s, f) => `${f ? 700 : 400} ${s}px Helvetica, Arial, "Liberation Sans", sans-serif`;
  const medir = (t, s, f) => { g.font = fonte(s, f); return g.measureText(t).width; };
  const folha = {
    tela, posicoes: {},
    pintar(dados, meta = {}, ativo, anexos = {}) {
      g.setTransform(escala, 0, 0, escala, 0, 0);
      const { paginas, posicoes } = desenhar(dados, meta, medir, anexos);
      folha.posicoes = posicoes;
      g.fillStyle = '#fff'; g.fillRect(0, 0, PAGINA.L, PAGINA.A);
      const a = posicoes[ativo];
      if (a) { g.fillStyle = '#fff3ae'; g.fillRect(a.x, a.y, a.l, a.a); }
      for (const c of paginas[a?.pagina ?? 0]) {
        g.fillStyle = c.cor;
        if (c.t === 'texto') { g.font = fonte(c.s, c.forte); g.fillText(c.txt, c.x, c.y); }
        else if (c.t === 'linha') g.fillRect(c.x1, c.y - c.e / 2, c.x2 - c.x1, c.e);
        else if (c.t === 'ret') g.fillRect(c.x, c.y, c.w, c.h);
        else if (c.t === 'foto') g.drawImage(anexos.fotos[c.i].img, c.x, c.y, c.w, c.h);
        else if (c.t === 'traco') { g.strokeStyle = c.cor; g.lineWidth = c.e; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(c.d)); }
        else { g.beginPath(); c.pontos.forEach((q) => g.lineTo(...q)); g.fill(); }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
  return folha;
}
export { CORES };
