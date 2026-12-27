# King’s World — Inventário funcional das telas

Escopo: Vale jogável, incluindo reinado solo, cooperação e visita. Cada linha lista o conteúdo e as operações que o mockup precisa acomodar. Os nomes identificam fluxos, inclusive estados de uma mesma tela. A tabela pode ser usada independentemente da implementação atual. A concepção dos mockups precede a aprovação visual e a implementação.

## Mapa, cidades e construção

| Tela ou fluxo | Informações necessárias | Ações e controles |
| --- | --- | --- |
| Mapa e navegação | Nome, brasão, soberano, título, patamar atual, saldos de alimentos, materiais e ouro, nomes das cidades, destino ativo, marcos de exploração quando disponíveis. | Mover a câmera, aplicar zoom, focar cidade, selecionar peça, abrir Mapa, Construção, Governo, Corte, Conselho, Tesouro, Livro, Diplomacia, Identidade e Fundação. Alternar luz, tela cheia quando disponível e modo contemplação. Restaurar interface. |
| Fundação | Custo e saldo, território fixo, elementos iniciais incluídos, condição de abastecimento, validade do local e motivo do bloqueio. | Marcar local no mapa, informar nome, confirmar ou cancelar. |
| Limites territoriais | Área edificável por cidade e dimensão do território fixo. | Consultar limites e voltar à atividade anterior. |
| Cidade e governador | Nome, ligação à capital, habitantes e vagas, satisfação estrutural e temporária, produção e consumo, contribuição à rede, bônus de rota, governador, mandato, orçamento, último resultado e legado. | Visitar, construir, nomear ou trocar governador, escolher prioridade e autonomia financeira, consultar crônica e rede, configurar arquitetura, visitar o Castelo Real na capital. |
| Crônica da cidade | Fundação, governadores e mandatos, população recorde, contribuições à economia, inaugurações, ligações e marcos registrados. | Consultar histórico e voltar ao governo da cidade. |
| Preferências de arquitetura | Cidade, preferência aplicada às novas obras compatíveis, níveis de luxo e desbloqueios. | Selecionar cidade e definir preferência. |
| Catálogo de construção | Famílias e peças disponíveis, identificação visual, função, lote, custo, requisitos e motivo de indisponibilidade. | Consultar categorias, escolher peça, abrir o Castelo Real existente, acessar estradas e limites, sair. |
| Posicionamento e edição | Peça, operação, posição candidata, orientação, lote, validade, razão do impedimento e estado da confirmação. | Apontar no mapa, girar, confirmar colocação ou movimento, cancelar, desfazer remoção quando disponível. |
| Ficha de edifício | Nome, cidade, lote, função, estágio funcional, luxo atual, custos e condições de melhoria. Castelo Real também informa patamar do império e próxima ascensão. | Mover, girar e remover quando permitido. Melhorar estágio ou luxo, escolher ornamento na Prefeitura, abrir Ascensão pelo Castelo Real ou expedições pelo Quartel. |
| Estradas territoriais | Traçado e pontos, encaixes de portões e pontes, conexão válida, pavimento atual, custo, desbloqueio e efeito comercial. | Selecionar, iniciar ou editar traçado, adicionar ou mover ponto, retirar último ponto, salvar ou cancelar, trocar pavimento, remover estrada. |

## Governo e progressão

| Tela ou fluxo | Informações necessárias | Ações e controles |
| --- | --- | --- |
| Corte | Heróis disponíveis e bloqueados, retratos e nomes, competências, personalidade, experiência e histórico, cidade governada, estado em expedição, requisitos e efeitos de uma transferência. | Consultar herói, convidar, escolher cidade, nomear ou transferir governador, visitar a cidade do mandato. |
| Conselho e retorno | Tempo de ausência creditado, variação de recursos, crescimento, satisfação, decisões delegadas ou aprovadas, cidades e heróis envolvidos, custo, resultado e marcos do reinado. | Consultar acontecimentos, abrir propostas ou acompanhar expedição. |
| Conselho e propostas | Cidade e governador, justificativa, custo, recompensa, satisfação temporária, incidência das reservas, obras e rotas sugeridas, oferta do Conselho e espera para nova troca. | Aprovar proposta apta, localizar ligação ou obra, planejar fundação, abrir Castelo Real, aceitar oferta quando disponível. |
| Rede de cidades | Vocações, conexão, excedente, demanda, remessas estimadas entre cidades, uso de reservas e necessidade não atendida. | Consultar a origem e o destino das contribuições e abrir a cidade correspondente. |
| Tesouro | Saldo e capacidade por recurso, produção por hora, consumo de alimentos, valor protegido e limite configurado. | Consultar e ajustar as reservas de alimentos, materiais e ouro. |
| Ascensão | Posição nos cinco patamares (Rústico, Próspero, Nobre, Real e Imperial), patamares conquistados e futuros, cidades qualificadas, custo e saldo, abastecimento, requisitos e caminhos alternativos, progresso e desbloqueios. Após Imperial, obras de legado elegíveis ou já dedicadas. | Consultar patamar, abrir requisitos, celebrar quando disponível, dedicar obra à cidade elegível, sair ou voltar ao Conselho. |
| Quartel e expedições | Destino, quartéis disponíveis, heróis livres, destacamentos e custos, objetivos, rações, restrições da equipe, etapa, tempo e resultado. | Localizar ruínas, selecionar o quartel, herói, destacamento e objetivo, preparar destacamento, partir, decidir nas ruínas e abrir o Livro. Acessar a Corte se faltar herói livre. |
| Livro do Reinado | Identidade, título, marcos com data, destaques, descoberta e estado de exposição, cidades aptas, custo e feitos cooperativos. | Consultar registros, escolher título, destacar ou retirar destaque, abrir Identidade, dedicar descoberta em monumento elegível, acessar Diplomacia quando disponível. |
| Identidade e preferências | Nome do império, soberano, brasão, nomes das cidades e preferência sonora. | Editar, selecionar brasão, alternar som, salvar ou sair. Sinalizar nomes de cidades repetidos. |

## Diplomacia e cooperação

| Tela ou fluxo | Informações necessárias | Ações e controles |
| --- | --- | --- |
| Conta e nuvem | Disponibilidade do serviço, conta, estado de sincronização, revisão e data da cópia, conflito entre dispositivos e resultado da operação. | Entrar com e-mail e senha, sair da conta, salvar, restaurar, confirmar ou cancelar substituição quando solicitada. |
| Diplomacia e publicação | Impérios encontrados, nome, brasão, soberano, título, destaques, privacidade do próprio império, data e código de publicação. | Buscar, visitar por perfil ou código, iniciar proposta ou convite a partir de um perfil, publicar no diretório ou por código, atualizar ou encerrar a publicação. |
| Visita a outro império | Identidade do anfitrião, cidades, destaques e mapa da visita. | Mover a câmera, focar cidades e retornar ao próprio império. A visita é somente leitura. |
| Alianças | Identidade e brasão coletivo, membros, ocupação das cinco vagas, permissão de liderança, convites e resultado de operações. | Consultar, fundar, escolher nome e brasão, convidar por código quando líder, aceitar ou recusar convite, abrir obras, confirmar ou cancelar saída. |
| Entrada na cooperação | Contexto do reinado solo ou cooperativo, sincronização e operações pendentes. | Confirmar entrada, cancelar ou retornar ao reinado solo. |
| Comércio | Destinatário, recurso e quantidade oferecidos e pedidos, sentido da proposta, validade, estado e recibo ao concluir. | Enviar proposta, atualizar, aceitar ou recusar recebida, cancelar enviada enquanto aberta. |
| Projetos cooperativos | Obra ativa ou disponível, meta e total por recurso, estado de conclusão, data e reconhecimento no Livro. | Iniciar quando autorizado, escolher recurso e quantidade, contribuir voluntariamente e consultar progresso. |

## Estados transversais

- Toda ação com custo ou requisito precisa distinguir pronta, indisponível e concluída, com o motivo quando já exposto pelo jogo.
- Operações online incluem consulta em andamento, serviço indisponível, fila pendente, sucesso ou erro, conforme o fluxo. Confirmação e cancelamento existentes fazem parte dos respectivos fluxos.
- Mostra do Vale, comparação de escala, editor experimental e simulação manual de ausência são controles de demonstração ou laboratório. O inventário de partida mantém as informações e ações de jogo.
