// Mesa de festa em 3D. Cada peça do kit é um grupo que entra e sai com mola; os balões
// enchem um a um e trocam de cor em sequência. Só desenha enquanto está na tela.
//
// criar(tela, opcoes) devolve: kit(chave), cores([a, b]), painel(texto), festejar(), ativa(bool)
import * as T from './three-0.170.min.js';

const DOURADO = '#d9a850', MADEIRA = '#d9a45a', FOLHA = '#3f8a2e';

export function criar(tela, { calmo = false } = {}) {
  const render = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, preserveDrawingBuffer: false });
  render.toneMapping = T.NeutralToneMapping;
  render.toneMappingExposure = 1.08;
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFSoftShadowMap;

  const cena = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, .1, 40);
  const pmrem = new T.PMREMGenerator(render);
  cena.environment = pmrem.fromScene(new T.RoomEnvironment(), .03).texture;
  cena.environmentIntensity = .62;
  cena.add(new T.HemisphereLight('#fff6f0', '#e7b9ad', .55));
  const sol = new T.DirectionalLight('#fff2e2', 2.1);
  sol.position.set(2.6, 5, 4.2);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -2.8, right: 2.8, top: 3.4, bottom: -2.4, near: 1, far: 12 });
  sol.shadow.radius = 5; sol.shadow.bias = -.0004; sol.shadow.normalBias = .02;
  cena.add(sol);

  let semente = 11;
  const rnd = () => { semente = semente + 0x6D2B79F5 | 0; let t = Math.imul(semente ^ semente >>> 15, 1 | semente); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const entre = (a, b) => a + (b - a) * rnd();

  const plastico = cor => new T.MeshPhysicalMaterial({ color: cor, roughness: .3, clearcoat: .7, clearcoatRoughness: .18 });
  const metal = cor => new T.MeshStandardMaterial({ color: cor, metalness: .9, roughness: .3 });
  const fosco = cor => new T.MeshStandardMaterial({ color: cor, roughness: .6 });
  const malha = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

  // materiais que acompanham as cores escolhidas
  const matA = plastico('#d3121f'), matB = plastico('#c98f2c'), ouro = metal(DOURADO), madeira = fosco(MADEIRA);

  const mundo = new T.Group();
  cena.add(mundo);

  /* ---------- peças: grupo com escala animada por mola ---------- */
  const pecas = [];
  function peca(nome, kits, x, y, z, ...filhos) {
    const g = new T.Group();
    g.position.set(x, y, z); g.add(...filhos); g.scale.setScalar(.0001);
    mundo.add(g);
    pecas.push({ nome, kits, g, y, s: 0, v: 0, alvo: 0, espera: 0 });
    return g;
  }

  /* ---------- painel redondo e aro ---------- */
  const CX = .2, CY = 1.6, CZ = -.42, R = 1.2;
  const pintura = document.createElement('canvas'); pintura.width = pintura.height = 768;
  const textura = new T.CanvasTexture(pintura); textura.colorSpace = T.SRGBColorSpace; textura.anisotropy = 4;
  const aro = malha(new T.TorusGeometry(R, .022, 12, 96), ouro, 0, 0, 0);
  const disco = malha(new T.CircleGeometry(.84, 72), new T.MeshStandardMaterial({ map: textura, roughness: .75 }), 0, 0, .03);
  const verso = malha(new T.CylinderGeometry(.84, .84, .03, 72), fosco('#ffffff'), 0, 0, .01); verso.rotation.x = Math.PI / 2;
  const pes = [-.24, .24].map(x => malha(new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(x - .07, -CY + .03, .3), new T.Vector3(x - .06, -R - .02, .04), new T.Vector3(x - .03, -R + .28, .05), new T.Vector3(x + .03, -R + .28, .05), new T.Vector3(x + .06, -R - .02, .04), new T.Vector3(x + .07, -CY + .03, .3)
  ]), 40, .015, 8), ouro));
  const base = malha(new T.TorusGeometry(.46, .018, 10, 64), ouro, 0, -CY + .03, .1); base.rotation.x = Math.PI / 2;
  peca('painel', 'todos', CX, CY, CZ, aro, disco, verso, base, ...pes);

  function pintar(texto, cor) {
    const c = pintura.getContext('2d'), M = 384;
    c.fillStyle = '#fffaf5'; c.fillRect(0, 0, 768, 768);
    c.strokeStyle = cor; c.lineWidth = 14; c.beginPath(); c.arc(M, M, 356, 0, 7); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.arc(M, M, 334, 0, 7); c.stroke();
    c.fillStyle = cor;
    const coracao = (x, y, t) => { c.beginPath(); c.moveTo(x, y + t * .9); c.bezierCurveTo(x - t * 1.5, y - t * .1, x - t * .8, y - t * 1.1, x, y - t * .3); c.bezierCurveTo(x + t * .8, y - t * 1.1, x + t * 1.5, y - t * .1, x, y + t * .9); c.fill(); };
    coracao(M, 142, 30); coracao(M - 74, 158, 15); coracao(M + 74, 158, 15); coracao(M, 626, 22);
    // quebra em até três linhas e reduz a letra até caber no círculo
    const palavras = texto.split(/\s+/);
    let linhas, corpo = 170;
    for (; corpo > 40; corpo -= 6) {
      c.font = corpo + 'px "Titulo Festa", Georgia, serif';
      linhas = [''];
      for (const p of palavras) { const junto = (linhas[linhas.length - 1] + ' ' + p).trim(); if (c.measureText(junto).width > 540 && linhas[linhas.length - 1]) linhas.push(p); else linhas[linhas.length - 1] = junto; }
      if (linhas.length <= 3 && linhas.length * corpo * 1.02 < 400 && linhas.every(l => c.measureText(l).width <= 560)) break;
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    linhas.forEach((l, i) => c.fillText(l, M, M + 8 + (i - (linhas.length - 1) / 2) * corpo * 1.0));
    textura.needsUpdate = true;
  }

  /* ---------- balões ---------- */
  const geoBalao = new T.SphereGeometry(1, 40, 28);
  const baloes = [];
  const grupoBaloes = new T.Group(); mundo.add(grupoBaloes);
  function balao(x, y, z, r, qual, ordem) {
    const mat = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .24, clearcoat: 1, clearcoatRoughness: .1 });
    const m = malha(geoBalao, mat, x, y, z);
    m.rotation.set(entre(-.4, .4), 0, entre(-.6, .6)); m.scale.setScalar(.0001);
    grupoBaloes.add(m);
    baloes.push({ m, r, qual, ordem, s: 0, v: 0, fase: rnd() * 6.3, x, y, z, de: new T.Color(), para: new T.Color(), metalDe: 0, metalPara: 0, troca: -1 });
  }
  const graus = Math.PI / 180;
  const blocos = [1, 1, 0, 0, 0, 1, 1, 0, 0, 0]; // cor por trecho do arco, em blocos como nas montagens da loja
  for (let i = 0; i < 10; i++) {
    const t = i / 9, a = (82 + t * 150) * graus, qual = blocos[i];
    for (const lado of [-1, 1]) {
      const raio = R + .06 + lado * .2 + entre(-.03, .03), r = entre(.2, .285) * (lado > 0 ? 1.06 : .92);
      balao(CX + Math.cos(a + lado * .05) * raio, CY + Math.sin(a + lado * .05) * raio, CZ + .22 + (i % 2 ? .1 : -.04) + lado * -.03, r, qual, t);
    }
    if (i % 3 === 1) for (let k = 0; k < 5; k++) { // cachinho de balões pequenos na frente
      const b = k / 5 * 6.28, d = k ? .1 : .02;
      balao(CX + Math.cos(a) * (R + .02) + Math.cos(b) * d, CY + Math.sin(a) * (R + .02) + Math.sin(b) * d, CZ + .56 + entre(-.02, .03), entre(.075, .105), 1 - qual, t + .1);
    }
  }
  for (let k = 0; k < 8; k++) { const b = k * 2.4, d = .055 * Math.sqrt(k) * 1.25; balao(CX + Math.cos(-32 * graus) * R + Math.cos(b) * d, CY + Math.sin(-32 * graus) * R + Math.sin(b) * d, CZ + .1 + entre(0, .09), entre(.075, .125), k % 3 ? 0 : 1, 1.05); }

  /* ---------- boleira, vaso, bandejas e displays ---------- */
  const torno = (pontos, mat, partes = 64) => malha(new T.LatheGeometry(pontos.map(p => new T.Vector2(p[0], p[1])), partes), mat);
  const pratoBoleira = [[0, .4], [.4, .4], [.47, .41], [.5, .45], [.52, .44], [.51, .38], [.46, .34], [.12, .33], [.09, .28], [.08, .18], [.13, .08], [.24, .02], [.25, 0], [0, 0]];
  const pratoMenor = pratoBoleira.map(p => [p[0] * .66, p[1] * .62]);
  matA.side = matB.side = T.DoubleSide;
  peca('boleira', ['basico', 'intermediario', 'completo'], -.05, 0, .5, torno(pratoBoleira, matA));
  const aramado = (n, r1, r2, h) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return malha(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(Math.cos(a) * r1, h, Math.sin(a) * r1), new T.Vector3(Math.cos(a) * r2 * .8, h * .45, Math.sin(a) * r2 * .8), new T.Vector3(Math.cos(a) * r2, .01, Math.sin(a) * r2)]), 16, .011, 6), ouro); });
  const aroBase = r => { const m = malha(new T.TorusGeometry(r, .012, 8, 48), ouro, 0, .012, 0); m.rotation.x = Math.PI / 2; return m; };
  peca('boleiraMdf', ['premium'], -.05, 0, .5, malha(new T.CylinderGeometry(.5, .5, .05, 64), madeira, 0, .45, 0), ...aramado(9, .2, .26, .43), aroBase(.26));

  const folhas = new T.InstancedMesh(new T.IcosahedronGeometry(.036, 0), fosco(FOLHA), 420);
  const aux = new T.Object3D(), tom = new T.Color();
  for (let i = 0; i < 420; i++) {
    const y = 1 - i / 419 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = .23 * entre(.88, 1.1);
    aux.position.set(Math.cos(a) * r * d, .74 + y * d, Math.sin(a) * r * d); aux.rotation.set(rnd() * 6, rnd() * 6, 0); aux.scale.set(1, entre(.5, 1), entre(.8, 1.5)); aux.updateMatrix();
    folhas.setMatrixAt(i, aux.matrix); folhas.setColorAt(i, tom.set(FOLHA).offsetHSL(entre(-.02, .03), 0, entre(-.07, .1)));
  }
  folhas.castShadow = true;
  peca('vaso', 'todos', 1.32, 0, .18, torno([[0, 0], [.17, 0], [.17, .04], [.07, .1], [.06, .15], [.13, .24], [.17, .44], [.21, .56], [.23, .57], [.21, .52], [0, .5]], matA, 40), malha(new T.SphereGeometry(.2, 24, 16), fosco('#2c6420'), 0, .74, 0), folhas);

  const forma = (pts) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; };
  const chapa = (s, h, mat) => { const m = malha(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .02, bevelThickness: .015, bevelSegments: 3, curveSegments: 32 }), mat); m.rotation.x = -Math.PI / 2; m.position.y = .02; return m; };
  const hexagono = r => forma(Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * r, Math.sin(i * Math.PI / 3) * r * .82]));
  const pilula = (l, r) => { const s = new T.Shape(); s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-l, 0, r, Math.PI / 2, Math.PI * 1.5); return s; };
  const bandeja = (f, mat, matDentro) => { const fundo = chapa(f(1), .05, mat), dentro = chapa(f(.84), .012, matDentro); dentro.position.y = .078; return [fundo, dentro]; };
  const comBandejas = ['intermediario', 'completo'];
  const escuroA = plastico('#a00'), escuroB = plastico('#a70');
  peca('bandejaHex', comBandejas, -1.0, 0, .72, ...bandeja(e => hexagono(.33 * e), matB, escuroB));
  peca('bandejaOval', comBandejas, .86, 0, .8, ...bandeja(e => pilula(.2, .17 * e), matA, escuroA));
  peca('boleiraMenor', comBandejas, -1.28, 0, .1, torno(pratoMenor, matB));
  peca('bandejaHexMdf', ['premium'], -1.0, 0, .66, ...bandeja(e => hexagono(.33 * e), madeira, fosco('#c58f45')));
  peca('bandejaOvalMdf', ['premium'], .86, 0, .72, ...bandeja(e => pilula(.2, .17 * e), madeira, fosco('#c58f45')));
  peca('boleiraMenorMdf', ['premium'], -1.28, 0, .06, malha(new T.CylinderGeometry(.33, .33, .04, 48), madeira, 0, .3, 0), ...aramado(7, .13, .17, .29), aroBase(.17));

  const telaDisplay = document.createElement('canvas'); telaDisplay.width = 256; telaDisplay.height = 340;
  const texDisplay = new T.CanvasTexture(telaDisplay); texDisplay.colorSpace = T.SRGBColorSpace;
  const display = () => { const m = malha(new T.PlaneGeometry(.36, .48), new T.MeshStandardMaterial({ map: texDisplay, roughness: .6, side: T.DoubleSide }), 0, .25, 0); m.rotation.x = -.14; return m; };
  peca('display', ['intermediario', 'completo', 'premium'], .58, 0, .32, display()).rotation.y = -.2;
  peca('display2', ['intermediario'], -.62, 0, .3, display()).rotation.y = .3;
  function pintarDisplay(cor) {
    const c = telaDisplay.getContext('2d');
    c.fillStyle = '#fffaf5'; c.fillRect(0, 0, 256, 340); c.strokeStyle = cor; c.lineWidth = 10; c.strokeRect(14, 14, 228, 312);
    c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '58px "Titulo Festa", Georgia, serif';
    ['Hoje', 'tem', 'festa'].forEach((l, i) => c.fillText(l, 128, 108 + i * 62)); texDisplay.needsUpdate = true;
  }

  /* ---------- mesas ---------- */
  const tampoRedondo = malha(new T.CylinderGeometry(2.05, 2.05, .09, 96), fosco('#fff4f0'), 0, -.045, .12); tampoRedondo.scale.z = .6;
  peca('apoio', ['basico', 'intermediario'], 0, 0, 0, tampoRedondo);
  const branco = fosco('#fdfdfd'), cinza = metal('#c9cbd2');
  const perna = (x1, y1, z1, x2, y2, z2, r, mat) => malha(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(x1, y1, z1), new T.Vector3(x2, y2, z2)]), 2, r, 10), mat);
  const CHAO = -1.25;
  peca('mesaBranca', ['completo'], 0, 0, .14, malha(new T.ExtrudeGeometry(pilulaReta(3.7, 1.42, .08), { depth: .06, bevelEnabled: true, bevelSize: .015, bevelThickness: .015 }), branco).rotateX(-Math.PI / 2).translateZ(-.078),
    ...[-1.45, 1.45].flatMap(x => [perna(x, -.08, .55, x, CHAO, .6, .028, cinza), perna(x, -.08, -.55, x, CHAO, -.6, .028, cinza), perna(x, -.85, .58, x, -.85, -.58, .02, cinza)]));
  const cruzado = [];
  for (let i = 0; i < 5; i++) { const x = -1.68 + i * .672; cruzado.push(perna(x, -.09, .62, x + .672, CHAO, .62, .014, ouro), perna(x + .672, -.09, .62, x, CHAO, .62, .014, ouro)); }
  peca('mesaDourada', ['premium'], 0, 0, .14, malha(new T.ExtrudeGeometry(pilulaReta(3.7, 1.42, .03), { depth: .06, bevelEnabled: true, bevelSize: .012, bevelThickness: .012 }), madeira).rotateX(-Math.PI / 2).translateZ(-.075),
    ...[-1.68, 1.68].flatMap(x => [perna(x, -.08, .62, x, CHAO, .62, .022, ouro), perna(x, -.08, -.6, x, CHAO, -.6, .022, ouro), perna(x, CHAO + .02, .62, x, CHAO + .02, -.6, .018, ouro)]), perna(-1.68, CHAO + .02, .62, 1.68, CHAO + .02, .62, .018, ouro), ...cruzado);
  function pilulaReta(l, p, r) { const s = new T.Shape(), x = l / 2, y = p / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; }

  // sombra suave no chão
  const cs = document.createElement('canvas'); cs.width = cs.height = 128; const g2 = cs.getContext('2d'), gr = g2.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(120,60,45,.42)'); gr.addColorStop(1, 'rgba(120,60,45,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
  const sombra = new T.Mesh(new T.PlaneGeometry(5.6, 2.9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cs), transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; mundo.add(sombra);

  /* ---------- confete ---------- */
  const N = 150, confete = new T.InstancedMesh(new T.PlaneGeometry(.075, .05), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5 }), N);
  confete.frustumCulled = false; confete.visible = false; cena.add(confete);
  const papel = Array.from({ length: N }, () => ({})); let festa = -1;

  /* ---------- estado ---------- */
  let atual = 'basico', base0 = -.35, baseAlvo = -.35, girando = 0, giro = 0, giroAlvo = 0, corA = '#d3121f', texto = '', ligada = false, relogio = 0, antes = 0, quadro = 0, larg = 0, alt = 0;

  function ajustar() {
    const l = tela.clientWidth, a = tela.clientHeight; if (!l || !a) return;
    if (l !== larg || a !== alt) { larg = l; alt = a; render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(l, a, false); camera.aspect = l / a; }
    // enquadra: largura e altura da montagem sempre inteiras
    const topo = 3.22, altura = topo - base0, largura = 4.15, tg = Math.tan(camera.fov * graus / 2);
    const dist = Math.max(altura / 2 / tg, largura / 2 / tg / camera.aspect) + 1.05, meio = (topo + base0) / 2;
    camera.position.set(0, meio + dist * .17, dist); camera.lookAt(0, meio, 0); camera.updateProjectionMatrix();
  }

  function mola(o, alvo, dt, k = 170, c = 15) { o.v += ((alvo - o.s) * k - o.v * c) * dt; o.s += o.v * dt; if (o.s < 0) { o.s = 0; o.v = 0; } }

  function passo(dt) {
    relogio += dt;
    for (const p of pecas) {
      if (p.espera > 0 && !calmo) { p.espera -= dt; continue; }
      if (calmo) p.s = p.alvo; else mola(p, p.alvo, dt);
      p.g.visible = p.s > .002; p.g.scale.setScalar(Math.max(p.s, .0001));
      p.g.position.y = p.y + (p.y ? 0 : Math.max(0, 1 - p.s) * .5 * p.alvo);
    }
    for (const b of baloes) {
      const pronto = calmo || relogio > .35 + b.ordem * .9;
      if (calmo) b.s = 1; else if (pronto) mola(b, 1, dt, 120, 11);
      if (b.troca >= 0) {
        b.troca += dt * (calmo ? 99 : 2.4);
        const t = Math.min(1, Math.max(0, b.troca - b.ordem * .9));
        b.m.material.color.lerpColors(b.de, b.para, t); b.m.material.metalness = b.metalDe + (b.metalPara - b.metalDe) * t;
        if (t > 0 && !b.pulsou) { b.pulsou = true; if (!calmo) b.v += 3.2; }
        if (t >= 1) b.troca = -1;
      }
      const r = Math.max(b.r * b.s, .0001); b.m.scale.set(r, r * 1.07, r);
      if (!calmo) { b.m.position.y = b.y + Math.sin(relogio * 1.1 + b.fase) * .006; b.m.position.x = b.x + Math.cos(relogio * .8 + b.fase) * .005; }
    }
    base0 += (baseAlvo - base0) * (calmo ? 1 : 1 - Math.exp(-dt * 5));
    sombra.position.y = baseAlvo < -1 ? CHAO : -.1; sombra.material.opacity = Math.min(1, relogio * 1.5);
    if (!girando) giroAlvo *= Math.exp(-dt * .8);
    giro += (giroAlvo - giro) * (1 - Math.exp(-dt * 9));
    mundo.rotation.y = giro + (calmo ? 0 : Math.sin(relogio * .45) * .13);
    if (festa >= 0) {
      festa += dt;
      papel.forEach((p, i) => {
        p.vy -= 3.1 * dt; p.vx *= 1 - dt * .9; p.vz *= 1 - dt * .9; p.vy = Math.max(p.vy, -1.15);
        p.x += (p.vx + Math.sin(festa * 4 + i) * .2) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        aux.position.set(p.x, p.y, p.z); aux.rotation.set(festa * p.g + i, festa * p.g * .7, i); aux.scale.setScalar(Math.max(.0001, Math.min(1, (4.2 - festa) * 1.5))); aux.updateMatrix(); confete.setMatrixAt(i, aux.matrix);
      });
      confete.instanceMatrix.needsUpdate = true;
      if (festa > 4.2) { festa = -1; confete.visible = false; }
    }
    ajustar(); render.render(cena, camera);
  }
  function laco(agora) {
    if (!ligada) return;
    const dt = Math.min(.033, (agora - antes) / 1000 || .016); antes = agora;
    passo(dt); quadro = requestAnimationFrame(laco);
  }
  const redesenhar = () => { if (calmo && ligada) requestAnimationFrame(() => { passo(.016); passo(1); }); };

  /* ---------- toque: gira a mesa sem prender a rolagem ---------- */
  let px = 0;
  tela.addEventListener('pointerdown', e => { girando = 1; px = e.clientX; tela.setPointerCapture(e.pointerId); });
  tela.addEventListener('pointermove', e => { if (!girando) return; giroAlvo = Math.max(-.75, Math.min(.75, giroAlvo + (e.clientX - px) * .006)); px = e.clientX; redesenhar(); });
  for (const f of ['pointerup', 'pointercancel']) tela.addEventListener(f, () => { girando = 0; });
  new ResizeObserver(redesenhar).observe(tela);

  return {
    kit(chave) {
      atual = chave; baseAlvo = chave === 'completo' || chave === 'premium' ? CHAO - .12 : -.42;
      let n = 0;
      for (const p of pecas) { const quer = p.kits === 'todos' || p.kits.includes(chave) ? 1 : 0; if (quer && !p.alvo) p.espera = relogio < .1 ? n++ * .07 : .12 + n++ * .06; p.alvo = quer; }
      if (relogio < .01) base0 = baseAlvo;
      redesenhar();
    },
    cores([a, b]) {
      const par = [a, b]; corA = a.letra || a.cor;
      const sat = (m, c) => { m.color.set(c.cor); m.metalness = c.metal ? .55 : 0; };
      sat(matA, a); sat(matB, b); escuroA.color.set(a.cor).multiplyScalar(.72); escuroB.color.set(b.cor).multiplyScalar(.72);
      for (const o of baloes) {
        const c = par[o.qual]; o.de.copy(o.m.material.color); o.metalDe = o.m.material.metalness; o.para.set(c.cor); o.metalPara = c.metal ? .88 : 0; o.pulsou = false; o.troca = 0;
        if (relogio < .01) { o.m.material.color.copy(o.para); o.m.material.metalness = o.metalPara; o.troca = -1; }
      }
      pintar(texto || 'Sua festa', corA); pintarDisplay(corA); redesenhar();
    },
    painel(t) { texto = t; pintar(t || 'Sua festa', corA); redesenhar(); },
    festejar(cores) {
      if (calmo) return;
      papel.forEach((p, i) => { const s = i % 2 ? 1 : -1; p.x = s * 1.9; p.y = .1; p.z = .7; p.vx = -s * entre(.3, 2.4); p.vy = entre(2.2, 4.6); p.vz = entre(-.6, 1); p.g = entre(3, 9); confete.setColorAt(i, tom.set(cores[i % cores.length])); });
      confete.instanceColor.needsUpdate = true; confete.visible = true; festa = 0;
    },
    ativa(sim) { if (sim === ligada) return; ligada = sim; if (sim) { antes = performance.now(); if (calmo) redesenhar(); else quadro = requestAnimationFrame(laco); } else cancelAnimationFrame(quadro); }
  };
}
