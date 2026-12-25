// Escolha de ramo: transforma a lista de ramos em botões e mostra um por vez.
// Os textos ficam no index.html; sem este arquivo, todos aparecem em uma grade.
(function () {
  'use strict';

  var lista = document.getElementById('ramos');
  if (!lista) return;
  var itens = Array.prototype.slice.call(lista.children);
  var grupo = document.createElement('div');
  grupo.className = 'ramos__botoes';
  grupo.setAttribute('role', 'group');
  grupo.setAttribute('aria-labelledby', 'projetos-titulo');

  function escolher(i) {
    itens.forEach(function (li, n) { li.hidden = n !== i; });
    botoes.forEach(function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
  }
  var botoes = itens.map(function (li, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = li.querySelector('h3').textContent;
    b.addEventListener('click', function () {
      escolher(i);
      if (li.dataset.projeto) document.dispatchEvent(new CustomEvent('ramo:escolhido', { detail: li.dataset.projeto }));
    });
    grupo.appendChild(b);
    return b;
  });
  lista.parentNode.insertBefore(grupo, lista);
  lista.classList.add('ramos--um');
  lista.setAttribute('aria-live', 'polite');
  escolher(0);
})();
