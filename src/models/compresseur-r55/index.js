// Compresseur simple R-55 (Machines Roger International) : équipement simulé du jeu Chantier Cubex ITH (v60).
// Géométrie : page autonome compresseur-r55/ (tools/compresseur-r55, plans du dossier 35, assemblage 35290000),
// exportée en GLB avec l'adresse ?neuve (machine neuve et un peu sale). Une pièce par nœud du GLB ; éclaté en pouces.
// Panneau de commande, scénarios et démonstration : src/ui/features/simulation.js.
import { modeleGlb } from '../glb-pieces.js';
import { habilleR55 } from '../r55-matieres.js';

export const PIECES = [
  ['1', 'frame', [0, -18, 0]], ['2', 'structure', [0, 0, 0]], ['3', 'poutres', [0, 6, 0]], ['4', 'toit', [0, 30, 0]],
  ['5', 'anneaux', [0, 10, 0]], ['6', 'jacks', [0, 0, 0]], ['7', 'cadrans', [0, 0, -18]], ['8', 'support', [0, -6, 0]],
  ['9', 'compresseur', [0, 22, 0]], ['10', 'moteur', [0, 0, 22]], ['11', 'garde', [0, 0, -26]], ['12', 'reservoir', [-20, 0, 0]],
  ['13', 'ligne', [0, 0, 14]], ['14', 'electrique', [20, 0, 0]], ['15', 'admission', [18, 0, -8]], ['16', 'essieu', [0, -14, 0]],
  ['17', 'timon', [16, 0, 0]],
];

export default modeleGlb('equipment/compresseur-r55/modele.glb', PIECES, { dir: [1, 0.55, 0.9] }, { habille: habilleR55() });
