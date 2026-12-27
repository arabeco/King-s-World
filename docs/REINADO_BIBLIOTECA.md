# Afinidades e histórias das cidades

Atualização posterior nesta sessão. O catálogo chegou a 100 moradores. Consulte [100 moradores e destaques](REINADO_100_MORADORES.md) para o comportamento atual.

Atualização de 26/12/2026. O catálogo agora contém 28 moradores e 22 histórias especializadas. Os números e exemplos iniciais abaixo descrevem a primeira versão. Consulte [Continuidade do elenco](REINADO_CONTINUIDADE_ELENCO.md) para a entrega atual.

[Plano](REINADO_PLANO.md) · [Pilares](REINADO_PILARES.md) · [Catálogo](../native-app/prototype/cityAffinity.ts)

## Como jogar

Em Infraestrutura, entre numa cidade e abra Governador. A barra em verde identifica a competência que beneficia aquele tipo de cidade. Em Trocar, compare o efeito antes de mover alguém. A transferência deixa a cidade anterior sem o bônus daquele herói. O efeito acompanha quem ocupa o cargo e independe da prioridade escolhida.

| Cidade | Competência | 4/5 | 5/5 |
| --- | --- | --- | --- |
| Celeiro | Abastecimento | +25% de alimentos no total | +30% no total |
| Metrópole | Comércio | +5% de ouro local | +10% de ouro local |
| Bastião | Ofícios | +5% de materiais | +10% de materiais |
| Posto Avançado | Comando | 10 alimentos por partida | 8 alimentos por partida |

Até 3/5 ou sem titular permanecem os efeitos próprios da cidade. O Celeiro já tem +20%, por isso a ficha mostra só o adicional de 5 ou 10 pontos percentuais. O ouro incide antes do acréscimo da rota. O desconto militar sai dos 12 alimentos de partida. É preciso um quartel. Talia pode administrar o posto ou liderar a expedição e acelerar a viagem. O mesmo herói não ocupa as duas funções.

As cinco competências usam a mesma escala para moradores e heróis. A formação soma até dois pontos. Comando é uma competência. As quatro prioridades de governo, as cinco áreas de influência, os recursos e a moral de 0 a 100 seguem independentes.

## Biblioteca inicial

Abra Sociedade → Decisões, a aba Decisões da cidade ou a correspondência do herói. São propostas do governador. A decisão é compartilhada entre as telas.

| História | Requisito local | Troca |
| --- | --- | --- |
| A primeira fornada | Celeiro, Abastecimento 4+, produção acima do consumo e 44+ alimentos no reino | 18 alimentos por 7 ouro |
| Sementes de inverno | Celeiro, Abastecimento 5, menos de 44 alimentos | 14 materiais por 28 alimentos |
| Feira das lanternas | Metrópole, Comércio 4+, 6 moradores ou mais | 18 materiais por 8 ouro |
| As dobradiças do portão | Bastião, Ofícios 4+ | 7 ouro por 24 materiais |
| Marcos na neblina | Posto, Comando 4+, sem expedição e 36+ alimentos | 16 alimentos por 18 materiais |
| Fogueiras na serra | Posto, Comando 5, expedição em andamento | 12 materiais por 6 ouro |

Uma cidade precisa de ligação, governador e pelo menos três moradores. Déficit de alimento bloqueia estas ofertas. Socorro, saúde e moradia vêm primeiro. O estoque precisa comportar o prêmio. A aprovação respeita a reserva. Após aceitar, há 48 horas simuladas entre histórias locais e 120 para repetir a mesma. Só o jogador pode aceitar essas trocas.

## Como acrescentar uma história

1. Em `cityAffinity.ts`, acrescente uma entrada a `cityStories`. Use um identificador inédito e permanente, inclusive em relação aos demais tipos de decisão em `campaign.ts`. Preserve os antigos para ler históricos.
2. Escolha `type`, `skill` e `minimum`. A competência do evento pode diferir da afinidade passiva. Em `when`, use o contexto recebido. A mesma situação precisa gerar a mesma oferta no cliente e no servidor.
3. Escreva uma fala curta em `reason`. Declare `cost` e `reward` com quantidades positivas de recursos existentes. A interface já mostra a troca. Em condições sobrepostas, vale a primeira oferta elegível que couber no estoque e estiver fora de recarga.
4. Os títulos, o histórico, o reconhecimento no save e a carta são derivados do catálogo. Para efeitos novos além de trocas, implemente também a validação e liquidação em `campaign.ts`. Evite efeitos no componente visual.
5. Adicione casos com e sem o requisito em `simulations/verificar-acontecimentos.mjs`. Regenere o motor compartilhado e teste localmente.

~~~sh
node scripts/build-vale-pilot.mjs
npm run typecheck
node simulations/verificar-acontecimentos.mjs
node simulations/test-vale-economy.mjs
node simulations/test-vale-pilot.mjs
node simulations/verificar-afinidades.mjs http://127.0.0.1:6262
~~~

A verificação visual usa a partida imperial de teste em `reports/kw-25d-consolidacao-final/reinado-imperial.json`, num navegador isolado. Para o mundo compartilhado em produção, publique o motor correspondente junto com a versão do cliente.

## Pessoas diferentes em cada partida

[Encontros](../native-app/prototype/encounters.ts) · [Formação e mudança](../native-app/prototype/residentLife.ts) · [Roteiro do rio](../native-app/prototype/riverStory.ts)

A Capital começa com duas pessoas conhecidas. Uma trabalha com pão, cultivo ou moagem. Outra conhece o comércio, as caravanas ou os caminhos. A primeira decisão da carroça apresenta a aprendiz e a mestra. As duas continuam ligadas pelo roteiro. O sorteio de nomes vale para os oito moradores de interesse. Os heróis da corte e os conselheiros mantêm sua identidade.

A cada fundação, um dos quatro moradores restantes ganha uma cidade de origem. O Celeiro prefere gente do campo e do moinho, o Posto procura guias e caravaneiros, o Bastião procura quem saiba trabalhar com equipamentos ou transporte, e a Metrópole favorece comércio, padaria e acolhimento. Quando nenhum perfil preferido está livre, outro morador pode se apresentar. A especialização escolhida depois da fundação preserva a pessoa já definida.

O encontro pode acontecer na fundação ou após 2, 4, 6 ou 8 horas do jogo. Uma obra ligada ao ofício, uma proposta local aceita pelo jogador, a volta de uma expedição à cidade ou uma melhoria de estrada para perfis viajantes podem antecipá-lo. O sorteio identifica quem vive na cidade, sem somar outra pessoa à população. A mudança posterior de endereço continua sob controle do jogador.

### Para ampliar o elenco

- Cada chave em `villagers.ts` identifica um papel estável. Use essa chave para moral, formação, expedições, governo e histórico. Use `residentName`, `governorsFor` e `localText` na apresentação. Preserve os retratos existentes.
- Para ampliar só os nomes, edite as listas em `encounters.ts`. Os nomes já sorteados ficam em `campaign.cast.names`. Partidas sem `cast` preservam o elenco original.
- Para acrescentar papéis, atualize os tipos, a leitura de saves anteriores, as preferências, as competências e os pontos de encontro. Um novo gatilho precisa funcionar tanto na simulação local quanto no motor compartilhado.
- Teste com `node simulations/verificar-encontros.mjs` e `node simulations/verificar-rio.mjs http://127.0.0.1:6262` depois de regenerar o motor. Confira a abertura de uma nova campanha e a continuidade das antigas.
