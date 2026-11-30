# Bots variáveis — resultados observados

72 real-engine trajectories, only 3 paired worlds per cell; descriptive, no population win-rate claim

Os focos compartilham menus, recursos iniciais, sementes de visitas e limites de ações. Variação muda comparecimento, número de decisões e prioridade, não concede pontos aleatórios. O expresso testado usa 2× como candidato local.

| Modo | Rotina | Foco | Média | Mín–máx | Selos | Δ total vs equilibrado | Δ área focada |
|---|---|---|---:|---|---|---:|---:|
| classic | diario | balanced | 2167.3 | 2120–2206 | 3/3 | 0 | None |
| classic | diario | infrastructure | 2003.7 | 1939–2089 | 3/3 | -163.7 | 42.3 |
| classic | diario | government | 2139.7 | 2106–2173 | 3/3 | -27.7 | 3.3 |
| classic | diario | military | 2157.7 | 2125–2197 | 3/3 | -9.7 | 0 |
| classic | diario | council | 2149.3 | 2131–2175 | 3/3 | -18 | 63.7 |
| classic | diario | conquests | 2218.3 | 2174–2269 | 3/3 | 51 | 80 |
| classic | casual | balanced | 1809.3 | 1699–1921 | 3/3 | 0 | None |
| classic | casual | infrastructure | 1688.7 | 1431–1892 | 2/3 | -120.7 | 45.3 |
| classic | casual | government | 1823.7 | 1757–1890 | 3/3 | 14.3 | -3.3 |
| classic | casual | military | 1880.3 | 1759–1944 | 3/3 | 71 | 22.3 |
| classic | casual | council | 1824.7 | 1638–1949 | 3/3 | 15.3 | 114 |
| classic | casual | conquests | 1894.7 | 1796–1999 | 3/3 | 85.3 | 98.7 |
| express | diario | balanced | 1651.3 | 1620–1675 | 3/3 | 0 | None |
| express | diario | infrastructure | 1581 | 1570–1596 | 3/3 | -70.3 | 16.3 |
| express | diario | government | 1619 | 1601–1640 | 3/3 | -32.3 | 16.7 |
| express | diario | military | 1634.3 | 1584–1677 | 3/3 | -17 | 0 |
| express | diario | council | 1653.7 | 1650–1657 | 3/3 | 2.3 | 56.7 |
| express | diario | conquests | 1597 | 1504–1656 | 3/3 | -54.3 | 17.3 |
| express | casual | balanced | 1311 | 1190–1449 | 0/3 | 0 | None |
| express | casual | infrastructure | 1222 | 1056–1400 | 0/3 | -89 | 25.3 |
| express | casual | government | 1301.7 | 1207–1383 | 0/3 | -9.3 | 10 |
| express | casual | military | 1366 | 1320–1431 | 0/3 | 55 | 25.3 |
| express | casual | council | 1323 | 1081–1512 | 1/3 | 12 | 59.3 |
| express | casual | conquests | 1183 | 983–1473 | 0/3 | -128 | -16.7 |

Limites: só três mundos por célula; atores sempre solo, torre opcional; sem PvP, população real ou perfis de má decisão. Aleatoriedade é comportamento dos bots; não demonstra sorte de cartas no jogo. O simulador ainda tenta alternativas rejeitadas sem consumir uma ação efetivada; sessões não medem tempo humano. Não inferir 65% de vencedores nem ausência de estratégia dominante. Nenhuma fórmula foi ajustada automaticamente para fazer os resultados convergirem.

Dados: reports/cozy/variable-bots.json; auditoria: reports/cozy/variable-bots-audit.json.