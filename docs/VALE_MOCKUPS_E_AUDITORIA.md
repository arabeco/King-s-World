# King's World — Interfaces jogáveis e auditoria de longevidade

## Referências e integração

A [prancha de 12 interfaces](referencias/prancha-12-interfaces.png) orienta a linguagem comum. As referências de Mapa, Conselho e Comércio estão em `reports/vale-mockups`. Mapa e editor trabalham com o reinado carregado. Conselho e Comércio reaproveitam as duas cenas originais em WebP, retratos e marcas de recurso já existentes. As outras telas conservam suas composições atuais e compartilham o acabamento dos cabeçalhos e controles.

O mapa divide os comandos do soberano entre ações locais, navegação do reinado e câmera. O catálogo mantém o mapa ao fundo, permite trocar rapidamente de categoria e mostra miniatura, lote, custo e requisito. A prévia apresenta o impedimento no lote. A duplicação prepara uma peça da mesma família e orientação, pela regra e custo da nova construção. O padrão de luxo da cidade vale para a nova peça, enquanto estágio e decoração adquiridos continuam vinculados ao original. Castelo Real e pontes ficam fora dessa ação.

O Conselho põe o governador e o despacho em primeiro plano, com cidade afetada, custo, efeito e proteção de reservas antes da aprovação. Marcos e acontecimentos levam à crônica. O Comércio usa um contrato com o sentido dos recursos sempre a partir do tesouro do jogador. O contrato mostra o nome público do outro império quando disponível. Propostas, recibos e projetos continuam ligados à economia cooperativa. A publicação da consulta de identidade cooperativa está pendente.

## Como foi testada a jornada

A simulação local foi executada com as regras vigentes, semente `auditoria`, validação de lote, desbloqueios, rota, tesouro, consumo, capacidade e crescimento. O roteiro automatizado escolhe locais e executa ações planejadas, sem medir quanto um jogador levaria para descobri-las. As datas representam dias simulados e estratégias específicas.

- **Expansão rápida.** Fundação sempre que o caixa permite, residências, fazendas e jardins repetidos.
- **Rede especializada.** Fundação quando há uma função para a cidade, com Aurora abastecedora, Ponte Nova comercial e Colina voltada a ofícios. A Capital recebe obras de prestígio. A quarta fundação é adiada até o dia 55.
- **Ausência desde a abertura.** Capital inicial com 12 moradores, sem intervenção. O crédito offline chega a 30 dias por retorno. A variante com Aurora construída antes de sair também foi executada.
- O ensaio original com requisitos experimentais permanece no relatório bruto, em seção própria. Os números abaixo vêm das regras atuais.

| Marco | Expansão rápida | Rede especializada | Capital sem intervenção |
| --- | --- | --- | --- |
| Dia 1 | 3 cidades, 23 moradores, Próspero | 2 cidades, 20 moradores, Próspero | 12 moradores e patamar Rústico |
| Dia 7 | 5 cidades, 44 moradores e três reservas cheias | 3 cidades, 24 moradores e materiais ainda abaixo do teto | Reservas cheias, 12 moradores |
| Dia 30 | 5 cidades e Próspero, tesouro cheio | 4 cidades, 36 moradores e Castelo Real | 30 dias creditados, Rústico |
| Dia 90 | 5 cidades e Próspero, tesouro cheio | 5 cidades, 44 moradores e Castelo Imperial | 30 dias creditados |
| Dia 365 | Mesmos estoques e população do dia 90 | Mesmos estoques e população do dia 90 | 30 dias creditados |

Na rede especializada, as ascensões ocorreram nos dias 1, 14, 24 e 65. A fundação da primeira cidade ocorreu na abertura em ambos os cenários ativos, com o plano e o vínculo viário disponíveis. O padrão de expansão rápida chegou a cinco cidades no dia 3 e permaneceu Próspero até o dia 365. O comportamento dá peso à composição da rede. A velocidade de fundação precisa ser observada em sessões reais, porque conhecer previamente os locais e o custo reduz muito o tempo de planejamento.

## O que é interessante e onde o jogo perde tensão

**Economia.** A rede pode continuar superavitária com boa folga após pagar a progressão. No dia 90, a rodada especializada tinha 165 alimentos, 310 materiais e 245 ouro, cada recurso em seu teto. O saldo de alimentos da rede era +8,56/h. A mera ausência estabiliza uma capital pequena cedo. O problema central é haver poucas decisões econômicas recorrentes depois da ascensão final. Aumentar custos de forma linear alongaria os prazos sem necessariamente mudar as escolhas.

**Governadores.** No teste de 72 horas com cidades comparáveis, Mira em bem-estar levou Aurora a 87,26% de satisfação. Cidades com outros focos ficaram em 73,4%. A feira autorizada por Mira ofereceu +8 p.p. temporários por 8 ouro, contra +5 p.p. de uma governadora generalista. Em um cenário com falta de alimentos, a delegação mantinha 7,36 alimentos na reserva ao fim de 72 h, contra zero sem mandato, enquanto a rede permanecia deficitária. O mandato compra tempo para o jogador criar capacidade produtiva. A diferença é maior quando a cidade tem um problema real, com menor valor marginal quando todos os indicadores já estão no teto.

**Variedade.** A progressão já aceita caminhos alternativos. No Real, rede produtiva ou serviços regionais. No Imperial, patrimônio ou sociedade exemplar. O experimento de um ano demonstra um caminho viável, sem provar a equivalência de custo/esforço entre essas alternativas. A semente e a liberdade de posicionamento sustentam a variedade de paisagem e composição.

**Depois do Imperial.** Obras públicas, luxo local, expedições, descobertas, exibições e uma dedicação de legado por cidade já oferecem objetivos. A dedicação exige cidade ligada e dois tipos de marcos e custa 60 materiais e 40 ouro. Na simulação especializada há reservas para esse investimento. As opções têm caráter voluntário e várias são finitas. O eventual comércio e as obras de aliança acrescentam objetivos a quem quiser cooperar. A rodada solo não simula transações entre jogadores. O cenário de um ano identifica saturação em uma estratégia sem novas obras após o dia 84.

**Vontade de voltar.** O Conselho, o retorno offline e o histórico registram acontecimentos e decisões compreensíveis. Os testes medem o efeito dessas escolhas. Apego, curiosidade e legibilidade durante uma partida longa ainda dependem de jogar de verdade.

## Teste de balanceamento recomendado para a próxima rodada

1. Medir quanto tempo o jogador leva para perceber que uma cidade nova precisa de papel e rota, observando uma primeira partida e uma visita de retorno.
2. Comparar as duas trilhas para Real e Imperial com frequência de sessões e investimento semelhantes. Medir sobra de recursos, diversidade de edifícios e satisfação estrutural por cidade.
3. Experimentar custos dos destinos já existentes para a riqueza, como pavimentação, decoração, luxo e patrimônio, comparando o tempo para financiar uma obra e a escolha entre projetos concorrentes. Preservar as 30 dias de crédito offline, a liberdade de decorar e a ausência de tarefas diárias obrigatórias.
4. No Imperial, reservar uma sessão para observar se o jogador formula um objetivo próprio. Os indicadores úteis são decisões que o jogador consegue explicar, projetos que prefere adiar e a vontade espontânea de abrir o Conselho.

## Pendências técnicas e ambientais

- Refinamento futuro de massas de vegetação, textura do solo, relevo visual, margens, muralhas, continuidade de estradas e travessias com outros vãos e ângulos. O território fixo de cada cidade e a separação entre cidades continuam sendo referências.
- Publicar migrações e função Edge pendentes no Supabase e repetir a validação com duas contas em produção. As verificações de comércio desta rodada usam a infraestrutura local.
- Validar fluidez, memória, toque, áudio e orientação em Android físico.

