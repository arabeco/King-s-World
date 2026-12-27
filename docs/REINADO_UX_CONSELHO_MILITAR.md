# Construção, Governo e expedições — revisão dos prints

## Problemas identificados

Afonso mostrou casas urbanas visualmente encavaladas com fazendas, títulos enormes ou cortados, Crônica com texto claro sobre papel claro e preparação de expedição com campos demais ao mesmo tempo.

A colocação automática já verificava ocupação geométrica. O encaixe em frestas válidas ignorava a projeção visual dos assets e podia aproximar demais as peças. A revisão acrescenta margem automática de 0,2 lote entre obras e 0,75 lote quando uma das peças é fazenda ou pomar. Se não houver um encaixe com respiro, o jogador recebe a opção de posicionar manualmente. Peças já salvas não são movidas.

Ao navegar entre as áreas, o painel de Conselho ou Expedições podia continuar aberto sobre a página de destino. Abrir uma área da Coroa agora fecha essas camadas. O botão Conselho no fluxo guiado abre a Mesa da Coroa em Governo. A Mesa conserva os retratos, avisos e decisões rápidas. Crônica e rede continuam como consultas separadas. O título da consulta usa o nome real da seção: Crônica, Propostas, Rede de cidades ou Tesouro.

## Expedições

A preparação tem três etapas:

1. Destino e objetivo, em cartões visuais.
2. Líder por retrato e destacamento por imagem. Preparar e selecionar são ações do próprio cartão; o custo usa os ícones dos recursos.
3. Revisão de líder, equipe, duração e provisões, com confirmação de partida.

Guardas sem quartel mostram Quartel; cavaleiros ainda indisponíveis mostram Real. Batedores podem ser preparados sem Quartel na Capital, como o motor já permitia. A aba Recrutar agora acompanha essa regra.

A cena existente foi preservada e reduzida em retrato para não ocupar todo o espaço de escolha. Trocar de etapa leva a rolagem ao início. Escolhas em campo, viagem, retorno e descobertas continuam no fluxo existente. No offline por turnos, o aviso manda avançar o turno. No online, informa que a viagem continua enquanto o jogador está fora.

Nenhum asset foi criado, removido ou redesenhado.

## Cabeçalhos e contraste

Títulos menores, curtos e com quebra controlada. Recursos em duas linhas no retrato, sem sobreposição entre ouro, moradia e influência. Cartão de despacho com tinta escura sobre papel claro. Cabeçalhos e controles conferidos em 1356×610, 844×390, 568×320 e 390×844.

## Verificação

- PASS `npm.cmd run typecheck`.
- PASS `node simulations/test-construcao-rapida-25d.mjs`: cinco patamares, cidades vazias/parciais/densas, margem para doze casas urbanas perto de duas fazendas e recusa de encaixe apertado automático que continua permitido no editor manual.
- PASS `node simulations/verificar-auto-fazendas-ui.mjs`: oito construções urbanas pela interface, custo e quantidade reais no save, fazendas preservadas e margem verificada.
- PASS `node simulations/verificar-ux-conselho-militar.mjs`: quatro dimensões, Governo fecha o Conselho antigo, fluxo de três etapas, recrutamento, partida salva e Governo fecha a expedição antiga.
- PASS `node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:6262 reports/kw-ux-conselho-militar/online --candidata --aab-local --cozy`: fixture autenticada com fila offline, toque duplo, resposta perdida, reenvio idempotente, escolha de campo, descoberta, pedido pessoal, moral e recarga.

Prints em `reports/kw-ux-conselho-militar/`: `casas-fazendas.png`, `governo-844.png`, `cronica-*.png`, `destino-*.png`, `equipe-*.png` e `partida-*.png`.

A preparação de expedições descrita aqui ficou secundária à nova área [Exército das cidades](REINADO_EXERCITO.md). O conjunto foi incluído no [AAB 1.1.17](REINADO_AAB_1_1_17.md), com regras militares publicadas e teste do exército no online real. A revisão visual por si só não exige mudar o servidor. Não afirmar teste em aparelho físico.
