# King’s World | Acordos permanentes do Reinado

Leia antes de mexer na campanha 2.5D, na interface da Coroa ou no Vale compartilhado. Afonso definiu estes limites. Registre aqui uma mudança de direção somente quando ele a decidir. Ideias e experimentos ficam no [plano por fases](REINADO_PLANO.md).

## O que preservar

| Pilar | Regra de design | Conferência antes de entregar |
| --- | --- | --- |
| Influência | Infraestrutura, Governo, Militar, Sociedade e Legado. As cinco áreas formam a influência do reino. | Abrir o total e as cinco parcelas. Comparar a previsão de uma obra com a variação efetiva. Ascensão é progressão. |
| Moral | Uma pessoa admitida começa em 50 de 100. A barra mostra a relação com o rei. Em 0 é incompatível com a mesa, em 50 tem confiança inicial, em 70 é confiável, em 90 tem lealdade comprovada e em 100 tem confiança excepcional. | Verificar limites, histórico após recarga e barra sem pontuação escrita. Manter a satisfação local e a experiência de governo separadas. |
| Militar | O centro é formar e manter o exército com moradores das cidades. Expedições são secundárias. Militares continuam pertencendo à população, sem contar pessoas duas vezes. | Conferir civis, militares, manutenção, treinamento, dispensa e a composição dos 500. Ver [regras do exército](REINADO_EXERCITO.md). |
| Heróis | Cada cidade tem uma cadeira de governo. Ela pode ficar vaga. Um herói só ocupa um posto de cada vez. | Nomear, trocar, recarregar e tentar escalar um governador em viagem. Verificar também o caminho inverso e a devolução do herói ao voltar. |
| Conselho e cidades | Entre os heróis das cidades, só o titular da Capital se senta à Mesa da Coroa. Os outros dois lugares são de conselheiros próprios do reino. | Trocar o titular, reabrir a partida e conferir a cadeira. Verificar que os governadores locais continuam acessíveis sem ocupar a Mesa. |
| Evolução da aparência | Ascender o reino libera melhorias manuais nas construções existentes. Preservar posição e desenvolvimento funcional. Não exigir demolição e reconstrução. | Comparar a peça antes/depois, custo único, cancelar sem custo e ascensão sem alteração automática das casas. Ver [auditoria](REINADO_CIDADES_E_APARENCIA.md). |
| Arte | Preservar todos os assets. Referenciar os originais existentes. Não remover, copiar, redesenhar ou gerar versões das artes. | Procurar primeiro no acervo. Uma arte nova precisa de função inédita e justificativa. Prints são documentação de teste. |
| Chão e vegetação | Usar pintura de ruas e áreas, com prévia, custo e confirmação. Ascensão libera acabamentos. Construir limpa vegetação natural sobreposta; plantas manuais são preservadas. | Pintar por cima, desfazer com reembolso, reabrir e comparar os motores. Ver [regras e testes](REINADO_CHAO_E_VEGETACAO.md). |
| Economia | Manter alimentos, materiais e ouro como recursos da campanha. População, satisfação e influência têm funções próprias. | Prever custo, ganho, reserva e saldo. Distinguir gasto único de produção por hora. |
| Ritmo | Poder sair no meio de uma história e retomá-la com calma. | Reabrir durante a viagem, diante de uma escolha e depois do resultado. Evitar cobranças por ausência e avisos repetidos. |
| Dois modos | A experiência solo precisa funcionar sem depender de outra pessoa. No Vale compartilhado, atos de outros jogadores precisam ter autoria e consentimento quando couber. | Verificar a persistência local e a confirmação do servidor. Nunca aplicar em dobro uma ordem repetida. |

## Como manter

- Para uma alteração de regra, registrar data, decisão de Afonso, motivo, efeito em partidas salvas e teste correspondente. Até lá, manter estes acordos como referência.
- Para um ajuste de tela, começar em `reinado.html`, reproduzir com uma Capital nova e um reino avançado, conferir em paisagem compacta e retrato. Mostrar o que aconteceu, onde e qual escolha existe.
- Para uma nova história, responder quem age, qual condição real a inicia, qual é a escolha, onde o efeito aparece e quando o assunto termina. Reutilizar Conselho, mapa, Livro e salas.

Fontes no projeto incluem [influência](../native-app/prototype/RealmInfluence.tsx), [campanha](../native-app/prototype/campaign.ts), [expedições](../native-app/prototype/expeditions.ts) e [governo](../native-app/prototype/governance.ts).

## Decisão — trilha e vocações

Afonso pediu objetivos com motivo para construir, segunda cidade mais preparada sem exigir Próspero e diferença clara entre tipos de cidade. Implementação, cotas por família e tratamento de partidas antigas estão em [Trilha e vocações](REINADO_TRILHA_E_VOCACOES.md). Mantidos cinco cidades, cinco áreas de 500, um governador por cidade, recursos e todos os assets. A publicação no Supabase foi explicitamente deixada pendente por Afonso após 403.
