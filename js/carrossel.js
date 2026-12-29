// Projetos em ciclo contínuo: depois do último vem o primeiro, sem espaço vazio.
// `pos` é a posição (com fração) do projeto no centro; cada cartão calcula a menor
// distância até ela no círculo e o CSS transforma essa distância em profundidade:
//   --x posição, --giro giro, --z profundidade, --luz brilho da tela
//   --tx e --vis texto, que anda mais rápido que a tela (paralaxe)
// O fundo é a própria imagem do projeto, borrada. Sem este arquivo, a lista rola normalmente.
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
  var ESPERA = 4200, DURACAO = 950;

  // título em letras, para entrarem uma a uma; o leitor de tela recebe o nome inteiro
  cartoes.forEach(function (c) {
    var h = c.querySelector('h3'), nome = h.textContent;
    h.setAttribute('aria-label', nome);
    h.textContent = '';
    nome.split(' ').forEach(function (palavra, p, todas) {
      var bloco = document.createElement('span');
      bloco.setAttribute('aria-hidden', 'true');
      Array.from(palavra).forEach(function (letra) {
        var i = document.createElement('i');
        i.textContent = letra;
        i.style.setProperty('--n', h.querySelectorAll('i').length + bloco.children.length);
        bloco.appendChild(i);
      });
      h.appendChild(bloco);
      if (p < todas.length - 1) h.appendChild(document.createTextNode(' '));
    });
  });
  var fundos = cartoes.map(function (c) {
    var f = document.createElement('i');
    f.style.backgroundImage = 'url("assets/projetos/' + c.dataset.projeto + '/fundo.webp")';
    document.getElementById('fundos').appendChild(f);
    return f;
  });

  var pos = 0, atual = -1, largura = 1;
  var quadro = 0, relogio = 0;
  var arraste = null, arrastou = false, sobre = false, foco = false, naTela = false, parado = false;

  function circular(n) { return ((n % total) + total) % total; }
  function distancia(i) { return circular(i - pos + total / 2) - total / 2; }

  function desenhar() {
    cartoes.forEach(function (c, i) {
      var d = distancia(i);
      var perto = Math.max(-1, Math.min(1, d)), longe = Math.abs(d);
      var e = c.style;
      e.setProperty('--x', (d * largura * 1.17).toFixed(1) + 'px');
      e.setProperty('--giro', (perto * -34).toFixed(2) + 'deg');
      e.setProperty('--z', (-Math.min(longe, 2) * 150).toFixed(1) + 'px');
      e.setProperty('--luz', Math.max(0, 1 - longe * .5).toFixed(3));
      e.setProperty('--desliza', (perto * 9).toFixed(2) + '%');
      e.setProperty('--tx', (d * largura * 1.5).toFixed(1) + 'px');
      e.setProperty('--vis', Math.max(0, 1 - longe * 2.4).toFixed(3));
      e.zIndex = 20 - Math.round(longe * 2);
      e.setProperty('--some', Math.max(0, Math.min(1, (1.75 - longe) / .6)).toFixed(3)); // só três à vista
      e.visibility = longe > 1.75 ? 'hidden' : '';
      fundos[i].style.opacity = Math.max(0, 1 - longe).toFixed(3);
    });
    var novo = circular(Math.round(pos));
    if (novo === atual) return;
    atual = novo;
    cartoes.forEach(function (c, i) { c.classList.toggle('atual', i === atual); });
    botoes.forEach(function (b, i) { if (i === atual) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    contador.textContent = (atual + 1) + ' de ' + total;
  }
  function medir() {
    largura = cartoes[0].offsetWidth;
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

  /* a tela da frente inclina na direção do mouse */
  trilho.addEventListener('pointermove', function (e) {
    if (calmo || e.pointerType !== 'mouse') return;
    var r = trilho.getBoundingClientRect();
    trilho.style.setProperty('--my', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    trilho.style.setProperty('--mx', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  trilho.addEventListener('pointerleave', function () { trilho.style.setProperty('--my', 0); trilho.style.setProperty('--mx', 0); });

  /* tocar em uma tela do lado traz ela para o centro */
  trilho.addEventListener('click', function (e) {
    var c = e.target.closest('.projeto');
    if (c && !arrastou && !e.target.closest('a')) irPara(cartoes.indexOf(c));
  });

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
    // baixa as imagens bem antes de a seção aparecer, para nenhuma tela chegar escura
    var antes = new IntersectionObserver(function (e) {
      if (!e[e.length - 1].isIntersecting) return;
      antes.disconnect();
      cartoes.forEach(function (c) { c.querySelector('img').loading = 'eager'; });
    }, { rootMargin: '1800px 0px' });
    antes.observe(trilho);
    new IntersectionObserver(function (e) { naTela = e[e.length - 1].isIntersecting; desenhar(); agendar(); }, { threshold: .25 }).observe(trilho);
  } else { naTela = true; }
  medir();
  agendar();
})();
