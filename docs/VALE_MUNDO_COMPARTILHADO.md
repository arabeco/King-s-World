# Viabilidade de um Vale compartilhado

Este documento registra a primeira prova. A [etapa do piloto privado](VALE_PILOTO_PRIVADO.md) substituiu as dimensões experimentais por cidades de 440 lotes e documenta a integração multiplayer.

## Decisão de produto

A arquitetura atual permite experimentar um mundo persistente de até dez soberanos sem reconstruir o jogo. A prova local mostra que uma geografia comum comporta 50 cidades desenvolvidas. A parte mais cara da proposta está em tratar a paisagem, os territórios e os dados visíveis como estado de um mundo, preservando a autonomia e as reservas de cada império.

Vale seguir para um piloto separado da campanha, com dois ou três participantes, condicionado à validação de permissões, conflitos, desempenho e sensação de vizinhança. O mesmo formato pode acomodar um reinado individual, um mundo privado e um mundo público. Os três mudam a regra de ingresso e visibilidade. O terreno e as dez vagas permanecem estáveis.

## Prova no navegador

Abra [Vale Compartilhado](http://127.0.0.1:5188/mundo-compartilhado.html) com o servidor de desenvolvimento do projeto. Para reproduzir, execute `npm run app:dev -- --port 5188 --strictPort` no checkout do jogo. A página independente usa a semente `vale-dos-dez`. Outra configuração pode ser aberta com `?semente=outro-vale`. A URL identifica a geografia na prova. A persistência em banco de dados faz parte do piloto futuro.

- O terreno tem 360 × 208 células, aproximadamente 17 vezes a área do Vale de 66 × 66. Um único rio sinuoso e três lagos são derivados da semente antes da reserva das cidades. A vegetação se distribui sobre o mesmo campo contínuo.
- Cada soberano tem uma capital de 440 lotes e quatro reservas de 81 lotes com as dimensões dos assentamentos fundados no Vale atual. Todas as cidades respeitam um corredor mínimo de sete lotes entre suas muralhas.
- Alterne entre 1, 5 e 10 soberanos. A ocupação muda sem alterar a geografia, o desenho das cidades existentes ou as posições das vagas. As vagas inativas exibem natureza. As conexões entre reinos só aparecem com ambas as pontas ocupadas.
- Use a roda, arraste ou faça o gesto de pinça. O seletor aproxima uma cidade e o botão “Ver o Vale” retorna à vista geral. A projeção continua 2:1.
- No atlas, os planos e telhados resumem os aglomerados a partir das peças reais. No zoom regional, os bairros resumidos aparecem junto a marcos e vegetação esparsa. No zoom local, a vista passa ao detalhe completo. Nas duas escalas, o renderizador **Canvas 2D do Vale** reutiliza os sprites, o ordenamento de profundidade, o culling e as muralhas existentes. A prova filtra por regiões de 24 × 24 e aplica o culling de tela em seguida. Texturas são compartilhadas pelo pool atual.
- Os registros da amostra são gerados localmente. Os dados brutos das regiões continuam em memória. Somente os candidatos da janela são entregues ao renderizador de detalhe. Streaming de rede, descarregamento de registros e deltas são requisitos futuros.
- As estradas e pontes da maquete servem para testar continuidade e escala da paisagem. São ligações predeterminadas entre pontos do cenário com travessia ajustada à água. Traçado autorizado, encaixe de portões e terraplanagem permanecem fora da prova. As cidades da prova são observáveis e se mantêm como listas de peças individuais. Edição, economia e jogadores autenticados pertencem ao teste seguinte.

## Resultados medidos

Teste via Playwright no Chromium headless em Windows, Intel i7-10750H, viewport 1280 × 720 e DPR 1. São 75 quadros por combinação após 30 de aquecimento. A travessia é uma panorâmica de 150 quadros de Aurora a Monte Azul, no zoom de cidade. FPS e P95 vêm dos intervalos entre callbacks de animação, incluindo o tempo de apresentação observado pelo navegador.

| Soberanos | Edifícios | Atlas FPS / P95 | Região FPS / P95 | Cidade FPS / P95 |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 372 | 60,0 / 16,7 ms | 60,0 / 16,7 ms | 60,0 / 16,8 ms |
| 5 | 1.860 | 60,0 / 16,8 ms | 60,0 / 16,9 ms | 60,0 / 16,8 ms |
| 10 | 3.720 | 60,0 / 16,8 ms | 60,0 / 16,8 ms | 60,0 / 16,8 ms |

- **Travessia entre soberanos, com 10 ativos** — 52,0–54,5 FPS, P95 de 33,3–33,4 ms em duas execuções. Até 30 regiões candidatas, 744 edifícios candidatos e 410 sprites visíveis, incluindo natureza. Mudanças de janela podem reconstruir o cache de objetos. Vale medir esse custo antes de definir a estratégia de pré-carregamento.
- **Zoom intermediário, com 10 ativos** — o máximo caiu de 1.669 para 194 edifícios candidatos após o nível intermediário de detalhe. No teste inicial sem esse nível e sem o cache de terreno global, eram 12,4 FPS. O cache de objetos da cidade usa os limites globais da prova.
- O pool reportou cerca de 10,3 MiB de texturas decodificadas ao final dos testes de movimento curto com dez soberanos e 13,5 MiB após a travessia. Esses números excluem o canvas de terreno de cerca de 13,5 MiB, o cache de objetos e a memória geral do processo.
- A automação conferiu 25 sementes, capacidade das capitais, ausência de sobreposição e de lotes construídos sobre a água. O menor corredor validado foi de 7,06 células. Verificou também ocupação, navegação por seletor e arrasto, ausência de erros no console e ausência de requisições de escrita no navegador.
- As medições cobrem esta demonstração local. Rede, sincronização, chegada a regiões ainda não recebidas, memória total, interface completa e Android físico continuam pendentes.

Com o servidor ativo, execute `node scripts/test-vale-shared-world.mjs http://127.0.0.1:5188` para reproduzir os resultados e gerar as três capturas no diretório temporário do sistema.

## Reaproveitamento e impacto

| Área | Base atual | Trabalho para o mundo compartilhado |
| --- | --- | --- |
| Geografia | `valleyGeography.ts`, `valley.ts` e `93_SQL_VALE_GEOGRAFIA_VISITA.sql` já versionam a semente e propagam geografia a uma visita. O cenário e vários validadores dependem de `SIZE`. | Definir unidade de mapa, limites, hidrografia e semente por mundo. Reservar as dez áreas depois de gerar o terreno. Fixar a versão do gerador por mundo para que uma atualização futura preserve lotes e pontes. Testar muitas sementes e selecionar uma distribuição válida na criação. |
| Fundação e editor | `cities.ts` já valida a ocupação com lote inteiro, reserva fixa e corredor. `foundation.ts` calcula fundações e ligações. Editor e economia já têm operações em lote e desfazer. | Fazer a validação receber o mundo e a reserva do soberano, tanto no cliente quanto no servidor. Reservas da prova são posições de teste. O jogador pode futuramente escolher posições dentro da sua região, desde que ainda seja possível acomodar as cinco cidades. |
| Renderização | `landscape.ts` usa sprites compartilhados, atlas de resolução, culling e caches. | Parametrizar o limite dos caches de terreno e objetos, hoje presos ao Vale atual. Combinar sumário à distância, detalhe por região, pré-carregamento próximo e descarte com orçamento. Testar o salto de zoom e entradas em regiões frias no aparelho. |
| Estradas e pontes | `territorialRoads.ts` e `modularBridge.ts` oferecem rotas, âncoras e estruturas adaptáveis. | Extrair a dependência dos limites e da hidrografia atual. Definir um corredor permitido e uma ligação compartilhada aprovada por ambos, com geometria e referências aos portões verificadas pelo servidor. |
| Economia e governança | `valeEconomy.ts` simula a economia por império. A função Edge `vale-cooperation` valida comandos, e a migração 91 usa revisão e recibos idempotentes. | Conservar simulação, regras e estado privado por império. Chavear cada checkpoint por participante do mundo. Validar ações em coordenadas globais ou com transformações explícitas e publicar apenas os efeitos visíveis. |
| Salvamento e visitas | `valeCooperation.ts` mantém fila local por proprietário. A migração 87 grava por proprietário e publica uma fotografia do império, com código e privacidade. | Chavear cache local, fila, revisões e salvamentos por mundo e soberano. Usar a projeção pública de visitas como base para resumos e regiões, sem entregar o checkpoint econômico a vizinhos. |
| Ingresso, comércio e alianças | `03_SUPABASE_SCHEMA.sql` já separa `worlds` e `world_players` no jogo antigo. O Vale tem alianças de até cinco, propostas de troca e projetos cooperativos locais à sua arquitetura de dados. | Reaproveitar o desenho de associação e as regras de comércio atômico. O mundo com dez jogadores é independente do limite de cinco na aliança. Filtrar ingresso, propostas, recibos e projetos pelo mundo. A filiação e os dados do mapa de conquista antigo ficam separados do novo Vale. |

## Arquitetura recomendada

1. **Mundo e ingresso.** Identidade do mundo, semente, versão, limites e dez vagas estáveis. Associar a conta a uma vaga em transação. Convite privado, ingresso público e partida individual compartilham as mesmas regras de ocupação. Uma vaga sem soberano permanece sem marcas no terreno. Mudanças de visibilidade requerem uma regra explícita de produto.
2. **Propriedade.** Vincular cidades, peças e direitos de edição à associação entre conta e mundo. O servidor determina quem é o autor pela sessão e confere a reserva, o custo e a revisão. Testar tentativa de editar soberano vizinho e ingresso simultâneo na última vaga. Um mundo compartilhado pode ter vistas públicas dos assentamentos, com economia, população detalhada e governança privadas.
3. **Visão por região.** Um catálogo leve contém capitais, brasões, cidades e ocupação. A câmera solicita as regiões próximas por revisão, recebe dados visíveis e pré-carrega vizinhas. Manter um cache limitado por memória. Em falha de rede, exibir as últimas regiões disponíveis com indicação discreta de desatualização.
4. **Interação local.** Preview e movimentos da câmera sempre locais. Edições do próprio império podem ser otimistas, com fila offline e confirmação do servidor. Um conflito reconcilia o checkpoint com os comandos ainda válidos e restitui a prévia rejeitada. Ingressos, acordos, trocas e projetos só produzem efeitos após a transação online. Preservar o jogo solo e as partidas atuais como fluxos independentes.
5. **Sincronização.** Começar com leitura sob demanda por revisão e notificações leves de invalidação apenas para regiões observadas. Publicar e atualizar a projeção visual a partir dos comandos aceitos. Enviar a revisão conhecida na reconexão e solicitar um recorte novo quando faltarem mudanças intermediárias.
6. **Aprendizado do piloto.** Validar cinco cidades por vaga ao longo de muitas sementes. Convidar dois soberanos e verificar navegação, permissões, edição, reconexão, trocas e saída de um participante. Medir tamanho das respostas e tempo do primeiro zoom com caches frios. Repetir com dez e com Android físico antes de prometer capacidade ou fluidez.

A regularidade das posições, o terreno estilizado de laboratório e a transição abrupta entre atlas e detalhe ainda aparecem na demonstração. Um mapa de produção precisa de reservas menos regulares, LOD com transição visual, mais continuidade nas ligações e medições de entrada em região. A prova usa um mundo fixo dentro da sessão de navegador, sem Supabase, gravação de partida ou APK.
