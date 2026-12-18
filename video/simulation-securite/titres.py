#!/usr/bin/env python3
"""Titres de la vidéo explicative (fichier ASS pour ffmpeg/libass), d'après le journal des images du rendu.

Usage : python3 titres.py journal.json sortie.ass [fps] [intro_s]
Les images n du journal (comptées de 1) passent à t = intro + (n - 1) / fps dans la vidéo.
"""
import json
import sys

journal = []
for chemin in sys.argv[1].split(','):
    journal += json.load(open(chemin))
journal.sort(key=lambda j: j['n'])
SORTIE = sys.argv[2]
FPS = float(sys.argv[3]) if len(sys.argv) > 3 else 12.0
INTRO = float(sys.argv[4]) if len(sys.argv) > 4 else 2.5
FIN_CARTE = 3.5


# durée de chaque image (s) : champ d du journal (cadence variable), sinon 1 / fps
DUREE = {j['n']: j.get('d', 1 / FPS) for j in journal}
DEBUT = {}
_t = INTRO
for j in journal:
    DEBUT[j['n']] = _t
    _t += DUREE[j['n']]


def t_img(n):
    return DEBUT[n]


def t_fin_img(n):
    return DEBUT[n] + DUREE[n]


def hms(t):
    h = int(t // 3600)
    m = int(t % 3600 // 60)
    s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


# premières et dernières images de chaque plan (segment, quoi)
plans = {}
for j in journal:
    cle = (j['seg'], j['quoi'])
    a, b = plans.get(cle, (j['n'], j['n']))
    plans[cle] = (min(a, j['n']), max(b, j['n']))
n_fin = journal[-1]['n']
t_fin = t_fin_img(n_fin)  # fin des images du rendu

lignes = []  # (début, fin, style, texte)

# carte de début et de fin
lignes.append((0.0, INTRO, 'Carte', "{\\fs46\\b1}Foreuse au diamant STM-1500{\\b0}\\N{\\fs32}Sécurité de l'enceinte et récupération de la carotte"))
lignes.append((t_fin, t_fin + FIN_CARTE, 'Carte', "{\\fs40\\b1}Règle de l'enceinte{\\b0}\\N{\\fs30}Aucune fonction hydraulique (rotation, avance, treuil, mandrin, tête)\\Ntant que la porte est ouverte ou que quelqu'un est dans l'enceinte."))

# 1. étape 1 : temps de l'étape d'une image du segment 1 (k compté de 0) : 0,25 s + (k + 1) / fps
s1 = [j['n'] for j in journal if j['seg'] == 1]
if s1:
    n0 = s1[0]
    t_seg = lambda te: t_img(n0) + (te - 0.25 - DUREE[n0])  # temps vidéo où l'étape est à te
    debut, fin = t_img(s1[0]), t_fin_img(s1[-1])
    lignes.append((debut, fin, 'Section', '1. Mise en marche : sortie de l\'enceinte'))
    coupes = [
        (0.25, 3.6, 'Avant de démarrer, le foreur (driller) fait signe à l\'aide-foreur :\\N« Sors de l\'enceinte et ferme la porte. »'),
        (3.6, 11.5, 'L\'aide-foreur sort de l\'enceinte.\\NPorte ouverte, voyant rouge : aucune fonction hydraulique ne marche.'),
        (11.5, 15.1, 'Il ferme la porte et pousse le verrou\\Ndans le boîtier d\'interverrouillage (interlock).'),
        (15.1, 99, 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.\\NAlors seulement, le foreur démarre la rotation.'),
    ]
    for a, b, txt in coupes:
        ta, tb = max(debut, t_seg(a)), min(fin, t_seg(b))
        if tb > ta:
            lignes.append((ta, tb, 'Titre', txt))

# 2. coupe pendant le forage
if (2, 'forage') in plans:
    a, b = plans[(2, 'forage')]
    lignes.append((t_img(a), t_fin_img(b), 'Section', '2. Coupe du trou pendant le forage'))
    lignes.append((t_img(a), t_fin_img(b), 'Titre', 'La couronne (diamond bit) coupe le roc : la carotte (core)\\Nentre dans le tube intérieur (inner tube), qui ne tourne pas.'))

# 3. Séquence de la coupe
TXT = {
    'ch11': 'Fin de passe : le overshot descend dans les tiges (rods)\\Nau bout du câble du treuil (wireline).',
    'ch12': 'Le overshot accroche la lance (spearhead)\\Nde la tête du tube intérieur (inner tube).',
    'ch13': 'Il tire : les verrous (latches) se replient.\\NLe tube intérieur est libéré.',
    'ch14': 'Le treuil (winch) remonte le tube intérieur plein\\Navec la carotte (core).',
    'ch17': 'Un tube vide, poussé par l\'eau de la pompe,\\Narrive à la bague d\'appui (landing ring).',
    'ch18': 'Il se pose : la pression d\'eau monte d\'un coup,\\Nsigne qu\'il est en place.',
    'ch19': 'Ses verrous (latches) s\'ouvrent : le tube est verrouillé.\\NLe forage peut reprendre.',
}
s3 = [j['n'] for j in journal if j['seg'] == 3]
if s3:
    lignes.append((t_img(s3[0]), t_fin_img(s3[-1]), 'Section', '3. Récupération de la carotte au câble (wireline)'))
for cle, txt in TXT.items():
    if (3, cle) in plans:
        a, b = plans[(3, cle)]
        lignes.append((t_img(a), t_fin_img(b), 'Titre', txt))

entete = """[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Titre,DejaVu Sans,29,&H00FFFFFF,&H00FFFFFF,&H64161110,&H64161110,0,0,0,0,100,100,0,0,3,10,0,2,60,60,26,1
Style: Section,DejaVu Sans,21,&H00FFFFFF,&H00FFFFFF,&H5A161110,&H5A161110,1,0,0,0,100,100,0,0,3,7,0,7,22,22,18,1
Style: Carte,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&HFF000000,&H96000000,0,0,0,0,100,100,0,0,1,2,2,5,80,80,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
with open(SORTIE, 'w', encoding='utf-8') as f:
    f.write(entete)
    for a, b, style, txt in sorted(lignes):
        f.write(f"Dialogue: 0,{hms(a)},{hms(b)},{style},,0,0,0,,{txt}\n")
print(f"{len(lignes)} titres ; images {n_fin} ; durée {t_fin + FIN_CARTE:.1f} s")
