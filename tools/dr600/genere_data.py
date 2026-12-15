# Écrit public/equipment/dr600-mu/data.json : fiche de la foreuse DR Fabrication DR600-MU (modèle DR-MU-108-20).
#
# Sources (reçues du client le 2026-12-15) :
#   - « DR600-MU-108-20 Manuel de pièces » (27 pages) : listes et dessins ;
#   - « Manuel d'opération et maintenance - DR600-MU-108-20 » (116 pages) : caractéristiques, pressions, intervalles.
# Les tableaux du manuel de pièces sont des images (aucune couche texte) : les listes ci-dessous ont été transcrites
# à la main, planche par planche, sur des agrandissements. Les descriptions restent celles du manuel (en anglais).
# Colonnes d'une ligne : repère, numéro de pièce, quantité, description, options (link, same, note, no3d…).
# Usage : python3 tools/dr600/genere_data.py
import json, os

ID = 'dr600-mu'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'equipment', ID, 'data.json')


def L(ref, pn, qty, desc, **extra):
    row = [str(ref), pn, qty, desc]
    if extra:
        row.append(extra)
    return row


SHEETS = {
    'P001': 'Couverture (vue de la foreuse en position de transport)',
    'P002': 'Composants principaux',
    'P003': 'Compartiment moteur',
    'P004': 'Pompe à eau',
    'P005': 'Buggy',
    'P006': 'Réducteur de roue Brevini CTD2100.1/CF-D/00 — éclaté 10/5457',
    'P007': 'Réducteur de roue Brevini — liste 1/4',
    'P008': 'Réducteur de roue Brevini — liste 2/4',
    'P009': 'Réducteur de roue Brevini — liste 3/4',
    'P010': 'Réducteur de roue Brevini — liste 4/4',
    'P011': 'Kit de pneus',
    'P012': 'Jack de coin',
    'P013': 'Hoods (capots)',
    'P014': 'Table de rotation supérieure',
    'P015': 'Table de rotation inférieure',
    'P016': 'Mât',
    'P017': 'Kit de poulie',
    'P018': 'XHS unité de rotation',
    'P019': '12HH Chuck Boyles (mandrin)',
    'P020': '12HH Clamp Boyles (serre-tiges)',
    'P021': 'Transmission deux vitesses 101A005 — caractéristiques',
    'P022': 'Transmission deux vitesses — coupe (Torque-Hub T2A5C43S)',
    'P023': 'Transmission deux vitesses — liste',
    'P024': 'Wireline 900M (treuil de câble)',
    'P025': 'Screw assembly (vis d\'enroulement)',
    'P026': 'Système de tilt',
    'P027': 'Support d\'écran et manette',
}

A = {}

A['P002'] = dict(
    title='DR600-MU — main components', titleFr='Foreuse DR600-MU : composants principaux', pn='DR-MU-108-20', sheets=['P002', 'P001'],
    parts=[
        L('A', 'PA076', 1, 'Motor Compartment', link='P003'),
        L('B', 'FA001', 1, 'Drill Frame', link='P005'),
        L('C', 'GA002', 1, 'Superior Rotation Table', link='P014', note='La page 14 donne GA013 à la table de rotation supérieure (repère 1) ; GA002 désigne ici l\'ensemble.'),
        L('D', 'GA007', 1, 'Inferior Rotation Table', link='P015'),
        L('F', 'MA021', 1, 'Drill Mast - 102"', link='P016'),
        L('G', 'FA020', 1, 'Frame Hood', link='P013', note='Détail à la page 13 (« Hoods ») : cadre FP0082 et capots gauches et droits (repères 1 à 5).'),
        L('H', 'FA021', 1, 'Slide Table Hood', same='G', note='Détail à la page 13 (« Hoods »), repères 6 à 11 ; en 3D, les deux capots forment l\'assemblage de la page 13.'),
        L('I', 'TCA002', 1, 'Touch-Screen & Stand', link='P027'),
        L('J', 'GA010', 1, 'Tilt System', link='P026'),
        L('T', 'FA006', 1, 'Towing Attachment'),
    ],
    note='Liste de la page 2 : les repères E et K à S n\'existent pas. Vue 3D : la foreuse en position de transport, comme sur la couverture (page 1) : '
         'mât couché vers l\'avant sur la table, tête et serre-tiges en porte-à-faux devant les roues avant. Le timon de remorquage FA006 (T) n\'a pas de '
         'page ; il est dessiné accroché à l\'arrière, comme sur la figure de la section 3.2 du manuel d\'opération. Couleur : jaune, comme sur les photos '
         'du manuel d\'opération (le manuel de pièces est en noir et blanc). Cotes d\'ensemble estimées sur la couverture à partir du mât de 102 po et '
         'du pneu 7.00-15 : le manuel n\'a aucun plan d\'encombrement.',
)

A['P003'] = dict(
    title='Motor compartment', titleFr='Compartiment moteur PA076', pn='PA076', sheets=['P003'],
    parts=[
        L(1, 'PA076', 1, 'Motor Compartment'),
        L(2, '3H50TIC', 1, 'Diesel Engine (HATZ)'),
        L(3, '', 1, 'Electric motor (100 HP)'),
        L(4, 'PA007', 1, 'Water reservoir'),
        L(5, 'PA082', 1, 'Tool Box'),
        L(6, 'SBV6-12S-JE', 1, 'Air cooler'),
        L(7, '', 1, '24V Electrical Panel'),
        L(8, '', 1, '600V Electrical Panel'),
        L(9, 'HA-045', 1, 'Bell housing'),
        L(10, 'PP0026', 1, 'Upper Right Panel'),
        L(11, 'PP0025', 1, 'Centre Right Panel'),
        L(12, 'PP0024', 1, 'Lower Right Panel'),
        L(13, 'PP0020', 1, 'Upper Left Panel #1'),
        L(14, 'PP0022', 1, 'Upper Left Panel #2'),
        L(15, 'PP0019', 1, 'Lower Left Panel'),
        L(16, '1-1/4', 2, 'Eye Bolt', note='La colonne « Part Number » porte la grandeur (1-1/4), pas un numéro.'),
        L(17, '3007887', 2, 'Pintle hook'),
        L(18, '79517 40W', 3, 'Travelling Lights'),
        L(19, 'A-060', 1, 'Water Feeder'),
        L(20, '', 6, 'Hex bolt 1/2-13 x 1-1/4'),
        L(21, 'M318', 1, '12V Battery Case'),
        L(22, '31-110S', 1, '12V Battery'),
        L(23, '', 1, 'Strobe Light (2 Colours)'),
        L(24, 'KF40', 1, 'Pratissoli Water Pump', link='P004'),
        L(25, 'HA-028', 1, 'Hydraulic Motor - Water Pump', same='24', note='Monté avec la pompe : voir la page 4 (pompe à eau), repère 1.'),
        L(26, 'PA037-REX', 1, 'Water Pump Support'),
        L(27, 'PP0325', 1, 'Powerpack Support Plate'),
        L(28, 'PP0376', 1, 'Diesel Engine Support'),
        L(29, 'PA028', 2, 'Battery Supports'),
        L(30, '', 1, '600V Plug'),
        L(32, 'PP0125', 1, 'Travelling Light Cover'),
        L(33, 'PP0042', 2, 'Bumper'),
        L(34, 'PA069', 1, 'Support Bracket (Right)'),
        L(35, 'PA055-G', 1, 'Support Bracket (Left)'),
        L(36, 'HB-047', 1, 'Hydrostatic Pump'),
        L(37, 'HB-044', 1, 'Hydraulic Pump'),
        L(38, 'HA-020', 1, 'Hydraulic Pump', note='Pompe auxiliaire entraînée par le moteur diesel (manuel d\'opération, sections 1 et 3.3).'),
        L(39, 'C1F005PES-NQ5', 1, 'Transformer 600V à 120V'),
        L(40, 'PA048', 1, 'Coupling Kit'),
        L(41, 'PP0210', 1, 'Coupling Guard'),
        L(42, 'PP0244', 1, 'Screen Support'),
        L(43, 'PP0338', 1, 'Spacer - Support Bracket'),
        L(44, 'PP0347', 1, 'Rear Panel'),
    ],
    note='Le repère 31 n\'existe ni dans la liste ni sur le dessin. Les repères 3, 7, 8, 20, 23 et 30 n\'ont pas de numéro de pièce dans le manuel. '
         'La pompe à eau (24) et son moteur hydraulique (25) sont détaillés à la page 4.',
)

A['P004'] = dict(
    title='Water pump', titleFr='Pompe à eau (Pratissoli KF40)', pn='KF40', sheets=['P004'],
    parts=[
        L(1, 'HA-028', 1, 'Rexroth Hydraulic Motor'),
        L(2, '18179941', 1, 'Coupling - 5016 x 1-1/4 x 5/16'),
        L(3, '622183', 1, 'Coupling Chain'),
        L(4, '18179943', 1, 'Coupling - 5016 x 40MM x 12MM'),
        L(5, 'KF40', 1, 'Pratissoli Water Pump'),
    ],
    note='Le support PA037-REX et le garde d\'accouplement PP0210 sont des lignes du compartiment moteur (page 3, repères 26 et 41).',
)

A['P005'] = dict(
    title='Buggy', titleFr='Buggy (châssis FA001, roues et pattes)', pn='FA001', sheets=['P005'],
    parts=[
        L(1, 'FA001', 1, 'Drill Frame'),
        L(2, 'HB-018', 1, 'Slew drive'),
        L(3, 'FP0053', 1, 'Storage Lid'),
        L(4, 'FA008', 2, 'Rear Jack Support'),
        L(5, 'FA023', 2, 'Left Fender'),
        L(6, 'FA024', 2, 'Right Fender'),
        L(7, 'FA009', 4, 'Corner Jack', link='P012'),
        L(8, 'FA015', 2, 'Front Jack Support'),
        L(9, 'CTD2100.1/CF-D/00', 4, 'Wheel Gear Box', link='P006'),
        L(10, 'HT C 250 C4 M10 DB002', 4, 'Hydraulic Motor'),
        L(11, 'FP0121', 2, 'Wheel Chock Bracket'),
        L('12-A', 'FA030 w/tire', 4, 'Exterior Wheel Kit', note='Jante extérieure et pneu : détail à la page 11 (kit de pneus), repères 12-01 et 12-02.'),
        L('12-B', 'FA031 w/tire', 4, 'Interior Wheel Kit', note='Jante intérieure et pneu : détail à la page 11 (kit de pneus), repères 12-01 et 12-03.'),
        L(13, 'FP0029', 1, 'Acces Panel'),
        L(14, 'FA003', 1, 'Fuel reservoir'),
        L(15, 'HBJ-024', 1, 'Hydraulic Motor', note='Moteur du slew drive de la table (« TABLE ROTATE »).'),
    ],
    note='Propulsion (manuel d\'opération, section 3.1) : quatre réducteurs planétaires Brevini à frein intégré, un moteur hydraulique par roue, '
         'côtés gauche et droit indépendants. Quatre pattes de coin hydrauliques HB-014 (avant) et HB-015 (arrière).',
)

A['P006'] = dict(
    title='Brevini track drive unit CTD2100.1/CF-D/00 (PP99)', titleFr='Réducteur de roue Brevini CTD2100.1/CF-D/00', pn='CTD2100.1/CF-D/00',
    sheets=['P006', 'P007', 'P008', 'P009', 'P010'],
    parts=[
        L('A', '13/4044', 1, 'REDUCTION EM1020', note='Note du manuel : « DISINNESTAB. » (débrayable).'),
        L('B', '08/4080', 1, 'REDUCTION EM1045-4 SAT.'),
        L('B1', '09/4080', 1, 'REDUCTION EM1045-4 SAT.', note='Note du manuel : « X 1°R. I=7-9 ».'),
        L(1, '3814851000K', 1, 'SPINDLE (fusée)'),
        L(3, '3822701000K', 1, 'HUB (moyeu)'),
        L(4, '37968246400', 1, 'COVER (couvercle)'),
        L(5, '363A582000K', 1, 'SPACER (entretoise, demi-bagues appariées)'),
        L(6, '35318224000', 1, 'COVER (couvercle)'),
        L(7, '3613363000K', 1, 'THRUST WASHER (butée)'),
        L(8, '31734330300', 1, 'SHAFT (arbre)'),
        L(9, '3652202000K', 1, 'LOCK NUT M135x2 (frette)'),
        L(10, '363A593000K', 1, 'SPACER (entretoise)'),
        L(12, '3690654000K', 1, 'PIN (goupille)'),
        L(15, '38924330000', 1, 'PISTON'),
        L(16, '3799782000K', 1, 'GEARCASE HALF (support)'),
        L(17, '36710640000', 12, 'SPRING (ressort de frein)'),
        L(19, '36703740000', 1, 'SPRING (ressort)'),
        L(20, '41579000000', 1, 'FACE SEAL GNL5525-BV (joint frontal)'),
        L(21, '42223800SET', 2, 'BEARING JP 14049/010SET-RIGHT (roulement)', note='140x195x29. Repères 21L et 21R sur le dessin.'),
        L(23, '41233300000', 1, 'O-RING 2-246'),
        L(24, '41232400000', 1, 'O-RING 2-240'),
        L(25, '41233300800', 1, 'ANTI-EXTRUS. RING 8-246'),
        L(26, '43210400000', 1, 'CIRCLIP "I" Ø127 UNI 7437'),
        L(27, '43103500000', 1, 'CIRCLIP "E" Ø32 UNI 7435'),
        L(28, '41232400800', 1, 'ANTI-EXTRUS. RING 8-240'),
        L(31, '43320700000', 1, 'RETAINING RING BR 205 (anneau-butée)', note='(INA)'),
        L(33, '43814200000', 2, 'SPRING PIN Ø3x12 UNI 6873 (goupille élastique)'),
        L(34, '43208200100', 1, 'CIRCLIP "I" J 90x3K DIN984'),
        L(36, '45210200000', 1, 'PRESSURE PLUG — END COVER VK 28x7-STEFA (bouchon)'),
        L(37, '46105000000', 3, 'SCREW M 6x12 8G UNI 5739'),
        L(40, '45205300000', 2, 'EXPANSION PLUG MB 700-060'),
        L(41, '41248300000', 1, 'O-RING 2-363'),
        L(42, '45102400000', 2, 'PLUG G3/8" DIN 908'),
        L(43, '41726800000', 1, 'PLUG Ø11,5 (bouchon protège-filet)'),
        L(44, '41201700000', 1, 'O-RING 2-011'),
        L(45, '41213800000', 1, 'O-RING 2-126'),
        L(48, '41700300100', 2, 'WASHER DIN7603-A 17x23 - Al'),
        L(49, '38910630000', 7, 'STEEL DISC (disque en acier)'),
        L(50, '3892693000K', 6, 'BRONZE DISC (disque en bronze)'),
        L(59, '41220900000', 1, 'O-RING 2-170'),
        L(64, '3174782000K', 1, 'SHAFT (arbre de frein U.)'),
        L(66, '363A563000K', 1, 'SPACER (anneau de centrage)', note='UNIV.'),
        L(69, '41219100000', 1, 'O-RING 2-158', note='UNIV.'),
        L(70, '41232500000', 1, 'O-RING 2-241'),
        L(103, '42119300000', 2, 'BEARING 16012 DIN 625 (roulement)'),
        L(108, '3690664000K', 1, 'PIN Ø 8x33 (goupille)', note='I=7,25-9,33'),
        L(109, '43208500000', 1, 'CIRCLIP "I" Ø95 UNI 7437'),
        L(110, '31740230300', 1, 'SHAFT (arbre)', note='i=7,25-9,33 : variante de l\'arbre 8 selon le rapport.'),
    ],
    note='Documents Brevini repris dans le manuel : éclaté 10/5457 (page 6) et liste « Distinta base componenti » en quatre feuilles (pages 7 à 10), '
         'type CTD2100.1/CF-D/00 (PP99), « réducteur translation ». Descriptions en anglais et en français de la liste (quadrilingue). Vidange après '
         'les 100 premières heures puis aux 1000 heures (manuel d\'opération, section 3.1.1).',
)

A['P011'] = dict(
    title='Tire kit', titleFr='Kit de pneus (roue jumelée)', pn='FA030 / FA031', sheets=['P011'],
    parts=[
        L('12-01', 'FP0111', 2, 'ORCA Tire 7.00-15/5.50'),
        L('12-02', 'FA030 w/out tire', 1, 'Exterior Rim'),
        L('12-03', 'FA031 w/out tire', 1, 'Interior Rim'),
    ],
    note='Une roue jumelée : kit extérieur 12-A (jante 12-02 et pneu) et kit intérieur 12-B (jante 12-03 et pneu) de la page 5.',
)

A['P012'] = dict(
    title='Corner jack', titleFr='Jack de coin FA009', pn='FA009', sheets=['P012'],
    parts=[
        L('07-01', 'HB-014 & HB-015', 1, 'Corner Jack', note='HB-014 : vérins avant ; HB-015 : vérins arrière (manuel d\'opération, section 3.3).'),
        L('07-02', 'FA010', 1, 'Corner Jack Footing'),
        L('07-03', '', 4, 'Hex Bolt 3/4-10 x 2-1/4', note='Désignation écrite dans la colonne « Part Number » du manuel.'),
        L('07-04', '', 4, 'Flat Washer 3/4', note='Désignation écrite dans la colonne « Part Number » du manuel.'),
        L('07-05', '', 4, 'Hex Nut 3/4-10', note='Désignation écrite dans la colonne « Part Number » du manuel.'),
    ],
)

A['P013'] = dict(
    title='Hoods', titleFr='Capots (frame hood FA020 et slide table hood FA021)', pn='FA020 / FA021', sheets=['P013'],
    parts=[
        L(1, 'FP0082', 1, 'Hood Frame'),
        L(2, 'FP0080', 1, 'Left Hood #1'),
        L(3, 'FP0116', 1, 'Left Hood #2'),
        L(4, 'FP0089', 1, 'Right Hood #1'),
        L(5, 'FP0117', 1, 'Right Hood #2'),
        L(6, 'FA028', 1, 'Slide Plate Hood #1'),
        L(7, 'FP0122', 1, 'Slide Plate Hood #2'),
        L(8, 'FP0113', 1, 'Slide Plate Hood #3'),
        L(9, 'GP0063', 1, 'Slide Plate Hood Frame'),
        L(10, 'GP0096', 1, 'Rear Slide Plate Hood'),
        L(11, 'FP0126', 1, 'Hood Back Plate'),
    ],
    note='La page réunit les deux capots de la page 2 : capot du châssis FA020 (repère G) et capot de la table coulissante FA021 (repère H).',
)

A['P014'] = dict(
    title='Superior rotation table', titleFr='Table de rotation supérieure', pn='GA013', sheets=['P014'],
    parts=[
        L(1, 'GA013', 1, 'SUPERIOR ROTATION TABLE', note='GA002 à la page 2 (repère C).'),
        L(2, 'GP0061', 4, 'SUPERIOR WEAR PLATE'),
        L(3, 'GP0016', 2, 'WEAR PLATE SUPPORT - RIGHT'),
        L(4, 'GP0045', 2, 'WEAR PLATE SUPPORT - LEFT'),
        L(5, 'GP0006', 2, 'LATERAL WEAR PLATE - LEFT'),
        L(6, 'GP0006', 2, 'LATERAL WEAR PLATE - RIGHT'),
        L(7, 'GP0005', 4, 'INFERIOR WEAR PLATE'),
        L(8, 'GP0017', 2, 'ROD FIXTURE ATTACHMENT'),
    ],
    note='Table coulissante (« slide table ») : elle glisse sur la table inférieure par ses plaques d\'usure. Les plaques latérales gauches et '
         'droites (repères 5 et 6) portent le même numéro GP0006 dans le manuel.',
)

A['P015'] = dict(
    title='Inferior rotation table', titleFr='Table de rotation inférieure', pn='GA007', sheets=['P015'],
    parts=[
        L(1, 'GA007', 1, 'INFERIOR ROTATION TABLE'),
        L(2, 'GP0007', 2, 'ROD FIXTURE ATTACHMENT'),
        L(3, 'GP0057', 4, 'SUPERIOR WEAR PLATE - INFERIOR TABLE'),
        L(4, 'GP0104', 2, 'SHORT FIXTURE ARMS'),
        L(5, 'GP0108', 2, 'LONG FIXTURE ARMS (NOT INCLUDED)', note='« Not included » : bras longs non fournis ; dessinés sur la page 15, à côté de la table.'),
    ],
    note='Posée sur le slew drive HB-018 du châssis (page 5, repère 2), qui la fait pivoter (« TABLE ROTATE »).',
)

A['P016'] = dict(
    title='Mast', titleFr='Mât de 102 po MA021', pn='MA021', sheets=['P016'],
    parts=[
        L(1, 'MA021', 1, 'Drilling Mast'),
        L(2, 'MA061', 1, 'Pulley Kit', link='P017'),
        L(3, 'HF-026', 1, 'Feed Cylinder'),
        L(4, 'MA029', 1, 'Rotation Unit', link='P018'),
        L(5, '55-1500', 1, 'Rod Clamp', link='P020'),
        L(6, '55-4000', 1, 'Rod Clamp Base'),
        L(7, 'HF-011', 1, 'Mast Extension Cylinder'),
        L(8, 'MA019', 1, 'Feed Cylinder Pin'),
        L(9, 'MP0007', 6, 'Clamp'),
        L(10, '206-100', 1, 'Wireline Hoist', link='P024'),
        L(11, 'GA011', 1, 'Mast Holding Unit'),
        L(12, 'MA023', 1, 'Drilling Table'),
        L(13, 'MA022', 2, 'Teflon Stopper'),
        L(14, 'MP0036', 1, 'Retaining Plate'),
        L(15, 'MP0037', 2, 'Teflon Wear Pads'),
        L(16, 'MP0053', 2, 'Teflon Supports'),
        L(17, '55-0083', 1, 'Rod Clamp Base Pin'),
        L(18, 'GA015', 1, 'Hose Clamp'),
        L(19, 'MP0215', 2, 'Extension Cylinder Pin'),
    ],
    note='Le mât glisse dans son assise (mast holding unit GA011) par le vérin d\'extension HF-011 ; l\'unité de rotation avance sur le mât par le '
         'vérin d\'avance HF-026, de 40 po de course (manuel d\'opération, section 6.8.6). La base du serre-tiges 55-4000 n\'a pas de page dans ce '
         'manuel : même numéro que sur la DR1500-U, dont le plan coté sert ici.',
)

A['P017'] = dict(
    title='Pulley kit', titleFr='Kit de poulie MA061', pn='MA061', sheets=['P017'],
    parts=[
        L(1, 'MP0298', 2, 'Flat Washer 1-3/4"'),
        L(2, '1411148', 2, 'Single Row Ball Bearing'),
        L(3, 'MP0028', 1, 'Large Pulley'),
        L(4, '', 2, 'Hex Nut 3/4"'),
        L(5, '', 2, 'Hex Nut 1/2"'),
        L(6, '', 1, 'Wide Flat Washer 3/4"'),
        L(7, '', 1, 'Flat Washer 3/4"'),
        L(8, 'MP0059', 1, 'Large Pulley Pin'),
        L(9, '', 2, 'Hex Bolt 1/2" x 1-1/4"'),
        L(10, 'MA061', 1, 'Pulley Housing Unit'),
        L(11, 'MP0374', 1, 'Spring'),
        L(12, 'MP0362', 1, 'Pivot Pin'),
        L(13, 'MP0360', 1, 'Wide Pulley Pin'),
        L(14, 'MP0299', 2, 'Flat Washer 1"'),
        L(15, '1411123', 2, 'Single Row Ball Bearing'),
        L(16, 'MP0367', 1, 'Wide Pulley'),
        L(17, 'MP0375', 1, 'Spring Adjuster Bolt'),
    ],
)

A['P018'] = dict(
    title='XHS rotation unit', titleFr='Unité de rotation XHS MA029', pn='MA029', sheets=['P018'],
    parts=[
        L(1, '', 6, 'Hex Socket Head Cap Screw 5/16"-18 UNC 1-1/2"'),
        L(2, 'MP0234', 1, 'Retaining Cap'),
        L(3, '91-118', 1, 'Spindle Bushing (B-ROD)'),
        L(4, 'MP0235', 1, 'Lock Ring'),
        L(5, '', 9, 'Set Screw Cup Point 5/8"-11 x 1/2"'),
        L(6, 'MP0238', 1, 'Tightening Ring'),
        L(7, 'MP0237', 1, 'Push Ring'),
        L(8, '', 7, 'Hex Bolt 1/2"-13'),
        L(9, '', 8, 'Lock Washer 1/2"'),
        L(10, 'MP0241', 1, 'Upper Seal Sleeve'),
        L(11, 'S140160130TC', 2, 'Oil Seal'),
        L(12, 'MP0233', 1, 'Upper Bearing Cage'),
        L(13, '23024 C3', 1, 'Spherical Roller Bearing'),
        L(14, 'MP0242', 1, 'Sleeve'),
        L(15, 'AS568-242', 2, 'O-Ring'),
        L(16, 'MP0243', 2, 'Key'),
        L(17, '', 1, 'Drive Chain (80-2)'),
        L(18, '96-123', 1, 'Drive Sprocket'),
        L(19, '', 2, 'Hex Bolt 3/4-10 x 1-3/4"'),
        L(20, 'HF-052', 1, 'Hydraulic Rotary Motor', note='Rexroth à cylindrée variable de 80 cm³ (manuel d\'opération, section 9.6.5).'),
        L(21, '', 4, 'Hex Bolt 3/4-10'),
        L(22, '18483483', 1, 'Transmission Fairfield', link='P021'),
        L(23, '', 7, 'Hex Socket Head Cap Screw 1/2"-13 UNC x 1"'),
        L(24, 'MP0244', 1, 'Transmission Cover'),
        L(25, '6016 C3', 1, 'Single Row Ball Bearing'),
        L(26, '96-124', 1, 'Drive Spindle'),
        L(27, '6213 C3', 1, 'Single Row Ball Bearing'),
        L(28, 'MP0229', 1, 'Pump Cover'),
        L(29, '', 8, 'Lock Washer 3/8"'),
        L(30, '', 8, 'Hex Bolt 3/8-16 UNC x 1-1/4'),
        L(31, 'MGG2-0016-BB1A3', 1, 'Lubrication Pump'),
        L(32, '', 4, 'Lock Washer 5/16'),
        L(33, '', 4, 'Hex Bolt, 5/16-18 x 3/4-.075S'),
        L(34, 'HF-075', 1, 'Filter Unit 20um'),
        L(35, 'SMPF015E20BTUBO', 1, 'Filter Element', note='Élément du filtre HF-075 (repère 34), à changer aux 250 heures (manuel d\'opération, section 9.6.4.1).'),
        L(36, 'BK3-12-SAE-1123', 1, 'Manual Selector Valve'),
        L(37, 'MP0240', 1, 'Spindle'),
        L(38, 'MP0227', 1, 'Adaptor Cover'),
        L(39, 'MP0245', 1, 'Sleeve'),
        L(40, '3222M', 1, 'Angular Contact Ball Bearing Double-Row'),
        L(41, 'GARLOCK_53X3062', 2, 'Radial Shaft Seal'),
        L(42, 'MP0230', 1, 'Chuck Adaptor Cover'),
        L(43, 'MP0239', 1, 'Lower Seal Sleeve'),
        L(44, '55-1000-XHS', 1, 'Rotary Chuck', link='P019'),
        L(45, 'MNA059', 1, 'Rotation Sensor Support #2'),
        L(46, 'EF-053', 1, 'Rotation Sensor (RPM)'),
        L(47, 'MA018-A', 1, 'Rotation Sensor Support'),
        L(49, '', 8, 'Hex Socket Head Cap Screw, 1/2-13 UNC x 3"'),
        L(50, 'UMW-002-001', 1, 'Hydraulic Motor Adapter'),
    ],
    note='Le repère 48 n\'existe pas dans la liste. Le carter de la tête n\'a pas de ligne : il est dessiné sur la page 18 sans repère. Environ '
         '8 litres d\'huile selon l\'œil de niveau ; circuit de lubrification à pompe (31) et filtre (34) (manuel d\'opération, section 9.6).',
)

A['P019'] = dict(
    title='12HH chuck Boyles', titleFr='Mandrin Boyles 12HH (55-1000-XHS)', pn='55-1000-XHS', sheets=['P019'],
    parts=[
        L(1, '14-0801', 10, 'HEX NUT 1/2"-13 UNC'),
        L(2, '16-081508', 3, 'HEX BOLT, 1/2-13 UNC X 1-1/2'),
        L(3, '16-082258', 9, 'HEX BOLT, 1/2-13 UNC X 2-1/4"'),
        L(4, '16-084508', 10, 'HEX BOLT, 1/2-13 UNC X 4-1/2" X 1-1/4"'),
        L(5, '16-086508', 6, 'HEX BOLT, 1/2-13 X 6-1/2"'),
        L(6, '16-088008', 3, 'HEX BOLT, 1/2-13 X 8"'),
        L(7, '16-161508', 3, 'HEX BOLT, 3/4-10 UNC X 1-1/2'),
        L(8, '55-0001', 1, 'ACTUATOR SLEEVE'),
        L(9, '55-0003', 1, 'TOP CAP HOLDER'),
        L(10, '55-0004', 1, 'TOP CAP ADAPTOR'),
        L(11, '55-0005', 1, 'CHUCK BOWL'),
        L(12, '55-0006', 1, 'CHUCK HOUSING'),
        L(13, '55-0007', 1, 'CYLINDER'),
        L(14, '55-0008', 1, 'CHUCK ADAPTOR'),
        L(15, '55-0009', 1, 'BACK UP RING'),
        L(16, '55-0010', 1, 'PISTON'),
        L(17, '55-0011', 3, 'TOP SPACER'),
        L(18, '55-0012', 9, 'BOTTOM SPACER'),
        L(19, '55-0013', 1, 'KEY LOCKING SPRING'),
        L(20, '55-0014', 1, 'RETAINING RING'),
        L(21, '55-0015', 3, 'KEY'),
        L(22, '55-0016', 9, 'CR RADIAL SHAFT SEAL'),
        L(23, '55-0019', 1, 'U-CUP SEAL (10 X 0.350)'),
        L(24, '55-0018', 1, 'WEAR RING (0.125 X 8.5)'),
        L(25, '55-0017', 1, 'U-CUP SEAL (8.75 X 0.280)'),
        L(26, '55-0020', 1, 'WEAR RING (0.125 X 10)'),
        L(27, '55-0021', 1, 'V-RING'),
        L(28, '55-0023', 18, 'SPRING'),
        L(29, '55-0024', 1, 'THRUST BEARING'),
        L(30, '55-0025', 1, 'GREASE FITTING, STRAIGHT, 1/4-28 UNF'),
        L(31, '55-0027', 4, 'SLOTTED SPRING PIN, 3/8 X 1-3/4'),
    ],
    note='Mêmes pièces Boyles 12HH (numéros 55-xxxx) que le mandrin de la DR1500-U : la 3D en reprend la géométrie. Le jeu de mâchoires (« jaw '
         'set ») et la bague de mandrin (« chuck bushing ») sont dessinés sur la page 19 sans ligne dans la liste : ils dépendent du calibre des '
         'tiges. Mâchoires normalement fermées, ouvertes par une pression de 1500 psi au plus (manuel d\'opération, section 9.6.3).',
)

A['P020'] = dict(
    title='12HH clamp Boyles', titleFr='Serre-tiges Boyles 12HH (55-1500)', pn='55-1500', sheets=['P020'],
    parts=[
        L(1, '16-081258', 2, 'HEX BOLT, 1/2-13 UNC x 1-1/4"'),
        L(2, '16-161508', 3, 'HEX BOLT, 3/4-10 UNC x 1-1/2"'),
        L(3, '16-082258', 9, 'HEX BOLT, 1/2-13 UNC x 2-1/4"'),
        L(4, '16-088008', 3, 'HEX BOLT, 1/2-13 UNC x 8"'),
        L(5, '16-086508', 6, 'HEX BOLT, 1/2-13 UNC x 6-1/2"'),
        L(6, '16A-021008', 4, 'HEX SOCKET HEAD CAP SCREW, 5/16-18 UNC x 1"'),
        L(7, '16A-082008', 9, 'HEX SOCKET HEAD CAP SCREW, 1/2-13 UNC x 2"'),
        L(8, '16A-084008', 9, 'HEX SOCKET HEAD CAP SCREW, 1/2-13 UNC x 4"'),
        L(9, '55-0003', 1, 'TOP CAP HOLDER'),
        L(10, '55-0004', 1, 'TOP CAP ADAPTOR'),
        L(11, '55-0005', 1, 'CHUCK BOWL'),
        L(12, '55-0011', 3, 'TOP SPACER'),
        L(13, '55-0012', 9, 'BOTTOM SPACER'),
        L(14, '55-0016', 9, 'CR - RADIAL SHAFT SEAL'),
        L(15, '55-0019', 1, 'U-CUP SEAL'),
        L(16, '55-0018', 1, 'WEAR RING'),
        L(17, '55-0017', 1, 'U-CUP SEAL'),
        L(18, '55-0020', 1, 'WEAR RING'),
        L(19, '55-0023', 18, 'SPRING'),
        L(20, '55-0025', 1, 'GREASE FITTING, STRAIGHT, 1/4-28 UNF'),
        L(22, '55-0040', 1, 'ROD CLAMP HOUSING'),
        L(23, '55-0041', 1, 'CLAMP CYLINDER'),
        L(24, '55-0042', 1, 'PISTON'),
        L(25, '55-0043', 1, 'BUSHING RETAINER'),
        L(26, '55-0044', 1, 'CYLINDER CAP'),
        L(27, '55-0045', 2, 'BUSHING'),
        L(28, '55-0055', 1, 'O-RING'),
        L(29, '55-0056', 1, 'O-RING'),
        L(30, '55-0057', 1, 'O-RING'),
        L(31, '2501-0604', 1, '90° M-JIC / NM-NPT ADAPTER'),
        L(32, 'LW 0.3125', 4, 'LOCK WASHER 5/16'),
        L(33, 'LW 0.5', 9, 'SPRING LOCK WASHER, 1/2"'),
        L(34, '04-5100-354', 1, 'EXTERNAL SNAP RING'),
        L(35, '15-6018-2RS', 1, 'SINGLE ROW BALL BEARING'),
        L(36, '55-0029', 1, 'WEAR BUSHING SUPPORT PLATE'),
    ],
    note='Le repère 21 n\'existe pas dans la liste. Mêmes pièces Boyles 12HH que le serre-tiges de la DR1500-U (dont la plaque support 55-0029 et '
         'son roulement) : la 3D en reprend la géométrie. Mâchoires (« jaw set »), bague de mandrin et bague de guidage (« guide bushing ») sont '
         'dessinées sans ligne : elles dépendent du calibre des tiges.',
)

A['P021'] = dict(
    title='Two speed transmission 101A005', titleFr='Transmission deux vitesses Fairfield 101A005', pn='101A005', sheets=['P022', 'P021', 'P023'],
    parts=[
        L('1D', 'T2500601', 1, 'HOUSING'),
        L('1C', 'T2500B02', 1, 'BRG, BALL (9110K)'),
        L('1B', 'T2501302', 1, 'SEAL, LIP (21736, 2.188)'),
        L('1F', '910051', 1, 'RET, RING-INT (3.156, MIN0315)'),
        L('1E', '910065', 1, 'RET, RING-EXT (1.969, 5100196)'),
        L('1G', '9913018', 2, 'PLUG, PLASTIC (#P28B, .250 NPT)'),
        L('1A', 'T2500104', 1, 'SHAFT, OUTPUT'),
        L('2D', 'T2200102', 3, 'SHAFT, PLANET'),
        L('2B', 'T2200302', 12, 'WASHER, THRUST (.721, .060)'),
        L('2C', 'T2200802', 63, 'BRG, NEEDLE (M2383, .1249, .990)'),
        L('3P', 'T2400301', 2, 'WASHER, THRUST (1.890, .1245)'),
        L('3A', 'T2401403', 1, 'SHIFTING PISTON'),
        L('3J', 'T2401404', 1, 'SHIFTING COLLAR'),
        L('3L', 'T2401501', 1, 'SPRING (2.12, 3.62)'),
        L('3B', 'T2500804', 1, 'BRG, BALL (9115K)'),
        L('3C', '910071', 2, 'RET, RING-INT (4.500, N5000450)'),
        L('3D', '910072', 2, 'RET, RING-EXT (2.938, 5100293)'),
        L('3M', '910073', 2, 'RET, RING-INT (2.500, IN250)'),
        L('2F', '920015', 3, 'PIN, ROLL (.156, .625)'),
        L('3E', '940014', 1, 'O-RING (-252, 5.234, .139)'),
        L('3F', '940015', 1, 'O-RING (-253, 5.359, .139)'),
        L('3G', '940016', 1, 'O-RING (-360, 5.850, .210)'),
        L('3H', '940017', 1, 'O-RING, BACK-UP (-253, 5.39, .103)'),
        L('3Q', '940059', 1, 'O-RING, BACK-UP (-252, 5.268, .118)'),
        L('2G', 'T1200301', 2, 'WASHER, THRUST (1.757, .0615)'),
        L('5', 'T2100003', 1, 'GEAR, SUN'),
        L('3K', 'T2100202', 1, 'SHIFTING COLLAR'),
        L('2A', 'T2200503', 1, 'CARRIER'),
        L('2E', 'T2300002', 3, 'GEAR, PLANET'),
        L('4', 'T2500003', 1, 'GEAR, RING'),
        L('3N', '910036', 1, 'RET, RING-EXT (1.875, XAN187)'),
        L('11', 'T2200304', 1, 'WASHER, THRUST (2.132, .0615)'),
        L('7', '901202', 1, 'PLATE, ID "INDIA"'),
        L('8', '930301', 2, 'SCREW, DRIVE (#2, .188)'),
        L('6', '930508', 12, 'BOLT, SKT-UNC (.375 -16, 4.47)'),
        L('9', '940018', 1, 'O-RING (-165, 6.487, .103)'),
        L('10', '950102', 3, 'PIPE PLUG, MAGN-NPTF (.250 - 18)'),
        L('13', 'T2200306', 1, 'WASHER, THRUST (2.007, .1245)'),
        L('12', 'T2500401', 1, 'COVER, INPUT'),
        L('15', '1940002', 1, 'O-RING (-164, 6.237, .103)'),
        L('14', '930110', 4, 'BOLT, HEX-UNC (.375 -16, 1.75 GR8)'),
        L('16', '960008', 4, 'Washer lock (.387, .094)'),
    ],
    note='Documents Fairfield (Torque-Hub) repris dans le manuel, dans l\'ordre du manuel : fiche technique (page 21), coupe d\'assemblage '
         'T2A5C43S (page 22) et liste (page 23) ; la liste suit l\'ordre du manuel. Réduction 3,46:1, couple d\'entrée continu 2 500 lb·po '
         '(282 N·m), sortie SAE « D » 13 dents 8/16, entrée SAE « C » 14 dents 12/24, environ 85 lb (38 kg), 23 oz d\'huile 90 EP. Pression de '
         'changement de vitesse : 250 psi au plus sur la fiche ; le manuel d\'opération (section 9.6.4) demande de ne pas dépasser 500 psi, le '
         'circuit étant protégé à 400 psi. Couple de serrage des boulons 6 et 14 : 45 à 47 lb·pi.',
)

A['P024'] = dict(
    title='Wireline 900M', titleFr='Treuil de câble Wireline 900M (206-100)', pn='206-100', sheets=['P024'],
    parts=[
        L(1, 'C2948', 1, 'Top Guard'),
        L(2, 'C3020', 1, 'Bottom Guard'),
        L(3, 'C2873', 1, 'Side Plate-1'),
        L(4, 'C2874', 1, 'Side Plate-2'),
        L(5, 'C3687', 1, 'Side Guard'),
        L(6, 'C2927', 1, 'Ancher Plate'),
        L(7, 'C2944', 1, 'Side Cover'),
        L(8, 'C3399', 1, 'Screw Assembly', link='P025'),
        L(9, '', 8, 'Hex Bolt 1/2-13 x 1-1/4'),
        L(10, 'MFC 2', 2, 'Flange Bearing'),
        L(11, 'B2049', 1, 'Tension Device'),
        L(12, '40BS14', 1, 'Sprocket Gear'),
        L(13, 'C2986', 1, 'Motor Mount'),
        L(14, 'EF-053', 1, 'Rotation Sensor'),
        L(15, 'C3065', 1, 'Sensor Ring'),
        L(16, 'C2919', 1, 'Sprocket'),
        L(17, '1/2 x 1-1/4', 1, 'Socket Head Shoulder Screw', note='La colonne « Part No. » porte la grandeur (1/2 x 1-1/4), pas un numéro.'),
        L(18, '', 12, 'Hex Bolt 1/2-13 x 1-1/4'),
        L(19, 'FW 0.375', 8, 'Washer 3/8'),
        L(20, '9657K338', 1, 'Steel Compression Spring'),
        L(21, 'C2869', 1, 'Drum'),
        L(22, 'C2906', 1, 'Washer'),
        L(23, 'C2908', 4, 'Restraint Shaft'),
        L(24, '97395A525', 2, 'Dowel Pin (3/8 x 1-1/4)'),
        L(25, 'HF-029', 1, 'Hydraulic Motor'),
        L(26, 'C2882', 1, 'Hand Wheel'),
        L(27, '06510002', 1, 'Sprocket Wheel Set'),
        L(28, 'C3563', 1, 'Linatex'),
        L(29, 'C3681', 1, 'Top Guard-2'),
        L(30, '97395A511', 1, 'Dowel Pin (5/16 x 2)'),
        L(31, 'C4222', 1, 'Drive Chain'),
    ],
    note='Titre de la page : « Wireline 900M » ; la liste du mât (page 16, repère 10) le nomme « Wireline Hoist 206-100 ». Les deux lignes de '
         'boulons 1/2-13 x 1-1/4 (repères 9 et 18) sont distinctes dans le manuel.',
)

A['P025'] = dict(
    title='Screw assembly', titleFr='Vis d\'enroulement du treuil C3399', pn='C3399', sheets=['P025'],
    parts=[
        L(1, '', 2, 'Hex Bolt 3/8-16 x 1'),
        L(2, '91259A726', 4, 'Alloy Steel Shoulder Screw (1/2 x 3-1/2, 3/8-16)'),
        L(3, '3/8', 2, 'Nylock Nut', note='La colonne « Part No. » porte la grandeur (3/8), pas un numéro.'),
        L(4, 'N5000-200', 2, 'Internal Snap Ring 2"'),
        L(5, 'C1748', 2, 'Bushing'),
        L(6, '6006', 2, 'Single Row Ball Bearing'),
        L(7, 'N5000-175', 1, 'Internal Snap Ring 1-3/4"'),
        L(8, 'C2934', 1, 'Bushing'),
        L(9, 'C3417', 1, 'Cap'),
        L(10, 'C3400', 1, 'Follower'),
        L(11, 'C2868', 1, 'Endless Screw'),
        L(12, 'C2907', 1, 'Shaft'),
        L('13-A', '206-013H', 2, 'Horiztonal Guide Roller, 2.000" OD', note='Orthographe du manuel (« Horiztonal »).'),
        L('13-B', '206-013V', 2, 'Vertical Guide Roller, 1.000" OD'),
        L(15, 'C3644', 1, 'Support Bar'),
        L(16, 'C3183', 1, 'Guide Frame'),
        L(17, 'C2886', 1, 'Screw Housing Unit'),
        L(18, '', 2, 'Hex Bolt 5/16-18 x 1-1/4'),
        L(19, '', 8, 'Hex Bolt 3/8-16 x 1-3/4'),
        L(20, 'C2903', 1, 'Screw and Guide Attachment-1'),
        L(21, 'C2904', 1, 'Screw and Guide Attachment-2'),
        L(22, 'C3605', 2, 'Washer'),
        L(23, 'C2906', 1, 'Washer'),
    ],
    note='Le repère 14 n\'existe pas dans la liste ; les rouleaux de guidage sont détaillés en 13-A et 13-B dans le médaillon de la page 25.',
)

A['P026'] = dict(
    title='Tilt system', titleFr='Système de tilt GA010', pn='GA010', sheets=['P026'],
    parts=[
        L(1, 'GA010', 1, 'Tilt System'),
        L(2, 'HJ-031', 1, 'Twin Slew Drive'),
        L(3, 'HJ-079', 1, 'Tilt Cylinder'),
        L(4, 'HJ-078', 1, 'Tilt Cylinder'),
        L(5, 'GA014', 4, 'Cylinder Pin'),
        L(6, 'GA009', 2, 'Tilt Base Pin'),
    ],
    note='Le twin slew drive HJ-031 donne l\'angle du mât (« DIP »), par deux moteurs hydrauliques HBJ-024 dont un à frein HJ-036 ; les deux '
         'vérins de tilt HJ-078 et HJ-079 basculent l\'ensemble (« TILT ») (manuel d\'opération, sections 9.1 et 9.3).',
)

A['P027'] = dict(
    title='Screen & remote control stand', titleFr='Support d\'écran et manette TCA002', pn='TCA002', sheets=['P027'],
    parts=[
        L(1, 'EI-090', 1, 'Remote Control (Transmitter)'),
        L(2, 'EI-091', 1, 'Touch-Screen'),
        L(3, 'TCA002', 1, 'Stand for Remote Control & Touch-Screen'),
    ],
)

DATA = {
    'id': ID,
    'name': 'DR Fabrication DR600-MU',
    'manufacturer': 'DR Fabrication',
    'category': 'Foreuse souterraine mobile sur roues',
    'serial': 'DR-MU-108-20 (DR-600-MU-V2)',
    'document': {
        'title': 'DR600-MU « Mobile Underground » — manuel de pièces',
        'reference': 'DR600-MU-108-20',
        'preparedBy': 'DR Fabrication, Val-d\'Or (documents Brevini pour le réducteur de roue et Fairfield pour la transmission)',
        'sheets': 27,
        'pagePattern': 'pages/{sheet}.webp',
    },
    'specs': [
        ['Modèle', 'DR-600-MU-V2, modèle DR-MU-108-20 : foreuse au diamant souterraine mobile, sur quatre roues jumelées'],
        ['Motorisation', 'Moteur électrique 100 HP sous 600 V (pompes HB-047 et HB-044) ; moteur diesel Hatz 3H50TIC pour le déplacement autonome et la mise en place (pompe HA-020)'],
        ['Propulsion', 'Quatre moteurs hydrauliques HT C 250 et réducteurs planétaires Brevini CTD2100.1/CF-D/00 à frein intégré ; pneus ORCA 7.00-15 ; pression d\'opération 3500 psi'],
        ['Mise à niveau', 'Quatre pattes de coin hydrauliques (HB-014 à l\'avant, HB-015 à l\'arrière) à soupapes d\'équilibrage ; 3700 psi aux sections, relief 4200 psi'],
        ['Mise en place', 'Table tournante sur slew drive HB-018, table coulissante, tilt à deux vérins (HJ-078, HJ-079) et angle du mât par twin slew drive HJ-031'],
        ['Mât', 'MA021 de 102 po, extension par vérin HF-011 ; vérin d\'avance HF-026 de 40 po de course'],
        ['Unité de rotation', 'XHS MA029 : moteur Rexroth 80 cm³ à cylindrée variable HF-052, transmission Fairfield deux vitesses (3,46:1), chaîne double 80-2, environ 8 L d\'huile'],
        ['Mandrin et serre-tiges', 'Boyles 12HH (55-1000-XHS et 55-1500), mâchoires normalement fermées, 1500 psi au plus ; base du serre-tiges 55-4000'],
        ['Treuil de câble', 'Wireline 900M (206-100) à vis d\'enroulement C3399, moteur hydraulique HF-029'],
        ['Eau', 'Pompe Pratissoli KF40 entraînée par un moteur hydraulique Rexroth HA-028 ; réservoir PA007'],
        ['Commande', 'Télécommande EI-090 et écran tactile EI-091 sur support TCA002 ; modes POSITIONING, HANDLING et DRILLING'],
        ['Pressions de réglage', 'Rotation 5500 psi (haute) et 4500 psi ; pompe de charge 350 psi ; load sensing 500 psi ; compensateurs 3700 psi (manuel d\'opération, section 8.5)'],
        ['Dimensions (3D)', 'Estimées sur la couverture à partir du mât de 102 po et du pneu 7.00-15 : environ 6,0 m de long en position de transport, 1,45 m de large, 2,1 m de haut ; le manuel n\'a pas de plan d\'encombrement'],
    ],
    'weights': [['Transmission Fairfield 101A005', '85 lb (38 kg) environ']],
    'sheetTitles': SHEETS,
    'root': 'P002',
    'assemblies': A,
    'documents': [],
}

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(DATA, f, ensure_ascii=False, indent=1)
    f.write('\n')
print(OUT, ':', len(A), 'assemblages,', sum(len(a['parts']) for a in A.values()), 'lignes')
