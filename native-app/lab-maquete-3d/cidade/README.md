# Cidade do Remanso

A demonstração abre em http://127.0.0.1:5194/. A abertura enquadra a **Ponte Velha**. Os botões **Ponte Velha**, **Vale**, **Largo** e **Fachadas** mudam o enquadramento na mesma cena. A câmera aceita arrasto e zoom. No modo Mover, cada edifício tem uma seleção independente, mesmo quando seu desenho é agrupado com outros. A demonstração reinicia o arranjo original ao recarregar.

## Composição e técnica

- 42 edifícios, seis silhuetas, três largos, dois moinhos, dois cruzamentos do rio, pomares e campos. O relevo é a própria malha do terreno. A mesma função de altura posiciona construções, estradas e vegetação.
- A flora próxima combina troncos modelados e folhas recortadas. Na vista geral, troncos simples e menos recortes preservam a massa visual do bosque. Árvores e arquitetura usam `MultiMesh` por região, com recursos de malha e materiais compartilhados entre ocorrências.
- O renderizador prepara regiões de 16 × 16 em lotes, com margem além da câmera. A abertura fica coberta até as regiões dentro da câmera estarem prontas. A margem de antecipação e os detalhes da paisagem completam em segundo plano. Regiões fora da vista deixam de ser desenhadas. Regiões já vistas ficam em memória até a pressão do cache. Retirar, mover ou girar um edifício atualiza o agrupamento afetado, sem reconstruir o relevo.
- A seleção usa colisores independentes da malha visual e continua disponível no LOD distante. Texturas e arquivos-base são compartilhados, mas o pacote Web inicial ainda contém os recursos das famílias. A preparação regional evita montar toda a cena à vista aproximada. O experimento não implementa streaming de arquivos pela rede.
- O Salão do Vale foi produzido com ImageGen integrado, TripoSR e o acabamento de atlas do laboratório de arte. O pedido descreveu um edifício cívico isolado em três quartos, com pedra calcária, dois corpos menores, pórtico em arcos, torre octogonal alta e telhado de ardósia azul-esverdeada, com luz difusa e fundo transparente. A imagem de entrada fica em `../lab-remanso-asset/arte/salao-do-vale-entrada.png`, relativa à pasta do laboratório 3D. O moinho foi modelado para esta prova com as mesmas famílias de materiais do Remanso.
- A cabana existente preservou mais triângulos no LOD distante porque a simplificação conservou grande parte das bordas de suas ilhas de textura. É um caso a retopologizar antes de usá-la extensivamente.

## Executar e verificar

Na raiz do laboratório com Godot 4.5.1, execute `godot --path . -- --cidade`. A praça anterior continua disponível com `--praca-artesanal`. Para o teste de edição, use `godot --headless --path . -- --cidade --cidade-smoke`.

Na pasta `lab-maquete-3d`, exporte com `godot --headless --path . --export-release "Cidade Web" export-cidade/index.html` e rode `node cidade/preparar-web.mjs export-cidade`. Sirva a pasta na porta 5194. O preparo configura a entrada direta da cidade, a prévia de carregamento e `medir.html`, cujo diagnóstico expõe contadores em `window.remansoCityMetrics`. O preset usa o template oficial Web sem threads do Godot 4.5.1.

Para repetir a medição no Chromium com Playwright, rode `node native-app/lab-maquete-3d/cidade/perfil.cjs` na raiz do repositório com o localhost ativo. O script salva os tempos e as capturas em `reports`. FPS e percentil de quadro são do navegador durante a travessia, enquanto os contadores de chamadas e regiões são do Godot. A geometria agrupada ainda inclui passes de sombra nas chamadas reportadas.

### Prompt do Salão do Vale

> Original stylized realism medieval civic guildhall 3D game asset concept, one isolated complete building only on transparent background. For a sophisticated cozy medieval riverside town. Orthographic three-quarter view from street at about 30 degrees elevation and 45 degrees yaw. Broad symmetrical stone guild hall with two compact asymmetric wings, blue green patinated glazed slate steep roof, tall elegant central octagonal clock-and-bell lantern with tiny copper finial, two gabled wings with warm timber galleries, pale honey limestone, inviting central triple arched portico, short shallow steps, delicately crafted carved timber dark walnut accents. A little ivy only on one side. Roof silhouette distinctly taller than the cottages. Adult architectural proportions and credible traditional joinery, visible stone blocks, hand-crafted materials and warm diffuse light. Entire roof and footprint in frame with margins. No walls around it, no soldiers, no moat, no flag, no people, no sign text, no text, no tabletop, no cast ground shadow, no plot platform or landscape. Strong architectural form for image-to-3D reconstruction, no surrounding debris or translucent atmosphere.

### Medição anterior à abertura progressiva

No Chromium a 1280 × 800 com Intel UHD via ANGLE D3D11, a travessia trouxe médias de 51,7 e 54,5 FPS e P95 de 33,4 e 33,3 ms. Na vista geral, 48 regiões foram preparadas, com 42 edifícios em 30 lotes de instâncias gráficas, 17 traçados e 1.184 árvores regionais. Na aproximação, a área visível caiu para 12 regiões, com 36 em cache, e o contador do Godot caiu de 741 para 176 chamadas de desenho. O teste de edição moveu uma casa de uma região para outra e conferiu a contagem visual para detectar perda ou duplicação.

A abertura fria em localhost levou 21,4 s no pacote Web de depuração. Os recursos WASM e PCK terminaram a transferência em cerca de 1,2 s desde a navegação. A montagem da cena depois da entrada no seu script ocupou 3,5 s. A diferença inclui a inicialização Web anterior à cena. Ainda falta instrumentar essa etapa com mais granularidade. Estes resultados descrevem uma sessão no navegador e não substituem a medição de memória e de quadros no Android físico.

### Segunda rodada · Ponte Velha

O bairro da entrada recebeu calçamento de pedra miúda, bordas quebradas de terra, três trechos de meio-fio irregular, banco, aglomerados de folhagem e a margem rochosa plantada. A largura e a altura do terreno permanecem no modelo editável.

O pacote específico contém os recursos da cidade e abre diretamente nela. A montagem prioriza as regiões na câmera, depois a margem de antecipação e o paisagismo. Uma prévia estática precede os primeiros quadros 3D. O perfil registra esse momento separadamente da cena visível e da conclusão da região inicial. O Web usa os atlas originais com iluminação simplificada e sombras de contato. As sombras de contato de cada região acompanham a edição dos edifícios.

Foram isoladas duas alternativas. Só trocar sombras dinâmicas por contato favoreceu o tempo de quadro depois da abertura, mantendo a entrada fria lenta. Exibir materiais provisórios adiantou o primeiro quadro, mas recompilar os materiais definitivos alongou a conclusão. A variante atual usa o mesmo conjunto de materiais leves desde o primeiro quadro. O Android físico ainda não foi medido.

Na rodada final no Chromium com Intel UHD, o pacote de recursos caiu de 24,1 MB para 13,8 MB. As duas últimas medições com o renderizador Web leve registraram prévia estática em 1,8 a 4,0 s, primeiro bairro jogável em 11,7 a 14,8 s e região inicial completa em 12,5 a 15,6 s. A diferença entre as duas execuções inclui variação no início das transferências e um ajuste de cor na iluminação do último export. O restante do Vale é solicitado pela câmera. Na última medição, as travessias registraram 52,9 e 58,9 FPS médios e P95 de 16,9 e 16,8 ms. A demora principal agora é anterior à apresentação do primeiro quadro WebGL e segue variável. As capturas e o JSON ficam em `reports/remanso-cidade-ponte-velha.png` e `reports/remanso-cidade-perfil.json`.
