/**
 * Fonte única da ficha: a página, a validação e o PDF leem esta lista.
 * Para adaptar a outro cliente, troque EMPRESA e CAMPOS. Nada mais muda.
 */
export const EMPRESA = { nome: 'Oficina Prumo', ramo: 'Reparos residenciais', documento: 'Pedido de visita técnica' };

/** Cada etapa é uma tela do formulário. */
export const ETAPAS = ['Quem vai receber a visita?', 'Onde e quando?', 'O que precisa de reparo?', 'Confira a folha e assine'];

export const CAMPOS = [
  { id: 'nome', etapa: 0, rotulo: 'Nome completo', tipo: 'text', auto: 'name', max: 80, obrigatorio: true, erro: 'Escreva seu nome e sobrenome.' },
  { id: 'telefone', etapa: 0, rotulo: 'WhatsApp com DDD', tipo: 'tel', auto: 'tel-national', max: 16, obrigatorio: true, meia: true, erro: 'Use DDD e número, como (51) 99999-9999.' },
  { id: 'email', etapa: 0, rotulo: 'E-mail', tipo: 'email', auto: 'email', max: 120, obrigatorio: true, meia: true, erro: 'Confira o e-mail. Exemplo: nome@provedor.com' },
  { id: 'endereco', etapa: 1, rotulo: 'Endereço da visita', tipo: 'text', auto: 'street-address', max: 140, obrigatorio: true, erro: 'Informe rua, número e bairro.' },
  { id: 'dia', etapa: 1, rotulo: 'Melhor dia', tipo: 'date', obrigatorio: true, meia: true, erro: 'Escolha uma data a partir de hoje.' },
  { id: 'periodo', etapa: 1, rotulo: 'Período', tipo: 'opcoes', opcoes: ['Manhã', 'Tarde'], obrigatorio: true, meia: true, erro: 'Escolha manhã ou tarde.' },
  { id: 'servico', etapa: 2, rotulo: 'Serviço', tipo: 'opcoes', opcoes: ['Elétrica', 'Hidráulica', 'Pintura', 'Marcenaria'], obrigatorio: true, erro: 'Escolha um serviço.' },
  { id: 'descricao', etapa: 2, rotulo: 'O que precisa ser feito', tipo: 'texto', max: 800, obrigatorio: true, erro: 'Descreva o problema com pelo menos 10 letras.' },
  { id: 'fotos', etapa: 2, rotulo: 'Fotos do problema (até 3, opcional)', noPapel: 'Fotos', tipo: 'fotos' },
  { id: 'assinatura', etapa: 3, rotulo: 'Assine com o dedo ou o mouse (opcional)', noPapel: 'Assinatura', tipo: 'assinatura' },
];
export const CAMPOS_TEXTO = CAMPOS.filter((c) => !['fotos', 'assinatura'].includes(c.tipo));
export const FOTOS = { maximo: 3, lado: 1280, bytes: 900_000 };
/** A assinatura é vetor: traços com pares x, y dentro desta área. */
export const ASSINATURA = { L: 1000, A: 300, tracos: 80, numeros: 6000 };

const FUSO = 'America/Sao_Paulo';
export const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date());
export const agora = () => new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, dateStyle: 'short', timeStyle: 'short' }).format(new Date());

const dataValida = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().startsWith(v) && v >= hoje();
};

const REGRAS = {
  nome: (v) => /\p{L}{2,}\s+\p{L}/u.test(v),
  telefone: (v) => /^[1-9]{2}9?\d{8}$/.test(v.replace(/\D/g, '')),
  email: (v) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(v),
  endereco: (v) => v.length >= 8,
  dia: dataValida,
  descricao: (v) => v.length >= 10,
};

/** Guarda só os campos conhecidos, como texto e dentro do limite. */
export function limpar(entrada = {}) {
  return Object.fromEntries(CAMPOS_TEXTO.map(({ id, max = 40, tipo }) => {
    let v = typeof entrada?.[id] === 'string' ? entrada[id].replace(/\r\n?/g, '\n') : '';
    v = tipo === 'texto' ? v.replace(/[^\P{Cc}\n]/gu, '') : v.replace(/\p{Cc}/gu, ' ');
    return [id, v.trim().slice(0, max)];
  }));
}

/** Devolve { campo: mensagem }. Objeto vazio significa ficha correta. */
export function validar(dados) {
  const erros = {};
  for (const c of CAMPOS_TEXTO) {
    const v = dados[c.id];
    const ok = !v ? !c.obrigatorio : c.opcoes ? c.opcoes.includes(v) : (REGRAS[c.id]?.(v) ?? true);
    if (!ok) erros[c.id] = c.erro;
  }
  return erros;
}

/** Confere fotos (JPEG em base64) e assinatura. Devolve null se algo não for o esperado. */
export function limparAnexos({ fotos = [], assinatura = [] } = {}) {
  if (!Array.isArray(fotos) || fotos.length > FOTOS.maximo || !Array.isArray(assinatura) || assinatura.length > ASSINATURA.tracos) return null;
  if (!fotos.every((f) => typeof f === 'string' && f.length < FOTOS.bytes * 1.34 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(f))) return null;
  if (!assinatura.every((t) => Array.isArray(t) && t.length % 2 === 0 && t.every(Number.isFinite))) return null;
  if (assinatura.flat().length > ASSINATURA.numeros) return null;
  return { fotos, assinatura: assinatura.map((t) => t.map((n, i) => Math.round(Math.min(i % 2 ? ASSINATURA.A : ASSINATURA.L, Math.max(0, n))))) };
}

export const mostrar = (campo, v) =>
  v && campo.tipo === 'date' ? v.split('-').reverse().join('/') : v;

export function novoProtocolo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const sorteio = crypto.getRandomValues(new Uint8Array(5));
  return `${hoje().replaceAll('-', '').slice(2)}-${[...sorteio].map((n) => letras[n % 32]).join('')}`;
}
