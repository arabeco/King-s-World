# Evolução visual das cidades

A aparência usa o desenvolvimento já calculado a partir dos cinco setores: cada nível concluído soma 2% (0–100%). A mesma função getCityAppearance é usada no panorama, na coleção de cidades, no cabeçalho e indicador de obra do interior, e no mapa para as próprias cidades.

| Desenvolvimento | Aparência |
| --- | --- |
| 0–24% | Demarcação: estacas, ruas e fundações |
| 25–49% | Estruturas: madeira e paredes subindo |
| 50–74% | Acabamento: telhados parciais e muralha incompleta |
| 75–100% | Cidade consolidada; capital usa sua arte real especial |

Os cortes são de apresentação. Não alteram níveis iniciais, produção, custos, duração, influência, requisitos de maravilha ou qualquer regra de combate. A cidade consolidada ainda pode evoluir seus setores até 100%. Cidades existentes recebem a aparência correspondente aos seus níveis, sem recomeçar a progressão.

A capital inicial com cinco setores nível 1 mostra a primeira etapa (10%). Colônias já recuperadas com níveis maiores aparecem na etapa correspondente às estruturas preservadas. Ordens em andamento não antecipam nível: somente o estado confirmado muda a aparência. Não há estado visual novo persistido nem migração de banco.

## Arte adicional: cidade pronta

- Arquivo: public/cities/city-completed-v1.png
- PNG RGBA, 1254 × 1254.
- SHA-256: 909aa170ad5ad063000e5c7c2b6eabbb56bff5b71529b8385f34cf0beffc516b
- Conteúdo alpha > 8: [0, 116, 1254, 1231].
- As quatro artes usam o mesmo recorte visual [0, 116, 1254, 1231], com margem, sem alterar pixels.
- Gerada com image_gen nativo a partir de city-construction-stage-3-v1.png.
- Renderização otimizada em 128/256 px, incluindo a capital.

### Prompt

Use case: precise-object-edit. Finish building this SAME medieval city as a fully completed settled city game sprite. Preserve EXACT camera, angle, entire ground footprint, building positions, street layout and vegetation edge. Every existing exposed house frame becomes a complete modest medieval timber-and-plaster house with terracotta or brown thatch roof. Rear-center keep becomes a completed modest two-storey stone keep with brown tiled roof, no giant skyscraper castle. Finish existing outer wall at modest height with an arched wood gate. Remove all scaffolding, temporary rope lot boundaries, construction rubble and stacked unfinished materials. Keep the same winding dirt streets, small central square with a simple well, a few little planted gardens. Clear whole-city silhouette, warm painterly medieval cozy mobile strategy game style, same lighting and scale. No modern elements, text, people, UI, hexagon or geometric platform. All of the sprite fully contained, transparent RGBA background. One square isolated city sprite. This is the finished endpoint of the exact referenced construction sequence.

## Revisão do catálogo

Casas/setores, recursos, recrutamento, defesa, exploração, capital e marcos já têm PNGs. A nova cidade pronta cobre a lacuna imediata da sequência. Uma variação de cidade danificada pode ser útil depois, vinculada à integridade real; não foi criada nem usada como substituta de obras nesta entrega.

## Validação

Teste de apresentação cobre os limites entre etapas, capital inicial/final, cidade consolidada, enquadramento comum e ausência de mutação do save. A integração de navegador confere as estacas no panorama, etapa no interior e entrega otimizada durante uma ordem real de melhoria. Nenhum resultado local comprova execução Android nativa ou implantação.


Verificação desta entrega: `node simulations/test-cozy-map.mjs`, `npm run typecheck`, `npm run test:cozy:integration` (25 cenários) e `npm run build` passaram localmente. A imagem `reports/cozy/mobile-city-construction.png` foi inspecionada em tela de 390 × 844.
