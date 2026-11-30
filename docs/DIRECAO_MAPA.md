# Mapa — estudo revisto em 30/10/2026

## Direção atual

- Até **20 jogadores**, substituindo a proposta anterior de 50.
- Mundo um pouco menor: proposta de raio 34, **3.571 hexágonos**, cerca de 27% menos que os 4.921 do mapa antigo.
- Planejamento visual com **7 cidades por império (140 no total)** e teste de ocupação com o limite de **10 por império (200)**.
- Nascimentos espalhados pelo interior. Expansão ao redor das capitais, com vários vizinhos possíveis, sem corredores radiais nem corrida para o centro.
- Poucas áreas grandes de ouro e materiais. O exemplo usa **8 áreas (4 de cada tipo), com 53–87 hexágonos cada**. Quantidades, reservas e distâncias ainda não são balanceamento aprovado.
- Terreno aberto. Arte de montanhas, rios ou florestas não impõe bloqueios de construção. Ocupação e requisitos do jogo precisam ter indicação própria.

## Vitória: revisão de direção

O objetivo atual é alcançar **1.500 de influência**. Não depende de posição, viagem ou construção. Uma obra monumental pode voltar à discussão futura. A regra está na seção 2 de [REGRAS_DO_JOGO.md](REGRAS_DO_JOGO.md) e foi implementada no motor e em Conquistas → Vitória.

O estudo não destaca Portal nem reserva o centro como destino. Publicação online ainda não foi confirmada.

## Território e recurso são coisas diferentes

Cada área de recurso é um conjunto contínuo de células, com uma identidade, um contorno externo e um símbolo principal. O exemplo mostra áreas anexadas por um império e áreas compartilhadas por dois aliados. Participantes são dados ilustrativos; ainda não há cálculo real de chegada, acordo ou contribuição.

A reserva pertence à área; não deve ser multiplicada pelo número de hexágonos. Ao esgotar, desaparecem a marcação e o símbolo do recurso. **As cidades, os territórios anexados e suas fronteiras permanecem.** O botão do protótipo permite conferir essa separação, para uma área ou para todas.

O motor já mantém identidade de área por distrito/recurso, reserva única, células integrantes, anexação, acesso por aliança vigente e esgotamento persistente, com compatibilidade dos saves. Essa integração não substituiu a geração histórica pela distribuição de oito áreas do estudo. A reserva é separada do território, que permanece após esgotamento. Em 31/10/2026, as RPCs e permissões foram verificadas no Supabase real; a web atualizada ainda não foi publicada.

## Distribuição e apresentação

A distribuição é uma fixture para estudar espaço e leitura, não uma simulação de temporada. Cada capital tem dez posições distintas de cidade; as fases mostram uma, sete ou dez. A expansão cresce em várias direções. Regiões de proximidade ajudam a gerar a fixture; **não representam limites de expansão impostos ao jogador** e não aparecem como bloqueios no mapa.

As regiões dos vinte nascimentos têm pelo menos três outras regiões vizinhas. Isso demonstra alternativas espaciais; não garante encontros reais, diplomacia ou alcance de ações.

Aldeias de exemplo ficam a dois passos de cada capital no início. As distâncias ao recurso mais próximo de cada tipo variam: ouro de 0 a 17 passos, materiais de 0 a 16. Zero indica nascimento dentro da mancha de recurso. Essas assimetrias estão registradas para avaliação futura, sem tentar balancear agora. NPCs também aparecem no mapa.

Usar as cidades PNG existentes, pequenas na visão regional, e pontos no mundo inteiro. Hexágonos e ocupação ficam visíveis. Zoom por botões, roda ou pinça tem limites; afastar não gera mais mapa. Selecionar um ponto abre seu detalhe. O exemplo revela o mapa inteiro; descoberta e neblina deverão respeitar o servidor na integração.

## Tratamento visual da prévia

A apresentação foi separada em `prototypes/mapa-v1/map-renderer.js`; geração, territórios e reservas continuam em `mapa.js`. Esta rodada não altera posições, tamanhos, reservas, influência nem vitória.

- Fronteiras contínuas, com sombra estreita e preenchimento leve; a terra continua visível.
- Brasões numerados para cada império na visão geral e nomes na visão regional. Seu império usa estrela e destaque verde. Cores são apoio, não a única identificação.
- Ouro com afloramentos de rocha e materiais com bosques desenhados no canvas. Os contornos tracejados e suas cores diferenciam recursos das fronteiras políticas.
- Contornos externos unidos e cantos suavizados apenas na apresentação; as células integrantes continuam iguais.
- PNGs existentes de capital, metrópole e mina, com escala legível. O fundo usa um recorte da textura existente, sem o monumento e os caminhos convergentes do centro da imagem original.
- Nomes evitam sobreposição na visão geral; quando deslocados, linhas finas ligam os rótulos às áreas. Parte dos nomes pode ser omitida no zoom distante para preservar a leitura dos brasões.
- Ao selecionar, o painel separa proprietário da terra, extensão do recurso e acesso individual ou por aliança. Tocar numa cidade identifica a cidade mesmo dentro de uma área de recurso.
- A legenda diferencia linha contínua de fronteira e linha tracejada de recurso. Escape fecha o detalhe no desktop.

A arte dos bosques e afloramentos é cartográfica e ilustrativa. Não cria barreiras, novas células nem recursos adicionais. A representação definitiva do terreno continua para uma próxima rodada.

## Referência histórica e compatibilidade

O mapa antigo, em `lib/world-map-config.ts`, tem raio 40, diâmetro 81 e `1 + 3 × 40 × 41 = 4.921` células jogáveis. A descrição “81 × 81” não conta corretamente o domínio hexagonal.

O motor cozy atual limita q/r a ±40 sem o terceiro limite axial, permitindo potencialmente 6.561 coordenadas. A mudança de domínio deve ser explícita e preservar posições de partidas existentes. O novo raio e o limite de vinte jogadores só existem nesta proposta visual, não foram aplicados às partidas.

## Prévia e verificação

Abrir `prototypes/mapa-v1/index.html`. Controles de estudo: Início, 7 cidades, 10 cidades, Esgotar/Restaurar áreas. As ações não acessam a API nem gravam na partida. Arte existente: `public/world/main-map0.png`, cidades e ícones PNG.

Verificação local: `node docs/prototypes/mapa-v1/check.cjs`.

- 3.571 células, 20 capitais, 140 e 200 cidades em posições únicas.
- Oito áreas grandes, seleção de área compartilhada e esgotamento individual/global.
- Identidades das cidades e territórios preservados após esgotamento.
- Alternativas de vizinhança na distribuição dos nascimentos; ausência do Portal central no estudo.
- Chromium em 390×844 e 360×640, sem overflow horizontal, sem erros de página e zoom limitado.
- Toque real na capital e no rótulo de recurso, identificação separada de território/acesso e fechamento por Escape.
- Capturas inspecionadas nas visões geral, regional e área compartilhada; PNGs do canvas também aguardam carregamento antes da captura.

Capturas atuais: `mundo-1-cidades-390.png`, `mundo-7-cidades-390.png`, `mundo-10-cidades-390.png`, `esgotado-390.png`, `area-compartilhada-390.png`, `regiao-390.png`, `territorio-390.png` e variantes 360.

Capturas antigas sem o número de cidades no nome (`mundo-390.png`, por exemplo) pertencem ao estudo anterior. `terreno-conceito.png` é um primeiro conceito descartado, gerado com ImageGen: terreno aéreo medieval sem UI/texto/cidades, vale verde com rio, bosques, rochas, luz matinal e clareiras para sprites. Não é consumido pela prévia atual.

Próximo checkpoint: avaliar composição e escala visual. Balanceamento, arte final e integração no jogo são etapas posteriores. Nenhuma publicação, migração de partida ou alteração de backend foi feita por este estudo.

## Atualização: áreas no servidor e elementos monumentais

O servidor agora mantém reserva canônica por distrito/recurso, anexação e territórios persistidos separados do saldo. O painel permite anexar e compartilhar em aliança; a coleta revalida o vínculo atual. A migração conserva os saldos antigos, inclusive reservas já debitadas para ordens. Ver seção 8 de [REGRAS_DO_JOGO.md](REGRAS_DO_JOGO.md) para a compatibilidade dos distritos de até 8×8 coordenadas; não é uma migração automática para as oito manchas fictícias desta prévia.

Seis distritos externos em disposição hexagonal e um central distinto foram adicionados como elementos separados, no jogo e no estudo. Cada um reserva 37 células. Novas cidades são impedidas nesses espaços; históricos são preservados. O fundo `terrain-clean-v1.png` não tem o centro embutido, e o PNG original foi mantido. Doações, domínio, bônus e defesa dos monumentos contra hordas são propostas ainda sem mecânica ativa. A condição de vitória continua 1.500 de influência.
