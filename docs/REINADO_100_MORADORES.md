# 100 moradores e pessoas de interesse

O catálogo contém 100 moradores possíveis, incluindo os 8 originais, os 20 da primeira expansão e os 72 desta rodada. Os seis heróis originais da corte são adicionais. A biblioteca varia as partidas e os encontros. População continua sendo o total simulado de habitantes.

## Pessoas em destaque

A interface apresenta até seis pessoas de interesse por cidade e mostra o total de habitantes junto dos destaques. Governador, pessoas em formação, protagonistas da carroça e vínculos marcantes recebem prioridade. Identidade, endereço, formação e moral continuam ligados ao ID permanente.

A Capital começa com duas pessoas conhecidas. A carroça apresenta aprendiz e mestra. Cada fundação escolhe mais um morador compatível com sua especialização. Obras, pedidos aceitos, melhorias de estrada e retornos de expedição também podem apresentar alguém novo.

Esses encontros adicionais dependem da população, de pelo menos 24 horas desde a apresentação anterior na cidade e de perfis ainda disponíveis. O limite de conhecidos por esses eventos é o menor valor entre seis e um terço da população. As protagonistas do rio têm seu próprio gatilho. Nenhum desses encontros aumenta a população ou gasta recursos por conta própria.

Os valores de seis destaques e 24 horas são escolhas de balanceamento desta implementação.

## Onde checar

1. Abra http://127.0.0.1:6262/reinado.html com o servidor local rodando.
2. Em Sociedade, Pessoas, selecione uma cidade. Confira o cabeçalho com destaques e habitantes.
3. Confira rosto, ofício, desejo, competências e moral de um perfil novo.
4. Forme um morador e nomeie-o. O nome e retrato precisam coincidir na ficha de herói.
5. Depois de 24 horas de jogo, uma obra ou um pedido pode apresentar outro conhecido, respeitando o limite local.
6. Recarregue a partida e confira nomes, formação, moral e endereço.

O teste visual cria também uma cidade com 300 habitantes e mais de 25 conhecidos. Deve apresentar somente seis cartões, incluindo governador e aprendiz.

## Arquivos para outra IA

| Caminho | Responsabilidade |
| --- | --- |
| native-app/prototype/residentCatalog.ts | 92 novos perfis e seus retratos |
| native-app/prototype/villagers.ts | Integração com os 8 moradores originais |
| native-app/prototype/encounters.ts | Nomes, migração e encontros contextuais |
| native-app/prototype/residentLife.ts | notableResidents seleciona os destaques |
| native-app/prototype/TownPeople.tsx | Cartões, fichas e total de habitantes |
| native-app/prototype/CityDirectory.tsx | Lista de cidades com os mesmos destaques |
| public/images/pessoas/catalogo.json | Manifesto dos 92 retratos novos |
| scripts/cut-resident-atlas.py | Recortes reproduzíveis das pranchas |

Leia também REINADO_PILARES.md e REINADO_CONTINUIDADE_ELENCO.md. Este documento descreve a atualização mais recente do elenco.

Os bancos de nomes agora incluem sobrenomes, com combinações suficientes para o catálogo. A leitura de um save preenche apenas os nomes ausentes. Partidas com 8 ou 28 perfis mantêm os nomes existentes. Partidas antigas sem elenco preservam o comportamento anterior.

## Arte

A prancha elenco-atlas-v1.png contém os primeiros 20 retratos. Os arquivos elenco-female-v2.png e elenco-male-v2.png contêm os 72 adicionais, com 36 células cada em grades de seis colunas por seis linhas. Todos ficam em public/images/pessoas.

O manifesto identifica a prancha e a célula de cada personagem. Os rascunhos descartados não são referenciados pelo jogo. Não existe geração de imagem durante a partida.

Execute python scripts/cut-resident-atlas.py para reproduzir os 92 WebP. Os retratos adicionais têm aproximadamente 210 pixels por lado. Funcionam nos cartões, com resolução limitada quando muito ampliados na ficha.

## Verificação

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
node simulations/verificar-populosa.mjs http://127.0.0.1:6262
~~~

O teste de encontros verifica os 100 perfis, nomes únicos, migração, retratos, formação, fundação compartilhada, seis destaques, prioridade de aprendiz e governador, população inalterada e intervalo entre encontros.

Os prints ficam em reports/kw-rio. cidade-populosa.png mostra a seleção dos destaques. Os prints selecionados para entrega ficam em docs/reinado-prints/100-*.png.

A biblioteca mantém as 22 propostas especializadas da rodada anterior. O motor compartilhado foi regenerado localmente. Não houve publicação. Os testes do Vale usam simulação local.

## Como continuar

Preserve os IDs ao ampliar o catálogo. Atualize os perfis, o manifesto e os recortes. Use notableResidents para mudar a seleção visual. Use meetEarly para alterar a frequência de apresentações, verificando intervalo, população e repetição. Valide as mesmas regras no motor compartilhado.

A população não deve virar uma lista completa de NPCs. Habitantes, conhecidos e pessoas em destaque têm funções diferentes.


## Evidências desta rodada

PASS para 100 perfis e 100 nomes distintos por partida, 200 elencos gerados, migração de nomes, leitura de saves, formação e fundação compartilhada. PASS para os 92 arquivos de retrato.

PASS para seleção de seis destaques, prioridade de governador e aprendiz, encontro adicional após 24 horas e população inalterada. O teste visual da cidade populosa passou com 300 habitantes e mais de 25 conhecidos.

PASS para economia local, simulação do piloto compartilhado e alcance das 22 propostas especializadas. Nenhum desses resultados comprova publicação ou execução em produção.
