# Balanceamento: decisões de referência e teste numérico

Estado: modelo de design, ainda não aplicado ao jogo. Resultados simulados não demonstram o balanceamento do motor atual, a taxa real de vitórias, viabilidade econômica nem qualidade das decisões dos jogadores.

## Decisões de referência

- Clássico 120 dias, expresso 30 dias reais / 120 dias de jogo; vitória permanente ao atingir 1500 durante a temporada; máximo 2500, cinco áreas até 500.
- Meta aproximada de 65% de vitória: medir separadamente iniciantes e participantes ativos. Para análise, participante ativo entrou em quatro semanas distintas; não há dados reais de composição de jogadores.
- Recompensar boas decisões mais que presença diária. Casual: referência de 3–4 sessões semanais; dedicado: 5–7. Acumular progresso offline; decisões perdidas e crises devem admitir recuperação.
- Cada área deve ter diversos caminhos válidos. Metas de progresso de casual competente: aproximadamente 300–400 em cada área ao fim. Atingir 500 em uma área é exigente; 2500 exige completar todas e deve ser raro.
- Sorte agrega consequências a escolhas, com alvo inicial de efeito líquido típico inferior a 100 pontos na temporada, sem impedir recuperação. Evitar que sorte seja principal fonte de influência.
- Infraestrutura: todos os setores precisam contribuir; cidade especializada muda prioridades econômicas, sem tornar um setor inútil. Não aprovar custos sem testar recursos e tempos juntos.
- Governo: heróis designados e pesquisas concluídas; Conselho: mérito e estabilidade das cidades; Militar: forças e defesas; Conquistas: missões, maravilhas e cooperação. Essas fontes já existem; metas por fonte precisam de verificação operacional.
- Economia: ouro, materiais e suprimentos devem competir por usos; crescimento não deve criar vantagem infinita. Reserva offline e recuperação, custo marginal das cidades e perdas devem ser testados antes de definir números.
- Hordas, PvE e PvP: compartilhar estrutura de combate, com parâmetros próprios. Ataques causam dano gradual e risco de perdas; não exterminar exército automaticamente. Cozy protege capital e continuidade. PvP, proteção de novatos e risco de abuso ainda precisam de modelo próprio.
- Alianças de até cinco: ajuda com prazo e aceite; solo deve continuar viável. Torres opcionais oferecem bônus temporário sem influência direta; bônus não podem tornar aliança indispensável. Não decidir custos ou prazos sem testar a economia.

## Simulação de referência executada

`python simulations/balanceamento_hipotetico.py`: 20.000 temporadas sintéticas por cenário, semente 41031. Perfis assumidos: 25% dedicados, 40% casuais, 20% frequentes com más decisões e 15% negligentes. Esses pesos e pontuações são suposições do modelo, não amostra de jogadores. As distribuições de pontuação são definidas diretamente; ganhos diários lineares e choques simplificados não simulam ações, recursos, tempo offline, cidades ou fórmulas do jogo.

| Perfil | Vitória | Mediana final | Faixa P10–P90 |
| --- | ---: | ---: | ---: |
| Dedicado competente | 100,0% | 2192 | 1975–2362 |
| Casual competente | 90,9% | 1773 | 1512–2037 |
| Frequente com más decisões | 8,6% | 1237 | 984–1484 |
| Negligente | 0,2% | 841 | 551–1112 |

Total: 63,1% de selos na mistura hipotética; 9/20.000 atingiram 2500. Cenários com mesmas sementes: sem sorte 63,3%; dobro da sorte 62,9%; dobro do dano 62,7%. Sorte e dano são abstrações e estes percentuais dependem diretamente dos parâmetros e da mistura escolhidos. O cenário não simula frequência efetiva nem o critério de quatro semanas: o total não é uma taxa de participantes ativos. Atingir 2500 aqui resulta de sorteios de alvos, não demonstra que o jogo oferece um percurso viável.

## Verificação necessária antes de alterar números

O motor atual em `lib/cozy/progression.ts` usa, entre outros: até 50 por cidade, 30 por herói designado, 10 por nível de pesquisa, militar dividido por 6 e Conselho dependente de mérito e estabilidade; missões, até duas maravilhas e cooperação compõem Conquistas. A simulação acima não usa essas fórmulas. É necessário simular ações reais com custos, filas, duração, eventos, saída e retorno, e comparar modos clássico/expresso; testar solo/aliança, ameaça, recuperação e exploração de repetição. Metas por perfil só serão críveis quando forem alcançáveis nesse teste.

Dados completos: `reports/cozy/balanceamento-hipotetico.json`. Nada foi alterado no motor, mapa ou banco.
