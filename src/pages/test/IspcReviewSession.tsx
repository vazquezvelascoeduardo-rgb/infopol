import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { TestTopic } from '../../data/tests/types';
import { ispcReview } from '../../lib/ispcReview';
import { canonicalQuestionId, uniqueQuestions } from '../../lib/questionIdentity';
import TestSession from './TestSession';

export default function IspcReviewSession({ topic, owner }: { topic: TestTopic; owner: string }) {
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ ids: Set<string>; synced: boolean }>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setResult(undefined); setError(false);
    ispcReview(owner).load(topic.slug).then(value => { if (active) setResult(value); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [owner, topic.slug, reload]);
  const questions = uniqueQuestions(topic.questions).filter(q => result?.ids.has(canonicalQuestionId(q.id)));
  return <div>
    <Link className="ispc-button ispc-secondary" to={`/ispc?modul=${topic.slug.split('-')[1]}`}>Torna a les UF</Link>
    {error ? <div role="alert" className="ispc-card"><p>No hem pogut carregar les fallades.</p><button onClick={() => setReload(n => n + 1)}>Torna-ho a provar</button></div>
      : !result ? <p role="status">Carregant les fallades d’aquesta UF…</p>
      : <>
        {!result.synced && <p role="status">Mostrem les fallades desades en aquest dispositiu. La sincronització està pendent.</p>}
        {!questions.length ? <div className="ispc-card"><h1>Cap fallada pendent en aquesta UF</h1><p>Les preguntes que fallis a partir d’ara es desaran aquí. Quan les encertis, sortiran del repàs.</p><Link className="ispc-button ispc-primary" to={`/ispc/${topic.slug}`}>Fes un test</Link></div>
          : <TestSession key={reload} privateTopic={{ ...topic, title: 'Fallades · ' + topic.title, questions }} privateReview onReviewRestart={() => setReload(n => n + 1)} />}
      </>}
  </div>;
}
