import dades from './guies-sct.json';
import type { Fet } from './situacions';
import { avisVigencia } from './sct-vigencia';

const perId = new Map(dades.map(g => [g.id,g]));
const id = (r:Fet) => [r.lawId,r.article,r.concepte].join('|');
export const guiaSct = (r:Fet) => perId.get(id(r));
const normalitza = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const ignora = /^(el|la|las|los|de|del|d|l|en|a|por|amb|con|un|una|al|esta|ha|va|lleva|se|me|que|le|els|les|per|su|es)$/;
const mots = (s:string) => normalitza(s).split(' ').filter(x=>x&&!ignora.test(x));
const entrades = dades.map(g=>({id:g.id,expressio:normalitza(g.cerca),paraules:mots(g.cerca+' '+g.id.split('|')[2])}));
const indexos = new WeakMap<Fet[],Map<string,Fet>>();
function index<T extends Fet>(files:T[]){
  let mapa=indexos.get(files);
  if(!mapa){
    mapa=new Map(files.map(r=>[id(r),r]));
    indexos.set(files,mapa);
  }
  return mapa as Map<string,T>;
}

export function alternatives<T extends Fet>(r:T,files:T[]){
  const mapa=index(files);
  return (guiaSct(r)?.contrastos??[]).map(k=>mapa.get(k)).filter((f):f is T=>!!f);
}

export function diferencia<T extends Fet>(r:T,files:T[]){
  const guia=guiaSct(r);
  if(!guia)return;
  const altres=alternatives(r,files);
  const conflicte=altres.some(a=>a.concepte===r.concepte && a.fine!==r.fine);
  return {
    ...guia,
    avis:conflicte?'El mateix títol té imports diferents. Contrasta el precepte i el senyal amb el catàleg vigent abans de triar.':'',
    altres:altres.map(a=>({r:a, pregunta:guiaSct(a)!.pregunta, avis:avisVigencia(a)}))
  };
}

// La coincidència explícita afegeix candidats. No elimina les alternatives
// administratives o penals que el cercador ja ha identificat.
export function amplia<T extends Fet>(q:string,files:T[],base:T[]){
  const frase=normalitza(q);
  if(!frase||/^(?:\w+ )?art(?:icle|iculo)? ?\d|^\d/.test(frase))return base;
  if (/^(permiso|permis|carnet|carne|llicencia|licencia)$/.test(frase))return base;
  if (/^no (lo |el )?(lleva|porta) (el )?(carnet|permis|permiso)$/.test(frase))return base;
  const termes=mots(frase);
  const mapa=index(files);
  const exactes:T[]=[], parcials:T[]=[];
  for(const g of entrades){
    const r=mapa.get(g.id);
    if(!r)continue;
    if(g.expressio===frase)exactes.push(r);
    else if((!base.length||termes.length>=2)&&termes.length&&termes.every(t=>g.paraules.some(m=>t===m||t.length>=4&&m.startsWith(t))))parcials.push(r);
  }
  if(!exactes.length&&!parcials.length)return base;
  return [...new Set([...exactes,...base,...parcials])];
}
