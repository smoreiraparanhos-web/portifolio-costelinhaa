// Conta da rotina: perguntas por dia x minutos x 26 dias. Só usa os números da pessoa.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var msgs = $('conta-msgs'), min = $('conta-min'), pedir = $('conta-pedir');
  if (!msgs || !min) return;
  var numero = String((((window.PORTFOLIO || {}).contato) || {}).whatsapp || '').replace(/\D/g, '');

  function calcular() {
    var total = msgs.value * min.value * 26;
    var horas = Math.round(total / 60);
    var texto = total < 60 ? total + ' minutos' : horas + (horas === 1 ? ' hora' : ' horas');
    $('conta-msgs-valor').textContent = msgs.value;
    $('conta-min-valor').textContent = min.value;
    $('conta-total').textContent = texto;
    if (numero) pedir.href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent('Olá, Samuel! Fiz a conta no seu site: gasto cerca de ' + texto + ' por mês respondendo as mesmas perguntas. Quero uma ideia de site para diminuir isso.');
  }
  $('conta').addEventListener('submit', function (e) { e.preventDefault(); });
  msgs.addEventListener('input', calcular);
  min.addEventListener('input', calcular);
  calcular();
})();
