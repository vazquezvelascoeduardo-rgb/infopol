import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { amunt } from '../../lib/amunt';
import { I } from '../../lib/v3';

type Visual = {
  lead?: string[];
  cards?: { tag?: string; title: string; body: string }[];
  callouts?: { kind: 'exam' | 'warning'; title: string; body: string }[];
};

export type ResumTema = {
  number: number;
  title: string;
  sections: { title: string; paragraphs: string[]; visual?: Visual }[];
};

/** Format the bank's two inline conventions without interpreting its text as HTML. */
function inline(text: string, depth = 0): ReactNode {
  if (depth > 4) return text;
  const nodes: ReactNode[] = [];
  const opening = /==|\*\*/g;
  let start = 0;
  let match: RegExpExecArray | null;
  while ((match = opening.exec(text))) {
    const delimiter = match[0];
    const end = text.indexOf(delimiter, opening.lastIndex);
    if (end < 0 || end === opening.lastIndex) continue;
    nodes.push(text.slice(start, match.index));
    const content = inline(text.slice(opening.lastIndex, end), depth + 1);
    nodes.push(delimiter === '==' ? <mark key={match.index} className="tm">{content}</mark> : <strong key={match.index}>{content}</strong>);
    start = end + delimiter.length;
    opening.lastIndex = start;
  }
  return nodes.length ? [...nodes, text.slice(start)] : text;
}

function calloutSubtitle(title: string): string {
  return title.trim().replace(/^(?:compte|clau d['’]examen)\s*(?:[:.\-–—]\s*|$)/i, '');
}

const BACK = '/ispc?modul=1';
const TEST = '/ispc/ispc-1-6';

export default function ResumHistoria({ temes }: { temes: ResumTema[] }) {
  const [temaIndex, setTemaIndex] = useState(0);
  const [apartatIndex, setApartatIndex] = useState(0);
  const tema = temes[temaIndex];
  const apartat = tema?.sections[apartatIndex];
  const total = tema?.sections.length ?? 0;
  useEffect(() => { amunt(); }, [temaIndex, apartatIndex]);

  if (!tema || !apartat) return <div className="v3-page ispc-page">
    <Link to={BACK} className="ispc-back"><I n="arrow" size={15} />Assignatures del mòdul</Link>
    <p className="ispc-card ispc-card-meta">El resum del temari encara no està disponible.</p>
  </div>;

  const canPrevious = apartatIndex > 0 || temaIndex > 0;
  const canNext = apartatIndex + 1 < total || temaIndex + 1 < temes.length;
  const visual = apartat.visual;
  const lead = visual ? visual.lead ?? [] : apartat.paragraphs;

  function moveTopic(index: number, last = false) {
    setTemaIndex(index);
    setApartatIndex(last ? Math.max(0, temes[index].sections.length - 1) : 0);
  }

  return <div className="ispc-page ispc-reading v3-anim">
    <aside className="ispc-reading-index">
      <Link to={BACK} className="ispc-back"><I n="arrow" size={15} />Assignatures del mòdul</Link>
      <p className="ispc-reading-kicker">ISPC · UF 1.6 HISTÒRIA</p>
      <p className="ispc-reading-index-title">Resum del temari</p>
      <nav className="ispc-reading-topics" aria-label="Temes d’Història">
        {temes.map((item, index) => <button key={item.number} type="button" aria-current={index === temaIndex}
          title={item.title} onClick={() => moveTopic(index)}>Tema {item.number}</button>)}
      </nav>
      <h2 className="ispc-reading-index-topic">{tema.title}</h2>
      <nav className="ispc-reading-sections" aria-label="Apartats del tema">
        {tema.sections.map((item, index) => <button type="button" key={index} aria-current={index === apartatIndex}
          onClick={() => setApartatIndex(index)}>
          <span className="ispc-reading-number" aria-hidden="true">{index + 1}</span><span>{item.title}</span>
        </button>)}
      </nav>
      <label className="ispc-reading-mobile-index">
        <span>Apartats del tema {tema.number}</span>
        <select value={apartatIndex} onChange={event => setApartatIndex(Number(event.target.value))}>
          {tema.sections.map((item, index) => <option key={index} value={index}>{index + 1}. {item.title}</option>)}
        </select>
      </label>
    </aside>

    <article className="ispc-reading-content" aria-labelledby="ispc-resum-titol">
      <div className="ispc-reading-meta">
        <span className="ispc-reading-chip">Tema {tema.number}</span>
        <span className="ispc-reading-chip ispc-reading-chip-neutral">Apartat {apartatIndex + 1} de {total}</span>
      </div>
      <h1 id="ispc-resum-titol">{apartat.title}</h1>
      <p className="ispc-reading-subtitle">{tema.title}</p>
      {!!lead.length && <div className="ispc-reading-lead ispc-card temari-text">
        {lead.map((text, index) => <p key={index}>{inline(text)}</p>)}
      </div>}
      {!!visual?.cards?.length && <div className="ispc-reading-cards">
        {visual.cards.map((card, index) => <div className="ispc-card temari-text" key={index}>
          {card.tag && <span className="ispc-reading-chip ispc-reading-card-tag">{inline(card.tag)}</span>}
          <h2>{inline(card.title)}</h2>
          <p>{inline(card.body)}</p>
        </div>)}
      </div>}
      {visual?.callouts?.map((callout, index) => <section key={index}
        className={`ispc-reading-callout ispc-reading-callout-${callout.kind} temari-text`}>
        <h2><span className="ispc-reading-callout-icon"><I n={callout.kind === 'warning' ? 'bell' : 'check'} size={15} sw={2.2} color="#fff" /></span>
          <span><span className="ispc-reading-callout-label">{callout.kind === 'warning' ? 'Compte' : 'Clau d’examen'}</span>
            {calloutSubtitle(callout.title) && <span className="ispc-reading-callout-title">{inline(calloutSubtitle(callout.title))}</span>}
          </span>
        </h2>
        <p>{inline(callout.body)}</p>
      </section>)}
      <nav className="ispc-reading-footer" aria-label="Navegació del resum">
        <button type="button" className="ispc-button ispc-secondary" disabled={!canPrevious}
          onClick={() => apartatIndex > 0 ? setApartatIndex(apartatIndex - 1) : moveTopic(temaIndex - 1, true)}>
          <I n="back" size={16} />{apartatIndex > 0 ? 'Apartat anterior' : 'Tema anterior'}
        </button>
        <Link className="ispc-button ispc-secondary" to={TEST}><I n="play" size={15} />Fes un test</Link>
        <button type="button" className="ispc-button ispc-primary" disabled={!canNext}
          onClick={() => apartatIndex + 1 < total ? setApartatIndex(apartatIndex + 1) : moveTopic(temaIndex + 1)}>
          {apartatIndex + 1 < total ? 'Apartat següent' : 'Tema següent'}<I n="arrow" size={16} />
        </button>
      </nav>
    </article>
  </div>;
}
