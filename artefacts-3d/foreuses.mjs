// Les foreuses publiées chacune en artefact 3D (artefacts-3d/README.md).
// vues : [assemblage du modèle, nom du bouton, groupe éclaté par le curseur (absent : toute la machine)].
// noms : nom français des grands ensembles de la première vue, quand la liste du manuel n'en donne pas de clair.
const FOREUSES = {
  'stm-1500': {
    nom: 'STM-1500', type: 'Usinage Marcotte, forage au diamant',
    vues: [['P010', 'Foreuse'], ['P002', 'Place de travail', '1']],
    noms: { P010: { 2: "Poutre d'avance", 3: 'Plaque de pied', 10: 'Rallonge de la poutre', 15: 'Base du serre-tiges', 18: "Vérins d'inclinaison" } },
  },
  'dr1500-u': {
    nom: 'DR1500-U', type: 'DR Fabrication, forage au diamant',
    vues: [['P002', 'Foreuse'], ['P001', 'Place de travail', '1']],
    noms: {
      P001: { 1: 'Foreuse', 2: 'Groupe hydraulique', 3: 'Waterpack', 4: 'Console de commande' },
      P002: { 1: "Bloc d'entrées et sorties", 13: 'Traîneau', 12: "Vérins d'inclinaison", 15: 'Axes des vérins', 8: "Pattes d'extension", 9: "Plaque d'ancrage", 7: 'Assise', 5: 'Mât', 3: 'Table de forage', 6: 'Kit de poulie', 16: 'Base du serre-tiges', 2: 'Tête XBH', 14: 'Treuil XW-2100', 10: 'Serre-tiges Boyles 12HH' },
    },
  },
  'dr600-mu': {
    nom: 'DR600-MU', type: 'DR Fabrication, forage au diamant, sur roues',
    vues: [['P002', 'Foreuse']],
    noms: { P002: { A: 'Compartiment moteur', B: 'Châssis, roues et pattes', J: "Système d'inclinaison", G: 'Capots', F: 'Mât de 102 po', I: "Support d'écran et manette", T: 'Timon de remorquage' } },
  },
  'lp12-4845': {
    nom: 'BTI LP12', type: 'Porteur BTI, équipement DR Fabrication, forage au diamant',
    vues: [['P001', 'Transport'], ['F001', 'Position de forage']],
    noms: { '*': { 1: 'Porteur BTI LP12', 2: 'Bras de positionnement', 3: 'Glissière', 5: 'Cassette de forage', 6: 'Moteur électrique et pompes', 7: 'Pompe à eau triplex', 8: "Refroidisseur d'huile", 9: 'Panneau électrique', 10: 'Réservoir hydraulique et filtres', 11: 'Blocs de distributeurs', 12: 'Vérins stabilisateurs arrière', 13: "Numéro d'unité", 14: 'Tige de forage', 15: "Pine d'ancrage" } },
  },
  'epiroc-diamec-u6': {
    nom: 'Diamec Smart 6 (U6)', type: 'Epiroc, forage au diamant',
    vues: [['P02', 'Foreuse'], ['P01', 'Place de travail', '1']],
    noms: {
      P01: { 1: 'Unité de forage', 2: 'Manipulateur de tiges RHS', 3: 'Groupe de puissance PU6E', 4: 'Tableau de bord', 5: 'Commande à deux mains', 6: 'Flexibles et câbles' },
      P02: { 1: 'Châssis de glissière', 2: 'Dispositif de rotation', 3: 'Porte-tige', 4: 'Console murale', 5: 'Vannes de réglage', 6: 'Patin', 7: 'Jambes arrière', 8: 'Palan au câble', 9: 'Poulie supérieure', 10: 'Poulie de tige', 12: 'Positionneur', 13: 'Pont tournant', 14: 'Tubes de rallonge', 15: 'Chaîne porte-câbles', 16: 'Manipulateur de tiges RHS', 17: 'Flexibles du manipulateur' },
    },
  },
  'cubex-mri-5200': {
    nom: 'Cubex 5200', type: 'Machines Roger International, forage ITH, sur chenilles',
    vues: [['F04', 'Foreuse']],
    noms: { F04: { F05: 'Chenilles', 5: 'Châssis', 4: 'Plaque principale', F13: 'Toit', 2: 'Panier', 1: "Crochet d'attelage", 8: "Prise d'air du surpresseur", 6: 'Support de console', 7: 'Console électrique', 9: 'Boyaux et câble de console' } },
  },
  'cubex-mri-6200': {
    nom: 'Cubex 6200', type: 'Machines Roger International, forage ITH, sur chenilles',
    vues: [['P01', 'Foreuse']],
    noms: { P01: { 1: 'Châssis', 2: 'Plaque principale', 3: 'Toit', 4: 'Réservoir hydraulique', 5: 'Cadre avant', 6: 'Console électrique arrière', 7: 'Plateforme arrière', 10: 'Vérins stabilisateurs', 11: 'Gyrophare', 15: 'Glissière du mât', F05: 'Chenilles', F14: 'Mât et tables', 13: 'Tige de forage', F10: 'Moteur électrique et pompes', 12: 'Boyaux du mât', 16: 'Boyaux et câble de console', 'F09.9': 'Boîte de jonction, forage', 'F09.10': 'Boîte de jonction, mise en place', 'F09.11': "Cartouches de retenue et d'avance", 'F09.12': "Bobines de retenue et d'avance", 'F09.13': "Blocs de retenue et d'avance", 'F09.14': 'Support du distributeur de forage', 'F09.16': 'Distributeur de forage', 'F09.18': 'Valves Rexroth', 'F09.19': 'Support du distributeur de mise en place', 'F09.20': 'Distributeur de mise en place', 'F11.15': 'Phares à DEL' } },
  },
  'du311-std': {
    nom: 'DU311', type: 'Sandvik, forage ITH, sur roues',
    vues: [['P010', 'Foreuse']],
    noms: { P010: { 11: 'Châssis et équipements', 9: "Module d'air arrière", 10: 'Glissement latéral', 6: 'Plaque de connexion du mât', 8: 'Avance et mât', 1: 'Équipement électrique', 3: 'Roue 12.00-20', 5: 'Télécommande Eris', 4: 'Câble de la télécommande', 7: "Extinction d'incendie", 12: 'Finition' } },
  },
  du311: {
    nom: 'DU311-TVK', type: 'Sandvik, forage ITH, sur chenilles',
    vues: [['P010', 'Foreuse']],
    noms: { P010: { 4: 'Châssis et équipements', 3: 'Glissement latéral', 1: 'Plaque de connexion du mât', 2: 'Avance et mât', 5: 'Options', 6: 'Finition' } },
  },
};

// Foreuses réelles : machine relevée d'après ses photos, sur le modèle de son type (mêmes noms, mêmes mécanismes).
const reelle = (base, numero, nom, vues, noms = {}) => ({ base, numero, nom: `${nom} no ${numero}`, type: `${FOREUSES[base].type}, machine réelle`, vues, noms: { ...FOREUSES[base].noms, ...noms } });
const STM_PLACE = { 1: 'Foreuse', 2: 'Groupe hydraulique 125 HP', 3: 'Console de commande', 4: 'Plancher', 5: 'Tige de forage', 6: 'Tôle perforée', 7: 'Boyaux de la tête' };
for (const n of ['2873', '2877', '2884', '2885']) FOREUSES[`stm1500-${n}`] = reelle('stm-1500', n, 'STM-1500', [['P002', 'Place de travail', '1'], ['P010', 'Foreuse']], { P002: STM_PLACE });
FOREUSES['dr1500-2912'] = reelle('dr1500-u', '2912', 'DR1500-U', [['P001', 'Place de travail', '1'], ['P002', 'Foreuse']]);
FOREUSES['cubex5200-2500'] = reelle('cubex-mri-5200', '2500', 'Cubex 5200', [['F04', 'Foreuse']]);
FOREUSES['cubex6200-2819'] = reelle('cubex-mri-6200', '2819', 'Cubex 6200', [['P01', 'Foreuse']]);

// Vue où les boyaux sont étiquetés, quand ce n'est pas la première (mode Systèmes).
Object.assign(FOREUSES['stm-1500'], { systemes: 'P002' }); Object.assign(FOREUSES['dr1500-u'], { systemes: 'P001' }); Object.assign(FOREUSES['epiroc-diamec-u6'], { systemes: 'P01' });

// Note de réalisme à l'aveugle du 25 décembre 2026, moyenne de deux juges : formes sur 30, fabrication sur 25, matières sur 25, assemblage sur 20, total.
const NOTES = {
  'stm-1500': [22.5, 19, 18.5, 16.5, 76.5],
  'dr1500-u': [24.5, 19, 17.5, 16.5, 77.5],
  'dr600-mu': [25, 18, 17, 15.5, 75.5],
  'lp12-4845': [24, 19.5, 19, 16, 78.5],
  'epiroc-diamec-u6': [24, 18.5, 17, 16, 75.5],
  'cubex-mri-5200': [24.5, 19.5, 18.5, 16.5, 79],
  'cubex-mri-6200': [24.5, 19.5, 18.5, 16, 78.5],
  'du311': [26, 20.5, 19.5, 17, 83],
  'du311-std': [24.5, 19, 18.5, 16, 78],
  'cubex5200-2500': [25.5, 20, 20, 16, 81.5],
  'cubex6200-2819': [24, 19.5, 18, 16, 77.5],
  'dr1500-2912': [23, 18, 18.5, 14.5, 74],
  'stm1500-2873': [23, 18, 16, 15.5, 72.5],
  'stm1500-2877': [24, 18, 17, 15.5, 74.5],
  'stm1500-2884': [24, 19.5, 17.5, 16, 77],
  'stm1500-2885': [24.5, 18.5, 17.5, 16, 76.5],
};
for (const [id, n] of Object.entries(NOTES)) FOREUSES[id].note = n;
FOREUSES['dr600-mu'].reserve = "Note donnée avant la correction d'après la photo ; le modèle corrigé n'a pas été renoté.";

// Course de la tête, bouton « Animer » du mode Machine : repères qui bougent, pièce qui donne l'axe, pied du mât, [recul, avance] en mètres.
const course = (avant, mobiles, mat, vers, metres) => { const ch = (l) => l.map((r) => [...avant, ...r.split('>')]); return { mobiles: ch(mobiles), mat: ch(mat), vers: ch(vers), course: metres }; };
const stm = (m) => { const f = (a) => course(a, ['11', '9', '20'], ['17'], ['16'], m); return { P010: f([]), P002: f(['1']) }; };
const dr = (m) => { const f = (a) => course(a, ['3', '2', '1'], ['5'], ['16'], m); return { P002: f([]), P001: f(['1']) }; };
const cubex = (vue) => ({ [vue]: course(['F14'], ['F16', '1', '2'], ['3'], ['5'], [0.65, 0.65]) });
const lp12 = course(['3'], ['4', '1', '23', '22', '16', '17', '18', '21'], ['7'], ['11'], [0.95, 0]);
const MOUVEMENTS = {
  'stm-1500': stm([1.2, 0]), 'stm1500-2873': stm([0.2, 1.35]), 'stm1500-2877': stm([1.2, 0]), 'stm1500-2884': stm([1.2, 0]), 'stm1500-2885': stm([1.2, 0]),
  'dr1500-u': dr([1.2, 0]), 'dr1500-2912': dr([1.1, 0]), 'dr600-mu': { P002: course(['F'], ['4', '12', '13', '14', '15', '16'], ['3'], ['5'], [0.85, 0.05]) },
  'cubex-mri-5200': cubex('F04'), 'cubex5200-2500': cubex('F04'), 'cubex-mri-6200': cubex('P01'), 'cubex6200-2819': { P01: course(['F14'], ['@tete', '@chariot'], ['@avance'], ['@tables'], [0.6, 0.6]) }, 'lp12-4845': { P001: lp12, F001: lp12 },
  'epiroc-diamec-u6': { P02: course([], ['2'], ['14'], ['3'], [0.4, 0.35]), P01: course(['1'], ['2'], ['14'], ['3'], [0.4, 0.35]) },
  du311: { P010: course(['2'], ['33', '28', '31', '43', '44', '6', '45'], ['29'], ['34'], [0, 1.4]) }, 'du311-std': { P010: course(['8'], ['6', '4', '20'], ['9'], ['1'], [0, 1.5]) },
};
for (const [id, m] of Object.entries(MOUVEMENTS)) FOREUSES[id].mouvement = m;
FOREUSES['stm1500-2885'].mouvement.P002.embouts = [['5']];
for (const id of ['cubex-mri-6200', 'cubex6200-2819', 'dr1500-u', 'dr1500-2912', 'dr600-mu']) FOREUSES[id].suppose = true; // pas de schéma hydraulique au dossier
export default FOREUSES;
