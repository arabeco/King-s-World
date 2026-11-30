# MVP Cozy — Expresso de 30 dias

> Checkpoint histórico. A continuação e as regras de fechamento estão em [MVP_FECHAMENTO_BALANCEAMENTO.md](MVP_FECHAMENTO_BALANCEAMENTO.md). Números de 260/160/80 abaixo descrevem o modelo anterior, preservado nas partidas que já o utilizam.

Checkpoint de 01/11/2026. Escopo: ciclo Cozy local jogável, início zero, cinco áreas de até 500, selo a partir de 1500, alianças e desafios opcionais de torres. Não inclui o modo competitivo completo, publicação ou AAB. A migração 63 já foi aplicada; este lote não faz novas alterações remotas.

## Regras candidatas

**Infraestrutura:** o novo perfil reconhece o desenvolvimento das cidades ordenadas da mais desenvolvida para a menos desenvolvida. Pesos: **150/100/70/50/35/25/20/20/15/15**, total 500. Uma cidade completa reconhecida dá 150; quatro dão 370; dez dão 500. A estrutura recebida na capital não pontua. Obras só pontuam ao terminar. Qualquer um dos cinco setores melhora o desenvolvimento; nenhum recebeu desconto ou multiplicador exclusivo. Melhorar ou adicionar cidade não reduz o total; perder uma cidade pode reduzir sua contribuição. A ordenação redistribui a contribuição individual sem apagar obras.

**Conselho:** reconhecimento de três fontes: **260 de decretos, 160 de decisões locais úteis e 80 de administração estável**. A estabilidade atual das cidades continua multiplicando o mérito, de zero a 100% entre confiança 35 e 70. Só responder decretos não completa a área. A constância começa após cuidado real e exige pelo menos seis dias; o período liquida também offline. Dano social provocado pelo próprio jogador e sua reparação exata não geram mérito novo. Um episódio não pontua duas vezes.

Essas regras são gravadas no perfil dos novos mundos. Perfis anteriores, inclusive o primeiro Expresso econômico, mantêm seus pesos e contratos. O fallback de pesos urbanos sem vetor explícito continua sendo o modelo anterior de 100/80/65/55/45/40/35/30/25/25. Não recalcular temporadas em andamento.

**Especialização:** significa priorizar uma área enquanto sustenta o reino. Os bots reservam parte das decisões para isso. O especialista em obras termina cidades desenvolvidas, mas também administra, pesquisa e se defende. O bot não recebe desconto, recurso ou pontuação por ser especialista. O jogador não precisa escolher uma classe de foco; são políticas de teste.

## Critérios de avaliação

Antes da validação final, adotamos como sinal de investigação uma diferença média maior que 100 pontos totais entre um foco e o equilibrado nos pares da mesma rodada. Conferimos também ganho na própria área, distribuição dos resultados, selos e dependência de cooperação. Isso é uma tolerância de engenharia para estes bots, não uma garantia de justiça entre todas as estratégias humanas. A taxa populacional desejada de cerca de 65% não é inferida destes grupos pequenos e correlacionados.

Os pares mantêm identidade, mapa, visitas e orçamento de ações. Casual visita em 55% dos dias, diário em 90%; seis a dez decisões de reino e até quatro ações auxiliares bem-sucedidas por visita. Não há medição de minutos humanos. Todos começam com recursos normais. Servidor e bots usam a mesma liquidação cronológica.

Também há mundos de cinco integrantes: cinco equilibrados versus cinco especialistas diferentes, nos mesmos lugares e calendários, tanto independentes quanto em aliança. Todos têm acesso a desafios de torre. São testes de interação de políticas, não ensaios de vinte jogadores ou PvP.

## Evidência e pendências

Arquivos de simulação ficam em `reports/cozy`; não contêm contas de jogadores reais. O auditor `simulations/audit_mvp_balance.py` verifica limites, somas, fontes do Conselho, recursos registrados, reservas, contribuições, apoios, pareamento e os resultados por foco.

Para considerar este MVP pronto para teste humano: motor e persistência local passam; cinco focos têm resultados analisados; aliança/torre exercitadas; tela do Conselho funciona em 360/390 px; regressões de versões antigas passam. Para lançamento continuam pendentes avaliação humana, aparelho físico, publicação autorizada e observação de uma temporada real. Não confundir esses dois checkpoints.

## Resultado do modelo mantido

**626 trajetórias em 198 configurações de mundo e 11 sementes.** A série principal reúne 234 trajetórias de desenvolvimento (11/22/33), 156 de validação (121/242) e 156 de confirmação adicional (797/808). O stress de cinco integrantes soma outras 80 trajetórias em quatro sementes (353/464/575/686). Configurações e participantes são pareados e correlacionados; não são 626 observações humanas independentes.

As duas séries adicionais foram executadas após congelar as regras de Conselho/Infraestrutura. A confirmação 797/808 também experimentou uma política marginal de obras, rejeitada após falhar; a versão mantida foi então conferida nessas sementes. Portanto essa confirmação adicional não é um teste cego. Políticas inalteradas reaproveitam suas trajetórias idênticas; Infraestrutura foi reexecutada. As candidatas rejeitadas não entram nas contagens abaixo.

Nas comparações principais, cada linha usa 84 trajetórias, com os mesmos lugares e visitas dos equilibrados:

| Perfil | Influência média | Diferença total para equilibrado | Ganho na própria área | Selos |
| --- | ---: | ---: | ---: | ---: |
| Equilibrado | 1646 | — | — | 64/84 |
| Infraestrutura | 1626 | −20 | +23 | 63/84 |
| Governo | 1616 | −30 | +14 | 61/84 |
| Militar | 1639 | −7 | +153 | 63/84 |
| Conselho | 1704 | +58 | +76 | 70/84 |
| Conquistas | 1679 | +34 | +76 | 63/84 |

Especializar-se tem ganho médio na própria área na série principal. Os ganhos não são idênticos: Militar troca mais desenvolvimento civil por prontidão; Governo já é uma prioridade útil para os equilibrados. Nenhum foco supera o equilibrado em todos os pares principais. Isso não prova ausência de meta humana. Conselho continua mais consistente, vencendo o equilibrado em 62/84 pares, e permanece sob observação.

**Stress com cinco:** todos os focos ficaram dentro de 100 pontos médios do seu lugar no grupo inteiramente equilibrado, mas Infraestrutura ficou em −99 e teve −16 na própria área. Nos oito pares ela ficou abaixo em total. Como quatro colegas/adversários também trocam de estratégia nesse ensaio, ele não isola o efeito individual. É um sinal pendente de investigação e teste humano, não prova de equivalência. Não declarar o balanceamento final concluído.

Cobertura agregada: **396 projetos de aliança concluídos, 593 pactos de torre ativados, 444 apoios resolvidos e 566 defesas voluntárias de torre**. Ondas de torres: 218 vitórias, 346 derrotas e 153 cancelamentos válidos. Recursos iniciais normais em todos os bots. Os resultados individuais variaram de 1147 a 2359; nenhum atingiu 2500. A fórmula chega a 2500 numa fixture sintética completa, que não comprova um percurso economicamente possível.

Os índices de selo destes bots eficientes não calibram a meta populacional de 65%. Eles tomam decisões informadas sobre custos e ameaças, sem medir compreensão, minutos humanos ou abandono. Seria incorreto ajustar o objetivo de 1500 apenas para forçar uma porcentagem nesta amostra.

## Decisões tomadas nos ensaios

- Mantidos os limites 260/160/80 e os pesos urbanos 150/100/70/50/35/25/20/20/15/15.
- Rejeitada a política de construir quase o tempo inteiro: crescia na própria área, mas perdia demais nas demais.
- Rejeitada a política de escolher exclusivamente o maior ganho marginal por material: piorou a influência de Infraestrutura e o resultado total. A eficiência imediata ignorava parte do valor de produção, fila e desenvolvimento posterior.
- Mantida a alternância de foco com administração básica. Custo, prazo e recompensas são os mesmos do jogador; a política não concede privilégio ao bot.
- Nenhuma mudança em mapa, publicação, AAB, migrações remotas ou temporadas antigas neste lote.

## Reprodução e provas

- Principal: `GROUP_LABEL=mvp node simulations/balanceamento_expresso_grupos.mjs` (definir a variável conforme o shell).
- Validação: adicionar `GROUP_VALIDATION=1` e `GROUP_SEEDS=121,242`.
- Cinco integrantes: `GROUP_SPECIALISTS=1`, `GROUP_SEEDS=353,464,575,686` e um rótulo próprio. Não sobrescrever os dados anteriores ao auditar um novo ajuste.
- Auditar: `python simulations/audit_mvp_balance.py mvp`; repetir com `--holdout`. Para stress: `python simulations/audit_mvp_balance.py mvp-specialists-combined --specialists`.
- Auditoria adicional: `python simulations/audit_mvp_balance.py mvp-confirmation --holdout`.
- Consolidado privado: `reports/cozy/mvp-balance-checkpoint.json`, apontando os quatro conjuntos e suas auditorias. Candidatas rejeitadas mantidas em arquivos separados.
- Testes de motor: `npm run test:cozy`, incluindo limites por fonte, duplicatas, crise, cuidado atrasado, automutilação social, compatibilidade e pesos urbanos monotônicos.
- Tela real: `reports/cozy/mvp-council-360.png` e `mvp-council-390.png`; três medidores com nome, progresso e teto, sem rolagem horizontal. O caso econômico testa crédito persistido de decreto, repetição do mesmo recibo sem duplicar, novas regras por mundo, fila e cancelamento.

O MVP Cozy local é o alvo deste checkpoint de implementação. O próximo ciclo de validação é humano: compreensão dos cinco caminhos, tempo de sessão, Infraestrutura em grupos mistos e vantagem consistente de Conselho. PvP completo e acabamento definitivo do mapa continuam em trilhas próprias.

## Fechamento técnico deste lote

**PASS local:** suíte Cozy completa; build de produção com checagem de tipos; 33 cenários integrados com Next, PostgreSQL local e navegador, incluindo o caso econômico atualizado. O cenário econômico isolado também passou. Os testes conferem persistência do novo perfil, crédito de decreto uma única vez, fila /12, repetição de recibo, cancelamento e os três medidores reais na tela móvel.

Uma falha inicial no navegador revelou que os medidores não tinham sido inseridos na marcação; foi corrigida e a integração completa foi repetida, terminando em 33/33 PASS. Evidências finais: `reports/cozy/mvp-build-final-console.txt`, `mvp-unit-console.txt`, `mvp-integration-final-console.txt`, `integration.json`, `integration-economic.json` e as capturas de 360/390 px.

**PENDING humano/lançamento:** teste de compreensão e diversão, desempenho em aparelho físico e mundo grande, vantagem de Conselho e Infraestrutura com perfis mistos. Publicação e AAB continuam adiados. O checkpoint entregue é um candidato de MVP Cozy local para playtest; não é uma declaração de balanceamento final ou lançamento online.
