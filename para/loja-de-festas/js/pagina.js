(function () {
  'use strict';
  var F = window.FESTA, $ = function (s) { return document.querySelector(s); }, todos = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!calmo) {
    document.documentElement.classList.add('vivo'); // liga os trechos que dependem da rolagem
    window.criarFilme($('#filme'), F.quadros);

    // temas: cada imagem cobre a anterior conforme a página desce
    var temas = $('#temas'), fotos = todos('.temas__fotos img'), nomes = todos('.temas__nomes li');
    var linha = $('.passos ol'), pecas = $('.carro > img');
    var rolar = function () {
      var r = temas.getBoundingClientRect(), h = innerHeight;
      if (r.top < h && r.bottom > 0) {
        var x = Math.max(0, Math.min(1, -r.top / (r.height - h))) * (fotos.length - 1), n = Math.round(x);
        fotos.forEach(function (f, i) { if (i) { var k = Math.max(0, Math.min(1, (x - i + .7) / .55)); f.style.clipPath = 'circle(' + (k * 78).toFixed(1) + '% at 38% 40%)'; f.style.visibility = k ? 'visible' : 'hidden'; } });
        nomes.forEach(function (l, i) { l.classList.toggle('agora', i === n); });
        temas.style.setProperty('--fundo', nomes[n].dataset.fundo);
      }
      // no celular, a foto das peças desliza para o lado e mostra tudo
      var g = pecas.getBoundingClientRect();
      pecas.style.setProperty('--x', (Math.max(0, Math.min(1, (h * .75 - g.top) / (h * .85))) * 100).toFixed(1) + '%');
      var q = linha.getBoundingClientRect();
      linha.style.setProperty('--anda', Math.max(0, Math.min(1, (h * .7 - q.top) / q.height)).toFixed(3));
    };
    addEventListener('scroll', rolar, { passive: true }); addEventListener('resize', rolar); rolar();

    var ver = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    todos('.surge').forEach(function (e) { ver.observe(e); });
  }

  // reserva: kit, data e tema viram uma mensagem só
  var caixa = $('#reserva'), form = $('#pedido'), chegada = $('#chegada'), data = form.elements.data;
  var escolhido = function () { return form.querySelector('[name=kit]:checked'); };
  var hoje = function () { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  function sinal() { var p = +escolhido().dataset.preco; $('#sinal').textContent = 'Reserva de 30%: R$ ' + p * F.reserva / 100 + '. A loja confirma a data antes do pagamento.'; }
  function conferir() {
    var e = !data.value ? 'Escolha a data da festa.' : data.value < hoje() ? 'Essa data já passou. Escolha outra.' : '';
    $('#erro-data').textContent = e; data.setAttribute('aria-invalid', String(!!e)); return !e;
  }
  function mensagem() {
    var k = escolhido(), p = +k.dataset.preco, tema = form.elements.tema.value.trim();
    return ['Olá! Quero reservar uma festa.', '', k.value + ': R$ ' + p, 'Data da festa: ' + data.value.split('-').reverse().join('/'), 'Tema: ' + (tema || 'quero combinar'), 'Reserva (30%): R$ ' + p * F.reserva / 100, '', 'Essa data está disponível?'].join('\n');
  }
  todos('[data-kit]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      todos('#pedido [name=kit]').forEach(function (r) { if (r.value === a.dataset.kit) r.checked = true; });
      form.hidden = false; chegada.hidden = true; data.min = hoje(); sinal(); caixa.showModal();
    });
  });
  form.addEventListener('change', function (e) { sinal(); if (e.target === data && data.value) conferir(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!conferir()) { data.focus(); return; }
    if (F.modo === 'site') { window.open('https://api.whatsapp.com/send?phone=' + F.whatsapp + '&text=' + encodeURIComponent(mensagem()), '_blank', 'noopener'); caixa.close(); return; }
    $('#mensagem').textContent = mensagem(); form.hidden = true; chegada.hidden = false; chegada.querySelector('h2').focus();
  });
  todos('[data-fecha]').forEach(function (b) { b.addEventListener('click', function () { caixa.close(); }); });
  todos('[data-falar]').forEach(function (a) { a.href = 'https://api.whatsapp.com/send?phone=' + F.samuel + '&text=' + encodeURIComponent('Oi, Samuel! Vi a demonstração do site para loja de festas e quero conversar.'); });

  // barra do celular: some na abertura e no fim, onde já existe um botão
  var barra = $('#barra'), perto = new Set();
  new IntersectionObserver(function (l) { l.forEach(function (e) { perto[e.isIntersecting ? 'add' : 'delete'](e.target); }); barra.classList.toggle('mostra', !perto.size); }).observe($('.abertura'));
  var ob = new IntersectionObserver(function (l) { l.forEach(function (e) { perto[e.isIntersecting ? 'add' : 'delete'](e.target); }); barra.classList.toggle('mostra', !perto.size); });
  ob.observe($('.fim')); ob.observe($('#loja')); ob.observe($('#filme')); ob.observe($('#kits'));
})();
