# MVP Cozy: fechamento de Infraestrutura e Conselho

01/11/2026. Continuação de `MVP_EXPRESSO_30.md`; o checkpoint anterior permanece como histórico. Escopo: Expresso Cozy local de 30 dias, início zero, cinco áreas /500, objetivo 1500. Sem mudanças em mapa, Supabase remoto, publicação ou AAB.

## Regras mantidas para novos mundos

**Obras:** custo `arredondar(150 × 1,36^nível atual)`. A curva anterior, 1,42, permanece nos perfis existentes. Nos cinco setores de uma cidade que parte do nível 1, os nove avanços até 10 passam de 56.985 para 42.260 materiais no total. As primeiras obras continuam próximas do custo anterior; o alívio maior fica nas etapas avançadas. Não altera produção, duração, teto ou pontos concedidos por obra. Heróis, tropas, pesquisas e Maravilhas conservam seus custos.

**Conselho:** três fontes somam até 500: **decretos 160, decisões locais 140 e administração estável 200**. Mérito-base por episódio: decreto 4, local 6, estável 8; no Expresso econômico multiplica por quatro após o amortecimento local pela raiz do número de cidades. Cada episódio é reconhecido uma vez. A estabilidade atual das cidades continua multiplicando o mérito para determinar a influência atual.

Um decreto dá mérito por ganho real de confiança, descontando dano autoprovocado, ou por administração saudável comprovada: reino com confiança de pelo menos 70, sem dívida de dano social, e uma cidade cuidada há pelo menos seis dias. Confiança inicial, sozinha, não dá mérito. Um rei não precisa provocar crises para ser reconhecido; a entrega dos materiais anunciados continua normal. A parcela de constância exige cuidado real seguido de seis dias com confiança suficiente. Uma verificação diária abaixo de 60 ou dano social autoprovocado interrompe o prazo; recuperar no último instante não recupera o tempo anterior. O novo cuidado inicia outro prazo. Um reino inicialmente feliz continua começando com zero pontos.

Todos os parâmetros ficam gravados por mundo. Perfis anteriores conservam curva de obras, créditos, limites e contrato de estabilidade. Não recalcular partidas em andamento.

## Como o teste foi melhorado

- Comparação principal: seis políticas, três participantes por mundo, cenários independente, torre, aliança e aliança com torre; também há dois casuais e um diário juntos.
- Grupo misto: cinco especialistas diferentes versus cinco equilibrados, nos mesmos lugares e calendários.
- Comparação controlada: apenas um dos cinco troca de equilibrado para Infraestrutura ou Conselho. Os outros quatro mantêm a política equilibrada. Isso separa a escolha individual da mudança de todo o grupo.
- Recursos iniciais normais; ações, custos, filas, combate e liquidação são os mesmos do servidor. Nenhum foco existe como classe ou bônus especial no jogo.
- O bot de Infraestrutura reserva parte do orçamento normal de decisões para cuidados locais, prepara uma margem defensiva e prefere consolidar até seis cidades. É uma estratégia de teste, não um limite de cidades do jogador. Continua priorizando obras em aproximadamente metade das decisões; não recebe ações extras.

O diagnóstico anterior misturava duas coisas: custo alto das últimas obras e uma política de construção que sacrificava os outros sistemas. Ambos foram tratados. A primeira tentativa de exigir apenas decretos úteis não bastou para o Conselho; a distribuição do mérito também passou a valorizar o cuidado continuado.

## Evidência final

Candidatas intermediárias ficam separadas e não contam como trajetórias do modelo mantido. Estas são trajetórias pareadas/correlacionadas de bots, não observações humanas independentes ou estimativa da taxa populacional de vitória.

## Critério de entrega

O objetivo deste lote é retirar a desvantagem sistemática observada de Infraestrutura e a vantagem fácil de Conselho nas baterias atuais, preservando ganho por especialização. Diferenças de amostra, vantagens de contexto e estratégias humanas ainda desconhecidas não justificam forçar pontuações iguais. Sinalizamos diferenças médias acima de 100 nos pares para investigação, sem transformar esse corte em prova matemática de justiça.

Fechamento técnico exige motor, perfis históricos, custos/previsões/cancelamentos, navegador móvel e persistência local passando. O MVP local para playtest é separado de lançamento: aparelho físico, observação humana, publicação e AAB têm checkpoints próprios.

### Resultados do modelo final

**506 trajetórias em 142 execuções de cenário, 12 sementes.** São 234 na comparação principal (1777/1888/1999), 120 no teste controlado de cinco jogadores (353/464/1454/1565), 80 nos grupos mistos de especialistas (353/464/1232/1343) e 72 na checagem adicional de Conselho versus equilibrado (919/1020/1121). As três sementes principais eram novas ao congelar a regra final; as demais incluem regressões e confirmações. Candidatas intermediárias não entram nessa contagem. Cenários compartilham mapas, jogadores e algumas configurações equilibradas; a contagem não representa observações independentes.

Diferença média de influência total para o equilibrado nos pares da mesma série:

| Foco | Principal, 36 pares | Grupo misto, 8 pares | Ganho na própria área, principal |
| --- | ---: | ---: | ---: |
| Infraestrutura | +5 | −37 | +24 |
| Governo | −3 | −11 | +5 |
| Militar | +7 | −70 | +166 |
| Conselho | +42 | +73 | +94 |
| Conquistas | +81 | +60 | +74 |

**No controle em que apenas um jogador troca de estratégia**, Infraestrutura ficou em +24 total e +27 na própria área; Conselho em +67 total e +75 na própria área. Infraestrutura ganhou 6 dos 8 pares, perdeu 2. Isso separa sua política do efeito de quatro aliados/adversários mudarem juntos. Na série principal ficou 18/18 entre ganhos e perdas. Nos grupos mistos ficou 3/5, com média negativa menor que a antiga observação. Não existe garantia de que um especialista vença um equilibrado.

O antigo −99 de Infraestrutura e o novo −37 misto usam conjuntos de sementes parcialmente diferentes; não interpretar a diferença como efeito causal isolado. Nas duas sementes compartilhadas, a média mista passou de −71 para −55. O resultado controlado é evidência mais direta de que focar obras não carrega a antiga desvantagem sistemática da política anterior.

Todos os focos ganharam em sua própria área na média das três séries em que participaram. Todos ficaram dentro da faixa descritiva de 100 pontos totais nos pares agregados. Nenhum dominou todos os pares de sua bateria. Isso fecha a anomalia observada para o MVP atual, não prova ausência de estratégias humanas melhores ou de vantagens em subcenários.

**Conselho:** na principal teve 36/36 selos contra 29/36 do equilibrado; essa facilidade aparente motivou uma checagem extra em outras três sementes. Nela, o Conselho teve **30/36**, o equilibrado **27/36**, vantagem média de 53 pontos e resultados finais de Conselho a partir de 1266. Nas duas séries juntas foram 66/72 e 56/72 selos, respectivamente. O foco continua mais seguro para estes bots e é uma escolha válida; não é vitória garantida nem estimativa da população. Não esconder a vantagem de consistência por trás da média de pontos. A avaliação humana deve observar esse aspecto, sem reabrir as brechas corrigidas.

Os ganhos de foco são diferentes porque as áreas também produzem efeitos econômicos e defensivos diferentes. Governo já integra a base do equilibrado e apresentou ganho pequeno; Militar concentrou muito mais força e abriu mão de parte civil. A exigência é haver troca real, não fazer todas as linhas avançarem com o mesmo número de cliques.

Os resultados finais individuais variaram de 1164 a 2279. Nenhum bot atingiu 2500. O teste sintético do teto continua passando, mas não comprova viabilidade econômica de uma temporada perfeita.

### Provas e reprodução

Consolidado privado: `reports/cozy/mvp-release-checkpoint.json`. Dados: `economic-groups-mvp-release-final.json`, `economic-groups-mvp-release-controlled-final.json`, `economic-groups-mvp-release-mixed-final.json` e `economic-groups-mvp-release-council-check-final.json`, cada qual com sua auditoria. Resultados anteriores permanecem arquivados com seus próprios rótulos.

Comandos do auditor:

- `python simulations/audit_mvp_balance.py mvp-release --closure`
- `python simulations/audit_mvp_balance.py mvp-release-controlled --controlled --closure`
- `python simulations/audit_mvp_balance.py mvp-release-mixed --specialists --closure`
- `python simulations/audit_mvp_balance.py mvp-release-council-check --focus-pair --closure`

O auditor confere perfil aplicado, somas e tetos, fontes do Conselho, recursos registrados não negativos, reservas finitas, contribuições, limites de aliança, defesa de torres, apoio e pareamento de visitas. Não substitui uma contabilidade completa do mundo ou uma temporada humana. Reprodução dos bots usa `GROUP_LABEL`, `GROUP_SEEDS`, `GROUP_CONTROLLED` ou `GROUP_SPECIALISTS`; `GROUP_FOCUS` permite a checagem adicional sem mudar regras. A janela é sempre 30 dias reais e o orçamento de ações é igual nos pares.

**PASS local:** suíte Cozy completa, incluindo custo por nível e cancelamento, perfis antigos, mérito genuíno, dano autoprovocado, crise interrompendo constância e administração pacífica madura; build de produção com checagem de tipos; **33 cenários integrados** com Next/PostgreSQL local/navegador. Tela conferida em 360/390 px. Logs `mvp-release-unit-console.txt`, `mvp-release-build-console.txt`, `mvp-release-integration-console.txt` e `integration.json`.

**Entrega:** MVP Cozy local pronto para playtest. Permanecem avaliação humana de compreensão/diversão, desempenho em aparelho físico e mundo grande, observação de estratégias reais e os checkpoints autorizados de publicação/AAB. Não houve alteração de mapa ou nova escrita no Supabase remoto neste lote. O rótulo de teste “release” não significa publicação.
