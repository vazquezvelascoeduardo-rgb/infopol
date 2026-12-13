import { canonicalQuestionId } from './questionIdentity';

export type ReviewRow = { question_id: string; topic_slug: string; pending: boolean; answered_at: number };
type LocalRow = ReviewRow & { dirty?: boolean };
type ReviewMap = Record<string, LocalRow>;
export type ReviewStore = {
 owner: string;
 read: (key: string) => Promise<string | null>;
 write: (key: string, value: string) => Promise<void>;
 assertCurrent: () => void;
};
export type ReviewBackend = {
 save: (rows: ReviewRow[]) => Promise<void>;
 read: (slug: string) => Promise<ReviewRow[]>;
};
const queues = new Map<string, Promise<unknown>>();
function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
 const next = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(work);
 queues.set(key, next);
 void next.finally(() => { if (queues.get(key) === next) queues.delete(key); }).catch(() => {});
 return next;
}
export function createIspcReview(storage: ReviewStore, backend: ReviewBackend) {
 const key = (slug: string) => 'ip.ispc.review.v1.' + slug;
 const read = async (slug: string): Promise<ReviewMap> => {
  storage.assertCurrent();
  const raw = await storage.read(key(slug));
  const map: ReviewMap = raw ? JSON.parse(raw) : {};
  storage.assertCurrent();
  return map;
 };
 const write = async (slug: string, map: ReviewMap) => {
  storage.assertCurrent();
  await storage.write(key(slug), JSON.stringify(map));
 };
 const locked = <T,>(slug: string, work: () => Promise<T>) => serial(storage.owner + ':' + slug, work);
 return {
  // Es desa abans de tornar a la UI, encara que no hi hagi xarxa.
  record: (slug: string, answers: { id: string; correct: boolean }[]) => locked(slug, async () => {
   const map = await read(slug);
   for (const answer of answers) {
    const id = canonicalQuestionId(answer.id);
    map[id] = { question_id: id, topic_slug: slug, pending: !answer.correct,
      answered_at: Math.max(Date.now(), (map[id]?.answered_at ?? 0) + 1), dirty: true };
   }
   await write(slug, map);
  }),
  load: (slug: string) => locked(slug, async () => {
   let map = await read(slug);
   let synced = false;
   try {
    const dirty = Object.values(map).filter(r => r.dirty).map(({ dirty: _, ...row }) => row);
    storage.assertCurrent();
    if (dirty.length) await backend.save(dirty);
    storage.assertCurrent();
    const remote = await backend.read(slug);
    storage.assertCurrent();
    // L'RPC conserva la resposta més recent, també si arriba una cua offline antiga.
    map = Object.fromEntries(remote.map(r => [r.question_id, r]));
    await write(slug, map);
    synced = true;
   } catch (error) {
    storage.assertCurrent();
    if (!await storage.read(key(slug))) throw error;
   }
   return { ids: new Set(Object.values(map).filter(r => r.pending).map(r => canonicalQuestionId(r.question_id))), synced };
  }),
 };
}
