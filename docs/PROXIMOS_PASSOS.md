# Checkpoints atuais — 01/11/2026

Objetivo vigente: **1.500 de influência**, selo automático na temporada ativa. Balanceamento em avaliação; AAB adiado. Checkpoint mais recente: `QA_ANDROID_MVP.md`; primeiro uso em `QA_PRIMEIRO_USO_MOBILE.md`; balanceamento em `MVP_FECHAMENTO_BALANCEAMENTO.md`; evidências da migração em `EXPRESSO_ALIANCAS_TORRES_QA.md`. Migração 63 aplicada no King's World, com criação antiga preservada e novo RPC econômico. Código novo de aplicação ainda não publicado.

**Prioridade atual:** MVP Cozy local fechado para playtest, com custo de obras e reconhecimento de Conselho refinados no Expresso de 30 dias. Cinco áreas começam em zero; parâmetros ficam fixados por mundo e temporadas antigas mantêm seus contratos. Migrações 55–61 e 63 já foram aplicadas em etapas anteriores; não houve nova escrita remota neste lote. Os testes locais de motor, build e 34 cenários integrados passaram; recuperação de conexão e filas foram verificadas também na WebView Android de 4 GB. Próxima evidência é experiência humana e Android físico; publicação/Vercel e AAB continuam nos checkpoints próprios. O balanceamento é candidato testado, não uma medição da população real.

## Ordem de trabalho vigente

Fechar lógica e interfaces fora do mapa primeiro. **Renderer, geração definitiva, distribuição e acabamento do mapa ficam para o último bloco de implementação**, antes das etapas finais de balanceamento/publicação/AAB. Não antecipar esse trabalho enquanto o usuário reserva a revisão mais exigente para essa parte.

## Estimativa histórica de conclusão antes das etapas finais

**Estimativa anterior: cerca de 80% da base Cozy local**, registrada antes dos últimos blocos de hordas, execução nativa e contas reais. Não foi recalculada nesta rodada; a tabela abaixo descreve o estado atualizado. Não é uma medição automática, uma previsão de prazo nem um indicador de prontidão para publicação. Balanceamento final, validação/deploy online no Supabase e AAB não entram nesta porcentagem. O modo competitivo completo tem uma trilha própria e não é considerado entregue nesta base.

A estimativa pondera interface/entrada (25% do escopo, aproximadamente 90% implementada localmente), motor Cozy/progressão/alianças (30%, aproximadamente 90%), mapa definitivo/santuários (25%, aproximadamente 65%), artes (10%, aproximadamente 85%) e QA móvel local/nativo (10%, aproximadamente 50%). O resultado ponderado fica próximo de 79%, arredondado aqui para cerca de 80%; os pesos são julgamento de engenharia e produto, não contagem de testes.

O trabalho restante mais relevante é geração definitiva do mundo, validação em aparelho físico e avaliação humana da partida. A execução nativa em emulador e o percurso com duas contas reais no Supabase passaram na rodada mais recente. Compilar e passar testes locais não elimina essas pendências.

| Etapa | Estado local | Próxima evidência necessária |
| --- | --- | --- |
| 1. Unificar menus | Base e caminhos principais revisados e testados localmente | Avaliação humana no aparelho |
| 2. Primeiros minutos | Percurso novo com toque passou em 11 blocos, com custos, filas, cancelamento e cinco áreas em 360/390 px | Validação humana em aparelho físico |
| 3. Protótipo do mapa | Iteração funcional de 20 impérios e áreas grandes | Feedback visual contínuo |
| 4. Assets e recortes | Catálogo integrado, incluindo três etapas de construção, cidade pronta e recortes alpha | Expandir catálogo junto ao renderer definitivo |
| 5. Mapa completo | Câmera persistida por jogador, busca de destinos, reservas agrupadas, rotas indicativas, fronteiras/anexação/aliança integradas; campanhas /20 | Mapa definitivo por último; validação nativa/online das mecânicas integradas |
| 6. Android | APK de debug e WebView passaram no emulador de 4 GB: toque/teclado/Voltar, filas, recuperação de conexão e estado após encerrar processo | Aparelho físico, desempenho em pouca memória (houve encerramento no emulador de 2 GB em desenvolvimento) e uso humano |
| 7. Auditoria backend | Migrações 55–61 e 63 aplicadas e verificadas; criação econômica separada da antiga, dados/ACL preservados; ensaio real com rollback e REST passaram. A candidata 62 foi substituída, sem aplicação remota | Proteção de senhas vazadas exige Pro e está adiada; publicação da aplicação permanece separada |
| 8. Ambiente online | Supabase atualizado e REST verificado; publicação adiada pelo usuário | Publicação da web/agendador no checkpoint online |
| 9. Multiplayer/persistência | Duas contas Auth reais passaram com app local em modo produção e Supabase real: isolamento, CAS, aliança, contribuições, apoio e expedição de torre persistidos após novo login | App publicado, dois aparelhos e acompanhamento de temporada/chegadas reais |
| 10. Balanceamento | Candidato de MVP Cozy local: perfis por mundo, Expresso de 30 dias, fila /12, Conselho com três fontes e qualidade urbana refinada; 506 trajetórias finais em 12 sementes, incluindo grupos mistos e controles com só um jogador mudando de foco | QA humano/Android e performance em mundos grandes; playtest humano; modelo final: Infraestrutura +5 principal/+24 controlado/−37 misto; Conselho +42 principal, ainda mais consistente para os bots |
| 11. AAB final | Adiado pelo usuário | Não executar agora |

## Assets

`lib/cozy/map-assets.json` registra caminho, dimensão e limites alpha dos PNGs escolhidos. `CozyMapArt.tsx` usa esses limites no viewBox para recorte visual, preservando arquivos originais. Catálogo de inspeção: `reports/cozy/map-assets-catalog.png`.

O catálogo inclui capital, metrópole, aldeia, posto, mina, materiais, NPC, ruína e marco histórico. O mapa real agora utiliza esses PNGs nas células reveladas. O renderer do protótipo permanece separado e ainda não representa os dados reais da partida.

## Vitória

Motor: registro automático ao alcançar 1.500 na abertura de uma liquidação válida, em conclusões de ações ou em comandos que aumentam influência. Selo persistente após queda de pontos. Temporadas finalizadas preservam histórico. Campos e ordens antigas de Portal permanecem compatíveis; nenhuma nova viagem é criada. Tela Conquistas → Vitória mostra progresso e registro, sem botão de travessia.

Verificar com `npm run test:cozy`, `npm run test:cozy:integration` e `npm run build`. Esses resultados são locais, não evidência de implantação, compra, Android físico ou qualidade percebida por jogadores reais.

## Integração da apresentação do mapa

`CozyMapScene.tsx` substitui a janela fixa de 9×9 por câmera contínua: arraste e zoom por botões +/−, escalas Mundo/Região/Detalhe, limites de navegação e retorno à capital. Usa os tiles reais da API e mantém os painéis existentes de exploração, coleta e cidades. Setas e Enter continuam disponíveis no teclado.

`map-presentation.ts` separa geometria e agrupamento da apresentação. Fronteiras contornam apenas células com proprietário confirmado; não cria territórios ao redor de cidades. A vizinhança desconhecida permanece sob névoa e não recebe pontos de recurso inventados.

A integração inicial agrupava os pontos apenas visualmente. O checkpoint atual usa a identidade de área persistida no servidor: reserva única por distrito/recurso, anexação e aliança vigente. Há fallback visual para pontos antigos ainda não descobertos. Ver os detalhes de compatibilidade abaixo.

O mundo mantém o domínio de coordenadas das partidas existentes. Esta integração não reduz o raio de saves, muda nascimentos ou altera valores de economia e influência.

Preferência atual: zoom por +/−, sem pinça nem roda. Escalas Mundo/Região/Detalhe permanecem como atalhos de enquadramento.

Na visão regional, os recursos usam um marcador principal por agrupamento e pontos discretos para os demais acessos. A visão de detalhe mantém os acessos individuais. Contagens de pontos conhecidos descrevem a cartografia, sem somar ou multiplicar reservas. Toques são resolvidos pela proximidade da célula, evitando que ícones sobrepostos selecionem um vizinho.

Verificação adicional: `node simulations/test-cozy-map.mjs` cobre névoa, esgotamento, posse, fronteira compartilhada e conversão de coordenadas. O fluxo integrado cobre as escalas, os botões de zoom, seleção, arraste sem seleção acidental e retorno de foco.

## Checkpoint de áreas persistidas e santuários

`areas.ts`: identidade de distrito + recurso, migração conservativa dos saldos anteriores, reserva única, levantamento compartilhado, anexação e acesso por aliança vigente. Territórios ficam em registro próprio, independente do saldo; esgotar não remove terras. Mapas/painéis usam a reserva canônica do servidor. Compatibilidade: distritos de ouro e materiais podem compartilhar o mesmo espaço geográfico, com reservas distintas; a distribuição de oito áreas do estudo ainda não substitui toda a geração histórica.

`landmarks.ts`: seis externos + central, com 37 células reservadas cada. Nova construção é bloqueada no servidor; bases e ordens antigas são preservadas. O mapa real e o estudo usam elementos PNG separados. Imagens originais não foram sobrescritas. Reconhecimento e pactos de sintonia, com recursos e benefícios temporários, estão implementados. Guardiões de ativação estão implementados; defesa de hordas dos pactos novos está implementada; manutenção e especialidades adicionais continuam propostas; valores atuais não passaram pela rodada final de balanceamento.

## Cards e defesa militar

Militar tem aba Defesa com fortificações, pesquisa, níveis das cidades e comparação com a próxima horda, além do atalho para cuidar da cidade. Explorar mostra PNG de suprimentos, quantidade e tempo no botão. Conselho apresenta os efeitos reais e limitados pela satisfação máxima antes de assinar; servidor e prévia usam a mesma opção canônica, ignorando recompensas enviadas pelo cliente.

`combat.ts` concentra a comparação de ataque/defesa e a margem de ocupação já existentes, usada no PvE e na prévia enviada pela API. Não altera forças, custos ou perdas e não habilita PvP. Ainda não há aposta de influência, sorteios em decisões ou novo nível de defesa dos NPCs. Esses itens continuam na seção 21/22 das regras.

## Cidades: primeiro ciclo de decisões locais

Indicadores e produção real por cidade; duas alternativas por card local, uma escolha por cidade/dia; efeitos de eficiência temporários com expiração offline precisa; satisfação local e interação com resultados de hordas. Valores provisórios documentados nas regras, sem rodada de balanceamento. Crises e separação foram implementadas no lote seguinte. Desemprego, muralha imperial própria e conflitos prolongados continuam pendentes. Interface usa Conselho/Conquistas, preservando as chaves antigas dos saves.

## Crises e integridade — lote atual

Crises persistidas por cidade, avisos, escolhas de recuperação, ruptura social, perda por dano de hordas, heróis liberados, obras interrompidas e cidades independentes/reconquistáveis. Produção e defesa consideram integridade, preservando níveis. Governo/cidades mostram os avisos; migração evita punição social retroativa. Custos/limiares provisórios descritos nas regras. A capital original continua protegida no Cozy, mesmo com outras cidades; modo competitivo e apostas são contratos pendentes. Android físico e online ainda precisam de evidência própria.

### Evidências do lote de crises

- 23 cenários de motor: ruptura, recuperação, dano, reconquista, troca de capital e equivalência de liquidação diária/offline.
- 10 cenários locais PostgreSQL/PGlite: autoridade, CAS, finalização e persistência.
- 14 cenários integrados: inclui crise offline gravando perda da cidade, herói e posse juntos, releitura idempotente e telas em 390/360 px.
- Build web passou. `android/gradlew.bat assembleDebug` passou (APK de debug, sem AAB).
- Nenhum aparelho conectado no ADB durante a verificação. Há um AVD configurado, que não foi iniciado nem modificado.
- O wrapper Android ainda aponta ao endereço online configurado. A compilação nativa não comprova que este lote local foi publicado ou testado na WebView. Publicação e teste físico continuam pendentes.

## Realeza e capital do Cozy

Capital permanente, sem eliminação do jogador. Derrota extrema quando só há capital e sua integridade está zerada pode encerrar o reinado; o sucessor preserva o reino e o histórico. Na interface integrada, perfis/nickname são escolhidos após abrir os portões, respeitando a gravação permitida pelo servidor; bônus deixam de valer durante o interregno e não podem ser trocados livremente no mesmo reinado. Três arquétipos Cozy com bônus reais; nomes do seletor histórico também foram convertidos em perfis, com IDs preservados. Nova arte própria da capital integrada às telas e ao estudo. Valores de bônus/derrota são provisórios, sem rodada de balanceamento.

Verificação do lote de realeza: 25 cenários de motor, 10 de PostgreSQL/PGlite e 14 integrados passaram localmente; a seleção com nickname/arquétipo foi exercitada no navegador e persistiu pela API. Proteção da capital e morte/sucessão têm testes de repetição. Os layouts com até dez cidades passaram em 390 e 360 px. Publicação online continua pendente.

## Sincronização e entrada — 31/10/2026

Leituras antigas não substituem revisões novas. Trocar de mundo invalida respostas do mundo anterior. Atualizações simultâneas compartilham uma leitura, e requisições têm limite de 20 segundos. Uma ordem sem confirmação preserva seu recibo e é repetida com o mesmo identificador, sem emitir outra compra/recrutamento. Expiração de efeitos locais e fim da temporada também agendam atualização.

O login de desenvolvimento preserva o endereço de entrada, evitando trocar `127.0.0.1` por `localhost` e sair da WebView. APIs sem sessão respondem JSON 401 com mensagem de login; páginas continuam redirecionando normalmente. A normalização padrão de URLs do Next permanece em produção.

Militar → Defesa mostra integridade por cidade, acesso às pesquisas de fortificação e navegação de abas por teclado. Nenhum custo, força, limiar ou fórmula foi rebalanceado.

Registro do checkpoint Android anterior: 26 cenários de motor, 13 de banco, 8 de sincronização e 19 integrados naquele lote. Resultados atuais em `QA_COZY.md`. O teste nativo continua PENDING: a revisão automática bloqueou abrir o app no emulador. O emulador de QA foi encerrado sem alterar o AVD pessoal. A configuração temporária de servidor local não deve acompanhar builds comuns.

### Fechamento de caminhos da UI

Atalhos da Defesa levam ao setor correto ou às decisões de recuperação quando a cidade está danificada. Pesquisas abrem o card correspondente; ordens abrem o setor ou a pesquisa em andamento. Avisos distinguem a capital permanente das colônias que podem ser perdidas. Confirmações de ação acompanham a paleta escura. Conferência adicional de recuperação em 390 e 360 px, sem executar decisões nem alterar o balanceamento.

## Progressão da Coroa — começo em zero implementado

Motor e interface usam cinco áreas começando em zero nas novas temporadas, com versão própria e pesos provisórios. Pesquisa contribui em Governo; confiança local sustenta mérito de Conselho; Sociedade resiste a perdas de confiança; feitos de Conquistas permanecem registrados. Temporadas existentes conservam a fórmula anterior. Ver `REGRAS_DO_JOGO.md`, seção 13.

Migração 58 aplicada no Supabase após renovar o login. QA transacional e REST passaram, com dados existentes preservados. A parte SQL desta revisão está pronta para a futura publicação da API. Balanceamento e AAB continuam adiados. Publicação Vercel foi deixada de lado por orientação do usuário.

## Alianças — dinâmica implementada

A aba Aliança agora reúne Visão geral, Projetos e Membros; Coroa avisa sobre convites, ajuda, entrada e conclusão sem ganhar uma sexta área. Limite de cinco membros, entrada livre/aprovação, convites com aceite, reservas para projetos, bônus coletivos e reconhecimento pessoal persistente. Defesas de hordas geram histórico compartilhado de resultados, apoio e danos. Custos e bônus são valores funcionais provisórios, não uma etapa de balanceamento.

Persistência usa os snapshots autoritativos e CAS existentes, sem nova migração SQL. Integração local inclui duas contas em navegadores separados e percurso completo de convite/aprovação, além de contribuição e conclusão pela interface móvel. Validação nativa e aplicação publicada continuam nos checkpoints próprios.

## Continuação das telas de apoio

Tesouro reorganizado por recurso; Ordens com filtros e níveis esperados; Relatos com atalhos contextuais e busca preservada ao fechar painéis. Novos caminhos apenas navegam, mantendo ações de gasto e leitura explícitas. Passaram 23 cenários integrados locais com os percursos móveis. O balanceamento continua adiado.

## Militar e Governo — próximo lote de clareza

Militar prioriza a próxima horda em Defesa, com contagem de tempo, força atual, apoio e diferença para a ameaça. Preparar tropas e encontrar/ver aliados são navegação, sem gastos automáticos. Recrutamento informa a quantidade possível no momento e oferece caminhos para materiais ou vagas quando bloqueado.

Governo mostra o saldo de ouro na pesquisa, prioriza o estudo ativo e explica a fila única. Falta de ouro na contratação/pesquisa abre o Tesouro em Ouro; falta de material militar abre Materiais. Os atalhos foram testados em 360×640, sem enviar ações de gasto. Os 24 cenários integrados locais passaram. Regras, custos, bônus, prazos e influência permanecem iguais.

## Conselho e Conquistas — revisão local concluída

Conselho reconhece cidades em tensão/crise mesmo quando não há decreto pendente; o atalho leva à decisão local da cidade mais fragilizada. Prévia de confiança usa os efeitos locais do servidor, inclusive para sinalizar perdas. O detalhamento do reconhecimento separa mérito e sustentação pela estabilidade, sem nova barra ou regra de pontuação.

Conquistas prioriza missões prontas, depois as não resgatadas e, por último, as já registradas. O resumo mostra pontos ganhos sobre o teto de cada fonte. Maravilhas e cooperação permanecem no painel, abaixo das missões. Os contadores de contribuição usam os registros reais. Em arquivo, metas incompletas não sugerem uma nova recompensa disponível.

Os 25 cenários integrados locais passaram. A validação humana no aparelho, geração definitiva do mapa e comprovação online continuam pendentes; não houve balanceamento ou AAB.

## Evolução visual das cidades

As três etapas de construção e a cidade pronta acompanham os níveis concluídos dos setores no panorama, lista, interior e mapa próprio. Capital inicial começa com estacas e ganha a arte real ao amadurecer. Cortes visuais e validação em `docs/assets/city-evolution-v1.md`; sem recalibrar economia ou influência.

## Símbolos de interface

Ouro, ampulheta medieval e brasão de aliança criados e integrados. Materiais e suprimentos padronizados com artes existentes; custos e tempos preservam nomes e números. Catálogo, prompts e prévia em `docs/assets/ui-symbols-v1.md`. Sem alteração de balanceamento.

## Retomada e revisão do backend — checkpoint atual

Ações sem confirmação passam a sobreviver à reabertura quando o armazenamento persistente está disponível. Recibos são separados por mundo/jogador e só apresentados após a identidade do servidor; reabrir não envia ação automaticamente. Consulta do pedido mantém o mesmo identificador. Teste de sincronização ampliado para 12 cenários com fechamento real de aba, isolamento entre jogadores e falhas de armazenamento.

A verificação REST somente de leitura foi repetida no Supabase correto em 31/10/2026: RPC/leitura de servidor permitidas, leitura pública dos snapshots e RPC pública de conta negadas. Nenhum mundo, saldo ou esquema foi alterado. Isso não encerra os avisos legados do item 7 nem substitui publicação e partida real do item 9. Android nativo, geração definitiva do mapa e santuários continuam pendentes; 10 e 11 seguem adiados.

## Mapa: destinos, câmera e expedições — bloco atual

Localizar agora filtra cidades, recursos, descobertas e viagens. Busca aceita nomes sem acento e coordenadas; nomes e pistas na névoa não entram no índice. Pontos conhecidos de uma reserva canônica aparecem como uma entrada, com contagem de acessos e saldo único. Listas montam 24 itens de cada vez, com botão para continuar, em vez de milhares de controles simultâneos.

Posição e zoom são preferências persistidas por mundo/jogador, com validação de limites e fallback quando o armazenamento não está disponível. Abrir um destino de ordem tem prioridade sobre a câmera guardada. Sair para a Coroa e voltar preserva o enquadramento.

Ordens com coordenadas mostram trajetos indicativos a partir da cidade atual mais próxima e um marcador do tempo decorrido. Não são simulação de deslocamento de tropas: a origem histórica não é gravada nas ordens antigas. A posse do território, o vínculo de aliança e a permissão de coleta vêm do snapshot real. A prévia de cidade própria usa a etapa visual correta.

Painéis do mapa seguem a paleta escura, incluindo cabeçalho, campos e contraste dos destinos. Busca e navegação não enviam comandos de gasto. Nenhuma mudança em reservas, distância, velocidade, custos, força, influência, geração do mapa ou regras dos santuários.

## Localizar: busca primeiro

Busca de destino é a primeira ação do painel; entrada manual por coordenadas fica recolhida num controle secundário. Mensagem de coordenada inválida é limpa ao editar o campo. Legendas do mapa são limitadas visualmente, preservando nomes completos nos painéis e controles, para reduzir a ocupação por nomes longos. As verificações móveis exercitam abrir/recolher as coordenadas e continuam cobrindo a busca e os destinos reais.

## Conquistas, torres e Maravilhas

Primeiro ciclo de reconhecimento das sete torres: expedição com custo e tempo do motor, registro único na chegada, sem influência ou contribuição pontuável. Conquistas e mapa abrem a mesma ação. Painel também orienta a cidade mais próxima de construir uma Maravilha e avisa sobre o teto de duas reconhecidas. Naquele primeiro ciclo, sintonia e guardiões ficaram propostos; foram implementados nos ciclos seguintes descritos abaixo. Não houve balanceamento ou nova condição de vitória.

## Sintonia das torres — segundo ciclo

Pactos solo ou de aliança, contribuição limitada à meta, cancelamento confirmado com devolução única, dissolução e encerramento de reservas, benefícios de defesa/abastecimento e expiração offline exata. A soma de bônus iguais é bloqueada; sintonias não pontuam em Conquistas nem Militar. Tela usa custos e saldos reais, com participação e prazo. Naquele segundo ciclo, os guardiões ficaram como próximo bloco; sua implementação está registrada no terceiro ciclo abaixo. Ameaças posteriores à ativação continuam pendentes.

Preflight Android desta rodada: ADB disponível no SDK, sem aparelhos ou emuladores conectados. Nenhum app/emulador foi aberto. Execução nativa continua pendente; publicação, AAB e balanceamento continuam separados.

Validação do segundo ciclo: suíte local completa, nove cenários de pactos, treze de sincronização, 27 cenários integrados, navegação/mapa e build passaram. O percurso móvel inclui cancelamento confirmado, devolução e ativação real em 360 px. Estimativa de escopo local atualizada para cerca de 80%; ainda não é conclusão do projeto nem prova de Android/produção.

## Guardiões sem alteração do mapa

Pactos novos têm reservas → expedição militar → confronto na chegada → ativação. O poder fica registrado ao iniciar; envio usa suprimentos/viagem existentes; perdas são parciais como no PvE. Derrota não consome reservas do pacto nem danifica cidades; permite nova tentativa ou cancelamento. Pactos antigos seguem válidos sem exigência nova. A vitória não concede influência ou saque.

O servidor resolve a ativação antes das hordas no mesmo instante, sem depender da ordem das contas. Ordens e relatos identificam os guardiões, e a interface expõe poder, custo, prazo e possibilidade de perdas. Geração, posicionamento e renderer permanecem para o último bloco.

## Cards visuais e ajuda de primeira visita

Torres agora usam escolhas com PNGs, custos/tempo em chips, comparação visual de forças e ações curtas. Percentuais usam nome explícito do efeito junto ao símbolo. O indicador foi compartilhado com aliança, Militar e Tesouro. Regras repetidas saíram dos cards; a ajuda de Torres aparece na primeira abertura em quatro passos curtos, pode ser pulada e reaberta. O padrão foi ampliado no bloco seguinte às cinco áreas da Coroa, às cidades e à Aliança; ainda não equivale a um tutorial guiado de toda a partida.


## Primeira visita nas telas principais

As cinco áreas da Coroa, cidades e Aliança têm ajuda visual em três passos, com Pular, Entendi, fechamento por X/Escape e acesso manual por Ajuda. A preferência local acompanha o jogador; cidades compartilham a mesma explicação. A ajuda não envia comandos. O fechamento interrompe a propagação para conservar o painel por baixo.

O mapa permanece reservado para o bloco final. A estimativa global não foi elevada por esta entrega: geração definitiva, ameaças posteriores às torres e execução nativa ainda exigem trabalho/evidência próprios. Esta rodada não altera balanceamento, publicação, condição de vitória ou proteção da capital.

Validação final deste bloco: suíte Cozy, 28 cenários integrados e build de produção com verificação de tipos passaram localmente. Nenhum deploy ou teste nativo foi executado.


## Bloco fora do mapa: contexto, banco legado e Android

Conselho contextualiza decretos por crise, reparo ou proximidade da horda, preservando efeitos/frequência/identidade. Governo leva à cidade socialmente mais urgente antes de priorizar reparos; não escolhe simplesmente a primeira cidade da lista. Cinco cenários específicos passaram no motor.

Migração 59 preparada e validada em sete cenários locais para os 12 avisos de funções antigas. Aplicação no Supabase está pendente: a tentativa de leitura atual pelo CLI retornou 403 por privilégios, antes de consultar metadados. Os avisos remotos não foram marcados como resolvidos.

`:app:assembleDebug` passou nesta rodada. O roteiro de WebView contempla ajuda inicial e Voltar conservando o painel pai; sua sintaxe foi verificada, mas o roteiro não foi executado. ADB segue sem dispositivo conectado. Não houve abertura de emulador/app, AAB ou publicação. Renderer, geração e posicionamento do mapa não foram alterados; ameaças posteriores às torres continuam pendentes.

Fechamento local da rodada: suíte Cozy e cenários específicos passaram, integração passou nos 29 cenários, build web com tipos passou e Android debug compilou. Execução Android e aplicação remota da migração 59 permanecem pendentes.


## Hordas nas torres — quarto ciclo local

Novos pactos incluem ameaças do calendário de hordas existente, somente dentro da duração do bônus. Apoios são voluntários, gratuitos e sem deslocar tropas; reutilizam oferta e intervalo da ajuda existente, limitados a uma torre por reino/onda. Vitória conserva a sintonia; derrota termina o bônus daquele pacto. Recursos consumidos não voltam, não há influência e a horda do reino continua independente.

Coroa sinaliza a ameaça, Conquistas abre a defesa do pacto, Aliança permite ajudar diretamente e relatos levam de volta às torres. Compatibilidade dos pactos antigos preservada; término de produção por bônus e resultados são liquidados no horário exato, inclusive offline. As ameaças posteriores das torres deixam de ser pendência deste ciclo local; manutenção/renovação paga e especialidades extras continuam propostas.

Nenhuma chamada ao Supabase, SQL remoto, AAB ou alteração do mapa. Não foi realizado balanceamento: ondas, forças, custos, duração e oferta de apoio existentes foram reutilizados.

Fechamento do quarto ciclo: suíte Cozy passou; integração passou nos 32 cenários; build de produção com tipos passou. Validação local, sem acesso ao Supabase ou alteração do mapa e sem calibração de valores.


## Checkpoint de Android nativo e duas contas reais

O usuário autorizou retomar os itens 1/2/3 de QA. A execução nativa passou no emulador isolado KingsWorld_Cozy_QA, com 4 GB, Android 17/WebView 145: toque via input Android, teclado real, perfil persistido, Voltar fechando somente a ajuda/painel, decisão local e force-stop/reabertura preservando dados e sessão de fixture. O primeiro ambiente de 2 GB sofreu encerramentos por pouca memória, e uma janela de ANR do SystemUI bloqueou comandos; a execução final verificou a janela ativa e passou depois de recuperar o ambiente. Isso não comprova desempenho em aparelho físico. Configuração debug temporária restaurada, emulador e servidor de fixture encerrados.

Duas contas temporárias foram criadas pelo Auth administrativo sem envio de e-mail e entraram pela tela de login real. Com servidor web local em modo produção, passaram convite/permissões, início só pelo dono, recrutamento com recibo duplicado, isolamento de cidades/exércitos, contribuições concorrentes, apoio confirmado e expedição paga à torre. Novos logins recuperaram os registros no Supabase real. Não se esperou a chegada da expedição ou uma horda de temporada: resolução temporal continua coberta pelos testes locais. Contas/mundo de QA removidos e hashes de sete tabelas anteriores preservados.

O teste real revelou uma corrida na criação do perfil durante o primeiro login. A recuperação agora relê a identidade Auth exata, sem reutilizar a resposta vazia memoizada pelo Next/React. Cinco cenários locais e o novo percurso real passaram. O overlay nativo de diagnóstico deixou de cobrir a navegação por padrão; exige NEXT_PUBLIC_NATIVE_AUTH_DEBUG=1.

O CLI permitiu uma leitura de metadados no projeto correto, mas as chamadas seguintes e o ensaio de migração 59 com rollback retornaram 403 ao inicializar o papel de login. Nenhuma migração nova foi executada. Quatro variantes de corpos reais foram revisadas e adicionadas à lista de hashes aceitos; tanto os corpos locais quanto as variantes reais passaram nos sete cenários de SQL. Aplicação e atualização do advisor continuam pendentes. Sem publicação, AAB, mudança do mapa ou balanceamento.

Diagnóstico administrativo: a sessão atual do CLI lista apenas GOL1.0, sem King’s World. O vínculo permaneceu no projeto correto e não houve alteração no GOL. A migração 59 depende de acesso ao King’s World nessa sessão; o teste do app com Supabase real passou usando a configuração própria do King’s World.


## Migração 59 aplicada após correção da sessão do CLI

A sessão administrativa agora lista King’s World Game10 (`wdmrdovkkrgzalnpqdxe`) e o vínculo está correto. O ensaio da migração 59 passou em transação revertida; a aplicação definitiva passou em seguida. Doze funções foram verificadas com search_path fixo e os mesmos corpos, assinaturas, donos, atributos de segurança e ACL. Comparação preservou hashes de mundos, participantes, estados Cozy e recompensas: seguem dois mundos legados e quatro participantes, sem mundo de QA persistido.

O teste transacional remoto de RPCs, convites, duas identidades, início, CAS, recibos e permissões passou após a migração e reverteu suas escritas. O teste REST real também passou. O advisor caiu dos 15 avisos anteriores para três: extensões citext/pg_net no schema public e proteção de senhas vazadas. Esses três não foram alterados nesta rodada. O bloqueio de acesso do CLI ficou resolvido; não há migração 59 pendente.

Evidência consolidada em reports/cozy/remote-hardening-verification.json. Nenhuma publicação, AAB, alteração de balanceamento ou do mapa.

## Extensões corrigidas; proteção de senhas bloqueada pelo plano — 31/10/2026

Estado atual: **dois avisos corrigidos e um pendente por exigência do plano**. As migrações 60/61 foram ensaiadas em transação revertida e aplicadas somente no projeto King’s World Game10 (`wdmrdovkkrgzalnpqdxe`). `citext` e `pg_net` agora estão em `extensions`, mantendo versões 1.6 e 0.20.0. A 60 conserva a identidade do tipo citext; a 61 exige fila HTTP vazia sob lock, preserva histórico e sequência de IDs e aborta se donos ou ACL mudarem. Não usa CASCADE nem altera catálogos do sistema. Reaplicação da 61 passou.

PASS remoto: hashes e metadados de mundos, participantes, estados, recompensas e segurança iguais ao baseline; comparação/uniqueness de nomes e e-mails sem distinguir caixa; buscas equivalentes pelo PostgREST real; RPCs, convites, duas identidades, CAS, recibos e permissões em transação revertida. Worker pg_net verificado ativo. Histórico HTTP preservado na aplicação; a retenção normal do pg_net continua funcionando.

Advisor atualizado: apenas `auth_leaked_password_protection`. A tentativa pontual pela Management API oficial (`password_hibp_enabled: true`) recebeu **HTTP 402**, informando que o recurso exige Pro ou superior. A releitura confirmou `false` e nenhum campo de Auth alterado. Nenhuma assinatura/compra ou troca de plano foi feita. O CLI config não expõe esse campo; não publicar os configs privados de diagnóstico em reports/cozy/.

Evidência consolidada: `reports/cozy/extensions-verification.json`; ensaios e aplicação em `citext-rehearsal.json`, `pgnet-final-rehearsal.json`, `citext-applied.json`, `pgnet-applied.json`; verificação em `extensions-health.json`, `extensions-rpc-rollback.json`, `leaked-password-protection.json` e `remote-advisors-current.json`. Sem alteração de mapa, balanceamento, publicação ou AAB. Referências: [extensões pg_net](https://supabase.com/docs/guides/database/extensions/pg_net) e [proteção de senhas e requisito Pro](https://supabase.com/docs/guides/auth/password-security).

## Memória e estabilidade em 2 GB — 01/11/2026

PASS local: build otimizado no AVD de 2 GB, navegação nos painéis, três encerramentos/reaberturas preservando sessão e retorno ao login dentro do app. A investigação encontrou troca de host na fixture otimizada que abria Chrome, deixava o jogo em segundo plano e terminava em encerramento pelo Android sob pressão de memória. Corrigidas a configuração local do adaptador Next, a proteção de origem no middleware e a expiração dos cookies de teste; nenhuma autenticação de desenvolvimento foi habilitada em produção.

As entradas cozy Império/Comando agora evitam clientes antigos e dados sem uso. Scripts da entrada medida: 1.045.240 → 845.634 bytes descomprimidos (−19,1%). Isso não é uma redução comprovada de 19% da RAM: processo principal, renderizadores e GPU têm custos diferentes. Dez voltas nas cinco áreas passaram no navegador móvel. Evidências e reprodução em [QA_MEMORIA_ANDROID.md](QA_MEMORIA_ANDROID.md).

Próximo checkpoint de desempenho: aparelho físico de entrada, reino avançado e sessão longa/retorno do segundo plano. Não alterar mapa ou balanceamento para perseguir o resultado deste microteste. Sem publicação, AAB ou escrita no Supabase remoto nesta rodada.

## Apresentação visual e primeira visita — 01/11/2026

Treze apresentações das telas principais verificadas, botão **i** reabrível junto ao título e menos prosa fixa nos menus. Cidade mostra produção com PNGs e números; acesso/cadastro/recuperação ganharam cabeçalhos compactos. Custos, tempos, efeitos, riscos e decisões permanecem explícitos. PASS em 360/390 px, percurso de 11 blocos com recursos normais, build com tipos e 34 cenários integrados. Evidências e limites em [QA_VISUAL_PRIMEIRO_USO.md](QA_VISUAL_PRIMEIRO_USO.md). Sem novo teste Android físico, mapa, balanceamento ou publicação.


## Checkpoint — alinhamento do mapa real mobile

Câmera sem salto ao terminar arrasto; seleção hexagonal corrigida; câmera persistente; nomes de cidades alinhados ao zoom; fronteiras sem preenchimento indevido; terreno sem emendas; visão Mundo com torres numeradas; retirada de textos de reservas sobrepostos e pistas genéricas incorretas na cidade. Ajuda inicial do mapa pelo i, controles +/− mantidos.

PASS: 5.832 pontos geométricos, jornada touch 360/390 px, 34 cenários integrados e typecheck. Evidências e limites em QA_MAPA_MOBILE.md. Não publicado. Ainda pendem uso humano e Android físico desta revisão e estresse visual de ocupação máxima; não confundir com aprovação final de lançamento.


## Checkpoint — mapa ocupado e identificação sem depender de cores

20 impérios / 200 cidades / 4 alianças / 24 viagens em fixture visual local. Brasões SVG estáveis, lista Reinos, escolha de cidades próximas, identificação de reserva compartilhada e símbolos distintos nas viagens. Testes touch 360/390 px e escala de cinza passaram. Ver QA_MAPA_OCUPADO.md; teste nativo de memória/fluidez e uso humano continuam pendentes. Sem publicação nem rebalanceamento.
