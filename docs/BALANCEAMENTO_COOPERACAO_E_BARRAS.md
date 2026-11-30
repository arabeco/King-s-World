# Cooperação, expresso e barras — 01/11/2026

## Ensaios reais

`node simulations/balanceamento_cooperativo.mjs` executa bots com estado compartilhado e comandos do motor v2, recursos iniciais normais, sem conceder cidades, pesquisas ou visitas às torres. Perfis visitam em dias reais; há decisões locais para cidades em necessidade, projetos, contribuição, pedido/envio de ajuda, exploração paga de torres, reservas e desafio de guardiões. Cada ator atualiza o mesmo estado compartilhado sequencialmente. Não testa concorrência de rede, PvP ou população real.

Rodada de referência: três mundos por modo, solo e grupo de três (24 trajetórias). Solo tem um bot diário; grupo tem dois diários e um casual. Não é comparação pareada perfeita entre solo e aliança: a presença de outros reinos e a ocupação do mapa também mudam. Sementes mudam o ID do mundo, sem garantir independência estatística. Sessões têm orçamento artificial de seis decisões de reino no clássico e doze no expresso; tarefas cooperativas e exploração são adicionais. Isso não equivale a uma duração medida de sessão.

| Cenário | Influência final | Selos |
| --- | ---: | ---: |
| Clássico solo | 1868 | 3/3 |
| Clássico grupo, diários e casual | 1868 | 9/9 |
| Expresso solo | 1412–1455 | 0/3 |
| Expresso grupo, diários e casual | 769–1584 | 4/9 |

Cobertura efetivamente executada: 42 projetos, 39 concluídos; 42 pactos, 36 ativados; 37 apoios resolvidos. O teste também registra rejeições e recursos antes/depois. Há tentativas redundantes e metas de contribuição já preenchidas; não interpretar o bot como ótimo. Apenas quatro decisões locais foram efetivadas: falta testar políticas de cidade mais variadas e não usar o atual bot como prova de equilíbrio do Conselho. A rodada não incluiu a ação voluntária de defesa das ondas de torres, que continua coberta pela suíte específica.

`python simulations/audit_integrated_balance.py` passou: totais/limites da influência, recursos não negativos nos registros e presença dos caminhos cooperativos concluídos. Não é teste independente de conservação de todos os recursos, nem comprovação de equilíbrio.

## Expresso: decisão derivada dos testes

Dobrar novamente o orçamento de comandos para 24 no expresso, em um mundo por cenário, não resolveu: solo 1439; grupo 1503/778/1509. Essa rodada também evita tentativas de exploração com fila ocupada; portanto não isola perfeitamente o efeito do orçamento. O resultado sustenta investigar filas/encadeamento e acesso à decisão; não justifica inflar influência ou prometer que mais cliques resolvem.

Direção escolhida para o próximo protótipo: conservar 120 dias de jogo e 1500; permitir planejamento de ordens sucessivas e dar tempo real de resposta às crises/ajuda. A fila deve reservar o custo ao enfileirar, validar pré-requisitos no início, não duplicar pesquisa/obra e parar com explicação se deixar de ser válida. Cartas acumuladas precisam de limite e expiração justa, sem quatro punições por dia real. Esses mecanismos ainda não foram implementados nem simulados: expresso permanece pendência de balanceamento. Não conceder ao bot visitas extras fingindo que isso seria automação já disponível ao jogador.

## Barra do Conselho (Sociedade local)

Sociedade continua dentro da cidade; a influência correspondente na Coroa se chama Conselho.

`influência = arredondar(mérito × média dos fatores locais)`; cada fator local é `limitar((confiança − 35) / 35, 0, 1)`. A média é dos fatores já limitados, não da confiança bruta. Mérito vai de 0 a 500 e nasce de episódios válidos: decreto 8, cuidado local 6 e administração estável 4, com limites por episódio/período. Confiança inicial não cria mérito. Sociedade reduz perdas locais de confiança, com resistência máxima de 30%.

Com mérito 400 e confiança uniforme: 35% → 0; 42% → 80; 49% → 160; 56% → 240; 63% → 320; 70% ou mais → 400. A barra pode cair por instabilidade sem apagar mérito. Com duas cidades em 100% e 0%, fator médio 50% e influência 200, apesar da confiança bruta média de 50%.

Diagnóstico: aumentar cidades acelera oportunidades de mérito até o teto, mas a média não pondera tamanho/população; crise de uma cidade pesa menos num império grande. Precisa testar expansão versus estabilidade e evitar farm de recuperação. O bot de referência atingiu 500; isso sozinho não prova dificuldade adequada.

## Barra Militar

`influência = limitar(piso((poder do exército + poder das muralhas − base inicial) / 6), 0, 500)`.

Acima da base: +600 de força → 100 pontos; +1500 → 250; +3000 → 500. Tropas, doutrina, generais e defesa das cidades mudam a força; dano estrutural e baixas podem diminuir pontos. Bônus temporários de defesa de aliança/torre não entram nessa influência. A barra de capacidade/vagas do exército é outro indicador e não representa influência.

Diagnóstico: o teto pode vir antes de preparar a última horda. O teste atual frequentemente chega a 500 mesmo sem vencer a temporada. É necessário comparar o custo marginal de força com as outras quatro áreas; não aumentar simplesmente o divisor sem medir recuperação após perdas. Progressão de proteção é o objetivo, não exigir matar tropas para ganhar reconhecimento.

`node simulations/test-influence-bars.mjs` passou nos limites de confiança, base militar, degrau de 6 e teto 500. Isso verifica a fórmula implementada, não sua adequação de design. A apresentação atual do Conselho explica mérito/estabilidade no detalhamento; Militar explica a base em ajuda, mas falta uma decomposição numérica visível equivalente à de Governo.

## Produção e tempo

Materiais por cidade: `(120 + 85 × Economia + 15 × Administração) × tecnologia × herói × eficiência`; suprimentos: `(70 + 50 × Economia) × os mesmos multiplicadores × bônus de abastecimento`. Ouro não nasce dessa produção passiva. O tempo produz recursos durante ausência, mas não inicia automaticamente a próxima ordem. Esse descompasso é central no expresso. O presente ensaio registra gastos por comando, mas ainda não fecha um livro contábil separado de produção, prêmios, devoluções e perdas.

Artefatos: `integrated-bots.json`, `integrated-bots-candidate.json`, `integrated-audit.json` e `influence-bars.json`, em `reports/cozy/`. Sem alteração de fórmulas do motor, mapa, Supabase ou publicação nesta rodada. Não declarar os sete pilares equilibrados nem inferir taxa de vitória real.
