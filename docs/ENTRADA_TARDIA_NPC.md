# Entrada em temporada iniciada

## Decisão

Jogador assume vaga NPC reservada até o dia limite configurado para a temporada. Recebe uma capital inicial na mesma posição e zero de influência. O dia limite ainda será definido por testes, sem ativar o fluxo com números provisórios. O convite e a disponibilidade da vaga continuam sendo verificados pelo servidor.

## Situação atual

O Cozy não cria reinos NPC jogáveis. O preenchimento NPC existente pertence ao sistema legado e `getCozyPayload` exclui `is_ai`. A RPC `kw_cozy_join` permite novas entradas apenas com mundo aberto. Portanto a opção de assumir NPC ainda não pode ser oferecida como funcional.

## Trabalho necessário

1. Modelar vagas reservadas com posição e estado inicial elegível, visíveis no mundo sem tratá-las como contas humanas nem pontuar um estado desenvolvido como zero.
2. Persistir no mundo o limite por modalidade, com valor explícito e sem retroagir sobre temporadas existentes. Definir a fronteira usando tempo real do mundo.
3. Criar RPC restrita ao servidor que trave o mundo e a vaga, valide convite, prazo, conta, capacidade, elegibilidade e participação existente, e faça a transferência uma única vez. Repetições devem devolver a mesma participação e a concorrência não pode dar a vaga a duas contas.
4. Preservar identidade territorial e referências compartilhadas, garantindo que capital, área, cidade, jogador e brasão tenham uma identidade consistente. A criação atual calcula a posição pela identidade do participante, portanto criar um ID novo sem fixar a posição muda a capital.
5. Inicializar estado do jogador e relógio no momento da entrada, com zero nas cinco áreas e sem cobrar ondas anteriores. Rejeitar vagas com construções, influência ou obrigações já desenvolvidas até existir uma regra explícita para herdá-las.
6. Apresentar entrada após o início apenas se a opção estiver habilitada e houver vaga elegível. Pedir perfil/nickname e explicar dia atual e condição de entrada.
7. Testar atomicidade, reenvio, concorrência, limite exato, 0 de influência após recarga, mapa, permissão de convite, ausência de vaga e compatibilidade dos mundos antigos. Testar as curvas com bots antes de escolher os dias.

Nenhuma migração remota ou alteração de balanceamento faz parte desta decisão.

## Implementação local iniciada

A migração 64 cria configuração e vagas reservadas desativadas por padrão. A entrada por código usa a RPC existente, que adquire o bloqueio do mundo e transfere a vaga sem trocar o ID do participante. Rejeita vagas com estado, comandos ou referências no mundo compartilhado. Novas entradas respeitam prazo e convite. A tentativa repetida pelo mesmo jogador devolve sua participação. Erro de vaga indisponível tem mensagem própria.

O teste local cobre entrada original, prazo fechado, convite, duas solicitações concorrentes na fixture, repetição, vaga com progresso, posição calculada pelo ID e influência inicial zero. Faltam criar e representar as vagas NPC no mundo, testar o fluxo completo de ingresso pela interface e implementar/configurar o prazo por modo após balanceamento. A migração ainda não foi aplicada remotamente.
