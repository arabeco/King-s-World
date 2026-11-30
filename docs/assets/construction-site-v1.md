# Canteiro medieval — v1

Criado com a ferramenta nativa image_gen; sem CLI/API externa. PNG RGBA original preservado, fundo transparente. Arte nova, sem substituir os PNGs existentes.

- Arquivo no jogo: `public/buildings/construction-site-v1.png`
- Dimensões: 1254 × 1254
- Recorte de renderização: [93, 216, 1222, 1068] (limiar alpha > 8; margem acrescentada pelo renderer)
- SHA-256: `b9a5635cd670246ae90b97ee04d9d14f5039bcca6d1e1f67aeda34dc10413075`
- O original tem pixels de sombra quase invisíveis fora do assunto; o recorte do catálogo considera o conteúdo visível e preserva o arquivo original.
- Entrega no jogo: otimizador de imagens existente em 128/256 px; o recorte é feito no viewBox SVG, sem alterar os pixels originais.
- Uso: detalhe auxiliar disponível no catálogo. A cidade inteira em obras é `city-construction-v1.png`; este canteiro não a substitui.

## Prompt final

Use case: stylized-concept. Create ONE production-ready game sprite for King's World, a cozy but grounded MEDIEVAL mobile kingdom strategy game. Subject: a modest medieval building worksite, not a finished castle. Isometric three-quarter overhead view matching painted, finely textured medieval city-map sprites: warm limestone, weathered rough timber, earthy terracotta and moss greens, warm daylight from upper left. A low L-shaped rough stone foundation under construction, a very simple short scaffold of irregular wooden posts and crosspieces lashed with rope, two support trestles and a few planks, small stacks of beams and building stones, one small wooden wheelbarrow with a solid wooden wheel. Rustic craftsmanship, low technology, humble and believable; NOT an elaborate neat scaffolding system. Compose as a single compact cohesive isolated cluster with a clear silhouette readable at 48–96 pixels, centrally framed, fully visible with generous clear transparent margins. Minimal little natural soil directly under the objects, irregular perimeter fading to true alpha; no square platform, no hexagonal base, no surrounding scene. Rich painterly 3D game illustration, clean antialiased silhouette, details subordinate to readability, proportions compatible with tiny map-city tokens. TRUE transparent RGBA background. No text, letters, numbers, UI, logos, watermark, progress bars, modern metal scaffold tubing, industrial cranes, machinery, concrete, plastic, hard hats, safety tape, traffic cones or modern objects. No people. Deliver a single square sprite, not a sprite sheet or mockup.
