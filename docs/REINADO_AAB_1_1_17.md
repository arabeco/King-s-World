# Reinado 1.1.17 · código 35

## Resultado

A área Militar passou a ter o exército como centro: moradores são recrutados por cidade, treinados e mantidos com alimentos e soldo. Civis e militares pertencem à mesma população. Defesas e patrulhas sustentam a influência. As expedições ficam numa seção secundária de Missões.

A entrega inclui a revisão dos prints anteriores: margem visual nas construções automáticas, espaço adicional perto de fazendas, títulos legíveis, contraste na Crônica, volta correta à Mesa da Coroa e preparação visual de expedição em três etapas.

## Regras e arquivos de continuidade

- [Exército das cidades](REINADO_EXERCITO.md): custos, limites de civis e quartel, treino, Comando, manutenção, patrulhas, cancelamento, dispensa e os 500 de influência.
- [Revisão de construção, Governo e Militar](REINADO_UX_CONSELHO_MILITAR.md): problemas dos prints, alterações e testes.
- [Pilares](REINADO_PILARES.md): decisões permanentes.
- [Plano](REINADO_PLANO.md): direção e fases.
- [Cidades e aparência](REINADO_CIDADES_E_APARENCIA.md): cinco cidades, cinco áreas de 500 e melhorias sem demolir.

## Supabase

Projeto **King's World Game10 · `wdmrdovkkrgzalnpqdxe`**.

| Função | Versão | Estado |
| --- | --- | --- |
| `vale-pilot` | 9 | ACTIVE |
| `vale-cooperation` | 7 | ACTIVE |

Preservada a configuração anterior `verify_jwt=false`, com autenticação de usuário dentro dos handlers. Código de entrada e motores publicados foram baixados e comparados por SHA-256 com os fontes locais. Relatório em `reports/kw-exercito/server-source-check.json`.

PASS no online real, com interface local e duas contas temporárias: recrutamento em fila sem rede, toque duplo protegido, custo único, população sem duplicar, limite validado no servidor, treinamento, patrulha de dois soldados, relatório salvo, dispensa e recarga. O estado privado de um exército não é apresentado como dados do outro jogador.

O teste acelera somente o relógio do mundo privado exclusivo de QA para verificar esperas de horas. Não altera cidades ou mundos de jogadores. A remoção do mundo e das contas foi confirmada por consulta com ambos os contadores em zero. Evidência em `reports/kw-exercito/live/live-result.json`.

O teste remoto específico foi do Vale compartilhado. A função de cooperação foi publicada e teve código conferido; não se está afirmando um novo teste remoto completo de todas as suas funcionalidades.

## Android

| Campo | Valor |
| --- | --- |
| Pacote | `com.kingsworld.app` |
| Versão | `1.1.17` |
| Código | `35` |
| AAB | `releases/KingsWorld-1.1.17-code35.aab` |
| APK universal | `releases/KingsWorld-1.1.17-code35-universal.apk` |
| Arquivos web conferidos | 1.029 |
| Retratos conferidos | 92 |
| Entradas de conteúdo assinadas | 1.567 |
| Certificado SHA-256 | `F3B68DBF5A69C05A78095C5C72A05FF8D27953620353B99AFF8825AD06C7CC09` |
| Runtime | Assets locais, sem URL remota em `server.url` |

SHA-256 do AAB:

`4156359F9AFA954686CC1AEBFEA19CDF9C1168329035A59BF8A0409AD3D40DB3`

SHA-256 do APK:

`C1B13963C394DFCFA0DC3620547DE5AF537891BF5151BAB49DBBF1C99030057B`

PASS Gradle, bundletool, manifesto, configuração Capacitor, correspondência byte a byte com o build, assinatura JAR e mesmo certificado da versão anterior. A normalização do ZIP preserva todos os bytes de conteúdo e coloca o manifesto antes das demais entradas para leitores em fluxo.

O `jarsigner` confirmou `jar verified`. Avisos remanescentes: certificado próprio, cadeia sem CA pública e ausência de timestamp. O APK foi derivado do AAB final e confirmou pacote, versão e assinatura v2/v3.

PASS **nos arquivos extraídos do AAB final**, em quatro dimensões: recrutar, toque duplo, treinar por turno, cancelar treinamento, patrulhar, recolher patrulha, dispensar, recarregar e acessar defesa e expedições secundárias.

PASS fixture compartilhado contra os arquivos empacotados: duas identidades, fila sem rede, resposta perdida depois do aceite, reenvio com o mesmo identificador, limite autoritativo, treino e patrulha processados no backend isolado, privacidade e dispensa.

PASS fluxo de aventura offline: navegação, decisão de campo, retorno e descoberta preservada.

**PENDENTE teste em aparelho físico e envio ao Google Play.** Nenhum aparelho estava conectado. Não houve publicação web.

## Git

Branch `experiment/imperio-isometrico`. Fontes, testes, documentação e hashes entram no commit. Os AAB/APK ficam disponíveis em `releases/` no workspace e são excluídos do Git. Relatórios, cenários de teste, chaves e credenciais permanecem fora do commit.

Evidências da entrega em `reports/kw-reinado-35/`, `reports/kw-exercito/` e `reports/kw-ux-conselho-militar/`.
