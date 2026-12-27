# Militar — exército das cidades

## Direção aprovada por Afonso

Militar deve ter como centro formar e manter um exército a partir da população. Expedições são uma atividade secundária. Afonso pediu refazer a área com botões bonitos e um fluxo simples.

## O que está implementado

A entrada Militar abre **Seu exército**, com quantidade de militares, treinados, recrutas e manutenção por hora. As abas são **Exército**, **Defesas** e **Missões**. Cada cidade tem sua guarnição; o jogador escolhe a cidade e confirma a ordem. As expedições ficam numa seção recolhida dentro de Missões.

Moradores recrutados continuam na população da cidade e deixam o conjunto de civis disponíveis. Não se subtrai população para depois adicioná-la outra vez. O recrutamento usa números agregados, sem convocar automaticamente os personagens de interesse da biblioteca.

São ordens distintas: recrutar, treinar, enviar patrulha e dispensar do serviço. Também é possível cancelar um treinamento ou recolher uma patrulha sem recompensa. A saída permite recuperar a economia quando faltar alimento, ouro ou ligação com a Capital.

Em Defesas, cada cidade mostra torre e quartel. Os botões levam ao fluxo de construção existente para a cidade escolhida. O Quartel exige o nível definido no catálogo, atualmente Nobre.

## Regras iniciais de balanceamento

| Regra | Valor |
| --- | --- |
| Guarda local sem Quartel | Até 2 militares |
| Guarnição com Quartel | Até 8 militares |
| Fração máxima recrutada | 40% da população, arredondada para baixo |
| Civis preservados | Pelo menos 4 |
| Recrutar um morador | 2 materiais + 2 ouro |
| Treinar um recruta | 1 material + 1 ouro |
| Treinamento | 8 h, menos 0,5 h por ponto de Comando do governador |
| Manutenção adicional por militar | 0,12 alimento/h + 0,08 ouro/h |
| Trabalho civil | Multiplicador 1 − 0,5 × fração de militares, com fração limitada a 40% |
| Patrulha | 1 alimento por soldado enviado |
| Duração da patrulha | Máximo entre 4 h e 9 − quantidade de soldados |
| Retorno da patrulha | Um relatório; satisfação + mínimo entre 4 e quantidade + 1, limitada a 96 |
| Dispensa | Libera manutenção e trabalho civil; não reembolsa equipamento |
| Cancelar/recolher | Não reembolsa preparo e não gera relatório de patrulha |

Os limites são parâmetros iniciais, não pilares imutáveis. A população pode continuar crescendo além deles. Cidades de oito moradores, por exemplo, conseguem uma guarda local de dois; com Quartel e população 20, podem manter oito.

Recrutas não contam como soldados treinados. Treinamento e patrulha são processados pelo mesmo avanço de tempo da economia. No offline, o jogador avança oito horas. No online, usam as horas reais do servidor. As ordens esperam diante de uma escolha de expedição conforme o fluxo anterior.

Sem alimentos, ouro ou conexão, treinamento e retorno da patrulha aguardam provisões. Os moradores não desaparecem nem viram dívida automática. É possível cancelar/recolher e dispensar mesmo com a cidade desconectada. A população continua consumindo sua alimentação normal; o alimento militar é uma parcela adicional. O soldo não recebe o desconto aplicado à renda quando há escassez.

Um toque duplo na confirmação não executa duas ordens. A fila compartilhada também deduplica ordens idênticas pendentes, e a função remota conserva os recibos idempotentes.

## Influência militar — até 500

| Parcela | Regra | Teto |
| --- | --- | --- |
| Defesa | Torre: 10 por cidade ligada. Quartel: 20 por cidade ligada | 150 |
| Soldados treinados | 5 por soldado treinado, até oito contados por cidade | 200 |
| Prontidão e abastecimento | 2,5 por treinado abastecido, até oito por cidade ligada | 100 |
| Patrulhas | 10 por relatório de patrulha de cidades ligadas | 50 |

Os valores são somados e arredondados para baixo por parcela. Cinco cidades com torre e Quartel, oito treinados em cada uma, provisões e pelo menos cinco relatórios chegam a 500. A simulação de cinco cidades com obras reais foi atualizada e continua chegando a **2.500 nas cinco influências**.

Preparar batedores/guardas/cavaleiros para aventuras e concluir expedições deixa de somar influência militar. As descobertas continuam no Livro e nas regras de Legado existentes. Os destacamentos de expedição antigos são preservados como conteúdo de aventura, separado da nova guarnição agregada. Ainda não representam uma reserva de soldados retirada da guarnição.

Não foram implementados combate entre jogadores, conquistas automáticas, baixas, movimentação de exércitos no mapa, pesquisa militar ou tipos de tropa dentro da guarnição. Não exibir controles que prometam esses sistemas. A base agora tem população, custo, formação, ocupação e manutenção para ampliá-los depois.

## Partidas anteriores

O campo opcional `campaign.army` é um registro por cidade. Uma partida anterior começa com guarnições vazias; população, construções, heróis, tropas de expedição e descobertas são preservados.

A influência é uma projeção da realidade atual. A parcela Militar pode cair ao passar da regra antiga de destacamentos/descobertas para a nova de exército. **O patamar de reino já conquistado não é rebaixado**, e nenhuma construção é demolida.

Leitura de saves valida cidades, quantidades, tarefas e datas. Operações no servidor derivam a população e os prédios da partida aceita, sem confiar em capacidade enviada pelo cliente.

## Arquivos para continuar

- `native-app/prototype/army.ts`: dados, leitura de save, capacidade, custo, duração, validação, aplicação de ordens e conclusão das tarefas.
- `ArmyPanel.tsx` e `army.css`: três abas, guarnições, ordens com confirmação e acesso às aventuras secundárias.
- `campaign.ts`: manutenção, redução do trabalho civil, avanço temporal e pontuação militar.
- `valeEconomy.ts`: intenção autoritativa `army`.
- `sharedValleyReign.ts` e `useSharedReign.ts`: ação permitida, fila, projeção e deduplicação.
- `ReignHome.tsx`, `RealmRooms.tsx` e `Imperio.tsx`: integração das ações, cidades e construções.

Sempre regenerar os motores com `scripts/build-vale-pilot.mjs` e `scripts/build-vale-cooperation.mjs` antes de publicar as funções.

## Verificação

PASS testes locais de capacidade e recursos, população sem duplicação, produção e manutenção, treinamento por Comando e por turno, patrulha, falta de provisões, cidade desconectada, cancelamento, dispensa, save e influência.

PASS interface em 1356×610, 844×390, 568×320 e 390×844: recrutamento com toque duplo, treinamento, cancelamento, patrulha, recolhimento, defesa, aventuras recolhidas, dispensa e recarga.

PASS fixture autenticada com duas identidades: fila sem rede, resposta perdida após aceite, reenvio com o mesmo identificador, limite autoritativo, treinamento e patrulha processados no backend isolado, privacidade e recarga.

O Supabase foi pausado quando Afonso pediu, e retomado quando ele informou que havia feito login. As funções novas foram publicadas. O teste remoto específico usa duas contas temporárias, um mundo privado e a interface local. Recrutamento, custo único, população, limite, treinamento, patrulha, dispensa e recarga foram confirmados no servidor real. Somente o relógio do mundo exclusivo de QA é acelerado para testar os tempos. Mundo e contas são removidos no fim. Evidências em `reports/kw-exercito/live/`.

Comandos:

```powershell
npm.cmd run typecheck
node simulations/verificar-exercito.mjs
node simulations/verificar-exercito-ui.mjs
node simulations/verificar-cidades-aparencia.mjs
node simulations/test-influencia-vale.mjs
node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:6262 reports/kw-exercito/online-exercito --candidata --aab-local --army
node simulations/verificar-vale-live-exercito.mjs http://127.0.0.1:6262
```

O último comando usa Supabase real e requer a sessão autorizada. Não tratá-lo como teste local.


## Artefato e publicação

O conjunto está no [AAB 1.1.17, código 35](REINADO_AAB_1_1_17.md), com teste também dos arquivos empacotados. O documento de entrega registra hashes, funções remotas e limitações.
