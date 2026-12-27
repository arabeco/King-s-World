# Prontidão para AAB jogável

Atualização após implementação. Consulte [Candidata 1.1.14](REINADO_AAB_1_1_14.md) para a entrega, publicação e testes concluídos. As prioridades abaixo registram a avaliação anterior.

Avaliação local de 26/12/2026. Consulta ao código, aos documentos de entrega e às evidências existentes. Nenhum AAB foi gerado nesta avaliação.

## Estado encontrado

Existe releases/KingsWorld-1.1.13-code31.aab, gerado em 21/12, anterior às expansões atuais. Seu roteiro e verificações estão em REINADO_AAB_1_1_13.md. A documentação registra assinatura, arquivos empacotados e testes no Chromium com conteúdo extraído. Isso não comprova a experiência atual em aparelho.

scripts/build-imperio-android.mjs ainda define a candidata como versão 1.1.13, código 31. Esse script cria um projeto Android temporário e substitui os metadados do Gradle. O android/app/build.gradle da raiz tem outros valores. Ao gerar o próximo pacote, conferir o caminho de build usado, definir uma versão nova e verificar o manifesto do artefato final.

O Capacitor está configurado para empacotar as telas localmente. A URL remota depende de configuração opcional. O modo compartilhado necessita do motor de servidor compatível. As regras novas não foram publicadas nesta sessão.

## Prioridade 1 — Primeira sessão com direção

Objetivo de experiência para os primeiros dez minutos.

1. Mostrar uma situação concreta no reino e um único próximo passo principal.
2. Tomar uma decisão compreensível e ver o efeito imediatamente.
3. Fazer uma obra com a câmera e a cidade visíveis.
4. Conhecer uma pessoa e entender por que ela importa.
5. Deixar uma oportunidade curta de exploração ou descoberta.
6. Encerrar com algo acontecendo e uma razão clara para voltar.

Já existem o guia de próximo objetivo e a história da carroça. Precisam ser avaliados como uma sequência completa com jogadores iniciantes. A experiência não deve exigir entender as cinco áreas, o orçamento e todas as barras na primeira visita.

Conferir native-app/prototype/reignGuide.ts, ReignHome.tsx e riverStory.ts.

## Prioridade 2 — Navegação e toque no aparelho

Validar uma sequência previsível de sair de uma ficha, voltar à cidade, sair da cidade e retornar ao reino. Conferir o botão Voltar do Android e o fechamento dos modais. Testar construção, posicionamento, arraste e zoom sem ativação acidental de outro controle.

Usar teclado real para nomes e entradas de conta. Validar pouca altura disponível, barras do sistema e áreas de toque. Testar rotação conforme a orientação suportada pela candidata e retomada do app com um modal aberto.

Os testes de navegador e a simulação de teclado são evidências parciais. A aprovação desta etapa depende de interação no Android.

## Prioridade 3 — Consequências que o jogador reconhece

As 22 propostas especializadas usam principalmente trocas de recursos. Ampliar a conexão com pessoas específicas, mudanças visuais e consequências persistentes é mais importante que acrescentar novas trocas.

Exemplo a implementar e testar depois. Ajudar uma oficina melhora o vínculo com seu responsável, muda um detalhe local e abre um pedido posterior. A recusa também precisa ter uma consequência coerente e uma memória consultável.

A identidade do personagem deve coincidir na carta, na cidade e no histórico. A interface precisa explicar a decisão antes do clique e mostrar o resultado sem exigir procurar outra tela.

## Prioridade 4 — Diferenciar as experiências

Conselho, pedidos locais e expedições ainda compartilham parte da apresentação e das propostas.

Conselho deve concentrar decisões sobre o rumo do reino. Sociedade deve concentrar necessidades e histórias de pessoas e cidades. Militar deve permitir preparar a expedição e acompanhar uma decisão de campo.

Existem três destinos de expedição. As primeiras expedições exigem patamar noble. Avaliar se a descoberta chega cedo o suficiente para um iniciante. Uma aventura curta de apresentação é uma proposta de design, ainda não implementada.

Não exigir que o jogador vá cidade por cidade para descobrir decisões pendentes.

## Prioridade 5 — Ritmo e desafio

Percorrer a campanha desde uma partida limpa, sem relógio acelerado nem estoque de teste. Verificar o tempo até a primeira decisão, obra, pessoa relevante, expedição e cidade nova.

Verificar momentos sem ação possível, falta de recursos, notificações acumuladas, chegada de personagens e utilidade das cinco influências. Uma decisão deve competir com outra oportunidade compreensível. Os limites de formação, heróis por cidade e recursos existentes precisam continuar válidos.

A biblioteca possui 100 moradores possíveis. A população representa todos os habitantes, enquanto a interface destaca até seis pessoas de interesse por cidade. O catálogo não substitui a avaliação do ritmo.

## Prioridade 6 — Offline, retomada e modo compartilhado

Testar abertura a frio sem rede, primeira partida offline, fechamento forçado e reabertura, retorno após horas fora e atualização sobre uma instalação com save anterior.

No modo compartilhado, testar com duas contas reais em aparelhos. Conferir ação imediata, sincronização, recusa do servidor, reconexão e ausência de duplicação de custos. Publicar o motor compatível antes de validar a versão remota.

Testes locais já cobrem partes dessas regras. Publicação, servidor real e experiência de dispositivo continuam pendentes.

## Prioridade 7 — Novo pacote e prova de uso

Depois dos ajustes escolhidos, gerar uma nova candidata, verificar versão, identificador, assinatura e recursos empacotados. Instalar a partir do pacote correspondente ou distribuição de teste, medir abertura, fluidez do mapa, memória e aquecimento em aparelho representativo.

A instalação pela distribuição da Play e o login nativo devem ser verificados no contexto dessa distribuição. Não inferir esses resultados a partir de um build local.

## Critério de aprovação recomendado

Um jogador iniciante deve conseguir, sem explicação verbal, tomar uma decisão, construir, encontrar a consequência, abrir uma pessoa, voltar ao reino e entender o que fazer depois.

Registrar tentativas, hesitações e erros em sessões com três a cinco pessoas. Esse número é uma escolha prática para uma primeira rodada de observação, sem pretensão de provar qualidade para todos os públicos.

## Ordem recomendada

Primeira sessão e navegação. Depois consequências e ritmo. Em seguida validação offline e compartilhada. Por fim novo pacote e teste de aparelho.

A compilação pode ser antecipada para testar no dispositivo. A avaliação de qualidade precisa acompanhar a experiência real.
