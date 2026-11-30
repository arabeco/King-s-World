# Supabase real — 31/10/2026

Projeto verificado: `wdmrdovkkrgzalnpqdxe` (King’s World Game10). Nenhum outro projeto foi alterado. Migrações aplicadas: `55_SQL_COZY_STRATEGY.sql`, `56_SQL_COZY_SCHEDULER_HARDENING.sql` e `57_SQL_COZY_LEGACY_CLOCK_GUARD.sql`, seguidas da `58_SQL_COZY_ZERO_INFLUENCE.sql` após renovar o login.

## Correções encontradas antes e durante a auditoria

- O banco real aceita `classic/express`, enquanto a entrada do produto usa `normal/express`. A criação traduz `normal` para `classic`, sem mudar a velocidade.
- O cadastro antigo não contém `account_status`. A verificação aceita o formato antigo, respeita esse status quando presente e não admite contas com pedido de exclusão. Nenhum cadastro foi convertido.
- Novas campanhas Cozy usam o limite aprovado de 20 participantes. Mundos existentes preservam suas configurações; o domínio de coordenadas ainda não foi reduzido ao protótipo.
- Dois agendadores antigos com `security definer` aceitavam chamadas de clientes. A migração 56 restringiu a execução ao servidor e fixou o caminho de schemas, preservando seus corpos.
- `kw_tick_worlds()` também avançava mundos v2. A migração 57 acrescentou somente o filtro `rules_version=1`; comparação da definição confirmou que o restante do código ficou igual. O Cozy permanece sob o motor novo.

## Evidência real

Antes da migração foi executado um ensaio completo, revertido ao final. O mesmo percurso passou após instalar as funções: criação clássico/expresso, limite de 20, convite inválido, entrada de duas identidades existentes, início restrito ao criador, repetição sem reiniciar relógio, commit atômico, recibo duplicado, conflito de revisão e rejeição de ator alheio. O relógio global antigo não retornou o mundo Cozy de teste.

As escritas de QA foram revertidas. Continuam exatamente **2 mundos antigos e 4 participantes**; os hashes dos registros antigos, excluindo apenas a coluna nova `rules_version`, permaneceram iguais. Nenhum mundo de teste foi deixado no lobby. As implementações antigas `kw_world_tick_v1` e `kw_abandoned_tick_v1` foram preservadas.

Quatro tabelas Cozy têm RLS e não concedem leitura/gravação direta aos clientes. As seis RPCs Cozy e os dois agendadores são exclusivos do servidor. O teste HTTP com as credenciais locais, sem imprimir chaves, confirmou o schema PostgREST disponível, leitura/RPC do servidor permitidas e leitura/RPC da chave pública negadas com código `42501`.

Isso comprova o contrato SQL e a fronteira REST. Não comprova login de duas pessoas, publicação da aplicação ou persistência de uma partida real jogada no celular.

## Verificações reproduzíveis

- `npx supabase db query --linked --project-ref wdmrdovkkrgzalnpqdxe --file simulations/audit-cozy-remote.sql`: metadados e fingerprints, somente leitura.
- `npx supabase db query --linked --project-ref wdmrdovkkrgzalnpqdxe --file simulations/test-cozy-remote-rollback.sql`: QA transacional, termina em rollback. Não retirar o rollback nem executar em outro projeto.
- `node simulations/test-cozy-remote-http.mjs`: REST real, somente leitura, exige projeto correto e chaves locais distintas.

Relatórios privados/ignorados pelo Git em `reports/cozy/`: `remote-before.json`, `remote-after.json`, `remote-http.json`, `remote-advisors.json` e definição original do relógio antes do filtro. Não são um dump completo do banco.

## Pendências e limites

O advisor não apontou erros. Permanecem **15 avisos**: 12 funções antigas com caminho de schemas não fixado, 2 extensões no schema public e 1 configuração de proteção de senhas vazadas. Nenhum aviso restante pertence às funções Cozy. Não foram movidas extensões nem alteradas configurações de autenticação por tentativa.

O login da Vercel está vencido; a web nova e o agendador ainda não foram publicados/configurados. Android debug compila, mas o teste nativo continua pendente: a revisão automática anterior bloqueou abrir o emulador. Não foi contornada essa restrição. Não houve balanceamento, AAB ou envio à Play.

O renderer dos ícones passou a usar candidatos fixos de 1×/2×; URLs de fallback de 3840 px para ícones pequenos foram eliminadas e ganharam uma verificação na integração. Isso reduz o trabalho de imagem potencial, sem constituir medição de FPS/memória em aparelho.

## Progressão zero — migração 58 aplicada

`58_SQL_COZY_ZERO_INFLUENCE.sql` foi preparada e validada em PostgreSQL/PGlite: temporadas existentes recebem versão 1; novas recebem versão 2; versão é imutável e o script pode ser reaplicado. A API local usa essa coluna e recusa estado incompatível.

A primeira tentativa retornou `DbConfigLoginRoleStatusError`, HTTP 403. Depois de o usuário renovar o login no CLI, o preflight funcionou e a migração 58 foi aplicada no projeto verificado. O QA transacional passou e reverteu todas as escritas de teste: novas criações usam versão 2 e a tentativa de trocar a versão é rejeitada. O default da coluna é 2 e o trigger está ativo; os dois mundos existentes permanecem na versão 1.

A comparação antes/depois preservou os hashes dos mundos (excluindo as colunas de versão), dos quatro participantes, estados e recompensas. Continuam dois mundos e nenhum mundo Cozy de teste persistido. As sete funções Cozy, incluindo o novo trigger, são exclusivas do servidor. O teste REST real também passou novamente. Evidências em `reports/cozy/remote-influence-before.json`, `remote-influence-after.json` e `remote-http.json`. Essa verificação resolve a pendência SQL; não publica a aplicação web nem comprova partida de duas pessoas no Android.

## Revalidação de leitura — 31/10/2026, 18:11 UTC

`test-cozy-remote-http.mjs` passou novamente no projeto fixado. Confirmou RPC e leitura de servidor permitidas, leitura direta pública de snapshots negada e RPC pública de conta negada (42501). Relatório local `reports/cozy/remote-http.json`. Nenhuma escrita, alteração de esquema, login de jogador ou publicação; esta rodada não reexecutou o advisor nem alterou os 15 avisos históricos.


## Funções antigas — correção local preparada, aplicação remota pendente

Nova tentativa de leitura pelo CLI retornou HTTP 403 na inicialização do papel de login, informando falta de privilégios da conta. Nenhuma consulta de metadados nova foi concluída e nenhuma migração desta rodada foi aplicada. Os 15 avisos da última auditoria continuam sendo a última evidência remota, sem redução confirmada.

`59_SQL_LEGACY_FUNCTION_PATHS.sql` fixa `search_path = ''` nas 12 assinaturas identificadas na auditoria anterior. Não recria corpos, não muda permissões, donos, tipos, volatilidade ou valores de jogo. Os objetos referenciados pelos corpos locais estão qualificados por schema. Antes de alterar qualquer função, compara os hashes dos corpos com os scripts locais revisados; diferenças de CRLF/LF são ignoradas. Ausência de uma assinatura ou alteração do corpo aborta toda a transação. É preciso consultar e comparar `simulations/audit-cozy-function-paths.sql` no projeto correto antes da aplicação remota. Não remover o bloqueio de hash para forçar a migração.

Sete cenários de PostgreSQL/PGlite executam os corpos SQL originais do repositório, testando reaplicação, preservação de metadados/ACL, alvos próprios/aliados/hostis, bloqueios de tropa e doação, seis triggers de horário, resultados de crescimento/poder, schema enganoso do chamador e aborto por função ausente ou não revisada. Todos passaram localmente. Extensões e configuração de autenticação não foram alteradas.

Referência de implementação: [funções e isolamento do search_path no Supabase](https://supabase.com/docs/guides/database/functions).


## Retomada autorizada: metadados e duas sessões Auth reais

A primeira consulta do CLI nesta rodada funcionou no projeto fixado e retornou 12 funções sem search_path fixado, com schemas public/extensions sem CREATE para anon/authenticated. Quatro corpos diferiam dos arquivos locais: formatação em is_friendly_target_site/kw_npc_profile_growth e variantes de triggers de tropa/doação. Os corpos foram revisados, preservados em `simulations/fixtures/legacy-reviewed-live-2026-10-31.sql` para testes e aceitos por hashes adicionais na migração 59. Nenhum corpo real será substituído pelo local. Sete cenários passaram para cada variante; a migração continua recusando corpos não revisados.

Chamadas posteriores do CLI — incluindo o ensaio transacional da migração 59 com rollback — retornaram HTTP 403 ao inicializar o papel de login. O ensaio não chegou a executar; a migração 59 NÃO foi aplicada. O advisor não foi atualizado. Evidências ignoradas em reports/cozy/remote-function-paths-before.json e remote-hardening-rehearsal.json. A verificação REST somente leitura passou novamente, com RPC/leitura de servidor permitidas e acesso público negado.

`simulations/test-cozy-live-two-accounts.mjs` passou usando dois usuários temporários de Supabase Auth e o app local em **modo produção**, sem cookie dev. Login foi feito pela UI, com perfis distintos. Verificou associação/convite, rejeição de leitura externa, início exclusivo do dono, recrutamento com duas requisições idênticas sem gasto duplicado, isolamento de cidades/exércitos, projeto de aliança com contribuições simultâneas, apoio confirmado e expedição paga a uma torre. Fechar contextos e autenticar novamente preservou jogadores e ações pendentes. Não avançou artificialmente o relógio nem esperou hordas/expedições concluírem.

O percurso detectou uma corrida na criação do perfil, agravada pela memoização da consulta vazia durante a renderização. O código agora faz uma releitura com sinal novo e só recupera um perfil com o mesmo Auth ID; outros erros continuam sendo propagados. Cinco cenários locais e o teste real de primeiro login passaram; o log final não contém a falha de chave Auth duplicada.

Os usuários administrativos foram criados com e-mail já confirmado, sem convite ou envio de mensagem. Cleanup removeu somente contas, perfis e mundos pertencentes ao identificador exclusivo de QA. Contagens e SHA-256 de worlds, world_players, kw_cozy_world_states, kw_cozy_player_states, kw_cozy_commands, kw_cozy_rewards e users ficaram iguais ao baseline. O relatório live-two-accounts.json registra PASS e cleanup PASS; o manifesto de limpeza não contém senhas/tokens. Isso é prova real de Auth e persistência no Supabase por um app local; não é publicação ou partida em dois aparelhos.


### Diagnóstico do 403 na sessão atual do CLI

A listagem `npx supabase projects list --output json` funcionou e retornou somente **GOL1.0** (`klmsdcncmhtgnlcejzdi`). O projeto King’s World esperado (`wdmrdovkkrgzalnpqdxe`) não aparece. O vínculo local continua apontando para King’s World; nenhuma ligação foi trocada e nenhuma operação de banco foi dirigida ao projeto GOL. O bloqueio é o acesso visível nessa sessão/credencial do CLI, que precisa incluir o projeto King’s World antes do ensaio/aplicação da 59. Não é necessário fornecer tokens no chat. O app e o teste de duas contas usam a configuração correta do King’s World e passaram independentemente da sessão administrativa do CLI.

Evidência: reports/cozy/cli-projects-visibility.json. A primeira leitura de funções foi preservada, mas não permite afirmar acesso administrativo contínuo, pois as chamadas seguintes foram negadas. Nenhuma migração nova foi aplicada nesta rodada.


## Migração 59 aplicada e auditada — sessão correta do CLI

Após a nova autenticação, a listagem do CLI retornou King’s World Game10 como projeto vinculado (`wdmrdovkkrgzalnpqdxe`). A leitura de baseline e o ensaio de 59 com rollback passaram. A migração foi então aplicada definitivamente, sem substituir funções ou ampliar permissões.

A comparação real confirmou 12 configurações search_path="", preservando prosrc/body_hash, argumentos, resultado, dono, security definer e ACL. Os hashes de mundos, participantes, estados Cozy e recompensas permaneceram idênticos; as permissões/RLS/RPCs/agendadores auditados também. Continuam dois mundos legados e quatro participantes; nenhum mundo Cozy de QA foi mantido.

Depois da aplicação, `test-cozy-remote-rollback.sql` passou em PostgreSQL real: convites, duas identidades existentes, início exclusivo do dono, CAS, recibos, versão de influência e negação de acesso direto. Todas as escritas de teste foram revertidas. O teste REST real passou: leitura/RPC do servidor disponíveis; leitura e RPC pública negadas.

O advisor de segurança passou de 15 avisos para **3**, todos WARN: citext em public, pg_net em public e proteção contra senhas vazadas desativada. As 12 ocorrências de function_search_path_mutable desapareceram. Extensões e configuração de autenticação não foram alteradas. Este resultado encerra o bloqueio administrativo anterior e a pendência de aplicação da 59, sem declarar toda a auditoria/plataforma concluída.

Relatórios privados em reports/cozy/: remote-hardening-before.json, remote-hardening-rehearsal.json, remote-hardening-applied.json, remote-function-paths-after.json, remote-hardening-after.json, remote-hardening-rpc-rollback.json, remote-advisors-current.json, remote-http.json e remote-hardening-verification.json.

## Extensões corrigidas; proteção de senhas bloqueada pelo plano — 31/10/2026

Estado atual: **dois avisos corrigidos e um pendente por exigência do plano**. As migrações 60/61 foram ensaiadas em transação revertida e aplicadas somente no projeto King’s World Game10 (`wdmrdovkkrgzalnpqdxe`). `citext` e `pg_net` agora estão em `extensions`, mantendo versões 1.6 e 0.20.0. A 60 conserva a identidade do tipo citext; a 61 exige fila HTTP vazia sob lock, preserva histórico e sequência de IDs e aborta se donos ou ACL mudarem. Não usa CASCADE nem altera catálogos do sistema. Reaplicação da 61 passou.

PASS remoto: hashes e metadados de mundos, participantes, estados, recompensas e segurança iguais ao baseline; comparação/uniqueness de nomes e e-mails sem distinguir caixa; buscas equivalentes pelo PostgREST real; RPCs, convites, duas identidades, CAS, recibos e permissões em transação revertida. Worker pg_net verificado ativo. Histórico HTTP preservado na aplicação; a retenção normal do pg_net continua funcionando.

Advisor atualizado: apenas `auth_leaked_password_protection`. A tentativa pontual pela Management API oficial (`password_hibp_enabled: true`) recebeu **HTTP 402**, informando que o recurso exige Pro ou superior. A releitura confirmou `false` e nenhum campo de Auth alterado. Nenhuma assinatura/compra ou troca de plano foi feita. O CLI config não expõe esse campo; não publicar os configs privados de diagnóstico em reports/cozy/.

Evidência consolidada: `reports/cozy/extensions-verification.json`; ensaios e aplicação em `citext-rehearsal.json`, `pgnet-final-rehearsal.json`, `citext-applied.json`, `pgnet-applied.json`; verificação em `extensions-health.json`, `extensions-rpc-rollback.json`, `leaked-password-protection.json` e `remote-advisors-current.json`. Sem alteração de mapa, balanceamento, publicação ou AAB. Referências: [extensões pg_net](https://supabase.com/docs/guides/database/extensions/pg_net) e [proteção de senhas e requisito Pro](https://supabase.com/docs/guides/auth/password-security).


## Migração 63 aplicada — 01/11/2026

Projeto fixado `wdmrdovkkrgzalnpqdxe`. Funções remotas comparadas com a base local; ensaio de migração/criação/início/imutabilidade/permissões passou no PostgreSQL real com rollback; aplicação definitiva e leitura posterior concluídas. Criação antiga `kw_cozy_create` mantém corpo e ACL; novo RPC `kw_cozy_create_economic` é exclusivo do servidor. Assim a migração não força regras novas no app antigo.

Hashes de mundos, participantes, estados e recompensas preservados (mesmos dois mundos legados e quatro participantes); metadados das três funções existentes preservados. REST confirmou RPC econômico disponível para servidor e negado ao público, com conta inexistente recusada antes de criar mundo. Advisor continua com apenas proteção de senhas vazadas desativada, adiada por plano Pro. Uma tentativa redundante de ensaio após aplicação recebeu 403 do CLI e não executou; as evidências anteriores e REST confirmam a migração aplicada.

Código de aplicação ainda local: criação econômica separada com fallback apenas por função ausente, perfil gravado por mundo, fila ampliada e qualidade urbana nos novos perfis. Integração completa passou em 33 cenários; após ampliar filas, o caso econômico foi repetido isoladamente com limite de 12. Estado atual e limites em `docs/EXPRESSO_ALIANCAS_TORRES_QA.md`. Evidência remota consolidada em `reports/cozy/63-verification.json`. Não houve publicação, AAB ou alteração do mapa.


## Coleção, reis e Premium: 67–72 aplicadas — 04/11/2026

Projeto fixado em `wdmrdovkkrgzalnpqdxe`, confirmado pelo CLI e metadados. As seis migrações estavam ausentes. Após autorização explícita, o pacote atômico passou no ensaio remoto com ROLLBACK; o rollback preservou metadados e usuários. A aplicação definitiva passou nas mesmas verificações de fingerprints dos dados existentes, catálogo de 22 reis/quatro iniciais e permissões exclusivas do servidor.

Smoke no PostgreSQL real, com contas/mundos de QA criados apenas dentro de transação revertida: compra com Gemas e replay, isolamento de contas, pontos permanentes/CAS, seleção de rei possuído, limite gratuito e Premium, mundo com senha, cancelado ainda pago/expiração, token restrito ao dono, XP de progresso/sucessão sem retroativo e prêmios de temporada com um equipamento e sem duplicação. As credenciais de compra usadas no smoke são sintéticas; nenhuma Google API foi chamada.

PostgREST real: catálogo/raridades/preços/iniciais iguais ao app local, leitura pública das tabelas privadas recusada, RPC pública recusada e RPC do servidor disponível. Contagens/hashes finais de usuários e dados de jogo permanecem no baseline, e os corpos de XP/entitlements correspondem exatamente ao pacote enviado (inclusive sua quebra de linha). Nenhuma fixture persistiu.

Scripts reproduzíveis: `simulations/audit-collection-remote.sql`, `simulations/test-collection-remote-rollback.sql`, `simulations/test-collection-remote-read.mjs`. Evidência privada e consolidada: `reports/cozy/collection-remote-verification.json`, `remote-collection-applied.json`, `remote-collection-smoke.json`, `remote-collection-rest.json`. Não houve deploy de app ou Edge, pagamento real nem AAB.


## Prêmios por colocação: migração 73 aplicada — 04/11/2026

A sessão inicial do CLI enxergava somente GOL1.0 e recusou leitura/escrita no King’s World com 403, sem executar SQL. Após o usuário renovar a sessão correta, o projeto `wdmrdovkkrgzalnpqdxe` voltou a aparecer. Autorização para a 73 preservada; ensaio com rollback passou, manifesto local conferido e aplicação atômica passou nas verificações de preservação dos dados.

Smoke PostgreSQL real (`test-season-position-remote-rollback.sql`): cinco humanos elegíveis, ranking parcial sem pagamento antecipado, último resultado liberando todos os pendentes, 18 Gemas em parcelas 5/10/3, exatamente um item raro e XP de 30/10 para os reis originais. Seleção atual de outro rei recebe zero, atributos do reinado não mudam e replay não duplica Gemas nem XP. Tudo foi revertido. PostgREST real reconhece as novas colunas e recusa acesso público às tabelas/RPC privadas.

Hashes finais de contas, mundos, participantes, estados, estado compartilhado, carteiras, inventários e recibos originais iguais ao baseline; os três corpos de função instalados correspondem ao pacote aprovado. Evidência: `reports/cozy/position-remote-verification.json`. Sem publicação de app/Edge, pagamento real ou AAB. Prêmios anteriores não foram recalculados.


## Modo competitivo: migração 74 aplicada — 04/11/2026

Após renovar a sessão do CLI para a conta que enxerga King’s World Game10, o ensaio transacional da 74 passou e o rollback foi confirmado pela ausência da nova coluna. Manifesto conferido antes da aplicação definitiva. A migração acrescenta modo Cozy por padrão e RPC exclusivo do servidor para criação competitiva, sem converter temporadas existentes.

Smoke com dois usuários/mundos temporários, todo revertido: criação explícita competitiva e Cozy, modo inválido sem mundo órfão, bloqueio de mudança após início e após preparar estado, execução permitida ao servidor e negada a anon/authenticated. PostgREST real reconhece combat_mode, confirma os três mundos anteriores como Cozy, recusa chamada pública ao RPC e rejeita modo inválido antes de escrever.

Hashes finais de mundos (normalizados sem a coluna nova), usuários, participantes, estados, estado compartilhado, carteiras, inventários e prêmios iguais ao baseline. Modos anteriores preservados e corpos das duas funções iguais ao pacote revisado. Evidência: reports/cozy/competitive-remote-verification.json. Scripts: simulations/audit-competitive-remote.sql e simulations/test-competitive-remote-rollback.sql.

Não houve publicação de app/Edge, partida PvP remota, pagamento ou AAB. A disponibilidade do banco não deve ser confundida com publicação da interface e do motor.
## Cozy perpétuo habilitado em produção — 26/11/2026

O projeto King’s World Game10 (`wdmrdovkkrgzalnpqdxe`) recebeu as migrações 83–85. O ensaio transacional criou um Cozy no ritmo normal com prédios novos, fundação inicial, sem data de término e fora da lista pública. O ensaio foi revertido. A consulta posterior confirmou os objetos das migrações no banco remoto.

A implantação `dpl_31MBRe6ccttgxznVJknuSfHHLwCz` foi promovida para o endereço da API usado pelo AAB. Uma conta temporária autenticada enviou requisições com a origem do Android, recebeu `persistentPreview: true` no lobby e criou um Cozy com `persistent_cozy=true`, `season_mode=classic`, `city_buildings=true` e `ends_at=null`. Mundo, perfil e conta de QA foram removidos após o teste.
