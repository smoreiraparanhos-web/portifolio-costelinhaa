// Loja de luz: liga a rolagem da página à cena 3D (js/cena-loja.js).
// A cena e a biblioteca só são baixadas quando a seção se aproxima. Sem WebGL ou
// sem JavaScript, fica a imagem assets/img/loja-de-luz.webp.
(function () {
  'use strict';
  var secao = document.getElementById('loja');
  if (!secao || !('IntersectionObserver' in window)) return;
  var tela = secao.querySelector('canvas');
  var frases = secao.querySelectorAll('h2 span');
  var botao = document.getElementById('loja-pedido');
  var recebidos = document.getElementById('loja-recebidos');
  var nome = document.getElementById('sim-nome'), ramo = document.getElementById('sim-ramo');
  var versao = (document.currentScript.src.split('?')[1] || '');
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cena = null, total = 0, visivel = false;

  function progresso() {
    if (calmo) return 1;
    var r = secao.getBoundingClientRect();
    return Math.max(0, Math.min(1, (innerHeight * .55 - r.top) / (r.height - innerHeight * .45)));
  }
  function rolar() {
    var p = progresso();
    frases.forEach(function (f, i) { f.classList.toggle('acesa', p >= [.05, .34, .66][i]); });
    if (cena) { cena.progresso(p); botao.hidden = p < .62; } // só com a loja de pé
  }
  function identidade() { if (cena) cena.identidade((nome && nome.value.trim()) || 'Sua loja', ramo ? ramo.value : ''); }
  function pedido() {
    if (!cena) return;
    cena.pedido();
    total++;
    recebidos.textContent = total === 1 ? '1 pedido na loja' : total + ' pedidos na loja';
  }

  new IntersectionObserver(function (e, obs) {
    if (!e[0].isIntersecting) return;
    obs.disconnect();
    import('./cena-loja.js?' + versao).then(function (m) {
      cena = m.criar(tela, { calmo: calmo, aoTocar: pedido });
      secao.classList.add('viva');
      identidade(); rolar(); cena.ativa(visivel);
    }).catch(function () { /* fica a imagem */ });
  }, { rootMargin: '60% 0px' }).observe(secao);

  new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; if (cena) cena.ativa(visivel); }).observe(secao);
  addEventListener('scroll', rolar, { passive: true });
  addEventListener('resize', rolar);
  document.addEventListener('simulador:mudou', identidade);
  botao.addEventListener('click', pedido);
  rolar();
})();
