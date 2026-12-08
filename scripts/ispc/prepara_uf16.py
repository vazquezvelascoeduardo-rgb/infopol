"""Prepara i valida l'edició privada de la UF 1.6 sense escriure al servidor."""
from pathlib import Path
from collections import Counter
import hashlib
import json
import random
import re
import sys
import unicodedata

BASE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('C:/Users/edugu/Codex/Ampliacio_UF16')
TEMARI = Path('C:/Users/edugu/Downloads/1-6.pdf')
originals = json.loads((BASE / 'banc-abans.json').read_text(encoding='utf-8'))
document = json.loads((BASE / 'recull-abans.json').read_text(encoding='utf-8'))
sha = hashlib.sha256(TEMARI.read_bytes()).hexdigest()

def normal(text):
    return re.sub(r'\W', '', unicodedata.normalize('NFKC', text).casefold())

def llegir(nom, camps):
    files = [linia.split('|') for linia in (BASE / nom).read_text(encoding='utf-8').splitlines() if linia.strip()]
    assert all(len(f) == camps for f in files), nom
    return files

def posicions(n, llavor):
    valors = list(range(4)) * (n // 4)
    random.Random(llavor).shuffle(valors)
    return valors

def opcions(textos, posicio, llavor):
    incorrectes = textos[1:].copy()
    random.Random(llavor).shuffle(incorrectes)
    incorrectes.insert(posicio, textos[0])
    return incorrectes

plantilles = {int(f[0]): f[1:] for f in llegir('conversions.txt', 9)}
equivalents = {
    108: {1:65, 2:70, 4:67, 5:62, 6:69, 7:63, 9:66, 10:61, 12:64},
    109: {1:81, 3:75, 4:76, 5:78, 6:79, 8:80, 9:77},
    112: {2:119, 3:111, 4:114, 9:123, 11:118, 13:116},
}
pagines = {75:56, 76:56, 77:56, 78:56, 79:56, 80:56, 81:56, 111:69, 114:71, 116:70, 118:69, 123:70}
webs = {
    70: 'https://bcnroc.ajuntament.barcelona.cat/jspui/bitstream/11703/92121/1/19431.pdf',
    75: 'https://blog.congreso.es/clara-campoamor-una-mujer-adelantada-a-su-tiempo/',
    76: 'https://blog.congreso.es/clara-campoamor-una-mujer-adelantada-a-su-tiempo/',
    77: 'https://www.congreso.es/constitucion/ficheros/historicas/cons_1931.pdf',
    78: 'https://blog.congreso.es/clara-campoamor-una-mujer-adelantada-a-su-tiempo/',
    79: 'https://blog.congreso.es/clara-campoamor-una-mujer-adelantada-a-su-tiempo/',
    80: 'https://www.congreso.es/es/cem/docs12091927',
    81: 'https://eleccions.gencat.cat/es/informacio-electoral/resultats-IIRepublica/funcionament-particularitats-vot-femeni',
}
conversions = []
recull_modificat = 0
clau = posicions(44, 161207)
for antiga in originals:
    if len(antiga['options']) != 3:
        continue
    font, num = map(int, re.search(r'-f(\d+)-q(\d+)$', antiga['id']).groups())
    numero = num if font == 104 else equivalents[font][num]
    tema, pagina, text, correcta, b, c, d, explicacio = plantilles[numero]
    pagina = pagines.get(numero, int(pagina))
    index = len(conversions)
    referencia = f'InfoPol · Adaptació a 4 opcions · UF 1.6 · Tema {tema} · Temari ISPC 2026-2027, pàg. {pagina}'
    if numero in webs:
        referencia = f"InfoPol · Adaptació a 4 opcions · UF 1.6 · Annex de pràctica: {antiga['reference']} · Contrast: {webs[numero]}"
    nova = dict(antiga, text=text, options=opcions([correcta,b,c,d],clau[index],1600+index), correct=clau[index], explanation=explicacio, reference=referencia, reviewed=True)
    if numero not in webs:
        nova.update(source_hash=sha, source_page=pagina)
    conversions.append(nova)
    coincidencies = [q for q in document['questions'] if q['font']==font and q['num']==num]
    assert len(coincidencies) == 1, antiga['id']
    coincidencies[0].update(text=text, ops=list(zip('abcd',nova['options'])), nota=f"Adaptació InfoPol a quatre opcions (7-12-2026). Resposta: {'abcd'[nova['correct']]}. {explicacio} {referencia}")
    recull_modificat += 1

noves = []
temes = Counter()
clau = posicions(60, 612076)
textos_antics = {normal(q['text']) for q in originals}
for index, fila in enumerate(llegir('noves.txt', 8)):
    tema, pagina, text, correcta, b, c, d, explicacio = fila
    assert normal(text) not in textos_antics, text
    temes[tema] += 1
    referencia = f'InfoPol · Pràctica no oficial · UF 1.6 · Tema {tema} · Temari ISPC 2026-2027, pàg. {pagina}'
    nova = dict(id=f'ispc-1-6-ampliacio-20261207-t{tema}-q{temes[tema]:02}',topic_slug='ispc-1-6',text=text,options=opcions([correcta,b,c,d],clau[index],16600+index),correct=clau[index],reference=referencia,explanation=explicacio,source_hash=sha,source_page=int(pagina),reviewed=True)
    noves.append(nova)
    document['questions'].append(dict(font=1007,num=index+1,pag=int(pagina),text=text,ops=list(zip('abcd',nova['options'])),nota=f"Resposta: {'abcd'[nova['correct']]}. {explicacio} {referencia}"))

assert not any(f['id']==1007 for f in document['sources'])
document['sources'].append(dict(id=1007,name='InfoPol · UF 1.6 · 60 preguntes de pràctica no oficial · Temari 2026-2027 · 7-12-2026'))
assert len(conversions)==44 and recull_modificat==44 and len(noves)==60
assert dict(temes)=={'1':12,'2':12,'3':12,'4':12,'5':12}
assert len({normal(q['text']) for q in noves})==60
assert len({q['id'] for q in conversions+noves})==104
for q in conversions+noves:
    assert len(q['options'])==4 and len({normal(o) for o in q['options']})==4
    assert all(o.strip() for o in q['options']) and 0<=q['correct']<4
    assert q['explanation'] and q['reference'] and q['reviewed']
    assert '\ufffd' not in json.dumps(q,ensure_ascii=False)
    assert not any(re.search(r'\b(?:[abcd] i [abcd]|totes les anteriors|cap de les anteriors)\b',o,re.I) for o in q['options'])

paquet = dict(conversions=conversions,noves=noves,document=document)
(BASE/'publicacio.json').write_text(json.dumps(paquet,ensure_ascii=False,indent=2),encoding='utf-8')
resum = dict(conversions=len(conversions),noves=len(noves),temes=temes,clau_conversions=Counter(q['correct'] for q in conversions),clau_noves=Counter(q['correct'] for q in noves),total_previst=len(originals)+len(noves),quatre_opcions_previstes=sum(len(q['options'])==4 for q in originals)+104,temari_sha256=sha)
(BASE/'validacio.json').write_text(json.dumps(resum,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(resum,ensure_ascii=False))
