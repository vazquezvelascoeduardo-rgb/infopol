import {useCarpetes} from '../lib/carpetes';
import { usePassos } from '../lib/usePassos';
import { useAuth } from '../lib/auth';
import { useGuia } from '../lib/useGuia';
import { clauFet } from '../lib/situacions';
// SuperBuscador d'infraccions de Trànsit (rediseny Claude Design 2026).
// Cerca transversal a TOT el catàleg SCT 2026 (LSV, RGC, RGCond, RGV,
// Assegurança i Codi Penal) sense canviar de pestanya.
//
// La lògica de cerca viu a lib/cataleg-parser (parseig de l'HTML del
// catàleg amb DOMParser, cache en memòria + sinònims). Aquí només hi ha
// la presentació amb la paleta compartida (lib/design).
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  searchCataleg,
  getCatalegRows,
  getLawColor,
  getCatalegLaws,
  type CatalegRow,
  type Severity,
} from '../lib/cataleg-parser';

import { avisVigencia, permetButlleta } from '../lib/sct-vigencia';
import Capcalera from '../components/Capcalera';
import { A, Ic, Mono, Card } from '../lib/design';

export default function Superbuscador() {
  // La cerca pot arribar pre-omplida des d'altres pàgines (Operativa,
  // topbar global) via ?q=… — la llegim un cop per inicialitzar el camp.
  const [params] = useSearchParams();
  const [q, setQ] = useState(() => params.get('q') ?? '');
  const dq = useDeferredValue(q);
  const [selected, setSelected] = useState<CatalegRow | null>(null);

  // Les consultes escrites es mantenen al dispositiu.
  const allRows = useMemo(() => getCatalegRows(), []);
  const {user}=useAuth();
  const clau='infopol.sct.'+(user?.id??'local');
  const [preferides,desa]=useState<string[]>([]);
  const [recents,historial]=useState<string[]>([]);
  const [errorDesat,error]=useState(false);
  useEffect(()=>{
    function llegeix(k:string):string[]{
      try{const dades=JSON.parse(localStorage.getItem(clau+k)??'[]');return Array.isArray(dades)?dades.filter(x=>typeof x==='string'):[]}
      catch{return []}
    }
    desa(llegeix('.preferides'));historial(llegeix('.recents'));
  },[clau]);
  function guarda(k:string,dades:string[]){
    try{localStorage.setItem(clau+k,JSON.stringify(dades))}catch{error(true)}
  }
  const menu=useCarpetes(allRows);
  const preferits=dq==='★ Preferides';
  const base=useMemo(()=>preferits?allRows.filter(r=>preferides.includes(clauFet(r))):dq.length>=2?searchCataleg(dq):[],[dq,allRows,preferides,preferits]);
  const guia=useGuia(dq||menu.part,allRows,dq?base:menu.files??[]);
  const results=guia.files;
  useEffect(()=>{
    const terme=dq.trim();
    if(preferits||terme.length<3||!base.length||terme.length>70||recents[0]===terme)return;
    const t=setTimeout(()=>{
      const nou=[terme,...recents.filter(x=>!x.startsWith(terme)&&!terme.startsWith(x))].slice(0,8);
      historial(nou);guarda('.recents',nou);
    },900);
    return ()=>clearTimeout(t);
  },[dq,recents,preferits,base,clau]);
  const boto=(nom:string,fes:()=>void,actiu=false)=><button type="button" key={nom} aria-pressed={actiu} onClick={fes}
    style={{border:'1px solid '+(actiu?A.purple:A.line),background:actiu?A.purple:A.card,color:actiu?'white':A.purpleInk,borderRadius:18,padding:'8px 13px',fontFamily:A.sans,fontSize:13,fontWeight:700,cursor:'pointer'}}>{nom}</button>;
  const fila={display:'flex',gap:7,flexWrap:'wrap' as const,alignItems:'center'};
  const eines=(r:CatalegRow)=>{
    const id=clauFet(r),preferida=preferides.includes(id),triat=guia.comparats.includes(r);
    return <div style={{...fila,justifyContent:'flex-end',margin:'5px 0 8px'}}>
      {boto(preferida?'★ Desada':'☆ Desa',()=>{
        const noves=preferida?preferides.filter(x=>x!==id):[id,...preferides];
        desa(noves);guarda('.preferides',noves);
      },preferida)}
      {(triat||guia.comparats.length<3)&&boto(triat?'✓ Seleccionada':'+ Compara',()=>{guia.compara(r);document.getElementById('eines-sct')?.scrollIntoView({block:'start'})},triat)}
    </div>;
  };

  const grouped = useMemo(() => {
    const m = new Map<string, CatalegRow[]>();
    for (const r of results) {
      if (!m.has(r.lawId)) m.set(r.lawId, []);
      m.get(r.lawId)!.push(r);
    }
    return [...m.entries()];
  }, [results]);

  const laws = getCatalegLaws();

  return (
    <div className="v3-page v3-anim" style={{ maxWidth: 1000, width: '100%' }}>
      <Capcalera
        kicker="Catàleg SCT 2026"
        titol="Superbuscador d'infraccions"
        lead="Font: Generalitat de Catalunya · Servei Català de Trànsit, 01/10/2026. Resums propis d’InfoPol sense caràcter oficial. Contrasteu la normativa vigent."
        xifres={[{ valor: allRows.length.toLocaleString('ca-ES'), label: 'fitxes' }, { valor: String(laws.length), label: 'normes' }]}
      />

      {/* Input gran */}
      <div style={{ position: 'relative', marginBottom: 18 }}>
        <span style={{ position: 'absolute', left: 18, top: '50%', transform: 'translateY(-50%)' }}><Ic name="search" size={20} color={A.purple} /></span>
        <input
          type="search"

          value={q}
          onChange={(e) => {menu.inici();setQ(e.target.value)}}
          placeholder="Ex.: rodes llises, mòbil a la mà, art. 76.G…"
          style={{ width: '100%', border: `2px solid ${A.purple}`, background: A.card, borderRadius: 18, padding: '16px 44px 16px 50px', fontFamily: A.display, fontWeight: 600, fontSize: 16.5, color: A.ink, outline: 'none', boxShadow: A.shadow, boxSizing: 'border-box' }}
        />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label="Esborrar" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', border: 'none', background: A.bgDeep, cursor: 'pointer', width: 30, height: 30, borderRadius: 999, display: 'grid', placeItems: 'center', color: A.inkSoft }}>
            <Ic name="x" size={16} color={A.inkSoft} />
          </button>
        )}
      </div>

      <div id="eines-sct" style={{display:'grid',gap:12,marginBottom:18,scrollMarginTop:90}}>
        {!q&&menu.tema&&<div style={fila}>{boto('← '+(menu.part?menu.tema:'Tots els temes'),menu.enrere)}{menu.part&&boto('Inici',menu.inici)}<strong>{menu.part||menu.tema}</strong></div>}
        <div style={fila}>
          {boto('★ Preferides · '+preferides.length,()=>{menu.inici();setQ(preferits?'':'★ Preferides')},preferits)}
          {(dq||menu.part)&&guia.accions.map(a=>boto(a.nom,a.fes,a.actiu))}
        </div>
        {errorDesat&&<small>Emmagatzematge local no disponible.</small>}
        {guia.correccio&&<small>Cerca aproximada · {guia.correccio}</small>}
        {guia.respostes.length>0&&<Card pad={16}>
          <div style={{fontWeight:800,fontSize:17,marginBottom:12}}>{guia.pregunta}</div>
          <div style={fila}>{guia.respostes.map(a=>boto(a.nom,a.fes,a.actiu))}</div>
          {guia.pista&&<p style={{marginBottom:0,lineHeight:1.55}}>{guia.pista}</p>}
        </Card>}
        {(dq||menu.part)&&guia.comparacio.length>0&&<div style={{display:'flex',gap:10,overflowX:'auto',paddingBottom:6}}>
          {guia.comparacio.map(c=><article key={clauFet(c.r)} style={{flex:'1 0 210px',padding:16,borderRadius:16,background:A.purpleSoft,color:A.ink,maxWidth:360}}>
            <strong>{c.nom}</strong>
            <div style={{marginTop:10,color:A.purpleInk,fontWeight:700,fontSize:14}}>{c.dades}</div>
            <p style={{fontSize:14,lineHeight:1.5}}>{c.pista}</p>
            {c.avis&&<p style={{fontWeight:700,fontSize:12}}>{c.avis}</p>}
            {boto('Veure fitxa',()=>setSelected(c.r))}
            {guia.comparats.includes(c.r)&&boto('Treu',()=>guia.compara(c.r))}
          </article>)}
        </div>}
      </div>
      {!q&&!menu.part&&<>
        <h2 style={{fontFamily:A.display,fontSize:21,color:A.ink}}>{menu.tema?'Què ha passat?':'Què has vist?'}</h2>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, '+(menu.tema?260:155)+'px),1fr))',gap:12,marginBottom:24}}>
          {menu.opcions.map(o=><button key={o.nom} onClick={()=>{o.tria();document.getElementById('eines-sct')?.scrollIntoView({block:'start'})}}
            style={{display:'flex',flexDirection:'column',alignItems:'flex-start',gap:9,padding:16,borderRadius:18,background:A.card,border:'1px solid '+A.line,boxShadow:A.shadow,textAlign:'left',cursor:'pointer',color:A.ink,fontFamily:A.sans}}>
            {!menu.tema&&<span aria-hidden style={{fontSize:26}}>{o.nom.split(' ')[0]}</span>}
            <strong style={{fontSize:16,lineHeight:1.28}}>{menu.tema?o.nom:o.nom.slice(o.nom.indexOf(' ')+1)}</strong>
            <span style={{color:A.purpleInk,marginTop:'auto',fontSize:13}}>{o.total} {o.total===1?'fitxa':'fitxes'} ›</span>
          </button>)}
        </div>
        {!menu.tema&&recents.length>0&&<div style={fila}><Mono color={A.inkMuted}>Recents</Mono>{recents.map(t=>boto(t,()=>setQ(t)))}{boto('Neteja',()=>{historial([]);guarda('.recents',[])})}</div>}
      </>}
      {q.length > 0 && q.length < 2 && (
        <p style={{ fontFamily: A.sans, fontSize: 14, color: A.inkMuted, fontStyle: 'italic' }}>Escriu almenys 2 caràcters…</p>
      )}
      {dq !== q && <p role="status">Cercant…</p>}
      {dq === q && q.length >= 2 && results.length === 0 && (
        <Card pad={28} style={{ textAlign: 'center', borderStyle: 'dashed' }}>
          <Mono color={A.inkMuted}>{preferits?'Encara no has desat cap fitxa. Fes servir ☆ Desa.':'Cap resultat per «'+q+'»'}</Mono>
        </Card>
      )}

      {dq === q && results.length > 0 && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <span style={{ fontFamily: A.display, fontWeight: 800, fontSize: 18, color: A.purple }}>{results.length}</span>
            <Mono color={A.inkSoft}>{results.length === 1 ? 'infracció trobada' : 'infraccions trobades'}</Mono>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {grouped.map(([lawId, items]) => (
              <LawSection eines={eines} key={lawId} lawId={lawId} items={items} q={dq} onSelect={setSelected} />
            ))}
          </div>
        </>
      )}

      <DetailDrawer row={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function LawSection({ lawId, items, q, onSelect, eines }: { eines:(r:CatalegRow)=>React.ReactNode; lawId: string; items: CatalegRow[]; q: string; onSelect: (row: CatalegRow) => void }) {
  const color = getLawColor(lawId);
  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 9, padding: '8px 13px', borderRadius: 14, background: color + '14', borderLeft: `4px solid ${color}` }}>
        <span style={{ fontFamily: A.mono, fontWeight: 700, fontSize: 13, color }}>{items[0].lawShort}</span>
        <span style={{ fontFamily: A.sans, fontSize: 12, fontWeight: 500, opacity: 0.85, color }}>{items[0].lawFull}</span>
        <span style={{ marginLeft: 'auto', fontFamily: A.mono, fontSize: 12, opacity: 0.7, color }}>{items.length}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((r, i) => <div key={i}><ResultRow row={r} q={q} color={color} onSelect={onSelect} />{eines(r)}</div>)}
      </div>
    </section>
  );
}

function ResultRow({ row, q, color, onSelect }: { row: CatalegRow; q: string; color: string; onSelect: (row: CatalegRow) => void }) {
  const ctx = [row.sectionTitle, row.subgroup].filter(Boolean).join(' · ');
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(row)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(row); } }}
      className="a-hover"
      style={{ display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer', background: A.card, border: `1px solid ${A.line}`, borderLeft: `4px solid ${color}`, borderRadius: 14, padding: '13px 15px', boxShadow: A.shadow }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        {ctx && <div style={{ fontFamily: A.mono, fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: 'uppercase', color, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={ctx}><HighlightText text={ctx} query={q} /></div>}
        <div style={{ fontFamily: A.sans, fontSize: 14.5, lineHeight: 1.35, color: A.ink }}><HighlightText text={row.concepte} query={q} /></div>
        {avisVigencia(row) && <p style={{color:'#9a3412',fontSize:12,margin:'6px 0'}}>{avisVigencia(row)}</p>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        {row.article && <Pill text={`§${row.article}`} bg={A.amberSoft} fg="#6B3F08" />}
        {row.severity && <SeverityPill severity={row.severity} />}
        {row.fine && <Pill text={`${row.fine}${isNumericFine(row.fine) ? ' €' : ''}`} bg={A.greenSoft} fg={A.greenInk} bold />}
        {row.points && <Pill text={`–${row.points} pts`} bg={A.redSoft} fg={A.redInk} bold />}
      </div>
    </div>
  );
}

function Pill({ text, bg, fg, bold = false }: { text: string; bg: string; fg: string; bold?: boolean }) {
  return <span style={{ fontFamily: A.mono, fontWeight: bold ? 700 : 600, fontSize: 11.5, whiteSpace: 'nowrap', background: bg, color: fg, borderRadius: 10, padding: '4px 8px' }}>{text}</span>;
}

function SeverityPill({ severity }: { severity: Severity }) {
  const meta: Record<Severity, { label: string; bg: string; fg: string; title: string }> = {
    MG: { label: 'MG', bg: A.redSoft, fg: A.redInk, title: 'Molt greu' },
    G: { label: 'G', bg: A.amberSoft, fg: '#6B3F08', title: 'Greu' },
    L: { label: 'L', bg: A.blueSoft, fg: A.blueInk, title: 'Lleu' },
  };
  const m = meta[severity];
  return <span title={m.title} style={{ fontFamily: A.mono, fontWeight: 700, fontSize: 11.5, background: m.bg, color: m.fg, borderRadius: 10, padding: '4px 8px' }}>{m.label}</span>;
}

function isNumericFine(s: string): boolean {
  return /^\d/.test(s.replace(/\./g, ''));
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const tokens = query.trim().split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return <>{text}</>;
  const re = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'ig');
  const parts = text.split(re);
  const lower = new Set(tokens.map((tk) => tk.toLowerCase()));
  return (
    <>
      {parts.map((part, i) =>
        lower.has(part.toLowerCase()) ? (
          <mark key={i} style={{ borderRadius: 3, padding: '0 2px', background: A.purpleSoft, color: A.purpleInk }}>{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ── Drawer de detall ─────────────────────────────────────────────
function pickOfficialConcept(row: CatalegRow): { text: string; official: boolean } {
  if (row.font) return { text: row.concepte, official: permetButlleta(row) };
  return { text: row.concepte, official: false };
}

function buildBoletinText(row: CatalegRow): string {
  if (!permetButlleta(row)) return `${avisVigencia(row)}. ${row.nota ?? ''}`;
  const parts: string[] = [];
  parts.push(pickOfficialConcept(row).text);
  const lawRef = row.article && row.article !== '—' ? `${row.lawShort} art. ${row.article}` : row.lawShort;
  parts.push(`(${lawRef})`);
  if (row.opcio) parts.push(`Opció SCT ${row.opcio}`);
  if (row.severity) {
    const sev = row.severity === 'MG' ? 'Molt greu' : row.severity === 'G' ? 'Greu' : 'Lleu';
    parts.push(`— ${sev}`);
  }
  if (row.fine) {
    const eur = isNumericFine(row.fine) ? `${row.fine}€` : row.fine;
    parts.push(`— Multa ${eur}`);
  }
  if (row.dte && isNumericFine(row.dte)) parts.push(`(DTE 50% ${row.dte}€)`);
  if (row.points) parts.push(`— ${row.points} punts`);
  return parts.join(' ');
}

function DetailDrawer({ row, onClose }: { row: CatalegRow | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!row) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [row, onClose]);

  useEffect(() => { setCopied(false); }, [row]);

  if (!row) return null;
  const color = getLawColor(row.lawId);
  const ctx = [row.sectionTitle, row.subgroup].filter(Boolean).join(' · ');
  const official = pickOfficialConcept(row);

  const boletinText = buildBoletinText(row);

  async function copyText() {
    try {
      await navigator.clipboard.writeText(boletinText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard pot fallar a iframes/insecure */ }
  }

  const attrs: Array<{ label: string; value: string; tone: string }> = [];
  if (row.article) attrs.push({ label: 'Article', value: `§ ${row.article}`, tone: 'amber' });
  if (row.severity) attrs.push({ label: 'Gravetat', value: row.severity === 'MG' ? 'Molt greu' : row.severity === 'G' ? 'Greu' : 'Lleu', tone: row.severity === 'MG' ? 'red' : row.severity === 'G' ? 'amber' : 'blue' });
  if (row.fine) attrs.push({ label: 'Multa', value: isNumericFine(row.fine) ? `${row.fine} €` : row.fine, tone: 'green' });
  if (row.dte && row.dte !== '—' && isNumericFine(row.dte)) attrs.push({ label: 'DTE (50%)', value: `${row.dte} €`, tone: 'green' });
  if (row.points) attrs.push({ label: 'Punts', value: `– ${row.points}`, tone: 'red' });

  return (
    <div role="dialog" aria-modal="true" aria-label={row.concepte} style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} className="sb-dialog">
      <button aria-label="Tancar" onClick={onClose} style={{ position: 'absolute', inset: 0, border: 'none', background: 'rgba(21,21,28,0.5)', backdropFilter: 'blur(3px)', cursor: 'pointer' }} />
      <div style={{ position: 'relative', width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto', background: A.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: A.shadowLg, borderTop: `4px solid ${color}` }} className="sb-sheet">
        <div style={{ position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', gap: 8, padding: '13px 18px', borderBottom: `1px solid ${A.line}`, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(8px)' }}>
          <span style={{ fontFamily: A.mono, fontWeight: 700, fontSize: 13, borderRadius: 10, padding: '3px 9px', background: color + '18', color }}>{row.lawShort}</span>
          <span style={{ fontFamily: A.sans, fontSize: 12, opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: A.inkSoft }}>{row.lawFull}</span>
          <button onClick={onClose} aria-label="Tancar" style={{ marginLeft: 'auto', border: 'none', background: A.bgDeep, cursor: 'pointer', width: 32, height: 32, borderRadius: 10, display: 'grid', placeItems: 'center' }}><Ic name="x" size={17} color={A.inkSoft} /></button>
        </div>
        <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {ctx && <Mono size={11} color={color}>{ctx}</Mono>}
          {avisVigencia(row) && <p style={{color:'#9a3412',margin:0}}>{avisVigencia(row)}</p>}
          {row.nota && <p style={{margin:0}}>{row.nota}</p>}
          {row.font && <p style={{margin:0,fontSize:12}}>{row.font} · Opció {row.opcio || 'no indicada'}</p>}
          <h2 style={{ margin: 0, fontFamily: A.display, fontWeight: 700, fontSize: 20, lineHeight: 1.25, color: A.ink }}>{official.text}</h2>
          {official.official && (
            <span style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: A.sans, fontSize: 12, fontWeight: 600, borderRadius: 10, padding: '5px 10px', background: A.greenSoft, color: A.greenInk }}>
              <Ic name="check" size={13} color={A.greenInk} sw={3} /> Referència del comunicat SCT
            </span>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
            {attrs.map((at) => { const k = at.tone === 'amber' ? { soft: A.amberSoft, ink: '#6B3F08' } : at.tone === 'red' ? { soft: A.redSoft, ink: A.redInk } : at.tone === 'green' ? { soft: A.greenSoft, ink: A.greenInk } : { soft: A.blueSoft, ink: A.blueInk };
              return <div key={at.label} style={{ borderRadius: 14, padding: '10px 13px', background: k.soft }}>
                <Mono size={10} color={k.ink} style={{ opacity: 0.85 }}>{at.label}</Mono>
                <div style={{ marginTop: 3, fontFamily: A.display, fontWeight: 700, fontSize: 15, color: k.ink }}>{at.value}</div>
              </div>; })}
          </div>
          <Passos key={clauFet(row)} r={row}/>
          <section style={{ borderRadius: 14, padding: 16, background: A.purpleSoft }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
              <Mono size={11} color={A.purpleInk}>Resum orientatiu · comproveu el text oficial</Mono>
              <button onClick={copyText} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', cursor: 'pointer', borderRadius: 10, padding: '6px 12px', background: A.card, color: A.purpleInk, fontFamily: A.display, fontWeight: 700, fontSize: 12.5 }}>
                {copied ? <><Ic name="check" size={14} color={A.purpleInk} sw={3} /> Copiat</> : <><Ic name="doc" size={14} color={A.purpleInk} /> Copiar</>}
              </button>
            </div>
            <p style={{ margin: 0, fontFamily: A.mono, fontSize: 13, lineHeight: 1.55, color: A.ink }}>{boletinText}</p>
          </section>
          <p style={{ margin: 0, fontFamily: A.sans, fontSize: 11.5, color: A.inkMuted }}>Informació orientativa. Verifica sempre la norma vigent abans de tramitar.</p>
        </div>
      </div>
    </div>
  );
}

function Passos({r}:{r:CatalegRow}){
 const p=usePassos(r,getCatalegRows());
 return <section style={{background:A.purpleSoft,borderRadius:16,padding:16,display:'grid',gap:10,lineHeight:1.45}}>
  <strong aria-live="polite" style={{color:A.purpleInk,fontSize:18}}>{p.titol}</strong>
  {p.resum&&<small>{p.resum}</small>}
  <div>{p.text}</div>
  {p.alerta&&<strong style={{color:A.redInk}}>{p.alerta}</strong>}
  <div style={{display:'flex',flexWrap:'wrap',gap:7}}>{p.accions.map(a=><button type="button" key={a.nom} onClick={a.fes} style={{color:A.purpleInk,background:'white',border:'1px solid '+A.line,borderRadius:12,padding:'11px 14px',cursor:'pointer',fontWeight:700}}>{a.nom}</button>)}</div>
  {p.avís&&<div>Sense dades personals. Revisa el missatge abans d’enviar-lo a info@infopol.app. <a href={p.correu}>Obre el correu</a></div>}
  {p.altres?.map(a=><div key={clauFet(a.r)}><b>{a.r.lawShort} · {a.r.article} · {a.r.concepte}</b><br/>{a.pregunta} {a.avis}</div>)}
  <small>Fonament jurídic · {p.enllacos.map(e=><a style={{color:A.purpleInk,marginRight:12,display:'inline-block',paddingBlock:6}} key={e.url} href={e.url} target="_blank" rel="noreferrer">{e.nom} ↗</a>)}</small>
  <small>Catàleg 01/10/2026 · {p.estat}</small>
 </section>
}
