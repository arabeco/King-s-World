from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
report=root/"reports/kw-fluxo-cozy"
data=json.loads((report/"aab32-assets.json").read_text("utf8"))
live=json.loads((report/"live-result.json").read_text("utf8"))
personal=json.loads((report/"live-personal-result.json").read_text("utf8"))
assert live["success"] and personal["success"]
text=f'''# Reinado 1.1.14 — candidata jogável offline e online

## Arquivos

[AAB para distribuição de teste](../releases/KingsWorld-1.1.14-code32.aab) · [APK para instalação de teste](../releases/KingsWorld-1.1.14-code32-universal.apk)

Pacote com.kingsworld.app, versão 1.1.14, código 32. O roteiro correto é scripts/build-imperio-android.mjs --release --candidate-25d. Esse roteiro prepara um Android temporário e define os metadados da candidata. O build.gradle da raiz não é a referência da versão final.

O AAB tem {data["size"]} bytes. SHA-256 do arquivo entregue.

~~~
{data["sha256"]}
~~~

## O que foi implementado

- Trilha do velho marco disponível no início, com cinco minutos de ida e três de retorno. Aceita batedores saindo da Capital sem Quartel. Os destinos maiores mantêm seus requisitos. A equipe precisa de um herói livre.
- O início do reino oferece a trilha depois da primeira escolha da carroça. A viagem tem progresso e permite continuar jogando.
- Pedidos especializados identificam um morador conhecido da cidade. A carta mostra retrato, nome, ofício e moral. A ajuda aumenta sua moral em oito pontos. A recusa reduz quatro, sem descontar recursos. O efeito no governador continua separado.
- Ajuda e recusa ficam no histórico da pessoa. O resultado da aceitação mostra recursos e moral. No online, a tela responde antes da confirmação do servidor e informa o estado de salvamento.
- Os pedidos especializados aparecem em Sociedade e nas cidades. A Mesa da Coroa conserva os recados de governo e os urgentes.
- A fila compartilhada valida cada toque contra o estado projetado mais recente e ignora duplicações de decisões e partidas ainda pendentes.
- O botão Voltar do Android usa os mesmos cancelamentos dos diálogos. Fecha ficha, cidade e outras camadas de forma progressiva. Em um campo de texto, retira o foco.
- Os diálogos de decisão limitam a altura, permitem rolagem e mantêm ações acessíveis em telas baixas.
- Os 92 retratos novos foram adicionados explicitamente ao pacote. A biblioteca segue com 100 moradores possíveis, preservando os oito originais.

## Online publicado e conferido

A função vale-pilot foi atualizada no projeto King's World Game10, wdmrdovkkrgzalnpqdxe. A configuração de verificação do gateway foi preservada. A função continua validando a sessão do jogador no próprio código.

Antes da publicação, a fonte remota foi guardada em reports/kw-fluxo-cozy/server-before. Depois da publicação, index.ts e pilot.generated.mjs baixados do servidor foram comparados por hash com a fonte local. Os dois coincidiram.

A validação real usou dois mundos privados de QA, com duas contas temporárias em cada um. O primeiro percorreu partida offline, toque duplo, reconexão, repetição do mesmo comando, viagem de cinco minutos reais, escolha, retorno de três minutos reais e recarga com descoberta salva. O vizinho continuou no mesmo mundo.

O segundo validou uma cidade Celeiro, uma obra que apresenta um morador, um pedido identificado, aceitação offline e confirmação real de moral e histórico após recarga. Mundos e contas de teste foram removidos. Os testes não usaram relógio acelerado nesses dois mundos.

As evidências estão em live-result.json, live-personal-result.json e nas imagens live-*.png dentro de reports/kw-fluxo-cozy.

## Escopo da verificação

| Situação | Resultado |
| --- | --- |
| Motor local e compartilhado equivalente | PASS |
| Chegada, escolha, retorno e salvamento da trilha | PASS |
| Morador, moral e memória de pedidos | PASS |
| Duplo toque, fila offline e reenvio após resposta perdida | PASS em ambiente isolado |
| Recusa do servidor e restauração do saldo | PASS em ambiente isolado |
| Mundo privado, vizinho, reconexão e persistência | PASS no servidor real |
| Ações de decisão em 568×320, 844×390 e 390×844 | PASS no navegador |
| Fluxo offline com arquivos extraídos do AAB | PASS no navegador |
| Fluxo compartilhado com arquivos extraídos do AAB | PASS com servidor de teste isolado |
| Manifesto, identidade, versão e estrutura do AAB | PASS |
| Assinatura e comparação com código 31 | PASS |
| Teste em aparelho Android físico | PENDENTE, nenhum aparelho conectado |
| Login Google nativo e instalação pela Play | PENDENTE |
| Avaliação com jogadores iniciantes | PENDENTE |

Foram comparados {data["files"]} arquivos web empacotados com a compilação e conferidos os 92 retratos por conteúdo. O Capacitor abre os arquivos locais, sem URL remota de shell. A assinatura usa o mesmo certificado do código 31. Os avisos do jarsigner sobre certificado autoassinado, ausência de carimbo de tempo e diferença de leitura por JarInputStream foram registrados. Uma verificação por JarFile validou todas as 1.567 entradas de conteúdo assinadas.

Não houve envio à Play nem publicação do site na Vercel. A publicação desta rodada foi da função vale-pilot.

## Onde conferir na interface

1. Comece uma partida, tome a primeira decisão da carroça e faça a obra indicada.
2. Abra Militar e Conhecer a trilha. Convide um herói livre, prepare batedores e parta.
3. Continue cuidando do reino. Após cinco minutos, escolha como explorar o marco. Após três minutos de retorno, confira a descoberta.
4. Em uma cidade especializada com governador, abra Sociedade e Decisões. A pessoa envolvida deve aparecer na carta e guardar a lembrança na ficha.
5. Em um mundo compartilhado, corte a conexão antes de responder. A ação deve aparecer imediatamente, permanecer na fila e ser confirmada ao reconectar.
6. No Android, confira Voltar, teclado, arraste, zoom, rolagem e retomada do app. Essa etapa ainda depende de aparelho.

## Arquivos de implementação

| Arquivo em native-app/prototype | Uso |
| --- | --- |
| expeditions.ts | Trilha, equipes, tempos e requisitos |
| AdventurePanel.tsx | Preparação, viagem, progresso e escolha |
| ReignHome.tsx | Próxima oportunidade e entrada da trilha |
| requestPeople.ts | Pessoa vinculada ao pedido |
| campaign.ts | Efeitos e histórico de aceitação |
| councilDesk.ts | Separação de pedidos e efeito da recusa |
| CouncilRoom.tsx | Carta, pessoa, resultado e salvamento |
| RealmRooms.tsx | Central de pedidos |
| TownPeople.tsx | Memória da pessoa |
| nativeBack.ts | Navegação por camadas no Android |
| useSharedReign.ts | Projeção, fila, duplicações e reconciliação |
| city-directory.css | Ajustes de viagem e diálogos |

native-app/vite.pilot.config.mjs inclui os retratos no pacote. scripts/build-imperio-android.mjs define a candidata. scripts/verify-reinado-aab.py confere arquivos e runtime. scripts/VerifyReinadoSignature.java confere assinaturas e identidade. scripts/build-reinado-apk.ps1 deriva o APK e apaga os arquivos temporários de senha.

## Testes para continuidade

~~~sh
node scripts/build-vale-pilot.mjs
npm run typecheck
node simulations/verificar-fluxo-cozy.mjs
node simulations/verificar-fluxo-cozy-ui.mjs http://127.0.0.1:6262
node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:6262 reports/kw-fluxo-cozy/online --candidata --aab-local --cozy
node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:6262 reports/kw-fluxo-cozy/online-regressao --candidata --aab-local --decisoes
~~~

Os testes live criam e removem recursos reais no Game10. Exigem autorização para operar nesse projeto, chave administrativa local e sessão CLI com acesso ao banco. Não os rode contra outros projetos. Para observação de usabilidade, use jogadores novos e registre onde hesitam. A candidata tem evidências funcionais, enquanto conforto em aparelho e interesse ao longo de várias sessões ainda precisam de validação humana.
'''
(root/"docs/REINADO_AAB_1_1_14.md").write_text(text,"utf8")
print("PASS release note written with final artifact hash and live evidence")
