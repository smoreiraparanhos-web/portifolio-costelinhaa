import { PAGINA } from './desenho.js';

/**
 * Cena 3D da folha. Só redesenha quando algo muda: parada, não gasta bateria.
 * Devolve null se o aparelho não tiver WebGL; a página usa a folha plana.
 */
const L = 4.2, A = (L * PAGINA.A) / PAGINA.L, EL = L * 1.08, EA = (A / 3) * 1.16;
const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const entre = (t, a, b) => suave(Math.min(1, Math.max(0, (t - a) / (b - a))));
const DURACAO = 4;

export function criarCena(canvas, telaFolha) {
  const T = window.THREE;
  if (!T) return null;
  let r;
  try { r = new T.WebGLRenderer({ canvas, antialias: true }); } catch { return null; }
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  r.outputEncoding = T.sRGBEncoding;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 60);
  const cor = (h) => new T.Color(h).convertSRGBToLinear();
  cena.background = cor('#1b2bc4');

  const fosco = (o) => new T.MeshStandardMaterial({ roughness: 0.92, metalness: 0, ...o });
  const parede = new T.Mesh(new T.PlaneGeometry(80, 60), fosco({ color: cor('#2336ea') }));
  parede.position.z = -1; parede.receiveShadow = true; cena.add(parede);
  cena.add(new T.HemisphereLight(0xffffff, 0xaab4ff, 0.56));
  const luz = new T.SpotLight(0xfff6e2, 0.62, 0, 0.62, 0.9, 0);
  luz.position.set(-6, 9, 13); luz.target.position.set(1, -0.5, 0);
  luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.radius = 7; luz.shadow.bias = -0.0006;
  luz.shadow.camera.near = 5; luz.shadow.camera.far = 30;
  cena.add(luz, luz.target);

  /* ---------- prumo de latão: pêndulo de verdade, com peso e atrito ---------- */
  const estudio = new T.Scene(); estudio.background = cor('#16239f');
  [[0, 6, 2, 7, 3, 9], [-6, 1, 3, 2, 7, 5], [6, -1, 4, 1.2, 6, 3]].forEach(([px, py, pz, l, a, f]) => {
    const m = new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ color: new T.Color(f, f * 0.95, f * 0.82), side: T.DoubleSide }));
    m.position.set(px, py, pz); m.lookAt(0, 0, 0); estudio.add(m);
  });
  const gerador = new T.PMREMGenerator(r), reflexo = gerador.fromScene(estudio, 0.03).texture; gerador.dispose();
  const latao = new T.MeshStandardMaterial({ color: cor('#e8b23a'), metalness: 1, roughness: 0.24, envMap: reflexo, envMapIntensity: 1.1 });
  const FIO = 8, prumo = new T.Group(); cena.add(prumo);
  const perfil = [[0, -0.95], [0.03, -0.9], [0.09, -0.7], [0.33, 0], [0.37, 0.14], [0.37, 0.3], [0.33, 0.35], [0.33, 0.39], [0.36, 0.42], [0.36, 0.48], [0.3, 0.55], [0.13, 0.62], [0.11, 0.76], [0.14, 0.79], [0.14, 0.86], [0.05, 0.92], [0, 0.92]];
  const peso = new T.Mesh(new T.LatheGeometry(perfil.map(([a, b]) => new T.Vector2(a, b)), 72), latao);
  const fio = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, FIO, 8), fosco({ color: cor('#fff7dd') }));
  peso.position.y = -FIO - 0.92; fio.position.y = -FIO / 2; peso.castShadow = fio.castShadow = true; prumo.add(peso, fio);
  const giro = { a: calmo ? 0 : 0.34, b: calmo ? 0 : -0.1, va: 0, vb: 0 };

  /* ---------- papel: frente impressa e verso em branco na mesma malha ---------- */
  const textura = new T.CanvasTexture(telaFolha);
  textura.encoding = T.sRGBEncoding; textura.anisotropy = r.capabilities.getMaxAnisotropy();
  const NX = 28, NY = 60;
  const papel = (frente, verso) => {
    const g = new T.PlaneGeometry(L, A, NX, NY), grupo = new T.Group();
    const f = new T.Mesh(g, fosco({ side: T.FrontSide, ...frente })), v = new T.Mesh(g, fosco({ side: T.BackSide, color: cor(verso) }));
    f.castShadow = v.castShadow = true; grupo.add(f, v); grupo.userData = { g, base: g.attributes.position.array.slice() };
    return grupo;
  };
  const dobrar = (grupo, curva, baixo, cima) => {
    const { g, base } = grupo.userData, p = g.attributes.position.array, d = A / 6;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i]; let y = base[i + 1], z = 0;
      const c = Math.max(0, (x / L - y / A - 0.35) / 0.65), k = Math.max(0, (y / A - x / L - 0.6) / 0.4);
      const solta = curva * (0.22 * (x / L) ** 2 * 4 + 1.15 * c * c + 0.3 * k * k);
      if (y < -d) { const q = -d - y; y = -d - q * Math.cos(baixo); z = q * Math.sin(baixo) + 0.012 * (baixo / Math.PI); }
      else if (y > d) { const q = y - d; y = d + q * Math.cos(cima); z = q * Math.sin(cima) + 0.024 * (cima / Math.PI); }
      p[i] = x; p[i + 1] = y; p[i + 2] = z + solta;
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  const conjunto = new T.Group(); cena.add(conjunto);
  const folha = papel({ map: textura }, '#f3f4fb'); conjunto.add(folha);
  const vias = [['#ffe14d', 0.1, -0.05, -0.055, -0.2], ['#ff9db4', 0.2, -0.12, -0.115, -0.4]].map(([c, x, y, giro, z]) => {
    const v = papel({ color: cor(c) }, c);
    v.children[0].receiveShadow = true;
    v.userData.casa = { x, y, z, giro }; dobrar(v, 0.5, 0, 0); conjunto.add(v); return v;
  });

  /* ---------- envelope ---------- */
  const env = new T.Group(); conjunto.add(env);
  const forma = (pts) => new T.ShapeGeometry(new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))));
  const peca = (geo, c, z) => { const m = new T.Mesh(geo, fosco({ color: cor(c), side: T.DoubleSide })); m.position.z = z; m.castShadow = m.receiveShadow = true; return m; };
  const x = EL / 2, h = EA / 2;
  env.add(peca(forma([[-x, -h], [x, -h], [x, h], [-x, h]]), '#e9c21f', -0.04));
  env.add(peca(forma([[-x, -h], [x, -h], [x, h], [0, -h * 0.12], [-x, h]]), '#ffe14d', 0.09));
  const aba = peca(forma([[-x, 0], [x, 0], [0, h * 1.25]]), '#ffd92e', 0); env.add(aba);
  const telaSelo = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
  const texSelo = new T.CanvasTexture(telaSelo); texSelo.encoding = T.sRGBEncoding;
  const selo = new T.Mesh(new T.CircleGeometry(0.62, 48), fosco({ map: texSelo }));
  selo.position.set(0, -h * 0.2, 0.15); selo.castShadow = true; env.add(selo);
  const pintarSelo = (protocolo) => {
    const g = telaSelo.getContext('2d'); g.fillStyle = '#1f2fc4'; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.fillRect(253, 70, 6, 90); g.beginPath(); [[232, 160], [280, 160], [280, 194], [256, 250], [232, 194]].forEach((q) => g.lineTo(...q)); g.fill();
    g.font = '700 74px Helvetica, Arial, sans-serif'; const [a, b] = protocolo.split('-');
    g.fillText(b ?? '', 256, 340); g.font = '400 46px Helvetica, Arial, sans-serif'; g.fillText(a, 256, 400);
    texSelo.needsUpdate = true;
  };

  /* ---------- estado ---------- */
  let larg = 1, alt = 1, foco = null, abertura = true, abre = 0, envio = 0, inicio = null, pronto = null, quadro = 0, antes = 0;
  const mira = { x: 0, y: 0, z: 14 }, rato = { x: 0, y: 0, ax: 0, ay: 0 }; let batida = 0, entrada = calmo ? 1 : 0;
  const lado = () => larg > 860;

  function alvo() {
    const tan = Math.tan((15 * Math.PI) / 180), asp = larg / alt;
    const total = lado() ? Math.max((A * 1.16) / 2 / tan, (L * 2.25) / 2 / tan / asp) : Math.max((L * 1.12) / 2 / tan / asp, 2.5 / 2 / tan);
    if (inicio !== null || envio) return { y: lado() ? 0 : -0.1, z: Math.max(total * (lado() ? 1 : 1.2), (EA * (envio < 1 ? 2.4 : 1.25)) / 2 / tan) };
    if (abertura) return { y: 0.15, z: lado() ? total * 1.12 : Math.max(total * 1.45, (A * 1.12) / 2 / tan) };
    const z = foco && lado() ? total * 0.8 : total, visivel = z * tan;
    const y = foco ? A / 2 - ((foco.y + foco.a / 2) / PAGINA.A) * A : A / 2;
    const sobra = Math.max(0, A / 2 + 0.25 - visivel);
    return { y: Math.min(sobra, Math.max(-sobra, y)), z };
  }

  function posar(s) {
    const saida = entre(s, 0, 0.9), dobra1 = entre(s, 0.45, 1.25), dobra2 = entre(s, 1, 1.85);
    dobrar(folha, 1 - entre(s, 0, 0.6), dobra1 * Math.PI, dobra2 * Math.PI);
    vias.forEach((v, i) => { const c = v.userData.casa; v.position.set(c.x + saida * 12, c.y - saida * (1 + i), c.z); v.rotation.z = c.giro - saida * 0.5; v.visible = saida < 1; });
    const chega = entre(s, 1.4, 2.15), entra = entre(s, 2.15, 2.85), fecha = entre(s, 2.8, 3.45), cola = entre(s, 3.4, 3.75), centro = entre(s, 2.6, 3.6);
    env.visible = s > 1.4;
    env.position.y = -7 + chega * 6.2 + centro * 0.8;
    folha.position.y = chega * 1.35 * (1 - entra) + entra * env.position.y;
    folha.position.z = 0.02;
    aba.position.set(0, h, -0.03 + fecha * 0.15); aba.rotation.x = fecha * Math.PI;
    selo.visible = cola > 0; selo.scale.setScalar(1 + (1 - cola) * 0.9); selo.material.transparent = cola < 1; selo.material.opacity = cola;
    selo.rotation.z = -0.12;
  }

  function desenhar(agora) {
    quadro = 0;
    const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016); antes = agora;
    const k = calmo ? 1 : 1 - Math.exp(-dt * 5.5);
    if (inicio !== null) {
      envio = calmo ? 1 : Math.min(1, (agora - inicio) / 1000 / DURACAO);
      posar(envio * DURACAO);
      if (envio === 1) { inicio = null; pronto?.(); }
    }
    const a = alvo();
    mira.y += (a.y - mira.y) * k; mira.z += (a.z - mira.z) * k;
    rato.ax += (rato.x - rato.ax) * k; rato.ay += (rato.y - rato.ay) * k;
    batida *= Math.exp(-dt * 11); entrada += (1 - entrada) * (calmo ? 1 : 1 - Math.exp(-dt * 3));
    const visL = 2 * mira.z * Math.tan((15 * Math.PI) / 180) * cam.aspect;
    cam.position.set(lado() ? -visL * 0.23 : 0, mira.y, mira.z);
    const forca = lado() ? 1 : 0.35;
    conjunto.rotation.set(-0.04 * forca + rato.ay * 0.05 + batida * 0.012, -0.2 * forca + rato.ax * 0.1, -0.025 * forca);
    conjunto.position.y = (1 - entrada) * -2.4; conjunto.position.z = -batida * 0.03;
    abre += ((abertura ? 0 : 1) - abre) * (calmo ? 1 : 1 - Math.exp(-dt * 3.6));
    const f = 1 - abre;
    conjunto.rotation.x -= f * 0.52; conjunto.rotation.y -= f * 0.26; conjunto.rotation.z += f * 0.3;
    conjunto.position.z += f * 1.9; conjunto.position.x = f * 0.25;
    if (!calmo) {
      giro.va += (-7 * giro.a - 0.55 * giro.va) * dt; giro.vb += (-7 * giro.b - 0.55 * giro.vb) * dt;
      giro.a += giro.va * dt; giro.b += giro.vb * dt;
    }
    prumo.rotation.set(giro.b * 0.4, 0, giro.a * 0.4);
    const some = envio || inicio !== null || !lado() ? abre * 7 : 0, e = 1 - abre * 0.42;
    prumo.scale.setScalar(e);
    prumo.position.set((lado() ? 1.45 : 1.15) * f + 2.2 * abre, (FIO + 0.1) * e + f * 0.2 + abre * 1.9 + some, 3.9 * f + 0.8 * abre);
    r.render(cena, cam);
    const viva = Math.abs(giro.a) + Math.abs(giro.b) + Math.abs(giro.va) + Math.abs(giro.vb) + Math.abs((abertura ? 0 : 1) - abre);
    const parado = viva < 0.006 && inicio === null && Math.abs(a.y - mira.y) + Math.abs(a.z - mira.z) + Math.abs(rato.x - rato.ax) + Math.abs(rato.y - rato.ay) + batida + (1 - entrada) < 0.004;
    if (!parado) pedir();
  }
  const pedir = () => { if (!quadro) { quadro = requestAnimationFrame(desenhar); } };
  const acordar = () => { if (!quadro) antes = performance.now(); pedir(); };

  const medidor = new ResizeObserver(() => {
    larg = innerWidth; alt = canvas.clientHeight || 1;
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(canvas.clientWidth, alt, false);
    cam.aspect = canvas.clientWidth / alt; cam.updateProjectionMatrix(); acordar();
  });
  medidor.observe(canvas);
  if (!calmo && matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { const nx = e.clientX / innerWidth - 0.5; giro.va += Math.max(-0.5, Math.min(0.5, (nx - rato.x) * 1.6)); rato.x = nx; rato.y = e.clientY / innerHeight - 0.5; acordar(); });
  posar(0); larg = innerWidth; alt = canvas.clientHeight || 1; mira.z = alvo().z; mira.y = alvo().y;

  return {
    atualizar(tecla) { textura.needsUpdate = true; if (tecla && !calmo) batida = 1; acordar(); },
    entrar() { abertura = false; giro.va += 1.2; acordar(); },
    balancar() { if (!calmo) giro.va -= 0.9; acordar(); },
    focar(pos) { foco = pos ?? null; acordar(); },
    enviar(protocolo) { pintarSelo(protocolo); inicio = performance.now(); acordar(); return new Promise((ok) => { pronto = ok; }); },
    reiniciar() { inicio = null; envio = 0; foco = null; entrada = calmo ? 1 : 0; posar(0); acordar(); },
  };
}
