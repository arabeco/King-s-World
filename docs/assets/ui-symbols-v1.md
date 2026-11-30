# Símbolos medievais de interface — v1

## Artes novas

Geradas com image_gen nativo, copiadas para o projeto e preservadas como PNG RGBA de 1254 × 1254. Recortes de transparência são apenas de renderização.

| Símbolo | Arquivo em public/icons | Alpha > 8 | SHA-256 |
| --- | --- | --- | --- |
| Ouro | resource-gold-v1.png | [95,163,1215,1098] | 47cfb99de94cd0e2b461d5f62f7ec4d14946764d767e3298c841b068115ff761 |
| Tempo | status-time-v1.png | [298,128,956,1132] | 7c869f02aaa640509da0a5e68905fc0e507d5223cad9db605bef7756dd48e30f |
| Aliança | alliance-crest-v1.png | [68,32,1185,1194] | 01c602a671495719199769ce95bbe02521a3fa0b4a8408a2ac55cf43f0b47e8e |

[Prévia em tamanhos grandes e pequenos](../../public/previews/ui-symbols-v1.html)

## Integração

CozySymbol centraliza ouro, materiais, suprimentos, tempo e aliança. Usa CozyMapArt e o catálogo alpha existente, com entrega otimizada de 128/256 px. Os originais não são enviados integralmente para botões pequenos. Nomes de recursos, custos e tempos continuam nos controles; PNGs decorativos ficam ocultos de leitores de tela.

- Ouro: cabeçalho, tesouro, Governo, pesquisa, custos e contribuições da aliança.
- Tempo: viagens e ações do mapa, pesquisa, obras, ordens, hordas e expiração de bônus.
- Brasão: tela e alertas da aliança, botões de apoio e relatórios.
- Materiais e suprimentos: reaproveitamento de producao.png e recursos.png, padronizado nos controles de recurso.
- Tela antiga de resumo do reino: três emojis decorativos e o prefixo de ataque substituídos por PNGs existentes. Comentários de código com emojis não representam interface e foram preservados.

Setas, fechar, busca, confirmação e outros controles continuam vetoriais por legibilidade. Textos que explicam consequências e regras continuam disponíveis. Nenhuma mudança de balanceamento, persistência ou regra do jogo.

## Revisão do restante do catálogo

Já há imagens para setores, defesa, tropas, exploração, fundação, melhorias, estados de alerta/sucesso/bloqueio, influência, conquistas, perfis, cidades e santuários. A sequência de cidades inclui três etapas e cidade pronta. A prioridade foi preencher lacunas usadas durante a partida, sem criar duplicatas de todas as artes.

## Prompts

### Ouro

Use case: game UI inventory icon. One isolated compact pile of warm gold medieval coins for a cozy medieval kingdom strategy mobile game. Three short overlapping stacks and two leaning coins, one prominent front coin with a simple embossed crown symbol NO letters or numbers. Chunky silhouettes readable at 24 pixels, restrained hand painted 3D fantasy game item art, warm amber metallic edges, deep brown shadows, soft upper-left light. Front three-quarter view, full object centered filling 80 percent of square canvas. No chest, gems, bag, pickaxe, circular badge frame, floor plane or scenery. TRUE transparent RGBA background, no text, watermark, UI, modern currency markings or excessive glitter. Match existing painterly timber, wheat and mineral game resource icons.

### Tempo

Use case: game UI inventory icon. ONE isolated medieval hourglass for a cozy medieval kingdom strategy mobile game. Sturdy dark carved wooden top and base, two thick wood side posts, small antique brass fittings, simple clear glass chambers with visible warm golden sand and a fine falling stream. Upright, nearly front view with a little top plane visible, compact chunky bold silhouette easy to read at 22 pixels. Restrained painterly 3D fantasy game item art, warm upper-left light, deep brown shadows, muted gold highlights. Entire object centered with modest transparent margin in a square canvas. TRUE transparent RGBA background. No background glow, scene, pedestal, circular badge frame, numbers, letters, UI, clock face, modern materials, hands, logos or watermark. Match medieval resource icons of hand painted wood, wheat and gold.

### Aliança

Use case: game UI emblem icon. ONE isolated medieval ALLIANCE CREST for a cozy medieval kingdom strategy mobile game. A compact shield of deep forest green cloth over dark wood, restrained antique gold rim, central simple symbol of THREE upright golden towers joined by a single stone bridge, representing cooperating kingdoms. Small tied cream ribbon below shield with NO text, no lettering. Readable strong chunky silhouette at 32 pixels, restrained hand painted 3D fantasy strategy game art, warm upper-left light, dark edge shadows, worn gold details. No crossed swords, crown, skull, modern handshake, text, numbers, background disc, scenery, glow, gems or excessive tiny detail. Entire object centered filling 80 percent of a square canvas with transparent margin. TRUE transparent RGBA background, no UI, logo or watermark. Match existing painterly wood, wheat and resource gold item icons.


## Validação local

Metadados PNG/RGBA e recortes passaram em `node simulations/test-cozy-map.mjs`. TypeScript passou; `npm run test:cozy:integration` passou nos 25 cenários, incluindo carregamento de fontes SVG/PNG e limite de 200 KB por entrega otimizada. Capturas da aliança, tesouro e coleção de símbolos foram inspecionadas. `npm run build` passou após incluir o brasão também na navegação. Não houve publicação ou teste Android nativo nesta entrega.
