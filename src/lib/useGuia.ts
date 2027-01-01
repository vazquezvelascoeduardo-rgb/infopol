import { alternatives, guiaSct } from './guies-sct';
import { useMemo, useState } from 'react';
import { interpreta, consell, type Fet } from './situacions';
import { avisVigencia } from './sct-vigencia';

export function useGuia<T extends Fet>(q:string, tots:T[], base:T[]) {
  const [pas,canvia]=useState({q,actiu:/^(sin carnet|sense permis|sense permís|va sin carnet|sin permiso)$/i.test(q.trim()),grup:'',tria:''});
  const [comparats,posa]=useState<T[]>([]);
  const [obert,mostra]=useState(false);
  if(pas.q!==q)canvia({q,actiu:/^(sin carnet|sense permis|sense permís|va sin carnet|sin permiso)$/i.test(q.trim()),grup:'',tria:''});
  const estat=pas.q===q?pas:{q,actiu:false,grup:'',tria:''};
  const guia=useMemo(()=>interpreta(q,tots),[q,tots]);
  const diversesNormes=new Set(base.map(r=>r.lawShort)).size>1;
  const perArticle=!diversesNormes&&new Set(base.map(r=>r.article)).size>1;
  const etiqueta=(r:T)=>diversesNormes?r.lawShort:perArticle?(r.article?'Art. '+r.article:'Sense article'):r.concepte;
  const grupsBase=new Map<string,T[]>();
  if(!guia.opcions.length)for(const r of base){
    const nom=etiqueta(r);
    const grup=grupsBase.get(nom)??[];
    grup.push(r);
    grupsBase.set(nom,grup);
  }
  // Quan el text ja concreta un supòsit, comparem els seus veïns.
  // En cerques àmplies mantenim el primer pas de les guies temàtiques.
  const propis=base.filter(r=>guiaSct(r));
  const concret=propis.length===1 && base.length===1;
  const perTema=guia.opcions.length>0 && !concret;
  const focus=concret?[propis[0],...alternatives(propis[0],tots)]:propis;
  const blocs=[...new Set(focus.map(r=>guiaSct(r)!.bloc))];
  const agrupat=focus.length>8&&blocs.length>1;
  const propostes=focus.map(r=>{
    const g=guiaSct(r)!;
    return {nom:r.concepte+' · '+r.article,grup:agrupat?g.bloc:'',pista:g.pregunta,files:[r]};
  });
  const opcions=perTema?guia.opcions:propostes.length?propostes:[...grupsBase].map(([nom,files])=>({
    nom,grup:'',pista:files.length===1?consell(files[0]):'Tria el fet concret i compara les alternatives.',files
  }));
  const grups=[...new Set(opcions.map(o=>o.grup).filter((g):g is string=>!!g))];
  const visibles=opcions.filter(o=>!grups.includes(estat.grup)||o.grup===estat.grup);
  const triada=visibles.find(o=>o.nom===estat.tria);
  const files=triada?.files??(grups.includes(estat.grup)?visibles.flatMap(o=>o.files):base);
  const accions:{nom:string;actiu:boolean;fes:()=>void}[]=[];
  const afegeix=(nom:string,actiu:boolean,fes:()=>void)=>accions.push({nom,actiu,fes});
  const potGuiar=!!propostes.length||!!guia.opcions.length||(opcions.length>1&&opcions.length<=12);
  if(potGuiar)afegeix(estat.actiu?'Tanca la guia':'Ajuda’m a decidir',estat.actiu,()=>canvia({q,actiu:!estat.actiu,grup:'',tria:''}));
  const automatics=[...new Set(visibles.map(o=>o.files[0]).filter(Boolean))];
  const inicials=perTema && automatics.length>1?automatics:automatics.length?automatics.slice(0,3):base.slice(0,3);
  const exemples=comparats.length?comparats:inicials;
  if(exemples.length>1 || comparats.length)afegeix((obert?'Amaga':'Compara')+' · '+exemples.length,obert,()=>mostra(!obert));
  const respostes:typeof accions=[];
  const pregunta=!perTema&&focus.length?(agrupat&&!estat.grup?'Quin tipus de fet has vist?':'Quin supòsit s’acosta més al que has vist?'):grups.length&&!estat.grup?'Quin vehicle condueix?':guia.pregunta||(diversesNormes?'Quina norma vols consultar?':perArticle?'Quin article vols comparar?':'Què has observat?');
  if(estat.actiu&&potGuiar){
    if(estat.grup)respostes.push({nom:'← '+estat.grup,actiu:false,fes:()=>canvia({...estat,grup:'',tria:''})});
    if(grups.length&&!estat.grup)for(const grup of grups)respostes.push({nom:grup,actiu:false,fes:()=>canvia({...estat,grup})});
    else for(const o of visibles)respostes.push({nom:o.nom,actiu:estat.tria===o.nom,fes:()=>canvia({...estat,tria:estat.tria===o.nom?'':o.nom})});
  }
  function compara(r:T){
    if(comparats.includes(r))posa(comparats.filter(x=>x!==r));
    else if(comparats.length<3)posa([...comparats,r]);
    mostra(true);
  }
  if(comparats.length)afegeix('Neteja la selecció',false,()=>{posa([]);mostra(false)});
  const comparacio=obert?exemples.map(r=>({
    r, nom:r.concepte, pista:consell(r), avis:avisVigencia(r),
    dades:[r.lawShort,r.article,r.opcio&&'Opció '+r.opcio,r.fine&&(/^\d[\d.]*$/.test(r.fine)?r.fine+' €':r.fine),r.dte && /^[0-9.]+$/.test(r.dte) && 'Reduït '+r.dte+' €',r.points?r.points.replace(/ pts$/,'')+' punts':r.lawId==='cp'?'Via penal':'Punts no indicats'].filter(Boolean).join(' · ')
  })):[];
  return {files,accions,respostes,pregunta,pista:triada?.files.length===1?consell(triada.files[0]):triada?.pista,comparacio,comparats,compara,
    correccio:guia.frase!==guia.original && !/\d/.test(q) ? guia.frase : ''};
}
