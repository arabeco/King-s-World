# KingsWorld: como o app funciona (estado atual)

> **Escopo histórico:** o levantamento abaixo retrata o sistema legado em 28/10/2026. Para regras atuais e direção da Coroa, use [REGRAS_DO_JOGO.md](REGRAS_DO_JOGO.md); para o motor Cozy/v2, use [IMPLEMENTACAO_COZY.md](IMPLEMENTACAO_COZY.md). Não usar os trechos legados deste arquivo para reintroduzir Portal obrigatório ou fórmulas antigas.

> Levantado em 28/10/2026 lendo o código, as migrações e a história do git (branch `feat/servidor-fonte-verdade-tick`, commit `e63c220`). **Não rodei o app nem os smoke tests.** Quando algo mudar, atualize este arquivo. Ele substitui o README como visão geral.

## 1. O que é

- Jogo de estratégia para navegador, mobile-first, com **mundos persistentes e compartilhados**. Jogadores reais convivem com NPCs ("jogadores IA") que também constroem, expandem e atacam.
- **Temporadas com início e fim:** clássica (120 dias) e expressa (30 dias).
- **Monetização:** uma assinatura, `premium_monthly`, pela Google Play.
- **Android:** casca Capacitor que carrega o site da Vercel. Por isso a maior parte das mudanças chega ao app sem nova build do APK.

## 2. Stack

| Camada | Tecnologia |
|---|---|
| Web | Next.js 14.2 (App Router), React 18, TypeScript 5.8, Tailwind 3 |
| Backend | Supabase: Postgres com RLS, funções SQL (RPC), `pg_cron`, Auth (Google e e-mail/senha), Edge Functions (Deno) |
| Hospedagem web | Vercel |
| App Android | Capacitor 8 (`capacitor.config.ts` aponta `server.url` para a Vercel), `@capgo/native-purchases` |
| Simulações e testes | scripts Node `.mjs` em `simulations/`, Playwright para smoke de UI |

## 3. Mapa do repositório

- `app/`: rotas, páginas e API (seção 4).
- `components/`: interface. `world-shell.tsx` monta o mundo; `board/StrategicMap.tsx` é o mapa; `base/`, `sandbox/` e `premium-paywall-card.tsx` são telas específicas.
- `lib/`: regras e acesso a dados. Os principais: `world-data.ts` (monta o estado do mundo), `world-runtime.ts` (relógio do jogo), `imperial-state.ts` e `imperial-persistence.ts` (estado do jogador), `npc-fill.ts` (preenche o mundo com IA), `combat-engine.ts` (combate no cliente), `premium-config.ts`, `native-purchases-client.ts`, `dev-auth.ts`, `app-user.ts`, `supabase-*.ts`.
- `core/GameBalance.ts`: constantes de temporada (duração, calendário de eventos, teto de influência).
- `supabase/functions/`: Edge Functions `verify-google-play-purchase`, `delete-account` e `resolve-combat` (esta última não é usada, seção 13).
- `01_…` a `54_…` (`.sql`): migrações numeradas, aplicadas no SQL Editor do Supabase na ordem do número (seção 10).
- `docs/`: specs e planos (`docs/superpowers/`) e documentos de design.
- `simulations/`: simulador de temporada e smoke tests. Saídas em `simulations/output/`, `simulations/reports/` e `reports/`.
- `android/`: projeto Gradle do app. Hoje `versionCode 10` e `versionName 1.0.9`.
- `public/`: imagens, ícones e `sw.js`. É o `webDir` do Capacitor.
- `.next-build/` e `.next-dev/`: saídas de build, ignoradas pelo git.

## 4. Rotas

**Páginas**
- `/` redireciona para `/lobby`.
- `/login`, `/register`, `/forgot-password`, `/auth/callback`.
- `/lobby`: lista mundos, cria mundo e entra por código.
- `/profile` e `/premium`.
- `/world/[worldId]/…`: `base` (Cidades), `intelligence` (Comando, aba central), `board` (Mundo, mapa), `empire` (Império), `operations` (Operações), `report` (Relatório) e `guide` (Guia).

**API** (`app/api/`)
- `worlds`: `GET` lista; `create` (POST) cria; `join` (POST) entra por código; `alpha` (POST) cria ou garante os mundos de teste `alpha-classico` e `alpha-expresso`.
- `worlds/[worldId]`: `GET` devolve o payload do mundo (o cliente busca a cada 30 s); `attack` (POST) envia ordem de ataque; `imperial-state` (GET/PUT) guarda o estado do jogador; `runtime` (POST) inicia o mundo com `start_now` ou `schedule_midnight`; `participants/ai-fill` (POST) preenche com IA.
- `me/profile` (GET/PATCH), `me/entitlements` (GET), `me/delete-request` (POST).
- Só em dev e smoke: `dev-login`, `dev-smoke/…` e `dev-worlds/test`.

## 5. Fluxo do jogador

1. **Entrar.** Login pelo Supabase Auth (Google ou e-mail/senha; no Android, Google nativo). O `middleware.ts` protege `/lobby`, `/premium`, `/profile`, `/world` e `/api/worlds`.
2. **Lobby.** Cria um mundo (nome e modo normal ou expresso, com código de convite) ou entra por código. Os `alpha-*` são mundos de teste.
3. **Escolher o rei.** Os perfis ficam em `lib/king-profiles.ts` e a escolha é salva em `world_player_king_states`.
4. **Jogar.** A barra inferior tem quatro abas: Cidades, Comando, Mundo e Império. O Senado fica em Império. Ataques e exploração ficam no mapa (Mundo). Upgrades de prédio ficam em Cidades.
5. **Tempo.** O mundo só anda quando está `running`. A cada minuto o cron roda o tick (seção 7). O cliente recarrega o payload a cada 30 s.
6. **Fim.** Quando a temporada acaba, o mundo vira `finalized`, fica somente leitura e mostra o ranking final.

## 6. Quem manda no estado

| O quê | Quem decide hoje | Observação |
|---|---|---|
| Materiais e suprimentos | Servidor: âncora, taxa e capacidade, liquidados por `kw_settle_player` | O PUT do cliente ignora esses campos |
| Ataque | Servidor: `POST /attack` grava uma ordem em `world_player_map_orders`, que chega em 2 min; o tick resolve | ETA fixo de 2 min no código (`attack/route.ts`) |
| Combate | Servidor: `kw_resolve_attack` (SQL) | Ponto 4 da seção 13 |
| NPCs (crescer, atacar, heróis) | Servidor: `kw_npc_tick`, `kw_npc_decide_attacks` | |
| Cidades abandonadas | Servidor: `kw_abandoned_tick`, `kw_abandoned_replenish` | |
| Início do mundo | Servidor: `kw_activate_scheduled_worlds` | Ponto 3 da seção 13 |
| Premium | Servidor: Edge Function valida na Google Play e chama `grant_kw_entitlement` | |
| **Tropas, estruturas, estado da cidade, rei, exploração e snapshot do sandbox** | **Cliente.** O cliente envia o estado todo por `PUT /imperial-state` e o servidor grava como veio | Ponto 2 da seção 13 |

## 7. Tick e jobs agendados (`pg_cron`)

| Job | Frequência | O que faz |
|---|---|---|
| `kw-world-tick` | 1 min | Roda `kw_world_tick` em cada mundo `running`: cura heróis de NPC, liquida recursos de cada jogador vivo, roda o NPC (crescimento e decisão de ataque) e resolve as ordens que chegaram. |
| `kw-activate-worlds` | 1 min | Põe em `running` (dia 1) os mundos cujo `manual_start_at` já passou. |
| `kw-abandoned-grow` | 3 min | Evolui as cidades abandonadas. |
| `kw-abandoned-replenish` | 10 min | Repõe cidades abandonadas. |

Onde estão: `24_SQL_ANCHOR_RATE_TICK.sql` (job do tick), `46_SQL_ABANDONADAS_EVOLUEM.sql`, `50_SQL_REPOSICAO_ABANDONADAS.sql` e `53_SQL_RESPALHAR_MAPA.sql` (reposição), `51_SQL_START_GATE.sql` (início). A versão atual de `kw_world_tick` é a de `33_SQL_NPC_CONQUISTA_HEROI.sql`.

Mundo `open` é "aguardando início": congelado, sem tick. O design está no cabeçalho do `51_SQL_START_GATE.sql`.

## 8. Combate

- Um ataque vira uma ordem com as tropas enviadas, o alvo e `arrival_at = agora + 2 min`.
- Quando a ordem chega, `kw_resolve_arrived_orders` a resolve, e ataques passam por `kw_resolve_attack`: combate, perdas, saque e conquista. Cidade abandonada tem um ramo próprio de conquista por combate.
- O mesmo motor existe em TypeScript (`lib/combat-engine.ts`, usado no mapa como visual) e em SQL (o que vale). Não há teste de paridade entre as duas versões.

## 9. Regras de temporada (`core/GameBalance.ts`)

- **Influência:** teto de 2500, feito de cinco áreas: Infraestrutura 1000, Governo 500, Militar 400, Sociedade 300 e Legado 300. O alvo para desafiar o Portal é 1500.
- **Calendário** (temporada de 120 dias): pacto no dia 30, câmara no 60, mandato do Portal no 65, pressão do Portal no 70, êxodo final no 91 e pico da horda no 110.
- **Ameaças:** ondas em cerca de 17%, 33%, 50%, 67%, 82% e 92% do tempo, com intensidade crescente até o pico.
- **Tempo:** um dia de jogo equivale a 24 h reais (`lib/world-runtime.ts`). A data exibida parte de 01/01/2026, 12:00 UTC.
- **Expressa:** 30 dias e `speed_multiplier` 4. Os mundos criados pelo lobby e o `alpha-expresso` usam o mesmo valor.

## 10. Banco de dados

- **Ordem de aplicação:** `03_SUPABASE_SCHEMA.sql` (schema base), depois `05`, depois `10` (consolidação), e então `11` em diante, na ordem numérica.
- **Holds:** `06`, `07`, `08` e `09` são holds. O `10` diz que consolida os holds 05 a 09, então confira o que falta antes de rodar qualquer um deles.
- **Numeração:** há duas migrações `22` e duas `23`, e faltam os números `38` e `52`.
- **Não há registro no repo das migrações já aplicadas no banco.** Para conferir: tabelas em `information_schema.tables`, jobs em `select * from cron.job;`.
- **Tabelas principais:** `worlds`, `world_players` (inclui NPCs com `is_ai`), `villages`, `map_tiles`, `map_sites`, `world_player_imperial_states` (recursos, tropas e sandbox), `village_structure_states`, `village_city_states`, `world_player_king_states`, `world_player_exploration_states`, `world_player_map_orders`, `user_entitlements`, `reports` e `audit_events`.
- **RLS:** ligado nas tabelas do jogo (27 `enable row level security` em `23_SQL_FECHAR_RLS_TABELAS.sql`). O servidor usa a chave secreta (`SUPABASE_SECRET_KEY`), que ignora RLS.

## 11. Premium

1. O paywall (`components/premium-paywall-card.tsx`) abre a compra nativa por `lib/native-purchases-client.ts`.
2. O app chama a Edge Function `verify-google-play-purchase`.
3. A função valida a assinatura na Google Play Developer API (`subscriptionsv2`) e exige `SUBSCRIPTION_STATE_ACTIVE`.
4. Ela chama a RPC `grant_kw_entitlement`, que grava em `user_entitlements`.
5. O cliente lê `GET /api/me/entitlements`.

Os segredos (`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` e `GOOGLE_PLAY_PACKAGE_NAME`) ficam nos secrets da Supabase. A exclusão de conta é a Edge Function `delete-account`, chamada pela tela de perfil.

## 12. Autenticação e modo dev

- `requireAuthenticatedAppUser()` (`lib/app-user.ts`) é o gate das rotas de API.
- O modo dev (`lib/dev-auth.ts`) liga quando `NODE_ENV !== 'production'` **ou** `KW_SMOKE=1`. Ponto 1 da seção 13.

## 13. Pontos de atenção

Verificados no código, sem teste de execução. Nenhum foi corrigido ainda.

1. **Modo dev e produção.** Com `KW_SMOKE=1`, qualquer requisição sem login vira o usuário dev `"1"` (`lib/app-user.ts:94`). O middleware também aceita o header `x-kw-smoke: 1` (`middleware.ts:27-28`). Confirme que `KW_SMOKE` não está setado na Vercel.
2. **O cliente grava tropas e estruturas.** O `PUT /imperial-state` grava `militia`, `shooters`, `scouts` e `machinery` como vieram (`imperial-state/route.ts:889-898`), além de estrutura, cidade, rei e exploração. O ataque limita o envio pelas contagens gravadas (`attack/route.ts:61-74`). Dá para inflar o exército pela API. Só materiais e suprimentos estão protegidos. Para mundo online, tropas e estrutura precisam ser autoritativas no servidor.
3. **Agendar início pode não ativar o mundo.** `POST /runtime` com `schedule_midnight` (`runtime/route.ts:68-77`) grava `status: open` e `starts_at`, mas não `manual_start_at`. O cron `kw-activate-worlds` só ativa mundos com `manual_start_at`. Quem define esse campo é `kw_begin_world`, e nenhum código do app a chama. Com `status` em `open`, o tick não roda. A leitura do mundo considera iniciado quando `starts_at` passa (`lib/world-data.ts:260-262`), então a tela pode mostrar o mundo andando sem tick. Para conferir: `select slug, status, starts_at, manual_start_at from worlds;`.
4. **Combate em duas versões.** `StrategicMap.tsx` roda `processKingsWorldCombat` (perto da linha 1047) como visual e, em paralelo, manda a ordem real para `/attack` (perto da linha 2957). O resultado mostrado pode diferir do servidor.
5. **`resolve-combat` não é usada.** Nada no repo a chama, e não há job no SQL que faça a chamada HTTP. O combate roda em SQL. O comentário no topo do arquivo diz que o `pg_cron` a chama, e isso está errado. Remover ou marcar como legado.
6. **O modo "120 dias em 1 dia" não existe no código.** `docs/REALTIME_TESTING_120D_IN_1D.md` e `.env.example` citam `KINGSWORLD_RUNTIME_GAME_DAY_MS`. Nenhum código lê essa variável, e `world-runtime.ts` usa 24 h fixas. O `simulations/smoke-season.mjs` (linha 131) exige que `world-data.ts` a referencie, então esse check deve falhar.
7. **Migrações sem registro.** Duplicatas `22` e `23`, lacunas `38` e `52` e holds `06` a `09`. Ver seção 10.

## 14. Documentação existente

| Arquivo | Último commit que mexeu | Situação |
|---|---|---|
| `README.md` | 17/04 | **Defasado.** Descreve o scaffold com mocks e os "próximos passos" (auth, Supabase), que já foram feitos. |
| `status.md` | conteúdo de 30/05 | **Defasado.** Checklist de lançamento. Cita `king-s-world-indol.vercel.app`, mas o código usa `king-s-world-three.vercel.app`. |
| `progresso.md` | 30/05 | **Defasado.** Diz "Nível 8 em andamento"; o estado atual está bem mais avançado. |
| `docs/superpowers/specs/2026-06-01-online-mundo-arquitetura.md` | 01/06 | **Defasado.** Diz que não há tick nem NPC no servidor. Hoje há (migrações 24 a 54). Serve como histórico da decisão. |
| `docs/superpowers/specs/` e `plans/` (junho) | 01 a 07/06 | Atuais por feature (tick, NPCs, abandonadas, criar mundo, login nativo). Não têm índice. |
| `docs/REALTIME_TESTING_120D_IN_1D.md` | 17/04 | **Defasado.** Ver ponto 6 da seção 13. |
| `docs/CICLO_SOBERANIA_ATUAL.md` | conteúdo de 08/03/2026 | **Defasado.** O nome diz "atual", mas o conteúdo é de março. |
| `KINGSWORLD.txt` e `01` a `04` (`.txt`) | 17/04 | Documentos de design e MVP de abril. Servem para entender a intenção, não o estado atual. |
| `tutorial e manual.md` | 26/04 | Manual de jogo. Não foi conferido com o código. |
| `03_SUPABASE_SCHEMA.sql` | 17/04 | Schema base. Foi estendido pelas migrações 05 a 54. |

Este arquivo é a visão geral atual. Os specs de junho continuam valendo para cada feature.

## 15. Rodar, testar e publicar

- **Instalar e rodar:** `npm install` e `npm run dev`. No PowerShell, o `npm` pode ser bloqueado pela execution policy. Nesse caso use `cmd /c npm ...`, como o README já sugere.
- **Variáveis** (`.env.local`, com os nomes de `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`. Não commitar `.env.local`.
- **Testes:** `npm run typecheck`, `npm run smoke:level5` a `smoke:level8`, `smoke:world:create`, `smoke:season` e `smoke:campaign`. Simulação: `npm run sim:season` e `npm run sim:super-world`.
- **Publicar a web:** deploy na Vercel. O app Android carrega essa URL.
- **Build Android:** `npm run android:sync:prod` e depois `npx cap open android`, ou `gradlew bundleRelease` (precisa de JDK 11 ou superior; o JBR do Android Studio serve). Antes de cada AAB, suba o `versionCode` em `android/app/build.gradle`.
- **Edge Functions:** `npx supabase functions deploy <nome> --project-ref <ref>`. Os secrets ficam na Supabase.
