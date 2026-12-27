# King’s World · O que o jogador encontra em cada tela

**Direção de produto de Afonso · 21/12/2026 · Reinado solo e Vale compartilhado**

O Reinado continua sendo a home, com o mapa do jogador ao fundo, um resumo e dicas de jogadas. **A lista de cidades fica em Infraestrutura. Governo abre no conselho que o jogador formou.** As cinco áreas continuam valendo até 500 pontos de influência cada.

[Direção por tela](#direcao) · [Conselho](#conselho) · [Acontecimentos](#acontecimentos) · [Roteiro de teste](#teste) · [Conversa original](#original) · [Complemento de Afonso](#complemento)

## Como usar esta referência

A última mensagem de Afonso prevalece sobre as sugestões anteriores. A análise inicial propôs abrir diretamente no mapa e reduzir tudo a quatro abas. Afonso corrigiu essa leitura. Também retirou a lista de cidades da home. **Essas três ideias anteriores ficam apenas como histórico.**

Este documento separa pedidos de Afonso, recomendações de desenho e hipóteses que ainda precisam de teste. Os exemplos de personagens, diálogos e custos da conversa não são especificações de balanceamento. O anexo comenta um vídeo. Os tempos e as notas são de quem escreveu aquela análise, sem nova avaliação do vídeo ou teste com jogadores nesta revisão.

## Diagnóstico

O jogador entra em Governo querendo saber **quem está cuidando do reino e quem precisa dele**. A tela destaca um perfil e oferece caminhos como “Corte”, “Conselho” e “Ajustar mandato”. Para continuar, ele já precisa saber como o jogo dividiu essas funções. A mesma dificuldade aparece quando várias telas oferecem maneiras diferentes de gerir a Capital.

O segundo problema é a promessa de interação. Um indicador, uma proposta com custo e um atalho de navegação aparecem com peso semelhante. O jogador lê uma tela inteira esperando decidir alguma coisa e às vezes encontra uma única ação. O inverso também acontece. Uma escolha interessante pode parecer só mais um botão.

**Critério para a primeira vista de cada área** — em poucos segundos, o jogador deve conseguir dizer o que possui, como aquilo está e o que pode fazer agora. Ao tocar, deve prever o destino. Ao agir, deve reconhecer o resultado no reino.

<a id="direcao"></a>

## 1. Direção por tela

| Destino | Pergunta de quem joga | O que aparece primeiro | O que fica a um toque |
|---|---|---|---|
| **Reinado** | O que aconteceu e por onde começo? | Meu mapa de fundo, resumo do reino e dicas que cabem na situação atual | Entrar no mapa ou seguir uma dica até a ação certa |
| **Infraestrutura** | Onde estão minhas cidades e o que falta em cada uma? | Cidades clicáveis, com imagem do tipo, nome e o problema mais relevante | Abrir a cidade, construir, ver ligações ou localizar no mapa |
| **Governo** | Quem trabalha comigo e o que propõe? | Conselho com rostos, posições ocupadas, vagas e assuntos que pedem atenção | Conhecer um herói, examinar uma proposta, nomear ou substituir |
| **Militar** | Que força tenho e o que ela consegue fazer? | Forças disponíveis, destacamentos e situação da expedição | Consultar a missão ou recrutar quando houver opções liberadas |
| **Sociedade** | Como as pessoas estão vivendo? | Satisfação geral, cidade que precisa de atenção e acontecimentos | Escolher uma resposta ou abrir a cidade afetada em Infraestrutura |
| **Legado** | O que ficou da minha história? | Feitos reais, descobertas, marcos e obras dedicadas | Rever o acontecimento, a cidade ou a descoberta |
| **Ascensão** | Qual é a próxima transformação do meu reino? | Patamar atual, próximo desafio, benefício e principal impedimento | Ver todos os requisitos ou confirmar a ascensão |

**Cinco áreas de influência** — Infraestrutura, Governo, Militar, Sociedade e Legado. Reinado é a entrada. Ascensão reúne a progressão. Juntar Legado e Ascensão em duas subabas é uma opção autorizada. Se forem reunidas, o jogador ainda precisa encontrar os pontos e os feitos de Legado diretamente.

### Reinado e mapa

- Preservar a arte do mapa e as sugestões jogáveis. A cidade deve continuar reconhecível atrás dos controles. Reservar o escurecimento às regiões que precisam de contraste.
- Uma dica pode citar uma cidade sem trazer a lista inteira para a home. “Falta moradia em Vale Verde” deve abrir a construção de uma casa **em Vale Verde**, com a cidade visível e sem gastar recursos antes da confirmação.
- O primeiro cartão deve ser útil por si só. A rolagem lateral pode oferecer alternativas. Os destinos essenciais devem continuar acessíveis sem descobrir um gesto escondido.
- Um aviso de retorno deve dizer o que mudou e permitir agir ou dispensar. Conferir legibilidade sobre uma região clara e outra escura do mapa.

### Infraestrutura e ficha da cidade

A lista pertence a Infraestrutura. Abrir a mesma cidade por um alerta de Sociedade ou por um toque no mapa deve levar à mesma ficha, já posicionada no assunto correto. Voltar deve devolver o jogador ao ponto de origem.

| Toque | Resultado esperado |
|---|---|
| Nome ou imagem da cidade | Abre a ficha dessa cidade com moradia, produção, ligação e acesso ao governador. |
| Ver no mapa | Centraliza a cidade e libera a visão da grade. |
| Construir | Abre a faixa de obras na cidade selecionada, com imagem, nome e custo. |
| Governador | Mostra quem ocupa o posto naquela cidade ou a vaga disponível. |
| Alerta de satisfação | Mostra o motivo local e uma ação pertinente, quando houver. |

Evitar botões vizinhos com nomes como “Gerir”, “Visitar” e “Abrir” quando a diferença entre os destinos só fica clara depois do toque. Uma ação de mapa pode conviver com a de gestão se o texto deixar essa diferença evidente.

<a id="conselho"></a>

## 2. Governo é a primeira tela a redesenhar

**Pedido de Afonso.** Mostrar meu conselho com posições, rostos e vagas. Quero conhecer as pessoas antes de escolher. Novas opções precisam aparecer conforme o reino evolui. Na parte inferior, quero uma faixa compacta com dez espaços de heróis, incluindo os vazios. Tocar em um retrato abre a história e as características da pessoa.

**Proposta de organização, de cima para baixo**

1. **Meu conselho.** Cada posição ocupada mostra rosto, nome, responsabilidade e cidade, quando houver. A vaga diz o que falta e oferece “Conhecer candidatos”. Um cargo ainda bloqueado informa como liberá-lo.
2. **Assuntos em pauta.** A pessoa que traz o assunto explica o que viu, por que isso importa e o que recomenda. Se não houver assunto, o jogador ainda vê quem está trabalhando e em quê.
3. **Meus heróis.** Dez espaços compactos permitem reconhecer quem está em exercício, disponível ou ainda por conhecer. Um espaço vazio não parece um botão habilitado sem função.
4. **Perfil sob demanda.** Tocar no rosto apresenta a pessoa, sua característica, um feito ou conselho concreto e o efeito de uma eventual nomeação. A troca só acontece depois de uma ação explícita. Mostrar a vaga que ficará aberta se alguém mudar de posto.

**Ocupantes do conselho e coleção de heróis são conjuntos diferentes.** Dez espaços de heróis não implicam dez cargos ativos. Quando o primeiro posto está vazio, a tela pode ensinar a preenchê-lo sem forçar uma contratação às cegas. Quando já está ocupado, o jogador deve chegar diretamente ao responsável.

### Cargos ou focos?

Afonso levantou a possibilidade de substituir a escolha de foco por cargos. Vale experimentar primeiro uma separação simples. O **cargo** define a responsabilidade. A **pessoa** traz uma habilidade e uma maneira de aconselhar. Uma **prioridade** só merece um controle adicional se mudar uma decisão que o jogador entenda.

Exemplo ilustrativo com a mesma colheita em três leituras. A interface deve usar o contexto real e só exibir opções existentes.

| Quem fala | O que percebe | Exemplo de fala curta |
|---|---|---|
| Maelis | Abastecimento | “A colheita cobre o consumo. Podemos separar uma remessa sem tocar na reserva.” |
| Victor | Comércio | “O padeiro paga pela farinha. Com esse ouro podemos adiantar a próxima obra.” |
| Mira | Bem-estar | “A colheita vai bem, mas a Capital continua lotada. Vale conferir as moradias.” |

A diferença útil está no que cada um percebe e sugere. Trocar apenas o retrato e o texto mantendo a mesma ação produziria a mesma sensação de escolha vazia. Antes de substituir os mandatos atuais, verificar como manter os efeitos já conquistados e as nomeações de partidas salvas.

<a id="acontecimentos"></a>

## 3. Sociedade e decisões que valem o toque

**Sociedade mostra o conjunto. Infraestrutura aprofunda cada cidade.** Recomendo testar uma satisfação geral ponderada pelo número de moradores, acompanhada do alerta mais importante. Uma média alta pode esconder uma vila em dificuldade. Exibir o nome da vila, a causa conhecida e o acesso à ficha. O cálculo, o limite do alerta e a distinção entre satisfação temporária e permanente ainda precisam de validação.

Um acontecimento em Sociedade começa com o que aconteceu à população. Se um conselheiro for o autor, seu rosto pode aparecer no cartão. Governo pode apontar para o mesmo assunto. Resolver em um lugar deve encerrar a pendência nos demais, inclusive na home.

### Como distinguir as interações

| Tipo | Exemplo | Apresentação indicada |
|---|---|---|
| Informação | Produção por hora | Número ou resumo. Detalhe opcional com indicação clara de toque. |
| Ação | Receber mantimentos sem custo ou alternativa | Um botão curto e confirmação do resultado. |
| Escolha | Nomear um governador | Comparar pessoas e efeitos antes de confirmar. |
| Objetivo | Chegar a Próspero | Progresso e próximo passo viável. |
| Decisão | Usar a mesma remessa para obter ouro ou materiais | Alternativas comparáveis, com custo, consequência e o que se perde ao escolher. |

### Exemplo para testar com uma regra que já existe

**Uma colheita, dois compradores**
“O celeiro está quase cheio. Temos uma remessa disponível.”

| Resposta | Custo | Resultado |
|---|---|---|
| Vender farinha | 24 alimentos | +7 ouro |
| Trocar por madeira | 24 alimentos | +16 materiais |

O jogo já calcula essas ofertas quando há moinho, celeiro, excedente e condições de estoque. Mostrar as duas lado a lado ou empilhadas quando ambas estiverem disponíveis. Se só uma for viável, explicar o impedimento relevante. Ao confirmar, descontar uma única remessa, encerrar a outra oferta e mostrar o novo saldo. Fechar o cartão sem escolher não deve gastar nada.

**Resultados por chance são opcionais.** Primeiro testar escolhas de resultado conhecido. Se depois houver risco, mostrar a chance e a consequência antes da resposta, registrar o resultado uma vez e impedir que recarregar sorteie de novo. Afonso prefere retirar essa ideia se ela deixar a experiência lenta ou visualmente pesada.

## 4. Militar, Ascensão e Legado

- **Militar.** Começar pelas forças e pelo que está acontecendo com elas. Se ainda não houver tropa, mostrar qual ação libera a primeira possibilidade. Recrutamento pode virar uma subaba quando houver variedade suficiente. A progressão dos tipos de unidade ainda precisa de desenho.
- **Ascensão.** Mostrar a próxima mudança e o que ela traz ao reino. Se faltam 17 pontos, oferecer uma jogada que contribua e deixar os outros requisitos disponíveis para consulta. Ocultar patamares distantes é uma hipótese. O custo e as condições da confirmação precisam continuar claros.
- **Legado.** Dar destaque a uma conquista que aconteceu naquela partida, com cidade e consequência. Se ainda não houver feitos, mostrar uma oportunidade alcançável. O polimento vem depois dos fluxos de Governo, Infraestrutura e Sociedade.

## 5. O que a leitura do código acrescenta

Verificação pontual dos arquivos locais em 21/12/2026. Estes pontos servem para localizar o trabalho futuro. As propostas deste documento ainda não foram implementadas.

| Arquivo | Constatação relevante |
|---|---|
| [RealmTabs.tsx](../native-app/prototype/RealmTabs.tsx) | As abas usam destinos internos diferentes dos rótulos. Governo abre `court`, Legado abre `council` e Ascensão abre `legacy`. Conferir o rótulo visível ao revisar cada fluxo. |
| [ReignHome.tsx](../native-app/prototype/ReignHome.tsx) | Governo já consegue destacar um ocupante, mas “Ver perfil” é a ação principal. “Ajustar mandato” leva à gestão da cidade. “Corte” e “Conselho” são saídas adicionais. Legado também exibe propostas acionáveis. |
| [CityDirectory.tsx](../native-app/prototype/CityDirectory.tsx) | Já existe uma ficha com Resumo, Governador e Decisões. É o primeiro componente a avaliar para concentrar a gestão da cidade. |
| [governance.ts](../native-app/prototype/governance.ts) | Há seis governadores configurados neste sistema, com habilidades e patamares. O mandato é por cidade. Os dez espaços visuais pedidos não provam que existam dez heróis funcionais nessa modalidade. |
| [campaign.ts](../native-app/prototype/campaign.ts) | `realmInfluence` calcula as cinco áreas com teto individual de 500. A satisfação estrutural conta para influência. As ofertas de farinha e madeira já existem. |
| [CampaignPanel.tsx](../native-app/prototype/CampaignPanel.tsx) | A alternativa da colheita já pode ser selecionada antes da aprovação. É um bom caso para testar se o jogador percebe as duas opções e o custo compartilhado. |

## 6. O que ainda está em aberto

- Quais cargos existem, quantos ficam ativos e como se relacionam com os governadores de cidade.
- Quais dez heróis compõem a faixa, o que cada um faz e como o jogador os conhece.
- Quando abrir Recrutamento, quais unidades liberar e que decisões o jogador pode tomar com elas.
- Como resumir satisfação e em quais acontecimentos o risco melhoraria a escolha.
- Se Legado e Ascensão compartilham uma tela e quanto da progressão futura revelar.

<a id="teste"></a>

## 7. Ordem sugerida e roteiro de teste

Começar por **Governo com uma cidade sem governador e outra já governada**. Em seguida, ligar a ficha única de Infraestrutura aos avisos de Sociedade. Revisar os atalhos do Reinado depois que esses destinos estiverem claros. Militar, Ascensão e Legado vêm na sequência. Manter o mapa e as regras de influência durante essa comparação.

Pedir a alguém que nunca jogou para cumprir as tarefas abaixo sem indicar botões. Repetir com um reino novo e um desenvolvido. Anotar o primeiro toque, as voltas, onde a pessoa hesitou e o que ela esperava que acontecesse.

| Tarefa | Sinal de que o fluxo funciona |
|---|---|
| “Mostre quem governa sua capital.” | Encontra o rosto e a cidade sem entrar no catálogo de candidatos. |
| “Conheça outra pessoa sem mexer no seu conselho.” | Abre o perfil e volta sem alterar uma nomeação. |
| “Qual cidade está pior? Vá até ela.” | Identifica o alerta em Sociedade e abre a cidade certa em Infraestrutura. |
| “Use a colheita para ajudar numa obra.” | Percebe a opção de materiais e explica por que abriu mão do ouro. |
| “Construa uma casa nessa cidade.” | Continua vendo a cidade, entende o preço e confirma no local pretendido. |
| “O que falta para seu reino mudar de nível?” | Consegue apontar um próximo passo sem percorrer todas as áreas. |
| “Volte amanhã e descubra o que mudou.” | Lê o aviso de retorno e encontra uma consequência concreta na cidade ou no conselho. |

**Regra de revisão para cada menu** — o que posso fazer aqui? O que estou escolhendo? O que muda depois? Isso exige uma tela inteira? Se a única coisa útil for uma ação simples, experimentar colocá-la no lugar em que a necessidade surgiu.

<details>
<summary>Índice das observações sobre o vídeo citado na conversa</summary>

| Tempo aproximado | Observação registrada |
|---|---|
| 00:00 | Pouca presença do mapa diante da influência. |
| 00:08 | Ações escondidas na rolagem horizontal. |
| 00:16 | Botões demais na gestão da Capital. |
| 00:24 | Leitura excessiva no Conselho. |
| 00:30 | A janela da cidade cobre o mapa. |
| 00:40 | Sobreposição entre Governo e Corte. |
| 00:48 | Rostos dos governadores pequenos. |
| 00:54 | Área militar bloqueada ocupa uma tela inteira. |
| 00:57 | Requisitos de ascensão competem entre si. |
| 01:09 | Contraste insuficiente no cartão de retorno. |
| 01:12 | Livro do Reinado pouco ligado à história da partida. |

</details>

---

<a id="original"></a>

## Anexo A · Conversa original

Texto integral de `Texto colado.txt`, com a grafia, os exemplos e as referências como recebidos. As linhas com nomes de sites pertencem ao texto enviado.

```text
Vc rem q tentar entender pq vc rem qi gigante
Mas tem q saber o q ta dificil de entender ou ruim e lixo pra melhorar
Nao seja bonzinho pq qiero qualidade e ta muito ruim ainda essa porra
O problema do King's World, pelo que vi nesse vídeo, é mais profundo do que estética. Você tem um jogo de construção de cidades cuja interface parece um sistema administrativo de um reino.

As ilustrações são bonitas isoladamente, mas o conjunto não está funcionando como jogo. Existe uma quantidade enorme de informação, conceitos, botões e caminhos de navegação disputando a atenção do jogador. E, principalmente, falta uma conexão emocional com o que está sendo construído.

Vou avaliar como se eu fosse um jogador novo, sem conhecer todas as mecânicas que desenvolvemos.

1. A tela inicial não vende o jogo
Problema crítico
O protagonista da tela é a pontuação de influência, quando deveria ser o meu reino.

Nos primeiros segundos aparecem influência, pontos para Próspero, cinco indicadores de recursos, construções, economia, escolha de área e sete abas inferiores.

Mas o que eu realmente quero fazer quando entro em um jogo medieval?

Ver minha cidade.

Construir alguma coisa.

Descobrir o que aconteceu enquanto estive fora.

Tomar uma decisão interessante.

Sentir que meu reino está evoluindo.

O próprio botão Entrar no mapa revela um problema conceitual. O mapa parece ser uma funcionalidade secundária, quando deveria ser o coração do jogo.

Eu inverteria completamente essa hierarquia.

2. As sete abas inferiores são excessivas
Aba

Problema

Reinado

Genérica demais.

Infraestrutura

Parece terminologia de administração pública.

Governo

Compete conceitualmente com Reinado.

Militar

Ocupa espaço permanente mesmo estando zerada.

Sociedade

Não deixa evidente o que posso fazer.

Legado

Interessante, mas não é uma necessidade constante.

Ascensão

É uma progressão, não necessariamente um destino de navegação.

Além disso, as cores diferentes, os números, os ícones e as bordas deixam a interface visualmente barulhenta.

Você está transformando as categorias de pontuação do jogo em categorias de navegação. Essas duas coisas não precisam ser iguais.

3. A navegação é confusa de verdade
Entre aproximadamente 15 e 45 segundos, fica evidente que existem vários caminhos para acessar praticamente as mesmas funcionalidades.

Por exemplo, a Capital pode ser acessada pelo mapa, por Cidades, por Infraestrutura, pelo Governo e pela Corte.

E aparecem ações como:

Gerir Capital.

Visitar Capital.

Governo da cidade.

Ver no mapa.

Gerir cidade.

Ajustar mandato.

Decisões.

Qual é a diferença prática entre elas? Um jogador novo não sabe.

O jogo exige que o jogador aprenda a organização interna do sistema antes de conseguir jogar. Isso é um erro grave de UX.

4. A direção artística não é consistente
Existem três estilos visuais competindo:

Rimworld meets Banished in this blandly-named city-builder | PC Gamer
Mapa

Estilizado e contemplativo.
Queen Maeril Dawnbreak Character in Ashmyrr | World Anvil
Personagens

Realistas e dramáticos.
Reino-Arcano de Lorunnia Organization in Gondwana | World Anvil
Cenários

Ilustrações medievais detalhadas.
Essas são referências dos estilos, não imagens extraídas do vídeo.

Individualmente, eles funcionam. Juntos, parecem partes de jogos diferentes.

Outro problema é que praticamente todas as telas usam a mesma receita: imagem de fundo, filtro verde escuro, caixa verde, borda fina, texto branco e botão dourado.

Depois de algumas telas, tudo parece igual. Não existe identidade visual própria para cada atividade.

5. O Conselho está muito ruim
Por volta dos 24–30 segundos, aparece a tela de rede de cidades.

O jogador recebe uma explicação sobre estimativa de produção, consumo local, excedente e reservas, seguida de números de alimentos, materiais e ouro.

Isso é um relatório contábil com uma pintura medieval atrás.

O Conselho deveria ser um dos elementos mais interessantes do King's World. Deveria parecer que existem pessoas governando comigo, trazendo problemas e oportunidades.

Compare as duas abordagens:

Abordagem administrativa atual
Rede de cidades

Capital

Estimativa para a próxima hora. A colheita cobre primeiro o consumo local.

+1,6 alimentos/h

+5 materiais/h

+3 ouro/h

Exemplo de abordagem proposta
無料のAI画像・動画生成と投稿コミュニティ | SeaArt AI
Maelis Verdan

Governadora da Capital
Nossa colheita está garantindo o abastecimento da Capital. Podemos começar a preparar a expansão do reino.

Abastecimento sustentável

Consultar propostas

Os dados continuam existindo. Mas passam a sustentar a experiência, em vez de serem a experiência inteira.

6. Os governadores não parecem personagens
Maelis, Mira, Victor e os outros deveriam ser uma das grandes particularidades do jogo.

Porém, a Corte apresenta seis retratos pequenos, botões e descrições de benefícios. Parece uma seleção de modificadores passivos.

Eu não sinto que estou nomeando alguém para governar uma cidade. Sinto que estou equipando um bônus.

Faltam personalidade, presença, acontecimentos, opiniões e consequências perceptíveis das decisões.

Não precisa criar dezenas de mecânicas novas. Precisa apresentar melhor as que já existem.

7. A ascensão parece uma lista de tarefas
Por volta de 56 segundos, a tela de ascensão mostra:

Influência: 253/270.

Cidade apta.

Estrada, moradores e satisfação.

Materiais e ouro.

Escolher área.

É compreensível como sistema de requisitos, mas pouco empolgante como conquista.

A passagem de Rústico para Próspero deveria transmitir a sensação de que o reino entrou em um novo capítulo.

O jogador deveria desejar a transformação visual da cidade, o crescimento do castelo e o reconhecimento do reino. Os 270 pontos deveriam ser apenas o mecanismo por trás disso.

8. Problemas específicos que precisam ser corrigidos
Momento aproximado

Problema

00:00

Mapa pequeno, escurecido e subordinado à influência.

00:08

Carrossel horizontal esconde funcionalidades importantes.

00:16

Excesso de botões na gestão da Capital.

00:24

Conselho excessivamente textual.

00:30

Janela da cidade cobre boa parte do próprio mapa.

00:40

Governo e Corte com funcionalidades sobrepostas.

00:48

Retratos dos governadores pequenos e pouco valorizados.

00:54

Tela inteira dedicada a uma funcionalidade militar ainda bloqueada.

00:57

Ascensão com requisitos demais disputando atenção.

01:09

Cartão de retorno com contraste péssimo, quase ilegível.

01:12

Livro do Reinado parece uma galeria de imagens genéricas.

9. Como eu reorganizaria o jogo inteiro
Reduziria as sete abas para quatro.


Mapa

Contemplar e construir
Cidades

População e economia
Conselho

Governadores e decisões
Reinado

Ascensão e legado
Esboço estrutural de navegação, não proposta de arte final.
Infraestrutura, Governo, Militar, Sociedade e Legado continuariam existindo como sistemas de desenvolvimento. Só deixariam de ocupar a navegação principal.

10. Minha avaliação atual
Conceito do jogo

8/10

Potencial das mecânicas

8/10

Ilustrações individuais

7/10

Coerência visual

4/10

Clareza para novos jogadores

3/10

Navegação

3/10

Imersão medieval

4/10

Sensação de estar jogando

3/10

Qualidade percebida da experiência atual
4/10
São notas subjetivas de design, não resultados de testes com jogadores. Analisei quadros do vídeo de 79 segundos; não consegui avaliar precisamente latência, haptics, áudio ou todas as transições.

O que eu faria agora
Pararia de adicionar funcionalidades. Não investiria em novas ilustrações, governadores, construções ou sistemas antes de resolver a estrutura.

A ordem de trabalho seria:

Reformular a navegação inteira.

Transformar o mapa na experiência principal.

Unificar todas as formas de gerenciar uma cidade.

Reconstruir o Conselho como experiência de decisões.

Retirar pelo menos metade das informações permanentemente visíveis.

Transformar ascensões em acontecimentos memoráveis.

Unificar a direção artística.

Desde o início, a proposta do King's World era contemplação, construção e governança, sem virar uma planilha nem depender de guerra obrigatória. A versão atual está se afastando dessa proposta pela forma como apresenta suas mecânicas.

O jogo precisa fazer o jogador se sentir dono de um reino, não funcionário dele.

Reinado e tipo home eu quero manter
Com as dicas de jogadas como esta
Pode ter a lista de cidades la sei la
Wnfim o proble ata enuns menus q parece planilha parece una decisao mas no fundo nem é... Nm é um botao quase kkkk
Agora entendi melhor. O problema não é ter uma interface de gestão. É a interface simular uma profundidade que a interação não entrega.

O Reinado pode continuar como Home, com dicas de jogadas, situação do reino, progresso e até a lista de cidades. Não mexeria nessa essência.

O problema está nos menus seguintes.

1. Falsas decisões
Uma decisão deveria envolver alternativas, vantagens, desvantagens ou consequências. Se existe apenas um botão para receber um benefício, isso é uma ação, não uma decisão.

Interação

O que realmente é

Receber mantimentos

Ação

Nomear governador

Escolha

Consultar produção

Informação

Cumprir requisitos de ascensão

Objetivo

Investir em abastecimento ou expansão

Decisão estratégica

O jogo está dando praticamente o mesmo peso visual para todas essas coisas.

2. Telas inteiras para interações minúsculas
Esse talvez seja o maior problema.

Você entra em um menu, lê três parágrafos, vê quatro indicadores, encontra uma imagem bonita e, no final, só existe um botão para apertar.

A complexidade da interface é muito maior que a complexidade da jogada.

Se uma ação é simples, sua interface também deveria ser simples.

3. Como deveria funcionar uma decisão
Interação superficial
Medieval and Middle Ages History Timelines - Castles Index Page
Feira da Capital

A feira promove o comércio e melhora o bem-estar dos moradores.

Custo: 8 ouro

Benefício: +8 satisfação

Realizar feira
Exemplo de decisão estratégica
O próximo investimento

Mira propõe utilizar o tesouro para melhorar a vida na Capital.

Realizar feira

8 ouro · Satisfação temporária

Melhorar abastecimento

8 ouro · Reserva de alimentos

Preservar o tesouro

Guardar recursos para expansão

Exemplo conceitual, não necessariamente uma nova mecânica a implementar.

Também não precisamos transformar toda ação simples em uma decisão complexa. Algumas coisas só precisam de um botão rápido.

4. O que manter e o que questionar
Sistema

Direção

Reinado

Manter como Home, com dicas de jogadas.

Mapa

Manter como espaço de construção e contemplação.

Cidades

Simplificar a gestão individual.

Infraestrutura

Questionar a necessidade de um menu próprio.

Governo

Eliminar etapas e falsas decisões.

Militar

Não ocupar espaço sem jogabilidade disponível.

Sociedade

Verificar se existe interação suficiente para justificar a tela.

Legado

Valorizar conquistas reais.

Ascensão

Manter a progressão, simplificar a apresentação.

5. A regra que eu aplicaria ao jogo inteiro
Antes de reformular visualmente qualquer menu, responderia quatro perguntas:

O que o jogador pode efetivamente fazer aqui?

Existe alguma escolha interessante?

O que muda no reino depois dessa interação?

Essa interação realmente precisa de uma tela inteira?

Se não houver uma boa resposta, fundir, simplificar ou eliminar o menu.

Acho que precisamos fazer uma auditoria de jogabilidade, não apenas de interface. Identificar quais sistemas são jogos de verdade, quais são informações e quais são apenas botões disfarçados de mecânicas.

Porque deixar uma planilha bonita não resolve o problema de ela continuar sendo uma planilha.

A questão e que o jogo é 5 areas de ate 500 influencia cada entao isso twm q manter a qiestao tem q ser cada tela ter coisas uteis e faceis de entender e mostrar o negocio certo tipo no governo
Tinha q mostrar meu consselho nao o menu de carinhas w eu posso contratar sei la sabe ta mt burro tudo
Exatamente. Eu estava tentando resolver o problema reduzindo a navegação, mas isso descaracterizaria a estrutura do jogo.

As cinco áreas de até 500 pontos de influência devem permanecer. O problema é que cada área está apresentando seus sistemas em vez de apresentar aquilo que o jogador conquistou e governa.

O exemplo do Governo é perfeito. Quando entro em Governo, quero ver meu governo, não um catálogo de pessoas contratáveis.

A identidade de cada tela
Tela

O que deveria protagonizar

O que deveria ser secundário

Reinado

Meu reino, cidades e sugestões de jogadas

Indicadores detalhados

Infraestrutura

Minhas construções, produção e conexões

Catálogo de construções

Governo

Meu conselho e meus governadores

Contratação de personagens

Militar

Minhas forças e capacidade de defesa

Recrutamento

Sociedade

Minha população e sua qualidade de vida

Tabelas de modificadores

Legado

Minha história e minhas conquistas

Requisitos de conquistas futuras

Ascensão

Minha posição atual e próxima transformação

Detalhamento dos requisitos

Governo — como deveria ser
Conselho Real
Governo do reino
Influência de Governo

120 / 500

君王之塔 攻略中心
Seus governadores

Pin auf character art
Maelis

Capital
Abastecimento

Rommilyser Mark - Caya von Gugelforst
Mira

Vale Verde
Bem-estar

Morrowind Role-Play: The Merchant
Victor

Vila do Sul
Comércio

Assuntos do Conselho

Proposta de Maelis

Reforçar as reservas de alimentos da Capital.
Gerenciar nomeações

Exemplo de hierarquia visual, com valores e imagens ilustrativos.
A contratação só aparece quando eu quero substituir alguém ou preencher um cargo vago. Não precisa ficar esfregando seis personagens na minha cara toda vez que entro no Governo.

O erro de design que se repete
O jogo está mostrando o que posso adquirir, em vez de mostrar o que possuo.

Governo deveria mostrar meu conselho, não os candidatos.

Infraestrutura deveria mostrar meu patrimônio, não um catálogo.

Sociedade deveria mostrar como meu povo vive, não apenas porcentagens.

Militar deveria mostrar minhas forças, não uma loja de unidades.

Legado deveria mostrar o que realizei, não somente o que falta realizar.

Cada uma das cinco áreas também precisa responder naturalmente:

O que tenho? Como está? O que posso fazer para melhorar?

E os 500 pontos de influência representam o desenvolvimento daquela área, sem precisar transformar a tela inteira em um checklist de pontuação.

Essa reformulação preserva a estrutura fundamental do King's World. Não exige inventar cinquenta mecânicas novas. Exige parar de organizar as telas pela lógica do banco de dados e começar a organizá-las pela perspectiva de quem governa o reino.
```

<a id="complemento"></a>

## Anexo B · Direção de Afonso após a conversa

Última mensagem completa sobre as telas, mantida com a grafia original.

```text
vou te falar mina etlas ideais \
home com dicas e resumo e nao a lista de cidades e o fundo ser o mapinha nows e coisas q podem levar a outras telas mas vamos ter as telas vbem firmes pra la q vc ve tal coisa facilmente \
2- infra ve as cidades clicando e cada uma e tal
3- governo meu conselho com os slots e os rostos, sem decidir gente antes de eu conhecer e com opcoes reais q aumentam com o nivel das coisas e essas pesosoas existiriem meio q isso terem boas dicas e diferentes , e talvez por o cargo, ao inves do que ele foca, ter os cargos disponivesis nos slots, ai ele tem as caracteristicas dele sei la
e embaixo quero ver os 10 herois com os slots vazios tambem sei la pode ser pequenininho e ao clicar abre algo sobre ele
4- militar  - stats e talvez o recrutamento ser outra aba dentro, ai vai liverando os tipos de coisa q vc pode recrutar com o tempo
5- sociedade - sim , meio q aqui seria algo bom de decisoes tipo cards de acontecimentos e vc clicar em outcomes com chances de dar errado ou certo sei la mas se for fazer ficar lento e feio nem faz essa porra, nao sei se satisfacao e tal seria bom ver cidade por cidade pode ter a media da dsatisfacao de cada uma e se alguma tive rbaia chama atencao pra ela sei la se quiser ver uma pro uma vai no infra sei la
6- legado e ascensao vc pode juntar se quisr, em duas subabas, e um deles mostra o desafio de subir talvez escondendo os proximos sei la e o legado é suas conquistas a tela menos importante mas tambem vai ser polida depois
```
