# King’s World 1.1.13 · pacote local

[Arquivo de teste](../releases/KingsWorld-1.1.13-code31.aab) · `com.kingsworld.app` · código 31 · 72.613.677 bytes

SHA-256 do AAB

```
EE85957036EC565088E3E0077A5F634E406F11ADA5F36A36F3A172D5C8B2AD0D
```

## O que mudou desde o código 30

- A construção mantém a cidade e a grade visíveis. Um toque escolhe a obra. O segundo toque abre os detalhes. O jogador pode confirmar o lote ou deixar o jogo posicionar a obra.
- A home considera abastecimento, ligação das cidades, moradia, influência e ascensão. Mostra o nome da proposta e a cidade. Com déficit alimentar, compara o preço da Fazenda nas cidades conectadas. Com pelo menos um alimento de sobra por hora, deixa de oferecer Fazenda como atalho.
- O Conselho ganhou dez propostas e chegou a 16 tipos. As novidades são Carroças de socorro, Mutirão de moradias, Farinha para a feira, Grãos por madeira, Escolta da caravana, Ferramentas da forja, Oficina de copistas, Cais em reparo, Posto de atendimento e Treino da guarnição.
- A cidade precisa de governador e ligação com a capital. O jogo considera os edifícios e as reservas. A aprovação exige ação do jogador. Uma remessa de 24 alimentos pode render 7 de ouro ou 16 materiais. A aprovação fecha a outra oferta. O intervalo normal é de 48 horas de jogo por cidade e 120 para a mesma proposta. O socorro em crise tem intervalo próprio de 24 horas no reino.
- O Conselho usa duas colunas em telas deitadas estreitas. A tela de cidades conserva o atalho para a próxima cidade com decisão disponível. O Android solicita `adjustResize`. Ao digitar com pouca altura disponível, os controles do mapa saem da frente do nome da cidade. A tecla de conclusão no campo de fundação fecha a edição e mantém a confirmação da obra separada.

## Validação local

O comando `node scripts/build-imperio-android.mjs --release --candidate-25d` gerou o pacote. O bundletool validou o AAB e o manifesto confirma versão, identificador e ajuste do teclado. O Capacitor abre o Reinado empacotado sem URL de servidor remoto. SocialLogin consta do registro. Os 918 arquivos web conferem byte a byte com a compilação.

O jarsigner confirmou a assinatura. Avisou sobre certificado autoassinado sem cadeia pública confiável, ausência de carimbo de tempo, atributos POSIX e diferença de leitura de manifesto entre JarInputStream e JarFile. Uma segunda verificação com JarFile leu as 1.456 entradas de conteúdo, todas assinadas, sem duplicatas, com o mesmo certificado do código 30.

- Passaram a verificação TypeScript do jogo e os testes locais de economia, propostas, servidor do Vale, dois jogadores, cidades e progressão.
- No Chromium com os arquivos extraídos do AAB, passaram construção no mapa, custo e persistência da troca, campo de nome em três tamanhos, fundação, senha e Vale privado com serviço de teste local. Os testes do Vale incluíram a restauração após recusa, decisão sem rede e reenvio.
- Evidências locais em `reports/kw-reinado-guia`, incluindo `manifest31.xml`, `signed31.log`, `assets31.json`, `mapAab31.log`, `valeAab31.log`, `harvestAab31.log` e `keysAab31.log`.

## Antes do teste pela Play

O teclado foi simulado reduzindo a área disponível. Ainda falta testar o teclado físico do aparelho ou o teclado virtual real, a instalação pela Play e o login Google nativo com o certificado de assinatura da Play. Nenhum envio à Play, Vercel ou Supabase foi feito nesta rodada.

Para usar as regras novas no Vale online, atualizar a função `vale-pilot` com o código gerado desta versão. Conferir também os pré-requisitos do banco e o SQL 96 para o salvamento pessoal descritos no [roteiro de conta e Vale](REINADO_WEB_E_VALE_1_1_12.md). O site usa a mesma fonte na próxima compilação.
