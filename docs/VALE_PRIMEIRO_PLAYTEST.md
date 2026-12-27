# Primeiro playtest do King's World

Para experimentar a primeira sessão, abra a [entrada da candidata 2.5D](http://127.0.0.1:6206/reinado.html) em tela horizontal. Use **Começar um reinado** na primeira visita e **Continuar meu reinado** quando voltar. O navegador guarda a partida localmente nessa porta.

Depois dos primeiros passos, o retorno abre o **Reinado**. Em tela deitada, a navegação fica na esquerda. Use **Cidades** para conferir os governadores, **Rotas** para comércio e expedições, ou **Mapa** para voltar à construção. O mapa tem um botão **Reinado** para abrir esse menu diretamente.

Em **Cidades → Fundar cidade → Explorar terrenos**, compare as sugestões e veja a ligação de cada uma com o reino. Você também pode selecionar qualquer ponto no mapa. Depois de escolher, dê um nome para habilitar a confirmação ou use **Voltar ao Reinado** para continuar decidindo.

Para comparar patamares, use a [galeria de desenvolvimento](http://127.0.0.1:6202/playtest.html). Cada cenário tem um save local próprio. A entrada normal começa no Rústico ou retoma sua partida.

| Reinado | Estado inicial |
| --- | --- |
| Novo | Capital Rústica, tesouro inicial normal e semente de vegetação e terreno criada na primeira abertura. Fundar, governar e ascender seguem as regras atuais da campanha. |
| Nobre | Capital, Ponte dos Freixos e Campos do Oeste. Três cidades para comparar serviços, comércio e produção rural. |
| Imperial | Cinco cidades, incluindo Figueira e Vila dos Lagos, Castelo Real Imperial e arquitetura de patamares mistos. O tesouro permite testar obras de bairro, infraestrutura e patrimônio. |

## Para jogar e observar

- **Novo reinado.** Tente jogar os primeiros minutos sem ler um guia. Registre a primeira ação que fez sentido, onde ficou sem saber o que fazer e quando pensou em fundar outra cidade.
- **Reinado Nobre.** Visite Ponte dos Freixos e Campos do Oeste. Escolha entre uma melhoria, um serviço e uma obra de infraestrutura. Confira se entendeu o custo e a consequência antes de decidir. Construa ou decore um bairro que já tenha vizinhos.
- **Reinado Imperial.** Escolha um projeto por vontade própria. Compare luxo, patrimônio e infraestrutura. Observe se a cidade parece sua e se você deseja continuar depois de concluir a obra.
- **Limites das cidades.** Na barra superior, abra a **Visão geral do Vale** e toque em **Perímetros das cidades**, o botão com quatro cantos. A linha dourada marca a área de construção. Na edição, os limites aparecem automaticamente. **Construir → Terreno → Limites** mostra a área de cada cidade. A visão de contemplação oculta os contornos.
- **Depois de sair.** Volte no dia seguinte e observe o que o Conselho explica sobre a ausência. Dê uma nota de 0 a 10 para diversão, liberdade, beleza, fluidez, progressão e vontade de voltar. Registre um momento concreto para cada nota baixa.

## Pendências reais

| Prioridade | Ponto | Estado |
| --- | --- | --- |
| Antes de ampliar o playtest | Primeira sessão e retorno de um jogador | A automação validou os caminhos. Clareza, diversão e vontade de voltar dependem de uma sessão humana. |
| Antes do playtest em celular | Android físico | Falta testar legibilidade, gestos, áudio, memória, FPS e retomada no aparelho. O teste por toque em navegador usou emulação. |
| Antes do playtest cooperativo | Experiência com duas pessoas | A candidata passou com duas contas simuladas. A validação da candidata com contas reais e backend real segue pendente. |
| Refinamento opcional | Apresentação do Vale | Observe se as margens, os campos e o encontro dos bairros com a natureza sustentam a mesma qualidade das construções. |
| Refinamento opcional | Economia de longo prazo | A fundação acelerada e o baixo volume de trocas seguem como hipóteses para julgamento humano. O balanceamento da campanha continua sendo o atual. |

## Verificação

O teste da candidata saiu antes da primeira obra, voltou pela entrada normal, construiu por toque emulado, abriu a Capital, nomeou um governador e conferiu sua nomeação na Crônica e após recarga. O reinado Imperial também foi reaberto. Os três cenários da galeria foram verificados em separado. Os testes usam contextos descartáveis. A avaliação humana continua pendente.

## Construção contínua

Abra Construir. A barra permanece disponível quando uma peça está ativa ou quando a bandeja de peças fecha. Use Rua para marcar pontos do trajeto ou alternar para o traçado por arraste. O arraste padrão move a câmera. A pinça continua disponível durante a edição. Escolha outro material para pavimentar um trecho de rua ou use Apagar trecho para retirar as células marcadas.

Pavimento preenche um retângulo a partir de dois cantos. Fontes, jardins e edifícios podem ocupar a mesma área. O pavimento decorativo não cria portões nem afeta a produção. Pedra, mármore e embutidos custam 1, 2 e 3 materiais por lote novo, respectivamente. Reaplicar o mesmo material não cria uma cobrança. O editor calcula a diferença ao trocar de material.

Em Ligação territorial, escolha Ligar portões e marque os dois portões. A sugestão pode ser ajustada usando os pontos do traçado. Uma ponte de madeira que seja necessária aparece na prévia com o custo de construção. A sugestão avalia os dois eixos da grade e calcula o vão de acordo com as margens.

Desfazer reverte a última edição elegível. Uma ligação com ponte é uma única edição. O teste cooperativo local exercitou a fila de comandos durante uma desconexão. Partidas existentes mantêm sua geografia.
