// Liga as escolhas do formulário à mesa 3D, ao total e à mensagem do pedido.
(function () {
  'use strict';
  var F = window.FESTA, $ = function (id) { return document.getElementById(id); };
  var form = $('pedido'), palco = document.querySelector('.palco'), tela = $('mesa'), data = $('data'), painel = $('painel');
  var versao = (document.currentScript.src.split('?')[1] || '');
  var parada = palco.querySelector('img'), cena = null, visivel = false, espera = 0;
  var reais = function (v) { return 'R$ ' + (v % 1 ? v.toFixed(2).replace('.', ',') : v); };
  var kit = function () { return F.kits[form.elements.kit.value]; };
  var texto = function () { return painel.value.replace(/\s+/g, ' ').trim(); };

  function resumo() {
    var k = kit(), n = k.itens.length;
    if (!cena) parada.src = 'img/kit-' + form.elements.kit.value + '.webp';
    $('total').textContent = reais(k.preco);
    $('sinal').textContent = 'Reserva: ' + reais(k.preco * F.reserva);
    $('vem').textContent = 'Vem com ' + k.itens.slice(0, n - 1).join(', ').toLowerCase().replace(/mdf/g, 'MDF') + ' e ' + k.itens[n - 1].toLowerCase().replace('mdf', 'MDF') + '.';
    $('barra-texto').textContent = k.nome + ', ' + reais(k.preco);
  }
  function mensagem() {
    var k = kit(), d = data.value.split('-').reverse().join('/');
    return ['Olá! Quero reservar uma festa.', '', k.nome, 'Balões: ' + form.elements.baloes.value, 'Painel: ' + (texto() || 'quero combinar'), 'Data da festa: ' + d, '', 'Total: ' + reais(k.preco), 'Reserva (30%): ' + reais(k.preco * F.reserva), '', 'Essa data está disponível?'].join('\n');
  }
  function hoje() { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  function conferirData() {
    var e = !data.value ? 'Escolha a data da festa.' : data.value < hoje() ? 'Essa data já passou. Escolha outra.' : '';
    $('erro-data').textContent = e; data.setAttribute('aria-invalid', String(!!e)); return !e;
  }

  data.min = hoje();
  form.querySelector('.fechar .botao').hidden = false;
  form.addEventListener('change', function (e) {
    if (e.target.name === 'kit') { resumo(); if (cena) cena.kit(e.target.value); }
    if (e.target.name === 'baloes' && cena) cena.cores(F.baloes[e.target.value]);
    if (e.target === data && data.value) conferirData();
  });
  painel.addEventListener('input', function () { clearTimeout(espera); espera = setTimeout(function () { if (cena) cena.painel(texto()); }, 90); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!conferirData()) { data.focus(); return; }
    if (cena) cena.festejar(F.baloes[form.elements.baloes.value].map(function (c) { return c.cor; }).concat('#ffffff'));
    if (F.modo === 'site') { window.open('https://api.whatsapp.com/send?phone=' + F.whatsapp + '&text=' + encodeURIComponent(mensagem()), '_blank', 'noopener'); return; }
    $('mensagem').textContent = mensagem();
    setTimeout(function () { $('chegada').showModal(); }, cena ? 900 : 0); // deixa o confete aparecer
  });
  $('falar').href = 'https://api.whatsapp.com/send?phone=' + F.samuel + '&text=' + encodeURIComponent('Oi, Samuel! Vi a ideia do site da Festa na Mesa.');
  $('voltar').addEventListener('click', function () { $('chegada').close(); });
  document.querySelectorAll('[data-kit]').forEach(function (a) {
    a.addEventListener('click', function () { form.elements.kit.value = a.dataset.kit; resumo(); if (cena) cena.kit(a.dataset.kit); });
  });
  resumo();

  // barra do celular: só depois que a montagem sai da tela
  new IntersectionObserver(function (e) { $('barra').hidden = e[0].isIntersecting; }).observe(document.querySelector('.montar'));
  new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; if (cena) cena.ativa(visivel); }).observe(palco);
  tela.addEventListener('pointerdown', function () { palco.classList.add('girou'); });

  // a cena é um extra: sem WebGL, fica a imagem parada
  Promise.all([import('./mesa.js?' + versao), document.fonts.load('60px "Titulo Festa"')]).then(function (r) {
    var c = r[0].criar(tela, { calmo: matchMedia('(prefers-reduced-motion: reduce)').matches });
    c.painel(texto()); c.cores(F.baloes[form.elements.baloes.value]); c.kit(form.elements.kit.value);
    cena = c; palco.classList.add('viva'); cena.ativa(visivel);
  }).catch(function () { palco.classList.add('sem-3d'); });
})();
