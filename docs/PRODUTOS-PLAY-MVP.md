# Produtos para o teste Android

## Identificadores

Pacote Android: `com.kingsworld.app`. Não mudar esses IDs depois que compras reais existirem.

| Produto | ID | Tipo pretendido | Situação no código |
|---|---|---|---|
| Premium mensal | `premium_monthly` | Assinatura; plano `monthly` | Cliente, verificador e SQL implementados; venda desativada |
| 50 Gemas | `gems_50` | Compra consumível | Loja ligada ao fluxo Android e ao verificador. Venda desativada |
| 100 Gemas | `gems_100` | Compra consumível | Loja ligada ao fluxo Android e ao verificador. Venda desativada |
| 250 Gemas | `gems_250` | Compra consumível | Loja ligada ao fluxo Android e ao verificador. Venda desativada |
| 500 Gemas | `gems_500` | Compra consumível | Loja ligada ao fluxo Android e ao verificador. Venda desativada |

Os valores em dinheiro serão definidos no cadastro. O app deve mostrar o preço localizado retornado pela Play, sem preço fictício. Os pacotes atuais na interface continuam desativados. Não confundir a carteira/loja interna com Gemas já funcionais com a compra de Gemas por dinheiro real.

O Premium apresenta até cinco mundos ativos, criação com senha e acabamento imperial para o brasão. Na expiração, o jogador conserva os mundos que já tem e novas entradas voltam a respeitar o limite gratuito.

Na loja Android, os pacotes disponíveis mostram o preço localizado da Google Play quando o checkout estiver habilitado. **Verificar compras** reenvia compras pendentes ao verificador e atualiza a carteira. O servidor registra o crédito uma vez e só então pede o consumo à Play.

## Ordem de liberação

1. Publicar o código web validado na URL usada pelo Android. `/api/release` precisa responder com o mesmo `codeRevision` calculado por `scripts/release-fingerprint.mjs`.
2. Conferir o próximo versionCode/versionName e gerar o AAB de teste. `npm run android:bundle` sincroniza o shell e recusa continuar se a identidade online não corresponder.
3. Cadastrar os produtos e configurar a conta/credencial de teste da Play; sem cobrança real antes da validação.
4. Configurar e publicar o verificador Play com credencial de servidor. Validar compra, restauração, cancelamento, expiração e resposta perdida.
5. Configurar a conciliação automática de estornos e validar crédito, recuperação após falha de conexão e consumo com contas de teste da Play antes de ativar as vendas. Essa validação pode fazer parte da preparação do primeiro teste interno.

A migração 75 foi aplicada no King’s World Game10. O ensaio com rollback e o teste após a aplicação confirmaram crédito único, estorno e permissões. Os saldos anteriores e a contagem do inventário foram preservados. O cadastro dos produtos, a publicação do verificador e o teste de compra na Play estão pendentes.
