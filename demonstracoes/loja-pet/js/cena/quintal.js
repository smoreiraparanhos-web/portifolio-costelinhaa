// Abertura: brinquedos na grama, com física real (cannon.js) e a troca para a
// visão do cachorro. A cena só redesenha quando algo se move; parada, custa zero.
import * as T from '../vendor/three.js';
import * as F from '../vendor/cannon.js';
import { MODELOS, TINTA } from './modelos.js';
import { criarRender, iluminar } from './estudio.js';
import { comoCachorro } from './visao.js';

const GRAMA = '#617c26';
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Forma simplificada de cada peça para a física: poucas esferas e caixas
// imitam o contorno sem o custo de calcular a malha inteira.
const FORMAS = {
  bola: (b, e) => b.addShape(new F.Sphere(e)),
  osso: (b, e) => {
    b.addShape(new F.Box(new F.Vec3(0.75 * e, 0.29 * e, 0.29 * e)));
    for (const x of [-0.76, 0.76]) for (const y of [-0.25, 0.25]) b.addShape(new F.Sphere(0.35 * e), new F.Vec3(x * e, y * e, 0));
  },
  argola: (b, e) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      b.addShape(new F.Sphere(0.25 * e), new F.Vec3(Math.cos(a) * 0.78 * e, Math.sin(a) * 0.78 * e, 0));
    }
  },
  corda: (b, e) => {
    b.addShape(new F.Box(new F.Vec3(0.9 * e, 0.2 * e, 0.2 * e)));
    for (const x of [-0.72, 0.72]) b.addShape(new F.Sphere(0.29 * e), new F.Vec3(x * e, 0, 0));
  },
  disco: (b, e) => b.addShape(new F.Cylinder(0.97 * e, 0.97 * e, 0.34 * e, 20)),
  pote: (b, e) => b.addShape(new F.Cylinder(0.8 * e, 1.02 * e, 0.52 * e, 20)),
};

// [peça, cor, tamanho, posição na área livre (0 a 1), giro inicial]
const ELENCO = [
  ['pote', 'azul', 0.95, 0.74, 0.2, [0, 0, 0]],
  ['bola', 'vermelho', 0.72, 0.42, 0.72, [0.4, 0.2, 0]],
  ['osso', 'amarelo', 1.0, 0.24, 0.3, [Math.PI / 2, 0, 0.5]],
  ['argola', 'azul', 0.92, 0.8, 0.8, [Math.PI / 2, 0, 0]],
  ['bola', 'amarelo', 0.55, 0.62, 0.5, [0, 1, 0]],
  ['corda', 'azul', 0.95, 0.16, 0.85, [0, 0.6, 0]],
  ['disco', 'amarelo', 0.8, 0.48, 0.12, [0.1, 0, 0.1]],
  ['bola', 'azul', 0.42, 0.95, 0.5, [1, 0, 0]],
];

export function criarQuintal(canvas) {
  const render = criarRender(canvas);
  const cena = new T.Scene();
  cena.background = new T.Color(GRAMA);
  const sol = iluminar(cena, render, { forca: 2.1, area: 9 });
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 80);
  const celular = innerWidth < 800;

  // ---------- grama ----------
  const chao = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ color: GRAMA, roughness: 1 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);

  // Milhares de folhas num único objeto (InstancedMesh): a placa de vídeo
  // desenha todas de uma vez, em vez de uma chamada por folha.
  const total = celular ? 16000 : 42000;
  const lamina = new T.BufferGeometry();
  lamina.setAttribute('position', new T.Float32BufferAttribute([-0.028, 0, 0, 0.028, 0, 0, 0, 0.3, 0.06], 3));
  lamina.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const matFolha = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: T.DoubleSide });
  const folhas = new T.InstancedMesh(lamina, matFolha, total);
  folhas.receiveShadow = true;
  const tons = [];

  const caixa = new T.Object3D();
  function plantar(l, a) {
    const base = new T.Color(GRAMA); const cor = new T.Color();
    tons.length = 0;
    for (let i = 0; i < total; i++) {
      const x = (Math.random() - 0.5) * l; const z = (Math.random() - 0.5) * a;
      caixa.position.set(x, 0, z);
      caixa.rotation.set((Math.random() - 0.5) * 0.9, Math.random() * 6.28, 0);
      caixa.scale.setScalar(0.6 + Math.random() * 0.7);
      caixa.updateMatrix();
      folhas.setMatrixAt(i, caixa.matrix);
      const faixa = Math.floor((x + z * 0.35) / 2.6) & 1;        // listras do cortador
      cor.copy(base).multiplyScalar((faixa ? 1.16 : 0.9) + Math.random() * 0.22);
      tons.push(cor.clone());
      folhas.setColorAt(i, cor);
    }
    folhas.instanceMatrix.needsUpdate = true;
    folhas.instanceColor.needsUpdate = true;
  }
  cena.add(folhas);

  // ---------- física ----------
  const mundo = new F.World({ gravity: new F.Vec3(0, -16, 0), allowSleep: true });
  mundo.defaultContactMaterial.friction = 0.5;
  mundo.defaultContactMaterial.restitution = 0.42;
  const piso = new F.Body({ mass: 0, shape: new F.Plane() });
  piso.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  mundo.addBody(piso);
  const paredes = [0, 1, 2, 3].map(() => {
    const p = new F.Body({ mass: 0, shape: new F.Plane() });
    mundo.addBody(p);
    return p;
  });

  const pecas = ELENCO.map(([nome, cor, escala, u, v, giro]) => {
    const e = escala * (celular ? 0.86 : 1.12);
    const malha = MODELOS[nome](cor);
    malha.scale.setScalar(e);
    const corpo = new F.Body({ mass: e * 2, linearDamping: 0.18, angularDamping: 0.38, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.5 });
    FORMAS[nome](corpo, e);
    mundo.addBody(corpo);
    cena.add(malha);
    malha.userData.corpo = corpo;
    return { nome, cor, malha, corpo, u, v, giro };
  });

  // ---------- área livre: onde o texto não está ----------
  const raio = new T.Raycaster();
  const solo = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const naTela = (x, y, plano = solo) => {
    raio.setFromCamera(new T.Vector2(x, y), camera);
    return raio.ray.intersectPlane(plano, new T.Vector3());
  };
  let cantos = [];
  const noQuintal = (u, v) => {
    const [a, b, c, d] = cantos;
    return a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);
  };

  function cercar() {
    const estreito = canvas.clientWidth < 800;
    const [x0, x1, y0, y1] = estreito ? [-0.9, 0.9, -0.94, -0.16] : [0.02, 0.98, -0.93, 0.74];
    cantos = [naTela(x0, y1), naTela(x1, y1), naTela(x1, y0), naTela(x0, y0)];
    const meio = noQuintal(0.5, 0.5);
    paredes.forEach((p, i) => {
      const a = cantos[i]; const b = cantos[(i + 1) % 4];
      const n = new T.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize();
      if (n.dot(meio.clone().sub(a)) < 0) n.negate();
      p.position.set(a.x, 0, a.z);
      p.quaternion.setFromVectors(new F.Vec3(0, 0, 1), new F.Vec3(n.x, 0, n.z));
    });
  }

  function posicionar() {
    for (const [i, p] of pecas.entries()) {
      const q = noQuintal(p.u, p.v);
      p.corpo.position.set(q.x, calmo ? 0.9 : 2.5 + i * 1.1, q.z);
      p.corpo.quaternion.setFromEuler(...p.giro);
      p.corpo.velocity.setZero(); p.corpo.angularVelocity.setZero();
      p.corpo.wakeUp();
    }
    if (calmo) for (let i = 0; i < 400; i++) mundo.step(1 / 60);
  }

  // ---------- visão do cachorro ----------
  const materiais = new Set([chao.material]);
  pecas.forEach(({ malha }) => malha.traverse((o) => o.isMesh && materiais.add(o.material)));
  const trocas = [...materiais].map((m) => ({ m, nossa: m.color.clone(), dele: comoCachorro(m.color, new T.Color()) }));
  const fundo = { nossa: new T.Color(GRAMA), dele: comoCachorro(new T.Color(GRAMA), new T.Color()) };
  let visao = 0; let alvo = 0;
  const aux = new T.Color(); const aux2 = new T.Color();

  function pintar() {
    for (const t of trocas) t.m.color.lerpColors(t.nossa, t.dele, visao);
    cena.background.lerpColors(fundo.nossa, fundo.dele, visao);
    for (let i = 0; i < total; i++) {
      comoCachorro(tons[i], aux2);
      folhas.setColorAt(i, aux.lerpColors(tons[i], aux2, visao));
    }
    folhas.instanceColor.needsUpdate = true;
  }

  // ---------- pegar e jogar ----------
  let presa = null;
  const ponteiro = (ev) => {
    const r = canvas.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2];
  };
  const tocar = (ev) => {
    raio.setFromCamera(new T.Vector2(...ponteiro(ev)), camera);
    const hit = raio.intersectObjects(pecas.map((p) => p.malha), true)[0];
    return hit && pecas.find((p) => { let o = hit.object; while (o.parent && o !== p.malha) o = o.parent; return o === p.malha; });
  };
  const altura = new T.Plane(new T.Vector3(0, 1, 0), -1.7);

  canvas.addEventListener('pointerdown', (ev) => {
    const p = tocar(ev);
    if (!p) return;
    p.corpo.wakeUp();
    if (ev.pointerType === 'mouse') {
      presa = { p, alvo: naTela(...ponteiro(ev), altura) };
      canvas.setPointerCapture(ev.pointerId);
      canvas.style.cursor = 'grabbing';
    } else {
      // No toque, a peça pula. Arrastar continua rolando a página.
      p.corpo.velocity.set((Math.random() - 0.5) * 7, 8, (Math.random() - 0.5) * 7);
      p.corpo.angularVelocity.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
    }
    acordar();
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (presa) presa.alvo = naTela(...ponteiro(ev), altura);
    else if (ev.pointerType === 'mouse') canvas.style.cursor = tocar(ev) ? 'grab' : '';
  });
  const soltar = () => { presa = null; canvas.style.cursor = ''; };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  // ---------- laço de desenho ----------
  let rodando = false; let visivel = true; let antes = 0;
  function quadro(agora) {
    const dt = Math.min((agora - antes) / 1000, 0.05); antes = agora;
    if (presa) {
      const { corpo } = presa.p; const d = presa.alvo;
      corpo.wakeUp();
      corpo.velocity.set((d.x - corpo.position.x) * 9, (d.y - corpo.position.y) * 9, (d.z - corpo.position.z) * 9);
    }
    mundo.step(1 / 60, dt, 4);
    for (const { malha, corpo } of pecas) { malha.position.copy(corpo.position); malha.quaternion.copy(corpo.quaternion); }
    if (visao !== alvo) {
      visao = calmo ? alvo : alvo > visao ? Math.min(alvo, visao + dt * 1.8) : Math.max(alvo, visao - dt * 1.8);
      pintar();
    }
    render.render(cena, camera);
    const mexendo = presa || visao !== alvo || pecas.some((p) => p.corpo.sleepState !== F.Body.SLEEPING);
    if (mexendo && visivel) requestAnimationFrame(quadro);
    else rodando = false;
  }
  function acordar() {
    if (rodando || !visivel) return;
    rodando = true; antes = performance.now();
    requestAnimationFrame(quadro);
  }

  let largura = 0;
  function medir() {
    const l = canvas.clientWidth; const a = canvas.clientHeight;
    if (!l || !a) return;
    render.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.75 : 2));
    render.setSize(l, a, false);
    camera.aspect = l / a;
    const d = l / a < 1 ? 1.32 : 1;
    camera.position.set(0, 15.5 * d, 11 * d);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    cercar();
    if (l !== largura) {                    // a barra do navegador do celular só muda a altura
      const e = naTela(-1, 1); const f = naTela(1, -1);
      plantar(Math.abs(e.x) * 2 + 1, Math.max(Math.abs(e.z), Math.abs(f.z)) * 2 + 1);
      if (visao) pintar();
      posicionar();
      largura = l;
    }
    acordar();
  }
  new ResizeObserver(medir).observe(canvas);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; acordar(); }).observe(canvas);

  return { ver(cachorro) { alvo = cachorro ? 1 : 0; acordar(); }, sol, TINTA };
}
