# Casa de enxaimel · prova de produção 3D

A casa junto à ponte usa [Medieval Timber Frame House, da Mint](https://mint.gg/free-3d-models/medieval-timber-frame-house). O fornecedor identifica o modelo como gerado com Mint Modeler e disponibiliza a malha e suas texturas sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). A versão do Remanso adapta escala e pivô, acrescenta varanda e floreiras em geometria própria e inclui uma oclusão calculada sobre a malha original.

| Modelo | Triângulos | Material principal | Limite das texturas | GLB |
| --- | ---: | ---: | ---: | ---: |
| Original | 19.904 | 1 | — | 2.770.304 bytes |
| Próximo | 9.154 | 1 | 768 px | 1.976.560 bytes |
| Distante | 3.000 | 1 | 320 px | 442.684 bytes |

As contagens dizem respeito à malha importada. Varanda, fundação e floreiras são peças anexas. São duas malhas carregadas e uma visível por vez, com troca por distância de zoom. A colisão usa a mesma caixa nos dois níveis. Os números do GLB não medem a memória da GPU.

## As três abordagens

| Abordagem | Onde funciona | Trabalho que continua existindo |
| --- | --- | --- |
| Procedural/modular | Ruas, jardins, fundações e famílias com peças recorrentes. O laboratório já reutiliza materiais e agrupa as malhas do cenário. | Criar módulos com acabamento de artista e controlar repetições de silhueta, cor e encaixe. |
| Modelo individual, artesanal ou assistido por geração | Edifícios com identidade própria. A casa de enxaimel testa um modelo gerado individualmente e importado. | Revisar frente e verso, escala, UV, topologia, detalhes e materiais. A geração entrega um ponto de partida, e o acabamento depende da revisão. |
| Biblioteca existente licenciada | Buscar protótipos, vegetação e componentes complementares. Esta casa testa a importação a partir de uma biblioteca CC0. | Registrar autoria, origem, permissões e modificações. Conferir compatibilidade de escala, estilo, topologia e texturas antes de adotar um pacote. |

O mesmo exemplo demonstra a importação de uma biblioteca e a revisão de um modelo gerado individualmente. Esta prova não compara o tempo de produção manual com o da geração. Para o catálogo futuro, a combinação proposta é modelar a silhueta de cada família com direção artística e reaproveitar telhas, portas, elementos estruturais e paletas onde fizer sentido.

## Reproduzir

1. Baixe o GLB original na página da Mint.
2. Gere o GLB próximo com `npx --yes @gltf-transform/cli@4.5.1 simplify original.glb near.glb --ratio 0.46 --error 0.008`.
3. Prepare as dependências Node em uma pasta de ferramentas separada com `npm install --prefix <pasta> @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.2.0`. Gere o GLB distante com `node tools/simplify_timber_lod.mjs <pasta>/node_modules near.glb far.glb`.
4. Em Python 3 com NumPy, Pillow, SciPy, trimesh e embreex, execute `python tools/prepare_timber_house.py original.glb near.glb far.glb architecture`. O script calcula oclusão local em espaço de objeto e a empacota no canal vermelho da textura de oclusão, rugosidade e metal.
5. No Godot 4.5.1, reimporte os GLBs. Com o template Web de depuração sem threads, exporte com `godot --headless --path . --export-debug Web export/index.html`. Sirva a pasta com `python -m http.server 5191 --bind 127.0.0.1 --directory export`.

Em depuração, **N** alterna o mapa de normais e **O** alterna a oclusão da casa próxima. A oclusão é local e acompanha a rotação da peça. A sombra projetada pela casa continua sendo calculada pela luz direcional da cena.

## Ampliação do bairro

| Recurso | Origem | Licença | Adaptação |
| --- | --- | --- | --- |
| Taverna | [Medieval Timber Tavern, Mint](https://mint.gg/free-3d-models/medieval-timber-tavern) | CC0 1.0 | Malha reduzida para 9.070 triângulos, atlas a 512 px, escala e pivô ajustados, oclusão local |
| Cabana | [Thatched Roof Cottage, Mint](https://mint.gg/free-3d-models/thatched-roof-cottage) | CC0 1.0 | Malha simplificada, atlas a 512 px, escala e pivô ajustados, oclusão local |
| Pavimentação | [Cobblestone Floor 001, Rob Tuytel, Poly Haven](https://polyhaven.com/a/cobblestone_floor_001) | CC0 1.0 | Cor e normal compartilhados entre caminhos curvos e pátio |
| Folhagem | [Tree Small 02, Rico Cilliers, Poly Haven](https://polyhaven.com/a/tree_small_02) | CC0 1.0 | Texturas de cor e alpha recompostas em um atlas de folhagem de 256 px. A malha original da árvore não foi distribuída |

## Composição da praça e paleta

A forja usa [Medieval Blacksmith Forge, da Mint](https://mint.gg/free-3d-models/medieval-blacksmith-forge), CC0 1.0. A versão da vila tem 6.998 triângulos na malha importada e atlas de até 512 px. O script `tools/tint_roof.py` repinta as regiões altas e inclinadas do atlas. A casa de enxaimel recebeu ardósia azul, a taverna recebeu terracota e a forja recebeu verde envelhecido. Normais, oclusão, UVs e geometria são preservados no repasse de cor.

Foram consultados [Stylized Medieval Village, da Polyhart](https://polyhart.itch.io/stylized-medieval-village), pela disponibilidade de GLB nativo e pela biblioteca de peças, e [Stylized Fantasy House, da Red Raccoon Art House](https://www.fab.com/listings/b9e45b18-039b-434f-9e29-951ec580d2c2), pela aplicação de materiais PBR e variação de telhados. Nenhum dos dois kits foi adquirido ou incluído. Os números de desempenho dos kits não foram medidos no Remanso.

## Materiais e acabamento da praça

Texturas do Poly Haven sob CC0, ajustadas para a paleta do Remanso e reduzidas para até 512 px.

- [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood), para vigas, varanda e detalhes de madeira.
- [Beige Wall 002](https://polyhaven.com/a/beige_wall_002), para o reboco modular.
- [Roof Slates 03](https://polyhaven.com/a/roof_slates_03), para o relevo das telhas modulares.
- [Grass Path 3](https://polyhaven.com/a/grass_path_3), mesclada ao material de terreno e usada na transição do pavimento.

O pavimento reutiliza os mapas de cor e normal de Cobblestone Floor 001. A textura vai perdendo cobertura nas bordas, onde a geometria também se aproxima do nível do solo. As casas usam uma sombra de contato projetada sobre uma pequena malha ajustada ao relevo no posicionamento, sem alterar colisão e escolha de terreno.
