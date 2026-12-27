# Vale — Prova de acabamento da margem e do quarteirão

[Prova editável no navegador](http://127.0.0.1:5187/imperio.html?mostra=vale-vivo&urbanismo=1&semente=bosque&acabamento=1). Usa a semente Bosque e salvamento local separado. A referência artística nº 1 continua sendo a meta.

## Base aprovada

A Capital conserva 440 lotes, o Castelo continua em 5 × 5 e a projeção é 2:1. Para comparar, usei as mesmas peças e posições nas versões anterior e nova. O quarteirão experimental fica do lado do acesso leste, nos lotes de x 19 a 25 e y 16 a 22. A composição geral usa 0,39×. O recorte local usa 0,77×.

## Acabamento em prova

| Trecho | Alteração | Limite atual |
| --- | --- | --- |
| Terreno e natureza | Substituí as manchas de relevo da prova anterior por taludes ligados ao curso do rio, com chão exposto, mudanças de altura aparente, pedras agrupadas e pontos de brilho na água. As copas variam de escala ao longo do bosque. | O terreno navegável segue plano. Os barrancos acompanham o desenho atual do rio e são efeitos da camada de terreno. |
| Porto de entrada e travessia | A ponte modular ganhou sombras junto aos apoios, rampas de transição, reforço dos pilares, juntas da cantaria e acabamento de pedra nas cabeceiras. O eixo da estrada faz a ligação entre os portões. | O teste usa a ponte de pedra de seis lotes da semente Bosque. A largura física, os apoios validados e as âncoras da rota seguem os do jogo. |
| Bairros | Diferenciei o piso claro do núcleo cívico, o pavimento mais quente do setor de comércio, as ruas residenciais, os pátios dos ofícios e o fundo verde dos cultivos. | A diferenciação é visual. As zonas são referências do cenário demonstrativo, sem regra de zoneamento para cidades do jogador. |
| Quarteirão | Testei luz pintada por veladura sobre os sprites existentes, com luz quente no alto e sombra fria na base, mais juntas de pavimento e sombras de contato. | A veladura ajuda a testar contraste e continuidade no mapa. Ainda falta repintar um conjunto de fachadas, telhados e bases com a mesma direção de luz em todas as orientações. |

## O que foi verificado

No Chromium em 844 × 390, selecionei pelo sprite e girei a mesma casa do quarteirão em 0,39× e 0,77×. A edição usou os controles normais da Capital. O teste confirmou também os 440 lotes, o salvamento local e as duas rotas do cenário. A captura de construção mostra o estado de edição com a grade ativa. Os resultados de comparação ficam em `reports/vale-acabamento-quarteirao/`.

O acabamento permanece opt-in. Os elementos aprovados acima são a base para continuar. A margem, a ponte e a luz do quarteirão estão disponíveis para avaliação visual. Android físico segue pendente.

A checagem de tipos e o teste de jogo padrão passaram. Em um percurso curto de câmera à mesma escala no Chromium, a primeira passagem fez 51,6 FPS no anterior e 50,6 FPS na prova. A segunda fez 60 FPS em ambos, com P95 de 16,8 e 16,9 ms. É uma amostra local com o perfil de renderização e sem a camada de animação ambiente. Nenhum APK foi gerado.
