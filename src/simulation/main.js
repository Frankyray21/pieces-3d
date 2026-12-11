// Page Simulation (simulation/) : séparée du catalogue des équipements.
//   - accueil : les simulations 3D animées (foreuses au diamant STM-1500 et DR1500-U sur le plancher de forage, forage ITH Cubex MRI 5200, avec
//     en option le compresseur R-55 et le surcompresseur), puis les simulateurs et jeux déjà publiés (simulateur DU, jeu
//     Chantier Cubex ITH ; les panneaux des compresseurs restent dans le catalogue) ;
//   - #<machine>[+option] : la simulation plein écran (ex. #cubex-mri-5200+compresseurs) (scène, cycle de travail en boucle, mesures, vues, son).
// Chaque machine est un module chargé à la demande : seul le modèle choisi est construit.
// Fichiers : machines.js (registre), accueil.js (+ accueil.css), ecran.js (+ ecran.css), base.css (couleurs, polices).
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/500.css';
import './base.css';
import { MACHINES } from './machines.js';
import { accueil } from './accueil.js';
import { ouvrirSimulation } from './ecran.js';

const app = document.getElementById('app');
let courante = null; // simulation ouverte : { fermer() }

function router() {
  if (courante) { courante.fermer(); courante = null; }
  let [id, ...options] = decodeURIComponent(location.hash.slice(1)).split('+');
  // ancienne simulation des compresseurs : maintenant une option de la Cubex
  if (id === 'compresseurs') { id = 'cubex-mri-5200'; options = ['compresseurs']; }
  if (MACHINES[id]) courante = ouvrirSimulation(app, id, options.filter((o) => MACHINES[id].options?.[o]));
  else accueil(app);
}
window.addEventListener('hashchange', router);
router();
