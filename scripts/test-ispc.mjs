import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

async function carrega(path) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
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
