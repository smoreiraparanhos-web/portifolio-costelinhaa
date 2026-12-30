// FRETE: tabela por região, a partir do primeiro número do CEP.
// Os valores são ilustrativos. Na loja real, troque o conteúdo de calcularFrete()
// pela consulta aos Correios ou à transportadora; o resto do site não muda.
const REGIOES = {
  0: ['São Paulo', 2190, 5], 1: ['São Paulo', 2190, 5], 2: ['Rio de Janeiro ou Espírito Santo', 2490, 6],
  3: ['Minas Gerais', 2490, 6], 4: ['Bahia ou Sergipe', 3290, 9], 5: ['Nordeste', 3490, 10],
  6: ['Norte ou Nordeste', 3990, 12], 7: ['Centro-Oeste ou Norte', 2990, 8], 8: ['Paraná ou Santa Catarina', 1790, 4],
  9: ['Rio Grande do Sul', 1490, 3],
};
export const FRETE_GRATIS = 19900;

export const limparCep = (t) => t.replace(/\D/g, '').slice(0, 8);
export const mascararCep = (t) => limparCep(t).replace(/^(\d{5})(\d)/, '$1-$2');

export function calcularFrete(cep, subtotal) {
  const n = limparCep(cep);
  if (n.length !== 8) return null;
  const [regiao, valor, dias] = REGIOES[n[0]];
  return {
    regiao,
    opcoes: [
      { id: 'economico', nome: 'Econômico', valor: subtotal >= FRETE_GRATIS ? 0 : valor, dias: dias + 2 },
      { id: 'rapido', nome: 'Rápido', valor: Math.round(valor * 1.7), dias: Math.max(1, dias - 2) },
    ],
  };
}

/** 1 dia útil, 5 dias úteis. */
export const prazo = (n) => (n === 1 ? '1 dia útil' : `${n} dias úteis`);
