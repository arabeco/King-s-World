# Vale Imperial — Balanceamento, especialização e patrimônio

A imagem de referência ilustra o objetivo de longo prazo. Dois reinos podem ter o mesmo patamar e apresentar bairros, estradas e patrimônio muito diferentes. No jogo, Imperial libera a arquitetura final. A cidade continua podendo mudar dentro do perímetro fixo.

## Método

Foram simuladas 18 trajetórias sobre as regras atuais, combinando seis perfis com visitas a cada 1, 7 ou 30 dias. Todos partiram do mesmo Vale semeado e sem saldo artificial, com validação das ações pela economia do jogo. Obras, lote, desbloqueios, rota, melhoria e legado usam os comandos reais. Os snapshots fora do dia de visita exibem o último estado apurado. As estratégias são roteiros deliberados, com conhecimento prévio de custos e locais. O tempo medido é simulado. A coluna de peças inclui vias e decorações, com exclusão da vegetação natural. A cooperação longitudinal simula a troca entre dois tesouros respeitando saldos e tetos e uma Ponte da Aliança. A transação real, os recibos e o reconhecimento no Livro são verificados separadamente no ambiente local com duas sessões.

## Como cada império se transformou

| Perfil | Imperial com visitas a cada 1 / 7 / 30 dias | Dia 90 → dia 365, visitas diárias |
| --- | --- | --- |
| Construtor | 77 / 98 / 150 | 54 → 119 peças com luxo e 160 → 162 peças construídas |
| Especialista econômico | 80 / 98 / 150 | 157 → 213 peças, com 87 melhorias funcionais e quatro rotas pavimentadas no fim |
| Expansionista | Permaneceu Próspero nas três cadências | 84 → 84 peças, 44 moradores e tesouro cheio |
| Decorador | 97 / 112 / 210 | 155 → 269 peças e 65 → 184 com luxo |
| Explorador | 80 / 98 / 150 | 141 → 172 peças, uma descoberta exposta e cinco legados ao fim |
| Cooperativo | 80 / 98 / 150 | 164 → 164 peças, quatro rotas pavimentadas, um comércio concluído e Ponte da Aliança no dia 90 |

O perfil construtor semanal ainda tinha 41 peças com luxo ao fim do primeiro ano. O decorador mensal passou de 69 para 109 peças. Uma ausência contínua de 45 dias creditou 30 dias em um único retorno, conforme a regra atual. Visitar com maior frequência cria mais momentos de obra e decisão. As mesmas ações continuam acessíveis aos perfis semanais e mensais.

## Diagnóstico por sistema e propostas de teste

| Sistema | Evidência no teste | Proposta para a próxima rodada |
| --- | --- | --- |
| Fundação | O expansionista chegou a cinco cidades no dia 3. As estratégias orientadas por função criaram a mesma rede ao longo de semanas. | Testar reserva de partida da nova fundação ou plano complementar de habitação, alimento e ligação. Preservar custo da primeira fundação e perímetro fixo. Medir tempo entre fundações e ligações úteis. |
| População | O construtor diário parou em 80 moradores nos dois últimos marcos. O explorador passou de 92 para 100 com mais habitação. | Comparar bairros residenciais diferentes, com demanda de comida e serviços visível antes de construir. Preservar a tranquilidade das cidades estáveis. |
| Produção e consumo | O explorador terminou com +2 alimentos/h. O especialista ultrapassou +139/h, muito acima do consumo. | Testar a eficiência marginal de repetir a mesma produção em cidades já superavitárias e dar destaque aos usos do excedente. Medir sobras e reservas no retorno antes de mudar taxas. |
| Armazenamento | O cooperativo diário acumulou 1.030 materiais, todos os espaços disponíveis. Uma troca permaneceu viável em 12 encontros simulados. | Dar visibilidade ao espaço livre antes de construir armazéns ou negociar. Testar se projetos simultâneos realmente justificam capacidade adicional. |
| Construções | O especialista investiu 2.218 materiais em construções, com o estoque de materiais cheio no fim. O expansionista gastou 172 nessa categoria e também terminou no teto. | Medir quanto tempo leva para recompor a reserva depois de um pacote de bairro. Comparar perfis e tamanhos de projeto antes de mexer nos preços unitários. |
| Melhorias funcionais | O especialista alcançou 87 peças melhoradas. O estoque cheio reduz o valor de melhorar ainda mais um produtor superavitário. | Comparar o retorno de melhorar uma peça e ocupar outro lote. Expor esse efeito na ficha antes da compra para tornar a escolha previsível. |
| Cinco níveis de luxo | O construtor refinou 65 peças adicionais com apenas duas novas peças líquidas depois do dia 90. No sistema atual, o Imperial custa 36 materiais e 28 ouro por peça e pode ser comprado diretamente quando desbloqueado. | Testar orçamentos voluntários de bairro e a prévia do custo agregado. Medir quanto custa transformar uma avenida, praça ou bairro, preservando melhorias pontuais. |
| Infraestrutura | Quatro ligações foram pavimentadas nos perfis econômico e cooperativo. Uma vez consolidada a rede de cidades, essa frente é finita para a topologia escolhida. | Comparar o investimento de pavimento com o ganho comercial previsto por ligação. Manter a escolha estética de vias dentro e fora das cidades. |
| Monumentos e decoração | O decorador diário continuou construindo mesmo depois de atingir o Imperial. As cinco cidades receberam legado no fim. | Tratar inaugurações e legados como registros de projetos reais. Testar combinações de monumento, praça e jardim usando as peças existentes. |
| Expedições | O explorador concluiu e exibiu uma descoberta. O destino atual oferece três objetos possíveis em uma única resolução por reinado. | Comparar o valor de cada escolha de objetivo e do local da exposição. Medir se a crônica mantém a descoberta visível, inclusive quando já passaram várias sessões. |
| Comércio e projetos | A Ponte da Aliança consumiu 24 alimentos, 32 materiais e 12 ouro no conjunto. Concluída nos dias 90, 105 e 90 nos roteiros diário, semanal e mensal. Houve uma ou duas trocas, com a capacidade disponível dos dois tesouros como condição. | Testar trocas associadas a obras ativas, quando ambos têm espaço e um destino para o ganho. Manter uma ponte concluída como marco no Livro. |
| Governadores | No especialista diário após 72 h, a rede ficou em +139,25 alimentos/h com governadores e +109,38/h sem eles. A satisfação média permaneceu igual nesse cenário estável. | Avaliar o efeito em abastecimento frágil, orçamento comprometido ou obra em andamento. Mostrar as consequências do mandato no Conselho. |

## Experimento de fundação

Em uma variante restrita à simulação, fundar depois da primeira expansão exigia manter as reservas padrão de alimentos e materiais, ter a última cidade conectada com pelo menos seis moradores e saldo de alimentos da rede acima de zero. As fundações continuaram nos dias 0, 1, 2 e 3 nas visitas diárias e nos dias 0, 7, 14 e 21 nas visitas semanais. O reino otimizado satisfaz essas condições cedo demais. A regra, sozinha, acrescentaria burocracia sem corrigir o ritmo observado. A próxima comparação de fundação deve medir quanto tempo leva para dar uma função efetiva à cidade ou comparar o que se deixa de construir ao usar o tesouro numa fundação.

## Antes de ajustar valores

1. Simular três decisões que disputem a mesma reserva, como pavimentar, refinar um bairro ou erguer um marco. Medir a quantidade de escolhas que continuam abertas no retorno semanal.
2. Testar primeiro a base territorial e econômica atual com comparação de custos e efeitos na interface. Depois testar, em simulação, uma reserva de fundação e rendimentos marginais de produção excessiva, mexendo em um parâmetro por vez.
3. Comparar o mesmo reino Imperial aos 90 e aos 365 dias por composição, luxo, ligações, descobertas e crônica. A reserva cheia é um indicador auxiliar. As métricas centrais são obras que aconteceram e decisões que o jogador consegue explicar.

Os cenários preservam as cidades delimitadas, as janelas de ausência e a ausência de obrigações diárias. As propostas aguardam teste e decisão antes de qualquer alteração econômica generalizada. Produção Supabase e Android físico permanecem pendentes.
