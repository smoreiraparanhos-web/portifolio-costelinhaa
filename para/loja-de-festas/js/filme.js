// Filme comandado pela rolagem: desenha no canvas o quadro que corresponde à posição
// da página. Entre dois quadros, mistura os dois para o movimento ficar contínuo.
// Baixa primeiro um quadro a cada oito, depois completa, para já funcionar em rede lenta.
window.criarFilme = function (secao, quadros) {
  'use strict';
  var tela = secao.querySelector('canvas'), c = tela.getContext('2d'), falas = secao.querySelectorAll('.filme__falas li');
  var cortes = Array.prototype.map.call(falas, function (f) { return +f.dataset.em; });
  var lado = '', total = 0, fotos = [], alvo = 0, atual = -1, rodando = false, baixando = false, fala = -1;

  function preparar() {
    var novo = innerWidth / innerHeight > 1 ? 'l' : 'p';
    var d = Math.min(devicePixelRatio || 1, 2);
    tela.width = Math.round(tela.clientWidth * d); tela.height = Math.round(tela.clientHeight * d);
    if (novo !== lado) { lado = novo; total = quadros[lado]; fotos = []; if (baixando) baixar(); }
    atual = -1; pedir();
  }
  function baixar() {
    baixando = true;
    var meu = lado, fila = [], i, salto;
    for (salto = 8; salto >= 1; salto /= 2) for (i = 0; i < total; i += salto) if (fila.indexOf(i) < 0) fila.push(i);
    if (fila.indexOf(total - 1) < 0) fila.unshift(total - 1);
    function proximo() {
      if (!fila.length || meu !== lado) return;
      var n = fila.shift(), im = new Image();
      im.onload = function () { if (meu === lado) { fotos[n] = im; atual = -1; pedir(); } proximo(); };
      im.onerror = proximo;
      im.src = 'filme/' + meu + ('00' + n).slice(-3) + '.webp';
    }
    for (i = 0; i < 6; i++) proximo();
  }
  function pinta(im, alfa) {
    var e = Math.max(tela.width / im.width, tela.height / im.height), w = im.width * e, h = im.height * e;
    c.globalAlpha = alfa; c.drawImage(im, (tela.width - w) / 2, (tela.height - h) / 2, w, h);
  }
  function desenhar(p) {
    var x = p * (total - 1), a = Math.floor(x), b = Math.ceil(x), i = a, j = b;
    while (i > 0 && !fotos[i]) i--;
    while (j < total - 1 && !fotos[j]) j++;
    if (!fotos[i] && !fotos[j]) return;
    if (!fotos[i]) i = j; if (!fotos[j]) j = i;
    pinta(fotos[i], 1);
    if (j > i) pinta(fotos[j], (x - i) / (j - i));
    secao.classList.add('rodando');
  }
  function passo() {
    rodando = false;
    var antes = atual;
    atual = atual < 0 ? alvo : atual + (alvo - atual) * .16;
    if (Math.abs(alvo - atual) < .0004) atual = alvo;
    desenhar(atual);
    if (atual !== alvo || antes < 0 && atual !== alvo) pedir();
  }
  function pedir() { if (!rodando) { rodando = true; requestAnimationFrame(passo); } }
  function rolar() {
    var r = secao.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))), n = 0;
    if (!baixando && r.top < innerHeight * 2) baixar();
    if (r.top > innerHeight || r.bottom < 0) return;
    cortes.forEach(function (v, i) { if (p >= v) n = i; });
    if (n !== fala) { fala = n; falas.forEach(function (f, i) { f.classList.toggle('agora', i === n); }); }
    if (p !== alvo) { alvo = p; pedir(); }
  }
  addEventListener('scroll', rolar, { passive: true });
  addEventListener('resize', function () { preparar(); rolar(); });
  preparar(); rolar();
};
