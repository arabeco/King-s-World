# Reinado e Mapa

## O que o texto esclareceu

O jogador precisa de dois lugares igualmente importantes. No Reinado, estabelece prioridades, compromete recursos e acompanha as consequências políticas e econômicas. No Mapa, escolhe a implantação, constrói, visita e percebe o resultado. O mapa pode ser suficiente para decorar. A campanha precisa dar motivos para decidir.

A tela **Meu reinado** da candidata é uma prova de navegação. Já reúne cidades, Conselho e expedições e permite mudar um mandato pela lista. Seu destaque inicial ainda é, em grande parte, um encaminhamento para uma obra. A proposta abaixo trata do que deveria acontecer depois desse clique.

## O que havia antes e o que chegou ao 2.5D

Comparei o histórico local e três superfícies anteriores que ainda existem no checkout. O checkpoint `24a2031` preserva a interface e o jogo anteriores. `a7c8871` trata da apresentação do recrutamento. `bd7994c` introduz encontros opcionais e Conselho contextual. O comparativo abaixo é uma leitura da implementação e dos registros locais. A jogabilidade observada pela interface pertence à candidata 2.5D.

| Experiência | App anterior | Campanha 2.5D | Leitura |
| --- | --- | --- | --- |
| Organizar as cidades | A visão do reino somava vagas, trabalhadores e recrutados e permitia entrar pela lista de cidades. | A política, população, bem-estar e contribuições existem. A nova lista recuperou o acesso direto e a troca de prioridade. | O papel local voltou a aparecer. Ainda falta comparar como uma decisão em uma cidade altera as demais. |
| Medir o alcance do reino | Influência reunia produção, governo, militar, sociedade e legado. O sistema ligado ao Portal dava finalidade aos números. | A influência pode ser lida por ligações, comércio, serviços, obras e ascensões. A nova tela mostra três indicadores. | Recuperar a explicação de onde vem o poder do reino. A pontuação do Portal pertence às regras antigas. |
| Decidir no Conselho | Reuniões tinham alternativas explícitas. Escolher podia alterar recursos, tropas e relações do Senado. A versão Cozy também oferecia pesquisa, caravanas e heróis por função. | Há mandatos, uma reserva, aprovação manual ou delegada, propostas por governador e comércio. Muitas propostas trocam recursos ou dão satisfação temporária. | A decisão existe. Falta mostrar as alternativas e o efeito previsto por cidade. Preservar a liberdade de adiar. |
| Preparar homens e heróis | O app tinha recrutamento, melhorias e pesquisa militar. A Corte mostrava a função, o posto e a disponibilidade dos heróis. | Quartel, batedores, guardas e heróis livres formam a expedição. Guardas podem viabilizar a retirada de uma peça. Certos heróis mudam as condições da missão. | Recuperar a clareza de preparação e especialização. O 2.5D testado tem destacamentos de expedição, enquanto a árvore militar é do jogo anterior. |
| Negociar e conhecer o mundo | Havia caravanas e reservas de viagens no Cozy, além das experiências estratégicas de outros modos. | No solo, há oferta do Conselho e trocas internas da rede. No Vale Compartilhado, há propostas entre soberanos, ligações por consentimento, alianças e projetos. | Comércio interno e diplomacia entre jogadores têm propósitos distintos. As duas entradas podem morar em Mundo e precisam explicar com quem se está negociando. |
| Sentir avanço e deixar marcas | A jornada recuperava prestígio, soberano e resultado no Livro. | Ascensão exige cidades qualificadas e caminhos distintos. Descobertas podem ser exibidas. Obras imperiais entram na crônica. | As regras têm continuidade. O Livro guarda fatos, mas ainda ajuda pouco a compreender o que uma estratégia fez pelo reino. |

Fontes locais. [Visão do reino anterior](../components/base/KingdomOverviewPanel.tsx) · [Corte Cozy anterior](../components/cozy/CozyGovernment.tsx) · [Influência e Portal](../components/cozy/CozyAchievements.tsx) · [Campanha 2.5D](../native-app/prototype/campaign.ts) · [Expedições](../native-app/prototype/expeditions.ts) · [Vale Compartilhado](VALE_CAMPANHA_COMPARTILHADA.md).

## Quais decisões já têm consequência

- **Especialização e estrada.** Uma cidade secundária precisa de mercado e ligação pavimentada para aproveitar parceiros. Uma proposta de venda também exige população mínima, excedente em outra cidade, reserva protegida e capacidade para receber o ouro. O jogador pode optar por investir primeiro na produção, na estrada ou no mercado. Essa é a cadeia mais completa já disponível. Hoje é preciso procurar as relações em telas diferentes.
- **Governador e delegação.** Mandato e especialidade influenciam produção ou bem-estar e as propostas disponíveis. O teto de gastos e a reserva limitam o que o governador pode executar. Uma feira muda a satisfação temporariamente. Moradias e serviços sustentam a qualificação estrutural ao longo do tempo. Conselho e Mapa devem tornar essa diferença fácil de perceber.
- **Expedição e patrimônio.** O jogador libera um herói da Corte, prepara o destacamento e escolhe objetivo e ação em campo. Documento, mapa e marco têm registros distintos no Livro. Uma descoberta pode ser exibida em cidade elegível. Dedicar uma obra de legado continua sendo outra decisão, dependente de marcos da cidade. O percurso real da exploração termina depressa porque só há uma missão nesse arco.
- **Ascensão.** A campanha verifica cidades ligadas, população e satisfação. Depois, há caminhos distintos para os patamares altos. A ascensão já pode ser a consequência de uma estratégia de rede. Quando a página se limita a apresentar uma lista de requisitos, o jogador perde a relação com a própria intenção.

## Duas alternativas de navegação

**A. Reinado e Mapa como entradas principais.** O Reinado tem salas internas de Conselho, Mundo e Legado. Cidades é uma lista acionável dentro de Reinado. Corte mora no Conselho. Mundo reúne comércio, expedições e soberanos. Legado reúne a ascensão, o Livro, a exibição e as obras dedicadas. A ação começa na sala adequada, abre o mapa só quando existe algo que precisa de localização e volta à origem. É a proposta que melhor cabe em pé e mantém as duas formas de jogar visíveis.

**B. Cinco entradas permanentes.** Reinado, Mapa, Conselho, Mundo e Legado dividem o primeiro nível. Acesso direto funciona melhor para quem já conhece o reino. Em telas pequenas, cinco destinos competem com as ações da sala e aumentam o risco de cada mecânica parecer um menu independente. Vale como alternativa caso testar a navegação A revele repetidas idas ao Reinado apenas para atravessá-lo.

No estudo visual, as duas opções usam a mesma decisão de exemplo. Os textos das cartas são exemplos de apresentação, sem escrever no save ou executar a campanha.

## O primeiro trecho que prova a integração

**A estrada entre a feira e o celeiro.** Começar uma partida nova e escolher colocar a segunda cidade a serviço do comércio ou do abastecimento. Quando a rede estiver em condições, mostrar a oferta real do governador com origem do alimento, cidade que vende, reserva preservada e consequência prevista. Permitir aceitar uma oferta disponível ou ir ao mapa planejar a ligação, mantendo a liberdade de recusar. No retorno, registrar o resultado que já ocorreu e apontar quem se beneficiou. Usar a mesma cidade na ascensão. Mais adiante, liberar um herói para a expedição, tomar a decisão em campo, escolher onde expor a descoberta e fechar uma obra de legado. Essa segunda cadeia verifica se o jogador guarda uma lembrança do reino além do patamar.

Antes de alterar o balanço ou produzir mais conteúdo, registrar em uma **única partida pela interface** se foi possível seguir essas escolhas, se o jogador entendeu a consequência e quanto navegação e espera separaram as etapas. A auditoria anterior jogada ia até o Próspero. O novo percurso abaixo completa os dois arcos. A compreensão e o interesse do jogador continuam como perguntas de playtest humano.

## O que apareceu no percurso integrado

- **Moradia estava escondendo comércio.** A recomendação geral priorizava abrir vagas quando Ponte Nova já estava cheia. Nessa situação, a rede agora oferece acesso direto à ligação comercial. O editor abre a estrada original da fundação selecionada e permite selecionar outras vias pelos nomes dos seus portões.
- **O Conselho mostrava o preço da transação, mas pouco do reino.** A carta Mercado de colheita agora identifica onde há excedente, quanto alimento sobra e quanto fica protegido. A venda continua debitando a reserva comum. Na partida, a produção da Capital abasteceu a rede e Victor, em Ponte Nova, propôs vender 18 alimentos por 10 ouro após pavimentar a estrada. Conferi a variação dos dois saldos depois da aprovação.
- **A expedição ganhou um destino físico na mesma partida.** O Nobre liberou o Quartel. Tomas e os guardas trouxeram o marco da velha ponte. No Livro, selecionei a Capital e dediquei a descoberta ao monumento construído no mapa. A campanha preservou o uso já previsto para os destacamentos e o custo normal da exposição.
- **A rede chegou ao Imperial.** No dia 44 simulado, a rede de cinco cidades passou pelo Real e pelo Imperial. Dediquei um legado na Capital e conferi a persistência do patamar, da exposição e da dedicação após sair e voltar. A partida começou pela entrada normal em um contexto descartável. As ações de jogo passaram pela interface. O ensaio avançou o relógio do navegador e consultou a geometria local em modo de leitura para localizar terrenos de fundação viáveis, que passaram pela prévia e confirmação normais. Em uma tentativa anterior, só procurar terreno por toque não bastou para fundar a terceira cidade. A indicação de locais viáveis continua fraca para quem está jogando sem essas referências.
- **A pergunta para o playtest mudou.** O caminho entre os sistemas já pode ser percorrido. É preciso observar se alguém consegue criar essa intenção a partir das informações do jogo, e se a escolha entre abastecer, vender e preparar outras obras tem valor para a pessoa.

[Percurso e estados](../reports/kw-25d-candidata/jornada-integrada-final/jornada.json) · [Proposta no Conselho](../reports/kw-25d-candidata/jornada-integrada-final/d30-proposta.png) · [Exposição do marco](../reports/kw-25d-candidata/jornada-integrada-final/d35-exposicao.png) · [Legado após retomar](../reports/kw-25d-candidata/jornada-integrada-final/d44-legado.png)
