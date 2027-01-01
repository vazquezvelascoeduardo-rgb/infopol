import type { CatalegRow as Infraccio } from './cataleg-parser';

function cas(grup: string, titol: string, detall: string, mots = '', penal = false) {
  return { grup, titol, detall, mots, penal };
}

export function guiaPermis(r: Infraccio) {
  const conductor = (t: string, d: string, m = '', p = false) =>
    cas('Conduir', t, d, 'conduir carnet llicencia ' + m, p);
  if (r.lawId === 'cp' && r.article === '384') {
    const detall = r.concepte.includes('judicial')
      ? 'Comprova la privació judicial del dret a conduir i les dates. Una suspensió cautelar administrativa és un supòsit diferent.'
      : r.concepte.includes('mai')
        ? 'Cal distingir qui mai ha obtingut cap permís de qui en té un d’una altra classe o el té caducat.'
        : 'Comprova la pèrdua de vigència per esgotament de tots els punts. El saldo zero per si sol no acredita la resolució ni que es conegui.';
    return cas('Art. 384 CP', r.concepte.includes('judicial') ? 'Privació judicial' : r.concepte.includes('mai') ? 'Mai obtingut' : 'Pèrdua total de punts', detall, 'conduir carnet sense ' + (r.concepte.includes('judicial') ? 'retirat jutjat' : ''), true);
  }
  if (r.lawId === 'rgcond') {
    switch (r.article) {
      case '1.1':
        if (/obtingut mai/.test(r.concepte)) return conductor('Mai obtingut', 'Si mai ha obtingut cap permís o llicència, revisa l’art. 384 CP. No ho dedueixis només perquè no el porta.', 'sense mai', true);
        if (/habilita|classe inadequada/.test(r.concepte)) return conductor('Classe incorrecta', 'Té permís. Compara les classes autoritzades amb el vehicle concret. És diferent de no haver-ne obtingut mai cap.', 'sense categoria moto classe');
        if (/validesa/.test(r.concepte)) return conductor('Requisits administratius', 'Identifica quin requisit administratiu falta. Si només ha vençut la data, mira el cas de caducitat.');
        return conductor('Autorització preceptiva', 'Identifica el vehicle i la llicència exigida. Comprova si ha obtingut mai algun permís abans de valorar la via aplicable.', 'sense');
      case '3.1': return conductor('Restriccions', 'El permís habilita per al vehicle però hi consta una condició que no es compleix. Comprova el codi concret.', 'ulleres lents');
      case '3.2': return /punts/.test(r.concepte)
        ? conductor('Pèrdua total de punts', 'Distingeix el saldo de punts de la pèrdua de vigència. Verifica la resolució i el coneixement abans de valorar l’art. 384 CP.', 'sense punts zero retirat', true)
        : conductor('No el porta', 'Comprova si té permís vigent i el pot acreditar, també digitalment. No portar el document és diferent de no tenir permís.', 'sense portar oblidat casa');
      case '12.4': return conductor('Caducat', 'Comprova la data de fi de vigència de la classe necessària i si hi ha renovació o autorització provisional. Distingeix-ho de la pèrdua de punts.', 'caducat vencut');
      case '39.3': return conductor('Suspensió cautelar', 'Comprova la mesura administrativa i el període de suspensió. Si és una privació judicial, consulta l’art. 384 CP.', 'retirat suspes');
      case '10': return conductor('Canvi de dades', 'El fet és la manca de comunicació d’un canvi de dades del titular, no la caducitat.');
      case '11.3': return conductor('Duplicat', 'Comprova si es va expedir un duplicat i quin document no s’ha retornat.');
      case '12.6': return conductor('Requisits sobrevinguts', 'El titular ha deixat de complir un requisit que reunia quan va obtenir el permís.');
      case '15.4': return conductor('Renovació a Espanya', 'Comprova el país emissor, la residència i si calia renovar a Espanya. L’origen estranger per si sol no determina el cas.', 'estranger comunitari');
    }
  }
  if (r.lawId !== 'rgv') return;
  const vehicle = (t: string, d: string, m = '') => cas('Circulació', t, d, 'circulacio vehicle ' + m);
  switch (r.article) {
    case '1.1': return vehicle('Sense autorització', 'El vehicle no ha obtingut l’autorització. Si existeix però no es presenta, compara amb l’art. 26.1.', 'sense');
    case '1.2': return r.concepte.includes('autorització prèvia') ? vehicle('Sense autorització','Comprova si el vehicle té autorització i diferencia-ho de la suspensió.', 'sense') : vehicle('Circulació suspesa', 'Comprova la suspensió del permís del vehicle. És independent del permís del conductor.', 'suspes');
    case '26.1': return vehicle('No porta el document', 'Identifica quin document del vehicle falta i si s’ha expedit. Si mai s’ha obtingut, mira l’art. 1.1.', 'sense portar oblidat');
    case '32.3': return vehicle('Canvi de titular', 'Comprova si l’adquirent ha sol·licitat la renovació. Distingeix-ho de la notificació del venedor.');
    case '32.6': return vehicle('Defunció del titular', 'Distingeix la comunicació de la defunció de la sol·licitud del nou permís per l’adjudicatari.');
    case '40': return vehicle('Matrícula turística', 'Comprova la vigència del permís de matrícula turística. Les plaques temporals tenen supòsits propis.');
    case '42.1': case '43.1': case '44.2': case '45.1': case '46.2': case '46.3': case '48.2': case '48.4':
      return cas('Temporals', 'Permís temporal · ' + r.article, 'Comprova si és de particular o d’empresa i si el vehicle ja està matriculat a Espanya. Distingeix la caducitat de l’ús de les plaques o la manca de butlletí.', 'temporal circulacio vehicle');
  }
}