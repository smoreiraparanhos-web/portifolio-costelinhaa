// Peças 3D da loja, criadas por código: não há arquivo de modelo para baixar.
// Cada função devolve um grupo com cerca de 2 unidades de largura.
import * as T from '../vendor/three.js';

export const TINTA = {
  azul: '#1746d1', amarelo: '#ffc814', vermelho: '#bc3a28', branco: '#f4f5f8', metal: '#c9ced8',
};
const par = (cor) => (cor === 'azul' ? 'amarelo' : 'azul');

const borracha = (cor, rugoso = 0.42) =>
  new T.MeshPhysicalMaterial({ color: TINTA[cor], roughness: rugoso, clearcoat: 0.25, clearcoatRoughness: 0.5 });
const tecido = (cor) => new T.MeshStandardMaterial({ color: TINTA[cor], roughness: 0.95 });

function peca(grupo, geo, mat, pos, rot) {
  const m = new T.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true;
  grupo.add(m);
  return m;
}

class Curva extends T.Curve {
  constructor(f) { super(); this.f = f; }
  getPoint(t, v = new T.Vector3()) { return v.set(...this.f(t)); }
}

function bola(cor) {
  const g = new T.Group();
  peca(g, new T.SphereGeometry(1, 64, 48), borracha(cor));
  // Curva da bola de tênis: fica sempre sobre a esfera de raio 1.
  const friso = new Curva((t) => {
    const a = t * Math.PI * 2;
    return [0.75 * Math.cos(a) + 0.25 * Math.cos(3 * a), 0.75 * Math.sin(a) - 0.25 * Math.sin(3 * a), 0.866 * Math.sin(2 * a)];
  });
  peca(g, new T.TubeGeometry(friso, 180, 0.065, 12, true), borracha(cor === 'vermelho' ? 'vermelho' : par(cor)));
  return g;
}

function osso(cor) {
  const g = new T.Group();
  const m = borracha(cor);
  peca(g, new T.CapsuleGeometry(0.29, 1.2, 12, 32), m, null, [0, 0, Math.PI / 2]);
  for (const x of [-0.76, 0.76]) for (const y of [-0.25, 0.25]) {
    const p = peca(g, new T.SphereGeometry(0.35, 32, 24), m, [x, y, 0]);
    p.scale.z = 0.92;
  }
  for (const x of [-0.24, 0, 0.24]) peca(g, new T.TorusGeometry(0.29, 0.045, 12, 40), borracha(par(cor)), [x, 0, 0], [0, Math.PI / 2, 0]);
  return g;
}

function argola(cor) {
  const g = new T.Group();
  const geo = new T.TorusGeometry(0.78, 0.24, 32, 160);
  const p = geo.attributes.position;
  const v = new T.Vector3(); const c = new T.Vector3();
  for (let i = 0; i < p.count; i++) {       // gomos: o tubo engrossa e afina 12 vezes
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.y, v.x);
    c.set(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0);
    v.sub(c).multiplyScalar(0.86 + 0.24 * Math.abs(Math.cos(a * 6))).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  peca(g, geo, borracha(cor));
  return g;
}

function corda(cor) {
  const g = new T.Group();
  const cores = [cor, 'branco', cor, par(cor)];
  cores.forEach((c, i) => {
    const fase = (i / cores.length) * Math.PI * 2;
    const fio = new Curva((t) => {
      const a = fase + t * Math.PI * 7;
      return [(t - 0.5) * 1.7, Math.cos(a) * 0.12, Math.sin(a) * 0.12];
    });
    peca(g, new T.TubeGeometry(fio, 160, 0.105, 12), tecido(c));
  });
  for (const lado of [-1, 1]) {
    peca(g, new T.TorusKnotGeometry(0.17, 0.115, 120, 16, 2, 3), tecido(cor), [lado * 0.72, 0, 0], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 16; i++) {          // franja
      const a = i * 2.4; const r = 0.035 * Math.sqrt(i);
      const f = peca(g, new T.CapsuleGeometry(0.032, 0.3, 4, 8), tecido(i % 3 ? cor : 'branco'),
        [lado * 1.06, Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5]);
      f.rotation.set(0, Math.sin(a) * -0.35 * lado, Math.PI / 2 + Math.cos(a) * 0.35 * lado);
    }
  }
  return g;
}

const torno = (pontos, mat, g, n = 96) =>
  peca(g, new T.LatheGeometry(new T.SplineCurve(pontos.map(([x, y]) => new T.Vector2(x, y))).getPoints(90), n), mat);

function disco(cor) {
  const g = new T.Group();
  const m = borracha(cor); m.side = T.DoubleSide;
  torno([[0.001, 0.16], [0.35, 0.16], [0.7, 0.13], [0.9, 0.04], [0.98, -0.12], [0.93, -0.18], [0.87, -0.12], [0.8, 0.02], [0.5, 0.07], [0.001, 0.08]], m, g);
  for (const r of [0.3, 0.45, 0.6]) peca(g, new T.TorusGeometry(r, 0.022, 10, 90), borracha(par(cor)), [0, 0.158 - (r > 0.5 ? 0.012 : 0), 0], [Math.PI / 2, 0, 0]);
  return g;
}

function pote(cor) {
  const g = new T.Group();
  const m = borracha(cor, 0.3); m.side = T.DoubleSide;
  torno([[0.001, -0.24], [0.6, -0.25], [1, -0.25], [1.03, -0.18], [0.92, 0.1], [0.84, 0.26], [0.77, 0.27], [0.72, 0.16], [0.6, -0.1], [0.3, -0.16], [0.001, -0.16]], m, g);
  const anel = borracha(par(cor), 0.3);
  // Anéis abertos: é por essas passagens que a língua alcança a ração.
  peca(g, new T.TorusGeometry(0.46, 0.06, 16, 80, Math.PI * 1.6), anel, [0, -0.07, 0], [Math.PI / 2, 0, 0.4]);
  peca(g, new T.TorusGeometry(0.22, 0.06, 16, 60, Math.PI * 1.4), anel, [0, -0.09, 0], [Math.PI / 2, 0, 2.6]);
  return g;
}

function coleira(cor) {
  const g = new T.Group();
  const fita = tecido(cor); fita.side = T.DoubleSide;
  peca(g, new T.LatheGeometry([[0.86, -0.15], [0.9, -0.15], [0.9, 0.15], [0.86, 0.15], [0.86, -0.15]].map(([x, y]) => new T.Vector2(x, y)), 96), fita);
  for (const y of [-0.095, 0.095]) peca(g, new T.TorusGeometry(0.9, 0.013, 8, 96), tecido(par(cor)), [0, y, 0], [Math.PI / 2, 0, 0]);
  const metal = new T.MeshStandardMaterial({ color: TINTA.metal, roughness: 0.25, metalness: 0.9 });
  const fecho = borracha(par(cor));
  peca(g, new T.BoxGeometry(0.44, 0.38, 0.13), fecho, [-0.62, 0, 0.64], [0, -0.77, 0]);
  peca(g, new T.BoxGeometry(0.2, 0.2, 0.16), fecho, [-0.63, 0, 0.65], [0, -0.77, 0]);
  peca(g, new T.TorusGeometry(0.12, 0.026, 12, 40), metal, [0, -0.2, 0.93]);
  peca(g, new T.CylinderGeometry(0.21, 0.21, 0.035, 48), borracha(par(cor), 0.25), [0, -0.5, 0.95], [Math.PI / 2, 0, 0]);
  peca(g, new T.TorusGeometry(0.21, 0.022, 10, 48), metal, [0, -0.5, 0.95]);
  return g;
}

function cama(cor) {
  const g = new T.Group();
  // Superfície ondulada em senos somados: dá volume de estofado sem usar textura.
  const estofar = (geo, f) => {
    const p = geo.attributes.position; const n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const d = f(p.getX(i), p.getY(i), p.getZ(i));
      p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const borda = estofar(new T.TorusGeometry(0.74, 0.29, 40, 200), (x, y) => -0.035 * Math.pow(Math.abs(Math.cos(Math.atan2(y, x) * 5)), 14));
  peca(g, borda, tecido(cor), [0, 0.05, 0], [Math.PI / 2, 0, 0]);
  const almofada = estofar(new T.SphereGeometry(0.72, 64, 40), (x, y, z) => 0.02 * Math.sin(x * 9) * Math.sin(z * 9));
  peca(g, almofada, tecido(par(cor)), [0, -0.06, 0]).scale.y = 0.3;
  return g;
}

export const MODELOS = { bola, osso, argola, corda, disco, pote, coleira, cama };

// Inclinação que mostra melhor cada peça na foto e na página do produto.
export const POSE = {
  bola: [0.5, 0.5, 0.1], osso: [-0.5, 0.35, 0.5], argola: [-0.55, 0.45, 0], corda: [0.1, 0.3, 0.55],
  disco: [0.85, 0, -0.3], pote: [0.72, 0.3, 0], coleira: [0.42, 0.25, 0.06], cama: [0.72, 0, 0],
};
