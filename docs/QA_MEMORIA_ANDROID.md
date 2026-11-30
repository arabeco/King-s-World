# Memória Android — 01/11/2026

Investigação local do encerramento observado anteriormente no AVD de 2 GB. Sem mudança do mapa, regras, economia, Supabase remoto, configuração de produção ou publicação.

## O que foi corrigido

A entrada cozy carregava também código da interface antiga. Além do layout, as rotas Império e Comando montavam referências a clientes antigos, mesmo quando o layout cozy não mostrava seus filhos. Comando também serializava dados de análise que não eram usados.

- As duas entradas agora identificam o conjunto de regras no servidor e não montam a interface antiga para mundos cozy.
- O layout mantém caminhos separados. A interface antiga usa uma fronteira cliente com `next/dynamic`, preservando renderização no servidor, payload e filhos.
- Apenas `import()` no servidor não separava esse cliente do pacote do navegador nesta versão do Next. A primeira tentativa foi medida antes de corrigir essa segunda dependência.
- O cliente antigo do Império foi movido sem mudanças para `empire-client.tsx`.
- O middleware preserva o host de loopback tanto no build otimizado quanto em desenvolvimento. A exceção continua restrita a `localhost` e `127.0.0.1`; não habilita autenticação de desenvolvimento e não muda os domínios públicos.

Não foram removidos recursos ou painéis cozy para diminuir o resultado.

## Medição web otimizada

Mesmo estado inicial, sessão local descartável, viewport móvel de 360 × 740 e navegador novo por execução. Os valores de JavaScript são bytes descomprimidos dos scripts carregados, não download comprimido, tamanho do APK ou RAM total.

| Entrada Comando (execuções baseline/isolated) | Antes | Depois |
| --- | ---: | ---: |
| Scripts carregados | 1.045.240 B | 845.634 B |
| Heap JS retido ao entrar | 3.884.884 B | 3.783.736 B |
| Heap JS retido após 10 voltas nas cinco áreas | 5.101.264 B | 4.989.804 B |
| Documentos após as voltas | 1 | 1 |
| Elementos DOM após as voltas | 790 | 790 |
| Listeners após as voltas | 460 | 460 |

A redução dos scripts foi de **199.606 B (19,1%)**. O HTML final não contém o payload `profileHealth` da tela antiga. Império também passou por dez voltas nos painéis, carregando os mesmos 845.634 B de scripts.

O heap foi coletado depois de GC forçado: isso ajuda a investigar retenção, mas não mede picos, texturas ou memória nativa. Pequenas diferenças de heap entre execuções não comprovam melhora percentual de RAM. O percurso não mostrou crescimento descontrolado; não é um teste de longa duração ou de um reino com todo o conteúdo desbloqueado.

## Android de 2 GB

O AVD usa Android 17, WebView 145, tela de 411 × 891 CSS px e o mesmo APK debug conectado exclusivamente ao servidor local. A configuração persistente do AVD não foi alterada.

A versão anterior, já compilada em modo produção, passou pela abertura e navegação nos painéis com 2 GB. O processo principal oscilou aproximadamente entre 132 e 145 MiB de PSS no percurso; ainda havia memória disponível no sistema. Isso não soma renderizador/GPU. Portanto, o encerramento anterior em desenvolvimento não foi reproduzido nesse percurso otimizado **mesmo antes desta alteração**; não atribuir sua resolução à redução de JavaScript.

O teste de reabertura deve aguardar a navegação inicial do Capacitor e o redirecionamento do servidor. Uma tentativa intermediária competiu com essa navegação e retornou `ERR_ABORTED`; o histórico Android mostrava o encerramento solicitado pelo próprio teste, sem evidência de OOM naquela tentativa. O harness foi corrigido para aguardar a entrada antes de navegar ao reino.

A repetição expôs uma segunda falha, que não era só sincronização do teste. O middleware otimizado convertia o host para `localhost` ao pedir novo login. O logcat mostrou a sequência: falha de CORS no RSC → navegação para `localhost` → intent externo para Chrome e sua primeira abertura → jogo em segundo plano → `lowmemorykiller` encerrando renderizador e app com `oom_score_adj` 701/700. Havia cerca de 900 MiB disponíveis durante os painéis, antes dessa sequência. Isso explica o encerramento observado **nesta repetição**, não prova uma causa única para todas as falhas anteriores.

A fixture também injetava os cookies como cookies de sessão, descartando o `maxAge` emitido pelo SDK. Agora preserva a expiração para que force-stop/reabertura represente corretamente a sessão persistente real. A origem do redirecionamento foi corrigida no produto; os testes verificam também retorno ao login sem sair do app quando não há sessão. Não foi adicionada permissão genérica de navegação externa à WebView.

O ensaio seguinte mostrou que somente corrigir o middleware era insuficiente: o adaptador de resposta do Next 14 normalizava novamente `127.0.0.1` para `localhost`. O flag **exclusivo da fixture** `KW_LOCAL_WEBVIEW_QA=1` habilita `skipMiddlewareUrlNormalize` também no build otimizado local. Sem esse flag, builds de produção preservam o comportamento anterior do Next. A fixture agora exige redirecionamentos HTTP/RSC corretos no servidor real antes de anunciar que está pronta; os testes unitários do middleware isoladamente não capturavam essa segunda camada.

**PASS final em 2 GB:** abertura normal, Militar/Governo/Conselho/Conquistas, três force-stops/reaberturas com sessão persistida sem reinjetar cookies e retorno ao login sem sessão mantendo a atividade nativa em primeiro plano. Zero erros JavaScript no percurso. MemTotal verificado no próprio Android: 2.014.372 KiB; o teste recusa usar um AVD de 4 GB no lugar.

O processo principal ficou em aproximadamente **143–154 MiB de PSS** nos checkpoints de jogo/reabertura. Esse resultado não demonstra redução de RAM frente à primeira amostra: a sequência nativa final também exercita a entrada normal e a recuperação de sessão. A redução comprovada é de código carregado; PSS do app não inclui todos os processos de renderização/GPU. O percurso durou cerca de 140 segundos, sem pressão concorrente deliberada.

Os resultados intermediários com falha foram mantidos como evidências da investigação. O resultado final é `final-android-memory.json`; o histórico Android completo inclui encerramentos anteriores e os force-stops solicitados pelo teste, portanto não deve ser interpretado como um conjunto de falhas da execução final. O emulador de QA foi encerrado depois da coleta.

## Reproduzir sem acessar produção

1. `node simulations/run-cozy-memory-fixture.mjs`: compila a aplicação otimizada em diretório isolado e inicia Auth/PostgreSQL descartáveis nas portas 3318/3320. Aguarde `MEMORY_FIXTURE_READY`. `COZY_MEMORY_LABEL` identifica os relatórios.
2. `node simulations/measure-cozy-web-memory.mjs`: dez voltas pelas cinco áreas, métricas após GC e erros JavaScript. `COZY_MEMORY_ENTRY=empire` seleciona a outra entrada.
3. No AVD de QA com 2 GB e APK debug local já verificado, executar `node simulations/measure-cozy-android-memory.cjs`. `COZY_MEMORY_RESTARTS=3` acrescenta três force-stops/reaberturas sem reinjetar os cookies. São encerramentos controlados, não OOM simulada.
4. `stop` no stdin da fixture encerra servidor e banco. Encerrar somente o emulador de QA usado pelo teste.

O modo `COZY_MEMORY_MODE=development` permite comparar desenvolvimento sem adicionar bypass de autenticação ao produto. As sessões são emitidas pelo SDK contra o Auth da fixture. Arquivos de sessão em `reports/cozy/memory/` são privados e não devem ser publicados.

## Validação e limites

PASS: build otimizado com tipos, suíte Cozy, isolamento das rotas cozy/antigas e 34 cenários integrados. O teste de isolamento também verifica que a fronteira antiga só importa `WorldShell` quando seu loader é chamado e preserva as props.

Fechamento: a última repetição dos **34 cenários integrados passou depois das correções** de middleware/configuração; typecheck independente também passou. As entradas Comando e Império repetiram dez voltas nas cinco áreas. Consolidado em `reports/cozy/memory/checkpoint.json`. Fixture e emulador encerrados; diretórios de build de memória ignorados pelo Git e excluídos da checagem de tipos normal.

Relatórios locais: `reports/cozy/memory/baseline-web-memory.json`, `isolated-web-memory.json`, `isolated-empire-web-memory.json`, `baseline-android-memory.json` e `unit-tests.txt`. Fechamento atual: `final-web-memory.json`, `final-empire-web-memory.json`, `final-android-memory.json`, `final-redirects.json`, `final-success-exit-info.txt`, `typecheck.txt` e `integration-final.txt`. Cada medição registra seu escopo; ler o status do resultado atual.

Continuam pendentes: aparelho físico de entrada, reino avançado, sessão longa, pressão de memória concorrente e diagnóstico definitivo do encerramento anterior em desenvolvimento. Um PASS neste emulador não garante compatibilidade com todo celular de 2 GB. Não houve publicação ou teste em produção.
