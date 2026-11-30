# Expresso de 30 dias, filas e Militar — implementação e migração 63

Checkpoint mais recente: `EXPRESSO_ALIANCAS_TORRES_QA.md`. Migração 63 aplicada e verificada no projeto King's World; aplicação web ainda não publicada. Novos Expressos usam perfil local com fila de 12 planos e Infraestrutura por qualidade urbana (quatro cidades completas reconhecidas: 300; dez: 500); perfis já gravados são preservados.

## Decisão vigente

O novo Expresso econômico tem 30 dias reais e 30 dias de calendário do jogo. Não é o clássico com relógio universal 4×: produção, custos e calendário de desafios têm configuração própria. Clássico permanece em 120 dias. O objetivo continua 1500/2500. A proposta anterior de 60 dias foi substituída; mundos antigos preservam seu contrato.

`economy_version=2` identifica o novo contrato por mundo. A migração 63 foi aplicada no King's World (`wdmrdovkkrgzalnpqdxe`). A chamada antiga `kw_cozy_create` preserva seu contrato; `kw_cozy_create_economic`, exclusiva do servidor, cria o novo Expresso. A API local usa a nova chamada e só recorre à antiga se a função ainda não existir. Clientes publicados antigos não ativam o modelo novo inadvertidamente. Linhas existentes recebem 1 e não são convertidas; a versão fica protegida depois de haver participantes. A candidata 62 de 60 dias não foi aplicada no projeto; a 63 também foi testada em bancos que a tivessem recebido.

## Economia e tempo

- Um dia dura 24 horas reais. Obras, pesquisa, deslocamentos, decisões locais e janela de ruptura não são globalmente divididos por quatro.
- Produção diária de materiais/suprimentos ×4; preço de heróis e pesquisa ×0,25. Obras, tropas e Maravilhas conservam custos atuais nesta primeira calibração.
- Coleta leva até 1400 de ouro ou 4800 materiais por viagem, descontados integralmente da reserva única antes da chegada; não cria recursos além do depósito.
- Crédito de Conselho ×4 depois do amortecimento por cidades, compensando as menores oportunidades; confiança e teto continuam funcionando.
- Seis hordas nos dias 5/10/15/20/25/28. Torres usam essas datas reais nos pactos. Bônus de aliança/torre continuam temporários e opcionais, sem pontos diretos; valor econômico deles ainda merece calibração própria.

## Filas implementadas

Governo → Pesquisas e setor da cidade permitem planejar até quatro níveis por ação. Uma pesquisa ativa por reino e uma obra ativa por cidade continuam sendo os limites; novos perfis do Expresso econômico admitem até 12 planos aguardando por fila. Perfis anteriores continuam com seu limite gravado ou quatro quando ausente. Os resultados iniciais abaixo usaram quatro; o checkpoint atual contém os ensaios com 12.

O preço é calculado para os níveis futuros e reservado imediatamente. Os trabalhos iniciam nos horários planejados durante a ausência; começar não exige novo login nem gera influência antes da conclusão. Cancelar um plano cancela também os seguintes na mesma fila e devolve somente reservas de trabalhos não iniciados. Perda da cidade devolve essas reservas e interrompe as obras locais. Recursos insuficientes num lote revertem o lote inteiro. A interface mostra preço, prazo e cancelamento; não houve inspeção visual em aparelho nesta rodada.

## Militar

Novos mundos gravam divisor 90: até 300 pelo preparo desenvolvido acima da base e até 200 pelas seis vitórias contra hordas. Para os 300 de preparo são necessários 27000 de força adicional. O perfil é fixado no estado compartilhado do mundo; participantes inicializados depois usam o mesmo perfil. Em mundos existentes, adota-se o perfil do estado mais antigo sem alterar os jogadores já salvos; sem pesos históricos, vale o modelo anterior. Não há pontos por recrutar e perder repetidamente.

No Expresso econômico, bot equilibrado diário terminou com Militar 311/494/460; casual, 272/340/257. O foco militar atingiu 500 nos três diários e 452/500/500 nos casuais. No clássico, alguns equilibrados ainda completam Militar ao longo de 120 dias; o objetivo não é impedir progresso completo no fim, e sim testar esforço e oportunidade relativos. Ainda não há prova de ausência de estratégia dominante.

## Testes e resultados

Ensaio principal: 36 trajetórias com filas e 36 pareadas sem elas, três mundos por foco/rotina, recursos normais. Visitas amostradas em 90% dos dias para diário e 55% para casual; seis a dez decisões de reino por visita, mais exploração e rotinas auxiliares. Esse orçamento maior que nos ensaios anteriores é uma hipótese de sessão, não tempo humano medido; não atribuir a melhora em relação às rodadas antigas somente às filas.

| Equilibrado | Com filas | Sem filas |
| --- | --- | --- |
| Diário | 1777 / 2114 / 1993 | 1768 / 1859 / 1762 |
| Casual | 1452 / 1677 / 1694 | 1485 / 1523 / 1700 |

Fila é uma escolha, não bônus garantido: o casual médio ganhou cerca de 38 pontos, mas perdeu num cenário por alocação diferente. Dois dos três casuais equilibrados venceram com filas; isso não estima 65% de uma população. Todos os focos diários venceram; o casual focado em Infraestrutura venceu só um dos três, indicando uma política/caminho ainda a revisar. Não declarar balanceamento final.

PASS local: suíte Cozy; checagem de tipos; build de produção; testes de pesos; filas e cancelamento/retorno offline; calendário econômico; SQL original e intermediário, idempotência, permissões e versões; torre cooperativa no novo calendário (fixture prefundida para testar regras, não economia). Integração passou em 33 cenários: o novo caso criou o Expresso econômico pela API, confirmou o relógio, reservou dois níveis, repetiu o recibo, recarregou e cancelou com devolução única. É Next local + PostgreSQL/PGlite via transporte de teste, não Supabase remoto. Auditoria Python verifica calendários pareados, somas/tetos de influência e recursos registrados não negativos. O teste do clássico com os pesos novos também foi repetido: equilibrado diário 1928–2184, casual 1522–1808 em três mundos.

Scripts principais: `simulations/balanceamento_expresso_economia.mjs`, `simulations/audit_express_economy.py`, `simulations/test-cozy-planned-orders.mjs`, `simulations/test-cozy-economic-calendar.mjs`, `simulations/test-cozy-economic-sql.mjs`, `simulations/test-cozy-economic-tower.mjs`. Evidência: `reports/cozy/economy-30-90-1.json`, `economy-30-90-0.json`, `economy-30-audit.json`, `economic-final-tests.txt`, `economy-build.txt`.

## Pontas ainda abertas

Validar sessões com humanos e custo marginal das cinco áreas; calibrar valor dos bônus; testar filas no Android e o custo de liquidação de mundos grandes; publicar a aplicação somente no checkpoint online. A migração já está aplicada com compatibilidade para o app antigo; os pesos e a interface novos continuam locais. Não alterar temporadas existentes nem apresentar simulação como partida real de jogadores.
