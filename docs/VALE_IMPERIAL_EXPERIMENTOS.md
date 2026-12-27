# Vale Imperial — Experimentos antes do playtest

Foram comparadas três configurações em seis perfis com visitas a cada 1, 7 e 30 dias. Cada trajetória usa a mesma semente e o mesmo conjunto de regras do jogo. Os intervalos representam sessões do roteiro. O comparativo indica sensibilidade às escolhas e aos parâmetros, sem medir comportamento humano.

- **Atual.** Preços e progressão atuais com as decisões do roteiro original.
- **Fundação.** Primeira cidade ao preço atual. Cada fundação posterior acrescenta 12 alimentos e 36 materiais por fundação já realizada. Os quatro custos simulados são 24/48, 36/84, 48/120 e 60/156 em alimentos/materiais. O teste usa a mesma regra de lote, pagamento e conexão.
- **Escolhas.** Aplica a variante de fundação e testa um roteiro que prioriza uma obra discricionária por visita. Construção, melhoria, pavimentação, luxo e legado disputam prioridade. A troca considera mais pares de recursos, respeitando saldo e espaço livre nos dois tesouros. Essa cadência é uma decisão do jogador simulado.

Cada célula mostra cidades, patamar e peças construídas, nessa ordem. As três linhas de cada perfil usam visitas diárias, semanais e mensais, respectivamente.

| Perfil | Visita | Configuração | Dia 1 | Dia 7 | Dia 30 | Dia 90 | Dia 365 |
| --- | ---: | --- | --- | --- | --- | --- | --- | --- |
| Construtor | 1 dias | Atual | 2 · II · 46 | 2 · III · 50 | 3 · III · 89 | 5 · V · 160 | 5 · V · 162 |
| Construtor | 1 dias | Fundação | 2 · II · 46 | 2 · III · 50 | 3 · III · 89 | 5 · V · 160 | 5 · V · 162 |
| Construtor | 1 dias | Escolhas | 2 · II · 46 | 2 · III · 50 | 3 · III · 79 | 5 · V · 133 | 5 · V · 141 |
| Construtor | 7 dias | Atual | 2 · I · 45 | 2 · II · 49 | 3 · III · 70 | 5 · IV · 108 | 5 · V · 126 |
| Construtor | 7 dias | Fundação | 2 · I · 45 | 2 · II · 49 | 3 · III · 70 | 5 · IV · 106 | 5 · V · 125 |
| Construtor | 7 dias | Escolhas | 2 · I · 45 | 2 · II · 49 | 3 · III · 68 | 5 · IV · 102 | 5 · V · 117 |
| Construtor | 30 dias | Atual | 2 · I · 45 | 2 · I · 45 | 3 · II · 61 | 5 · III · 98 | 5 · V · 109 |
| Construtor | 30 dias | Fundação | 2 · I · 45 | 2 · I · 45 | 3 · II · 60 | 5 · II · 92 | 5 · V · 108 |
| Construtor | 30 dias | Escolhas | 2 · I · 45 | 2 · I · 45 | 3 · II · 60 | 5 · II · 92 | 5 · V · 99 |
| Economista | 1 dias | Atual | 2 · II · 46 | 2 · III · 50 | 3 · III · 91 | 5 · V · 157 | 5 · V · 213 |
| Economista | 1 dias | Fundação | 2 · II · 46 | 2 · III · 50 | 3 · III · 91 | 5 · V · 157 | 5 · V · 213 |
| Economista | 1 dias | Escolhas | 2 · II · 46 | 2 · III · 50 | 3 · III · 80 | 5 · V · 126 | 5 · V · 176 |
| Economista | 7 dias | Atual | 2 · I · 45 | 2 · II · 49 | 3 · III · 71 | 5 · IV · 109 | 5 · V · 151 |
| Economista | 7 dias | Fundação | 2 · I · 45 | 2 · II · 49 | 3 · III · 71 | 5 · IV · 109 | 5 · V · 151 |
| Economista | 7 dias | Escolhas | 2 · I · 45 | 2 · II · 49 | 3 · III · 69 | 5 · IV · 103 | 5 · V · 119 |
| Economista | 30 dias | Atual | 2 · I · 45 | 2 · I · 45 | 3 · II · 61 | 5 · III · 98 | 5 · V · 109 |
| Economista | 30 dias | Fundação | 2 · I · 45 | 2 · I · 45 | 3 · II · 60 | 5 · II · 92 | 5 · V · 108 |
| Economista | 30 dias | Escolhas | 2 · I · 45 | 2 · I · 45 | 3 · II · 60 | 5 · II · 92 | 5 · V · 99 |
| Expansionista | 1 dias | Atual | 3 · II · 57 | 5 · II · 84 | 5 · II · 84 | 5 · II · 84 | 5 · II · 84 |
| Expansionista | 1 dias | Fundação | 3 · II · 57 | 5 · II · 84 | 5 · II · 84 | 5 · II · 84 | 5 · II · 84 |
| Expansionista | 1 dias | Escolhas | 3 · II · 57 | 5 · II · 84 | 5 · II · 84 | 5 · II · 84 | 5 · II · 84 |
| Expansionista | 7 dias | Atual | 2 · I · 45 | 3 · II · 57 | 5 · II · 83 | 5 · II · 84 | 5 · II · 84 |
| Expansionista | 7 dias | Fundação | 2 · I · 45 | 3 · II · 57 | 5 · II · 83 | 5 · II · 84 | 5 · II · 84 |
| Expansionista | 7 dias | Escolhas | 2 · I · 45 | 3 · II · 57 | 5 · II · 83 | 5 · II · 84 | 5 · II · 84 |
| Expansionista | 30 dias | Atual | 2 · I · 45 | 2 · I · 45 | 3 · II · 57 | 5 · II · 81 | 5 · II · 84 |
| Expansionista | 30 dias | Fundação | 2 · I · 45 | 2 · I · 45 | 3 · II · 57 | 5 · II · 81 | 5 · II · 84 |
| Expansionista | 30 dias | Escolhas | 2 · I · 45 | 2 · I · 45 | 3 · II · 57 | 5 · II · 81 | 5 · II · 84 |
| Decorador | 1 dias | Atual | 2 · II · 46 | 2 · III · 50 | 2 · III · 71 | 4 · IV · 155 | 5 · V · 269 |
| Decorador | 1 dias | Fundação | 2 · II · 46 | 2 · III · 50 | 2 · III · 71 | 4 · IV · 154 | 5 · V · 269 |
| Decorador | 1 dias | Escolhas | 2 · II · 46 | 2 · III · 50 | 2 · III · 63 | 4 · IV · 122 | 5 · V · 239 |
| Decorador | 7 dias | Atual | 2 · I · 45 | 2 · II · 49 | 2 · III · 56 | 4 · IV · 92 | 5 · V · 146 |
| Decorador | 7 dias | Fundação | 2 · I · 45 | 2 · II · 49 | 2 · III · 56 | 4 · IV · 92 | 5 · V · 145 |
| Decorador | 7 dias | Escolhas | 2 · I · 45 | 2 · II · 49 | 2 · III · 54 | 4 · IV · 88 | 5 · V · 118 |
| Decorador | 30 dias | Atual | 2 · I · 45 | 2 · I · 45 | 2 · II · 49 | 3 · III · 69 | 5 · V · 109 |
| Decorador | 30 dias | Fundação | 2 · I · 45 | 2 · I · 45 | 2 · II · 49 | 3 · III · 69 | 5 · V · 108 |
| Decorador | 30 dias | Escolhas | 2 · I · 45 | 2 · I · 45 | 2 · II · 49 | 3 · III · 69 | 5 · V · 100 |
| Explorador | 1 dias | Atual | 2 · II · 46 | 2 · III · 50 | 3 · III · 86 | 5 · V · 141 | 5 · V · 172 |
| Explorador | 1 dias | Fundação | 2 · II · 46 | 2 · III · 50 | 3 · III · 86 | 5 · V · 141 | 5 · V · 172 |
| Explorador | 1 dias | Escolhas | 2 · II · 46 | 2 · III · 50 | 3 · III · 86 | 5 · V · 138 | 5 · V · 172 |
| Explorador | 7 dias | Atual | 2 · I · 45 | 2 · II · 49 | 3 · III · 70 | 5 · IV · 108 | 5 · V · 148 |
| Explorador | 7 dias | Fundação | 2 · I · 45 | 2 · II · 49 | 3 · III · 70 | 5 · IV · 106 | 5 · V · 146 |
| Explorador | 7 dias | Escolhas | 2 · I · 45 | 2 · II · 49 | 3 · III · 70 | 5 · IV · 106 | 5 · V · 141 |
| Explorador | 30 dias | Atual | 2 · I · 45 | 2 · I · 45 | 3 · II · 61 | 5 · III · 99 | 5 · V · 110 |
| Explorador | 30 dias | Fundação | 2 · I · 45 | 2 · I · 45 | 3 · II · 60 | 5 · II · 92 | 5 · V · 108 |
| Explorador | 30 dias | Escolhas | 2 · I · 45 | 2 · I · 45 | 3 · II · 60 | 5 · II · 92 | 5 · V · 105 |
| Cooperativo | 1 dias | Atual | 2 · II · 46 | 2 · III · 50 | 3 · III · 92 | 5 · V · 164 | 5 · V · 164 |
| Cooperativo | 1 dias | Fundação | 2 · II · 46 | 2 · III · 50 | 3 · III · 92 | 5 · V · 164 | 5 · V · 164 |
| Cooperativo | 1 dias | Escolhas | 2 · II · 46 | 2 · III · 50 | 3 · III · 91 | 5 · V · 160 | 5 · V · 164 |
| Cooperativo | 7 dias | Atual | 2 · I · 45 | 2 · II · 49 | 3 · III · 71 | 5 · IV · 109 | 5 · V · 128 |
| Cooperativo | 7 dias | Fundação | 2 · I · 45 | 2 · II · 49 | 3 · III · 71 | 5 · IV · 109 | 5 · V · 128 |
| Cooperativo | 7 dias | Escolhas | 2 · I · 45 | 2 · II · 49 | 3 · III · 70 | 5 · IV · 108 | 5 · V · 127 |
| Cooperativo | 30 dias | Atual | 2 · I · 45 | 2 · I · 45 | 3 · II · 61 | 5 · III · 99 | 5 · V · 110 |
| Cooperativo | 30 dias | Fundação | 2 · I · 45 | 2 · I · 45 | 3 · II · 61 | 5 · II · 93 | 5 · V · 108 |
| Cooperativo | 30 dias | Escolhas | 2 · I · 45 | 2 · I · 45 | 3 · II · 61 | 5 · II · 93 | 5 · V · 101 |

## O que mudou

- **Fundação.** O expansionista diário ainda fundou nos dias 0, 1, 2 e 3. A receita passiva recompõe o aumento proposto antes da próxima sessão. A curva testada tem efeito no saldo e pode adiar uma obra, mas falha no critério principal de conter a expansão otimizada. Vale testar se a prontidão de bairros e as oportunidades que disputam os recursos mudam o resultado de forma mais compreensível.
- **Investimento.** Com foco em uma obra por visita, o construtor diário chegou a 141 peças no ano, ante 162. O economista chegou a 176, ante 213. O ritmo Imperial diário desses perfis continuou nos dias 77 e 80. Nos roteiros mensais, passou de 150 para 180. Isso indica sensibilidade à quantidade de decisões em cada sessão. A escolha deve aparecer na prévia com custo, efeito e saldo restante, e a cadência deve continuar sob controle do jogador.
- **Comércio.** Ampliar sozinho o catálogo de propostas manteve 1, 2 e 2 trocas por trajetória. Nos outros encontros, as propostas avaliadas esbarraram no saldo ou no espaço de entrada. A simulação usa um parceiro e uma agenda planejada. Testar propostas vinculadas a obras em andamento, com espaço livre visível, é mais promissor que multiplicar os pares de mercadorias sem contexto.
- **Ausência.** Uma ausência de 45 dias continua creditando 30. Nenhuma variante modelou manutenção, deterioração ou bônus compulsório de acesso. Nenhuma mexeu na área máxima das cidades.

## Primeiro playtest

Usar o balanceamento vigente como referência. Registrar quando o jogador decide fundar de novo, qual obra ele adiou para fazer outra, se entende o saldo remanescente, e se consegue formular uma troca útil para os dois impérios. Repetir o roteiro em uma sessão curta, numa volta após alguns dias e com um reino Imperial já preparado. A experiência no Android físico segue como validação própria.

Dados completos disponíveis em `reports/vale-imperial-experimentos.json`. Reproduza com `node scripts/simular-vale-imperial.mjs`.
