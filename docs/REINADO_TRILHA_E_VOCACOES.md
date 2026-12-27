# Reinado — trilha, desafio e vocações

Implementação local e motores compartilhados prontos. **Publicação no Supabase PENDENTE por pedido de Afonso**, após a tentativa de `vale-pilot` retornar 403. Não repetir publicação até ele retomar. Nenhuma destas mudanças foi publicada na web, no Play ou em um novo AAB. A entrega Android anterior permanece 1.1.17/code35.

## O que mudou e por quê

A entrada agora oferece até três próximos objetivos em cards, com motivo, progresso real e ação direta. A trilha completa mostra Capital → caravana → nova cidade → Próspero, Nobre, Real e Imperial. Ações livres continuam acessíveis. Não há moeda de XP, recompensas duplicáveis ou pontos extras por clicar em checkmarks: os objetivos consultam os próprios dados do jogo. A ascensão continua manual; melhorar as casas continua sendo uma ação no edifício existente.

A revisão pelo olhar de um iniciante acrescentou uma camada de atenção: comida em déficit, estradas quebradas, moradias lotadas e tropas sem provisões aparecem antes dos objetivos de expansão. A história atual entra com o título e as pessoas da partida, sem duplicar o card de conselho. Os retratos dos conselheiros e as imagens das construções usam os assets existentes. Os títulos dizem o que fazer; as vocações dizem para que servem, em vez de repetir apenas nomes de categorias.

A preparação confere também a capacidade máxima de estoque. Se o custo com as reservas não couber, mostra o edifício necessário (celeiro/armazém/banco) e um atalho para construí-lo, evitando deixar o jogador esperando por um número que o estoque não alcança.

A segunda cidade deixou de custar os antigos 24 alimentos/48 materiais. Fundar exige preparar uma rede capaz de sustentá-la, sem exigir ascensão para Próspero:

- Capital com 16 vagas, pelo menos 12 moradores e 7 civis disponíveis; três civis partem, pelo menos quatro ficam.
- Governador, água e uma decisão atendida; saldo de ao menos 2 alimentos/h na rede conectada.
- Todas as cidades ligadas. Para expansões seguintes, povoados anteriores precisam de governador, água e seis moradores.
- Pagar a caravana preservando as reservas configuradas no Tesouro. Os três moradores são transferidos da Capital, sem criar população do nada.

| Cidade a fundar | Alimentos | Materiais | Ouro |
|---|---:|---:|---:|
| Segunda | 80 | 120 | 60 |
| Terceira | 100 | 155 | 80 |
| Quarta | 120 | 190 | 100 |
| Quinta | 140 | 225 | 120 |

O limite do Reinado continua cinco cidades contando a Capital. A preparação explica os requisitos e oferece atalhos para resolver cada falta. Há escolha visual de vocação na preparação e na confirmação da cidade. A especialização pode ficar para depois; depois de escolhida, continua permanente.

## Vocações e limites

Todas as cidades mantêm acesso a moradia e serviços básicos, respeitando o desbloqueio por nobreza. Obras da vocação têm o desconto existente de 20% em materiais. Os cards mostram cena, função, bônus, competência indicada e os limites destacados. O catálogo mostra uso/limite por família e marca as obras da vocação.

| Família | Capital | Neutra e base | Metrópole | Celeiro | Bastião | Posto Avançado |
|---|---:|---:|---:|---:|---:|---:|
| Moradias rurais, urbanas e nobres juntas | 16 | 8 | 16 | 8 | 8 | 8 |
| Fazendas e pomares juntos | 8 | 4 | 4 | 12 | 4 | 4 |
| Moinhos | 2 | 1 | 1 | 3 | 1 | 1 |
| Celeiros | 2 | 1 | 1 | 3 | 1 | 1 |
| Mercados e bancas juntos | 4 | 2 | 6 | 2 | 2 | 2 |
| Bancos | 2 | 1 | 3 | 1 | 1 | 1 |
| Forjas e guildas juntas | 4 | 2 | 2 | 2 | 5 | 3 |
| Armazéns | 2 | 1 | 1 | 1 | 4 | 1 |
| Pedreiras | 2 | 1 | 1 | 1 | 3 | 1 |
| Quartel / torre | 1 cada | 1 cada | 1 cada | 1 cada | 1 cada | 1 cada |

Só as famílias acima têm cotas novas. Serviços e decoração não ganharam limites arbitrários. Um quartel e uma torre já ativam seus efeitos funcionais; não incentivamos construir cópias sem benefício. O Posto Avançado comporta até **12 soldados com quartel**, contra 8 nas demais cidades. O limite civil de 40% da população e quatro civis restantes continua valendo. Sem quartel, a guarda continua limitada a dois. Não foi implementado combate novo.

- **Celeiro / Abastecimento:** alimentação da rede, colheita +20% e afinidade do herói existente.
- **Metrópole / Comércio:** famílias e comércio, quatro vagas extras e afinidade de ouro existente.
- **Bastião / Ofícios:** materiais, capacidade de reserva +45 e afinidade de produção existente.
- **Posto Avançado / Comando:** tropas, patrulhas e apoio às viagens; mantém o bônus de duração/rações das expedições.

Partidas antigas não sofrem demolição, alteração de tipo nem retirada de população retroativa. Uma cidade acima de uma cota mantém suas obras e seus efeitos. Novas construções dessa família ficam bloqueadas; é possível melhorar as obras e reposicioná-las dentro da mesma cidade. Mover para outra cidade respeita o limite do destino. Variantes compartilham contagem, evitando contornar a cota.

## Onde mexer depois

| Arquivo | Responsabilidade |
|---|---|
| `native-app/prototype/cityType.ts` | `cityDistricts`, cotas, contagem por família, vocações, desconto |
| `native-app/prototype/campaign.ts` | `foundationCostFor`, `foundationQuote`, `foundationResidents`, economia/influência |
| `native-app/prototype/progression.ts` | Capítulos e objetivos derivados do estado; sem recompensas independentes |
| `native-app/prototype/ProgressionTrail.tsx` e `progression.css` | Cards, trilha completa, ações livres e responsividade |
| `native-app/prototype/ExpansionPanel.tsx` | Preparação, custos, escolha do tipo e atalhos |
| `native-app/prototype/TownSpecialty.tsx` | Cards visuais de escolha de vocação |
| `native-app/prototype/RealmCatalog.tsx` e `Imperio.tsx` | Uso/limite, prévia, construção manual/automática e fundação local |
| `native-app/prototype/valeEconomy.ts` e `sharedValleyReign.ts` | Validação autoritativa dos mesmos limites, custos e transferência |
| `native-app/prototype/army.ts` e `ArmyPanel.tsx` | Capacidade militar e apresentação do Posto Avançado |

Os motores Edge são gerados por `node scripts/build-vale-pilot.mjs` e `node scripts/build-vale-cooperation.mjs`; não editar seus arquivos gerados à mão. Uma próxima publicação precisa levar os dois motores junto com o cliente correspondente.

## Verificação

PASS:

- `npm run typecheck`.
- `node simulations/test-trilha-vocacoes.mjs`: bloqueio de fundação precoce, reservas, custo crescente, fundação em Rústico, transferência de população, vocação, cota no comando compartilhado sem débito e capacidade militar, persistência de 12 soldados, prioridades de cuidado, falta de capacidade de estoque e movimentação/melhoria em cidades antigas acima das cotas.
- `node simulations/verificar-trilha-vocacoes-ui.mjs`: 1356×610, 844×390, 568×320 e 390×844; trilha visível, preparação bloqueada quando incompleta, seleção de Celeiro card levando à construção real e segunda cidade fundada pela interface, com vocação, custo e transferência de três moradores conferidos.
- `node scripts/test-vale-geografia.mjs`: 16 mapas, fundação após preparação explícita da fixture, pontes e pintura.
- `node simulations/test-vale-pilot.mjs`: duas contas no serviço/PGlite, recusa antes da preparação, fundação, persistência, permissões, revisão e cooperação.
- `node simulations/test-influencia-vale.mjs` e `node simulations/verificar-cidades-aparencia.mjs`: cinco áreas de 500 com cinco cidades, inclusive composição física dentro das cotas. População madura, feitos e descobertas são pré-condições fornecidas; não é prova de duração de uma partida completa.
- `node simulations/verificar-exercito.mjs`, `node simulations/verificar-exercito-ui.mjs` e `node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:6262 reports/kw-trilha/online-fixture --candidata --army`: interface solo e duas contas em fixture, fila offline, idempotência, treino, patrulha, privacidade e recarga.
- Build Vite de produção da candidata; arquivos locais em `reports/kw-trilha/web`. O mesmo teste de interface e fundação passou contra os arquivos compilados, servidos localmente em 6360; resultados em `reports/kw-trilha/compiled`.

PENDENTE: Supabase real, publicação web, novo AAB/dispositivo/Play e playtest humano de longo prazo. Não confundir o multiplayer em fixture com produção. O balanceamento é uma primeira calibração: observar o tempo até a segunda cidade, gastos que mais confundem e compreensão das quatro vocações antes de ampliar a biblioteca.

## Plano de continuidade

1. Concluído: objetivos com ação e razão para construir.
2. Concluído: expansão preparada, custo crescente e colonos transferidos.
3. Concluído: escolha visual de vocações, cotas visíveis e regras compartilhadas.
4. Retomar somente quando autorizado: publicar ambos os motores; testar com duas contas temporárias e mundo exclusivo; conferir persistência, gastos únicos, cotas, família de variantes e limpeza das contas de QA.
5. Fazer playtest com pessoa iniciando do zero, observando também a espera em tempo real; calibrar preços sem criar bloqueio por nobreza para a segunda cidade.
6. Depois de servidor e cliente compatíveis: gerar novo Android, verificar pacote/assinatura/conteúdo e testar em aparelho. Preservar os [pilares](REINADO_PILARES.md).

## Prints atuais

![Trilha na entrada](reinado-prints/trilha-vocacoes.png)

![Escolha visual de vocação](reinado-prints/escolha-vocacao.png)

![Preparação em paisagem compacta](reinado-prints/preparacao-expansao.png)
