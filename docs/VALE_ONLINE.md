# Vale online

## O que esta etapa conecta

A Diplomacia usa a conta Supabase do King's World. Cada conta possui uma cópia privada do reinado, com número de revisão e data de gravação. Para levar uma partida já iniciada para a nuvem, abra Diplomacia e escolha **Salvar na nuvem**. Em outro navegador, entre com a mesma conta e escolha **Restaurar cópia**. A substituição pede confirmação e a gravação usa a revisão que foi consultada. Duas sessões com a mesma revisão não conseguem substituir a cópia sucessivamente sem nova consulta.

O mapa, a construção, os governadores e a simulação continuam no navegador. Abrir a Diplomacia consulta a nuvem. O primeiro salvamento ou a restauração vincula o navegador. As próximas mudanças são enviadas automaticamente e publicar o mapa continua sendo uma ação do soberano. A cópia do modo solo e a publicação são independentes. O laboratório não oferece essas ações.

## Permissões de visita

- O mundo começa privado. **Publicar no diretório** inclui o perfil na busca de jogadores autenticados. **Publicar só por código** permite distribuir o código aos convidados sem listar o perfil.
- O mapa publicado inclui a identidade do soberano, feitos destacados, cidades, construções e estradas. O tesouro, os mandatos e os registros internos ficam na cópia privada.
- A visita abre no renderizador do Vale em modo de leitura. O mapa publicado representa a última publicação e o anfitrião escolhe quando atualizar.
- Encerrar visitas remove a publicação e bloqueia novas aberturas. Alterar a visibilidade troca o código. Um mapa já carregado pode continuar visível até o visitante sair.

## Migração e verificação

Aplique **87_SQL_VALE_ONLINE.sql** no Supabase que atende ao aplicativo, primeiro em um ambiente de teste. As duas tabelas são isoladas e sem acesso direto dos papéis de navegação. As funções usam a identidade da sessão. A migração não depende da base de mundos, de cidades ou de alianças anterior.

Execute `node simulations/test-vale-online.mjs` para verificar localmente as funções SQL com duas identidades, revisão concorrente, visibilidade e revogação. Depois de aplicar a migração, valide no navegador com duas contas reais e teste a restauração em outro perfil do navegador. A checagem local não substitui a aplicação da migração, o teste da autenticação real ou o Android físico.

## Próximos sistemas conectados

O saldo no save local é uma cópia de jogo e não pode financiar trocas entre contas. O comércio precisa de um saldo cuja produção e cujos gastos sejam validados pelo servidor. A proposta é usar ofertas explícitas, expiração, aceite pela outra parte e uma transação atômica que confira os dois saldos e grave um recibo para cada soberano. A câmera e o posicionamento continuam locais.

O código anterior em `lib/cozy/alliances.ts` oferece o padrão de convites, limite de cinco jogadores e contribuições a projetos. `lib/cozy/alliance-trades.ts` oferece as regras de visibilidade e expiração de ofertas. As regras de participação e projetos são reaproveitáveis. O estado compartilhado antigo precisa ser adaptado à propriedade individual dos impérios antes de servir ao Vale.


## Sincronização em segundo plano

O primeiro salvamento ou restauração vincula a partida deste navegador à conta. Mudanças feitas pelo jogador continuam gravadas localmente e são enviadas em lote após uma breve pausa, ou na próxima reconexão. O jogo consulta a cópia ao voltar para a aba e quando a janela permanece ativa. A simulação periódica sozinha não marca a partida como editada. Isso evita que duas janelas ociosas criem revisões concorrentes.

Se a revisão na nuvem mudou, o envio automático pausa. O soberano pode restaurar a cópia remota ou confirmar que deseja preservar a versão local. Nenhuma das versões é mesclada automaticamente. O navegador precisa carregar o jogo antes de perder a conexão. A validação de abertura offline do aplicativo Android permanece pendente.

## Alianças cooperativas

A migração **88_SQL_VALE_ALIANCAS.sql** cria uma área isolada da versão antiga. A regra de até cinco jogadores, os convites e a cooperação vêm da versão original. Um império funda uma aliança com nome e brasão. A liderança convida a partir do diretório ou de um código de visita. Cada soberano aceita, recusa ou sai por escolha própria.

O Supabase valida a autorização e a capacidade no aceite. Na saída da liderança, o membro mais antigo assume. Sem membros, a aliança encerra. Uma conta só integra uma aliança por vez.

## Economia cooperativa

A cópia sincronizada serve para continuar a partida em outro dispositivo. O valor salvo em `campaign.stock` fica fora do circuito de comércio. O protótipo em `native-app/prototype/valeEconomy.ts` calcula abertura, tempo, produção, consumo, construção, fundação e ascensão com o mesmo simulador do jogo. Ele recebe a intenção do jogador e recalcula custo, ocupação e desbloqueio sobre um estado aceito. O teste injeta preço, saldo, luxo e patamar adulterados para verificar que esses campos não compram nada nem adiantam a progressão.

Em **Diplomacia → Comércio e projetos**, o jogador pode abrir seu reinado cooperativo. O servidor cria a abertura canônica. A partida solo e a cópia privada permanecem disponíveis e seus recursos ficam no circuito solo. É possível alternar entre os modos.

O cliente projeta as mesmas regras localmente e guarda a fila de intenções por conta. Enquanto o mapa permanece interativo, lotes de intenções seguem em segundo plano. Na reconexão recebem o relógio do servidor. O servidor aplica regras de recursos, geometria, patamar, estradas, obras cívicas, governança e expedições à revisão aceita. O recibo identifica lotes repetidos. Um lote rejeitado é corrigido com o estado do servidor. Prévia, seleção e câmera não geram intenções econômicas.

Para comércio e projetos, o jogador aguarda o envio das intenções pendentes. Propostas têm alimentos, materiais ou ouro e expiram em 24 horas. O destinatário aceita ou recusa. O remetente pode cancelar. O aceite projeta os dois impérios no mesmo instante, bloqueia as duas revisões em ordem estável e valida saldo e armazenamento. Ambos consultam o recibo da transação no jogo.

A liderança pode iniciar a **Ponte da Aliança**. Cada contribuinte escolhe a quantidade e o recurso. A conclusão gera um registro permanente no Livro para quem contribuiu. A saída da aliança preserva esses registros.

A instalação usa os arquivos SQL 89, 90 e 91, nesta ordem. `node scripts/build-vale-cooperation.mjs` gera o bundle de regras usado pela função Edge `vale-cooperation`. A função verifica o token em Auth e só usa o identificador da conta retornado por Auth. O banco reserva as funções de liquidação e de escrita do tesouro à credencial de serviço.

Para publicar a função, execute `npx supabase functions deploy vale-cooperation --use-api --no-verify-jwt --yes` após gerar o bundle e aplicar as migrações. A validação JWT ocorre dentro da função pelo endpoint Auth do próprio projeto.

**Verificação local.** Execute `node simulations/test-vale-online.mjs`, `node simulations/test-vale-economy.mjs` e, com o Vale servido em `127.0.0.1:5187`, `node simulations/test-vale-cooperation-ui.mjs`. O fluxo no navegador usa duas sessões e o código real da função ligado a PostgreSQL local. Após a publicação, acrescente `--live` ao teste de navegador para validar com contas temporárias no Supabase. O teste online verifica que as contas não criaram cadastros no jogo anterior e remove as contas temporárias ao terminar.


## Publicação e validação no Supabase

Apliquei os SQLs 89 a 92 no projeto de produção King's World Game10 e publiquei a função Edge `vale-cooperation`. A primeira execução expôs uma incompatibilidade de inicialização do bundle no Edge. O build passou a fixar os globais de navegador para o destino servidor, e a função republicada respondeu com a autorização esperada.

O teste `node simulations/test-vale-cooperation-ui.mjs --live` passou usando duas contas temporárias reais e o cliente do Vale no navegador local. Verificou publicação do mapa, reconexão e sincronização de obras, aceite, recusa e cancelamento de trocas, recibos, aliança, contribuições e legado no Livro. Conferiu que as contas de teste não criaram cadastros no jogo antigo e as removeu ao encerrar. O resultado cobre o backend de produção com o cliente de desenvolvimento. Android físico permanece pendente.

## Editor cooperativo e geografia v2

Novas partidas podem usar geografia v2. Partidas antigas preservam a versão ou a ausência de semente da abertura original. Carregamento local, simulação, deslocamento, fundação, pontes e visitas usam a mesma descrição persistente. A função Edge atualizada anuncia o editor v2 e usa a semente do estado autoritativo. O banco precisa da migração 93 para preservar a semente v2 em visitas. Essa atualização ainda aguarda publicação em produção.
