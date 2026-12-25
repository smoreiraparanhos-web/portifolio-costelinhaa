// Comportamento da página. Todo o conteúdo é legível sem este arquivo.
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var temObservador = 'IntersectionObserver' in window;
  var c = (window.PORTFOLIO && window.PORTFOLIO.contato) || {};

  var ano = $('#ano');
  if (ano) ano.textContent = String(new Date().getFullYear());

  /* ---------- menu das telas pequenas ---------- */
  var menu = $('#menu');
  var botaoMenu = $('#abrir-menu');
  if (menu && botaoMenu) {
    var alternar = function (abrir) {
      menu.classList.toggle('aberto', abrir);
      botaoMenu.setAttribute('aria-expanded', String(abrir));
    };
    var aberto = function () { return menu.classList.contains('aberto'); };
    botaoMenu.addEventListener('click', function () { alternar(!aberto()); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) alternar(false); });
    document.addEventListener('click', function (e) { if (aberto() && !e.target.closest('.topo')) alternar(false); });
    document.addEventListener('focusin', function (e) { if (aberto() && !e.target.closest('.topo')) alternar(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto()) { alternar(false); botaoMenu.focus(); } });
  }

  /* ---------- faixa de progresso ---------- */
  var barra = $('#progresso');
  var agendado = false;
  function progresso() {
    agendado = false;
    var max = document.documentElement.scrollHeight - innerHeight;
    barra.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
  }
  if (barra) {
    addEventListener('scroll', function () { if (!agendado) { agendado = true; requestAnimationFrame(progresso); } }, { passive: true });
    progresso();
  }

  /* ---------- entrada suave e terminal ---------- */
  var revelar = $$('[data-revela]');
  function mostrar(el) {
    el.classList.add('visto');
    if (el.classList.contains('terminal') && !calmo) {
      $$('li', el).forEach(function (li, i) { li.style.transitionDelay = (i * 280) + 'ms'; });
    }
  }
  if (temObservador) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) { mostrar(e.target); obs.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    revelar.forEach(function (el) { obs.observe(el); });
  } else {
    revelar.forEach(mostrar);
  }

  /* ---------- cartão de acesso: inclina com o mouse ---------- */
  var cartao = $('#cartao-acesso');
  if (cartao && !calmo && matchMedia('(hover: hover)').matches) {
    var palco = cartao.parentNode;
    palco.addEventListener('pointermove', function (e) {
      var r = palco.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5;
      var y = (e.clientY - r.top) / r.height - .5;
      cartao.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg');
      cartao.style.setProperty('--rx', (y * -12).toFixed(2) + 'deg');
    });
    palco.addEventListener('pointerleave', function () {
      cartao.style.setProperty('--ry', '0deg');
      cartao.style.setProperty('--rx', '0deg');
    });
  }

  /* ---------- carrossel de projetos ---------- */
  var trilho = $('#trilho');
  var controles = $('#controles');
  if (trilho && controles) {
    var cartoes = $$('.projeto', trilho);
    var pontos = $('#pontos');
    var contador = $('#contador');
    var ant = $('[data-dir="-1"]', controles);
    var prox = $('[data-dir="1"]', controles);
    var atual = 0;
    cartoes.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Projeto ' + (i + 1) + ': ' + $('h3', p).textContent);
      b.addEventListener('click', function () { irPara(i); });
      pontos.appendChild(b);
    });
    var botoes = $$('button', pontos);
    controles.hidden = false;

    function irPara(i) {
      i = Math.max(0, Math.min(cartoes.length - 1, i));
      var p = cartoes[i];
      trilho.scrollTo({ left: p.offsetLeft - (trilho.clientWidth - p.offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth' });
    }
    function atualizar() {
      var meio = trilho.scrollLeft + trilho.clientWidth / 2;
      var melhor = 0, menor = Infinity;
      cartoes.forEach(function (p, i) {
        var centro = p.offsetLeft + p.offsetWidth / 2;
        var d = (centro - meio) / (p.offsetWidth + 24);
        if (Math.abs(d) < menor) { menor = Math.abs(d); melhor = i; }
        if (!calmo) {
          var lim = Math.max(-1.6, Math.min(1.6, d));
          p.style.setProperty('--giro', (lim * -14).toFixed(2) + 'deg');
          p.style.setProperty('--escala', (1 - Math.min(Math.abs(lim), 1.2) * .07).toFixed(3));
        }
      });
      atual = melhor;
      cartoes.forEach(function (p, i) { p.classList.toggle('atual', i === atual); });
      botoes.forEach(function (b, i) { if (i === atual) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      contador.textContent = (atual + 1) + ' de ' + cartoes.length;
      ant.disabled = atual === 0;
      prox.disabled = atual === cartoes.length - 1;
    }
    var pedido = false;
    trilho.addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(function () { pedido = false; atualizar(); }); } }, { passive: true });
    addEventListener('resize', atualizar);
    ant.addEventListener('click', function () { irPara(atual - 1); });
    prox.addEventListener('click', function () { irPara(atual + 1); });
    trilho.addEventListener('keydown', function (e) {
      if (e.target !== trilho) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); irPara(atual + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(atual - 1); }
    });
    atualizar();
    // No computador, começa com um cartão de cada lado do primeiro destaque
    if (trilho.clientWidth >= 900) {
      var p1 = cartoes[1];
      trilho.scrollLeft = p1.offsetLeft - (trilho.clientWidth - p1.offsetWidth) / 2;
      atualizar();
    }
  }

  /* ---------- barra fixa do celular: aparece depois da apresentação ---------- */
  var barraCel = $('#barra-celular');
  var inicio = $('#inicio');
  var contato = $('#contato');
  if (barraCel && inicio && temObservador) {
    var foraInicio = false, noContato = false;
    var aplicar = function () { barraCel.classList.toggle('visivel', foraInicio && !noContato); };
    new IntersectionObserver(function (e) { foraInicio = !e[0].isIntersecting; aplicar(); }, { rootMargin: '-40% 0px 0px 0px' }).observe(inicio);
    if (contato) new IntersectionObserver(function (e) { noContato = e[0].isIntersecting; aplicar(); }).observe(contato);
  }

  /* ---------- contato (js/dados.js) ---------- */
  var msg = c.mensagem || '';
  var numero = String(c.whatsapp || '').replace(/\D/g, '');
  var email = String(c.email || '').trim();
  var github = String(c.github || '').trim();
  var linkWpp = numero ? 'https://wa.me/' + numero + (msg ? '?text=' + encodeURIComponent(msg) : '') : '';
  var telefone = numero.length >= 12 ? '(' + numero.slice(2, 4) + ') ' + numero.slice(4, numero.length - 4) + '-' + numero.slice(-4) : numero;
  var icones = {
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c.3 2.3 2.4 4.4 4.7 4.7l1.1-1.2-1.6-.9-.8.6c-.8-.4-1.5-1.1-1.9-1.9l.6-.8-.9-1.6z"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/>',
    github: '<path d="M9 19c-4 1.3-4-2-6-2.5M15 22v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 3.8 5.4 4.1 5.4 4.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 10.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22"/>'
  };
  function el(tag, cls, texto) { var e = document.createElement(tag); if (cls) e.className = cls; if (texto) e.textContent = texto; return e; }
  function novaAba(a) { a.target = '_blank'; a.rel = 'noopener'; a.appendChild(el('span', 'sr', ' (abre em nova aba)')); }

  var canais = $('#canais');
  function canal(icone, texto, href, externo) {
    var li = el('li');
    var a = el('a');
    a.href = href;
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icones[icone] + '</svg>';
    a.appendChild(el('span', '', texto));
    if (externo) novaAba(a);
    li.appendChild(a);
    canais.appendChild(li);
  }
  if (canais) {
    if (numero) canal('whatsapp', telefone, linkWpp, true);
    if (email) canal('email', email, 'mailto:' + email, false);
    if (github) canal('github', 'GitHub', 'https://github.com/' + github, true);
  }

  var duvida = $('#botao-duvida');
  if (duvida && linkWpp) {
    var b = el('a', 'botao botao--contorno botao--pequeno', 'Perguntar pelo WhatsApp');
    b.href = linkWpp;
    novaAba(b);
    duvida.appendChild(b);
  }

  var formulario = $('#formulario');
  if (formulario) {
    var aviso = $('#formulario-aviso');
    if (!numero && email) {
      $('button[type="submit"]', formulario).textContent = 'Continuar no e-mail';
      $('#formulario-nota').textContent = 'Nada é enviado por aqui: o formulário abre o seu e-mail com a mensagem pronta para você conferir e enviar.';
    }
    if (!numero && !email) formulario.hidden = true;
    formulario.addEventListener('submit', function (e) {
      e.preventDefault();
      var nome = formulario.nome.value.trim();
      var negocio = formulario.negocio.value.trim();
      var tipo = formulario.tipo.value;
      var texto = formulario.mensagem.value.trim();
      formulario.nome.setAttribute('aria-invalid', String(!nome));
      formulario.mensagem.setAttribute('aria-invalid', String(!texto));
      if (!nome || !texto) {
        aviso.textContent = !nome && !texto ? 'Preencha seu nome e conte um pouco sobre o projeto.'
          : !nome ? 'Preencha seu nome.' : 'Conte um pouco sobre o projeto.';
        (!nome ? formulario.nome : formulario.mensagem).focus();
        return;
      }
      aviso.textContent = '';
      var corpo = 'Olá, Samuel! Sou ' + nome + (negocio ? ' (' + negocio + ')' : '') + '.\n' +
        (tipo ? 'Procuro: ' + tipo + '.\n' : '') + '\n' + texto;
      var destino = numero ? 'https://wa.me/' + numero + '?text=' + encodeURIComponent(corpo)
        : 'mailto:' + email + '?subject=' + encodeURIComponent('Projeto para ' + (negocio || nome)) + '&body=' + encodeURIComponent(corpo);
      window.open(destino, '_blank', 'noopener');
    });
    ['nome', 'mensagem'].forEach(function (campo) {
      formulario[campo].addEventListener('input', function () {
        if (formulario[campo].value.trim()) formulario[campo].removeAttribute('aria-invalid');
      });
    });
  }
})();
