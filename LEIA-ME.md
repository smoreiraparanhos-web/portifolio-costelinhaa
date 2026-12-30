# Portfólio — Samuel Paranhos

Site estático em HTML, CSS e JavaScript; só a loja de luz usa uma biblioteca (Three.js, já incluída), pronto para o GitHub Pages.

## Estrutura

```
index.html                      conteúdo: início com simulador, exemplos por ramo (carrossel), clientes, rotina, soluções, como funciona, contato e perguntas
proposta.html                   página "Solicitar proposta": cinco blocos que viram uma solicitação no WhatsApp
css/estilo.css                  apresentação (cores, fonte e medidas no topo, em :root)
css/proposta.css                só o que é da página da proposta (cores e botões vêm de estilo.css)
para/<loja>/                    proposta particular de uma loja (fora do Google, sem link no site)
para/para.css                   só o que é das propostas
demonstracoes/<nome>/           demonstrações completas com link na vitrine (negócios fictícios, fora do Google)
js/dados.js                     ← EDITE AQUI: WhatsApp, e-mail e GitHub
js/principal.js                 comportamento: menu das telas pequenas, faixa de progresso, entrada das seções, barra do celular, contato e formulário
js/simulador.js                 nome + ramo montam a tela do celular; a escolha vira a mensagem que o dono receberia
js/aparelho.js                  celular 3D da abertura: agarrar, girar, virar e voltar com inércia
js/loja.js                      liga a rolagem à loja de luz e só baixa a cena quando ela se aproxima
js/cena-loja.js                 cena 3D da loja: fios, pétalas, vitrine e letreiro (WebGL com shaders próprios)
js/vendor/three-0.170.min.js    Three.js 0.170 reduzido ao que a cena usa
js/conta.js                     conta do tempo gasto com perguntas repetidas
js/carrossel.js                 viagem pelos sites: ciclo contínuo em profundidade, arraste, setas e pontos
js/liquidos.js                  botões líquidos: um shader desenha o derrame, as bolhas e os respingos
js/ramos.js                     escolha de ramo: mostra um ramo por vez e leva o carrossel ao exemplo
js/proposta.js                  resumo, envio, cópia, abas e respostas guardadas no navegador
assets/projetos/<projeto>/      capturas reais (WebP) geradas pelo script
assets/img/                     ícone da aba e imagem de compartilhamento
ferramentas/capturar-telas.mjs  gera as capturas a partir de cópias locais dos projetos
robots.txt, sitemap.xml         para os buscadores
```

## Ver no computador

```
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.

## Editar

- **Contato:** em `js/dados.js`. O botão do WhatsApp, a lista "Onde me encontrar" e o destino do formulário saem desses dados. Ao trocar, atualize também o `<noscript>` da seção de contato no `index.html`.
- **Formulário:** não envia nada sozinho. Ele monta a mensagem e abre o WhatsApp para a pessoa conferir e enviar.
- **Página da proposta:** para incluir uma opção, copie um `<label>` do grupo em `proposta.html` e troque o `value` (é o texto que vai na mensagem). Os rótulos de cada linha ficam em `montar()`, no `js/proposta.js`, usada tanto no resumo quanto no envio.
- **Projeto:** os cartões ficam no carrossel (`#trilho`), clientes primeiro. Cada `<li class="projeto">` tem a imagem, a condição do projeto (cliente, proposta, conceito, projeto próprio, demonstração), nome, resumo, dois destaques e o link. Descreva a condição real e não inclua resultados que não possam ser comprovados.
- **Ramos:** cada `<li>` de `#ramos` tem o ramo, a frase, o exemplo e a mensagem do WhatsApp (`data-wpp`). `data-projeto` liga o ramo ao cartão do carrossel com o mesmo nome.
- **Convites:** todo link com `data-wpp` abre o WhatsApp. Vazio, usa a mensagem de `js/dados.js`.
- **Quem entra na vitrine:** clientes reais e demonstrações. Site feito para oferecer a uma loja fica fora daqui até a loja virar cliente. As capturas da Locomotiva, JM Açaí, Acimar e LS Stores continuam em `assets/projetos/`.
- **Nova proposta:** copie `para/locomotiva/` para `para/<loja>/`, troque textos e telas, e mande o link só para o dono. A página não aparece no Google, mas quem tiver o link consegue abrir, e o repositório é público: não coloque nada sigiloso.
- **Demonstração para lojas de festas (NEGÓCIO FICTÍCIO):** `para/loja-de-festas/` é um site completo da loja inventada "Festa Jabuticaba". Não tem link no portfólio nem aparece no Google: o endereço vai só para quem aceitar ver. O filme é uma sequência de imagens (`filme/`) que a rolagem percorre (`js/filme.js`), criada pelos roteiros em `ferramentas/festa-3d/` (Blender, módulo `bpy` do Python). Para usar com uma cliente: copiar a pasta, trocar nome, logotipo, kits, preços, condições e número (`js/dados.js`), mudar para `modo: 'site'`, retirar a faixa do topo, a seção `#loja` e o `noindex`, e incluir fotos reais da loja.
- **Pedido de visita técnica (NEGÓCIO FICTÍCIO):** `demonstracoes/pedido-de-visita/` é a Oficina Prumo: formulário em etapas com fotos e assinatura, folha em 3D e PDF gerado no navegador. O envio por e-mail precisa de servidor e fica desligado aqui; a página avisa. Perguntas, regras e nome da empresa ficam em `js/ficha.js`.
- **Loja virtual (MARCA FICTÍCIA):** `demonstracoes/loja-pet/` é a Fuzarca, brinquedos para cachorro: abertura 3D com física, catálogo, produto que gira, frete, sacola e checkout. Preços e fretes são ilustrativos e nada é cobrado. Produtos e preços ficam em `js/produtos.js`.
- **Assuntos da conversa:** preço, pagamento, prazo, ajustes, domínio e hospedagem ficam fora da vitrine e das propostas. São tratados com o comerciante, por escrito, antes de fechar.
- **Formulário completo:** `proposta.html`, com link na seção de soluções e na de contato.
- **Simulador:** cada ramo é um item de `RAMOS`, no `js/simulador.js`. Não coloque preços: a tela é um exemplo.
- **Três seções de demonstração:** Loja de luz (`#loja`), viagem pelos sites (`#sites`) e botões líquidos (`#botoes`).
- **Novo projeto na viagem:** além do `<li>`, a pasta em `assets/projetos/` precisa de `cartaz.webp` (800x1200: foto ou arte do projeto, sem texto) e `fundo.webp` (60x90, a mesma imagem borrada).
- **Botões líquidos:** texto, cor (`--cor`, em hexadecimal) e mensagem ficam no `index.html`. São sempre quatro; para mudar a quantidade, ajuste `N` no shader.
- **Loja de luz:** o letreiro usa o nome do simulador, e a cor do toldo vem de `TOLDOS`, no `js/cena-loja.js`. Sem WebGL aparece `assets/img/loja-de-luz.webp`.
- **Conta da rotina:** usa só os números que a pessoa escolhe. Não prometa economia de tempo.
- **Cores e fonte:** no topo de `css/estilo.css`.
- **Depois de mudar CSS ou JS:** troque o número `?v=` nos links do `index.html` e do `proposta.html`, para o navegador não usar a versão antiga.

## Capturas

As capturas mostram as interfaces reais. O script serve os projetos em `localhost`: a Rodrigues TheBarber usa a própria agenda simulada e nenhum pedido de teste chega à barbearia. Endereços externos ficam bloqueados (exceto as fontes do Google e as fotos do Unsplash). 
```
git clone https://github.com/smoreiraparanhos-web/rodriguesthebarber ../rodriguesthebarber
git clone https://github.com/smoreiraparanhos-web/mare-de-essencias ../mare-de-essencias
git clone https://github.com/smoreiraparanhos-web/apresenta-o-Mailon-Brito2 ../apresenta-o-Mailon-Brito2
git clone https://github.com/smoreiraparanhos-web/LS-Store ../LS-Store
git clone https://github.com/smoreiraparanhos-web/Colher-de-prosa ../Colher-de-prosa
git clone https://github.com/smoreiraparanhos-web/gas-de-bairro ../gas-de-bairro
git clone https://github.com/smoreiraparanhos-web/entre-nos ../entre-nos
git clone https://github.com/smoreiraparanhos-web/Locomotiva-bebidas ../Locomotiva-bebidas
git clone https://github.com/smoreiraparanhos-web/Acimar ../Acimar
git clone https://github.com/smoreiraparanhos-web/Acsa ../Acsa
git clone https://github.com/smoreiraparanhos-web/jmacai ../jmacai
git clone https://github.com/smoreiraparanhos-web/Luna ../Luna
git clone https://github.com/smoreiraparanhos-web/Pizzaria ../Pizzaria
git clone https://github.com/smoreiraparanhos-web/Tostado-Burger ../Tostado-Burger
(cd ../Acimar && npm ci && npm run build)
npm install --no-save playwright
npx playwright install chromium
node ferramentas/capturar-telas.mjs
```

Para refazer só um projeto: `SO=mailon node ferramentas/capturar-telas.mjs` (`rodrigues`, `mare` ou uma chave da lista `ABERTURAS` do script: `mailon`, `ls`, `colher`, `gas`, `entrenos`, `locomotiva`, `acimar`, `acsa`, `jm`, `luna`, `lume`, `tostado`). Para incluir outro projeto, acrescente-o em `ABERTURAS`. A captura `rodrigues/abertura-computador` vem do site publicado (rodriguesthebarber.com.br), porque o site mudou depois das capturas locais. A viagem pelos sites usa `cartaz.webp`, e a seção de soluções usa `abertura-computador.webp`; as demais da Rodrigues e da Maré ficam disponíveis para uso futuro.

A conversão para WebP usa Python com Pillow (`pip install pillow`). Confira as imagens antes de publicar: nenhuma pode mostrar dados de clientes nem o painel interno.

## Sistema visual (resumo)

- **Estilo:** claro e luminoso, com fundo branco, brilho lilás e muito espaço. Inspirado no modelo de página escolhido, com a identidade do Samuel.
- **Peça central:** um celular 3D que mostra o site com o nome do negócio do visitante. A chave, ícone da marca, fica no verso.
- **Cor:** roxo como cor principal (botões, destaques), vermelho como toque (fim do degradê do título, marca de cliente real) e o furta-cor na borda do formulário e no leitor.
- **Tipografia:** Archivo, grossa e compacta nos títulos.
- **Movimento:** o celular flutua e pode ser agarrado e virado, o carrossel passa um projeto por vez em ciclo e as seções entram suavemente. Tudo é desativado com “reduzir movimento”, e a página funciona sem JavaScript.

## Publicar no GitHub Pages

Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main` e pasta `/ (root)`.
