# Mapa mobile — revisão local, 01/11/2026

## Implementado

- Câmera conserva a posição fracionária ao soltar o arrasto e ao restaurar a preferência local. Coordenadas exibidas continuam inteiras.
- Seleção prioriza o ícone tocado; o terreno usa arredondamento cúbico de hexágonos, evitando seleção diagonal incorreta.
- Fronteiras políticas sem preenchimento SVG implícito; rótulos das cidades mantêm distância visual constante em todos os níveis de zoom.
- Terreno contínuo, sem emendas de repetição. Torres numeradas na visão Mundo para evitar rótulos sobrepostos.
- Reservas identificadas pela textura e contorno; removidos os rótulos flutuantes de contagem que se sobrepunham em áreas próximas. Nomes e quantidades permanecem no detalhe e em Localizar.
- Névoa com menos interrogações repetidas; ajuda inicial em três passos, reaberta pelo i. Zoom por + e −, sem pinça.

## Evidência

PASS: teste de apresentação/cartografia, incluindo 5.832 pontos interiores de hexágonos, reservas esgotadas, fronteiras compartilhadas e câmera persistida.
PASS: jornada em Chromium com toque, 360×740 e 390×844: Mundo/Região/Detalhe, capital, arrasto sem salto, zoom, seleção, Localizar, reload e ajuda sem repetição. Nenhum erro JavaScript.
PASS: 34 cenários integrados, incluindo navegação móvel com cidades, reservas e viagens, comandos e sincronização. Log: reports/cozy/map-integration.txt.
PASS: typecheck local. Build de produção registrado em reports/cozy/map-build-final.txt.

Reprodução: iniciar `node simulations/run-cozy-mobile-review.mjs`; depois `node simulations/test-cozy-map-mobile.mjs`. Fixture local descartável; finalizar com `stop` no processo inicial. Teste geométrico: `node simulations/test-cozy-map.mjs`.

Capturas e resultado: reports/cozy/mobile-review/map-*.png e map-result.json.

## Limites para lançamento

Não é uma aprovação de lançamento: faltam inspeção de um reino avançado com muitas cidades/alianças/viagens simultâneas, uso por uma pessoa nova e revisão nativa Android desta versão. Nenhuma publicação, alteração de balanceamento ou escrita no Supabase remoto. A arte/geometria do protótipo HTML não foi alterada; este trabalho está no mapa real Cozy.
