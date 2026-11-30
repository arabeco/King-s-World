# King's World — implementação das regras novas


## Progressão zero — revisão de 31/10/2026

Esta revisão prevalece sobre descrições históricas abaixo. Novas temporadas com `influence_version=2` começam em 0 nas cinco áreas; capacidade inicial é preservada. Infraestrutura exclui a estrutura recebida da capital, Governo combina funções e pesquisa concluída, Militar mede capacidade adicional presente, Conselho combina mérito e confiança local, Conquistas guarda feitos permanentes e contribuição útil. Pesos provisórios em `lib/cozy/progression.ts`; regras completas em `REGRAS_DO_JOGO.md`, seções 4 e 13.

`worlds.influence_version` é imutável: migração 58 mantém temporadas existentes em 1 e usa 2 nas próximas. O estado novo contém `progression.version=2`, bases iniciais, episódios e registros de contribuição. O servidor rejeita save/temporada incompatíveis com 409. A liquidação de apoio compartilhado reconhece a contribuição na mesma fronteira temporal, independentemente da ordem dos jogadores. A migração passou localmente e foi aplicada no Supabase real em 31/10/2026, após renovar o login. QA transacional e REST passaram; hashes dos dados existentes foram preservados.

O Selo de Vitória é automático ao atingir 1.500 durante a temporada ativa e permanece depois de uma queda. Não exige Portal, viagem, torre ou dia 91. Descrições anteriores de Êxodo ou Portal abaixo são histórico, não o contrato vigente. Não houve calibração da economia, preços ou durações.

Data de referência: 30/10/2026, America/Sao_Paulo.

Fonte atual de produto: [REGRAS_DO_JOGO.md](REGRAS_DO_JOGO.md), consolidada em 31/10/2026. Este documento registra comportamento implementado, evidências e limites; não transforma propostas de design em mecânicas prontas. O texto original de `../regras novas.md` foi preservado, assim como os documentos anteriores em `docs/historico/`.

## Resultado e separação das temporadas

As novas campanhas usam `worlds.rules_version = 2` e um motor cooperativo independente. A criação do mundo e a entrada de seu criador são uma única transação. As campanhas existentes continuam com `rules_version = 1`, seus dados e suas regras históricas. Não houve conversão ou reset de partidas existentes.

O layout reconhece a versão e abre a nova Coroa. A API antiga de snapshots, o ataque antigo, os controles antigos do relógio e o preenchimento antigo por NPCs recusam mundos v2. O carregador de estado legado também não pode inicializar estruturas antigas em um mundo novo. As funções SQL antigas de tick e crescimento são preservadas e ignoram v2.

## O que está implementado

| Área | Comportamento da versão nova |
|---|---|
| Coroa | Tela de menus sem rolagem externa, panorama aéreo das cidades possuídas sem hexágonos, HUD de três recursos, Influência e cinco comandos com cores próprias: Infraestrutura, Militar, Governo, Conselho e Conquistas. |
| Cidades | Aba própria com todas as cidades; escolher uma abre sua visão interna e os cinco setores 0–10. Infraestrutura mostra o resumo conjunto e atalhos para a mesma visão interna. Capital e até nove colônias; melhoria com materiais e conclusão por horário; nome editável; Maravilha com desenvolvimento 100. |
| Exército | Global, quatro tipos de tropa, lotes +1/+5/máximo, custo em materiais, capacidade e desconto vindos de Recrutamento. |
| Hordas | Seis ondas anunciadas, defesa automática global, perdas e relatórios. Derrota danifica Economia e contentamento; não elimina a Capital. |
| Exploração | Pistas antes da revelação, custo somente em alimento, nenhuma tropa enviada, duração por distância, resultado resolvido pelo servidor. |
| Ataque e conquista | Ataque explícito a NPC ou cidade abandonada, inclusive antes de revelar quando a pista indica aldeia. Sem PvP. Uma investida por vez, herói comprado e livre para ocupar. |
| Recursos | Ouro no mundo; materiais e alimento produzidos pelas cidades. Ouro paga heróis e pesquisas; materiais pagam tropas e setores; sem manutenção do exército. |
| Áreas coletivas | Três levantamentos abrem um depósito finito de ouro ou materiais. Todos podem contribuir. A coleta reserva sua parcela atomicamente e credita na chegada. |
| Heróis | Dez vagas, cinco funções, reserva e designação, um por cidade. Herói reservado para conquista não pode ser designado em paralelo. |
| Pesquisa | Aba própria em Governo, custo em ouro, fila com horário de conclusão, Sábio acelera. |
| Conselho | Duas cadeiras, escolha gratuita de conselheiros, personalidades alteram alternativas, impacto aparece apenas depois de assinar. |
| Conquistas | Seis quests de era, Maravilhas e cooperação compõem Legado. Resgate de quest não pode se repetir. |
| Aliança | Criar, entrar e sair; pedidos de proteção; um aliado aceita antes da horda e acrescenta defesa sem deslocar tropas. |
| Êxodo | Portal nos dias de jogo 91–120, mínimo de 1500 também verificado na chegada, Selo de Vitória persistente. |
| Encerramento | Estado somente leitura, ranking, relatório, XP de conta e um troféu de primeiro lugar. Ledger único por mundo/conta evita recompensa repetida. |
| Lobby | Novos mundos cooperativos; campanhas históricas identificadas; XP, nível, selos, histórico e Hall da Fama reais. |

## Decisões para as lacunas do documento

- **Expresso:** 30 dias reais, com os mesmos 120 dias de jogo passando 4× mais rápido. O Êxodo ocupa os últimos 7,5 dias reais. Evita a contradição de uma temporada que termina antes de o Portal abrir. É a interpretação implementada para a regra provisória.
- **Setor Coroa da cidade:** chama-se Administração. Aumenta materiais e desenvolvimento. Conselho e pesquisa pertencem à Coroa do reino; não há tetos de Influência escondidos em Palácio/Senado.
- **Muralha:** Defesa de cada cidade soma proteção ao exército global. Não existe uma segunda equipe a deslocar.
- **Ataque simultâneo à horda:** uma única investida ofensiva pode estar pendente. O exército global continua defendendo. Tanto ataque quanto horda usam o estado real do exército no instante de resolução; perdas anteriores afetam eventos posteriores.
- **Conquista:** exige poder pelo menos 25% maior que a resistência, inclusive após as perdas, e herói livre já comprado. Não cobra uma segunda taxa. Outro jogador que ocupe o alvo antes da chegada encerra a investida em paz.
- **Mapa:** fronteira visível cresce com cidades e descobertas. Anexado fica amarelo; desenvolvimento 60 torna a cidade verde. O Portal sempre pode ser localizado.
- **Aliança:** entrada por escolha entre grupos do mesmo mundo, até 25 membros, apoio a um pedido com cooldown de um dia de jogo. Valores são o primeiro balanceamento.
- **Cidades e progresso:** só uma melhoria por cidade simultaneamente. Exploração, coleta, pesquisa e investida têm uma fila independente cada.
- **Cosméticos, itens de ajuda, decoração e cards opcionais de 30 minutos:** continuam na prancheta, conforme o documento do dono. Não foram vendidos ou apresentados como prontos. O metaprogresso implementado é XP, selos e troféus.

## Interface de celular — revisão de 30/10/2026

O destino do produto é o jogo Android, já existente em Capacitor. A Coroa é a tela dos menus gerais: panorama aéreo sem hexágonos com as cidades realmente possuídas, HUD compacto, ordens/horda e cinco comandos destacados por cor (Infraestrutura verde, Militar terracota, Governo azul, Conselho violeta, Conquistas dourado). As cidades do panorama são elementos de visão geral; o acesso às melhorias pertence à aba Cidades. A navegação inferior tem Coroa, Cidades, Mundo, Aliança e Relatos. Em computadores, o jogo mantém a composição vertical em uma área de até 520 px. Listas e detalhes rolam dentro da área de jogo; o documento não rola.

Infraestrutura prioriza as cidades e mostra influência /500; produção coletiva fica recolhida. Cidades mostra os cinco níveis de cada cidade e sua obra pendente. Selecionar uma cidade por qualquer um desses caminhos abre a mesma visão interna: contribuição /50, aba Setores com cinco cards de arte, nome e nível circular; tocar abre função, custo, duração e evolução. A aba Decisões contém herói, nome e Maravilha. O retorno “Todas as cidades” abre a lista. A tela inicial não recruta nem evolui cidades diretamente: as ações ficam nos menus correspondentes.

As cinco telas da Coroa têm superfície escura na própria cor, texto marfim e fontes sans. Militar concentra o recrutamento global, retratos, poder, defesa, vagas e custos totais. Governo separa heróis e pesquisas, usa retratos para contratação/designação e medalhões de nível nas pesquisas. Conselho prioriza cena e decreto com duas cadeiras abaixo. Conquistas abre em Legado: missões /300, Maravilhas 0/2 valendo até 120 automaticamente e cooperação /80, com Portal e Ranking em abas próprias. O progresso máximo de Legado permanece 500; o motor e os custos não mudaram.

Infraestrutura, Militar, Governo, Conselho e Conquistas abrem dialogs com rolagem interna, fechamento, foco e suporte a Escape. O botão Voltar do Android fecha o painel aberto; na visão interna da cidade retorna à lista, depois à Coroa e aos mundos. Safe areas são consideradas no HUD, navegação e painéis. O mapa ocupa a área disponível, aceita arraste e setas; tocar um território abre suas ações. Localizar concentra coordenadas e filtros, sem uma lista permanente abaixo do mapa. A confirmação de ações após falha de conexão permanece acessível dentro dos painéis.

Arte já presente no repositório foi reutilizada. O panorama é uma composição visual das cidades do jogador; o mapa estratégico continua separado. A futura reforma dos assets e do realismo do mapa foi deixada para a próxima etapa, conforme orientação do dono. O motor, custos e regras não foram alterados por esta revisão. A validação é local em navegador com viewports de celular; APK/AAB, gestos do sistema e teclado em aparelho Android físico ainda não foram validados nesta revisão. O shell continua apontando para a implantação remota configurada, que não foi publicada por este trabalho.

Os 65 PNGs de ícones, construções e cidades foram inspecionados. Medalhões existentes agora representam os menus e a navegação; os prédios ilustram os setores, com níveis, custos e motivos de bloqueio visíveis. Recrutamento mostra quantidade e custo total de cada lote e oferece atalho à pesquisa necessária. A confirmação de ações aparece apenas depois de resposta bem-sucedida do servidor, inclusive na recuperação de falha 5xx. Decisões visuais e correspondência das artes estão em `UI_COZY.md`.

## Fonte de verdade e relógio

O navegador envia uma intenção e um `requestId`. Ele não decide saldo, exército, descobertas, batalha, vitória ou XP. A API autentica a conta, verifica participação e aplica a ação pelo motor TypeScript. O Postgres confirma os estados de todos os participantes e o estado compartilhado na mesma transação, com revisão esperada e recibo da ação.

Eventos pendentes são resolvidos em ordem cronológica, inclusive entre jogadores. Produção entre eventos usa as taxas vigentes em cada intervalo. Conclusões de ordens precedem hordas no mesmo horário. No fim, a produção para no término da temporada. O horário mostrado no cliente usa o relógio recebido do servidor.

Reconexão repete o mesmo `requestId`. Falha de rede ou erro 5xx mantém o recibo no navegador: uma gravação pode ter sido confirmada antes de uma leitura posterior falhar. Respostas antigas não substituem revisões mais recentes.

Há dois caminhos para avançar o estado:

1. GET/POST da Coroa, com atualização a cada 30 segundos, na volta à aba e na chegada de ordens. A primeira leitura após ausência faz o catch-up.
2. `GET /api/cron/cozy`, protegido por `Authorization: Bearer <COZY_CRON_SECRET>` de pelo menos 32 caracteres. Um agendador pode chamá-lo a cada minuto para resolver e finalizar temporadas sem ninguém online.

O endpoint do agendador foi implementado e testado localmente. **O agendamento em produção não foi configurado.** Sem ele, o resultado efetivo mantém o horário correto, mas a gravação acontece na próxima leitura/ação.

## Arquivos principais

- `lib/cozy/types.ts`: contrato de estado, ações e respostas.
- `lib/cozy/catalog.ts`: setores, tropas, heróis, pesquisas, conselheiros e quests.
- `lib/cozy/engine.ts`: regras puras, custos, progressão, ordens e resolução.
- `lib/cozy/server.ts`: autenticação de participação, reconciliação do mundo, idempotência e persistência.
- `components/cozy/`: nova interface, estilos, recuperação de requisições e painel de conta.
- `app/api/worlds/[worldId]/cozy/route.ts`: ações/leituras do jogo.
- `app/api/me/cozy/route.ts`: conta, histórico e Hall da Fama.
- `app/api/cron/cozy/route.ts`: avanço sem jogadores online.
- `55_SQL_COZY_STRATEGY.sql`: tabelas isoladas, RLS, RPCs e compatibilidade com cron legado.

## Validação

| Resultado | Evidência | Alcance |
|---|---|---|
| PASS | `npm run typecheck` | Tipos do aplicativo. |
| PASS | `npm run build` | Compilação Next de produção. Não é deploy. |
| PASS | `npm run test:cozy` | 26 cenários do motor, 13 de Postgres local e 8 de sincronização do hook React no navegador. Inclui leitura atrasada, troca de mundo, timeout e repetição do recibo. |
| PASS | `npm run test:cozy:integration` | 19 cenários com API Next real, motor real e SQL real via transporte REST de teste local. Inclui dois jogadores, convites, relógio, concorrência, repetição, rotas legadas bloqueadas, cliques no navegador, cron autenticado e fechamento. Coroa também cobre contratação/designação/liberação, custos de pesquisa, troca de conselheiro, assinatura com consequências e quest sem duplicação. |
| PASS | `node simulations/simulate-cozy-season.mjs` | Cinco seeds nos dois modos: 10 temporadas simuladas, 2 decisões + 1 ação de mapa por dia de jogo. |
| PASS | Capturas desktop 1440 px e mobile 390×844 e 360×640 | Coroa sem rolagem externa, cinco menus coloridos, cinco abas, painéis contidos e controles principais ≥44 px. Fixture com três cidades: panorama sem hexágonos e nomes inteiros; Infraestrutura e Cidades abrem a mesma colônia; evolução persistida só na cidade escolhida. No mapa: localizar, tocar território, fechar por Escape com foco restaurado e arrastar sem abrir detalhes acidentalmente. |
| PASS | Migrações no Supabase do King’s World | 55–57 aplicadas em 31/10/2026; duas partidas e quatro participantes antigos preservados por comparação de fingerprints. |
| PASS | RPC/REST real | Ensaio transacional e repetição após migração; acesso de servidor permitido e de chave pública negado. Testes de escrita foram revertidos. |
| PENDING | Deploy web e agendador | Login da Vercel vencido; código web ainda não publicado. |
| PENDING | Execução Android nativa | Debug compila. Emulador próprio de QA foi preparado, mas a revisão automática bloqueou abrir o app; isso não é evidência de aprovação da WebView. |
| PENDING | Playtest humano e balanceamento final | Simulador não demonstra experiência, retenção ou dificuldade real. |

As dez simulações chegaram ao Selo (observado na visita do dia 92), terminaram entre **1832 e 1856** de Influência, com seis cidades, 359–360 ações e seis hordas vencidas. Clássico e expresso tiveram resultados equivalentes. O agente simulado escolhe prioridades de forma consistente; esses números são evidência de alcançabilidade, não promessa de resultado para jogadores.

O Postgres local usa PGlite; o adaptador REST está somente em `simulations/lib/cozy-fixture.mjs`, não no aplicativo. Nenhum saldo fictício substitui o Supabase no produto.

Capturas e resultados reproduzíveis ficam em `reports/cozy/` (diretório de artefatos ignorado no Git). Scripts dos testes permanecem versionáveis.

## Supabase e publicação pendente

A URL do `.env.local` e o vínculo do projeto apontam para `wdmrdovkkrgzalnpqdxe`. O acesso anterior estava bloqueado por privilégios. Após novo login do usuário, as migrações 55–57 foram aplicadas nesse projeto em 31/10/2026. Não houve reset nem conversão de partidas antigas. Ver `docs/BACKEND_REMOTE_QA.md` para ensaio, alterações e limites da evidência.

A sequência restante de publicação é:

1. Manter as migrações 55–57 já aplicadas. São reaplicáveis e não são um reset.
2. RLS, grants, funções e criação/entrada de v2 passaram no banco real, com escritas de teste revertidas; falta o percurso pelo aplicativo publicado.
3. Publicar a web com a chave de servidor desse mesmo projeto. Não permitir `KW_SMOKE` habilitar autenticação de desenvolvimento em produção; essa exceção foi removida do código.
4. Configurar `COZY_CRON_SECRET` no servidor e no agendador, sem expor a variável ao cliente; chamar o endpoint autenticado a cada minuto e monitorar falhas.
5. Repetir o fluxo real com duas contas: entrar, iniciar, explorar, recarregar e conferir persistência. Preservar campanhas v1.

Não aplicar novamente as migrações históricas 01–54 por tentativa; algumas contêm intervenções específicas em mundos antigos. A ausência de acesso administrativo não foi contornada com credenciais de outro app.

## Aliança — cinco membros, ingresso e projetos (31/10/2026)

`lib/cozy/alliances.ts` centraliza o limite, as políticas de entrada, convites, pedidos, metas, reservas e benefícios. `CozyAlliance.tsx` substitui o painel monolítico por três abas móveis. Somente o líder altera admissão, responde a pedidos e escolhe projeto; convites podem ser enviados por qualquer membro a um jogador disponível do mesmo mundo. O aceite valida capacidade novamente. Grupos antigos maiores são preservados, com novas entradas bloqueadas.

Projetos e relatos de batalha ficam em campos opcionais de `CozyShared`; recibos pessoais e intervalos de benefício ficam no estado do jogador. São compatíveis com snapshots existentes e não exigem nova migração SQL. A persistência usa o CAS e os recibos existentes. Após ação de aliança, o servidor liquida o resultado para todos os jogadores no mesmo commit, incluindo reconhecimento de contribuintes e devoluções de reservas.

A produção offline divide o intervalo nas fronteiras de começo/fim de benefício. A defesa da horda e sua prévia usam o mesmo bônus; a capacidade de influência militar não recebe pontos artificiais por esse benefício temporário. O hook sincroniza no vencimento mesmo sem ordens. A saída encerra o benefício; feitos permanecem. Metas incompletas são reembolsadas uma vez se a aliança for dissolvida.

Pesos iniciais em `ALLIANCE_PROJECTS` e `PROGRESSION.project`; balanceamento permanece adiado. Não foram habilitados PvP, torres ou uma condição de vitória coletiva.
