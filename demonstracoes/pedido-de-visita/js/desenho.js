import { ASSINATURA, CAMPOS, EMPRESA, mostrar } from './ficha.js';

/**
 * Um desenho, dois destinos: devolve comandos simples (texto, linha, forma)
 * que a folha 3D e o PDF executam. Por isso os dois saem iguais.
 * Medidas em pontos, A4, origem no canto superior esquerdo.
 */
export const PAGINA = { L: 595, A: 842 };
export const CORES = { azul: '#1f2fc4', tinta: '#12143a', cinza: '#5c6186', linha: '#c9cdea', canario: '#ffe14d', branco: '#ffffff' };

export function desenhar(dados, { protocolo = '', recebidoEm = '' }, medir, { fotos = [], assinatura = [] } = {}) {
  const M = 46, util = PAGINA.L - M * 2, fim = PAGINA.A - 74;
  const paginas = [], posicoes = {};
  let p, y;
  const texto = (txt, x, yy, s, cor, forte = false) => p.push({ t: 'texto', txt, x, y: yy, s, cor, forte });
  const linha = (yy, cor = CORES.linha, e = 0.8, x1 = M, x2 = PAGINA.L - M) => p.push({ t: 'linha', x1, x2, y: yy, cor, e });
  const direita = (txt, yy, s, cor, forte) => texto(txt, PAGINA.L - M - medir(txt, s, forte), yy, s, cor, forte);

  const quebrar = (txt, s, largura) => txt.split('\n').flatMap((par) => {
    const r = [''];
    for (let w of par.split(' ')) {
      const junto = r.at(-1) ? `${r.at(-1)} ${w}` : w;
      if (medir(junto, s) <= largura) { r[r.length - 1] = junto; continue; }
      while (medir(w, s) > largura) {
        let n = w.length;
        while (n > 1 && medir(w.slice(0, n), s) > largura) n--;
        if (r.at(-1)) r.push(w.slice(0, n)); else r[r.length - 1] = w.slice(0, n);
        w = w.slice(n);
      }
      if (r.at(-1)) r.push(w); else r[r.length - 1] = w;
    }
    return r;
  });

  const nova = () => {
    p = []; paginas.push(p);
    // Marca: um fio de prumo.
    p.push({ t: 'forma', cor: CORES.canario, pontos: [[M, 0], [M + 40, 0], [M + 40, 86], [M, 86]] });
    p.push({ t: 'forma', cor: CORES.azul, pontos: [[M + 19, 0], [M + 21, 0], [M + 21, 42], [M + 19, 42]] });
    p.push({ t: 'forma', cor: CORES.azul, pontos: [[M + 12, 42], [M + 28, 42], [M + 28, 54], [M + 20, 74], [M + 12, 54]] });
    texto(EMPRESA.nome, M + 56, 62, 17, CORES.azul, true);
    texto(EMPRESA.ramo, M + 56, 79, 11, CORES.cinza);
    direita(protocolo || 'Protocolo', 62, 13, CORES.azul, true);
    if (recebidoEm) direita(recebidoEm, 79, 11, CORES.cinza);
    y = 128;
  };
  nova();
  for (const l of quebrar(EMPRESA.documento, 36, util)) { texto(l, M, y + 22, 36, CORES.azul, true); y += 38; }
  y += 12; linha(y, CORES.azul, 2); y += 24;

  const caber = (altura) => { if (y + altura > fim) nova(); };
  const especiais = {
    fotos(c) {
      const vao = 14, l = (util - vao * 2) / 3, a = 100;
      caber(fotos.length ? a + 12 : 24);
      texto(c.noPapel, M, y, 10.5, CORES.cinza);
      if (!fotos.length) texto('Nenhuma foto enviada', M, y + 20, 13, CORES.cinza);
      fotos.forEach((f, i) => {
        const e = Math.min(l / f.w, a / f.h), x = M + i * (l + vao);
        p.push({ t: 'ret', x, y: y + 9, w: l, h: a, cor: '#eceefb' });
        p.push({ t: 'foto', i, x: x + (l - f.w * e) / 2, y: y + 9 + (a - f.h * e) / 2, w: f.w * e, h: f.h * e });
      });
      posicoes[c.id] = { x: M - 6, y: y - 14, l: util + 12, a: fotos.length ? a + 28 : 42, pagina: paginas.length - 1 };
      return y + (fotos.length ? a + 4 : 20);
    },
    assinatura(c) {
      caber(84);
      const l = 250, a = (l * ASSINATURA.A) / ASSINATURA.L, topo = y - 6;
      texto(c.noPapel, M, y, 10.5, CORES.cinza);
      const pt = (t, i) => `${(M + (t[i] / ASSINATURA.L) * l).toFixed(1)} ${(topo + (t[i + 1] / ASSINATURA.A) * a).toFixed(1)}`;
      const d = assinatura.filter((t) => t.length > 3).map((t) => {
        let s = `M${pt(t, 0)}`;
        for (let i = 2; i < t.length - 2; i += 2) s += `Q${pt(t, i)} ${pt([(t[i] + t[i + 2]) / 2, (t[i + 1] + t[i + 3]) / 2], 0)}`;
        return `${s}L${pt(t, t.length - 2)}`;
      }).join('');
      if (d) p.push({ t: 'traco', d, cor: CORES.azul, e: 1.6 });
      linha(topo + a + 3, CORES.tinta, 0.8, M, M + l);
      if (dados.nome) texto(quebrar(dados.nome, 11, l)[0], M, topo + a + 17, 11, CORES.tinta);
      posicoes[c.id] = { x: M - 6, y: y - 14, l: l + 12, a: a + 32, pagina: paginas.length - 1 };
      return topo + a;
    },
  };

  const bloco = (c, x, largura, topo) => {
    texto(c.rotulo, x, topo, 10.5, CORES.cinza);
    let yy = topo + 21;
    for (const l of quebrar(mostrar(c, dados[c.id]) || '', 15, largura)) {
      if (yy > fim) { nova(); yy = y + 12; }
      texto(l, x, yy, 15, CORES.tinta); yy += 21;
    }
    posicoes[c.id] ??= { x: x - 6, y: topo - 14, l: largura + 12, a: Math.max(44, yy - topo + 2), pagina: paginas.length - 1 };
    return yy - 21;
  };
  for (let i = 0; i < CAMPOS.length; i++) {
    if (especiais[CAMPOS[i].tipo]) { const b = especiais[CAMPOS[i].tipo](CAMPOS[i]); if (i < CAMPOS.length - 1) linha(b + 12); y = b + 34; continue; }
    if (y + 21 > fim) nova();
    const par = CAMPOS[i].meia && CAMPOS[i + 1]?.meia, metade = (util - 28) / 2;
    let base = bloco(CAMPOS[i], M, par ? metade : util, y);
    if (par) base = Math.max(base, bloco(CAMPOS[++i], M + metade + 28, metade, y));
    if (i < CAMPOS.length - 1) linha(base + 12);
    y = base + 32;
  }
  paginas.forEach((pg, i) => {
    p = pg;
    linha(PAGINA.A - 52);
    texto('Documento gerado automaticamente pelo formulário do site.', M, PAGINA.A - 32, 10, CORES.cinza);
    if (paginas.length > 1) direita(`Página ${i + 1} de ${paginas.length}`, PAGINA.A - 32, 10, CORES.cinza);
  });
  return { paginas, posicoes };
}
