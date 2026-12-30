// VITRINE: catálogo com filtro e ordem, e o guia de tamanho pelo peso.
import { PRODUTOS, TIPOS, foto, reais } from './produtos.js';

const $ = (id) => document.getElementById(id);
const estreita = matchMedia('(max-width: 800px)');
let tipo = ''; let ordem = '';

// Em tabuleiro, a cor alterna por linha + coluna; por isso depende das colunas.
export function casas(lista) {
  const colunas = estreita.matches ? 2 : 4;
  return lista.map((p, i) => {
    const cor = (Math.floor(i / colunas) + (i % colunas)) % 2 ? 'azul' : 'amarelo';
    return `<li class="casa" data-fundo="${cor === 'azul' ? 'amarelo' : 'azul'}">
      <a href="#produto-${p.id}-${cor}">
        <img src="${foto(p, cor)}" alt="" width="720" height="720" loading="lazy">
        <h3>${p.nome}</h3><p>${p.resumo}</p><strong>${reais(p.preco)}</strong>
      </a></li>`;
  }).join('');
}

function desenhar() {
  const lista = PRODUTOS.filter((p) => !tipo || p.tipo === tipo);
  if (ordem) lista.sort((a, b) => (ordem === 'menor' ? a.preco - b.preco : b.preco - a.preco));
  $('vitrine').innerHTML = casas(lista);
  $('achados').textContent = `${lista.length} produtos`;
}

// ---------- tamanho ----------
export const porte = { peso: null, letra: null };
const DICA = {
  P: 'Até 10 kg: tamanho P em toda a loja.',
  M: 'De 11 a 25 kg: tamanho M em toda a loja.',
  G: 'Acima de 25 kg: tamanho G em toda a loja.',
};
function pesar(guardar) {
  const kg = Number($('peso').value);
  const letra = kg <= 10 ? 'P' : kg <= 25 ? 'M' : 'G';
  $('peso-valor').textContent = `${kg} kg`;
  $('peso-dica').textContent = DICA[letra] + (guardar ? ' Já deixamos marcado nos produtos.' : '');
  document.querySelectorAll('#bolas li').forEach((li) => li.classList.toggle('certa', li.dataset.t === letra));
  if (guardar) {
    Object.assign(porte, { peso: kg, letra });
    try { localStorage.setItem('fuzarca-peso', kg); } catch { /* sem armazenamento */ }
  }
}

export function iniciarVitrine() {
  $('filtros').innerHTML = [['', 'Tudo'], ...Object.entries(TIPOS)]
    .map(([id, nome]) => `<button type="button" data-tipo="${id}" aria-pressed="${id === ''}">${nome}</button>`).join('');
  $('filtros').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    tipo = b.dataset.tipo;
    $('filtros').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    desenhar();
  });
  $('ordem').addEventListener('change', (e) => { ordem = e.target.value; desenhar(); });
  estreita.addEventListener('change', desenhar);
  desenhar();

  let salvo = null;
  try { salvo = Number(localStorage.getItem('fuzarca-peso')); } catch { /* sem armazenamento */ }
  if (salvo >= 2 && salvo <= 50) $('peso').value = salvo;
  pesar(Boolean(salvo));
  $('peso').addEventListener('input', () => pesar(true));
}
