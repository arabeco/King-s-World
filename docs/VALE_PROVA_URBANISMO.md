# Vale — Capital circular e solo urbano

A prova abre em `/imperio.html?mostra=vale-vivo&urbanismo=1`, no servidor de desenvolvimento. Usa o mesmo mapa renderizado em Canvas, as peças existentes e um salvamento separado. A referência conceitual nº 1 é a meta artística.

## O que mudou

| Sistema | Prova anterior | Prova estrutural |
| --- | --- | --- |
| Território | 256 lotes dentro do quadrado inscrito na muralha. | 440 lotes inteiros dentro do círculo, com pequena margem junto à muralha. Cada célula de uma peça de vários lotes passa pela mesma máscara, inclusive ao girar ou mover. |
| Capital | 86 peças catalogadas em 152 lotes de base. | 200 peças catalogadas em 276 lotes de base. Há bairros junto à muralha, ruas, pátios, jardins e lotes livres reservados. A contagem inclui edifícios, estruturas e elementos catalogados de praças e jardins. |
| Solo urbano | Banho de cor da cidade e peças explícitas de pavimentação sobre gramado. | Bases, calçadas, pátios e bordas são derivados da vizinhança das peças e das vias. Jardins e cultivos conservam chão próprio. O preenchimento visual acompanha a edição, sem ocupar lotes nem alterar a economia. |
| Rio e ponte | Canal com cerca de 2,01 lotes na travessia. Ponte de quatro lotes. | Canal de 4,51 lotes naquele ponto, aproximadamente 2,24 vezes mais largo. A ponte ocupa seis lotes e ancora nas duas margens. As duas ligações territoriais do cenário passaram pela validação de rotas. |
| Florestas e relevo | Grupos mais afastados e variação de cor no gramado. | Grupos mais densos com variação determinística de tamanho, espécies existentes, clareiras e taludes ilustrados. O relevo ainda é óptico. Lotes, caminhos e seleção funcionam no plano original. |
| Integração arquitetônica | Sombras de contato e terreno em camadas. | Solo e pequena sombra direcional separados das construções, com contraste entre vias, fachadas, jardins e praças. O modelo simula contato e oclusão no chão. Os sprites ainda carregam luz e bases pintadas. |
| Castelo Real | Amplo vazio na periferia reforçava a sensação de um castelo fora de escala. | Mesmo lote de 5 × 5 e mesmo sprite. A malha e os volumes vizinhos dão escala de cidade ao conjunto. |

## Projeção e enquadramento

A projeção horizontal fica em 36 unidades. Testei alturas de 15, 18 e 21, com a mesma composição e as mesmas regras de ocupação. Na prancha, os enquadramentos de inclinação mantêm a escala da câmera em 0,39 e ajustam o centro vertical à projeção. A tomada de proximidade usa 0,46.

- **36 × 15, 2,4:1.** A cidade fica mais baixa e alongada. Mostra mais da região no horizontal, mas achata lotes e deixa pisos e margens mais comprimidos.
- **36 × 18, 2:1.** Mantém as proporções das artes atuais. Com a câmera mais próxima, lê-se melhor o encontro entre vias, casas e muralha.
- **36 × 21, 1,71:1.** Expõe mais chão entre fachadas e aprofunda a composição, com maior risco de desalinhamento entre bases pintadas e lotes ao criar novas artes.

Manteria **2:1 com enquadramento mais próximo** nesta direção, até validar uma amostra de bases modulares com uma luz comum. O teste indica que a máscara territorial e o solo urbano produzem um ganho maior que a troca de inclinação. A prova não justifica uma migração imediata para 3D. Elevação navegável, sombras de objetos sobre outras fachadas e reflexos coerentes com movimento exigiriam etapas próprias. Um próximo teste em 2D pode focar em um quarteirão, uma margem rochosa e um módulo de ponte refeito no mesmo ângulo.

## Validação

- As 761 peças do cenário passaram pela checagem de sobreposição e terreno. A travessia e as duas rotas permaneceram válidas nas três projeções.
- No navegador, construí uma casa fora do quadrado anterior, selecionei pelo sprite, girei, apliquei o luxo Nobre, movi para outro lote da faixa circular e recarreguei o salvamento.
- TypeScript, o roteiro de jogo do reinado padrão e o teste local de economia passaram.
- Em uma trajetória de câmera automatizada de dois segundos, no Chromium em 844 × 390, a primeira passagem ficou em 59,5 FPS na prova anterior e 48,6 na nova. A segunda ficou em 60 FPS, com P95 de 16,8 ms nos dois cenários. A prova inclui mais peças, além das mudanças de renderização. O teste isola o renderizador e não comprova desempenho no Android físico.
- Nenhum APK foi gerado.
