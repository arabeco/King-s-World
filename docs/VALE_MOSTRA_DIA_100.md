# Vale do Rio — Mostra do Dia 100

A [Capital Máxima](VALE_CAPITAL_MAXIMA.md) é uma terceira mostra, com castelo imperial ao fundo e salvamento local próprio.

## Revisão da composição imperial

Abra `/imperio.html?mostra=capital` para ver a revisão. A Capital tem 72 edifícios nos mesmos 196 lotes. A ponte e o portão cerimonial apontam para a avenida com embutidos e para a entrada do palácio. A praça usa lajes em tom de mármore, fonte, estátuas e jardins formais. As residências nobres, as casas de telha e o bairro de ofícios formam conjuntos com silhuetas diferentes. Vila do Sul e Vale Verde continuam com quatro e 25 edifícios respectivamente.

A revisão usa os oito recortes existentes. As bordas de baixa opacidade foram higienizadas, o RGB dos pixels de transição foi aproximado do interior do sprite e a exportação passou a usar WebP sem perdas. As âncoras de base foram calibradas por peça. A sombra de contato é desenhada em camada independente. Os pisos são peças de grade, e o portão cerimonial usa a travessia viária já existente.

Em Chromium foram conferidos os 27 módulos dos pisos novos, as conexões viárias e os lotes sem colisão. A seleção e o giro do palácio, a remoção e a restauração de um módulo de piso e a reabertura foram verificados. A revisão usa a chave local v2, separada tanto da primeira mostra quanto do vale principal.

## Primeira composição

Abra `/imperio.html?mostra=esplendor` para comparar três cidades jogáveis. A mostra tem um salvamento local próprio e usa os mesmos lotes fixos, estradas territoriais, seleção, catálogo e regras de edição do vale. O Dia 100 é uma composição manual de demonstração.

| Cidade | Patamar | Edifícios | Composição |
|---|---|---:|---|
| Vila do Sul | Fundação | 4 | Casas de palha, banca e cerca simples. |
| Vale Verde | Prosperidade | 25 | Mercado, celeiro, forja, fonte, moinhos, produção agrícola e paliçada. |
| Capital | Esplendor | 52 | Palácio, catedral, casas das guildas, biblioteca, residências, praça com fonte, jardins e esculturas, ponte de pedra e muralha monumental. |

O espaço entre os núcleos recebe bosques, afloramentos, flores, um pequeno lago e as mesmas ligações viárias do império. O lago usa o material da água e é uma peça de terreno independente. As composições são exemplos que podem ser modificados no editor.

A prova carregou as oito artes novas e verificou as 81 construções e as demais peças sem colisões. O teste em Chromium confirmou as estradas, a seleção do palácio, giro, remoção, desfazer, persistência e volta ao vale com seu salvamento preservado.

## Arte

O gerador integrado produziu oito recortes em [native-app/prototype/art](../native-app/prototype/art). As orientações adicionais das construções novas usam espelhamento nesta mostra.

> Original transparent isometric sprite atlas, exactly 4 columns by 2 rows of equally spaced isolated independent medieval fantasy game pieces, each entirely within its own slot with wide transparent gaps. Highly detailed realistic handpainted strategy game artwork, natural sunlight upper left, European architectural proportions, off-white limestone and warm cream plaster, slate blue and verdigris roofing, occasional restrained brass. Fixed orthographic dimetric game camera 2:1, axes ±26.565 degrees. No caption, ground slab, backdrop, attached surrounding scenery, people, interface, outlines or casting shadows. Row1 left to right: a magnificent IMPERIAL PALACE with domed central royal pavilion, two wings, multiple blue-slate cupolas, grand pale stone steps at front, no courtyard; a tall narrow limestone CATHEDRAL with two asymmetric blue-slate spires and crisp gothic rose window; a long covered arcaded pale stone GUILDHALL with pitched terracotta roof and amber fabric awnings; an elegant compact tall NOBLE TOWNHOUSE with cream facade, dark muted teal steep roof and ornamental window boxes. Row2 left to right: a large shallow circular carved white marble FOUNTAIN with clear turquoise water and small central basin; an equestrian bronze STATUE on a low pale stone plinth, civil ceremonial historical monument; a formal clipped boxwood GARDEN with four small symmetrical rose beds, small gravel center and no enclosing walls; a single upright dark green CYPRESS with clear cutout. No copying of actual game, original designs.
