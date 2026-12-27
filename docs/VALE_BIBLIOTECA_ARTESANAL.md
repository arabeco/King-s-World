# Biblioteca artesanal do Remanso

A experiência está em `/vila-lab.html`. O menu da vila abre três exemplos editáveis. Cada um foi montado pela interface e começou em terreno sem casas. O roteiro `node scripts/test-vale-arte.mjs` repete as colocações e exporta a cena. `lab-vila/composicoes.json` conserva essas três cenas de referência. Cada exemplo usa um salvamento local independente.

- **Largo da Fonte** reúne uma loja e os três tipos de casa em torno de um pátio com fonte central.
- **Jardins da Encosta** aproxima dois pátios com escada, muro de arrimo e canteiros.
- **Travessia do Salgueiro** usa a ponte para ligar os acessos entre casas e loja em duas margens.

O relevo desta prova é visual. O piso, os acessos e as sombras de contato são gerados nas edições. A ponte usa um eixo fixo e se encaixa onde os dois apoios alcançam as margens. A ação de girar apresenta duas orientações por espelhamento.

## Fontes de arte

Usei o gerador integrado do Codex. As pranchas-fonte estão em [lab-vila/arte](../native-app/lab-vila/arte). Os sprites saem em um atlas transparente, com um recorte por peça. `python scripts/prepare-vale-vila.py` recompõe o atlas, a textura do piso e o terreno da prova. A água, a base de solo e o material de barranco aproveitam texturas existentes do Vale.

### Prompts usados

As pranchas de peças compartilham esta direção. Maquete medieval artesanal, material realista estilizado, luz dourada de fim de tarde no alto à esquerda, sombras suaves no lado frio, escala humana de portas, projeção ortográfica dimétrica 2:1. Mostrar a frente e a lateral direita. Quatro peças completas e independentes nos quadrantes, fundo com alfa, sem letras, sem base comum e com espaço entre silhuetas.

- **Arquitetura.** Casa de pedra e telhas de terracota com alpendre, casa estreita de enxaimel claro e ardósia azul, chalé baixo de telhas verde-musgo e pequena loja de madeira com toldo listrado vinho e creme e barris. Janelas quentes e soleiras pequenas.
- **Pedra.** Fonte redonda de calcário com água azul-esverdeada, ponte arqueada de pedra com vão transparente, muro de arrimo baixo com hera e escada de seis degraus com patamar.
- **Jardim.** Tília de copa larga iluminada em âmbar, salgueiro, conjunto de arbustos floridos e canteiro elevado de calcário com tomilho e flores.
- **Margens.** Rocha baixa de calcário com hera, cipreste estreito, juncos da margem e pedras baixas com flores amarelas.
- **Terreno.** Textura de chão sem construções, árvores ou caminhos. Grama detalhada, manchas irregulares de terra, musgo e pequenas ondulações. Luz quente no alto à esquerda, sem horizonte.
- **Pavimento.** Textura superior contínua de pequenos blocos irregulares de arenito, juntas discretas com musgo, variações de mel e ardósia, desgaste natural e luz suave.

## O que aparece na comparação

As novas fachadas, materiais e janelas têm uma luz comum. O pavimento tem juntas e transições junto às soleiras. Muretas e degraus acrescentam volume à praça e os juncos e rochas dão irregularidade à orla. A referência tem um enquadramento mais íntimo e uma topografia mais contínua. Nesta prova, a altura aparente vem do terreno pintado e das peças independentes.

As imagens são carregadas uma vez. O editor desenha por demanda e o teste verifica uma janela ociosa de 500 ms em cada composição. O teste é executado no navegador desktop. A escolha de renderizador e a fluidez no Android físico continuam abertas.
