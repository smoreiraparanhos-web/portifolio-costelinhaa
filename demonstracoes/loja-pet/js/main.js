// PONTO DE ENTRADA: liga cada parte e decide qual tela mostrar pelo endereço.
//   #inicio, #loja, #tamanho, #duvidas   página inicial
//   #produto-<id>-<cor>                  produto
//   #finalizar, #pedido                  compra
import { iniciarVitrine } from './vitrine.js';
import { iniciarProduto, abrirProduto } from './produto.js';
import { iniciarGaveta, abrirSacola, fecharSacola } from './gaveta.js';
import { iniciarCheckout, abrirCheckout } from './checkout.js';

const $ = (id) => document.getElementById(id);
const TITULO = document.title;
const irPara = (h) => { location.hash = h; };
let pedidoFechado = false;

function mostrar(nome) {
  for (const t of document.querySelectorAll('.tela')) t.hidden = t.id !== `tela-${nome}`;
}
function navegar() {
  fecharSacola();
  const h = location.hash.slice(1);
  document.title = TITULO;
  const m = h.match(/^produto-(.+)-(azul|amarelo)$/);
  if (m) {
    mostrar('produto');                     // antes do 3D: ele precisa medir a tela já visível
    const p = abrirProduto(m[1], m[2]);
    if (p) { document.title = `${p.nome} | Fuzarca`; return scrollTo(0, 0); }
  }
  if (h === 'finalizar' && abrirCheckout()) { mostrar('finalizar'); document.title = 'Finalizar compra | Fuzarca'; return scrollTo(0, 0); }
  if (h === 'pedido' && pedidoFechado) { mostrar('pedido'); return scrollTo(0, 0); }
  mostrar('inicio');
  const secao = ['loja', 'tamanho', 'duvidas'].includes(h) && $(h);
  if (secao) secao.scrollIntoView(); else scrollTo(0, 0);
}

function iniciarQuintal() {
  const botao = $('visao'); const nota = $('visao-nota');
  const convite = matchMedia('(pointer: coarse)').matches ? 'Toque num brinquedo para ele pular.' : 'Pegue um brinquedo e jogue.';
  nota.textContent = convite;
  // Importação separada: a loja já funciona enquanto o 3D ainda baixa.
  import('./cena/quintal.js').then((m) => {
    const quintal = m.criarQuintal($('quintal'));
    botao.addEventListener('click', () => {
      const dele = botao.getAttribute('aria-pressed') !== 'true';
      botao.setAttribute('aria-pressed', dele);
      botao.textContent = dele ? 'Voltar para a nossa visão' : 'Ver como o cachorro vê';
      nota.textContent = dele ? 'A bola vermelha sumiu na grama. O azul e o amarelo continuam lá.' : convite;
      document.querySelector('.quintal').classList.toggle('dele', dele);
      quintal.ver(dele);
    });
  }).catch((erro) => {
    console.warn('Sem 3D neste aparelho.', erro);
    botao.hidden = true; nota.hidden = true;   // nada de botão que não faz nada
  });
}

// Cada parte em try/catch: um erro numa delas não derruba as outras.
for (const f of [iniciarVitrine, () => iniciarProduto(abrirSacola), iniciarGaveta,
  () => iniciarCheckout((h) => { pedidoFechado = h === 'pedido'; irPara(h); }), iniciarQuintal]) {
  try { f(); } catch (erro) { console.error(erro); }
}
addEventListener('hashchange', navegar);
navegar();
