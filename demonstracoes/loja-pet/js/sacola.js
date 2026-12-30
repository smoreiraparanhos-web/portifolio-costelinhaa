// SACOLA: guarda os itens no navegador do cliente e avisa quem estiver ouvindo.
import { acharProduto } from './produtos.js';

const CHAVE = 'fuzarca-sacola';
let itens = [];
try {
  // Só aceita o que ainda existe no catálogo: produto retirado some da sacola.
  itens = JSON.parse(localStorage.getItem(CHAVE) || '[]').filter((i) => {
    const p = acharProduto(i.id);
    return p && p.tamanhos[i.tamanho] && ['azul', 'amarelo'].includes(i.cor) && i.qtd > 0;
  });
} catch { itens = []; }

const ouvintes = new Set();
const mesmo = (a, b) => a.id === b.id && a.cor === b.cor && a.tamanho === b.tamanho;
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch { /* aba privada: vale só nesta visita */ }
  ouvintes.forEach((f) => f());
}

export const sacola = {
  itens: () => itens,
  quantidade: () => itens.reduce((s, i) => s + i.qtd, 0),
  // O preço vem sempre do catálogo, nunca do que está guardado no navegador.
  subtotal: () => itens.reduce((s, i) => s + acharProduto(i.id).preco * i.qtd, 0),
  adicionar(novo) {
    const igual = itens.find((i) => mesmo(i, novo));
    if (igual) igual.qtd = Math.min(20, igual.qtd + novo.qtd);
    else itens.push({ ...novo });
    salvar();
  },
  mudar(n, qtd) {
    if (qtd < 1) itens.splice(n, 1);
    else itens[n].qtd = Math.min(20, qtd);
    salvar();
  },
  esvaziar() { itens = []; salvar(); },
  aoMudar(f) { ouvintes.add(f); },
};
