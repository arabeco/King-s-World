# King’s World 1.1.12

## Teste local

Abra `/jogar` no site ou use `npm run build` e `npm run start`. Em desenvolvimento, rode `npm run build:jogar` antes do Next e repita quando editar a parte Vite. A saída `public/jogar` é gerada. A rota pública redireciona para `/jogar/reinado.html`. A tela de login também oferece **Jogar sem conta**.

1. Jogue sem conta, construa uma casa e volte à entrada. O save fica no armazenamento desse navegador. Limpar dados ou encerrar todas as janelas anônimas pode apagar o progresso.
2. Em **Salvar na conta**, entre ou crie uma conta. Se houver confirmação por e-mail, volte ao navegador da partida e entre. Uma conta vazia recebe uma cópia do reino. Se já houver outro reino, confira nome, dia e cidades antes de escolher. A partida de visitante continua separada.
3. Em outro aparelho, entre na mesma conta em **Entrar ou criar conta**. Confira o reino recuperado. Depois de jogar, espere **Salvo na conta** antes de trocar de aparelho. Se faltar conexão, volte à mesma partida nesse aparelho para sincronizar. Em caso de conflito, toque no estado de salvamento para escolher a versão.
4. Para jogar com amigos, abra **Vale privado** e use **Diplomacia** para gerar o convite. A partida pessoal não concede territórios nem recursos no Vale.

## Implementação

- A campanha atual é `campanha-25d.html`, aberta por `native-app/reinado.html`. O protótipo antigo `imperio.html` não é a entrada da versão nova.
- `Imperio.tsx`, `ReignHome.tsx`, `SharedWorldEntry.tsx` e `city-directory.css` integram o Vale à home, às áreas de influência, à gestão das cidades e ao catálogo. `valeEconomy.ts`, `sharedValleyReign.ts` e `useSharedReign.ts` tratam ações, preços, ascensão e sincronização. A prévia do Vale usa a geografia compartilhada. O mapa mantém territórios por jogador e encaixe em grade. O ajuste fino do mapa artesanal continua exclusivo do solo.
- `personalSave.ts`, `Account.tsx`, `conta.html` e `96_SQL_REINADO_PESSOAL.sql` separam visitante, conta e Vale. Uma revisão no banco impede que um envio atrasado substitua uma partida mais nova. O save pessoal é controlado pelo cliente e serve só para a campanha individual.
- `scripts/build-jogar.mjs`, `next.config.mjs`, `package.json` e `app/login/page.tsx` criam a entrada web. O manifesto em `/jogar/manifest.webmanifest` usa a coroa de influência, com ícones 192, 512, maskable e Apple 180. O navegador precisa de rede para carregar o site. Sem service worker, sem garantia de abertura a frio ou de carregamento de arte inédita sem conexão.
- `accountLogin.ts` usa Supabase com PKCE na web e Google nativo no Android. O navegador do sistema é a alternativa. O jogo usa a mesma identidade Supabase, com uma sessão própria em `kw-auth`. Os cookies das telas antigas do Next não iniciam automaticamente a sessão do jogo.

## Antes de distribuir

1. Conferir o projeto Supabase de destino. Verificar os pré-requisitos do Vale nos SQL 94 e 95 e aplicar `96_SQL_REINADO_PESSOAL.sql`. Rodar `node scripts/build-vale-pilot.mjs` e atualizar a função `vale-pilot` junto com o arquivo gerado. Sem essas etapas o salvamento em conta ou as regras do Vale podem divergir da versão local.
2. Configurar URL e chave pública do Supabase no ambiente web. Permitir o retorno HTTPS do domínio final em `/jogar/conta.html` e `com.kingsworld.app://auth/callback`. Para testar login local, incluir também a origem local com o caminho exato. Conferir provedor Google e e-mail. A variável `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` deve corresponder ao cliente web usado pelo Supabase. O build inclui um valor padrão para o projeto atual.
3. Conferir no Google Cloud os clientes Android de `com.kingsworld.app`. SHA-1 de debug local `8E:EA:47:32:1D:1F:BF:76:68:0F:78:7F:3B:2D:E7:DD:79:EE:34:7C`. SHA-1 de upload `04:C9:4E:0D:12:EF:D0:FF:06:7C:0E:C1:81:AE:E3:C4:F2:66:EF:C3`. Obter o SHA-1 de assinatura da Play no Play Console e conferir separadamente.
4. Em um checkout novo, instalar dependências e executar `npx cap update android` para gerar o registro de plugins. Usar `node scripts/build-imperio-android.mjs --release --candidate-25d` para a versão de Reinado. O script prepara o Gradle de distribuição numa pasta temporária.
5. Testar Google, cancelamento, confirmação de e-mail, retorno do navegador, mesma conta na web e no app entregue pela Play. Instalar a versão web em Android e iPhone, conferir ícones, abertura e atualização após novo deploy. Nenhuma publicação foi feita nesta etapa.

## Evidência local

O Chromium executou os fluxos de visitante com e sem chaves, construção com conexão interrompida e retomada. O teste `simulations/verificar-conta-25d.mjs` usa autenticação simulada e o SQL real em PostgreSQL local via PGlite. Cobre transferência, conflitos, acesso por dono, revisão desatualizada, recuperação em navegador limpo, primeira partida na conta e retorno ao convite.

Os testes de cidades e reinado passaram pelo catálogo, influência, fundações e ascensões. Os testes `test-vale-pilot.mjs` e `test-vale-pilot-browser.mjs` usaram um servidor de teste local. Cobriram dois jogadores, vizinho, fila sem rede, comércio, decisões otimistas, recusa e reenvio. Uma cidade Celeiro com governador cobrou 8 materiais pela Fazenda após o desconto.

## Pacote Android verificado localmente

Arquivo `releases/KingsWorld-1.1.12-code30.aab` com 72.607.648 bytes. O manifesto extraído confirma `com.kingsworld.app`, versão `1.1.12`, código `30`. SHA-256 do pacote

```
8747A1E6D2FDCFB6A51286A19B13F15F0B0A311AAD3CF815EB1E7D9E64CA784A
```

O bundletool 1.18.1 validou o arquivo. O jarsigner confirmou a assinatura e avisou sobre certificado autoassinado, ausência de carimbo de tempo, atributos POSIX e a leitura sequencial do manifesto por JarInputStream. Os mesmos avisos aparecem no pacote 29. Uma segunda verificação por JarFile leu as 1.455 entradas de conteúdo, sem duplicatas e com o mesmo certificado de upload do código 29.

Os 917 arquivos web conferem byte a byte com a compilação. A entrada local é `reinado.html`, o Capacitor usa `https://localhost` sem URL de servidor remoto e o registro inclui SocialLogin. O Chromium executou os testes de reinado e cidades sobre o conteúdo extraído do AAB. Os relatórios desta máquina ficam em `reports/kw-reinado-guia`. A validação no aparelho e na Play continua pendente.

## Para replicar em outro projeto

Reaproveitar o fluxo de entrada, separação por usuário, comparação de revisões, proteção contra conflito, teste em navegador limpo e roteiro de instalação. Adaptar formato do save, validação, versão do Capacitor, provedor, certificados, arte e caminhos. Evitar copiar identificadores, chaves, tabelas ou regras econômicas deste jogo. Confirmar que o modo escolhido consegue rodar localmente antes de oferecer a opção sem conta.
