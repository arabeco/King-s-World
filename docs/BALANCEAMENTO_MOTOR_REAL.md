# Primeiro ensaio integrado com o motor real

## Checkpoint atualizado — 01/11/2026

O bloqueio abaixo foi corrigido: a cidade recém-anexada já nasce com estado social e o dia de chegada, sem aplicar negligência anterior à sua existência. Não houve mudança de custos, forças ou influência. `node simulations/test-cozy-annex-offline.mjs` passou nos dois modos, cobrindo retorno offline, equivalência entre liquidação única e por etapas, imutabilidade da entrada e idempotência. A suíte `npm run test:cozy` passou.

O simulador agora usa expansão, registra recursos antes/depois dos comandos e erros por ação, verifica recursos válidos e soma de influência. Coleta é precedida de anexação de área. O bot ainda tenta algumas anexações repetidas, registradas como rejeições; não ignora esse custo de política. As sessões são uma por dia real para diário, quatro dias da semana real para casual, inclusive no expresso. O número de ações por sessão continua limitado e é hipótese de comportamento, não restrição do jogo.

Resultados antigos sem expansão abaixo são históricos, substituídos por `reports/cozy/real-balance-playtest.json`. Exemplo atualizado, mundo 1: clássico diário 1865, casual 1763; expresso diário 1315, casual 971. A diferença mostra sensibilidade à frequência real de sessões, mas não prova impossibilidade de vitória no expresso: a política do bot ainda precisa melhorar. Não extrapolar 65% destes poucos cenários.

Pendências de teste: decisões locais das cidades, outras estratégias de alocação, dados de produção e perdas detalhados por fonte, alianças/apoio, torres, diversidade de perfis, comparações de sementes e PvP ainda não implementado. Não declarar os sete pilares equilibrados. O histórico a seguir preserva a descoberta original.

O teste usa o motor Cozy atual com `influenceVersion: 2`, comandos reais, recursos, ordens, produção, decisões, hordas e liquidação da temporada. Não altera o jogo. Comando: `node simulations/balanceamento_motor_real.mjs`. Saída: `reports/cozy/real-balance-playtest.json`.

## Bloqueio encontrado

Com expansão ativada (`$env:BALANCE_TEST_EXPANSION='1'; node simulations/balanceamento_motor_real.mjs`), o teste falha com `Cannot read properties of undefined (reading 'lastSocialDay')` durante `settleCozyState`. Leitura do fluxo em `lib/cozy/engine.ts`: uma cidade anexada pode ser criada sem `life` durante o processamento de uma ordem; a inicialização das cidades ocorreu antes da fila de eventos e o evento social posterior acessa `city.life`. Isso impede uma avaliação integrada de expansão/offline e pode afetar o jogo; precisa de reprodução focada e correção em etapa de implementação. Não foi corrigido nesta rodada, pois o pedido vigente é de análise/testes.

## Teste parcial sem expansão

Para continuar investigando sem esconder o bloqueio, o teste padrão desativa anexação de cidades, deixando apenas a capital. São 3 mundos por modo e duas políticas: visita diária ou quatro dias por semana de jogo, até duas ações de reino e uma exploração por visita. O mesmo padrão de visitas por dia de jogo no expresso implica visitas quatro vezes mais frequentes em tempo real: não representa a mesma rotina humana. São bots determinísticos limitados, não amostra de jogadores nem comparação justa entre modos.

| Política | Influência final | Infra | Governo | Militar | Conselho | Conquistas | Selo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Diário, 3 mundos | 1364 | 38 | 100 | 500 | 396 | 330 | Não |
| 4 dias/semana, 3 mundos | 1336–1340 | 38 | 100 | 500 | 396 | 302–306 | Não |

O bot venceu seis hordas e esbarrou repetidamente em coleta não autorizada por falta de anexação da área. Isso revela limitação da política do bot, não defeito confirmado na ação. A fila única de pesquisa também rejeitou algumas tentativas concorrentes. Como expansão foi desativada e as escolhas não são ótimas, não é possível concluir que jogadores não conseguem vencer ou inferir taxa de vitória. As três sementes alteram o ID do mundo, mas não constituem amostra estatística independente.

## Consequências para os próximos blocos

1. Resolver a falha de criação de cidade no lote autorizado de implementação e manter teste de regressão; não calibrar expansão com ela desligada.
2. Melhorar política de áreas: anexar antes de coletar, registrar custos, produção, filas, perdas, ordens e fontes de influência por sessão; não engolir erros.
3. Comparar perfis e rotinas no tempo real, inclusive ausência prolongada e recuperação; depois testar cidade, recursos, pesquisa, militar, Conselho e Conquistas em conjunto.
4. Só quando os percursos forem executáveis testar alianças, torres, PvP e probabilidades; comparar distribuições por múltiplas estratégias e sementes. Não calcular 65% a partir de poucos bots.

O modelo hipotético anterior continua apenas como estudo de metas; seus percentuais não validam o motor real.
