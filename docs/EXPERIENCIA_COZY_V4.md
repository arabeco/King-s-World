# A experiência de jogar King's World no celular

Complemento de design da [proposta de Ascensão](./PROPOSTA_COZY_ASCENSAO_V4.md). Recomendações para o novo Cozy, para revisão antes da implementação. Os valores nos exemplos de interface são ilustrativos.

## Primeiro bloco implementado

A prévia de fundação cobre soberano da coleção, cadeiras do Conselho, contratação em ouro, retomada no mapa, fundação e primeira audiência. O mundo de teste usa os sistemas atuais de temporada depois da fundação. O criador pode iniciar o jogo depois da audiência. A configuração `KW_COZY_FOUNDATION_PREVIEW=1` seleciona o fluxo ao criar um mundo Cozy novo com a migração 77 disponível. A configuração fica desativada por padrão enquanto a persistência do mundo e a Ascensão seguem em desenvolvimento.

| Fase | Verificação local |
|---|---|
| Fundação e retomada | Teste em Normal e Expresso cobre compra do herói, colisão do terreno, posse, vínculo com a cidade e efeito da primeira audiência. |
| API e tela no celular | Teste usa banco PostgreSQL local, criação de mundo pela API, navegador com toque, recarga na fundação e primeira decisão assinada. |
| Obras e expansão | Testes cobrem reserva de materiais, início automático, prévia antiga, fundação secundária, ocupação de aldeia e herói reservado. |
| Acabamento do percurso inicial | Conferência de fundação, estacas sobre o hexágono e estados de obra com toque no navegador. A cidade foi exercitada a 320, 390 e 430 px. |

Executar `node simulations/test-cozy-founding-onboarding.mjs` para a regra e `node simulations/test-cozy-founding-ui.mjs` para a jornada com banco e navegador. A prévia também recebe o atalho para explorar arredores e ver a coordenada do resultado. Os planos de construção usam o mesmo motor de ordens já adotado nos mundos elegíveis.

## Segundo bloco implementado

A configuração `KW_COZY_PERSISTENT_PREVIEW=1` cria novos mundos Cozy persistentes com fundação inicial e início imediato. A migração 78 mantém o calendário de cada modo e permite entrar por convite depois da abertura, com o limite de vagas existente. O lobby e a Coroa mostram o dia real sem contagem regressiva. O relógio do Expresso continua ×4.

Obras, produção e viagens se resolvem na ausência. Confiança baixa permanece disponível para decisões locais. A passagem do tempo preserva a cidade e o responsável. Os seis encontros já previstos no calendário funcionam como patrulhas secundárias. Havendo exército comprometido, fica uma pendência até a volta. Uma patrulha malsucedida preserva tropas e cidades. A renovação de alvos e reservas fica no bloco de expansão.

O servidor conserva o pico pessoal de influência. A aba Ascensão mostra a meta de 1.500. Encerramento individual, arquivo e pagamento de prêmios pertencem ao bloco de Ascensão.

O teste `node simulations/test-cozy-persistent-world.mjs` verifica um ano offline nos dois ritmos, conclusão de fila, retorno do saque, proteção de cidades, expansão tardia, registro do pico e entrada em um mundo antigo com vaga. Com `KW_TEST_PERSISTENT_WORLD=1`, o teste de fundação no navegador reabre o Expresso no dia 36 e inicia uma nova obra.

## Terceiro bloco implementado

Em mundos persistentes, Governo oferece **Caravana comercial**. A prévia mostra suprimentos gastos, ouro previsto e volta. A caravana dá um caminho para contratar o segundo herói mesmo com depósitos vizinhos ocupados. Em teste, 60 suprimentos trazem 150 de ouro após meio dia de jogo. A próxima saída fica disponível dois dias de jogo depois do retorno. Os valores seguem para a rodada de balanceamento.

Reservas esgotadas recuperam o estoque após sete dias de jogo e conservam dono, território e levantamentos. Acampamentos derrotados voltam após o mesmo intervalo se o local segue livre; aldeias prontas para anexar preservam a resistência conquistada. Relatos de exploração e investidas com coordenada abrem o local certo.

O teste `node simulations/test-cozy-persistent-expansion.mjs` percorre capital → caravana → segundo herói → exploração → fundação da segunda cidade em Normal e Expresso. Também verifica recuperação do depósito, posse e retorno de acampamento. O [Rito da Travessia](./PROPOSTA_COZY_ASCENSAO_V4.md#rito-da-travessia) está em proposta para o bloco de Ascensão.

## Quarto bloco implementado

No Cozy persistente, há uma audiência pendente e até uma carta pendente por cidade. A carta atravessa dias de jogo com as mesmas opções, custos e autoria. A prévia calcula confiança e integridade sobre o estado atual. A próxima carta local pode refletir a profissão do responsável. O retrato da cidade permite trocar por um herói livre ou, quando todos estão ocupados, permutar dois responsáveis com a prévia dos efeitos. O relato conserva o autor da carta e o acesso ao local.

Política e Vida do povo mostram os candidatos e a abordagem de cada um. Uma audiência regular pode trazer uma sugestão. A ficha acompanha a Sintonia das últimas três sugestões daquela pessoa naquele reinado. Ler e escolher uma opção são ações independentes. A Sintonia serve como histórico de decisões e os efeitos vêm da opção assinada.

A Coroa, as cidades, os relatos e a aliança usam a mesma bolinha. O servidor guarda a leitura por acontecimento e por jogador. Ver uma carta ou um relato pelo atalho da Coroa limpa a mesma novidade na aba. Pedidos e convites continuam disponíveis depois de vistos. Uma nova ocorrência tem seu próprio identificador. Os avisos de recebimento no inventário dependem do bloco de recompensas.

Os testes de expansão em Normal e Expresso cobrem dez cidades, permuta, autoria depois de uma troca, audiência que atravessa vários dias e leitura individual. O teste de alianças cobre leitura do destinatário, pedidos de ajuda e reenvio de convite. A jornada Expresso no navegador móvel abre a carta da cidade e o relato pelos atalhos da Coroa e verifica as leituras na API após recarregar.

## Quinto bloco implementado

O Militar do Cozy persistente mantém o preparo e usa até seis vitórias em alvos distintos para os 200 pontos de expedição. O registro ocorre na chegada do combate vencido. O saque só entra no tesouro na volta. Derrota, chegada a local já vencido e repetição do mesmo acampamento renovado não dão outra vitória de influência. Patrulhas continuam automáticas e podem reforçar a confiança das cidades. A aba Militar mostra a contagem e leva ao mapa.

Acampamentos derrotados mostram a recuperação da guarnição. Cidades abandonadas continuam podendo ser anexadas com um herói livre após derrotar ou enfraquecer a resistência. Em Conquistas, **Uma reserva do reino** vale os 50 pontos do antigo marco de horda e pede anexar uma área de ouro ou materiais. O atalho leva à reserva disponível mais próxima quando já descoberta. O resgate anterior é preservado em prévias existentes, e vitórias anteriores podem ser recuperadas a partir de relatos ainda salvos com alvo e vitória confirmados.

A verificação local percorre derrotas, disputa pelo mesmo alvo, repetição após recuperação, seis vitórias e o resgate do marco em Normal e Expresso. A política de Ascensão e a calibração de ritmo continuam com seus próprios critérios.

A aba Ascensão exibe o recorde já salvo pelo servidor junto da influência atual e da meta. Em prévias de mundos persistentes criadas antes deste bloco, a influência militar atual passa a usar as expedições registradas. O recorde já registrado permanece na ficha do reinado.

## Sexto bloco implementado

Na Visão geral da Aliança, **Presentes** permite escolher um aliado, materiais ou suprimentos e um pacote de 50 ou 100. A prévia mostra o saldo antes e depois. Os pacotes são valores iniciais para teste de economia. O envio é imediato no tesouro de quem recebe.

Cada reino pode presentear o mesmo aliado uma vez por dia de jogo e receber até três presentes somando todos os remetentes. A cota acompanha o reinado ao trocar de aliança. Normal e Expresso usam a mesma regra no próprio relógio. O débito, o crédito e os recibos entram no mesmo commit. O presente transfere apenas o recurso selecionado e rende zero influência e XP.

Quem recebe vê a mesma novidade na Aliança e em Relatos. Abrir o recibo por qualquer um dos caminhos registra a leitura nos dois. O histórico recente de presentes continua acessível depois de sair do grupo.

O teste local `test-cozy-alliances.mjs` valida saldo, troca de aliança e virada do dia nos dois ritmos. A jornada Expresso usa o PostgreSQL local e dois perfis no navegador com toque. Conferiu envio a 320 px, leitura a 390 px, repetição do mesmo pedido e disputa pela cota restante.

## Sétimo bloco implementado

**Conquistas → Ascensão** mostra a influência atual, o recorde, os quatro patamares e o que falta para 1.500. Ao atingir a meta atual, a Coroa oferece um atalho à prévia. A medalha usa o recorde. Uma queda de influência preserva esse patamar e faz voltar o aviso do quanto falta recuperar.

A prévia consulta o inventário e apresenta um equipamento da raridade correspondente ainda ausente da coleção. A seleção se mantém entre leituras do mesmo reinado com a mesma coleção. Raridade completa acrescenta duas gemas. A base proposta é 60 no Normal e 15 no Expresso. A prévia considera o abatimento de estorno da carteira e indica que o XP da jornada já foi creditado ao soberano.

**O que fica no Legado** mostra o mundo, o soberano, a data de fundação, as cidades e os feitos que entram no arquivo. O endpoint da prévia apenas lê a ficha salva e a coleção.

### Arquivo e recibo da Ascensão

A galeria **Inventário → Legado** da prévia Cozy lista as medalhas com contador por patamar. Cada reinado abre cidade, níveis, datas, pontuação final, recorde e recibo. A leitura exige a conta dona do reinado. O histórico mais antigo pode ser aberto pela paginação.

A migração local `79_SQL_COZY_ASCENSION_ARCHIVE.sql` guarda um recibo por reinado. A gravação do estado final, o arquivo e o crédito de gemas e equipamento estão na mesma transação do mundo. Se outra operação mudar o equipamento ou o crédito exibido, a oferta expira e o reinado continua ativo. O motor já prepara o encerramento das ordens, a devolução da coleta pendente à reserva, a liberação das terras e a sucessão da aliança. O teste local simula a confirmação já validada para exercitar essa fase.

A migração local `80_SQL_COZY_ASCENSION_REENTRY.sql` libera a vaga no mesmo pagamento que arquiva o reinado. A contagem de jogadores e o limite de mundos ativos passam a contar o reinado novo quando o jogador volta. Em **Meus mundos**, o jogador pode ver o Legado ou escolher **Começar novo reinado**. O retorno usa a capacidade e a senha atuais do mundo. A nova fundação começa com outra identidade, recursos iniciais, zero cidades e zero influência. O XP, os itens e os recibos da conta continuam disponíveis. O maior marco de influência que já rendeu XP naquele mundo continua registrado. Um pedido aberto numa aba do reinado anterior não pode atuar na fundação nova.

### Rito da Travessia para o MVP

Em **Conquistas → Ascensão**, a meta de 1.500 de Influência atual abre o modal. **Anterior** e **Próximo** percorrem Provas, Recompensas e Confirmação. A pessoa pode sair do modal e voltar depois. A última tela explica o encerramento; só **Ascender e receber** arquiva o reinado.

Escolher duas provas entre três. Os valores iniciais de teste são compartilhados pelo Normal e pelo Expresso.

| Prova | Condição e efeito |
|---|---|
| Abrir caminho | A expedição única leva meio dia de jogo para ir e voltar. Custa 180 suprimentos, ocupa o exército e enfrenta guardiões de 600 de poder. Vitória conclui a prova. Em derrota, a expedição volta e o jogador pode tentar outra vez ou seguir por outra prova. |
| Equipar a Travessia | Reservar 600 materiais e 240 suprimentos. A entrega registra a prova uma vez. |
| Reunir o Conselho | Requer dois conselheiros e pelo menos uma cidade com herói designado e 70% de confiança. A audiência aplica +5 de confiança ou +10 de integridade nas cidades aptas, até o teto. |

As provas concluídas ficam salvas. Para confirmar, o jogador deve ter duas provas, a expedição do Rito de volta e 1.500 de Influência atual. A medalha usa o recorde. O modal mostra os valores líquidos de Gemas, o equipamento ou a conversão, e o XP e pontos livres que o soberano já tem no Perfil para os próximos reinados. A recompensa segue os valores da prévia.

A migração local `81_SQL_COZY_ASCENSION_RITE.sql` liga a ação confirmada ao arquivo, ao pagamento e à liberação da vaga na mesma transação. O recibo grava as provas realizadas.

O resultado tem três telas próprias com **Anterior** e **Próximo**. **Travessia** celebra o reinado com o Portal ao amanhecer, a medalha, a Influência final e o recorde. **Recompensas** mostra o crédito real da carteira e o equipamento recebido, com a conversão visível quando a raridade já estava completa. **Legado** leva ao histórico e ao Perfil do soberano e encerra com **Voltar aos mundos**. Pelo lobby, abrir **Ver no Legado → reinado → Ver resultado da Travessia** recupera os três passos do recibo, inclusive depois de começar outro reinado. O Portal, as quatro medalhas e as três molduras têm recortes próprios para celular. As medalhas seguem para a prévia e a galeria. [Matrizes e prompts](./assets/ascensao/prompts.md)

### Teste manual local

- **Começo:** `npm run playtest:cozy`. Abra a URL mostrada no terminal e use **Entrar como dev → Criar meu mundo → Cozy → Expresso ×4**. Escolha o soberano, nomeie a corte, funde a capital e assine a primeira audiência. Confira a retomada voltando ao lobby antes da fundação.
- **Fim:** `npm run playtest:cozy -- --rito`. Use **Entrar como dev → Continuar em Aurora → Conquistas → Ascensão**. O cenário já tem a influência necessária. Conclua duas provas, confira os prêmios, confirme e reveja o resultado no Legado depois de voltar ao lobby.

Os dois cenários servem a aplicação em loopback, com uma base PostgreSQL em memória por execução. O teste mantém os tempos do jogo. Os dados de cada cenário passam pelo motor e pelas rotas locais, persistem durante a execução e se perdem ao encerrar o processo. O cenário de Travessia recebe progresso inicial preparado para revisão do fim.

## Teste do percurso até 1.500

Infraestrutura mostra **Obras livres**, o setor ativo, o tempo previsto e a quantidade de planos de cada cidade. O filtro mostra cidades com setores disponíveis e fila vazia. Os custos continuam na prévia de cada setor.

`node simulations/audit-cozy-persistent-journey.mjs` roda o motor do jogo com dois mapas. Compara Normal e Expresso, uma e três visitas por dia real, e três rotas solo: foco em até duas cidades, expansão por fundação e expansão por conquista. Os bots fundam a capital, usam os saldos reais, veem o mesmo mapa que o jogador e ficam ausentes entre os dias reais 7 e 9. A saída JSON, com `KW_AUDIT_JSON=1`, inclui marcos, filas, cinco parcelas de influência e o primeiro momento em que observaram 1.500.

| Ritmo e visitas por dia real | Referência | Reinos que viram 1.500 até a referência | Influência atual na referência |
|---|---:|---:|---:|
| Normal · 1 | Dia 120 | 3 de 6 | 1.359–2.199 |
| Normal · 3 | Dia 120 | 4 de 6 | 1.324–1.951 |
| Expresso · 1 | Dia 30 | 0 de 6 | 1.051–1.233 |
| Expresso · 3 | Dia 30 | 3 de 6 | 1.192–1.783 |

Ao estender o Expresso até o dia real 120, cinco dos seis perfis de cada frequência observaram a meta. No conjunto, chegaram a 1.500 em algum momento 8 de 8 rotas de fundação, 6 de 8 de conquista e 3 de 8 com até duas cidades. O total atual pode cair depois de alcançar a meta. As rotas de fundação executaram 400 comandos de obra até o fim da medição. Isso mede a carga acumulada dos bots que continuaram construindo mesmo depois da meta.

Na referência de 30 dias, o Expresso de uma visita por dia tinha de 1.051 a 1.233 pontos apesar de usar a produção real. Nos perfis desse ritmo, nenhuma fila livre observada travou por falta de materiais e todos terminaram o horizonte de 120 dias com mais de 670 mil materiais no tesouro. O resultado pede testar cadência, destinos alcançáveis e utilidade do estoque antes de aumentar a produção ou os pontos. Os bots de duas cidades também limitaram suas contratações e recrutaram pelo poder desejado. São trajetórias reproduzíveis de dois mapas, com metas de jogo diferentes e sem presentes de aliança, portanto servem para localizar gargalos.

O teste local de navegador passou com a prévia de Ascensão, a troca de recompensa quando o equipamento entra no inventário, a raridade completa com abatimento de estorno e o filtro de obras antes e depois de iniciar a fila.

### Reservar caravanas entre visitas

Em **Governo → Caravana comercial**, a quantidade vai de uma a três viagens. O jogador vê o custo total em suprimentos, o ouro previsto e a primeira e a última volta. Cada viagem custa 60 suprimentos e traz 150 de ouro na chegada. O intervalo original de dois dias de jogo após cada volta é preservado. Cancelar a fila devolve somente o que foi reservado para viagens que ainda não partiram.

Com `KW_AUDIT_MODE=express`, `KW_AUDIT_DAYS=30` e `KW_AUDIT_TRADE_COMPARE=1`, o teste executa 12 pares com as mesmas estratégias e mapas. Entre os seis perfis de uma visita ao dia, reservar viagens reduziu os comandos de caravana de 162 para 84 e elevou a influência média no dia 30 de 1.123 para 1.146. O número que atingiu 1.500 permaneceu em zero nesse grupo e em três de seis entre quem visita três vezes.

### Exploração e pesquisas entre visitas

No Cozy persistente, a expedição ativa pode ser seguida por até dois destinos. O mapa indica a posição na fila, o custo em suprimentos, a partida e a previsão de chegada. Só a expedição ativa aparece em movimento. A reserva é paga ao agendar. Em **Ordens do reino**, cancelar a partir de um destino devolve os suprimentos das partidas futuras canceladas. Se a origem ou o destino de uma reserva ficar inválido, aquela saída é estornada e as demais mantêm seu horário.

Em **Governo → Pesquisas**, a primeira pesquisa começa na hora. Com a fila em uso, o mesmo botão oferece **Adicionar à fila**, com o custo do próximo nível ainda disponível e a previsão de conclusão. A fila detalhada traz os níveis reservados, o planejamento em lote e o cancelamento. O nível e seus bônus passam a valer na conclusão.

A simulação `node simulations/audit-cozy-persistent-journey.mjs` compara as mesmas estratégias com e sem essas filas usando `KW_AUDIT_MODE=express`, `KW_AUDIT_DAYS=30` e `KW_AUDIT_QUEUE_COMPARE=1`. Os dois grupos reservam caravanas e ficam sem jogar nos dias 7 a 9.

Com `KW_AUDIT_SEEDS=4`, foram 12 pares por cadência (quatro mapas, três estratégias). No dia 30, uma visita diária passou de **1.147 para 1.298** de Influência média. Os bots que usaram as filas ficaram entre 1.195 e 1.427 e nenhum dos 12 chegou a 1.500. Com três visitas diárias, a média ficou perto de 1.549 e o número que atingiu a meta foi de **7 para 8 de 12**. A média do grupo de uma visita por dia melhorou nas três estratégias. A meta e as regras da Travessia ficaram como estavam.

### Obras e retorno ao reino

No dia 30, com caravanas, explorações e pesquisas reservadas, a maior diferença entre uma e três visitas reais por dia era Infraestrutura (102 contra 227 pontos). Em seguida vinham Conquistas (321 contra 400) e Governo (363 contra 420). Conselho tinha uma diferença menor, e o Militar estava ligeiramente à frente na visita única.

- **Cidades → Setores → Planejar obras.** Uma confirmação reserva até cinco melhorias, uma por setor disponível. A prévia mostra os níveis, o custo total em materiais e o horário da última obra. O lote sugere os setores de menor nível dentro do orçamento e usa uma equipe por cidade. Cada nível conta ao concluir. É possível manter a escolha setor por setor.
- **Relatos.** As obras concluídas no mesmo dia ficam agrupadas por cidade. Cada recibo mantém seu horário, leitura e atalho. O destaque da Coroa abre a obra correspondente.
- **Coroa.** O guia encaminha quem voltou a uma cidade com obras disponíveis. Quando todas as cidades chegaram ao nível máximo, faltam até 150 pontos e há ouro e vaga, o guia mostra o custo da contratação e os 30 pontos de Governo que ela já concede.

Com quatro mapas e três estratégias, a rodada de obras isoladas comparou até duas confirmações em lote por visita às quatro ordens avulsas da rotina anterior. No dia 30, uma visita diária subiu de **1.298 para 1.441** de Influência média, com Infraestrutura de **102 para 155** e a meta atingida por **3 de 12**, antes zero. Três visitas diárias subiram de **1.549 para 1.669**, com **8 de 12** na meta em ambas as variantes.

Na rodada de 120 dias, os 12 bots de uma visita diária usaram as mesmas filas e seguiram a sugestão de contratação quando ela apareceu. Quem completou as cidades cedo pôde investir o ouro disponível na corte. A produção, os custos e o valor de cada ponto seguiram as fórmulas vigentes.

| Dia real | Influência média | Reinos com pelo menos 1.500 no dia |
|---:|---:|---:|
| 30 | 1.470 | 6 de 12 |
| 60 | 1.818 | 12 de 12 |
| 90 | 1.778 | 12 de 12 |
| 120 | 1.769 | 12 de 12 |

O maior tempo até a meta foi 49 dias. No dia 120, a influência atual ficou entre 1.518 e 2.020. A rodada verifica a viabilidade desse caminho em quatro mapas. A cadência e a proporção de jogadores que realmente seguem os atalhos ainda dependem de teste humano.

Para reproduzir a comparação, executar `simulations/audit-cozy-persistent-journey.mjs` com `KW_AUDIT_MODE=express`, `KW_AUDIT_DAYS=30`, `KW_AUDIT_SEEDS=4`, `KW_AUDIT_CITY_WORKS=1` e `KW_AUDIT_VISITS=1` ou `3`. Controles de referência com exploração, pesquisa e caravana usam `KW_AUDIT_QUEUE_COMPARE=1` e as linhas com `planQueues:true`. Para as quatro janelas de 30 dias, usar `KW_AUDIT_DAYS=120`, `KW_AUDIT_VISITS=1` e acrescentar `KW_AUDIT_COURT_GUIDE=1` para testar o comportamento de seguir a sugestão da corte.

Os dias 30, 60, 90 e 120 são referências de progresso do mesmo reinado persistente. A futura rotação mensal terá seu próprio desenho de calendário e recompensas.

## A fundação da primeira capital

No primeiro acesso ao novo Cozy, o lobby oferece **Entrar num mundo**. Quem interrompeu a preparação vê **Continuar fundação**. Após fundar, a entrada passa a ser **Continuar em [capital]**. O apelido da conta permanece durante todo o percurso.

1. **Escolher soberano.** Mostrar os reis disponíveis, seus três atributos e o escolhido em destaque. Brasão e até três itens podem ser ajustados ali antes de começar. Equipamento vazio é uma escolha válida.
2. **Montar o Conselho.** Na primeira visita, mostrar os candidatos de Política e Vida do povo em duas linhas da preparação. Um toque num rosto preenche o respectivo assento e exibe sua abordagem; outro rosto troca a escolha. Mais tarde, as duas cadeiras compactas no Conselho abrem a ficha completa. A sintonia começa com as decisões tomadas durante o reinado.
3. **Contratar o primeiro herói.** Mostrar ofício, preço em ouro, saldo após a compra e efeito ao assumir uma cidade. Ao confirmar **Contratar**, debitar o ouro, registrar o herói livre na corte e creditar uma vez sua contribuição ao Governo. Ele permanece disponível se a pessoa sair, trocar de terreno ou adiar a fundação.
4. **Olhar o mapa e escolher onde começar.** Abrir o mapa real, centrado na região inicial, com um terreno permitido em destaque. Deixar mover a câmera, comparar locais válidos e voltar. O painel inferior mostra a prévia das estacas no hexágono selecionado. Só revelar o entorno inicial previsto pelas regras. Se o local ficar ocupado, manter as escolhas e pedir outro terreno.
5. **Fundar e nomear.** No painel do terreno, dar nome à capital e escolher no slot **Responsável** um herói já contratado e livre. Com um único candidato, mostrar seu retrato e ofício na prévia. **Fundar capital com [herói]** confirma quem assume. A cidade nasce com as estacas, o nome e o responsável no cabeçalho. A fundação preserva o direito posterior de renomear previsto para o dono.

**Retomada e progressão.** Separar as escolhas em rascunho da contratação já paga. Se o app fechar após contratar, retomar no mapa com o mesmo ouro e o herói livre. Ao efetivar a fundação, criar a capital e vinculá-la ao escolhido no mesmo ato; aí começa o bônus da designação. Repetir o pedido recupera o resultado registrado. Recomenda-se fundação inicial imediata. Nas demais cidades, respeitar custos e duração próprios da operação. Reinos existentes continuam no estado salvo. Validar no Normal e no Expresso o orçamento da primeira contratação e os suprimentos para explorar.

### Da fundação à primeira decisão

As três etapas da abertura são **Soberano**, **Corte** e **Capital**. A segunda escolha da corte recolhe os conselheiros em uma linha expansível e revela os heróis. Só o candidato selecionado tem seu efeito exibido. O botão de contratação mostra o custo antes de ir ao mapa. A fundação enquadra um terreno válido, mantém a grade, permite tocar em outro hexágono e tem um atalho para recentralizar. O rosto do responsável aparece no botão de fundação.

Ao fundar, **Ouvir o Conselho** abre direto a primeira feira. **Explorar arredores** abre a rota e espera confirmação, para quem prefere adiar a audiência. A ajuda da Coroa e do Conselho continua no cabeçalho durante esse percurso. A primeira escolha usa os efeitos normais do Conselho uma vez, e o resultado encaminha à capital.

**Contagem do percurso curto proposto.** Partindo da preparação do mundo já escolhido: soberano (1), dois conselheiros (2), herói e contratação (2), terreno, foco no nome e fundação (3), abrir audiência, escolher e assinar (3). São **11 toques**, mais digitação do nome, rolagem e eventual navegação do teclado. O botão de fundação deve ficar alcançável com o teclado aberto. Login, compra de itens, consulta opcional de biografias e busca de mundo ficam fora dessa contagem. Reabrir depois de pagar deve levar ao terreno; reabrir depois de fundar deve recuperar o mesmo convite se a carta estiver pendente.

## Mapa de telas, ações e frequência de uso

Este é o desenho proposto para o Cozy persistente. Inclui páginas, abas e painéis onde o jogador toma decisões. A frequência é uma hipótese de uso natural, sem obrigação diária. A dificuldade descreve o que a pessoa precisa entender: **baixa** para reconhecer ou consultar, **média** para comparar custo e benefício, **alta** para coordenar várias condições ou aceitar consequência duradoura. Uma tela rara pode ser simples; uma frequente pode conter uma escolha difícil.

### Antes e depois do reinado

| Tela | Por onde entra | Ações que pertencem aqui | Quando · dificuldade |
|---|---|---|---|
| Entrada e carregamento | Abrir o app | Retomar a sessão. Em falha, tentar novamente; abrir o destino salvo quando estiver pronto. | Toda abertura · baixa |
| Login, cadastro e recuperação | Entrada sem sessão | Entrar, criar conta ou recuperar acesso. Após autenticar, seguir para o destino solicitado. | Primeira vez ou perda de sessão · baixa |
| Lobby | Entrada ou perfil do reinado | Entrar num mundo, continuar uma fundação interrompida ou retomar a capital existente, conforme o estado salvo. Buscar, criar e consultar o arquivo permanecem acessíveis. | Toda entrada · baixa |
| Buscar ou criar mundo | Lobby | Buscar por nome/código, conferir regras, vagas e senha; entrar. Quem cria escolhe ritmo, acesso e configurações disponíveis antes de confirmar. | Por reinado · média |
| Preparar reinado e fundar capital | Entrar em mundo novo | Escolher soberano e conselheiros, contratar o primeiro herói. No mapa, escolher terreno, nome da capital e responsável da corte antes de fundar. | Uma vez por reinado · média/alta |
| Perfil geral e soberanos | Lobby | Percorrer os reis, inspecionar nível/XP e três atributos, distribuir pontos disponíveis ao rei escolhido, editar nickname e consultar legado. | Ao evoluir ou entre reinados · média |
| Inventário e seletor de equipamento | Lobby/perfil ou slot da preparação | No inventário, consultar reis, itens e brasões possuídos. Aberto por um slot, filtrar os elegíveis e devolver a escolha à preparação. | Preparação ou recompensa · média |
| Loja e Premium | Lobby ou coleção | Conferir propriedade, saldo, preço e efeito; escolher produto, adquirir com a moeda indicada ou abrir a compra da plataforma. No Premium, consultar vigência e benefícios. | Opcional · média |
| Configurações da conta | Perfil/menu | Gerenciar a conta e sair. Ações irreversíveis têm confirmação própria. | Rara · média/alta conforme ação |
| Galeria e reinado arquivado | Lobby ou legado do perfil | Rever cidades, soberano, medalha e recibo. Iniciar outro reinado pelo lobby quando houver vaga. | Depois de ascender · baixa |

### Coroa e as cinco áreas de influência

| Tela | Por onde entra | Ações que pertencem aqui | Quando · dificuldade |
|---|---|---|---|
| Coroa | Continuar ou aba **Coroa** | Ver panorama, recursos, influência e próxima chegada. **Recolher produção** quando disponível. Abrir o próximo assunto ou uma das cinco áreas. | Toda visita · baixa |
| Influência total e fontes | Total do cabeçalho ou barra da Coroa | Conferir valor atual, marca de 1.500 e cinco parcelas. Tocar na parcela abre a área correspondente. A seta no cabeçalho da área explica suas fontes. | Após um avanço ou por curiosidade · baixa |
| Infraestrutura | Atalho verde da Coroa | Ver soma do reino e contribuição por cidade. Com uma cidade, abrir seus setores sob a barra verde. Com várias, tocar no nível de um setor abre a prévia de melhoria naquela cidade. Reutilizar as linhas e prévias de Cidades. | Ao comparar crescimento · baixa |
| Militar · Recrutamento | Atalho vermelho | Ver poder, defesa, vagas e tropas em marcha. Escolher tropa e quantidade, ver custo total e **Recrutar**. Requisito de pesquisa abre a linha certa no Governo. | Ao preparar expedição ou recompor tropas · média |
| Militar · Expedições e Defesa | Militar ou aviso da Coroa | Consultar exército disponível, retorno e encontro defensivo. **Ver alvo** abre a prévia no mapa; **Ver cidade** abre suas fortificações. | Com viagem ou encontro · média |
| Governo · Heróis | Atalho azul ou acesso contextual | Comparar e contratar para a corte; consultar quem está livre, reservado ou designado. Ao retornar à prévia da cidade, escolher o responsável entre os livres. | Formação da corte ou expansão · média |
| Governo · Pesquisas | Governo ou requisito em outra tela | Selecionar linha, comparar bônus atual e próximo, custo e duração; **Pesquisar** e acompanhar a fila. | Quando houver ouro e vaga · média |
| Conselho · Audiência | Atalho roxo ou sugestão da Coroa | Ver quem fala e o alcance no reino, comparar opções, selecionar e **Assinar**. Abrir o local afetado. | Quando há audiência · média |
| Conselho · Cadeiras | Retrato ou **+** acima da audiência | Ver abordagem e sintonia, comparar candidatos daquela cadeira, **Nomear** ou trocar. | Primeiro acesso e trocas ocasionais · média |
| Conquistas · Marcos e Maravilhas | Atalho amarelo | Ver progresso pessoal, receber marco disponível, localizar a cidade de uma Maravilha ou uma torre pertinente. | Ao atingir marco ou escolher objetivo · baixa/média |
| Conquistas · Ascensão | Conquistas ou Portal | Ver elegibilidade, prêmio e o que ficará arquivado. Escolher **Continuar neste reino** ou confirmar o encerramento após a prévia. | Rara e voluntária · alta |

### Cidades, mapa e vida em grupo

| Tela | Por onde entra | Ações que pertencem aqui | Quando · dificuldade |
|---|---|---|---|
| Cidades | Aba **Cidades** | Com uma cidade, abrir o interior direto. A partir da segunda, abrir a lista compacta. O nome abre o interior; um assunto como **Oficinas · decisão** abre a carta da linha. Voltar recupera posição e filtro. | Frequente · baixa |
| Interior · Setores | Lista, Infraestrutura ou atalho contextual | Ver nível concluído, efeito atual e, na própria linha de cada setor, a obra ativa ou a posição de espera. Tocar abre a prévia. | Durante o desenvolvimento · baixa |
| Setor e obra | Linha de Administração, Economia, Sociedade, Recrutamento ou Defesa | Comparar ganho, custo e término. O mesmo botão oferece **Evoluir** com a equipe livre ou **Adicionar à fila** com a equipe ocupada. Acesso à fila completa fica no detalhe. | Frequente · média |
| Identidade da cidade | Nome/tipo no cabeçalho da cidade | Renomear quando elegível. Escolher especialização disponível, comparar bônus e confirmar a escolha permanente. | Inicial ou após conquista · média |
| Responsável e decisões locais | Retrato ou aba Decisões da cidade; notícia da Coroa | Designar ou substituir responsável no retrato. Na carta, ouvir o herói, escolher e confirmar. Ver o resultado no setor daquela cidade. | Nomeação ocasional; cartas recorrentes · média |
| Mundo · Mapa | Aba **Mundo**, relato ou sugestão | Mover, aproximar/afastar, alternar grade, localizar território, selecionar hexágono e recolher o painel. Abrir pelo relato já centraliza o destino. | Frequente · baixa para consultar |
| Região, reserva, aldeia ou NPC | Seleção no mapa | Explorar, coletar ou atacar conforme o local. Em terreno válido, **Fundar cidade** aparece somente com herói livre. Em aldeia enfraquecida e elegível, **Conquistar cidade** aparece sob a mesma condição. A anexação de reservas segue suas regras próprias. | Exploração frequente; expansão ocasional · média/alta |
| Torre e pacto | Torre no mapa ou atalho para ela | Consultar bônus, guardiões, contribuição e ajuda; oferecer as ações aceitas pela versão do mundo. Mostrar quando o exército está comprometido. | Opcional e contextual · alta |
| Aliança · Entrada e membros | Aba **Aliança** | Buscar/criar grupo, aceitar convite e consultar membros. Reunir gestão, saída e liderança num detalhe. | Entrada e gestão ocasionais · média |
| Aliança · Ajuda e contribuições | Aba **Aliança** ou pedido recebido | Escolher um pedido, ver destinatário, valor e efeito; confirmar ajuda, contribuição ou presente elegível. Voltar ao pedido para ver o resultado. | Conforme pedidos · média |
| Relatos e resultado de combate | Aba **Relatos** ou novidade | Abrir nos resultados recentes. **Em curso** reúne as ordens ativas. Um acesso contextual abre a viagem ou o resultado correspondente. Resultados conservam dia, horário, consequência e acesso ao local; abrir registra leitura. | Ao voltar ou concluir ordem · baixa |

### Painéis que atendem várias telas

| Painel | Entrada e ações | Quando · dificuldade |
|---|---|---|
| Tesouro | Tocar nos recursos do cabeçalho. Ver saldo, produção e fontes; abrir a cidade ou ação associada. | Consulta recorrente · baixa |
| Ordens e planos | A própria viagem ou obra informa chegada. Para comparar várias, abrir **Relatos → Em curso**, também acessível pelo horário na Coroa. Ordens é essa vista compartilhada. Planos e cancelamento com prévia de devolução continuam na fila da respectiva obra/pesquisa. | Durante esperas · baixa; alterar fila · média |
| Perfil do reinado | Retrato no cabeçalho. Ver soberano, atributos e itens vigentes neste mundo; **Voltar ao lobby**. | Consulta ocasional · baixa |
| Opções do reino | A identidade no cabeçalho abre informações e ações de sessão em um painel curto. O perfil do reinado já oferece saída ao lobby e ordens têm acesso pelo horário. Abandono conserva prévia e confirmação. | Rara · baixa; abandono · alta |
| Ajuda contextual | **ⓘ** no cabeçalho da tela atual. Ver significado dos símbolos e regras daquele lugar; fechar retorna à mesma seleção. | Primeira visita ou dúvida · baixa |

A navegação principal do desenho tem cinco destinos: Coroa, Cidades, Mundo, Aliança e Relatos. Um atalho para pesquisar, melhorar um prédio ou anexar sempre desemboca na mesma prévia que o caminho normal. Carregamento, conexão indisponível, reino aguardando abertura e consulta a um arquivo são estados dessas telas. Mostram o que é possível fazer naquele momento. Endereços antigos, redirecionamentos, ranking e resultados de temporadas anteriores conservam o fluxo de sua versão.

### Uma bolinha para novidades no jogo inteiro

Usar o mesmo ponto pequeno e sólido, com contorno de contraste, junto à aba, à linha ou ao retrato que leva à novidade. A posição segue o mesmo canto do controle no lobby, nas cinco abas, no inventário e dentro das cidades. O nome acessível inclui “novidade”. O ponto tem um único significado: **há algo novo aqui que você ainda não viu**.

| Acontecimento | Onde o ponto leva | Quando apaga |
|---|---|---|
| O herói de uma cidade trouxe uma carta | Cidades → nome da cidade → carta; o convite da Coroa também pode abrir essa carta | Quando a carta é exibida. Ela continua disponível para decidir depois. |
| Um conselheiro trouxe uma audiência | Atalho Conselho → audiência | Quando a audiência é exibida. |
| Chegou uma exploração, obra ou pesquisa | Relatos → resultado; também pelo atalho direto na Coroa | Quando o resultado é mostrado por qualquer entrada. |
| Chegou um pedido de ajuda ou um item ao inventário | Aliança → pedido ou Inventário → item recebido | Quando a pessoa vê o pedido ou o recebimento específico. Ler preserva a escolha de ajudar ou equipar. |

A novidade pertence ao acontecimento e a quem o recebeu. A aba só reflete se ainda há algum acontecimento dela por ver. Abrir uma lista não marca todas as cidades como vistas. Se a mesma descoberta aparece em dois atalhos, vê-la por um limpa o ponto nos dois; outra carta inédita mantém acesa a aba correspondente. Manter a leitura ao fechar, sincronizar ou trocar de aparelho, distinguindo conta e reinado. Uma nova ocorrência volta a sinalizar, mesmo no mesmo lugar.

Viagem em andamento continua mostrando horário. Decisão já vista e ainda pendente continua com a ação disponível. Botão habilitado, oferta permanente de loja, lugar vazio e próxima etapa do onboarding usam seus rótulos normais. Usar uma única bolinha por controle, sem números sobrepostos ou segunda cor para urgência. Na prova com dez cidades, abrir a carta de uma pelo convite da Coroa, voltar à lista e verificar que apenas os assuntos inéditos continuam sinalizados.

### Percursos para contar no celular

Referência inicial de projeto. Cada nome entre setas representa **um toque**, inclusive seleção e confirmação. A tela inicial de cada linha já está aberta. Distinguir tempo de rede, rolagem, digitação, arrasto e espera de jogo na medição. Registrar também se a pessoa encontrou o primeiro toque sozinha: uma ação escondida pode ter um caminho curto no papel.

| Tarefa e origem | Caminho proposto | Toques previstos |
|---|---|---|
| Retomar, a partir do lobby | Continuar em [capital] | 1 |
| Colher, a partir da Coroa | Recolher produção | 1 |
| Explorar um destino escolhido livremente, a partir da Coroa | Mundo → região → Enviar exploração | 3, além de mover o mapa se necessário |
| Ver uma descoberta anunciada na Coroa | Ver descoberta | 1 até a região revelada |
| Evoluir Economia, a partir da Coroa | Uma cidade: Cidades → Economia → Evoluir. Várias: Cidades → cidade → Economia → Evoluir. | 3 ou 4 |
| Assinar decreto, a partir da Coroa | Conselho → opção → Assinar | 3 |
| Assinar decisão local, a partir da Coroa | Com várias: Cidades → assunto na linha → opção → confirmar. Com uma: Cidades → Decisões → opção → confirmar. Pelo convite: abrir carta → opção → confirmar. | 4; pelo convite, 3 |
| Nomear um conselheiro, a partir da Coroa | Conselho → cadeira → candidato → Nomear | 4 |
| Nomear um substituto já contratado, no interior da cidade | Retrato → herói livre → Nomear | 3; a primeira nomeação faz parte da fundação |
| Iniciar pesquisa, a partir da Coroa | Governo → Pesquisas → linha → Pesquisar | 4 |
| Conquistar aldeia elegível, com o mapa aberto e herói disponível | Aldeia → Conquistar cidade → herói livre → Confirmar conquista | 4 |
| Encerrar reinado elegível, a partir da Coroa | Conquistas → Ver ascensão → Ascender e receber → Confirmar encerramento | 4 intencionais |

### Duas sessões percorridas antes de implementar

Percurso de mesa feito sobre o documento. Os números contam ações explícitas desde a origem indicada. Os resultados de viagem e de cartas são estados preparados para o exercício. O tempo de jogo continua valendo.

**Primeiro reinado.** Escolhi soberano e conselheiros, contratei o herói e vi o ouro sair antes de abrir o mapa. Após reabrir, encontrei o mesmo herói livre. Escolhi o terreno, dei nome à capital e confirmei a fundação com ele como responsável. Seu retrato passou da corte livre ao cabeçalho da cidade.

| O que tentei fazer | O que travava a sessão | Fluxo que fica |
|---|---|---|
| Escolher o lugar da capital | Uma câmera solta na névoa pode parecer um mapa sem ponto de partida. | Mostrar um local válido no enquadramento inicial. O painel identifica o terreno selecionado e oferece nome e confirmação antes de fundar. |
| Entender quem vai cuidar da cidade | Confundir comprar o herói com colocar sua especialidade em funcionamento. | Ao contratar, mostrar **Livre na corte** e o saldo pago. Ao fundar, mostrar **Responsável por [capital]**, o efeito ativado e os custos próprios da fundação. |
| Ouvir o primeiro conselheiro | A fundação podia terminar com duas cadeiras ocupadas e nenhuma decisão à vista. | O convite da capital abre a audiência de boas-vindas com as opções já visíveis. A segunda cadeira conserva a escolha da preparação. |
| Fazer a primeira obra | A aba Cidades oferecia uma lista com uma única linha: a própria capital. | Com uma cidade, **Cidades → Economia → Evoluir**: 3 toques desde a Coroa, antes eram 4. Ver um setor nunca inicia a obra. |

**Volta a um reino com dez cidades.** Preparei uma expedição recém-chegada, outra ordem ainda em curso, três cartas locais pendentes em cidades diferentes e uma obra que eu queria iniciar na oitava cidade da lista. Abri o jogo para ver o que os batedores acharam, cuidar de duas cartas e deixar uma obra em andamento. As outras cidades podiam esperar.

| O que tentei fazer | Onde havia repetição | Fluxo que fica |
|---|---|---|
| Ver a descoberta e voltar | Ir a Relatos, achar a viagem e depois localizar o vale repetia informação já exibida na Coroa. | **Ver descoberta** abre o vale em 1 toque. Voltar retorna à Coroa; o relato continua disponível. O outro horário segue visível para consulta à parte. |
| Escolher duas cartas entre as três | Cada assunto exigia abrir o interior e trocar de aba. Ao voltar, localizar de novo a cidade podia custar mais que assinar. | **Cidades → assunto da cidade A → opção → confirmar → Voltar → assunto da cidade B → opção → confirmar**: 8 toques desde a Coroa, incluindo a volta. A lista preserva ordem e posição; o foco volta à linha de A. O nome continua abrindo o interior. Se A deixou um filtro ativo por ter sido resolvida, focar na próxima linha visível. |
| Encontrar cartas sem abrir dez cidades | Exibir todos os assuntos na Coroa transformaria a chegada em lista de pendências. | Em Cidades, oferecer **Com decisões (3)** quando houver resultado. É um filtro opcional da lista existente, custa um toque e mantém os nomes das cidades. Cada linha tem um único acesso direto à sua carta. O recibo permite ficar, ver o setor afetado ou voltar. |
| Evoluir Economia numa cidade específica | Infraestrutura e Cidades me faziam percorrer duas vezes a mesma hierarquia para chegar ao nível que eu já estava vendo. | Desde a Coroa, **Infraestrutura → nível de Economia na linha da cidade → Evoluir**: 3 toques, mais a rolagem até a oitava cidade. O título da prévia confirma cidade e setor. **Voltar** devolve à oitava linha. Em telas estreitas, dar área de toque a cada nível e exibir o nome do setor de forma acessível. |
| Conferir a próxima chegada e sair | Tesouro, Ordens e Menu podiam ser abertos só para encontrar um horário ou saldo. | Horário e recursos ficam visíveis na Coroa. **Em curso** serve quando há várias ordens a comparar. Tesouro explica de onde veio o saldo e onde há produção; só precisa ser aberto para essa investigação. |

**Telas com utilidade estreita.** A lista de Cidades aparece a partir da segunda cidade. Infraestrutura conserva a barra de influência e ganha comparação entre setores com acesso direto à obra. Ordens passa a ser a visão **Em curso** de Relatos, com entrada direta pelo horário. O menu do reino vira um painel pequeno de opções de sessão. A prévia de ascensão, embora rara, continua separada: é ali que se entende o prêmio e se decide encerrar o reinado. A confirmação de gastos, a leitura das opções e o nome da cidade de destino continuam visíveis nos percursos encurtados.

**Ficha para o primeiro teste humano.** Por tarefa, anotar origem, objetivo, primeira tela escolhida, toques previstos/reais, voltas desnecessárias, pedido de ajuda, resultado e onde o jogador esperava encontrá-lo. Observar uma primeira visita e uma retomada com várias cidades e uma expedição em curso. Contar entradas por tela e quantas foram necessárias para concluir algo. Cinco visitas à cidade porque a pessoa quis desenvolver cinco setores têm significado diferente de cinco voltas ao Governo procurando o mesmo herói. As frequências e os percursos acima ainda precisam dessa medição.

## Depois do primeiro dia: expansão, obras e ritmo da influência

### O que encontrei em cada retorno

Dias reais exemplificam o Normal. No Expresso, o relógio corre quatro vezes mais rápido. A pessoa pode chegar a cada situação mais cedo ou mais tarde; o estado do reino determina o convite. A Coroa continua mostrando a influência pessoal e o marco de 1.500.

| Momento do percurso | Objetivo de quem voltou | Ajuste no fluxo |
|---|---|---|
| Dia 1, depois da audiência | Entender por que investir o primeiro material | A prévia de Economia mostra a produção antes e depois e **+1 Infra ao concluir**. Se a primeira obra estiver em curso, mostrar o horário e oferecer a exploração civil. |
| Dias 2–3, volta curta | Ver o que a estrada revelou e decidir como gastar o saque | **Ver descoberta** abre o lugar. Na corte, o herói aparece como responsável pela capital. Em Governo, **Livres 0** e o preço do próximo ajudam a escolher entre contratar e pesquisar. Nenhum botão de expansão aparece com zero heróis livres. |
| Primeira expansão, quando houver herói livre | Escolher entre fundar onde interessa e tomar uma aldeia já desenvolvida | Terreno e aldeia têm prévias próprias: custo, tempo, estado dos cinco setores, herói escolhido e ganho real de Infra na posse. Uma cidade fundada a zero começa em 0/50; uma tomada com níveis conta os níveis conservados. Após a chegada, o resultado leva direto à nova cidade. |
| Reino com 2–4 cidades | Começar Economia numa cidade enquanto outra melhora Defesa | Em Infraestrutura, tocar no setor da linha correspondente. Uma obra já paga numa cidade deixa as demais livres para gastar o saldo disponível. Na volta, a lista preserva a linha usada. O jogador consegue direcionar materiais para uma fronteira ou concentrá-los na capital. |
| Reino com 5–10 cidades | Saber onde ainda vale construir sem inspecionar 50 setores | A própria lista de Infraestrutura aceita o filtro opcional **Obras livres**. Cada cidade mostra a obra ativa e a chegada, ou **Livre**. A prévia de cada setor mostra seu ganho operacional; concluir uma obra só gera uma novidade de resultado. Não sinalizar dez espaços ociosos como dez notificações. |
| Volta após vários dias ou várias horas no Expresso | Colher uma vez, ver o que acabou e escolher um próximo assunto | Apresentar resultados agrupados por cidade em Relatos. Obras já planejadas seguem até terminar a fila financiada. A falta de novas ordens deixa a cidade em repouso, conserva os níveis e dispensa manutenção de fila. |

### O tamanho real do trabalho de construir

Conta de mesa com a base unificada hoje no repositório, antes dos ajustes V4. Em [catalog.ts](../lib/cozy/catalog.ts), para um setor atualmente em nível L, a próxima obra custa arredondar(150 × 1,42 elevado a L) materiais e dura 0,04 + 0,014 × L dia de jogo antes de bônus. O [motor de ordens](../lib/cozy/engine.ts) mantém a obra ativa por cidade, já permite financiar planos de setores diferentes na mesma fila e aceita lotes de até quatro passos. Outro prédio da cidade disputa esse horário. O comando-base de evolução verifica nível, materiais e ocupação da cidade; não exige subir Administração para liberar os demais setores.

| Cinco setores da mesma cidade, todos partindo de zero | Níveis concluídos / influência de Infra | Materiais totais | Tempo acumulado da obra local |
|---|---:|---:|---:|
| Todos ao nível 1 | 5 | 750 | 0,20 dia de jogo |
| Todos ao nível 3 | 15 | 3.325 | 0,81 dia |
| Todos ao nível 5 | 25 | 8.520 | 1,70 dia |
| Todos ao nível 10 | 50 | 57.735 | 5,15 dias |

Esses tempos supõem material disponível e fila continuamente ocupada, sem engenheiro nem novos efeitos da Administração. Não são previsão do tempo até obter os materiais. Dez cidades do zero ao máximo exigiriam **500 conclusões e 577.350 materiais** com essa tabela. Uma cidade anexada com níveis preservados precisa de menos obras próprias. O primeiro nível custa 150 e rende +1; o último custa 3.521 e rende +1. Só pelo ponto, o nível barato de outra cidade é mais atraente. Para justificar concentração, o efeito de um setor alto precisa ser útil por si. Na mesma prévia, mostrar, por exemplo, quantos materiais por dia serão acrescentados de fato.

**Decisão de design recomendada.** Manter uma obra ativa **por cidade**, permitir obras paralelas em cidades diferentes e preservar a independência dos cinco setores. A fila local dá significado a “primeiro o quartel ou a fazenda?”. Um bloqueio do reino inteiro transformaria isso em espera. Uma fila por prédio permitiria cinco obras simultâneas por cidade e mudaria a economia antes de sabermos se o problema é o tempo ou o número de visitas.

- Na prévia, **Evoluir** começa a obra agora. Se a equipe da cidade já estiver trabalhando, o mesmo botão passa a **Adicionar à fila** e inclui a obra no fim da fila local. Mostrar o custo e a previsão de conclusão para a posição real que ela ocupará.
- Para quem quer o mesmo setor vários níveis acima, aproveitar o planejamento existente. Mostrar “até nível X”, soma que será reservada, término e níveis que cabem. Só creditar +1 por conclusão. Se faltar material, informar quanto falta e permitir diminuir a seleção. O saldo reservado em uma cidade deixa de estar disponível nas outras.
- Exemplo de carga: nível 0 → 10 de um setor exige dez confirmações individuais; agrupando 4 + 4 + 2, são três confirmações de plano, além dos toques para escolher os lotes. A vantagem é reduzir retornos. Preservar o custo e a duração de cada nível, a prévia de devolução ao cancelar e a opção de planejar somente uma obra. Se o teste humano ainda exigir abrir dez cidades só para deixá-las “em dia”, revisar a frequência das sugestões antes de aumentar o número de filas.

**Teste de uma ausência de 24 horas.** Com um setor no zero, 1.094 materiais e nenhuma outra obra, autorizar apenas o nível 1 rende +1 de Infra até a volta. Autorizar os quatro primeiros níveis pela fila custa 150 + 213 + 302 + 429 = 1.094 e rende +4 quando todos acabam. Sem bônus, esses quatro levam 5 h 51 min no Normal e 1 h 28 min no Expresso, aproximadamente. Nos dois casos o jogador volta no dia seguinte com o mesmo ganho pelo mesmo investimento. No Expresso a fila ficou vazia mais cedo. A primeira intervenção a experimentar é facilitar escolher o lote que cabe no bolso e manter outra atividade acessível durante a obra. Uma segunda fila simultânea na mesma cidade não ajuda quem só tinha materiais para o primeiro nível.

### O que aparece nos cinco cards da cidade

O medalhão mostra o **nível concluído**. Ao lado, uma seta fina aponta para o nível de destino da obra exibida, por exemplo **3 → 4**. Manter o nome e o efeito vigente na linha. O martelo com horário indica obra ativa; a ampulheta com posição indica espera. A descrição acessível lê o estado por extenso. Exemplo de uma cidade às 15h, com horários ilustrativos:

| Setor | Estado visível no card | Ao tocar |
|---|---|---|
| Defesa | **2 → 3** · martelo · **16h40** | Ver a obra e o ganho ao chegar ao nível 3. Se também houver níveis desse setor agendados, mostrar **+1 na fila** (ou a quantidade real) e detalhá-los com suas posições. |
| Economia | **3 → 4** · ampulheta · **1ª na fila** | Ver que começa depois da Defesa, custo já reservado e término previsto. Planejar outro nível usa o preço do passo 4 → 5. |
| Sociedade | **1 → 2** · ampulheta · **2ª na fila** | Ver que Economia está na frente. A numeração começa em 1 para a primeira obra que aguarda. |
| Administração e Recrutamento | Cada card mostra seu próprio nível e benefício atual. | Mesmo sem obra no setor, o botão considera a ocupação da equipe da cidade. Neste exemplo oferece **Adicionar à fila**. |

**Recursos.** A prévia usa o saldo disponível, já descontadas as reservas de todas as cidades. Exemplo: obra de 150 materiais com 120 livres mostra **Faltam 30 materiais** junto ao botão inativo. Só habilitar quando couber no saldo, na fila e no limite de nível. Com fila cheia, indicar **Fila cheia** e permitir consultá-la. Com o nível 10 já encomendado, mostrar sua posição ou chegada. Ao confirmar, reservar uma vez. Na conclusão, atualizar nível, benefício e influência juntos. Exibir a influência de Infra separadamente de qualquer efeito que a melhoria também cause no Militar.

**Conferência de ponta a ponta.** Ao terminar Defesa, Economia conserva **3 → 4** e troca a ampulheta pelo martelo e horário. Sociedade sobe para **1ª na fila**. Quando Economia termina, o medalhão mostra **4**. Os cinco cards e a vista **Em curso** devem concordar inclusive após reabrir o app. A bolinha de novidade continua reservada a resultados inéditos.

**Para o balanceamento posterior.** Comparar duas decisões com o mesmo estoque: reservar materiais para a próxima Defesa ou gastá-los recrutando. Em cada prévia mostrar materiais que restarão, quando o ganho chega e qual número muda (defesa de fortificação, poder de tropa, Infra ou influência Militar). Usar os deltas da fórmula do reino inclusive quando uma barra continua no mesmo ponto por arredondamento. A primeira prova é pedir ao jogador que preveja esses efeitos antes de confirmar; preços, prazos e pesos ficam para a rodada de balanceamento.

### A influência acompanha esses dias?

O perfil [unificado V3 simulado](../lib/cozy/influence-reference-data.ts) fornece esta referência histórica P20–P80 de **12 trajetórias** com bots casuais e diários. Os dias abaixo correspondem à fração de tempo decorrido desde a abertura. O conjunto assume oportunidades equivalentes por ciclo no Expresso. O Cozy persistente muda Conselho, encontros defensivos e fim do reinado; os valores servem para localizar onde testar o novo percurso.

| Tempo decorrido Normal / Expresso | Influência total histórica P20–P80 |
|---|---:|
| 12 / 3 dias | 84–178 |
| 24 / 6 dias | 331–597 |
| 60 / 15 dias | 673–1.033 |
| 96 / 24 dias | 1.149–1.513 |
| 120 / 30 dias | 1.324–1.799 |

**Leitura.** A referência atravessa 1.500 perto do fim para parte dos perfis, com espaço para continuar no mundo. O começo da V4 concentra um salto no herói: no modelo de 30 pontos por contratado, a primeira compra dá +30 Governo. Nomear, dar nome e abrir o mapa não repetem esse crédito. Depois, uma primeira obra dá +1 Infra; uma pesquisa concluída dá +10 Governo. Para quem vê apenas o total, o primeiro prédio pode parecer inútil. Por isso, o resultado da obra precisa trazer para a frente a produção, as vagas ou a proteção que ela entregou.

**Quanto a expansão pesa.** Três cidades com os cinco setores no nível 4 somam 60 de Infra. Com três heróis e seis níveis totais de pesquisa, Governo soma 150. Faltam 1.290 para a ascensão entre as três áreas restantes e a progressão futura das duas primeiras. Já cinco cidades com setores no nível 6 somam 150 de Infra; cinco heróis e doze níveis de pesquisa somam 270 de Governo. Mantendo essas duas áreas nesse ponto, seriam necessários 1.080 entre Militar, Conselho e Conquistas, em média 360 por área. É possível pelo teto; o tempo e a acessibilidade dos marcos ainda precisam de prova. As dez cidades e as 500 obras são objetivos de especialização máxima.

**Dois gargalos a medir.** Na tabela unificada atual, 350 de ouro inicial menos 200 pelo primeiro herói deixam 150. O segundo custa 300 e a primeira pesquisa custa 200. Mostrar no Governo quanto falta (150 ou 50) e, entre as descobertas reais do mapa, uma fonte viável de ouro. Conferir o caso de um mundo ocupado e o caso de falha na primeira caravana. O outro risco é a dependência militar: o motor anterior credita vitórias de horda. A nova proposta inclui vitórias PvE voluntárias; o jogador que investe em expedições precisa conseguir essa parcela por marcos reais, com defesa automática secundária.

**Prova necessária antes de fechar o balanceamento.** O [teste do percurso até 1.500](#teste-do-percurso-até-1500) compara rotas solo, frequência de visitas, marcos, filas e as cinco parcelas de influência. Ampliar a amostra quando forem calibrados o ritmo casual e o desafio final. Para estimar taxa de Ascensão, medir o percurso completo com a travessia e partidas de jogadores reais.

## Uma audiência que muda o que a pessoa vê

Reaproveitar as escolhas que já existem. O catálogo atual contempla trocas, cuidado, reparo, produção temporária e uma caravana arriscada. O motor já contém aplicações de efeitos e emissão de relatos. A proposta de UX é ligar a escolha a um resultado reconhecível na tela onde ele importa.

**Exemplo de audiência do reino — O destino das provisões.** Na arte da praça, duas carroças descarregam. Uma frase basta: “A feira chegou. As oficinas precisam de material e as cidades pedem mantimentos.” Duas opções cabem na mesma tela:

| Escolha | Antes de assinar | Depois de assinar |
|---|---|---|
| Abastecer as praças | Custo em suprimentos, retorno em materiais e número de cidades cuja confiança realmente pode subir. Ao tocar, mostrar os valores por cidade. | Confirmada a ação, o estoque muda no cabeçalho. **Ver em [cidade]** abre Sociedade com a confiança real antes e depois. |
| Vender excedentes | Materiais entregues e ouro recebido. Mostrar também o saldo que restará quando ele for decisivo para outra ação. | O cabeçalho reflete a troca. Se ela tornou uma pesquisa acessível, **Ver pesquisa** abre a prévia dessa pesquisa. O jogador ainda decide se quer iniciá-la. |

**Exemplo local — Um turno nas oficinas.** Em uma cidade elegível, oferecer investir materiais em produção temporária ou aplicar os recursos em outra necessidade local real do catálogo. Ao selecionar o turno, mostrar por exemplo **200 → 210 materiais/dia**, **só nesta cidade**, e o horário em que o efeito termina. Esses números só aparecem se forem os valores calculados para aquela cidade. Depois da confirmação, a linha Economia exibe a nova produção e um pequeno ícone de oficina. Tocar mostra a origem e a validade. Ao expirar, a linha volta a mostrar a taxa em vigor. Quem volta três dias depois encontra no relato o intervalo que já passou.

**Exemplo ocasional — A caravana distante.** O catálogo já tem uma proposta com 70% de sucesso. Exibir a alternativa segura ao lado. Ao selecionar a caravana, mostrar o gasto garantido, o ganho se der certo e a consequência se falhar. Se o custo e o prêmio incluem ouro, discriminar ambos. O resultado real fica na carta e em Relatos, inclusive na falha. A história pode dar cor ao decreto sem inventar outra expedição militar, um marcador no mapa ou uma espera se a resolução da carta é imediata.

### Como a carta funciona no polegar

1. Rosto de quem fala, título curto e uma frase sobre este reino ou esta cidade. Em seguida, duas opções com verbos e o principal efeito de cada uma. Terceira opção apenas quando oferece uma aposta realmente diferente.
2. Tocar na opção seleciona e mostra a prévia ali mesmo. Custos visíveis antes de assinar. Ícones distintos para recursos e duração, número com unidade e nome acessível. Tocar num ícone explica o símbolo sem trocar a escolha. Detalhes e área de toque funcionam com texto ampliado.
3. Um botão dourado **Assinar** confirma a opção selecionada. Enquanto o pedido está em andamento, manter a carta estável. Se o estado mudou, mostrar a nova prévia e preservar a escolha quando ela continua válida.
4. A assinatura dá lugar ao resultado confirmado. Exemplo: **Oficinas em atividade · 2 cidades**. Abaixo, uma mudança relevante e um atalho ao local. O relatório guarda os detalhes. Ao reabrir o app, o mesmo decreto já resolvido não reaparece como pendência.

### Quando uma escolha merece aparecer

- Usar necessidade e oportunidade reais. Se a cidade está íntegra, retirar a oferta de reparo. Se a confiança já está no teto, calcular apenas o ganho possível. Se o efeito vigente for mais forte, preservar sua duração e mostrar quem de fato receberia o novo benefício.
- Se todos os caminhos custarem mais do que o reino tem, oferecer uma opção útil e gratuita quando prevista no catálogo, ou deixar a audiência aguardando sem ocupar o destaque da Coroa. Mostrar quanto falta na opção que a pessoa quis consultar.
- Um decreto do reino pode beneficiar várias cidades. Uma escolha local identifica a cidade pelo nome e altera somente seu estado. Nunca multiplicar por dez o crédito de um único decreto porque o reino tem dez cidades.
- **Confiança e influência têm unidades e funções próprias.** Um ganho de confiança vai para Sociedade. A barra do Conselho apresenta apenas a influência efetivamente reconhecida pela regra. Não prometer pontos por assinar, por gastar mais nem por reparar repetidamente o mesmo dano.
- Os dois conselheiros podem interpretar a mesma ocasião por lentes diferentes, como segurança de abastecimento ou oportunidade de comércio. Uma frase de autoria e a prévia bastam. A pessoa decide com base no estado de seu reino. Trocar o retrato não deve permitir sortear de novo um resultado pendente.

## Aparência para públicos diferentes

Manter grafite e metal envelhecido nos controles. Dar calor pela luz que entra na oficina, pelo campo cultivado e pelas pessoas da feira. Reservar o ouro mais luminoso para a ação que confirma algo. As cinco cores de área se repetem no atalho, no título e na influência, sempre acompanhadas pelo mesmo símbolo e nome. Na tela pequena, alinhar números e dar espaço ao desenho da cidade antes de acrescentar outra moldura.

Retratos com idades, tons de pele, roupas, corpos e posturas variados podem ocupar qualquer papel. Uma capitã pode propor uma expedição cautelosa; um mestre de obras pode defender a abertura das despensas. Na revisão do catálogo, conferir também os efeitos associados aos nomes: hoje Helena e Inês compartilham um ajuste de confiança, enquanto os demais recebem outro ajuste em materiais. Para o novo Cozy, vincular eventual bônus ao ofício ou à abordagem descrita no retrato. Usar “seu reino”, “sua corte” e o nickname nos convites. A escolha de aparência pode expressar quem joga sem predeterminar seu estilo.

Ornamentos finos e tipografia medieval nos títulos. Valores, horários e verbos em fonte de leitura rápida. Botões com área de toque confortável, estados indicados por forma e texto além da cor, foco visível e feedback silencioso compreensível. Em telas pequenas e com texto ampliado, permitir rolagem natural e manter a confirmação acima da navegação inferior.

## Primeiro recorte para experimentar

Para o primeiro teste no celular, percorrer a fundação desde a escolha do soberano, enviar uma exploração e abrir uma carta ligada à Economia. Preparar também uma retomada antes e outra depois de fundar, além da chegada de uma viagem. Observar sem ensinar o caminho.

| Situação | O que observar |
|---|---|
| Primeira visita | A pessoa identifica o terreno onde a capital vai nascer, entende quando o ouro será gasto e encontra sua cidade e seu herói ao voltar? |
| Duas opções de Conselho | Consegue dizer qual combina com seu plano, quanto pagará e onde verá a mudança? Se ambas parecem equivalentes, revisar as opções. |
| Efeito confirmado | Consegue encontrar a taxa de produção na cidade e reconhecer o decreto que a alterou? Prévia, saldo, taxa aplicada e relato conferem inclusive após reabrir? |
| Volta da exploração | Encontra a descoberta e distingue reconhecer, atacar e tomar posse sem consultar o tutorial? |
| Segunda visita sem novidade | Entende quando a ordem chega e consegue encerrar a sessão tranquila, sem um aviso falso de pendência? |
| Reino apto a ascender | Entende que pode ficar, o que levará para o perfil e qual botão encerraria aquele reinado? |

Isso é um roteiro de validação humana. Nenhuma taxa de sucesso foi medida nesta revisão.

## Direção de arte e encomenda dos PNGs

O primeiro lote conta uma história pequena. A pessoa visita a oficina da sua cidade, decide abastecer os artesãos, volta e reconhece a mesma oficina trabalhando. A segunda cena é uma feira, onde uma troca entre duas pessoas dá um rosto às decisões sobre estoques. Esses lugares reaparecem ao longo do reinado e continuam familiares quando mudam os números.

**Biblioteca por situação.** Cada carta aponta para uma família de ilustrações: feira para trocas, oficina para produção, praça ou despensa para acolhimento, portão com carroça para viagens comerciais, mesa de batedores para preparação de expedições. Cartas de uma mesma família compartilham o PNG quando a cena faz sentido para todas as opções. Uma ilustração de resultado só entra quando a mudança pode ser vista e corresponde ao efeito confirmado. A venda usa a própria feira e o novo saldo. O retrato identifica quem trouxe o assunto; a pintura mostra o assunto. A ilustração ocupa o topo da carta. As miniaturas da Coroa e do mapa continuam representando a cidade e seu desenvolvimento.

### O que já está no acervo

Os caminhos desta tabela partem de `public/`. A comparação em miniatura foi feita com as cenas de vila, praça, salão, viagem, terreno e portal. Os conjuntos de peças e seus usos foram identificados pelos arquivos e referências do projeto.

| Momento | Arte existente | Uso proposto |
|---|---|---|
| Primeira viagem e volta para casa | `world/royal-valley-v1.webp`, `cities/royal-capital-v1.png`, `icons/action-explore.png` | Compor o panorama com o terreno e a posição real da capital. A rota e a máscara da névoa pertencem ao mapa. Usar o desenho da exploração no comando. |
| Nova região descoberta | `images/territory-known-empty.jpg`, `images/card-opportunity.jpg` | O vale e o rio funcionam em uma miniatura de relato de terreno compatível. No mapa, revelar o terreno e os marcos efetivamente descobertos. Um relato de mina deve mostrar a mina ou seu símbolo existente. |
| A sede de uma cidade cresce | `cities/settlement-small-v1.webp`, `cities/settlement-medium-v1.webp`, `cities/settlement-large-v1.webp`, peças `city-construction-stage-1-v1.png` a `city-construction-stage-3-v1.png` em `cities/` | Aproveitar a aparência correspondente ao desenvolvimento e a arte de obra onde a regra atual já as usa. Conservar a posição da cidade ao trocar a peça. |
| Uma audiência ou um encontro na cidade | `images/conselho.jpg`, `images/sociedade.jpg`, `images/producao.jpg`, `images/celeiro.jpg` | O salão situa a audiência; a praça mostra de quem ela trata. Produção e celeiro dão o plano geral. Para uma obra ou uma escolha, aproximar o olhar das mãos, dos materiais e de quem os usa. |
| Pessoas, recursos e recompensas | Retratos em `herois/` e `collection/sovereigns-v2/`; `icons/resource-gold-v1.png`, `icons/status-time-v1.png`, `rewards/victory-seal.svg`, `rewards/champion-cup.svg` | Preservar a identidade de quem fala e os símbolos aprendidos. Selo e taça servem nos contextos que realmente os concedem. A arte de quatro medalhas depende da aprovação dos quatro patamares da proposta. |
| Portal disponível | `images/portal-closed.jpg` e `images/portal-open.png` | Abrir a prévia com a silhueta existente. A passagem acesa indica elegibilidade; a medalha entra no acervo após o encerramento confirmado. |

### Primeira encomenda, na ordem de produção

Nomes abaixo são **arquivos propostos**. Mestres horizontais em PNG opaco de 1536 × 1024. Para a prova no celular, preparar recortes de 720 × 360 e 640 × 320 com o mesmo ponto de interesse. A tela pode reservar mais ou menos altura conforme a fonte do aparelho. Manter o gesto principal na metade central da altura, longe dos cantos. Título, custo, símbolos clicáveis e horário são da interface.

| Ordem e arquivo | Briefing de geração ou edição | Onde aparece e como aprovar |
|---|---|---|
| 1 · `oficina-patio.png` | Referência de materiais e telhados em `images/producao.jpg`. Pintura medieval com a luz natural da praça. Câmera à altura dos olhos, plano médio de uma oficina de madeira aberta para a rua. Uma artesã mais velha examina o encaixe de uma roda de carroça; um aprendiz segura o aro. Bancada de carvalho, ferramentas de mão, aventais gastos, luz entrando pela esquerda. A roda ocupa o centro e tem silhueta clara. | Ilustração da carta local “Um pedido das oficinas”. Em largura de 320 px deve dar para identificar o trabalho só pela roda e pelas mãos. A cidade tem atividade mesmo antes da decisão. |
| 2 · `oficina-em-atividade.png` | Editar a **primeira arte aprovada**. Fixar câmera, personagens, porta, janela e bancada. Agora o aprendiz roda a peça montada e a artesã prepara a próxima; duas rodas prontas encostadas na mesma parede. Luz e roupas consistentes. | Resultado do incentivo à produção e detalhe de Economia enquanto a cidade tem o efeito aplicável. Alternar as duas artes sobrepostas na revisão: porta e bancada ficam imóveis, o trabalho avançou. Serve para as duas escolhas locais que realmente elevam a produção. |
| 3 · `feira-da-praca.png` | Referência de arquitetura em `images/sociedade.jpg`. Uma mercadora pesa um saco de grão enquanto um carpinteiro avalia tábuas para troca. Balança de dois pratos entre os dois, carroça e toldo de linho ao fundo. Luz clara de mercado; roupas em verde-musgo, índigo e ocre. Fazer a silhueta da balança legível na faixa central. | Carta de feira ou troca de excedentes. A cena apresenta as mercadorias antes da escolha. Depois, a consequência visual é o estoque atualizado. Usar o PNG em mais de uma carta quando a situação combina. |

Gerar a prova da oficina antes da feira. Para as cenas grandes, cada mestre separado conserva a composição. Se os quatro patamares de medalha forem aprovados mais tarde, aí vale uma folha quadrada: 2 × 2 em 1024 × 1024, uma medalha centralizada em cada célula de 512 px, fundo transparente e margem interna de 48 px. Diferenciar bronze, prata, ouro e lendária também pela silhueta ou relevo. Conferir os quatro recortes a 32 px sobre o grafite. A plaquinha ×2 ou ×5 é texto da galeria e acompanha a quantidade real.

### Próximos PNGs para enriquecer as telas

Complemento ao lote de oficinas e feira acima. Os nomes são propostas para geração posterior. Cenas grandes seguem o mesmo mestre de 1536 × 1024 com recorte móvel. Peças isoladas usam fundo transparente e margem de corte.

| Prioridade | PNG proposto | Uso e recorte |
|---:|---|---|
| 4 | `caravana-no-portao.png` | Governo e relato de volta. Carroça baixa, sacos e uma mercadora conferindo o carregamento no portão de madeira. Silhueta central, espaço para os valores na interface. Fazer primeiro uma cena que sirva para a ida e o retorno. |
| 5 | `carta-com-lacre.png` | Selo da carta em Conselho, cidade e Relatos. Papel dobrado com lacre, sem inscrição. Ícone de 512 × 512 legível a 24–40 px. A bolinha continua com a mesma forma e cor em todas as telas. |
| 6 | `lote-de-presentes.png` | Aliança e recibos. Dois recortes transparentes de 256 × 256, um com tábuas amarradas e outro com sacos de grão. Usar o recurso correto e manter o valor como texto da interface. |
| 7 | `expedicao-de-volta.png` | Relato de retorno PvE. Grupo pequeno conduz a carga por uma estrada de terra ao fim da tarde. Gesto de volta reconhecível em miniatura. Reaproveitar a cena nos retornos bem-sucedidos que transportam saque. |
| 8 | `acampamento-recompondo.png` | Painel de acampamento do mapa durante a recuperação. Mesma vista e escala do acampamento, com tendas abaixadas e fogueira apagada. A miniatura indica o estado real do alvo e o tempo vem da interface. |
| 9 | `medalhas-ascensao-sheet.png` | Gerada e integrada. Quatro medalhas no padrão 2 × 2 para a prévia, o resultado e o Legado. |
| 10 | `portal-travessia.png` | Gerado e integrado. Portal aberto ao amanhecer, com a medalha no centro e o nome do mundo na base. |
| 11 | `livro-do-legado.png` | Cabeçalho de reinado arquivado. Livro aberto, cantoneiras e brasão discreto, com espaço para o apelido e a medalha na interface. Vinculado ao arquivo definitivo. |
| 12 | `molduras-ascensao-sheet.png` | Gerada e integrada. Molduras transparentes em bronze envelhecido para medalha, recompensa e retrato. |
| 13 | `gemas-ascensao.png` | Pequena pilha de Gemas em fundo transparente, legível a 28–48 px. Quantidade e destino ficam no HTML. Os equipamentos continuam usando seus próprios recortes do inventário. |

### Como o reino ganha vida na mão de quem joga

| Gesto ou acontecimento confirmado | O que a pessoa vê | O que continua visível depois |
|---|---|---|
| Selecionar uma opção no Conselho | A borda da opção ganha luz, o botão Assinar fica disponível e a prévia identifica o alcance, por exemplo **2 cidades**. | Enquanto escolhe, a oficina e os estoques continuam no estado atual. Voltar é livre. |
| Assinar **Organizar o trabalho nas cidades** | O salão dá lugar a uma faixa de resultado com o número de cidades beneficiadas. Tocar no nome de uma delas abre Economia. | Só as cidades com incentivo efetivo exibem o estado de trabalho e sua taxa real. Uma cidade que já tinha efeito mais forte mantém a origem e a validade corretas. |
| Assinar **Abastecer os artesãos** na decisão local | A roda pronta ocupa o lugar da roda desmontada, no mesmo enquadramento. A taxa muda no mesmo momento da confirmação. | Origem e término ficam no detalhe de Economia daquela cidade. Expirado o incentivo, a cena-base volta. O relato guarda o que ocorreu e quando. |
| Vender mercadorias ou falhar numa caravana | O resultado mostra o que saiu e o que entrou; uma falha informa o gasto e a consequência que de fato ocorreu. | O saldo fica no cabeçalho. A feira pode continuar como ilustração do relato. Um decreto resolvido na hora dispensa um comboio animado pelo mapa. |
| Voltar de uma exploração | Ao tocar em **Ver descoberta**, a névoa abre sobre o caminho confirmado. Se descobriu uma reserva, aparece um único contorno para a área. | O mapa guarda a descoberta mesmo para quem pulou a animação. O próximo verbo depende da região selecionada. Nenhuma pintura de fundo antecipa a localização de uma mina oculta. |
| Voltar de um ataque a NPC | No combate resolvido, apresentar a resistência restante e indicar se outra investida seria necessária. O retrato do exército acompanha a ordem de retorno. | Saque ainda em trânsito aparece como **Na volta**. O saldo sobe quando a viagem entrega o recurso. O lugar guarda suas condições reais de anexação, incluindo a necessidade de herói livre. |
| Voltar após vários dias | A Coroa oferece o resultado mais interessante, por exemplo **Descobriram o vale**; o próximo toque mostra o lugar. | Outros resultados ficam em Relatos, agrupados por local quando fizer sentido. O reino oferece uma nova escolha sem obrigar a fechar uma sequência de janelas. |

**Um detalhe pessoal que vale mais que outra barra.** Na mesma carta “Um pedido das oficinas”, usar o nome real da cidade em que ela ocorreu. No relato de volta, abrir aquela cidade e o mesmo setor. Uma pessoa que governa quatro cidades deve poder reconhecer em qual delas fez o investimento. No Conselho, o retrato é de quem trouxe a audiência; na oficina, as pessoas desenhadas são moradores. Isso preserva a continuidade mesmo quando a corte muda.

### Direção de movimento, leitura e memória

- Um movimento curto por acontecimento. Experimentar uma transição de cerca de 200 ms entre as duas oficinas e uma revelação de até meio segundo no mapa. O próximo toque funciona imediatamente. Com movimento reduzido, apresentar diretamente o estado final. A confirmação de gasto e o resultado também precisam ser compreensíveis em silêncio.
- Escolher o ponto de maior contraste de cada tela. Na audiência é a pessoa e o objeto em discussão; após selecionar, é **Assinar**. Na cidade são o valor e a unidade. O brilho metálico dos comandos ganha espaço quando o fundo tem luz natural e a moldura é discreta.
- Cada cena sugere uma zona de toque somente se existir uma ação ali. Uma roda pintada pode ficar na ilustração; **Ver Economia** é o controle. Evitar que o jogador tente tocar em cada aldeão para procurar tarefas.
- PNG é o mestre de produção. Para o jogo, experimentar WebP nas cenas opacas e comparar textura, rostos e peso no recorte real. Como referência de memória, um mestre RGBA de 1536 × 1024 decodificado ocupa cerca de 6 MiB; uma variante de 720 × 360 ocupa cerca de 1 MiB. Considerar também texturas, transições e o próprio mapa na medição no Android de 2 GB. Carregar a arte do lugar aberto; ao faltar uma variante, manter título, números e ação com o cenário existente.
- A prova inclui sol de meio-dia no celular, brilho baixo e fonte ampliada. A leitura tem de sobreviver aos três. Deixar o título abaixo da arte quando um recorte ou uma fonte maior cobrir as mãos. Descrever a ação ilustrada para leitores de tela apenas quando ela acrescenta informação; o texto ao lado comunica custo, duração e efeito.

### Aprovação do lote antes de ampliar a coleção

1. Comparar em 320, 390 e 430 px quatro quadros da mesma cidade: carta disponível, opção selecionada, resultado confirmado e retorno após o fim do bônus. Verificar com o saldo baixo e também com outro efeito já ativo. Um estado sem mudança precisa ser inteligível.
2. Mostrar os quadros da oficina sem os títulos e pedir à pessoa que aponte o que aconteceu. Em seguida mostrar a tela completa e perguntar **“Onde você veria se valeu a pena?”**. Se ela reconhecer a cena mas precisar adivinhar onde fica a produção, corrigir o fluxo antes de pedir arte nova.
3. Fazer o mesmo passeio em um aparelho Android, voltar do mapa à cidade algumas vezes, enviar o app para o fundo e reabrir. Conferir imagem, tempo de resposta e memória. Uma recompensa ou um decreto já recebido continua registrado uma só vez.
4. Somente depois dessa prova, escolher o próximo assunto pelo que confundiu quem jogou. Se faltou entender defesa e retorno, experimentar uma cena de patrulha regressando pelo portão. Se faltou distinguir estoque de produção, corrigir unidades e apresentação antes de encomendar uma quarta pintura.

## Quem traz a decisão

Os dois conselheiros trazem as decisões do reino, e cada cidade tem um herói responsável que pode trazer decisões locais. Contratar o primeiro herói, designá-lo para a capital e nomear os conselheiros fazem parte da entrada no novo reinado. Sintonia e substituição estão na prévia do Cozy persistente.

### Conselho · duas cadeiras e uma relação que dá para entender

- Na preparação, as duas cadeiras têm candidatos visíveis. Depois de fundar, **Política** e **Vida do povo** aparecem lado a lado acima da audiência com os rostos escolhidos. Tocar no retrato abre abordagem, exemplo de proposta e **Trocar**.
- Minha sugestão para a barrinha é **Sintonia**. Ela responde “tenho governado de um jeito parecido com o desta pessoa?”. Exibir três segmentos na ficha da pessoa, junto de uma frase que explica a leitura. No topo da aba ficam os rostos e a barra de influência do Conselho. A confiança dos moradores tem outro significado e pode ser consultada em Sociedade.
- Para experimentar, considerar as três últimas audiências **daquela pessoa naquele reinado** em que ela declarou uma preferência. Antes de assinar, a opção traz uma marca discreta com o retrato e “Sugestão de [nome]”. Depois, a ficha pode mostrar **“Vocês concordaram em 2 das últimas 3 decisões”** e a última ocasião. Com só uma audiência, escrever “1 de 1” e deixar os segmentos sem histórico vazios e distinguíveis de uma divergência. Ao começar, mostrar **“Ainda vão decidir juntos”**. Cartas com duas opções igualmente compatíveis ficam fora dessa conta.
- Divergir é uma escolha legítima. A sintonia serve para conhecer o conselheiro e escolher se quer outra abordagem. Ela permanece estável durante a ausência. Não altera preços, probabilidade da caravana, influência nem disponibilidade de troca. O custo e o ganho apresentados continuam valendo quando a pessoa contraria a sugestão.
- Troca gratuita por cadeira, com a abordagem da pessoa que entra visível antes de nomear. A próxima audiência nova pode refletir a nova abordagem. A carta que já chegou conserva autor, opções e consequências, mesmo se aberta depois. O relato também guarda o rosto de quem a trouxe. Ao trazer alguém de volta, a ficha recupera o histórico daquele reinado.

### Cidade · um rosto responsável por aquele lugar

- Uma cidade ocupada tem um único herói responsável, e cada herói ocupa uma cidade por vez. Seu retrato pequeno aparece junto ao nome da cidade. Tocar abre a ficha com especialidade, efeito vigente e troca. Governo mostra a mesma designação. Os dois cargos de Conselho têm seleção própria.
- O herói já faz diferença pela especialidade existente. Para dar identidade à cidade, deixar que ele também traga, **quando o estado local permitir**, uma escolha coerente com o ofício. Um engenheiro pode propor restaurar a integridade com os materiais da cidade ou mobilizar um mutirão com suprimentos. Na carta aparecem os custos e o reparo possível. Na volta, o jogador vê a integridade real em Defesa. Com a cidade íntegra, o engenheiro pode falar de oficinas. Moradores continuam aparecendo na pintura e na história.
- Manter as escolhas gerais de feira, abastecimento e convivência ao alcance de qualquer cidade. Uma sugestão profissional pode trocar uma das alternativas ou escolher um assunto elegível. Usar os efeitos existentes e mostrar o alcance real de cada um. Por exemplo, o bônus passivo de viagem de um explorador tem alcance de reino, enquanto a decisão que ele assina como responsável continua local. Não aplicar o bônus passivo uma segunda vez na carta.
- **Capital no primeiro acesso.** Contratar antes de escolher o terreno. A contratação paga já conta para Governo. Ao fundar a capital, o herói escolhido assume imediatamente e sua especialidade entra em vigor.
- **Expansão.** O mapa, a Coroa e os relatos só oferecem a ação de fundar ou conquistar cidade quando existe ao menos um herói contratado, sem cidade e sem reserva para outra ordem. Com zero disponíveis, ocultar a ação e seus atalhos, inclusive na fundação da capital. O terreno continua selecionável e o relato ainda mostra a resistência da aldeia. Ao confirmar a expansão, o jogador indica o responsável. Havendo trajeto, ele fica reservado até a resolução e assume assim que a cidade passa ao reino. Se a operação falhar antes da posse, ele volta a ficar livre.
- **Troca posterior.** Nomear um herói livre libera o anterior no mesmo ato. Com todos ocupados, permitir permutar os responsáveis de duas cidades e pré-visualizar o que cada uma ganha ou perde. Sem alternativa elegível, a ficha explica quem já está designado. Um herói reservado para uma fundação em curso fica indisponível. Rever a implantação em mundos antigos que já tenham cidade sem herói.
- **Continuidade.** A carta pendente e o relato preservam a autoria original. O novo responsável apresenta os próximos assuntos. Trocar heróis não cria outra decisão nem paga influência de contratação novamente. Dez cidades podem ser diferenciadas pelos seus nomes e pessoas sem exigir dez audiências a cada visita.

**Prova no celular.** Abrir uma audiência de reino e uma carta local sobre provisões com a mesma arte de feira. A pessoa consegue dizer quem está falando e quem será afetado antes de tocar em Assinar? Depois, trocar um conselheiro com uma audiência em aberto e permutar os heróis de duas cidades. Verificar autores, próximos assuntos, bônus e vínculo no Governo após reabrir o jogo.
