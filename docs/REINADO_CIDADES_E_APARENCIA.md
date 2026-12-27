# Cidades, influência e melhoria de aparência

## Limite conferido no histórico

O commit `4fd4c2b`, de **13/12/2026 às 21:33 -03:00**, já registra `maxSettlements=5` em `foundation.ts`. O checkpoint `223b371`, de 20/12, conserva a regra. Não encontramos uma redução de dez para cinco no histórico disponível.

O plano anterior da interface reservou dez espaços visuais para cinco cidades jogáveis, incluindo a Capital. Afonso pediu alinhar a tela ao limite real: agora [Infraestrutura](REINADO_PLANO.md) mostra **cinco espaços**, com ocupação no título e sem prometer outras cinco cidades. Em paisagem há uma fileira. Em retrato a Capital aparece sobre duas fileiras de duas cidades. Não há cidades adicionais liberadas por Premium.

O modo compartilhado também fixa cinco por jogador em `sharedValleyGeography.ts`, com reserva geográfica. O mapa legado tem limite de seis e não deve ser confundido com o Vale ampliado de `reinado.html`. Aumentar para dez reais exige revisão da geografia, reservas entre jogadores, progresso e migração dos mundos. Esta revisão não altera esse limite.

## Cinco cidades alcançam os cinco máximos

Cada área tem teto de **500**. O total máximo é **2.500**. Um conjunto suficiente de condições é:

| Área | Contribuições em cinco cidades conectadas | Antes do teto |
| --- | --- | --- |
| Infraestrutura | 5 cidades × 35; 24 vagas × 2 em cada cidade; oficina e mercado × 15 em cada cidade | 565 |
| Governo | 5 governadores × 60; 5 praças × 15; 5 heróis com pelo menos um feito × 25 | 500 |
| Militar | 5 torres e 5 quartéis: 150; 40 treinados: 200; prontidão abastecida: 100; 5 relatórios de patrulha: 50 | 500 |
| Sociedade | 20 moradores × 2 em cada cidade; 3 tipos de serviço × 15 em cada cidade; satisfação estrutural ≥ 80 em cada cidade × 20 | 525 |
| Legado | 3 tipos de marco × 35 em cada cidade | 525 |

A fórmula militar foi atualizada na [revisão do exército](REINADO_EXERCITO.md). Expedições não são requisito para os 500 militares. As guarnições contam moradores já presentes na cidade.

Os três tipos de marco são memorial, obra pública e edifício cultural/monumental. Exemplos são monumento, praça e biblioteca. Os serviços precisam variar entre jardim, água e instituição. Festas não substituem a satisfação estrutural. Um herói com vários feitos continua valendo 25 nessa parcela.

A simulação também usa o reino de cinco cidades da candidata, acrescenta construções em posições aprovadas por `territoryError`, calcula a economia dessas obras e confirma 500 nas cinco áreas. População de 20 por cidade, satisfação 85, feitos e descobertas são condições fornecidas ao cenário. **Isso comprova compatibilidade das regras e espaço para as obras acrescentadas; não mede o esforço nem simula uma partida inteira até o máximo.** Construção anterior ao teste vem da fixture existente.

As ascensões usam metas diferentes do teto das áreas:

| Novo nível | Influência total no caminho por influência | Cidades qualificadas |
| --- | --- | --- |
| Próspero | 270 | 1 |
| Nobre | 650 | 2 |
| Real | 1.050 | 3 |
| Imperial | 1.500 | 3 |

Também há condições de moradores, satisfação, alimento e custo. O motor conserva critérios alternativos para o mapa legado. Conferir `ascensionQuote` ao mudar qualquer progressão.

## Melhoria manual no mesmo edifício

A sequência de aparência é **Rústico → Próspero → Nobre → Real → Imperial**. Ascender o reino desbloqueia o nível. A ascensão preserva as peças e as preferências existentes.

Selecionar a casa agora mostra **Melhorar para Nobre**, ou o maior nível liberado que ela ainda não possui. O cartão apresenta a arte existente e o custo. O jogador escolhe melhorar, pode cancelar e confirma a compra. A aparência muda na peça atual, conservando coordenadas, giro, estágio funcional, ornamento e quantidade de construções.

O custo existente continua sendo 9 materiais e 7 ouro por índice do nível de destino. Nobre custa 18 materiais e 14 ouro. Não foi introduzido desconto entre níveis nesta revisão. O jogador pode ir diretamente para um nível liberado. Falta de recursos, nível bloqueado e repetição da mesma melhoria são recusados pelo motor.

**Aparência e desenvolvimento funcional são distintos.** A primeira muda o acabamento/arte disponível. O segundo altera capacidade e produção conforme o catálogo. Preservar as artes e o investimento funcional ao renovar. Nenhum asset foi criado, copiado ou removido.

## Onde conferir e continuar

- Entrada local: `http://127.0.0.1:6262/reinado.html`.
- [BuildingPanel.tsx](../native-app/prototype/BuildingPanel.tsx): cartão de melhoria, prévia do mesmo registro de sprites usado no mapa e confirmação.
- [architecture.ts](../native-app/prototype/architecture.ts): melhoria local no mesmo objeto.
- [valeEconomy.ts](../native-app/prototype/valeEconomy.ts): intenção `luxury`, custo e bloqueios no motor.
- [campaign.ts](../native-app/prototype/campaign.ts): pontuação, ascensão e custos.
- [foundation.ts](../native-app/prototype/foundation.ts) e [sharedValleyGeography.ts](../native-app/prototype/sharedValleyGeography.ts): limites locais e compartilhados.
- `node simulations/verificar-cidades-aparencia.mjs`: prova de 2.500 com cinco cidades, geometria das obras acrescentadas, comparação dos motores solo e compartilhado, ascensão sem mudança automática de aparência, custo e preservação da peça.
- `node simulations/verificar-aparencia-ui.mjs`: navegação real, larguras 1080/844/390, prévia, cancelar, confirmar e persistência.
- `node simulations/test-influencia-vale.mjs`: regressão das metas de ascensão.
- `npm.cmd run typecheck`: tipagem.
- Evidências em `reports/kw-cidades-aparencia/`, incluindo prints e `reinado-cinco-cidades-2500.json`.

**Escopo da entrega.** Mudança na interface local e testes dos motores local/compartilhado. Não houve publicação, alteração do backend, novo AAB ou teste físico de Android nesta revisão. O artefato 1.1.15 anterior permanece como estava.
