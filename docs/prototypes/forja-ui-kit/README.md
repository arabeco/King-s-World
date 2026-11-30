# Forja de Ferro

Abra `index.html` no navegador. A prévia da obra e seus controles rodam localmente. Os números são exemplos de interface.

## Camadas reutilizáveis

| Camada | Arquivo | Uso |
| --- | --- | --- |
| Cenário | `assets/courtyard.webp` | O pátio recebe a construção em primeiro plano. A posição do recorte é ajustável. |
| Construção | `assets/forge.webp` | A Fábrica tem fundo transparente. A silhueta pode ser trocada mantendo a estrutura da tela. |
| Aço acetinado | `assets/steel.webp` | Textura repetível aplicada por baixo das áreas de leitura e dos botões. |
| Moldura | `assets/frame.png` | Recorte de 9% em cada borda com `border-image`. Os cantos conservam a forma enquanto as laterais se ajustam à superfície. |
| Ícones | `public/icons/upgrade-influence.svg`, `public/icons/upgrade-materials.svg`, `public/icons/upgrade-time.svg` | Os SVGs de influência, custo e prazo são compartilhados com o jogo. |
| Tipografia e movimento | `kit.css` | Título serifado, corpo de leitura sem serifa, números alinhados e estados de botão. A animação respeita a preferência por movimento reduzido. |
| Idiomas e dados | `messages.js`, `demo.js` | Chaves de tradução em português, inglês e espanhol, com números por localidade. O botão consulta saldo e estado da ação. |

O cenário continua por baixo da faixa azul. A faixa deixa o piso visível de leve, com um reflexo na borda superior e um azul mais fechado junto do botão. A moldura aparece uma vez por superfície. O cobre fica reservado para a ação principal.

O nível e os atributos atuais têm a maior ênfase. A projeção aparece abaixo, menor, com uma seta e cor própria. No nível máximo, os atributos atuais continuam visíveis. Custo, prazo e ação ficam junto da prévia. Custo e prazo usam ícones com nomes acessíveis.

## Como o kit se aplica às outras áreas

O cabeçalho identifica o contexto e a ação de voltar. Selos mostram o estado atual quando existe um valor central, como o nível de uma construção. A bandeja agrupa somente as informações necessárias à próxima decisão. As áreas compartilham superfícies, tipografia, ícones, foco, estados de ação e navegação. A composição acompanha o que o jogador faz em cada área.

| Área | Conteúdo em foco | Decisão |
| --- | --- | --- |
| Militar | Tropas e preparo | Recrutar ou preparar a defesa |
| Governo | Retratos e especialidades | Recrutar, designar ou pesquisar |
| Alianças | Estandarte, aliados e pedido ativo | Apoiar ou contribuir |
| Conselho | Interlocutores e pauta da audiência | Escolher uma proposta e confirmar |
| Legado | Marcos e conquista em destaque | Resgatar ou abrir o próximo marco |

Na implementação, a mesma estrutura recebe a prévia e as ordens do motor do jogo. Os controles laterais e a progressão simulada pertencem à prova interativa.

Os primeiros quatro ativos foram feitos com o ImageGen integrado. [Prompts utilizados](prompts.md).
