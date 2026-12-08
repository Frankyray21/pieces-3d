#!/usr/bin/env python3
"""
Données d'atelier de la foreuse BTI LP12, unité MRI 4845 (public/equipment/lp12-4845/) :
systemes.json, donnees.json, entretien.json, consignes.json, schemas.json.

Le contenu est relevé à la main sur les pages des documents et tenu dans
tools/lp12/atelier_lp12.json ; ce script le vérifie contre data.json et le met
au format lu par le site (src/ui/features/*.js) :

- une valeur ou un point d'entretien qui cite une ligne de liste (« r » :
  « assemblage:repère ») est contrôlé (la ligne doit exister) et reçoit sa page :
  la page de liste où le numéro de pièce figure dans la couche texte du PDF
  (sinon la première page de l'assemblage) ;
- chaque page citée doit exister (P001 à P271) ;
- les 115 assemblages et les 5 documents doivent tous avoir un système.

Les bulles des dessins (bulles.json) sont produites à part : tools/lp12/bulles.py.

Usage : python3 -I tools/lp12/atelier.py
"""
import json
import re
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EQ = ROOT / 'public/equipment/lp12-4845'
SRC = json.load(open(Path(__file__).with_name('atelier_lp12.json')))
DATA = json.load(open(EQ / 'data.json'))
A = DATA['assemblies']
DOCS = {d['id']: d for d in DATA['documents']}
UP = Path('/root/.claude/uploads/1f47ca1f-d598-535c-a131-63a7403c210a')
ERR = []


def pdf_de(sheet):
    """PDF et page d'une feuille (voir la correspondance dans tools/lp12/bulles.py)."""
    n = int(sheet[1:])
    if 28 <= n <= 230:
        return UP / 'f1bed932-2011076-PM.pdf', n - 21
    if 4 <= n <= 13:
        return UP / '20b9660e-GA035_-_MANUEL_DE_PI_CES_REV-B.PDF', n - 3
    if 14 <= n <= 23:
        return UP / '32965e69-DR-0119-A-00001_-_PARTS_MANUAL_-_REV-B.pdf', n - 13
    if n in (24, 25):
        return UP / '1af173cf-96-200_11x17_2023-02-02.pdf', n - 23
    return None, None


@lru_cache(None)
def texte(sheet):
    pdf, n = pdf_de(sheet)
    if not pdf or not pdf.exists():
        return ''
    return subprocess.run(['pdftotext', '-f', str(n), '-l', str(n), str(pdf), '-'], capture_output=True, text=True).stdout


def ligne(ref):
    """Ligne « P083:72 » de data.json : (assemblage, [repère, numéro, qté, désignation, extras])."""
    aid, r = ref.split(':', 1)
    a = A.get(aid)
    row = next((p for p in (a or {}).get('parts', []) if str(p[0]) == r), None)
    if row is None:
        ERR.append(f'ligne introuvable : {ref}')
    return aid, row


def page_de(ref):
    """Page de liste où figure le numéro de pièce de la ligne (sinon la première page de l'assemblage)."""
    aid, row = ligne(ref)
    sheets = A.get(aid, {}).get('sheets', [aid])
    pn = (row or [None, ''])[1]
    if pn:
        for s in sheets:
            if re.search(r'(?<![\w-])' + re.escape(pn) + r'(?![\w-])', texte(s)):
                return s
    return sheets[1] if len(sheets) > 1 and 28 <= int(aid[1:]) <= 230 else sheets[0]


def page_ok(p):
    for s in [p] if isinstance(p, str) else p:
        if not re.fullmatch(r'P\d{3}', s) or not 1 <= int(s[1:]) <= DATA['document']['sheets']:
            ERR.append(f'page invalide : {s}')


def ecrire(nom, obj):
    (EQ / f'{nom}.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n')


# ---------------------------------------------------------------- systèmes
def systemes():
    s = SRC['systemes']
    of = {}
    for sid, ids in s['assemblages'].items():
        for i in ids:
            if i in of:
                ERR.append(f'{i} classé deux fois')
            of[i] = sid
    manque = sorted(set(A) - set(of)) + sorted(set(DOCS) - set(s['documents']))
    if manque:
        ERR.append('sans système : ' + ' '.join(manque))
    for i in of:
        if i not in A:
            ERR.append(f'assemblage inconnu : {i}')
    ids = {x['id'] for x in s['liste']}
    for v in list(of.values()) + list(s['documents'].values()):
        if v not in ids:
            ERR.append(f'système inconnu : {v}')
    out = {'note': s['note'], 'systemes': s['liste'],
           'assemblages': {k: of[k] for k in sorted(of)}, 'documents': s['documents']}
    ecrire('systemes', out)
    return len(of), len(s['documents'])


# ---------------------------------------------------------------- données techniques
def donnees():
    d = SRC['donnees']
    n = 0
    groupes = []
    for g in d['groupes']:
        g = json.loads(json.dumps(g))
        for t in g['tableaux']:
            for l in t['lignes']:
                r = l.pop('r', None)
                if r:
                    aid, row = ligne(r)
                    if 'p' not in l:
                        l['p'] = page_de(r)
                    if row is not None and 'n' not in l:
                        l['n'] = f"{aid}, réf. {row[0]}" + (f" · {row[3]}" if row[3] else '')
                if 'p' not in l:
                    ERR.append(f"valeur sans page : {l['l']}")
                else:
                    page_ok(l['p'])
                n += 1
        if g.get('asm') and g['asm'] not in A:
            ERR.append(f"assemblage inconnu : {g['asm']}")
        groupes.append(g)
    for k in d['cles']:
        page_ok(k['p'])
    ecrire('donnees', {'equipement': 'lp12-4845', 'note': d['note'], 'cles': d['cles'], 'groupes': groupes})
    return n


# ---------------------------------------------------------------- entretien
def entretien():
    e = SRC['entretien']
    pts = []
    for p in e['points']:
        refs = p['r']
        aid = refs[0].split(':')[0]
        pages = []
        for s in [A[aid]['sheets'][0]] + [page_de(r) for r in refs] + p.get('pages_plus', []):
            if s not in pages:
                pages.append(s)
        for s in pages:
            page_ok(s)
        rows = [ligne(r)[1] for r in refs]
        src = 'Liste ' + ', '.join(f"{r.split(':')[0]} réf. {r.split(':')[1]}" for r in refs)
        pts.append({
            'id': p['id'], 'type': p['type'], 'titre': p['titre'], 'lieu': p['lieu'], 'assemblage': aid,
            'pages': pages, 'source': src,
            'marqueurs': [{'assemblage': r.split(':')[0], 'repere': r.split(':')[1]} for r, row in zip(refs, rows) if row is not None],
        })
    ecrire('entretien', {'titre': e['titre'], 'note': e['note'], 'renvoi': e['renvoi'], 'points': pts})
    return len(pts)


# ---------------------------------------------------------------- consignes
def consignes():
    c = SRC['consignes']
    owner = {}
    for aid, a in A.items():
        for s in a.get('sheets', []):
            owner.setdefault(s, ('asm', aid))
    for did, dd in DOCS.items():
        for s in dd.get('sheets', []):
            owner.setdefault(s, ('doc', did))
    out = []
    for x in c['liste']:
        page_ok(x['sheet'])
        typ, asm = ('doc', x['doc']) if x.get('doc') else owner.get(x['sheet'], (None, None))
        if not asm:
            ERR.append(f"planche sans propriétaire : {x['sheet']}")
            continue
        refs = {str(p[0]) for p in (A[asm]['parts'] if typ == 'asm' else [])}
        for it in x.get('items', []):
            if it not in refs:
                ERR.append(f"repère {it} absent de {asm} ({x['sheet']})")
        b = x['box']
        out.append({'id': f"{x['sheet']}-{round(b[0] * 1000)}-{round(b[1] * 1000)}", 'kind': x['kind'], 'asm': asm, 'type': typ,
                    'sheet': x['sheet'], 'box': b, 'en': x['en'], 'fr': x['fr'],
                    **({'items': x['items']} if x.get('items') else {})})
    ecrire('consignes', {'note': c['note'], 'consignes': out})
    return len(out)


# ---------------------------------------------------------------- schémas
def schemas():
    s = SRC['schemas']
    docs = SRC['systemes']['documents']
    for k, v in s['planches'].items():
        page_ok(k)
        if v['doc'] not in DOCS and v['doc'] not in A:
            ERR.append(f"schéma inconnu : {v['doc']}")
        elif v['doc'] in DOCS and k not in DOCS[v['doc']]['sheets']:
            ERR.append(f"{k} n'est pas une feuille de {v['doc']}")
    ecrire('schemas', {'note': s['note'], 'circuits': s['circuits'], 'documents': docs, 'planches': s['planches'], 'composants': {}})
    return len(s['planches'])


def main():
    na, nd = systemes()
    nv = donnees()
    ne = entretien()
    nc = consignes()
    ns = schemas()
    print(f'systemes : {na} assemblages, {nd} documents ; donnees : {nv} valeurs ; entretien : {ne} points ; '
          f'consignes : {nc} ; schemas : {ns} planches', file=sys.stderr)
    if ERR:
        print('\n'.join('ERREUR ' + e for e in ERR), file=sys.stderr)
        sys.exit(1)


main()
