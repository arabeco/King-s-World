# Conquistas, torres e Maravilhas

## Contrato atual

Conquistas é o nome atual de Legado. O objetivo continua em 1.500 de influência total, sem torre, posição, dia ou Maravilha obrigatórios.

| Frente | Função | Influência direta | Situação |
| --- | --- | --- | --- |
| Missões | Marcos do desenvolvimento do reino | Até 300 | Implementadas |
| Maravilhas | Grandes obras de cidades plenamente desenvolvidas | Até 120, duas construções reconhecidas | Implementadas; orientação de próxima cidade adicionada |
| Cooperação | Contribuições efetivamente utilizadas | Até 80 | Implementada |
| Torres | Reconhecimento, sintonia e benefícios opcionais do mundo | Zero | Reconhecimento, pactos, guardiões e defesa de hordas em pactos novos implementados localmente |

O teto da área continua 500. Visita a torre não avança missão de exploração, levantamento, volume coletado ou mérito cooperativo. Não existe uma missão indireta que obrigue usar torres para completar a pontuação.

## Maravilhas: preparar, investir, registrar

A preparação é o desenvolvimento já existente: cinco setores no nível 10. O painel escolhe a cidade sem Maravilha com maior desenvolvimento, informa os setores completos e os materiais faltantes e abre essa cidade na aba Decisões. Esse atalho não inicia obra nem reserva recursos.

A construção continua sendo o comando existente na cidade, pelo mesmo custo de materiais, sem novo tempo ou etapa paga. Após construir, o registro histórico do modelo novo permanece mesmo perdendo a cidade. Herança ou reconquista não é uma nova construção. O teto de reconhecimento pessoal é de duas Maravilhas; ele não significa duas no mundo nem impede outras obras. Obras acima desse teto não prometem pontos adicionais, e a cidade avisa isso antes da ação.

Transformar a construção instantânea em um projeto com etapas e prazo é uma proposta posterior, não está ativo nesta entrega.

## Torres: primeiro ciclo funcional

São seis distritos externos e um central, todos opcionais. A arte central é diferente; não concede pontuação ou bônus especial. As localizações são públicas no mapa, mas conhecer a posição não equivale a concluir o reconhecimento.

1. O jogador escolhe uma torre em Conquistas ou em seu distrito no mapa.
2. O servidor calcula suprimentos e duração pelas fórmulas de exploração existentes, incluindo ritmo da temporada e modificadores existentes.
3. O envio usa a fila única de exploração. Uma expedição em andamento impede outra exploração.
4. Na chegada, o servidor grava uma visita única por torre, com o horário de chegada, e emite um relato.
5. A visita permanece ao recarregar. Repetir a mesma ordem usa os recibos existentes; enviar uma nova visita para uma torre reconhecida é rejeitado.

O registro fica em `state.sanctuaryVisits`; a ordem usa `kind: explore` com `sanctuaryId`. Não altera `state.explored`, reservas, reivindicações, pontuação ou cooperação. Assim, visitar uma torre não gera ouro de uma ruína que eventualmente existisse no local antes de o distrito ser reservado. Cidades antigas nesses distritos continuam preservadas. O custo/tempo mostrado na interface vem da mesma prévia do motor.

Armazenamento usa o JSON autoritativo e CAS já existentes; sem nova tabela ou migração SQL. Esta implementação local não equivale a publicar a API.

## Segundo ciclo ativo: sintonia solo ou em aliança

Depois de reconhecer uma torre, o reino pode escolher um pacto solo. O líder pode escolher um pacto da aliança; membros atuais que reconheceram a mesma torre podem contribuir. Todos os membros atuais recebem o benefício coletivo, incluindo quem entrou depois, mas só os contribuintes possuem recibo de participação. Esses recibos não pontuam Conquistas.

Cada escopo (reino ou aliança) mantém um pacto pendente ou ativo por vez. Solo e aliança são escopos distintos. Não há monopólio global: outros reinos e alianças podem usar a mesma torre. A central e as seis externas seguem o mesmo contrato.

As duas famílias funcionais reaproveitam o catálogo existente de projetos: defesa (600 materiais + 400 suprimentos) ou abastecimento (500 materiais + 100 ouro), com +10% por até 7 dias de jogo, limitado ao fim da temporada. Os valores são provisórios para exercitar a mecânica, não uma nova calibração aprovada. As seis especialidades diferentes de torre continuam uma proposta.

- **Reserva:** contribuir desconta somente a quantidade válida até a meta restante. Nos pactos novos, completar as metas prepara os guardiões; ainda não ativa bônus nem cria mérito cooperativo.
- **Conclusão:** nos pactos novos, superar os guardiões ativa o benefício e transforma a reserva em contribuição utilizada. O servidor grava o recibo uma vez para todos os contribuintes na mesma operação. Pactos antigos, sem campo de guardião, preservam a conclusão na última meta.
- **Não empilhar:** defesa e abastecimento usam o maior bônus ativo de sua família entre projetos de aliança e sintonias. Dois efeitos de 10% não se tornam 20% ou 21%.
- **Prazo real:** produção offline divide o intervalo no início e fim do benefício. Depois do prazo o bônus é zero, mesmo sem abrir o app durante o período.
- **Saída:** sair da aliança remove imediatamente o acesso ao benefício daquele grupo. Um pacto solo continua pertencendo ao reino. Participação já utilizada permanece no histórico.
- **Cancelamento:** o dono solo ou líder da aliança pode cancelar antes da conclusão. Cada reserva é devolvida uma única vez, inclusive para ex-membros.
- **Dissolução e encerramento:** dissolver a aliança cancela seus pactos pendentes. O fim da temporada devolve reservas de pactos ainda incompletos. Um benefício já ativado consumiu seus recursos e não dá devolução.
- **Autoridade:** id de aliança, custos, metas, valores e prazo vêm do servidor. O cliente envia somente a intenção de iniciar/contribuir/cancelar. CAS e recibos protegem a concorrência.

Dados opcionais: `shared.sanctuaryPacts`, `state.sanctuaryBenefits` e `state.sanctuaryPactReceipts`. Não se usa `progression.feats.projects` para esse crédito. Nenhuma tabela ou migração SQL nova foi necessária.

## Terceiro ciclo ativo: guardiões

Todos os pactos criados pelo servidor a partir desta revisão recebem `guardian`. Não existe opção enviada pelo cliente para dispensar o combate. Pactos anteriores, sem esse campo, mantêm o funcionamento anterior; não ganham um novo requisito retroativo.

1. O poder do guardião fica registrado ao iniciar o pacto. Usa provisoriamente a faixa da próxima horda mundial, igual para torres externas e central. Não muda silenciosamente enquanto o reino prepara suas reservas.
2. Com as metas completas, um reino reconhecido envia seu próprio exército. Na aliança, qualquer membro atual que reconheceu a torre pode ser o combatente. A contribuição continua cooperativa; forças de vários exércitos não são somadas neste ciclo.
3. Enviar usa o custo de suprimentos e o tempo de viagem já calculados pela exploração. Ocupa a fila ofensiva normal. Só existe uma tentativa pendente por pacto.
4. A chegada compara o exército real do combatente com o guardião. Reutiliza confronto determinístico e perdas do PvE atual: 6% na vitória, 20% na derrota. Não é uma nova calibração de combate.
5. Vitória ativa o benefício a partir da chegada, pelo prazo existente. Não dá saque, território, missão, contagem de hordas ou influência por vitória. As perdas reais podem reduzir a capacidade Militar, como em outro combate.
6. Derrota deixa as reservas intactas. Pode-se preparar outra tentativa, pagando outro envio, ou cancelar o pacto para devolver as reservas. Tropas perdidas e suprimentos de envio não são devolvidos.
7. Se o pacto foi cancelado ou o combatente deixou a aliança antes da chegada, a tentativa termina sem confronto nem perdas. O custo de envio já foi utilizado. A aliança pode escolher outro combatente após essa tentativa encerrar.
8. A chegada precisa ocorrer estritamente antes do fim da temporada, para não consumir reservas num benefício de duração zero.

O confronto não causa dano adicional às cidades, não conquista o distrito e não altera o mapa. As hordas mundiais comuns continuam podendo atingir o reino pelas próprias regras, inclusive enquanto uma expedição está em viagem.

Ordens de guardiões que chegam no mesmo instante de uma horda são concluídas globalmente antes da horda de qualquer reino. Isso evita que a ordenação das contas decida quem recebeu o bônus. Há prova de API/SQL com o combatente antes e depois do beneficiário na ordenação.

## Ainda proposto

Manutenção/renovação paga da sintonia e especialidades adicionais de pesquisa/exploração/obras não estão ativas. A defesa de hordas das sintonias novas está descrita no quarto ciclo abaixo. O renderer, distribuição territorial e geração definitiva do mapa ficam por último, conforme a preferência do usuário.

## Verificações

`simulations/test-cozy-sanctuaries.mjs` cobre sete cenários: prévia em clássico/expresso, custo e chegada, reconhecimento sem influência, repetição, bloqueios, compatibilidade de cidades/modelo antigos, plano de Maravilha e teto de duas construções. A integração acrescenta persistência via API/SQL, recibo duplicado e envio pelo painel em 360 px.

Validação desta entrega: suíte local passou, incluindo os sete cenários novos; integração passou nos 26 cenários; mapa/navegação e build com tipos passaram. Captura final do reconhecimento em 360 px inspecionada após carregamento das artes. Sem publicação, teste nativo, calibração de valores ou mudança da condição de vitória.

Verificação do segundo ciclo: nove cenários novos de pactos e um de sincronização da expiração. A integração exercita financiamento por dois jogadores, recibos concorrentes, conclusão atômica, saída, devolução única e o fluxo móvel de iniciar, reservar, confirmar/manter cancelamento e ativar o benefício. Naquele segundo ciclo, guardiões ainda não estavam ativos; foram implementados no terceiro ciclo descrito acima.

Resultado do segundo ciclo: suíte local completa, nove cenários de pactos e treze de sincronização passaram. A integração passou nos 27 cenários; mapa/navegação e build com tipos passaram. Captura final do pacto ativo em 360 px foi inspecionada. Não houve publicação, AAB, teste nativo ou balanceamento final.

Verificação do terceiro ciclo: seis cenários de guardiões no motor, compatibilidade dos pactos anteriores, chegada simultânea com horda em ambas as ordenações de contas, recibo de envio repetido e ativação real pelo fluxo móvel. Não houve alteração no renderer ou geração do mapa.


## Quarto ciclo: hordas durante a sintonia

Pactos novos gravam `raids.version = 1`. Na ativação, são associadas somente ondas do calendário existente do mundo, com as forças existentes, que cheguem **depois** da ativação e **antes** do prazo final do benefício. Ativação ou expiração exatamente no instante da onda não cria uma emboscada. Sem onda nesse intervalo, o painel informa que não há horda prevista. Pactos antigos sem essa versão não recebem ameaças retroativas.

- O reino responsável, ou membros atuais da aliança, pode confirmar apoio enquanto a onda é futura. Não é uma viagem: não usa fila de ordens, não desloca tropas nem custa recursos.
- O poder fica registrado com o mesmo `supportOffer` da ajuda existente aos aliados. Usa o mesmo `supportSentAt` e o mesmo intervalo de um dia de jogo. O cliente não escolhe o poder. Um reino só pode confirmar apoio para **uma torre por onda**, inclusive se trocar de aliança. Apoio já confirmado permanece válido após sair; não se transfere para outra torre.
- No instante do ataque, soma-se a defesa confirmada. Defesa maior ou igual à horda preserva o bônus pelo prazo original. Derrota grava `endedAt` e encerra somente o benefício daquele pacto; não devolve recursos consumidos, não apaga o reconhecimento nem interfere na reserva territorial.
- Este encontro não mata tropas, não danifica cidades, não muda satisfação e não concede influência, saque, missão de horda ou crédito de cooperação. A horda normal do reino continua independente, com suas perdas e efeitos já existentes.
- A resolução da torre precede o uso do bônus na horda normal do mesmo instante, para todos os jogadores. A perda de um bônus de defesa pode mudar a defesa do reino; outro bônus válido da mesma família continua seguindo a regra do maior, sem soma.
- Bônus de suprimentos termina no instante exato da derrota, inclusive em liquidação offline longa e para quem consulta depois. O prazo original fica preservado no histórico; a duração efetiva é o menor entre esse prazo e `endedAt`.
- Resultado e destinatários são registrados uma vez. Membros presentes na resolução e reinos que confirmaram apoio recebem o relato; entrar depois não cria participação histórica. Se a aliança deixou de existir, o encontro é encerrado sem vitória ou derrota e sem crédito.

Coroa sinaliza a ameaça em Conquistas. O botão de alerta de Conquistas abre o pacto ameaçado e leva à defesa. Aliança também permite confirmar apoio diretamente. A interface usa PNGs, poder, prazo e botão de confirmação; consequências e lista de participantes ficam em detalhes. Vitória/derrota permanecem visíveis no resultado, e uma sintonia perdida pode ser preparada de novo pelos custos normais existentes.

Implementação somente no motor/API/interface locais, usando os snapshots JSON e os recibos/CAS existentes. Sem migração nova, chamada ao Supabase, geração de terreno ou calibração numérica. Os valores de ondas, oferta de apoio, intervalo, projetos e duração não foram recalibrados.
