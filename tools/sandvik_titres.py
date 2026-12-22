#!/usr/bin/env python3
"""
Noms français des assemblages, des schémas et des pages des manuels de pièces Sandvik (DU311, DU311-TVK).

Usage : python3 tools/sandvik_titres.py du311 [du311-std …]   (récrit public/equipment/<id>/data.json)
Puis tools/build_atelier.py pour les fiches qui citent ces noms (entretien, données techniques).

La table est tools/sandvik_titres_fr.json (titre anglais du manuel → nom français). Quand le guide de l'utilisateur
DU311 en français nomme l'ensemble, c'est son mot (guide-mèche, rangée de soupapes, glissement, stabilisateur…) ;
sinon une traduction simple. Le mot anglais du chantier reste entre parenthèses (stinger, slip plate, booster), et le
titre du manuel reste dans « title » : le site l'écrit sous le nom français, et la recherche trouve les deux.
"""
import json
import os
import sys

TITRES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sandvik_titres_fr.json")))
LISTE = " — liste"


def en_francais(data):
    """Pose « titleFr » et les titres des pages ; rend les titres anglais sans traduction."""
    sans = []
    for x in [*data["assemblies"].values(), *data["documents"]]:
        if x["title"] not in TITRES:
            sans.append(x["title"])
        x["titleFr"] = TITRES.get(x["title"], x["title"])
    for page, titre in data["sheetTitles"].items():
        nom, liste = (titre[:-len(LISTE)], LISTE) if titre.endswith(LISTE) else (titre, "")
        data["sheetTitles"][page] = TITRES.get(nom, nom) + liste
    return sans


if __name__ == "__main__":
    for eid in sys.argv[1:]:
        chemin = f"public/equipment/{eid}/data.json"
        data = json.load(open(chemin))
        for titre in en_francais(data):
            print(f"{eid} : titre sans nom français « {titre} »", file=sys.stderr)
        with open(chemin, "w") as f:
            f.write(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
