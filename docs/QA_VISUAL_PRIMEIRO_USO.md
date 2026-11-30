# Revisão visual de primeiro uso — 01/11/2026

Objetivo: aprender uma vez e depois reconhecer o jogo por títulos, artes, números e ações. Teste local com navegador móvel por toque; não é avaliação com participantes humanos nem Android físico.

## Ajuda e telas

As cinco áreas, cidade, aliança e torres já tinham apresentações. Foram acrescentadas Coroa, lista de cidades, Tesouro, Ordens, Relatos e Influência. A jornada nova exercita **13 apresentações**; a ajuda específica de torres permanece no seu lugar e o mapa não foi alterado.

Cada apresentação usa arte e passos curtos, com fechar, avançar e concluir. Depois de fechada, não abre novamente naquela identidade de jogador no mesmo navegador, inclusive após recarregar. O botão **i** permite reabrir desde o primeiro passo. A preferência é local e por jogador da temporada; não é sincronizada entre aparelhos. Se o armazenamento estiver indisponível, a sessão aberta também lembra as ajudas fechadas.

Nos painéis da Coroa, o botão de informação foi integrado ao cabeçalho, junto ao título e ao fechar. Nas telas completas, fica junto à identificação da tela/cidade. A ajuda específica de torres não disputa esse espaço com a ajuda geral de Conquistas.

## O que aparece no uso diário

- Cinco comandos da Coroa com arte e título, sem repetir descrições abaixo de todos. Avisos de torres ameaçadas continuam visíveis.
- Tesouro com recursos, saldo, produção/hora e atalhos; explicações gerais foram para a apresentação.
- Governo sem a legenda repetida do estado saudável e as instruções de contratação/pesquisa espalhadas na tela. Os efeitos concretos dos heróis/pesquisas permanecem.
- Militar com previsão, força e ações; a explicação sobre defesa automática está na apresentação e nos detalhes consultáveis.
- Conselho com história da decisão e consequências antes de assinar. Informação operacional foi encurtada; não foram escondidos custos, efeitos ou riscos.
- Cidade com ajuda no cabeçalho, função do setor recolhida e produção representada por PNG + número + `/dia`, com nomes acessíveis dos recursos.
- Login, cadastro e recuperação com títulos compactos, sem os parágrafos promocionais/técnicos. Autenticação e requisitos dos formulários permanecem iguais.

Erros, falta de recursos, prazos, consequências de cancelamento e riscos de perda de cidade continuam explícitos quando relevantes. Não usar o princípio de reduzir prosa para esconder uma condição necessária à decisão do jogador.

## Validação local

- `test-cozy-visual-first-visits.mjs`: 13 apresentações reais, reabertura manual, não repetição, persistência após reload, imagens carregadas, ícones de ajuda com alvo mínimo de 44 px e sem ações de jogo disparadas pela navegação/ajuda. Também captura as três telas de acesso. Viewports 360 × 740 e 390 × 844.
- `test-cozy-mobile-first-use.mjs`: os 11 blocos do percurso com recursos normais passaram, incluindo obras, pagamento, fila, cancelamento/reembolso, recrutamento, herói, pesquisa e decreto. As apresentações novas são fechadas pelos controles visíveis; a jornada visual separada verifica seu conteúdo.
- Build otimizado com tipos passou; a integração geral verifica novamente navegação, foco, comandos e recuperação. A asserção da escala de tempo foi atualizada de `24 horas reais` para o rótulo compacto `24 h reais`, sem alterar o valor.

As asserções antigas também passaram a abrir “Função do setor” antes de ler sua explicação e a esperar o estado compacto “Em dia” nos relatos. A preparação sintética de chegada de guardiões foi ajustada para um instante estritamente posterior ao último salvamento: `Date.now()` podia coincidir com esse timestamp em execuções rápidas e pular a fronteira de evento pretendida pelo teste. A correção fica somente na fixture; o motor e o balanceamento não foram alterados.

Os roteiros de Android e medição foram adaptados para fechar as novas apresentações antes de seguir seus percursos anteriores e passaram por checagem de sintaxe. Eles não foram novamente executados no Android nesta rodada visual.

Reprodução em dois terminais: iniciar `node simulations/run-cozy-mobile-review.mjs`, aguardar `MOBILE_REVIEW_READY`, depois executar `node simulations/test-cozy-visual-first-visits.mjs`. O servidor/banco são descartáveis; enviar `stop` ao terminar. Não usa Supabase remoto.

Evidências privadas em `reports/cozy/mobile-review/`: `visual-result.json`, `visual-console.txt`, `visual-*.png`, `first-use-result.json` e `first-use-current-console.txt`. Build em `reports/cozy/visual-build-final.txt`; integração em `visual-integration-final.txt`. Capturas da cidade, setor, Coroa, Governo e Tesouro foram inspecionadas visualmente, além dos testes de DOM.

Continuam fora deste resultado: compreensão/diversão medidas com pessoas, toque em aparelho físico e revisão do mapa. Sem alteração de balanceamento, migração remota ou publicação.

Fechamento: **PASS em 13 apresentações, três telas compactas de acesso, 11 blocos do percurso com recursos normais, build otimizado com tipos e 34 cenários integrados**. Consolidado em `reports/cozy/visual-checkpoint.json`. Servidor, banco descartável e navegador da fixture foram encerrados.
