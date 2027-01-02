import {useMemo,useState} from 'react';
import {defs,extra} from './carpetes.json';
import {guiaSct} from './guies-sct';
import type {Fet} from './situacions';

function net(s:string){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
const complements=new Map(Object.entries(extra).map(([k,v])=>[net(k),v]));
function temes(r:Fet){
 const s=r.concepte.toLowerCase();
 if(r.lawId==='cp'){
  switch(r.article){
   case '379':return [s.includes('velocitat')?'rapid':s.includes('drogues')?'droga':'alcohol'];
   case '380':case '381':return ['temerari'];
   case '383':case '384':return ['cp'+r.article];
   case '385':return ['perill'];
   default:return [/homicidi|lesions per|lesions greus/.test(s)&&!s.startsWith('art.')?'lesions':'auxili'];
  }
 }
 if(r.lawId==='vel'){
  const limit=Number(s.match(/límit (\d+)/)?.[1]);
  return [limit?'limit'+limit:'taxa'];
 }
 const bloc=guiaSct(r)?.bloc||complements.get(net([r.lawId,r.article,r.concepte].join('|')))||'';
 const claus=[bloc];
 if(/gual/.test(s))claus.push('gual');
 if(/doble fila/.test(s))claus.push('doble');
 if(/alcohol|begudes/.test(s))claus.push('begut');
 if(/drogues|estupefa/.test(s))claus.push('drogaAdm');
 if(/punts|judicial/.test(s)&&r.lawId==='rgcond')claus.push('punts');
 if(/classe|categoria|inadequad/.test(s)&&r.lawId==='rgcond')claus.push('classe');
 if(/pneumàtic|rodes|fren[s ]/.test(s))claus.push('roda');
 if(/casc/.test(s)&&/motocicl|ciclomotor/.test(s))claus.push('casc');
 if(/estacionament|parada |estacionar|parar /.test(s)){
  if(/vorera|pas de vianants/.test(s))claus.push('vorera');
  if(/reserv|càrrega|bus|pmr|transport públic/.test(s))claus.push('reserva');
 }
 if(/matrícula|plaques/.test(s))claus.push('placa');
 if(/contamin|emissions/.test(s))claus.push('ambient');
 if(r.lawId==='rgcond'&&!/adr|mercaderies|manca de validesa/.test(s)&&/sense portar|manca d’autorització|no haver|no portar|mai|no dispos/.test(s))claus.push('carnet');
 if(/biciclet|vmp|patinet|mobilitat personal/.test(s)){
   if(/llum|enllumenat|reflect/.test(s))claus.push('llumVmp');
   if(/passatger|transportar/.test(s))claus.push('passVmp');
   if(/alcohol|drog|auricular|mòbil|prova/.test(s))claus.push('petit');
   else if(/vmp|patinet|mobilitat personal/.test(s)&&/autovi|autopista|túnel|vorera|via |vies|zona de vianants/.test(s))claus.push('vmp');
 }
 return claus;
}
export function classifica<T extends Fet>(files:T[]){
 const index=files.map(r=>({r,claus:temes(r)}));
 return defs.map(({nom,parts})=>{
  const grups=parts.map(({titol,claus})=>({nom:titol,files:index.filter(x=>x.claus.some(c=>claus.includes(c))).map(x=>x.r)})).filter(g=>g.files.length);
  return {nom,grups,files:[...new Set(grups.flatMap(g=>g.files))]};
 });
}
export function useCarpetes<T extends Fet>(files:T[]){
 const temari=useMemo(()=>classifica(files),[files]);
 const [tema,tria]=useState('');
 const [part,obre]=useState('');
 const carpeta=temari.find(t=>t.nom===tema);
 const grup=carpeta?.grups.find(g=>g.nom===part);
 const opcions=(carpeta?.grups??temari).map(g=>({nom:g.nom,total:g.files.length,tria:()=>carpeta?obre(g.nom):tria(g.nom)}));
 function inici(){tria('');obre('')}
 return {tema,part,opcions,inici,enrere:()=>part?obre(''):inici(),files:grup?.files};
}
