import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import type { TestTopic, TestQuestion } from '../../data/tests/types';
import TestSession from './TestSession';
import { ISPC_MODULES, topicsForModule } from '../../lib/ispcCatalog';

type Recull = { questions: { font: number; num: number; pag: number | null; text: string; ops: [string, string][]; nota: string }[]; sources: { id: number; name: string }[]; annex: string };

type Topic = { slug: string; title: string; module: string; question_count: number; source_count: number };
type Access = { user_id: string; email: string; active: boolean };

export default function Ispc() {
  const { user } = useAuth();
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const selectedModule = ISPC_MODULES.find(m => m.id === Number(params.get('modul')));
  const showRecull = !!slug && params.get('vista') === 'recull';
  const [document, setDocument] = useState<Recull | null>(null);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topic, setTopic] = useState<TestTopic>();
  const [admin, setAdmin] = useState(false);
  const [access, setAccess] = useState<Access[]>([]);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [loadedFor, setLoadedFor] = useState('');
  const identity = `${user?.id ?? ''}:${slug ?? ''}:${showRecull}`;

  useEffect(() => {
    let active = true;
    setState('loading'); setTopic(undefined); setDocument(null); setQuery(''); setAdmin(false); setAccess([]);
    async function load() {
      if (!user || !supabase) { if (active) setState('denied'); return; }
      try {
        const permission = await supabase.from('ispc_access').select('active').eq('user_id', user.id).maybeSingle();
        if (permission.error) throw permission.error;
        if (!permission.data?.active) {
          if (active) { setTopic(undefined); setTopics([]); setState('denied'); }
          return;
        }
        const [catalog, role] = await Promise.all([
          supabase.from('ispc_topics').select('*').order('slug'),
          supabase.from('ispc_admins').select('user_id').eq('user_id', user.id).maybeSingle(),
        ]);
        if (catalog.error) throw catalog.error;
        let selected: TestTopic | undefined;
        let recull: Recull | null = null;
        if (slug) {
          const meta = (catalog.data as Topic[]).find(t => t.slug === slug);
          if (meta) {
            if (showRecull) {
              const result = await supabase.from('ispc_documents').select('questions,sources,annex').eq('topic_slug', slug).maybeSingle();
              if (result.error) throw result.error;
              recull = result.data as Recull | null;
            } else {
              const result = await supabase.from('ispc_questions').select('id,text,options,correct,explanation').eq('topic_slug', slug).order('id').limit(1000);
              if (result.error) throw result.error;
              selected = { slug, title: meta.title, description: 'Material de preparació ISPC · Accés privat', icon: '🔒', accent: '', questions: result.data as TestQuestion[] };
            }
          }
        }
        let members: Access[] = [];
        if (role.data && !slug) {
          const result = await supabase.from('ispc_access').select('user_id,email,active').order('email');
          if (!result.error) members = result.data;
        }
        if (active) {
          setTopics(catalog.data); setTopic(selected); setDocument(recull); setAdmin(!!role.data); setAccess(members);
          setLoadedFor(identity); setState('ready');
        }
      } catch { if (active) { setTopic(undefined); setState('error'); } }
    }
    void load();
    // Revalida el permís sense persistir les preguntes al dispositiu.
    const check = async () => {
      if (!supabase || !user) return;
      const result = await supabase.from('ispc_access').select('active').eq('user_id', user.id).maybeSingle();
      if (active && (result.error || !result.data?.active)) { setTopic(undefined); setTopics([]); setState(result.error ? 'error' : 'denied'); }
    };
    const timer = window.setInterval(() => { void check(); }, 30000);
    const focus = () => { void check(); };
    window.addEventListener('focus', focus);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', focus); };
  }, [user?.id, slug, reload, showRecull]);

  async function changeAccess(target: string, enabled: boolean) {
    if (!supabase || busy) return;
    setBusy(true); setMessage('');
    const { error } = await supabase.rpc('ispc_set_access', { target_email: target, enabled });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setEmail(''); setMessage(enabled ? 'Accés autoritzat.' : 'Accés desactivat.'); setReload(n => n + 1); }
  }

  if (state === 'ready' && loadedFor === identity && slug && topic?.questions.length) return <TestSession key={identity} privateTopic={topic} />;
  return <div className="mx-auto max-w-5xl px-4 py-6" style={{ color: 'var(--v-ink)' }}>
    <Link to={slug ? `/ispc?modul=${slug.split('-')[1]}` : selectedModule ? '/ispc' : '/policia-local'} className="underline">← {slug ? 'Assignatures del mòdul' : selectedModule ? 'Tots els mòduls' : 'Tests'}</Link>
    <h1 className="text-3xl font-bold mt-5">{showRecull ? 'Recull complet' : selectedModule ? `Mòdul ${selectedModule.id}` : 'ISPC'}</h1>
    <p className="mt-2 mb-6" style={{ color: 'var(--v-muted)' }}>{selectedModule?.title ?? 'Curs de formació bàsica per a policies · Mòduls 1–7'}</p>
    {(state === 'loading' || (state === 'ready' && loadedFor !== identity)) && <p role="status">Comprovant l'accés…</p>}
    {state === 'denied' && <p>El teu compte no té autorització per accedir al material ISPC. Demana l'accés a l'administrador d'InfoPol.</p>}
    {state === 'error' && <div role="alert"><p>No s'ha pogut comprovar l'accés. Cal connexió per consultar aquest material.</p><button className="underline mt-3" onClick={() => setReload(n => n + 1)}>Torna-ho a provar</button></div>}
    {state === 'ready' && loadedFor === identity && <>
      {showRecull ? document ? <>
        <h2 className="text-xl font-bold mb-3">{topics.find(t => t.slug === slug)?.title}</h2>
        <p className="mb-4">Totes les preguntes originals de l’assignatura. Els enunciats pendents de contrast i els annexos es poden consultar sense puntuació.</p>
        <input aria-label="Cerca preguntes" placeholder="Cerca per paraula o concepte" value={query} onChange={e => setQuery(e.target.value)} className="w-full rounded-xl border p-3 mb-4" style={{ background: 'var(--v-surface)' }} />
        <p className="mb-4">{document.questions.length} preguntes originals</p>
        {document.questions.filter(q => `${q.text} ${q.ops.map(o => o[1]).join(' ')}`.toLocaleLowerCase('ca').includes(query.trim().toLocaleLowerCase('ca'))).map((q, i) => <article key={`${q.font}-${q.num}-${i}`} className="rounded-2xl p-5 mb-3" style={{ background: 'var(--v-surface)' }}>
          <p className="text-sm mb-2">{document.sources.find(s => s.id === q.font)?.name ?? 'Recull'} · núm. {q.num}{q.pag ? ` · pàg. ${q.pag}` : ''}</p>
          <h3 className="font-bold mb-3">{q.text}</h3>
          {q.ops.map(([letter, text], j) => <p key={j} className="my-2">{letter}) {text}</p>)}
          {q.nota && <p className="text-sm mt-3">{q.nota}</p>}
        </article>)}
        <details className="rounded-2xl p-5 mt-5" style={{ background: 'var(--v-surface)' }}><summary className="cursor-pointer font-bold">Annexos de preguntes i respostes</summary><p className="whitespace-pre-wrap mt-4">{document.annex}</p></details>
      </> : <p>Aquest tema encara no té recull disponible.</p> : slug ? <p>Aquest tema encara no té preguntes disponibles. <Link to="/ispc" className="underline">Torna als temes</Link></p> : <>
        {!selectedModule ? <div className="grid gap-3 sm:grid-cols-2">{ISPC_MODULES.map(m => <button key={m.id} onClick={() => setParams({ modul: String(m.id) })} className="rounded-2xl p-5 text-left" style={{ background: 'var(--v-surface)' }}><strong>Mòdul {m.id}</strong><p>{m.title}</p><p className="text-sm mt-2">{topicsForModule(topics, m.id).length || 'Properament'} {topicsForModule(topics, m.id).length ? 'assignatures →' : ''}</p></button>)}</div> : <section className="mb-7">
          {topicsForModule(topics, selectedModule.id).length === 0 && <p>Anirem afegint les assignatures d’aquest mòdul.</p>}
          <div className="grid gap-3 sm:grid-cols-2">{topicsForModule(topics, selectedModule.id).map(t => <div key={t.slug} className="rounded-2xl p-5" style={{ background: 'var(--v-surface)' }}>
            <h3 className="font-bold">{t.title}</h3>
            <p className="text-sm my-2">{t.question_count} preguntes amb correcció</p>
            {t.question_count > 0 && <Link className="underline font-semibold" style={{ color: 'var(--v-terra-ink)' }} to={`/ispc/${t.slug}`}>Fes un test →</Link>}
            {/^ispc-1-[1-6]$/.test(t.slug) && <Link className="block underline mt-3" to={`/ispc/${t.slug}?vista=recull`}>Recull complet · Preguntes i annexos →</Link>}
          </div>)}</div>
        </section>}
        {admin && <section className="rounded-2xl p-5 mt-8" style={{ background: 'var(--v-surface)' }}>
          <h2 className="text-xl font-bold">Gestiona els accessos</h2>
          <p className="text-sm my-2">L'usuari ha de tenir un compte d'InfoPol amb el correu verificat.</p>
          <form onSubmit={e => { e.preventDefault(); void changeAccess(email, true); }} className="flex flex-wrap gap-3 my-4">
            <label className="flex-1">Correu electrònic<input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="block border rounded-lg p-3 w-full" style={{ background: 'var(--v-paper)' }} /></label>
            <button disabled={busy} className="underline font-bold" type="submit">Autoritza</button>
          </form>
          <p role="status">{message}</p>
          {access.map(a => <div key={a.user_id} className="flex flex-wrap gap-3 justify-between py-3 border-b"><span>{a.email} · {a.active ? 'Actiu' : 'Desactivat'}</span>{a.user_id !== user?.id && <button disabled={busy} className="underline" onClick={() => void changeAccess(a.email, !a.active)}>{a.active ? 'Desactiva' : 'Autoritza'}</button>}</div>)}
        </section>}
      </>}
    </>}
  </div>;
}
