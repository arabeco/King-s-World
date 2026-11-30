# Next Revolution: King's World

30/11/2026. Base: o vídeo de 68 s do app no celular (mundo "Teste1", dia 2, Cozy perpétuo), as avaliações do ChatGPT (GPT‑6.2) e do Gemini, e a análise do Claude.

Este documento não muda regra. Ele diz **o que fazer a seguir na experiência** e em que ordem. As regras continuam no `REGRAS_NOVAS.md` (item 21).

---

## 1. O que o vídeo mostra

| Tempo | Tela | O que dá pra ver |
|---|---|---|
| 0–3 s | Reino (home) | Um mapa verde liso com **uma** cidade hexagonal no meio. Atalhos Conselho, Mapa e Relatos. Cards de status: "4 ativas · 1 na fila", "Fronteiras em paz", "Exploração em curso 3 h 29 min". |
| 4–16 s | Infra + cidade | Banner "Infraestrutura 17/500". Card da cidade com 5 ícones e os números 1 1 0 0 0, "Fábrica · 56 min · 1 na fila". Na cidade: Satisfação 70%, Lealdade 70%, "Ordens do rei" fechado, "Decisão registrada · Por hoje, tudo cuidado", "Produção com 108% de eficiência · 1 d 23 h restantes". |
| 17–28 s | Militar + Ordens do reino | Poder 25 / Defesa 46, Tropas 25/230, "Alvos vencidos 0/6 · 0/200 influência", "Investida em andamento 11 h 40". A tela "Ordens do reino" é uma lista de obras e viagens com relógio ("Nível 1 → 2 · Tempo restante 56 min · Previsão 30/11 11:19"). |
| 30–33 s | Governo | "Caravana comercial 150 a caminho · volta em 11 h 40", "Reino estável", Heróis 1/10, "Sua corte" com 10 quadradinhos de "+". |
| 34–40 s | Sociedade | Conselheiros Tomás (Política) e Inês (Vida do povo) "em diálogo". "Notícias e Resgates: nenhum resgate". "70% · O Conselho está em dia". Subaba Aliança vazia (criar/buscar). |
| 41–50 s | Legado | O título diz **Conquistas**, mas a aba se chama Legado. Livro do Reino (Fundação 2/5, +15 por quest, "Herói para a próxima cidade"), marcos 0/100/250/350/500, Maravilhas 0/2, Ascensão com medalhas (Bronze 1.500 … Lendária 2.500). |
| 57–67 s | Mundo | Grade hexagonal azul-escura, quase vazia. Uma arte dourada enorme cobre a capital. Abas Mundo/Região/Detalhe/Reinos. "Território desconhecido · Adicionar à fila · 102 · 7 h 48 min". |

**O que já melhorou:** a barra de 6 abas, os prédios, as barras de Satisfação e Lealdade, as Ordens do rei, os conselheiros com nome e papel, o Livro do Reino em capítulos e a Glória no topo. A arte das abas tem personalidade, e o item 21 está bem encaminhado.

---

## 2. Onde todos concordam

O ChatGPT, o Gemini e o Claude chegaram às mesmas cinco conclusões:

1. **Parece painel de controle, não jogo.** Listas de status, relógios, "previsão 30/11 11:19", "1 na fila", "obras livres 0". É planilha medieval.
2. **Falta foco por tela.** Arte de fundo, Glória, três recursos, banner com número, abas, cards e subtítulos disputam o olhar ao mesmo tempo. Texto pequeno e cinza sobre arte transparente cansa a leitura (ex.: "Voluntários nos portões", "Produção do reino").
3. **Falta o "agora".** Ao abrir o jogo, não existe um gancho curto do tipo "decida isto, veja o que acontece". Quase tudo é conferir o que está rodando há horas.
4. **O reino não parece vivo nem seu.** A home é um gramado vazio com uma cidade. O mapa é uma grade escura. Nada se mexe.
5. **Tem sistema demais cedo demais.** No dia 2 já aparecem aliança, corte com 10 vagas, ascensão com medalhas, conquistas, maravilhas, filas, investidas e caravanas.

O ChatGPT também cobra **resposta instantânea** (estado local, atualização otimista, cache), mais **vibração, microanimação e som**, e uma linguagem visual **consistente, mas com composição própria em cada tela**.

---

## 3. Onde a gente discorda ou ajusta

- **"Fábrica soa industrial" (Gemini).** O nome foi decisão do dono (20/11). Fica Fábrica. O que dá pra melhorar é a **arte e o texto**: oficina com fumaça de forja, sem cara de indústria.
- **"Livro do Reino parece lista de tarefas" (Gemini).** O Livro foi decisão do dono e resolve o "não sei o que fazer". O ajuste é **contar como história**, com texto do herói ("Rogue End precisa de mãos na forja…"), e não "Construa a primeira Fábrica".
- **Resposta instantânea (ChatGPT):** já existe desde 19/11 (`useCozyWorld` + `lib/cozy/predict.ts`, clique em ~80 ms no teste). O que falta é **validar no celular** e garantir que as telas novas usam esse caminho.

---

## 4. Pontos pra conferir com as regras atuais

A direção atual é o **mundo perpétuo** (Cozy como entrada), como está no `REGRAS_NOVAS.md` mais recente. Os pontos abaixo comparam o vídeo com o item 21; se o item 21 também mudou, vale a versão nova.

1. **Números nas abas.** O item 21 diz "anel sem número"; o vídeo mostra "17/500", "3/500", "30/500", "6/500", "0/500" no topo de cada aba.
2. **Legado × Conquistas.** A aba se chama Legado, mas o título da tela diz Conquistas, e dentro tem outra subaba "Conquistas".
3. **Horda × missões.** O Militar ainda mostra "Alvos vencidos 0/6" e "Defesa" como se houvesse horda. O item 21 trocou a horda por missões opcionais.
4. **Ordens do reino.** O item 21 não prevê essa tela de fila. Ela é o maior exemplo de "dashboard" do vídeo.

---

## 5. A revolução, em 5 ondas

Cada onda pode ir pro celular sozinha. A ordem importa: **primeiro cortar e focar, depois enfeitar.**

### Onda 1: uma coisa por tela (foco e leitura)
- **Cabeçalho compacto:** avatar, Glória e recursos numa faixa fina. Nome do mundo e dia só ao tocar.
- **Banner da aba menor** e **sem número** (o anel na barra de baixo já mostra o progresso).
- **Texto sempre em painel sólido**, nunca solto sobre arte transparente. Tamanho mínimo 14 px no corpo e 12 px em legenda, contraste AA.
- **Cada tela responde a uma pergunta só:**
  - Reino: "como está meu reino?"
  - Infra: "qual cidade precisa de mim?"
  - Militar: "estou pronto pra próxima missão?"
  - Governo: "quem me serve e o que estou aprendendo?"
  - Sociedade: "o que meu Conselho quer agora?"
  - Legado: "o que já conquistei?"
- **Esconder o relógio:** "56 min" só dentro do detalhe. Fora dele vale a frase do mundo: "a forja termina antes do almoço".

### Onda 2: o "agora" (loop central)
- **Ao abrir, o Conselho entrega até 3 cards** ("Majestade, …"): uma decisão com risco, uma notícia pra recolher e uma dica da cidade. É o primeiro toque do dia.
- **Decidir → ver na hora:** a animação mostra o resultado (deu certo ou errado), a barra da cidade mexe e o herói comenta em uma linha.
- **"Por hoje é isso":** quando não há mais nada, o jogo diz isso com uma cena bonita do reino. Fechar o app também é parte do jogo.
- **Ordens do reino vira só um atalho de "obras e viagens",** escondido. Não é mais uma tela principal.

### Onda 3: o reino vivo (home e mapa)
- **Home = vista do reino com as cidades de verdade,** não um gramado vazio. Cada cidade mostra o **!**, as duas barras e o **evento** (festa, greve, feira) com um efeito pequeno: bandeiras, fumaça, luzes à noite.
- **Ciclo de dia e noite e estações** só no visual, leve.
- **Mapa:** a capital do tamanho certo (hoje a arte cobre a vizinhança). Neblina com textura, não azul liso. Pistas nos hexágonos ("parece ter ruína"). Rotas visíveis com caravanas andando.
- **Mostrar o que já foi construído antes do que falta construir** (pedido do ChatGPT): os prédios prontos aparecem na arte da cidade.

### Onda 4: cortar ruído (revelar aos poucos)
- **Dia 1:** Reino, Infra e Sociedade. Militar abre na 1ª missão. Governo abre no 1º herói. Legado abre na 1ª quest cumprida.
- **Aliança** aparece quando houver vizinho ou na quest que pede.
- **Ascensão, medalhas e maravilhas** só depois do capítulo 2 do Livro.
- **Corte com 10 quadradinhos vazios** vira "1 herói · contratar mais" até haver um segundo.

### Onda 5: sensação física (game feel)
- **Vibração** curta ao decidir, recolher e subir prédio (já existe `PressHaptics`; padronizar).
- **Microanimações:** carimbo na decisão, moedas voando no recolher, prédio "subindo" de nível.
- **Som discreto** (sino, pena, moedas), com chave pra desligar.
- **Transições** entre abas sem tela vazia, sempre mostrando o último estado guardado.
- **Validar no celular:** abrir em menos de 1 s, toque com resposta em menos de 100 ms, 60 fps no mapa.

---

## 6. Como saber que deu certo

- Um jogador novo, sem ajuda, faz **3 coisas com sentido** nos primeiros 2 minutos.
- Em cada tela, a pessoa diz **em uma frase** pra que ela serve.
- Nenhuma tela principal mostra relógio de minutos ou data/hora.
- O dono abre o jogo **só pra olhar o reino** e fica feliz.
- Mulheres, adolescentes e jogadores competitivos testam e entendem o objetivo (ver `kingsworld-publico-alvo`).

---

## 7. Próximo passo sugerido

1. Conferir os 4 pontos da seção 4.
2. Fazer a **Onda 1 + Onda 2** juntas: é o que mais muda a sensação.
3. Gravar outro vídeo no celular e comparar com este.

---

## Andamento após a revisão do vídeo

- O cabeçalho dos mundos modernos ficou em duas linhas, com contexto do mundo no menu. A faixa de cada área perdeu o placar duplicado. Os valores exatos continuam na Glória e nas fontes.
- No Reino, **Hoje no reino** reúne a decisão do Conselho, um resgate disponível e uma cidade que pede cuidado. A leitura dos eventos concluídos fica nos Relatos. **Obras e viagens** fica no menu e pode ser aberta pelo card de uma ordem ativa.
- A confirmação de uma decisão usa o desfecho registrado pelo servidor. Os tempos continuam no detalhe das obras e viagens.
- A vista do Reino mostra satisfação, lealdade, atividade da construção e o evento da capital quando existe. A arte das cidades no mapa foi reduzida e a neblina ficou mais presente.
- A corte apresenta os heróis que já existem. As seis áreas e todos os capítulos do Livro continuam acessíveis, como previsto no item 21. A revelação gradual pode trabalhar a ênfase na interface.
- As visitas pelo panorama e por Infra abrem em Edifícios. A aba Decisões sinaliza pendências, e os atalhos de acontecimentos continuam abrindo a decisão correspondente. A volta devolve o foco ao mesmo ponto no mapa. A decisão local vem antes da administração e mostra o resultado confirmado.
- A luz do panorama muda com o horário local. Obras recebem fumaça com redução de movimento respeitada. Há um marcador de caravana junto à capital, e os marcadores de exploração acompanham as curvas da rota.
- As estações visuais, os demais efeitos ambientais e a validação de primeiro uso e desempenho em Android continuam pendentes.

- O nível total da cidade fica no cabeçalho. Cada edifício oferece Evoluir ou Agendar com custo e previsão, e mantém a prévia completa no detalhe. A tela deixa de oferecer o botão de planejamento em lote.
