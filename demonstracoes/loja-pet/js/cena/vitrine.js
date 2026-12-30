// Peça 3D da página do produto: gira ao arrastar e troca de cor na hora.
import * as T from '../vendor/three.js';
import { MODELOS, POSE } from './modelos.js';
import { criarRender, iluminar } from './estudio.js';

export function criarVitrine(canvas) {
  const render = criarRender(canvas);
  const cena = new T.Scene();
  iluminar(cena, render);
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 50);
  const eixo = new T.Group(); cena.add(eixo);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vel = 0; let arrasto = null; let rodando = false; let antes = 0;

  function quadro(agora) {
    const dt = Math.min((agora - antes) / 1000, 0.05); antes = agora;
    if (!arrasto) { eixo.rotation.y += vel * dt; vel *= Math.exp(-2.6 * dt); }
    render.render(cena, camera);
    if (canvas.offsetParent && (arrasto || Math.abs(vel) > 0.02)) requestAnimationFrame(quadro);
    else rodando = false;
  }
  const acordar = () => { if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };

  canvas.addEventListener('pointerdown', (e) => { arrasto = { x: e.clientX, t: e.timeStamp }; canvas.setPointerCapture(e.pointerId); vel = 0; acordar(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    const d = (e.clientX - arrasto.x) * 0.011;
    eixo.rotation.y += d;
    vel = d / Math.max((e.timeStamp - arrasto.t) / 1000, 0.008);
    arrasto = { x: e.clientX, t: e.timeStamp };
  });
  const soltar = () => { arrasto = null; vel = Math.max(-14, Math.min(14, vel)); acordar(); };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  canvas.addEventListener('keydown', (e) => {
    const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (s) { e.preventDefault(); vel = s * 3; acordar(); }
  });

  new ResizeObserver(() => {
    if (!canvas.clientWidth) return;
    render.setPixelRatio(Math.min(devicePixelRatio, 2));
    render.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    acordar();
  }).observe(canvas);

  return {
    mostrar(modelo, cor) {
      eixo.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      eixo.clear();
      const peca = MODELOS[modelo](cor);
      peca.rotation.set(...POSE[modelo]);
      const caixa = new T.Box3().setFromObject(peca);
      peca.position.sub(caixa.getCenter(new T.Vector3()));
      const raio = caixa.getSize(new T.Vector3()).length() / 2;
      camera.position.set(0, 0, raio * 4.6);
      camera.lookAt(0, 0, 0);
      eixo.add(peca);
      vel = calmo ? 0 : 5;
      acordar();
    },
  };
}
