# Remanso · Prova de produção a partir de imagem

A prova roda em http://127.0.0.1:5192/ e usa um projeto Godot separado. Arraste a malha para girar e use a roda para aproximar. Frente e Verso mantêm o mesmo enquadramento entre níveis de detalhe.

## O que foi produzido

- **Casa Azul.** Imagem nova criada com ImageGen integrado, a partir da casa de telhado azul na referência original. O pedido foi por uma casa isolada de três quartos com telhado curvo de ardósia, águas secundárias, enxaimel, reboco claro, janelas quentes, chaminé, varanda florida e escada de pedra, com luz difusa e fundo transparente.
- **Carvalho.** Imagem nova criada com ImageGen integrado a partir da vegetação da referência. O pedido foi por um carvalho isolado com tronco bifurcado, copa assimétrica, vãos entre galhos, folhas de tons variados, luz difusa e fundo transparente.
- **Reconstrução.** TripoSR executado na CPU deste computador. A casa preservou a silhueta geral, o volume da varanda e a posição da chaminé. A malha bruta já perde definição da ardósia, das janelas e da madeira. O lado oculto foi inferido. O carvalho preservou tronco e galhos maiores, mas aglutinou as folhas em volumes opacos.
- **Otimização.** Casa com 79.848 triângulos na reconstrução limpa, 10.000 no modelo próximo e 3.000 no distante. Os dois níveis compartilham um único material e atlas de cor de 768 px no mesmo GLB. A simplificação preserva as bordas das ilhas UV. Carvalho com 6.000 triângulos e atlas de 512 px. O visualizador carrega as amostras para comparação. Esses números medem geometria e arquivos, e o desempenho em Android físico segue sem teste.

## Reproduzir a prova

1. Use Python 3.12 com PyTorch CPU, NumPy, Pillow, SciPy, scikit-image, trimesh, xatlas, fast-simplification, OmegaConf, einops, imageio e Transformers 4.45.2. A adaptação para Windows usa o marching cubes do scikit-image.
2. Clone [TripoSR](https://github.com/VAST-AI-Research/TripoSR) na revisão `107cefdc244c39106fa830359024f6a2f1c78871`. Baixe [config.yaml e model.ckpt](https://huggingface.co/stabilityai/TripoSR/tree/main) do repositório oficial. A configuração do [DINO ViT-B/16](https://huggingface.co/facebook/dino-vitb16/blob/main/config.json) pode ficar ao lado do checkpoint como `dino-config.json`.
3. Rode `python tools/reconstruir.py <fonte-triposr> <checkpoint> arte/casa-azul-entrada.png <saida>`. O script gera uma malha com cor por vértice e uma versão de 10.000 triângulos com UV e cor pré-calculada. Para o carvalho, use `arte/carvalho-entrada.png` e os parâmetros `--resolution 144 --faces 6000 --atlas 512`.
4. Simplifique a casa texturizada com `npx --yes @gltf-transform/cli@4.5.1 simplify casa-azul.glb casa-azul-lod.glb --ratio 0.30 --error 0.04 --lock-border true`.
5. Com `@gltf-transform/core@4.5.1` e `@gltf-transform/functions@4.5.1` disponíveis, rode `node tools/unir_lods.mjs <node_modules> casa-azul.glb casa-azul-lod.glb arte/casa-azul-lods.glb`. O empacotador verifica que os dois níveis resultam em um material e uma textura.
6. Reimporte no Godot 4.5.1 e use o template Web de depuração sem threads. Exporte com `godot --headless --path . --export-debug Web export/index.html` e sirva com `python -m http.server 5192 --bind 127.0.0.1 --directory export`.

## Caminhos para produção

- **TripoSR local.** Útil para testar rapidamente volumes e proporções do conceito. O piloto indica necessidade de retopologia localizada e pintura ou materiais próprios nas peças vistas de perto.
- **Meshy e Tripo comerciais.** A [Meshy documenta reconstrução a partir de imagem e licenças por plano](https://docs.meshy.ai/en/webapp/image-to-3d). A [Tripo oferece mapas PBR e controle de malha](https://developers.tripo3d.com/en/docs/generation-image-to-model/standard). Foram avaliadas pela documentação. A hipótese de maior fidelidade na casa só pode ser decidida com os mesmos recortes de frente, perfil e fundos.
- **Bibliotecas.** A [Polyhart](https://polyhart.itch.io/stylized-medieval-village) fornece GLBs para Godot, LODs e módulos ajustáveis. Vale como referência de produção de telhas, vigas e acessórios, com avaliação de licença e orçamento de cena. Para árvores próximas, o [Tree Small 02 da Poly Haven](https://polyhaven.com/a/tree_small_02) demonstra a separação de tronco, galhos e folhagem. A malha-base tem mais de dois milhões de triângulos no GLTF publicado. O caminho para mobile é reaproveitar texturas de folhas com alpha em copas recortadas, manter poucos troncos bem modelados e testar os níveis distantes em conjunto. Pedras e muros compactos são candidatos a reconstrução direta, pois dependem menos de silhuetas vazadas.

## Praça artesanal e comparação controlada

A praça abre em http://127.0.0.1:5193/. Os três edifícios foram reconstruídos de imagens individuais: Casa Azul, Estalagem da Ponte e Casa de Ervas. A praça compartilha terreno, iluminação e ferramentas do laboratório 3D. A mesma cena abre como Vila do Remanso quando iniciada sem `--praca-artesanal`. O modo individual de comparação em http://127.0.0.1:5192/ mantém a referência visível e permite inspecionar a frente e o verso.

| Amostra | Triângulos | Uso |
| --- | ---: | --- |
| Casa Azul bruta | 79.848 | Controle, com cor por vértice |
| Casa Azul próxima | 10.000 | Inspeção de perto |
| Casa Azul intermediária | 5.000 | Abertura da praça e zoom intermediário |
| Casa Azul distante | 3.000 | Visão afastada |
| Estalagem da Ponte | 9.500 | Praça |
| Casa de Ervas | 8.500 | Praça |
| Tronco de carvalho | 2.190 | Exemplares híbridos próximos |
| Casa Azul de quatro vistas | 98.608 | Teste de interseção de silhuetas |

A textura de 1.024 px da Casa Azul é compartilhada entre os três LODs. O teste **Sem retoque** usa os mesmos 10.000 triângulos e permite isolar o ganho visível da textura. O acabamento melhora detalhes das superfícies visíveis na imagem original. Ele deixa as costas inferidas pelo TripoSR e não recupera o volume da varanda ou os vãos do guarda-corpo. No teste de quatro vistas, os perfis e o verso complementam a informação externa. As divergências entre vistas geradas, a projeção ortográfica aproximada e a ausência de informação sobre concavidades limitam o resultado. A edição de malha localizada continua indicada para beirais, janelas de águas-furtadas e vãos.

TripoSR e interseção de silhuetas foram executados de fato. A interseção usa as quatro vistas geradas da Casa Azul, não o PNG original isolado. O ensaio de Hunyuan3D-2mini terminou na CPU com o mesmo PNG original usado pelo TripoSR e retornou geometria sem pintura, com 206.720 triângulos e 11 componentes. O TripoSR retornou 79.848 triângulos em um componente e cor por vértice. A inspeção por silhuetas do Hunyuan mostra aberturas na base em vários ângulos. Sem o estágio de textura equivalente, essa execução não permite ordenar os dois métodos por qualidade artística. Meshy e Tripo multivista foram avaliados pela documentação. A prova usa o TripoSR como base. Os [termos de Hunyuan3D-2mini](https://huggingface.co/tencent/Hunyuan3D-2mini/blob/main/LICENSE) restringem territórios, inclusive para uso da saída. O modelo desse ensaio fica fora dos arquivos distribuíveis da prova.

### Reproduzir o acabamento

- Imagens de entrada em `arte/`. Para a estalagem, foi pedida uma fachada assimétrica de telhado terracota com toldo de linho. Para a casa de ervas, uma residência baixa de telhas verdes, madeira, reboco, varanda e vegetação. As duas usam o mesmo ângulo, recorte, escala humana e luz difusa da Casa Azul. A folha de quatro vistas solicita frente, verso e os dois perfis com detalhes alinhados entre as vistas.
- Use a etapa de reconstrução descrita acima. Acrescente OpenCV, Embreex e Rtree às dependências. Execute `python tools/refinar_atlas.py --help` para os parâmetros de entrada. O script estima a projeção pela silhueta, testa visibilidade por raio e transfere detalhes de luminância apenas aos texels visíveis. Faça os LODs de 0,5 e 0,3 a partir dessa malha refinada. Passe a variante intermediária como último argumento opcional de `unir_lods.mjs`.
- Execute `python tools/reconstruir_silhuetas.py arte/casa-azul-vistas.png arte/casa-azul-quatro-vistas.glb` para repetir o teste multivista por silhuetas.
- Execute `python tools/extrair_tronco.py <carvalho-reconstruido.glb> ../lab-maquete-3d/architecture/praca/tronco-carvalho.glb` para a variante híbrida. As copas próximas usam recortes com alpha em um atlas compartilhado, reaproveitado de [Tree Small 02 da Poly Haven](https://polyhaven.com/a/tree_small_02). Triângulos não medem sozinhos o custo de folhagem, que também depende de cobertura de tela e sombras.
- Exporte o preset Web do laboratório `lab-maquete-3d` para `export-praca/index.html`. No HTML exportado, configure `GODOT_CONFIG.args` como `["--","--praca-artesanal"]` e sirva a pasta em 5193. No desktop, pode-se abrir o projeto diretamente com `godot --path . -- --praca-artesanal`.

## Acabamento da praça

O laboratório mantém a câmera e as três construções na composição anterior. A pedra da praça, o caminho e as soleiras usam a mesma escala de textura em coordenadas de mundo. A soleira é recalculada sobre o terreno quando o edifício muda de posição ou orientação. As bordas usam terra e desgaste com recorte irregular, junto de agrupamentos localizados de folhas, gramíneas, flores e pedras. Os detalhes ambientais próximos são agrupados em malhas estáticas.

A variante da Casa Azul da praça aplica uma correção localizada de cumeeira e chaminé nos três LODs com `tools/ajustar_telhadocasa.py`. O GLB do comparador permanece como fonte para essa etapa. O corrimão, os montantes e as travessas da varanda são peças tridimensionais anexadas à casa e visíveis nos dois níveis próximos. Eles acrescentam 120 triângulos ao nível ativo. Os vãos fundos da reconstrução ainda pedem correção manual.

Os 5.000 triângulos da malha base são usados no enquadramento inicial desta praça. Aproximações selecionam a malha de 10.000, e a visão distante usa 3.000. O teste confirma a troca visual nesta amostra. Desempenho, cobertura de folhagem e limites para uma cidade inteira ainda dependem de medição no Android físico.