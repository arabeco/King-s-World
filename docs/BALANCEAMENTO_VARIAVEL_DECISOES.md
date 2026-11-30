# Decisões após os bots variáveis

## Evidência desta rodada

Foram executadas 156 trajetórias do motor: 72 exploratórias, 72 com política refinada e 12 repetições do foco Conquistas após corrigir sua meta de desenvolvimento para Maravilhas. O relatório final combina 60 trajetórias refinadas e as 12 repetições correspondentes; o anterior foi preservado. São apenas três sementes por célula. A auditoria Python passou para igualdade de calendários pareados, soma e tetos de influência, pontuação final e recursos registrados não negativos.

Todos os focos têm o mesmo menu de cuidados locais e as mesmas oportunidades de visita dentro de cada perfil/semente. Comparecimento é amostrado com probabilidade de 90% por dia real para diário e 55% para casual; sessões têm três a cinco decisões de reino. Prioridades recebem variação determinística por semente, sem sorteio direto de influência. Esses comportamentos são hipóteses. Exploração e rotinas auxiliares continuam adicionais ao orçamento; não se mede tempo humano.

O equilibrado recruta em lotes menores, exceto diante de ameaça próxima; o militar pode lotar capacidade para atingir sua meta. Infraestrutura considera expansão como pré-requisito. Conquistas prepara cidades até 50 níveis de setores, como exige desenvolvimento 100. A comparação captura escolhas, mas não demonstra bots ótimos. O histórico corrigido de Conquistas permanece em arquivo separado antes de ser combinado.

## O que decidir a partir dos resultados

1. **Não forçar pontuações iguais.** Foco pode elevar sua área e prejudicar outras. No clássico casual, Infraestrutura ganhou em média 45 pontos na área e perdeu 121 no total; Conselho ganhou 114 na área e 15 no total; Conquistas ganhou 99 na área e 85 no total. Vale investigar Conquistas, não concluir que ela domina com três mundos.
2. **Não aprovar ainda um caminho dominante ou equilíbrio final.** Militar continua saturando em alguns cenários; Governo às vezes ganha pouco com o foco. Comparar tempo até marcos e custo marginal, não somente total final. Nenhum peso do jogo foi alterado para produzir a distribuição desejada nesta rodada.
3. **Não considerar Expresso resolvido para casuais.** O candidato de 60 dias a 2× permite os seis focos diários vencerem nestes mundos, mas o casual equilibrado ficou em 1190–1449. Alongar de 30 para 60 dias ajuda, porém não substitui filas planejadas e oportunidade justa de responder. Publicar agora como igualmente acessível ao casual seria uma promessa sem evidência.
4. **Separar variação comportamental de sorte do jogo.** As trajetórias variam por visita, alocação e mundo. Não foi adicionada aleatoriedade de recompensas/cartas, nem demonstrado um sistema probabilístico de decisões.

## Limites e próximo critério de aprovação

Antes de dizer que está justo: ampliar sementes, introduzir políticas ruins e negligência, parear cenários de aliança, testar custo/tempo até 200/300/400 em cada área, e modelar filas reais para expresso. A meta de 65% exige uma população definida; não usar a fração de selos destes bots competentes como estimativa de todos os jogadores.

Arquivos: `simulations/balanceamento_variavel.mjs`, `simulations/audit_variable_bots.py`; resultados em `docs/BALANCEAMENTO_VARIAVEL_RESULTADOS_REFINADO.md` e `reports/cozy/variable-bots-refined.json`. Fórmulas, mapa, servidor remoto e publicação não foram alterados nesta rodada.
