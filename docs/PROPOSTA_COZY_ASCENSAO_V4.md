# King's World — proposta de simplificação Cozy e Ascensão

**Data:** 18/11/2026. **Estado:** proposta completa para revisão do dono, antes da implementação.

Este documento reúne as confirmações desta conversa e recomendações para fechar as lacunas. Não significa que todas as recomendações já foram aprovadas. Não é autorização para programar, migrar mundos ou publicar. O pedido atual é estudar e preparar o texto.

Base lida: `regras novas.md`, `docs/REGRAS_NOVAS.md` e as decisões anteriores sobre reis, inventário e prêmios. As notas antigas de “hoje no código” não descrevem necessariamente o aplicativo atual.

## 1. O que o dono confirmou nesta conversa

- O jogo deve ser mais simples, acolhedor e menos competitivo.
- A atividade principal deve ser **explorar e atacar NPCs**, com menos preocupação em defender o reino.
- Ascender é a escolha de encerrar aquele reino e receber medalhas e recompensas. Quem não ascender pode continuar naquele mundo.
- A base externa de perfil, reis e inventário pode ser mantida; as recompensas serão reorganizadas.
- Primeiro fechar o design. A implementação fica para uma etapa posterior.

## 2. Resumo da proposta recomendada

Um mundo Cozy é persistente. Você começa pequeno, explora regiões, enfrenta NPCs quando quiser, cuida das cidades e toma decisões. Pode sair sem perder suas cidades por ausência. Ao alcançar 1.500 de influência, pode ascender e guardar seu reino na galeria, recebendo recompensas. Também pode continuar crescendo até 2.500 ou manter seu reino indefinidamente.

**Mudança fundamental proposta:** o fim é individual, pela ascensão; não existe encerramento obrigatório de todos os jogadores no mesmo dia no novo Cozy.

## 3. Mundo, duração e ritmo

- Mundo Cozy sem PvP, sem roubo entre jogadores e sem eliminação por ausência.
- Capacidade inicial proposta: 20 reinos ativos. Ascensões e abandonos liberam vagas; inatividade não expulsa ninguém automaticamente.
- Um jogador não controla dois reinos ativos no mesmo mundo.
- Normal: relógio normal. Expresso: as mesmas ações e pontos, com relógio ×4.
- 120 e 30 dias deixam de ser prazos de expulsão ou fechamento. São referências de duração para a progressão e o balanceamento.
- Não existe janela que o jogador possa perder para ascender. Não fica preso porque passou do dia 120 ou porque não abriu o app.
- Estações são ambientação, sem destruição, prazo de vitória ou perda de propriedade.
- Um mundo cheio informa isso no lobby. Não ocupa a cidade de um jogador ausente para admitir outro.
- Competitivo e temporadas antigas permanecem separados. Esta proposta não transforma automaticamente esses mundos.

## 4. A sessão de 5–10 minutos

1. Ver o que terminou e o que foi descoberto.
2. Recolher a produção de todas as cidades com um toque.
3. Escolher uma melhoria, recrutamento ou pesquisa útil.
4. Ler uma carta do Conselho ou um acontecimento local, se quiser.
5. Escolher uma exploração, coleta ou ataque e conferir sua chegada.
6. Fechar o jogo. As ordens continuam.

Não é necessário executar todas essas ações em toda visita. O aplicativo mostra uma prioridade e até duas alternativas. Se tudo está trabalhando, informa quando vale voltar. Atalhos abrem telas e prévias; não gastam recursos.

## 5. Ausência sem punição

- Ficar fora não reduz satisfação, não separa cidades e não mata rei ou herói no Cozy.
- Não há manutenção de tropas nem cobrança por estar offline.
- Obras, pesquisa, viagens e produção continuam.
- A produção acumulada não é descartada por deixar de colher. Não introduzir um depósito que transborda e desperdiça recursos durante a ausência nesta versão.
- A volta mostra um resumo curto, com resultados disponíveis. Cartas não respondidas não viram uma sequência de multas ou crises.
- Não há sequência diária obrigatória, prêmio perdido por login ou recuperação paga para voltar a jogar.

**Distinção importante:** uma expedição arriscada que o jogador confirmou pode ter baixas, inclusive se terminar com ele offline. Isso é consequência daquela escolha, não punição por ausência. Risco e possíveis perdas são mostrados antes do envio.

## 6. Explorar, atacar e anexar

### Explorar

- Viagem civil: gasta suprimentos e tempo, nunca tropas.
- Uma seleção de destino revela o caminho e uma faixa próxima ao chegar. Não exige tocar em cada hexágono.
- Antes do envio: pista do local, custo total, duração e horário de chegada.
- Se o destino pertence a uma área de recursos, uma exploração reconhece a área como unidade; não há um objetivo novo em cada hexágono.
- Revelar não concede posse nem inicia combate.

### Atacar

- Alvos Cozy: acampamentos, hordas, ruínas protegidas e cidades NPC/abandonadas. Nunca jogadores.
- Exército único do reino; não escolher quantidade, equipe ou tropas por cidade.
- Uma expedição militar por vez, contando ida, combate e retorno. Não duplicar o mesmo exército em duas batalhas.
- Prévia compara a força atual e informa o risco. Não anunciar uma porcentagem de sucesso se a fórmula real não a calcula.
- Combate resolvido na chegada, pelo servidor, com a mesma fórmula usada na prévia e revalidação das condições.
- O resultado chega em Relatos, com baixas, resistência restante e recursos encontrados. O saque entra na volta.
- Derrota não apaga todas as tropas, não transfere as cidades do jogador e não elimina seu reino Cozy. O limite de baixas será um parâmetro de balanceamento comum à prévia e à resolução.

### Anexar cidade

- Primeiro reconhecer, depois enfraquecer a resistência com ataques, depois anexar.
- O herói só é escolhido na anexação; nunca é reservado para o ataque inicial.
- Exige vaga entre as dez cidades e um herói previamente contratado e livre. O jogador escolhe o responsável na confirmação da anexação. A mudança de posse já registra a nomeação e ativa o bônus naquela cidade. Uma anexação em trânsito reserva o herói; se falhar antes da posse, ele volta a ficar livre.
- Sem herói, ainda é possível lutar e saquear.
- Só exibir **Fundar capital**, **Fundar cidade** ou **Conquistar cidade** se houver um herói já contratado, sem designação e sem reserva para outra ordem, além das condições do local e do limite de cidades. Ocultar a ação em todos os acessos quando faltar herói. Essa condição se aplica a cidades; as reservas de recursos seguem a seção 9.
- Repetir um ataque pode ser necessário. O resultado deixa claro se a cidade já pode ser anexada.
- A capital própria não precisa de sucessão territorial no Cozy, pois não é conquistada por NPCs. A regra competitiva continua em seu modo.

## 7. Para que serve Defesa sem criar ansiedade

Recomendação: manter encontros defensivos ocasionais, **não destrutivos**, como oportunidades secundárias de obter um resultado positivo.

- A força global responde automaticamente.
- Se o exército está numa expedição, o encontro defensivo espera o retorno. Não usa o mesmo poder duas vezes e não exige cancelar uma viagem.
- Vitória gera um resultado e um bônus/saque configurado.
- Se a força é insuficiente, não perde cidade, nível de prédio, recursos guardados, rei ou tropas por esse encontro automático.
- O grupo hostil continua disponível como alvo de uma expedição voluntária, para o jogador enfrentar depois. Encontros pendentes não se acumulam numa fila infinita: uma pendência por reino, sem prazo de expiração.
- O setor Defesa melhora fortificações para esses encontros e a proteção/recuperação das tropas em expedições. Não é uma segunda soma do mesmo poder de ataque.
- Sem alerta vermelho constante, contagem regressiva para perder a capital ou obrigação de entrar antes de uma hora específica.

Esta é uma recomendação nova para conciliar hordas com ausência segura. Não afirmar que era a regra anterior.

## 8. Cidades e seus cinco setores

Manter até dez cidades, cinco setores de 0 a 10 e infraestrutura de até 50 por cidade. Capital é a primeira cidade; as demais começam sem especialização. Tipo escolhido continua fixo e é preservado em uma conquista válida.

| Setor | Papel recomendado no novo Cozy |
|---|---|
| Administração | Melhorar a eficiência das obras da cidade: tempo/custo dentro de limites configurados. |
| Economia | Produzir materiais e suprimentos. Não produzir ouro. |
| Sociedade | Sustentar o bem-estar e o bônus de eficiência da cidade. Sem decadência por ausência. |
| Recrutamento | Aumentar vagas e melhorar custos de recrutamento do exército global. |
| Defesa | Melhorar fortificações e proteção das tropas, conforme a seção 7. |

- A tela mostra nível atual, efeito real e prévia do próximo nível.
- Uma obra ativa por cidade, com cidades diferentes construindo em paralelo. Os cinco setores evoluem de forma independente. O botão **Evoluir** vira **Adicionar à fila** quando a equipe local está ocupada. A confirmação exige saldo livre suficiente e vaga na fila. Cada card mostra o nível atual, a evolução em andamento ou a posição da obra agendada. O gasto é reservado ao confirmar; cada nível pontua ao terminar. Lotes de níveis continuam opcionais. Ver [estados dos cards e regras da fila](./EXPERIENCIA_COZY_V4.md#o-que-aparece-nos-cinco-cards-da-cidade).
- Satisfação muda por escolhas/eventos resolvidos, não porque o usuário deixou de abrir o app.
- Baixa satisfação pode retirar um bônus temporário; não destrói a produção-base nem causa secessão no Cozy.
- O nível de Sociedade melhora o bem-estar estável. Decisões acrescentam efeitos temporários que retornam ao valor estável ao terminar, sem gerar dívida de satisfação.
- Nada de simular desemprego, salários, população e cinco barras adicionais nesta versão.
- Colheita individual é possível, mas a ação principal recolhe todas as cidades. Recolher não gera influência extra.

## 9. Recursos e áreas

Manter ouro, materiais e suprimentos. Para simplificar a regra de gastos, a recomendação é chamar suprimentos de custo de **viagens**, incluindo exploração, ataque e coleta; não de manutenção militar.

- Ouro: heróis e pesquisa. Obtido em descobertas, expedições e reservas.
- Materiais: obras e tropas. Produção das cidades e reservas.
- Suprimentos: viagens. Produção das cidades.
- Não retirar o ouro existente ou reescrever carteiras como se o jogo não o tivesse.

**Recomendação para fechar a ambiguidade das áreas:** manter a base atual de posse exclusiva por área, sem acrescentar permissões compartilhadas de coleta nesta revisão. A cooperação ocorre por apoio e presentes. Isso preserva a última decisão anterior, apesar de o rascunho novo voltar a falar em áreas coletivas. Esta recomendação precisa da revisão do dono.

- Um marcador e um contorno por reserva, não um símbolo por hexágono.
- Explorar reconhece; anexar concede a área inteira; coletar retira recursos. Três verbos distintos.
- Esgotar a reserva não apaga o território.
- Como o mundo é persistente, sua geração de conteúdo precisa prever reservas renováveis e acampamentos NPC recorrentes. Não deixar ouro finito para sempre.
- Renovação não aparece em cima de cidade ou território de outro jogador, não remove uma posse e não libera influência repetida pelo mesmo marco.
- Deve continuar existindo uma fonte viável de ouro para cada reino, mesmo quando os outros já ocuparam as primeiras reservas. A IA deverá testar esse cenário, não presumir que haverá espaço suficiente.

## 10. Conselho e acontecimentos locais

- Na entrada do novo Cozy, escolher soberano, nomear gratuitamente os conselheiros e contratar o primeiro herói em ouro antes de escolher o terreno. Ele entra livre na corte e já conta para Governo. Na fundação, dar nome à capital e designar o responsável no próprio ato de criá-la. Ver o [fluxo da fundação](./EXPERIENCIA_COZY_V4.md#a-fundação-da-primeira-capital).
- Conselho trata assuntos do reino. Cidade trata efeitos menores e locais.
- Recomendação para o novo Cozy: a fundação disponibiliza a primeira audiência do Conselho, com opção viável e efeito visível. Ela ocupa a pendência normal, persiste se o jogador sair e pode esperar enquanto ele explora.
- Uma carta pendente de Conselho e uma situação pendente por cidade, sem prazo punitivo. Só uma nova pendência por ciclo de jogo; não empilhar uma carta por dia ausente.
- A carta fica até ser resolvida. Não desaparece no meio da escolha nem muda de resultado ao recarregar.
- Texto curto: cena, pedido e duas ou três opções.
- Selecionar opção mostra custos/resultados; um botão confirma. Ícones têm explicação ao toque.
- Há opções seguras e, ocasionalmente, arriscadas. Probabilidade verdadeira, custo gasto na falha e possíveis perdas ficam explícitos.
- Nenhuma carta aleatória tira cidade, mata rei ou consome itens permanentes sem escolha.
- Não há uma escolha sempre ótima: recursos, bem-estar e conveniência podem favorecer opções diferentes. Custo maior não compra automaticamente mais influência.
- Opções gratuitas úteis mantêm o jogo funcionando quando faltar recurso. Não oferecer pagar um reparo se o problema já foi resolvido.

## 11. Influência e Conquistas

Manter as cinco áreas da Coroa: Infraestrutura, Militar, Governo, Conselho e Conquistas, cada uma até 500; total até 2.500. Sociedade é setor de cidade. Legado é a galeria externa, não uma sexta área de influência.

- Infraestrutura: +1 por nível de setor, até 50 por cidade e 500 no reino.
- Governo: manter a estrutura de heróis e pesquisas. Dez heróis de até 30 pontos, quatro pesquisas de até 50, total 500.
- Militar: preparo desenvolvido, sem pontuar as tropas iniciais, mais marcos de vitórias PvE. Acampamentos repetidos podem dar recursos/XP limitado, mas não completar infinitamente o mesmo marco de influência.
- Conselho: reputação por cuidados e escolhas efetivas. Retirar fontes que dependem apenas de presença diária ou punem faltas. Não exigir responder diariamente para conservar pontos.
- Conquistas: manter a estrutura de seis marcos e duas Maravilhas. Incluir exploração e desafios pessoais; sem colocação contra jogadores como requisito.
- Manter a influência atual visível e registrar a maior influência atingida pelo reinado.
- A recomendação Cozy é retirar a barra fantasma comparativa do HUD principal. Mostrar seu progresso e a meta de 1.500, sem “deveria estar com X neste dia”. A referência por tempo pode continuar apenas nos mundos antigos/competitivos que já a usam.
- Não converter diretamente uma área legada chamada Sociedade para Conselho sem mapear os dados existentes.

Pesos internos e velocidade de aquisição ainda passam por balanceamento. A forma do sistema acima está proposta; não inventar uma fórmula nova escondida durante uma mudança de UI.

## 12. Aliança

- Manter limite de cinco membros como proposta inicial e os convites/pedidos existentes.
- Apoio é um bônus cooperativo, sem transferir tropas ou duplicar exército.
- Acrescentar presentes de materiais ou suprimentos; não transferir ouro, Gemas, itens ou XP.
- Proposta inicial de limite: um presente por destinatário por dia de jogo e até três recebidos por dia de jogo. Valores por pacote ficam na tabela de balanceamento.
- Presentes são uma transferência real, registrada uma vez. Não dão influência ou XP por circular recursos entre contas.
- Entrar/sair de aliança não apaga propriedades, itens ou influência pessoal. Não é necessário estar em aliança para ascender.
- Ranking não determina pagamentos no novo Cozy. Pode existir uma galeria social discreta, fora do fluxo obrigatório.

## 13. Ascensão voluntária

### Requisitos recomendados

- Reinado ativo e influência atual de pelo menos 1.500.
- Não exige dez cidades, possuir o centro do mapa, estar em aliança ou vencer uma corrida.
- O Portal é um marco global conhecido. A ação fica também em Conquistas, acessível de qualquer posição, sem anexar um caminho até o centro.
- Sem dia mínimo obrigatório e sem janela que expire. A marca de 1.500 abre o Rito da Travessia.

### Rito da Travessia

Proposta para o desafio final. Em Conquistas, o jogador vê três provas e escolhe duas. Cada uma pede uma demonstração curta de uma capacidade que o reino já desenvolveu. O quadro mostra o requisito e o andamento real. Os números abaixo são hipóteses para o teste de balanceamento.

| Prova | O que fazer | O que aparece antes de confirmar |
|---|---|---|
| **Abrir caminho** | Enviar o exército a um encontro PvE do rito e fazê-lo voltar. | Força do alvo, força disponível, suprimentos, chegada e retorno. O alvo tem uma faixa de dificuldade da prova, comum aos dois ritmos. Em derrota, o jogador pode reforçar o exército e tentar outra vez, ou escolher outra prova. |
| **Equipar a travessia** | Preparar um carregamento de materiais e suprimentos do reino. | Estoque antes e depois e conteúdo do carregamento. Adotar um custo fixo de prova para o mesmo modo de regras, com orçamento a calibrar. Reservas efetivadas valem uma vez. |
| **Reunir o Conselho** | Resolver uma audiência própria do rito e entregar seu resultado nas cidades indicadas. | Escolhas com efeito real, alcance e critérios de conclusão. A prova requer cidades com responsáveis e uma medida de estabilidade, com caminho para recuperá-la em Sociedade. |

Um jogador solo pode terminar com um reino pequeno. Cada combinação deve exigir esforço comparável, preservando o estilo escolhido. As ordens do rito respeitam as mesmas filas, recursos e exército do reino. Trocar de prova conserva o progresso válido já concluído. A confirmação de travessia fica disponível com duas provas concluídas e pelo menos 1.500 de influência atual. Qualquer queda de pontuação mostra o que falta; o pico e as provas permanecem registrados. O reino segue jogável enquanto isso.

### Escolha e confirmação

- Mostrar medalha, Gemas, item/raridade, XP final e o que será arquivado **antes** de confirmar.
- Botão “Ascender e receber”, seguido de uma confirmação única e clara de encerramento daquele reinado.
- Ficar no mundo é permitido. Não há expulsão, juros, perda do selo ou encerramento aos 120 dias.
- A medalha considera a maior influência atingida, desde que a influência atual ainda permita ascender. Uma batalha não apaga o mérito já registrado.
- Ao completar o rito, mostrar uma vista do reino, o resultado das duas provas, a medalha e o que o jogador leva. Confirmar o encerramento em ação própria. O retorno de uma expedição ou a assinatura de uma audiência só atualizam a prova.

### Depois de ascender

- Arquivar o reinado em leitura: rei, mundo, cidades, maior influência, datas, conquistas e recibo.
- Encerrar suas ordens, liberar o espaço ativo e tornar suas terras livres. Não criar cidades NPC de nível máximo prontas para farmar influência.
- A aparência antiga pode ficar na galeria; não precisa continuar ocupando o mapa jogável.
- Remover pedidos e apoios pendentes; devolver a terceiros apenas compromissos ainda não executados que comportem devolução pela regra original.
- Se era líder da aliança, transferir a liderança ao membro ativo mais antigo; empate por identificador estável. Sem membros, encerrar a aliança.
- Pode começar outro reinado, inclusive no mesmo mundo se houver vaga. Começa de novo no mapa, sem levar ouro, tropas, cidades ou território. Leva o rei e o inventário permanentes permitidos.

**Importante:** “continuar para sempre” vale para o reino que não ascendeu. Ascender encerra aquele reino de forma voluntária e irreversível, com arquivo preservado.

## 14. Medalhas e recompensas: proposta inicial concreta

Substituir posição no ranking por mérito pessoal. O patamar é a maior influência atingida naquele reinado; não é calculado comparando jogadores.

| Patamar | Medalha | Raridade do único equipamento |
|---|---|---|
| 1.500–1.799 | Bronze | Comum |
| 1.800–2.099 | Prata | Incomum |
| 2.100–2.499 | Ouro | Raro |
| 2.500 | Lendária | Épico |

- Até **um** equipamento por ascensão, nunca quatro. Raridade muda; quantidade não.
- Não repetir um item já possuído dentro da raridade enquanto houver outro disponível. Raridade completa usa a conversão atual de duplicata, apresentada na prévia.
- Medalhas repetidas acumulam contador ×2, ×3 etc. A galeria se reorganiza para vários itens.
- Sem prêmio exclusivo de primeiro jogador, sem bônus por ultrapassar amigo e sem vantagem por correr até o Portal.
- Proposta de Gemas para a primeira implementação: manter o valor-base atual de uma vitória, retirando bônus de colocação: **60 no Normal e 15 no Expresso**. Ambos os valores incluem a antiga parcela de participação; não somá-la outra vez. Não acrescentar novas Gemas por patamar nesta primeira revisão.
- Essa proporção preserva a referência de duração 120/30 e evita um bônus monetário inventado junto do novo design. Como ascensão não tem prazo fixo, o ganho por tempo real precisa ser testado antes de publicar; esses valores são configuração inicial, não balanceamento demonstrado.
- Abandonar não paga medalha, Gemas ou item de ascensão. XP de ações válidas já creditado não é apagado.
- Cada reinado paga uma vez. Um novo reinado tem outra identidade; repetir requisição, reinstalar ou trocar o rei selecionado no lobby não gera outro pagamento.

## 15. Reis, XP, itens, perfil e Premium

- Não há nível de conta. Cada rei tem seu próprio nível e XP.
- Nickname é da conta; nomes de personagens são identidades de NPCs/aparências, não substituem o nickname.
- Distribuição-base dos stats pertence ao rei; não realocar livremente. Pontos ganhos com níveis continuam conforme a regra existente.
- XP vem de ações úteis e marcos, com limites contra repetição trivial. O crédito pertence ao rei daquele reinado, não ao rei atualmente selecionado no lobby.
- Remover o bônus de XP por colocação no novo Cozy. Não pagar novamente na ascensão todo o XP que já foi creditado durante a jornada.
- Subir nível não dá Gemas nem equipamento automaticamente nesta revisão.
- Stats, equipamentos e seus limites atuais são preservados. Mudanças no perfil valem para o próximo reinado; não reescrevem o snapshot de um reinado ativo.
- Três itens escolhidos ao entrar, pertencentes ao inventário da conta. Perfil externo mostra os reis; o inventário mostra todos os itens. Perfil interno mostra o rei e os três itens daquele reinado.
- Ao ascender/abandonar, itens permanentes não são destruídos.
- Manter loja, pacotes de Gemas e produtos atuais. Sem season pass novo.
- Premium mantém até cinco reinos ativos, ausência de propaganda, criação com senha e opções visuais. Gratuito mantém um ativo. Arquivos de reinos ascendidos não consomem vaga ativa.
- Não vender influência, vitória, proteção contra ausência ou recuperação de castigos que este design retirou.

## 16. Interface: o que deve ficar fácil

O [mapa de telas, ações e frequência de uso](./EXPERIENCIA_COZY_V4.md#mapa-de-telas-ações-e-frequência-de-uso) detalha onde cada tarefa começa e termina, quais percursos contar no celular e quais pontos de dificuldade observar no teste humano.

- Lobby: continuar reino, criar/buscar mundo e ver duração como ritmo, não prazo de expulsão. Diferenciar arquivo de reino ativo.
- Coroa: mapa do próprio reino, recursos, colheita, próximo passo e cinco atalhos. Sem listas obrigatórias de tarefas diárias.
- Cidades abre a capital diretamente enquanto ela for a única cidade. Com várias, a lista oferece atalhos às decisões locais e preserva a posição ao voltar. Em Infraestrutura, o nível de um setor abre a mesma prévia de melhoria, com cidade, efeito, custo e duração.
- Militar: Recrutar e Expedições/Desafios como foco; defesa automática como informação secundária. Deixar evidente quando o exército está fora.
- Governo: heróis em slots e pesquisas separadas, sem seletor de expedição por equipe.
- Conselho/cidade: cena curta, duas ou três opções, ícones e uma confirmação.
- Mapa: leve, grade discreta, áreas grandes, névoa, seleção hexagonal e painel inferior compacto. Sem símbolos pequenos em todo terreno.
- Relatos reúne resultados datados e a vista **Em curso** para comparar ordens. O horário na Coroa abre diretamente essa vista. Uma descoberta anunciada abre o ponto revelado no mapa.
- Conquistas: progresso pessoal, Maravilhas, Ascensão e galeria. Sem usar a posição no ranking como principal objetivo.
- Informação contextual no cabeçalho. Tutorial na primeira visita; sem repetir explicações longas nas telas.
- Um único padrão de bolinha sinaliza novidades ainda não vistas no jogo inteiro. Abrir o acontecimento atualiza todos os atalhos que apontam para ele. Ver [comportamento por tela](./EXPERIENCIA_COZY_V4.md#uma-bolinha-para-novidades-no-jogo-inteiro).

## 17. Contrato para a IA de implementação, depois da aprovação

1. Ler a decisão final do dono sobre esta proposta e registrar qual versão será implementada. Não tratar toda recomendação deste rascunho como confirmação já dada.
2. Criar uma versão de regras para os novos mundos Cozy. Não aplicar comportamento destrutivo ou recompensas novas a temporadas antigas silenciosamente.
3. Preservar contas, reis, XP, inventário, compras e recibos existentes. Nada de reset geral ou reembolso inventado.
4. Distinguir **mundo persistente**, **reinado individual** e **arquivo de reinado**. O encerramento novo é por reinado, não por mundo.
5. Identidade e unicidade de recompensa devem incluir o reinado. A antiga chave mundo/jogador não pode pagar errado nem impedir todo reinado futuro no mesmo mundo.
6. Banco/servidor decide custos, combate, progresso, elegibilidade e pagamento. Interface só mostra as mesmas fontes e pede confirmação.
7. Ascensão precisa arquivar, creditar, liberar vagas/terras e ajustar compromissos de forma consistente, com repetição segura e sem apagar o histórico.
8. Resolver o significado dos cinco setores e da pontuação militar/Conselho antes de calibrar os números. Não maquiar influência no frontend.
9. Reaproveitar assets, componentes, pool de heróis, inventário e motor de combate. Não reconstruir todo o jogo ou inventar nova moeda.
10. Não publicar, aplicar migração remota ou gerar AAB apenas porque o documento foi escrito. Essas ações pertencem à autorização da etapa de implementação/release.

## 18. Critérios de aceite para a implementação futura

- Entrar após vários dias offline não remove cidade, nível, tropas ou rei por ausência.
- A primeira visita permite entender uma ação útil sem ler um manual.
- Explorar não causa combate; atacar não reserva herói; anexar escolhe um livre.
- Conferir o mapa e os atalhos com zero heróis, todos designados, último herói reservado e um livre. Somente o último cenário pode oferecer fundação ou conquista. Se a disponibilidade mudar com a prévia aberta, revalidar antes de gastar ou iniciar a ordem.
- Não há dois ataques usando o mesmo exército; a defesa secundária não exige cancelar uma viagem.
- Normal e Expresso concedem os mesmos pontos para a mesma ação.
- Todas as cinco áreas refletem níveis, tropas, pesquisas e marcos reais; sem pontuação fictícia.
- O mundo não acaba nem expulsa quem passou do tempo de referência.
- Ascender é possível após a meta, inclusive muito depois dos 120 dias. Releitura não duplica prêmio.
- A medalha e a raridade dependem do mérito pessoal; não da quantidade ou habilidade de adversários.
- Um segundo reinado no mesmo mundo não recebe recursos territoriais antigos nem é bloqueado pelo recibo do primeiro.
- Um jogador que nunca ascende conserva seu reino e pode continuar jogando.
- Ouro e objetivos PvE continuam disponíveis num mundo antigo e ocupado.
- Navegação, prévia, ajuda e tutorial nunca executam gastos automaticamente.
- Validar 320/390/430 px, retomada, sincronização, compras preservadas e concorrência no encerramento individual. Teste local não equivale a teste Android/Play ou a uma partida humana longa.

## 19. O que ainda exige revisão do dono

As confirmações estão na seção 1. As demais seções oferecem escolhas recomendadas para não deixar a IA futura decidir sozinha. As mudanças de maior impacto propostas são:

1. Mundo Cozy persistente, com Ascensão voluntária e proposta de Rito da Travessia após 1.500.
2. Hordas defensivas não destrutivas; riscos concentrados nas expedições voluntárias.
3. Reservas exclusivas preservadas, em vez das áreas coletivas do rascunho.
4. Medalha/raridade por influência pessoal e fim do bônus por colocação.
5. Retirar a comparação fantasma por dia do HUD Cozy.
6. Arquivar e liberar as terras ao ascender, permitindo começar outro reino sem herdar o anterior.

Após essa revisão, consolidar a versão aprovada em `docs/REGRAS_NOVAS.md` e substituir referências antigas contraditórias. Até lá, preservar o original e não iniciar implementação.
