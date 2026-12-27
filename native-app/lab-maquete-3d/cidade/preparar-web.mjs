import { readFile, writeFile, copyFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ownDirectory = dirname(fileURLToPath(import.meta.url));
const output = process.argv[2];
if (!output) throw new Error('Informe a pasta do export Web Cidade Web.');

const original = await readFile(join(output, 'index.html'), 'utf8');
const templatePattern = /const GODOT_CONFIG = (\{[^\n]+\});/;
if (!templatePattern.test(original)) throw new Error('O HTML exportado não contém a configuração esperada.');
const custom = process.argv.slice(3);
const architecture = custom.includes('--luxo') ? 'luxo' : 'cidade';
const cityArguments = ['res://cidade/' + architecture + '.tscn', '--', '--cidade', ...custom];
const style = `
<style>
#status {
  visibility: visible;
  background: #273c36;
  color: #ffeed5;
}
.remanso-preludio {
  inset: 0;
  position: absolute;
  overflow: hidden;
  display: flex;
  align-items: flex-end;
  padding: clamp(22px, 5vw, 64px);
  box-sizing: border-box;
  pointer-events: none;
}
.remanso-preludio img {
  position: absolute;
  inset: 0;
  height: 100%;
  width: 100%;
  object-fit: cover;
}
.remanso-preludio::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(0deg, rgba(19,37,32,.92), rgba(19,37,32,.18) 58%);
}
.remanso-preludio div {
  z-index: 1;
  display: grid;
  gap: 5px;
  margin-bottom: 36px;
  text-shadow: 0 2px 12px #152b24;
  font: 16px system-ui, sans-serif;
}
.remanso-preludio strong {
  font: 600 clamp(30px, 5vw, 66px) Georgia, serif;
}
#status-progress { z-index: 2; width: min(380px, 72vw); }
#status-notice { z-index: 3; }
</style>`;
const intro = `<div class="remanso-preludio">
  <img src="preludio.webp" alt="" fetchpriority="high">
  <div role="status"><strong>Cidade do Remanso</strong><span>Carregando a Ponte Velha…</span></div>
</div>
<script>
  document.querySelector('.remanso-preludio img').decode().then(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => performance.mark("remanso_previa")));
  }).catch(() => {});
</script>`;

function makePage(extraArgs) {
  return original.replace(templatePattern, (_, raw) => {
    const config = JSON.parse(raw);
    config.args = [...cityArguments, ...extraArgs];
    return 'const GODOT_CONFIG = ' + JSON.stringify(config) + ';';
  }).replace('</head>', style + '</head>')
    .replace('<div id="status">', '<div id="status">' + intro)
    .replace('const engine = new Engine(GODOT_CONFIG);', 'const engine = new Engine(GODOT_CONFIG); performance.mark("remanso_engine_request");')
    .replace("setStatusMode('hidden');\n\t\t}, displayFailureNotice);", `
      performance.mark("remanso_engine_started");
      function showCity() {
        if (window.remansoScenePlayable) {
          requestAnimationFrame(() => { setStatusMode('hidden'); performance.mark("remanso_visible"); });
        } else {
          requestAnimationFrame(showCity);
        }
      }
      showCity();
    }, displayFailureNotice);`);
}

await copyFile(join(ownDirectory, 'preludio.webp'), join(output, 'preludio.webp'));
const pages = [
  writeFile(join(output, 'index.html'), makePage([])),
  writeFile(join(output, 'medir.html'), makePage(['--cidade-medir'])),
];
if (architecture === 'luxo') {
  // The game shell owns its loading screen and treats the renderer as an embedded canvas.
  const embedded = original.replace(templatePattern, (_, raw) => {
    const config = JSON.parse(raw);
    config.args = ['res://cidade/campanha_3d.tscn'];
    return 'const GODOT_CONFIG = ' + JSON.stringify(config) + ';';
  });
  pages.push(writeFile(join(output,'campanha-render.html'),embedded));

  pages.push(
    writeFile(join(output, 'bairro-imperial.html'), makePage(['--bairro-imperial', '--cidade-medir'])),
    writeFile(join(output, 'cais-integrado.html'), makePage(['--cais-integrado', '--cidade-medir'])),
    writeFile(join(output, 'cais-integrado-natureza.html'), makePage(['--cais-integrado-natureza', '--cidade-medir'])),
    writeFile(join(output, 'cais-natureza.html'), makePage(['--ambiente-cais-natureza', '--cidade-medir'])),
    writeFile(join(output, 'ambiente-cais.html'), makePage(['--ambiente-cais', '--cidade-medir'])),
    writeFile(join(output, 'bairro-imperial-antes.html'), makePage(['--bairro-imperial-antes', '--cidade-medir'])),
  );
}
if (architecture === 'cidade' && cityArguments.includes('--familias-autorais')) {
  pages.push(
    writeFile(join(output, 'bairro.html'), makePage(['--bairro-denso'])),
    writeFile(join(output, 'bairro-medir.html'), makePage(['--bairro-denso', '--cidade-medir'])),
    writeFile(join(output, 'bairro-otimizado.html'), makePage(['--bairro-denso', '--cidade-otimizada'])),
    writeFile(join(output, 'bairro-otimizado-medir.html'), makePage(['--bairro-denso', '--cidade-otimizada', '--cidade-medir'])),
  );
}
if (architecture === 'cidade' && cityArguments.includes('--cidade-otimizada')) {
  for (const count of [100, 300, 500]) {
    const args = ['--reino=' + count];
    pages.push(
      writeFile(join(output, 'reino-' + count + '.html'), makePage(args)),
      writeFile(join(output, 'reino-' + count + '-medir.html'), makePage([...args, '--cidade-medir'])),
    );
  }
}
await Promise.all(pages);
