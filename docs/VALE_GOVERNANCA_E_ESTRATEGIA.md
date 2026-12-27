# King’s World — Governança e profundidade estratégica

O primeiro reinado jogável conecta fundação, construção, produção, sociedade, ascensão e luxo. O teste de três dias encontrou uma escolha com consequência concreta quando há escassez. Sob fartura, as estratégias produzem perfis diferentes, mas o crescimento e as reservas convergem rapidamente. A próxima prova de gameplay deve verificar se delegar muda o que acontece entre visitas.

## Primeira versão dos mandatos

No painel da cidade, nomeie um governador, escolha a diretriz e defina a autonomia. Salvos anteriores começam em **Pedir aprovação**. Os limites de 8 ou 16 ouro são por cidade e valem em qualquer janela de 24 horas simuladas. Permitem também trocas de excedente dentro das reservas. No Conselho, é possível alterar os pisos protegidos de alimentos, materiais e ouro. Os pisos iniciais são 24, 18 e 15, respectivamente. Um investimento direto do soberano pode utilizar esses recursos.

| Mandato | Quando age | Consequência |
| --- | --- | --- |
| Abastecimento | A rede produz menos do que consome e tem menos de 24 alimentos | Encomenda de 32 alimentos por 8 ouro. Maelis consegue 40 pelo mesmo preço. |
| Bem-estar | A cidade tem pelo menos três moradores, satisfação abaixo de 83% e perspectiva de abastecimento para as próximas oito horas | Feira de 8 ouro eleva a satisfação imediatamente em até 5 pontos. Mira obtém até 8. O efeito é temporário e há pelo menos 72 horas entre feiras na mesma cidade. |
| Comércio | O consumo está coberto, os alimentos ultrapassam o limiar de excedente e o tesouro tem margem | Venda de 24 alimentos rende 4 ouro, ou 6 com Victor. A venda respeita a reserva de alimentos. |

O motor verifica oportunidades a cada oito horas simuladas. As recomendações que continuam relevantes podem ser autorizadas no Conselho mesmo com autonomia desativada. Cada execução registra cidade, governador, custo e benefício. Obras e investimentos no Castelo continuam sendo decisões do jogador. O Conselho usa as rotas existentes para planejar uma fundação, uma obra ou um aprimoramento de luxo.

Um retorno agora liquida até 30 dias de simulação local. Num controle de 72 horas, o tesouro e os recibos de um retorno único foram idênticos aos de três retornos diários com as mesmas ordens. Na escassez, Maelis fez três compras de 40 alimentos com limite de 8 ouro por 24 horas. A Capital terminou com 73,35% de satisfação e três cidades qualificadas para a ascensão. Sem autonomia, a Capital terminou com 69,12% e apenas uma cidade se qualificou. A colheita permaneceu abaixo do consumo nos dois cenários. A feira de Mira entregou 8 pontos pelo mesmo preço da feira de outro governador, que entregou 5. Adicionar serviços suficientes dispensou a feira. Victor vendeu 24 alimentos por 6 ouro em situação de excedente, e a venda foi bloqueada com a reserva protegida ou o tesouro de ouro cheio.

As seções abaixo registram o diagnóstico anterior aos mandatos. O script de simulação agora inclui os dois conjuntos de cenários e a regra de ausência atual. [Simulação](../scripts/simular-governanca-vale.mjs)

## Implementado no reinado jogável

| Sistema | O que acontece no mapa atual |
| --- | --- |
| Tesouro e recursos | Alimentos, materiais e ouro compartilham um tesouro entre cidades ligadas por estradas territoriais válidas até a capital. Uma cidade desconectada vive da própria colheita e fica fora das trocas com o tesouro. A estrada decide o acesso à rede. Comprimento e pavimento ainda carecem de efeito econômico. |
| Produção e consumo | Fazendas e pomares colhem alimentos. Moinhos multiplicam uma colheita existente. Celeiros ampliam a reserva. Forjas e corporações produzem materiais. Mercados, bancas e corporações geram ouro. A prefeitura fornece materiais e cuidado. Cada morador consome 0,32 alimento/h. Com três celeiros rústicos e três cidades ligadas, os limites são 195 alimentos, 250 materiais e 185 ouro. A reserva cheia perde o ganho excedente da simulação. |
| Construção e desenvolvimento | Obras e melhorias funcionais são pagas e aplicadas imediatamente. Há três estágios funcionais, Rústico, Desenvolvido e Próspero. Uma casa rural rústica comporta quatro pessoas, uma fazenda rústica gera quatro alimentos/h e uma forja rústica gera quatro materiais/h antes dos modificadores. O catálogo de cerca de 30 famílias é a referência de produto e há peças com função descritiva que ainda carecem de regra no motor. |
| População e necessidades | Cada cidade acompanha moradores, vagas, satisfação e acesso a alimentos. Cresce até 0,55 morador/h se houver vaga, abastecimento de ao menos 99% e satisfação de 60% ou mais. Enfermaria, jardins e fontes podem elevar satisfação. Falta de comida e superlotação derrubam o alvo de satisfação. Abaixo de 70%, cai a eficiência de produção. A falta também reduz a receita efetiva de ouro. |
| Heróis e governadores | Maelis Verdan tem Colheita, Mira Valessa tem Bem-estar e Victor Caelmont tem Comércio neste protótipo. Cada herói governa uma cidade por vez. Ao transferi-lo, a diretriz da cidade de origem continua em vigor. O herói reforça o efeito da diretriz correspondente. Personalidade existe como identidade narrativa no catálogo original. O protótipo ainda carece de efeitos de temperamento, julgamento e iniciativa. |
| Fundação | A capital começa com o Castelo Real rústico já instalado. Cada nova cidade custa 48 materiais e 24 alimentos e inclui prefeitura, casa e ligação inicial até a rede, com três moradores e satisfação inicial de 72%. A reserva é fixa desde a fundação. O mapa de prova comporta a capital e até cinco fundações. O jogador escolhe terreno e nome, e o sistema valida espaço, água, distância e possibilidade de conexão. |
| Ascensão | O soberano celebra pelo Conselho, também acessível pelo Castelo Real. A primeira ascensão pede duas cidades ligadas, cada uma com seis moradores e 70% de satisfação, além de 18 materiais e 15 ouro. As seguintes pedem três, quatro e cinco cidades ligadas, com satisfação mínima de 74%, 78% e 82%, respectivamente. A cerimônia desbloqueia a próxima categoria de luxo e a partida continua. |
| Luxo | Rústico, Próspero, Nobre, Real e Imperial. Hoje há suporte às cinco aparências para Casa rural, Prefeitura e Castelo Real. O Castelo é único na capital. Investir em luxo preserva a função e o lote e consome materiais e ouro. O jardim formal já é uma peça de bem-estar. Uma trilha imperial própria para jardins ainda está por desenvolver. |
| Ausência | A campanha é salva localmente e acerta o tempo passado quando o jogador reabre ou volta à tela. Em primeiro plano, o relógio atualiza em intervalos de 30 segundos. O cálculo utiliza o estado anterior à visita e opera também para cidades fora da câmera. Uma ausência contínua de 72 horas credita somente 24. O modo de teste pode adiantar oito horas por vez. O Conselho mostra saldo do império e, por cidade, diretriz, governador, crescimento e variação de satisfação. |
| Conselho | O jogador pode aceitar uma oferta por oito horas simuladas. Abaixo de 24 alimentos, oferece 32 alimentos por 8 ouro. Acima ou no limiar, oferece 22 materiais por 10 ouro. A decisão é manual e o governador ainda carece de acesso à oferta. |

### O que uma diretriz realmente muda

| Diretriz | Sem governador correspondente | Com o governador correspondente |
| --- | --- | --- |
| Equilíbrio | Valores-base | Valores-base |
| Abastecimento | +20% à colheita | +33% com Maelis |
| Bem-estar | +3 pontos de cuidado. Até +8,4 pontos percentuais no alvo de satisfação | +4,95 de cuidado. Até +13,86 pontos percentuais com Mira |
| Comércio | +30% à produção de ouro | +49,5% com Victor |

A competência multiplica por 1,65 apenas o bônus da diretriz. Um governador fora de sua especialidade deixa a diretriz com o efeito padrão. A satisfação observada também depende de alimento, lotação, limites da fórmula e tempo para convergir. Cada cidade pode ter uma composição diferente de vagas, serviços e colheita. Dentro da rede, porém, a escassez do estoque compartilhado afeta todas pela mesma proporção. A diferença local vem dos seus serviços, vagas e diretrizes.

## Simulação comparativa de três dias

Executei o motor do jogo diretamente com uma capital e duas fundações válidas, todas ligadas. Cada cidade tinha três casas, uma prefeitura, uma fazenda, uma forja, um mercado, um jardim e um celeiro. O Castelo da capital foi mantido e o script verificou que os indicadores de base eram idênticos antes das diretrizes. Cada cidade começou com seis moradores, 12 vagas e 72% de satisfação. Usei o tesouro inicial do jogo e três acertos de 24 horas. As obras e os saldos iniciais são uma montagem experimental. Os três dias seguem sem compras ou novas construções, para isolar as diretrizes.

| Cidade | Escolha | População no dia 1 / 2 / 3 | Satisfação no dia 3 | Colheita/h no dia 3 | Ouro/h no dia 3 |
| --- | --- | --- | ---: | ---: | ---: |
| Capital | Maelis · Abastecimento | 12 / 12 / 12 | 73,40% | 5,32 | 3,00 |
| Aurora | Mira · Bem-estar | 12 / 12 / 12 | 87,26% | 4,00 | 3,00 |
| Ponte Nova | Victor · Comércio | 12 / 12 / 12 | 73,40% | 4,00 | 4,485 |

As rendas da tabela são taxas potenciais, calculadas antes do limite do tesouro. Materiais e ouro chegaram ao teto no primeiro dia. O estoque de alimentos passou por 125,52 e 168,72 antes de atingir 195 no terceiro dia. As três cidades já satisfaziam a exigência da primeira ascensão na montagem inicial. Esse cenário mede os efeitos das diretrizes e a saturação do tesouro. Para medir desbloqueio, usei a variação de escassez abaixo.

Mantendo as mesmas diretrizes e removendo os governadores um de cada vez, a colheita da Capital caiu de 5,32 para 4,80/h, o cuidado de Aurora de 7,95 para 6 e o ouro de Ponte Nova de 4,485 para 3,90/h. Assim, é possível atribuir a diferença entre os dois valores ao herói. A defesa mais forte de Victor hoje é obter ouro mais cedo quando o soberano tem onde gastá-lo. Com o tesouro cheio, o bônus deixa de mudar o saldo. A vantagem de Mira oferece margem para satisfação e requisitos de ascensão, com a mesma taxa de crescimento das outras cidades quando sobram alimentos e moradia.

### Escassez e mudança de estratégia

Mantive uma fazenda por cidade, adicionei uma quarta casa a cada uma e comecei com 16 moradores por cidade e 12 alimentos no tesouro. Rodei as mesmas primeiras 24 horas nos dois caminhos. Em um caminho, mantive Comércio em Ponte Nova. No outro, mudei Victor para Abastecimento depois do primeiro dia. Ele permaneceu no cargo e passou a aplicar o bônus padrão de Abastecimento.

| Ao fim do dia 3 | Manter Comércio | Mudar Ponte Nova para Abastecimento |
| --- | ---: | ---: |
| Saldo de colheita do império | −2,12 alimentos/h | −1,24 alimentos/h |
| Satisfação da Capital e de Ponte Nova | 69,12% | 70,90% |
| Satisfação de Aurora | 82,98% | 84,76% |
| Ouro potencial de Ponte Nova por hora | 4,45 | 3,00 |
| Cidades qualificadas para a primeira ascensão | 1 de 2 exigidas | 3 para 2 exigidas |
| Estoque de alimentos | 0 | 0 |
| População em cada cidade | 16 | 16 |

A troca recuperou a elegibilidade da ascensão já no segundo dia graças à melhoria de satisfação. A perda de receita é real enquanto há espaço no tesouro. Nesta montagem, o ouro já estava no teto; o custo apareceu na produção potencial. A escassez persistiu nos dois casos. Uma encomenda de mantimentos daria fôlego e uma fazenda adicional mudaria a capacidade de produção. São decisões diferentes de remanejar uma diretriz. Como o modelo preserva a população em escassez, a reação da cidade é visível sobretudo em satisfação e eficiência. Um único retorno após 72 horas foi rodado como controle e repetiu o resultado do primeiro dia.

## Provisório no protótipo

- **Economia e ritmo.** As taxas, limites e preços foram calibrados para a primeira prova. Produção passiva e tesouro cheio em um dia reduzem o valor de especializações e reservas na situação confortável. A velocidade de crescimento também faz a moradia saturar cedo.
- **Necessidades.** O modelo cobre alimento, moradia e cuidado. Falta saúde como necessidade separada, preferências por cidade, efeitos de serviços específicos e sinais de demanda que levem a políticas diferentes com o tempo.
- **Delegação.** Governadores funcionam como reforço de diretriz. O jogador muda estratégia, compra recursos e decide todas as obras. Faltam mandato, orçamento e ações que possam ser observadas no relatório de retorno.
- **Progressão e luxo.** O Conselho executa a ascensão e o gasto visual. Equilíbrio de metas, efeito de investimentos de prestígio e cobertura das outras famílias seguem experimentais. O catálogo completo de arte pode esperar pela prova de governança.
- **Tempo e técnica.** O limite local de 24 horas por retorno é uma regra da prova. Android físico e estabilidade de pelo menos 30 FPS em aparelhos modestos e 60 FPS nos compatíveis continuam pendentes. O perfil de 500 construções no Chromium headless registrou média de 30,8 FPS e P95 de 50,0 ms. O avanço de gameplay e a validação no aparelho podem seguir em paralelo. [Perfil da câmera](VALE_PERFIL_CAMERA.md)

## Reaproveitável do King’s World original

| Sistema | O que já existe e pode ser adaptado |
| --- | --- |
| Economia, tempo e sociedade | O motor original já trata eventos em ordem temporal. Vida de cidade e decisões contextuais fornecem modelos de necessidade, eficiência e escolhas locais. Vale reutilizar o contrato de cálculo e a apresentação. A produção da nova campanha continua derivada das peças e da rede viária. [Motor](../lib/cozy/engine.ts) · [Vida das cidades](../lib/cozy/city-life.ts) · [Decisões locais](../lib/cozy/city-decisions.ts) |
| Heróis, governo e Conselho | Catálogo de heróis, papéis, retratos, ordens reais, escolhas contextuais e recibos. Os papéis originais podem inspirar comportamentos, mas exigem uma escolha de design antes de virar regras. No catálogo antigo, Mira era Mestra dos Comboios, Maelis era Sábia da Corte e Victor já trabalhava com moeda. [Heróis](../lib/hero-pool.ts) · [Ordens reais](../lib/cozy/royal-orders.ts) · [Conselho](../lib/cozy/council-decisions.ts) · [Recibos](../lib/cozy/decision-receipt.ts) |
| Fundação e ascensão | Validação, confirmação e prestação de contas já têm precedentes. Dá para adaptar a clareza das provas de preparo e da cerimônia. Os hexágonos e o encerramento por ascensão do original pertencem a outro ciclo. [Fundação](../lib/cozy/city-foundation.ts) · [Rito de ascensão](../lib/cozy/ascension-rite.ts) |
| Diplomacia e cooperação | O original tem base para convites, alianças pequenas, contribuições a projetos, ofertas e presentes. A campanha do vale ainda é local. Estado autorizado pelo servidor é pré-requisito para mover recursos entre jogadores. Um primeiro uso possível seria contribuir voluntariamente para restaurar uma ponte ou abrir uma feira regional. [Alianças e projetos](../lib/cozy/alliances.ts) · [Trocas](../lib/cozy/alliance-trades.ts) · [Presentes](../lib/cozy/alliance-gifts.ts) |
| PvE | Mini-missões e ritos oferecem modelos de expedições opcionais e de riscos apresentados antes da escolha. Podem inspirar missões de exploração, resgate ou patrimônio após validar o reinado. Expedições, batalhas e cooperação ainda estão fora do ciclo jogável do vale. [Mini-missões](../lib/cozy/mini-missions.ts) · [Ritos](../lib/cozy/portal-rites.ts) |

## A desenvolver depois da discussão

**Uma prova de mandato com duas decisões.** O soberano define o objetivo da cidade e um limite de gasto. No primeiro teste, o responsável por Abastecimento pode executar uma encomenda de mantimentos usando a oferta já existente quando a reserva cair abaixo da margem autorizada. A governadora de Bem-estar pode propor um jardim ou uma enfermaria diante de uma queda persistente de satisfação. O jogador escolhe onde construir, a menos que tenha designado previamente um lote. Comércio fica responsável por um objetivo de tesouro e pode, em uma etapa posterior, usar encomendas ou trocas para transformar renda em um resultado concreto. Reservas destinadas à próxima fundação ou ascensão ficam protegidas do orçamento delegado. A mesma compra deve ocorrer uma só vez ao reabrir o jogo.

**Uma escolha com preço visível.** Comprar comida preserva satisfação hoje e consome ouro que poderia financiar a ascensão. Melhorar produção resolve parte do déficit estrutural e ocupa lote e materiais. Com reserva recomposta e moradia suficiente, uma diretriz de Comércio volta a fazer sentido se houver um investimento a financiar. Com alimento em ordem e satisfação perto da próxima ascensão, Bem-estar passa a ter valor específico. O relatório pode explicar essa mudança de contexto uma vez e deixar a decisão com o jogador.

**Um retorno curto e atribuível.** Exemplo futuro: “Aurora corre risco de perder o patamar da ascensão. Mira propôs uma enfermaria. Maelis comprou mantimentos por 8 ouro e preservou o valor reservado à fundação.” Uma visita comum deve poder terminar depois de ler o balanço e construir algo desejado. Com seis cidades, o Conselho destaca exceções e reúne propostas semelhantes. Mandatos continuam válidos durante a ausência, sem bônus de presença nem tarefas obrigatórias por cidade.

**Como saber se funcionou.** Repetir o mesmo cenário com e sem autorização de gasto e verificar se aparece uma consequência que o jogador consegue explicar, uma razão para mudar de estratégia e uma diferença concreta na utilização do tesouro. Numa partida com mais cidades, medir quantas intervenções exigem atenção, quantas se resolvem por delegação e se o jogador volta espontaneamente para saber o que aconteceu. A primeira prova pode usar as peças, a oferta do Conselho e os retratos existentes.

## Reproduzir

Rode `node scripts/simular-governanca-vale.mjs` na raiz do repositório. A saída inclui os estados em 0, 24, 48 e 72 horas, o controle sem governador correspondente e o controle de ausência contínua. O script usa as funções de fundação, economia e acerto de tempo da campanha atual. [Simulação](../scripts/simular-governanca-vale.mjs) · [Campanha](../native-app/prototype/campaign.ts) · [Governança](../native-app/prototype/governance.ts) · [Primeiro ciclo jogável](VALE_CICLO_JOGAVEL.md)
