# Recuperar a candidata interna 01

A referência local congelada é `checkpoint/kw-playtest-interno-01`. O bundle Git na pasta da entrega permite recuperar essa referência com seu histórico em um checkout novo. O manifesto de entrega informa o commit e o SHA-256. Retenha uma cópia do bundle fora do checkout se for mover o projeto.

```powershell
git bundle list-heads caminho\kw-playtest-interno-01.bundle
git clone --branch checkpoint/kw-playtest-interno-01 caminho\kw-playtest-interno-01.bundle KingsWorld-playtest-01
Set-Location KingsWorld-playtest-01
git fsck --connectivity-only
npm ci
npx playwright install chromium
npx vite build --config native-app/vite.candidata-25d.config.mjs
npx vite preview --config native-app/vite.candidata-25d.config.mjs --host 127.0.0.1 --port 6206 --strictPort
```

Abra [a Coroa no localhost](http://127.0.0.1:6206/reinado.html). Em uma máquina que já use essa porta, use outro número e passe o mesmo endereço aos verificadores. O jogo armazena o reinado no navegador por origem. Mudar de porta ou de perfil do navegador abre um armazenamento separado.

Os arquivos `reports/kw-25d-consolidacao-final/primeira-obra.json` e `reinado-imperial.json` são salvamentos de teste. Para verificar a retomada Imperial em um perfil descartável, rode `node simulations/verificar-candidata-25d.mjs`. Esse roteiro também cria e reabre um reinado novo. Os saves pessoais ficam no navegador de origem e o roteiro não os modifica.

Para repetir o piloto com servidor simulado, gere os módulos locais com `node scripts/build-vale-pilot.mjs` e `node scripts/build-vale-cooperation.mjs`. Em seguida, execute `node simulations/test-vale-pilot.mjs` e `node simulations/test-vale-pilot-browser.mjs http://127.0.0.1:6206 reports/vale-playtest-01 --candidata`.

O checkpoint inclui fontes, arte, configurações versionáveis e documentação. Dependências são reconstruídas pelo lockfile. Tokens, configurações privadas, caches e empacotamentos móveis permanecem fora do arquivo. As evidências produzidas pelo fechamento ficam junto do bundle. O código e o histórico das versões anteriores continuam acessíveis.
