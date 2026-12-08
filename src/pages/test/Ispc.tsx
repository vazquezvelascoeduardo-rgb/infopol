import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import type { TestTopic, TestQuestion } from '../../data/tests/types';
import TestSession from './TestSession';
import { ISPC_MODULES } from '../../lib/ispcCatalog';
import Capcalera from '../../components/Capcalera';
import { I, V } from '../../lib/v3';
import IspcCatalogView from './IspcCatalogView';

type Recull = { questions: { font: number; num: number; pag: number | null; text: string; ops: [string, string][]; nota: string }[]; sources: { id: number; name: string }[]; annex: string };

type ResumTema = { number: number; title: string; sections: { title: string; paragraphs: string[] }[] };

function ResumHistoria({ temes }: { temes: ResumTema[] }) {
  if (!temes.length) return <p className="ispc-card ispc-card-meta">El resum del temari encara no està disponible.</p>;

  return <section className="ispc-study" aria-label="Temes d’Història">
    <p className="ispc-card-meta">Obre un tema per llegir-ne el resum.</p>
    {temes.map(tema => <details className="ispc-card ispc-details ispc-study-topic" key={tema.number}>
      <summary><span className="ispc-study-label">Tema {tema.number}</span> {tema.title}</summary>
      {tema.sections.map((apartat, index) => <section className="ispc-study-section" key={index}>
        <h2>{apartat.title}</h2>
        {apartat.paragraphs.map((text, i) => <p key={i}>{text}</p>)}
      </section>)}
    </details>)}
  </section>;
}

type Topic = { slug: string; title: string; module: string; question_count: number; source_count: number };
type Access = { user_id: string; email: string; active: boolean };

export default function Ispc() {
  const { user } = useAuth();
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const selectedModule = ISPC_MODULES.find(m => m.id === Number(params.get('modul')));
  const vista = params.get('vista');
  const showRecull = !!slug && vista === 'recull';
  const showResum = slug === 'ispc-1-6' && vista === 'resum';
  const [resum, setResum] = useState<ResumTema[]>([]);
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
  const identity = `${user?.id ?? ''}:${slug ?? ''}:${showResum ? 'resum' : showRecull ? 'recull' : 'test'}`;

  useEffect(() => {
    let active = true;
    setState('loading'); setTopic(undefined); setDocument(null); setResum([]); setQuery(''); setAdmin(false); setAccess([]);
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
        let temes: ResumTema[] = [];
        if (slug) {
          const meta = (catalog.data as Topic[]).find(t => t.slug === slug);
          if (meta) {
            if (showResum) {
              const result = await supabase.from('ispc_documents').select('temari_resum').eq('topic_slug', slug).maybeSingle();
              if (result.error) throw result.error;
              if (Array.isArray(result.data?.temari_resum)) temes = result.data.temari_resum as ResumTema[];
            } else if (showRecull) {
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
          setTopics(catalog.data); setTopic(selected); setDocument(recull); setResum(temes); setAdmin(!!role.data); setAccess(members);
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
  }, [user?.id, slug, reload, showRecull, showResum]);

  async function changeAccess(target: string, enabled: boolean) {
    if (!supabase || busy) return;
    setBusy(true); setMessage('');
    const { error } = await supabase.rpc('ispc_set_access', { target_email: target, enabled });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setEmail(''); setMessage(enabled ? 'Accés autoritzat.' : 'Accés desactivat.'); setReload(n => n + 1); }
  }

  if (state === 'ready' && loadedFor === identity && slug && topic?.questions.length) return <TestSession key={identity} privateTopic={topic} />;
  const filtered = (document?.questions ?? []).filter(q => `${q.text} ${q.ops.map(o => o[1]).join(' ')}`.toLocaleLowerCase('ca').includes(query.trim().toLocaleLowerCase('ca')));
  return <div className="v3-page v3-anim ispc-page">
    {(slug || selectedModule) && <Link to={slug ? `/ispc?modul=${slug.split('-')[1]}` : '/ispc'} className="ispc-back"><I n="arrow" size={15} />{slug ? 'Assignatures del mòdul' : 'Tots els mòduls'}</Link>}
    <Capcalera
      kicker={showRecull || showResum ? 'ISPC · Material d’estudi' : selectedModule ? 'ISPC · Assignatures' : 'FORMACIÓ BÀSICA'}
      titol={showResum ? 'Resum del temari' : showRecull ? 'Recull complet' : selectedModule ? `Mòdul ${selectedModule.id}` : 'ISPC'}
      lead={showRecull || showResum ? topics.find(t => t.slug === slug)?.title : selectedModule?.title ?? 'Tria el teu mòdul i continua preparant el curs de formació bàsica per a policies.'}
    />
    {(state === 'loading' || (state === 'ready' && loadedFor !== identity)) && <div className="ispc-card ispc-notice" role="status"><span className="ispc-icon"><I n="clock" color={V.terraInk} /></span><p>Carregant el teu espai ISPC…</p></div>}
    {state === 'denied' && <div className="ispc-card ispc-notice"><span className="ispc-icon"><I n="lock" color={V.terraInk} /></span><p>El teu compte no té autorització per accedir al material ISPC. Demana l’accés a l’administrador d’InfoPol.</p></div>}
    {state === 'error' && <div className="ispc-card" role="alert"><h2 className="ispc-card-title">No hem pogut carregar el contingut</h2><p className="ispc-card-meta" style={{ margin: '10px 0 18px' }}>Comprova la connexió i torna-ho a provar.</p><button className="ispc-button ispc-secondary" onClick={() => setReload(n => n + 1)}>Torna-ho a provar</button></div>}
    {state === 'ready' && loadedFor === identity && <>
      {showResum ? <ResumHistoria temes={resum} /> : showRecull ? document ? <>
        <p className="ispc-card-meta">Preguntes originals i annexos de l’assignatura. El material pendent de contrast es consulta sense puntuació.</p>
        <label className="ispc-search"><I n="search" size={19} color={V.muted} /><input className="ispc-input" aria-label="Cerca preguntes" placeholder="Cerca per paraula o concepte" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <p className="ispc-card-meta" aria-live="polite">{filtered.length} de {document.questions.length} preguntes</p>
        {filtered.length === 0 && <p className="ispc-card ispc-card-meta" style={{ marginTop: 16 }}>No hem trobat cap pregunta. Prova una altra paraula.</p>}
        {filtered.map((q, i) => <article key={`${q.font}-${q.num}-${i}`} className="ispc-card ispc-question">
          <p className="ispc-card-meta">{document.sources.find(s => s.id === q.font)?.name ?? 'Recull'} · núm. {q.num}{q.pag ? ` · pàg. ${q.pag}` : ''}</p>
          <h2 className="ispc-card-title">{q.text}</h2>
          {q.ops.map(([letter, text], j) => <p key={j} className="ispc-option"><span>{letter.toUpperCase()}</span><span>{text}</span></p>)}
          {q.nota && <p className="ispc-card-meta ispc-note">{q.nota}</p>}
        </article>)}
        <details className="ispc-card ispc-details"><summary>Annexos de preguntes i respostes</summary><p className="ispc-annex">{document.annex}</p></details>
      </> : <p className="ispc-card ispc-card-meta">Aquest tema encara no té recull disponible.</p> : slug ? <div className="ispc-card"><p className="ispc-card-meta">Aquest tema encara no té preguntes disponibles.</p><Link to="/ispc" className="ispc-button ispc-secondary" style={{ marginTop: 16 }}>Torna als mòduls</Link></div> : <>
        <IspcCatalogView topics={topics} moduleId={selectedModule?.id} onModule={id => setParams({ modul: String(id) })} />
        {admin && <details className="ispc-card ispc-details">
          <summary>Gestiona els accessos</summary>
          <p className="ispc-card-meta" style={{ marginTop: 12 }}>L’usuari ha de tenir un compte d’InfoPol amb el correu verificat.</p>
          <form onSubmit={e => { e.preventDefault(); void changeAccess(email, true); }} className="ispc-admin-form">
            <label>Correu electrònic<input className="ispc-input" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
            <button disabled={busy} className="ispc-button ispc-primary" type="submit">Autoritza</button>
          </form>
          <p role="status" className="ispc-card-meta">{message}</p>
          {access.map(a => <div key={a.user_id} className="ispc-member"><span>{a.email}<span className="ispc-card-meta"> · {a.active ? 'Actiu' : 'Desactivat'}</span></span>{a.user_id !== user?.id && <button disabled={busy} className="ispc-button ispc-secondary" onClick={() => void changeAccess(a.email, !a.active)}>{a.active ? 'Desactiva' : 'Autoritza'}</button>}</div>)}
        </details>}
      </>}
    </>}
  </div>;
}
