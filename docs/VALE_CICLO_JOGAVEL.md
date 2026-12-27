# King’s World — Primeira prova de gameplay

A fase atual testa o prazer de fundar, construir e voltar para ver o resultado de uma decisão. O mapa, as artes existentes, o catálogo planejado de 30 famílias e as cinco aparências continuam sendo a base da prova.

## O que reaproveitar do jogo original

| Sistema | O que o original já resolve | Como levar ao mapa modular |
| --- | --- | --- |
| Economia e tempo | O motor mantém um cursor de tempo, liquida eventos em ordem e aplica mudanças de produção a partir do evento. Usa materiais, suprimentos e ouro. | Reusar o contrato de tempo e a ideia de um tesouro pequeno. Calcular as taxas a partir das peças do mapa. As tabelas antigas precificam setores e outro ritmo. |
| Fundação | O jogo valida local, distância, custo e disponibilidade. Há confirmação e recibo de resultado. | Reservar o círculo inteiro, validar chão e distância e construir uma primeira ligação viária. Substituir hexágonos, ordem de conquista e custo da expedição pelas regras do vale. |
| Sociedade | Satisfação local, eficiência e escolhas contextuais já têm comportamento e apresentação. | Usar população, consumo de alimento e serviços locais. Uma falta reduz satisfação e eficiência com recuperação visível quando a cidade é abastecida. |
| Heróis e governo | O original possui papéis, heróis vinculados às cidades e aptidões com efeito real. O protótipo já tem três retratos e transferência de governador. | Manter um governador por cidade e uma prioridade. Abastecimento, bem-estar e comércio produzem resultados diferentes. O governador opera a prioridade durante a ausência. |
| Conselho | Decisões originais oferecem trocas finitas, custos explícitos e recibos. | Mostrar um balanço curto e uma decisão de acordo com a situação. Usar a reserva para comprar comida quando ela falta ou investir em materiais quando há margem. |
| Ascensão | O Portal original testa provas de preparo e pode encerrar um reinado. | Aproveitar provas legíveis e o Castelo Real como ponto de decisão. Nesta prova a ascensão libera um novo nível de investimento visual e permite continuar no mesmo mapa. |
| Alianças | Convites, contribuições, presentes, ofertas e recibos já existem no motor compartilhado. | Trazer pactos e comércio quando houver estado compartilhado. O protótipo local serve para calibrar os excedentes que poderiam ser trocados. |

Fontes do projeto em [regras originais](REGRAS_NOVAS.md), [motor](../lib/cozy/engine.ts), [fundação](../lib/cozy/city-foundation.ts), [vida das cidades](../lib/cozy/city-life.ts), [Conselho](../lib/cozy/council-decisions.ts), [ascensão](../lib/cozy/ascension-rite.ts), [alianças](../lib/cozy/alliances.ts) e [trocas](../lib/cozy/alliance-trades.ts).

## O que acontece entre visitas

Na primeira visita o jogador vê estoques, saldo de produção e consumo, capacidade da moradia e necessidades locais. Pode investir o tesouro para fundar um assentamento no território fixo, adicionar uma fazenda ou oficina, nomear um herói e escolher uma prioridade. Essa prioridade tem efeito até a próxima ordem. Despesas, custos e benefícios ficam visíveis antes da confirmação.

Na volta, o relógio liquida o tempo que passou usando o estado anterior à visita. Os estoques encontram os limites dos depósitos, moradores consomem alimentos, cidades bem abastecidas ganham habitantes quando têm moradia e serviços sustentam satisfação. A falta de comida aparece como demanda de atenção e tem recuperação. O Conselho destaca o que mudou e uma troca útil. A prova limita a liquidação a 24 horas por intervalo de ausência e inclui uma simulação explícita de oito horas para sessões curtas.

O objetivo do teste é identificar uma decisão que mereça ser lembrada na volta, uma consequência que o jogador consiga atribuir à decisão e uma escolha seguinte com custo de oportunidade. Fundação e obras são imediatas. Governadores executam a prioridade escolhida. A ascensão exige cidades conectadas e satisfeitas e reinveste a prosperidade em luxo. Os valores são provisórios para a prova.

## Entrega da primeira prova

O modo jogável usa salvamento local próprio. A prova cobre fundação e ligação, construção, produção, consumo, população, governadores, intervenção do Conselho, ascensão e compra de luxo. Diplomacia compartilhada, visitas, PvE, economia de servidor e os assets finais pertencem às próximas etapas. A progressão de arte continua com cinco níveis e peças já existentes.

## Roteiro da partida e regras da prova

1. Em `/imperio.html?jogar=1`, escolha **Fundar cidade** e marque um terreno livre ao sul da Capital ou depois da ponte. A fundação custa 48 materiais e 24 alimentos. Ela inclui a prefeitura, uma casa e a ligação até um portão da rede.
2. Construa uma segunda casa, nomeie um governador e escolha uma prioridade no painel da cidade. Uma casa rural Rústica comporta quatro moradores. Uma fazenda Rústica rende quatro alimentos por hora. Cada morador consome 0,32 alimento por hora. Moinhos dependem de colheita. Celeiros aumentam a reserva. Forjas geram materiais e mercados geram ouro.
3. Use **Conselho → Simular retorno em 8 h** para ver o saldo do tesouro e o efeito por cidade. O balanço também aparece ao reabrir a sessão após tempo real. O governador favorece a prioridade escolhida. A prioridade de abastecimento aumenta a produção, bem-estar melhora a satisfação, e comércio aumenta a renda. Uma cidade desligada deixa de contribuir para o tesouro e passa a depender da sua colheita até a conexão voltar.
4. A primeira ascensão pede duas cidades conectadas com pelo menos seis moradores e 70% de satisfação, além de 18 materiais e 15 ouro. A ascensão libera o investimento no luxo Próspero. Aplicá-lo numa peça continua sendo uma decisão do soberano.

A simulação combina um tesouro compartilhado e indicadores locais. Recursos entram e saem no tempo, prioridades produzem efeitos previsíveis e governadores têm aptidões específicas. Quando faltam alimentos, a satisfação e a produção desaceleram. A cidade permanece sob o controle do jogador. O Conselho oferece uma troca a cada oito horas de jogo. O custo de obras, contratação de governadores, estoques, taxa de crescimento e méritos de ascensão ainda precisam ser calibrados com partidas observadas.

Para quebrar a repetição depois da prova, a próxima evolução da delegação pode dar aos governadores um orçamento limitado e uma missão de gestão concreta. O Conselho deve registrar o uso desse orçamento e pedir decisão do soberano só quando houver custo relevante, conflito de prioridades ou um investimento novo. Comércio entre jogadores e projetos de aliança entram quando existir uma economia compartilhada e autorização de servidor para cada transferência.

## Verificação do ciclo

A prova em Chromium fundou Aurora e ligou a cidade à capital, cobrou uma nova casa, nomeou uma governadora, aplicou sua prioridade por oito horas, registrou o retorno, executou a troca do Conselho, celebrou a primeira ascensão e comprou a aparência Próspera do Castelo Real. A reabertura liquidou três horas de relógio real uma vez. Também foram testadas a fundação depois da ponte, a falta de alimentos, a perda de ligação ao tesouro e o limite de 24 horas no retorno.

No original, os testes de fundação, Conselho e alianças passaram. O teste de ascensão completou as verificações iniciais de motor e vagas, e expirou depois ao buscar a região da interface chamada “Acontecimentos do reino”. As mudanças deste ciclo ficam no protótipo local.
