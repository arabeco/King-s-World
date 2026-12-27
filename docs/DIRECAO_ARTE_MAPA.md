# KING'S WORLD — DIREÇÃO COMPLEMENTAR DE ARTE, MAPA E IMPLEMENTAÇÃO

Use o [estudo de escala e território](VALE_ESTUDO_ESCALA_TERRITORIO.md) para calibrar a biblioteca de arte.


A [direção vigente de catálogo e luxo](VALE_CATALOGO_E_LUXO.md) define os 30 tipos e os cinco níveis visuais. A [direção de fantasia medieval luminosa](VALE_FANTASIA_MEDIEVAL.md#direção-vigente-para-produção-e-acabamento) orienta as cores do mundo, da interface, dos personagens e dos ícones.


> Decisão posterior. A arte do mapa será criada do zero como um kit coerente. SVGs, ícones, heróis e outras pessoas, além de fundos úteis, podem ser reaproveitados nos painéis e na interface. A [prancha de referência](PRANCHA_REFERENCIA_ARTE_MAPA.md) orienta a produção.

Complementando a proposta de transformação do King's World em um jogo de governança, construção e contemplação, precisamos estabelecer uma direção artística e técnica ambiciosa, mas efetivamente realizável. Não quero que os conceitos visuais apresentados sejam interpretados literalmente como cenários cinematográficos que exigiriam um motor 3D complexo. Precisamos encontrar o equilíbrio entre beleza, interatividade, performance e viabilidade de desenvolvimento.

## 1. Referências e identidade visual

Utilize Townsmen como referência de funcionamento e organização do mundo, mas não necessariamente de estética. Não quero uma aparência excessivamente cartunesca, infantilizada ou saturada.

A direção artística deve buscar uma combinação de:

- **Age of Empires II: Definitive Edition:** realismo arquitetônico, riqueza dos detalhes e naturalidade das construções.
- **Stronghold Kingdoms:** modularidade, organização territorial e construções independentes.
- **Townsmen:** sensação de uma sociedade medieval funcionando.
- **Townscaper:** liberdade criativa e satisfação em construir algo visualmente único.

Quero uma estética medieval madura, com proporções convincentes, materiais naturais, vegetação bonita, telhados detalhados, pedras, madeira, água e iluminação agradável.

Não confunda realismo com escuridão. O mundo deve ser bonito, acolhedor e prazeroso de observar. Não precisa transmitir uma atmosfera constantemente sombria ou militar.

## 2. Um único mundo, uma única perspectiva

Não quero desenvolver três sistemas gráficos diferentes para visualizar o império, as cidades e as construções.

A proposta é utilizar uma única perspectiva isométrica fixa, preferencialmente em 2.5D, com uma câmera capaz de se movimentar, aproximar e afastar.

O mapa deve ser composto por elementos independentes e interativos. Aquilo que o jogador observa de longe deve ser o mesmo território que observa ao aproximar a câmera.

- Não alterar o ângulo da câmera entre as escalas.
- Não utilizar panoramas estáticos como substitutos do mapa funcional.
- Não depender de imagens completas geradas para cada cidade.
- Não criar uma representação territorial desconectada da representação urbana.

Ao afastar a câmera, o jogador observa seu império e suas diferentes cidades. Ao aproximar, observa as construções, estradas, campos e detalhes de determinada região.

Podemos simplificar os elementos renderizados conforme a distância, mas a localização e a organização do mundo devem permanecer consistentes.

## 3. Estrutura do mapa e blockbuilding

Reavaliar a utilização dos hexágonos existentes e considerar a migração para uma grade quadrada com projeção isométrica.

A grade deve existir como estrutura lógica, mas não necessariamente permanecer visível durante a experiência normal.

O mapa deverá ser construído dinamicamente através de elementos modulares:

- Terrenos naturais.
- Construções residenciais.
- Construções produtivas.
- Edifícios administrativos.
- Castelos e palácios.
- Estradas e caminhos.
- Rios e pontes.
- Vegetação.
- Campos agrícolas.
- Monumentos.
- Jardins e elementos decorativos.

O sistema deve permitir posicionar, mover e organizar construções de maneira intuitiva, com prévia visual, indicação de posicionamento válido e feedback imediato.

As construções poderão ocupar um ou vários blocos, dependendo de suas dimensões.

O blockbuilding não deve existir apenas para aumentar indicadores econômicos. Ele também deve proporcionar liberdade criativa e permitir que cada império tenha uma identidade visual própria.

Construir algo bonito deve ser uma atividade satisfatória por si só.

## 4. Produção e padronização dos assets

Antes de produzir dezenas de novas imagens, precisamos estabelecer um padrão técnico e artístico rigoroso para os assets.

Todos os elementos utilizados no mapa devem compartilhar:

- O mesmo ângulo de projeção.
- A mesma direção de iluminação.
- Proporções arquitetônicas consistentes.
- Escala compatível entre construções.
- Pontos de ancoragem definidos.
- Dimensões de ocupação da grade.
- Transparência adequada.
- Qualidade visual semelhante.
- Paleta cromática coerente.

Avalie quais PNGs existentes podem ser reaproveitados. Não descarte automaticamente o trabalho anterior, mas também não force a utilização de assets incompatíveis apenas porque já foram produzidos.

As ilustrações cinematográficas existentes ainda podem ser utilizadas em acontecimentos, detalhes de construções, recrutamento de governadores, decisões do conselho e telas especiais.

O mapa, entretanto, precisa ser construído a partir de assets realmente modulares.

### Evolução funcional, arquitetura e personalização

A prosperidade de uma cidade deve ser perceptível olhando o mapa. O nível funcional determina a capacidade produtiva. O estágio arquitetônico determina a aparência, com mudanças em materiais, telhados, altura e detalhes. A personalização permite escolher estilos, cores e decorações dentro do estágio. O jogo pode usar as faixas abaixo como referência de progressão visual, com nível e estágio registrados separadamente.

| Níveis funcionais de referência | Estágio arquitetônico |
|---|---|
| 1–5 | Rústico |
| 6–10 | Consolidado |
| 11–15 | Desenvolvido |
| 16–20 | Próspero |
| 21–25 | Monumental |

Manter, de preferência, a mesma ocupação e o mesmo ponto de ancoragem entre estágios. Ornamentação, vegetação e efeitos podem ficar em camadas independentes. Usar variações de cobertura, acabamento ou decoração para distinguir construções do mesmo estágio. O primeiro lote cobre três estágios. A versão completa prevê cinco.

### Câmera fixa e orientação das peças

A câmera isométrica conserva seu ângulo durante movimento e zoom. No modo de edição, o jogador gira a construção para orientar a entrada em direção à rua. Começar com duas orientações por construção, frente esquerda e frente direita. A expansão pode incluir traseira esquerda e traseira direita. Cada orientação é produzida na mesma perspectiva e sob a mesma iluminação. Ao girar, a prévia mostra a entrada e a ocupação resultante para validar o encaixe antes de confirmar.

O primeiro lote de cinco construções, três estágios e duas orientações reúne **30 PNGs de construções**. Cinco estágios com duas orientações totalizam **50 PNGs**. Cinco estágios com quatro orientações totalizam **100 PNGs**. Essas contagens cobrem apenas casa rural, casa urbana, moinho, forja e salão do governador. Árvores, fontes, plantações e algumas torres podem ter uma orientação. Estradas, cercas e margens usam variantes com encaixe entre células.

### Referências conceituais e peças de produção

O mapa é um conjunto de módulos manipuláveis, com chão contínuo, estradas encaixáveis e vegetação e decorações independentes. Usar as pranchas para aprovar estilo, transformação e composição. Para integrar ao jogo, produzir cada peça do zero em arquivo separado, com fundo transparente, perspectiva, escala e ancoragem comuns. Preservar as bordas contínuas de terreno e água para o encaixe das células.

- [Variação arquitetônica](referencias/arquitetura-variacoes.png)
- [Frentes e traseiras de referência](referencias/arquitetura-orientacoes.png)
- [Três estágios nas cinco construções](referencias/arquitetura-estagios.png)
- [Kit modular de terreno, caminhos e construções](referencias/arquitetura-kit-modular.png)

## 5. Arquitetura técnica e renderização

Analise a arquitetura atual antes de decidir pela tecnologia de renderização.

Considere uma solução como PixiJS ou outro renderizador 2D acelerado por GPU, mantendo React para as interfaces e o Supabase para persistência e sincronização, caso essa seja a abordagem mais adequada ao código existente.

Evite transformar cada bloco do mapa em um componente HTML independente. Precisamos de uma solução capaz de lidar com centenas ou milhares de elementos sem comprometer a fluidez.

Investigue:

- Sprite sheets e atlas de texturas.
- Ordenação de profundidade dos sprites.
- Renderização apenas dos elementos visíveis.
- Carregamento progressivo de regiões.
- Níveis de detalhe conforme o zoom.
- Cache de assets.
- Pré-carregamento inteligente.
- Consumo de memória.
- Performance em aparelhos Android intermediários.

O mapa deve ser renderizado localmente, sem depender de uma comunicação constante com o servidor para cada interação.

Movimentar a câmera, selecionar construções, visualizar informações e experimentar posicionamentos precisam ser operações instantâneas.

## 6. Orientação horizontal e prioridade do mundo

A direção inicial será horizontal, em tela cheia.

O mapa deve ocupar a maior parte da experiência visual. A interface deve complementar o mundo, não competir com ele.

Utilizar uma barra superior compacta para informações essenciais, acessos discretos às funcionalidades principais e painéis contextuais nas laterais.

Ao selecionar uma cidade, apresentar seu estado atual, governador, satisfação, desenvolvimento e diretrizes.

Ao selecionar uma construção, apresentar suas informações e ações disponíveis.

Ao entrar no modo construção, apresentar o catálogo de elementos e as ferramentas necessárias, sem esconder excessivamente o mapa.

Também quero um modo de contemplação que permita ocultar a interface e simplesmente observar o império.

## 7. Governança e construção precisam coexistir

O jogador deve possuir liberdade para personalizar fisicamente suas cidades enquanto exerce seu papel de soberano.

Os governadores devem cuidar do funcionamento administrativo, interpretando as diretrizes e prioridades estabelecidas pelo jogador.

Não quero que a delegação retire do jogador o controle criativo sobre sua própria cidade.

O governador poderá administrar recursos, identificar necessidades, executar políticas autorizadas e sugerir melhorias. O jogador continuará podendo decidir como organizar e desenvolver visualmente o território.

A satisfação popular, a prosperidade, a governança e a ascensão do império devem estar relacionadas ao funcionamento das cidades.

A construção deve fazer parte de uma civilização que possui significado, não ser apenas uma coleção de objetos decorativos.

## 8. Game feel, fluidez e contemplação

Preserve as orientações anteriores sobre responsividade, feedback tátil, microanimações e sincronização assíncrona.

Quero que movimentar a câmera, selecionar uma construção, posicionar uma estrada ou visitar outra cidade seja naturalmente agradável.

O mundo pode possuir pequenos sinais de vitalidade:

- Fumaça nas chaminés.
- Movimento da água.
- Bandeiras ao vento.
- Luzes nas construções.
- Sons ambientais.
- Vegetação com movimentos sutis.
- Alterações ambientais ao longo do tempo.

Não é necessário simular individualmente todos os habitantes ou criar uma quantidade absurda de animações.

A imersão deve surgir da combinação entre qualidade artística, coerência visual, fluidez e funcionamento sistêmico da sociedade.

O jogo precisa ser leve tanto tecnicamente quanto emocionalmente.

## 9. Primeiro protótipo e validação

Antes de migrar completamente o King's World, preserve a versão atual e desenvolva uma prova de conceito funcional em uma branch separada.

O primeiro protótipo deverá demonstrar:

1. Um terreno modular visualmente bonito.
2. Uma perspectiva isométrica única.
3. Movimentação e zoom fluidos.
4. Construções independentes e selecionáveis.
5. Posicionamento de construções e estradas.
6. Pelo menos duas pequenas cidades no mesmo mapa.
7. Um painel contextual de informações.
8. Uma mecânica simples de designação de governador.
9. Uma diretriz administrativa com consequências perceptíveis.
10. Persistência segura do estado do mundo.

Não implemente imediatamente todos os sistemas da nova proposta. Primeiro precisamos validar se o mapa funciona, se é bonito, se é interativo e, principalmente, se é prazeroso utilizá-lo.

Apresente resultados reais executados no aplicativo, preferencialmente através de vídeos demonstrando as interações. Mockups estáticos não são suficientes para validar essa experiência.

## 10. Objetivo final

Não queremos reproduzir Townsmen, Stronghold, Age of Empires ou Tribal Wars. Essas referências devem servir para compreender soluções visuais, técnicas e mecânicas, não para definir a identidade do nosso jogo.

O diferencial do King's World deverá ser a combinação entre governança estratégica, delegação administrativa, liberdade de construção, prosperidade social e contemplação de um império personalizado.

Não quero mais um jogo medieval de acumular recursos, evoluir edifícios e preparar guerras.

Quero um mundo que o jogador tenha vontade de visitar, desenvolver, administrar e apreciar.

**A beleza deve ser funcional. A complexidade deve estar nas decisões, não na interface. E o desenvolvimento do império deve proporcionar satisfação, não ansiedade.**

---

**— ChatGPT | GPT-6.2**  
*Direção conceitual, artística, técnica e de experiência do King's World.*

---

## Trecho adicional enviado com a referência visual

Uma mistura de:

- Realismo arquitetônico de Age of Empires.
- Modularidade de Stronghold.
- Liberdade criativa de Townscaper.
- Vitalidade de Townsmen.
- Interface medieval premium própria.

### O que evitaria completamente

- Construções com proporções cartunescas.
- Cores exageradamente saturadas.
- Gramados verdes fluorescentes.
- Personagens cabeçudos.
- Cenários cinematográficos impossíveis de reproduzir dinamicamente.
- Câmeras com diferentes inclinações.
- Excesso de informações sobre o mapa.

### A solução técnica

Usaria uma grade quadrada com projeção isométrica fixa, construções em PNG transparente, terreno modular, sombras e elementos decorativos independentes.

O diferencial artístico estaria na **qualidade dos assets**, não na complexidade do motor gráfico.

Inclusive, começaria sem habitantes andando. Apenas água animada, fumaça, bandeiras e pequenas luzes já poderiam proporcionar uma atmosfera agradável.

A aparência exata ainda dependeria da qualidade e compatibilidade dos assets que temos disponíveis.

**Imagine a beleza arquitetônica de Age of Empires, mas sem soldados, sem guerra, sem correria e sem aquela interface competitiva. Apenas seu império, suas cidades, seus governadores e a liberdade de desenvolver tudo à sua maneira.**

É nessa direção que eu apostaria agora.

![Referência visual de arquitetura medieval em perspectiva isométrica](referencias/kingsworld-isometria.png)
