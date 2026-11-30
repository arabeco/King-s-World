# Expresso, alianças e torres — checkpoint de 01/11/2026

**Este é o checkpoint anterior ao refinamento de Conselho e Infraestrutura.** A continuação, regras novas e validação do MVP estão em [MVP_EXPRESSO_30.md](MVP_EXPRESSO_30.md). As evidências da migração 63 abaixo continuam válidas.

## Supabase: aplicado

A migração 63 foi aplicada no **King's World Game10**, `wdmrdovkkrgzalnpqdxe`. Antes: funções comparadas com as versões locais, ensaio transacional real de criação/início clássico e econômico, imutabilidade da versão e permissões; tudo revertido. Depois: hashes de mundos, participantes, estados e recompensas preservados, mesmos dois mundos legados e quatro participantes. Donos, assinaturas, atributos e ACL das três funções anteriores preservados. O corpo da criação antiga permaneceu igual. O único aviso de segurança continua sendo proteção de senhas vazadas, adiada por exigir Pro.

**Compatibilidade:** `kw_cozy_create` continua atendendo o app antigo. A nova `kw_cozy_create_economic`, exclusiva de `service_role`, cria o Expresso econômico. A API local usa a nova chamada e recorre à antiga somente quando a função ainda não existe. A mudança no banco não ativa regras desconhecidas no app publicado antigo. Nenhuma publicação da aplicação foi realizada.

REST remoto passou: chamada pública negada (42501); chamada de servidor com identidade inexistente rejeitada antes de criar mundo. Uma tentativa redundante de repetir o ensaio após a aplicação retornou 403 do CLI, sem executar; isso não desfez a aplicação nem as leituras posteriores já concluídas. Evidências privadas: `reports/cozy/63-verification.json`, `63-rehearsal.json`, `63-state-before.json`, `63-state-after.json`, `63-functions-before.json`, `63-functions-after.json`, `63-http.json` e `63-advisors.json`.

## Ajustes locais após os testes

- Novos perfis do Expresso econômico aceitam **12 planos aguardando**, em lotes de até quatro por comando. Uma obra por cidade e uma pesquisa por reino continuam ativas por vez. Preço futuro reservado, cancelamento em cadeia e devolução única mantidos. Perfis anteriores conservam seu limite. Quatro planos terminavam em poucas horas, deixando o casual sem trabalho agendado durante ausências maiores.
- Infraestrutura do novo perfil reconhece **qualidade urbana**: ordena o desenvolvimento reconhecido das cidades e usa pesos 100/80/65/55/45/40/35/30/25/25, armazenados no perfil. Quatro cidades completas reconhecidas dão 300; dez dão 500. O presente inicial da capital continua excluído; adicionar cidade ou melhorar nível não reduz o total. Não altera custos, níveis ou produção. Clássico e perfis anteriores conservam a fórmula anterior. A interface identifica contribuição em pontos, sem denominador fixo de 50 nesse perfil.
- O perfil fica fixado por mundo e é copiado para participantes inicializados posteriormente. Estados salvos não são recalculados. As fases narrativas agora percorrem os 30 dias, sem ficar presas aos cortes de 120.
- A liquidação cronológica foi extraída para `lib/cozy/settlement.ts` e é usada tanto pelo servidor quanto pelos bots. Todos os participantes liquidam eventos antes das ações do mesmo instante. A finalização acontece em conjunto, evitando encerrar pactos enquanto outros ainda jogam o último dia. O limite de processamento acompanha o número de ordens e falha explicitamente se esgotado, em vez de seguir com cronologia incompleta.

Esses ajustes de aplicação continuam **locais**. Banco atualizado não significa interface nova publicada.

## Ensaio do modelo atual

**390 trajetórias em 130 configurações de mundo**, com três competidores em todas: 234 de desenvolvimento nas sementes 11/22/33 e 156 de validação nas sementes 88/99, não usadas para escolher o ajuste de qualidade urbana. Rodadas anteriores ficaram arquivadas. As configurações são pareadas/correlacionadas; não são 390 pessoas independentes nem medição da população.

Comparações: independentes; independentes com torres; aliança sem torres; aliança com torres. Seis focos em grupos de três casuais; cenários adicionais misturam dois casuais e um diário. Mesmos IDs, posições, calendários e orçamento de decisões nos pares. A ordem de ações gira; a liquidação comum é a do servidor. Visitas são amostradas em 55% dos dias para casual e 90% para diário. São seis a dez decisões de reino e até quatro ações auxiliares por visita; não há medição de minutos humanos. Recursos iniciais normais, sem injetar exércitos, ouro ou pontos.

Casual equilibrado, agrupando as duas rodadas do modelo atual:

| Caminho | Influência final média | Selos atingidos |
| --- | ---: | ---: |
| Independente, sem torre | 1622 | 11/15 |
| Independente, com torre | 1611 | 9/15 |
| Aliança, sem torre | 1665 | 11/15 |
| Aliança e torre | 1614 | 9/15 |

A aliança ajudou em alguns pares e custou oportunidades em outros. Torre não virou requisito ou bônus gratuito de vitória. Nenhum foco superou o equilibrado em todos os pares testados. Isso **não prova ausência de estratégia dominante**: Conselho ainda é o foco mais consistente e Infraestrutura continua mais exigente em média, embora sua viabilidade tenha melhorado. Não interpretar as frações acima como a meta populacional de 65%.

Cobertura do modelo atual: **260 projetos concluídos, 371 pactos ativados, 258 apoios usados e 347 defesas voluntárias de torre**. Ondas de torres tiveram 132 vitórias, 208 derrotas e 94 cancelamentos válidos. Resultado máximo observado: 2296; ninguém chegou a 2500. Um teste sintético de limites confirma 2500 alcançável pela fórmula, sem demonstrar viabilidade econômica de um percurso perfeito.

Python auditou somas/tetos, recursos registrados não negativos, visitas pareadas, reserva finita, contribuição limitada à meta, ativação dos recursos de cada cenário e apoios resolvidos. Os bots consultam custos e pré-requisitos antes de tentar planos, reconhecem a torre antes de contribuir e não insistem em depósitos sem acesso. Os dados não são sorteios de pontuação final.

## Verificação e limites

Suíte Cozy e testes de filas, perfil por mundo, qualidade urbana e calendário passaram; build de produção e checagem de tipos passaram nesta rodada. Integração completa passou em 33 cenários antes da ampliação da fila; depois, o caso econômico foi repetido isoladamente pela API, verificando fallback antigo, novo RPC, fila persistida, recibo repetido, cancelamento e limite de 12. A fase de teste de limite foi prefundida apenas no banco local; os bots econômicos não receberam esse crédito.

Ainda validar com jogadores e Android: duração de sessão, clareza de planejamento, valor dos bônus, estratégias melhores que as dos bots e custo de liquidação em mundos grandes. Ainda não houve temporada humana online no novo modelo, AAB ou alteração de mapa.

Fontes atuais: `simulations/balanceamento_expresso_grupos.mjs`, `simulations/audit_express_groups.py`, `reports/cozy/economic-groups-quality-final.json`, `economic-groups-quality-holdout.json`, `economic-groups-quality-audit.json` e `economic-groups-quality-validation-audit.json`. Auditar: `python simulations/audit_express_groups.py --quality` e `python simulations/audit_express_groups.py --quality --holdout`. Repetir validação: definir `GROUP_VALIDATION=1` ao executar o simulador.
