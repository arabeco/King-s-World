# Prova territorial do Vale do Rio

[Esquema territorial fornecido](referencias/territorios-tres-cidades.png) · [Prova visual anterior](VALE_PROVA_VISUAL.md)

A demonstração organiza 54 edifícios entre três núcleos. O centro pavimentado da Capital abriga comércio e artesanato. Vale Verde abriga campos e dois moinhos. Vila do Sul começa com quatro casas, uma banca e uma estrada entre bosques. Os três núcleos existem na mesma cena isométrica.

## Recortes de comparação

| Cidade | Edifícios no cenário | Compacto | Amplo |
|---|---:|---:|---:|
| Capital | 32 | 165 células | 221 células |
| Vale Verde | 18 | 160 células | 240 células |
| Vila do Sul | 4 | 42 células | 72 células |

As áreas são geométricas e incluem as células de circulação e paisagem dentro de cada recorte. Ambos são hipóteses de teste sobre a cidade já montada. Servem para comparar espaço residual, densidade e separação. O máximo definitivo de uma cidade continua em aberto.

Na edição, o lote inteiro da construção precisa caber em um único território. Caminhos e pontes podem cruzar o espaço entre cidades. Árvores, pedras, arbustos e flores também podem ocupar a paisagem externa. A comparação entre recortes está no controle **Limites**. O retorno ao compacto exige mover as peças que ocupam exclusivamente a faixa ampla. O estado experimental é salvo separadamente do cenário anterior.

## Identidade e evolução

Cada núcleo tem nome, localização, estágio de desenvolvimento e foco na demonstração. O modelo também tem campos de governador, satisfação e população, que aguardam regras próprias. Os rótulos aparecem em zoom afastado. A construção mantém lote, âncora e orientação durante a mudança entre Rústico, Desenvolvido e Próspero.

O recorte usa os sprites da prova anterior como estágio Desenvolvido. A produção artística atual acrescenta 20 recortes WebP originais pelo gerador integrado, para cinco tipos, duas orientações e os dois estágios adicionais. Os recortes vivem no [diretório de arte do protótipo](../native-app/prototype/art).

## Verificação local

Em Chromium, com viewport horizontal de 844 × 390 e toque emulado, foram verificados os três rótulos, os 43 arquivos carregados, os 54 edifícios, a troca de estágio com posição e orientação preservadas, o bloqueio de obras fora do território, a construção na faixa ampla, a proteção contra voltar ao recorte compacto com uma peça nessa faixa e a restauração do salvamento local. A inspeção visual do vale usou viewport de 1280 × 650. A validação em Android físico está pendente.

## Muralhas circulares e acabamento

O perímetro modular segue um círculo no chão. A grade edificável é um quadrado interno com uma faixa livre até a muralha. Os dois tamanhos de teste preservam essa relação. Em Compacto, a Capital tem 12 × 12 lotes, Vale Verde tem 11 × 11 e Vila do Sul tem 5 × 5. Em Amplo, têm 14 × 14, 13 × 13 e 7 × 7.

O acabamento vai de cercas a paliçadas altas e muralhas com espessura, alvenaria, ameias, torres e portões em arco. Os módulos são desenhados em Canvas e ordenados com os edifícios. Os portões são obtidos das travessias da rede viária, e a aproximação ou seleção de uma cidade recolhe a camada. O terreno interno recebe uma variação mais quente, com o rio preservado. A densidade continua sendo dada pelas peças colocadas. Os rótulos de cidades aparecem pequenos no zoom afastado.

## Prompts dos dois lotes

### Rústico

> Create an original game sprite sheet of the RUSTIC stage of medieval buildings, transparent alpha background, exactly 5 columns x 2 rows, very wide sheet, generous gutters, each object fully inside own slot; no floor tile, terrain, labels or other decoration. Illustrative styles of historical medieval strategy, highly detailed realistic textures, orthographic 2:1 dimetric camera with ground axes ±26.565 degrees, soft upper-left lighting, grounded calm earth hues. Each column respectively: 1 small single-storey rural home with thatch patched with straw, 2 narrow one-and-a-half-storey medieval urban home with rough timber and limewashed infill, 3 modest round windmill base in rough rubble stone and pale linen sails, 4 simple open medieval blacksmith shed and dark brick forge, 5 compact village hall with plain stone and grey wood-shingle pitched roof. Row 1 all five front doors facing lower-left, row 2 same five structures turned 90 degrees with entrance facing lower-right. All foundations tightly cropped against true alpha, 3-quarter orthographic game tiles, consistent scale, small but believable. No copying an existing game.

### Próspero

> Create an original game sprite sheet of the PROSPEROUS stage of medieval buildings, transparent alpha background, exactly 5 columns x 2 rows, very wide sheet with generous gutters, each object fully inside own slot; no floor tile, terrain, labels or other decoration. Historical medieval strategy art, highly detailed realistic textures, fixed orthographic 2:1 dimetric camera (ground axes ±26.565°), soft light upper-left, warm stone, muted mineral colors, natural architectural materials. Each column respectively: 1 small country cottage with amber terracotta tile and stone lower walls neatly maintained; 2 narrow two-storey merchant house with patterned red-and-dark-umber glazed roof and distinct widened window frames, contained base; 3 compact round dressed-stone windmill, fine natural dark teal tiled cap, fine taut linen sails; 4 open blacksmith workshop with neatly dressed stone front and slate roof, realistic glowing orange forge; 5 prosperous village council hall in carved cream stone and slate roofing, gabled dormers, slight central bell turret, restrained banners attached. Row 1 all five front doors facing lower-left, row 2 same five structures turned 90 degrees with entrance facing lower-right. Architectural richness stays in the building, constant ground footprints, transparent foundations and no diorama slab. No copying an existing game.
