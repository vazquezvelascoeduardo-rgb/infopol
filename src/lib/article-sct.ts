// Consulta d'article amb o sense prefix, reglament, guionet o parèntesi.
export function articleSct(q: string) {
  const match = q.trim().toLowerCase().match(/^(?:(lsv|trlsv|rgc|rgcond|rgv|repc|seg|cp)\s+)?(art(?:icle|iculo)?\.?\s*)?(\d+(?:[.\-·]\s*[a-z0-9]+)*\)?)(?:\s+(lsv|trlsv|rgc|rgcond|rgv|repc|seg|cp))?$/);
  if (!match || (!match[1] && !match[2] && !match[4] && /^\d+$/.test(match[3]))) return null;
  const llei = (match[1] || match[4] || '').replace('trlsv','lsv');
  const net = (s: string) => s.toLowerCase().replace(/\s+(?:rgv|rgc|lsv|cp)$/,'').replace(/[-·]/g,'.').replace(/[^\w.]/g,'');
  const article = net(match[3]);
  return (r: { lawId: string; article?: string }) => {
    const valor = net(r.article ?? '');
    return (!llei || r.lawId === llei) && (valor === article || valor.startsWith(article + '.'));
  };
}
