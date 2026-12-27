# King’s World — Plano de implementação

30 de novembro de 2026

[Direção base](DIRECAO_BASE.md) · [Complemento de arte e mapa](DIRECAO_ARTE_MAPA.md) · [Referência visual fornecida](referencias/kingsworld-isometria.png) · [Lista para a prancha](PRANCHA_REFERENCIA_ARTE_MAPA.md)

## A primeira versão jogável

O jogo abre em um vale medieval, com uma capital de pedra perto do rio e uma vila agrícola na outra margem. As duas existem no mesmo mapa. O jogador atravessa o vale com a câmera, aproxima a vila, coloca um trecho de estrada, move uma casa e designa um herói como governador. Ao escolher **Abastecimento**, vê uma previsão clara e, depois de um ciclo curto de demonstração, recebe um relato com o resultado. Pode fechar os painéis e observar o território que acabou de modificar. Ao reabrir, encontra as mesmas cidades, peças e decisões.

A primeira entrega precisa provar três sensações em uma sessão de dois minutos. Quero olhar este lugar. Quero mexer nele. Entendo o que mudou por causa da minha decisão.

## Direção de arte aplicada

- **Arquitetura.** Proporções convincentes, telhados detalhados, pedra, madeira, terra e vegetação natural. Usar o realismo arquitetônico de Age of Empires, a modularidade de Stronghold, a liberdade de Townscaper e a vitalidade de Townsmen como referências de princípios. O mapa, as peças e a interface devem ter desenho original do King’s World.
- **Composição.** A capital ganha leitura pela praça, pelas construções de pedra e pelo rio. A vila ganha leitura pelos campos, pelas construções de madeira e pelo moinho. A estrada desenha a relação entre as duas. A imagem anexada orienta a densidade, a paleta, as proporções e a relação entre ruas e edifícios.
- **Perspectiva e escala.** Grade lógica quadrada com projeção isométrica fixa. A grade aparece durante a edição. De longe, volumes e silhuetas ajudam a ler cidades e caminhos. De perto, o jogador reconhece as mesmas peças, interage com elas e vê seus detalhes. A câmera conserva a inclinação e aproxima o ponto selecionado. Um toque seleciona. Um pinçamento aproxima ou afasta.
- **Luz e atmosfera.** Verdes naturais, pedra quente e água discreta. Testar água, fumaça, bandeiras e luzes em camadas independentes. Evitar paleta fluorescente, saturação excessiva, proporções cartunescas, personagens cabeçudos e cenas cinematográficas usadas como fundo jogável. A primeira versão dispensa habitantes individuais.
- **Interface.** Paisagem em tela cheia, barra superior curta, painel lateral da cidade ou construção e catálogo que deixa a área de edição visível. Tipografia legível, contraste sólido, detalhes em metal e madeira usados com parcimônia. O modo de contemplação recolhe a interface, com um gesto ou botão discreto para recuperá-la.

## Arte nova e reaproveitamento técnico

| Peça do jogo atual | Uso no protótipo |
|---|---|
| Construções, terreno, rios, estradas, vegetação e demais peças do mapa | Produzir o kit do zero, com a mesma projeção, escala, paleta e luz. As duas cidades serão compostas com essas peças. |
| SVGs, ícones, retratos de heróis e outras pessoas, fundos úteis | Podem ser reaproveitados em interface, painéis, relatos e telas de apoio quando combinarem com a nova direção. |
| [Mapa atual](../components/cozy/CozyMapScene.tsx) e [geometria hexagonal](../lib/hex-grid.ts) | Usar como referência de gestos, seleção e centralização. Criar geometria quadrada e cena isométrica próprias. Manter as coordenadas antigas nos mundos atuais. |
| [Shell Android](../native-app/screens.tsx), [ponte de API](../native-app/api-bridge.ts) e [empacotamento](../native-app/package-assets.mjs) | Reaproveitar React, Vite, Capacitor, autenticação e distribuição de recursos locais. Empacotar os atlas como conjuntos e preservar a correspondência entre imagem e metadados. Conferir orientação na entrada e na saída da tela experimental. |
| [Previsão no cliente](../components/cozy/useCozyWorld.ts), [sincronização Cozy](../lib/cozy/server.ts) e [vida da cidade](../lib/cozy/city-life.ts) | Reaproveitar os padrões de confirmação, revisão, repetição segura e apresentação de consequências. Implementar diretrizes simples para o protótipo e calibrar suas relações com satisfação e produção a partir dos testes. |

## Ordem de implementação

| Etapa | Entrega executável | Critério para avançar |
|---|---|---|
| **0. Prova de arte e renderização** | Cena pequena renderizada no app com caminho, terreno, casa e oficina. Compor os primeiros recortes do kit novo para calibrar perspectiva, sombras e escala. Testar PixiJS com WebGL na WebView Android. | As peças parecem pertencer à mesma vila e a câmera mantém a fluidez. Fixar a direção de luz e aprovar a prancha de referência antes de produzir o restante do kit. |
| **1. Vale com duas cidades** | Uma cena isométrica com rio, estrada e duas cidades. Arrasto, pinça, centralização por cidade, seleção, painel lateral e modo de contemplação. | O jogador vai da capital à vila com um gesto ou atalho, encontra uma construção específica e volta à visão geral sem perder a orientação. |
| **2. Construção que dá vontade de usar** | Catálogo pequeno, prévia translúcida, apoio na grade, posicionamento, deslocamento, rotação em duas orientações, estrada em traçado contínuo e desfazer local. Apoiar peças de uma ou mais células. | Colocar e mover peças com o polegar é legível. Ocupação, terreno e limites inválidos dão motivo na hora. Uma ação cancelada preserva a cena. A estrada continua reconhecível em visão geral. |
| **3. Governança visível** | Dois heróis com aptidões distintas. Designar governador numa cidade e escolher entre Abastecimento e Bem-estar. Exibir previsão e um relato após um ciclo de demonstração, com economia e satisfação em evidência. | O jogador entende por que o herói importa, vê a diferença entre as prioridades e consegue dizer o que mudou. O governador administra a política autorizada e a disposição física continua sob controle do jogador. |
| **4. Salvamento e prova no Android** | Criar persistência experimental separada em Supabase, fechar e reabrir a mesma partida, ensaiar perda de conexão, validar em Android e gravar demonstração. | O vídeo mostra a sessão completa no app, incluindo recarregar a partida. Repetição de comandos e edições concorrentes têm comportamento verificável. A fluidez é medida no aparelho. |

O marco para avaliar a direção é a etapa 4. Ascensão completa, alianças, visitas, trocas, economia ampla e migração de partidas entram em decisões posteriores, conforme o que a sessão de jogo revelar.

## Contratos para começar

### Mapa e câmera

A [prova territorial do Vale do Rio](VALE_PROVA_TERRITORIAL.md) permite comparar recortes compactos e amplos em três cidades. Os tamanhos são experimentais. Barrar construções fora dos lotes preserva espaço para a paisagem e para a infraestrutura entre cidades.

Começar com um vale finito de aproximadamente 64 × 64 células. Cada cidade tem seus próprios lotes de edição dentro das mesmas coordenadas do vale. Usar uma célula de referência com proporção de tela 2:1 e testar inclinação percebida e legibilidade dos telhados na etapa 0. Manter projeção e projeção inversa em funções puras. A base do sprite define o ponto de contato com o chão. Peças com mais de uma célula registram a ocupação no modelo. A ordenação por profundidade precisa passar por cenas com casas altas, árvores e cruzamentos.

React controla a interface, o catálogo e a seleção. O renderizador controla câmera, terreno e sprites. Ele recebe o estado do mundo e envia intenções de seleção e edição. Deslocamento, zoom e prévia rodam localmente. Começar com atlas pequenos, terrenos agrupados por região e resolução limitada no aparelho. Medir antes de adicionar descarte por visibilidade mais sofisticado ou múltiplos níveis de textura. Os primeiros ajustes de escala devem esconder rótulos pequenos e detalhes secundários enquanto mantêm edifícios e caminhos reconhecíveis. [Guia de desempenho do PixiJS](https://pixijs.com/8.x/guides/concepts/performance-tips)

### Kit inicial de arte

A [prancha de referência](PRANCHA_REFERENCIA_ARTE_MAPA.md) define as peças novas do primeiro vale e a amostra visual que orienta sua produção. Fazer primeiro um conjunto pequeno que componha bem. Manter o PNG transparente como master dos recortes e gerar atlas para o app.

O catálogo técnico registra identificador, estágio arquitetônico, orientação, quadro no atlas, âncora em pixels, células ocupadas, face da entrada, tipo de terreno aceito e informações de sombra. O primeiro lote de cinco construções inclui três estágios e duas orientações por tipo, totalizando 30 recortes de construções. No modo de edição, a prévia recalcula ocupação e entrada ao girar. A câmera continua no mesmo ângulo. Aprovar cada arte em contato com a estrada, junto de peças próximas e nos dois extremos de zoom. Refazer os recortes cuja iluminação, perspectiva ou contato com o chão destoem do conjunto.

### Governança e dados

Guardar terreno inicial por versão, construções por posição, orientação, nível funcional, estágio arquitetônico e personalização, estradas por posição, cidades, designação de governador, diretriz, satisfação, desenvolvimento e último resultado. Como regra inicial de demonstração, Abastecimento favorece a reserva e Bem-estar favorece a satisfação. A aptidão do governador modula o efeito. Os números e a duração padrão só serão definidos depois de observar se a relação é compreensível. Um ciclo curto e previsível é suficiente para testar a experiência de governar.

Usar uma revisão do mundo e um identificador por comando. O servidor valida autoria, ocupação e diretrizes antes de gravar, em uma única transação, a mudança, a nova revisão e o recibo. O cliente distingue prévia, mudança pendente e confirmação. Em perda de rede, recuperar a última confirmação e permitir repetir o mesmo comando com o mesmo identificador. Em conflito de revisão, buscar o estado atual e reaplicar apenas intenções ainda válidas. Testar que outra conta jamais lê ou altera o mundo e proteger as tabelas experimentais com as permissões do Supabase e RLS. [Guia de RLS do Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)

### Isolamento e medição

Partir do checkpoint atual em branch experimental. Usar tela de entrada explícita fora da navegação padrão e dados de protótipo com versão própria. Começar com a cena e o estado determinísticos locais. Integrar conta e persistência em ambiente de teste quando o fluxo de editar e governar estiver definido. Uma conversão de mundos existentes exige decisão própria, porque as coordenadas e regras atuais são hexagonais.

Metas iniciais, ainda sem medição no novo mapa. Buscar 60 fps em deslocamento e pinça, com piso de aceitação de 30 fps sustentados em Android intermediário. Medir percentil 95 do tempo de quadro numa navegação repetível, resposta visual ao primeiro toque em até 100 ms e memória estável após dez minutos de zoom e troca de cidade. Registrar aparelho, resolução, versão da WebView, tamanho da cena e condições de rede. Testar toque simultâneo, rotação, retorno do segundo plano, perda de rede durante edição, reenvio e abertura em dois clientes. Registrar a demonstração em uma tomada contínua, do panorama até a confirmação do salvamento.

## Primeiro recorte para colocar na tela

Construir a passagem **rio → estrada → moinho → vila**, com uma casa que o jogador possa mover e uma câmera que vá da visão do vale à porta da casa sem trocar de cena. Essa passagem expõe cedo as falhas de escala, sombra, profundidade, toque e terreno. Depois de resolvida, a mesma cena recebe a segunda cidade e o primeiro governador.
