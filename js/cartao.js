// Cartão 3D da abertura: dá para agarrar, girar e virar. Ao soltar, ele segue com
// inércia e assenta na face mais próxima (frente ou verso). Um clique também vira.
(function () {
  'use strict';

  var cartao = document.getElementById('cartao-acesso');
  if (!cartao) return;
  var corpo = cartao.querySelector('.cartao-acesso__corpo');
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Camadas entre as faces: dão espessura ao cartão quando ele está de lado.
  [-4, -2, 0, 2, 4].forEach(function (z) {
    var camada = document.createElement('i');
    camada.style.transform = 'translateZ(' + z + 'px)';
    corpo.insertBefore(camada, corpo.firstChild);
  });

  var RIGIDEZ = 70, ATRITO = 11;       // mola que assenta o cartão
  var rx = 0, ry = calmo ? 0 : -200;   // ângulos atuais: entra girando até a frente
  var vx = 0, vy = 0;                  // velocidades, em graus por segundo
  var face = 0;                        // ângulo de repouso: múltiplo de 180
  var inclX = 0, inclY = 0;            // inclinação leve pela posição do mouse
  var arraste = null, quadro = 0, antes = 0;

  function pintar() {
    corpo.style.setProperty('--rx', rx.toFixed(2) + 'deg');
    corpo.style.setProperty('--ry', ry.toFixed(2) + 'deg');
    var volta = ((ry % 180) + 270) % 180 - 90; // -90 a 90 em relação à face visível; de frente, o reflexo fica fora do cartão
    corpo.style.setProperty('--luz', (96 - Math.abs(volta) * 1.5 + rx * .3).toFixed(1) + '%');
  }
  function passo(agora) {
    var dt = Math.min(.032, (agora - antes) / 1000 || .016);
    antes = agora;
    var alvoX = inclX, alvoY = face + inclY;
    vx += ((alvoX - rx) * RIGIDEZ - vx * ATRITO) * dt;
    vy += ((alvoY - ry) * RIGIDEZ - vy * ATRITO) * dt;
    rx += vx * dt;
    ry += vy * dt;
    var parou = Math.abs(vx) + Math.abs(vy) < .05 && Math.abs(alvoX - rx) + Math.abs(alvoY - ry) < .05;
    if (parou) { rx = alvoX; ry = alvoY; vx = vy = 0; }
    pintar();
    quadro = parou ? 0 : requestAnimationFrame(passo);
  }
  function animar() {
    if (calmo) { rx = 0; ry = face; pintar(); return; }
    if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(passo); }
  }

  cartao.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    cancelAnimationFrame(quadro);
    quadro = 0;
    arraste = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, andou: 0, toque: e.pointerType === 'touch' };
    vx = vy = 0;
    cartao.setPointerCapture(e.pointerId);
    cartao.classList.add('agarrado');
  });
  cartao.addEventListener('pointermove', function (e) {
    if (!arraste) {
      if (e.pointerType !== 'mouse' || calmo) return;
      var r = cartao.getBoundingClientRect();
      inclY = ((e.clientX - r.left) / r.width - .5) * 18;
      inclX = ((e.clientY - r.top) / r.height - .5) * -14;
      animar();
      return;
    }
    if (e.pointerId !== arraste.id) return;
    var dx = e.clientX - arraste.x, dy = e.clientY - arraste.y;
    var dt = Math.max(1, e.timeStamp - arraste.t) / 1000;
    var gy = dx * .62;
    var gx = arraste.toque ? 0 : -dy * .4; // no toque, o movimento vertical é da rolagem
    ry += gy;
    rx = Math.max(-38, Math.min(38, rx + gx));
    vy = vy * .6 + gy / dt * .4;
    vx = vx * .6 + gx / dt * .4;
    arraste.andou += Math.abs(dx) + Math.abs(dy);
    arraste.x = e.clientX; arraste.y = e.clientY; arraste.t = e.timeStamp;
    pintar();
  });
  function soltar(e) {
    if (!arraste || e.pointerId !== arraste.id) return;
    var clique = arraste.andou < 6 && e.type === 'pointerup';
    if (e.timeStamp - arraste.t > 90) vx = vy = 0; // parou antes de soltar
    arraste = null;
    cartao.classList.remove('agarrado');
    vy = Math.max(-1400, Math.min(1400, vy));
    inclX = inclY = 0;
    face = clique ? face + 180 : Math.round((ry + vy * .22) / 180) * 180;
    animar();
  }
  cartao.addEventListener('pointerup', soltar);
  cartao.addEventListener('pointercancel', soltar);
  cartao.addEventListener('pointerleave', function () { if (!arraste) { inclX = inclY = 0; animar(); } });
  cartao.addEventListener('dragstart', function (e) { e.preventDefault(); });

  pintar();
  animar();
})();
