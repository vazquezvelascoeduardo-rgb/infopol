import { supabase } from './supabase';
import { createIspcReview, type ReviewRow } from './ispcReviewCore';
async function request<T>(operation: (signal: AbortSignal) => PromiseLike<T>): Promise<T> {
 const controller = new AbortController();
 const timer = setTimeout(() => controller.abort(), 6000);
 try { return await operation(controller.signal); }
 finally { clearTimeout(timer); }
}

export function ispcReview(owner: string) {
 if (!owner) throw new Error('Inicia la sessió per repassar.');
 const storage = {
  owner,
  assertCurrent: () => {},
  read: async (key: string) => localStorage.getItem(key + ':compte:' + owner),
  write: async (key: string, value: string) => { localStorage.setItem(key + ':compte:' + owner, value); },
 };

 const backend = {
  async save(rows: ReviewRow[]) {
   if (!supabase) throw new Error('No hi ha connexió amb el servidor.');
   const client = supabase;
   const { error } = await request(signal => client.rpc('ispc_save_review', { entries: rows.map(r => ({ ...r, user_id: owner })) }).abortSignal(signal));
   if (error) throw error;
  },
  async read(slug: string): Promise<ReviewRow[]> {
   if (!supabase) throw new Error('No hi ha connexió amb el servidor.');
   const rows: ReviewRow[] = [];
   for (let offset = 0; ; offset += 500) {
    const client = supabase;
    const { data, error } = await request(signal => client.from('ispc_review').select('question_id,topic_slug,pending,answered_at')
     .eq('user_id', owner).eq('topic_slug', slug).order('question_id').range(offset, offset + 499).abortSignal(signal));
    if (error) throw error;
    rows.push(...(data as ReviewRow[]));
    if (data.length < 500) return rows;
   }
  },
 };
 return createIspcReview(storage, backend);
}
