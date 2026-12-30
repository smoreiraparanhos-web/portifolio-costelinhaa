// CHECKOUT: valida os dados, soma frete e desconto e fecha o pedido.
// Não há campo de cartão de propósito: na loja real, quem recebe o número é o
// gateway (Mercado Pago, Pagar.me), nunca o seu site.
import { acharProduto, CORES, foto, reais } from './produtos.js';
import { sacola } from './sacola.js';
import { prazo, calcularFrete, mascararCep, limparCep } from './frete.js';
import { registrar } from './metricas.js';

const $ = (id) => document.getElementById(id);
const RASCUNHO = 'fuzarca-checkout';
const form = $('checkout');
let contas = null;

const REGRAS = {
  nome: [(v) => v.trim().split(/\s+/).length >= 2, 'Escreva nome e sobrenome.'],
  email: [(v) => /^\S+@\S+\.\S{2,}$/.test(v.trim()), 'Confira o e-mail. Exemplo: ana@exemplo.com'],
  fone: [(v) => /^\d{10,11}$/.test(v.replace(/\D/g, '')), 'Digite o DDD e o número.'],
  cep: [(v) => limparCep(v).length === 8, 'O CEP tem 8 números.'],
  rua: [(v) => v.trim().length > 2, 'Escreva o nome da rua.'],
  numero: [(v) => v.trim(), 'Escreva o número, ou S/N.'],
  cidade: [(v) => v.trim().length > 2, 'Escreva a cidade e o estado.'],
};
function conferir(nome) {
  const campo = form.elements[nome]; const [ok, aviso] = REGRAS[nome];
  const certo = Boolean(ok(campo.value));
  let p = document.getElementById(`erro-${nome}`);
  if (!p) {
    p = Object.assign(document.createElement('p'), { id: `erro-${nome}`, className: 'erro' });
    campo.after(p); campo.setAttribute('aria-describedby', p.id);
  }
  p.textContent = certo ? '' : aviso;
  campo.setAttribute('aria-invalid', !certo);
  return certo;
}

function somar() {
  const subtotal = sacola.subtotal();
  const frete = calcularFrete(form.elements.cep.value, subtotal);
  const envio = frete?.opcoes.find((o) => o.id === form.elements.envio?.value);
  const desconto = form.elements.pagamento.value === 'pix' ? Math.round(subtotal * 0.05) : 0;
  contas = { subtotal, desconto, envio, total: subtotal - desconto + (envio?.valor || 0) };
  $('c-parcela').textContent = `Até 6 vezes de ${reais(Math.ceil((subtotal + (envio?.valor || 0)) / 6))}`;
  const linhas = [['Produtos', reais(subtotal)]];
  if (desconto) linhas.push(['Desconto do Pix', `−${reais(desconto)}`]);
  linhas.push(['Entrega', envio ? (envio.valor ? reais(envio.valor) : 'Grátis') : 'Informe o CEP'], ['Total', reais(contas.total)]);
  $('c-contas').innerHTML = linhas.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}

function listarFretes() {
  const f = calcularFrete(form.elements.cep.value, sacola.subtotal());
  const antes = form.elements.envio?.value || 'economico';
  $('c-frete').innerHTML = !f ? '<p>Digite o CEP para ver os prazos.</p>' : f.opcoes.map((o) =>
    `<label><input type="radio" name="envio" value="${o.id}"${o.id === antes ? ' checked' : ''}><span>${o.nome}, ${prazo(o.dias)}</span><b>${o.valor ? reais(o.valor) : 'Grátis'}</b></label>`).join('');
  somar();
}

export function abrirCheckout() {
  if (!sacola.itens().length) return false;
  desenhar();
  registrar('begin_checkout', sacola.itens());
  return true;
}
function desenhar() {
  $('c-itens').innerHTML = sacola.itens().map((i) => {
    const p = acharProduto(i.id);
    return `<li><span class="mini"><img src="${foto(p, i.cor)}" alt="" width="720" height="720"></span>
      <div><p class="item-nome">${p.nome}</p><p class="item-opcao">${CORES[i.cor]}, ${i.tamanho}, ${i.qtd} un.</p></div><b>${reais(p.preco * i.qtd)}</b></li>`;
  }).join('');
  listarFretes();
}

export function iniciarCheckout(irPara) {
  // Rascunho: se a página recarregar no meio, o cliente não digita tudo de novo.
  try {
    const r = JSON.parse(sessionStorage.getItem(RASCUNHO) || '{}');
    for (const [k, v] of Object.entries(r)) if (form.elements[k] && REGRAS[k]) form.elements[k].value = v;
    if (!form.elements.cep.value) form.elements.cep.value = sessionStorage.getItem('fuzarca-cep') || '';
  } catch { /* sem armazenamento */ }

  form.addEventListener('input', (e) => {
    if (e.target.name === 'cep') { e.target.value = mascararCep(e.target.value); listarFretes(); }
    if (e.target.getAttribute('aria-invalid') === 'true') conferir(e.target.name);
    if (e.target.type === 'radio') somar();
    try { sessionStorage.setItem(RASCUNHO, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch { /* sem armazenamento */ }
  });
  form.addEventListener('focusout', (e) => { if (REGRAS[e.target.name] && e.target.value) conferir(e.target.name); });
  sacola.aoMudar(() => { if (!$('tela-finalizar').hidden && sacola.itens().length) desenhar(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!sacola.itens().length) return irPara('loja');
    const erradas = Object.keys(REGRAS).filter((n) => !conferir(n));
    $('c-erro').textContent = erradas.length ? 'Confira os campos marcados.' : '';
    if (erradas.length) return form.elements[erradas[0]].focus();
    const meio = { pix: 'Pix', cartao: 'cartão de crédito', boleto: 'boleto' }[form.elements.pagamento.value];
    const nome = form.elements.nome.value.trim().split(/\s+/)[0];
    $('pedido-texto').textContent = `${nome}, o total é ${reais(contas.total)} no ${meio}. Entrega em ${prazo(contas.envio.dias)} depois do pagamento.`;
    registrar('purchase', sacola.itens(), { value: contas.total / 100, shipping: contas.envio.valor / 100, transaction_id: `demo-${Date.now()}` });
    sacola.esvaziar();
    try { sessionStorage.removeItem(RASCUNHO); } catch { /* sem armazenamento */ }
    form.reset();
    irPara('pedido');
  });
}
