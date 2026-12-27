# King’s World — Auditoria de interface e experiência

## Ascensão em tela inteira

A Ascensão agora abre em uma tela horizontal própria, acessível pelo Conselho e pela ficha do Castelo Real. A paisagem ocupa toda a tela, o castelo escolhido aparece em grande escala e uma trilha liga os cinco patamares. O selo dourado identifica o atual. O próximo abre a ficha de objetivos, com selos para cidades qualificadas, recursos disponíveis em relação ao custo e caminhos alternativos expansíveis. Em telas baixas, a lista de requisitos pode rolar e a ação de celebrar permanece dentro do quadro.

A tela usa as condições, os custos, o desbloqueio, a dedicação de obra e o feedback do reinado existentes. O mapa mantém a câmera ao fechar, e seu canvas para de receber quadros enquanto a Ascensão ocupa a tela. O restante do Conselho conserva sua composição durante a avaliação dessa primeira reformulação.

A ilustração panorâmica original fica em `native-app/prototype/art/interface/ascension-valley.webp`. Foi produzida pela ferramenta integrada de geração de imagens. Os castelos são os cinco sprites do jogo.

<details>
<summary>Pedido da ilustração</summary>

Create original panoramic environmental concept art for the full-screen progression scene of King's World, a sophisticated warm hopeful European medieval river kingdom with realistic stylized painted materials. 2.4:1 ultra wide composition, elevated view across a terraced valley, natural luminous blue green river winding from distant center-left toward foreground right, a small old stone bridge, layered rounded green hills, orchards, subtle forests, a few distant small terracotta settlements, warm white morning sun spilling through pale clouds near center and turquoise skies. Foreground green hillside on the left and center with richly painted stone paths and parts of low stone terrace at bottom edge, no large buildings at all, generous uncluttered middle-left luminous green/blue space for overlay of the user's large cutout castle sprite in the app. Right third shows distant river and hills relatively quiet for controls; the upper left should be rich deep teal blue behind an off-white headline, not blast white. Immersive heirloom painting with restrained warm gold sunlight, realistic proportions, finely textured materials, lush but composed, friendly atmosphere, no cartoon, no anime, no dark fantasy. No title, no writing, no emblems, no UI, no frames, no watermark. Entirely original composition, not a copy of any franchise image.

</details>

A comparação usa `reports/vale-game-feel/ascensao.png` para a tela anterior e `reports/vale-ascensao/` para as capturas da nova composição. O teste de interface percorre os patamares em desktop e celular horizontal emulado. O roteiro do reinado confirma celebração e dedicação de obra. O Android físico permanece pendente.

## Escopo e critério

A referência é o Vale jogável no navegador, com a capital de abertura e uma partida local preparada com Aurora, Mira governando a capital, uma ascensão em andamento, Quartel e registros no Livro. A inspeção inclui horizontal em 844 × 390 e 667 × 375, desktop em 1366 × 768 e retrato em 390 × 844. Diretório, visita, alianças e comércio foram abertos com duas identidades de teste e banco local. As capturas da sessão ficam em `reports/vale-ui-auditoria/`, com as primeiras mudanças na subpasta `depois`.

- **Correção imediata** para ações que saem da tela ou interrompem o caminho principal.
- **Alta prioridade** para informações que o jogador precisa ler ou decisões que precisa tomar durante uma sessão normal.
- **Acabamento** para diferenciação visual, ilustração, estados raros e ajustes que dependem da biblioteca final.

## Telas, interações e decisões

| Superfície | O que se vê hoje | Próxima composição |
| --- | --- | --- |
| **HUD e câmera** | O mapa ocupa toda a tela, com identidade, recursos e controles nas bordas. Na captura original de 667 × 375, a barra começou em x=147 e terminou em x=715, cortando Diplomacia e tirando Fundação do quadro. Rótulos dos recursos e estado ativo competiam com outros controles. A primeira revisão recoloca todos os destinos na tela. | Brasão e nome à esquerda, instrumentos do tesouro no centro e controles de visão à direita. A barra de comando usa ícone e legenda e mantém o estado atual reconhecível. Reservar uma validação de gestos em aparelho físico. |
| **Seleção, fundação e gestão de cidades** | O seletor de cidades usa um controle nativo. O painel abre com vocações e rede, enquanto população, satisfação e governador ficam separados e parcialmente abaixo da dobra. Fundação troca a seleção para um círculo e pede nome no painel após um lote válido. | Usar o nome da cidade como cabeçalho de visita e mostrar moradores, satisfação e ligação no primeiro quadro. Dar à fundação uma instrução atual por etapa, uma prévia do custo e um comando visível de retorno. Usar a crônica como seção da cidade, mantendo a câmera ao alternar a leitura. |
| **Catálogo de construção** | Miniaturas funcionam, mas o painel original repetia a finalidade e misturava função, terreno, custo e requisito em corpo pequeno. Há cartões com a mesma silhueta para edifícios distintos. Esta revisão introduz uma faixa horizontal com agrupamento por finalidade, ficha curta e requisito visível. | Na rodada seguinte, revisar títulos, estados de falta de recursos e leitura por toque. Quando a arte definitiva chegar, diferenciar os edifícios pela silhueta. Acesso ao custo, ao motivo do bloqueio e à orientação precisa funcionar sem tooltip exclusivo de mouse. |
| **Posicionamento, seleção e edição** | O lote reage na grade, mas o texto da instrução e o botão ficavam em blocos separados. Mouse posiciona diretamente. Toque mostra uma prévia e exige confirmação. Edifício selecionado permite mover, girar, remover e desfazer dentro das regras atuais. Esta revisão reúne o nome, a validade do lote e os comandos. | Organizar a ficha do edifício com ações físicas junto da miniatura e reservar uma zona para ações destrutivas e desfazer. Testar legibilidade de colisão, água e limite com contraste e texto. |
| **Informações de edifícios e luxo** | A ficha reúne descrição, área, ações, estágio funcional e luxo em listas de botões. A diferença entre efeito funcional e mudança estética só fica clara lendo. Níveis bloqueados têm pouco contexto em toque. Vários edifícios podem mudar de luxo sem mudar de sprite. | Separar efeito atual, desenvolvimento e aparência. Mostrar o benefício e o custo da próxima melhoria antes das alternativas. Apresentar a prévia de luxo apenas quando houver arte correspondente. |
| **Castelo Real e ascensão** | O Castelo usa a ficha padrão de peça, repete sua exclusividade e abre Ascensão dentro do Conselho. Os dois caminhos da ascensão aparecem como condições textuais. A importância do Castelo não muda a composição. | Ficha própria ancorada no Castelo, com patamar atual, próxima ascensão, caminhos possíveis e condições pendentes. Aproveitar o sprite do castelo e os brasões existentes. Quando houver uma ascensão disponível, a ação de celebrar ocupa o primeiro plano. |
| **Corte e recrutamento** | É a tela mais diferenciada. Tem retratos, lista de heróis, ficha e trajetória. Em 844 × 390, a lista e a ação de nomeação ficam parcialmente fora do primeiro quadro. “Disponível”, “Na corte” e cidade atual demandam interpretação. | Manter retratos e perfis. Tornar visível se cada herói está recrutado, se pode ser recrutado, qual cidade governa ou se está em viagem. Colocar a ação principal junto à identidade do herói e a trajetória abaixo. |
| **Governadores e mandatos** | A cidade reúne retrato, candidato, foco e autonomia num único painel rolável. Os botões de foco descrevem nomes, e o efeito do mandato exige leitura em outra parte. A troca de governador está abaixo da rede e de outros dados. | Apresentar primeiro quem governa, o mandato vigente e o último resultado. Mostrar em poucas linhas o resultado esperado de cada foco e deixar o limite de gasto em um bloco próprio. Dar clareza à origem e ao destino ao transferir alguém. |
| **Conselho e acontecimentos** | A crônica liga retorno, proposta, rede e acontecimentos. Menu lateral com cinco botões grandes ocupa cerca de um quarto da largura. A primeira ocorrência compete com saldo e títulos, e o resto depende de rolagem. | Abrir com a notícia ou a proposta que merece decisão. Usar uma composição de despachos, com os eventos informativos em sequência cronológica. Deixar os acessos de contexto próximos da notícia relacionada. |
| **Tesouro e economia** | O HUD abre uma aba chamada Tesouro dentro de uma tela intitulada Conselho. As três fichas têm saldo, fluxo e capacidade em tipografia pequena, com reservas recolhidas. O contexto das cidades vive em outra aba. | Livro-caixa com três recursos e leitura rápida de saldo, variação e capacidade. Reservas e origens ficam acima da dobra quando há algo a ajustar. Preservar o acesso pelo HUD e pelo Conselho. |
| **Diplomacia e visitas** | A primeira dobra da Diplomacia dá o mesmo destaque ao e-mail, sair da conta, salvamento, busca e descoberta. O cartão do anfitrião fica abaixo. O modo visitante é mais claro por liberar o mapa e mostrar império, retorno, zoom e marcas públicas. | Dar protagonismo ao diretório com brasão, soberano, título, feitos e ação de visita. Colocar identidade da sessão e salvamento numa área discreta. Manter uma assinatura visível do anfitrião durante toda a visita. |
| **Alianças, comércio e projetos** | Formulários e guias sobre o mesmo salão. A lista de alianças, propostas recebidas e contribuições têm pouca hierarquia. A leitura de recibos depende de direção e texto corrido. No horizontal, comandos importantes começam perto da dobra. | Aliança como salão do grupo, com brasão, membros, convites e obra em andamento. Comércio como duas colunas de recursos oferecidos e pedidos, com propostas pendentes primeiro e recibos em histórico próprio. Manter ações de contribuição claramente voluntárias. |
| **Quartel e expedições** | A história da ponte abre bem, com retrato e destino. Origem, herói, objetivo e destacamento aparecem como seletores e cartões abaixo. O custo e a partida podem exigir rolagem mesmo em horizontal. | Um mapa da missão e o destino como capa. Destacar herói, objetivo e destacamento selecionados e reunir custo e partida no mesmo lugar. A chegada deve colocar a decisão de campo acima do relato. |
| **Livro do Reinado** | O título editável e os atalhos aparecem antes da história. As entradas têm data e destaque, mas fundação, descoberta, inauguração e legado cooperativo compartilham a mesma lista e pouco espaço. | Abrir com brasão, título e feitos destacados. Organizar o conteúdo como uma crônica, com ilustrações atuais e datas quando disponíveis. A edição de destaques fica junto dos marcos. |
| **Identidade e configurações** | Nome, soberano, quatro brasões, nomes das cidades e sons existem. No painel lateral, o som compete com a continuação do formulário. Salvar pode ficar abaixo da dobra. | Usar uma prévia heráldica do resultado ao lado dos campos. Deixar o comando de salvar à vista e agrupar sons e opções existentes numa área secundária. |

## Biblioteca e componentes provisórios

- **Construções.** O catálogo tem 30 famílias. Dezesseis tipos usam arte de outro edifício ou terreno: Embaixada, Serraria, Pedreira, Banco, Armazém, Porto, Templo, Universidade, Hospital, Taverna, Teatro, Quartel, Torre de vigia, Praça, Poço e Aqueduto. A identificação dessas funções ainda depende do texto do cartão. A arte disponível é reaproveitada nesta etapa.
- **Luxo e orientações.** Casa rural, Prefeitura e Castelo têm arte específica de luxo no renderizador. O Castelo tem quatro sprites de luxo nomeados e reaproveita o sprite-base no Real. Casa e Prefeitura usam a mesma origem espelhada no Real. As demais famílias dependem de estágios ou sprites-base. O mapa oferece duas orientações de colocação armazenadas por peça. O inventário definitivo deve medir escala, ancoragem, orientação e cobertura das cinco aparências por família.
- **Pessoas e identidade.** Há retratos utilizáveis para os seis heróis. Os brasões são combinações de glifos vetoriais de escudo com quatro símbolos. A iconografia do HUD e dos salões ainda depende quase toda de ícones lineares genéricos. Identificar e aproveitar os recursos próprios em `public/herois` e `public/icons` durante a próxima rodada, à medida que cada superfície ganhar sua composição.
- **Atmosfera.** As ruínas e o Livro vivem de tipografia e retratos. Faltam peças ilustrativas próprias para destino, obra, cerimônia e capa do livro. Terreno, muralhas circulares e estradas continuam legíveis. Acabamento ambiental tem etapa própria, depois da biblioteca.
- **Paleta e tipografia.** A auditoria registrou salões azul-escuros com pouca diferenciação. A primeira revisão cromática usa superfícies claras e pigmentos próprios para Corte, Conselho, Livro, Diplomacia e expedições. O HUD usa verde-petróleo para manter contraste sobre a paisagem. Georgia para títulos e fonte de sistema para texto sustentam a leitura nesta etapa. [Direção visual vigente](VALE_FANTASIA_MEDIEVAL.md#direção-vigente-para-produção-e-acabamento).
- **Interação e acessibilidade.** Há nomes acessíveis nos comandos principais, indicador de foco visível e suporte a movimento reduzido. Falta uma regra comum de transferência e retorno de foco ao abrir e fechar painéis. Escape, leitura dos erros de formulários, zoom de texto e teclado físico precisam de revisão dedicada. O canvas segue baseado em ponteiro e toque para edição.

## Ordem do acabamento

1. **UI/UX.** Rodada inicial no HUD, catálogo e posicionamento. A sequência de acabamento segue com cidade, ficha de edifício e Castelo, depois Corte e Conselho, e por fim diplomacia, expedição, Livro e identidade. Usar o primeiro quadro para o contexto e a ação principal, testando horizontal compacto desde o início.
2. **Biblioteca arquitetônica.** Cobertura das 30 famílias, cinco luxos, orientações e escala universal.
3. **Beleza do império.** Terreno, vegetação, água, estradas, muralhas, iluminação e composição.
4. **Game feel.** Haptics, sons, transições, partículas e feedback.
5. **Balanceamento.** Economia, custos, governadores, satisfação, ascensões e longevidade.
6. **Validação final.** Android físico, estabilidade, memória, desempenho, multiplayer e playtest humano.

## Verificação da primeira revisão

Em 667 × 375, os sete destinos ficaram dentro do quadro com área de toque de pelo menos 44 × 44 px. A fundação abriu pelo botão da barra. O teste de toque abriu o catálogo, rejeitou um lote ocupado, girou a prévia, colocou uma casa em um lote livre e saiu da edição. O navegador registrou 17 passagens de tela sem erro JavaScript, além da inspeção social em quatro estados com banco local.

## Revisão de cidade, edifícios e Castelo Real

A ficha da cidade abre com moradores, satisfação, governador, mandato atual e acesso à construção. A crônica mantém a mesma câmera e o detalhamento de produção passa para População e economia. A ficha de edifício mostra a miniatura, o lote e a função em conjunto. Estágio funcional e luxo têm grupos distintos com custos e indicação de desbloqueio visíveis por toque. As construções que ainda compartilham a aparência entre luxos sinalizam a limitação.

O Castelo Real usa os recortes já disponíveis e uma composição própria. A ficha identifica luxo do Castelo e patamar imperial, mostra o progresso e custo da próxima ascensão e abre diretamente a seção correspondente no Conselho. A cerimônia continua usando as regras existentes. [Direção de cor](VALE_FANTASIA_MEDIEVAL.md).

## Revisão da Corte, Conselho, Tesouro e Livro

A Corte coloca retrato, status e nomeação no primeiro quadro. O Conselho abre os despachos com a carta selada do acervo. O Tesouro usa imagens dos três recursos, saldo, variação e capacidade visuais. A Ascensão usa cinco sprites do Castelo com patamar atual e próximo identificados por texto. No Livro, brasão, soberano e título acompanham a vista diurna da capital como ilustração de capa. A imagem representa a direção artística do Vale e permanece igual entre reinados. Os marcos que o jogador destaca encabeçam a lista.

A busca pelo acervo priorizou os arquivos usados na interface mais recente. Os três símbolos de recurso derivam de `public/icons/recursos.png`, `public/icons/upgrade-materials.svg` e `public/icons/resource-gold-v1.png`. A capa usa `public/images/cozy-interface/paisagens/vista-da-capital.webp` e os despachos usam `public/images/cenas-cozy/carta.png`. As cópias dimensionadas ficam em `native-app/prototype/art/interface`. As regras dos fluxos e os sprites do mapa permanecem os mesmos.

## Revisão de Diplomacia, Alianças, Comércio, Quartel e Identidade

A navegação da Diplomacia ocupa a primeira linha e os controles de conta ficam recolhidos. Perfis públicos recebem área própria e a visita fica como ação principal. Alianças exibem brasão e membros em uma ficha heráldica. Comércio apresenta oferta e pedido lado a lado, repete os ícones de recursos nos recibos e mostra o progresso da obra por recurso.

O Quartel mantém o relato e o retrato da missão em uma coluna e organiza a preparação e as decisões em outra. O destaque no cartão identifica o destacamento selecionado. Identidade passa a mostrar o resultado de nome, soberano e brasão antes da gravação. O tratamento visual usa o acervo atual e preserva os fluxos existentes.

## Revisão conjunta da interface

Os salões e as fichas compartilham acabamento de botões, campos, seletores, abas e cabeçalhos, com os pigmentos próprios de cada área e sombras leves. A Ascensão reúne custo, desbloqueio e celebração, com os cinco patamares ilustrados. Conselho e Livro distinguem fundações, descobertas, ascensões e feitos cooperativos dos registros correntes. Os destaques escolhidos pelo soberano usam um marcador próprio.

As capturas ficam em `reports/vale-revisao-conjunta/`. A captura de contemplação registra o ponto de partida do mapa. A próxima etapa visual trabalha a biblioteca e o ambiente, com atenção à densidade criada pela construção modular, à variedade do terreno, à progressão de materiais e aos sinais de atividade. A perspectiva fixa e as peças independentes continuam como referências do projeto.

## Pendências de publicação

O CLI do Supabase respondeu 403 para o projeto King’s World Game10 na tentativa anterior. Ainda falta aplicar as migrações 89–91 e publicar a função Edge `vale-cooperation`, depois validar comércio e projetos com duas contas reais. O fluxo local já passou pelo serviço e banco de teste. Essa pendência segue em paralelo ao acabamento. Android físico e leitura humana em sessões prolongadas também permanecem pendentes.

