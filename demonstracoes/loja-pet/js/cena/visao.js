// Aproximação da visão do cachorro. Ele tem dois tipos de cone (azul-violeta e
// amarelo-esverdeado), por isso vermelho e verde viram quase o mesmo tom.
// A conta é feita em luz linear, que é como o Three.js guarda as cores.
export function comoCachorro(cor, alvo) {
  const { r, g, b } = cor;
  const quente = 0.29275 * r + 0.70725 * g - 0.02978 * b;
  const frio = -0.02234 * r + 0.02234 * g + b;
  return alvo.setRGB(Math.max(0, quente), Math.max(0, quente), Math.max(0, frio));
}
