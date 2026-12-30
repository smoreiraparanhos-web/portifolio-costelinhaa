// CATÁLOGO: para trocar preço, texto ou produto, mexa só neste arquivo.
// "preco" está em centavos (7990 = R$ 79,90): conta com número inteiro não erra arredondamento.
// "modelo" é o nome da peça 3D em js/cena/modelos.js.

export const CORES = { azul: 'Azul', amarelo: 'Amarelo' };

export const TIPOS = {
  buscar: 'Buscar',
  roer: 'Roer',
  puxar: 'Puxar',
  casa: 'Comer e descansar',
};

export const PRODUTOS = [
  {
    id: 'bola-quique', modelo: 'bola', nome: 'Bola Quique', tipo: 'buscar', preco: 3990,
    resumo: 'Borracha maciça que quica alto e boia na água.',
    texto: 'Feita para jogar longe muitas vezes seguidas. O friso em relevo dá pegada para a boca e faz a bola mudar de direção quando quica.',
    ficha: { Material: 'Borracha natural maciça', Limpeza: 'Água e sabão neutro', Cuidado: 'Troque quando aparecer rachadura' },
    tamanhos: { P: '5 cm', M: '6,5 cm', G: '8 cm' },
  },
  {
    id: 'osso-teimoso', modelo: 'osso', nome: 'Osso Teimoso', tipo: 'roer', preco: 5490,
    resumo: 'Para quem rói a perna da mesa.',
    texto: 'Borracha densa com pontas largas, que o cachorro segura com as patas sem o osso escapar. Pode ir ao congelador para ficar mais firme.',
    ficha: { Material: 'Borracha termoplástica', Limpeza: 'Parte de cima da lava-louças', Cuidado: 'Supervisione as primeiras mordidas' },
    tamanhos: { P: '11 cm', M: '15 cm', G: '19 cm' },
  },
  {
    id: 'argola-puxa', modelo: 'argola', nome: 'Argola Puxa-Puxa', tipo: 'puxar', preco: 4990,
    resumo: 'Lugar para a sua mão e para a boca dele.',
    texto: 'Os gomos impedem que a argola escorregue molhada. O vão é largo: a mão segura de um lado, bem longe dos dentes.',
    ficha: { Material: 'Borracha flexível', Limpeza: 'Água e sabão neutro', Cuidado: 'Puxe na altura do cachorro, sem erguer' },
    tamanhos: { P: '14 cm', M: '19 cm', G: '24 cm' },
  },
  {
    id: 'corda-dois-nos', modelo: 'corda', nome: 'Corda Dois Nós', tipo: 'puxar', preco: 3490,
    resumo: 'Algodão trançado, dois nós apertados.',
    texto: 'Serve para cabo de guerra a dois ou para ele sacudir sozinho. A trança de duas cores ajuda a achar a corda no quintal.',
    ficha: { Material: 'Algodão trançado', Limpeza: 'Máquina de lavar, água fria', Cuidado: 'Corte os fios que se soltarem' },
    tamanhos: { P: '22 cm', M: '30 cm', G: '40 cm' },
  },
  {
    id: 'disco-planador', modelo: 'disco', nome: 'Disco Planador', tipo: 'buscar', preco: 4490,
    resumo: 'Voa reto e dobra na boca.',
    texto: 'Borracha macia no lugar do plástico duro, para ele pegar no ar sem machucar a gengiva. A borda alta facilita recolher do chão.',
    ficha: { Material: 'Borracha macia', Limpeza: 'Água e sabão neutro', Cuidado: 'Jogue baixo para poupar os saltos' },
    tamanhos: { P: '16 cm', M: '20 cm', G: '24 cm' },
  },
  {
    id: 'pote-devagar', modelo: 'pote', nome: 'Pote Devagar', tipo: 'casa', preco: 6990,
    resumo: 'Para quem engole a ração sem mastigar.',
    texto: 'Os anéis no fundo separam os grãos, e ele precisa trabalhar com a língua para alcançar cada um. A base larga não vira.',
    ficha: { Material: 'Polipropileno sem BPA', Limpeza: 'Lava-louças', Cuidado: 'Lave todos os dias' },
    tamanhos: { P: '300 ml', M: '700 ml', G: '1,2 litro' },
  },
  {
    id: 'coleira-passeio', modelo: 'coleira', nome: 'Coleira Passeio', tipo: 'casa', preco: 5990,
    resumo: 'Fita larga, fecho firme, plaquinha inclusa.',
    texto: 'A fita larga distribui a força do puxão. A plaquinha redonda tem espaço para gravar o nome e o seu telefone.',
    ficha: { Material: 'Fita de náilon e fecho de acetal', Limpeza: 'À mão, secar à sombra', Cuidado: 'Deixe folga de dois dedos' },
    tamanhos: { P: '25 a 35 cm', M: '35 a 50 cm', G: '50 a 65 cm' },
  },
  {
    id: 'cama-ninho', modelo: 'cama', nome: 'Cama Ninho', tipo: 'casa', preco: 18990,
    resumo: 'Borda alta para apoiar a cabeça.',
    texto: 'Para o cachorro que dorme enrolado. A borda firme vira travesseiro e a almofada do meio sai para lavar.',
    ficha: { Material: 'Pelúcia curta e fibra siliconada', Limpeza: 'Máquina de lavar, ciclo delicado', Cuidado: 'Seque por completo antes de usar' },
    tamanhos: { P: '50 cm', M: '70 cm', G: '95 cm' },
  },
];

export const acharProduto = (id) => PRODUTOS.find((p) => p.id === id);
export const foto = (p, cor) => `img/produtos/${p.modelo}-${cor}.webp`;
export const reais = (centavos) =>
  (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
