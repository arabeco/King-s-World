# Android e recuperação de conexão — MVP Cozy

01/11/2026. Continuação de `QA_PRIMEIRO_USO_MOBILE.md`. Teste no emulador `KingsWorld_Cozy_QA`, APK de debug e WebView nativa; backend Next/PostgreSQL descartável no computador. Não é aparelho físico, Supabase remoto, publicação ou AAB.

## Alterações no produto

- Falha de transporte mostra uma orientação em português, preservando o último reino carregado.
- Resposta inválida/incompleta do servidor oferece recuperação sem expor um erro de parsing ao jogador.
- Com dados já carregados, o aviso oferece **Tentar sincronizar**. Erros de uma ação ainda sem confirmação continuam usando **Confirmar resultado**, com o mesmo recibo; não se cria outra compra para tentar recuperar a primeira.
- Custos, recompensas, tempos, capacidade das filas e mapa permanecem iguais.

## Ambiente isolado

O APK foi inspecionado após `assembleDebug`: seu asset de configuração aponta para `http://127.0.0.1:3318`, com tráfego local permitido somente na configuração de debug. O asset principal e `capacitor.config.ts` continuam apontando ao endereço de produção. O teste usa `adb reverse` para chegar à fixture local e nunca instala o APK em um aparelho pessoal.

A fixture aplica as migrações locais até 63 e cria Expresso econômico de 30 dias. Acrescenta uma cidade em crise para testar cuidado e reparos. Essa cidade é dado de teste, não expansão conquistada pelo jogador nem prova de balanceamento; não confundir esta bateria com o percurso inicial de recursos normais do checkpoint anterior.

## Fluxo exercitado

1. Abrir a WebView do Capacitor e confirmar viewport Android, sem overflow da página.
2. Abrir o teclado Android, digitar nickname com entrada nativa e usar Voltar para fechá-lo mantendo o formulário.
3. Escolher perfil e confirmar sua persistência pela API local.
4. Abrir ajuda e defesa militar; Voltar fecha primeiro a ajuda e depois o painel.
5. Planejar duas pesquisas com pagamento real; conferir ativa/agendada e barra futura em zero.
6. Abrir a revisão de cancelamento e usar Voltar, preservando as duas pesquisas.
7. Resolver uma decisão de cidade em crise com toque nativo.
8. Interromper uma leitura pela camada de teste de rede; ver mensagem legível e recuperar pelo botão da interface.
9. Forçar encerramento e reabrir o processo Android; navegar novamente ao reino e conferir sessão, perfil, cidade e ordens persistidos.

Os toques e teclas são enviados pelo ADB ao Android. A leitura de DOM e os screenshots da WebView usam CDP para verificar os resultados. O teste não promete que a tela exata seja automaticamente restaurada: após reabrir ele navega ao reino para verificar sessão e estado.

## Limites observados

Com a configuração de 2 GB, houve encerramento por falta de memória durante o boot/abertura em desenvolvimento. Em uma repetição também apareceu ANR do **System UI** do Android, que o teste detectou como uma janela externa ao jogo. A repetição usa 4 GB temporários, sem alterar a configuração persistente do AVD. Não atribuir esses eventos automaticamente à lógica do jogo nem usá-los para declarar bom desempenho em aparelhos de entrada.

Continuam pendentes: teste físico, desempenho com menos memória e diagnóstico com a versão web otimizada em condições representativas. Esta fixture usa Next em desenvolvimento para autenticação descartável; seus tempos e uso de memória não são benchmark de produção.

## Reprodução e evidências

- Fixture: `node simulations/run-cozy-android-fixture.mjs`; aguardar `ANDROID_FIXTURE_READY`.
- Preparar exclusivamente o overlay de debug com URL local, compilar `android/gradlew.bat assembleDebug` e verificar o asset no APK antes de instalar no emulador.
- Conectar `adb reverse tcp:3318 tcp:3318` e encaminhar a porta CDP para o processo da WebView de debug.
- Teste: `node simulations/test-cozy-android-webview.cjs`.
- Regressões: `npm run test:cozy`, `npm run build`, `npm run test:cozy:integration`.

Evidências privadas em `reports/cozy`: `android-current-build.txt`, `android-current-unit-tests.txt`, `android-current-web-build.txt`, `android-current-integration-final.txt`, `android-current-ui-console.txt`, `android-network-hook.txt` e capturas `android-*.png`. A verificação de rede no navegador usa falhas controladas; não é uma medição de uma operadora real.

O resultado final e as pendências devem ser lidos no fechamento abaixo, não deduzidos de um JSON antigo de QA.

## Fechamento desta rodada

**PASS em emulador de 4 GB:** teclado de software Android, entrada nativa de texto, Voltar preservando o formulário, perfil salvo, ajuda/defesa, pesquisa ativa/agendada, revisão de cancelamento sem perda de planos, decisão local, falha controlada de leitura com recuperação pela interface, encerramento forçado e releitura do estado após reabrir. Viewport da WebView: **411 × 891 CSS px**, sem overflow da página. AVD Android 17 com WebView Chrome 145. Não chamar este resultado de teste físico.

**PASS local:** APK de debug compilado e inspecionado, suíte Cozy completa, 16 cenários do hook de sincronização, build web com checagem de tipos e **34 cenários integrados**. O caso novo da integração confirma aviso legível, botão de pelo menos 44 px e retorno à leitura normal sem perder a interface carregada. As correções de seletor dos testes distinguem o alerta do jogo do anunciador interno de rotas do Next.

Relatório atual: `reports/cozy/android-current-webview-result.json`; consolidado e hash do APK: `android-current-checkpoint.json`. O teste agora grava RUNNING/PASS/FAIL no arquivo atual para não reutilizar acidentalmente o PASS de uma rodada antiga. Capturas: `android-keyboard-full.png`, `android-defense.png`, `android-plan-cancel-review.png`, `android-planned-orders.png`, `android-connection-retry.png` e `android-reopened.png`.

Foi guardada uma amostra de memória do processo principal (`android-current-app-memory.txt`): PSS de aproximadamente 133 MiB depois de reabrir. Essa amostra não soma todos os renderizadores/GPU e não é benchmark ou aprovação de desempenho. Os encerramentos observados com 2 GB e o ANR do System UI continuam como limites da rodada de desenvolvimento, com diagnóstico em configuração representativa ainda pendente.

O overlay temporário de configuração de debug foi removido após a verificação e o emulador/servidor descartáveis foram encerrados. A configuração de produção permaneceu intacta. Não houve AAB, publicação ou escrita no Supabase remoto.

## Investigação posterior em 2 GB — 01/11/2026

O percurso otimizado agora passou no mesmo AVD com 2 GB, incluindo três force-stops/reaberturas e login sem sair da atividade nativa. Foi identificado um desvio de host no teste local que abria Chrome e levava o jogo ao segundo plano, onde o Android o encerrava sob pressão de memória. A fixture otimizada agora preserva a origem também no adaptador de resposta do Next e a expiração dos cookies do SDK. Isso explica as falhas reproduzidas nesta investigação, sem atribuir uma causa única a todos os eventos anteriores.

As entradas cozy Império/Comando deixaram de carregar clientes antigos desnecessários; a medição Comando reduziu os scripts em 19,1%. Não foi demonstrada redução equivalente de RAM total. Detalhes, limitações e reprodução em [QA_MEMORIA_ANDROID.md](QA_MEMORIA_ANDROID.md); resultado nativo atual em `reports/cozy/memory/final-android-memory.json`. Teste físico, sessão longa e reino avançado continuam pendentes. Mapa e balanceamento preservados; sem publicação ou Supabase remoto.
