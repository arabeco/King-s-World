# Chão pintado e vegetação

## Fluxo de jogo

Em Construir, usar Rua para traçar caminhos ou Pavimento para marcar uma área. Escolher material, desenhar ou marcar os cantos, conferir a prévia e Aplicar trecho. Apagar trecho e Desfazer continuam disponíveis. A melhoria acontece pintando sobre o piso existente.

A opção Grama restaura o terreno natural e grava uma cobertura de grama no save, para a vegetação procedural não reaparecer no mesmo lote ao reabrir. Pode retirar ruas locais na área marcada. A validação preserva acessos de estradas territoriais no mapa local. Construções e árvores plantadas são preservadas. A grama usa o terreno existente, sem arte nova.

| Material | Liberação | Custo por lote novo |
| --- | --- | --- |
| Grama | Rústico | 1 ouro |
| Terra, no pincel Rua | Rústico | Sem custo |
| Pedra | Próspero | 1 material |
| Mármore | Nobre | 2 materiais |
| Embutidos | Imperial | 3 materiais |

Valores iniciais de balanceamento. A pintura de pedra, mármore e embutidos cobra a diferença de materiais em relação ao acabamento anterior. Repetir o mesmo piso não cobra de novo. Trocar por grama custa 1 ouro por lote alterado. Não há reembolso por trocar para um piso mais barato. Desfazer uma edição devolve o custo e restaura o estado anterior, incluindo as árvores removidas.

Ascensão libera opções para o jogador pintar. Não há substituição automática de ruas ou pavimentos. Peças antigas permanecem válidas, mesmo que uma partida anterior já tivesse piso acima do nível atual.

## Árvores

Construir e mover uma obra já limpavam vegetação natural sobreposta dentro da cidade, por meio de `clearNaturalGrowth`. Árvores colocadas manualmente não são tratadas como mato e continuam exigindo uma escolha explícita para remoção.

A pintura também remove a vegetação natural nos lotes alterados. Durante a prévia, a vegetação natural sobre os lotes selecionados fica translúcida. Ao confirmar, remove somente o que foi selecionado e validado. Rochas, construções e plantas manuais são preservadas. Pavimento decorativo pode passar sob uma peça, conforme as duas camadas já existentes no jogo.

Pedra, mármore e embutidos agora respeitam o nível de reino, tanto na pintura em área quanto no caminho de construção de peça individual. O servidor valida os mesmos limites. Mármore e embutidos receberam tratamento de cor no renderizador para distinguir os acabamentos usando as texturas existentes.

## Implementação

- [urbanEditor.ts](../native-app/prototype/urbanEditor.ts) contém materiais, liberação, custo da diferença, preservação de peças e planejamento da pintura.
- [valley.ts](../native-app/prototype/valley.ts) reconhece grama como superfície separada da camada de construções.
- [campaign.ts](../native-app/prototype/campaign.ts) compartilha a regra de liberação com a construção individual.
- [Imperio.tsx](../native-app/prototype/Imperio.tsx) mostra Grama, bloqueia materiais ainda indisponíveis e reduz a opacidade da vegetação na prévia.
- [pintura.ts](../native-app/comparacao-vila/pintura.ts) mantém o terreno visível sob a grama e distingue os pisos.
- [valeEconomy.ts](../native-app/prototype/valeEconomy.ts) valida a intenção e o pagamento.
- Os motores gerados de `vale-pilot` e `vale-cooperation` foram atualizados com os scripts de build.

## Verificação e limite da entrega

PASS `node simulations/verificar-pintura-chao.mjs`: custo da grama, saldo insuficiente sem remoção, árvore natural removida pela obra, planta manual preservada, custo por diferença, nível bloqueado e mesmo resultado nos motores local e compartilhado.

PASS `node simulations/verificar-pintura-chao-ui.mjs`: pintura real de dois lotes, prévia, custo, desfazer com reembolso, piso preservado após reload e seletor em 844×390, 568×320 e 390×844. Prints em `reports/kw-pintura-chao/`.

PASS `node simulations/test-vale-pilot.mjs`: fixture autenticada com banco isolado e fluxo da função, grama pública visível ao segundo jogador, bloqueio por nobreza e repetição do mesmo identificador sem cobrar novamente. Isto não é teste no servidor remoto.

PASS regressões de economia, ruas curvas e 16 geografias. O teste de geografia passou a conferir que pedra fica bloqueada em Rústico antes de testar pintura e desfazer em Próspero.

RESOLVIDO na entrega [1.1.16, código 34](REINADO_AAB_1_1_16.md). Depois de Afonso liberar o acesso, `vale-pilot` e `vale-cooperation` foram publicados no Supabase real. O teste com duas contas temporárias passou para pintura pela interface, fila sem rede, custo único, limpeza de árvores naturais, planta manual preservada, piso visível ao segundo jogador, bloqueio de edição alheia, custo por diferença, bloqueio por nobreza e persistência após recarga. O cenário forneceu três árvores naturais e nível Nobre num mundo privado de QA. Mundo e contas foram removidos. O catálogo também foi corrigido para oferecer Ruas e pavimento no modo compartilhado.
