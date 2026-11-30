# QA local — 31/10/2026

Os testes utilizam dados descartáveis. Nenhum saldo de teste é enviado ao Supabase remoto.

## Verificações reproduzíveis

- `npm run test:cozy`: 26 cenários de compatibilidade do motor, 16 de progressão zero, 14 de alianças, 7 de torres/Maravilhas, 9 de compatibilidade de pactos, 6 de guardiões, 14 do banco PostgreSQL/PGlite e 13 de sincronização com o hook React real em Chromium.
- `npm run test:cozy:integration`: 28 cenários através de Next, API, motor e SQL reais, com transporte REST local. Inclui navegador em 390×844 e 360×640.
- `node simulations/test-cozy-map.mjs`: geometria, fronteiras, névoa, reservas e santuários.
- `npm run typecheck` e `npm run build`: tipos e compilação de produção.
- `android/gradlew.bat assembleDebug`, executado na pasta `android`: compilação nativa de debug. Não gera AAB nem publica.

Capturas e resultados integrados ficam em `reports/cozy/`, ignorado no Git.

## Contratos de sincronização

O teste `test-cozy-sync.mjs` monta o hook real em React e controla a rede do navegador. Ele verifica uma leitura antiga chegando depois de um comando confirmado, uma resposta chegando depois da troca de mundo, três atualizações simultâneas, timeout de leitura e de escrita e repetição com o mesmo recibo. O relógio simulado acelera somente os testes de timeout. Não altera a velocidade do produto.

O teste integrado também confirma que páginas sem sessão redirecionam dentro da mesma origem, enquanto a API responde JSON 401. A exceção de normalização de URLs do Next vale apenas para desenvolvimento. Autenticação de desenvolvimento continua desativada em produção.

## Android: execução pendente

Foi preparado o AVD isolado `KingsWorld_Cozy_QA`, sem modificar nem iniciar o AVD pessoal. O app de debug usa uma configuração temporária em `android/app/src/debug/assets/capacitor.config.json` quando a fixture é usada. Esse arquivo é ignorado e deve ser removido depois do teste; a configuração principal continua HTTPS.

`run-cozy-android-fixture.mjs` mantém um servidor descartável em 127.0.0.1:3318. O teste `test-cozy-android-webview.cjs` foi preparado para toque, retorno nativo, perfil, decisão da cidade e zoom, mas ainda não concluiu o percurso: a revisão automática bloqueou abrir o app. Portanto não existe PASS de WebView, aparelho físico, produção ou compras. AVD e servidor local foram encerrados ao terminar a tentativa.

## Ambiente remoto

O vínculo do King’s World aponta para `wdmrdovkkrgzalnpqdxe`. Após o novo login, migrações 55–57 foram aplicadas no projeto correto. A migração 58, que versiona o começo zero nas cinco áreas, também foi aplicada após renovar o login. O QA transacional confirmou versão nova por padrão e bloqueio de alteração; hashes de mundos, participantes, estados e recompensas permaneceram iguais. A API REST real foi verificada, e os testes de criação/convite/início/CAS/recibos ocorreram em transações revertidas. Partidas antigas permaneceram iguais. Ver `BACKEND_REMOTE_QA.md`. Publicação da web, agendamento e multiplayer com login real no aplicativo seguem pendentes; o login da Vercel venceu.

Balanceamento e AAB continuam adiados pelo usuário.

## Progressão zero

As verificações cobrem início zero nos dois ritmos e três perfis, conservação da capacidade recebida, fórmula antiga preservada, teto de Infraestrutura com dez cidades, herói em função e pesquisa concluída, perda/recomposição militar, confiança local, resistência de Sociedade e prevenção de mérito por dano próprio. Conselho progride também em tempos tranquilos após cuidado real; estabilidade é encerrada ao perder a cidade.

Conquistas verifica volume coletado sem multiplicação por ordens fragmentadas, três avanços úteis por área, descoberta de outro ponto de uma área já concluída, apoio somente após uso e Maravilha permanente após perda da cidade. A integração local verifica apoio reconhecido nos dois sentidos da ordenação dos jogadores e rejeição de estado incompatível sem recriá-lo. A tela inicial zero foi conferida em Chromium 360×640 e depois de recarga (`mobile-zero-influence-360.png`). Isso não mede balanceamento nem comprova execução nativa Android.

## Aliança: vagas, ingresso, reservas e bônus

`test-cozy-alliances.mjs` cobre limite /5 sem expulsar grupos antigos, aprovação com aceite, convites para jogadores válidos, última vaga, cancelamento, permissões, contribuição limitada à meta e reconhecimento único. Também cobre valores malformados, recursos indevidos, devolução após dissolução, permanência do feito após saída, novo membro sem crédito indevido, benefício coletivo real e produção offline com expiração exata nos dois ritmos. Uma horda verifica a diferença concreta da defesa e o relato compartilhado, incluindo perda de colônia com nome repetido e dano limitado à integridade restante.

A integração local verifica aprovação e aceite, recibo repetido concorrente sem contribuição duplicada, meta concluída e reconhecimento de todos os contribuintes no mesmo snapshot. No celular, exercita os botões de contribuição e o bônus resultante. Dois contextos separados de navegador também convidam, recusam, pedem aprovação e aceitam a entrada pelos avisos da Coroa, preservando o acesso às ordens. A sincronização verifica atualização no vencimento de benefício sem uma ordem ativa. Essas provas são locais; não houve publicação web ou teste nativo Android nesta revisão.

## Estados visuais de ajuda e contribuição

O percurso móvel compara a oferta de apoio exibida com a força confirmada no estado do servidor. Também prepara uma falta de materiais no banco descartável: materiais ficam indisponíveis enquanto suprimentos continuam utilizáveis. Após preencher a primeira meta, os controles correspondentes somem e o progresso mostra uma de duas metas completas. Ao concluir o projeto, o bônus é conferido em Projetos e Visão geral, com a parcela já incluída na defesa.

Capturas em `reports/cozy/mobile-alliance-help-360.png`, `mobile-alliance-shortage-360.png`, `mobile-alliance-project-progress-360.png` e `mobile-alliance-bonus-360.png`. São verificações locais em navegador móvel; a execução nativa Android segue no checkpoint próprio.

A integração também confere pela geometria real do navegador que o primeiro botão de contribuição cabe integralmente acima da navegação inferior em 360×640, antes de qualquer rolagem. Os 23 cenários integrados passaram após a revisão visual.

## Recursos, ordens e retorno dos relatos

Os 23 cenários integrados também verificam seleção de recurso e seus atalhos, filtro de obras/pesquisas sem mudar a fila e retorno ao relato após abrir um painel contextual. Busca e expansão são preservadas e nenhuma escrita é enviada por esse atalho; `readAt` continua igual. A marcação de leitura permanece uma ação separada e funciona após o fim da temporada. As capturas atualizadas incluem Tesouro, Ordens e Relatos.

## Militar/Governo: recuperar o caminho sem gastar

O cenário integrado adicional zera ouro/materiais apenas no banco descartável, verifica o caminho militar para Materiais e os caminhos de contratação/pesquisa para Ouro, e retorna do Tesouro à aba de pesquisa. Também verifica que a próxima horda é o primeiro card de Defesa e que a ação de preparação cabe no diálogo móvel. A ida à Aliança é navegação. Nenhum desses passos envia POST de recrutamento, pesquisa ou contribuição. Total: 24 cenários integrados locais.

## Conselho e missões prontas

O cenário adicional prepara uma cidade em crise no banco descartável e verifica o aviso do Conselho, a navegação até Decisões da cidade correta e a ausência de POST de decisão. Em Conquistas, verifica que uma missão pronta precede os feitos avançados, que o botão explícito de resgate está disponível e que apenas abrir a tela não altera a lista de missões resgatadas. Total: 25 cenários integrados locais.

## Cidade em obras e recortes

`test-cozy-map.mjs` também confere o formato RGBA, dimensões e limites do recorte dos dois PNGs novos. No percurso integrado, uma melhoria real da cidade revela o aviso com a cidade em obras, e a imagem SVG é entregue pelo otimizador em 256 px, com resposta de imagem inferior a 200 KB. Os 25 cenários integrados passaram. Captura em `reports/cozy/mobile-city-construction.png`. O indicador depende da ordem existente; não cria tempo adicional de fundação.

## Retomada de ações ao reabrir — 31/10/2026

Recibos de comandos passam a usar armazenamento durável por mundo e jogador, com cópia de sessão quando disponível. A identidade vem do primeiro snapshot autoritativo; uma conta diferente não recebe a intenção anterior. Reabrir apenas apresenta a pendência: é necessário confirmar a consulta do mesmo pedido, preservando requestId e ação. Sucesso ou rejeição definitiva limpa ambas as cópias. Falha de conexão preserva o recibo.

Os três cenários adicionais montam o hook real em Chromium: fechar a aba e reabrir no mesmo contexto sem copiar manualmente o armazenamento; outro jogador no mesmo mundo com um recibo alheio presente; recibo inválido e armazenamento bloqueado. O primeiro também confirma ausência de POST automático, bloqueio de nova ação enquanto pendente, repetição idêntica e remoção após confirmação.

Os recibos antigos sem identidade não são movidos automaticamente para outro jogador e não são apagados. O novo mecanismo não guarda saldos ou snapshots como verdade local. Limpar dados do aplicativo ou impedir armazenamento persistente limita a recuperação ao estado em memória/sessão. Não é evidência de teste Android nativo.

Validação desta entrega: `npm run test:cozy` passou (incluindo os 12 cenários de sincronização); integração passou nos 25 cenários; TypeScript e build de produção passaram. A fronteira REST remota também passou em ensaio somente de leitura. Nenhum teste Android nativo ou publicação foi realizado.

## Navegação do mapa e rotas indicativas

`test-cozy-map.mjs` cobre agrupamento de reserva sem multiplicar saldo, busca sem acento e por coordenadas, exclusão de nomes escondidos na névoa, viagens conhecidas pelo jogador, nomes de posse/aliança, esgotamento, leitura sem mutação, limites de câmera e cidade mais próxima para o trajeto indicativo.

A integração móvel acrescenta busca sem resultado e limpeza, busca de cidade, filtro de viagens, rotas de ordens reais e retorno Coroa → Mundo preservando centro e zoom, nas larguras 390 e 360. O painel Localizar também verifica a paleta escura por estilo computado. Capturas: `map-locate-city-390.png`, `map-locate-city-360.png`, `map-region.png` e `map-mobile.png` em `reports/cozy/`.

A câmera é uma preferência de apresentação, não um snapshot econômico. As rotas usam os horários já gravados e não criam unidades, ordens ou custos. Nova geração de mundo, santuários, Android nativo e multiplayer publicado continuam fora desta prova local.

Resultado deste bloco: testes de mapa e navegação, TypeScript, os 25 cenários integrados e build de produção passaram localmente. A primeira inspeção encontrou o painel claro antigo; a paleta foi corrigida e a integração completa repetida. Capturas finais de Localizar e mapa regional foram inspecionadas.

Refino do Localizar: coordenadas recolhidas por padrão, abertura para validação e recolhimento antes de usar a busca. Teste de apresentação cobre legendas curtas e truncamento sem quebrar pontos de código Unicode.

Resultado do refino: testes de navegação/legendas, os 25 cenários integrados e build com verificação de tipos passaram. Captura final do Localizar inspecionada em 390 px; fluxo também exercitado em 360 px.

## Reconhecimento de torres e próxima Maravilha

Sete cenários específicos no motor validam custo/tempo canônico nos dois ritmos, chegada, repetição, ausência de influência indireta, suprimentos, prazo, modelos antigos e reservas/cidades preservadas. Também validam escolha da cidade candidata sem gasto e ausência de crédito/promessa extra na terceira Maravilha. A integração acrescenta uma temporada descartável para reconhecer uma torre, repetir o recibo sem segundo gasto, liquidar e reler o registro, além de enviar a expedição pelo painel em 360 px. Captura `mobile-tower-expedition-360.png`.

Validação desta entrega: suíte local passou, incluindo os sete cenários novos; integração passou nos 26 cenários; mapa/navegação e build com tipos passaram. Captura final do reconhecimento em 360 px inspecionada após carregamento das artes. Sem publicação, teste nativo, calibração de valores ou mudança da condição de vitória.

## Sintonias de torre

Nove cenários de motor cobrem solo, grupo, recursos parciais, devolução para ex-membro, dissolução, entrada/saída, autoridade, limites de contribuição, não empilhamento, ausência de influência direta, expiração offline nos dois ritmos e fim da temporada. Sincronização acrescenta expiração sem ordem ativa. A integração inclui dois recibos concorrentes para a mesma contribuição, conclusão gravando os dois contribuintes, perda de benefício após saída e cancelamento sem devolução duplicada.

O fluxo móvel reconhece a torre, inicia um pacto, reserva ouro, mantém/cancela com confirmação, recebe devolução e completa um segundo pacto. Captura em `reports/cozy/mobile-tower-pact-active-360.png`. Verificação apenas local; ADB não mostrou dispositivo conectado nesta rodada.

Resultado do segundo ciclo: suíte local completa, nove cenários de pactos e treze de sincronização passaram. A integração passou nos 27 cenários; mapa/navegação e build com tipos passaram. Captura final do pacto ativo em 360 px foi inspecionada. Não houve publicação, AAB, teste nativo ou balanceamento final.

## Guardiões e ordem global de eventos

Seis cenários novos cobrem força autoritativa travada no pacto, reservas sem ativação antecipada, chegada nos dois ritmos, perdas parciais, reprocessamento sem novo benefício, derrota/repetição, cancelamento/saída, autorização, filas e prazo. Os nove cenários de pactos anteriores continuam testando o contrato sem guardiões por meio de fixtures explicitamente antigas.

A API/SQL testa a ativação por guardiões e o benefício antes de uma horda no mesmo instante, com o combatente em ambas as posições da ordenação. O destinatário tem 75 de defesa sem bônus e vence a horda de 80 somente se a ativação chegou a tempo. O fluxo móvel financia, despacha e recebe o resultado antes de verificar a sintonia ativa. Não houve alteração do mapa nesta rodada.

## Cards visuais e primeira visita de Torres

A integração percorre os quatro passos da ajuda inicial, confirma que não cria ordens, reabre manualmente, pula e recarrega sem exibir automaticamente de novo. Verifica um bônus ativo de produção com nome acessível completo e PNG de suprimentos. Os indicadores de bônus são compartilhados com aliança, Militar e Tesouro. Capturas `mobile-tower-first-visit-360.png` e `mobile-tower-pact-active-360.png` em `reports/cozy/`.

Resultado visual: 28 cenários integrados e build com tipos passaram após compactar os cards e adicionar ajuda de primeira visita. Popup e bônus ativo foram inspecionados em 360 px. O teste distingue o bônus visível das escolhas recolhidas. As regras e os valores do motor não foram alterados nesta revisão visual.


## Primeira visita nas telas do reino

A temporada móvel nova percorre os três passos das cinco áreas da Coroa, fecha, reabre manualmente e usa Escape sem encerrar o painel abaixo. Recarregar conserva a preferência de Conquistas; a primeira entrada na cidade permite Pular. O contador de POSTs confirma que interagir com a ajuda não envia comandos. As fixtures antigas de percursos longos recebem preferências explícitas de jogador experiente, sem desativar a funcionalidade na aplicação.

O teste de contribuição de aliança em 360×640 detectou que uma linha adicional de ajuda ocultava a primeira ação abaixo da navegação inferior. O acesso foi integrado ao cabeçalho como ícone de 44 px; a asserção de posição passou novamente, com captura `mobile-alliance-project-360.png`. Escape da ajuda teve propagação corrigida para preservar o painel pai. A captura de Conselho em 360 px também foi inspecionada.

A suíte local do motor/banco/sincronização e os 28 cenários integrados passaram nesta rodada. O carregamento das imagens recolhidas da captura de torre força eager antes de decode, evitando espera indefinida por imagens lazy que não entraram na tela. Sem alteração de valores, condição de vitória, geração do mapa ou publicação.

Validação final deste bloco: suíte Cozy, 28 cenários integrados e build de produção com verificação de tipos passaram localmente. Nenhum deploy ou teste nativo foi executado.


## Contexto do Conselho, prioridade de cuidado e banco legado

Cinco cenários do motor cobrem seleção social/estrutural, aproximação da horda, imutabilidade da seleção, preservação de efeitos/identidade/cadência, assinatura única e compatibilidade de temas nas temporadas antigas. Sete cenários adicionais de PostgreSQL/PGlite executam as 12 funções antigas a partir dos seus corpos originais, com caller search_path enganoso e preflight que rejeita corpos não revisados. A suíte Cozy passou; o cenário adicional de hash divergente também passou após acrescentar o bloqueio à migração.

A integração passou nos 29 cenários. O novo fluxo em 360×640 põe uma capital danificada antes de uma colônia em crise; o Governo aponta para a colônia, o atalho abre suas decisões e o Conselho apresenta o contexto real sem assinar. Nenhum POST é enviado nesse percurso de consulta. Captura `mobile-council-context-360.png` inspecionada; o símbolo de materiais foi depois padronizado com o componente compartilhado, sem alterar comportamento.

Android `:app:assembleDebug` passou. O roteiro `test-cozy-android-webview.cjs` foi atualizado para as ajudas e o fechamento por Voltar sem fechar o painel pai; `node --check` passou. Não foi executado no Android: ADB não listou dispositivos e nenhum app/emulador foi aberto. Este resultado é compilação, não prova de execução nativa nem de UI nova instalada.

Supabase remoto: tentativa de consulta do metadata retornou 403 por privilégios. Migração 59 não aplicada e avisos remotos não recontados. Consultas, alterações e testes desta rodada não constituem comprovação online. Sem mudança de balanceamento, AAB ou mapa.

Fechamento local da rodada: suíte Cozy e cenários específicos passaram, integração passou nos 29 cenários, build web com tipos passou e Android debug compilou. Execução Android e aplicação remota da migração 59 permanecem pendentes.


## Hordas das torres — quarto ciclo

Dez cenários novos do motor cobrem ondas reais no prazo do benefício, limites estritos de ativação/expiração, oferta canônica, confirmação única, ausência de custo/deslocamento/influência, membros/saída, intervalo compartilhado, uma torre por reino/onda, vitória/derrota, nenhuma devolução de recursos consumidos, retomada de pacto, produção offline exata nos dois ritmos, consulta tardia por aliado, término do bônus antes da horda normal simultânea, bônus alternativo válido e compatibilidade de pactos antigos. A sincronização ganhou um cenário de chegada da horda sem ordem ativa ou benefício vencendo.

A suíte Cozy completa passou. A integração passou nos **32 cenários**. Os novos percursos de API/SQL local testam recibos concorrentes, poder não escolhido pelo cliente, apoio mantido após saída, relatos únicos para todos os destinatários e derrota simultânea à horda normal com o dono em ambas as posições da ordenação dos jogadores. A cidade perde somente a integridade da horda normal, sem dano adicional do encontro da torre.

O percurso móvel abre a ameaça por Conquistas, navega à Aliança, confirma apoio e recebe vitória; também verifica derrota sem apoio, bônus encerrado e possibilidade de novo pacto. Nenhuma navegação ao mapa é necessária. Capturas em `reports/cozy/`: `mobile-tower-threat-360.png`, `mobile-tower-raid-won-390.png` e `mobile-tower-raid-lost-390.png`, inspecionadas visualmente. A comparação e a confirmação cabem na captura de 360×640. Após a inspeção, o resultado passou a incluir o nome da torre, útil ao mostrar mais de um encontro na Aliança.

Oferta de apoio foi centralizada dentro da prévia do motor para usar a mesma fonte no botão e no comando. Instantes de torres coincidentes são deduplicados ao montar a liquidação. Após esses ajustes, os dez cenários de hordas das torres e os 14 de alianças passaram novamente. Sem alteração das forças, datas de onda, custos, intervalo, duração ou curvas numéricas existentes; sem acesso ao Supabase, migração remota, execução Android, AAB ou edição do mapa.

Fechamento do quarto ciclo: suíte Cozy passou; integração passou nos 32 cenários; build de produção com tipos passou. Validação local, sem acesso ao Supabase ou alteração do mapa e sem calibração de valores.


## Execução nativa e contas reais — nova evidência

**Android nativo PASS:** emulador KingsWorld_Cozy_QA com 4 GB, Android 17/WebView 145, 411×891 CSS px. O teste final usou toques injetados pelo Android (sem clicar apenas pelo DOM/CDP), teclado de software aberto e texto por input nativo, seleção do perfil, Voltar fechando a ajuda sem fechar o painel, fechamento do painel, decisão local e force-stop/reabertura com estado e sessão de fixture persistidos. Sem overflow horizontal/vertical nas telas verificadas. Capturas android-crown.png, android-royal.png, android-defense.png, android-city-crisis.png e android-reopened.png; retomada inspecionada visualmente. Relatório android-webview-result.json registra PASS.

O ambiente de 2 GB encerrou app/WebView por memória. Uma janela de ANR do SystemUI capturava a entrada nativa, embora o CDP ainda permitisse consultar o jogo; o ambiente foi recuperado e o teste passou com checagem da janela Android ativa antes dos toques. Não foi necessário alterar a lógica de Voltar do jogo. O overlay de diagnóstico do OAuth foi tornado opt-in para não cobrir a navegação. Configuração debug de teste foi restaurada; encaminhamentos ADB, emulador e servidor de fixture foram encerrados.

Este PASS usa backend local descartável. Não comprova aparelho físico, desempenho de produção, Google OAuth, compras, mapa ou Supabase na WebView. São trilhas distintas.

**Duas contas reais PASS:** `test-cozy-live-two-accounts.mjs` usa app local em modo produção, Supabase Auth real e persistência real no King’s World. Sem cookie dev. Sete verificações abrangem convites/permissões, dono e convidado, recibo duplicado/concorrente, cidades/exércitos separados, contribuições simultâneas de aliança, apoio confirmado, expedição paga de torre e recuperação após fechar contextos e autenticar novamente. A chegada da expedição e hordas futuras não foram aceleradas ou aguardadas neste teste.

O primeiro login revelou a criação concorrente do mesmo perfil, com releitura vazia reutilizada pelo cache de requisição. A recuperação faz uma leitura nova e só admite o Auth ID original. Cinco testes locais reproduzem corrida, cache, identidade errada e falha de releitura; o percurso real passou após a correção, sem a falha de chave Auth duplicada no log final.

Cleanup PASS: todas as contas, perfis e mundos exclusivos de QA foram removidos; contagens e hashes SHA-256 de sete tabelas do jogo e perfis ficaram iguais ao baseline. Relatórios live-two-accounts.json e live-two-accounts-cleanup.json, sem senhas/tokens.

**Backend parcial:** houve leitura real de funções e teste REST de isolamento, mas o ensaio da migração 59 retornou 403 antes de executar SQL. A listagem atual do CLI contém somente GOL1.0, sem o King’s World vinculado. Quatro variantes de corpos reais foram revisadas e aceitas por hashes; sete cenários de SQL passaram para corpos locais e reais. A migração não foi aplicada e o advisor não foi atualizado. Nenhum comando SQL foi dirigido ao projeto GOL.

Build de produção e suíte Cozy completa passaram após a correção de perfil. Não houve publicação, AAB, mudança de mapa ou balanceamento.


## Fechamento real da migração 59

Na sessão correta do CLI, baseline, ensaio com rollback, aplicação definitiva e leitura posterior passaram no projeto King’s World. Doze funções receberam search_path vazio; corpos, assinaturas, donos e permissões foram preservados. Comparação dos hashes de mundos/participantes/estados/recompensas e metadados de segurança passou; permanecem dois mundos legados e quatro participantes.

O QA transacional remoto de RPCs passou depois da alteração e reverteu as escritas; a checagem REST real também passou. Advisor retornou somente três WARN (citext/pg_net em public e proteção de senhas vazadas), eliminando os 12 avisos de caminho de funções. Nenhuma alteração nas extensões, Auth settings, mapa, balanceamento, publicação ou AAB. Evidência: reports/cozy/remote-hardening-verification.json.

## Extensões corrigidas; proteção de senhas bloqueada pelo plano — 31/10/2026

Estado atual: **dois avisos corrigidos e um pendente por exigência do plano**. As migrações 60/61 foram ensaiadas em transação revertida e aplicadas somente no projeto King’s World Game10 (`wdmrdovkkrgzalnpqdxe`). `citext` e `pg_net` agora estão em `extensions`, mantendo versões 1.6 e 0.20.0. A 60 conserva a identidade do tipo citext; a 61 exige fila HTTP vazia sob lock, preserva histórico e sequência de IDs e aborta se donos ou ACL mudarem. Não usa CASCADE nem altera catálogos do sistema. Reaplicação da 61 passou.

PASS remoto: hashes e metadados de mundos, participantes, estados, recompensas e segurança iguais ao baseline; comparação/uniqueness de nomes e e-mails sem distinguir caixa; buscas equivalentes pelo PostgREST real; RPCs, convites, duas identidades, CAS, recibos e permissões em transação revertida. Worker pg_net verificado ativo. Histórico HTTP preservado na aplicação; a retenção normal do pg_net continua funcionando.

Advisor atualizado: apenas `auth_leaked_password_protection`. A tentativa pontual pela Management API oficial (`password_hibp_enabled: true`) recebeu **HTTP 402**, informando que o recurso exige Pro ou superior. A releitura confirmou `false` e nenhum campo de Auth alterado. Nenhuma assinatura/compra ou troca de plano foi feita. O CLI config não expõe esse campo; não publicar os configs privados de diagnóstico em reports/cozy/.

Evidência consolidada: `reports/cozy/extensions-verification.json`; ensaios e aplicação em `citext-rehearsal.json`, `pgnet-final-rehearsal.json`, `citext-applied.json`, `pgnet-applied.json`; verificação em `extensions-health.json`, `extensions-rpc-rollback.json`, `leaked-password-protection.json` e `remote-advisors-current.json`. Sem alteração de mapa, balanceamento, publicação ou AAB. Referências: [extensões pg_net](https://supabase.com/docs/guides/database/extensions/pg_net) e [proteção de senhas e requisito Pro](https://supabase.com/docs/guides/auth/password-security).


## Migração 63 aplicada — 01/11/2026

Projeto fixado `wdmrdovkkrgzalnpqdxe`. Funções remotas comparadas com a base local; ensaio de migração/criação/início/imutabilidade/permissões passou no PostgreSQL real com rollback; aplicação definitiva e leitura posterior concluídas. Criação antiga `kw_cozy_create` mantém corpo e ACL; novo RPC `kw_cozy_create_economic` é exclusivo do servidor. Assim a migração não força regras novas no app antigo.

Hashes de mundos, participantes, estados e recompensas preservados (mesmos dois mundos legados e quatro participantes); metadados das três funções existentes preservados. REST confirmou RPC econômico disponível para servidor e negado ao público, com conta inexistente recusada antes de criar mundo. Advisor continua com apenas proteção de senhas vazadas desativada, adiada por plano Pro. Uma tentativa redundante de ensaio após aplicação recebeu 403 do CLI e não executou; as evidências anteriores e REST confirmam a migração aplicada.

Código de aplicação ainda local: criação econômica separada com fallback apenas por função ausente, perfil gravado por mundo, fila ampliada e qualidade urbana nos novos perfis. Integração completa passou em 33 cenários; após ampliar filas, o caso econômico foi repetido isoladamente com limite de 12. Estado atual e limites em `docs/EXPRESSO_ALIANCAS_TORRES_QA.md`. Evidência remota consolidada em `reports/cozy/63-verification.json`. Não houve publicação, AAB ou alteração do mapa.
