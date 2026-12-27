# Vale do Rio — Fantasia medieval contemplativa

A arquitetura detalhada da Capital define as construções de todo o vale. O modo diurno usa os materiais claros da prova anterior, com pasto macio, água azul-esverdeada, caminhos arenosos e árvores de copas suaves. As muralhas e torres conservam a silhueta monumental. O botão do sol alterna os materiais e a vegetação para comparação, mantendo o catálogo arquitetônico em comum. A experiência anterior está registrada na [prova cozy](VALE_DIRECAO_COZY.md).

## Direção vigente para produção e acabamento

O King's World é uma fantasia medieval luminosa, próspera e contemplativa. A sensação procurada é a de chegar a um lugar habitado, bem cuidado, que dá vontade de explorar e visitar de novo.

| Elemento | Direção aprovada |
| --- | --- |
| **Mundo** | Verde de vegetação natural, água azul-esverdeada, pedra quente, madeira reconhecível e luz suave de dia. Usar a cor para dar variedade aos bairros, telhados, jardins e margens. |
| **Arquitetura** | Medievo detalhado e estilizado, com escala humana, proporções convincentes e silhuetas legíveis. Palha e madeira nas peças rústicas, cerâmica e cantaria nas prósperas, pedra clara e coberturas refinadas nas nobres, ornamentação majestosa no Real. Mármore branco e ouro fino marcam o Imperial. |
| **HUD e ícones** | Verde-petróleo junto ao mapa, tinta clara para leitura, cerâmica, verde de colheita e azul mineral para distinguir funções. Reservar o dourado para marcas de prestígio e para o ouro do tesouro. |
| **Telas próprias** | Construção e cidade em linho, pedra e verde. Corte em vinho com fundo rosado claro. Conselho em azul mineral, ascensão em violeta suave, diplomacia em azul de rio, expedições em verde de margem, Livro em papel quente e terracota. Cada tela conserva a composição que melhor serve ao seu conteúdo. |
| **Personagens** | Expressões naturais, luz agradável, tecidos com cor e materiais táteis. Os retratos atuais entram com tratamento de moldura e fundo. A produção definitiva preserva proporções naturais e diferenças de identidade. |

Manor Lords e Crusader Kings servem de repertório para organização, composição e qualidade de apresentação. A referência cromática continua sendo o Vale diurno. A arte deve preservar textura, proporção e luz natural. Anime, traço infantil, caricatura e austeridade militar ficam fora da direção visual.

A primeira aplicação introduz essa linguagem de cor no HUD, catálogo, posicionamento, painéis de cidade e identidade e nos salões de Corte, Conselho, ascensão, Diplomacia, Expedições e Livro. A produção de retratos, ícones originais e sprites definitivos permanece nas etapas de acabamento correspondentes.

## Recorte histórico de desenvolvimento e personalização

A prova abaixo foi criada antes da decisão vigente pelos cinco níveis de luxo independentes do nível funcional. [Catálogo e luxo do Vale](VALE_CATALOGO_E_LUXO.md).

- **Estágio funcional.** Mantém as regras e os efeitos atuais.
- **Era visual.** Casa rural e salão oferecem Rústica, Próspera, Nobre e Imperial. As duas primeiras usam recortes detalhados já presentes no vale. Nobre acrescenta pedra lavrada e telha verde-azulada. Imperial usa pedra clara, ardósia azul, detalhes dourados e, no salão, uma cúpula. As duas orientações são arquivos próprios. A opção Padrão segue a aparência atual de cada estágio. Uma era explícita do salão também orienta o acabamento do perímetro.
- **Personalização.** O salão aceita estandarte verde-azulado ou vinho, com a opção de retirar o estandarte adicional. Era e estandarte são gravados por peça e independentes das regras de produção.

O recorte valida a evolução visual em uma casa e no salão. Os demais edifícios usam a arquitetura detalhada já existente. O perímetro, as regras de ocupação e o salvamento continuam no mesmo mapa.

## Recursos de arte

O gerador integrado produziu oito recortes Nobre e Imperial, para casa e salão em duas orientações. Os arquivos ficam em [native-app/prototype/art](../native-app/prototype/art), com nomes contendo `luxury`.

### Prompt

> Original modular game sprite sheet with exactly four columns and two rows, transparently separated with generous margins. Realistic hand-painted medieval European fantasy strategy art, rich detailed stone textures, sharply distinct silhouettes, refined architectural beauty, NEVER anime, chibi, cartoon, soft pastel illustration or toy. Exact fixed orthographic 2:1 dimetric isometric camera, straight ground axes at ±26.565°, light from upper left, no perspective, all cutouts isolated at foundations without base slab, terrain, scenery, labels or shadows outside. Exactly eight sprites. TOP ROW: compact noble HOUSE in dressed cream limestone, wood shutters, steep angular dark blue-green glazed roof and slim ornamental dormer, entry lower left; same noble house rotated ninety degrees, door lower right; compact imperial HOUSE same ground footprint, restrained white marble pilasters and white ashlar, slate navy roof with small steep pavilion, gilded finial, door lower left; same imperial house rotated ninety degrees, door lower right. BOTTOM ROW: wider NOBLE civic hall in cream limestone with steep oxidized copper roofs, elegant carved entrance and slim tower, entrance lower-left; same noble hall pointing lower-right; broad IMPERIAL civic hall same ground footprint with tall central slate dome, two smaller white marble towers with fine gold finials, European Renaissance medieval fantasy, broad arched entrance lower-left; same imperial hall facing lower-right. Highly detailed believable construction, natural contrast and clear silhouette, graceful grandeur, gold only as fine accents. Consistent relative width house to hall about 1:1.8, don't shrink smaller slots artificially. Authentic alpha.
