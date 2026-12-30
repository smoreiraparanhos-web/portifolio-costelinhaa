// MÉTRICAS: registra cada passo da compra no formato do Google Analytics 4.
// Nada é enviado enquanto não houver uma conta: basta instalar a etiqueta do
// Google Tag Manager e estes eventos passam a chegar sozinhos.
import { acharProduto, CORES } from './produtos.js';

window.dataLayer = window.dataLayer || [];
export function registrar(evento, itens = [], extra = {}) {
  const lista = itens.map((i) => {
    const p = acharProduto(i.id);
    return { item_id: p.id, item_name: p.nome, item_category: p.tipo, item_variant: `${CORES[i.cor]} ${i.tamanho}`, price: p.preco / 100, quantity: i.qtd };
  });
  window.dataLayer.push({
    event: evento,
    ecommerce: { currency: 'BRL', value: lista.reduce((s, i) => s + i.price * i.quantity, 0), items: lista, ...extra },
  });
}
