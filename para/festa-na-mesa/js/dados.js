/*
  DADOS DA LOJA — edite aqui.

  modo:      'previa' mostra a mensagem na tela, sem enviar nada à loja.
             'site' abre o WhatsApp da loja com o pedido pronto.
  reserva:   parte paga para reservar (0.30 = 30%).
  balões:    combinações já feitas pela loja. "metal" deixa a cor metalizada;
             "letra" troca a cor do texto do painel quando a primeira é clara demais.
  Os preços da tabela "Compare os kits" ficam no index.html e devem ser iguais a estes.
*/
window.FESTA = {
  modo: 'previa',
  whatsapp: '5551981862247',
  samuel: '5551996263127',
  reserva: 0.30,
  kits: {
    basico:        { nome: 'Kit básico',           preco: 60,  itens: ['Painel personalizado', 'Mini arco de balões', 'Boleira', 'Vaso com arranjo'] },
    intermediario: { nome: 'Kit intermediário',    preco: 70,  itens: ['Painel personalizado', 'Mini arco de balões', 'Boleira', 'Bandejas', 'Vaso com arranjo', 'Displays de mesa'] },
    completo:      { nome: 'Kit completo',         preco: 80,  itens: ['Painel personalizado', 'Mini arco de balões', 'Boleira', 'Bandejas', 'Vaso com arranjo', 'Display de mesa', 'Mesa branca portátil'] },
    premium:       { nome: 'Kit premium completo', preco: 100, itens: ['Painel personalizado', 'Mini arco de balões', 'Boleira e bandejas em MDF', 'Vaso com arranjo', 'Display de mesa', 'Mesa dourada em MDF'] }
  },
  baloes: {
    'Vermelho e dourado': [{ cor: '#d3121f' }, { cor: '#ecb552', metal: true }],
    'Preto e prata':      [{ cor: '#17161a' }, { cor: '#d5d8e0', metal: true }],
    'Verde e dourado':    [{ cor: '#4c7a35' }, { cor: '#efb845', metal: true }],
    'Rosa e marrom':      [{ cor: '#f58ab4', letra: '#8a4d12' }, { cor: '#8a4d12' }],
    'Roxo e pink':        [{ cor: '#8257d6' }, { cor: '#ec2f8c' }],
    'Laranja e pink':     [{ cor: '#fb5a1e' }, { cor: '#e8207c' }]
  }
};
