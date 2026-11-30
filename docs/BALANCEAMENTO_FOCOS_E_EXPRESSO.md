# Focos e ritmo — checkpoint local

## O que foi executado

`balanceamento_focos.mjs` compara equilíbrio e cinco prioridades usando comandos reais, recursos normais, sem conceder pontos. Cada comparação mantém orçamento de decisões e calendário de visitas. Inclui exploração e torres opcionais, mas estes cenários são solo; a cobertura de alianças está no ensaio cooperativo separado. Perfis são heurísticas, não jogadores ótimos. Há ações auxiliares fora do orçamento de decisões do reino, iguais por política base.

A primeira rodada teve 36 trajetórias, três mundos por modo, 12 decisões por visita. Vários focos convergiram no fim. O passo seguinte mediu áreas por visita e reduziu igualmente o orçamento para quatro decisões por dia real, para expor competição por ações. O bot social passou a evitar episódios locais já reconhecidos e cuidados sem ganho útil; todos os focos reservam uma decisão a cada quatro para a prioridade geral.

Resultado mais recente, expresso candidato 2×, um mundo, quatro decisões por visita:

| Prioridade | Influência final |
| --- | ---: |
| Equilíbrio | 1889 |
| Infraestrutura | 1735 |
| Governo | 1891 |
| Militar | 1889 |
| Conselho | 1897 |
| Conquistas | 1889 |

Todos ganharam selo nesse cenário. A diferença de cerca de 9% entre extremos não é prova de equilíbrio. Infraestrutura focada não superou a infraestrutura equilibrada (217 contra 220): a política favorece obras antes de expansão. Militar e Conquistas tampouco oferecem escolhas suficientemente diferentes nos candidatos atuais. Não declarar validada a especialização até corrigir essas políticas e testar múltiplos mundos, rotinas casuais e custos marginais.

No ensaio de 12 decisões do candidato, Conquistas chegou a 300 no dia de jogo 41, Militar 79, Conselho 83, Governo 95; Infraestrutura não chegou até o fim. Isso é evidência de dificuldade desigual nesta política, mesmo quando totais finais parecem próximos. A versão de quatro decisões não substitui uma comparação entre candidatos idênticos antes/depois; políticas foram melhoradas entre rodadas.

## Expresso: alternativa preparada

Motor e leitura do servidor agora suportam ritmo armazenado 2×, preservando 4× quando ausente ou no histórico. A interface da sala usa a duração calculada, sem texto fixo de 30 dias. A migração candidata `62_SQL_COZY_EXPRESS_RHYTHM.sql` cria novos mundos Expressos em 60 dias reais, conservando 120 dias de jogo; início e finalização usam 30 ou 60 conforme o ritmo do mundo. Não modifica linhas existentes. Não foi aplicada no Supabase.

Testes locais passaram: produção, pesquisa e influência equivalentes por dia de jogo em 1×/2×/4×; liquidação offline versus diária para estado econômico/progressão; duração exibida; migração idempotente; ACL/metadados preservados; mundo anterior iniciado com 30 dias e novo com 60. Suíte Cozy e checagem de tipos passaram. Os relatos de retorno diferem conforme a frequência de consultas e não fazem parte da equivalência econômica.

O candidato 2× melhora as oportunidades sem pontos gratuitos e permite vitória às seis estratégias do exemplo. Ainda falta testar casual em 2×, exposição a crises/ajuda e concorrência real. A criação via RPC continua em 4× até aplicação da migração: não considerar o modo público alterado. O seletor de criação ainda anuncia o modo público de 30 dias; atualizar junto da publicação coordenada, não isoladamente. Sem aplicação remota ou publicação nesta rodada.

## Estado da decisão

Preferência de design: Expresso de 60 dias reais a 2× para novos mundos, sujeito ao fechamento dos testes restantes. Ainda não declarar resolvida a ausência de estratégia dominante. A meta de aproximadamente 65% permanece meta de população, que estes bots não estimam.
