# Integração artística do Vale do Rio

## Contrato visual testado

A câmera usa projeção fixa de 2:1 e uma célula projetada mede 72 × 36 unidades. A tela inicial enquadra um trecho do vale. O terreno continua além da área editável de 22 × 22 células. Zoom e arrasto operam sobre a mesma cena. A grade aparece durante o posicionamento.

| Peça | Ocupação | Largura na cena |
|---|---|---|
| Casa rural | 1 × 1 | 66 |
| Casa urbana | 1 × 1 | 60 |
| Moinho | 1 × 1 | 81 |
| Forja | 2 × 1 ou 1 × 2 | 110 |
| Salão | 2 × 2 | 125 |
| Carvalho | 1 × 1 | 100 |
| Plantação | 2 × 2 | 132 |
| Ponte | 4 × 1 | 147 |

As larguras são uma calibração inicial de renderização. A base do lote posiciona o recorte. Os arquivos conservam a transparência e a resolução de origem de cada recorte, com ponte limitada a 550 px de largura e texturas repetíveis de 256 × 256. O canvas usa a densidade do dispositivo até 2×. A profundidade usa a borda dianteira da ocupação projetada. A seleção observa o alfa dos sprites na ordem inversa da renderização. Sombra de contato, terreno, cursos d’água e caminhos são camadas separadas.

A ponte da prova usa um enquadramento e uma direção de travessia, com apoios nas duas margens. O rio e o terreno são o suporte das peças. Os módulos de estrada, calçamento, ponte, vegetação, plantações e edifícios são entidades editáveis. A arte é original desta prova, em um único estágio por edifício. As cinco famílias têm dois recortes de orientação. A orientação muda o recorte e, quando necessário, a ocupação. O salvamento local deste recorte usa a versão 2.

## Verificação local

Em Chromium no computador, com viewport horizontal de 844 × 390 e toque emulado, foram verificados carregamento da arte, pinça, seleção pela silhueta, posicionamento, giro, movimento, bloqueio por água e por ocupação, apoios da ponte e retorno ao estado salvo. Em uma sequência sintética de zoom de 120 quadros, os intervalos de quadro foram de 16,7 ms na mediana e 33,4 ms no percentil 95. A medição foi feita em navegador desktop em modo headless e precisa ser repetida na WebView de um Android físico.

## Produção dos recortes

Os três pedidos abaixo foram executados com o gerador integrado. O jogo carrega WebPs derivados das pranchas de origem, com cada peça recortada e os materiais divididos em texturas independentes. Os arquivos ficam em [native-app/prototype/art](../native-app/prototype/art).

### Edifícios, carvalho e plantação

> Generate ONE original game sprite sheet, landscape 4-column by 3-row exactly (12 equally spaced slots), transparent background, high detail realistic historical European medieval architecture as unobstructed orthographic isometric game sprites at a fixed true 2:1 dimetric view (ground axes slope ±26.565 degrees, no perspective). Original designs, no recreation of any existing game. Light from upper left, soft ambient occlusion, muted warm brown, ivory limewash, grey stone, moss green. ALL objects stay fully inside their slot with wide empty margins on every side, no overlaps, no labels or grid lines, no extra objects. Seamless game geometry means buildings must be cut at their foundation: no diorama slab, no grass platform, no trees around buildings, no floor tile; bake subtle contact shading only. Rows in strict order left to right. Row 1: small timber and thatch cottage with front door facing lower-left; same cottage rotated 90 degrees with front door facing lower-right; narrow 2-storey stone-and-timber house with clay roof and front door facing lower-left; same narrow house rotated 90 degrees with front door facing lower-right. Row 2: round stone windmill with sail facing lower-left; same mill facing lower-right; open sided blacksmith workshop with warm forge light facing lower-left; same smithy facing lower-right. Row 3: small medieval village council hall in light stone and slate roof entrance facing lower-left; same village hall rotated 90 degrees entrance facing lower-right; mature leafy oak tree with visible trunk opening to soil seamless transparent base; rectangular harvest wheat field with planted rows and no fence, seen in exact same isometric 2:1 camera. Sprite sheet, NOT a scene or poster. Each of the 12 assets should be unmistakably separate. True alpha background. No artificial drop shadows beyond objects.

### Materiais de solo e água

> Create ONE raster texture sheet, two-by-two four slots, square overall, straight down orthographic orthophoto material swatches for a grounded original realistic medieval strategy game. No text and no edges or frame. Each quadrant is filled edge to edge by a material texture with dense fine detail, low contrast enough to work underneath buildings, softly diffuse illumination, no shadows, no individual large scene objects. Top left natural temperate valley grass in medium green with varied olive grass tufts and traces of brown earth. Top right packed tan earth cart path with subtle tracks and scattered tiny pebbles, muted pale taupe. Bottom left irregular medieval cobblestone paving, grey-beige warm stone with fine mortar, natural scale. Bottom right dark teal calm river water, subtle tiny ripple streaks, naturalistic, matte. Four quarters strictly equal size meeting along perfectly straight clean axes, no separators, from the same visual world. Each is a texture crop, not a perspective scene.

### Ponte

> Original game asset on a genuinely transparent background: one medieval wooden footbridge spanning left to right diagonally along the lower-right ground axis in an orthographic isometric 2:1 game camera (slope +26.565 degrees). A straight gently arched reddish oak plank deck, hand-hewn weathered rails on both sides and grounded cut-stone abutments, no land, water, scenery or backing slab. Full sprite inside the frame, generous margin. Realistic textured medieval strategy artwork, muted weathered warm wood, leaf-green undertones, soft diffuse light from upper left. Clear readable silhouette from strategy camera. No text. No perspective distortion.

## Cidade de demonstração

A cena atual usa uma área editável de 36 × 36 células. Contém 50 edifícios e 204 peças ao todo, com praça de pedra, bairro de casas urbanas, vila rural e campos. O salvamento da demonstração usa a versão 3, separada do recorte menor. A cena reaproveita os recortes originais do primeiro vale e acrescenta seis peças produzidas com o gerador integrado. São arbusto, pedras, fonte, banca de mercado, jardim e flores. Os arquivos estão no [diretório de arte do protótipo](../native-app/prototype/art).

As ruas e os recortes ordenados são preparados novamente quando o mapa muda. Durante o movimento da câmera, o renderizador conserva os trechos de terreno já rasterizados, reutiliza a sombra de contato e desenha os recortes visíveis. As manchas de cor do solo usam coordenadas do mundo para conservar sua posição entre trechos.

O teste em Chromium confirmou as 106 células da rede viária conectadas, 204 peças sem colisões iniciais, 23 arquivos de arte carregados, seleção por silhueta, edição e persistência, pinça e modo de contemplação. Em viewport horizontal de 844 × 390 no computador, a sequência sintética de zoom de 120 quadros mediu 16,7 ms na mediana e 33,4 ms no percentil 95. A medição em WebView Android física segue pendente.

### Prompt dos adereços

> Create ONE original transparent-background medieval strategy game sprite sheet, exactly 3 columns by 2 rows in landscape, six separate objects with generous transparent gutters. Fixed orthographic 2:1 dimetric camera, ground axes rise and fall ±26.565 degrees, soft sunlight from upper left. Realistic painting with fine texture, a restrained earth and olive palette, weathered natural materials and clear silhouette from far away. No grid, text, border, other props, diorama slab, base tile, cast shadows or backing. Row one: (1) low clump of wild hedgerow vegetation in deep olive and sage with small warm white wildflowers; (2) squat cluster of three grey weathered field stones with subtle dark moss; (3) small round medieval stone fountain under waist height, shallow clear blue water and one central short carved pedestal, no garden or decoration. Row two: (4) small medieval market stall wooden stand with a muted rust and faded cream canvas roof and a few baskets of vegetables within its footprint; (5) small ornamental medieval garden patch with sparse flowering herbs, soft natural irregular edges, flower bed only, no fence no stone tile; (6) small wildflower meadow clump with pale butter-yellow flowers and short grasses, no base. All objects fully inside their individual slots, no contact between elements, alpha transparency preserved. Match a grounded game with stone, timber houses and a navigable river, original artwork.
