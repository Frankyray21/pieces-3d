// Page Simulation (simulation/) : séparée du catalogue des équipements.
//   - accueil : les simulations 3D animées (foreuses au diamant STM-1500 et DR1500-U sur le plancher de forage, forage ITH Cubex MRI 5200, avec
//     en option le compresseur R-55 et le surcompresseur), puis les simulateurs et jeux déjà publiés (simulateur DU, jeu
//     Chantier Cubex ITH ; les panneaux des compresseurs restent dans le catalogue) ;
//   - #<machine>[+option] : la simulation plein écran (ex. #cubex-mri-5200+compresseurs) (scène, cycle de travail jusqu'au rack vide, mesures, vues, son).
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
import { entretenir, secourir } from './hors-ligne.js';

window.simSecours = true; // le code de la page est arrivé : le secours de index.html ne sert plus
const app = document.getElementById('app');
let courante = null; // simulation ouverte : { fermer() }
let tour = 0; // numéro de la navigation en cours : une navigation plus récente annule une ouverture en attente

async function router() {
  const moi = ++tour;
  if (courante) { courante.fermer(); courante = null; }
  let adresse = location.hash.slice(1);
  // adresse mal formée (« % » en trop, lien coupé par une messagerie) : on lit ce qui se lit au lieu d'une page vide
  try { adresse = decodeURIComponent(adresse); } catch {
    adresse = adresse.replace(/%[^+]*/g, '');
    history.replaceState(history.state, '', `#${adresse}`);
  }
  let [id, ...options] = adresse.trim().split('+');
  id = id.toLowerCase();
  // ancienne simulation des compresseurs : maintenant une option de la Cubex
  if (id === 'compresseurs') { id = 'cubex-mri-5200'; options = ['compresseurs']; }
  if (!Object.keys(MACHINES).includes(id)) { accueil(app); return; } // (« constructor », « __proto__ » : pas une machine)
  // L'écran de simulation (three.js, scène, effets) n'est chargé qu'au lancement d'une simulation : l'accueil reste léger.
  let ecran;
  try {
    ecran = await import('./ecran.js');
  } catch (err) {
    console.error(err);
    if (await secourir()) return; // page d'une version dépassée : elle se recharge
    if (moi === tour) app.innerHTML = '<div class="sm-panne"><p>La simulation n\'a pas pu se charger. Vérifie le réseau.</p><p><button type="button" onclick="location.reload()">Recharger la page</button> <a href="#">Retour aux simulations</a></p></div>';
    return;
  }
  if (moi !== tour) return;
  // options de l'adresse : celles de la machine (compresseurs) et celles de l'écran (coupe du trou, coupe agrandie, vue de la tête, couronne entière, ouverte ou de face, avec ou sans la carotte, pièces nommées, tête entière, coupe hachurée, angle de vue, séquence, son chapitre et le pas à pas, étape, démo, profondeur au départ)
  courante = ecran.ouvrirSimulation(app, id, options.filter((o) => MACHINES[id].options?.[o] || /^(coupe|grande|tete|couronne|ouverte|face|sanscarotte|aveccarotte|sequence|chap\d+|pasapas|pieces|arret[0-3]|lecon[1-5]|entiere|hachure|sansaides|cam[-\d_]+|demo|etape\d+|prof\d+)$/.test(o)));
}
window.addEventListener('hashchange', router);
entretenir({ depart: true }); // appareil préparé pour le hors ligne : garde une version complète, puis prend la nouvelle
router();
