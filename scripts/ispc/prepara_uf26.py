"""Prepara el banc privat de mediació i tres tests equilibrats."""
from pathlib import Path
import collections
import hashlib
import json
import random
import re
import unicodedata

BASE = Path('C:/Users/edugu/Codex/Tests_UF26_Mediacio')
ORIGEN = Path(__file__).with_name('uf26_avancat.txt')
TEMARI = Path('C:/Users/edugu/Downloads/2-6.pdf')
BASE.mkdir(parents=True, exist_ok=True)
sha = hashlib.sha256(TEMARI.read_bytes()).hexdigest()
temes = collections.defaultdict(list)
for linia in ORIGEN.read_text(encoding='utf-8').splitlines():
    tema, pagina, text, correcta, b, c, d, explicacio = linia.split('|')
    temes[int(tema)].append((int(pagina), text, correcta, b, c, d, explicacio))
assert set(temes) == set(range(1, 6))
assert all(len(grup) == 12 for grup in temes.values())
files = []
for test in range(1, 4):
    grup = [(tema, fila) for tema in range(1, 6) for fila in temes[tema][(test-1)*4:test*4]]
    random.Random(2600+test).shuffle(grup)
    claus = list(range(4))*5
    random.Random(26000+test).shuffle(claus)
    for num, (tema, fila) in enumerate(grup, 1):
        pagina, text, correcta, b, c, d, explicacio = fila
        opcions = [b, c, d]
        random.Random(test*100+num).shuffle(opcions)
        opcions.insert(claus[num-1], correcta)
        files.append(dict(id=f'ispc-2-6-avancat-202612-t{test}-q{num:02}', topic_slug='ispc-2-6', text=text, options=opcions, correct=claus[num-1], explanation=explicacio, reference=f'InfoPol · Pràctica no oficial · Test {test}, pregunta {num} · Tema {tema} · Temari ISPC 2026-2027, pàg. {pagina}', source_hash=sha, source_page=pagina, reviewed=True))

def normal(s):
    return re.sub(r'\W', '', unicodedata.normalize('NFKC', s).lower())

assert len(files) == len({q['id'] for q in files}) == 60
assert len({normal(q['text']) for q in files}) == 60
assert all(len(q['options']) == len({normal(o) for o in q['options']}) == 4 for q in files)
assert all(7 <= q['source_page'] <= 60 and '\ufffd' not in json.dumps(q, ensure_ascii=False) for q in files)
for t in range(3):
    assert collections.Counter(q['correct'] for q in files[t*20:(t+1)*20]) == {0:5,1:5,2:5,3:5}
(BASE/'preguntes_uf26.json').write_text(json.dumps(files, ensure_ascii=False, indent=2), encoding='utf-8')
resum = '# UF 2.6 · Mediació · Pràctica avançada\n\n60 preguntes originals, 12 per tema, distribuïdes en tres tests de 20 amb quatre preguntes de cada tema. Quatre opcions i una resposta correcta. Dificultat editorial, no calibrada amb dades d’alumnes.\n\n'
resum += f'Font de contingut: 2-6.pdf, ISPC 2026-2027, SHA-256 {sha}.\n\n'
resum += 'Referents locals de format: ISPC-IOPOS.zip, carpeta 2.6 Mediació: EXAMEN MEDIACIÓ 37A PROMOCIÓ.pdf; EXAMEN_CFBP21_3.2_RESOLUCIO_DE_CONFLICTES.pdf; Preguntas del examen de mediació 37º promoció CBFP.pdf; questionari_1_de_la_u.f_2.6.pdf. No s’acredita l’oficialitat dels fitxers. S’han creat enunciats i casos nous, sense transcriure els exàmens. Les discrepàncies antigues entre manifest i real s’han resolt amb les pàgines 32-33 del temari actual.\n\n'
resum += 'Contrast normatiu: https://www.boe.es/buscar/act.php?id=BOE-A-1986-6859 (articles 38 i 53, consulta 07/12/2026). No es formulen regles absolutes sobre confidencialitat ni sobre obligatorietat de MASC.\n\n'
for q in files:
    resum += f'## {q["id"]}\n\n{q["text"]}\n\n'+'\n'.join(f'{l}) {o}' for l,o in zip('abcd',q['options']))+f'\n\n**Resposta {"abcd"[q["correct"]]}:** {q["explanation"]}\n\n{q["reference"]}\n\n'
(BASE/'Revisio_UF26.md').write_text(resum, encoding='utf-8')
print(json.dumps({'preguntes':len(files), 'temes':{t:len(v) for t,v in temes.items()}, 'claus':dict(collections.Counter(q['correct'] for q in files))}, ensure_ascii=False))

if __name__ == '__main__':
    import sys
    if '--pdf' in sys.argv:
        # Reutilitza només la maquetació; el banc i les fonts són privats.
        from xml.sax.saxutils import escape
        plantilla = Path(__file__).with_name('prepara_uf21_avancat.py').read_text(encoding='utf-8')
        maquetacio = plantilla[plantilla.index('    from reportlab.platypus'):]
        import textwrap
        maquetacio = textwrap.dedent(maquetacio).replace('UF 2.1','UF 2.6').replace('UF21','UF26').replace('Temes 2 i 3','Temes 1 a 5')
        exec(compile(maquetacio, '<maquetacio-uf26>', 'exec'))
