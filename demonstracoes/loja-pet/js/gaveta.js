// GAVETA DA SACOLA: desenha os itens e o quanto falta para o frete grátis.
import { acharProduto, CORES, foto, reais } from './produtos.js';
import { sacola } from './sacola.js';
import { FRETE_GRATIS } from './frete.js';

const $ = (id) => document.getElementById(id);

function desenhar() {
  const itens = sacola.itens(); const total = sacola.subtotal();
  $('contador').textContent = sacola.quantidade();
  $('s-fim').hidden = !itens.length;
  $('s-total').textContent = reais(total);
  $('s-meta').textContent = !itens.length ? 'A sacola está vazia. Escolha um brinquedo na loja.'
    : total >= FRETE_GRATIS ? 'Envio econômico grátis neste pedido.'
      : `Faltam ${reais(FRETE_GRATIS - total)} para o envio econômico grátis.`;
  $('s-itens').innerHTML = itens.map((i, n) => {
    const p = acharProduto(i.id);
    return `<li><a class="mini" data-cor="${i.cor}" href="#produto-${p.id}-${i.cor}"><img src="${foto(p, i.cor)}" alt="" width="720" height="720"></a>
      <div><p class="item-nome">${p.nome}</p><p class="item-opcao">${CORES[i.cor]}, tamanho ${i.tamanho}</p>
      <div class="item-linha"><span class="quantidade">
        <button type="button" data-n="${n}" data-q="${i.qtd - 1}" aria-label="${i.qtd === 1 ? 'Tirar' : 'Diminuir'} ${p.nome}">−</button>
        <output>${i.qtd}</output>
        <button type="button" data-n="${n}" data-q="${i.qtd + 1}" aria-label="Aumentar ${p.nome}">+</button></span>
      <strong>${reais(p.preco * i.qtd)}</strong></div></div></li>`;
  }).join('');
}

export const abrirSacola = () => { if (!$('sacola').open) $('sacola').showModal(); };
export const fecharSacola = () => { if ($('sacola').open) $('sacola').close(); };

export function iniciarGaveta() {
  sacola.aoMudar(desenhar); desenhar();
  $('abrir-sacola').addEventListener('click', abrirSacola);
  $('fechar-sacola').addEventListener('click', fecharSacola);
  $('sacola').addEventListener('click', (e) => {
    if (e.target === $('sacola')) return fecharSacola();       // clique no fundo escuro
    if (e.target.closest('a')) return fecharSacola();
    const b = e.target.closest('[data-n]');
    if (!b) return;
    const { n, q } = b.dataset; const passo = b.getAttribute('aria-label').startsWith('Aumentar') ? 1 : 0;
    sacola.mudar(Number(n), Number(q));
    // A lista foi redesenhada: devolve o foco ao mesmo botão para quem usa teclado.
    ($('s-itens').querySelectorAll(`[data-n="${n}"]`)[passo] || $('fechar-sacola')).focus();
  });
}
