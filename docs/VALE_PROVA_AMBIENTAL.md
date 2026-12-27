# King’s World — Prova ambiental do Vale

Modo experimental em `?mostra=vale-vivo&urbanismo=1&semente=bosque&natureza=1`. A comparação usa a semente Bosque, a mesma câmera e a Capital de 440 lotes. As peças da cidade, a projeção 2:1 e o lote do Castelo Real foram preservados. O salvamento da prova é próprio.

- A biblioteca inicial em `native-app/prototype/art/environment` tem seis sprites transparentes (carvalho, salgueiro, pinheiro, arbusto florido, rochas e junco com flores) e quatro superfícies repetíveis (grama, solo, pedra e água). A prova usa imagens WebP individuais, máscaras pequenas e o cache de texturas existente. A escolha de copa, escala e posição da vegetação é determinística.
- O rio combina textura, rasos, leito escuro e reflexos curtos. A margem usa talude, terra e pedras, com vegetação ribeirinha posicionada pelas regras do terreno. A estrada recebeu um acostamento mais terroso e a superfície se interrompe sob a ponte, deixando o rio passar por baixo.
- A ponte modular existente ganhou maior altura de cantaria, pilares e parapeitos de pedra e um acabamento mais claro nos patamares altos de luxo. A prova mostra o exemplar imperial. A versão de madeira continua disponível no editor. O vão e os encaixes continuam calculados pelo rio. Torres receberam anéis de cantaria em pontos já definidos pelo perímetro.
- O relevo segue pictórico sobre a grade plana. Ainda há repetição nas transições da margem. As sementes e edições persistem localmente na prova. A geografia própria continua fora das visitas e da sincronização online. A aprovação visual e Android físico permanecem pendentes.

## Prompts da ferramenta integrada de geração de imagens

### Vegetação, rochas e flores

Generate an art production sprite atlas, transparent background with genuine alpha, landscape 3:2 canvas split in a strict invisible 3 column by 2 row uniform grid. Exactly six independent assets, one centered in each grid cell with wide fully transparent padding on every side, each object completely contained within own cell, no contact between cells. Upper row left a mighty deciduous oak bright jade and warm yellow leaves, center a graceful weeping willow lush lime and verdigris foliage, right a slender tall pine in warm blue green. Lower row left rounded wild shrub with a few tiny white flowers, center a cluster of low moss-covered angular limestone boulders, right low spreading clump of yellow and white wildflowers and tall emerald rushes at roots. Rich and elegant original medieval city-builder painterly realistic game art, orthographic fixed isometric 2:1, late morning clear upper-left sunlight, dimensional, contrasted clusters of foliage, granular, bright natural color (not fluorescent) with limestone and brown trunks, purposeful silhouettes readable on a tiny screen. Ground contact at bottom center; extremely minimal dirt footprint underneath, no attached square ground tile, no cast shadows outside the cutout. No text, no frames, no UI, no labels.

### Superfícies ambientais

Square texture atlas for original painterly stylized realistic medieval city-builder with high detail and rich natural subtle warm values. Four distinct square swatches in a clean 2 by 2 grid, perfectly aligned to the canvas quadrants and filling the canvas completely, no gaps, no divider, no margins, no letters, no objects. Top left rich green meadow surface viewed straight down, small fine grass blades with evenly distributed light variations; top right compacted warm dark umber moist loam fine granular crumb and tiny worn pebbles, seamless-looking; bottom left warm aged irregular pale limestone cobble road surface with muted tan stone and tiny mortar seams; bottom right emerald blue-green river water texture from straight overhead, exceedingly fine glints and diffuse caustic ripples, no waves larger than a few pixels, no bank or objects. Texture sheets, not landscape imagery. Materials consistent within each quadrant and all corners. No vignette.

## Verificação local

As três sementes Lago, Bosque e Coroa preservaram duas rotas válidas e pelo menos um local de fundação conectável. A semente Bosque preservou o descritor e as peças ao recarregar. O teste do editor confirmou construção sobre vegetação natural, plantio, proteção de árvore plantada, seleção, giro, mudança de luxo e movimentação de edifício.

Em um percurso sintético de câmera no Chromium, com a mesma semente e tela de 844 × 390, o anterior fez 51,5 FPS na primeira passagem e a prova fez 49,1 FPS. Ambos fizeram 60 FPS na segunda passagem. O teste não representa uma medição em Android físico.

## Integração na partida normal

O reinado passou a usar a biblioteca ambiental, as transições urbanas automáticas e o desenho modular de pontes. A Capital ganhou 440 lotes pela máscara circular. A abertura de um reinado novo incorpora uma mata gerada por semente, com regiões mais densas e clareiras. No editor horizontal por toque, a posição e a orientação ficam em prévia até a confirmação.

Salvamentos antigos mantêm as peças e coordenadas. O bosque de abertura só é gerado em novos reinados. A semente acompanha o salvamento privado e as peças editadas. A publicação para visitas passa a incluir também a semente, com validação de versão no RPC 92. A integração da economia cooperativa usa a mesma regra de remoção de vegetação natural durante construção e movimentação dentro das cidades.

O rio jogável ainda conserva sua geometria original. O renderizador calcula o número de arcos pelo vão, mas travessias em outros ângulos exigem que as regras de posicionamento, rotas, economia cooperativa e leitura de salvamentos passem a compartilhar a nova geometria. O perímetro continua circular, com acabamento localizado nas torres. A publicação do RPC 92 e da função cooperativa atualizada segue pendente.

No Chromium de 844 × 390, a edição por toque, a recarga com semente e a abertura de um salvamento sem semente passaram. O percurso sintético no reinado chegou a 54 FPS na primeira passagem, com P95 de 16,8 ms, e 60 FPS com P95 de 16,9 ms na segunda. Os testes locais de economia, visitas e cooperação passaram. O Android físico continua pendente.
