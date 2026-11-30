# Checklist de fechamento do MVP

## Prévia Cozy V4 — 18/11/2026

- [x] Fundação da capital, conselho inicial e responsável pela cidade.
- [x] Estado persistente, exploração, viagens, pesquisa e obras com conclusão entre visitas.
- [x] Retorno à cidade, reserva de obras com custo explícito e recibos agrupados.
- [x] Prévia de Ascensão, meta atual, recorde e recompensas previstas.
- [x] Arquivo de reinado, recibo de Ascensão, crédito único na coleção e galeria Legado.
- [x] Liberar a vaga após o arquivamento e começar outro reinado pelo lobby.
- [x] Rito da Travessia no MVP com três provas, modal final, prêmios e retorno ao lobby.
- [x] Teste manual local da fundação e da Travessia, com reabertura do resultado pelo Legado.
- [x] Revisão do onboarding a 320 px, com contratação no primeiro enquadramento e retorno às ordens pela Coroa.
- [x] Primeiro lote de arte da Travessia integrado à prévia, ao resultado e ao Legado.
- [ ] Definir a rotação de 30 dias, com calendário e recompensas.
- [ ] Calibrar com jogadores reais e validar a jornada no Android.
- [ ] Acabamento de arte, ambiente remoto da V4, pagamentos e AAB de teste.

O bloco de retorno à cidade passou em navegador com toque a 320 px e armazenamento local de teste via API. As simulações de 30, 60, 90 e 120 dias estão registradas em [Experiência Cozy V4](./EXPERIENCIA_COZY_V4.md#obras-e-retorno-ao-reino).

O Rito passou localmente no navegador a 320 px, API e PostgreSQL de teste. O cenário começa com um reinado maduro preparado para teste e percorre a confirmação, a atualização de uma oferta vencida, a repetição do recibo, a liberação real das terras e o retorno ao lobby. [Rito da Travessia para o MVP](./EXPERIENCIA_COZY_V4.md#rito-da-travessia-para-o-mvp)

O teste manual está disponível por `npm run playtest:cozy` para começar do zero e `npm run playtest:cozy -- --rito` para testar o resultado sem esperar a evolução do reino. O retorno do lobby ao recibo abre o mesmo modal e não altera o saldo. [Teste manual local](./EXPERIENCIA_COZY_V4.md#teste-manual-local)

O percurso a 320 px verifica contratação, mapa de fundação e primeira audiência. A volta pelo lobby usa uma ausência simulada para confirmar que exploração, pesquisa e obras geram resultados reais acessíveis pelo jogo. A cena do Portal, as medalhas e as molduras são do primeiro lote. O Rito ainda permite completar materiais e Conselho sem enfrentar a expedição. A dificuldade final e o ritmo de visitas seguem para teste humano.

## Registro anterior — 05/11/2026

Propostas anteriores sobre nível da conta, XP no encerramento ou slots de equipamento no perfil foram substituídas.


## Leitura atual — antes do AAB de teste

1. Regras/curvas integradas: rodada local com 94 mundos/470 trajetórias; sem prova de taxa populacional. Regras vigentes em REGRAS_DO_JOGO.md; resultados em BALANCEAMENTO-REIS-ITENS-MVP.md.
2. Supabase: auditoria recente de 16 funções/permissões e catálogo real corresponde ao checkout até a migração 74; nenhuma reaplicação necessária.
3. Combate concorrente: quatro atacantes simultâneos, posse única e retorno/saque/baixas idempotentes passaram. Suíte PvP atual passou.
4. Android: shell reduzido, reconexão e recuperação de renderizador implementados; build debug/Gradle/TypeScript/build web passaram. Recuperação real em 2 GB e conexão em 4 GB têm escopos distintos; desempenho geral em 2 GB continua pendente.
5. Próximo passo para pacote de teste: publicar o código validado na URL do app, conferir `/api/release`, atualizar versão e gerar/verificar o AAB. `npm run android:bundle` recusa revisão online divergente/ausente. Não houve publicação ou AAB nesta rodada.
6. Produtos: assinatura existente e quatro IDs de pacotes reservados, conforme PRODUTOS-PLAY-MVP.md. Compras reais continuam desativadas; crédito/consumo/reembolso dos consumíveis e teste Play ainda faltam.

Detalhes/evidências: ANDROID-PRE-AAB-2026-11-05.md. Os checkpoints abaixo preservam o histórico; as contagens/pendências deste bloco prevalecem.

## Modelo vigente
- Nickname pertence ao perfil geral: 3–24 letras ASCII, números ou underline, único sem distinguir maiúsculas/minúsculas. A entrada do mundo não pede outro nome. Mundos ativos usam o nome atual; resultados encerrados mantêm o registro histórico. Nome de cidade é independente.
- A conta guarda reis, itens, brasões, Gemas e histórico. Não tem nível nem XP de conta.
- Perfil mostra o rei selecionado, seu XP/nível/stats e os reis possuídos. Quatro iniciais; dezoito adicionais na coleção.
- Base do rei é fixa. Só se adicionam pontos, com confirmação permanente. Preparação no perfil vale nos próximos reinados.
- Inventário mostra todos os itens possuídos. Não mostra nem muda o equipamento de um mundo específico.
- Na entrada no mundo, os três slots abrem um popup do inventário. Itens, rei e stats são copiados para aquele reinado. Trocas na coleção não alteram mundos em curso.

## Entregas locais verificadas
| Parte | Estado |
|---|---|
| Arte | 22 pares de avatar/corpo; catálogo e brasões/equipamentos gerados |
| Coleção e loja | Carteira, posse, quatro iniciais, compra com Gemas e inventário ligados ao servidor local |
| Detalhes do inventário | Arte abre raridade, efeito e origem; categorias acessíveis por teclado e mantidas após recarregar; janelas com retorno de foco, testadas em 320/390/430 px |
| Compra interna | Débito e concessão atômicos; repetição, saldo insuficiente, concorrência e dono dos dados testados |
| Recuperação de compra | Navegador local: cancelar preserva saldo; resposta lenta bloqueia confirmação duplicada; conexão perdida após débito recupera o mesmo recibo sem cobrar novamente |
| XP do rei | Migração 69 concede durante commits de progresso real, com maior marca por mundo; não por clique nem por encerramento |
| Pontos de stats | Adição permanente validada no servidor; sem reset, sem gastar duas vezes; base igual em soma para todos |
| Recuperação de pontos | Confirmação mantém rei/atributo/revisão escolhidos. Falha de conexão pede conferência; resposta perdida e alteração em outra aba recuperam a verdade do servidor sem gastar outro ponto |
| Espera e entrada | Consultas de coleção, stats, equipamentos e brasões têm limite de 20 s e nova tentativa. Testes de atraso preservam nome/preparação; perfil não mostra um rei provisório durante a consulta |
| Preparação do mundo | Equipamentos e brasão ficam em rascunho da sessão por mundo/jogador/reinado ao visitar o perfil ou recarregar. Coroação confirmada limpa o rascunho; o nickname vem da conta, inclusive contra pedidos adulterados |
| Equipamentos | Três slots na entrada do mundo; popup com possuídos; validação de dono/duplicata/tamanho; bônus de materiais, suprimentos, defesa e viagem no motor |
| Snapshot | Equipamentos e stats permanecem no mundo mesmo depois de preparar outro rei na conta |
| Segurança | Tabelas/funções privadas para clientes; alterações passam por rotas autenticadas; revisão protege duas abas |
| Premium | Migração 71: um/cinco mundos, criação com senha, validade e expiração sem expulsar. Política SQL e testes de navegador passaram localmente |
| Brasão | Picker do inventário no início, posse validada, fixado no império e exibido no mapa. Acabamento imperial visual validado por Premium |
| Play | Migração 72 e verificador corrigidos; teste do handler com SQL real e respostas Google simuladas passou. Venda real desativada |
| Testes | PASS build local, TypeScript, suíte funcional, carteira/XP/equipamentos, 34 cenários completos de integração e navegador de coleção |
| Supabase 67–72 | Aplicadas no projeto correto em 04/11/2026 após ensaio revertido. PostgreSQL e PostgREST reais confirmam catálogo, carteira, stats, XP/sucessão, prêmios, Premium e permissões; dados anteriores preservados e fixtures revertidas |

## Prêmios por colocação — aplicado
- Regras v2 implementadas na migração 73: bônus de 10%/5% do XP realmente ganho por cada rei naquele mundo para os melhores 25%/50%, com cinco elegíveis. Ranking completo antes de pagar, recibo com parcelas de Gemas/XP/raridade e sem retroagir prêmios antigos. Detalhes em PREMIOS-TEMPORADA.md. Migração 73 aplicada em 04/11/2026, com ensaio, smoke PostgreSQL e PostgREST reais; dados anteriores preservados e fixtures revertidas.

## Valores provisórios para teste
- Bases somam 15 pontos. Um ponto adicional por nível, níveis até 10, máximo 10% por atributo: orçamento máximo de 24 pontos, sem maximizar os três.
- Curva por rei: 1 + piso(raiz(XP/25)), limitada a 10.
- XP por novos marcos de influência: um XP por cinco pontos acima da maior marca anterior daquele mundo no Expresso; quatro XP no Normal (120 dias). Cair e recuperar não concede de novo. Novos reis no mesmo mundo compartilham a maior marca, evitando reiniciar a fonte de XP na sucessão.
- Trono vazio ou rei morto também atualizam a maior marca do mundo, sem conceder XP. Coroar o primeiro rei ou sucessor não transforma esses avanços anteriores em XP; só novos marcos posteriores rendem experiência. Regressão SQL reproduziu 14 XP indevidos para um sucessor antes da correção e passou após o ajuste local da migração 69, aplicada e conferida remotamente em 04/11/2026.
- A rodada local cobre Normal/Expresso, cinco focos, alianças, torres e equipamentos. Há 56 mundos anteriores e 12 comparações adicionais para o Governo. Isso ainda não valida uma taxa populacional de vitória nem o efeito de cinco mundos Premium.
- Teste adicional de progressão com cinco mundos: cinco Expressos chegando a 1.500 concedem 1.500 XP ao mesmo rei (nível 8); o teto continua nível 10 e 24 pontos totais. Sucessão isola o XP por rei, recuperar influência não rende de novo e os atributos dos mundos já iniciados permanecem fixos. Isso verifica integridade, não o equilíbrio econômico de jogar cinco mundos.
- Reis de coleção: 50/100/200 Gemas; dois imperiais: 250. Brasões extras: 75. Preços em Gemas provisórios.
- Efeitos dos quinze equipamentos seguem a proposta documentada; só três itens iniciais são concedidos automaticamente.

## Danos e perda territorial — rodada local
- Terrenos e reservas vinculados a cidades, perda regional e reconquista apenas de terras livres. Estoque, levantamentos, direitos de terceiros, herói e reembolsos conservados.
- Derrota de horda pode reduzir 1–3 níveis reais mesmo com a cidade sobrevivendo. Infraestrutura e efeitos são recalculados; relato mostra setores e delta exato de influência. Reparar integridade não recria níveis. Fila paga acompanha o nível danificado sem cobrança extra.
- Integração local ampliada para 36 cenários, incluindo perda territorial, horda não fatal e fluxo competitivo entre duas contas com confirmação da capital pela UI. Integração competitiva inclui envio/chegada compartilhados, danos, ocupação, capital sucessora, última cidade e bloqueio de ressurreição. Nova rodada local acrescenta exército único sem seleção de quantidade nem retirada da defesa, bloqueio de nova investida até o retorno, saque transportado, perdas e retorno idempotente; exploração revela caminho e faixa, sem anexação. Lobby/mapa/Defesa distinguem modos. Migração 74 aplicada e verificada em 04/11/2026; os três mundos atuais continuam Cozy. Por decisão do usuário, aposta separada e novos cards de guerra saíram do escopo. Regras em DERROTA-E-TERRITORIO.md; esta rodada não publica o app.

## Pontas ainda pendentes

Fechamento de temporada ligado à coleção (05/11/2026): Vitória → recibo exato no inventário, inclusive histórico fora dos dez recentes. Expresso de cinco contas na fixture confirma Gemas, até um item e XP por colocação no rei correto, sem repetição nem acesso a recibo alheio. Trocar o rei selecionado no lobby não desvia o XP. Coleção mobile, TypeScript, build e **40 cenários integrados** passaram: `reports/cozy/season-prize-v2-full-http.txt`. Trata-se de validação local com estados de fim representativos, não de uma temporada humana de 30 dias; pagamentos, Supabase remoto e AAB continuam separados.

Correção do modelo de ataque (05/11/2026): exército único, sem selecionar quantidade nem retirar tropas da defesa. Baixas descontadas uma vez na chegada; ida e volta bloqueiam apenas nova investida. Influência total não multiplica poder; Comando, pesquisa e limite de generais entram uma vez. Saves do modelo anterior convertem sem duplicar tropas/carga. A Coroa mostra ataques de jogadores e o atalho abre a cidade ameaçada. Suíte funcional, build/TypeScript e 39 cenários integrados passaram novamente: `reports/cozy/single-army-suite.txt`, `single-army-build.txt`, `single-army-full-http.txt`. Sem aplicação remota ou publicação nesta rodada.

Validação local mais recente (04/11/2026): suíte funcional, TypeScript, build e **37 cenários integrados** passaram. Inclui resultado PvP com barras e números históricos em 320/390 px, atalho à coordenada da batalha, bloqueio até o retorno e exploração por toque com prévia do corredor persistida após recarregar. Evidência: `reports/cozy/battle-route-full-http-stable.txt`. Sem publicação nem teste em aparelho físico nesta rodada.

Rodada de fechamento posterior: **39 cenários integrados** passaram com navegador e PostgreSQL/PGlite, incluindo leitura automática que falha/tarda sem bloquear recrutamento e derrota sem encerramento prematuro do mundo. Vinte cenários de sincronização React, suíte funcional, TypeScript e build passaram. Retorno muda para uma cidade própria quando a origem cai; eliminação cancela a carga; chegada no último instante ocorre uma única vez antes do resultado. Tela de derrota em 320/390 px não oferece coroação nem mostra temporada encerrada antes do prazo. Evidência: `reports/cozy/closing-final-http.txt`, `closing-suite.txt`, `closing-sync.txt` e `closing-defeat-build.txt`. Regras de balanceamento, Supabase remoto, pagamentos e AAB não mudaram.

1. Migrações 67–72 aplicadas e verificadas. Próxima validação remota de aplicação: repetir o percurso com duas sessões Auth reais usando a nova coleção; SQL/PostgREST já passaram, sem publicação.
2. Prêmios da migração 70 confirmados no PostgreSQL real com calendário elegível, Gemas, até um equipamento por vitória e repetição sem duplicata. Ainda falta acompanhar uma temporada real de usuário até o fim; Não há XP fixo por encerramento; o bônus de colocação está na migração 73 aplicada.
3. Testar e calibrar metaprogressão, inclusive como cinco mundos Premium afetam XP/Gemas acumulados.
4. Verificador de assinatura corrigido e testado localmente (migração 72 + Edge). Configurar pacotes 50/100/250/500 e assinatura na Play, implementar crédito de pacotes verificado e idempotente, estorno e reembolso. Botões de dinheiro real seguem desativados.
5. Premium da migração 71 confirmado remotamente: um/cinco mundos, senha, cancelado ainda pago, expiração sem expulsão e token vinculado ao dono. A verificação usou entitlements sintéticos em transação revertida, não compras Google reais. Anúncios, venda real e deploy do verificador Edge continuam pendentes.
6. Integrar anúncios e decidir formato/recompensa.
7. Brasões do inventário já ligados à escolha e mapa, com posse validada. Ainda falta a distribuição sem repetição das identidades catalogadas para NPCs no modo offline.
8. Renomear cidade agora é limitado a uma vez por dono, inclusive após sucessão/reconquista; motor e UI ligados. Testar aparelho Android e trilha de testes; depois preparar novo AAB. Não publicar sem autorização.

## Acesso remoto nesta rodada
Em 04/11/2026 o CLI confirmou King's World Game10, referência wdmrdovkkrgzalnpqdxe, e SQL somente leitura funcionou. Após autorização explícita, o ensaio 67–72 foi revertido e conferido; depois as seis migrações foram aplicadas atomicamente. Smoke remoto com contas/mundos temporários foi revertido. Comparações preservaram contas, mundos, participantes, estados e recompensas; os corpos instalados de XP e entitlements correspondem ao pacote revisado. PostgREST confirmou catálogo e bloqueios de acesso público. Evidência: reports/cozy/collection-remote-verification.json. Substitui o bloqueio 403 anterior; não houve deploy de app/Edge, transação Play ou AAB.

## Limites da última validação
- Integração completa atualizada: PASS, 34 cenários, sem pular primeira visita nem navegador. Inclui convite entre dois jogadores mobile, cinco áreas, níveis e números autoritativos, cidades, contratação/designação/liberação de heróis, pesquisa, decisões, exploração, alianças, torres, histórico, leitura automática após encerramento e filas/cancelamento do Expresso. Substitui o resultado parcial anterior de 19 cenários.
- Navegador de coleção: PASS, escolha de rei/stats/equipamentos/brasão, recuperação da mesma coroação após falha de rede, loja, Premium, recibos, renomeação única persistida e recrutamento exato; larguras 320/390/430 conforme o cenário.
- Inventário: PASS, detalhes de arte/raridade/efeito/origem, navegação por teclado, categoria persistida, confirmação com Escape e retorno de foco. Prêmios têm data e horário e abrem o equipamento recebido. Compra com resposta lenta e resposta perdida após commit passou com PostgreSQL/PGlite real e falha de transporte simulada.
- Recuperação adicional: PASS, ponto permanente com falha antes/depois de salvar, falha na consulta de conferência e disputa entre abas. Navegador com relógio controlado testa timeout de 20 s na coleção e na coroação (stats, inventário e brasões), com recuperação sem perder o nome. O relógio simula a espera; as respostas de recuperação usam as APIs e SQL locais reais.
- Nickname global: PASS em API e navegador, formatos/tipos inválidos, duplicata sem distinguir caixa, origem externa recusada e edição pelo perfil. Nick enviado artificialmente na coroação é ignorado; nome atual reflete nos mundos ativos, histórico encerrado permanece estável. Rascunho de equipamentos/brasão preservado ao ir ao perfil, voltar e recarregar; removido ao confirmar a coroação. Revalidação conjunta: 34 cenários integrados, coleção mobile, oito cenários de identidade/concorrência, TypeScript e build local passaram.
- Ajustes de UX confirmados: recrutamento por unidade com custo total na mesma linha; primeira obra reconhecida no nível 1 do modelo que começa em zero; designação de herói fecha o seletor ao salvar; seletor de cidade escuro com contraste e altura de toque verificados; leitura automática de relatos não gera confirmação de sucesso.
- Os cenários usam Next local, motor real e PostgreSQL/PGlite com transporte REST de teste. Não acessam o Supabase remoto. Testes Play usam respostas Google simuladas.
- Aparelho físico, memória real de 2 GB, transação Play e anúncios continuam sem prova nesta rodada. Supabase agora tem prova real de SQL/PostgREST; isso não substitui teste do novo app em dois aparelhos.
- Build de produção local e suíte funcional atual passaram. Cache `.next-mvp-validation` está ignorado pelo Git; tentativa de remoção foi recusada pela revisão automática de segurança, sem contorno.

## Fechamento da rodada competitiva local
- PASS: suíte funcional, testes específicos de PvP/modo persistido, TypeScript, build e 36 cenários de integração. Após revisar a captura visual, corrigidas confirmações sem texto para capital, ataque, especialização e filas; teste cobre os 44 comandos. O fluxo competitivo HTTP/UI foi repetido isoladamente e passou.
- Pacotes exatos de ensaio/aplicação da 74 preparados e testados em PostgreSQL/PGlite, com comparação de dados anteriores e negação de RPC público. Migração 74 aplicada após autorização específica; publicação do app não executada. Smoke PostgreSQL/PostgREST real passou e todos os dados de teste foram revertidos.

## Migração 74 — verificação remota
- PASS: ensaio com rollback, aplicação atômica, criação competitiva/Cozy em transação revertida, recusa de modo inválido sem mundo órfão e bloqueio de troca de modo após início ou preparação. RPC privado confirmado pelo PostgreSQL e PostgREST reais.
- Os três mundos anteriores permanecem Cozy. Hashes de contas, mundos, jogadores, estados, carteiras, inventários e prêmios preservados; fixtures revertidas. Evidência: reports/cozy/competitive-remote-verification.json.
- Isso valida o banco e suas permissões. A interface e o motor competitivo continuam código local; não houve publicação, partida PvP remota, pagamento nem AAB.
