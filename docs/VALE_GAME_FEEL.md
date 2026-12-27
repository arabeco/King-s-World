# Sensação de jogar no Vale

A rodada de otimização no navegador está encerrada. A última comparação no Chromium registrou 59,0 FPS médios e P95 de 16,9 ms no trajeto sintético com 500 construções. O próximo ajuste de desempenho deve partir do comportamento em Android físico. [Registro do zoom](VALE_BIBLIOTECA_E_PAISAGEM.md)

## Interações

- A seleção, a prévia de toque, o giro, a movimentação, a confirmação e o bloqueio de lote têm pulsos curtos no mapa e sons próprios. A prévia de mouse continua silenciosa enquanto passa por lotes.
- Construção e luxo usam sons distintos. A construção tem um impacto breve e grave. O luxo tem notas ascendentes. Os dois pulsos saem da posição do edifício.
- Fundação, recrutamento, nomeação, despacho, volta de expedição, dedicação de obra e ascensão usam o estado do jogo para distinguir o acontecimento de uma tentativa ou de um clique. O jogo mostra no máximo um aviso por atualização e dá prioridade a ascensões, legados e descobertas.
- A ascensão tem uma entrada maior, um acorde mais longo e reconhecimento tátil onde disponível. Os avisos somem sozinhos e deixam os controles disponíveis o tempo todo.
- O motor respeita a preferência de movimento reduzido. Em Contemplar, esconde os avisos e silencia o feedback de ações. A natureza e o rio continuam audíveis. Nenhum aviso do período de contemplação fica na fila.
- O controle Sons do reinado, dentro de Identidade do império, silencia ambiência e ações. Os padrões táteis são discretos e usam Capacitor ou a vibração do navegador quando a plataforma oferece suporte.

## Paisagem sonora

O som é gerado localmente com Web Audio. A primeira interação libera a reprodução conforme as permissões do navegador. Vento, água, atividade urbana difusa e pássaros variáveis usam camadas leves. A proximidade da câmera ao rio e às cidades altera o volume com transições graduais. Pássaros têm pausas de vários segundos e cantam com menos frequência perto das cidades. Abas ocultas ficam silenciosas. Os efeitos e o ambiente não exigem downloads de áudio.

## Pendências após jogar

- Verificar no celular real o volume ambiente, os haptics, o retorno ao aplicativo, a fluidez em jogo e a ativação do som.
- Julgar terreno e vegetação orgânica, leitura das muralhas circulares, espaço entre bairros e perímetro e evolução visual das estradas no contexto de uma partida.
- Abrir a auditoria de balanceamento, progressão e longevidade depois desta rodada. A publicação completa do multiplayer segue como pendência própria.

