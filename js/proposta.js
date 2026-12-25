// Página "Solicitar proposta": lê o formulário, atualiza o resumo e abre o WhatsApp.
// O resumo na tela e a mensagem enviada saem da mesma função (montar), para nunca divergirem.
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var c = (window.PORTFOLIO && window.PORTFOLIO.contato) || {};
  var numero = String(c.whatsapp || '').replace(/\D/g, '');
  var email = String(c.email || '').trim();
  var CHAVE = 'proposta-samuel-v2';
  try { localStorage.removeItem('proposta-samuel-v1'); } catch (e) { /* respostas do formulário antigo */ }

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

  /* ---------- resumo: linhas de rótulo e valor; as obrigatórias aparecem mesmo vazias ---------- */
  function montar(d) {
    var linhas = [
      ['Nome', d.nome, true],
      ['Empresa', d.negocio, true],
      ['Segmento', d.ramo],
      ['Cidade', d.cidade],
      ['Projeto', d.tipo, true],
      ['Volume', temItens(d) ? d.quantidade : ''],
      ['Site atual', d.atual === 'sim' ? d.endereco || 'Sim' : d.atual ? 'Não possui' : ''],
      ['Recursos', d.recursos.join(', ')],
      ['Materiais', d.material.join(', ')],
      ['Estilo', d.estilo.join(', ')],
      ['Referência', d.referencia],
      ['Prazo', d.prazo === 'data' ? d.data || 'Data específica' : d.prazo],
      ['Informações', d.extra]
    ];
    return linhas.filter(function (l) { return l[1] || l[2]; });
  }
  function emTexto(linhas) {
    return 'Olá, Samuel! Gostaria de solicitar uma proposta.\n\n' +
      linhas.map(function (l) { return '*' + l[0] + ':* ' + l[1]; }).join('\n');
  }
  function desenhar(linhas) {
    resumo.textContent = '';
    linhas.forEach(function (l) {
      var par = document.createElement('div');
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = l[0];
      dd.textContent = l[1] || '—';
      par.appendChild(dt);
      par.appendChild(dd);
      resumo.appendChild(par);
    });
  }

  /* ---------- o que ainda falta ---------- */
  var OBRIGATORIOS = [
    { campo: 'nome', rotulo: 'nome' },
    { campo: 'negocio', rotulo: 'empresa' },
    { campo: 'tipo', rotulo: 'tipo de projeto' }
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
    falta.appendChild(document.createTextNode('Pendente: '));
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
    avisar('Preencha os campos obrigatórios: ' + juntar(lista.map(function (o) { return o.rotulo; })) + '.', true);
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
    if (!email) $('#enviar').hidden = true;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!numero && !email) return;
    var d = pronto();
    if (!d) return;
    var corpo = encodeURIComponent(emTexto(montar(d)));
    window.open(numero ? 'https://wa.me/' + numero + '?text=' + corpo
      : 'mailto:' + email + '?subject=' + encodeURIComponent('Proposta para ' + d.negocio) + '&body=' + corpo, '_blank', 'noopener');
    avisar(numero ? 'Conclua o envio no WhatsApp.' : 'Conclua o envio no e-mail.');
  });

  $('#copiar').addEventListener('click', function () {
    var d = pronto();
    if (!d) return;
    var falhou = function () {
      getSelection().selectAllChildren(resumo);
      avisar('Cópia automática indisponível. O resumo foi selecionado para cópia manual.', true);
    };
    if (!navigator.clipboard) { falhou(); return; }
    navigator.clipboard.writeText(emTexto(montar(d))).then(function () { avisar('Resumo copiado.'); }, falhou);
  });

  $('#limpar').addEventListener('click', function () {
    if (!confirm('Limpar todos os campos do formulário?')) return;
    form.reset();
    try { localStorage.removeItem(CHAVE); } catch (e) { /* nada guardado */ }
    tentou = false;
    marcarErros([]);
    atualizar();
    avisar('Formulário limpo.');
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
