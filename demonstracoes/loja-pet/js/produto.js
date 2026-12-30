// PÁGINA DO PRODUTO: cor, tamanho, quantidade, frete e a peça em 3D.
import { PRODUTOS, acharProduto, foto, reais } from './produtos.js';
import { sacola } from './sacola.js';
import { prazo, calcularFrete, mascararCep, limparCep } from './frete.js';
import { casas, porte } from './vitrine.js';
import { registrar } from './metricas.js';

const $ = (id) => document.getElementById(id);
let atual = null; let qtd = 1; let palco = null; let carregando = null;
const cor = () => $('p-form').elements.cor.value;

// O 3D só é baixado quando alguém abre um produto. Até lá, e se o aparelho
// não tiver suporte, a foto ocupa o lugar.
async function mostrar3d() {
  try {
    carregando ??= import('./cena/vitrine.js').then((m) => m.criarVitrine($('p-canvas')));
    palco = await carregando;
    palco.mostrar(atual.modelo, cor());
    document.querySelector('.produto-palco').classList.add('com-3d');
  } catch (erro) { console.warn('Sem 3D neste aparelho; a foto continua.', erro); }
}

function pintar() {
  $('produto').dataset.cor = cor();
  $('p-foto').src = foto(atual, cor());
}
function mudarQtd(n) { qtd = Math.max(1, Math.min(20, n)); $('p-qtd').textContent = qtd; cotar(); }

function cotar() {
  const f = calcularFrete($('p-cep').value, atual.preco * qtd);
  $('p-frete').innerHTML = !f ? '' : `<p>${f.regiao}</p><ul>${f.opcoes.map((o) =>
    `<li><span>${o.nome}, ${prazo(o.dias)}</span><b>${o.valor ? reais(o.valor) : 'Grátis'}</b></li>`).join('')}</ul>`;
}

export function abrirProduto(id, corPedida) {
  const p = acharProduto(id);
  if (!p) return false;
  atual = p;
  $('p-nome').textContent = p.nome;
  $('p-resumo').textContent = p.resumo;
  $('p-texto').textContent = p.texto;
  $('p-preco').textContent = reais(p.preco);
  $('p-parcela').textContent = `${reais(Math.round(p.preco * 0.95))} no Pix`;
  $('p-form').elements.cor.value = corPedida === 'amarelo' ? 'amarelo' : 'azul';
  const marcado = porte.letra || 'M';
  $('p-tamanhos').innerHTML = Object.entries(p.tamanhos).map(([t, medida]) =>
    `<label><input type="radio" name="tamanho" value="${t}"${t === marcado ? ' checked' : ''}><b>${t}</b>${medida}</label>`).join('');
  $('p-indicado').innerHTML = porte.letra
    ? `Tamanho ${porte.letra} marcado para ${porte.peso} kg.`
    : '<a href="#tamanho">Descubra o tamanho pelo peso</a>';
  $('p-ficha').innerHTML = Object.entries(p.ficha).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const outros = PRODUTOS.filter((x) => x !== p);
  const inicio = PRODUTOS.indexOf(p);
  $('combina').innerHTML = casas([0, 2, 4, 6].map((n) => outros[(inicio + n) % outros.length]));
  pintar(); mudarQtd(1); mostrar3d();
  registrar('view_item', [{ id, cor: cor(), tamanho: marcado, qtd: 1 }]);
  return p;
}

export function iniciarProduto(abrirSacola) {
  $('p-form').addEventListener('change', (e) => {
    if (e.target.name !== 'cor') return;
    pintar(); palco?.mostrar(atual.modelo, cor());
  });
  $('p-form').addEventListener('click', (e) => { const b = e.target.closest('[data-passo]'); if (b) mudarQtd(qtd + Number(b.dataset.passo)); });
  $('p-cep').addEventListener('input', (e) => {
    e.target.value = mascararCep(e.target.value);
    cotar();
    if (limparCep(e.target.value).length === 8) try { sessionStorage.setItem('fuzarca-cep', e.target.value); } catch { /* sem armazenamento */ }
  });
  $('p-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const item = { id: atual.id, cor: cor(), tamanho: $('p-form').elements.tamanho.value, qtd };
    sacola.adicionar(item);
    registrar('add_to_cart', [item]);
    abrirSacola();
  });
  try { $('p-cep').value = sessionStorage.getItem('fuzarca-cep') || ''; } catch { /* sem armazenamento */ }
}
