# King's World: regras novas

> **Fonte de verdade das regras.** Se `REGRAS_DO_JOGO.md`, `BALANCEAMENTO-REIS-ITENS-MVP.md` ou o código contradisserem este arquivo, vale este. Itens sem [x] e "Perguntas em aberto" ainda não estão decididos: não invente regra para eles.

A direção de produto abaixo vale para os novos mundos. As seções que descrevem temporadas registram o funcionamento das partidas de temporada. A lista de progresso acompanha as decisões, e a validação registra o que passou em teste.

## Direção de produto atual

**O produto terá dois tipos de mundo perpétuo, com um único ritmo.** Cozy é a entrada padrão. Nele, jogadores exploram, cuidam das cidades, enfrentam NPCs e cooperam com vizinhos, sem PvP. No Competitivo, jogadores também podem disputar território entre si. O mundo continua aberto. A Ascensão é opcional e encerra o reinado de quem a escolhe. Quem preferir pode continuar jogando e buscar 2.500 de Glória. No Cozy, a ausência não deve custar uma cidade nem a vaga no mundo.

**Mundos habitados e trocas entre jogadores** são prioridades. Na Aliança, dois reinos ativos podem propor uma troca de materiais por suprimentos, ou o contrário. Cada lado escolhe entre os pacotes de 50 e 100. Quem fez a proposta pode cancelar. Quem recebe pode aceitar ou recusar. Cada reino pode ter uma proposta enviada em aberto por vez. Ela expira em 24 horas reais. O saldo dos dois lados é conferido na aceitação, e a operação transfere os recursos de uma só vez e registra dois recibos. A troca não rende Glória nem XP. Esses limites são a base do primeiro teste. O lobby oferece **Entrar num mundo** e sugere o Cozy perpétuo no ritmo normal, sem senha e com vaga que tiver mais jogadores.

**Abertura de mundos públicos.** Começar com um Cozy público. Depois, a equipe abre outro Cozy público quando todos os abertos estiverem lotados, usando a capacidade configurada de cada mundo. O lobby indica lotação e permite atualizar as vagas. Ascender libera uma vaga no fluxo existente. Tempo sem jogar não libera vaga. A migração 85 mantém os novos Cozy normais fora da lista pública até a equipe listar um mundo pelo RPC `kw_cozy_open_public_world`, usando o UUID do mundo. O primeiro Competitivo perpétuo fica para depois de fechar o Cozy.

**Escopo.** Clássico, Expresso e Sobrevivência ficam fora da escolha principal. As temporadas existentes seguem as regras de origem. O Competitivo disponível no código ainda usa temporadas. A criação e a Ascensão no Competitivo perpétuo precisam de implementação própria. [Proposta Cozy e Ascensão](./PROPOSTA_COZY_ASCENSAO_V4.md)

### Competitivo perpétuo

**Disputa territorial.** Colônias e reservas podem mudar de dono em combate. A capital também pode ser conquistada enquanto o defensor tiver outra cidade e puder escolher uma nova sede. A última cidade pode sofrer saque e dano, mas fica com o jogador como base de reconstrução.

**Aviso e recuperação.** Ataques avisam quando chegam. Depois de um saque, a cidade tem uma trégua contra todos os atacantes. A duração da trégua e os limites de saque e dano precisam ser medidos para garantir que a reconstrução seja viável.

**Primeiros cenários de balanceamento.** Simular um veterano contra um recém-chegado e uma aliança contra um jogador sozinho. Medir o tempo de reação, o que cada lado perde e se o defensor consegue voltar a disputar uma reserva ou colônia.

- [x] **Conquista e proteção da última cidade.** No teste local do motor, depois de 365 dias, um ataque transferiu uma capital e a reserva vinculada. O defensor escolheu outra sede. A última cidade sofreu saque e dano, mas ficou com o defensor, que pôde continuar jogando. A disputa direta por uma reserva terá teste próprio. [Teste de combate](../simulations/test-player-combat.mjs)
- [x] **Primeira calibragem de trégua e moral.** Uma vitória do atacante abre uma trégua de 24 horas reais naquela cidade, válida contra qualquer atacante e mantida se ela mudar de dono. Uma investida que chega durante a trégua volta sem combate e mantém o custo da viagem. Um saque derruba até 8 pontos de satisfação, com piso de 35% para essa perda. Uma cidade conquistada começa com 35% de satisfação e 40% de lealdade.
- [x] **Simular veterano e ataque coordenado contra um recém-chegado.** Numa capital com Fábrica e Quartel nível 1, a primeira investida tirou 25 pontos de integridade, um nível de cada prédio, 14 de ouro e três milicianos. A segunda investida chegou junto e foi barrada. Em 8h30 havia uma opção de reparo que restaurou a integridade a 100%. O defensor recuperou a Fábrica e recrutou mais cinco milicianos dentro da trégua. O cenário usou forças preparadas no motor e mediu a recuperação inicial. A resistência a saques repetidos e a volta à disputa territorial seguem em aberto. [Simulação](../simulations/test-player-combat.mjs)
- [x] **Simular uma semana sob saques repetidos.** No mesmo cenário, o atacante voltou no primeiro horário permitido por sete saques ao todo. Com uma visita defensiva por dia após os primeiros ataques, reparos e caravanas, a capital terminou com 100% de integridade, 35% de satisfação, 510 de ouro e cerca de 3.327 materiais. Havia saldo para contratar um herói e pagar os materiais de outra colônia. A retomada de território e a recuperação de quem passa dias fora continuam por testar. [Simulação](../simulations/test-player-combat.mjs)

### Validação do Cozy

- [x] **Entrar num mundo antigo com reservas próximas ocupadas.** Na simulação local do ritmo normal, um jogador entrou no dia 366 com o saldo inicial. Fundou a capital perto de dois vizinhos cujas reservas cobriam todo o ouro e os materiais num raio de quatro hexágonos. A caravana converteu 60 suprimentos em 150 de ouro em 12 horas. Com esse ouro, o jogador contratou o herói e fundou a segunda cidade 23 horas após entrar, no percurso simulado. As reservas mantiveram o saldo e o dono. O fluxo de entrada tardia também passou em teste local de banco. [Simulação](../simulations/test-cozy-crowded-entry.mjs)
- [x] **Chegar a 2.500 de Glória com dedicação no Cozy perpétuo.** Os seis mapas simulados chegaram ao teto com uma visita por dia, tanto com até quatro ações quanto com até 12 por visita. [Medição no Cozy perpétuo](#medição-no-cozy-perpétuo)
- [x] **Reaproveitar a vaga que a Ascensão libera.** No teste local pela API, um Cozy público cheio voltou a ter uma vaga assim que o Rito foi concluído. Entre duas tentativas simultâneas, uma pessoa entrou sem senha, com o saldo inicial e zero Glória. O mundo permaneceu ativo, o vizinho manteve a capital e o reinado que ascendeu ficou arquivado uma única vez. Enquanto a vaga estava livre, a abertura de outro Cozy público foi recusada. [Teste](../simulations/test-cozy-ascension-vacancy.mjs)
- [x] **Voltar após um ano de ausência.** Na simulação do ritmo normal, o jogador voltou após 365 dias com duas cidades, a mesma satisfação, soberano, herói, tropas e cartas pendentes. Duas obras, uma pesquisa, uma exploração e duas caravanas terminaram durante a ausência. A produção ficou acumulada e o jogador pôde iniciar outra obra ao voltar. No teste local de banco, um participante inscrito há um ano manteve a vaga em um mundo cheio. [Simulação do retorno](../simulations/test-cozy-crowded-entry.mjs) · [Teste de vagas](../simulations/test-cozy-public-worlds.mjs)
- [x] **Entender e abrir os resultados na volta.** No navegador local, a Coroa contou quatro ordens concluídas após uma obra, pesquisa, exploração e caravana. O atalho abriu o relato mais recente, marcou sua leitura individual e deixou a descoberta disponível para abrir no mapa. O resumo coube em 320, 390 e 430 px. [Teste de retorno](../simulations/test-cozy-ascension-vacancy.mjs)
- [x] **Mostrar o Cozy público no lobby móvel.** O lobby mostra lotação enquanto o mundo está cheio. Após a Ascensão liberar uma vaga, **Atualizar vagas** volta a oferecer **Entrar num mundo**. A tela de criação do Cozy mostra um único ritmo. [Teste do lobby](../simulations/test-cozy-ascension-vacancy.mjs)
- [x] **Simplificar o menu do reino.** O nome do mundo no topo abre um painel com o dia, a última sincronização, ajuda e volta ao lobby. Os equipamentos ficam no perfil do reinado. O teste local conferiu o menu em 320, 390 e 430 px. [Teste do menu](../simulations/test-cozy-ascension-vacancy.mjs)
- [x] **Combinar o setor da capital.** No Cozy perpétuo com os prédios novos, a fundação oferece seis setores fixos e uma região sugerida. Quem entra no mesmo mundo pode escolher o mesmo setor para começar perto. O servidor volta a conferir o terreno livre e a distância entre cidades antes de fundar. Duas contas fundaram no mesmo setor, em terrenos distintos, no teste local. [Teste da fundação](../simulations/test-cozy-ascension-vacancy.mjs)

A validação acima é local. A experiência com jogadores em mundos habitados e a execução em Android físico ainda precisam ser medidas.

## Progresso

- [x] 1. Visão e pilares
- [x] 2. Loop diário
- [x] 3. Calendário perpétuo e fases das temporadas existentes
- [x] 4. Influência (as 5 áreas)
- [x] 5. Cidades e setores
- [x] 6. Exército e recrutamento
- [x] 7. Hordas e defesa
- [x] 8. Mapa e exploração
- [x] 9. Recursos e economia
- [x] 10. Heróis, especialistas e diplomatas
- [x] 11. Pesquisas
- [x] 12. Senado e decisões
- [x] 13. Aliança e cooperação
- [x] 14. Fim da temporada e Êxodo
- [x] 15. Cosméticos, Selo de Vitória e Hall da Fama
- [x] 16. Expresso fora da escolha de novos mundos Cozy
- [x] 17. O que sai do modelo atual
- [x] 18. Áreas de recursos coletivas
- [x] 19. A Coroa: os 5 cards do centro do reino
- [x] 20. Elementos cozy
- [x] 21. Telas, cidades e prédios (20/11)

---

## 1. Visão e pilares

**Decisão:** Um jogo cozy de estratégia por temporada, em que um reino cooperativo segura as hordas de NPCs e, no fim, cruza o Portal Central. Os 8 pilares da seção 9 valem como estão.

**Notas:**
- Coop PvE, sem PvP tóxico. Alianças cooperam e defendem contra hordas e eventos do mundo.
- PvP é uma chave por mundo: ligada, o mundo vira competitivo (ver Modos).
- Exército universal na Coroa, recrutado pelo Card Militar em lotes, sem mover tropas pelo mapa.
- Infraestrutura limpa nas cidades: subir setores, sem microgerenciamento de prédios.
- Defesa sem deslocamento: a horda é resolvida pelo poder global do exército, com relatório.
- Mapa por áreas e cores: amarelo ao anexar, verde ao dominar.
- Exploração passiva: clica para revelar e o tempo avança.
- Pesquisas independentes, com aba própria. O Sábio acelera.
- Influência de 0 a 2500, dividida em 5 áreas de 0 a 500.
- O Legado guarda os reinados que concluíram a Ascensão voluntária. As temporadas existentes mantêm o Êxodo e o Portal.

## 2. Loop diário

**Decisão:** Abre o jogo, lê o relatório do dia (o que aconteceu no reino e nas hordas), faz uma ou duas ações (subir um setor, recrutar um lote, tomar uma decisão do Senado), marca um ponto do mapa para explorar, revela e confere se o ponto mostrou o que ele queria. Depois fecha.

**Notas:**
- Explorar não é opcional: o jogador quer ver se a revelação bateu com o que ele marcou.
- O que ele vê antes de revelar (pista ou nada) vai para o item 8 (mapa).
- Base: 5 a 10 minutos.
- Opcional, para quem quer uns 30 minutos: customizar as cidades e os cards de ações da cidade (a definir depois). Nada disso é obrigatório.

## 3. Calendário perpétuo e fases das temporadas existentes

**Cozy perpétuo.** Um dia de jogo equivale a um dia real. O calendário segue enquanto o mundo estiver ativo. A Ascensão é voluntária e encerra apenas o reinado que a escolheu.

**Temporadas existentes.** O Clássico de 120 dias usa as fases Primavera, Verão, Outono e Inverno. A Coroa e o mapa mostram a fase atual. O Êxodo dura do dia 91 ao 120 e oferece a travessia do Portal conforme as regras da temporada.

## 4. Influência (as 5 áreas)

**Decisão:** Cinco áreas de 0 a 500 cada, total 2500: Infraestrutura, Governo, Militar, Sociedade e Legado.

**Base atual de balanceamento.** As fontes abaixo valem nas temporadas cozy novas, tanto no Clássico quanto no Expresso. O teto de cada área é 500.

| Área | Fonte | Pontos atuais |
| --- | --- | --- |
| Infraestrutura | Fábrica | 50/3 por nível. O jogo arredonda a soma do reino para o inteiro mais próximo. Uma Fábrica nível 3 dá 50. Dez dão 500. |
| Militar | Preparo | Conta o poder atual do exército e dos Quartéis acima da base inicial. Os primeiros 50 de poder excedente dão 1 ponto a cada 5. Depois, cada 90 adicionais dão 1 ponto. Teto de 300. |
| Militar | Missões vencidas | As primeiras seis vitórias rendem 33, 33, 34, 33, 33 e 34 pontos, nessa ordem. Teto de 200. |
| Governo | Heróis | 30 por herói no elenco, inclusive na reserva. Até 300 com dez heróis. |
| Governo | Pesquisas | 10 por nível concluído. Até 90 com os nove níveis atuais. |
| Governo | Palácios | 3, 7 ou 11 pontos por cidade nos níveis 1, 2 ou 3. Até 110. |
| Sociedade | Decretos elegíveis | 8 de mérito por decreto, até 160. |
| Sociedade | Cuidados locais elegíveis | 6 de mérito com uma cidade, até 140. Cada cidade pode contar uma vez por bloco de seis dias de jogo. |
| Sociedade | Constância | 4 de mérito por cidade a cada seis dias de jogo após um cuidado elegível, enquanto ela mantiver 60% ou mais de satisfação e sem dívida por dano provocado. Até 200. |
| Legado | Monumentos | 100 por Monumento construído, até dois. |
| Legado | Capítulos do Livro do Reino | 100 ao resgatar Crescimento e 150 ao resgatar Glória. |
| Legado | Templos | 1, 3 ou 5 pontos por cidade nos níveis 1, 2 ou 3. Até 50. |
| Legado | Rito da Travessia | Até 50 ao atravessar depois de concluir um rito, respeitando o teto da área. |

- O mérito por cuidado local é dividido pela raiz quadrada do número de cidades, arredondado para baixo, com mínimo de 1 por crédito elegível. A pontuação de Sociedade é o mérito multiplicado pela estabilidade média. Cada cidade contribui com 0% de estabilidade até 35% de satisfação, 100% com 70% ou mais e um valor proporcional no intervalo.
- As cinco áreas podem atingir **500** e somar **2.500**. O Portal continua exigindo **1.500**. Templos permitem chegar a 500 de Legado antes do Portal. O rito pode completar os pontos de Legado que faltarem, até 50.
- **Meta de excelência.** Os 2.500 devem ser possíveis com dedicação ao longo da temporada, ou com uma execução excelente e alguma sorte. O mapa e o resultado das missões afetam o ritmo.
- Uma refeição comunitária ou a partilha da colheita podem contar como cuidado local mesmo com satisfação cheia. Os limites de mérito por cidade e período continuam valendo.
- A Praça ajuda a proteger a satisfação e o Quartel conta pelo preparo militar. As metas individuais do Livro rendem materiais. Exploração, coleta e apoio a aliados não somam pontos diretos de Legado nesse modelo.

## 5. Cidades e setores

> **Os setores foram substituídos pelos 5 prédios do item 21.** Continua valendo: capital mais 9 colônias, no máximo 10 cidades, e cada cidade nova custa mais.

**Decisão.** Capital e até nove colônias. Cada cidade dos novos mundos Cozy tem Fábrica, Quartel, Palácio, Praça e Templo, todos do nível 0 ao 3. As cinco construções no nível 3 liberam o Monumento.

- O Palácio fica dentro da cidade e reforça o trabalho de quem a governa. O Conselho fica em Sociedade e trata de decisões do reino.
- O Quartel aumenta a capacidade do exército e soma poder à defesa. Essa defesa contribui para o preparo militar. O Templo protege a lealdade.
- O Monumento fica na própria cidade. A pontuação de cada prédio está no [item 4](#4-influência-as-5-áreas).

## 6. Exército e recrutamento

**Decisão:** O exército fica na Coroa. Recruta pelo Card Militar, em lotes (+1, +5, máximo). Não anda pelo mapa.

**Notas:**
- Tipos de tropa: já tem a base. Conferir no código, depois.
- O card Militar, na Coroa, recruta cada tipo de tropa disponível, no nível de pesquisa atual (item 19).
- Subir o Recrutamento nas cidades dá bônus ou abre limite. Acho que baixa o custo (vai pro balanceamento).

## 7. Hordas e defesa

> **Substituído pelo item 21:** a horda virou missão opcional, com dificuldade inteligente.

**Decisão:** Hordas atacam em ondas e a defesa é automática: o poder global do exército responde sozinho. O jogador também ataca NPCs (cidade inexplorada ou para conquistar). O ataque tem tempo de chegada, avisa quando chega, e o relatório do combate cai nas notificações na hora da chegada.

**Notas:**
- A horda também avisa com tempo de chegada, igual ao ataque do jogador.
- Conquistar aldeia de NPC exige um herói comprado com ouro. A conquista não custa mais nada: ao conquistar, você escolhe um herói disponível da pool, já pago.

## 8. Mapa e exploração

**Decisão:** Antes de revelar, o jogador vê uma pista do que tem no ponto (ex.: "parece ter ruína"). O resultado completo aparece depois de revelar. Ao escolher um ponto, ele escolhe se quer explorar ou atacar, para não perder tropas por engano.

**Notas:**
- Custo de explorar: só suprimentos, sem tropas.
- Revelar leva tempo, que depende da distância (igual ao ataque).
- Locais de mineração no mapa, de onde vem o ouro: entram (item 18). O mapa de hoje já tem "Mina Rara", dá pra reaproveitar.
- Anexar cidade vazia: achar, pagar e ter tropa maior, com sobra (ver item 10).

## 9. Recursos e economia

**Decisão:** Três recursos: Ouro, Alimento (suprimentos) e Materiais de Construção.

**Notas:**
- Hoje no código: materiais e suprimentos, sem ouro.
- Ouro: compra heróis e paga pesquisas. A conquista exige um herói comprado (item 7).
- Ouro: achado no mapa, em cidade abandonada, em luta ou em mina (item 18). Materiais: da Economia da cidade e das áreas de recurso (item 18).
- Alimento (suprimentos): gasta só na exploração, sem sustentar o exército. Vem das Fazendas nas cidades (setor Economia).
- Materiais de Construção: pagam tropas e subir os setores das cidades (infraestrutura).

## 10. Heróis, especialistas e diplomatas

**Decisão:** 10 vagas de herói, em 5 tipos: General, Engenheiro, Administrador, Explorador e Sábio. Os heróis ficam numa pool, e cada cidade aceita no máximo um herói.

**Notas:**
- Diplomatas saem. Para ocupar cidade vazia: achar, ter um herói (que já custa ouro) e ter tropa maior, com sobra. Sem herói, dá pra saquear.
- Conquistar aldeia exige herói comprado. Ao conquistar, escolhe um herói disponível da pool, já pago (ver item 7).

## 11. Pesquisas

**Decisão:** Pesquisa é paga com ouro. Tem aba própria, separada dos heróis. O Sábio acelera.

**Notas:**
- O que cada pesquisa dá: vai pro balanceamento.
- A pesquisa fica no card Governo, da Coroa (item 19).

## 12. Senado e decisões

**Decisão:** O Senado tem 2 conselheiros. Você escolhe eles de graça, e dá pra trocar. Cada um tem uma moral (personalidade): um mais político e outro mais interno. As cartas de decisão podem vir com o nome de um deles.

**Notas:**
- Cartas de decisão (decretos): cada escolha, e o efeito só aparece depois de assinar.
- A moral do conselheiro muda as opções da carta (ex.: mais duro ou mais social).
- Na seção 9 eram 2 a 3 avatares. Agora são 2.
- Os cargos dos conselheiros: depois.
- O Senado vira Conselho, card da Coroa (item 19).
- Conselho com cards de decisão fica no jogo: é o clima cozy.

## 13. Aliança e cooperação

**Decisão:** Aliança é um grupo de jogadores que divide metas. O apoio é um bônus de defesa pro aliado contra horda, sem mover tropa. O aliado pede, e um membro manda ou aceita o pedido, mas só vale se der tempo, antes da horda chegar.

**Notas:**
- Aliança substitui a tribo (seção 9, onde se chamava clã). Lealdade da aliança: a definir.
- Entrar na aliança: a definir. Adicionar amigo e bônus: prancheta.
- Apoio: duração e cooldown, vai pro balanceamento.

## 14. Fim da temporada e Êxodo

**Cozy perpétuo.** A partir de 1.500 de Glória atual, o jogador pode concluir duas provas do Rito e confirmar a Ascensão. A confirmação arquiva o reinado no Legado e libera a vaga. O jogador pode seguir no mundo e buscar 2.500 de Glória.

**Temporadas existentes.** O Êxodo vai do dia de jogo 91 ao 120. Quem cruza o Portal Central com pelo menos 1.500 recebe o Selo de Vitória. O ranking, o relatório, o Hall da Fama e o troféu seguem as regras da temporada.

## 15. Cosméticos, Selo de Vitória e Hall da Fama

**Decisão:** Cosméticos (às vezes bônus) e o nível de conta valem nas próximas temporadas. Aparecem no lobby, fora do jogo. O nível de conta é XP. Ganha XP por terminar a temporada e por posição no ranking. Itens de ajuda (não cosméticos) seguem a mesma lógica.

**Notas:**
- Selo de Vitória, Hall da Fama e troféu: ver item 14.
- Quais cosméticos existem: prancheta.
- Quais itens de ajuda existem e o que cada um faz: prancheta.

## 16. Expresso

**Decisão.** O Cozy perpétuo usa o ritmo normal. O Expresso fica fora da escolha principal. As partidas existentes seguem a configuração de origem. No Expresso de ritmo unificado, 120 dias de jogo equivalem a 30 dias reais e o Êxodo ocupa as últimas 180 horas.

## 17. O que sai do modelo atual

**Decisão.** Ataques entre jogadores acontecem no Competitivo. No Competitivo perpétuo, cada jogador conserva sua última cidade. O exército pertence ao reino e a aliança substitui a tribo.

**Notas:**
- Entra no lugar: exército universal na Coroa (item 6) e exploração passiva (item 8).

## 18. Áreas de recursos coletivas

**Decisão:** Qualquer jogador explora a área, sozinho ou junto com o clã. Quando ela está inteira explorada, dá pra ir lá e coletar até a área esgotar. A área tem depósitos de tamanhos diferentes, de ouro ou materiais. Comida não sai daqui.

**Notas:**
- São os mesmos locais de mineração do item 9. Sim.
- Entra no escopo. Não fica pra depois.

## 19. A Coroa: os 5 cards do centro do reino

> **Substituído pelo item 21:** os 5 cards da Coroa viraram a barra de baixo (Reino + as 5 áreas de influência).

**Decisão:** A Coroa tem 5 cards: Infraestrutura, Militar, Governo, Conselho e Conquistas.

**Notas:**
- Infraestrutura: resume as cidades, com atalho pra pular em qualquer uma.
- Militar: recruta cada tipo de tropa disponível, no nível de pesquisa atual (item 6).
- Governo: heróis e pesquisa, com slots e status (itens 10 e 11).
- Conselho (no lugar do Senado): cards e 2 slots de representantes políticos (item 12).
- Conquistas: slots de quests que dão influência (item 4).

## 20. Elementos cozy

**Decisão:**
- Carta do Conselho: fica na própria tela do Conselho, não no relatório. Tom quente: uma coisa boa, um problema pequeno e uma escolha.
- Acontecimentos nas cidades: cada cidade tem cards de acontecimentos. Só os conselheiros e os 10 heróis têm nome.
- Estações: as 4 fases viram estações na Coroa e no mapa. Só visual, a regra não muda.
- Colheita: um toque na Coroa recolhe de todas as cidades de uma vez, com a animação passando pelas cidades. Dentro de uma cidade, dá pra recolher só a dela.
- Sem castigo por sumir: quem fica uns dias fora não perde nada. A horda é resolvida pelo exército, a colheita acumula, e na volta a carta do Conselho resume o que aconteceu.
- Presente pro aliado: além do apoio de defesa, dá pra mandar suprimentos ou materiais pra um aliado, sem tropa. Ouro não vai, pra ninguém usar conta reserva pra juntar ouro numa conta principal.

## 21. Telas, cidades e prédios

**Decisão:** O jogo fica com menos telas e o reino fala com você. A barra de baixo tem 6 botões: **Reino** (home) e as 5 áreas de influência (**Infra, Militar, Governo, Sociedade, Legado**). Cada botão acende um sinal quando tem algo pra fazer e mostra um anelzinho de progresso da área (sem número). As cidades têm **5 prédios**, de 0 a 3, no lugar dos setores.

**Notas:**
- **Reino (home):** a vista bonita das suas cidades. Em cada cidade: **!** quando tem algo pendente, barrinhas e o evento que está rolando. Atalhos: **Mapa** (muda a visão ou dá zoom ali mesmo) e **Relatos**.
- **Infra:** lista das cidades em cards, com **!** e nível (ex.: 7/15). Tocar abre a cidade direto nas **Decisões**. Quando resolve as importantes, aparece "Tudo certo por aqui", com a opção de ver as decisões pequenas.
- **Notícias de reação:** além das decisões, chegam notícias boas pra recolher (ex.: "os mercadores agradeceram a festa" → Recolher +80 ouro). Podem dar recurso, satisfação ou um empurrão de influência via Conselho.
- **Militar:** um exército só, do reino. Recruta **em grupos**, não unidade. Mostra as missões em andamento. Atalho pra pesquisa ("liberar tropas mais fortes"). A pesquisa militar pode pedir uma cidade com Quartel no nível X.
- **Infra (topo):** aviso "X cidades precisam de atenção", com o motivo (ex.: Pedravale, greve; Aurora, lealdade baixa).
- **Governo:** heróis em cima, um card por herói (rosto, tipo, cidade que governa). Heróis livres aparecem como "prontos pra uma cidade nova". Contratar com ouro, até 10. **O tipo do herói turbina um prédio da cidade e muda os cards que ele traz** (ex.: General → Quartel e assuntos de guerra; Administrador → Fábrica e comércio).
- **Pesquisa (no Governo):** grade 3×3 de cards quadrados (PNG/SVG bonitos). Linhas Militar, Economia e Exploração, 3 níveis cada. Apagado = não pesquisado, aceso = pesquisado. Tocar abre um modal: o que faz, custo em ouro, tempo e o que pede (ex.: cidade com Quartel 2). O Sábio acelera.
- **Sociedade = a aba mais importante.** Subabas em cima: **Conselho** e **Aliança** (a aliança precisa da tela inteira; também dá pra chegar pelo mapa).
  - Topo: os 2 conselheiros, um de cada lado, com a **relação** de cada um com você. A relação muda os cards e decide se ele quer sair. Relação baixa: primeiro um aviso ou card no Conselho; se não cuidar, ele vai embora e você escolhe outro.
  - **Decisões:** banners no meio da tela. Tocar abre as decisões uma por uma, em banner. Só coisas importantes; as pequenas ficam nas cidades.
  - **Notícias e resgates:** bloco separado, sem escolha, só recolher (ex.: ruína achada explorando → Recolher +120 materiais).
  - **O Conselho é a central de notificações do reino**, incluindo o que você acha explorando. Separar sempre o que é notícia/resgate do que é decisão.
- **Legado = quests:** checklist do que foi cumprido e do que liberou (ex.: se o Monumento abriu). As missões chegam e são aceitas no Conselho; o Legado mostra o que elas viraram.
- **Livro do Reino (Legado):** quests em **capítulos da temporada** (ex.: Fundação, Crescimento, Glória, Êxodo). **Nenhum capítulo é trancado:** todos dá pra fazer, só ficam **colapsados**, e o capítulo atual aparece aberto. Cada quest tem check e uma recompensinha pra recolher. Capítulo completo dá algo grande (influência de Legado, cosmético ou liberar o Monumento). As quests usam as coisas novas: prédios, festas, lealdade alta, missões cumpridas, ajudar aliado. Substitui as 6 quests de hoje (várias falam de horda e nível 40, que mudaram).
- **Quests do Livro do Reino:**
  - **1 · Fundação** (recompensa: um herói, pra 2ª cidade): construir a primeira Fábrica; tomar a primeira decisão no Conselho; explorar 5 pontos do mapa; recrutar o primeiro grupo; dar uma festa numa cidade. O capítulo 1 ensina o jogo sem tutorial.
  - **2 · Crescimento** (recompensa: cosmético, brasão ou visual da cidade, + Legado): governar 3 cidades; levar um prédio ao nível 3; vencer 3 missões; concluir 2 pesquisas; ter uma cidade com lealdade alta.
  - **3 · Glória** (recompensa: muito Legado + título): levar uma cidade a 15/15; erguer um Monumento; ajudar um aliado **ou** atender 5 pedidos do povo (quem joga sozinho não trava); passar um dia sem nenhuma cidade triste; ter uma Festa e uma Feira no mesmo dia.
  - **4 · Êxodo** (recompensa: Selo de Vitória): juntar 1500 de Glória; escolher como atravessar; atravessar o Portal.
- **Ascensão no Cozy perpétuo:** com 1.500 de Glória atual, conclua duas provas entre expedição, provisões e Conselho para confirmar a Ascensão.
- **Travessia do Portal nas temporadas (4 caminhos, escolhe 1):**
  - **Ascender agora:** o mais cozy. Atravessa na hora, sem prova. Ganha o Selo de Vitória.
  - **Rei guerreiro:** rito de batalhas pra abrir caminho até o Portal.
  - **Rei próspero:** rito de riqueza pra equipar a grande caravana.
  - **Rei amado:** rito do povo pra reunir as cidades leais.
  - Os 3 ritos são caprichados e **duram um tempo**: algumas etapas ao longo de alguns dias, cada uma chegando como card do Conselho com escolha e acontecimento, e o herói contando como foi. Dificuldade inteligente.
  - **Se der errado, não perde nada:** tenta de novo ou desiste e ascende agora.
  - **Recompensa do rito:** Selo de Vitória + título e visual do caminho (ex.: "o Guerreiro", brasão de batalha) + mais Legado.
- **A horda vira missão opcional.** O Conselheiro 2 traz a ameaça como card (ex.: "Saqueadores rondam a estrada de Pedravale"). Você aceita ou deixa passar. **Dificuldade inteligente:** o inimigo é calculado pelo seu exército, e a chance aparece antes ("chance alta", "arriscado"); nunca vem surpresa impossível. Recompensa: recurso, influência militar e itens pras quests do Legado.
- **Deixar a missão passar no Cozy perpétuo:** o reino conserva cidades, tropas e satisfação. Uma expedição aceita pode ter baixas ao terminar.
- **Ordens do rei (no modal da cidade):** o rei age por conta própria sobre a cidade. Poucas ações, com custo e tempo de espera: **Dar uma festa** (satisfação sobe bastante), **Visitar a cidade** (lealdade sobe), **Perdoar impostos** (mais barato, abre mão de ouro por uns dias), **Promover algo** (feira, torneio: puxa evento bom). O Conselho só avisa ("Pedravale anda triste") e o card leva direto pra cidade. **Regra de lugar:** o Conselho traz coisas até você (reativo); na cidade, você age sobre ela (proativo).
- **Público (princípio):** proteger o jogador cozy e agradar mulheres e adolescentes. Tom de aventura, não de carnificina: proteger aldeões, escoltar caravana, resgatar viajantes.
- **Influência (como aparece):** continua com 5 áreas de 0 a 500 (total 2500, Portal com 1500), mas **sem planilha na tela**:
  - **Glória do Reino:** uma barra só no topo, enchendo até o Portal (1500).
  - Na barra de baixo, cada área tem **um anelzinho que vai enchendo, sem número**. A área mais fraca brilha ("cresça aqui").
  - Quem quiser os números exatos toca na barra de Glória e vê o detalhe (pro jogador competitivo e pro ranking).
  - Fontes: Infra = Fábricas e cidades; Militar = Quartéis e missões vencidas; Governo = Palácios, heróis e pesquisas; Sociedade = Praças e decisões do Conselho; Legado = Templos, Livro do Reino e Monumento.
- **Cards ligados a tudo (princípio):** o que decide os cards: evento da cidade, satisfação, lealdade, tipo do herói, nível dos prédios, próximo ataque, conselheiro que fala e fase da temporada. O que os cards mexem: recursos, barrinhas, prédios, herói, influência e os próximos eventos.
- **Vozes:** o Conselheiro 1 traz as decisões importantes do reino. O Conselheiro 2 traz missões e assuntos militares. Nas cidades, você fala com o **herói daquela cidade**.
- **Heróis:** toda cidade tem herói. Pra pegar uma cidade, precisa mandar um herói, e ele fica como a voz dela. **Você é o herói da capital**: não nomeia ninguém no começo.
  - **Especialidades nos mundos novos:** General fortalece a defesa do Quartel. Administrador aumenta a produção de materiais da Fábrica. Engenheiro aproveita melhor o Palácio para acelerar as obras. Explorador reforça a proteção da Praça contra quedas de satisfação. Sábio reforça a proteção do Templo contra perdas de lealdade. Cada especialidade pode trazer um pedido próprio nos dias tranquilos. Os valores dos bônus ainda são provisórios.
- **Prédios (0 a 3 cada, máx. 15 por cidade).** Subir é caro, e o recurso volta a ser bloqueio:
  - **Fábrica:** produção e coleta de materiais (Infra). Os cards podem mexer nas duas.
  - **Quartel:** vagas do exército do reino e defesa da cidade (Militar).
  - **Palácio:** herói da cidade mais forte, cards melhores (Governo). Na capital, o Palácio é o seu.
  - **Praça:** satisfação (Sociedade).
  - **Templo:** lealdade (Legado).
  - **Monumento:** slot extra, aparece num espaço vazio quando a cidade chega em 15/15. É a maravilha.
- **Duas barrinhas por cidade:**
  - **Satisfação** (Praça): a vida do povo. Muda rápido. Mexe na produção e gera eventos (festa, greve).
  - **Lealdade** (Templo): a relação com a Coroa. Muda devagar. Baixa: a cidade pensa em se separar. Alta: as decisões arriscadas dão certo com mais frequência.
  - As decisões puxam uma contra a outra (ex.: imposto na festa = +ouro, −lealdade; justiça dura = +lealdade, −satisfação).
- **Eventos da cidade:** são o que está rolando ali, não o status. Nascem do status: abundância → festa, feira, mercadores; insatisfeita → greve, protesto; ameaçada → pânico, voluntários. **O evento define os cards que o herói traz.**
  - Nos mundos novos, satisfação abaixo de 35% gera greve. De 35% a menos de 60%, há protesto. Com 85% ou mais, a cidade pode celebrar a colheita. Abaixo de 45% de lealdade, os moradores podem apresentar uma petição. Uma horda a caminho ou uma missão de defesa aceita mobiliza voluntários na cidade afetada. Infra mostra os motivos atuais e abre as decisões da cidade. No mundo contínuo, o motivo atual aparece mesmo quando a cidade ainda tem um pedido anterior para responder.
- **Decisões com risco:** antes de escolher você vê o que ganha se der certo e o que perde se der errado. Descobre na hora, e a cidade reage. As decisões têm peso: alta, média, baixa ou muito baixa.
  - Nos mundos novos, o peso indica a importância da situação. Greves, reparos e ameaças têm peso alto. Protestos, petições e caravanas têm peso médio. Trocas e oficinas têm peso baixo. Pedidos cotidianos da praça e do templo têm peso muito baixo. A chance continua visível em cada escolha arriscada, junto do custo e dos dois resultados possíveis.

**Em aberto:**
- Validar o balanceamento das recompensas por meta do Livro do Reino. A base em teste vale para Clássico e Expresso.
- Validar os valores e os tetos atingíveis das [fontes de influência](#4-influência-as-5-áreas).

| Capítulo | Materiais por meta | Metas | Total de materiais |
| --- | ---: | ---: | ---: |
| Fundação | 15 | 5 | 75 |
| Crescimento | 20 | 5 | 100 |
| Glória | 25 | 5 | 125 |
| Êxodo | 25 | 3 | 75 |
| **Livro completo** | | **18** | **375** |

No início de um reino sem bônus, a primeira Fábrica custa 150 materiais e o primeiro grupo de cinco milicianos custa 60. O prêmio de uma meta da Fundação equivale a 10% do custo dessa Fábrica ou 25% do custo desse grupo. O Livro mostra o valor antes de concluir a meta e cada prêmio por meta pode ser resgatado uma vez.

---

## Balanceamento

O Cozy usa as fontes e os tetos do item 4. Custos, duração das ordens e recompensas permanecem sujeitos ao teste em mundos habitados. A fundação de uma colônia usa 1.500 materiais, 250 suprimentos e o custo da viagem no motor atual.

### Medição anterior em temporadas

`node simulations/balanceamento-gloria-cozy.mjs a b c` executa 18 temporadas solo a partir da fundação. A tabela registra a primeira rodada, feita com o saldo inicial e os resultados do mapa e das missões.

| Ritmo | Visitas por dia real × ações por visita | Chegou a 1.500 | Chegou a 2.500 | Dez cidades, em dias de jogo |
| --- | ---: | ---: | ---: | --- |
| Clássico | 1 × 4 | 1 de 3 | 0 de 3 | 69 em um mapa |
| Clássico | 1 × 12 | 3 de 3 | 1 de 3 | 40 e 110, em dois mapas |
| Clássico | 4 × 12 | 3 de 3 | 1 de 3 | 42 e 112, em dois mapas |
| Expresso | 1 × 4 | 0 de 3 | 0 de 3 | Nenhuma execução |
| Expresso | 4 × 12 | 3 de 3 | 1 de 3 | 42 em um mapa |
| Expresso | 16 × 12 | 3 de 3 | 1 de 3 | 45 em um mapa |

O mapa `c` chegou a 2.500 no dia 95 nos dois ritmos com 12 ações por visita e uma visita por dia de jogo. O mapa `b` terminou com 2.496 no Clássico.

### Medição no Cozy perpétuo

`node simulations/balanceamento-gloria-cozy.mjs --perpetual a b c d e f` simula seis mapas solo no ritmo normal, com uma visita por dia e limite de quatro ou 12 ações por visita após a fundação. O reino começa com o saldo normal, pode usar a caravana e continua jogando até chegar a 2.500 ou completar 365 dias. A estratégia responde a cartas pendentes para liberar os próximos pedidos do povo, que rendem mérito em Sociedade quando atendidos.

| Ações por visita | Chegou a 2.500 | Dias de jogo por mapa (a, b, c, d, e, f) |
| --- | ---: | --- |
| Até 4 | 6 de 6 | 281, 298, 220, 293, 224, 221 |
| Até 12 | 6 de 6 | 125, 105, 98, 118, 95, 95 |

As 12 execuções terminaram com **500 em cada uma das cinco áreas**, com dez cidades e o reinado ainda ativo. A rotina de até quatro ações passou do dia 120 em todos os mapas. Esses prazos medem a estratégia do simulador. A dificuldade e o tempo de visita de jogadores em mundos habitados ainda precisam ser medidos.

### Rotina voltada ao Portal

`node simulations/balanceamento-gloria-cozy.mjs --portal a b c` testa uma visita por dia real, até quatro cidades e sem saldo extra. Nas temporadas novas, a cidade permite reservar até cinco obras de prédios diferentes numa ação. A prévia oferece as obras que cabem antes do fim da temporada.

| Ritmo | Ações por visita | Travessias | Dia de jogo da travessia |
| --- | ---: | ---: | --- |
| Clássico | 3 | 3 de 3 | 91 a 93 |
| Clássico | 4 | 3 de 3 | 91 |
| Expresso | 3 | 0 de 3 | — |
| Expresso | 4 | 0 de 3 | — |
| Expresso | 6 | 2 de 3 | 93 e 117 |

No Expresso com quatro ações, os três reinos encerraram com 1.336 a 1.454 de Glória. A medição compara orçamentos de ações. A duração de uma visita humana ainda precisa ser validada.

## Prancheta (depois, não adianta ver agora)

- Cosméticos e itens de ajuda (item 15).
- Cards de ações da cidade, opcionais, de uns 30 minutos (item 2).
- Customização visual: skins e decorações do reino, PNG por nível e tipo. Ainda não existe; fazer não é problema, é troca de PNG. Quantas variações: a definir (item 15).
- Como entrar na aliança, adicionar amigo e o bônus (item 13).
- Esclarecer o que os números 35 e 50 representam na proposta de exploração do item 8.

## Modos

- **Cozy perpétuo.** Entrada padrão, ritmo normal, PvE e cooperação.
- **Competitivo perpétuo.** Disputa territorial entre jogadores. Criação, Ascensão e balanceamento entram após o fechamento do Cozy.
- **Temporadas existentes.** Clássico e Expresso seguem as regras de origem. Sobrevivência fica fora da escolha principal.
