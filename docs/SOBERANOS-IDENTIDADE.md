# Identidade do jogador e dos NPCs

O jogador mantém o nickname da conta. Selecionar uma aparência não altera seu nome, não impõe personalidade e não concede stats.

As vinte aparências têm ID estável e appearanceLabel descritivo de vestuário. Nomes, títulos e descrições de personalidade existem exclusivamente dentro de npcIdentity no catálogo. Não usar npcIdentity para preencher nickname, apresentação ou descrição do jogador.

Offline: ao criar os NPCs, escolher IDs sem reposição, excluindo a aparência escolhida pelo jogador, e copiar a identidade narrativa correspondente. Persistir IDs e nomes para não mudar ao reabrir o save. Não sobrescrever NPCs de saves existentes. Essa ligação com a criação de NPCs ainda precisa ser implementada.

Online: o jogador escolhe uma aparência que possui. Outros jogadores podem usar a mesma. A exibição sempre usa o nickname de cada conta. Os oito atuais são iniciais; as doze futuras permanecem planejadas e com condições de desbloqueio pendentes.

A galeria é uma apresentação de artes, não um seletor persistente. A separação de dados já foi aplicada no roster.json e manifest.json de sovereigns-v2.
