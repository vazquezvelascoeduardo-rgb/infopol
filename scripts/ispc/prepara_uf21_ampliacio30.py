from pathlib import Path
import collections
import hashlib
import json
import random
import re
import unicodedata

BASE = Path('C:/Users/edugu/Codex/Tests_UF21_Temes_2_3')
ORIGEN = Path(__file__).with_name('uf21_ampliacio30.txt')
TEMARI = Path('C:/Users/edugu/Downloads/2-1.pdf')
sha = hashlib.sha256(TEMARI.read_bytes()).hexdigest()
posicions = list(range(4)) * 7 + [0, 2]
random.Random(213005).shuffle(posicions)
files = []
temes = collections.Counter()
for i, linia in enumerate(ORIGEN.read_text(encoding='utf-8').splitlines()):
    tema, pagina, text, correcta, b, c, d, explicacio = linia.split('|')
    temes[tema] += 1
    opcions = [b, c, d]
    random.Random(210030+i).shuffle(opcions)
    opcions.insert(posicions[i], correcta)
    files.append(dict(id=f'ispc-2-1-ampliacio30-202612-t{tema}-q{temes[tema]:02}',topic_slug='ispc-2-1',text=text,options=opcions,correct=posicions[i],explanation=explicacio,reference=f'InfoPol · Pràctica no oficial · Ampliació avançada de 30 preguntes · Tema {tema} · Temari ISPC 2026-2027, pàg. {pagina}',source_hash=sha,source_page=int(pagina),reviewed=True))

def normal(s):
    return re.sub(r'\W','',unicodedata.normalize('NFKC',s).lower())

anteriors = json.loads((BASE/'preguntes_revisio_avancada.json').read_text(encoding='utf-8'))
assert len(files) == len({q['id'] for q in files}) == 30
assert temes == {'2':15,'3':15}
assert len({normal(q['text']) for q in files}) == 30
assert not {normal(q['text']) for q in files} & {normal(q['text']) for q in anteriors}
assert all(len(q['options']) == len(set(q['options'])) == 4 and 0 <= q['correct'] < 4 for q in files)
assert all(16 <= q['source_page'] <= 34 and '\ufffd' not in json.dumps(q,ensure_ascii=False) for q in files)
(BASE/'preguntes_ampliacio30.json').write_text(json.dumps(files,ensure_ascii=False,indent=2),encoding='utf-8')
resum = '# UF 2.1: 30 preguntes addicionals\n\n15 preguntes del tema 2 i 15 del tema 3. Pràctica no oficial basada en el temari ISPC 2026-2027. Quatre opcions i una única resposta correcta per pregunta.\n\n'
resum += f'SHA-256 del temari: {sha}.\n\n'
for i,q in enumerate(files,1):
    resum += f'## {i}. {q["text"]}\n\n'+'\n'.join(f'{l}) {o}' for l,o in zip('abcd',q['options']))+f'\n\n**Resposta {"abcd"[q["correct"]]}:** {q["explanation"]}\n\n{q["reference"]}\n\n'
(BASE/'Ampliacio_30_preguntes.md').write_text(resum,encoding='utf-8')
print(json.dumps({'preguntes':len(files),'temes':temes,'distribucio':dict(collections.Counter(q['correct'] for q in files))},ensure_ascii=False))
