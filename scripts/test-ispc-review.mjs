import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

async function load(path) {
  const result = await build({ entryPoints: [path], bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022' });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
}
const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../', import.meta.url));
const { createIspcReview } = await load(resolve(root, 'src/lib/ispcReviewCore.ts'));
const { uniqueQuestions, canonicalQuestionId } = await load(resolve(root, 'src/lib/questionIdentity.ts'));
const q = (id, text) => ({ id, text });
assert.deepEqual(uniqueQuestions([q('a','Quin any?'), q('b',' QUIN ANY! '), q('a','Un altre text'), q('c','Quin rei?')]).map(q => q.id), ['a','c']);
assert.equal(uniqueQuestions([q('a','2+2'), q('b','2-2')]).length, 2);
assert.equal(uniqueQuestions([q('ispc-1-6-modul1-f114-q031','Variant A'), q('ispc-1-6-modul1-f118-q054','Variant B')]).length, 1);
assert.equal(canonicalQuestionId('ispc-1-6-modul1-f118-q054'), 'ispc-1-6-modul1-f114-q031');

const local = new Map(), remote = new Map();
let active = 'a', online = true, readFails = false;
function review(owner, device = 'web') {
  return createIspcReview({
    owner,
    assertCurrent() { if (owner !== active) throw new Error('Canvi de compte'); },
    read: async key => local.get(device + owner + key) ?? null,
    write: async (key, value) => { local.set(device + owner + key, value); },
  }, {
    async save(rows) {
      if (!online) throw new Error('Sense xarxa');
      for (const row of rows) {
        const key = owner + row.question_id;
        if (!remote.has(key) || remote.get(key).answered_at < row.answered_at) remote.set(key, row);
      }
    },
    async read(slug) {
      if (!online || readFails) throw new Error('Sense xarxa');
      return [...remote.entries()].filter(([key, row]) => key.startsWith(owner) && row.topic_slug === slug).map(([, row]) => row);
    },
  });
}
const uf = 'ispc-1-6', uf2 = 'ispc-2-1';
const web = review('a'), app = review('a', 'app');
await web.record(uf, [{ id: 'q1', correct: false }, { id: 'q2', correct: false }]);
await web.record(uf2, [{ id: 'q3', correct: false }]);
assert.deepEqual([...(await web.load(uf)).ids].sort(), ['q1','q2']);
assert.deepEqual([...(await app.load(uf)).ids].sort(), ['q1','q2'], 'Repàs entre dispositius');
await app.record(uf, [{ id: 'q1', correct: true }]);
await app.load(uf);
assert.deepEqual([...(await web.load(uf)).ids], ['q2'], 'Encert resolt; blanc no modificat');
assert.deepEqual([...(await web.load(uf2)).ids], ['q3'], 'Separació per UF');
online = false;
await app.record(uf, [{ id: 'q2', correct: true }, { id: 'q4', correct: false }]);
const offline = await app.load(uf);
assert.equal(offline.synced, false);
assert.deepEqual([...offline.ids], ['q4'], 'Repàs offline');
online = true;
await app.load(uf);
assert.deepEqual([...(await web.load(uf)).ids], ['q4'], 'Reconnexió');
await web.record(uf, [{ id: 'q5', correct: false }]);
readFails = true;
assert.equal((await web.load(uf)).synced, false, 'Conserva la cua si falla la lectura després de desar');
readFails = false;
assert.ok((await web.load(uf)).ids.has('q5'));
await Promise.all([web.record(uf,[{id:'q6',correct:false}]), web.record(uf,[{id:'q7',correct:false}])]);
assert.ok((await web.load(uf)).ids.has('q6'));
assert.ok((await web.load(uf)).ids.has('q7'), 'Cap resposta perduda per concurrència');
active = 'b';
await assert.rejects(() => web.record(uf, [{ id: 'q8', correct: false }]));
assert.equal((await review('b').load(uf)).ids.size, 0, 'Un altre compte no hereta fallades');
online = false;
await assert.rejects(() => review('b','nou').load(uf), /Sense xarxa/, 'Sense còpia ni xarxa no simula un repàs buit');
assert.ok(![...local.values()].some(value => value.includes('options') || value.includes('text')), 'No desa contingut privat');
console.log('OK: duplicats, equivalències, repàs per UF, web/app, offline, concurrència i comptes.');
