# Ajustes locais — 01/11/2026

## Aplicado

Novos estados Cozy v2 gravam os parâmetros de balanceamento no próprio progresso. Saves existentes sem esses parâmetros mantêm divisor militar 6 e crédito local integral. Isso protege estados salvos; ainda é necessário definir uma versão por mundo antes de publicar, para não misturar jogadores antigos e recém-chegados na mesma temporada. Não houve publicação ou migração remota.

- Militar: até 300 por preparo acima da base, um ponto por 12 de força; até 200 pelas seis hordas vencidas. Recrutar sozinho não completa a área. Perder tropas reduz preparo; vitórias permanecem. Interface distingue as duas parcelas. Não há dependência de derrotar jogadores ou contribuir em torre.
- Conselho: crédito de episódios locais e estabilidade dividido pela raiz quadrada do número atual de cidades, arredondado para baixo com mínimo de um. Decretos mantêm seu peso. Expansão ainda oferece oportunidades, mas não multiplica crédito linearmente. Ex.: nove cidades recebem dois pontos em vez de seis por cuidado local. Confiança continua sustentando a influência atual. Foco social pode acelerar mérito; a mesma ocorrência não pode repetir crédito.

## Evidência

`test-cozy-balanced-weights.mjs`: início zero, degraus/caps militares, três/seis hordas, perdas, compatibilidade histórica, crédito local amortecido e repetição. PASS. Os cenários antigos de progressão agora removem os parâmetros novos explicitamente para continuar verificando o contrato histórico, com cobertura nova em teste separado. Suíte Cozy passou.

Ensaio anterior de bot simples com seis cidades no mundo 1, clássico: diário 1791 (Infra 235, Governo 250, Militar 500, Conselho 426, Conquistas 380); casual 1671 (133/250/500/408/380). Expresso: 1255 e 896. São trajetórias limitadas, não validação de equilíbrio entre as cinco áreas.

## Ainda não encerrado

Não há prova de ausência de estratégia dominante. Comparar estratégias focadas e equilibradas por custo e tempo ainda é necessário. Infraestrutura e Governo continuam ligados à expansão; não foram artificialmente igualados aos outros caminhos por multiplicador. Expresso continua dependente de filas e oportunidades de resposta. Fórmula de Conselho precisa de teste contra abandono intencional de cidades antes de reconhecer episódios. Novo contrato militar precisa de teste de pontuação na ordem exata da liquidação da sexta horda. Não chamar estes ajustes de balanceamento final.
