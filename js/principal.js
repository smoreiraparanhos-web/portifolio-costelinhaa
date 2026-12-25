// Comportamento da página. Todo o conteúdo é legível sem este arquivo.
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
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

  /* ---------- entrada suave ---------- */
  var revelar = $$('[data-revela]');
  function mostrar(el) { el.classList.add('visto'); }
  if (temObservador) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) { mostrar(e.target); obs.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    revelar.forEach(function (el) { obs.observe(el); });
  } else {
    revelar.forEach(mostrar);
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

  /* botões de convite: data-wpp guarda a mensagem; vazio usa a de js/dados.js.
     Sem JavaScript ou sem número, o link leva à seção de contato. */
  if (numero) $$('[data-wpp]').forEach(function (a) {
    a.href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(a.dataset.wpp || msg);
    novaAba(a);
  });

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
    var b = el('a', 'botao botao--contorno botao--pequeno', 'Falar pelo WhatsApp');
    b.href = linkWpp;
    novaAba(b);
    duvida.appendChild(b);
  }

  var formulario = $('#formulario');
  if (formulario) {
    var aviso = $('#formulario-aviso');
    if (!numero && email) {
      $('button[type="submit"]', formulario).textContent = 'Continuar no e-mail';
      $('#formulario-nota').textContent = 'O envio é concluído no seu e-mail.';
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
        aviso.textContent = !nome && !texto ? 'Preencha o nome e a mensagem.'
          : !nome ? 'Preencha o nome.' : 'Preencha a mensagem.';
        (!nome ? formulario.nome : formulario.mensagem).focus();
        return;
      }
      aviso.textContent = '';
      var corpo = 'Olá, Samuel! Sou ' + nome + (negocio ? ' (' + negocio + ')' : '') + '.\n' +
        (tipo ? 'Solução: ' + tipo + '.\n' : '') + '\n' + texto;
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
