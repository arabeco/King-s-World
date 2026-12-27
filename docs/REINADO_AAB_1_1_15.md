# Reinado 1.1.15 — relógio e turnos

Pacote com.kingsworld.app, versão 1.1.15, código 33. Os artefatos 1.1.14 continuam preservados.

[AAB](../releases/KingsWorld-1.1.15-code33.aab) · [APK de teste](../releases/KingsWorld-1.1.15-code33-universal.apk) · [Regras do relógio](REINADO_TEMPO_E_TURNOS.md)

## Entrega

Jogar sem conta usa turnos de oito horas. O relógio inicia no Dia 1 às 00:00 e passa por 08:00 e 16:00 até o Dia 2. O jogo processa as mesmas regras de produção, consumo, crescimento, pessoas e expedições. Esperar ou reabrir o app não avança a campanha local.

O online mostra o horário local real e a data do reino como Dia 1, Dia 2 e assim por diante. Não oferece o botão +8 h. O início do calendário é preservado no save para evitar mudanças na contagem depois de ausências longas.

O Premium não foi alterado nesta entrega. A assinatura existe no projeto, mas os limites pagos ainda não foram vinculados ao fluxo atual de criação e participação em mundos. A campanha local mantém um save por aparelho/navegador. O Vale privado aceita dez jogadores. O reino comporta cinco cidades. Não há limite de mundos por conta aplicado no fluxo vale-pilot atual.

## Evidências

PASS para turnos, três avanços até o Dia 2, produção equivalente à simulação contínua, save persistente e ausência de avanço após três dias fora.

PASS para mundo compartilhado com hora real e sem avanço manual, além do fluxo de expedições, pedidos pessoais, reconexão e persistência em ambiente isolado.

A candidata contém 1029 arquivos web conferidos contra a compilação e os 92 retratos novos. Bundletool validou estrutura e manifesto. JarFile verificou as 1.567 entradas assinadas e o mesmo certificado da versão anterior. O APK usa assinaturas v2 e v3 válidas.

AAB com 77045187 bytes. SHA-256 completo.

~~~
B7D524C7CEFD6F26B4EEDB2722128807434CEB2D3F6FB9A1545034DA6AAD3371
~~~

## Publicação

A publicação anterior da função vale-pilot, realizada na entrega 1.1.14, continua sendo a última confirmada. A tentativa de publicar a origem persistente do calendário e a normalização explícita do modo de tempo desta atualização retornou 403 por falta de permissão.

O relógio e o avanço local fazem parte desta candidata. A atualização complementar do motor no Game10 permanece pendente. O registro está em reports/kw-turnos/vale-pilot-deploy.log. É preciso uma sessão com permissão edge_functions_write no projeto wdmrdovkkrgzalnpqdxe para concluir essa publicação. A autorização do usuário para o trabalho online já foi dada. Não é necessário solicitar novamente a autorização de produto.

Não houve envio à Play nem publicação do site. A operação em aparelho físico, o teclado real e o login Google nativo continuam sem validação nesta rodada.

## Continuidade

O roteiro de build é scripts/build-imperio-android.mjs --release --candidate-25d. scripts/verify-reinado-aab.py confere a candidata 33. scripts/build-reinado-apk.ps1 deriva o APK e remove os arquivos temporários de senha.

Os testes específicos são simulations/verificar-turnos.mjs e simulations/verificar-turnos-ui.mjs. O segundo aceita a URL do servidor local como argumento, inclusive uma pasta servida com os arquivos extraídos do AAB.

Os detalhes de implementação e regras estão em REINADO_TEMPO_E_TURNOS.md. A verificação completa da versão anterior, incluindo servidor real e limpeza das contas temporárias, está em REINADO_AAB_1_1_14.md.


## Continuidade

A publicação que estava bloqueada nesta entrega foi concluída com a liberação de acesso e validada no online real na [versão 1.1.16](REINADO_AAB_1_1_16.md). O AAB 1.1.15 permanece preservado como artefato anterior.
