import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { build } from 'esbuild';

async function carrega(path) {
  const { fileURLToPath } = await import('node:url');
  const result = await build({ entryPoints: [fileURLToPath(new URL(path, import.meta.url))], bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022' });
  const outputText = result.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}

const { shuffleQuestion, computeScore } = await carrega('../src/lib/testRunner.ts');
const { ISPC_MODULES, topicsForModule } = await carrega('../src/lib/ispcCatalog.ts');
assert.equal(ISPC_MODULES.length, 7);
assert.deepEqual(topicsForModule([{ slug: 'ispc-2-10' }, { slug: 'ispc-1-2' }, { slug: 'ispc-2-1' }], 2).map(t => t.slug), ['ispc-2-1', 'ispc-2-10']);
for (const options of [['Sí', 'No'], ['Primera', 'Segona', 'Tercera'], ['Primera', 'Segona', 'Tercera', 'Les respostes a i b']]) {
  const q = { id: 'ispc-prova', text: 'Pregunta', options, correct: options.length - 1 };
  const preparada = shuffleQuestion(q);
  assert.deepEqual(preparada.options, options);
  assert.equal(preparada.correctIndex, q.correct);
  assert.equal(computeScore([preparada], [q.correct]).correct, 1);
}
const publica = { id: 'publica', text: 'Pregunta', options: ['A', 'B', 'C', 'D'], correct: 2 };
for (let i = 0; i < 20; i++) {
  const preparada = shuffleQuestion(publica);
  assert.equal(preparada.options[preparada.correctIndex], 'C');
}
console.log('ISPC: mòduls, opcions originals i correcció verificats.');

// Executa les funcions reals de navegació sense muntar tot el marc de l’aplicació.
async function fragments(path, names) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  return tree.statements.filter(node =>
    (ts.isFunctionDeclaration(node) && names.includes(node.name?.text)) ||
    (ts.isVariableStatement(node) && node.declarationList.declarations.some(d => names.includes(d.name.getText(tree))))
  ).map(node => node.getText(tree)).join('\n');
}
const navigationSource = [
  'const TEMES_PL = 1; const ESCENARIS_PENAL = 1;',
  await fragments('../src/lib/mode.ts', ['mostra']),
  await fragments('../src/components/AppShell.tsx', ['SEC_INICI', 'NAV', 'navPer', 'seccioActiva']),
  'export { navPer };',
].join('\n');
const navigationJs = ts.transpileModule(navigationSource, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { navPer, seccioActiva } = await import(`data:text/javascript;base64,${Buffer.from(navigationJs).toString('base64')}`);
for (const mode of ['opositor', 'actiu']) {
  assert.equal(navPer(mode, true).filter(s => s.to === '/ispc').length, 1, `Accés autoritzat en mode ${mode}`);
  assert.equal(navPer(mode, false).filter(s => s.to === '/ispc').length, 0, `Sense accés en mode ${mode}`);
}
assert.equal(seccioActiva('/ispc'), 'ispc');
assert.equal(seccioActiva('/ispc/ispc-2-1'), 'ispc');
assert.equal(seccioActiva('/mossos'), 'academia');
console.log('ISPC: menú autoritzat verificat als modes Campus i Operativa.');
