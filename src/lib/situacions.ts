import { amplia, guiaSct } from './guies-sct';
// Índex local. Una coincidència orienta la consulta, no qualifica els fets.
export type Fet = { lawId:string; lawShort:string; article?:string; concepte:string; subgroup?:string; fine?:string; points?:string; dte?:string; opcio?:string; nota?:string; estat?:string; vigentFins?:string; vigentDesDe?:string }
export const clauFet = (r:Fet)=>[r.lawId,r.article,r.concepte,r.subgroup,r.opcio,r.fine,r.points,r.vigentDesDe,r.vigentFins].join('|');
const net=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const cache=new WeakMap<Fet,string>();
function text(r:Fet){let s=cache.get(r);if(!s){s=net(r.concepte);cache.set(r,s)}return s}
type Opcio=[string, RegExp, string, string?];
type Tema=[RegExp,string,Opcio[]];
const temes:Tema[]=[
 [/\b(movil|mobil|telefono|telefon|whatsapp|wasap|auricular\w*|cascos de audio|gps|navegador)\b/,'Què feia servir?',[
 ['Mòbil a la mà',/mobil a la ma/,'Comprova si el subjectava amb la mà mentre conduïa.','Motor'],
 ['Entre casc i cap',/mobil subjectat entre/,'Diferencia aquesta posició de portar-lo a la mà.','Motor'],
 ['Suport o navegador',/manipulacio de mobil/,'Cal concretar la manipulació manual. El suport per si sol no acredita l’ús.','Motor'],
 ['Auriculars',/auriculars o cascos/,'Identifica el dispositiu i comprova les excepcions aplicables.','Motor'],
 ['Mòbil o navegador',/mobil o navegador en bicicleta/,'Identifica si era bicicleta o VMP i què manipulava.','Bicicleta o VMP'],
 ['Auriculars',/auriculars en bicicleta/,'Comprova el dispositiu i el vehicle.','Bicicleta o VMP']]],
 [/\bitv\b|inspeccio[n]? tecni/,'Quin resultat consta a la ITV?',[
 ['Caducada',/^itv caducada/,'Ha vençut el termini. Comprova la data de la darrera inspecció.'],
 ['Desfavorable',/itv desfavorable/,'Només es permet el trasllat per reparar i tornar a la inspecció. Comprova el trajecte.'],
 ['Negativa',/itv negativa/,'Cal traslladar el vehicle per mitjans aliens. Comprova si circula pels seus propis mitjans.']]],
 [/\b(carnet|carne|permiso|permis|licencia|llicencia)\b|sin puntos|sense punts/,'Quina és la situació del conductor?',[
 ['No el porta',/^no portar el permis de conduccio/,'Comprova la vigència i si el pot acreditar digitalment.'],
 ['Caducat',/^permis de conduccio caducat/,'Revisa dates, classe i possibles autoritzacions provisionals.'],
 ['Classe incorrecta',/classe inadequada/,'Compara la categoria obtinguda i la que exigeix el vehicle.'],
 ['Mai obtingut',/mai.*permis|permis.*mai/,'Diferencia no haver-ne obtingut mai cap de tenir-ne un d’una altra classe. Valora l’art. 384 CP.'],
 ['Sense punts',/perdua total de punts|perdua de tots els punts/,'Saldo zero i pèrdua de vigència són diferents. Verifica resolució, coneixement i possible art. 384 CP.'],
 ['Privació judicial',/judicial/,'Comprova la resolució judicial i el període de privació.'],
 ['Suspensió cautelar',/suspe.*cautelar/,'Identifica qui ha acordat la suspensió i fins quan.'],
 ['Estranger',/permis comunitari/,'Comprova país emissor, residència, validesa i règim de renovació o bescanvi.']]],
 [/vado|gual|aparca|estacion|doble fila|carril bus|carril bici|parada prohibida/,'Què ha fet el vehicle?',[
 ['Parada',/^parada /,'Comprova la durada, si el conductor ha abandonat el vehicle i la senyalització.'],
 ['Estacionament',/^estacionament /,'Identifica el lloc, les marques i si impedeix el pas.'],
 ['Circulació pel carril',/^us indegut del carril/,'Comprova la reserva del carril i quins vehicles hi estan autoritzats.']]],
 [/seguro|asseguran|soa\b/,'Quin vehicle és?',[
 ['Turisme',/asseguranca.*cotxe/,'Confirma la classe i la cobertura vigent.'],
 ['Moto o ciclomotor',/asseguranca.*(moto|ciclomotor)/,'Distingeix el permís AM de les classes A.'],
 ['Patinet',/vpl.*asseguranca|vmp considerat vehicle a motor/,'Comprova si és vehicle personal lleuger o vehicle a motor i el règim aplicable.'],
 ['Camió o autobús',/asseguranca.*(camio|autobus)/,'Comprova la categoria exigida.']]],
 [/\bstop\b|ceda el paso|cediu el pas/,'Quina senyalització hi havia?',[
 ['STOP vertical',/stop vertical/,'Comprova la detenció completa i la visibilitat a la línia.'],
 ['STOP a terra',/stop horitzontal/,'Diferencia la marca horitzontal del senyal vertical.'],
 ['Cediu el pas',/cediu el pas/,'Descriu la prioritat i els vehicles afectats.']]],
 [/cinturo/,'Què s’ha observat?',[
 ['No el porta o el porta malament',/^cinturo de seguretat/,'Identifica l’ocupant, la posició del cinturó i les excepcions.'],
 ['No està instal·lat',/^cinturons obligatoris/,'Comprova si el vehicle l’ha de dur instal·lat.'],
 ['Informació als passatgers',/^passatgers sense informacio/,'Comprova si hi havia obligació d’informar.']]],
 [/\b(casc|casco)\b/,'Qui no duu bé el casc?',[
 ['Moto',/^casc de moto/,'Comprova qui no el porta o si està mal cordat.'],
 ['Patinet',/^casc de patinet/,'Comprova la classificació del vehicle i el règim vigent.'],
 ['Bicicleta',/^casc de (bicicleta|ciclista)/,'Diferencia edat, via i ús professional.']]],
 [/luces|llums|alumbrado|enllumenat/,'Quin enllumenat?',[
 ['Posició',/^llums de posicio/,'Comprova si circula o està immobilitzat i la visibilitat.'],
 ['Encreuament',/^llums (curts|d encreuament)|^moto sense llums/,'Comprova el vehicle, el tipus de via i les condicions ambientals.'],
 ['Carretera',/^llums (llargs|de carretera)/,'Diferencia manca d’enllumenat i enlluernament.'],
 ['Antiboira',/^antiboira/,'Distingeix davant i darrere. Comprova la visibilitat.']]],
 [/patinet|vmp\b|scooter/,'Què has observat al patinet?',[
 ['Identificació o registre',/vmp sense (certificat|etiqueta|inscripcio)/,'Distingeix la inscripció, la placa i el certificat. Revisa les dates transitòries.'],
 ['Via o carril',/vmp (en via|fora del carril)|circulacio per la vorera/,'Identifica la via i les ordenances aplicables.'],
 ['Casc o llums',/casc de patinet|vmp sense llums|visibilitat del conductor de vmp/,'Comprova l’equipament i les condicions de visibilitat.'],
 ['Edat',/vmp menor/,'Comprova l’edat i la classificació del vehicle.'],
 ['Requisits tècnics',/vmp amb deficiencia/,'Concreta el defecte i com afecta la seguretat.']]],
 [/rueda|roda|rodes|neumatic|goma[s]? lisa/,'Quin defecte hi ha?',[
 ['Dibuix insuficient',/pneumatics amb dibuix/,'Mesura la profunditat i comprova la categoria del vehicle.'],
 ['Altres defectes',/condicions tecniques reglamentaries|defectes tecnics amb risc/,'Identifica el defecte concret i el risc. No dedueixis la gravetat només pel desgast.']]],
 [/cristal|vidre|luna[s]? |tintad/,'Quin és el problema de visibilitat?',[
 ['Vidre tintat',/vidres tintats/,'Comprova homologació i ubicació.'],
 ['Làmines o cortines',/lamines o cortinetes/,'Comprova com estan instal·lades i les excepcions.'],
 ['Visió obstruïda',/visibilitat insuficient a traves/,'Identifica l’obstacle real al camp visual.']]],
 [/matricula|placa dobl/,'Què passa amb la matrícula?',[
 ['Il·legible',/llegibilitat de la matricula/,'Comprova si es pot llegir i identifica què ho impedeix.'],
 ['No reglamentària',/plaques de matricula no reglamentaries/,'Revisa format, estat i fixació.'],
 ['Absent',/sense plaques de matricula/,'Comprova quines plaques són exigibles.'],
 ['Sense llum',/matricula posterior sense/,'Comprova si calia portar-la encesa.']]],
 [/escape|escapament|tubo truc|silenciador|soroll|ruido/,'Què pots acreditar?',[
 ['Silenciador',/escapament lliure/,'Comprova si falta o està deteriorat.'],
 ['Soroll o emissions',/exces de soroll/,'Verifica el mesurament i el límit aplicable.'],
 ['Reforma',/reforma important/,'Compara la modificació amb la fitxa tècnica.']]],
 [/sillita|cadireta|retencio infantil|sri\b|nino.*silla|menor.*cinturo/,'On viatja el menor?',[
 ['Al darrere',/retencio infantil.*darrere/,'Comprova alçada, homologació i col·locació del sistema.'],
 ['Al davant',/menor de fins.*davant/,'Comprova les excepcions del seient davanter i el sistema de retenció.']]],
 [/semafor|salt.*(rojo|vermell)|luz roja/,'Qui ha passat el semàfor?',[
 ['Vehicle de motor',/semafor vermell|vermell intermitent|linia de detencio/,'Distingeix superar la línia, passar en vermell i el llum intermitent.',''],
 ['Bicicleta o VMP',/vermell.*bicicleta/,'Comprova quin semàfor regulava el pas.'],
 ['Vianant',/vianant.*vermell/,'Identifica el senyal específic del pas.']]],
 [/eses\b|ziga|zig zag|banda a banda|temerari|negligent|dando tumbos/,'Quins fets pots descriure?',[
 ['Manca de diligència',/conduccio negligent/,'Descriu la conducta i les circumstàncies. Fer esses no determina per si sol la qualificació.'],
 ['Possible temeritat',/conduccio temeraria/,'Concreta el risc, els afectats i les maniobres. Valora la possible via penal si escau.']]],
 [/droga|drogue|porro|cannabis|cocaina|positiu.*drog|positivo.*drog/,'Què consta a l’actuació?',[
 ['Presència de drogues',/conduccio amb presencia de drogues|drogues en conduir/,'Comprova la prova, el vehicle i les possibles excepcions. No confonguis presència i influència.'],
 ['Negativa',/negativa.*drogues|rebutja.*drogues/,'Identifica la persona requerida, el motiu de la prova i si hi pot haver responsabilitat penal.']]],
 [/velocitat|velocidad|radar|cinemometre/,'Què vols comprovar?',[
 ['Límit urbà',/^exces de velocitat urbana/,'Comprova la configuració de la via i el límit efectivament aplicable.'],
 ['Límit específic',/limit senyalitzat|limit de velocitat del permis|limit especific del vehicle/,'Contrasta el senyal amb les limitacions del vehicle i el permís.'],
 ['Detector',/^detector de radar/,'Distingeix el detector, l’avisador i l’inhibidor.'],
 ['Inhibidor',/inhibidor de radar/,'Diferencia conduir el vehicle i instal·lar el dispositiu.']]],
 [/alcohol|borrach|borratx|bufar|soplar/,'Què s’ha observat?',[
 ['Negativa',/negativa.*alcohol/,'Comprova el requeriment, la persona obligada i la possible via penal.'],
 ['Taxa general',/alcoholemia.*general/,'Comprova les lectures, el marge i una possible reincidència.'],
 ['Límit reduït',/alcoholemia.*redui/,'Verifica el tipus de servei i l’antiguitat del permís.'],
 ['Menor',/alcohol en menor|alcohol en conductor menor/,'Comprova edat i si el vehicle exigeix autorització.']]],
];
const diccionari:Record<string,string>={ruedas:'pneumatics',rodes:'pneumatics',neumaticos:'pneumatics',gomas:'pneumatics',lisas:'dibuix',llises:'dibuix',vado:'gual',acera:'vorera',aparcado:'estacionament',aparcar:'estacionament',estacionado:'estacionament',coche:'cotxe',camion:'camio',bicicleta:'bicicleta',bici:'bicicleta',patinete:'vmp',patinet:'vmp',seguro:'asseguranca',sin:'sense',rojo:'vermell',semaforo:'semafor',movil:'mobil',mano:'ma',man:'ma',telefono:'mobil',casco:'casc',auriculares:'auriculars',cinturon:'cinturo',sillita:'infantil',cristales:'vidres',tintados:'tintats',escape:'escapament',doblada:'matricula',caducada:'caducada',caducado:'caducat',carnet:'permis',permiso:'permis',puntos:'punts',conducir:'conduccio',conductor:'conductor',velocidad:'velocitat',luces:'llums',stop:'stop',adelantar:'avancament',adelantamiento:'avancament',direccion:'direccio',contrario:'contrari',sentido:'sentit',continua:'continua',paso:'pas',peatones:'vianants',peaton:'vianant',carga:'carrega',descarga:'descarrega',remolque:'remolc',autopista:'autopista',perro:'animal',tunel:'tunel',arcen:'voral',retrovisor:'retrovisors',novel:'novell',cadenas:'cadenes',nieve:'neu',giro:'gir',flecha:'fletxa',amarillo:'groc',autoescuela:'autoescola',motorista:'moto',aparcat:'estacionament',maletero:'equipatge',puerta:'porta',ocupantes:'ocupants',intermitente:'intermitent',drogas:'drogues',porro:'drogues',estacionamiento:'estacionament',registro:'registre',inscripcion:'inscripcio',certificado:'certificat',espejo:'retrovisors',doble:'doble',fila:'fila'};

function proper(a:string,b:string){
  if(a.length<5||Math.abs(a.length-b.length)>1||a[0]!==b[0])return false;
  let i=0;while(i<a.length&&a[i]===b[i])i++;
  return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||
    (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
const indexos=new WeakMap<Fet[],{mots:string[];textos:string[]}>();
function indexa(files:Fet[]){
  let idx=indexos.get(files);
  if(!idx){
    const textos=files.map(r=>net([r.concepte,r.subgroup,r.lawShort,r.article,r.opcio,r.lawId==='seg'?'sense asseguranca':''].join(' ')));
    const mots=[...new Set([...Object.keys(diccionari),...textos.join(' ').split(' ')].filter(t=>t.length>=4))];
    idx={mots,textos};indexos.set(files,idx);
  }
  return idx;
}
export function interpreta<T extends Fet>(q:string,files:T[]){
  const idx=indexa(files);
  const original=net(q);
  const frase=original.replace(/\bmovl\b/g,'movil').replace(/\bsemfro\b/g,'semaforo').replace(/\bkarne[t]?\b/g,'carnet').split(' ').map(m=>m.length>=5 && !/^(circulacion|conduccion|vehiculo|control|señal|senyal|llevar|haciendo|menores|sancion|conductor|persona|conducir)$/.test(m) && !idx.mots.includes(m) && !idx.mots.some(x=>x.startsWith(m)) ? idx.mots.find(x=>proper(m,x))??m:m).join(' ');
  const tema=/^(?:\w+ )?art\b|^\d|permis[o]? de circulacio/.test(original)?undefined:temes.find(([patro])=>patro.test(original)||patro.test(frase));
  const opcions=(tema?.[2]??[]).map(([nom,patro,pista,grup])=>({
    nom,pista,grup,files:files.filter(r=>(r.nota?.startsWith('Resum InfoPol')||r.lawId==='cp'||r.lawId==='seg')&&patro.test(text(r))&&
      !(nom==='Vehicle de motor'&&/vianant|bicicleta|vmp/.test(text(r)))&&
      !(nom==='Privació judicial'&&r.article!=='384'))
  })).filter(o=>o.files.length);
  return {pregunta:tema?.[1],opcions,frase,original};
}
export function situacions<T extends Fet>(q:string,files:T[],base:T[]):T[]{
  if(!q||/^(?:\w+ )?art(?:icle|iculo)?\.?\s*\d|^\d/i.test(q)||base.some(r=>net(r.concepte)===net(q)))return base;
  return amplia(q,files,perFets(q,files,base));
}

function perFets<T extends Fet>(q:string,files:T[],base:T[]):T[]{
  const {opcions,frase,original}=interpreta(q,files);
  const tria=(patro:RegExp)=>[...new Set(opcions.filter(o=>patro.test(o.nom)).flatMap(o=>o.files))];
  const cerca=(p:RegExp)=>files.filter(r=>r.nota?.startsWith('Resum InfoPol')&&p.test(text(r)));
  const importCercat=original.match(/^(?:multa|sancio|sancion|importe|import) (\d+)(?: euros?)?$/);
  if(importCercat)return files.filter(r=>r.fine?.replace(/[.€ ]/g,'')===importCercat[1]);
  if(/^(?:sin|sense) (?:seguro|asseguranca)$/.test(original))return cerca(/sense asseguranca|sense constancia d asseguranca/);
  if(/^(?:movl|mobil|movil|telefon|telefono)$/.test(frase))return tria(/./);
  if(/^(permiso|permis|carnet|carne|llicencia|licencia)$/.test(original))return base;
  if(/(permiso|permis) de circulacio/.test(original))return base;
  if(/\b(itv)\b/.test(original)&&!(/caravana|remol/.test(original))){
    if(/desfavor/.test(original))return tria(/Desfavorable/);
    if(/negativ/.test(original))return tria(/Negativa/);
    if(/caduc|vencid/.test(original))return tria(/Caducada/);
    return tria(/./);
  }
  if(/\b(sin|sense|no tiene|no te|va sin|no lleva|no porta) (el |un )?cinturo/.test(original))return cerca(/^cinturo de seguretat/);
  if(/\b(casc|casco)\b/.test(original)&&!/movil|mobil|telefon|auricular/.test(original)){
    if(/patinet|vmp/.test(original))return cerca(/^casc de patinet/);
    if(/bici/.test(original))return cerca(/^casc de (bicicleta|ciclista)/);
    if(/moto/.test(original))return cerca(/^casc de moto/);
    return cerca(/^casc de /);
  }
  if(/(sin|sense) (luces|llums)/.test(original))return /patinet|vmp/.test(original)?cerca(/vmp sense llums/):/moto/.test(original)?cerca(/^moto sense llums/):cerca(/^llums .*apagats|^moto sense llums/);
  if(/patinet|vmp/.test(original)&&!/seguro|asseguran/.test(original)){
    if(/certifica/.test(original))return cerca(/vmp sense certificat/);
    if(/inscrip|regist/.test(original))return cerca(/vmp sense inscripcio/);
    if(/etiqueta|placa/.test(original))return cerca(/vmp sense etiqueta/);
  }
  if(/\bstop\b/.test(original))return cerca(/^stop /).filter(r=>!/bici|vmp|patinet/.test(original)||/bicicleta/.test(text(r)));
  if(/ceda el paso|cediu el pas/.test(original))return cerca(/cediu el pas/);
  if(/(aparca|estacion)/.test(original)&&/acera|vorera/.test(original))return cerca(/^estacionament sobre vorera/);
  if(/matricula.*(dobl|torc|plega)/.test(original))return cerca(/llegibilitat de la matricula|plaques de matricula no reglamentaries/);
  if(/(sin|sense|no tiene|no te) (el )?(carnet|carne|permis|permiso)\b/.test(original)&&!/punts|puntos|caduc|suspe|circulac|extranj|estranger|moto|classe/.test(original))return tria(/./);
  if(/salt.*(rojo|vermell)|semaforo? (en )?(rojo|vermell)/.test(frase))return cerca(/semafor vermell|vermell.*bicicleta|vermell intermitent/);
  if(/(movil|mobil|telefon)/.test(original)&&/mano|a la ma\b/.test(original)&&!/bici|vmp|patinet/.test(original))return tria(/a la mà/);
  const prioritats:[RegExp,RegExp][]=[
    [/mano|a la ma\b|en la ma\b|whatsapp|wasap/,/a la mà/],
    [/soport|suport|navegador|gps/,/Suport/],[/auricular|cascos de audio/,/Auriculars/],
    [/entre.*(casc|cap|cabeza)/,/Entre casc/],[/caduc|vencid/,/Caduca/],[/desfavor/,/Desfavorable/],[/negativ/,/Negativa/],
    [/no (lo |el )?(lleva|porta)|olvidad|oblidat/,/No el porta/],[/sin puntos|sense punts|perd.*punt/,/Sense punts/],
    [/mai|nunca/,/Mai/],[/judicial|juez|jutge/,/judicial/],[/extranj|estranger/,/Estranger/],
    [/vado|gual/,/Estacionament/],[/rueda|rodes|gomas|neumatic/,/Dibuix/],[/patinet|vmp/,/Patinet/],
    [/certifica|inscrip|registr|etiqueta/,/Identificació/],[/sillita|cadireta|sri\b/,/davant|darrere/],
  ];
  const pregunta=original+' '+frase;
  const pista=prioritats.find(([p,t])=>p.test(pregunta)&&tria(t).length);
  let primers=pista?tria(pista[1]):[];
  if(/vado|gual/.test(pregunta))primers=primers.filter(r=>/gual/.test(text(r)));
  if(/bici|patinet|vmp/.test(pregunta)&&/movil|mobil|auricular/.test(pregunta))primers=opcions.filter(o=>o.grup==='Bicicleta o VMP'&&o.nom.includes('Auriculars')===/auricular/.test(pregunta)).flatMap(o=>o.files);
  if(primers.length&&/vado|gual|auricular|navegador|gps|sillita|bici.*movil|movil.*bici/.test(original))return primers;
  if(!base.length && opcions.length && /^(?:sin |sense )?(?:carnet|movil|semaforo|semafor)$/.test(frase))return tria(/./);
  if(base.length&&!/^(sin carnet|sense permis|sense carnet|sin permiso|itv|movil|mobil)$/.test(original))return base;
  if(primers.length)return primers;
  const termes=frase.split(' ').filter(m=>m.length>1&&!/^(el|la|los|las|un|una|de|del|en|con|amb|por|per|que|se|ha|va|lleva|porta|tiene|esta|les|els|al|me|le|lo|circula|haciendo|fent|dando)$/.test(m))
    .map(m=>Object.prototype.hasOwnProperty.call(diccionari,m)?diccionari[m]:m);
  const idx=indexa(files);
  const directes=termes.length?files.filter((_,i)=>termes.every(m=>idx.textos[i].split(' ').some(x=>x===m||m.length>=4&&x.startsWith(m)))):[];
  if(directes.length&&!/^(sin carnet|sense permis|sense carnet|sin permiso|itv|movil|mobil)$/.test(original))return directes;
  return [...new Set([...opcions.flatMap(o=>o.files),...base])];
}
export function consell(r:Fet){
  const guia=guiaSct(r);
  if(guia)return guia.pregunta;
  if(r.lawId==='vel')return r.nota||'Comprova la categoria, la taxa i si hi ha reincidència. Els punts depenen de si cal permís.';
  for(const [, ,opcions] of temes)for(const [,p,detall] of opcions)if(p.test(text(r)))return detall;
  return r.nota||'Comprova el fet concret, el vehicle, el lloc i les possibles excepcions del precepte.';
}
