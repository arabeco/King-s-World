# Balanceamento P0 — primeira proposta

Status: hipóteses para discussão, não implementadas nem aprovadas. Testes abaixo são contas ilustrativas, não simulação do motor nem previsão de jogadores reais.

## Pontos de partida

- Regra atual: clássico com 120 dias reais; expresso com 120 dias de jogo em 30 dias reais. Vitória ao atingir 1500 durante a temporada; selo não é retirado.
- Proposta inicial: preservar duração e selo. Medir também influência final e maior influência atingida, pois o selo mede o pico, não a posição final.
- Meta de 60%: medir entre jogadores que participam pelo menos 4 semanas distintas; registrar também a taxa entre todos que iniciaram. O critério de 4 semanas é uma hipótese, não uma definição aprovada.
- Referência de esforço: casual 3–4 entradas semanais de 10–15 minutos; dedicado 5–7 entradas de 15–25 minutos. Ausência não deve exigir login de compensação interminável.

## Curva proposta

Referências para jogador competente com sorte mediana, não metas garantidas: dia 0 = 0; dia 30 = 350–500; dia 60 = 750–1000; dia 90 = 1100–1450; dia 120 = 1450–1800. Expresso usa dias de jogo equivalentes. Atingir 1500 antes do fim é possível: não há dia mínimo. Cada área conserva teto 500, com várias combinações viáveis; ex.: 300 por área ou 400/350/300/250/200.

Os últimos pontos de cada área devem exigir feitos variados, sem depender de uma única escolha; 2500 exige completar as cinco e deve ser excepcional. Evitar ganhos automáticos infinitos e evitar que uma sequência ruim de sorte impeça decisões competentes de atingir 1500.

## Teste de mesa: mérito e sorte

Hipótese provisória: efeito líquido de sorte entre −100 e +100 pontos em torno do cenário mediano. São efeitos agregados ao final, não bônus fixos distribuídos no jogo; custos, riscos e decisões ainda precisam gerar esses resultados. Colunas mantêm decisões e atividade iguais dentro de cada linha.

| Perfil | Sorte baixa | Mediana | Sorte alta |
| --- | ---: | ---: | ---: |
| Dedicado competente | 2250 | 2350 | 2450 |
| Casual competente | 1600 | 1700 | 1800 |
| Frequente, decisões ruins | 1100 | 1200 | 1300 |
| Negligente | 700 | 800 | 900 |

O exemplo dedicado ainda não alcança 2500: falta modelar um caminho raro adicional de feitos excepcionais, não adicionar pontos gratuitos. Valores representam pontuação final hipotética; para prever vitória é necessário acompanhar o pico ao longo da temporada.

Teste de população ilustrativo: se 25% forem dedicados, 40% casuais competentes, 20% frequentes que decidem mal e 15% negligentes, e os resultados acima forem seus picos também, 65% venceriam em qualquer coluna. Isso não valida a meta de 60%: depende das proporções escolhidas e ignora variações dentro de cada perfil. A taxa entre participantes ativos pode ser diferente da taxa entre todos.

## Próximas análises

1. Determinar orçamento possível por área e sua evolução, usando as fórmulas atuais como evidência antes de propor mudanças.
2. Testar recursos, custos, tempo, expansão e recuperação juntos, verificando se os perfis conseguem executar as ações que geram os pontos.
3. Só depois testar hordas, ajuda, torres e PvP; o expresso precisa de testes próprios para frequência de entrada e acúmulo offline.
