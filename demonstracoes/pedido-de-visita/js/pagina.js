import { ASSINATURA, CAMPOS, CAMPOS_TEXTO, EMPRESA, ETAPAS, FOTOS, agora, hoje, limpar, novoProtocolo, validar } from './ficha.js';
import { criarFolha } from './folha.js';
import { criarCena } from './cena.js';

const $ = (id) => document.getElementById(id);
const DEMO = document.documentElement.dataset.modo === 'demonstracao';
const form = $('ficha'), aviso = $('aviso'), avancar = $('avancar'), voltar = $('voltar');
let etapa = 0, ativo = null, ultimo = null;
const anexos = { fotos: [], assinatura: [] };

/* ---------- monta as etapas a partir da lista de campos ---------- */
const controle = (c) => {
  const base = `id="${c.id}" name="${c.id}" aria-describedby="e-${c.id}" ${c.max ? `maxlength="${c.max}"` : ''}`;
  return c.tipo === 'texto' ? `<textarea ${base} rows="3"></textarea>`
    : `<input ${base} type="${c.tipo}" ${c.auto ? `autocomplete="${c.auto}"` : ''} ${c.tipo === 'date' ? `min="${hoje()}"` : ''}>`;
};
const campo = (c) => {
  const erro = `<p class="erro" id="e-${c.id}"></p>`, meia = c.meia ? ' meia' : '';
  if (c.tipo === 'fotos') return `<div class="campo"><p class="rotulo">${c.rotulo}</p><div class="fotos"><div id="miniaturas"></div>
    <label class="mais" id="mais-fotos"><input type="file" id="fotos" accept="image/*" multiple aria-describedby="e-fotos"><span>Adicionar foto</span></label></div>${erro}</div>`;
  if (c.tipo === 'assinatura') return `<div class="campo"><p class="rotulo">${c.rotulo}</p><div class="quadro"><canvas id="assinatura" width="${ASSINATURA.L}" height="${ASSINATURA.A}" role="img" aria-label="Área para assinar. Se preferir, deixe em branco."></canvas>
    <button type="button" id="apagar" hidden>Apagar</button></div>${erro}</div>`;
  return c.opcoes
    ? `<fieldset class="campo${meia}" aria-describedby="e-${c.id}"><legend>${c.rotulo}</legend><div class="opcoes">${c.opcoes.map((o, i) =>
        `<label for="${c.id}-${i}"><input type="radio" id="${c.id}-${i}" name="${c.id}" value="${o}"><span>${o}</span></label>`).join('')}</div>${erro}</fieldset>`
    : `<div class="campo${meia}"><label for="${c.id}">${c.rotulo}</label>${controle(c)}${erro}</div>`;
};
$('etapas').innerHTML = ETAPAS.map((t, i) => `<section class="etapa" data-n="${i}" aria-labelledby="t-${i}" ${i ? 'hidden' : ''}>
  <h2 id="t-${i}" tabindex="-1">${t}</h2><div class="grade">${CAMPOS.filter((c) => c.etapa === i).map(campo).join('')}</div></section>`).join('');
$('passos').innerHTML = ETAPAS.map((t, i) => `<li><button type="button" data-ir="${i}" aria-label="Etapa ${i + 1} de ${ETAPAS.length}: ${t}"></button></li>`).join('');
document.querySelectorAll('[data-empresa]').forEach((el) => { el.textContent = EMPRESA[el.dataset.empresa]; });

/* ---------- folha 3D, com a folha plana como reserva ---------- */
const folha = criarFolha(), palco = $('palco');
const ler = () => limpar(Object.fromEntries(new FormData(form)));
folha.pintar(ler());
const cena = criarCena($('cena'), folha.tela);
if (!cena) { palco.classList.add('plana'); palco.replaceChildren(folha.tela); }
function pintar(tecla) {
  folha.pintar(ler(), ultimo ? { protocolo: ultimo.protocolo, recebidoEm: ultimo.recebidoEm } : {}, ativo, anexos);
  cena?.atualizar(tecla); cena?.focar(folha.posicoes[ativo]);
}

const marcar = (id, msg = '') => {
  $(`e-${id}`).textContent = msg;
  form.querySelectorAll(`[name="${id}"]`).forEach((el) => (msg ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid')));
};
const dizer = (t, tipo = '') => { aviso.textContent = t; aviso.className = tipo; };

/* ---------- rascunho: recarregar a aba não apaga o que foi escrito ---------- */
const CHAVE = 'ficha-rascunho';
const guardar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify(ler())); } catch {} };
const esquecer = () => { try { sessionStorage.removeItem(CHAVE); } catch {} };
function preencher(d) {
  for (const c of CAMPOS_TEXTO) {
    if (c.opcoes) form.querySelectorAll(`[name="${c.id}"]`).forEach((r) => { r.checked = r.value === d[c.id]; });
    else $(c.id).value = d[c.id] ?? '';
  }
  pintar();
}
try { const r = JSON.parse(sessionStorage.getItem(CHAVE)); if (r) preencher(r); } catch {}

/* ---------- navegação ---------- */
function ir(n, focar = true) {
  etapa = n; ativo = null;
  form.querySelectorAll('.etapa').forEach((s) => { s.hidden = +s.dataset.n !== n; });
  document.querySelectorAll('[data-ir]').forEach((b, i) => { b.className = i < n ? 'feita' : ''; i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  voltar.hidden = n === 0; avancar.textContent = n === ETAPAS.length - 1 ? 'Enviar pedido' : 'Continuar'; dizer('');
  if (focar) ((matchMedia('(hover:hover)').matches ? form.querySelector(`[data-n="${n}"] :is(input,textarea)`) : null) ?? $(`t-${n}`)).focus({ preventScroll: true });
  cena?.balancar();
  if (!ativo) { ativo = CAMPOS.find((c) => c.etapa === n).id; pintar(); }
}
/** Mostra os erros até a etapa pedida; devolve true se estiver tudo certo. */
function conferir(ate, erros = validar(ler())) {
  const ruins = CAMPOS.filter((c) => c.etapa <= ate && erros[c.id]);
  CAMPOS.filter((c) => c.etapa <= ate).forEach((c) => marcar(c.id, erros[c.id]));
  if (!ruins.length) return true;
  if (ruins[0].etapa !== etapa) ir(ruins[0].etapa, false);
  dizer(ruins.length === 1 ? 'Falta corrigir 1 campo.' : `Falta corrigir ${ruins.length} campos.`, 'ruim');
  form.querySelector(`[data-n="${etapa}"] [aria-invalid]`)?.focus();
  return false;
}
voltar.addEventListener('click', () => ir(etapa - 1));
$('passos').addEventListener('click', ({ target }) => {
  const n = target.dataset.ir; if (n === undefined || form.hidden) return;
  if (+n <= etapa || conferir(+n - 1)) ir(+n);
});

form.addEventListener('focusin', ({ target }) => {
  if (CAMPOS_TEXTO.some((c) => c.id === target.name) && ativo !== target.name) { ativo = target.name; pintar(); }
});
form.addEventListener('input', ({ target }) => {
  if (target.type === 'file') return;
  if (target.id === 'telefone' && target.selectionStart === target.value.length) {
    const n = target.value.replace(/\D/g, '').slice(0, 11), corte = n.length > 10 ? 7 : 6;
    target.value = n.length < 3 ? n : `(${n.slice(0, 2)}) ${n.slice(2, corte)}${n.length > corte ? `-${n.slice(corte)}` : ''}`;
  }
  if (target.getAttribute('aria-invalid')) marcar(target.name, validar(ler())[target.name]);
  pintar(true); guardar();
});
form.addEventListener('focusout', ({ target }) => {
  if (target.type !== 'radio' && target.name && target.value) marcar(target.name, validar(ler())[target.name]);
});

/* ---------- envio ---------- */
const enviaveis = () => ({ fotos: anexos.fotos.map((f) => f.url), assinatura: anexos.assinatura });
async function enviarFicha(dados) {
  if (DEMO) {
    const { gerarPdf } = await import('./pdf.js');
    const meta = { protocolo: novoProtocolo(), recebidoEm: agora() };
    return { ...meta, bytes: await gerarPdf(window.PDFLib, dados, meta, enviaveis()) };
  }
  const r = await fetch('/api/enviar', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...dados, ...enviaveis(), site: form.elements.site.value }),
  });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(corpo.mensagem || 'Não foi possível enviar agora. Tente de novo em instantes.'), { erros: corpo.erros });
  return { ...corpo, recebidoEm: agora() };
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!conferir(etapa)) return;
  if (etapa < ETAPAS.length - 1) return ir(etapa + 1);
  const dados = ler();
  avancar.disabled = true; dizer('Gerando o documento…');
  try {
    ultimo = await enviarFicha(dados);
    $('p2').textContent = ultimo.protocolo;
    $('resumo').textContent = DEMO
      ? 'O PDF foi gerado de verdade, igual à folha. Só o envio por e-mail está desligado nesta demonstração.'
      : `Recebemos seu pedido, ${dados.nome.split(' ')[0]}. Vamos responder pelo WhatsApp.`;
    dizer(''); esquecer(); ativo = null; pintar();
    form.hidden = $('passos').hidden = $('exemplo').hidden = true; $('pronto').hidden = false;
    $('pronto-titulo').focus({ preventScroll: true }); scrollTo({ top: 0 });
    cena?.enviar(ultimo.protocolo);
  } catch (falha) {
    if (falha.erros) conferir(ETAPAS.length - 1, falha.erros); else dizer(falha.message, 'ruim');
  } finally { avancar.disabled = false; }
});
$('novo').addEventListener('click', () => {
  ultimo = null; form.reset(); anexos.fotos = []; anexos.assinatura = []; mostrarFotos(); riscar(); $('baixar-msg').textContent = '';
  $('pronto').hidden = true; form.hidden = $('passos').hidden = false; $('exemplo').hidden = !DEMO;
  cena?.reiniciar(); preencher({}); ir(0);
});

/* ---------- fotos: reduzidas no aparelho antes de enviar ---------- */
function mostrarFotos() {
  $('miniaturas').replaceChildren(...anexos.fotos.map((f, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Remover foto ${i + 1}`);
    b.append(f.img); b.addEventListener('click', () => { anexos.fotos.splice(i, 1); ativo = 'fotos'; mostrarFotos(); pintar(true); $('fotos').focus(); });
    return b;
  }));
  $('mais-fotos').hidden = anexos.fotos.length >= FOTOS.maximo;
}
async function reduzir(origem) {
  const e = Math.min(1, FOTOS.lado / Math.max(origem.width, origem.height)), t = document.createElement('canvas');
  t.width = Math.round(origem.width * e); t.height = Math.round(origem.height * e);
  const g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, t.width, t.height); g.drawImage(origem, 0, 0, t.width, t.height);
  let q = 0.82, url = t.toDataURL('image/jpeg', q);
  while (url.length > FOTOS.bytes * 1.3 && q > 0.3) url = t.toDataURL('image/jpeg', (q -= 0.15));
  const img = new Image(); img.src = url; img.alt = ''; await img.decode();
  return { url, img, w: t.width, h: t.height };
}
$('fotos').addEventListener('change', async ({ target }) => {
  const vagas = FOTOS.maximo - anexos.fotos.length, lista = [...target.files]; target.value = '';
  let aviso = lista.length > vagas ? `Cabem só ${FOTOS.maximo} fotos. As outras ficaram de fora.` : '';
  for (const arq of lista.slice(0, vagas)) {
    try { const b = await createImageBitmap(arq); anexos.fotos.push(await reduzir(b)); b.close(); }
    catch { aviso = `Não foi possível abrir "${arq.name}". Tente uma foto em JPG ou PNG.`; }
  }
  marcar('fotos', aviso); ativo = 'fotos'; mostrarFotos(); pintar(true);
});

/* ---------- assinatura: guardada como traço, não como imagem ---------- */
const quadro = $('assinatura'), pena = quadro.getContext('2d');
let traco = null;
function riscar() {
  pena.clearRect(0, 0, ASSINATURA.L, ASSINATURA.A);
  pena.strokeStyle = '#1f2fc4'; pena.lineWidth = 6; pena.lineCap = pena.lineJoin = 'round';
  for (const t of anexos.assinatura) {
    pena.beginPath(); pena.moveTo(t[0], t[1]);
    for (let i = 2; i < t.length - 2; i += 2) pena.quadraticCurveTo(t[i], t[i + 1], (t[i] + t[i + 2]) / 2, (t[i + 1] + t[i + 3]) / 2);
    pena.lineTo(t.at(-2), t.at(-1)); pena.stroke();
  }
  $('apagar').hidden = !anexos.assinatura.length;
}
const ponto = (e) => { const c = quadro.getBoundingClientRect(); return [((e.clientX - c.left) / c.width) * ASSINATURA.L, ((e.clientY - c.top) / c.height) * ASSINATURA.A].map(Math.round); };
const cheia = () => anexos.assinatura.length >= ASSINATURA.tracos || anexos.assinatura.flat().length > ASSINATURA.numeros - 4;
quadro.addEventListener('pointerdown', (e) => {
  if (e.button || cheia()) return;
  quadro.setPointerCapture(e.pointerId); const q = ponto(e); traco = [...q, q[0] + 1, q[1]]; anexos.assinatura.push(traco); ativo = 'assinatura'; riscar(); pintar();
});
quadro.addEventListener('pointermove', (e) => {
  if (!traco || cheia()) return;
  const [x, y] = ponto(e); if (Math.hypot(x - traco.at(-2), y - traco.at(-1)) < 7) return;
  traco.push(x, y); riscar(); pintar();
});
['pointerup', 'pointercancel'].forEach((t) => quadro.addEventListener(t, () => { traco = null; }));
$('apagar').addEventListener('click', () => { anexos.assinatura = []; riscar(); pintar(); });

/* ---------- abertura ---------- */
function comecar(focar = true) {
  document.body.classList.remove('abertura'); $('abertura').hidden = true;
  form.hidden = $('passos').hidden = false; cena?.entrar(); ir(etapa, focar);
}
$('comecar').addEventListener('click', () => comecar());

/* ---------- só na demonstração ---------- */
if (DEMO) {
  $('exemplo').hidden = false;
  $('exemplo').addEventListener('click', async () => {
    const { fotosExemplo, assinaturaExemplo } = await import('./exemplo.js');
    anexos.fotos = await Promise.all(fotosExemplo().map(reduzir)); anexos.assinatura = assinaturaExemplo(); mostrarFotos(); riscar();
    if (!$('abertura').hidden) comecar(false);
    preencher({ nome: 'Helena Duarte', telefone: '(51) 95555-0142', email: 'helena@exemplo.com', endereco: 'Rua das Figueiras, 210, Centro',
      servico: 'Hidráulica', dia: new Date(Date.parse(`${hoje()}T12:00:00Z`) + 864e5).toISOString().slice(0, 10), periodo: 'Manhã',
      descricao: 'A torneira da cozinha pinga o dia todo e o registro embaixo da pia está travado.' });
    CAMPOS.forEach((c) => marcar(c.id)); guardar(); ir(2, false);
  });
  $('baixar').hidden = false;
  const servico = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
  $('baixar').addEventListener('click', async () => {
    const nome = `pedido-${ultimo.protocolo}.pdf`, data = new Blob([ultimo.bytes], { type: 'application/pdf' });
    try {
      if (servico) {
        const d = await servico; if (!d) throw new Error('sem download');
        await d.save({ filename: nome, data });
      } else {
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: nome });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
      }
      $('baixar-msg').textContent = 'PDF salvo.';
    } catch { $('baixar-msg').textContent = 'O PDF não foi salvo. Toque de novo e confirme o download.'; }
  });
}
ir(0, false); ativo = null; pintar();
