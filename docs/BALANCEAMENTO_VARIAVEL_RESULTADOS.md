# Bots variáveis — resultados observados

72 real-engine trajectories, only 3 paired worlds per cell; descriptive, no population win-rate claim

Os focos compartilham menus, recursos iniciais, sementes de visitas e limites de ações. Variação muda comparecimento, número de decisões e prioridade, não concede pontos aleatórios. O expresso testado usa 2× como candidato local.

| Modo | Rotina | Foco | Média | Mín–máx | Selos | Δ total vs equilibrado | Δ área focada |
|---|---|---|---:|---|---|---:|---:|
| classic | diario | balanced | 2163 | 2141–2203 | 3/3 | 0 | None |
| classic | diario | infrastructure | 2192.3 | 2181–2200 | 3/3 | 29.3 | -2.7 |
| classic | diario | government | 2201.3 | 2105–2323 | 3/3 | 38.3 | 3.3 |
| classic | diario | military | 2237 | 2160–2327 | 3/3 | 74 | 0 |
| classic | diario | council | 2185.7 | 2164–2206 | 3/3 | 22.7 | 42.7 |
| classic | diario | conquests | 2163 | 2141–2203 | 3/3 | 0 | 0 |
| classic | casual | balanced | 1932 | 1808–2024 | 3/3 | 0 | None |
| classic | casual | infrastructure | 1919 | 1776–2049 | 3/3 | -13 | 1 |
| classic | casual | government | 1857.7 | 1795–1920 | 3/3 | -74.3 | 6.7 |
| classic | casual | military | 1919.7 | 1772–2023 | 3/3 | -12.3 | 0 |
| classic | casual | council | 1906 | 1805–1973 | 3/3 | -26 | 89.7 |
| classic | casual | conquests | 1952.7 | 1808–2083 | 3/3 | 20.7 | 20 |
| express | diario | balanced | 1693.3 | 1647–1755 | 3/3 | 0 | None |
| express | diario | infrastructure | 1595 | 1559–1647 | 3/3 | -98.3 | 8 |
| express | diario | government | 1668.3 | 1632–1714 | 3/3 | -25 | 33.3 |
| express | diario | military | 1655 | 1636–1676 | 3/3 | -38.3 | 0 |
| express | diario | council | 1707.7 | 1672–1753 | 3/3 | 14.3 | 35.3 |
| express | diario | conquests | 1693.3 | 1647–1755 | 3/3 | 0 | 0 |
| express | casual | balanced | 1415.7 | 1321–1509 | 1/3 | 0 | None |
| express | casual | infrastructure | 1366 | 1253–1468 | 0/3 | -49.7 | -1.3 |
| express | casual | government | 1422 | 1354–1554 | 1/3 | 6.3 | -3.3 |
| express | casual | military | 1414.7 | 1357–1507 | 1/3 | -1 | 10 |
| express | casual | council | 1467.3 | 1405–1533 | 1/3 | 51.7 | 39.3 |
| express | casual | conquests | 1415.7 | 1321–1509 | 1/3 | 0 | 0 |

Limites: só três mundos por célula; atores sempre solo, torre opcional; sem PvP, população real ou perfis de má decisão. Aleatoriedade é comportamento dos bots; não demonstra sorte de cartas no jogo. O simulador ainda tenta alternativas rejeitadas sem consumir uma ação efetivada; sessões não medem tempo humano. Não inferir 65% de vencedores nem ausência de estratégia dominante. Nenhuma fórmula foi ajustada automaticamente para fazer os resultados convergirem.

Dados: reports/cozy/variable-bots.json; auditoria: reports/cozy/variable-bots-audit.json.