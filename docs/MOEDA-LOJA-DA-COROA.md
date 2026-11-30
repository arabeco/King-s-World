# Moeda da conta e Loja da Coroa

Direção atualizada em 04/11/2026. Substitui a proposta anterior de vender cada rei/brasão diretamente e de desbloquear a coleção pelo nível da conta.

## Proposta de moeda
Nome de trabalho: Gemas. Saldo global da conta, separado do ouro, materiais e suprimentos de cada mundo. Saldo inicial proposto: zero. Não é recurso de produção, não se transfere entre jogadores e não é gasto em tropas, influência ou aceleração.

## Produtos de compra
Quatro pacotes consumíveis: 50, 100, 250 e 500 Gemas. Os preços em dinheiro real ainda não estão definidos. Cada pacote deve ter seu produto de cobrança; preço localizado vem da loja. Premium continua sendo uma assinatura separada, com cinco mundos ativos, sem propaganda, criar mundo com senha e acesso ao visual exclusivo definido para a assinatura.

A loja gasta Gemas para conceder propriedade permanente de reis ou brasões, com preços diferentes por produto e confirmação mostrando custo e saldo restante. Produtos possuídos aparecem como Adquirido e não podem ser comprados novamente. Não oferecer sorteio ou duplicata.

## Obtenção jogando
Pequena recompensa ao concluir temporada, calculada e concedida pelo servidor uma única vez. Quantidade ainda pendente. Não pagar por simplesmente abrir/abandonar mundos; definir participação mínima antes de ativar. Considerar esforço equivalente entre normal e Expresso e o efeito de jogar até cinco mundos no Premium antes de fechar valores.

## Níveis
O nível da conta deixa de conceder reis, itens, Gemas ou pontos automaticamente neste modelo. O nível individual de cada rei continua sendo a progressão do personagem via XP e pontos de stats adicionados permanentemente; não é fonte de moeda. Se a conta ainda mostrar um nível, ele será apenas histórico/prestígio, sem outra camada de bônus.

Os quatro reis iniciais são gratuitos. Os dezoito restantes têm preços em Gemas a definir; o jogador pode juntar o que ganha ao concluir temporadas ou comprar pacotes. Raridade visual não concede mais orçamento de stats ou curva melhor. Rei adquirido começa no nível inicial.

Equipamentos com efeito continuam sendo recompensas de jogo, conforme regras a revisar; este pedido não autoriza vender equipamentos, XP, pontos ou influência.

## Fluxo
Lobby/perfil mostram saldo de Gemas e acesso à Loja da Coroa. Loja tem abas Reis, Brasões e Gemas/Premium. Inventário guarda a posse; perfil mostra reis e três equipamentos. Saldo e preço em Gemas devem aparecer juntos antes de confirmar gasto. Nenhuma dessas telas deve confundir Gemas com ouro do mundo.

## Implementação necessária
Carteira e livro de transações no servidor; validação de recibos; crédito de pacotes idempotente; compra interna atômica com débito e concessão de posse; proteção contra duas abas; histórico de movimentações; política de reembolso/estorno sem duplicação; testes de compra pendente, cancelada, repetida, restauração quando aplicável e recompensa de temporada repetida. O cliente nunca manda o preço, a quantidade de moeda creditada ou o saldo final.

Nenhuma moeda, produto ou cobrança deste documento foi implementado/ativado. Antes de conectar compras, verificar as regras e APIs atuais da plataforma.
