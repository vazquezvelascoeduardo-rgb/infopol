import fs from 'node:fs';
const ruta = 'content/transit/cataleg-d-infraccions-de-transit-sct-2026.ca.html';
const { rows, meta } = JSON.parse(fs.readFileSync('src/data/sct-nomenclator.json','utf8'));
if (rows.length !== meta.totalRows || !meta.edicio) throw Error('Catàleg incomplet');
const esc = s => String(s ?? '—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const guies=JSON.parse(fs.readFileSync('src/lib/guies-sct.json','utf8'));
const perId=new Map(guies.map(g=>[g.id,g]));
if(perId.size!==rows.length)throw Error('Cal revisar les guies del catàleg');
function fila(r) {
  const g=perId.get([r.lawId,r.article,r.concepte].join('|'));
  if(!g || !g.contrastos.every(k=>perId.has(k)))throw Error('Guia incompleta: '+r.concepte);
  const altres=g.contrastos.map(k=>guies.indexOf(perId.get(k))).join(',');

  const grau = r.severity?.toLowerCase().replace('g/mg','variable') || 'nd';
  const avis = r.estat ? ' <strong class="sct8-historic">⚠ '+(r.estat === 'pendent-ordre' ? 'Homologació pendent' : 'Cal contrastar el supòsit')+'</strong>' : '';
  return `<tr class="row-${grau}" data-guia="${guies.indexOf(g)}" data-pregunta="${esc(g.pregunta)}" data-cerca="${esc(g.cerca)}" data-contrastos="${altres}" data-estat="${r.estat || 'resum'}" data-nota="Resum InfoPol · SCT 01/10/2026 · pàg. ${r.pagina}. Verifiqueu el supòsit i la vigència abans d’actuar."><td><span class="sct-concepte">${esc(r.concepte)}</span>${avis}</td><td class="col-art">${esc(r.article)}</td><td><span class="sev sev-${grau}">${esc(r.severity)}</span></td><td class="col-eur"><span class="eur-pill">${esc(r.fine)}</span></td><td class="col-dte">${esc(r.dte)}</td><td class="col-pts">${esc(r.points)}</td></tr>`;
}
let html = fs.readFileSync(ruta,'utf8');
for (const lawId of ['lsv','rgc','rgcond','rgv','seg','repc']) {
  const id = lawId === 'rgcond' ? 'cond' : lawId;
  const inici = html.indexOf('id="p-'+id+'"');
  const fi = html.indexOf('</section>', inici);
  const pos = html.indexOf('<div class="sec" data-import=', inici);
  if (inici < 0 || pos < inici || pos >= fi) throw Error(id);
  const files = rows.filter(r=>r.lawId===lawId);
  html = html.slice(0,pos) + `<div class="sec" data-import="sct-nomenclator-2026">
      <div class="sec-head">Resums InfoPol · ${lawId.toUpperCase()} · SCT 01/10/2026</div>
      <p>Imports orientatius. Contrasteu la normativa i la redacció oficial abans d’actuar.</p>
      <table class="tbl"><thead><tr><th>Supòsit</th><th>Art.</th><th>N</th><th>€</th><th>DTE</th><th>Punts</th></tr></thead><tbody>
${files.map(fila).join('\n')}
      </tbody></table>
    </div>
  ` + html.slice(fi);
}
fs.writeFileSync(ruta,html);
