# Cidade em construção — três etapas visuais v1

Geradas com image_gen nativo, usando referências da mesma cidade. PNGs RGBA originais preservados, sem edição de pixels.

1. **Demarcação:** ruas de terra, lotes com estacas e cordas, valas e fundações baixas.
2. **Estruturas:** paredes baixas, armações de madeira e fortificação incompleta.
3. **Acabamento:** parte dos telhados coberta, várias armações expostas, muralhas e portão ainda abertos.

| Etapa | Arquivo em public/cities | SHA-256 |
| --- | --- | --- |
| 1 | city-construction-stage-1-v1.png | 2225a61f66902878c928b4aad96f146f06af518a975419c2e2fab1bee305a5ba |
| 2 | city-construction-stage-2-v1.png | 7bb4daa9614945e26cdf47a86bef6dd292268ac3f0d4f7fb5ff1dc62acfa2c44 |
| 3 | city-construction-stage-3-v1.png | 0cf3f14fe2b269b05cc25e923a90dc96ed8a9e123352a5d3b5b3a611c34884da |

Todas têm 1254 × 1254 px. O catálogo usa o mesmo enquadramento [0, 116, 1254, 1231] nas três, com margem de renderização, preservando a escala do terreno. contentBounds registra o conteúdo individual com alpha > 8. Não há recorte destrutivo. CozyMapArt entrega as novas chaves em 128/256 px via otimizador existente.

**Integração atual:** etapas ligadas aos níveis concluídos dos cinco setores nas telas do jogo. Ver [evolução visual e arte pronta](city-evolution-v1.md) para os cortes de apresentação. Sem alteração de custos, duração ou influência.

[Prévia comparativa](../../public/previews/city-construction-stages-v1.html)

## Prompts e referências

### Etapa 1

Referência: city-construction-v1.png.

Use case: precise-object-edit. Edit the reference into STAGE 1 OF 3 of the SAME ENTIRE medieval city being built. Preserve the EXACT camera, isometric projection, city ground footprint, orientation, street network and positions of the central keep, gate and building lots. CRITICAL: this must look like the very beginning of building a whole city, with almost nothing built above ground. Remove EVERY finished building, ALL roofs, ALL towers, ALL tall walls, the market stalls, statue and castle superstructure. Replace them with visible pegged-out lots: rough wooden stakes linked by thin cords, dirt street outlines, shallow foundation trenches, just a few very low stone foundation courses no more than knee height. Mark the future outer wall with stakes, gaps and occasional ground-level foundations; mark the future keep with a larger rectangular excavation at the same rear-center location. Many vacant plots and open space; the viewer should see a planned city traced onto bare earth. Small piles of raw stone and rough beams, a couple of crude wooden trestles and one wooden handcart. NO houses, no covered structures, no scaffolding towers, no monumental entrance, no raised castle platform. Preserve the organic silhouette and a little grass at the edges. Warm earthy medieval painterly game sprite matching the reference style, clear at small map size. Keep fully in frame with transparent margins. TRUE transparent RGBA background; no text, numbers, UI, hexagon, geometric plinth, modern construction equipment, metal scaffold tubing or people. One isolated square city-foundation sprite only.

### Etapa 2

Referências: etapa 1 como alvo e city-construction-v1.png como guia de estilo.

Use case: precise-object-edit. This is STAGE 2 OF 3 of building the SAME whole medieval city. Image 1 is the edit target and strict layout reference: retain exactly its ground perimeter, paths, streets, lots, vegetation edge, camera, isometric angle, lighting and image registration. Image 2 is only an architectural/style guide for what this city will eventually become; DO NOT copy its finished buildings. Build upward on the existing pegged plots from image 1: many visibly unfinished hand-hewn timber house frames, exposed posts, crossbeams and roof trusses with NO tiles or covered roofs; a mixture of knee-to-waist-height stone walls and one-storey incomplete buildings, big open gaps and stacks of materials still visible. The rear-center keep foundation grows into a low unfinished stone structure, at most one storey, with exposed scaffolding of very simple rough wooden posts and planks lashed by rope. The outer wall is only partially raised, low and interrupted, with unfinished gate posts, not a completed arched gate and not finished towers. The city should look clearly around halfway built, structurally distinct from empty foundations but far from habitable and far from finished. Keep the central square open, no statue, no market stalls. Keep winding dirt streets clearly readable between many separate buildings; do not merge this into one large house. Rich painterly medieval game sprite, same warm limestone, brown weathered timber, earth and muted greens. TRUE transparent RGBA background, entire whole-city silhouette fully contained with clear margin. No modern materials or equipment, no metal scaffold tubes, no text, UI, hexagon, geometric platform, logos, people or watermark. One isolated square city sprite.

### Etapa 3

Referências: etapa 2 como alvo e city-construction-v1.png como guia de estilo.

Use case: precise-object-edit. Make STAGE 3 OF 3 of building the SAME WHOLE medieval city. Image 1 is the edit target and strict layout reference. Preserve its exact city ground perimeter, street network, individual building lots, trees, camera, orientation, isometric angle, illumination and registration. Image 2 is only the eventual architectural style reference. Advance construction to roughly 70 percent: about HALF the small buildings now have simple brown tiled or thatched roofs and modest plaster-and-timber walls, while the other half still show exposed roof trusses, open frames and unfinished stone walls. Keep lots of visible timber, raw stone stacks and wooden carts. Raise the rear-center keep to a modest unfinished TWO STOREYS maximum, with open upper walls and rough wood-and-rope working platforms, not a finished towering castle. Outer wall reaches varying incomplete heights, several major gaps remain, gate is unfinished with exposed woodwork. No finished grand gate, no high complete towers, no market stalls, no statue or polished decorations. This should unmistakably look like a whole city under active construction, not a completed city with a few scaffolds. Keep the main central square open and dirt streets readable. Medieval hand-built materials only, no modern metal scaffolding. Warm painterly medieval mobile-game sprite matching both references. Entire silhouette inside the canvas with transparent margins. TRUE transparent RGBA background. No text, UI, numbers, hexagon, geometric plinth, logos, watermark or people. One isolated square sprite.
