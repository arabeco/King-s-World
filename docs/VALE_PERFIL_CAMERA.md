# King’s World — Perfil de renderização e câmera

## Método

Usei a mesma composição da mostra territorial de 25% e a mesma panorâmica curta, com canvas CSS de 1440 × 850. Cada camada abre em um contexto novo. O terreno é comum às cenas e os grupos de vegetação, ruas, muralhas e edifícios são ativados separadamente. A camada de muralhas inclui os módulos de portão, com a ponte presente na cena. O perfil mede o intervalo entre quadros, o tempo da chamada de desenho e as atualizações do React. Tempos de desenho no JavaScript e intervalos de apresentação medem trabalhos diferentes. As linhas de FPS de cada camada também dependem da composição e da sincronização do navegador.

## Diagnóstico

- O mapa plano e o gramado chegaram a 60 FPS na primeira medição. O rio isolado ficou em 58,3 FPS. O custo de desenho P95 do rio foi de 0,4 ms.
- Com os edifícios e suas sombras, o desenho ficou em 58,9 ms no P95. Tirando só as sombras da amostra, caiu a 1,2 ms. As sombras agora são gradientes radiais vetoriais nas mesmas posições e tonalidades.
- A amostra de muralhas continuou cara com o cache quente. Houve centenas de reutilizações e zero reconstruções em uma passagem isolada. Recortes menores reduzem a área transparente das texturas sem alterar a geometria. O teste de muralhas vetoriais diminuiu o tempo da chamada de desenho, com o mesmo patamar de FPS da composição. A amostra de tiles opacos aumentou as reconstruções e também ficou mais lenta.
- A resolução interna agrava o custo. No perfil anterior da interface, 2880 × 1700 chegou a 5,6 FPS. A câmera agora pode reduzir temporariamente a resolução interna acima de 1,35 megapixel quando o desenho anterior passou de 24 ms, e restaura a resolução normal depois do gesto. As imagens fonte e a escala dos elementos permanecem disponíveis na resolução original.
- A roda, o arrasto, a pinça e o voo da câmera escrevem na referência usada pelo renderizador. O desenho tem no máximo um agendamento pendente. Os marcadores das cidades acompanham a câmera por transformação no DOM. A interface React continua responsável por seleção, painéis e dados do jogo.

## Reprodução

Rode o servidor do vale em 5181 e execute `node scripts/profile-vale-layers.mjs http://127.0.0.1:5181 resultado.json`. As opções `--headed --quick` e `--software --quick` repetem um subconjunto em janela visível ou com a GPU desativada. `node scripts/test-vale-camera.mjs` verifica atualização da posição dos marcadores e a contagem de commits nos gestos.

## Medições finais no Chromium headless

Resolução interna de 1440 × 850, salvo nas linhas de alta resolução.

| Amostra | FPS antes | FPS depois | P95 do quadro depois | P95 do desenho depois |
| --- | ---: | ---: | ---: | ---: |
| Mapa vazio | 60,0 | 60,0 | 16,8 ms | 0,3 ms |
| Gramado | 60,0 | 60,0 | 16,8 ms | 0,2 ms |
| Terreno e rio | 58,3 | 59,5 | 16,8 ms | 0,4 ms |
| Terreno, rio e vegetação | 25,3 | 60,0 | 16,8 ms | 0,9 ms |
| Terreno, rio e estradas | 51,7 | 60,0 | 16,8 ms | 0,7 ms |
| Terreno, rio e muralhas | 20,9 | 35,0 | 33,4 ms | 35,9 ms |
| Terreno, rio e construções | 20,9 | 60,0 | 16,8 ms | 1,6 ms |
| Construções sem sombras (controle) | 47,2 | 60,0 | 16,8 ms | 1,4 ms |
| Mapa completo no canvas | 21,8 | 32,7 | 33,4 ms | 37,6 ms |
| Interface completa | 20,4 | 31,1 | 50,0 ms | 44,5 ms |

### Resolução, cache e React

A interface em DPR 2 passou de 5,6 para 30,8 FPS no gesto. O canvas durante o movimento ficou em 1512×893. O P95 ficou em 50,0 ms. O comparativo de canvas fixo chegou a 21,5 FPS em 1800 × 1063 e 9,9 FPS em 2880 × 1700.

No DPR 1, a antiga interface fez 39 commits na panorâmica e 19 commits para 19 eventos de roda. A versão atual registrou 0 commits na panorâmica e 0 para 30 eventos de roda.

As muralhas tiveram 882 reutilizações de blocos e 0 reconstruções durante a medição. O mapa completo teve 960 reutilizações e 0 reconstruções. O custo residual aparece mesmo com o cache aquecido.

### GPU e ambiente de teste

O Chromium informou Canvas 2D, rasterização e composição acelerados na Intel UHD via ANGLE/D3D11. A janela visível chegou a 34,1 FPS e P95 de 33,4 ms. Com a GPU desativada no headless, a interface chegou a 50,1 FPS e P95 de 33,3 ms. O mapa vazio ficou em 60 FPS nos dois ambientes.

O comportamento aponta para o custo de composição e rasterização das camadas nesta configuração do Chromium. O teste muda o backend do navegador inteiro. Ele não isola uma função específica do driver e não determina qual backend seria melhor em outro aparelho.

### Android físico

O ADB não detectou um aparelho físico nesta rodada. Os resultados de desktop não homologam 60 FPS nem 30 FPS estáveis no Android. A composição das muralhas, a apresentação dos quadros e a resolução da tela são os pontos para a primeira captura no dispositivo.

## Controles verificados

Eventos reais de ponteiro e roda, mais uma pinça em Chromium móvel emulado, produziram 21, 1 e 6 quadros respectivamente, com zero commits React nos três gestos. O teste também verificou que o marcador da capital acompanha o arrasto e que o canvas passa para 1512 pixels de largura em movimento e volta a 2880 pixels ao parar.

## Repetição do teste de densidade

O trajeto anterior com pan e alternância de zoom foi repetido em Chromium headless com o canvas opaco usado na interface. A tabela compara rodadas de laboratório. Ela inclui as revisões de sombras e muralhas, a mudança do canvas e a variação normal do ambiente.

| Construções | FPS | P95 do quadro | Carga inicial | Memória residente |
| ---: | ---: | ---: | ---: | ---: |
| 50 | 35,3 | 49,9 ms | 1,57 s | 188,2 MiB |
| 100 | 34,9 | 50,0 ms | 1,28 s | 190,2 MiB |
| 300 | 32,7 | 50,0 ms | 1,27 s | 198,2 MiB |
| 500 | 30,8 | 50,0 ms | 1,65 s | 198,4 MiB |

O cenário de 500 passou de 19,7 FPS e P95 de 83,4 ms na rodada anterior para 30,8 FPS e P95 de 50,0 ms. Houve quadros acima de 33,4 ms, portanto a média já passa de 30 FPS e a estabilidade ainda está em avaliação. O cache estimado de carimbos de muralha caiu de 14,0 para 4,9 MiB nessa amostra.
