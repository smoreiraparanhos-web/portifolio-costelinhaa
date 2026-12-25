// Projetos em ciclo contínuo: depois do último vem o primeiro, sem espaço vazio.
// `pos` é a posição (com fração) do projeto no centro; cada cartão calcula a menor
// distância até ela no círculo. Sem este arquivo, a lista rola normalmente.
(function () {
  'use strict';

  var trilho = document.getElementById('trilho');
  var controles = document.getElementById('controles');
  if (!trilho || !controles) return;
  var lista = function (s, r) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
  var cartoes = lista('.projeto', trilho);
  var pontos = document.getElementById('pontos');
  var contador = document.getElementById('contador');
  var pausar = document.getElementById('pausar');
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var total = cartoes.length;
  var ESPERA = 3200, DURACAO = 950;

  var pos = 0, atual = -1, largura = 1;
  var quadro = 0, relogio = 0;
  var arraste = null, arrastou = false, sobre = false, foco = false, naTela = false, parado = false;

  function circular(n) { return ((n % total) + total) % total; }
  function distancia(i) { return circular(i - pos + total / 2) - total / 2; }

  function desenhar() {
    cartoes.forEach(function (c, i) {
      var d = distancia(i);
      var lim = Math.max(-1.6, Math.min(1.6, d));
      c.style.setProperty('--x', (d * largura).toFixed(2) + 'px');
      c.style.setProperty('--giro', (lim * -14).toFixed(2) + 'deg');
      c.style.setProperty('--escala', (1 - Math.min(Math.abs(lim), 1.2) * .07).toFixed(3));
      if (naTela && Math.abs(d) < 4) c.querySelector('img').loading = 'eager'; // pronto antes de entrar
    });
    var novo = circular(Math.round(pos));
    if (novo === atual) return;
    atual = novo;
    cartoes.forEach(function (c, i) { c.classList.toggle('atual', i === atual); });
    botoes.forEach(function (b, i) { if (i === atual) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    contador.textContent = (atual + 1) + ' de ' + total;
  }
  function medir() {
    largura = cartoes[0].offsetWidth + (parseFloat(getComputedStyle(trilho).columnGap) || 20);
    desenhar();
  }

  function mover(destino, duracao, suave) {
    cancelAnimationFrame(quadro);
    clearTimeout(relogio);
    var de = pos, inicio = performance.now();
    if (calmo || !duracao) { pos = circular(destino); desenhar(); agendar(); return; }
    (function passo(agora) {
      var t = Math.max(0, Math.min(1, (agora - inicio) / duracao));
      var e = suave ? (t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2) : 1 - Math.pow(1 - t, 3);
      pos = de + (destino - de) * e;
      if (t < 1) { desenhar(); quadro = requestAnimationFrame(passo); return; }
      pos = circular(destino);
      desenhar();
      agendar();
    })(inicio);
  }
  function andar(n) { mover(Math.round(pos) + n, 600); }
  function irPara(i) { mover(pos + distancia(i), 700); }

  /* passagem automática: só com o carrossel à vista e ninguém mexendo nele */
  function agendar() {
    clearTimeout(relogio);
    if (calmo || parado || sobre || foco || arraste || !naTela || document.hidden) return;
    relogio = setTimeout(function () { mover(Math.round(pos) + 1, DURACAO, true); }, ESPERA);
  }

  /* pontos e botões */
  var botoes = cartoes.map(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Projeto ' + (i + 1) + ': ' + c.querySelector('h3').textContent);
    b.addEventListener('click', function () { irPara(i); });
    pontos.appendChild(b);
    return b;
  });
  lista('[data-dir]', controles).forEach(function (b) { b.addEventListener('click', function () { andar(Number(b.dataset.dir)); }); });
  pausar.addEventListener('click', function () {
    parado = !parado;
    pausar.classList.toggle('parado', parado);
    pausar.setAttribute('aria-label', parado ? 'Retomar a passagem automática' : 'Pausar a passagem automática');
    agendar();
  });
  pausar.hidden = calmo;
  controles.hidden = false;
  trilho.classList.add('em-ciclo');

  /* arrastar com o mouse ou o dedo */
  trilho.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    cancelAnimationFrame(quadro);
    clearTimeout(relogio);
    arrastou = false;
    arraste = { id: e.pointerId, x0: e.clientX, x: e.clientX, t: e.timeStamp, v: 0 };
  });
  trilho.addEventListener('pointermove', function (e) {
    if (!arraste || e.pointerId !== arraste.id) return;
    if (!arrastou) {
      if (Math.abs(e.clientX - arraste.x0) < 6) return;
      arrastou = true;
      arraste.x = e.clientX;
      trilho.setPointerCapture(e.pointerId); // só depois de andar, para não roubar o clique do link
      trilho.classList.add('agarrado');
    }
    var d = (arraste.x - e.clientX) / largura;
    arraste.v = arraste.v * .6 + d / Math.max(1, e.timeStamp - arraste.t) * .4;
    pos += d;
    arraste.x = e.clientX;
    arraste.t = e.timeStamp;
    desenhar();
  });
  function soltar(e) {
    if (!arraste || e.pointerId !== arraste.id) return;
    var v = e.timeStamp - arraste.t > 90 ? 0 : arraste.v;
    arraste = null;
    trilho.classList.remove('agarrado');
    mover(Math.round(pos + Math.max(-1.5, Math.min(1.5, v * 220))), 550);
  }
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  trilho.addEventListener('click', function (e) { if (arrastou) { e.preventDefault(); arrastou = false; } }, true);
  trilho.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* rolagem lateral do touchpad */
  var fimRoda = 0;
  trilho.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    cancelAnimationFrame(quadro);
    clearTimeout(relogio);
    pos += e.deltaX / largura;
    desenhar();
    clearTimeout(fimRoda);
    fimRoda = setTimeout(function () { mover(Math.round(pos), 400); }, 120);
  }, { passive: false });

  /* teclado e foco: o cartão que recebe foco vai para o centro */
  trilho.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    andar(e.key === 'ArrowRight' ? 1 : -1);
  });
  trilho.addEventListener('focusin', function (e) {
    foco = e.target.matches(':focus-visible');
    clearTimeout(relogio);
    var i = cartoes.indexOf(e.target.closest('.projeto'));
    if (foco && i >= 0) irPara(i);
  });
  trilho.addEventListener('focusout', function () { foco = false; agendar(); });
  trilho.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { sobre = true; clearTimeout(relogio); } });
  trilho.addEventListener('pointerleave', function () { sobre = false; agendar(); });
  document.addEventListener('visibilitychange', agendar);
  addEventListener('resize', medir);

  /* escolha de ramo (js/ramos.js): mostra o exemplo e para a passagem automática */
  document.addEventListener('ramo:escolhido', function (e) {
    var i = cartoes.findIndex(function (c) { return c.dataset.projeto === e.detail; });
    if (i < 0) return;
    if (!parado) pausar.click();
    irPara(i);
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { naTela = e[e.length - 1].isIntersecting; desenhar(); agendar(); }, { threshold: .25 }).observe(trilho);
  } else { naTela = true; }
  medir();
  agendar();
})();
