// Les neuf foreuses publiées chacune en artefact 3D (artefacts-3d/README.md).
// vues : [assemblage du modèle, nom du bouton, groupe éclaté par le curseur (absent : toute la machine)].
// noms : nom français des grands ensembles de la première vue, quand la liste du manuel n'en donne pas de clair.
export default {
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
