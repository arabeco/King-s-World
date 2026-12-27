# Vale Vivo — Biblioteca arquitetônica e paisagem

## Biblioteca de luxo

O catálogo tem 30 famílias e 41 formas jogáveis. Cada forma recebe uma aparência própria em Rústico, Próspero, Nobre, Real e Imperial. O lote inclui um atlas Próspero em telha de barro para oito formas em destaque na Capital. Nas demais, o Próspero usa a arte existente da própria forma. A varanda, as proporções, os materiais e as fachadas diferenciam o avanço. Os lotes, os custos, os estágios funcionais e as permissões de construção seguem as regras existentes.

A casa urbana, a mansão, a serraria, o moinho, a forja, o armazém, o mercado, a taverna, o palácio e a embaixada ganharam vistas traseiras próprias em I, III, IV e V. O renderizador escolhe a traseira quando ela está disponível. As outras peças usam as orientações já existentes ou espelhamento. As combinações resolvidas estão em `reports/vale-luxo/cobertura.json`.

A mostra preserva Fundação, Prosperidade e Esplendor. Para comparar a Capital com a mesma câmera e distribuição urbana, abra `/imperio.html?mostra=vale-vivo&luxo=noble`. Os valores de `luxo` são `rustic`, `prosperous`, `noble`, `royal` e `imperial`. A comparação tem salvamento separado para cada patamar. As capturas reais ficam em `reports/vale-luxo`.

## Navegação com zoom e acabamento

Durante o gesto, o terreno conserva uma resolução de cache de 0,625 pixel por unidade, com os detalhes de margem ativos. Os objetos conservam o mosaico de 0,75. Isso evita reconstruções em série nos limiares e preserva os sprites, as sombras e a ordem de profundidade. A ficha de seleção continua usando as máscaras originais. A resolução normal volta quando o gesto para.

A comparação de 500 construções em Chromium headless usou o mesmo trajeto com quatro modos. Sem a mudança, o P95 do quadro foi 50,1 ms. Com apenas a estabilização do terreno, 33,3 ms. Com apenas a estabilização dos objetos, 50,1 ms. Com as duas juntas, 16,9 ms e 59,0 FPS médios. O P95 do tempo de desenho do terreno passou de 48,9 ms para 0,4 ms. As trocas de textura observadas caíram de uma decodificação para zero. O teste sintético alterna a presença das muralhas junto com a aproximação e mede renderização, não latência de toque no Android.

O acabamento usa três atlas gerados com a ferramenta integrada. O pedido de arte foi vista posterior verdadeira em projeção dimétrica 2:1, mesma luz, recorte alfa e materiais coerentes com o luxo. A prancha Próspera reúne cais de serviço do Porto, abside da Catedral, bastidores do Teatro, carga do Mercado, pátio do Palácio, Prefeitura cívica, alojamento do Quartel e traseira do Moinho. As outras duas pranchas trazem o Quartel em Rústico, Nobre, Real e Imperial e a Prefeitura no Real. Os recortes WebP e suas versões de distância estão em `native-app/prototype/art`. As demais orientações existentes continuam disponíveis.

A Capital ganhou uma faixa de jardins perto dos passeios cívicos. Vale Verde dá mais espaço aos pomares e às hortas próximas às áreas produtivas. A Vila do Sul mantém uma clareira pequena cercada de árvores. A densidade dos efeitos nos aparelhos mais rápidos foi reduzida um pouco para deixar espaço entre pedestres, carroças e fumaça.

## Vale observável

Banco, Porto, Universidade, Teatro, Templo, Hospital, Casa das Guildas e Catedral receberam outras 32 vistas traseiras, em I, III, IV e V. As fachadas Prósperas desses tipos usam as orientações anteriores. A mostra acrescenta uma rua curta e comércio na Capital, atividades rurais em Vale Verde e uma roça na fundação da Vila do Sul. As peças passam pela validação territorial e pelas duas ligações viárias existentes.

Bandeiras próximas aos edifícios públicos acompanham o vento, e tufos ao pé de árvores e pomares balançam discretamente. O rio usa filetes que acompanham suas curvas. Chaminés variam a cadência e o tamanho da fumaça. Pedestres alternam ida, volta e pausa e se concentram perto de praças, mercados e oficinas. Carrinhos seguem os caminhos territoriais. Os moinhos voltados para a câmera têm corpo e pás separados nos cinco luxos. A vista traseira conserva as pás incorporadas ao sprite. Com movimento reduzido, as pás dianteiras permanecem visíveis e estáticas.

A camada ambiental usa três orçamentos, escolhidos inicialmente por memória e núcleos lógicos quando o navegador expõe esses dados. Ela diminui a cadência e o número de efeitos depois de atrasos repetidos. A câmera suspende os efeitos enquanto se move. A composição estática usa mosaicos de 512 unidades para reduzir o risco de desenhar todo o chão a cada quadro quando a câmera atravessa os limites do cache. A leitura de textura em repouso continua na resolução normal.

No mesmo trajeto de panorâmica, a versão de mosaicos 1.024 registrou 63 quadros em desenho direto e P95 de 33,4 ms com terreno e rio. A de 512 registrou zero e P95 de 16,9 ms. A mostra com interface, a DPR 1, passou de 36,3 para 58,9 FPS na recorrida com zoom fixo a 0,73. O perfil roda com movimento reduzido para medir as camadas do mapa. A camada ambiental foi medida separadamente, em repouso, com P95 de trabalho de 2,0 ms. Pedestres, água, carrinhos, vento e fumaça registraram P95 de 1,3, 0,6, 0,4, 0,3 e 0,2 ms, respectivamente.

Na viagem sintética de 500 construções, a panorâmica aquecida marcou 60 FPS e P95 de 16,8 ms. A sequência com travessia e zoom marcou 39,6 FPS e P95 de 66,7 ms. Dos 22 quadros acima de 40 ms, 16 ficaram nos trechos de entrada e saída da aproximação máxima. Nesses dois trechos houve 20 quadros com terreno direto e 66 novas renderizações de mosaicos de terreno. A medição mostra concentração dos atrasos no zoom, sem atribuição causal quadro a quadro. O ADB está instalado, mas nenhum aparelho estava conectado. Os relatórios ficam em `reports/vale-observavel`.

## Primeiros movimentos ambientais do lote anterior

Ondulações de luz acompanham o rio, pedestres percorrem as vias internas e carrinhos percorrem as estradas territoriais. São elementos visuais. O canvas ambiental é independente do mapa, ignora toques e usa uma resolução própria. A animação pausa durante deslocamentos de câmera, em abas ocultas ou com movimento reduzido. O zoom controla a densidade, e a cadência e a população visual são menores em aparelhos com até quatro núcleos lógicos. Chaminés selecionadas soltam fumaça baixa à aproximação. Bandeiras, pás de moinho e vegetação ainda usam arte estática.

## Desempenho do lote de luxo

A geometria das estradas territoriais é mantida enquanto rota e âncoras são as mesmas, evitando recalcular as curvas a cada movimento. A interface continuou sem commits de React durante arraste, roda e pinça. No cenário de 500 peças, Chromium headless marcou 34,7 FPS médios e P95 de 66,6 ms. Na mostra, com 1440 × 850 e DPR 1, o canvas completo registrou 38 FPS e P95 de 33,4 ms. Com a interface, foram 36,1 FPS e P95 de 50 ms. Essas duas medições desativam a camada ambiental pelo modo de perfil. A estabilidade de 30 FPS e o Android físico permanecem pendentes. Os dados estão em `reports/vale-luxo`.

## Inventário do lote anterior

A matriz cruza o catálogo jogável com os sprites do renderizador. As colunas representam a aparência usada em cada luxo. Quando há duas formas na família, as células seguem a mesma ordem dos nomes.

- **D** é arte dedicada ao patamar e já integrada. A aprovação definitiva depende de comparação de escala, orientação e leitura no lote.
- **B** é arte-base própria, usada em mais de um luxo. Pode incluir sprites de estágios funcionais.
- **E** é arte emprestada de outra peça.
- **N** é sprite novo da primeira prova.
- **↳ II** é o sprite Próspero usado enquanto o patamar indicado está ausente. **—** marca ausência também de sprite-base.

| Família | Construção | I · Rústico | II · Próspero | III · Nobre | IV · Real | V · Imperial | Observação |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Castelo Real | D | D | D | D | D | Cinco aparências em jogo |
| 2 | Prefeitura | D | D | D | D | D | Cinco aparências em jogo |
| 3 | Embaixada | B | B | B | B | B | Sprite-base novo |
| 4 | Casa rural | D | D | D | D | D | Cinco aparências em jogo |
| 5 | Casa urbana | B | B | B | B | B | Arte-base ou estágios |
| 6 | Mansão / Palácio | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |
| 7 | Fazenda / Pomar | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |
| 8 | Moinho | B | B | B | B | B | Arte-base ou estágios |
| 9 | Serraria | ↳ II | N | ↳ II | ↳ II | N | Dois pilotos próprios |
| 10 | Pedreira | B | B | B | B | B | Sprite-base novo |
| 11 | Forja / Casa das guildas | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |
| 12 | Celeiro | B | B | B | B | B | Arte-base ou estágios |
| 13 | Mercado / Banca de mercado | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |
| 14 | Banco | B | B | B | B | B | Sprite-base novo |
| 15 | Armazém | B | B | B | B | B | Sprite-base novo |
| 16 | Porto | B | B | B | B | B | Sprite-base novo |
| 17 | Templo / Catedral | B / B | B / B | B / B | B / B | B / B | Sprite-base novo / Arte-base ou estágios |
| 18 | Universidade / Biblioteca | B / B | B / B | B / B | B / B | B / B | Sprite-base novo / Arte-base ou estágios |
| 19 | Hospital / Enfermaria | B / B | B / B | B / B | B / B | B / B | Sprite-base novo / Arte-base ou estágios |
| 20 | Taverna | B | B | B | B | B | Sprite-base novo |
| 21 | Teatro | B | B | B | B | B | Sprite-base novo |
| 22 | Quartel | B | B | B | B | B | Sprite-base novo |
| 23 | Torre de vigia | B | B | B | B | B | Sprite-base novo |
| 24 | Praça | B | B | B | B | B | Sprite-base novo |
| 25 | Fonte / Fonte de mármore | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |
| 26 | Jardim / Jardim formal | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |
| 27 | Monumento / Monumento equestre | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |
| 28 | Poço | B | B | B | B | B | Sprite-base novo |
| 29 | Aqueduto | B | B | B | B | B | Sprite-base novo |
| 30 | Ponte de madeira / Ponte de pedra | B / B | B / B | B / B | B / B | B / B | Arte-base ou estágios / Arte-base ou estágios |

As 30 famílias já têm silhuetas próprias no mapa. Quinze tipos que usavam arte emprestada receberam sua primeira aparência própria. A matriz ainda repete o sprite-base quando falta uma evolução de luxo. O Castelo Real usa o sprite-base no patamar Real. A família Fazenda/Pomar ilustra por que família e variante têm de ser inventariadas separadamente. Luz e ancoragem precisam ser avaliadas no renderizador em cada variante.

## Padrão para produção

- Projeção dimétrica ortográfica fixa de 2:1, arestas do chão a ±26,565°. Câmera, luz superior esquerda e escala humana devem ser comuns ao catálogo.
- Lote lógico em `valley.ts`, largura e ancoragem em `assetScale.ts` e `landscape.ts`. Conservar largura e profundidade lógicas em todos os luxos. As portas, os pisos e as janelas servem de prova da escala. Ver cada peça entre duas casas de tamanho conhecido, de frente para uma rua e em frente a uma peça mais alta.
- Manter identificação funcional pela silhueta e pelas ferramentas do ofício. A evolução acrescenta estrutura, materiais e volume. Rústico usa madeira, pedra bruta e palha. Próspero usa telha de cerâmica e fundações tratadas. Nobre ganha pedra clara e coberturas refinadas. Real cresce em qualidade de cantaria. Imperial usa mármore e ouro com moderação.
- Transparência real, margem recortada e sombra externa do renderizador. Após revisão visual, gerar WebP, máscara de seleção e versão distante com `python scripts/build-vale-sprite-lod.py`. O sprite completo da prova tem largura de 480 px e a versão distante tem até 192 px.
- Para formas assimétricas, o plano definitivo prevê duas vistas autorais compatíveis. A primeira serraria usa espelhamento na segunda orientação armazenada. Conferir continuidade de portas e fachadas antes de aprovar a família completa.

## Primeira prova da serraria

Os arquivos `sawmill-luxury-prosperous.webp` e `sawmill-luxury-imperial.webp` já alimentam o catálogo e o mapa, com máscaras de seleção e carregamento por distância. Em ambos, bancada, madeira e pilhas de tábuas identificam a função. O Imperial acrescenta galpão arqueado, anexo coberto, cantaria clara e ferragens refinadas. Os patamares Rústico, Nobre e Real ainda compartilham o Próspero. As dimensões do lote e as condições para construir permanecem as mesmas.

Arte gerada com a ferramenta integrada de imagem e preparada para o renderizador. O pedido visual da prova foi uma serraria 2 × 1, isometria 2:1, proporções naturais, transparência, bancada e pilhas de madeira. O Próspero usa telhas de cerâmica e madeira aparente. O Imperial usa arcos de cantaria clara, cobertura azul-esverdeada, anexo e ouro comedido.

## Vale Vivo no navegador

Abra `/imperio.html?mostra=vale-vivo` no Vite de desenvolvimento. A mostra usa um salvamento separado da campanha. Fundação, Prosperidade e Esplendor saltam para três cidades do mesmo mapa, construídas com peças independentes e validadas pela ocupação. Capital, Vale Verde e Vila do Sul têm 66, 41 e 7 construções de catálogo, além de vias, vegetação, cercas, paliçada e muralha. As duas cidades maiores mostram as serrarias de luxo correspondente.

O campo diurno usa uma variação contínua de tonalidade em várias escalas. A água conservou sua geometria de jogo e passou a ter trechos de margem com pedras e juncos. As estradas territoriais ganharam acostamentos suaves, e as muralhas de pedra ganharam espessura e altura. Bosques da mostra são conjuntos de peças, posicionados fora das muralhas e validados para preservar as ligações viárias. Perspectiva, caminhos, pontes, economia e salvamentos usam o mesmo motor.

Na rodada anterior, no Chromium headless, a carga sintética de 50 a 500 peças registrou cerca de 24–27 FPS e 6,8 MiB de texturas residentes no cenário medido. As quatro estampas de chão usam outras 144 KiB de pixels. O número não representa o Android físico nem equivale a uma comparação controlada com a versão anterior. O relatório de medição fica em `reports/vale-vivo/benchmark.json`.

A transformação ambiental ainda prevê relevos mais ricos, espécies e folhagens próprias, acabamento modular de pontes e muralhas e sinais de atividade. A prova atual é uma composição densificada para conferir escala, cores e leitura sem HUD.

## Produção em lotes

| Lote | Tratamento |
| --- | --- |
| Residências | Casa rural, casa urbana, mansão e Palácio já têm arte-base própria. A evolução de luxo segue a matriz acima. |
| Produção e armazenamento | Pedreira e Armazém ganharam sprites próprios. Serraria preserva seus dois recortes de luxo. |
| Comércio e economia | Banco, Porto e Taverna ganharam sprites próprios. |
| Serviços e cultura | Templo, Universidade, Hospital, Teatro, Poço e Aqueduto ganharam sprites próprios. |
| Administração e segurança | Embaixada, Torre de vigia e Quartel ganharam sprites próprios. |
| Monumentos e decoração | A Praça ganhou sprite próprio, com monumento e canteiros na malha de pavimento. |

A ferramenta integrada de imagem produziu dois atlas originais de 4 × 2 células. Os prompts pediram isometria dimétrica 2:1, luz superior esquerda, madeira, cantaria e terracota, fundo alfa e a função e ocupação existente de cada peça. Os recortes separam o componente principal, removem resíduos do fundo e conservam a transparência. `scripts/cut-vale-sprite-atlas.py` automatiza o corte. `scripts/build-vale-sprite-lod.py` atualiza as dimensões, a seleção e a resolução para a câmera afastada. A segunda orientação usa espelhamento neste lote. Os lotes e as funções continuam nas regras já existentes. O oitavo recorte do segundo atlas é uma árvore de folha larga para variar a vegetação diurna.

## Diagnóstico de renderização

O perfil usa Chromium headless com ANGLE/Intel e aceleração 2D ativa. Com a mesma câmera e resolução de 1440 × 850, o canvas vazio e a gramínea simples aproximaram-se de 60 FPS. O terreno com tonalidade, sem água, chegou a 47 FPS. O terreno com rio sem cache marcou 34 FPS. Com o cache marcou 41 FPS. Vegetação, vias, muralhas e construções foram medidas separadamente sobre essa base. A cena completa marcou 38,5 FPS a DPR 1, 27,2 a DPR 1,25 e 10,3 a DPR 2 fixo. Na interface, a resolução adaptativa durante o movimento manteve 35 FPS no cenário DPR 2. O movimento registrado nas duas resoluções gerou zero commits do React.

O custo se concentra no preenchimento e na composição de pixels de terreno e água, amplificado pela resolução. O cache guarda pedaços das camadas estáticas com densidade igual ou superior à pedida na faixa que ele cobre. Há limite de 24 MiB e retorno ao desenho direto para zoom ou área fora do limite. No benchmark final de movimento neste ambiente, 50, 100, 300 e 500 peças registraram 36,7, 34,5, 33,3 e 34,0 FPS médios. O P95 subiu de 50,0 ms para 66,8 ms. As texturas de peças ficaram em 6,8 MiB e o cache de terreno e água usou 21,2 MiB. Dados brutos em `reports/vale-lotes/benchmark.json`. Android físico e estabilidade no orçamento de quadro permanecem pendentes. Dados brutos em `reports/vale-lotes/perfil-camadas.json`.

