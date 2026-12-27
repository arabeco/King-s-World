# Vale do Rio — Prado e rede de estradas

A textura do prado usa verdes moderados, variação suave, manchas de solo e flores pequenas. O modo iluminado conserva a água azul-esverdeada, as árvores suaves e o catálogo detalhado da Capital. O botão do sol compara os materiais do terreno. As eras e os adornos das construções usam os mesmos arquivos nos dois modos.

## Construção das vias

As ruas internas continuam encaixadas na grade, com pequenos trechos de aproximação onde a grade encontra portões e pontes. O botão **Estradas territoriais** abre a edição da rede externa. Ao traçar uma estrada, marque pontos no terreno e salve o trecho. Pontos próximos aos portões, aos lados das pontes ou aos pontos das vias existentes se encaixam. Para editar, selecione o trecho, escolha **Editar traçado**, escolha um ponto numerado e toque em sua nova posição. É possível escolher Terra, Cascalho, Pedra ou Imperial.

O renderizador preenche uma faixa texturizada sobre uma curva interpolada pelos pontos. A geometria do caminho é usada para seleção e validação. As vias de demonstração conectam Capital a Vale Verde pela ponte e Capital à Vila do Sul. Uma ramificação entre os bosques mostra como dois trechos podem compartilhar uma junção. O salvamento mantém pontos e pavimento separados das peças de construção e pode recuperar os mundos anteriores.

O protótipo valida a passagem pelo centro de uma ponte, o desvio de células ocupadas e a entrada nas cidades pelos portões. Uma mudança em construção, travessia ou recorte que rompa uma estrada válida é bloqueada. A fundação de assentamentos, o cálculo de comércio e a progressão econômica das vias ficam para integração posterior.

## Verificação local e arte

O teste no navegador conferiu o traçado, a edição, os quatro acabamentos e a recuperação do trecho salvo. Também verificou os portões nos recortes Compacto e Amplo, as junções, o bloqueio de um cruzamento sem ponte e a mesma escolha de arte para cada edifício sob as duas paisagens. A implementação não foi medida em Android físico.

O prado foi criado com o gerador integrado e salvo em [meadow.webp](../native-app/prototype/art/meadow.webp). As estradas usam geometria do mapa e texturas em camadas.

### Prompt do prado

> Create one seamless square diffuse terrain material tile, perfectly flat top-down orthographic, original for an elegant medieval isometric strategy game. A natural temperate meadow seen at game distance, balanced muted sage and neutral mid green, low saturation medium-light but not sunny yellow or lime, not dark forest. Soft low-contrast meadow mottling, subtle dry olive and blue-sage grass, scattered very tiny sparse pale wildflower flecks, discreet little patches of soft earthy taupe soil. A textured brush-painted realistic surface with an extremely natural organic look, avoiding photoreal blades, artificial carpet, heavy noise, large flowers, large plants, trails, rocks, strong lighting, edges, vignetting, labels or scene composition. Uniform broad daylight, evenly exposed, seamless edges by design. Target material green roughly #828f60 with muted tonal variations.
