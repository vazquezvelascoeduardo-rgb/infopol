import { Link } from 'react-router-dom';
import { I, Mono, V } from '../../lib/v3';
import { ISPC_MODULES, topicsForModule, type IspcTopic } from '../../lib/ispcCatalog';
import './ispc.css';

export default function IspcCatalogView({ topics, moduleId, onModule }: {
  topics: IspcTopic[];
  moduleId?: number;
  onModule: (id: number) => void;
}) {
  if (!moduleId) return <div className="ispc-grid">
    {ISPC_MODULES.map(m => {
      const subjects = topicsForModule(topics, m.id);
      return <button key={m.id} type="button" className="ispc-card ispc-module v3-sura" onClick={() => onModule(m.id)}>
        <span className="ispc-card-top"><span className="ispc-icon"><I n="layers" size={21} color={V.terraInk} /></span><I n="arrow" size={17} color={V.faint} /></span>
        <Mono size={10} color={V.terraInk} style={{ letterSpacing: 1.4 }}>MÒDUL {m.id}</Mono>
        <span className="ispc-card-title">{m.title}</span>
        <span className="ispc-card-meta">{subjects.length ? `${subjects.length} ${subjects.length === 1 ? 'assignatura' : 'assignatures'}` : 'Properament'}</span>
      </button>;
    })}
  </div>;
  const subjects = topicsForModule(topics, moduleId);
  if (!subjects.length) return <div className="ispc-card ispc-notice"><span className="ispc-icon"><I n="book" color={V.terraInk} /></span><div><h2 className="ispc-card-title">Preparem aquest mòdul</h2><p className="ispc-card-meta">Anirem afegint les assignatures i els seus tests.</p></div></div>;
  return <div className="ispc-grid">{subjects.map(t => <article key={t.slug} className="ispc-card ispc-subject">
    <span className="ispc-card-top"><span className="ispc-icon"><I n="book" size={21} color={V.terraInk} /></span><Mono size={10} color={V.muted}>UF {t.slug.split('-').slice(1).join('.')}</Mono></span>
    <h2 className="ispc-card-title">{t.title}</h2>
    <p className="ispc-card-meta">{t.question_count} preguntes amb correcció</p>
    <div className="ispc-actions">
      {t.question_count > 0 && <Link className="ispc-button ispc-secondary" to={`/ispc/${t.slug}?vista=fallades`}><I n="book" size={16} />Repassa les fallades<I n="arrow" size={16} /></Link>}
      {t.question_count > 0 ? <Link className="ispc-button ispc-primary" to={`/ispc/${t.slug}`}><I n="play" size={15} />Fes un test<I n="arrow" size={16} /></Link> : <span className="ispc-card-meta">Preguntes en preparació</span>}
      {t.slug === 'ispc-1-6' && <Link className="ispc-button ispc-secondary" to={`/ispc/${t.slug}?vista=resum`}><I n="book" size={16} />Resum del temari<I n="arrow" size={16} /></Link>}
      {/^ispc-1-[1-6]$/.test(t.slug) && <Link className="ispc-button ispc-secondary" to={`/ispc/${t.slug}?vista=recull`}><I n="layers" size={16} />Recull i annexos<I n="arrow" size={16} /></Link>}
    </div>
  </article>)}</div>;
}
