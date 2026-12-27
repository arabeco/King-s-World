# King’s World — Auditoria de renderização

A rodada seguinte de diagnóstico está no [perfil de renderização e câmera](VALE_PERFIL_CAMERA.md).


## Arquitetura

- Cada instância com o mesmo recorte usa uma entrada por resolução no cache. Os limites projetados e as máscaras de toque vêm de um manifesto de arte. A máscara usa até 96 × 96 amostras, um bit por amostra e 1.152 bytes por recorte. A seleção funciona após a liberação da textura.
- Terreno e margens usam padrões e caminhos vetoriais. Só as faixas de rio em vista entram no desenho. Edifícios e muralhas têm descarte fora da projeção da câmera. Em cenas densas e afastadas, o mapa reaproveita blocos rasterizados com a ordenação de profundidade. As peças continuam independentes no estado do jogo.
- Vistas afastadas usam sprites de até 192 px. A aproximação busca o original quando o tamanho na tela justifica. A carga inicial prepara os materiais do terreno. Sprites decodificam sob demanda, até três por vez.
- Imagens inativas são liberadas após cerca de dez segundos ou por pressão no orçamento. Blocos e carimbos liberam as superfícies expulsas. Orçamentos desktop de 32 MiB para texturas, 16 MiB para blocos e 14 MiB para carimbos. Android usa 18, 8 e 7 MiB. O cache de texturas mantém o conjunto ativo da câmera e aplica o orçamento ao eliminar itens inativos. As estimativas de RGBA excluem cópias internas do navegador e do GPU.
- A produção, o consumo, a satisfação e o governo usam o estado territorial inteiro. As ligações viárias da economia consultam um modelo puro de fronteiras. A simulação independe da câmera, das imagens e do canvas.

Ao incluir recortes, rode `python scripts/build-vale-sprite-lod.py` para renovar dimensões, máscaras e versões distantes. Os originais ficam disponíveis para a aproximação.

## Testes progressivos

Chromium headless em Windows, canvas de 1440 × 850, DPR 1. Cada configuração abre em um contexto novo com três cidades e percorre o vale alternando cidades e zoom. Depois mede uma panorâmica curta com cache aquecido, sem trocar de zoom. O tempo de carga mede da preparação dos materiais até três quadros sem novas decodificações na vista inicial. Navegação e importações do Vite ficam fora desse intervalo.

| Construções | Carga inicial | FPS no trajeto | P95 de quadro | FPS aquecido | P95 aquecido | Memória residente |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | 1,95 s | 22,1 | 66,6 ms | 25,0 | 50,1 ms | 194,0 MiB |
| 100 | 1,76 s | 21,6 | 66,7 ms | 24,8 | 50,1 ms | 196,7 MiB |
| 300 | 2,07 s | 20,5 | 66,7 ms | 24,8 | 50,1 ms | 205,1 MiB |
| 500 | 2,43 s | 19,7 | 83,4 ms | 24,2 | 50,1 ms | 198,9 MiB |

O P95 é o tempo abaixo do qual ficaram 95% dos quadros. A memória residente soma o working set dos processos de renderização identificados pelo Chromium após a panorâmica. Ela inclui o processo de renderização e exclui o processo GPU isolado e o sistema. O pico estimado de imagens de jogo decodificadas foi **6,8 MiB em 22 texturas** em cada caso. Ao fim do trajeto, os blocos ocupavam cerca de 15,5 MiB e os carimbos de muralha, 14 MiB. O heap JavaScript ficou entre 8,6 e 9,9 MiB. No cenário com 500 construções, o mínimo potencialmente visível durante o trajeto saiu para 37 sprites.

Na rodada intermediária, 500 construções renderizaram a 12,1 FPS com P95 de 299,9 ms no mesmo trajeto. A revisão reduziu as pausas mais longas, mas o resultado ainda está abaixo de 30 FPS no trajeto e apresenta atrasos mesmo com os caches aquecidos. Há só uma execução por configuração, com famílias repetidas de sprites. Falta medir um catálogo com maior diversidade e homologar a fluidez em um Android físico.

Reprodução com `node scripts/benchmark-vale.mjs http://127.0.0.1:5181 resultado.json` e o Vite do protótipo em execução.

## Verificações funcionais

O teste de recursos confirmou que 50 casas iguais solicitaram uma imagem distante e uma original ao alternar zoom. Depois de sair da cena ficaram somente as oito texturas de terreno, com zero blocos rasterizados. O telhado continuou selecionável pela máscara de 972 bytes. A simulação processou oito horas e atualizou cidades fora da vista nos quatro cenários. Rode `node scripts/test-vale-render-assets.mjs` com o servidor do protótipo ativo para reproduzir a checagem de recursos.

## Android

As primeiras tentativas no AVD de 2 GB registraram encerramento do WebView e do app pelo gerenciador de memória do Android. Após os ajustes, a versão da auditoria abriu o vale, entrou em O primeiro reinado e mostrou quatro novos moradores após simular o retorno de oito horas no AVD de 3 GB. O System UI do emulador apresentou um aviso de travamento na abertura. Esse teste cobre somente a inicialização e uma interação e usa uma configuração de memória diferente. A estabilidade e a fluidez em aparelho físico continuam pendentes.
