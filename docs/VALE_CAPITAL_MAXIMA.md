# King’s World — Prompt da Capital Máxima

## Prompt reutilizável

Crie uma capital de Esplendor jogável no território máximo fixo. Mantenha a muralha circular, a grade interna, a projeção isométrica e a paisagem ensolarada do vale. Use edifícios, pisos, árvores e monumentos posicionados individualmente. Cada peça deve poder ser selecionada e editada. Use os antigos PNGs de cidades como referência de densidade e de silhueta.

- **Fundo.** Coloque um castelo imperial de 5 × 5 lotes no quadrante mais recuado. Faça o torreão central e as torres menores superarem os demais edifícios em altura. Use calcário, ardósia azul, dourado discreto e estandartes verde-azulados.
- **Chegada.** Ligue a ponte de pedra ao portão cerimonial e à praça por uma avenida com embutidos. Faça uma ramificação subir à entrada do castelo. Preserve a leitura do caminho e dê espaço à escadaria principal.
- **Centro cívico.** Deixe a praça aberta, com lajes de mármore, fonte principal, duas estátuas e jardins formais. Distribua as peças em posições levemente assimétricas.
- **Setores.** Ponha o palácio secundário perto das residências nobres, a catedral e a biblioteca no setor institucional e o mercado coberto junto das guildas e bancas. Alterne alturas, materiais e orientações nas quadras residenciais.
- **Borda.** Use ruas transversais e arborização pontual junto da muralha. Preserve folgas nas entradas e junto ao rio para que cada bairro seja legível de longe.

Valide o recorte do castelo sobre fundos claros e escuros. Confira em tela cheia a leitura dos três planos, a continuidade das ruas, a seleção das peças mais altas e a edição sem colisões nos lotes.

## Implantação da mostra

As coordenadas são da grade, a partir do canto de cada peça.

| Peça | Posição | Função na composição |
| --- | --- | --- |
| Castelo imperial | (2, 10), 5 × 5 | Coroamento no fundo |
| Palácio secundário | (2, 17), 3 × 3 | Marco do bairro nobre |
| Catedral | (13, 9), 2 × 3 | Marco institucional |
| Salão e biblioteca | (9, 9) e (8, 11) | Setor institucional |
| Fonte principal | (9, 14), 2 × 2 | Centro cívico |
| Estátuas e jardins | (8, 13), (11, 17), (8, 17) e (10, 20) | Espaços públicos do eixo e do comércio |
| Mercado e guildas | (13, 19), (12, 17) e (8, 20) | Setor comercial |
| Avenida do portão | x 7–15, y 16 | Conexão com a ponte |
| Ramal para o castelo | x 7, y 12–16 | Aproximação da entrada |

Abra `/imperio.html?mostra=capital-maxima` para jogar. A mostra tem salvamento local próprio. A versão anterior continua em `/imperio.html?mostra=capital`. As posições desta página são a composição inicial da demonstração.

A composição inicial usa 182 dos 196 lotes, incluindo 42 edifícios e espaços de circulação. Em Chromium foram verificadas as três rotas sem erros, a ausência de colisões e a seleção pelo sprite. O teste também confirmou giro, remoção, restauração, reabertura e o retorno da câmera à Capital Máxima. A segunda orientação do castelo espelha o sprite.
