// Página "Monte a proposta": lê o formulário, escreve o pedido ao vivo e abre o WhatsApp.
// O resumo na tela e a mensagem enviada saem da mesma função (montar), para nunca divergirem.
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var c = (window.PORTFOLIO && window.PORTFOLIO.contato) || {};
  var numero = String(c.whatsapp || '').replace(/\D/g, '');
  var email = String(c.email || '').trim();
  var CHAVE = 'proposta-samuel-v1';

  var form = $('#proposta');
  var resumo = $('#resumo');
  var falta = $('#falta');
  var aviso = $('#aviso');

  /* ---------- leitura ---------- */
  var TEXTOS = ['nome', 'negocio', 'ramo', 'cidade', 'endereco', 'referencia', 'data', 'extra'];
  var RADIOS = ['tipo', 'quantidade', 'atual', 'prazo'];
  var LISTAS = ['recursos', 'material', 'estilo'];

  function ler() {
    var d = {};
    TEXTOS.forEach(function (n) { d[n] = form.elements[n].value.trim(); });
    RADIOS.forEach(function (n) { d[n] = form.elements[n].value; });
    LISTAS.forEach(function (n) { d[n] = $$('input[name="' + n + '"]:checked', form).map(function (i) { return i.value; }); });
    return d;
  }
  // A quantidade só interessa quando há itens para cadastrar.
  function temItens(d) { return d.tipo === 'Catálogo digital' || d.tipo === 'Plataforma sob medida'; }
  function juntar(itens) {
    return itens.length < 2 ? itens.join('') : itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1];
  }

  /* ---------- pedido: parágrafos feitos de texto fixo, valores (v) e lacunas (vazio) ---------- */
  function v(texto) { return { v: texto }; }
  function ou(texto, rotulo) { return texto ? v(texto) : { vazio: rotulo }; }

  function montar(d) {
    var p = [['Olá, Samuel! Montei meu pedido pelo seu site.']];
    var quem = ['Sou ', ou(d.nome, 'seu nome'), ', do negócio ', ou(d.negocio, 'nome do negócio')];
    if (d.ramo) quem.push(' (', v(d.ramo), ')');
    if (d.cidade) quem.push(', em ', v(d.cidade));
    p.push(quem.concat('.'));

    var preciso = ['Preciso de: ', ou(d.tipo, 'o que você precisa'), '.'];
    if (d.atual === 'nao') preciso.push(' Será o meu ', v('primeiro site'), '.');
    if (d.atual === 'sim') {
      preciso.push(' Quero ', v('melhorar o site que já tenho'));
      if (d.endereco) preciso.push(': ', v(d.endereco)); else preciso.push('.');
    }
    p.push(preciso);

    if (temItens(d) && d.quantidade) p.push(['Quantidade de produtos ou serviços: ', v(d.quantidade), '.']);
    if (d.recursos.length) p.push(['O site deve ter: ', v(juntar(d.recursos)), '.']);
    if (d.material.length) p.push(['Já tenho: ', v(juntar(d.material)), '.']);
    if (d.estilo.length) p.push(['Estilo: ', v(juntar(d.estilo)), '.']);
    if (d.referencia) p.push(['Um site que eu gosto: ', v(d.referencia)]);
    if (d.prazo === 'data') p.push(['Prazo: ', v(d.data || 'tenho uma data certa')]);
    else if (d.prazo) p.push(['Prazo: ', v(d.prazo), '.']);
    if (d.extra) p.push(['Mais detalhes: ', v(d.extra)]);
    return p;
  }
  function emTexto(paragrafos) {
    return paragrafos.map(function (p) {
      return p.map(function (x) { return typeof x === 'string' ? x : x.v || '[' + x.vazio + ']'; }).join('');
    }).join('\n\n');
  }
  function desenhar(paragrafos) {
    resumo.textContent = '';
    paragrafos.forEach(function (p) {
      var el = document.createElement('p');
      p.forEach(function (x) {
        if (typeof x === 'string') { el.appendChild(document.createTextNode(x)); return; }
        var m = document.createElement(x.v ? 'mark' : 'span');
        if (!x.v) m.className = 'vazio';
        m.textContent = x.v || x.vazio;
        el.appendChild(m);
      });
      resumo.appendChild(el);
    });
  }

  /* ---------- o que ainda falta ---------- */
  var OBRIGATORIOS = [
    { campo: 'nome', rotulo: 'seu nome' },
    { campo: 'negocio', rotulo: 'nome do negócio' },
    { campo: 'tipo', rotulo: 'o que você precisa' }
  ];
  function pendentes(d) { return OBRIGATORIOS.filter(function (o) { return !d[o.campo]; }); }
  function irPara(campo) {
    var alvo = campo === 'tipo' ? $('input[name="tipo"]', form) : form.elements[campo];
    alvo.focus({ preventScroll: true });
    (campo === 'tipo' ? $('#tipo') : alvo).scrollIntoView({ block: 'center' });
  }
  function mostrarFalta(lista) {
    falta.textContent = '';
    if (!lista.length) return;
    falta.appendChild(document.createTextNode('Falta preencher: '));
    lista.forEach(function (o, i) {
      if (i) falta.appendChild(document.createTextNode(i === lista.length - 1 ? ' e ' : ', '));
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.rotulo;
      b.addEventListener('click', function () { irPara(o.campo); });
      falta.appendChild(b);
    });
    falta.appendChild(document.createTextNode('.'));
  }
  function marcarErros(lista) {
    var nomes = lista.map(function (o) { return o.campo; });
    ['nome', 'negocio'].forEach(function (n) {
      if (nomes.indexOf(n) >= 0) form.elements[n].setAttribute('aria-invalid', 'true');
      else form.elements[n].removeAttribute('aria-invalid');
    });
    $('#tipo').classList.toggle('erro', nomes.indexOf('tipo') >= 0);
  }
  function avisar(texto, erro) {
    aviso.textContent = texto;
    aviso.classList.toggle('erro', !!erro);
  }

  /* ---------- respostas guardadas só neste navegador ---------- */
  function guardar(d) { try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) { /* sem armazenamento: segue sem guardar */ } }
  function recuperar() {
    var d;
    try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { return; }
    if (!d) return;
    TEXTOS.forEach(function (n) { if (typeof d[n] === 'string') form.elements[n].value = d[n]; });
    RADIOS.forEach(function (n) { if (d[n]) form.elements[n].value = d[n]; });
    LISTAS.forEach(function (n) {
      if (Array.isArray(d[n])) $$('input[name="' + n + '"]', form).forEach(function (i) { i.checked = d[n].indexOf(i.value) >= 0; });
    });
  }

  var tentou = false;
  function atualizar() {
    var d = ler();
    $('#campo-endereco').hidden = d.atual !== 'sim';
    $('#grupo-quantidade').hidden = !temItens(d);
    $('#campo-data').hidden = d.prazo !== 'data';
    desenhar(montar(d));
    var lista = pendentes(d);
    mostrarFalta(lista);
    if (tentou) marcarErros(lista);
    return d;
  }
  function aoMudar() { guardar(atualizar()); avisar(''); }

  // Só segue com o obrigatório preenchido; senão, leva até o primeiro campo que falta.
  function pronto() {
    var d = ler();
    var lista = pendentes(d);
    tentou = true;
    marcarErros(lista);
    if (!lista.length) return d;
    avisar('Falta preencher: ' + juntar(lista.map(function (o) { return o.rotulo; })) + '.', true);
    irPara(lista[0].campo);
    return null;
  }

  recuperar();
  atualizar();
  form.addEventListener('input', aoMudar);
  form.addEventListener('change', aoMudar);

  /* ---------- enviar, copiar e limpar ---------- */
  if (!numero) {
    $('#enviar').textContent = 'Enviar por e-mail';
    $('#nota').textContent = 'O seu e-mail abre com a mensagem pronta para você conferir e enviar.';
    if (!email) $('#enviar').hidden = $('#nota').hidden = true;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!numero && !email) return;
    var d = pronto();
    if (!d) return;
    var corpo = encodeURIComponent(emTexto(montar(d)));
    window.open(numero ? 'https://wa.me/' + numero + '?text=' + corpo
      : 'mailto:' + email + '?subject=' + encodeURIComponent('Proposta para ' + d.negocio) + '&body=' + corpo, '_blank', 'noopener');
    avisar(numero ? 'Confira a mensagem no WhatsApp e toque em enviar.' : 'Confira a mensagem no seu e-mail e envie.');
  });

  $('#copiar').addEventListener('click', function () {
    var d = pronto();
    if (!d) return;
    var falhou = function () {
      getSelection().selectAllChildren(resumo);
      avisar('Não consegui copiar sozinho. O texto está selecionado: copie com o botão direito ou Ctrl+C.', true);
    };
    if (!navigator.clipboard) { falhou(); return; }
    navigator.clipboard.writeText(emTexto(montar(d))).then(function () { avisar('Pedido copiado.'); }, falhou);
  });

  $('#limpar').addEventListener('click', function () {
    if (!confirm('Apagar todas as respostas desta página?')) return;
    form.reset();
    try { localStorage.removeItem(CHAVE); } catch (e) { /* nada guardado */ }
    tentou = false;
    marcarErros([]);
    atualizar();
    avisar('Respostas apagadas.');
  });

  /* ---------- abas ---------- */
  var abas = $$('[role="tab"]');
  function abrir(aba, focar) {
    abas.forEach(function (a) {
      var ativa = a === aba;
      a.setAttribute('aria-selected', String(ativa));
      a.tabIndex = ativa ? 0 : -1;
      $('#' + a.getAttribute('aria-controls')).hidden = !ativa;
    });
    if (focar) aba.focus();
  }
  abas.forEach(function (a, i) {
    var painel = $('#' + a.getAttribute('aria-controls'));
    painel.setAttribute('role', 'tabpanel');
    painel.setAttribute('aria-labelledby', a.id);
    a.addEventListener('click', function () { abrir(a); });
    a.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      abrir(abas[(i + 1) % abas.length], true);
    });
  });
  $('#abas').hidden = false;
  abrir(abas[0]);
  $('#voltar-pedido').addEventListener('click', function () { abrir(abas[0], true); scrollTo(0, 0); });
})();
