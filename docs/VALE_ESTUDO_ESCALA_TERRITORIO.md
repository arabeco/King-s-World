# King’s World — Estudo de escala e território

O comparativo jogável está em `/imperio.html?escala=25`. Use **Atual**, **+15%**, **+25%** e **+35%** para trocar de perfil. Cada perfil abre com as três cidades. **Capital Máxima** enquadra a capital na mesma aproximação entre as versões. **Limites** mostra o quadrado edificável, o perímetro circular e a quantidade de lotes disponíveis desde a fundação.

## Território

Cada perfil aplica o mesmo multiplicador de raio às três cidades. A identidade da capital vem do Castelo Real. Os centros são reposicionados por perfil para preservar os corredores e as entradas são reconectadas à ponte e às estradas. Cada variante tem salvamento local próprio. O vale principal conserva o mapa e o salvamento anteriores.

| Raio | Área do círculo, relativa | Capital | Vale Verde | Vila do Sul | Menor corredor |
| --- | ---: | ---: | ---: | ---: | ---: |
| Atual | 100% | 196 lotes | 169 lotes | 49 lotes | 11,14 lotes |
| +15% | 132% | 256 lotes | 225 lotes | 49 lotes | 10,21 lotes |
| +25% | 156% | 256 lotes | 225 lotes | 81 lotes | 10,23 lotes |
| +35% | 182% | 324 lotes | 289 lotes | 81 lotes | 10,25 lotes |

Só entram no quadrado lotes inteiros. Por isso o aumento de área circular nem sempre abre uma nova fileira edificável. **+25%** é o menor perfil que amplia os lotes das três cidades. É o perfil que abre pelo atalho, e a comparação permite escolher outro após testar.

## Escala arquitetônica

- **Lote de referência.** 7 × 7 m no chão. A projeção existente continua em 2:1, com losango de 72 × 36 unidades de tela a zoom 1. A escolha de 7 m calibra a porta residencial existente aproximadamente na faixa de 2,1–2,8 m.
- **Ocupação.** Uma casa de 1 × 1 tem 7 × 7 m de lote. O Castelo Real de 5 × 5 reserva 35 × 35 m, ou 25 lotes. O quadrado de 5 × 5 projeta 360 × 180 unidades. A largura final da imagem também considera telhados, escadas e beirais. O castelo Rústico ocupa visualmente só parte da reserva.
- **Altura humana.** Na projeção atual, um metro vertical equivale a cerca de 6,3 unidades de tela. Use portas comuns entre 13 e 18 unidades, janelas residenciais típicas entre 6 e 12, andares comuns entre 19 e 25 e espelhos de degrau entre 0,9 e 1,25. Portões cerimoniais, naves, salões e torres admitem escala própria.
- **Infraestrutura e paisagem.** As estradas territoriais usam entre 0,48 e 0,62 lote de largura, cerca de 3,4 a 4,3 m. As muralhas de pedra de 33 unidades representam cerca de 5,2 m de altura. Árvores, pilares, fontes, cavalos e figuras humanas devem ser exportados e comparados com a mesma régua, junto aos edifícios.
- **Verificação do sprite.** Registre o polígono da base, a âncora no solo e uma abertura comum com medida verificável por orientação. Use essa abertura antes de comparar os níveis de luxo. Separe a silhueta da ocupação e preserve a escala humana ao alterar a ornamentação.

### O que os assets atuais mostram

Antes da revisão, o editor validava o lote e desenhava o sprite com uma largura separada por tipo. Agora a largura usa a largura projetada da ocupação e uma proporção calibrada do desenho. Os sprites existentes conservam seu desenho, a perspectiva, a sombra independente e o ponto de contato com o chão.

| Amostra de fachada | Altura aparente aproximada a zoom 1 |
| --- | ---: |
| Porta da casa Rústica | 14–15 unidades |
| Porta da casa Imperial | 17–18 unidades |
| Entrada cívica da Prefeitura Imperial | 22–24 unidades |
| Portal cerimonial do Castelo Imperial | 40–45 unidades |

As faces visíveis do castelo ainda carecem de uma porta lateral comum identificável. Assim, a sua escala interna permanece em validação. As medidas dos PNGs são aproximações obtidas em tela. Plantas, profundidades, janelas, andares e degraus precisam de conferência por vista antes de homologar a biblioteca completa.

Os 300 PNGs continuam sendo a estimativa máxima de produção. O primeiro lote de arte deve seguir a régua do estudo e passar pela conferência de uma casa, um edifício cívico e um monumento juntos no mapa.
