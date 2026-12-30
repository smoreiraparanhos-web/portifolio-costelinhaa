// Luz e renderizador usados por todas as cenas: a foto do catálogo, a abertura
// e a página do produto saem com a mesma iluminação.
import * as T from '../vendor/three.js';

export function criarRender(canvas, opcoes = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, ...opcoes });
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  return r;
}

export function iluminar(cena, render, { forca = 2.4, area = 3 } = {}) {
  // Ambiente: painéis de luz numa sala clara, refletidos na borracha.
  const sala = new T.Scene();
  sala.background = new T.Color(0.55, 0.57, 0.6);
  const painel = (x, y, z, l, a, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); sala.add(m);
  };
  painel(-4, 6, 3, 5, 3, 7); painel(6, 3, 2, 2, 5, 3); painel(0, 3, -7, 8, 2, 2);
  const gerador = new T.PMREMGenerator(render);
  cena.environment = gerador.fromScene(sala, 0.03).texture;
  cena.environmentIntensity = 0.75;
  gerador.dispose();

  const sol = new T.DirectionalLight('#fff6e4', forca);
  sol.position.set(-5, 9, 4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 1, far: 30 });
  sol.shadow.radius = 5; sol.shadow.normalBias = 0.03;
  cena.add(sol, sol.target);
  return sol;
}
