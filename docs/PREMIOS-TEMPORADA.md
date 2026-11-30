# Prêmios da temporada — regras v2

Migração 73 aplicada no Supabase King’s World em 04/11/2026, após ensaio remoto revertido. Valores iniciais, sujeitos ao ajuste final de balanceamento.

## Gemas

| Parcela | Expresso (30 dias) | Normal (120 dias) |
|---|---:|---:|
| Participação com 500+ de influência final ou selo | 5 | 20 |
| Vitória registrada por selo | +10 | +40 |
| 1º entre pelo menos cinco humanos elegíveis, com selo | +3 | +12 |
| 2º, nas mesmas condições | +2 | +8 |
| 3º, nas mesmas condições | +1 | +4 |

Ranking de prêmios usa humanos elegíveis com 500+ pontos ou selo. NPCs, contas excluídas/inativas e jogadores sem participação mínima não ampliam as faixas. Colocações iguais recebem a mesma faixa. O número exibido no recibo é a colocação entre elegíveis, que pode diferir do ranking completo do mundo.

## Equipamento

Até **um equipamento por vitória** nos dois calendários. A colocação altera a raridade, nunca multiplica a quantidade:

- Épico: 1º entre pelo menos dez elegíveis.
- Raro: 1º entre pelo menos cinco ou melhores 25%.
- Incomum: melhores 60%, com pelo menos cinco elegíveis.
- Comum: demais vitórias.

Escolha determinística entre os itens ainda não possuídos da raridade. Coleção daquela raridade completa converte o item em duas Gemas; sem reduzir raridade nem entregar duplicata. Sem selo não há equipamento.

## XP dos reis

XP de progresso continua sendo concedido durante o mundo pela maior influência atingida, por rei. Na conclusão natural da temporada, acrescenta-se:

- Melhores 25%: 10% do XP de progresso que cada rei ganhou **naquele mundo**.
- Melhores 50%: 5%.
- Demais colocações, ou menos de cinco elegíveis: sem bônus de colocação.

Arredonda para baixo por rei. Não exige selo, mas exige participação mínima. Sem XP de progresso não há XP adicional. O crédito usa o histórico autoritativo por rei, não a seleção atual da conta ou o último avatar escolhido. O XP já vem ponderado pelo modo; o bônus não multiplica novamente por quatro no Normal. Não existe nível/XP de conta, nem XP fixo apenas por encerrar uma temporada.

XP por colocação não entra novamente no histórico de progresso; não gera bônus composto em outra temporada. Nível máximo e orçamento permanente de pontos permanecem iguais. Reinados em andamento conservam os stats fixados na coroação.

## Integridade e recibo

O servidor exige temporada concluída e calendário real completo. Ranking incompleto aguarda os resultados dos humanos participantes antes de fixar prêmios. Quando o último resultado chega, os pendentes são processados. Débito/crédito, XP e equipamento são atômicos e protegidos por recibo único de mundo/conta.

Recibos antigos não são recalculados nem recebem XP retroativo. A migração é reaplicável e preserva o histórico anterior. O inventário abre o detalhamento da recompensa, com colocação, parcelas de Gemas, equipamento, XP por rei e data/hora.

Na aba Vitória de uma temporada já finalizada, o botão Ver prêmios da temporada abre diretamente o recibo correspondente no inventário. O link também funciona quando o prêmio saiu dos dez recibos recentes: a API consulta apenas o mundo e a conta autenticada, sem novo pagamento ou leitura de recibos alheios. Sem prêmio elegível, o inventário informa a ausência, sem inventar recompensas. Datas da API têm formato ISO uniforme.

Validação local de 05/11/2026: fechamento HTTP de um Expresso com cinco contas, três selos, cinco elegíveis e dados representativos de fim de temporada. Confirma ranking, 18/17/16/5/5 Gemas, até um item conforme raridade, bônus de 10%/5% no rei que ganhou o XP e nenhum desvio ao rei selecionado depois no lobby. Releitura/recarga não repete pagamentos. Testa histórico fora dos dez recentes e isolamento entre contas. É uma fixture de fechamento, não prova de viabilidade econômica desses escores. Navegador em 320/390 px, coleção completa, TypeScript, build e 40 cenários integrados passaram. Evidência: `reports/cozy/season-prize-v2-full-http.txt`, `season-prize-collection-ui.txt`, `season-prize-v2-build.txt` e `season-prize-v2-320.png`. Nenhuma regra numérica, migração remota ou publicação foi alterada nesta rodada.

Testes: `npm run test:collection:position`, `npm run test:collection:ui`, suíte funcional e TypeScript. Aplicação remota e smoke PostgreSQL/PostgREST passaram. Contas, mundos, estados, carteiras, inventários e recibos anteriores preservados; fixtures do smoke revertidas. Pagamentos, AAB, derrota e exploração não foram alterados. Evidência: reports/cozy/position-remote-verification.json.
