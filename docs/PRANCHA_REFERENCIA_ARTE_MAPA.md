# King’s World — Primeira prancha de referência do mapa

A prancha deve definir a linguagem visual do primeiro vale jogável. Todo o kit do mapa será criado do zero. SVGs, ícones, retratos de heróis e outras pessoas, além de fundos úteis, podem entrar na interface, nos relatos e nos painéis.

[Direção de arte e mapa](DIRECAO_ARTE_MAPA.md) · [Imagem de referência](referencias/kingsworld-isometria.png) · [Plano de implementação](PLANO_IMPLEMENTACAO_REVOLUCAO.md)

## As 20 peças base

| Família | Peças sugeridas |
|---|---|
| **Solo · 3** | Gramado natural, terra batida, piso de pedra para a praça. |
| **Estrada de terra · 5** | Reta, curva de 90°, junção em T, cruzamento, ponta. |
| **Rio · 4** | Água aberta, margem reta, curva de margem, ponte simples de madeira. |
| **Construções · 5** | Casa rural de madeira, casa urbana de pedra e enxaimel, moinho de vento, oficina de forja, salão do governador. |
| **Entorno · 3** | Horta ou plantação, árvore adulta, trecho de cerca de madeira. |

As cinco peças de estrada e as margens são famílias de formas para validar o estilo. Na produção, testar versões nos eixos diagonais do mapa, com as bordas nas mesmas posições. Onde houver textura ou iluminação direcional, conferir cada variante na composição antes de espelhar. A praça pode ser montada com módulos de piso.

## Como montar a referência

- **Uma cena pequena montada.** Use a mesma imagem da casa rural e do moinho que aparecem isolados. Ligue-os por um caminho que segue até a ponte. Do outro lado, coloque a casa urbana e o salão junto da praça. Esta montagem é o teste de consistência da prancha.
- **Peças isoladas.** Organize por família, com nomes curtos e espaço suficiente entre elas. Mostre a projeção da base em uma camada guia. Mantenha a escala relativa entre todas as peças.
- **Uma célula quadrada vista como losango de proporção 2:1.** Repita os mesmos eixos e a mesma inclinação da câmera. Use a porta da casa rural como régua visual para as outras construções. Como ponto de partida, teste casa rural em 1 × 1, casa urbana em 1 × 2 e moinho, forja e salão em 2 × 2. Meça a ocupação pela base no chão. Telhados e copas podem ultrapassar o contorno.
- **Uma luz e uma paleta para tudo.** Como ponto de partida, luz de cima à esquerda na tela e sombras para baixo à direita. Pedra quente, madeira envelhecida, telha de barro e ardósia, verde natural e água discreta. Procure variação de material com o mesmo contraste geral.
- **Encaixe no chão.** Na prancha, marque a célula ocupada e um ponto de ancoragem na base de cada construção. Para os PNGs finais, exporte o recorte transparente, com terreno independente e, quando possível, sombra em camada separada.

Se for começar com uma amostra pequena, faça **seis peças**. Gramado, estrada reta, margem reta, casa rural, moinho e árvore. Monte-as juntas e confira ângulo, luz e escala antes de expandir a prancha.


## Prancha de evolução e rotação

A [prova territorial em execução](VALE_PROVA_TERRITORIAL.md) usa Rústico, Desenvolvido e Próspero como os três estágios do teste. Essa seleção permite comparar uma distância visual maior dentro do mesmo lote.

Cruzar as cinco construções base com Rústico, Desenvolvido e Próspero, em duas orientações por peça, frente esquerda e frente direita. Montar uma linha por construção e uma coluna por combinação de estágio e orientação. Este arranjo permite comparar a mesma porta, base e silhueta. O lote inicial tem 30 recortes de construções. Acrescentar Consolidado e Monumental elevaria a matriz para 50. As quatro orientações nos cinco estágios elevariam a matriz para 100. Terrenos, variantes decorativas e peças de encaixe têm contagens próprias.

Registrar por sprite a construção, o estágio, a orientação, as células ocupadas, a âncora no chão e a face da entrada. Para peças retangulares, desenhar a ocupação em cada orientação. Usar o mesmo volume de base entre estágios sempre que possível. Produzir arquivos separados com transparência, luz comum e terreno contínuo. Uma rotação corresponde à vista da mesma construção na outra orientação, com porta, janelas e chaminé coerentes. A iluminação do mundo conserva a direção.

[Referência de estágios](referencias/arquitetura-estagios.png) · [Referência de orientações](referencias/arquitetura-orientacoes.png) · [Variações](referencias/arquitetura-variacoes.png) · [Kit modular](referencias/arquitetura-kit-modular.png)
