# Ateliê do Remanso

A prova roda em http://127.0.0.1:5195/. **Reconstruída** e **Modelada** trocam a mesma peça no mesmo lote. **Fachada** aproxima a câmera e **Conjunto** abre o enquadramento da ponte e da praça. A comparação usa o mesmo pivô, altura nominal de 3,14, luz, câmera e colisor. As silhuetas e larguras originais das duas construções são independentes.

## Materiais e autoria

- A Casa Azul reconstruída vem do laboratório de TripoSR e usa o modelo próximo de 10.000 triângulos e um atlas. O GLB existente permanece intacto.
- A casa modelada combina oito tipos de módulo do [Medieval Village MegaKit, por Quaternius, CC0](https://quaternius.com/packs/medievalvillagemegakit.html). Os módulos são da edição glTF gratuita espelhada na [revisão 21104b4](https://github.com/J-Ponzo/gltf-medieval-village-megakit/tree/21104b4045261c28fc312360841ed1a7b0ac8782/glTF). A montagem usa telhas, caixilhos, porta, águas-furtadas e paredes com aberturas da biblioteca. O encaminhamento da janela e as junções foram definidos durante a montagem. A casa recebeu plinto, degraus, enxaimel e chaminé próprios. O GLB de 3,38 MB tem 6.669 triângulos e 15 mapas compartilhados pelos módulos, além das peças locais montadas pelo Godot.
- A textura de cor das telhas foi convertida para ardósia azul-acinzentada. Os mapas de relevo permanecem alinhados às telhas, caixilhos e paredes. Os mapas da prova foram limitados a 512 px. O modelo dedicado possui menos triângulos e mais material por superfície, o que muda o custo de importação e desenho de formas diferentes.
- Ponte, fonte, escadas e plinto compartilham cantaria em tons quentes. O relevo e a via seguem as curvas da margem. As copas experimentais são opacas, de malha tridimensional, com três perfis de 2.350 triângulos e cor por vértice. Elas eliminam a dependência de cartões de folhas neste trecho e ainda têm acabamento estilizado. O resto do Remanso mantém suas árvores anteriores.

## Reproduzir

Para remontar o GLB, baixe os .gltf, .bin e mapas referidos pelos oito módulos listados em `montar-casa.mjs` na revisão acima. Reduza os mapas para 512 px preservando proporções e adapte a cor das telhas com os extremos sRGB `#243544` e `#c5c8be`. Execute `node atelier/montar-casa.mjs <node_modules-gltf-transform> <pasta-dos-modulos> atelier/arte/casa-modelada.glb` no laboratório Godot.

Use `godot --path . res://atelier/atelier.tscn`. O teste headless aceita `-- --atelier-smoke` e verifica a troca no mesmo enquadramento, a seleção, o deslocamento e a rotação. Para a versão Web, exporte o preset **Atelie Web** para `export-atelier/index.html`, configure os argumentos do HTML como `["res://atelier/atelier.tscn","--"]` e sirva a pasta na porta 5195. A cidade, o comparador de LOD e a campanha são entradas independentes.

As copas podem ser remontadas com `python atelier/gerar-copas.py atelier/arte`, usando NumPy, scikit-image, trimesh e fast-simplification. O script combina volumes, introduz variação no contorno, simplifica as superfícies e calcula normais e cor. A cena usa o mesmo recurso de copa para todas as árvores da respectiva família.
## Casa Azul autoral no Blender

A comparação de três versões fica em http://127.0.0.1:5229/. **Reconstruída**, **Modular** e **Blender** trocam a casa mantendo posição, rotação, câmera e iluminação. A altura foi normalizada para 3,14 unidades no Godot. As diferenças de planta, largura e posição dos detalhes são parte da modelagem de cada versão.

O arquivo `blender/Casa Azul.blend` preserva coleções separadas para fundação, enxaimel, telhados, águas-furtadas, entrada, varanda e caixilhos. A imagem conceitual está empacotada numa coleção de referência. A malha é criada pelo script sem amostrar pixels, profundidade ou contorno da referência. O atlas de cor e relevo também é gerado pelo script. A exportação agrupa a geometria após salvar o arquivo de trabalho.

Para regenerar com Blender 4.5 LTS a partir desta pasta:

```powershell
blender -b --factory-startup --python-exit-code 1 --python blender/casa_azul.py -- --blend "blender/Casa Azul.blend" --glb arte/casa-azul-autoral.glb --reference "../../lab-remanso-asset/arte/casa-azul-entrada.png"
```

As funções de cantaria, madeira, telhas e caixilhos aceitam parâmetros geométricos. A paleta e o atlas são centralizados. As proporções e a composição da Casa Azul estão em `architecture()`. Essa separação permite reaproveitar peças com proporções e acabamentos específicos de cada família.

A primeira inspeção apontou sobreposição entre telhas e forro no trecho curvo do telhado. A iteração seguinte ajustou o apoio ao mesmo perfil, fechou as empenas laterais e tornou as tábuas e talhas mais fáceis de ler. Uma etapa adicional removeu faces de forro ocultas e manteve os objetos separados no Blender com uma malha agrupada para o Godot.

Para abrir localmente no Godot, use o mesmo projeto e a cena `res://atelier/atelier.tscn` com `-- --tres-casas`. Para exportar para navegador, use o preset **Casa Azul Web** em `export-casa-azul/index.html` e os argumentos `["res://atelier/atelier.tscn","--","--tres-casas"]`. O Web anterior do Ateliê permanece em 5195.

O GLB autoral usa 20.048 triângulos, um mesh, duas primitivas e dois mapas de 768 px embutidos, com tangentes exportadas. É a versão próxima da prova. Esses números estabelecem o custo geométrico e os grupos de desenho do objeto, mas ainda faltam LODs dedicados e medição no aparelho para fechar o orçamento mobile.

## Casa Azul em escala de cidade

A variante jogável abre em http://127.0.0.1:5231/ com **Casa Azul**, **Largo** e **Vale**. Ela usa o mesmo terreno, a mesma câmera ortográfica, o editor e a seleção regional de LOD da Cidade do Remanso. O modelo mestre do Ateliê permanece separado. Esta variante só substitui a família de casas de ardósia, mantendo as outras famílias da cidade para referência de escala.

O atlas da série inclui veios e nós de madeira, mais gradações na cantaria e pequenas diferenças de profundidade entre as pedras. As vigas longas do LOD próximo ganham estreitamento discreto. Os níveis usam a mesma paleta, âncoras, altura nominal e materiais embutidos. A soleira de pedra e a sombra de contato são calculadas sobre o relevo do lote, incluindo após deslocar ou girar a casa. No Web o material leve usa a cor do atlas. O mapa de normais permanece no GLB para o material completo.

| Modelo | Triângulos na malha |
| --- | ---: |
| Mestre no Ateliê | 20.048 |
| Próximo | 11.248 |
| Médio | 7.394 |
| Distante | 3.900 |

O perfil médio reduz a quantidade de fiadas e o detalhamento da varanda. O distante preserva os volumes dos telhados, os frontões, a varanda, a chaminé e os pontos âmbar das janelas, com alvenaria e caixilhos simplificados. As três malhas compartilham um atlas de cor, um mapa de normais e dois materiais no GLB de jogo.

Para regenerar a série no Windows, rode `atelier/blender/gerar-lods.ps1 -Blender <blender.exe> -GltfModules <node_modules>` na raiz do laboratório. Requer Blender 4.5 LTS, Node.js e os pacotes `@gltf-transform/core` e `@gltf-transform/functions`. A criação utiliza a mesma gramática parametrizada do mestre. O script grava um GLB na pasta `architecture/cidade` e não sobrescreve os arquivos do Ateliê.

Para reconstruir a prova Web, exporte o preset **Casa Azul Cidade Web** para `export-azul-cidade/index.html`. Execute `node cidade/preparar-web.mjs export-azul-cidade --casa-azul-jogo`. O smoke da cidade aceita `-- --cidade --casa-azul-jogo --cidade-smoke`.

### Referência para a próxima família

- Preserve a leitura de três volumes principais e de um material dominante a distância. Uma estalagem pode ter vãos mais largos, cobertura de entrada para a rua e volume lateral mais baixo, mantendo o vocabulário de cantaria, enxaimel e telhas.
- Posicione portas, fundações e peças decorativas pela escala arquitetônica do lote. Use a mesma âncora no chão e os mesmos contornos de colisão entre LODs.
- Deixe pormenores de juntas, ferragens e desgaste para a vista próxima. Preserve beirais, frontões e a relação entre cheios e vãos na simplificação.
- Antes de replicar a família, confira a fachada no Largo e os volumes no Vale. O orçamento de Android ainda depende de medição no aparelho.

## Famílias autorais em jogo

O preset **Familias Autorais Web** carrega a Casa Azul residencial e a Estalagem sobre a mesma Cidade do Remanso. O HTML preparado com `--familias-autorais` disponibiliza a cidade de 42 construções e `bairro.html`, que acrescenta um distrito ao sul. A Casa Azul de destaque e seu mestre continuam disponíveis no Ateliê e na prova anterior.

### Gramática para a próxima família

- **Silhueta.** Defina primeiro a massa principal, suas alturas e o encontro das coberturas. A Casa Azul usa frontões transversais. A estalagem tem volume mais comprido, ala mais baixa, galeria e letreiro voltados para a rua.
- **Telhados.** Reaproveite as curvas e a espessura dos beirais. Preserve o perfil da cobertura em todos os níveis. Reserve volumes individuais para telhas que afetem a silhueta ou a leitura próxima.
- **Madeira e pedra.** Use veios, juntas e gradações no atlas. Preserve a espessura dos pilares e da fundação e reduza a quantidade de subdivisões e pedras individuais com a distância.
- **Base.** Use a mesma origem, orientação e área de implantação para todos os LODs. Separe a soleira e a sombra de contato da malha do edifício. O motor adapta as duas ao lote durante edição.
- **Materiais.** Publique um atlas de cor e um mapa normal compartilhados entre os LODs de cada família, com até duas superfícies por malha. Prefira o mesmo conjunto de materiais entre novas variantes da família. No navegador, o caminho leve usa o atlas de cor.
- **Câmera.** Confira a fachada de perto, a identidade em escala de bairro e a silhueta do Vale no mapa jogável. Confira a contagem de triângulos importada e o movimento da câmera, além da leitura numa captura.

### Orçamento da primeira prova

Estes limites registram a primeira prova. As metas atuais estão na seção Orçamento de cidade e silhuetas do Vale.

| Categoria | Próximo | Médio | Distante |
| --- | ---: | ---: | ---: |
| Moradia e edifício comum | 7.000 | 4.500 | 3.200 |
| Destaque de baixa repetição, como castelo, prefeitura ou salão | 12.000 | 8.000 | 4.500 |
| Casa Azul residencial entregue | 6.576 | 3.660 | 3.136 |
| Estalagem entregue | 6.576 | 4.372 | 1.872 |

A Casa Azul de destaque tem 11.248 / 7.394 / 3.900 triângulos. A estimativa deve considerar também superfícies, texturas, transparência da vegetação, chamadas de desenho e regiões visíveis.

### Reprodução

Execute `atelier/blender/gerar-lods.ps1` com `-Blender`, `-GltfModules` e `-Familia Residencial` ou `-Familia Estalagem`. O mestre editável fica em `blender/Estalagem.blend`. Para regenerá-lo, execute `estalagem.py` no Blender headless com `--perfil mestre --blend blender/Estalagem.blend --glb <arquivo temporário>`.

Depois de exportar e preparar o preset Web com `node cidade/preparar-web.mjs export-familias --familias-autorais`, sirva a pasta `export-familias` no localhost. Execute `node native-app/lab-maquete-3d/cidade/medir-autorais.mjs` a partir da raiz do repositório para capturar o bairro e a Estalagem. A prova compara três passagens de aproximadamente cinco segundos sobre a mesma região, no mesmo zoom, com a densidade normal e a ampliada. A instrumentação registra o intervalo entre sinais de quadro desenhado pelo Godot durante movimentos reais do cursor. Os callbacks do navegador são registrados à parte.

## Orçamento de cidade e silhuetas do Vale

Os tetos abaixo orientam os próximos modelos. São metas de produção para cada LOD e dependem da validação do conjunto em Android físico.

| Categoria | Próximo | Médio | Distante |
| --- | ---: | ---: | ---: |
| Moradia comum | 3.000 a 5.000 | 1.500 a 2.500 | 300 a 800 |
| Serviço e edifício especial pequeno | 5.000 a 7.000 | 2.000 a 4.000 | 800 a 1.500 |
| Marco de baixa repetição | 8.000 a 12.000 | 4.000 a 6.000 | 1.500 a 3.000 |

A variante de cidade traz uma superfície por edifício autoral e um atlas por família. A cor das janelas passa a integrar o atlas. No Vale, as versões de massa conservam a cobertura, os frontões, o porte e as galerias. A Estalagem ficou abaixo do teto distante. A Casa Azul comum ainda excede os tetos próximo e médio, mantendo parte da volumetria para a comparação visual.

Use `-Familia CasaAzulCidade` e `-Familia EstalagemCidade` com `gerar-lods.ps1` para reproduzir os dois GLBs. Os mestres e a variante anterior permanecem disponíveis para comparação. O preset Web contém ambas as versões para permitir a comparação na mesma build. O peso do download desse preset inclui as duas variantes.

### Medição por camada

Abra a experiência otimizada em `http://127.0.0.1:5232/bairro-otimizado.html`. O percurso reproduzível usa a resolução 1280 × 800, o mesmo zoom médio e o mesmo arrasto no distrito de 69 peças. O script `cidade/medir-autorais.mjs` recebe URL base, diretório de saída e o modo `isolar` ou `otimizar`. Registra o intervalo entre quadros desenhados pelo Godot, chamadas de desenho, primitivas e o tempo de atualização de regiões.

A medição isolada alterna casas, floresta, chão, água, contatos, material plano, LOD fixo, regiões congeladas e interface. O piso do motor mantém a câmera, a árvore de nós e o ambiente de execução, com a cena gráfica e a interface ocultas. As sombras dinâmicas já são desativadas na configuração Web. O teste de contato mede as sombras locais desenhadas sobre o terreno. A passagem de câmera mede a interface e a navegação. Selecionar e editar peças é verificado em separado pelo teste headless.

A variante otimizada deixa o renderizador Web em modo contínuo enquanto a câmera muda de posição ou zoom. Após 150 ms sem nova interação de câmera, retorna ao modo de baixo consumo. Os modos de diagnóstico `piso_continuo` e `continuo` permitem comparar a mesma travessia com o modo contínuo, tanto com mapa oculto quanto com a cena completa.

| Modelo otimizado da prova | Próximo | Médio | Distante |
| --- | ---: | ---: | ---: |
| Casa Azul residencial | 5.428 | 2.640 | 504 |
| Estalagem | 6.380 | 3.896 | 476 |

O controle direto de cadência no Chromium/ANGLE D3D11 mediu 29,2 FPS e P95 de 50,4 ms na cena completa em baixo consumo, 60 FPS e 17,7 ms com a cena oculta em modo contínuo, e 60,2 FPS e 21,1 ms com a mesma cena completa em modo contínuo. Isso isola a política de baixo consumo como a principal limitação observada nesse percurso. O custo de desenho ainda importa para escalas maiores e dispositivos diferentes. O controle de repouso conta os quadros apresentados em dois segundos, 550 ms após o último arrasto.

## Reino Autoral

O cenário de escala é separado das cenas anteriores. O mesmo conjunto autoral do Blender fornece a Casa do Vale, a feira coberta, a oficina, o celeiro e a Casa de Audiências. Carvalho, espinheiro, arbusto, rochas, flores, fonte e ponte usam o mesmo atlas. A ponte se ajusta à largura da travessia. A floresta usa duas distâncias de desenho com tronco e copa na mesma superfície. O modo apresenta a Casa do Vale em versão simples e Nobre. Mantém o perfil do telhado no nível Nobre e acrescenta cantaria, varanda, guarda e floreiras. A experiência de luxo aqui é visual.

| Patamar | Evolução proposta para a Casa do Vale |
| --- | --- |
| Rústico | Empena original, fundação simples, madeira aparente. |
| Próspero | Cantaria trabalhada, caixilhos mais fundos e melhorias na entrada. |
| Nobre | Varanda, floreiras e cantoneiras claras. |
| Real | Galeria mais longa e entrada com cantaria entalhada. |
| Imperial | Pedra clara, ferragens trabalhadas e ornamentos de metal em pontos de destaque. |

As duas primeiras versões comparadas em cena são a simples, que serve de base para Rústico, e a Nobre. Próspero, Real e Imperial ainda são propostas. Reutilize origem, implantação e contorno reconhecível entre estágios ao seguir essa matriz.

### Execução e medição

1. No Blender 4.5, rode `blender -b --factory-startup --python-exit-code 1 --python atelier/blender/vale_autoral.py -- --glb architecture/cidade/vale-autoral.glb --blend "atelier/blender/Vale Autoral.blend"` a partir da pasta do laboratório. O mestre agrupa as peças de arquitetura e paisagismo.
2. Exporte **Reino Autoral Web** e prepare as páginas com `node cidade/preparar-web.mjs export-reino --familias-autorais --cidade-otimizada`.
3. Sirva a pasta `export-reino` na porta 5233. Abra `reino-100.html`, `reino-300.html` ou `reino-500.html`.
4. Execute o mesmo script de medição com `node native-app/lab-maquete-3d/cidade/medir-autorais.mjs http://127.0.0.1:5233 reports escala` a partir da raiz do repositório. O cenário de 500 permite a comparação de camadas com `escala-camadas`.
5. Para verificar a edição local, abra `res://cidade/cidade.tscn` com `-- --cidade --familias-autorais --cidade-otimizada --reino=500 --cidade-smoke`. Use 100 ou 300 nas outras densidades.

O teste roda três travessias no Largo, uma na visão geral e mede repouso e abertura à parte. A visão geral usa zoom 74 para incluir as regiões dos dois lados do rio. Os edifícios ainda têm nós e colisores individuais no cliente. Malhas instanciadas, terreno e floresta são montados por região, com prioridade para o quadro inicial. O índice de edifícios por região acompanha deslocamento e remoção. A troca de LOD usa histerese para evitar alternância repetida junto ao limiar. O pacote Web atual inclui todos os recursos da prova e a comparação de variantes. O carregamento regional monta a cena localmente.

As medições são do navegador no computador. A qualidade visual, estabilidade e duração de bateria no Android físico ainda precisam de validação.

Na rodada com o lote final, o Chromium desenhou cerca de 60 FPS nos três percursos do Largo em cada densidade. A travessia ampla mediu 59,0 / 55,4 / 52,2 FPS para 100 / 300 / 500 peças, com P95 de 21,7 / 22,8 / 24,5 ms. Os três cenários registraram zero quadros durante a amostra de repouso. A abertura visível ficou entre 4,35 e 6,73 s no conjunto principal. A repetição isolando camadas do cenário de 500 chegou a 7,09 s.

No zoom do Largo, ocultar floresta, chão ou sombras de contato manteve 60 FPS e P95 de 21 a 22,2 ms. Esse controle distingue o trabalho enviado ao renderizador, mas a limitação em 60 Hz dificulta medir a folga sob essa carga. A configuração Web já desativa sombras dinâmicas direcionais. As vistas gerais são mais exigentes e representam o caso prioritário para a próxima medição no dispositivo.

## Capital do Remanso e evolução dos cinco patamares

A prova da Capital usa o mesmo traçado nos cinco patamares. O seletor muda as malhas e o acabamento das ruas, mantendo posição, rotação e área de implantação. As variações da Casa do Vale, feira, oficina, celeiro e Castelo Real são autorais. O castelo mantém o pátio, a portaria e as quatro torres de canto. O Rústico usa a escala de um paço fortificado, o Próspero evidencia os torreões e a cerâmica, o Nobre acrescenta cantaria e balcões, o Real ganha agulhas e pórtico, e o Imperial usa pedra clara, metal dourado e um brasão no portal. A distância preserva o contorno e a implantação. O atlas é compartilhado por todos os níveis. A malha imperial do castelo tem 4.456 / 2.916 / 1.788 triângulos nos três níveis de detalhe.

A edição livre é local. O catálogo permite plantar arbustos e flores, posicionar rochas e fonte, e construir as quatro famílias comuns. A duplicação mantém família, escala e rotação. Girar ajusta a seleção ou o fantasma conforme o modo. Desfazer repõe uma rotação, um arrasto completo, uma remoção ou a peça criada, incluindo caminhos e decorações. O histórico mantém as últimas 24 operações desta sessão. O paço, as pontes e os largos da composição são marcos fixos. O contorno pontilhado aparece ao editar caminhos ou posicionar peças. A reserva da Capital é fixa e deixa os corredores livres. O protótipo usa uma projeção circular aproximada da reserva a 1,35 unidades por lote. A regra exata, incluindo os 440 lotes, pertence à campanha.

A partir da raiz do laboratório, gere o mestre e o recurso de jogo com:

```powershell
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/luxo.py -- --glb architecture/cidade/luxo-autoral.glb --blend "atelier/blender/Luxo Autoral.blend"
```

Exporte **Capital Luxo Web** para `export-luxo/index.html` e rode `node cidade/preparar-web.mjs export-luxo --luxo --familias-autorais --cidade-otimizada --reino=100`. A Capital está em `http://127.0.0.1:5234/`. Use a cena `res://cidade/luxo.tscn` com os mesmos argumentos e `--luxo-smoke` para verificar patamares, limites e operações. A raiz do repositório contém o teste do contrato da campanha em `simulations/test-remanso-campaign-contract.mjs`.

### Como convergir com a campanha

1. **Renderização de leitura.** Use `sharedValleyReign.ts` para projetar visualmente `publicReign(...)` e as regiões recebidas pelo cliente. `Piece` mantém lote, modelo, orientação, estágio e luxo. O Godot converte esses valores em metros, volumes e grupos de instâncias. O atlas público já prevê coordenadas, tamanho, material e prioridade de marcos para a vista distante. Economia e Conselho permanecem no cliente de campanha.
2. **Edição autorizada.** O fantasma 3D antecipa o posicionamento. Para uma partida da campanha, a confirmação deve fazer as operações atuais `build`, `move`, `remove`, `road`, `urban-edit` e `undo-map` passarem pelo fluxo de comandos de `useSharedReign.ts` e `applySharedIntent`. O estado aceito e a revisão atualizam a cena. A permissão, desbloqueio, custos e reembolso continuam em `valeEconomy.ts` e nas regras do Vale. Duplicar equivale a um novo comando de construir. O desfazer da campanha deve manter a semântica atual do comando aceito, que guarda apenas a última operação reversível. O histórico local de 24 passos pertence à prova.
3. **Implantação e rotação.** A campanha usa coordenadas inteiras e orientações previstas pelo catálogo. O primeiro passo é permitir visualização contínua e converter confirmações para posições válidas nessa grade. Para manter deslocamento sublote e giro livre persistidos, o próximo contrato pode adicionar uma pose visual opcional contida na área ocupada, com validação de limites e interseção. Água e caminhos precisam usar amostras determinísticas de `sharedValleyGeography.ts`. A reserva dos 440 lotes e o corredor mínimo de 7 lotes ficam na autoridade existente.
4. **Progressão e multiplayer.** Use preferência da cidade e luxo individual presentes na campanha. A interface local que alterna os cinco níveis é uma ferramenta de comparação. No modo campanha, os comandos existentes de arquitetura, luxo e ascensão conferem desbloqueios. O snapshot público mantém apenas a fachada geográfica e a arquitetura compartilhável. O transporte, revisões e fila offline existentes continuam responsáveis pelo multiplayer.

O teste local do contrato percorre a reserva existente, constrói um edifício, verifica a visibilidade pública da peça sem expor o tesouro ou o Conselho, confirma o bloqueio de aparência acima do patamar e testa o desfazer com restituição. A prova 3D ainda usa uma sessão isolada, sem gravar dados da campanha.

A gramática visual dos cinco patamares, os elementos que cada família precisa preservar e o contrato para temas futuros estão no [padrão de luxo arquitetônico](PADRAO-LUXO.md).

Na versão revisada da Capital, o luxo do bairro é a aparência padrão. Selecione um edifício e use o controle de luxo da peça para dar a ele um patamar próprio. Selecione **Luxo do bairro** para voltar a acompanhá-lo. Duplicar preserva aparência e rotação. Desfazer também reverte a escolha individual. O Castelo permite mudar o acabamento visual e conserva sua função de marco fixo na composição. O patamar de comparação, o tema base e o nível funcional ficam separados na sessão. A prova ainda usa os dados de demonstração. As regras econômicas e de persistência da campanha mantêm a autoridade sobre partidas reais.

O agrupamento por malha continua em cada região e reúne edifícios com o mesmo modelo, tema, patamar e LOD. A mistura de níveis pode aumentar os grupos de desenho. A Casa do Vale usa 376–680 triângulos na vista distante. No Imperial, mantém a empena e a escala de uma moradia, com 2.916 / 1.488 / 680 triângulos por distância. As fachadas imperiais usam pedra branca e o dourado aparece em pontos de destaque.

### Referências originais e revisão do Castelo Imperial

O [catálogo conceitual 2D](REFERENCIAS-2D.md) aponta para o acervo existente nas 30 famílias e nos cinco patamares. O indexador é `simulations/catalogar-referencias-remanso.mjs`. O Castelo Imperial usa diretamente `citadel-luxury-imperial.webp` como referência de proporção, torre-mestra, torres cilíndricas, portal, ameias e coberturas douradas. A geometria autoral fica em `blender/castelo_imperial.py` e é exportada pelo mesmo processo de `blender/luxo.py`. A implantação continua definida pela versão base do Castelo. O atlas compartilhado recebe grão de pedra e variação do acabamento dourado. A versão atual usa 10.610 / 6.962 / 2.709 triângulos e uma superfície por LOD.

Para comparar com o sprite, renderize o nó `Castelo_4_0` com `blender/comparar_castelo.py`, passando a origem GLB e a saída PNG. Recorte os limites alfa e normalize a altura com o sprite original. Mantenha a mesma luz e ângulo entre revisões 3D. Use a captura da Capital para conferir a leitura na escala real do jogo. O catálogo cobre todo o acervo, e esta revisão direta de malha cobre o Castelo Imperial.

### Mestre arquitetônico do Castelo Imperial

O mestre `blender/Palacio Imperial Mestre.blend` mantém a referência 2D empacotada e peças separadas para edição. A nave, o tambor, a torre central, as torres secundárias, as arcadas, os balcões e as coberturas nervuradas vêm de `blender/palacio_imperial.py`. As versões de jogo preservam a posição das torres, os volumes e a implantação. Reduzem nervuras, aduelas, pilares e mísulas conforme a distância. O mestre tem 74 mil triângulos. Os LODs atuais usam 16.810, 5.763 e 4.353. Os níveis próximo e distante continuam acima do orçamento indicativo anterior para marcos.

O botão **Castelo** enquadra o monumento. No modo `medir.html`, a tecla M alterna entre o material importado e o material leve apenas no LOD próximo do Castelo Imperial. O render leve usa a cor do atlas e uma iluminação simplificada. O material importado preserva o mapa de normais e recebe as luzes da cena. As sombras dinâmicas continuam desligadas no Web. A comparação não mede desempenho no celular.

Para reconstruir o mestre, use `luxo.py --mestre-imperial --glb <saída> --blend <mestre> --reference <sprite>` dentro do Blender. Execute `luxo.py` sem a opção de mestre para exportar a biblioteca de jogo. O script `comparar_castelo.py` renderiza o nó do LOD próximo com composição de estúdio.

Na revisão seguinte, a torre-mestra ganhou um fuste mais esguio e os recuos superiores ficaram mais estreitos. Os coroamentos usam três perfis, com cornijas e merlões menores. O portal recebeu arquivoltas em profundidade, colunelos, óculo e brasão. O mestre atual tem 71.910 triângulos. Os LODs têm 17.252, 6.515 e 4.416. O lote e a lógica de edição permanecem os mesmos. A prancha `reports/kw-palacio-refino-comparativo.jpg` mostra a referência original, o mestre anterior, o novo mestre e o LOD próximo na mesma altura visual.

### Acabamento de superfície do Castelo Imperial

O bake de 1024 px usa como receptor o nó `Castelo_4_0` de `architecture/cidade/luxo-autoral.glb`. Exporte o mestre com `luxo.py --mestre-imperial` e passe seu GLB ao script abaixo. Execute a partir da pasta do laboratório com Blender 4.5 e Cycles.

```powershell
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/cozer_palacio.py -- architecture/cidade/luxo-autoral.glb mestre.glb architecture/cidade/castelo-imperial-pbr.glb mapas --size 1024
```

O script gera UV de bake, acrescenta juntas e motivos à cor, projeta a normal e a oclusão do mestre e usa a oclusão da malha otimizada onde a projeção falha. A oclusão é combinada discretamente à cor. O GLB inclui normal tangente, cor e rugosidade/metalicidade em uma superfície. Os PNGs separados permitem retocar e inspecionar o resultado. As opções `--object`, `--master-object`, `--stone-slots` e `--gold-slots` permitem aplicar a receita a outra família ou tema usando seu próprio atlas, sem mudar o LOD original.

O Castelo usa o material novo no LOD próximo, com 18.664 triângulos. Os LODs médio e distante seguem usando o atlas compartilhado. Em `medir.html`, escolha o patamar Imperial, use **Castelo** e pressione **M** para alternar entre o atlas anterior e o acabamento novo com a mesma malha e câmera. Para reproduzir as provas de estúdio, use `comparar_castelo.py` com `--finish clay`, `--finish color --raw-base mapas/base-sem-ao.png` ou o acabamento completo. A opção `--light warm` muda somente a iluminação do render de estúdio.

### Aplicação residencial do acabamento Imperial

O Castelo e a Casa do Vale usam a mesma receita para variar o tom da pedra, assentar as juntas, transferir o relevo e reservar um acabamento próprio para o metal. O Castelo usa 1024 px e a casa usa 512 px. A casa mantém pedra, madeira e telha como materiais de leitura principal. O douramento fica restrito à máscara do remate da entrada. Separar as ilhas de telha e cantaria evita que a pedra vaze para os beirais na filtragem. Cada mesh mantém uma superfície.

```powershell
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/luxo.py -- --mestre-familia Villa --glb mestre-villa.glb
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/cozer_palacio.py -- architecture/cidade/luxo-autoral.glb mestre-villa.glb architecture/cidade/villa-imperial-pbr.glb mapas-villa --size 512 --object Villa_4_0 --master-object Villa_4_0.001 --stone-slots 5 7 8 9 --roof-slots 3 4 --gold-slots 15 --gold-bounds -.40 .40 -1.56 -1.38 1.79 1.94
```

Para outra família ou skin, mapeie as células de pedra, telha e metal em seu atlas. Use `--gold-bounds` quando outros acabamentos compartilharem uma célula com o metal. Confira a cor, as juntas e a separação entre materiais em render com a câmera fixa e no zoom de jogo. Na Capital Imperial, `medir.html` oferece **V** para enquadrar a Casa do Vale e **M** para alternar os dois acabamentos em ambas as famílias. As versões de média e longa distância continuam com o atlas compartilhado.

### Residência Imperial autoral

O sprite `house-luxury-imperial-0.webp` orienta a mansarda, a água-furtada, a entrada com colunas e a cantaria clara. A fachada foi redesenhada do zero. Pilastras, aduelas, frisos, cunhais, coroamento e pináculos são peças independentes no mestre. A geometria estabelece o relevo visível de longe. O atlas usa UVs orientadas por face e desenha fiadas, juntas, veio da madeira, perfis de frisos e diferenças de tom entre telhas. A arte do atlas é desenhada por script e pode ser substituída por pintura manual usando as mesmas regiões.

O método combina planejamento das peças arquitetônicas a partir do conceito e reutilização de regiões do atlas. Referências de produção [Adobe · ambiente semi-estilizado](https://www.adobe.com/products/substance3d/magazine/hanging-gardens-creating-a-semi-stylized-environment.html) e [Adobe · trim sheets](https://www.adobe.com/learn/substance-3d-painter/web/trim-sheets-with-substance-painter).

Execute os comandos a partir de `lab-maquete-3d`.

```powershell
python atelier/blender/pintar_residencia_imperial.py atelier/blender/residencia-imperial-atlas.png
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/residencia_imperial.py -- --atlas atelier/blender/residencia-imperial-atlas.png --blend "atelier/blender/Residencia Imperial.blend" --glb architecture/cidade/residencia-imperial-prova.glb
```

Na Capital em `medir.html`, escolha **Imperial**, use **V** para aproximar a câmera e **N** para alternar entre a residência atual e a nova prova. O GLB usa uma superfície. A prova substitui visualmente apenas o LOD próximo nessa sessão. As vistas média e distante ainda mostram a Casa do Vale e podem produzir uma troca visível de silhueta. A prova usa o lote e os controles da Casa do Vale. O custo e a leitura no Android permanecem em aberto.

### Prova com materiais gerados por imagem

A prancha original foi gerada com a ferramenta integrada de imagem a partir de `house-luxury-imperial-0.webp` como referência visual. `empacotar_materiais_imperiais.py` recorta as doze regiões da prancha, seleciona as faixas úteis dos ornamentos e remonta o atlas no tamanho 1024 × 768. A alternativa preserva as UVs, geometria e parâmetros do material original. As sombras de relevo aparecem na cor gerada. A prova usa um mapa de cor, sem fazer passar esse mapa por medição física de albedo, normal ou metalicidade.

```powershell
python atelier/blender/empacotar_materiais_imperiais.py atelier/blender/residencia-imperial-materiais-gerados.png architecture/cidade/residencia-imperial-atlas-gerado.webp
```

Em `medir.html`, escolha **Imperial**, pressione **V** para aproximar, **N** para colocar a nova residência e **T** para alternar só o atlas. A troca fica limitada ao diagnóstico e ao LOD próximo. Para o render de estúdio, passe `--object Residencia_Imperial --atlas <WebP>` a `comparar_castelo.py`. Execute sem `--atlas` para renderizar o acabamento desenhado por script com a mesma câmera e luz.

Prompt enviado à ferramenta integrada

> Use case: stylized-concept. Asset type: actual albedo trim sheet for an Imperial medieval residence in a sophisticated painterly 3D city builder. Image 1 is only a reference for surface appearance: pale aged ivory cut stone, midnight navy slate, restrained antique gilding, intricately crafted historic architecture. Make a landscape 4:3 image which is an exact edge-to-edge 4 columns by 3 rows grid, twelve equal square material tiles abutting each other, completely straight boundaries at quarter widths and third heights. Every tile bleeds its material to all four tile edges. No gridlines, border, captions or margin. Read order strictly left to right. Row 1: [1 weathered pale limestone facade with fine large rectangular ashlar joints and very subtle veins], [2 ivory limestone plinth small rectangular stones in horizontal courses], [3 dark blue-black slate roof, closely packed horizontal overlapping rows of MANY small fine real slates, subtle warm slate variation], [4 repeating horizontal classical cornice carved into warm ivory stone, narrow delicate bead-and-reel and fine carved relief]. Row 2: [5 dark warm oak door close-up of worked vertical panels, incised leaf carving, hammered iron details, old fine joinery, no outline of a full door], [6 dark leaded window glass, small rectilinear amber brown and grey olive panes, restrained contrast], [7 dark antique gold leaf gilded bronze trim, small leaf engraving and fine beading with restrained glints], [8 muted olive moss material]. Row 3: [9 another dark blue-black fine small roof slate material matching tile 3], [10 smooth warm white limestone with delicate fine veining and brushwork for carved window reveals and columns], [11 delicate gilded floral scroll relief on ivory limestone, a narrow antique gold decorative band repeating horizontally], [12 burgundy aged plaster]. Straight-on orthographic texture samples, no perspective, no buildings, no scene, no objects on background, no outside shadows, very even light, preserve hand-painted micro variation suggestive of the reference. Premium adult craft, no cartoon colours.

### Prova de volumetria da Residência Imperial

O corpo que abriga o pórtico avança dentro do lote. Sua cobertura mais baixa conduz a vista à mansarda principal e à água-furtada. O brasão marca o acesso e as janelas altas distinguem o piso nobre. Os frisos e as juntas do atlas gerado complementam a composição. As duas malhas compartilham a mesma textura na comparação do navegador e o mesmo lote. O GLB experimental guarda malha, UVs e material básico. O Godot associa a ele o próprio material com atlas da residência anterior, carregado uma vez.

```powershell
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/residencia_imperial.py -- --projected-bay --atlas architecture/cidade/residencia-imperial-atlas-gerado.webp --blend "atelier/blender/Residencia Imperial Corpo Avancado.blend" --glb architecture/cidade/residencia-imperial-corpo-avancado.glb
```

No diagnóstico, selecione **Imperial**, pressione **V**, **N** e depois **B**. **B** alterna as duas volumetrias com o atlas gerado. A prova continua restrita ao nível de detalhe próximo. As distâncias média e longa ainda recorrem à família base.

### Largo do Cais Imperial

A prova usa o loteamento e o editor da Capital. O enquadramento do antes é publicado junto para comparação com câmera, zoom, patamar e contagem inicial iguais. A feira com mirante, a oficina com chaminé e a ponte de cantaria foram modeladas no Blender. A feira e a oficina usam o atlas de cantaria Imperial com telhas de cerâmica. Oclusão de contato é calculada no Blender e exportada como cor por canto, preservando a reutilização do atlas. A residência assimétrica e o Castelo com acabamento próprio vêm das provas anteriores.

Na praça, a malha acompanha o perfil do terreno. Clusters da nova copa têm ramos tridimensionais, folhagem texturizada e sombras de contato. O paisagismo mantém pedras e arbustos nos pontos em que há margem livre. A área usa a iluminação direcional da cena e as texturas de superfície compartilhadas. As folhas, rochas e bordas têm instanciamento. A feira, a oficina e a residência autoral usam malha própria nos lotes do cais nas vistas próxima e média. O restante da região conserva sua regra de LOD. Vistas afastadas usam a biblioteca anterior. A campanha 2D e os atalhos originais continuam nas mesmas rotas. Experimento local sem prova Android.

Execute a partir de `lab-maquete-3d`.

```powershell
python atelier/blender/empacotar_bairro_imperial.py
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/bairro_imperial.py -- architecture/cidade/bairro-imperial-oficios.glb "atelier/blender/Bairro Imperial Oficios.blend" architecture/cidade/bairro-imperial-atlas.webp
```

Prompt usado na ferramenta integrada de geração de imagens

> Create one LANDSCAPE 2x2 production texture sheet with four exact edge-abutting square macro tiles for a sophisticated artist-authored cozy medieval city-builder, inspired by the craftsmanship of a European riverside aristocratic district. No margins, no letters, no seams except midpoint tile divisions. Top left: top-down orthographic small, antique ivory-beige limestone rectangular courtyard setts in staggered irregular rows, cream and occasional dusty rose and warm-gray, slightly mossy joints, softly worn edges. Top right: top-down orthographic rich natural riverside earth, fine grasses and dense moss with small gray and tawny pebbles embedded, coherent green with olive and warm earth, organically integrated. Bottom left: a continuous field of densely overlapping oak and linden leaves at realistic miniature scale, foliage layers with tiny dark gaps, warm sunlit yellow-green tips and varied deep emerald-olive leaves. Bottom right: detailed weathered pink clay roof tiles in warm muted terracotta, many compact overlapping rows, slightly irregular and artisan made. Realism stylized like a hand-finished AAA environment texture, crisp controlled forms and natural rich variation, no toy appearance, no large forms, no scene, no buildings, no gradients from lighting, no cast shadows or perspective, subtle local occlusion only.

### Ambiente do Cais

A rota `ambiente-cais.html` reaproveita as 100 construções, o editor, a câmera e a projeção do Largo do Cais. `cais-natureza.html` enquadra um trecho de margem sem desenhar arquitetura, caminhos ou pontes. As rotas anteriores permanecem disponíveis.

| Etapa | O que foi verificado |
|---|---|
| Prancha produzida | A célula fonte mede cerca de 887 × 444 px. O recorte para o terreno tem 768 × 384 px, partindo dos pixels da própria prancha. |
| Blender | Amostra de um plano inclinado com as UVs de detalhe do Godot (.42 × .76 repetições por unidade) e transformação Standard. Ajuda a distinguir perda por escala e iluminação da perda causada pela origem do mapa. O render Blender tem outra luz e outra câmera que a paisagem jogável. |
| Godot anterior | O terreno principal usava `remanso-ground-diff.jpg`, de 512 × 512, em vez da prancha do cais. O material simples Web multiplicava a textura pela cor dos vértices e por luz analítica. A prancha só chegava a algumas manchas decorativas. O material simples aproveitava cor e UV, com iluminação e rugosidade específicas dos materiais completos restritas a outros objetos. |
| Godot experimental | Textura sRGB como cor, mipmaps e anisotropia na amostra de detalhe. Duas frequências de UV em coordenadas de mundo, aproximadamente 323 × 292 texels por unidade antes da filtragem. A cor dos vértices passa a controlar umidade e variação de prado. Sombras de contato locais e luz direcional mantêm uma resposta estática. |
| Rio e copas | O rio mistura cama visível simulada pelo material, canal mais profundo, tom de água rasa e reflexos estáticos. Copas usam três recortes com alfa sobrepostos a troncos e, no cais, a um núcleo volumétrico. O céu refletido é estilizado. Não há reflexos de cena em tempo real ou iluminação global calculada. |

Reprodução a partir de `lab-maquete-3d`

```powershell
python atelier/blender/empacotar_ambiente_cais.py
blender -b --factory-startup --python-exit-code 1 --python atelier/blender/amostra_solo_cais.py -- materials/cais-solo.webp amostra.png
```

A travessia de comparação no Chromium fica em `cidade/verificar-bairro.mjs --ambiente`. Os números não validam tempo de quadro ou memória no Android.

Prompt usado para as copas na ferramenta integrada de geração de imagens

> Use case: stylized-concept. Asset type: transparent alpha vegetation cards for a premium cozy medieval riverside Godot diorama. Generate one WIDE 3:1 texture atlas with THREE discrete isolated crown clusters across three equal columns, horizontally aligned with clear transparent gutters and ample transparent padding around each. LEFT: broad olive-green oak bough, small lobed leaves, fine warm yellow-green tips; CENTER: airy emerald linden bough, medium round leaves with dangling small sprays; RIGHT: deep green willow bough with hanging narrow fronds and fine random leafy edges. Each cluster is a dense but softly irregular naturally branching bunch viewed from above at 35 degrees, wide and somewhat flattened, each has many small leaves in substantially different values, a few clear gaps in silhouette, rich dimensional hand-painted realism, subdued warm studio illumination, warm ivory edge light and cool green soft inner shadows. Entire image transparent background, no trunks, no soil, no text, no tiles or borders, no cast shadows outside alpha, no obvious spherical ball, no cartoon or exaggerated contrast. Style of a detailed lovingly painted historical miniature.

### Integração do cais

`cais-integrado.html` é a prova editável. `cais-integrado-natureza.html` usa o mesmo enquadramento e a mesma lógica da vista `cais-natureza.html`, com o render das construções e das vias oculto pela própria configuração de paisagem.

O terreno guarda umidade, variação de prado, desgaste e cobertura de pedra nas cores dos vértices. O shader usa esses dados para combinar materiais nas bordas da praça, no acesso à ponte e nos rasos. Os caminhos ficam como peças editáveis e recebem bordas de terra pelo material. A praça substitui as superfícies decorativas sobrepostas por uma mistura aplicada no terreno. Juncos, cascalho e rochas agrupam-se nas curvas da margem. O terreno usa o mesmo perfil de margem para a altura e a cor da terra e da água. O centro habitado mantém os lotes e a biblioteca de construções anteriores.

A água usa a variação ampla pré-calculada nos vértices e pequenos reflexos estáticos no shader. As copas mantêm a folhagem recortada e usam menos volumes no núcleo. A câmera responde a cada gesto. As regiões são reavaliadas ao avançar cerca de 0,65 unidade, alterar o zoom ou mudar o tamanho da janela. Alterações nas construções continuam passando pela atualização imediata da região afetada.

`node cidade/verificar-bairro.mjs --integracao` captura os dois bairros e as duas paisagens sem construções. Mede três travessias integrais de três segundos com a mesma sequência de posições do mouse e faz uma passada adicional sem atualização de regiões e outra ocultando a camada de floresta. São comparações do Chromium desktop no mesmo computador. LOD, GPU e memória no Android exigem validação separada.

### Campanha 3D local

A campanha usa o mapa 3D na rota `http://127.0.0.1:5174/campanha-3d.html`. Os cenários locais `?playtest=nobre` e `?playtest=imperial` usam os estados existentes de playtest, em espaços de salvamento próprios da campanha 3D. O reinado novo usa a geografia por semente da campanha. As páginas anteriores continuam nas rotas originais.

O React mantém o estado, o catálogo, o editor e as regras. O Godot recebe um retrato visual com terrenos, margens, lago, estradas, posição, implantação, orientação e luxo dos edifícios. A comunicação ocorre apenas entre o jogo e seu quadro de renderização na mesma origem. O quadro não recebe tesouro, Conselho ou outros dados de governança. A câmera 2:1 usa as mesmas coordenadas que a camada de interação. O mapa original continua disponível como apresentação inicial até o primeiro quadro 3D e para visitas.

O Godot agrupa ativos em regiões, conserva as regiões que mantiveram o mesmo retrato e troca LOD com histerese de zoom. As famílias do catálogo sem modelo 3D próprio usam um volume de uma família de função próxima, com a implantação do jogo. A seleção no zoom de jogo usa o lote. Reinos compartilhados, visitas 3D, acabamento universal da biblioteca, perfil de quadros mobile e lançamento Android ficam fora desta primeira integração local.

Reconstrua o export `Capital Luxo Web` e execute `node cidade/preparar-web.mjs export-luxo --luxo --familias-autorais --cidade-otimizada --reino=100`. Na raiz do repositório execute `npm run app:dev` e `node simulations/verificar-campanha-3d.mjs`. O teste usa o catálogo e um clique no jogo para construir, verifica a cobrança no tesouro e a presença da peça após recarregar, abre o Conselho e entra no cenário Imperial.
