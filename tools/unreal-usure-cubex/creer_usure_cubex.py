# Usure normale de la Cubex MRI 5200 dans Unreal (même rendu que pieces-3d et le jeu navigateur).
# À lancer dans l'éditeur Unreal (Outils > Exécuter un script Python), une fois les fichiers de ce dossier
# copiés dans C:\Unreal\PlancherMRI\Import\cubex-usure :
#   1. importe T_Bruit_Usure.png (bruit partagé, sans sRGB) ;
#   2. crée M_Usure_Cubex : nœud Custom (M_Usure_Cubex.hlsl) branché sur les UV 0 à 3 du maillage
#      (données d'usure du GLB : distances aux arêtes vives, hauteur au-dessus du sol, type, graisse, frottement),
#      la position et la normale locales avant le squelette, la normale monde ;
#   3. crée une instance par matériau de palette.json (couleur, rugosité, métal de pieces-3d) ;
#   4. si le maillage SK_Cubex_Devissage_Usure est déjà importé, lui assigne ces instances par nom d'emplacement.
# Le GLB SK_Cubex_Devissage_Usure.glb s'importe comme l'ancien SK_Cubex_Devissage (mêmes os, même séquence
# Devisser_Tige) ; à l'import, garder les UV en pleine précision (Use Full Precision UVs) : ce sont des mètres.
import json
import os
import unreal

DOSSIER_IMPORT = r"C:\Unreal\PlancherMRI\Import\cubex-usure"
DEST = "/Game/Cubex/Materiaux/Usure_Cubex"
SK = "/Game/Cubex/Cubex5200/Anim_Usure/SK_Cubex_Devissage_Usure"

at = unreal.AssetToolsHelpers.get_asset_tools()
mel = unreal.MaterialEditingLibrary
eal = unreal.EditorAssetLibrary


def importe_bruit():
    t = unreal.AssetImportTask()
    t.filename = os.path.join(DOSSIER_IMPORT, "T_Bruit_Usure.png")
    t.destination_path = DEST
    t.automated = True
    t.replace_existing = True
    t.save = True
    at.import_asset_tasks([t])
    tex = unreal.load_asset(DEST + "/T_Bruit_Usure")
    tex.set_editor_property("srgb", False)
    tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_VECTOR_DISPLACEMENTMAP)
    tex.set_editor_property("address_x", unreal.TextureAddress.TA_WRAP)
    tex.set_editor_property("address_y", unreal.TextureAddress.TA_WRAP)
    eal.save_asset(DEST + "/T_Bruit_Usure")
    return tex


def cree_materiau(tex):
    chemin = DEST + "/M_Usure_Cubex"
    if eal.does_asset_exist(chemin):
        eal.delete_asset(chemin)
    m = at.create_asset("M_Usure_Cubex", DEST, unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("used_with_skeletal_mesh", True)
    with open(os.path.join(DOSSIER_IMPORT, "M_Usure_Cubex.hlsl"), encoding="utf-8") as f:
        code = f.read()
    cu = mel.create_material_expression(m, unreal.MaterialExpressionCustom, -300, 0)
    cu.set_editor_property("code", code)
    cu.set_editor_property("output_type", unreal.CustomMaterialOutputType.CMOT_FLOAT3)
    cu.set_editor_property("description", "Usure Cubex")
    noms = ["Couleur", "Rug", "Met", "UV0", "UV1", "UV2", "UV3", "PL", "NL", "NWo", "Bruit"]
    entrees = []
    for n in noms:
        ci = unreal.CustomInput()
        ci.set_editor_property("input_name", n)
        entrees.append(ci)
    cu.set_editor_property("inputs", entrees)
    sorties = []
    for n in ["Rugosite", "Metal"]:
        co = unreal.CustomOutput()
        co.set_editor_property("output_name", n)
        co.set_editor_property("output_type", unreal.CustomMaterialOutputType.CMOT_FLOAT1)
        sorties.append(co)
    cu.set_editor_property("additional_outputs", sorties)

    y = -400
    def noeud(cls, **props):
        nonlocal y
        e = mel.create_material_expression(m, cls, -800, y)
        y += 110
        for k, v in props.items():
            e.set_editor_property(k, v)
        return e

    coul = noeud(unreal.MaterialExpressionVectorParameter, parameter_name="Couleur", default_value=unreal.LinearColor(0.45, 0.01, 0.01, 1))
    rug = noeud(unreal.MaterialExpressionScalarParameter, parameter_name="Rugosite", default_value=0.42)
    met = noeud(unreal.MaterialExpressionScalarParameter, parameter_name="Metal", default_value=0.0)
    uvs = [noeud(unreal.MaterialExpressionTextureCoordinate, coordinate_index=i) for i in range(4)]
    # Position et normale avant le squelette : disponibles seulement au vertex shader, on les fait passer
    # au pixel shader par un interpolateur (sinon le Custom ne compile pas et le matériau sort gris).
    pl = noeud(unreal.MaterialExpressionVertexInterpolator)
    mel.connect_material_expressions(noeud(unreal.MaterialExpressionPreSkinnedPosition), "", pl, "VS")
    nl = noeud(unreal.MaterialExpressionVertexInterpolator)
    mel.connect_material_expressions(noeud(unreal.MaterialExpressionPreSkinnedNormal), "", nl, "VS")
    nw = noeud(unreal.MaterialExpressionVertexNormalWS)
    bruit = noeud(unreal.MaterialExpressionTextureObjectParameter, parameter_name="Bruit", texture=tex)
    sources = [coul, rug, met] + uvs + [pl, nl, nw, bruit]
    for nom, src in zip(noms, sources):
        mel.connect_material_expressions(src, "", cu, nom)
    mel.connect_material_property(cu, "", unreal.MaterialProperty.MP_BASE_COLOR)
    mel.connect_material_property(cu, "Rugosite", unreal.MaterialProperty.MP_ROUGHNESS)
    mel.connect_material_property(cu, "Metal", unreal.MaterialProperty.MP_METALLIC)
    mel.recompile_material(m)
    eal.save_asset(chemin)
    return m


def cree_instances(m):
    with open(os.path.join(DOSSIER_IMPORT, "palette.json"), encoding="utf-8") as f:
        pal = json.load(f)
    mis = {}
    for nom, d in pal.items():
        n = "MI_Usure_" + nom.replace("-", "_")
        chemin = DEST + "/" + n
        mi = unreal.load_asset(chemin) if eal.does_asset_exist(chemin) else at.create_asset(n, DEST, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
        mel.set_material_instance_parent(mi, m)
        # Couleur ÷ 2, comme le jeu navigateur : le rouge reste foncé sous l'éclairage de mine.
        r, g, b = (c * 0.5 for c in d["couleur"])
        mel.set_material_instance_vector_parameter_value(mi, "Couleur", unreal.LinearColor(r, g, b, 1))
        mel.set_material_instance_scalar_parameter_value(mi, "Rugosite", d["rugosite"])
        mel.set_material_instance_scalar_parameter_value(mi, "Metal", d["metal"])
        eal.save_asset(chemin)
        mis[nom] = mi
    return mis


def assigne(mis):
    if not eal.does_asset_exist(SK):
        unreal.log_warning("SK_Cubex_Devissage_Usure pas encore importé : instances créées, assignation à faire après l'import.")
        return
    sk = unreal.load_asset(SK)
    mats = sk.get_editor_property("materials")
    n = 0
    for sm in mats:
        nom = str(sm.get_editor_property("material_slot_name"))
        if nom in mis:
            sm.set_editor_property("material_interface", mis[nom])
            n += 1
    sk.set_editor_property("materials", mats)
    eal.save_asset(SK)
    unreal.log("Usure Cubex : %d emplacements sur %d assignés" % (n, len(mats)))


tex = importe_bruit()
mat = cree_materiau(tex)
assigne(cree_instances(mat))
