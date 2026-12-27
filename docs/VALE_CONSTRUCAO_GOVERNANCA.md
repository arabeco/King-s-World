# Vale do Rio — Construção e governança

A demonstração abre o mesmo mapa das três cidades. Na visão geral, a muralha circular preserva um intervalo entre a borda e o lote quadrado. Compacto e Amplo comparam a relação entre tamanho da cidade e tamanho das construções. O novo catálogo inclui edifícios de 2 × 1 e 2 × 2 para variar a ocupação dos lotes. Nenhum edifício novo é colocado automaticamente.

A paisagem ganha um lago com ilha, conjuntos de pinheiros, afloramentos rochosos e uma ponte de pedra disponível no catálogo. As peças naturais novas entram nos locais livres da paisagem. A migração conserva as peças já salvas e mantém o arquivo de salvamento anterior do navegador disponível na chave original.

Os três heróis usam retratos existentes. Uma nomeação vale para uma cidade. Transferir um herói preserva a prioridade da cidade anterior. A prévia de governança calcula população, satisfação, prosperidade, desenvolvimento e produção a partir das peças e da prioridade. Abastecimento melhora a produção, Bem-estar melhora a satisfação e Comércio melhora a prosperidade. A aptidão compatível aumenta o efeito. São indicadores instantâneos da demonstração, sem economia rodando em tempo real.

No toque, o jogador escolhe a célula para ver a prévia e confirma em Posicionar ou toca novamente na mesma célula. A colocação aparece localmente e dá um sinal visual breve. O catálogo usa as próprias miniaturas. Edifícios podem ser selecionados, movidos, girados e removidos. A última remoção pode ser desfeita durante a sessão. As cinco famílias iniciais continuam com três estágios ilustrados. Os quatro edifícios novos têm uma arte base e uma orientação espelhada para experimentar a planta.

## Arte da etapa

O gerador integrado produziu celeiro, biblioteca, mercado, enfermaria, afloramento, pinheiros, pomar, monumento e ponte de pedra. Os nove WebPs ficam em [native-app/prototype/art](../native-app/prototype/art).

> Create one original transparent background sprite atlas for the existing Vale do Rio grounded medieval strategy game, 4 columns x 2 rows exactly, generous uniform gutters, fully separated objects, centered per slot. 2:1 fixed orthographic dimetric projection, ground axes ±26.565 degrees, realistic finely textured medieval architecture of Europe, subdued moss, aged limestone, terracotta and timber, upper-left sun. No text, floor tiles, backing, scenery, or contact between objects. Top row left to right: compact timber granary with raised storage and modest clay roof; modest town library in ashlar limestone with arched windows and dark olive slate; small market hall with open oak arcade and pale ochre roof; medieval infirmary with warm brick, clear wooden entrance and no symbols. Bottom row: broad natural gray limestone outcrop with moss and low ground plants; small group of three slender conifers with transparent area around all trunks; compact fruit orchard with exactly three low fruit trees and no fence; low sandstone civic monument pedestal with a small upright carved obelisk. Transparent alpha for every asset. Original individual game sprites, not a scene.

> One original realistic medieval strategy-game sprite: narrow old pale grey limestone footbridge, single semicircular arch, weathered stones and low solid stone parapets, matching a wooden footbridge interchangeable position on a medieval isometric river. Orthographic 2:1 dimetric view, length slopes up toward the right (minus 26.565 degrees), restrained warm limestone with moss and weathering, light from upper left. Clean alpha background, isolated object, no water, terrain, trees, figures, backdrop, shadows outside bridge or text.

## Build

Executar `node scripts/build-imperio-android.mjs` no repositório gera uma variante local e horizontal com identificador `com.kingsworld.app.imperiodemo`. O pacote abre diretamente no vale e carrega o mapa e os retratos do próprio APK. A build usa uma área de preparação isolada em `.android-qa`. A persistência da prova é local. Sincronização entre aparelhos e teste físico estão pendentes.
