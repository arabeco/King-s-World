# Premium e coleção da conta

Direção atualizada em 04/11/2026. Substitui a proposta cosmética anterior.

## Benefícios aprovados
- Cinco mundos ativos simultâneos em vez de um.
- Sem propaganda.
- Criar mundos com senha; convidados respeitam seu próprio limite de mundos.
- Escolher um visual exclusivo.
- Sem passe de temporada.

## Coleção
Avatar é a foto do rei. Brasões identificam impérios. Equipamentos são itens conquistados com efeitos reais, até três por reinado, separados de cosméticos. Stats e equipamentos são copiados ao iniciar um reinado. Trocas na conta ficam para reinados futuros.

A lista de produção e as especificações estão em ASSETS-PERFIL-PREMIUM.md. Os quinze equipamentos propostos estão em EQUIPAMENTOS-SOBERANO.md; seus números ainda exigem testes.

## Implementado localmente
- Migração 71 valida um/cinco mundos ativos e senha para Premium diretamente no banco, inclusive entrada tardia e concorrência. Expiração não expulsa jogadores nem apaga mundos; impede novas entradas acima do limite gratuito.
- Assinatura cancelada permanece válida até o vencimento verificado. Expiração ausente/inválida não concede acesso ilimitado. Produto diferente não concede Premium.
- Lobby e tela Premium mostram uso/limite e validade. Tokens de compra e payload privado não são enviados ao navegador.
- Brasões são escolhidos do inventário ao entrar no mundo e fixados para aquele império. O acabamento imperial é visual exclusivo para assinantes, validado no servidor; conserva o visual no reinado após expirar. Não acrescenta stats.
- Migração 72 endurece o registro de assinaturas: ID interno correto do usuário, token vinculado a uma única conta, serialização do primeiro registro e confirmação na loja somente após gravar o benefício.
- O verificador Play valida produto exato, vencimento, cancelamento pago, carência, suspensão e vínculo de conta. Usa hash do ID autenticado na compra; tokens antigos sem vínculo só restauram para o proprietário já conhecido. Não existe migração automática de recibos antigos sem dono.
- Referências de protocolo: [ciclo da assinatura](https://developer.android.com/google/play/billing/lifecycle/subscriptions) e [resposta SubscriptionPurchaseV2](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.subscriptionsv2). O teste local executa o handler real com Google/auth simulados e o registro SQL real em PGlite; não comprova transação na Play.
- Gemas/itens de temporada, carteira e inventário funcionam localmente; regras de raridade em EQUIPAMENTOS-SOBERANO.md. Não há XP de conta.

## Ainda pendente
- Aplicar 67–72 no Supabase, com dependência do schema 11 já existente; implantar o verificador corrigido e validar com Play em aparelho. Nenhum resultado local prova pagamento real ou restauração em produção.
- Pacotes de Gemas e preços reais, crédito/consumo verificado, estorno/reembolso e atualização de estado via eventos da Play. Não há compra real de Gemas implementada.
- Anúncios: nenhuma integração ativa. Direção para MVP: fora do mundo, sem interromper combate, cartas ou decisão; Premium suprime anúncio. A posição, consentimento, frequência e SDK ainda precisam de implementação e teste. Nenhuma recompensa de influência/recursos foi adicionada.
- Metaprogressão: Premium permite até cinco campanhas e portanto pode aumentar o acúmulo da coleção. Isso ainda exige teste econômico; não há multiplicador dentro de um mundo.

As vendas novas permanecem desativadas. Não gerar nem publicar novo AAB nesta etapa.
