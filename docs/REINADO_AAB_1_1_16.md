# Reinado 1.1.16 · código 34

## Entrega

Afonso pediu publicação no Supabase, teste real da pintura e limpeza de árvores no online, AAB e push.

- Cinco espaços de cidade na Infraestrutura, com ocupação `1/5` a `5/5`. Uma fileira em paisagem; Capital destacada em retrato.
- Melhoria manual da aparência das construções existentes, com prévia, custo e confirmação.
- Grama por área, ruas e pavimentos pintados por cima. Desbloqueio por nobreza e cobrança da diferença de materiais.
- Vegetação natural removida pela obra ou pintura. Plantas manuais preservadas.
- Catálogo de Terreno oferece **Ruas e pavimento** também no mundo compartilhado. O botão estava escondido por uma condição `!shared`.
- Grama decorativa não bloqueia cálculo de ligações territoriais.
- Cabeçalho de expedições ajustado para manter relógio e botão de fechar dentro de telas pequenas.
- Relógio online com hora real. Offline mantém os turnos explícitos de oito horas. O teste de expedição local foi ajustado para avançar pelos turnos, em vez de presumir passagem de tempo com o aplicativo parado.

## Backend publicado

Projeto **King's World Game10 · `wdmrdovkkrgzalnpqdxe`**.

| Função | Versão publicada | Estado |
| --- | --- | --- |
| `vale-pilot` | 7 | ACTIVE |
| `vale-cooperation` | 5 | ACTIVE |

As duas preservam `verify_jwt=false` da configuração anterior; os handlers continuam validando o usuário com `auth.getUser`. O código remoto de entrada e os motores gerados foram baixados depois da publicação e conferidos por SHA-256 contra os arquivos locais. O 403 anterior foi resolvido após Afonso liberar o acesso.

O fluxo de pintura foi testado **contra o Supabase real**, com duas contas temporárias e um mundo privado exclusivo. Foram fornecidos nível Nobre e três árvores naturais para um cenário repetível de QA. A árvore manual foi construída pela API autenticada. Isso não representa uma partida completa que conquistou Nobre.

PASS pintura de dois lotes pela interface, fila enquanto o navegador estava sem rede, sincronização após reconectar, cobrança única de dois ouros, remoção das duas árvores naturais e preservação da planta manual. PASS segundo jogador recebeu grama e remoção no estado público; tentativa de editar a cidade alheia foi recusada sem mudar suas peças. PASS pedra para mármore cobrou a diferença, Embutidos ficou bloqueado em Nobre, construção limpou a terceira árvore natural e o resultado persistiu após recarga. Mundo e contas de QA foram removidos.

O teste real específico foi do Vale compartilhado, servido pelo frontend local. A função de cooperação foi publicada e teve fonte conferida; não se está afirmando um novo teste remoto completo de todas as funcionalidades de cooperação.

## Android

| Campo | Valor |
| --- | --- |
| Pacote | `com.kingsworld.app` |
| Versão | `1.1.16` |
| Código | `34` |
| AAB | `releases/KingsWorld-1.1.16-code34.aab` |
| APK para instalação | `releases/KingsWorld-1.1.16-code34-universal.apk` |
| Arquivos web conferidos | 1.029 |
| Retratos novos conferidos | 92 |
| Certificado SHA-256 | `F3B68DBF5A69C05A78095C5C72A05FF8D27953620353B99AFF8825AD06C7CC09` |
| Runtime | Assets locais, sem `server.url` remoto |

SHA-256 do AAB final:

`883B578D9159CD2A663E68CF077738AC0303F08D36BFA3E950DAA20442600DAC`

SHA-256 do APK final:

`EF625E6B97544738FDF3C3BC2046693C816552BB8A7BDC25588D9338AFDA0E22`

PASS build Gradle, validação do bundletool, manifesto, configuração Capacitor, correspondência byte a byte dos arquivos web, arte dos moradores, 1.567 entradas de conteúdo assinadas e mesmo certificado da versão anterior. PASS APK derivado do AAB final, manifesto 34/1.1.16 e assinatura APK v2/v3.

A ordem ZIP foi normalizada para colocar o manifesto JAR antes das entradas assinadas na leitura em fluxo. Os bytes de todas as 1.570 entradas foram preservados e a assinatura foi verificada novamente. O `jarsigner` confirma `jar verified`; permanecem avisos de certificado próprio, cadeia não ancorada numa CA pública e ausência de timestamp.

PASS nos arquivos web extraídos **do AAB final**: navegação de camadas, expedição com decisão e retorno por turnos, salvamento e relógio offline nas larguras 844, 568 e 390. A candidata empacotada também passou pelo fixture autenticado do Vale com fila offline, reenvio idempotente, pedido pessoal, moral, decisão de campo e recarga. Esse fixture é validação separada do teste remoto descrito acima.

Nenhum dispositivo Android estava conectado ao ADB. **PENDENTE teste em aparelho físico e envio ao Google Play.** Não houve publicação web nesta entrega.

## Continuidade técnica

Documentos de regras: [pilares](REINADO_PILARES.md), [cidades e aparência](REINADO_CIDADES_E_APARENCIA.md), [chão e vegetação](REINADO_CHAO_E_VEGETACAO.md) e [plano](REINADO_PLANO.md).

Validação:

```powershell
npm.cmd run typecheck
node simulations/verificar-cidades-aparencia.mjs
node simulations/verificar-pintura-chao.mjs
node simulations/test-vale-pilot.mjs
node simulations/verificar-vale-live-pintura.mjs http://127.0.0.1:6262
```

O teste real cria e limpa apenas seus próprios dados de QA. Requer acesso administrativo de autenticação e SQL para preparar e remover o cenário, sem expor credenciais no terminal.

Publicação das funções exige regenerar os motores primeiro:

```powershell
node scripts/build-vale-pilot.mjs
node scripts/build-vale-cooperation.mjs
npx.cmd --yes supabase functions deploy vale-pilot --remote=wdmrdovkkrgzalnpqdxe --use-api --no-verify-jwt --yes
npx.cmd --yes supabase functions deploy vale-cooperation --remote=wdmrdovkkrgzalnpqdxe --use-api --no-verify-jwt --yes
```

Empacotamento:

```powershell
node scripts/build-imperio-android.mjs --release --candidate-25d
python scripts/normalize-reinado-aab.py .android-qa/KingsWorld-1.1.16-code34.aab
python scripts/verify-reinado-aab.py
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build-reinado-apk.ps1
```

Conferir os manifestos e assinaturas novamente, copiar para `releases/` e atualizar os hashes. A versão da candidata é definida no script de build; o Gradle raiz antigo não é a fonte da versão desta candidata.

Evidências locais: `reports/kw-reinado-34/live-result.json`, `publication.json`, `release.json`, logs de validação e prints `live-*.png`. Os relatórios e cenários temporários não são versionados.

O push usa a branch `experiment/imperio-isometrico`. Consolida a campanha, fontes, assets existentes, testes e documentação acumulados no checkout. Builds, caches, credenciais, relatórios temporários e binários AAB/APK ficam fora do Git. Os arquivos instaláveis e seus hashes estão em `releases/` neste workspace.
