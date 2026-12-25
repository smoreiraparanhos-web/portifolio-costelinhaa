// Celular 3D da abertura: dá para agarrar, girar e virar. Ao soltar, ele segue com
// inércia e assenta na face mais próxima. Tocar sem arrastar usa os botões da tela.
(function () {
  'use strict';

  var aparelho = document.getElementById('aparelho');
  if (!aparelho) return;
  var corpo = aparelho.querySelector('.aparelho__corpo');
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Camadas entre as faces: dão espessura ao celular quando ele está de lado.
  [-8, -6, -4, -2, 0, 2, 4, 6, 8].forEach(function (z) {
    var camada = document.createElement('i');
    camada.style.transform = 'translateZ(' + z + 'px)';
    corpo.insertBefore(camada, corpo.firstChild);
  });

  var RIGIDEZ = 70, ATRITO = 11;       // mola que assenta o celular
  var REPOUSO = -14;                   // de frente, fica levemente de lado para mostrar o volume
  var rx = 0, ry = calmo ? REPOUSO : -150;   // ângulos atuais: entra girando até a frente
  var vx = 0, vy = 0;                  // velocidades, em graus por segundo
  var face = 0;                        // ângulo de repouso: múltiplo de 180
  var inclX = 0, inclY = 0;            // inclinação leve pela posição do mouse
  var usando = false;                  // endireita enquanto a pessoa usa a tela
  var arraste = null, quadro = 0, antes = 0;

  function pintar() {
    corpo.style.setProperty('--rx', rx.toFixed(2) + 'deg');
    corpo.style.setProperty('--ry', ry.toFixed(2) + 'deg');
    var volta = ((ry % 180) + 270) % 180 - 90; // -90 a 90 em relação à face visível; de frente, o reflexo fica fora do celular
    corpo.style.setProperty('--luz', (96 - Math.abs(volta) * 1.5 + rx * .3).toFixed(1) + '%');
  }
  function passo(agora) {
    var dt = Math.min(.032, (agora - antes) / 1000 || .016);
    antes = agora;
    var alvoX = inclX, alvoY = face + (face % 360 ? 0 : REPOUSO) * (usando ? 0 : 1) + inclY;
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
    if (calmo) { rx = 0; ry = face + (face % 360 || usando ? 0 : REPOUSO); pintar(); return; }
    if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(passo); }
  }

  aparelho.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    arraste = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, toque: e.pointerType === 'touch' };
  });
  aparelho.addEventListener('pointermove', function (e) {
    if (!arraste) {
      if (e.pointerType !== 'mouse' || calmo) return;
      var r = aparelho.getBoundingClientRect();
      inclY = ((e.clientX - r.left) / r.width - .5) * 18;
      inclX = ((e.clientY - r.top) / r.height - .5) * -14;
      animar();
      return;
    }
    if (e.pointerId !== arraste.id) return;
    var dx = e.clientX - arraste.x, dy = e.clientY - arraste.y;
    if (!arraste.girando) { // só vira arraste depois de andar: assim os botões da tela recebem o toque
      if (Math.abs(e.clientX - arraste.x) < 8) return;
      arraste.girando = true;
      cancelAnimationFrame(quadro); quadro = 0; vx = vy = 0;
      aparelho.setPointerCapture(e.pointerId);
      aparelho.classList.add('agarrado');
    }
    var dt = Math.max(1, e.timeStamp - arraste.t) / 1000;
    var gy = dx * .62;
    var gx = arraste.toque ? 0 : -dy * .4; // no toque, o movimento vertical é da rolagem
    ry += gy;
    rx = Math.max(-38, Math.min(38, rx + gx));
    vy = vy * .6 + gy / dt * .4;
    vx = vx * .6 + gx / dt * .4;
    arraste.x = e.clientX; arraste.y = e.clientY; arraste.t = e.timeStamp;
    pintar();
  });
  function soltar(e) {
    if (!arraste || e.pointerId !== arraste.id) return;
    if (!arraste.girando) { arraste = null; return; }
    if (e.timeStamp - arraste.t > 90) vx = vy = 0; // parou antes de soltar
    arraste = null;
    aparelho.classList.remove('agarrado');
    vy = Math.max(-1400, Math.min(1400, vy));
    inclX = inclY = 0;
    face = Math.round((ry + vy * .22) / 180) * 180;
    animar();
  }
  aparelho.addEventListener('pointerup', soltar);
  aparelho.addEventListener('pointercancel', soltar);
  aparelho.addEventListener('pointerleave', function () { if (!arraste) { usando = false; inclX = inclY = 0; animar(); } });
  aparelho.addEventListener('pointerover', function (e) { if (arraste) return; usando = e.pointerType === 'mouse'; animar(); });
  aparelho.addEventListener('click', function () { usando = true; animar(); });
  // ao trocar o nome ou o ramo, volta para a frente e dá um leve balanço
  document.addEventListener('simulador:mudou', function (e) {
    face = Math.round(ry / 360) * 360;
    if (e.detail === 'ramo') vy += 190;
    animar();
  });
  aparelho.addEventListener('dragstart', function (e) { e.preventDefault(); });

  pintar();
  animar();
})();
