# Vale do Remanso e diagnóstico Android

O APK de diagnóstico tem pacote próprio, `com.kingsworld.app.valediagnostic`, e abre uma tela com quatro portas. O lançamento da Play usa outro pacote. A Capital de diagnóstico tem semente fixa e salvamento de playtest dentro do APK de diagnóstico.

## Vila experimental

### Versão atual no localhost

Abra `http://127.0.0.1:5187/vila-lab.html` para o Remanso ou `http://127.0.0.1:5187/vila-lab.html?vila=clareira` para começar pela margem com floresta. O menu do canto troca o terreno, seleciona o renderizador e permite contemplar sem a barra de ferramentas. Cada vila tem seu próprio salvamento local no navegador. Trocar o renderizador mantém as mesmas peças na vila aberta.

Em Passear, arraste o terreno para mover a câmera, toque numa peça para abrir suas ações ou arraste a peça para reposicioná-la. A pinça funciona durante a edição. Em Casa, escolha o telhado, arraste para ver o encaixe e solte para colocar. Árvores e fontes seguem coordenadas contínuas. Caminhos curvos se unem a outros caminhos ou a acessos próximos. Pátio e Jardim usam um arrasto entre dois cantos. As bases e os acessos curtos são recalculados após mudanças no terreno construído.

`node scripts/test-vale-vila.mjs` percorre essas ações com Canvas e WebGL. As capturas `remanso-largo.png` e `remanso-clareira.png` registram dois cenários produzidos pelos controles do jogo. O segundo inclui três casas com dois tipos de telhado e os jardins do teste, com a barra escondida no modo Contemplar.

### Carga comparável

`node scripts/benchmark-vale-vila.mjs` mede 250, 1.200 e 4.000 construções em 960 × 480 e 1.600 × 800. Cada caso faz o mesmo trajeto de 120 posições com panorâmica e zoom, primeiro com o cache regional vazio e depois com o cache aquecido. Para incluir Godot 2D, defina `KW_GODOT` para o binário executável do Godot 4.5.1 e importe [project.godot](../native-app/lab-vila/project.godot) uma vez. O relatório JSON sai em `.android-qa/vila-cargas.json`.

Os três usam a mesma textura de terreno de bancada, atlas e coordenadas de edifícios. As regiões são geradas ao entrar no alcance da câmera e reaproveitadas em um cache limitado. Esse cenário mede câmera e renderização. As duas versões web são as provas de edição. O projeto Godot cobre a cena, pan, zoom e a carga comparável.

O relatório separa intervalo de quadro e custo de preparação dos desenhos no navegador. A estimativa de bytes do atlas e terreno não é a memória total do processo. O heap JavaScript informado pelo navegador e a memória estática reportada pelo Godot têm escopos diferentes. A experiência no Android físico continua sendo uma validação própria.

As artes WebP e o manifesto são regenerados por `python scripts/prepare-vale-vila.py`, usando assets locais do jogo. O APK de diagnóstico descrito abaixo é o artefato anterior ao editor atual.

## Coleta no celular

Instale o APK diagnóstico e conecte um Android por USB com depuração autorizada. Execute:

```powershell
node scripts/measure-vale-android.mjs
```

O roteiro exercita o mesmo arrasto e a mesma pinça na Capital com efeitos ligados e desligados. O relatório guarda resolução, intervalos dos quadros, tempo de CPU de terreno, vias e objetos, reconstruções e acertos dos caches, alocação estimada de texturas e commits React. Também coleta `gfxinfo framestats` e `meminfo` do host e dos processos isolados identificáveis. A memória do renderizador aparece separadamente. Um resultado parcial é gravado após cada etapa, com uma indicação da falha se a WebView parar de responder.

Para uma captura complementar no mesmo aparelho, abra um dos modos da Capital e faça o mesmo gesto durante a janela de 20 segundos. Use um nome de arquivo distinto para cada captura.

```powershell
Get-Content scripts/vale-android.perfetto.txt -Raw | adb shell -T perfetto --txt -c - -o /data/misc/perfetto-traces/kw-vale.perfetto-trace
adb pull /data/misc/perfetto-traces/kw-vale.perfetto-trace .android-qa/
```

O FrameTimeline depende da versão do Android. Compare os tempos do SurfaceFlinger com os intervalos da WebView e as reconstruções locais. Os tempos de CPU medidos pelo código JavaScript representam a montagem e submissão do desenho. Para diagnosticar a parte gráfica, examine a captura do sistema. O [guia de memória do WebView](https://developer.android.com/develop/ui/views/layout/webapps/manage-webview-memory) descreve a separação entre host e renderizador. A [documentação do CanvasItem](https://docs.godotengine.org/en/stable/classes/class_canvasitem.html) explica quando o Godot refaz os comandos de desenho.

## Evidência de bancada

O mapa atual já solicita desenho da camada principal por demanda. Na janela ociosa após aquecimento, ela fez zero desenhos tanto com efeitos ligados quanto desligados. A camada ambiental é independente. O modo sem efeitos omite essa camada e os elementos CSS que giram os moinhos. A geografia, a construção e as regras do Vale continuam acessíveis no mapa de diagnóstico.

Na rodada atual foram medidos 36 casos no desktop. Na carga máxima aquecida, com 4.000 edifícios e 1.600 × 800, o P95 do intervalo entre quadros foi 16,8 ms nos dois renderizadores web e 17,63 ms no Godot. A parte medível da preparação do desenho no navegador ficou em 3,0 ms no Canvas e 0,9 ms no WebGL em P95. O navegador enviou até 1.055 imagens de peças e sombras e reaproveitou o mesmo atlas.

Com 24 entradas de cache, a segunda travessia a 1.600 × 800 recriava 33 regiões. Com limite de 36, 33 ficaram residentes e a travessia aquecida recriou zero nos três motores. Esse ajuste guarda geometria regional e reaproveita as mesmas texturas. O carregamento frio mede a montagem regional. A textura compartilhada está decodificada antes do trecho cronometrado.

Os intervalos ficaram próximos do ritmo do monitor. A GPU usada pelo Chromium e pelo Godot pode ser diferente, e o trecho cronometrado não mede o renderizador completo da campanha. A escolha do motor continua pendente de um Android físico.

A composição da vila é uma prova visual. O editor da campanha conserva suas regras atuais e a vila não toca em salvamentos da campanha, Supabase ou economia.
