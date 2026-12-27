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

  // reserva pelo WhatsApp
  var caixa = $('#chegada');
  todos('[data-kit]').forEach(function (a) {
    var t = a.dataset.kit ? 'Olá! Quero reservar o ' + a.dataset.kit + '. Quais datas estão disponíveis?' : 'Olá! Quero fazer uma festa e gostaria de saber quais datas estão disponíveis.';
    if (F.modo === 'site') { a.href = 'https://api.whatsapp.com/send?phone=' + F.whatsapp + '&text=' + encodeURIComponent(t); a.target = '_blank'; a.rel = 'noopener'; return; }
    a.addEventListener('click', function (e) { e.preventDefault(); $('#mensagem').textContent = t; caixa.showModal(); });
  });
  $('#falar').href = 'https://api.whatsapp.com/send?phone=' + F.samuel + '&text=' + encodeURIComponent('Oi, Samuel! Vi a ideia do site da Festa na Mesa.');
  $('#voltar').addEventListener('click', function () { caixa.close(); });

  // barra do celular: some na abertura e no fim, onde já existe um botão
  var barra = $('#barra'), perto = new Set();
  new IntersectionObserver(function (l) { l.forEach(function (e) { perto[e.isIntersecting ? 'add' : 'delete'](e.target); }); barra.classList.toggle('mostra', !perto.size); }).observe($('.abertura'));
  var ob = new IntersectionObserver(function (l) { l.forEach(function (e) { perto[e.isIntersecting ? 'add' : 'delete'](e.target); }); barra.classList.toggle('mostra', !perto.size); });
  ob.observe($('.fim')); ob.observe($('#filme')); ob.observe($('#kits'));
})();
