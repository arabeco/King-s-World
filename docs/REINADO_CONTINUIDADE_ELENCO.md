# Continuidade do elenco e das histórias

Atualização posterior nesta sessão. O catálogo chegou a 100 moradores. Consulte [100 moradores e destaques](REINADO_100_MORADORES.md) para o comportamento atual.

## Entrega de 26 de dezembro de 2026

O catálogo passou de 8 para 28 moradores de interesse. Foram acrescentados 20 perfis adultos com ofício, desejo, foco, gênero, competência de Comando e retrato. Os 6 heróis da corte permanecem. Cada partida apresenta um subconjunto do elenco. A formação continua limitada a 3 moradores, mantendo até 9 heróis ao todo.

As propostas especializadas passaram de 6 para 22, além das propostas gerais anteriores. Abrangem agricultura, pesca, apicultura, ofícios, comércio, cultura, patrulha e logística. A seleção usa especialização, estoque, população, competência e expedição ativa. A ordem varia com a semente da partida, cidade e período de 48 horas.

Os pedidos são apresentados pelo governador. A referência a uma profissão no texto não exige que aquele personagem já more na cidade. As novas histórias usam trocas de recursos existentes. Consequências adicionais precisam ser implementadas no motor.

## Onde mexer

| Arquivo em native-app/prototype | Responsabilidade |
| --- | --- |
| residentCatalog.ts | Os 20 novos perfis e caminhos de retratos |
| villagers.ts | Catálogo completo e IDs dos moradores |
| encounters.ts | Nomes, sorteio, origem, encontros e migração de saves |
| residentLife.ts | Endereço, moral, formação e realocação |
| governance.ts | governorsFor apresenta nomes da partida |
| cityAffinity.ts | Competências, afinidades e as 22 histórias |
| campaign.ts | Oferta, recarga, custos, efeitos e validação |
| reignHistory.ts | Fundação, obras e encontros por estrada |
| TownPeople.tsx | Cartões e fichas dos moradores |
| HeroSeal.tsx | Gênero do título e selo de formação |
| valeEconomy.ts | Ações validadas e especialização na fundação compartilhada |
| sharedValleyReign.ts | Elenco por assento no mundo compartilhado |

Consulte também REINADO_PILARES.md, REINADO_PLANO.md e REINADO_BIBLIOTECA.md nesta pasta.

## Arte e recorte

A prancha aprovada está em public/images/pessoas/elenco-atlas-v1.png. Foi gerada em uma única imagem com 5 colunas e 4 linhas, total de 1402 por 1122 pixels. O arquivo catalogo.json na mesma pasta associa cada célula ao perfil. A leitura é da esquerda para a direita, de cima para baixo.

O script scripts/cut-resident-atlas.py usa Pillow para recortar os 20 WebP proporcionalmente. Execute python scripts/cut-resident-atlas.py. Ele apenas recorta os pixels existentes. Preserve a prancha aprovada. Para uma nova rodada de arte, crie outra versão e seu manifesto.

Os arquivos WebP estão ao lado da prancha. Cada retrato tem aproximadamente 280 por 280 pixels. Cartões usam enquadramento cover, enquanto a arte antiga preserva o recorte de cena. Uma ficha muito ampliada poderá exigir retratos de maior resolução.

## Como checar na interface

1. Abra http://127.0.0.1:6262/reinado.html com o servidor local rodando.
2. Em uma nova partida, abra Sociedade, Pessoas, Capital. Duas pessoas já vivem ali. Os perfis e nomes variam.
3. Faça a primeira escolha da carroça. A aprendiz e a mestra devem aparecer com os mesmos nomes na história e nas fichas.
4. Abra um novo cartão. Confira rosto, ofício, cidade, moral, satisfação e competências. Ensine duas aulas e confira o mesmo nome e retrato como governador.
5. Funde outra cidade. O encontro favorece perfis compatíveis com sua especialização. Pode ocorrer na fundação ou após 2, 4, 6 ou 8 horas do jogo. Obra ligada ao ofício, pedido aceito, estrada melhorada ou retorno de expedição podem antecipar a apresentação.
6. Compare governadores na cidade especializada. Em Sociedade, Decisões, confira os pedidos elegíveis.
7. Recarregue a partida. Nomes, formação, vínculos e endereço precisam continuar iguais.
8. Confira uma partida antiga. Saves sem elenco preservam os moradores originais. Saves com os oito nomes anteriores recebem nomes para os novos papéis sem renomear os existentes.

Há 26 papéis comuns e 2 ligados à carroça. A Capital começa com alguém de abastecimento e alguém de comércio. Cada fundação seleciona um conhecido adicional. Essas pessoas representam habitantes já contados na população. Não são 28 moradores obrigatórios em cada run.

## Testes

Execute na raiz interna King-s-World-main/King-s-World-main.

~~~sh
python scripts/cut-resident-atlas.py
node scripts/build-vale-pilot.mjs
npm run typecheck
node simulations/verificar-encontros.mjs
node simulations/verificar-acontecimentos.mjs
node simulations/test-vale-economy.mjs
node simulations/test-vale-pilot.mjs
node simulations/verificar-rio.mjs http://127.0.0.1:6262
~~~

O teste de encontros cobre 200 elencos, 48 combinações iniciais, nomes únicos, formação, salvamento, migração e fundação compartilhada. Verifica também os 20 arquivos de retrato e seu vínculo com o perfil.

O teste de acontecimentos percorre combinações de nomeações, estoques e expedições para alcançar as 22 histórias. O teste do rio cobre interface, memória, formação, realocação, retratos novos e promoção a herói.

Os prints automáticos ficam em reports/kw-rio. Os selecionados para a entrega ficam em docs/reinado-prints/expansao-*.png.

## Para ampliar depois

Mantenha IDs estáveis. Complete ofício, desejo, gênero, foco, Comando, competência secundária, retrato e condições de encontro. Acrescente nomes aos bancos se necessário. Use residentName, governorsFor e localText na interface. Não consulte diretamente o nome estático em telas de uma partida.

Para novas histórias, crie uma entrada inédita em cityStories com tipo, competência mínima, condição, custo e recompensa. Confira a elegibilidade e os efeitos no motor. Teste a história e regenere o motor compartilhado antes de publicar.

Os três sistemas ainda compartilham parte das propostas. Conselho reúne decisões dos governantes. Sociedade centraliza pedidos e pessoas. Expedições têm partida, viagem e decisão de campo. Encadeamentos completos entre eles, missões novas e leis com consequências próprias são evolução futura. Esta entrega amplia moradores, retratos e propostas das cidades.

Não houve publicação do cliente nem das funções. O motor compartilhado foi regenerado localmente. Os testes do Vale usam simulação local, sem comprovar produção.


## Estado da verificação nesta entrega

PASS local para TypeScript, 200 elencos e 48 combinações iniciais observadas, migração de nomes, fundação compartilhada, arquivos de retrato, encontro por estrada e 22 histórias alcançáveis.

PASS para a interface automatizada do rio em diferentes larguras, salvamento, duas aulas, nomeação e ficha de um novo herói. Os prints expansao-novo-perfil.png e expansao-novo-heroi.png mostram Sara antes e depois da formação.

PASS para economia e piloto compartilhado em ambiente de teste local. Publicação e validação no servidor de produção permanecem pendentes.
