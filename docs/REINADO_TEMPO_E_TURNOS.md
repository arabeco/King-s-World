# Relógio e turnos do Reinado

Jogar sem conta abre a campanha local em turnos. O relógio começa no Dia 1 às 00:00. O botão +8 h avança para 08:00, depois 16:00 e depois Dia 2 às 00:00. Fechar o app, esperar ou recarregar não produz avanços automáticos.

O avanço usa o motor existente. Processa produção, consumo, crescimento, satisfação, recargas, novas pessoas e viagens. Uma expedição que chega durante o turno aguarda a decisão do jogador. O turno seguinte pode concluir o retorno.

Campanhas locais antigas conservam o progresso e passam a aguardar o botão. Se já tinham horas acumuladas, o relógio continua a partir daquele ponto. A campanha ligada à conta e o Vale compartilhado usam tempo real.

No online, a hora é a hora local do aparelho. Dia 1 corresponde à data em que o reino começou. A passagem para Dia 2 ocorre na meia-noite local seguinte. A origem do calendário é persistida em startedAt, independentemente do limite de produção acumulada durante ausências longas.

O botão +8 h só é exposto quando a campanha é local e não há mundo compartilhado ou cooperação ativa. O motor compartilhado normaliza turnBased para falso. Não foi criado comando remoto para simular turnos.

## Arquivos

| Arquivo em native-app/prototype | Função |
| --- | --- |
| campaign.ts | startedAt, turnBased, pausa e simulação de oito horas |
| realmTime.ts | Dia e hora em cada modo |
| RealmClock.tsx | Cabeçalho e botão de avanço |
| ResourceMark.tsx | Relógio nas telas que mostram recursos |
| Imperio.tsx | Migração local e disponibilidade do botão |
| valeEconomy.ts | Tempo real obrigatório no mundo compartilhado |
| city-directory.css | Layout em telas estreitas |

## Conferência

Abra Jogar sem conta, clique três vezes em +8 h e confirme Dia 2, 00:00. Reabra depois de uma ausência e confira que o estoque e o relógio ficaram iguais. Abra Militar para verificar chegadas e retorno após os turnos.

No mundo compartilhado, confira o horário real e a ausência de +8 h. A contagem do dia deve manter a origem mesmo depois de uma ausência longa.

~~~sh
node simulations/verificar-turnos.mjs
node simulations/verificar-turnos-ui.mjs
node simulations/test-vale-pilot.mjs
node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:6262 reports/kw-turnos/online --candidata --aab-local --cozy
npm run typecheck
~~~

Esta atualização está sendo empacotada como 1.1.15, código 33, preservando com.kingsworld.app. Os artefatos anteriores 1.1.14 não contêm o botão de turnos.
