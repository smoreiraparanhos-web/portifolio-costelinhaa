/** Só para a demonstração: desenhos no lugar das fotos e uma assinatura inventada. */
function torneira(perto) {
  const t = Object.assign(document.createElement('canvas'), { width: 1200, height: 900 }), g = t.getContext('2d');
  const grad = (x1, y1, x2, y2, ...c) => { const d = g.createLinearGradient(x1, y1, x2, y2); c.forEach((k, i) => d.addColorStop(i / (c.length - 1), k)); return d; };
  g.fillStyle = grad(0, 0, 1200, 900, '#dfe7ea', '#b4c3c9'); g.fillRect(0, 0, 1200, 900);
  g.strokeStyle = '#f4f8f9'; g.lineWidth = 7;
  for (let i = 0; i < 9; i++) { g.strokeRect(i * 160 - 40, -10, 160, 160); g.strokeRect(i * 160 - 120, 150, 160, 160); g.strokeRect(i * 160 - 40, 310, 160, 160); g.strokeRect(i * 160 - 120, 470, 160, 160); }
  if (perto) { g.translate(-760, -330); g.scale(1.9, 1.9); }
  g.fillStyle = grad(0, 650, 0, 900, '#6f7c83', '#3f4a50'); g.fillRect(-200, 650, 1700, 400);
  g.fillStyle = grad(0, 690, 0, 860, '#1f272b', '#59666c'); g.beginPath(); g.ellipse(690, 770, 360, 78, 0, 0, 7); g.fill();
  const metal = grad(0, 200, 0, 330, '#fbfdfe', '#8c9aa1', '#e8eef0', '#6d7a81');
  g.fillStyle = grad(330, 0, 430, 0, '#79868d', '#fbfdfe', '#9aa7ad', '#5f6b71'); g.fillRect(330, 240, 100, 430); g.fillRect(300, 640, 160, 34);
  g.strokeStyle = metal; g.lineWidth = 78; g.lineCap = 'butt'; g.beginPath(); g.moveTo(380, 300); g.bezierCurveTo(400, 200, 700, 190, 712, 400); g.stroke();
  g.fillStyle = grad(665, 0, 760, 0, '#5f6b71', '#f4f8f9', '#6d7a81'); g.fillRect(664, 396, 98, 50);
  g.fillStyle = grad(0, 170, 0, 230, '#fbfdfe', '#7d8a91'); g.beginPath(); g.moveTo(330, 240); g.lineTo(350, 180); g.lineTo(560, 128); g.lineTo(566, 156); g.lineTo(430, 240); g.fill();
  for (const [y, r] of [[500, 15], [610, 19]]) { g.fillStyle = grad(700, y - 30, 730, y + 20, '#e6f6ff', '#4fa3d8'); g.beginPath(); g.moveTo(713, y - r * 2.4); g.quadraticCurveTo(713 + r * 1.5, y, 713, y + r); g.quadraticCurveTo(713 - r * 1.5, y, 713, y - r * 2.4); g.fill(); }
  g.strokeStyle = '#bfe4f8'; g.lineWidth = 5; g.beginPath(); g.ellipse(713, 772, 70, 15, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(713, 772, 130, 28, 0, 0, 7); g.stroke();
  return t;
}
export const fotosExemplo = () => [torneira(false), torneira(true)];
export function assinaturaExemplo() {
  const faz = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1))).flat().map(Math.round);
  return [
    faz(16, (t) => [130 - 30 * t + 14 * Math.sin(t * 6), 50 + 190 * t]),
    faz(70, (t) => [70 + 640 * t + 34 * Math.sin(t * 40), 165 - 30 * t - (t < 0.45 && t > 0.3 ? 85 : 34) * Math.cos(t * 40) * (1 - t * 0.55)]),
    faz(26, (t) => [640 + 250 * t, 190 + 34 * Math.sin(t * 5) - 90 * t]),
  ];
}
