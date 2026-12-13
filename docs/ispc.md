# ISPC compartit amb l’app

## Neteja de la UF 1.6 · 10 de desembre de 2026

Revisades les 455 preguntes del banc. Retirades de la consulta pública autoritzada 70 entrades dependents de La punyalada, de la gravació Guerra Civil i fosses o de la lectura complementària Memòria històrica i dinàmiques locals. Es mantenen recuperables al servidor amb `reviewed=false`; la política existent les exclou tant a la web com a l'app. Total actiu: 385.

Corregides 116 preguntes: 108 enunciats amb omissions, concordances o redacció defectuosa, i 8 entrades amb correccions només a les opcions o explicacions. Es preserven els identificadors, l'ordre de les opcions i les claus de resposta. El recull també incorpora les correccions i exclou 80 entrades (les 70 anteriors i 10 relatives a la gravació d'Àngel Casals); queden 486 entrades de consulta. Netejats els blocs audiovisuals dels annexos mixtos i retirats cinc annexos de tasques/experts. El resum del temari no s'ha modificat.

Còpia prèvia, proposta exacta i registre privat a `C:/Users/edugu/Codex/Revisio_UF16_20261210/`. Validació de coincidència exacta del banc, recull i catàleg amb el servidor, més consulta amb rol autenticat autoritzat: 385 preguntes visibles i cap retirada accessible. La web actualitza el contingut en tornar a entrar; l'app renova la còpia local quan obre l'assignatura amb connexió. No cal publicar codi mòbil ni una actualització OTA per aquesta edició del banc.

## UF 1.6 · Història · 8 de desembre de 2026

Publicades 60 preguntes noves, 12 per cadascun dels cinc temes del dossier 2026-2027, i adaptades les 44 entrades amb tres alternatives a quatre. Es conserven els identificadors de les adaptacions i les altres 351 entrades. El banc té 455 preguntes: 277 amb quatre opcions i 178 de vertader/fals; cap amb tres opcions.

Les noves preguntes incorporen explicació, referència al temari i distractors de conceptes propers. Claus distribuïdes sense seqüència fixa: 15 de cada lletra a les noves i 11 a les adaptades. S'han corregit ambigüitats i errors d'importació en les adaptacions. Material de pràctica no oficial; dificultat editorial, encara no calibrada amb dades d'alumnes. No s'ha fet una auditoria integral de les entrades conservades ni s'han eliminat duplicats històrics.

El recull compartit també està actualitzat: 566 entrades i 23 fonts, amb l'annex intacte. Verificació posterior: coincidència exacta de les 104 entrades publicades i de les 351 preservades, recull i fonts coincidents, lectura de les 455 preguntes amb rol autenticat autoritzat i `node scripts/test-ispc.mjs` correcte. Actualització del banc compartit, sense canvi de codi de l'app ni necessitat d'OTA; cal tornar a obrir l'assignatura amb connexió.

Preparació: `scripts/ispc/prepara_uf16.py` i OCR local amb `scripts/ispc/ocr_uf16.cjs`. Entrades editorials, còpies prèvies, dossier, OCR i comprovants privats a `Codex/Ampliacio_UF16`, fora del repositori públic.

La web i l’app consulten les mateixes taules de Supabase: `ispc_topics`, `ispc_questions` i `ispc_documents`. Les importacions de contingut s’han de fer en aquest banc únic: no cal duplicar preguntes ni publicar una nova versió per actualitzar el banc.

L’entrada és `Tests → ISPC → Mòdul → Assignatura`. Els set mòduls segueixen el catàleg de l’app. Els reculls del mòdul 1 inclouen cerca, originals i annexos. Es mantenen l’autorització ISPC i les polítiques privades del servidor; cal entrar amb el mateix compte autoritzat.

Les persones autoritzades també tenen una entrada directa `ISPC` al menú principal d’escriptori i de mòbil, tant al mode Campus com al mode Operativa. Acadèmia i les seves pantalles Estudiar/Practicar/Repassar ofereixen el mateix accés. La visibilitat consulta `ispc_access` amb la sessió actual, sense llistes de correus al navegador; es revalida en recuperar el focus i cada 30 segons. El banc continua validant l’autorització al servidor.

Les opcions ISPC mantenen l’ordre original, també amb dues o tres alternatives. Les preguntes es barregen i les correccions mostren l’explicació, com a l’app. Les consultes administratives no bloquegen la càrrega del banc d’estudi.

Validació: `node scripts/test-ispc.mjs` i `npm run build`. Comprovació del servidor amb rol autenticat autoritzat: 26 assignatures, 6 reculls i 65 preguntes a la UF 2.1 el 5 de desembre de 2026.

## Revisió del banc del 5 de desembre de 2026

- UF 1.1: 60 preguntes originals afegides, 10 per tema, contrastades amb el temari 2026-2027. Total: 113 entrades. El recull incorpora la mateixa ampliació amb solucions.
- UF 2.1: revisades les 60 preguntes dels tres tests dels temes 2 i 3, amb distractors de conceptes propers, casos contextualitzats i explicacions dels matisos. Es conserven els identificadors i les 5 preguntes inicials: total 65. Cinc respostes correctes de cada lletra per test.
- Material de pràctica no oficial. Dificultat estimada editorialment, encara sense mesura d'encerts d'alumnes.
- Les dades i les entrades editorials no es publiquen en aquest repositori públic. Els scripts de preparació són a `scripts/ispc/`; requereixen els fitxers locals de treball i els temaris. Les còpies de les versions i els PDF són a les carpetes locals de Codex `Ampliacio_UF11` i `Tests_UF21_Temes_2_3`.
- Incidència prèvia pendent: la UF 1.1 conté qüestionaris administratius específics de les fonts 8-14, incloent duplicats. Aquesta ampliació no els elimina ni els reclassifica.

Les modificacions del banc són immediates en tornar a carregar les dades o iniciar un test nou. No requereixen una actualització binària ni una publicació OTA de l'app.

## UF 2.6 · Mediació · 7 de desembre de 2026

60 preguntes originals afegides al banc compartit: 12 per cadascun dels cinc temes del dossier 2026-2027. Tres tests locals de 20, amb quatre preguntes de cada tema i cinc respostes correctes de cada lletra per test. Es conserven les cinc entrades inicials: total 65. Casos i distractors de conceptes propers, explicació i pàgina del temari a cada pregunta. Dificultat editorial, no calibrada amb dades d'alumnes.

Referents locals de format: exàmens etiquetats 37a promoció i CFBP20/21, i qüestionaris de mediació d'ISPC-IOPOS.zip. No es dona per acreditada l'oficialitat dels fitxers. Les respostes antigues inconsistents amb el temari actual no s'han reproduït. Contrast de la pregunta normativa amb els articles 38 i 53 de la LO 2/1986 al BOE.

Preparació: `scripts/ispc/prepara_uf26.py`, entrada editorial privada `uf26_avancat.txt` exclosa de Git. Còpia prèvia, JSON, revisió i dos PDF locals a `Codex/Tests_UF26_Mediacio`. Validació: 60 coincidències exactes amb el servidor, cinc entrades anteriors intactes, lectura autoritzada de 65 preguntes, quatre opcions úniques per pregunta, distribució equilibrada de claus i comprovació del text i dels marges dels PDF. Les preguntes s'incorporen al banc de la UF; els tres tests fixos de 20 s'ofereixen als PDF.

Ampliació posterior de la UF 2.1: 30 preguntes addicionals (15 del tema 2 i 15 del tema 3), amb quatre alternatives, justificació i referència al temari 2026-2027. El banc passa a 95 preguntes: 90 dels temes 2 i 3 més les 5 inicials. Preparació amb `scripts/ispc/prepara_uf21_ampliacio30.py`; entrades editorials privades excloses de Git. Validació: 30 coincidències exactes entre el fitxer revisat i el servidor, absència de duplicats de text i lectura autoritzada de les 95 preguntes.

## Duplicats i repàs per UF · 13 de desembre de 2026

La revisió d'Història retira 179 còpies o formulacions equivalents amb `reviewed=false`: de 385 a 206 preguntes actives. Les 70 retirades en la neteja audiovisual es mantenen inactives. No s'alteren les opcions ni les claus dels representants conservats. Còpia prèvia i correspondències a `Codex/Revisio_duplicats_UF16_20261212`, fora del repositori públic. El recull documental conserva les fonts originals.

`questionIdentity.ts` evita repeticions per identificador, enunciat normalitzat i equivalències d'Història abans de limitar la sessió. Les equivalències també cobreixen còpies antigues descarregades. No es barregen les opcions ISPC.

Cada UF ofereix «Repassa les fallades». `ispc_review` comparteix els identificadors pendents entre web i app amb RLS de propietari i autorització ISPC. L'RPC amb `security invoker` només admet preguntes vigents de la UF i conserva la resposta més recent. Un encert resol la fallada; una pregunta en blanc no modifica el registre. No es poden recuperar fallades antigues que els clients no desaven.

`ispcReviewCore.ts` és idèntic als dos clients: persistència separada per compte, cua serialitzada per UF, sincronització al final del test i en obrir el repàs. Si falta xarxa, es conserva la cua local. El repàs només presenta preguntes retornades pel banc autoritzat actual. La web no desa enunciats; l'app utilitza la descàrrega ISPC existent.

Validació: `node scripts/test-ispc.mjs`, `node scripts/test-ispc-review.mjs` (també amb `../infopol-app`), `scripts/prova-ispc-repas.cjs` amb Playwright, build web i TypeScript/app. Prova transaccional del servidor: fallada → encert, cua antiga, lectura/escriptura entre comptes denegades i 206 preguntes visibles amb rol autoritzat. Les dades de prova es reverteixen.
