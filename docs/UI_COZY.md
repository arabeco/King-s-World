# Direção da interface — King's World

## Diretriz de apresentação — 31/10/2026

Priorizar botões, PNGs, números e rótulos curtos. Explicações de regras ficam no tutorial de primeira visita e na ajuda reabrível; não repetir blocos de prosa em cada card. Todo bônus percentual precisa mostrar o que modifica, com ícone e nome explícito: por exemplo, escudo +10% Defesa ou suprimentos +10% Produção de suprimentos. Custos e prazos ficam em chips visuais junto à ação. Erros e bloqueios mantêm uma explicação contextual curta. Ícones decorativos não substituem o nome acessível do controle.

`CozyBonus` padroniza os percentuais nas torres, aliança, Militar e Tesouro. `CozyFirstVisitHelp` fornece passos curtos com Próximo, Pular, Entendi e reabertura manual. Revisão de 01/11: 13 apresentações das telas principais exercitadas, além da ajuda específica de torres existente. A preferência é local por jogador da temporada; o mapa não foi revisto nesta rodada. Detalhes em [QA_VISUAL_PRIMEIRO_USO.md](QA_VISUAL_PRIMEIRO_USO.md).


Revisão: 30/10/2026. Jogo de celular em retrato, usando as artes existentes do projeto.

## Estrutura aprovada

- **Coroa:** panorama das cidades possuídas sem hexágonos e cinco menus principais. As cidades desse panorama são elementos de visão geral. Ações ficam dentro dos menus.
- **Infraestrutura:** cidades em primeiro plano, com os cinco níveis visíveis. Produção coletiva recolhida abaixo da lista.
- **Militar:** exército global, poder, defesa e vagas. Cards com retratos existentes, quantidade possuída e recrutamento +1/+5/máximo com o custo total em materiais. Tropas bloqueadas levam à pesquisa militar.
- **Governo:** Heróis/Pesquisas. Retratos dos especialistas, contratação em ouro e designação por cidade. Pesquisas mostram medalhão de nível /5, efeito, custo e ordem em andamento.
- **Conselho:** cena ilustrada e decreto em primeiro plano; assinatura de uma alternativa e duas cadeiras de conselheiros abaixo. Consequências previstas ficam visíveis antes de assinar.
- **Conquistas:** Legado/Portal/Ranking. Legado abre por padrão: missões até 300, Maravilhas 0/2 até 120 e cooperação até 80. Só as missões têm resgate; Maravilhas e cooperação pontuam automaticamente.
- **Cidades:** cada card mostra cidade e níveis dos cinco setores. Ao entrar: aba Setores com arte, nome e medalhão de nível; aba Decisões com herói, nome e Maravilha. Tocar um setor abre sua função, custo, duração e evolução. Voltar retorna à lista.
- **Mundo:** mapa estratégico separado. A futura reforma dos assets e do realismo do mapa continua sendo outra etapa.
- **Aliança e Relatos:** acesso permanente na navegação inferior.

## Artes reaproveitadas

Foram inspecionados os 65 PNGs em `public/icons`, `public/buildings` e `public/cities`: 50 ícones (incluindo os níveis 00–10), nove construções e seis cidades. A folha de inspeção está em `reports/cozy/assets-contact.png`. Os originais foram preservados.

| Uso | PNG escolhido |
|---|---|
| Infraestrutura | `icons/influence-infrastructure.png` |
| Militar | `icons/influence-military.png` |
| Governo | `icons/influence-government.png` |
| Conselho / Relatos | `icons/nav-intel.png` |
| Conquistas | `icons/influence-legacy.png` |
| Coroa / Cidades / Mundo | `icons/nav-empire.png`, `nav-cities.png`, `nav-world.png` |
| Aliança | `icons/influence-society.png` |
| Materiais / Alimento / Influência | `icons/producao.png`, `recursos.png`, `influencia.png` |
| Administração / Economia / Sociedade / Recrutamento | `buildings/palacio.png`, `fazenda.png`, `habitacao.png`, `quartel.png` |
| Defesa | `icons/building-wall.png` |
| Níveis circulares | `icons/00.png` até `10.png`, com nome acessível do nível |
| Obra / confirmação | `icons/action-upgrade.png`, `status-success.png` |
| Maravilha | `buildings/maravilha.png` |

As construções ilustram setores; não introduzem uma mecânica de edifícios individuais. O ícone de diamante premium não representa ouro. Ícones funcionais pequenos (fechar, voltar, relógio) continuam simples para facilitar a leitura. `CozyArt` usa a otimização do Next para entregar os PNGs no tamanho necessário sem alterar os originais.

## Tom e interação

Verde para Infraestrutura, terracota para Militar, azul para Governo, violeta para Conselho e dourado para Conquistas. As cinco telas usam fundos profundos, texto marfim, bordas douradas discretas e títulos sans com mais peso. Texto e símbolos acompanham as cores. As artes e os medalhões identificam os setores; as explicações ficam no detalhe aberto ao tocar. Moldura escura e luz suave no panorama. Animações decorativas respeitam a preferência por movimento reduzido.

Os controles principais têm pelo menos 44 px. O documento não rola: listas e painéis usam sua própria área. Recursos ficam visíveis; dialogs usam foco, Escape e fechamento. No Android, Voltar fecha o dialog, retorna da cidade à lista, depois à Coroa e aos mundos.

Recrutamento informa quantidade e custo total de +1, +5 e máximo, além de vagas e requisitos. Tropas bloqueadas têm acesso à pesquisa militar. Os cards dos setores mostram arte, nome e nível circular. Função, custo, próximo nível, duração e motivo de bloqueio aparecem ao abrir o card. A obra em andamento fica no próprio setor, com horário do servidor.

Infraestrutura soma até **500 pontos no reino**: dez cidades com cinco setores no nível 10. Cada cidade contribui até **50 pontos**, desde que todos os cinco setores existam (nível maior que zero). O cabeçalho de Infraestrutura mostra o total /500 e o interior da cidade mostra sua contribuição /50. A escala de desenvolvimento 0–100 continua no motor para os requisitos de Maravilha e missões; não é o teto da Influência.

Maravilhas são construídas na aba Decisões de uma cidade completa. As primeiras duas somam 60 de Legado cada, automaticamente. O card de Conquistas mostra 0/2 a 2/2 e abre Cidades. A influência de Infraestrutura não inclui Maravilhas. Recrutar tropas continua exclusivamente na Coroa; o setor Recrutamento da cidade só evolui sua contribuição às vagas e ao desconto do exército.

A confirmação visual aparece somente depois da resposta bem-sucedida do servidor. Iniciar outra ação limpa a confirmação anterior; falha de rede ou 5xx conserva o pedido para repetição segura. O aviso pode ser fechado e desaparece após alguns segundos. Nenhuma animação cria saldo ou progresso local.

### Navegação e acompanhamento

- **Ordens:** cards com nome do setor/pesquisa, cidade ou coordenadas, progresso e tempo real restante. Cada ordem abre a cidade, a aba de pesquisas ou o território correto. Ao chegar a zero, o texto espera a confirmação do servidor, sem anunciar conclusão localmente. O estado vazio oferece acesso a cidades e explorações.
- **Tesouro:** saldo compartilhado entre as próprias cidades, função de cada recurso e atalhos para Governo, Infraestrutura e Mundo. Produção é descrita por dia de jogo e a duração desse dia vem de `computed.dayMs`; temporadas fechadas ou não iniciadas indicam produção pausada.
- **Cidades:** sem filtros de disponibilidade ou grandes quadros de produção. Os níveis ficam visíveis desde a lista. Setores e Decisões são áreas distintas; designar/liberar herói, renomear e construir Maravilha continuam vinculados à cidade escolhida. Decretos do Conselho continuam na Coroa. Duração das melhorias usa o cálculo do servidor, incluindo engenheiro e modo da temporada. Obras que não cabem no tempo restante ficam indisponíveis.
- **Relatos:** Todos/Não lidos, assunto, agrupamento por data e abertura individual para ler o texto. Abrir um relato não marca o histórico automaticamente; a ação explícita de marcar todos continua persistida no servidor e funciona também após o fim da temporada.
- **Orientação:** cabeçalhos dos painéis usam seus medalhões; ao entrar em Cidades, Aliança ou Relatos o foco acompanha o título. Fechar um painel retorna o foco ao controle que o abriu quando ele ainda existe.

## Evidência e limites

Checkpoint dos passos 1 e 2 (30/10/2026): Aliança, Relatos, Ordens e Tesouro usam superfícies escuras, texto marfim, títulos sans e controles dourados. Os menus iniciais também usam títulos sans. Filtros, leitura explícita, destinos das ordens, ações de aliança e atalhos de recursos continuam nos fluxos existentes.

Na Coroa, uma sugestão orienta reinos com uma cidade e sem exploração: evoluir um setor, reforçar o exército inicial de 25 tropas e explorar o primeiro território. Uma obra em andamento já libera a sugestão seguinte. O atalho leva à cidade, a Militar ou ao Mundo; não executa ações. A orientação desaparece após enviar uma exploração ou revelar território. Ela usa o estado recebido do servidor, sem criar recompensas ou progresso local.

A integração foi ampliada para 12 cenários e verifica os três destinos, atualização da sugestão a partir do estado salvo e retirada da orientação após explorar. Prévias adicionais: `mobile-first-steps.png` e `mobile-alliance.png`/`mobile-alliance-small.png`.

Compilação de produção e integração local verificadas. Testes cobrem 390×844 e 360×640, seleção entre três cidades, panorama com dez cidades, melhoria da colônia correta, imagens carregadas em todas as áreas, recrutamento real e falha após commit com repetição idempotente. As prévias usam dados de teste locais.

A rodada de navegação acrescentou atalhos do Tesouro, destinos das ordens, filtros de relatos, abertura sem marcação automática e gravação da leitura antes do início e após a finalização. O recibo usa uma RPC dedicada que só muda a marca de leitura e revisões, mantendo economia, histórico e recompensas. A suíte local passou com 13 cenários do motor, 10 de Postgres e, após a revisão da Coroa, 11 de integração.

Após as revisões do usuário, as cidades foram simplificadas: níveis circulares sempre visíveis, cards de setores e decisões separados, produção em segundo plano e paleta escura. A integração cobre as duas abas, detalhes do setor, retorno do foco, evolução e renomeação da colônia correta. Prévias atuais: `mobile-cities.png`, `mobile-city.png`, `mobile-city-decisions.png` e `mobile-city-sector.png`.

A revisão da Coroa de 30/10/2026 acrescentou capturas das cinco telas e suas abas em 390×844 e 360×640. Os painéis mantêm altura e posição das abas ao alternar Legado/Portal/Ranking. A integração confirma troca de conselheiro, resgate de +50 sem duplicação, contratação com débito exato, designação/liberação gratuita na cidade correta, pesquisa com uma única ordem e assinatura com consequências reais. As fixtures extras são locais e restauradas ao final. Prévias em `reports/cozy/`: `mobile-military.png`, `mobile-government-roster.png`, `mobile-government-research-ready.png`, `mobile-council-decree.png` e `mobile-achievements.png`, também com variantes `-small`.

Ainda não houve publicação desta UI, geração de AAB nem validação em aparelho físico. O acesso administrativo ao Supabase correto continua necessário para publicar a versão v2.

## Atalhos de contexto — 31/10/2026

Militar → Defesa → cidade abre o setor Defesa quando as estruturas estão íntegras. Com dano, abre a aba Decisões para recuperação, sem empilhar um modal desnecessário. A capital tem aviso próprio: permanece no reino após derrota; a advertência de perda de posse é reservada às colônias. A seleção normal na lista de cidades continua abrindo os cinco setores.

Militar → pesquisar defesa entra no Governo já posicionado em Muralhas do reino. O atalho de uma tropa bloqueada posiciona Doutrina militar. Ordens de obra abrem o setor da cidade correspondente e ordens de pesquisa posicionam a pesquisa correspondente. Os atalhos navegam; não executam nem pagam ações.

O foco permanece dentro do modal do setor quando ele é aberto diretamente. Cada entrada contextual reinicia sua própria seleção, evitando carregar uma aba antiga de outra visita. Confirmações de sucesso usam verde escuro e texto marfim, mantendo o fechamento com área de toque de 44 px. A lista de cidades usa “Recrut.” para o nível de recrutamento; a ação de recrutar continua no Militar.

Nenhuma fórmula, custo, força, duração ou recompensa foi alterada neste lote.

Verificação do lote: tipos e build de produção passaram; 16 cenários integrados passaram, incluindo navegação contextual por defesa, pesquisa e ordens, foco no destino e recuperação em 390/360 px. Capturas: `mobile-recovery-capital-360.png`, `mobile-recovery-colony-360.png` e variantes 390 em `reports/cozy/`. Evidência local, sem publicação ou teste físico.

## Aliança, Relatos e Ordens — segundo lote de 31/10/2026

Relatos tem busca por título e corpo, combinável com assunto e não lidos. A busca ignora maiúsculas e acentos, mostra ausência de resultados e permite limpar ou voltar a todos. Limpar devolve o foco ao campo. Consultar e buscar não marcam relatos como lidos; a ação explícita de leitura continua no servidor.

Aliança mostra o intervalo real entre apoios e desabilita o envio enquanto esse intervalo está ativo. O botão identifica o destinatário. Pedidos já existentes para a mesma horda continuam reconhecidos mesmo após mudança de grupo. A saída abre uma explicação dentro da tela antes do botão de confirmação; abrir a explicação não envia comandos. O aviso descreve acesso às áreas, pedidos não aceitos e sucessão do fundador. O campo de nome agora acompanha os 3–32 caracteres já exigidos pelo servidor, corrigindo o limite anterior de 40 na interface.

Ordens mantém a contagem regressiva e acrescenta data/hora de conclusão prevista no fuso do aparelho. Nenhuma duração foi alterada.

Validação integrada ampliada para 17 cenários: inclui criação da aliança pela UI, segundo jogador, pedido e envio de apoio, bloqueio por intervalo, saída e transferência do fundador. Busca, ausência de resultados, limpeza e preservação do estado de leitura também foram exercitadas. Capturas em `reports/cozy/mobile-reports.png`, `mobile-alliance-exit-360.png` e `mobile-orders.png`. Dados locais descartáveis; online e Android físico permanecem pendentes.

## Perfil, Conquistas e Conselho — terceiro lote de 31/10/2026

O perfil real abre em um diálogo de tela pequena, com cabeçalho de fechamento fixo, conteúdo rolável, respeito à área segura e campo de nome de 16 px para evitar zoom automático do teclado. Escape e o evento de cancelamento usado pelo retorno nativo fecham o painel; Tab percorre seus controles e o foco retorna ao botão Perfil. A execução em aparelho continua pendente.

Avisos e recuperação de conexão aparecem dentro do perfil. Uma escolha sem confirmação mantém os campos bloqueados até confirmar o mesmo recibo. Quando o servidor confirma o governante, o painel fecha inclusive se a resposta veio pelo botão de recuperação, preservando o perfil/nickname efetivamente gravados.

Missões incompletas de Conquistas têm atalhos para cidades, mapa, pesquisa, Militar e Conselho. Esses atalhos só navegam; não executam ordens nem resgatam recompensas. Cooperação também tem caminho para Aliança. Conselho sem decreto oferece acesso às crônicas, mantendo o histórico disponível após a assinatura ou fim da temporada.

Custos, bônus, pontos e regras permanecem iguais.

Verificação do terceiro lote: 18 cenários integrados passaram localmente. O perfil foi exercitado em 390/360 px com Escape, retorno do foco, limitação da navegação por Tab e recuperação de erro 503 pelo mesmo recibo; os seis atalhos de missões não enviaram POST. Capturas: `royal-profiles-360.png`, `royal-profiles-390.png` e `royal-connection-recovery-360.png` em `reports/cozy/`. A última revisão reforçou o contraste do aviso de recuperação.

## Governo e informações de pesquisa — quarto lote de 31/10/2026

O aviso de crise/dano no Governo tem acesso direto às decisões de uma cidade que precisa de cuidados. Em um reino estável, o aviso informa isso sem sugerir que existem reparos pendentes. Heróis da corte mostram seu bônus, o motivo da indisponibilidade em conquista e um atalho para a cidade em que estão designados.

Pesquisas mostram ouro e duração antes da confirmação. A prévia e a criação da ordem utilizam a mesma função `getCozyResearchDurationMs`; a fórmula anterior foi apenas extraída, preservando valores e arredondamento. A interface já explica quando não há tempo para concluir até o fim da temporada, condição que o servidor já recusava. Nenhum custo ou prazo foi rebalanceado.

O lobby deixou de promover uma travessia de Portal; os textos de histórico da conta usam Selo de Vitória. Identificadores e dados históricos continuam preservados.

Verificação do quarto lote: 26 cenários de motor, 10 de banco, 8 de sincronização e 18 integrados passaram; tipos e build passaram. O teste de pesquisa compara a duração exibida com a ordem gravada e confirma a fórmula histórica em clássico/expresso, com diferentes níveis e quantidades de Sábios. Integração também abre a cidade pelo herói e pelos avisos de crise/dano. Capturas em `mobile-government-roster-small.png` e `mobile-government-research-ready-small.png` (e variantes 390), dentro de `reports/cozy/`. Sem publicação ou teste em aparelho físico.

## Histórico da conta — quinto lote de 31/10/2026

O painel do lobby tem estilos próprios na paleta escura, sem depender do layout de uma tela de jogo inteira. No celular, nível e XP ocupam a primeira linha; selos e primeiros lugares ficam lado a lado. Temporadas e Hall da Fama são expansíveis, com contagens visíveis. Resultados ausentes não são apresentados como classificação ou pontuação zero.

Cada temporada da própria conta tem um botão “Rever reino”, que abre o mundo correspondente. A lista global do Hall da Fama não oferece acesso a mundos dos quais a conta pode não participar.

A consulta tem limite de 20 segundos, estado de carregamento e botão para tentar novamente após erro ou timeout. Requisições de uma tentativa anterior são abortadas/ignoradas ao sair ou tentar de novo. São consultas de leitura; não modificam XP, selos, ranking ou recompensas.

Verificação do quinto lote: 19 cenários integrados passaram; tipos e build passaram. O percurso do lobby simula erro 503, espera além de 20 segundos, tenta novamente e recupera dados reais da API local sem recarregar a página. Depois abre o reino finalizado pelo histórico. Capturas de erro e histórico em `account-error-360.png`, `account-history-360.png` e `account-history-390.png`, dentro de `reports/cozy/`. Sem overflow horizontal nos dois tamanhos; dados de teste descartáveis, sem alteração de recompensas ou saldo remoto.

## Aliança em três abas — 31/10/2026

Visão geral reúne próxima horda, pedidos e histórico real de defesas, incluindo perdas e danos. Projetos mostra metas, botões com ícones/custos, reservas por jogador, bônus com duração e reconhecimento pessoal. Membros concentra vagas /5, entrada livre/aprovação, pedidos, convites e saída com confirmação. As abas têm navegação por teclado e permanecem visíveis ao rolar. Um aviso compacto na Coroa leva à aliança sem retirar o acesso às ordens ou criar uma sexta área.

A integração móvel usa 360×640 e 390×844; custos, apoio, projeto concluído e saída são comandos reais contra Next e PostgreSQL descartável. Capturas em `reports/cozy/mobile-alliance-project-360.png`, `mobile-alliance-bonus-360.png` e `mobile-alliance-exit-360.png`. Bônus e preços ainda são provisórios.

## Clareza da aliança no celular — revisão visual

A primeira tela prioriza aliados aguardando apoio: nome, chegada da horda, defesa que o jogador pode oferecer e uma ação de ajuda. A oferta vem do servidor e usa o mesmo valor confirmado no envio. Apoios já aceitos ficam separados; últimas batalhas ficam recolhidas. A proteção do próprio reino compara defesa, apoio e força da horda, indicando o que falta na situação atual.

Bônus ativos aparecem também na Visão geral. Em Projetos, têm percentual, efeito, duração e indicação de aplicação no reino. Um tipo já ativo não repete o card de preparação. Nos recursos, o jogador vê meta, saldo próprio, quantidade faltante e reserva; controles saem quando a meta foi atendida. Falta de um recurso explica a limitação sem bloquear a contribuição de outro. Os nomes acessíveis dos botões mostram as quantidades efetivas, inclusive quando a meta restante é menor que o lote.

Brasão com a arte existente, superfícies verdes escuras, ouro nos benefícios, diferenciação dos pedidos e valores maiores organizam a hierarquia. Trocar de aba retorna ao início do conteúdo. A conclusão leva ao bônus ativo. Custos, percentuais, prazos e influência foram preservados.

O cabeçalho fica compacto em Projetos e Membros. A primeira contribuição cabe acima da navegação em 360×640 sem rolar; a recompensa fica em uma faixa curta junto ao título do projeto. Confirmações de ações da aliança entram no fluxo da tela, sem cobrir cabeçalho ou controles; erros e resultados incertos continuam visíveis para recuperação. O recurso `supplies` passou a aparecer como Suprimentos no HUD, tesouro, produção e custos, mantendo o mesmo saldo e as mesmas regras.

## Tesouro, Ordens e Relatos — continuação móvel

O Tesouro usa três seletores com os saldos sempre visíveis e detalha um recurso por vez. Materiais abre por padrão; o painel mostra produção atual por dia de jogo e hora real, além dos atalhos para produção e recrutamento. Ouro leva a heróis, pesquisas e exploração; Suprimentos leva à exploração/produção e identifica o bônus de abastecimento já incluído. Mundo ainda não iniciado ou finalizado mantém a produção pausada. Não houve alteração de saldo, renda ou custos.

Ordens tem filtros Todas/Cidades/Viagens/Pesquisa, contagens, próxima conclusão e nível esperado para obras/pesquisas. Os destinos continuam levando à cidade, pesquisa ou território corretos. Ordens antigas de Portal abrem o registro de Conquistas, sem sugerir uma nova condição de vitória. A ausência de resultados em um filtro oferece retorno a todas as ordens.

Relatos tem marcação explícita de leitura no cabeçalho, busca, assunto Aliança e atalhos contextuais dentro do texto expandido. Recursos, Conselho, defesa, pesquisas, cidades e conquistas abrem painéis sobre a lista, mantendo busca e expansão ao fechar. Descobertas e alianças abrem suas áreas da navegação. Nenhum atalho gasta recursos ou marca relatos como lidos. A categoria dos registros de vitória deixa de sugerir Portal obrigatório.

Confirmações antigas de outras ações não cobrem Tesouro e Ordens. Erros e operações sem confirmação continuam oferecendo recuperação nesses painéis. Ver capturas `mobile-treasury.png`, `mobile-orders.png` e `mobile-reports.png` em `reports/cozy/`. Validação local; publicação e teste nativo não foram executados neste lote.

## Preparação militar e financiamento do Governo

A aba Defesa abre com a próxima ameaça: data relativa, defesa disponível, apoio confirmado e força estimada. A comparação usa os valores do servidor; os bônus já incluídos ficam em detalhes separados. O cabeçalho se compacta nesta aba e os caminhos Preparar tropas/Encontrar aliados cabem no diálogo de 360×640. Fortificações e defesa de cada cidade continuam abaixo, sem criar uma muralha imperial separada.

Recrutamento mostra quantas unidades cabem no saldo e nas vagas atuais. Quando não há como recrutar, o jogador pode abrir Materiais no Tesouro ou a lista de cidades para Recrutamento. O contexto de preparação/início/arquivo permanece explícito.

Governo ganhou saldo de ouro e contexto da fila em Pesquisas; o estudo ativo vem primeiro. Falta de ouro oferece acesso ao Tesouro já em Ouro. Contratação, pesquisa, tropas e contribuições continuam ações explícitas: os atalhos só navegam. Capturas: `mobile-military-readiness-360.png` e `mobile-government-funding-360.png` em `reports/cozy/`.

## Conselho com contexto e Conquistas por próximo passo

Uma mesa sem decreto pode coexistir com problemas nas cidades: a cena agora diz que o povo precisa de atenção e oferece acesso à cidade mais fragilizada. A confiança é identificada como média; perdas são coloridas pelos deltas locais reais, inclusive quando o indicador global não varia. O reconhecimento tem uma explicação recolhida, com mérito e estabilidade vindos do servidor.

Missões da temporada vêm antes dos projetos de longo prazo; prontas para resgate vêm primeiro. Cada card mostra estado, progresso e ação explícita. O cabeçalho separa pontos atuais e tetos de Missões/Maravilhas/Cooperação. Nenhum resgate é automático; metas não resgatadas/incompletas em temporadas encerradas têm estado histórico. Cooperação detalha levantamentos, recursos recebidos, apoios usados e projetos concluídos. Capturas: `mobile-council-city-care-360.png` e `mobile-achievements-ready-first-360.png` em `reports/cozy/`.

## Assets medievais de obra

A arte principal é uma cidade inteira em desenvolvimento, com ruas, várias casas, praça, fortificação e muralhas. Madeira irregular, cordas e materiais brutos preservam a linguagem medieval. O primeiro canteiro pequeno permanece como asset auxiliar, sem representar sozinho uma cidade.

`city-construction-v1.png` aparece na lista e no mapa da própria cidade enquanto existe uma melhoria em andamento, além do aviso de obra na visão interna. O aviso abre o setor correspondente. A capital normal conserva sua arte própria, e colônias concluídas usam a metrópole; a antiga condição que desenhava toda cidade própria como capital foi corrigida.

Os PNGs originais RGBA e os assets anteriores foram preservados. `map-assets.json` tem recortes não destrutivos pelos limites visíveis do alpha, ignorando sombras residuais de opacidade quase nula; o SVG mantém margem. As prévias novas usam o otimizador existente em 128/256 px. Prompts, dimensões e hashes em `docs/assets/`. Sem novas regras, custos, prazos ou bloqueios de terreno.

## Mapa: destinos conhecidos e retomada

Localizar traz busca por nome/coordenadas, filtros de cidades e viagens, reservas agrupadas e lista progressiva. Acesso à coleta distingue área própria, compartilhada, disponível e sem acesso segundo o servidor. Câmera guarda centro e zoom por mundo/jogador; uma ordem aberta tem prioridade sobre a preferência anterior. Rotas tracejadas são indicativas do tempo da expedição. As cidades próprias mantêm sua etapa de construção também na prévia do território. Painéis, campos, filtros e estados vazios acompanham a paleta escura. Sem novas regras ou ajustes de balanceamento.


## Ajuda curta nas telas do reino

As cinco áreas da Coroa, o interior das cidades e a Aliança usam guias visuais de três passos. Cada passo tem uma imagem, título curto e uma frase. A primeira entrada abre a ajuda; Pular, Entendi, X ou Escape a encerram e guardam a preferência local por jogador. Ajuda permite reabrir. O guia das torres mantém seus quatro passos específicos.

Todas as cidades do mesmo jogador compartilham o guia de cidade: não há um tutorial repetido por colônia. Se a cidade abre diretamente em um setor, a apresentação automática espera o setor fechar. As preferências não enviam comandos nem alteram recursos. Com armazenamento indisponível, a ajuda continua utilizável, mas pode reaparecer ao remontar a tela.

O cancelamento do diálogo de ajuda interrompe a propagação para o painel que o contém: Escape/voltar fecha somente a ajuda e conserva a tela de jogo.

Na Aliança, o acesso à ajuda é um botão de ícone de 44 px dentro do cabeçalho, com nome acessível. Não ocupa uma linha adicional acima dos projetos nem empurra a primeira contribuição para baixo da navegação do celular.


## Decretos com o contexto real

O Conselho usa título, assunto e rótulos coerentes com crise social, necessidade de reparos ou preparação para a próxima horda. Os números continuam canônicos e visíveis; não há uma recompensa nova por causa do texto. O Governo prioriza cidades com crise mais persistente antes de reparos, e depois a menor integridade. No Conselho, o indicador de materiais utiliza o mesmo símbolo recortado do Tesouro e das demais telas.


## Hordas das torres: preparar, confirmar, receber o resultado

Conquistas sinaliza as ameaças já no comando da Coroa. Na tela, o aviso abre a seção e o pacto ameaçado e rola até sua defesa. O mesmo card aparece na visão geral da Aliança, sem exigir deslocamento no mapa.

O card mostra PNGs de defesa e horda, as forças confirmadas, o prazo, a diferença que falta e o botão **Confirmar apoio +N**. Custo zero de suprimentos e ausência de deslocamento ficam explícitos. Confirmação desabilita novo envio. Intervalo entre apoios e proteção já confirmada em outra torre aparecem como motivo de indisponibilidade. Consequências e lista de participantes ficam recolhidas, para não transformar a preparação em um texto longo.

Vitória mostra Torre protegida; derrota mostra Bônus interrompido. O resultado identifica a torre, o dia e as forças. Pactos derrotados oferecem a preparação de outra sintonia, sem apresentar o bônus antigo como ativo. Horda do reino e defesa de torre são encontros separados: só o segundo protege o benefício da sintonia. A ajuda de primeira visita das torres menciona a proteção do bônus.


## Diagnóstico nativo e primeiro login

O overlay de diagnóstico do OAuth exige NEXT_PUBLIC_NATIVE_AUTH_DEBUG=1, em vez de aparecer sobre a navegação por padrão. Pode ser reativado no ambiente de desenvolvimento para investigar o login. O perfil do primeiro login lida com requisições concorrentes sem apresentar erro de chave duplicada; a recuperação relê o perfil da identidade Auth exata com consulta nova.

O fluxo nativo de perfil, teclado, Voltar e retomada do processo foi exercitado no emulador Android, com toques do sistema operacional. Avaliação humana, aparelho físico e desempenho ainda são verificações próprias.
