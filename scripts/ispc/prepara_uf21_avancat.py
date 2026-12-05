from pathlib import Path
import collections
import hashlib
import json
import random
from xml.sax.saxutils import escape

BASE = Path('C:/Users/edugu/Codex/Tests_UF21_Temes_2_3')
ORIGEN = Path(__file__).with_name('uf21_dificultat_alta.txt')
TEMARI = Path('C:/Users/edugu/Downloads/2-1.pdf')
sha = hashlib.sha256(TEMARI.read_bytes()).hexdigest()
anteriors = {q['id']:q for q in json.loads((BASE/'backup_banc_abans_revisio.json').read_text(encoding='utf-8'))}
posicions = {}
for test in range(1,4):
    seq = list(range(4))*5
    random.Random(2100+test).shuffle(seq)
    posicions[test] = seq
files = []
for linia in ORIGEN.read_text(encoding='utf-8').splitlines():
    test, num, pagina, text, correcta, b, c, d, explicacio = linia.split('|')
    test, num, pagina = int(test),int(num),int(pagina)
    clau = posicions[test][num-1]
    opcions = [b,c,d]
    random.Random(test*100+num).shuffle(opcions)
    opcions.insert(clau,correcta)
    identificador = f'ispc-2-1-temes23-t{test}-q{num:02}'
    assert identificador in anteriors
    files.append(dict(id=identificador,topic_slug='ispc-2-1',text=text,options=opcions,correct=clau,explanation=explicacio,reference=f'InfoPol · Pràctica no oficial · Revisió avançada · Test {test}, pregunta {num} · Temari ISPC 2026-2027, pàg. {pagina}',source_hash=sha,source_page=pagina,reviewed=True))

assert len(files)==len({q['id'] for q in files})==60
assert len({q['text'] for q in files})==60
assert all(len(q['options'])==len(set(q['options']))==4 for q in files)
assert all(q['options'] != anteriors[q['id']]['options'] for q in files)
assert all(q['explanation'] and '\ufffd' not in json.dumps(q,ensure_ascii=False) for q in files)
(BASE/'preguntes_revisio_avancada.json').write_text(json.dumps(files,ensure_ascii=False,indent=2),encoding='utf-8')
resum = '# Revisió avançada UF 2.1\n\n60 preguntes revisades en 3 tests de 20. Quatre opcions i una única resposta correcta. Pràctica no oficial, sense barem oficial atribuït.\n\n'
resum += f'Font de contingut: dossier ISPC 2026-2027, 2-1.pdf, SHA-256 {sha}.\n\n'
resum += 'Referents de construcció: qüestionaris locals 1-4 de la carpeta 2.1 d’ISPC-IOPOS.zip i examen de SSP 38a. S’han pres com a referència els distractors de conceptes propers, la modificació d’un component i l’aplicació a supòsits. No es dona per acreditada l’oficialitat dels fitxers locals.\n\n'
resum += 'Criteris: evitar distractors absurds; precisar el context; separar condicions necessàries i dades insuficients; diferenciar consulta, sol·licitud i autorització; justificar per què les alternatives no encaixen. La dificultat és una estimació editorial, pendent de dades d’encert reals.\n\n'
for q in files:
    resum += f'## {q["id"]}\n\n{q["text"]}\n\n'+'\n'.join(f'{l}) {o}' for l,o in zip('abcd',q['options']))+f'\n\n**Resposta {"abcd"[q["correct"]]}:** {q["explanation"]}\n\n{q["reference"]}\n\n'
(BASE/'Revisio_avancada.md').write_text(resum,encoding='utf-8')

if __name__ == '__main__':
    import sys
    print(json.dumps({'preguntes':len(files),'opcions_modificades':60,'claus_per_test':[dict(collections.Counter(q['correct'] for q in files[t*20:(t+1)*20])) for t in range(3)]},ensure_ascii=False))
    if '--pdf' not in sys.argv:
        raise SystemExit(0)
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, KeepTogether
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.colors import HexColor
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.lib.enums import TA_LEFT
    pdfmetrics.registerFont(TTFont('Arial','C:/Windows/Fonts/arial.ttf'))
    pdfmetrics.registerFont(TTFont('ArialBold','C:/Windows/Fonts/arialbd.ttf'))
    pdfmetrics.registerFontFamily('Arial',normal='Arial',bold='ArialBold')
    styles=getSampleStyleSheet()
    styles.add(ParagraphStyle(name='TitolIP',fontName='ArialBold',fontSize=22,leading=27,textColor=HexColor('#153d46'),spaceAfter=12))
    styles.add(ParagraphStyle(name='PreguntaIP',fontName='ArialBold',fontSize=10.4,leading=14,spaceAfter=6))
    styles.add(ParagraphStyle(name='TextIP',fontName='Arial',fontSize=10,leading=14,spaceAfter=4))
    styles.add(ParagraphStyle(name='RefIP',fontName='Arial',fontSize=8.5,leading=12,textColor=HexColor('#53666b'),spaceAfter=10))
    def p(text,style='TextIP'):return Paragraph(escape(text),styles[style])
    def peu(c,doc):
        c.setStrokeColor(HexColor('#dce6e6'));c.line(42,43,553,43)
        c.setFont('Arial',8);c.setFillColor(HexColor('#53666b'))
        c.drawString(42,29,'InfoPol | UF 2.1 | Pràctica no oficial | Revisió avançada')
        c.drawRightString(553,29,str(doc.page))
    for solucions,nom in [(False,'Tests_UF21_Revisio_avancada.pdf'),(True,'Solucions_UF21_Revisio_avancada.pdf')]:
        elements=[]
        for test in range(1,4):
            if test>1:elements.append(PageBreak())
            elements.extend([p(('Solucions' if solucions else 'Test')+f' {test} | UF 2.1','TitolIP'),p('Temes 2 i 3 · Dossier 2026-2027 · Revisió avançada','RefIP')])
            if not solucions:elements.extend([p('Trieu una única resposta per pregunta. Les alternatives poden compartir elements correctes: valoreu totes les condicions de l’enunciat.'),Spacer(1,10)])
            grup=files[(test-1)*20:test*20]
            if solucions:
                elements.extend([p('Clau: '+' · '.join(f'{i+1}{"abcd"[q["correct"]]}' for i,q in enumerate(grup))),Spacer(1,10)])
            for i,q in enumerate(grup,1):
                bloc=[p(f'{i}. {q["text"]}','PreguntaIP')]
                if solucions:
                    bloc.extend([p(f'Resposta {"abcd"[q["correct"]]}) {q["options"][q["correct"]]}'),p(q['explanation']),p(q['reference'],'RefIP')])
                else:
                    bloc += [p(f'{l}) {o}') for l,o in zip('abcd',q['options'])]
                bloc.append(Spacer(1,11))
                elements.append(KeepTogether(bloc))
            if not solucions:
                elements.extend([Spacer(1,12),p('Full de respostes','PreguntaIP'),p('    '.join(f'{i}: ____' for i in range(1,11))),p('    '.join(f'{i}: ____' for i in range(11,21)))])
        doc=SimpleDocTemplate(str(BASE/nom),pagesize=(595.28,841.89),leftMargin=42,rightMargin=42,topMargin=40,bottomMargin=58,title='UF 2.1 - Revisió avançada - '+('Solucions' if solucions else 'Tests'),author='InfoPol')
        doc.build(elements,onFirstPage=peu,onLaterPages=peu)
