# Assets — perfil, equipamentos e Premium

Direção aprovada em 04/11/2026. Este é um plano de produção, não uma lista de artes já geradas.

## Premium aprovado
- Até cinco mundos ativos simultâneos; conta gratuita tem um.
- Sem propaganda.
- Criar mundos com senha. Convidados gratuitos podem entrar respeitando seu limite de mundos ativos.
- Escolha de visuais exclusivos, com benefícios apenas de aparência.
- Sem passe de temporada.

Equipamentos com bônus são conquistados por nível e resultado de temporada. Os três slots de equipamentos não são slots cosméticos. Avatar é a foto do rei. Brasão identifica o império naquele mundo. São escolhas separadas.

## P1 — vinte brasões gratuitos
Um modelo comum de escudo medieval, com silhuetas e símbolos diferentes para reconhecer cada jogador sem depender só de cor. IDs estáveis empire-crest-01 a empire-crest-20; número é identificador, não texto desenhado. Selecionados na entrada junto aos nomes de império e capital. Não reservar exclusivamente para a conta: o conjunto gratuito é compartilhado; diferenciar impérios também por nome/identificador quando houver repetição.

| ID | Símbolo | Paleta |
|---|---|---|
| 01 | Leão | Carmim e ouro |
| 02 | Lobo | Azul e prata |
| 03 | Cervo | Verde e bronze |
| 04 | Águia | Grafite e ouro |
| 05 | Urso | Vinho e marfim |
| 06 | Javali | Ocre e ferro |
| 07 | Cavalo | Azul-petróleo e marfim |
| 08 | Corvo | Roxo e prata |
| 09 | Falcão | Azul-celeste e ouro |
| 10 | Raposa | Ferrugem e creme |
| 11 | Torre | Verde-escuro e ouro |
| 12 | Chave | Bordô e prata |
| 13 | Carvalho | Musgo e marfim |
| 14 | Sol | Índigo e ouro |
| 15 | Lua crescente | Azul-noite e prata |
| 16 | Espadas cruzadas | Vermelho e aço |
| 17 | Martelo | Cobre e carvão |
| 18 | Rosa | Vinho e ouro |
| 19 | Navio | Turquesa e prata |
| 20 | Montanha | Ardósia e marfim |

## P2 — quinze ícones de equipamento
Um PNG isolado por item. Os efeitos e condições estão no catálogo EQUIPAMENTOS-SOBERANO.md. Sem porcentagens, nomes, raridade ou números desenhados na arte.

1. Livro de Ofícios — livro aberto com selo simples.
2. Brasão da Guarda — pequeno escudo com marcas de uso.
3. Bússola de Viagem — bússola medieval de latão.
4. Saco de Sementes — tecido aberto com grãos.
5. Martelo do Mestre — martelo e cunha de madeira.
6. Estandarte da Vigília — bandeirola militar enrolada.
7. Mapa de Estradas — pergaminho com caminhos.
8. Selo dos Armazéns — sinete com símbolo de celeiro.
9. Chifre da Patrulha — instrumento de sinalização com correia.
10. Registro do Intendente — livro-caixa com fita.
11. Compasso do Cartógrafo — compasso de metal sobre fragmento de mapa.
12. Escudo das Fronteiras — escudo reforçado com rebites.
13. Ferramentas do Construtor — esquadro, cinzel e martelo.
14. Cofre da Colheita — caixa de madeira com espigas.
15. Coroa das Jornadas — coroa antiga com pequeno motivo de estrada.

Raridades comuns, incomuns, raras e épicas recebem moldura e cor pela interface, com nome acessível. Um mesmo ícone não precisa de quatro PNGs. Não usar o Brasão da Guarda como brasão de império: ele é um equipamento.

## P3 — visual Premium inicial
- Seis brasões exclusivos: Grifo, Dragão, Fênix, Hipocampo, Serpente coroada e Leão alado. Mesmo enquadramento dos gratuitos.
- Quatro retratos exclusivos: soberano veterano, soberana estrategista, regente erudita e guardião das fronteiras. Identidade medieval sem rostos repetidos.
- Uma moldura de avatar exclusiva, independente do retrato.

Proposta de distribuição: Grifo e Fênix na coleção Premium; os outros quatro brasões em coleção de compra separada. Isso ainda precisa ser confirmado antes de configurar produtos pagos. Não vender equipamentos de poder.

## P4 — recompensas e avatares gratuitos
- Revisar os retratos king-*.jpg existentes antes de gerar novos; confirmar visualmente se servem como foto de rei, sem presumir pelo nome do arquivo.
- Quatro novos retratos gratuitos para variedade de idade, gênero e aparência.
- Revisar/reaproveitar victory-seal.svg e champion-cup.svg. Produzir versões raster mais elaboradas apenas se a leitura em tamanho pequeno justificar.
- Uma moldura gratuita padrão feita em CSS/SVG; molduras de raridade e os três slots vazios também em CSS/SVG.

## UI sem geração raster
Ícones de múltiplos mundos, cadeado, anúncios desativados, equipar, desequipar, bloqueado, ajuda e escolha confirmada devem seguir o sistema SVG existente. Quantidades ×N, custos, níveis, textos, etiquetas de raridade e indicadores são interface. Os três slots precisam ser legíveis vazios e ocupados.

## Especificações
- Brasões: PNG transparente, master 1024×1024, exportações 256 e 64. Símbolo central legível a 24–32 px. Sem pedestal ou cenário. Mesmo tamanho óptico e iluminação.
- Equipamentos: PNG transparente, master 1024×1024, exportações 256 e 96. Um objeto ou conjunto simples, preenchimento consistente. Sem sombra retangular ou brilho que invada outros slots.
- Retratos: master quadrado 1024×1024, exportações 512 e 128, rosto e ombros dentro da região segura para recorte circular. Sem moldura incorporada.
- Estilo: medieval pintado, metais discretos, materiais naturais e contraste sobre grafite. Evitar pastel, neon, interfaces desenhadas e letras na imagem.
- Entregar arquivos individuais com IDs estáveis e manifesto de origem, categoria, acesso, caminhos e versões. Atlas só depois de validar os individuais.

## Ordem de produção
1. Aprovar três brasões gratuitos como amostra antes de expandir aos vinte.
2. Aprovar três equipamentos de raridades diferentes antes de produzir os quinze.
3. Integrar inventário e escolha de brasão/avatar com as artes provisórias verificadas.
4. Produzir o restante e a coleção Premium.
5. Conferir em tela de celular, cabeçalho, mapa e relatos antes de considerar pronto.

Total proposto: 20 brasões gratuitos + 15 equipamentos + 6 brasões extras + 8 retratos novos + 1 moldura Premium = 50 artes novas, sujeitas a reaproveitamento e aprovação das amostras. Ícones SVG, variantes de tamanho e recompensas já existentes não entram nessa conta.
