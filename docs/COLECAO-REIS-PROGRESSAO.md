# Coleção de reis e progressão individual — proposta de 04/11/2026

## Direção do jogador
O perfil/lobby apresenta os reis possuídos como uma coleção. Cada rei tem seu próprio nível, XP e distribuição de stats. Antes de entrar num mundo, o jogador escolhe um rei que possui, confirma seus stats e os stats. O nickname permanece o da conta.

Dentro do mundo o rei acumula XP por ações e resultados validados pelo servidor. O lobby mostra a progressão permanente daquele rei. Não existe distribuição de pontos nem troca de rei no meio do reinado. Os stats usados no mundo são uma cópia dos confirmados na entrada, mesmo que esse rei suba de nível enquanto joga. O nível novo pode ser exibido imediatamente, mas novos pontos só valem na próxima entrada/reinado.

## Evitar dupla vantagem
A proposta substitui a origem dos pontos de stats: passam da conta para o rei, mantendo o teto atual a ser testado. Não somar bônus de nível de conta com bônus de nível do rei. A conta pode manter histórico, selos e ranking de coleção sem uma segunda camada de poder.

Rei recém-adquirido começa no nível inicial, inclusive comprado. Raridade de aparência não significa mais pontos, maior teto ou curva de poder melhor. Os dois imperiais entram como personagens reais da coleção, com obtenção por progressão ou compra; preços e condições ainda pendentes.

## Questões necessárias antes de implementar
- Mesma identidade em mundos simultâneos: decidir se pode ser usada em mais de um. Se sim, limitar XP por atividade validada e deduplicar cada origem; cinco mundos Premium não devem virar multiplicador direto de progressão.
- Sucessão: morte encerra o reinado daquele mundo e não apaga o rei da coleção nem seus níveis. Definir como o jogador escolhe o sucessor entre os possuídos.
- Migração: preservar XP e pontos já conquistados pela conta. Definir a transferência para o primeiro rei; não copiar todo XP para todos os reis.
- XP do Expresso e do normal precisam representar esforço equivalente; cliques repetidos e ações desfeitas não podem gerar XP farmável.
- A concessão de XP deve ser idempotente, ligada a usuário, rei, mundo e evento. O cliente nunca define XP ou desbloqueio.

## Estado real
O modelo acima é uma proposta, ainda não implementada. Hoje XP/nível e stats continuam na conta; aparência persistente tem migração 67 preparada localmente. Catálogo agora tem 22 artes: quatro iniciais e dezoito de coleção. Os dois imperiais já estão catalogados, mas compra/desbloqueio estão desativados até existir validação de posse.

## Tabela inicial de desbloqueios a preencher

| ID | Aparência | Acesso planejado | Condição exata |
|---|---|---|---|
| sovereign-01 | Manto de Linho | Inicial | Ao criar a coleção |
| sovereign-02 | Vestes de Jade | Inicial | Ao criar a coleção |
| sovereign-03 | Manto de Rubi | Inicial | Ao criar a coleção |
| sovereign-04 | Vestes de Safira | Inicial | Ao criar a coleção |
| sovereign-05 | Manto do Norte | Inicial | Ao criar a coleção |
| sovereign-06 | Traje da Corte | Inicial | Ao criar a coleção |
| sovereign-07 | Vestes de Estudo | Inicial | Ao criar a coleção |
| sovereign-08 | Traje da Fronteira | Inicial | Ao criar a coleção |
| sovereign-09 | Traje de Obras | Progressão | A definir na curva de progressão dos reis |
| sovereign-10 | Traje das Feiras | Progressão | A definir na curva de progressão dos reis |
| sovereign-11 | Manto de Viagem | Progressão | A definir na curva de progressão dos reis |
| sovereign-12 | Vestes do Pomar | Progressão | A definir na curva de progressão dos reis |
| sovereign-13 | Traje do Tribunal | Progressão | A definir na curva de progressão dos reis |
| sovereign-14 | Manto dos Portos | Progressão | A definir na curva de progressão dos reis |
| sovereign-15 | Vestes de Âmbar | Progressão | A definir na curva de progressão dos reis |
| sovereign-16 | Traje de Campanha | Progressão | A definir na curva de progressão dos reis |
| sovereign-17 | Vestes da Oficina | Progressão | A definir na curva de progressão dos reis |
| sovereign-18 | Traje dos Anais | Progressão | A definir na curva de progressão dos reis |
| sovereign-19 | Manto do Inverno | Progressão | A definir na curva de progressão dos reis |
| sovereign-20 | Vestes das Rotas | Progressão | A definir na curva de progressão dos reis |
| sovereign-21 | Traje Imperial | Progressão ou compra | A definir na curva de progressão dos reis |
| sovereign-22 | Vestes da Imperatriz | Progressão ou compra | A definir na curva de progressão dos reis |

## Bases individuais e pontos permanentes

Cada rei começa com uma distribuição fixa e diferente. Não pode realocar a base; pontos escolhidos ao subir também serão permanentes após confirmação. A soma proposta de base é 15 para todos, sem vantagem de orçamento para raros ou comprados. Orçamento final e curva de pontos ainda exigem decisão e testes; não presumir 10% em tudo.

Ordem visual fixa: Administração (verde), Comando (vermelho), Exploração (azul). Ícone + porcentagem em cada card; nomes completos no detalhe e rótulos acessíveis. Diferenciar “Base”, “Pontos adicionados” e “Neste reinado”. O card não deve exibir stats de outro rei nem confundir o snapshot do mundo com o perfil atualizado.

| Rei/aparência | Administração | Comando | Exploração |
|---|---|---|---|
| Manto de Linho | 5% | 5% | 5% |
| Vestes de Jade | 7% | 5% | 3% |
| Manto de Rubi | 6% | 6% | 3% |
| Vestes de Safira | 6% | 3% | 6% |
| Manto do Norte | 3% | 8% | 4% |
| Traje da Corte | 5% | 7% | 3% |
| Vestes de Estudo | 8% | 3% | 4% |
| Traje da Fronteira | 3% | 4% | 8% |
| Traje de Obras | 8% | 4% | 3% |
| Traje das Feiras | 7% | 3% | 5% |
| Manto de Viagem | 4% | 3% | 8% |
| Vestes do Pomar | 7% | 4% | 4% |
| Traje do Tribunal | 5% | 6% | 4% |
| Manto dos Portos | 4% | 4% | 7% |
| Vestes de Âmbar | 6% | 4% | 5% |
| Traje de Campanha | 4% | 8% | 3% |
| Vestes da Oficina | 8% | 3% | 4% |
| Traje dos Anais | 6% | 4% | 5% |
| Manto do Inverno | 5% | 6% | 4% |
| Vestes das Rotas | 4% | 4% | 7% |
| Traje Imperial | 6% | 6% | 3% |
| Vestes da Imperatriz | 6% | 3% | 6% |

Atualização: somente sovereign-01 a sovereign-04 são iniciais. Os demais dezoito aguardam regras de obtenção. Consulte CHECKLIST-FECHAMENTO-MVP.md para o estado atual.

Correção de direção: não existe nível/XP de conta nem pagamento de XP no fim da temporada. O rei selecionado deve ganhar XP durante o jogo por eventos validados, com efeitos de novos pontos preparados fora do mundo para reinados futuros. O mecanismo de concessão por resultado final foi retirado da migração 68. Gemas e prêmios de fim de temporada são separados de XP. A concessão de XP durante o jogo ainda precisa ser implementada; não simular progressão com um prêmio de encerramento.

## Implementação local vigente
Consulte CHECKLIST-FECHAMENTO-MVP.md. Nível e XP por rei, pontos permanentes e snapshot foram implementados localmente com a migração 69; não há nível da conta. XP nasce do maior progresso confirmado no mundo, sem prêmio de encerramento. Perfil não tem slots de equipamento. O inventário mostra propriedade; slots e popup pertencem à entrada no mundo. Migrações ainda pendentes no remoto devido a 403 na consulta SQL.
