// Simulador da abertura: o visitante escreve o nome do negócio, escolhe o ramo e vê
// a tela no celular 3D. Os botões da tela funcionam: a escolha vira a mensagem que o
// dono receberia. Nada é enviado daqui.
//
// Para incluir um ramo, copie uma linha de RAMOS. Não coloque preços: a tela é um exemplo.
//   capa/capaTexto: fundo e texto do topo · papel/texto: lista · marca/sobre: botão
//   pede: começo da mensagem · acao: texto do botão · desenho: miolo de um SVG 100x100
(function () {
  'use strict';

  var tela = document.getElementById('tela');
  var campoNome = document.getElementById('sim-nome');
  var campoRamo = document.getElementById('sim-ramo');
  var pedir = document.getElementById('sim-pedir');
  var pedirTexto = document.getElementById('sim-pedir-texto');
  if (!tela || !campoNome || !campoRamo) return;
  var numero = String((((window.PORTFOLIO || {}).contato) || {}).whatsapp || '').replace(/\D/g, '');

  var RAMOS = [
    { id: 'Barbearia', nome: 'Sua barbearia', titulo: 'Seu horário, sem fila.', itens: ['Corte', 'Barba', 'Corte infantil'], acao: 'Pedir horário', pede: 'quero marcar',
      cores: ['#17130f', '#f4e9d4', '#211b15', '#f4e9d4', '#e0a53a', '#17130f'],
      desenho: '<path d="M28 20 66 70M72 20 34 70" stroke="#e0a53a" stroke-width="7" stroke-linecap="round"/><circle cx="28" cy="80" r="11" fill="none" stroke="#f4e9d4" stroke-width="6"/><circle cx="72" cy="80" r="11" fill="none" stroke="#f4e9d4" stroke-width="6"/><circle cx="50" cy="49" r="3.5" fill="#17130f"/>' },
    { id: 'Bar e bebidas', nome: 'Seu bar', titulo: 'Gelada e na sua mão.', itens: ['Cervejas', 'Destilados', 'Gelo e carvão'], acao: 'Montar pedido', pede: 'quero pedir',
      cores: ['#0f3b2e', '#fff3cf', '#fffaf0', '#14251e', '#f2b21b', '#1c1503'],
      desenho: '<path d="M26 34h40v48a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8z" fill="#f2b21b"/><path d="M66 46h8a10 10 0 0 1 10 10v10a10 10 0 0 1-10 10h-8" fill="none" stroke="#fff3cf" stroke-width="6"/><path d="M22 36a10 10 0 0 1 9-15 14 14 0 0 1 26-2 10 10 0 0 1 13 14c0 6-6 7-9 4-3 9-10 8-12 2-5 6-11 4-12-1-6 6-13 4-15-2z" fill="#fffdf4"/><path d="M38 52v26M50 54v24" stroke="#fff3cf" stroke-width="4" stroke-linecap="round" opacity=".75"/>' },
    { id: 'Lanchonete', nome: 'Sua lanchonete', titulo: 'Bateu a fome? Escolhe.', itens: ['Xis da casa', 'Porção de fritas', 'Bebidas'], acao: 'Montar pedido', pede: 'quero pedir',
      cores: ['#ffc83d', '#3a1206', '#fffaf0', '#3a1206', '#c9281c', '#fff'],
      desenho: '<path d="M14 46a36 27 0 0 1 72 0z" fill="#d97a26"/><path d="M12 54q9-9 19 0t19 0 19 0 19 0v7H12z" fill="#4f9b34"/><rect x="13" y="60" width="74" height="12" rx="6" fill="#5b2410"/><path d="M16 60h68l-18 10z" fill="#ffe9a3"/><path d="M15 75h70a14 14 0 0 1-14 13H29a14 14 0 0 1-14-13z" fill="#d97a26"/><g fill="#fff3d1"><ellipse cx="36" cy="33" rx="3" ry="2"/><ellipse cx="50" cy="28" rx="3" ry="2"/><ellipse cx="64" cy="34" rx="3" ry="2"/></g>' },
    { id: 'Pizzaria', nome: 'Sua pizzaria', titulo: 'Hoje é noite de pizza.', itens: ['Calabresa', 'Quatro queijos', 'Meio a meio'], acao: 'Montar pedido', pede: 'quero pedir',
      cores: ['#b3261a', '#fff4e2', '#fffaf3', '#33110b', '#b3261a', '#fff'],
      desenho: '<path d="M10 26Q50 6 90 26L52 94z" fill="#ffd166"/><path d="M10 26Q50 6 90 26l-4 8Q50 17 14 34z" fill="#d98a3a"/><circle cx="40" cy="40" r="7.5" fill="#8f1d12"/><circle cx="64" cy="42" r="7.5" fill="#8f1d12"/><circle cx="52" cy="62" r="7" fill="#8f1d12"/><path d="M50 30q6 1 6 7-7 0-6-7zM42 54q-1-6 5-6 0 6-5 6z" fill="#4f9b34"/>' },
    { id: 'Confeitaria', nome: 'Sua confeitaria', titulo: 'O bolo da sua festa.', itens: ['Bolo sob encomenda', 'Docinhos', 'Tortas'], acao: 'Encomendar', pede: 'quero encomendar', serifa: true,
      cores: ['#f7c6cf', '#54182a', '#fff9f7', '#54182a', '#8c2743', '#fff'],
      desenho: '<path d="M50 10q8 9 0 15-8-6 0-15z" fill="#f29a2e"/><rect x="47" y="24" width="6" height="15" rx="2" fill="#fff"/><rect x="26" y="38" width="48" height="22" rx="5" fill="#fff6f1"/><path d="M26 46q6 9 12 0 6 9 12 0 6 9 12 0 6 9 12 0v-3a5 5 0 0 0-5-5H31a5 5 0 0 0-5 5z" fill="#8c2743"/><rect x="14" y="60" width="72" height="28" rx="5" fill="#fff6f1"/><path d="M14 68q7 10 14.400 0 7.200 10 14.400 0 7.200 10 14.400 0 7.200 10 14.400 0 7.200 10 14.400 0v-3a5 5 0 0 0-5-5H19a5 5 0 0 0-5 5z" fill="#d9637f"/>' },
    { id: 'Oficina', nome: 'Sua oficina', titulo: 'Seu carro em boas mãos.', itens: ['Revisão', 'Freios', 'Troca de óleo'], acao: 'Pedir orçamento', pede: 'quero um orçamento de',
      cores: ['#12305c', '#f1f6ff', '#fff', '#0f1f38', '#f26b1d', '#1d0b00'],
      desenho: '<path d="M8 66q0-14 12-16l10-3 11-15q3-4 8-4h20q6 0 9 5l8 15q8 2 8 12v8H8z" fill="#f26b1d"/><path d="M37 46l9-12q1-2 4-2h6v14zM61 32h8q3 0 4 2l6 12H61z" fill="#d6e6ff"/><circle cx="27" cy="70" r="11" fill="#0a1a33"/><circle cx="27" cy="70" r="4.500" fill="#d6e6ff"/><circle cx="74" cy="70" r="11" fill="#0a1a33"/><circle cx="74" cy="70" r="4.500" fill="#d6e6ff"/>' },
    { id: 'Loja', nome: 'Sua loja', titulo: 'Chegou novidade.', itens: ['Lançamentos', 'Mais pedidos', 'Para presente'], acao: 'Perguntar sobre isso', pede: 'quero saber de',
      cores: ['#d9d0ff', '#1d1440', '#fff', '#1d1440', '#4b2fd0', '#fff'],
      desenho: '<path d="M16 36h68l-5 50a7 7 0 0 1-7 6H28a7 7 0 0 1-7-6z" fill="#4b2fd0"/><path d="M34 46V30a16 16 0 0 1 32 0v16" fill="none" stroke="#1d1440" stroke-width="6" stroke-linecap="round"/><path d="M36 64q14 14 28 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' },
    { id: 'Moda', nome: 'Seu ateliê', titulo: 'Feito para o seu dia.', itens: ['Vestidos de festa', 'Sob medida', 'Ajustes'], acao: 'Falar sobre a peça', pede: 'quero saber de', serifa: true,
      cores: ['#e9dfd3', '#2c211b', '#fffdfa', '#2c211b', '#2c211b', '#fff'],
      desenho: '<path d="M38 14q12 8 24 0l5 20-9 12q18 20 24 46-32 10-64 0 6-26 24-46l-9-12z" fill="#a8483f"/><path d="M42 46h16" stroke="#2c211b" stroke-width="4"/><path d="M48 50q-8 20-12 44M54 50q6 20 10 44" stroke="#8b3730" stroke-width="2.500" fill="none"/>' },
    { id: 'Obras e reparos', nome: 'Seu serviço', titulo: 'Da reforma ao telhado.', itens: ['Pintura', 'Alvenaria', 'Telhado'], acao: 'Pedir orçamento', pede: 'quero um orçamento de',
      cores: ['#f5b81f', '#1f1a0c', '#fffdf6', '#1f1a0c', '#1f1a0c', '#f5b81f'],
      desenho: '<path d="M50 14 92 50H8z" fill="#b5391f"/><rect x="18" y="50" width="64" height="40" fill="#fff8e6"/><rect x="42" y="62" width="17" height="28" fill="#1f1a0c"/><rect x="25" y="58" width="12" height="12" fill="#6fa8c9"/><rect x="64" y="58" width="12" height="12" fill="#6fa8c9"/><path d="M66 18h9v16l-9-8z" fill="#8a2a16"/>' },
    { id: 'Consultório', nome: 'Seu consultório', titulo: 'Cuidado perto de você.', itens: ['Primeira consulta', 'Tratamentos', 'Retorno'], acao: 'Pedir horário', pede: 'quero marcar',
      cores: ['#c8ecea', '#083c42', '#fff', '#083c42', '#0a6b73', '#fff'],
      desenho: '<path d="M50 88C18 66 10 50 12 36a19 19 0 0 1 38-6 19 19 0 0 1 38 6c2 14-6 30-38 52z" fill="#0a6b73"/><path d="M50 40v26M37 53h26" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' },
    { id: 'Entregas', nome: 'Sua entrega', titulo: 'Pediu, saiu.', itens: ['Gás de cozinha', 'Água mineral', 'Repetir pedido'], acao: 'Pedir entrega', pede: 'quero pedir',
      cores: ['#1550c4', '#fff', '#fff', '#0d1f45', '#ffd21f', '#1a1500'],
      desenho: '<rect x="6" y="28" width="52" height="42" rx="5" fill="#ffd21f"/><path d="M58 40h18q4 0 6 3l10 14v13H58z" fill="#fff"/><path d="M64 46h11l7 11H64z" fill="#8fb6ff"/><circle cx="26" cy="74" r="10" fill="#0d1f45"/><circle cx="26" cy="74" r="4" fill="#fff"/><circle cx="74" cy="74" r="10" fill="#0d1f45"/><circle cx="74" cy="74" r="4" fill="#fff"/>' },
    { id: 'Outro ramo', nome: 'Seu negócio', titulo: 'Tudo em um só link.', itens: ['O que eu vendo', 'Horário e endereço', 'Fotos'], acao: 'Chamar', pede: 'quero saber de',
      cores: ['#ffd9cf', '#3b1210', '#fff', '#3b1210', '#c0302f', '#fff'],
      desenho: '<path d="M14 42h72v44a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5z" fill="#fff7f3"/><path d="M12 18h76l6 24a10 10 0 0 1-18 4 12 12 0 0 1-17 0 12 12 0 0 1-18 0 12 12 0 0 1-17 0A10 10 0 0 1 6 42z" fill="#c0302f"/><rect x="24" y="58" width="20" height="33" fill="#3b1210"/><rect x="54" y="58" width="24" height="18" fill="#f2a08f"/>' }
  ];

  var ramo = RAMOS[0], escolhidos = [];

  function el(tag, classe, texto) { var e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; return e; }
  function juntar(lista) { return lista.length < 2 ? lista.join('') : lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1]; }
  function nome() { return campoNome.value.trim().replace(/\s+/g, ' '); }

  // O nome entra sempre como texto (textContent), nunca como HTML.
  function atualizarNome() {
    var n = nome();
    var alvo = tela.querySelector('.tela__topo strong');
    if (alvo) alvo.textContent = n || ramo.nome;
    pedirTexto.textContent = n ? 'Quero esta ideia para ' + n : 'Quero uma ideia para o meu negócio';
    var qual = ramo.id === 'Outro ramo' ? '' : ' (' + ramo.id.toLowerCase() + ')';
    var msg = n ? 'Olá, Samuel! Montei no seu site a ideia para ' + n + qual + '. Quero ver a página completa.'
      : 'Olá, Samuel! Quero uma ideia de site para o meu negócio' + qual + '.';
    if (numero) pedir.href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(msg);
  }

  function rotulo(botao) { botao.textContent = escolhidos.length ? ramo.acao + ' (' + escolhidos.length + ')' : ramo.acao; }

  function desenharTela() {
    escolhidos = [];
    tela.textContent = '';
    tela.classList.toggle('tela--serifa', !!ramo.serifa);
    ['capa', 'capa-texto', 'papel', 'texto', 'marca', 'sobre'].forEach(function (v, i) { tela.style.setProperty('--' + v, ramo.cores[i]); });

    var topo = el('div', 'tela__topo');
    topo.appendChild(el('strong'));
    var capa = el('div', 'tela__capa');
    capa.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true" fill="none">' + ramo.desenho + '</svg>';
    capa.insertBefore(el('p', 'tela__titulo', ramo.titulo), capa.firstChild);
    var lista = el('div', 'tela__lista');
    var enviar = el('button', 'tela__enviar');
    enviar.type = 'button';
    ramo.itens.forEach(function (item) {
      var b = el('button', 'tela__item', item);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      var marca = el('i', '', '+');
      marca.setAttribute('aria-hidden', 'true');
      b.appendChild(marca);
      b.addEventListener('click', function () {
        var i = escolhidos.indexOf(item);
        if (i < 0) escolhidos.push(item); else escolhidos.splice(i, 1);
        b.setAttribute('aria-pressed', String(i < 0));
        marca.textContent = i < 0 ? '✓' : '+';
        rotulo(enviar);
      });
      lista.appendChild(b);
    });
    enviar.addEventListener('click', mostrarPedido);
    rotulo(enviar);
    [topo, capa, lista, enviar].forEach(function (parte) { tela.appendChild(parte); });
    atualizarNome();
  }

  function mostrarPedido() {
    var itens = ramo.itens.filter(function (i) { return escolhidos.indexOf(i) >= 0; });
    if (!itens.length) itens = [ramo.itens[0]];
    var r = el('div', 'recebido');
    var volta = el('button', 'tela__enviar', 'Voltar ao site');
    volta.type = 'button';
    volta.addEventListener('click', function () { desenharTela(); tela.querySelector('.tela__item').focus({ preventScroll: true }); });
    r.appendChild(el('p', 'recebido__topo', 'Novo cliente'));
    r.appendChild(el('p', 'recebido__fala', 'Olá! Vi no site e ' + ramo.pede + ': ' + juntar(itens) + '.'));
    r.appendChild(el('p', 'recebido__fim', 'É assim que chega para você.'));
    r.appendChild(volta);
    Array.prototype.forEach.call(tela.children, function (f) { f.inert = true; });
    tela.appendChild(r);
    volta.focus({ preventScroll: true });
  }

  RAMOS.forEach(function (r) { campoRamo.appendChild(new Option(r.id, r.id)); });
  // no celular o aparelho fica abaixo dos campos: leva a pessoa até ele
  function irAoAparelho() {
    var palco = tela.closest('.palco');
    if (palco.getBoundingClientRect().bottom > innerHeight) palco.scrollIntoView({ block: 'start' });
  }
  function trocarRamo() {
    ramo = RAMOS[campoRamo.selectedIndex] || RAMOS[0];
    desenharTela();
    document.dispatchEvent(new CustomEvent('simulador:mudou', { detail: 'ramo' }));
    irAoAparelho();
  }
  campoRamo.addEventListener('change', trocarRamo);
  campoNome.addEventListener('input', function () {
    if (tela.querySelector('.recebido')) desenharTela();
    atualizarNome();
    document.dispatchEvent(new CustomEvent('simulador:mudou', { detail: 'nome' }));
  });
  document.getElementById('simulador').addEventListener('submit', function (e) { e.preventDefault(); campoNome.blur(); irAoAparelho(); });
  desenharTela();
})();
