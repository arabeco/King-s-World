# King’s World — Diplomacia, expedições e legado

A próxima expansão dá ao jogador lugares para visitar, histórias para descobrir e obras que permaneçam no mapa. Diplomacia, expedições e grandes obras podem coexistir com a partida local. Cada atividade oferece uma escolha voluntária de investimento e deixa um resultado reconhecível na crônica. O tesouro continua usando alimentos, materiais e ouro. Brasões, estandartes e títulos expressam a história do reino, sem uma moeda de prestígio.

## O que o código original oferece

| Área | Já existe no original | Adaptação para o Vale |
| --- | --- | --- |
| Alianças | Grupos de até cinco membros, convites, pedidos de entrada, aprovação, saída, projetos com contribuições e recibos. Projetos concluídos podem conceder bônus temporários. O encerramento da aliança antes da conclusão pode devolver contribuições. | Reusar as regras de ingresso e a contabilidade dos projetos. Começar com um projeto cívico e reconhecimento duradouro, sem uma obrigação de manter bônus ativos. [Alianças](../lib/cozy/alliances.ts) |
| Comércio | Ofertas entre aliados para trocar materiais e suprimentos. Destinatário aceita ou recusa, remetente pode cancelar. Os dois saldos são conferidos no aceite e as duas partes recebem recibo. O servidor usa revisões e trata comandos duplicados no processamento normal. | Levar o padrão de proposta, aceite e recibo. Alimentos do Vale correspondem aos suprimentos da troca antiga. Criar uma transação própria para os estados desse modo. [Trocas](../lib/cozy/alliance-trades.ts) · [Motor](../lib/cozy/engine.ts) · [Servidor](../lib/cozy/server.ts) |
| Visitas | O panorama renderiza cidades e permite visitar seus interiores no fluxo original. Sua composição usa cidades e terreno do mapa antigo. | Aproveitar a navegação de panorama para cidade. Criar publicação voluntária de um retrato do Vale com peças, nomes públicos, brasão e marcos selecionados. Renderizar esse retrato em modo de visita, com a mesma câmera e sem comandos de edição. [Panorama](../components/cozy/CozyRealmPanorama.tsx) |
| Expedições | O original tem ordens, destino, custo, viagem, ida e volta, missões opcionais e recompensas. As rotas de exploração são hexagonais. As ofertas das mini-missões seguem janelas diárias e algumas missões envolvem combate e perdas. | Reusar o ciclo da ordem e os recibos. Usar pontos do mapa isométrico e disponibilidade por descoberta. As expedições iniciais são sobre explorar, preservar e voltar com algo para contar. [Rotas](../lib/cozy/exploration-route.ts) · [Mini-missões](../lib/cozy/mini-missions.ts) |
| Tropas e heróis | O motor distingue recrutamento, atribuição de heróis, compromissos e retorno. A atribuição impede escolher um herói já ocupado em certas ordens. O tratamento de tropas varia entre modalidades. | Usar o elenco e os mandatos do Vale. Para o primeiro recorte, um destacamento do Quartel e um herói livre da Corte. O registro de participantes e a liberação no retorno evitam reservas simultâneas da mesma unidade. [Recrutamento e atribuição](../lib/cozy/engine.ts) · [Tropas em expedição](../lib/cozy/expedition-army.ts) |
| Legado e heráldica | Livro do Reino persiste marcos concluídos. Monumentos e projetos de aliança registram feitos. O catálogo de brasões reconhece modelos iniciais e conquistados. Existem regras antigas ligadas a influência, capítulos e fim do reinado. | Adotar a persistência dos feitos e reaproveitar o catálogo de brasões. O livro novo nasce dos fatos da crônica atual e permite escolher o que exibir. [Livro](../lib/cozy/kingdom-book.ts) · [Maravilha](../lib/cozy/legacy-objectives.ts) · [Heráldica](../lib/cozy/heraldry.ts) |

## Diplomacia cooperativa

**Primeira experiência entre dois impérios.** O anfitrião publica uma versão para visita e escolhe o que exibir. O visitante vê a composição urbana, nomes públicos, brasão e obras escolhidas. A visita usa a câmera habitual. A publicação inclui apenas a identidade e as obras escolhidas. Tesouro, relações privadas, ofertas e ordens ficam fora do retrato. O anfitrião pode retirar a publicação.

O próximo passo é experimentar uma oferta direta de alimentos por materiais, privada e cancelável, entre participantes que concordaram em negociar. A Embaixada concentra relações, convites e propostas. Uma visita pode acontecer antes de o jogador construir uma Embaixada. A oferta mostra quantidade, saldo necessário e os dois lados da troca. O servidor confere participantes, consentimento, estoque e capacidade de recebimento antes de registrar os dois lados sob o mesmo identificador. Replicar o padrão do original exige integrar o Vale a um estado compartilhado. O salvamento local continuará válido para jogar sozinho. As ofertas aguardam aceite até cancelamento ou indisponibilidade da relação, sem recompensa por abrir o jogo em horário específico.

Depois de provar visita e troca com dois jogadores, adaptar convites para uma pequena aliança e oferecer um primeiro projeto. **Casa dos Viajantes** é uma possibilidade. Os participantes escolhem contribuir alimentos ou materiais para equipar uma hospedaria. Ao concluir, cada um ganha uma placa de participação e um marco para expor na crônica. O projeto declara o destino das contribuições e as regras de cancelamento antes de receber recursos. O reconhecimento vale para todos que contribuíram. Visitas e relações cooperativas ficam fora das condições de ascensão.

## Expedições opcionais

**Primeira aventura proposta — As ruínas da velha ponte.** Com o Quartel construído, uma descoberta na margem do rio abre uma missão de reconhecimento. A tela mostra a origem, o custo em alimentos, o destacamento e o herói disponível. O jogador pode mapear a travessia ou recuperar um marco antigo. O caminho de reconhecimento rende uma descoberta para o mapa. A recuperação dá uma peça de acervo que pode inspirar uma obra de legado. A equipe volta ao Quartel e a descoberta entra no livro do império. O prazo e os valores entram como parâmetros de teste quando o fluxo for implementado.

O herói influencia o tipo de oportunidade. Talia reconhece passagens; Tomas avalia estruturas; Elara interpreta registros. A primeira iteração usa um destacamento treinado no Quartel e uma expedição ativa por vez. O destacamento fica indisponível até o retorno. Os governadores seguem seus mandatos, pois a Corte só oferece heróis livres nessa prova. Os custos e as consequências ficam visíveis antes de partir. A primeira aventura pode funcionar sem combate. Missões posteriores podem incluir desafios fictícios de PvE com resolução de resultado no retorno, circunscritos à expedição.

A missão descoberta permanece disponível até a decisão. Ao reabrir a partida depois do retorno, a crônica recebe o resultado uma vez. Ignorar a aventura preserva a economia e as cidades. Nenhuma expedição concede ataque contra outro jogador, conquista territorial ou vantagem necessária para ascender.

## Legado, identidade e prestígio

O Vale já tem seis heróis, crônica, marcos e dedicação básica de obras no Imperial. A próxima evolução é exibir realizações permanentes ao lado das entradas recentes. O livro guarda uma referência estabelecida ao feito, à cidade, ao dia e à obra ou descoberta que o originou. O antigo Livro do Reino fornece o padrão de preservar uma conquista depois de concluída. No Vale, os registros permanentes precisam sobreviver à rotação da lista de acontecimentos recentes, à mudança de nome de uma cidade e à saída de uma aliança. A obra dedicada recebe um lugar no mapa e a crônica preserva sua inauguração caso o jogador depois mude a composição.

| Caminho de legado | Decisão e investimento | Reconhecimento possível |
| --- | --- | --- |
| Cívico | Escolher uma cidade e dedicar um conjunto urbano, como praça e biblioteca, com os recursos atuais. | Título opcional **Protetor das Cidades** e dedicatória local. |
| Exploração | Trazer uma descoberta e decidir onde expor seu marco usando um monumento existente. | **Guardião das Travessias**, com a história da descoberta no livro. |
| Cooperação | Contribuir para uma obra compartilhada e escolher se quer expor o feito no perfil. | **Amigo dos Vales**, com placa e registro dos participantes. |

Os nomes são propostas. O jogador escolhe o título e a marca que aparecem junto do soberano e do brasão. Prestígio é a reputação expressa por feitos visíveis. O jogo pode mostrar uma obra na cidade, uma insígnia no perfil da Corte ou um marco numa visita consentida. Investir em casa, luxo ou fundação continua competindo pelos mesmos recursos. O jogador voltará a ter destinos para seu excedente quando houver uma obra que deseja ver pronta, enquanto o balanceamento das quantidades poderá vir depois.

## Como os três sistemas se encontram

Aurora decide financiar o reconhecimento de uma velha ponte. Talia volta com um registro da travessia. O soberano pode conservar a descoberta como história pessoal, erigir um marco em Aurora ou, quando houver diplomacia compartilhada, convidar outro império a participar de uma obra comemorativa. A descoberta, a obra e a contribuição são realizações distintas. Um jogador solitário pode concluir as duas primeiras. Um jogador interessado apenas em construir pode criar um legado cívico sem usar o Quartel.

A sessão pode ter um momento de partida, um retorno para conhecer o resultado ou uma visita para apreciar a obra de outro reino. O Conselho resume o resultado. A Corte mostra quem participou. O mapa e a crônica guardam o que ficou.

## Ordem da primeira prova

1. **Expedição local com legado.** Ligar o Quartel a uma missão, um destacamento e um herói livre. Testar orçamento, bloqueio de envio duplicado, retorno após reabertura e uma descoberta permanente. Reusar os retratos e as peças existentes. Esse recorte pode ser verificado com um único salvamento.
2. **Visita consentida.** Publicar um retrato de reino, visitar com a câmera do Vale e validar revogação e isolamento entre dois jogadores. Sem escrita ou acesso ao tesouro do anfitrião.
3. **Troca voluntária e projeto.** Validar rejeição por saldo insuficiente, confirmação simultânea, recibos e cancelamento. Só então adicionar o primeiro projeto de aliança e seu reconhecimento permanente.
4. **Variedade após a prova.** Expandir histórias, obras e títulos quando o percurso entre Quartel, Corte, mapa e crônica já puder ser avaliado por jogadores.

A auditoria executou localmente as simulações existentes de alianças, mini-missões, exploração, ida e volta de expedições e regras de legado. A proposta descreve o próximo trabalho. O multiplayer do Vale, a experiência humana e o Android físico precisam de validações próprias.

## Primeira experiência disponível no Vale

- **Ruínas da velha ponte.** Abra a expedição pelo Quartel, pelo Conselho durante a viagem ou pelo marco no mapa. Prepare batedores ou guardas, escolha um herói da Corte que esteja livre e decida se o grupo vai mapear a travessia ou recuperar o marco. Talia encurta a viagem e Tomas consegue retirar a peça mesmo com batedores. O soberano decide como proceder ao chegar. A descoberta entra no Livro e o herói volta a ficar livre após o retorno.
- **Livro do Reinado.** O arquivo de marcos é salvo junto à partida e tem duração independente do histórico recente do Conselho. Escolha um título, o brasão e até três feitos em destaque. Uma descoberta pode ser dedicada a um monumento ou a uma estátua existente e recebe uma identificação no mapa. As expedições são opcionais e usam os recursos atuais.
- **Visita por convite.** No Livro, abra Visitar outro império. O anfitrião exporta uma cópia do mapa com cidades, peças, estradas, brasão, título e feitos destacados. O convidado escolhe o arquivo e percorre a cópia com a câmera e o zoom do Vale, em modo de leitura. A cópia é fixa e o anfitrião não consegue recolher um arquivo que já enviou. Publicação com revogação, comércio, alianças e projetos compartilhados pertencem à próxima etapa online.
