# Primeiro uso móvel do MVP Cozy

01/11/2026. Revisão da aplicação local com navegador Chromium em modo móvel, toque e larguras 360/390 px. PostgreSQL descartável, recursos iniciais normais, sem dados de produção. Não é teste em aparelho físico nem prova de diversão humana. Nenhuma alteração de mapa, balanceamento, migração remota ou publicação.

## Correções feitas no percurso

| Problema encontrado | Comportamento atual |
| --- | --- |
| Planos aguardando apareciam como ordens em andamento | Coroa e ordens distinguem ativas e agendadas |
| Próximos planos repetiam o nível atual e avançavam a barra enquanto esperavam | Cada plano mostra seu nível previsto; progresso começa no início efetivo |
| Pagamento e resultado do lote exigiam interpretação | Prévia mostra nível inicial/final, pagamento agora, começo e conclusão |
| Planejamento desabilitado sem motivo visível | Mostra falta de recursos, limite da fila, níveis já planejados ou fim da temporada |
| Cancelar um item removia o restante sem revisão | Confirma quantidade e devolução; manter planos não envia comando; obra ativa continua |
| Atalho de defesa abria o planejador na pesquisa errada | Muralhas do reino permanece selecionada |
| Influência mostrava cinco barras sem próxima ação | Cada área abre sua tela e mostra uma orientação curta; aparência consistente com a Coroa |
| Preço e botão da obra ficavam depois dos indicadores detalhados | Custo, tempo e evolução vêm primeiro |
| Perfil de rei antes da abertura oferecia um formulário que o banco recusava | Explica a disponibilidade após abrir os portões, sem enviar uma ação recusada |
| Contas diferentes podiam colidir no nome automático abreviado | Cria um identificador alternativo sem misturar identidades; mantém proteção contra cadastro concorrente |
| Lobby ainda prometia atravessar o Portal como objetivo | Apresenta o Selo a partir de 1500 de influência |

O início continua com zero de influência. Obras pontuam ao concluir; heróis precisam ser designados. Recrutar muda força imediatamente, sem prometer ponto a cada unidade. Preços, prazos, recompensas e limite de filas permanecem os do modelo de balanceamento.

## Jornada exercitada

Onze blocos de primeiro uso, com as mutações feitas por toques/seleções na interface:

1. Criar Expresso no lobby e entrar.
2. Entender a abertura, escolher perfil/nickname e confirmar início zero.
3. Ler as ajudas, entrar na capital, conferir e pagar um lote de duas obras.
4. Ver ativa/agendada, níveis sucessivos e progresso correto; recarregar.
5. Revisar cancelamento, manter sem alterar e depois cancelar só os planos futuros, com devolução real.
6. Recrutar, conferir horda e abrir pesquisa de defesa.
7. Contratar/designar herói, entender falta de ouro e planejar pesquisas acessíveis.
8. Assinar decreto e visitar Conquistas/Vitória, sem resgates indevidos.
9. Abrir as cinco áreas pelo painel de influência e retomar as ordens.
10. Criar aliança e conferir os estados iniciais de tesouro e relatos.
11. Conferir o planejador e o progresso em 390 px, incluindo controles de pelo menos 44 px.

O teste consulta a API para verificar efeitos, mas não concede recursos, pontos ou avanços de tempo. O mapa não foi alterado nem usado para injetar resultados. Exploração, combate, chegada offline e repetição de comandos também permanecem cobertos pela integração geral; esta jornada não espera horas reais para concluir cada ordem.

## Evidência e reprodução

Arquivos privados em `reports/cozy/mobile-review/`: `first-use-result.json`, `first-use-console.txt`, `unit-tests.txt`, `build-final.txt`, `integration-final-console.txt` e capturas `first-use-*.png`. A suíte de primeiro uso declara seu escopo no resultado, sem confundir navegador com Android físico.

Em dois terminais, no checkout:

```powershell
node simulations/run-cozy-mobile-review.mjs
# Aguarde MOBILE_REVIEW_READY. Em outro terminal:
node simulations/test-cozy-mobile-first-use.mjs
```

O primeiro comando inicia banco/app descartáveis e navegador local nas portas 3339/3340. Envie `stop` no terminal da fixture ou encerre com Ctrl+C após o teste. Não aponta ao Supabase remoto. Relatórios anteriores não substituem uma execução nova.

Regressões: `npm run test:cozy`, `npm run build` e `npm run test:cozy:integration`. O teste de apresentação cobre início/progresso/níveis de planos e compatibilidade com ordens antigas; os testes de conta cobrem colisão de nomes e concorrência, preservando a identidade Auth exata.

## Limites do checkpoint

O percurso foi observado visualmente e validado por automação, não por participantes humanos. Permanecem teste físico de toque/teclado/Voltar, desempenho em aparelho e avaliação de compreensão/diversão. Publicação e AAB continuam separados. O objetivo deste lote é clareza e consistência do MVP local, sem recalibrar a economia.

## Fechamento desta execução

**PASS:** 11 blocos do percurso novo com toque, 33 cenários da integração geral, suíte Cozy completa e build de produção com checagem de tipos. A jornada teve compra real de dois níveis por 481 materiais, devolução de 277 ao cancelar só o segundo, contratação/designação, pesquisa, decreto e aliança, com os saldos normais da temporada. Abrir a confirmação de cancelamento ou manter os planos não gastou nem cancelou nada. A releitura preservou os mesmos IDs de ordens.

Capturas principais: `first-use-02a-sector-action-360.png`, `first-use-02-plan-preview-360.png`, `first-use-03-orders-360.png`, `first-use-04-cancel-review-360.png`, `first-use-13-five-areas-390.png` e `first-use-14-planner-390.png`. Os arquivos representam a versão local testada. A revisão não valida a sensação de jogo de uma pessoa nem o comportamento de um aparelho físico.
