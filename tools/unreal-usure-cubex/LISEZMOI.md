# Usure normale de la Cubex pour Unreal

Même rendu que pieces-3d (v92) et le jeu Chantier-Cubex-ITH (version 11) : peinture délavée, éclats aux arêtes
vives convexes (apprêt, acier nu, rouille), rayures, rouille légère, graisse près des pièces mobiles, boue grise
séchée en bas et sur les chenilles, poussière de roc.

- `SK_Cubex_Devissage_Usure.glb` (hors dépôt, trop gros : `node scripts/export-cubex-anim.mjs SK_Cubex_Devissage_Usure.glb --usure`) :
  même maillage, mêmes os et même séquence Devisser_Tige que SK_Cubex_Devissage, plus les données d'usure en UV
  (UV0 = distances aux arêtes a, b ; UV1 = distance c, hauteur au sol ; UV2 = type, graisse ; UV3 = frottement). Unités : mètres.
- `T_Bruit_Usure.png` : bruit partagé (`node scripts/export-bruit-usure.mjs T_Bruit_Usure.png`), à importer sans sRGB.
- `M_Usure_Cubex.hlsl` : code du nœud Custom (traduit de `src/viewer/usure-shader.js`).
- `palette.json` : couleur, rugosité, métal de chaque matériau (pieces-3d).
- `creer_usure_cubex.py` : crée M_Usure_Cubex et ses instances dans l'éditeur, et les assigne au maillage importé.

Dans Unreal : M_Usure_Cubex_v2 (ton 0,6, délavé 0,15, Couleur ÷ 2), en OverrideMaterials sur Cubex_Animee.

Import : SK_Cubex_Devissage_Usure.glb dans /Game/Cubex/Cubex5200/Anim_Usure, avec « Use Full Precision UVs ».
