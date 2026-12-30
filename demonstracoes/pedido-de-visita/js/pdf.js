import { EMPRESA } from './ficha.js';
import { PAGINA, desenhar } from './desenho.js';

/** Recebe a pdf-lib por parâmetro: roda igual no servidor e no navegador. */
export async function gerarPdf({ PDFDocument, StandardFonts, rgb }, dados, meta, { fotos = [], assinatura = [] } = {}) {
  const pdf = await PDFDocument.create();
  const [normal, forte] = await Promise.all([StandardFonts.Helvetica, StandardFonts.HelveticaBold].map((f) => pdf.embedFont(f)));
  const cor = (h) => rgb(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));

  // A fonte padrão do PDF não tem emojis: eles saem do texto em vez de derrubar o envio.
  const aceitos = new Set(normal.getCharacterSet());
  const seguro = Object.fromEntries(Object.entries(dados).map(([k, v]) =>
    [k, [...v.normalize('NFC')].filter((c) => c === '\n' || aceitos.has(c.codePointAt(0))).join('').replace(/ {2,}/g, ' ')]));

  const imagens = await Promise.all(fotos.map((f) => pdf.embedJpg(f).catch(() => { throw Object.assign(new Error('Foto inválida'), { foto: true }); })));
  const { paginas } = desenhar(seguro, meta, (t, s, f) => (f ? forte : normal).widthOfTextAtSize(t, s),
    { fotos: imagens.map((m) => ({ w: m.width, h: m.height })), assinatura });
  for (const comandos of paginas) {
    const pg = pdf.addPage([PAGINA.L, PAGINA.A]);
    for (const c of comandos) {
      if (c.t === 'texto') pg.drawText(c.txt, { x: c.x, y: PAGINA.A - c.y, size: c.s, font: c.forte ? forte : normal, color: cor(c.cor) });
      if (c.t === 'linha') pg.drawLine({ start: { x: c.x1, y: PAGINA.A - c.y }, end: { x: c.x2, y: PAGINA.A - c.y }, thickness: c.e, color: cor(c.cor) });
      if (c.t === 'ret') pg.drawRectangle({ x: c.x, y: PAGINA.A - c.y - c.h, width: c.w, height: c.h, color: cor(c.cor) });
      if (c.t === 'foto') pg.drawImage(imagens[c.i], { x: c.x, y: PAGINA.A - c.y - c.h, width: c.w, height: c.h });
      if (c.t === 'traco') pg.drawSvgPath(c.d, { x: 0, y: PAGINA.A, borderColor: cor(c.cor), borderWidth: c.e, borderLineCap: 1 });
      if (c.t === 'forma') pg.drawSvgPath(`M${c.pontos.map((q) => q.join(' ')).join('L')}Z`, { x: 0, y: PAGINA.A, color: cor(c.cor) });
    }
  }
  pdf.setTitle(`${EMPRESA.documento} ${meta.protocolo}`);
  pdf.setAuthor(EMPRESA.nome);
  pdf.setLanguage('pt-BR');
  return pdf.save();
}
