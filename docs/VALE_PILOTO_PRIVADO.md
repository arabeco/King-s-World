# Piloto privado do Vale Compartilhado

## Estado da entrega

O piloto abre em `/vale-piloto.html` e utiliza contas Supabase, um esquema próprio e a função Edge `vale-pilot`. A campanha principal, os salvamentos atuais e suas tabelas de cooperação ficaram fora da migração. O build web separado está em `native-app/dist-vale-pilot`.

| Fluxo | Evidência |
| --- | --- |
| Geografia, capacidade e corredor | 25 sementes no teste de demonstração, com 50 cidades de 440 lotes, sem sobreposição ou peças sobre a água. Menor corredor medido de 7,76 células. |
| Criar, convidar e ingressar | Duas sessões isoladas no Chromium usando a função Edge real e PGlite local, com autenticação simulada. Convite individual, validade de dois dias, capacidade e recusa de quem não é membro. |
| Construir e editar | Intenções validadas pela lógica econômica existente, com regras geográficas do mundo. A suíte cobre construir, girar, abrir rua, fundar, designar governadora e negar edições em terras alheias. |
| Atualização do vizinho e reconexão | Sessões diferentes no mesmo mundo. A automação verificou chegada de construções, resposta incremental, persistência após recarregar e fila local após perda e retorno da rede. |
| Troca e ligação | Proposta, aceite, recusa e cancelamento com estados persistidos. A transação debita e credita as duas partes. Repetir o aceite mantém o resultado. Ligação territorial fica pública no mapa só depois do aceite da outra parte. |
| Privacidade | Tesouro, economia e governança ficam no próprio checkpoint e fora das projeções dos vizinhos. A função verifica a identidade com Auth. RPCs de gravação e tabelas não são acessíveis pelo papel autenticado. |
| Publicação e duas contas reais | Pendente. O CLI atual só lista GOL1.0. A consulta direta ao projeto vinculado do King's World retornou 403. Nenhuma migração ou função foi publicada. |
| Android físico | Pendente. Nenhum APK foi gerado. |

## Vale e cidades

O mapa único passou a **520 × 300 células**, aproximadamente **35,8 vezes** a área do Vale original de 66 × 66. Todas as cidades reservam o mesmo círculo e têm **440 lotes completos**. A capital mantém o Castelo Real e as funções políticas que a distinguem. Cada império pode manter uma capital e quatro cidades adicionais.

O rio e os lagos são derivados da semente. Reservas invisíveis usam distância aos centros das dez regiões de ingresso, afastamento das bordas, margens de água e corredores. O gerador verifica a capacidade das dez vagas antes de criar um mundo. A capital recebe um sítio inicial. Em seguida, o jogador pode escolher qualquer célula inteira válida na própria região. A fundação é recusada quando impede que o império mantenha cinco cidades ou quando corta uma ligação existente. As posições de referência do atlas de demonstração são escolhidas por distância, relevo visual de vegetação e proximidade da água. O formato do mapa ainda favorece dois lados do rio.

A demonstração separada de dez soberanos desenha **5.220 edifícios representativos**, nos lotes reais, com uma distribuição de densidade experimental. No Chromium headless, viewport de 1280 × 720 e DPR 1, movimentos curtos ficaram em cerca de 60 FPS nas três escalas, com P95 de 16,8–16,9 ms. A passagem de Aurora a Monte Azul ficou em **52,6 FPS**, P95 de **33,4 ms**. Esse benchmark exercita o cenário local cheio e não mede rede ou o piloto em produção.

## Persistência e consistência

- A semente, a versão, o modo e as vagas ficam em `vale_pilot.worlds`. Membros possuem chave mundo × conta, vaga estável e checkpoint privado. O piloto oferece mundos individuais e privados de até três soberanos pela interface. As estruturas reservam até dez vagas. O ingresso público continua desabilitado.
- As revisões privadas protegem comandos de construção e o comércio. Os recibos de operação tornam a retomada segura quando uma solicitação de edição foi confirmada pelo servidor, mas ainda está na fila do cliente.
- As regiões de 24 × 24 têm versões independentes. A câmera mantém um cache, pede regiões antecipadamente ao aproximar e solicita apenas as que mudaram. A atualização acontece por consulta periódica e após mover a câmera, sem mudar de página. Se os detalhes ainda não chegaram, a silhueta da cidade permanece visível. O zoom sobrepõe o resumo aos detalhes durante parte da aproximação.
- A rota aprovada fica em coordenadas globais. O servidor deriva o traçado e as travessias a partir da geografia, rejeita interseções com cidades e refaz a operação quando o mapa mudou antes da confirmação. Nesta versão, o acordo abre ligação sem débito e as pontes usam representação simplificada. A rede interna do império continua participando da economia e da ascensão.
- Os comandos reaproveitam economia, catálogo, etapas funcionais e luxo. A tela experimental cobre mapa, construção, fundação, diplomacia, governo e ascensão. O catálogo, a governança e o restante das telas da campanha seguem disponíveis na campanha. Paridade de interface, ligações territoriais de traçado livre, expedições pela UI do piloto e alianças internas no piloto ficaram para uma rodada posterior.

## Como reproduzir

Execute no checkout do jogo:

```powershell
node scripts/build-vale-pilot.mjs
node simulations/test-vale-pilot.mjs
npm run typecheck
npx --no-install vite build --config native-app/vite.pilot.config.mjs
```

Para rodar a prova de duas sessões localmente, inicie o Vite com o domínio de teste interceptado pelo Playwright. Nenhuma credencial real é usada neste teste:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = "https://vale-pilot-fixture.invalid"
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "pilot-browser-fixture"
npm run app:dev -- --port 5196 --strictPort
```

Em outro terminal, execute:

```powershell
node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:5196
node scripts/test-vale-shared-world.mjs http://127.0.0.1:5196
```

Para publicar, o mantenedor com acesso ao projeto certo aplica somente `94_SQL_VALE_PILOTO_COMPARTILHADO.sql`, gera `pilot.generated.mjs`, publica a função `vale-pilot` e disponibiliza o build estático com o URL e a chave pública desse mesmo projeto. Use convite novo e duas contas de teste autorizadas. Valide visita após recarregar, permissão de edição, reconexão, trocas e ligação aprovada antes de convidar mais pessoas.

