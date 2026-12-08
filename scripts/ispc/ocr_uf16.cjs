const fs = require('node:fs');
const path = require('node:path');
const {createWorker} = require('C:/Users/edugu/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/tesseract.js');
const base = 'C:/Users/edugu/Codex/Ampliacio_UF16';
(async () => {
  const worker = await createWorker('cat', 1, {cachePath:'C:/Users/edugu/Codex/InfoPol-Mossos/revisio'});
  for (const nom of fs.readdirSync(base).filter(n => /^pagina-\d+\.png$/.test(n)).sort()) {
    const desti = path.join(base, nom.replace('.png', '.txt'));
    if (fs.existsSync(desti)) continue;
    const {data} = await worker.recognize(path.join(base, nom));
    fs.writeFileSync(desti, data.text, 'utf8');
    console.log(nom, data.text.length);
  }
  await worker.terminate();
})();
