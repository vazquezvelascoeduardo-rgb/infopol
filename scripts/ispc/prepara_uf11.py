from pathlib import Path
import collections
import hashlib
import json
import random
import re
import unicodedata

BASE = Path('C:/Users/edugu/Codex/Ampliacio_UF11')
ORIGEN = Path(__file__).with_name('ampliacio_uf11.txt')
TEMARI = Path('C:/Users/edugu/Downloads/1-1.pdf')
# Correspondència revisada amb l'edició 2026-2027.
PAGINES = {7:7,11:11,13:13,17:17,18:19,20:21,21:22,25:26,28:29,29:30,30:31,31:32,32:33,33:34,40:41,41:42,43:44,46:47,49:50,54:55,55:56,57:58,58:59,59:60,60:61,71:73,72:74,73:75,74:77,75:78,76:79,78:81}
sha = hashlib.sha256(TEMARI.read_bytes()).hexdigest()
posicions = list(range(4)) * 15
random.Random(110612).shuffle(posicions)
files = []
recull = []
temes = collections.Counter()
for i, linia in enumerate(ORIGEN.read_text(encoding='utf-8').splitlines()):
    tema, pagina, text, correcta, b, c, d, explicacio = linia.split('|')
    pagina = str(PAGINES[int(pagina)])
    temes[tema] += 1
    opcions = [b, c, d]
    random.Random(i + 1100).shuffle(opcions)
    opcions.insert(posicions[i], correcta)
    referencia = f'InfoPol · Pràctica no oficial · UF 1.1 · Tema {tema} · Temari ISPC 2026-2027, pàg. {pagina}'
    files.append(dict(id=f'ispc-1-1-ampliacio-202612-t{tema}-q{temes[tema]:02}', topic_slug='ispc-1-1', text=text, options=opcions, correct=posicions[i], reference=referencia, explanation=explicacio, source_hash=sha, source_page=int(pagina), reviewed=True))
    recull.append(dict(font=1001, num=i+1, pag=int(pagina), text=text, ops=list(zip('abcd',opcions)), nota=f'Resposta: {"abcd"[posicions[i]]}. {explicacio} {referencia}'))

def normal(t):
    return re.sub(r'\W', '', unicodedata.normalize('NFKC', t).lower())

assert len(files) == 60 and set(temes.values()) == {10}
assert len({normal(q['text']) for q in files}) == 60
assert all(len(set(q['options'])) == 4 and len(q['options']) == 4 for q in files)
assert all('\ufffd' not in json.dumps(q, ensure_ascii=False) for q in files)
BASE.mkdir(exist_ok=True)
for nom, dades in [('preguntes.json',files),('recull.json',recull)]:
    (BASE/nom).write_text(json.dumps(dades,ensure_ascii=False,indent=2),encoding='utf-8')
resum = '# Ampliació UF 1.1 SSP\n\n60 preguntes originals de pràctica no oficial; 10 per cadascun dels 6 temes.\n\n'
resum += f'Font de contingut: {TEMARI.name}. SHA-256: {sha}.\n\n'
resum += 'Referents de format locals: examen_oficial_ssp_38a.pdf i CFBP 2024 examen SSP iOpos.pdf. Aquests fitxers no acrediten per si sols autenticitat oficial. No s’han copiat les preguntes.\n\n'
resum += 'Contrast normatiu: [LO 2/1986](https://www.boe.es/buscar/act.php?id=BOE-A-1986-6859), [Llei 4/2003](https://www.boe.es/buscar/act.php?id=BOE-A-2003-9620), [Estatut, art. 164](https://www.boe.es/buscar/act.php?id=BOE-A-2006-13087#a164).\n\n'
resum += 'Incidència prèvia detectada: el banc antic de 1.1 inclou 48 entrades de qüestionaris administratius específics (fonts 8–14), amb duplicats. No es modifiquen ni s’eliminen en aquesta ampliació.\n\n'
for i,q in enumerate(files,1):
    resum += f'## {i}. {q["text"]}\n\n' + '\n'.join(f'{l}) {o}' for l,o in zip('abcd',q['options'])) + f'\n\nResposta: {"abcd"[q["correct"]]}. {q["explanation"]}\n\n{q["reference"]}\n\n'
(BASE/'Revisio_UF11.md').write_text(resum,encoding='utf-8')
print(json.dumps({'preguntes':len(files),'temes':temes,'clau':dict(collections.Counter(q['correct'] for q in files))},ensure_ascii=False))
