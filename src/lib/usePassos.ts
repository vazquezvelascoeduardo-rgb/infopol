import { useEffect, useState } from 'react';
import { consell, type Fet } from './situacions';
import { diferencia } from './guies-sct';
import { avisVigencia, permetButlleta } from './sct-vigencia';
import fonts from './fonts-boe.json';

type Norma=keyof typeof fonts;
function font(k:Norma,art:string){
  const f=fonts[k];
  const clau=art.match(/^\d+(?: bis)?/)?.[0]||'';
  const ancora=art==='Annex IV'?'aniv':(f.articles as Record<string,string>)[clau];
  return {id:f.id,nom:k.toUpperCase()+' · '+(art||'Text complet'),url:'https://www.boe.es/buscar/act.php?id=BOE-A-'+f.id+(ancora?'#'+ancora:'')};
}
export function fonament(r:Fet){
  const explicit=r.article?.match(/^([\d.]+) (RGC|LSV|RGV)$/);
  if(explicit)return font(explicit[2].toLowerCase() as Norma,explicit[1]);
  if(r.article==='Manual DGT')return font('rgv','Text complet');
  if(r.lawId==='vel')return /km\/h/i.test(r.concepte)?font('lsv','Annex IV'):font('rgc','20');
  return font(r.lawId as Norma,r.article||r.concepte.match(/art\. (\d+(?: bis)?)/i)?.[1]||'');
}
const memoria=new Map<string,{quan:number,p:Promise<string>}>();
export function consulta(id:string){
  const anterior=memoria.get(id);
  if(anterior&&Date.now()-anterior.quan<3600000)return anterior.p;
  const ctrl=new AbortController();
  const t=setTimeout(()=>ctrl.abort(),8000);
  const p=fetch('https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/BOE-A-'+id+'/metadatos',{headers:{Accept:'application/json'},signal:ctrl.signal})
    .then(async res=>{
      const d=(await res.json()).data?.[0];
      const data=d?.fecha_actualizacion?.slice(0,8);
      if(!res.ok||d?.identificador!=='BOE-A-'+id||!/^\d{8}$/.test(data))throw Error();
      return 'BOE · '+data.slice(6)+'/'+data.slice(4,6)+'/'+data.slice(0,4)+(data>'20261001'?' · Norma actualitzada després del catàleg. Revisa si afecta aquest article.':' · Comprova la versió aplicable als fets.');
    }).catch(()=>{memoria.delete(id);return 'BOE no disponible. Vigència sense verificar.'}).finally(()=>clearTimeout(t));
  memoria.set(id,{quan:Date.now(),p});
  return p;
}
export function criteri(r:Fet){
  const s=r.concepte.toLowerCase();
  if(r.lawId==='cp')return [fonament(r).nom.split(' · ')[1],'Es compleixen tots els elements del tipus penal, inclosos el subjecte i el resultat exigits?'];
  if(/negativa|negar-se|refús|rebutja/.test(s)&&/prova|alcohol|drogu/.test(s))return ['383','Verifica primer si el subjecte i el vehicle entren en el tipus penal. Hi ha requeriment legítim al conductor, informació de les conseqüències i negativa acreditada a les proves legalment establertes?'];
  if(/alcohol|drog|estupefa|mg\/l|psicotr/.test(s)||r.lawId==='vel'&&!s.includes('km/h'))return ['379.2','Motor o ciclomotor: hi ha influència acreditable o una taxa superior a 0,60 mg/l en aire o 1,2 g/l en sang? Contrasta les mesures i els marges. La mera presència de drogues no acredita influència.'];
  if(/excés de velocitat|superar.*velocitat|km\/h/.test(s)&&!/inferior|mínima/.test(s))return ['379.1','Motor o ciclomotor: l’excés corregit arriba a la franja penal de 60 km/h en via urbana o 80 en interurbana? Verifica límit, tipus de via i marge abans de valorar el llindar.'];
  if(r.lawId==='rgcond'||/permís de condu|punts|llicència de condu/.test(s))return ['384','Motor o ciclomotor: consta pèrdua de vigència per tots els punts, privació judicial o que mai no ha obtingut permís ni llicència? Contrasta registres, notificació i coneixement. Caducitat sola no equival a aquests casos.'];
  if(/accident|auxili|víctim/.test(s))return ['195','Hi ha algú desemparat en perill manifest i greu i era possible auxiliar-lo sense risc o demanar ajuda? Revisa també l’abandonament del lloc (382 bis) i els resultats lesius.'];
  if(/temer|neglig|sentit contrari/.test(s))return ['380','Hi ha conducció de motor o ciclomotor amb temeritat manifesta i perill concret per a la vida o integritat de persones?'];
  if(/obstacl|vessar|retirar senyal/.test(s))return ['385','S’ha originat un risc greu per a la circulació per alguna de les conductes de l’article 385?'];
  return ['','Hi ha indicis addicionals de delicte, com lesions, omissió d’auxili o conducció manifestament temerària amb perill concret?'];
}
function comprovacio(r:Fet){
 const s=r.concepte.toLowerCase();
 if(/estacion|parada|aturada/.test(s))return 'Has verificat la posició exacta, el senyal, l’horari, la durada i si el conductor ha abandonat el vehicle?';
 if(/mòbil|telèfon|auricular/.test(s))return 'Pots precisar si conduïa, quin dispositiu usava, la posició i si el subjectava o manipulava?';
 if(/velocitat|km\/h/.test(s))return 'Has contrastat el límit del tram i del vehicle, el mesurament, el certificat de l’aparell i el marge aplicable?';
 if(/alcohol|drog|proves/.test(s)||r.lawId==='vel')return 'Has verificat la categoria del conductor, els signes observats, les proves, els temps, les unitats i les garanties aplicables?';
 if(/itv|inspecció|assegurança|permís|llicència/.test(s)||['rgcond','seg'].includes(r.lawId))return 'Has comprovat el titular, la categoria, la data d’efecte, la vigència i les incidències del registre corresponent?';
 return 'Has contrastat qui n’és responsable, vehicle o usuari, lloc, moment, evidències i possibles excepcions del precepte?';
}
export function usePassos(r:Fet,files:Fet[]){
 const [camí,canvia]=useState<string[]>([]);
 const [avís,mostra]=useState(false);
 const [estat,desa]=useState('Consultant el BOE…');
 const base=fonament(r),g=diferencia(r,files),[art,indici]=criteri(r),vigent=permetButlleta(r);
 const [intent,reintenta]=useState(0);
 useEffect(()=>{let viu=true;desa('Consultant el BOE…');consulta(base.id).then(s=>{if(viu)desa(s)});return ()=>{viu=false}},[base.id,intent]);
 const pas=camí.length;
 const descartat=camí[0]==='No';
 const dubte=r.lawId==='cp'||camí.includes('Pendent')||camí[1]==='No'||!vigent||!!g?.avis;
 const penal=camí[2]==='Sí';
 const final=descartat||pas>=3;
 const titol=descartat?'Revisa altres supòsits':pas===0?'1 · Identifica el fet':pas===1?'2 · Què cal comprovar?':pas===2?'3 · Hi ha indicis penals?':penal?'Revisa la via penal':dubte?'Falten comprovacions':'Possible via administrativa';
 const pista=g?.pregunta||consell(r);
 const text=descartat?'Aquesta fitxa no encaixa. Contrasta les alternatives o torna a la cerca.':pas===0?(pista.endsWith('?')?pista+' Confirma si encaixa amb el supòsit de la fitxa.':'El fet observat encaixa amb «'+r.concepte+'»? '+pista):pas===1?comprovacio(r):pas===2?indici:
 (penal?'Valora els indicis amb el protocol vigent. Revisa la coordinació de vies de l’article 85 LSV.':dubte?'No tanquis la qualificació fins a resoldre els dubtes.':'Sense indicis penals declarats. Contrasta la tipificació, les excepcions i la vigència abans de decidir.')+' Orientació, no resolució.';
 const enllacos=[base];
 if(r.article==='Manual DGT')enllacos.push({id:'2022-987',nom:'Manual DGT · publicació original',url:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-987'});
 if(pas>=2&&art&&r.lawId!=='cp')enllacos.push(font('cp',art));
 if(pas>=2&&base.url!==font('lsv','85').url)enllacos.push(font('lsv','85'));
 if(/accident|auxili|víctim/i.test(r.concepte)&&pas>=2&&r.lawId!=='cp')enllacos.push(font('cp','382 bis'));
 if(r.lawId==='vel'&&base.nom==='RGC · 20')enllacos.push(font('lsv','14'));
 const accions:{nom:string,fes:()=>void}[]=[];
 if(pas)accions.push({nom:'← Enrere',fes:()=>canvia(camí.slice(0,-1))});
 if(!final)for(const nom of ['Sí','No','Pendent'])accions.push({nom,fes:()=>canvia([...camí,nom])});
 if(final)accions.push({nom:'Reinicia',fes:()=>canvia([])});
 if(estat.includes('no disponible'))accions.push({nom:'Torna a consultar',fes:()=>reintenta(intent+1)});
 accions.push({nom:avís?'Tanca l’avís':'Comunica un error',fes:()=>mostra(!avís)});
 const correu='mailto:info@infopol.app?subject='+encodeURIComponent('Superbuscador · '+base.nom)+'&body='+encodeURIComponent('Catàleg 01/10/2026 · '+base.nom+' · '+(r.opcio||'')+'\n'+r.concepte+'\nError detectat i font (sense dades personals):\n');
 return {titol,text,accions,enllacos,estat:base.nom.split(' · ')[0]+' · '+estat,avís,correu,resum:camí.map((x,i)=>['Fet','Comprovacions','Indicis penals'][i]+': '+x).join(' · '),alerta:[g?.avis,avisVigencia(r)].filter(Boolean).join(' · '),altres:final||camí[0]==='Pendent'?g?.altres:undefined};
}
