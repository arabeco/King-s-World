# Vale — Paisagens por semente, vegetação e pontes

A prova editável continua na projeção de altura 18 por padrão. Ela usa a grade e o catálogo de construção existentes. Cada semente tem um salvamento local separado. O reinado habitual mantém suas regras e seu mapa.

## Provas no navegador

- [Lago](http://127.0.0.1:5187/imperio.html?mostra=vale-vivo&urbanismo=1&semente=lago), com mata mais aberta e travessia de quatro lotes.
- [Bosque](http://127.0.0.1:5187/imperio.html?mostra=vale-vivo&urbanismo=1&semente=bosque), com cobertura mais densa, lago maior e travessia de seis lotes.
- [Coroa](http://127.0.0.1:5187/imperio.html?mostra=vale-vivo&urbanismo=1&semente=coroa), com rio mais largo e mata densa.

## Decisões da prova

| Tema | Comportamento |
| --- | --- |
| Vegetação | A origem natural é persistida por peça. Dentro da cidade, a vegetação natural que colide sai junto com a confirmação da construção ou movimentação válida. Vegetação plantada continua ocupando o lote. Plantar, mover e remover usam o editor atual. Uma árvore natural movida pelo jogador passa a contar como plantada. |
| Bosques e clareiras | Um campo de densidade e um hash por célula distribuem espécies existentes, arbustos e clareiras. A faixa de fundação fica livre de floresta procedimental. Cada árvore continua sendo uma peça, e a geração não ocupa os traçados viários já válidos. |
| Pontes | O vão é calculado do apoio oeste até o primeiro lote seco após o trecho molhado. Arcos, pilares, piso e guarda-corpo são desenhados por módulos. Validação, edição, seleção e âncoras usam o vão calculado. O eixo de travessia atual é mantido. |
| Estradas | Ruas internas seguem a grade. A prova amplia larguras territoriais conforme o material e recalcula os encaixes com as pontes. O traçado usa o mesmo editor de curvas e conexões com portões. |
| Semente | O descritor local tem versão e identificador, suficientes para reconstruir a geografia procedural da prova. Rio, lago, vegetação e deslocamento da Capital variam. Uma mesma semente recria a mesma base. Edições continuam sendo registradas no salvamento local. |
| Escopo online | O formato atual de visita carrega peças sobre a geografia padrão. Para admitir paisagens individuais em produção, o descritor versionado precisa ser incluído no salvamento, no checkpoint econômico e na visita. Colisões, margens, ancoragem e cache precisam receber a geografia do império ativo, inclusive ao entrar e sair de uma visita. A prova usa o endereço para inicializar esse contexto e ainda não promove a semente para esses fluxos. |

A prova de fundação exercita o planejador de assentar e conectar uma nova cidade nas geografias selecionadas. Ela não simula uma nova jornada econômica para cada semente. Montanhas, cachoeiras e litoral podem entrar em novas versões do descritor depois de testar corredores, água e espaço para expansão.

## Verificação local

Sete sementes testadas: lago, bosque, aurora, carvalho, coroa, serra e ventos. Cada cenário teve peças sem sobreposição, dois trajetos territoriais válidos e pelo menos uma fundação que o planejador conseguiu ligar a um portão. A recarga da semente bosque preservou todos os dados de peças e o descritor. A prova de edição confirmou que uma casa substitui a árvore natural do lote ao confirmar, e que uma árvore plantada impede esse mesmo sobrescrito. Rotação, mudança de luxo e movimento continuaram operando. A checagem de tipos, o ciclo padrão de jogo e o teste local da economia passaram.
