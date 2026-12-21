// Surcompresseur R-55 Booster (Cubex/MRI, manuel P15125-MRI section 2, F03 à F05) : équipement simulé du jeu
// Chantier Cubex ITH (v60). Géométrie : page autonome surcompresseur/ (tools/surcompresseur), exportée en GLB avec
// l'adresse ?neuve (machine neuve et un peu sale). Une pièce par nœud du GLB ; éclaté en pouces.
// Panneau de commande, scénarios et démonstration : src/ui/features/simulation.js.
import { modeleGlb } from '../glb-pieces.js';
import { habilleR55 } from '../r55-matieres.js';

export const PIECES = [
  ['1', 'plancher', [0, -16, 0]], ['2', 'cadre', [0, 0, 0]], ['3', 'toit', [0, 30, 0]], ['4', 'jacks', [0, 0, 0]],
  ['5', 'commande', [24, 0, 0]], ['6', 'moteur', [0, 0, 22]], ['7', 'support', [0, -6, 0]], ['8', 'booster', [0, 22, 0]],
  ['9', 'garde', [0, 0, -24]], ['10', 'reservoir', [-18, 6, 0]], ['11', 'vannes', [-14, 0, 0]], ['12', 'admission', [0, 14, 0]],
  ['13', 'distribution', [-10, 10, -10]], ['14', 'extincteur', [0, 0, 16]], ['15', 'essieu', [0, -14, 0]], ['16', 'timon', [16, 0, 0]],
  ['17', 'cales', [0, 0, 10]],
];

export default modeleGlb('equipment/surcompresseur-r55/modele.glb', PIECES, { dir: [1, 0.55, 0.9] }, { habille: habilleR55({ plancher: { plancher: 0.711 } }) });
