# Campanha no Vale Compartilhado

## Experiência unificada

A entrada de mundos fica em `vale-piloto.html`. Após entrar, ela carrega o mesmo componente `Imperio` usado pela campanha principal. A interface experimental anterior de edição e seu mapa próprio foram removidos. O atlas de demonstração permanece como cenário de carga.

| Modalidade | Entrada | Estado |
| --- | --- | --- |
| Reinado individual | Criação de um Vale para uma conta | Usa a mesma campanha e a mesma autoridade econômica do Vale privado. |
| Vale privado | Criação e convites de uso único | Até dez participantes, com 50 cidades possíveis. |
| Vale público | Opção apresentada como indisponível | O modelo guarda a modalidade, mas a admissão pública fica desabilitada. |

A partida legado continua em `imperio.html`. Abrir um Vale compartilhado preserva o salvamento do dispositivo e a sincronização anterior. O pacote web de playtest tem as duas entradas e os retratos da Corte. A demonstração de carga fica no servidor de desenvolvimento.

## O que foi integrado

- Editor contínuo, catálogo, posicionamento, rotação, remoção, duplicação, decoração, ruas, pavimentos e desfazer usam a interface da campanha. O servidor reexecuta as intenções contra o perímetro do próprio soberano.
- As cidades mantêm 440 lotes, corredor natural e liberdade de fundação. A verificação reserva capacidade para cinco cidades por império. Regiões ainda desocupadas nunca exibem lotes ou fronteiras no mapa geral.
- Estradas dentro do império podem ser sugeridas ou receber pontos de controle. Materiais reaproveitam os custos e desbloqueios existentes. Travessias usam o mesmo desenho modular, com extensão e direção derivadas do trecho aquático. Ligações entre soberanos continuam dependendo de consentimento e têm traçado calculado pelo servidor.
- As telas de Cidade, Edifícios, Corte, Conselho, Tesouro, Ascensão, Expedições e Livro usam os componentes existentes. Cinco luxos, preferências arquitetônicas, mandatos e progressão vivem no checkpoint do próprio império. O Livro consulta os registros da aliança desse Vale.
- Diplomacia oferece localização de vizinhos, convites e pactos territoriais. Comércio, alianças e projetos reutilizam os painéis da campanha com transporte específico do Vale. Uma aliança comporta cinco impérios. O débito de uma contribuição e o registro de conclusão correm na mesma transação.
- A câmera usa a visão geral, marcadores de vizinhos e aliados, retorno ao próprio império e o mesmo gesto de navegação da campanha. Regiões usam projeção incremental com revisões e cache local. Se a camada de detalhe ainda não estiver disponível, os resumos continuam visíveis no próprio mapa. Sons e feedback da campanha seguem ativos.
- A paisagem compartilha a hidrografia e o campo de vegetação já validados. Árvores, rochas, juncos, textura de terreno, arquitetura, pontes e muralhas reaproveitam materiais do jogo. A geografia 2 acrescenta afluentes, lagos independentes irregulares, manchas florestais densas, clareiras e planícies. A semente e a versão são persistidas. Mundos gravados com a versão 1 mantêm a geografia original.

## Atlas e permanência

- O atlas desenha plantas e silhuetas derivadas das construções. O Castelo Real, as edificações maiores, a densidade e os tons dos cinco luxos aparecem de longe. A camada de detalhes aparece progressivamente durante a aproximação. Cópias antigas do resumo urbano passam a incluir silhuetas quando o soberano salva a próxima alteração visual.
- A ausência mantém as cidades, a propriedade e as vagas. O processamento econômico em retorno continua limitado a 30 dias. Um convite novo atribui uma vaga disponível, inclusive uma que tenha sido liberada em saída definitiva.
- A saída voluntária pede confirmação de que cidades e ligações serão retiradas do mapa. O último estado fica arquivado de forma privada e a vaga volta a aceitar um novo soberano sem herança de construções, recibos ou prestígio. Propostas pendentes são encerradas e recibos de troca e contribuições anteriores seguem no histórico dos participantes. Se o anfitrião sair, a liderança passa a um membro ativo, quando houver.
- Vagas dos soberanos que permanecem membros contam no limite, inclusive durante a ausência. Num Vale privado cheio, é possível receber convite de outro Vale ou criar um novo. A distribuição automática entre Vales públicos permanece desabilitada.
- No cenário de demonstração, o atlas revisado manteve 5.220 edifícios visíveis em diferentes níveis de detalhe. Na execução local do Chromium, a panorâmica entre capitais mediu 52,9–53,9 FPS em duas execuções, com P95 de 33,4 ms. A campanha online e o Android não foram medidos nesta rodada.

## Verificação

- **Navegador local com dois contextos isolados** — criação, convite, editor da campanha, visita, projeção nova do vizinho, fila offline e reconexão, Corte, Conselho, Livro, estrada aprovada e recibo de troca. O teste conserva uma marca no salvamento legado e confirma que ela permanece intacta.
- **Servidor local com validação autenticada simulada e PGlite** — permissões, privacidade, revisões incrementais, fundação, edição, mandatos, propostas de troca, aprovação bilateral, alianças, contribuições, recibos e legado. Após 60 dias simulados de ausência, as reservas e a semente foram preservadas e a economia aplicou o limite de 720 horas.
- **Regressões locais** — geografia da campanha anterior, economia, editor e câmera continuam cobertos pelas verificações existentes.
- **Desempenho** — as medições anteriores de 5.220 edifícios pertencem à demonstração de carga. O desempenho desta integração, com sessões online, ocupação máxima e Android físico, ainda precisa ser medido.
- **Produção** — As migrações 94 e 95 e a função `vale-pilot` foram publicadas no Game10 em 02/12/2026. Duas contas temporárias reais do Supabase Auth validaram pela API a criação do Vale, convite, persistência da geografia, privacidade, edição territorial, nova autenticação com sincronização incremental, comércio, ligações por consentimento, alianças, projetos, legado e saída voluntária. A validação online pela interface e o Android físico seguem pendentes.

## Publicação

Execute `node scripts/build-vale-pilot.mjs` para preparar o módulo da função Edge e `npx --no-install vite build --config native-app/vite.pilot.config.mjs` para produzir a web em `native-app/dist-vale-pilot`.

No projeto Supabase autorizado, aplique `94_SQL_VALE_PILOTO_COMPARTILHADO.sql` seguida de `95_SQL_VALE_COMPARTILHADO_SOCIAL.sql`, publique a função `vale-pilot` e use a URL e a chave pública desse mesmo projeto no build. A leitura de aliados depende das tabelas criadas pela 95.

Para conferir localmente, execute `node simulations/test-vale-pilot.mjs`. O teste de navegador `simulations/test-vale-pilot-browser.mjs` usa o servidor Vite com o domínio de teste descrito na [rodada anterior](VALE_PILOTO_PRIVADO.md). A validação online requer duas contas autorizadas distintas e um Vale privado novo.
