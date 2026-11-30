# Mapa ocupado — identificação e toque

## Cenário local

Fixture sintética de apresentação: 20 impérios, 200 cidades (10 por império), 4 alianças, 24 viagens próprias, 6.561 células e uma reserva compartilhada. Não representa uma temporada balanceada, nem prova sincronização multiplayer. Dados interceptados apenas na resposta GET do navegador local; nenhuma escrita de cenário no servidor remoto.

## Mudanças

- Brasão SVG com silhueta e código estável derivado do ID, independente da ordem dos jogadores e da descoberta. Repetido no mapa, no seletor de cidades, em Localizar, no território e na lista Reinos. Código auxilia identificação sem depender de cores. Não é ranking.
- Reinos abre uma lista com nome, brasão e relação (próprio/aliado/outro); tocar centraliza no território conhecido. Não expõe proprietários ocultos pela névoa.
- Toque que alcança várias cidades abre uma escolha com alvos grandes, inclusive na divisa entre donos diferentes. Não envia ação de jogo.
- Brasões sobrepostos são omitidos da cartografia; todos continuam disponíveis na lista. A visão Mundo usa pontos menores e omite rotas individuais, conservando o total. Região e Detalhe mostram as viagens.
- Viagens próprias: cruz para ataque, triângulo para coleta e ponto para exploração. Rotas continuam indicativas; não inventam posição ou tropas de outros jogadores.
- Reserva compartilhada exibe os dois brasões e texto de acesso compartilhado, inclusive para o primeiro proprietário. Não altera concessões ou recursos.
- Fronteiras calculadas em memória por conjunto de territórios; recorte da névoa usa apenas as células visíveis. Isso reduz trabalho repetido, sem promessa de redução de RAM medida.

## Validação

PASS: teste touch 360×740 e 390×844, três escalas, escala de cinza, ausência de sobreposição entre brasões renderizados, escolha entre cidades vizinhas próprias e aliadas, 20 fronteiras, 24 viagens regionais, lista de reinos, busca de aliado/outro império e dois donos na reserva compartilhada. Sem erros JavaScript.
PASS: território aliado separado das cidades. O teste centraliza em (32, 30), verifica o brasão e toca diretamente no terreno para confirmar o dono em 360 e 390 px. Capturas crowded-360-outpost.png e crowded-390-outpost.png.
PASS: jornada de mapa novo (arrasto, zoom, toque, persistência e ajuda inicial).
PASS: testes geométricos/cartográficos e códigos distintos para os 20 IDs da fixture.

Comandos: iniciar `node simulations/run-cozy-mobile-review.mjs`; executar `node simulations/test-cozy-map-crowded.mjs`; encerrar fixture com `stop`. Geometria: `node simulations/test-cozy-map.mjs`.
Evidências: reports/cozy/mobile-review/crowded-*.png, crowded-result.json. Build: reports/cozy/crowded-build.txt. Regressão integrada: reports/cozy/crowded-integration.txt.

## Limites

Teste em Chromium com toque simulado, não Android físico. Ainda falta medir fluidez/memória nativa deste cenário e observar uma pessoa nova usando os controles. Não houve publicação, alteração de balanceamento ou mudança nas regras de combate/aliança.
