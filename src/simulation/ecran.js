// Écran de simulation (plein écran) : scène 3D, cycle de travail, frise des étapes, lecture (pause, pas à pas,
// répétition d'une étape, vitesse du forage), mesures, vues, réglages (son, voix, qualité, plein écran, capture, aide),
// raccourcis clavier et écran de chargement.
//
// Contrat d'un module de machine (stm-1500.js, dr1500.js, cubex-5200.js) : INFO { id, titre, sous, accel, accelDefaut }
// et charger({ qualite, pause, progres, compiler }) → { decor?, galerie?, objet, etapes, vues, vueDepart, suivre?, avancer(dt, accel),
// allerEtape(i), progression(), poser(t), effets(dt, fx), son(), tremblement(), mesures(accel), etape, estForage() }.
//   - allerEtape(i) : met le cycle au début de l'étape i de la tige en cours, dans un état cohérent (avance, tige,
//     mandrin, serre-tiges, tables, rotation, eau, air, compteurs) ; ensuite etape === i et le cycle enchaîne normalement ;
//   - progression() : avancement de l'étape en cours, de 0 à 1, jamais décroissant dans une étape ;
//   - vues : { clé: { nom, pos, cible, etroit?: { pos, cible } } } ; « etroit » est la vue des écrans en hauteur.
// (cycle.js fournit les deux aux trois machines ; compresseurs.js les recopie avec la foreuse.)
//   - compiler(o) : promesse qui compile d'avance les matériaux d'un objet qui arrivera plus tard dans la scène
//     (personnages de la STM), pour qu'il apparaisse sans arrêter l'image.
import './ecran.css';
import { MACHINES } from './machines.js';
import { esc, ponctuer } from './outils.js';
import { secourir } from './hors-ligne.js';
import { appareil, creerScene, creerGalerie, qualiteChoisie, CLE_QUALITE } from './scene.js';
import { creerParticules } from './particules.js';
import { creerSons } from './sons.js';
import { creerVoix } from './voix.js';
import { installerEtiquettes } from './etiquettes.js';
import { creerCoupe } from './coupe.js';
import { creerMemoire, creerRetour, nomVue, OPTION_VUE, optionsVue, ouvrirVue, toucheCoupe } from './coupe-commandes.js';
import { QUIZ } from './quiz.js';
import { creerLecture, creerRappel } from './lecture.js';
import { compter } from './compte.js'; // (une carte sans réponse continue d'elle-même)
import { installerCouches } from './couches.js';

/* global __VERSION__, __VERSION_DATE__ */
// Version du site affichée dans la barre du haut (même numéro que l'accueil), pour savoir quelle version on regarde
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'dev';
const DATE_VERSION = typeof __VERSION_DATE__ !== 'undefined' ? __VERSION_DATE__ : '';

const attendre = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const CLE_AIDE = 'pieces3d.simulation.aide-vue';
const CLE_QUIZ = 'pieces3d.simulation.quiz';
// ordinateur et tablette : texte de l'étape et mesures, dépliés ('1') ou repliés ('0')
const CLE_TEXTE = 'pieces3d.simulation.texte-etape';
const CLE_MESURES = 'pieces3d.simulation.mesures';
const CLE_LECTURE = 'pieces3d.simulation.lecture'; // '0' : la scène n'attend pas la lecture des lignes (lecture.js)
const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
// Profondeur du trou au départ (foreuses au diamant) : préférence gardée ; l'adresse +prof150 reste prioritaire.
const CLE_PROF = 'sm-profondeur-depart';
const PROF_DEFAUT = 150;
const PROFS = [[0, 'Collet (0 m)'], [150, '150 m'], [300, '300 m'], [600, '600 m']];
const ecrire = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* stockage bloqué */ } };
/** Titre de la barre : le modèle reste seul quand la place manque (« Foreuse au diamant » est mis dans .sm-famille). */
const titreCourt = (M) => (M.modele && M.titre.includes(M.modele)
  ? M.titre.split(M.modele).map((t) => (t ? `<span class="sm-famille">${esc(t)}</span>` : '')).join(esc(M.modele)) : esc(M.titre));
/** Nom de fichier sans accents ni espaces. */
const nomFichier = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Plein écran (API Fullscreen, préfixe webkit pour Safari sur iPad ; absent sur iPhone : bouton masqué).
const D = document;
const pleinEcranPossible = () => !!(D.fullscreenEnabled || D.webkitFullscreenEnabled);
const enPleinEcran = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
function basculerPleinEcran() {
  if (enPleinEcran()) return (D.exitFullscreen || D.webkitExitFullscreen).call(D)?.catch?.(() => {});
  const el = D.documentElement;
  return (el.requestFullscreen || el.webkitRequestFullscreen).call(el)?.catch?.(() => {});
}

// Icônes (traits simples, couleur du texte).
const I = (d, extra = '') => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${extra}>${d}</svg>`;
const ICONES = {
  lecture: I('<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>'),
  pause: I('<path d="M7 5v14M17 5v14" stroke-width="3.2"/>'),
  prec: I('<path d="M15 5l-7 7 7 7"/>'),
  suiv: I('<path d="M9 5l7 7-7 7"/>'),
  pas: I('<path d="M5 5v14l8-7zM17 5v14" />'),
  repeter: I('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>'),
  reglages: I('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
  plein: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  fermer: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  deplier: I('<path d="M6 9l6 6 6-6"/>'),
  capture: I('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  lien: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  fait: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  demo: I('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M10 8.5v5l4.5-2.5z" fill="currentColor" stroke="none"/><path d="M8 21h8"/>'),
  masquer: I('<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.4 7.6A16.6 16.6 0 0 0 2.5 12s3.5 6 9.5 6a9.6 9.6 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  afficher: I('<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="3"/>'),
  aide: I('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.2v.3"/>'),
};

const RACCOURCIS = [
  ['Espace', 'Lecture ou pause'],
  ['← →', 'Étape précédente ou suivante (aussi avec une télécommande)'],
  ['P', 'Pas à pas'],
  ['1 à 9', 'Vues'],
  ['W A S D', 'Se déplacer (Z Q S D sur clavier français)'],
  ['R / V', 'Monter / descendre'],
  ['Maj', 'Se déplacer plus vite'],
  ['T', 'Suivre la tête'],
  ['E', 'Étiquettes des organes'],
  ['C', 'Coupe du trou'],
  ['H', 'Masquer ou montrer l\'interface'],
  ['F', 'Plein écran'],
  ['M', 'Son'],
  ['?', 'Aide'],
  ['Échap', 'Fermer un panneau'],
];
// aide « ? » quand la coupe agrandie cache la foreuse : ses gestes et ses touches à elle
const GESTES_COUPE = (tactile) => [
  ['Tourner', `${tactile ? 'Glisser un doigt' : 'Glisser, ou ↑ ↓'} : 360° ; l'angle reste d'une étape à l'autre`],
  ['Zoomer', tactile ? 'Pincer avec deux doigts' : 'Molette, vers l\'endroit pointé'],
  ['Déplacer', tactile ? 'Glisser avec deux doigts' : 'Glisser avec le clic droit'],
  ['Approcher', `${tactile ? 'Toucher' : 'Cliquer'} le nom d'une pièce ; encore une fois : revenir`],
  ['Ouvrir', `${tactile ? 'Deux touchers' : 'Double-clic'} sur une pièce de la head (tête)`],
  ['Continuer', 'Rien à faire : la vue gardée quelques secondes, le film repart seul'],
  ['Garder', `${tactile ? 'Toucher' : 'Cliquer'} un arrêt (Bit, Pièces) : il reste ; encore une fois : la ronde reprend`],
  ['Revenir', 'Bouton « Vue de départ »'],
  ['Retrouver', `${tactile ? 'Toucher' : 'Cliquer'} ou glisser la barre orange : aller à ce moment`],
];
const RACCOURCIS_COUPE = [
  ['Espace', 'Lecture ou pause'],
  ['← →', 'Étape d\'avant ou d\'après (télécommande aussi)'],
  ['P', 'Pas à pas : arrêt à la fin de chaque étape'],
  ['R', 'Revoir le coup de l\'étape, au ralenti'],
  ['1 à 5', 'Face, Dos, Dessus, Dessous, Bout (hors de la tête)'],
  ['0', 'Vue de départ (l\'étape ne change pas)'],
  ['W A S D', 'Avancer, reculer, aller de côté'],
  ['+ −', 'Zoom'],
  ['F', 'Plein écran'],
  ['M', 'Son des coups'],
  ['I', 'Image de la vue montrée (capture d\'écran)'],
  ['Échap', 'Réduire la coupe'],
  ['C', 'Fermer la coupe'],
];

/** Ouvre la simulation d'une machine dans `app`. Rend tout de suite { fermer() } ; le chargement se poursuit en arrière-plan.
 *  Un changement de qualité graphique remonte la simulation sur place ; « Réessayer » (échec) recharge la page. */
export function ouvrirSimulation(app, id, options = []) {
  let courante = null;
  const relancer = () => { courante?.fermer(true); courante = monter(app, id, options, relancer); };
  relancer();
  return { fermer() { courante?.fermer(false); courante = null; } };
}

function monter(app, id, options, relancer) {
  const M = MACHINES[id];
  document.title = `${M.titre} · Simulation`;
  const tactile = matchMedia('(pointer: coarse)').matches;
  const objectif = `<strong>À apprendre :</strong> ${esc(M.objectif[0])}. <strong>Pour vérifier :</strong> ${esc(M.objectif[1])}.`;
  app.innerHTML = ponctuer(`
  <div class="sm-sim">
    <div class="sm-vue" id="vue"></div>
    <div class="sm-parole" id="parole" aria-hidden="true" hidden><small id="paroleQui"></small><span id="paroleTxt"></span></div>
    <header class="sm-barre">
      <a class="sm-retour" href="#" aria-label="Retour aux simulations">${ICONES.prec}<span>Simulations</span></a>
      <div class="sm-titre"><strong>${titreCourt(M)}</strong><span id="sous"></span></div>
      <div class="sm-barre-outils">
        <span class="sm-version" title="Version du site${DATE_VERSION ? ` (publiée le ${esc(DATE_VERSION)})` : ''}">v${esc(VERSION)}</span>
        <button type="button" class="sm-btn sm-icone" id="masquer" aria-label="Masquer l'interface" title="Masquer l'interface (H)">${ICONES.masquer}</button>
        <button type="button" class="sm-btn sm-icone" id="plein" aria-pressed="false" aria-label="Plein écran" title="Plein écran (F)" hidden>${ICONES.plein}</button>
        <button type="button" class="sm-btn sm-icone" id="reglages" aria-expanded="false" aria-controls="panReglages" aria-haspopup="dialog" title="Réglages">${ICONES.reglages}<span>Réglages</span></button>
      </div>
    </header>

    <button type="button" class="sm-btn sm-afficher" id="afficher" title="Afficher l'interface (H ou Échap)" hidden>${ICONES.afficher}<span>Afficher l'interface</span></button>

    <section class="sm-mesures" id="mesures" aria-label="Mesures" hidden>
      <button type="button" class="sm-mesures-tete" id="mesTete" aria-expanded="true" aria-controls="mesListe">
        <span class="sm-mesures-nom">Mesures</span><span class="sm-mesures-resume" id="mesResume" aria-hidden="true"><span></span><span></span></span>${ICONES.deplier}
      </button>
      <dl class="sm-mesures-liste" id="mesListe"></dl>
      <p class="sm-mesures-note" id="mesNote" hidden>* valeur non validée (pas de référence)</p>
    </section>

    <section class="sm-cycle" id="cycle" aria-label="Cycle de travail" hidden>
      <div class="sm-etape" id="etape">
        <div class="sm-etape-tete">
          <button type="button" class="sm-btn sm-icone sm-compact" data-nav="prec" aria-label="Étape précédente">${ICONES.prec}</button>
          <button type="button" class="sm-etape-titre" id="etDeplier" aria-expanded="false" aria-controls="etTexte">
            <span class="sm-etape-num" id="etNum"></span><h2 id="etTitre"></h2><span class="sm-etape-lire" id="etLire">Lire</span>${ICONES.deplier}
          </button>
          <button type="button" class="sm-btn sm-icone sm-compact" data-nav="suiv" aria-label="Étape suivante">${ICONES.suiv}</button>
        </div>
        <p id="etTexte"></p>
        <p class="sm-phase" id="etPhase" aria-live="polite" hidden></p>
        <p class="sm-consigne" id="etConsigne" role="status" hidden><strong>Consigne de sécurité</strong><span id="etConsigneTxt"></span></p>
        <p class="sm-consigne avant" id="etConsigneAvant" hidden><strong>Rappel</strong><span id="etConsigneAvantTxt"></span></p>
        <p class="sm-attente" id="attente" hidden>Étape <span id="attenteNum"></span> finie : <strong>Suivant</strong> pour continuer.</p>
        <i class="sm-etape-jauge" aria-hidden="true"><b id="etJauge"></b></i>
      </div>
      <ol class="sm-frise" id="frise" aria-label="Étapes du cycle"></ol>
      <div class="sm-commandes">
        <div class="sm-lecture" role="group" aria-label="Lecture">
          <button type="button" class="sm-btn sm-icone sm-large" data-nav="prec" aria-label="Étape précédente" title="Étape précédente (←)">${ICONES.prec}</button>
          <button type="button" class="sm-btn primaire" id="lecture" title="Lecture ou pause (Espace)"><span id="lectureIco">${ICONES.pause}</span><span id="lectureTxt">Pause</span></button>
          <button type="button" class="sm-btn sm-icone sm-large" data-nav="suiv" aria-label="Étape suivante" title="Étape suivante (→)">${ICONES.suiv}</button>
          <button type="button" class="sm-btn" id="pasapas" aria-pressed="false" aria-label="Pas à pas" title="Pas à pas : pause à la fin de chaque étape">${ICONES.pas}<span>Pas à pas</span></button>
          <button type="button" class="sm-btn" id="repeter" aria-pressed="false" aria-label="Répéter l'étape" title="Répéter : l'étape en cours rejoue en boucle">${ICONES.repeter}<span>Répéter</span></button>
        </div>
        <div class="sm-defile" id="defile">
          <div class="sm-vitesse" id="vitesse" role="group" aria-labelledby="vitNom" aria-describedby="vitNote" title="Vitesse du forage ; les manœuvres restent en temps réel">
            <span class="sm-vitesse-nom"><span id="vitNom">Vitesse<span class="sm-long"> du forage</span></span><small id="vitNote">manœuvres en temps réel</small></span>
            <span class="sm-segments" id="accel"></span>
          </div>
          <div class="sm-vues" role="group" aria-label="Vues">
            <span id="vues" class="sm-segments"></span>
            <button type="button" class="sm-btn" id="suivre" aria-pressed="false" title="Suivre la tête (T)">Suivre la tête</button>
            <button type="button" class="sm-btn" id="etiquettes" aria-pressed="false" title="Étiquettes (E)" hidden>Étiquettes</button>
            <button type="button" class="sm-btn" id="coupe" aria-pressed="false" title="Coupe du trou : le carottier au fond du trou (C)" hidden>Coupe du trou</button>
            ${Object.entries(M.options || {}).map(([k]) => `<button type="button" class="sm-btn" data-bascule="${k}" aria-pressed="${options.includes(k)}">${k === 'compresseurs' ? 'Compresseurs' : esc(k)}</button>`).join('')}
          </div>
        </div>
      </div>
    </section>
    <p class="sm-cache" id="annonce" aria-live="polite" aria-atomic="true"></p>

    <div class="sm-voile" id="voile" hidden></div>
    <div class="sm-panneau" id="panReglages" role="dialog" aria-modal="true" aria-labelledby="regTitre" hidden>
      <div class="sm-panneau-tete"><h2 id="regTitre">Réglages</h2><button type="button" class="sm-btn sm-icone" data-fermer aria-label="Fermer les réglages">${ICONES.fermer}</button></div>
      <div class="sm-reglage">
        <span id="sonNom">Son de la machine</span>
        <button type="button" class="sm-bascule" id="son" role="switch" aria-checked="false" aria-labelledby="sonNom"><i></i></button>
      </div>
      <div class="sm-reglage" id="voixLigne" hidden>
        <span id="voixNom">Lire les étapes à voix haute</span>
        <button type="button" class="sm-bascule" id="voix" role="switch" aria-checked="false" aria-labelledby="voixNom"><i></i></button>
      </div>
      <div class="sm-reglage" id="lectureLigne" hidden>
        <span id="lectureNom">Temps de lecture<small id="lectureNote">La scène attend que la ligne jaune soit lue</small></span>
        <button type="button" class="sm-bascule" id="attendre" role="switch" aria-checked="true" aria-labelledby="lectureNom"><i></i></button>
      </div>
      <div class="sm-reglage" id="quizLigne" hidden>
        <span id="quizNom">Quiz à la fin de chaque étape</span>
        <button type="button" class="sm-bascule" id="quiz" role="switch" aria-checked="false" aria-labelledby="quizNom"><i></i></button>
      </div>
      <div class="sm-reglage sm-reglage-bloc" id="profLigne" hidden>
        <span id="profNom">Profondeur du trou au départ</span>
        <span class="sm-segments" role="radiogroup" aria-labelledby="profNom" id="profDepart">
          ${PROFS.map(([v, t]) => `<button type="button" class="sm-btn" role="radio" data-prof="${v}" aria-checked="false">${t}</button>`).join('')}
        </span>
        <small id="profNote"></small>
      </div>
      <div class="sm-reglage sm-reglage-bloc">
        <span id="qualNom">Qualité graphique</span>
        <span class="sm-segments" role="radiogroup" aria-labelledby="qualNom" id="qualite">
          ${[['auto', 'Automatique'], ['basse', 'Basse'], ['moyenne', 'Moyenne'], ['haute', 'Haute']].map(([k, t]) => `<button type="button" class="sm-btn" role="radio" data-qualite="${k}" aria-checked="false">${t}</button>`).join('')}
        </span>
        <small id="qualNote"></small>
      </div>
      <p class="sm-lien-note" id="lienNote" aria-live="polite" hidden></p>
      <div class="sm-panneau-actions">
        <button type="button" class="sm-btn" id="regPlein" hidden>${ICONES.plein}<span>Plein écran</span></button>
        <button type="button" class="sm-btn" id="capture">${ICONES.capture}<span>Capture d'écran</span></button>
        <button type="button" class="sm-btn" id="demo">${ICONES.demo}<span>Mode démo</span></button>
        <button type="button" class="sm-btn" id="lien" title="Copier l'adresse qui ouvre directement l'étape en cours">${ICONES.lien}<span>Lien de cette étape</span></button>
        <button type="button" class="sm-btn" id="regAide">${ICONES.aide}<span>Aide</span></button>
      </div>
    </div>

    <div class="sm-quiz" id="quizCarte" role="dialog" aria-modal="false" aria-labelledby="quizQ" hidden>
      <span class="sm-quiz-tete">Quiz · <span id="quizEtape"></span></span>
      <h2 id="quizQ"></h2>
      <div class="sm-quiz-choix" id="quizChoix"></div>
      <p class="sm-quiz-pourquoi" id="quizPourquoi" aria-live="polite" hidden></p>
      <div class="sm-quiz-actions"><button type="button" class="sm-btn primaire" id="quizSuite" hidden>Continuer</button><button type="button" class="sm-btn" id="quizPasser">Passer</button></div>
    </div>
    <div class="sm-quiz" id="finCarte" role="dialog" aria-modal="false" aria-labelledby="finTete finTexte" hidden>
      <span class="sm-quiz-tete" id="finTete">Fin de la séquence</span>
      <h2 id="finTexte"></h2>
      <div class="sm-quiz-actions"><button type="button" class="sm-btn" id="finFermer">Fermer</button><button type="button" class="sm-btn primaire" id="finRecommencer">Recommencer</button></div>
    </div>
    <div class="sm-fondu" id="fondu" hidden></div>
    <div class="sm-demo" id="demoBandeau" hidden>
      <span class="sm-demo-pastille">Démo</span><strong id="demoTitre"></strong>
      <button type="button" class="sm-btn" id="demoStop">Arrêter la démo</button>
    </div>

    <div class="sm-astuce" id="astuce" role="status" hidden>
      <span>${tactile ? '<b>Un doigt</b> : tourner. <b>Deux doigts</b> : zoomer.' : '<b>Glisse</b> pour regarder, <b>molette</b> pour zoomer.'}</span>
      <button type="button" class="sm-btn" data-aide>Toute l'aide</button><button type="button" class="sm-btn" data-quiz>Avec le quiz</button>
    </div>
    <div class="sm-aide" id="aide" role="dialog" aria-modal="true" aria-labelledby="aideTitre" hidden>
      <div class="sm-aide-carte">
        <p class="sm-aide-objectif">${objectif}</p>
        <h2 id="aideTitre">Regarder la machine</h2>
        <div class="sm-aide-machine">
        <ul class="sm-gestes">
          <li><b>${tactile ? 'Tourner' : 'Regarder'}</b><span>${tactile ? 'Glisser un doigt' : 'Glisser avec le clic gauche : on tourne sur place. Molette enfoncée : tourner autour d\'un point'}</span></li>
          <li><b>Zoomer</b><span>${tactile ? 'Pincer avec deux doigts' : 'Molette de la souris, vers l\'endroit pointé ; elle continue d\'avancer tout près'}</span></li>
          <li><b>Déplacer</b><span>${tactile ? 'Glisser avec deux doigts' : 'Glisser avec le clic droit, ou W A S D au clavier'}</span></li>
          <li><b>Étapes</b><span>${tactile ? 'Toucher' : 'Cliquer sur'} une étape pour y revenir ; Pas à pas s'arrête à la fin de chaque étape</span></li>
        </ul>
        <h3>Raccourcis clavier</h3>
        <dl class="sm-touches">${RACCOURCIS.map(([k, t]) => `<div><dt><kbd>${esc(k)}</kbd></dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
        </div>
        <div class="sm-aide-coupe">
          <ul class="sm-gestes">${GESTES_COUPE(tactile).map(([g, t]) => `<li><b>${g}</b><span>${esc(t)}</span></li>`).join('')}</ul>
          <h3>Raccourcis clavier</h3>
          <dl class="sm-touches">${RACCOURCIS_COUPE.map(([k, t]) => `<div><dt><kbd>${esc(k)}</kbd></dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
        </div>
        <p class="sm-aide-quiz" data-offre>Quiz : une question à la fin de chaque étape. Il se coupe dans les Réglages.</p>
        <div class="sm-aide-choix"><button type="button" class="sm-btn primaire" data-fermer>Compris</button><button type="button" class="sm-btn" data-fermer data-offre data-quiz>Avec le quiz</button></div>
      </div>
    </div>

    <div class="sm-chargement" id="chargement" style="--image: url('${esc(new URL(M.image, document.baseURI).href)}')">
      <div class="sm-chargement-carte">
        <strong class="sm-chargement-titre">${esc(M.titre)}</strong>
        <p class="sm-chargement-objectif">${objectif}</p>
        <div class="sm-jauge" role="progressbar" aria-label="Chargement de la simulation" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="chJaugeBarre"><i id="chJauge"></i></div>
        <p id="chTexte" aria-live="polite">Chargement…</p>
        <a class="sm-chargement-retour" href="#">Retour aux simulations</a>
        <div class="sm-erreur" id="chErreur" hidden>
          <p><strong>La simulation n'a pas pu se charger.</strong> Vérifie le réseau, puis réessaie.</p>
          <p class="sm-erreur-detail" id="chDetail"></p>
          <div class="sm-erreur-actions">
            <button type="button" class="sm-btn primaire" id="reessayer">Réessayer</button>
            <a class="sm-btn" href="#">Retour aux simulations</a>
          </div>
        </div>
      </div>
    </div>
  </div>`);
  const $ = (s) => app.querySelector(s);
  const $$ = (s) => app.querySelectorAll(s);
  const qualite = appareil();
  const retirerCouches = installerCouches(app.querySelector('.sm-sim')); // jeu, défi sécurité, interface tactile
  const defaire = []; // écouteurs et minuteries à retirer à la fermeture
  const ecouter = (cible, type, f, o) => { cible.addEventListener(type, f, o); defaire.push(() => cible.removeEventListener(type, f, o)); };
  // (écouté avant scene.js, qui prend W A S D pour la grande vue)
  const sousPanneau = () => ['#aide', '#panReglages', '#quizCarte', '#finCarte'].some((q) => !$(q).hidden);
  ecouter(window, 'keydown', (ev) => { if (!sousPanneau() && toucheCoupe(coupe, ev)) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
  const sc = creerScene($('#vue'), qualite);
  const sons = creerSons();
  const voix = creerVoix();
  let ferme = false;
  let etiquettes = null; // étiquettes 3D des organes (etiquettes.js), détruites à la fermeture
  let coupe = null; // coupe du trou (coupe.js), foreuses au diamant
  let retour = null, camLien = null; // bouton « Précédent » (coupe-commandes.js) ; angle de vue demandé par l'adresse
  // Événements pour les couches ajoutées par-dessus l'écran (jeu.js : points, badges, défi sécurité ; tactile.js) :
  // « sim:pret », « sim:etape », « sim:quiz », « sim:vue », « sim:coupe », « sim:fermer », émis sur la racine .sm-sim.
  const emettre = (nom, detail = {}) => app.querySelector('.sm-sim')?.dispatchEvent(new CustomEvent(`sim:${nom}`, { detail }));
  const courante = {
    fermer(garderPleinEcran) {
      emettre('fermer');
      ferme = true;
      retirerCouches();
      defaire.forEach((f) => f());
      etiquettes?.detruire?.();
      coupe?.detruire();
      voix.detruire();
      sc.detruire();
      sons.detruire();
      if (!garderPleinEcran && enPleinEcran()) basculerPleinEcran();
      if (window.__sim?.sc === sc) delete window.__sim;
    },
  };
  const progres = (k, txt) => {
    if (ferme) throw new Error('simulation quittée'); // (le reste du chargement s'arrête là, sans bruit : catch plus bas)
    $('#chJauge').style.width = `${Math.round(k * 100)}%`;
    $('#chJaugeBarre').setAttribute('aria-valuenow', String(Math.round(k * 100)));
    $('#chTexte').textContent = ponctuer(txt);
  };
  // un module qui n'a pas pu se charger reste en échec dans la page (cache des modules) : on recharge la page
  $('#reessayer').addEventListener('click', () => location.reload());

  // profondeur du trou au départ : adresse (+prof150), sinon la préférence gardée, sinon 150 m
  const oProf = options.map((o) => /^prof(\d+)$/.exec(o)).find(Boolean);
  const profGardee = lire(CLE_PROF);
  const profDepart = oProf ? Math.min(3000, Number(oProf[1])) : profGardee != null && Number.isFinite(Number(profGardee)) ? Number(profGardee) : PROF_DEFAUT;
  const sim = app.querySelector('.sm-sim');

  (async () => {
  let mod, m;
  try {
    mod = await M.charger();
    if (ferme) return;
    // compiler : les personnages (stm-1500) compilent leurs matériaux avant d'apparaître (scene.js preparer)
    m = await mod.charger({ qualite, pause: attendre, progres, compiler: (o) => sc.preparer(o), profondeur: profDepart });
    if (options.includes('compresseurs')) {
      const C = await import('./compresseurs.js');
      if (ferme) return;
      const c = await C.charger({ qualite, pause: attendre, progres: (k, t) => progres(k, `Compresseurs : ${t}`) });
      m = C.joindre(m, c);
    }
  } catch (err) {
    if (ferme) return;
    console.error(err);
    if (await secourir() || ferme) return; // (page d'une version dépassée : elle se recharge)
    $('#chargement').classList.add('erreur');
    $('#chTexte').hidden = true;
    $('#chJaugeBarre').hidden = true;
    $('#chErreur').hidden = false;
    $('#chDetail').textContent = err?.message || String(err);
    $('#reessayer').focus();
    return;
  }
  if (ferme) return;
  const { INFO } = mod;
  $('#sous').textContent = INFO.sous;
  sc.scene.add(m.objet);
  // décor : galerie et plancher de la visite (foreuses au diamant) ou galerie procédurale
  let gal;
  if (m.decor) {
    gal = m.decor;
    sc.scene.add(gal.groupe);
    sc.limiter(gal.limites);
  } else {
    gal = creerGalerie({ ...m.galerie, qualite });
    sc.scene.add(gal.groupe);
    const G = { largeur: 6, hauteur: 4.2, longueur: 16, x0: -8, ...m.galerie };
    sc.limiter({ x0: G.x0, x1: G.front ?? G.x0 + G.longueur, demi: G.largeur / 2, hauteur: G.hauteur });
  }
  const fx = sc.particules(creerParticules(sc.scene, qualite.particules)); // (moins de particules si l'image est lente)
  // projecteur de travail tourné vers la machine
  sc.projecteur.target.position.set(0, 0.8, 0);
  // un décor peut placer lui-même l'éclairage de la scène (place de travail de la visite : plancher.js)
  gal.eclairer?.(sc);
  // Vue d'une machine. Sur un écran en hauteur (téléphone), une vue peut donner sa variante « etroit », réglée à la
  // main et prise telle quelle ; sinon la caméra recule d'elle-même (scene.js).
  const allerVue = (v, instant = false) => {
    const e = v.etroit && sc.camera.aspect < 0.8 ? v.etroit : null;
    sc.allerA((e || v).pos, (e || v).cible, instant, e ? 1 : undefined);
  };
  // Première étape d'une foreuse au diamant : l'action est à la porte de l'enceinte (l'aide-foreur sort, la verrouille,
  // voyant vert). La simulation s'ouvre donc de ce côté, porte, aide-foreur et foreur dans la même image (la vue « Porte »
  // serre la porte : au téléphone, le foreur y sort de l'écran), puis passe à la vue de la machine quand la rotation
  // commence. Un geste de la personne (vue choisie, caméra déplacée) garde la main.
  const A_LA_PORTE = { pos: [-7, 2.3, 1.9], cible: [-3.1, 1.2, 0], etroit: { pos: [-8.6, 2.25, 1.7], cible: [-2.9, 0.6, 0.42] } };
  let vueAuto = !!m.vues.porte && m.etape === 0 && options.every((o) => /^prof\d+$/.test(o));
  const vueOuverture = vueAuto ? 'porte' : m.vueDepart;
  allerVue(vueAuto ? A_LA_PORTE : m.vues[m.vueDepart], true);
  sc.controls.addEventListener('start', () => { vueAuto = false; });

  // ---------------------------------------------------------------- état de la lecture

  const N = m.etapes.length;
  const reprise = typeof m.allerEtape === 'function';
  // un saut d'étape (Précédent, Suivant, frise, répétition, adresse) remet la porte et le mandrin d'un coup : les sons de
  // manœuvre (sons.js) ne doivent pas le prendre pour une manœuvre
  if (reprise) { const allerEtape0 = m.allerEtape; m.allerEtape = (i) => { sons.recaler(); saut = true; return allerEtape0(i); }; }
  let pause = false, accel = INFO.accelDefaut, suivi = false;
  let pasAPas = false, repete = null, enAttente = false; // enAttente : pas à pas arrêté en fin d'étape
  let quizOn = lire(CLE_QUIZ) === '1', demo = false, demoT = 0, demoVue = 0; // quiz de fin d'étape, mode démo
  // temps de lecture des lignes « En ce moment » (machine.phase()) : la scène attend, entre deux gestes, qu'elles soient lues
  const fil = typeof m.phase === 'function' ? creerLecture() : null;
  const carteFin = $('#finCarte'), fondu = $('#fondu'); // fin de la séquence (plus bas)
  let attendreLecture = lire(CLE_LECTURE) !== '0', saut = false; // réglage ; étape choisie : sa ligne s'affiche tout de suite

  // ---------------------------------------------------------------- frise des étapes

  $('#frise').innerHTML = m.etapes.map((x, i) => `<li><button type="button" class="sm-frise-etape" data-i="${i}" title="${esc(x.titre)}">
    <span class="n">${i + 1}</span><span class="t">${esc(x.titre)}</span><i aria-hidden="true"><b></b></i></button></li>`).join('');
  const boutonsEtape = [...$$('#frise button')];
  if (!reprise) { boutonsEtape.forEach((b) => { b.disabled = true; }); $$('[data-nav]').forEach((b) => { b.hidden = true; }); $('#pasapas').hidden = true; $('#repeter').hidden = true; }

  function aller(i) {
    if (!reprise) return;
    m.allerEtape(i);
    coupe?.sauter?.(); // (l'eau de la coupe : d'un coup elle aussi)
    if (repete !== null) repete = m.etape;
    enAttente = false;
    majLecture();
  }
  // la coupe du trou joue la séquence, ou la descente le long des tiges : « Pause » et Espace l'arrêtent, elle ; agrandie
  // (elle cache la foreuse), les flèches et la télécommande mènent toujours la séquence : elles y ramènent depuis « Trou »,
  // « Bit », « Head » ou « Pièces », à l'étape gardée (coupe.voisin), et ne font jamais avancer la foreuse cachée
  const coupeJoue = () => !!coupe?.ouvert && coupe.joue;
  const coupeCache = () => !!coupe?.ouvert && coupe.grande;
  const coupeSeule = () => coupeJoue() && coupe.grande && (coupe.enSequence || coupe.enRonde);
  // l'étape i qui finit pose-t-elle sa question ? (jamais en démo, en répétition, ni par-dessus la coupe qui joue ou cache la foreuse)
  const questionDue = (i) => quizOn && !demo && !coupeJoue() && !coupeCache() && !!QUIZ[id]?.[i] && repete === null;
  function precedente() { if (coupeCache()) coupe.voisin(-1); else aller(Math.max(0, m.etape - 1)); }
  function suivante() {
    if (coupeCache()) { coupe.voisin(1); return; }
    if (!reprise) return;
    if (enAttente) { pause = false; enAttente = false; majLecture(); return; } // pas à pas : Suivant continue
    // rack vide : plus de tige suivante (la question de la dernière étape passe d'abord, puis le bilan, puis la carte)
    if (m.fini) { if (demo) recommencer(); else if (!carteQuiz.hidden) fermerQuiz(); else montrerFin(); return; }
    const avant = m.etape, question = questionDue(avant);
    if (avant < N - 1) aller(avant + 1);
    else {
      // dernière étape : on termine la manœuvre d'un coup pour passer à la tige suivante
      const rapide = Math.max(...INFO.accel);
      // (la plus longue dernière étape, STM-1500, dure 215 s : 20 000 pas de 1/30 s la couvrent largement)
      for (let k = 0; k < 20000 && m.etape === avant && !m.fini; k++) m.avancer(1 / 30, rapide);
      if (m.fini) { repete = null; sons.recaler(); saut = true; m.oublier?.(); coupe?.sauter?.(); majLecture(); } // (dernière tige : la séquence reste à sa fin)
      else aller(m.etape); // comme un saut d'étape : sons et boyaux recalés, rien n'est joué en rafale
    }
    // l'étape quittée ainsi pose quand même sa question, et la fin de la tige donne le bilan (saut : l'étape n'a pas été
    // regardée jusqu'au bout, jeu.js ne la compte pas)
    if (question) poserQuestion(avant);
    emettre('etape', { avant, apres: m.etape, demo, repete: repete !== null, saut: true, fin: !!m.fini });
  }
  boutonsEtape.forEach((b) => b.addEventListener('click', () => aller(Number(b.dataset.i))));
  $$('[data-nav]').forEach((b) => b.addEventListener('click', () => (b.dataset.nav === 'prec' ? precedente() : suivante())));
  // téléphone en paysage : peu de hauteur, le texte de l'étape et les mesures ne s'ouvrent pas en même temps
  const basEcran = matchMedia('(max-height: 500px)');
  const compact = matchMedia('(max-width: 720px), (max-height: 500px)');
  // coupe du trou ouverte sur un écran bas : la carte de l'étape passe à droite, sous les mesures (même règle)
  const etroit = () => basEcran.matches || (!compact.matches && sim.classList.contains('avec-coupe') && innerHeight <= 900);
  const deplierEtape = (ouvert) => {
    $('#etDeplier').setAttribute('aria-expanded', String(ouvert));
    $('#etDeplier').title = ouvert ? 'Replier le texte de l\'étape' : 'Lire le texte de l\'étape';
    $('#etLire').textContent = ouvert ? 'Replier' : 'Lire';
    $('#etape').classList.toggle('deplie', ouvert);
    if (ouvert && etroit()) deplierMesures(false);
  };
  $('#etDeplier').addEventListener('click', () => {
    const on = $('#etDeplier').getAttribute('aria-expanded') !== 'true';
    deplierEtape(on);
    if (!compact.matches) ecrire(CLE_TEXTE, on ? '1' : '0');
  });
  // au départ : replié sur téléphone ; ailleurs le choix gardé, sinon ouvert s'il y a assez de hauteur ou
  // si la machine n'a pas de ligne « en ce moment » (Cubex : le texte est la seule explication)
  const texteOuvert = () => (lire(CLE_TEXTE) ? lire(CLE_TEXTE) === '1' : innerHeight > 800 || typeof m.phase !== 'function');
  deplierEtape(!compact.matches && texteOuvert());

  // téléphone tourné, fenêtre rétrécie : on passe à la disposition compacte repliée, et on retrouve ses choix au retour
  ecouter(compact, 'change', () => {
    deplierMesures(!compact.matches && lire(CLE_MESURES) !== '0');
    deplierEtape(!compact.matches && texteOuvert());
  });

  // ---------------------------------------------------------------- lecture, pas à pas, répétition, vitesse

  function majLecture() {
    const p = coupeJoue() ? coupe.enPause : pause, mot = p ? (enAttente ? 'Continuer' : 'Lecture') : 'Pause';
    $('#lectureIco').innerHTML = p ? ICONES.lecture : ICONES.pause;
    $('#lectureTxt').textContent = mot;
    $('#lecture').setAttribute('aria-label', mot);
    $('#attente').hidden = !enAttente;
    $('#etape').classList.toggle('attente', enAttente);
    $('#pasapas').setAttribute('aria-pressed', String(pasAPas));
    $('#repeter').setAttribute('aria-pressed', String(repete !== null));
  }
  const basculerLecture = () => {
    if (pause && m.fini && repete === null && !demo && !coupeJoue()) { montrerFin(); return; } // (séquence finie : rien à lire, la carte le redit)
    if (coupeJoue()) { coupe.basculer(); if (!coupe.grande) pause = coupe.enPause; } else pause = !pause; // (petite coupe : la foreuse à côté s'arrête avec elle)
    enAttente = false; majLecture();
  };
  $('#lecture').addEventListener('click', basculerLecture);
  const basculerPas = () => { pasAPas = !pasAPas; if (!pasAPas && enAttente) { pause = false; enAttente = false; } majLecture(); };
  $('#pasapas').addEventListener('click', basculerPas);
  $('#repeter').addEventListener('click', () => {
    repete = repete === null ? m.etape : null;
    if (repete !== null && m.fini && (!carteOuverte || !carteFin.hidden)) pause = false; // (séquence finie : l'étape rejoue tout de suite, majFin)
    majLecture();
  });

  const accels = INFO.accel;
  $('#accel').innerHTML = accels.map((a) => `<button type="button" class="sm-btn" data-accel="${a}" aria-pressed="${a === accel}" title="${a === 1 ? 'Forage en temps réel' : `Forage accéléré ${a} fois`}">×${a}</button>`).join('');
  $('#accel').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-accel]');
    if (!b) return;
    accel = Number(b.dataset.accel);
    $$('#accel [data-accel]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  if (accels.length < 2) $('#vitesse').hidden = true;

  // ---------------------------------------------------------------- vues, suivi, options

  const cles = Object.keys(m.vues);
  $('#vues').innerHTML = cles.map((k, i) => `<button type="button" class="sm-btn" data-vue="${k}" title="Vue ${esc(m.vues[k].nom)}${i < 9 ? ` (${i + 1})` : ''}">${esc(m.vues[k].nom)}</button>`).join('');
  const bSuivre = $('#suivre');
  const majSuivi = (on) => { vueAuto = false; suivi = on; bSuivre.setAttribute('aria-pressed', String(on)); sc.suivre(on ? m.suivre : null); };
  function vue(k) {
    const v = m.vues[k];
    if (!v) return;
    majSuivi(false);
    allerVue(v);
    emettre('vue', { cle: k });
  }
  $('#vues').addEventListener('click', (ev) => { const b = ev.target.closest('[data-vue]'); if (b) vue(b.dataset.vue); });
  if (!m.suivre) bSuivre.hidden = true;
  bSuivre.addEventListener('click', () => majSuivi(!suivi));
  // se déplacer au clavier : on quitte le suivi de la tête (sinon la vue serait ramenée vers elle)
  sc.surDeplacement(() => { vueAuto = false; if (suivi) majSuivi(false); });
  $$('[data-bascule]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.bascule;
    const opts = options.includes(k) ? options.filter((x) => x !== k) : [...options, k];
    location.hash = [id, ...opts].join('+');
  }));

  // ---------------------------------------------------------------- panneaux : réglages, aide

  const panneau = $('#panReglages'), aide = $('#aide'), voile = $('#voile');
  let retourFocus = null, pauseAvantAide = false;
  // Le film de la coupe (ou la descente) attend sous ce qui le couvre (« ? », Réglages, question, bilan, badges, défi) et reprend
  // au même endroit, s'il jouait
  let filmTenu = false;
  function tenirFilm(on) {
    if (on) coupe?.lacherBarre?.(); // (barre orange encore tenue : elle rend le film, puis il attend)
    if (on ? filmTenu || !coupeJoue() || coupe.enPause : !filmTenu) return;
    filmTenu = on;
    coupe.pauserSequence(on);
  }
  // sous un panneau ouvert, le reste de l'écran ne prend ni le clavier ni le lecteur d'écran
  const isoler = (on) => ['.sm-barre', '#mesures', '#cycle', '#afficher', '.sm-coupe', '.et-calque', '.sm-demo'].forEach((q) => { const el = $(q); if (el) el.inert = on; });
  function ouvrirReglages(on = panneau.hidden) {
    if (on !== panneau.hidden) return;
    if (on) retourFocus = document.activeElement;
    panneau.hidden = !on;
    voile.hidden = !on;
    tenirFilm(on || carteOuverte);
    isoler(on);
    $('#reglages').setAttribute('aria-expanded', String(on));
    if (on) panneau.querySelector('[data-fermer]').focus(); else retourFocus?.focus?.();
  }
  function ouvrirAide(on = aide.hidden) {
    if (on !== aide.hidden) return;
    if (on) { ouvrirReglages(false); retourFocus = document.activeElement; }
    const deCoupe = !!coupe?.ouvert && coupe.grande;
    aide.classList.toggle('de-coupe', deCoupe);
    $('#aideTitre').textContent = deCoupe ? 'Regarder le trou' : 'Regarder la machine';
    aide.querySelectorAll('[data-offre]').forEach((x) => { x.hidden = quizOn || !QUIZ[id]; }); // quiz offert tant qu'il est coupé
    aide.hidden = !on;
    // la simulation attend sous l'aide (à la première visite, l'étape 1 passait pendant qu'on la lisait), puis reprend
    // comme elle était
    if (on) pauseAvantAide = pause;
    pause = on || pauseAvantAide;
    tenirFilm(on || carteOuverte);
    majLecture();
    isoler(on);
    // (preventScroll : la carte s'ouvre sur son début, même quand elle est plus haute que l'écran)
    if (on) aide.querySelector('[data-fermer]').focus({ preventScroll: true }); else { ecrire(CLE_AIDE, '1'); retourFocus?.focus?.(); }
  }
  $('#reglages').addEventListener('click', () => ouvrirReglages());
  panneau.querySelector('[data-fermer]').addEventListener('click', () => ouvrirReglages(false));
  voile.addEventListener('click', () => ouvrirReglages(false));
  // l'aide se ferme d'un geste : toucher à côté de la carte
  aide.addEventListener('click', (ev) => { if (ev.target.closest('[data-quiz]')) $('#quiz').click(); if (!ev.target.closest('.sm-aide-carte') || ev.target.closest('[data-fermer]')) ouvrirAide(false); });
  $('#regAide').addEventListener('click', () => ouvrirAide(true));

  // choix en boutons radio (qualité, profondeur) : les flèches passent d'un choix à l'autre, Espace ou Entrée choisit
  $$('.sm-panneau [role="radiogroup"]').forEach((g) => g.addEventListener('keydown', (ev) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
    const l = [...g.querySelectorAll('button:not(:disabled)')], i = l.indexOf(ev.target);
    if (!d || i < 0) return;
    ev.preventDefault();
    l[(i + d + l.length) % l.length].focus();
  }));

  // interface masquée (bouton de la barre, touche H) : il ne reste que la machine, la coupe si elle est ouverte et le
  // bouton « Afficher l'interface »
  const bAfficher = $('#afficher');
  let masquee = false;
  function masquer(on = !masquee) {
    if (on === masquee) return;
    const dedans = on ? !!document.activeElement?.closest?.('.sm-barre, #mesures, #cycle') : document.activeElement === bAfficher;
    masquee = on;
    sim.classList.toggle('sm-nu', on);
    bAfficher.hidden = !on;
    if (dedans) (on ? bAfficher : $('#masquer')).focus({ preventScroll: true });
    $('#annonce').textContent = on ? 'Interface masquée.' : 'Interface affichée.';
  }
  $('#masquer').addEventListener('click', () => masquer(true));
  bAfficher.addEventListener('click', () => masquer(false));

  // son
  const bSon = $('#son');
  const basculerSon = () => { bSon.setAttribute('aria-checked', String(sons.basculer())); };
  bSon.addEventListener('click', basculerSon);
  // voix (option masquée sans API ni voix française)
  voix.surDisponible((ok) => { $('#voixLigne').hidden = !ok; if (!ok && voix.actif) voix.basculer(false); });
  $('#voix').addEventListener('click', () => {
    const on = voix.basculer();
    $('#voix').setAttribute('aria-checked', String(on));
    if (on) direEtape();
  });
  // qualité graphique (préférence gardée ; l'adresse ?qualite= reste prioritaire) : la simulation se recharge
  const { choix, adresse } = qualiteChoisie();
  $$('[data-qualite]').forEach((b) => {
    b.setAttribute('aria-checked', String(b.dataset.qualite === choix));
    b.disabled = adresse;
    b.addEventListener('click', () => {
      if (b.dataset.qualite === choix) return;
      ecrire(CLE_QUALITE, b.dataset.qualite === 'auto' ? null : b.dataset.qualite);
      relancer();
    });
  });
  $('#qualNote').textContent = ponctuer(adresse
    ? `Imposée par l'adresse de la page (${choix}).`
    : `${qualite.note} Changer de qualité recharge la simulation.`);
  // plein écran
  const bPlein = $('#plein'), rPlein = $('#regPlein'), bsPlein = [bPlein]; // (et celui de l'en-tête de la coupe, plus bas)
  if (pleinEcranPossible()) {
    bPlein.hidden = false; rPlein.hidden = false;
    bPlein.addEventListener('click', basculerPleinEcran);
    rPlein.addEventListener('click', basculerPleinEcran);
    const majPlein = () => {
      const on = enPleinEcran();
      for (const b of bsPlein) {
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
      }
      rPlein.querySelector('span').textContent = on ? 'Quitter le plein écran' : 'Plein écran';
    };
    ecouter(document, 'fullscreenchange', majPlein);
    ecouter(document, 'webkitfullscreenchange', majPlein);
    majPlein();
  }
  // capture d'écran : la vue 3D seule, en PNG ; coupe agrandie : la vue du trou montrée, ses noms et sa phrase (coupe-image.js)
  async function capturer() {
    const a = document.createElement('a'), trou = coupeCache(), i = INFO.id || id;
    a.download = trou ? `${nomFichier(i)}-coupe-${nomFichier(coupe.enSequence ? `etape-${coupe.chapitreEnCours}` : coupe.vueCouronne ? 'bit' : coupe.vuePieces ? 'pieces' : coupe.vueTete ? 'head' : 'trou')}.png`
      : `${nomFichier(i)}-etape-${m.etape + 1}-${nomFichier(m.etapes[m.etape].titre)}.png`;
    a.href = trou ? URL.createObjectURL(await coupe.capturer()) : sc.capturer();
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (trou) setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  $('#capture').addEventListener('click', capturer);

  // ---------------------------------------------------------------- mesures

  const mes = $('#mesures');
  const mesTete = $('#mesTete');
  // petit écran (téléphone) : bandeau replié au départ
  const petit = matchMedia('(max-width: 720px), (max-height: 500px)').matches;
  function deplierMesures(on) {
    mesTete.setAttribute('aria-expanded', String(on));
    mes.classList.toggle('replie', !on);
    if (on && etroit()) deplierEtape(false);
  }
  deplierMesures(!petit && lire(CLE_MESURES) !== '0');
  mes.classList.toggle('large', options.includes('compresseurs')); // « Surcompresseur 325 psi · en charge »
  mesTete.addEventListener('click', () => {
    const on = mesTete.getAttribute('aria-expanded') !== 'true';
    deplierMesures(on);
    if (!compact.matches) ecrire(CLE_MESURES, on ? null : '0');
  });
  const ETATS = { ouvert: 'ouvert', ouverte: 'ouvert', ouverts: 'ouvert', ouvertes: 'ouvert', 'fermé': 'ferme', 'fermée': 'ferme', 'fermés': 'ferme', 'fermées': 'ferme', 'en mouvement': 'mouvement' };
  let lignes = [];
  // m.mesures() → [[nom, valeur, nonValidee?, etat?]] : une valeur sans référence porte un astérisque et la note sous
  // la liste ('note' : l'astérisque est déjà dans la valeur, à côté du seul chiffre non validé) ; etat ('vert', 'rouge')
  // impose la couleur de la pastille (porte de l'enceinte : couleur du voyant de la barrure)
  function majMesures() {
    const L = m.mesures(accel).map(([k, v, nv, et]) => [k, nv && nv !== 'note' ? `${v}*` : v, nv, et]);
    if (lignes.length !== L.length) {
      $('#mesListe').innerHTML = L.map(() => '<div><dt></dt><dd><b></b></dd></div>').join('');
      lignes = [...$$('#mesListe > div')].map((d) => ({ k: d.querySelector('dt'), v: d.querySelector('b'), dd: d.querySelector('dd') }));
    }
    L.forEach(([k, v, , et], i) => {
      const l = lignes[i];
      if (l.k.textContent !== k) l.k.textContent = k;
      if (l.v.textContent !== v) {
        l.v.textContent = v;
        const etat = et || ETATS[v] || '';
        l.dd.className = etat ? `sm-etat ${etat}` : '';
      }
    });
    [...$('#mesResume').children].forEach((e, i) => { const t = L[i] ? `${L[i][0]} ${L[i][1]}` : ''; if (e.textContent !== t) e.textContent = t; });
    const nv = L.some((r) => r[2]);
    if ($('#mesNote').hidden === nv) $('#mesNote').hidden = !nv;
  }

  // ---------------------------------------------------------------- affichage de l'étape

  let etapeAff = -1;
  const jaugeAff = { p: '', etape: -1 };
  // Question du quiz, défi ou bilan à l'écran : la voix laisse l'étape (elle lit la question ou la situation), et l'étape
  // qui vient est lue une fois la carte fermée.
  let carteOuverte = false, etapeADire = false, ligneDite = null; // (ligneDite : dernière ligne jaune donnée à la voix)
  function direEtape(choisie = true) {
    if (coupeJoue()) return; // (la voix suit la coupe : direIdee)
    etapeADire = carteOuverte;
    if (carteOuverte) return;
    const E = m.etapes[m.etape];
    // étape qui a ses lignes jaunes : le titre, puis ces lignes, geste par geste (direLigne) ; le texte entier d'abord, la
    // scène l'attendrait une demi-minute. (Étape finie d'elle-même : la phrase en cours se termine avant le titre.)
    voix.dire(!pause && ligneMontree() && m.phase() ? `${E.titre}.` : `${E.titre}. ${E.texte}`, !choisie);
    if (choisie) ligneDite = null;
  }
  // Ligne « en ce moment » à voix haute : une fois, quand elle paraît, après la consigne et le titre. La scène attend la fin
  // de la phrase (majPhase, lecture.js).
  function direLigne() {
    if (!fil || pause || carteOuverte) return;
    const l = ligneMontree() && !coupeJoue() ? fil.ligne : null;
    if (l !== ligneDite) { ligneDite = l; voix.ligne(l); }
  }
  function carte(on) {
    carteOuverte = on || !carteQuiz.hidden || !carteFin.hidden;
    tenirFilm(carteOuverte);
    if (on) etapeADire ||= voix.parle; // (lecture coupée : reprise du début de l'étape)
    if (voix.laisser()) consigneLue = null; // l'étape à l'ouverture (sa consigne pas finie : redite après) ; la question ou la situation du défi à la fermeture
    if (!on && etapeADire) direEtape();
  }
  function majEtape() {
    etapeAff = m.etape;
    const E = m.etapes[etapeAff];
    $('#etNum').textContent = `${etapeAff + 1} / ${N}`;
    $('#etTitre').textContent = ponctuer(E.titre);
    $('#etTexte').textContent = ponctuer(E.texte);
    boutonsEtape.forEach((b, i) => {
      if (i === etapeAff) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('fait', i < etapeAff);
      b.querySelector('b').style.transform = i < etapeAff ? 'scaleX(1)' : 'scaleX(0)';
    });
    $('#annonce').textContent = `Étape ${etapeAff + 1} sur ${N} : ${E.titre}`;
    direEtape(saut);
    if (fil && tetes.length < 2) chercherTetes(); // (les personnages arrivent après la scène)
  }
  // Séquence de la coupe, voix en marche : elle lit la phrase affichée sur la vue. La foreuse lui laisse la voix : mêlées, une consigne de
  // sécurité était hachée et des phrases du film manquaient. Celle qui n'était pas finie est redite en entier au retour à la foreuse.
  let ideeDite = '', voixAuFilm = false;
  function suivreFilm() {
    const film = voix.actif && coupeJoue() && coupe.enSequence;
    if (film === voixAuFilm) return;
    voixAuFilm = film;
    if (voix.laisser()) consigneLue = null;
  }
  function direIdee() {
    const e = voix.actif && !carteOuverte && coupeJoue() && coupe.avecAides ? coupe.panneau.querySelector('.sm-aides-idee') : null;
    const t = e && !e.hidden ? [...e.children].map((x) => x.textContent).filter(Boolean).join('. ') : '';
    if (t === ideeDite) return;
    ideeDite = t;
    if (t) voix.dire(t);
  }
  // Ligne « en ce moment » : sous-étape en cours d'une longue manœuvre (machine.phase(), facultatif), à l'écran le temps
  // de la lire (lecture.js). p : avancement de l'étape ; bruit : ce qui tourne ou tire (machine.son()).
  const elPhase = $('#etPhase');
  let phaseAff = null, attendAff = false;
  // un travailleur marche (tête à plus de 0,45 m/s, valeur non validée) : la scène ne s'arrête pas au milieu d'un pas
  const tetes = [];
  const chercherTetes = () => m.objet.traverse((o) => { if (o.isBone && o.name === 'head' && !tetes.some((h) => h.os === o)) tetes.push({ os: o, x: 0, z: 0, v: 0 }); });
  function marche(dt) {
    let oui = false;
    for (const h of tetes) {
      const e = h.os.matrixWorld.elements;
      if (dt > 0) h.v += (Math.hypot(e[12] - h.x, e[14] - h.z) / dt - h.v) * Math.min(1, dt * 12);
      h.x = e[12]; h.z = e[14];
      oui ||= h.v > 0.45;
    }
    return oui;
  }
  // Texte de l'étape replié (téléphone) et aucune ligne « en ce moment » (forage, Cubex) : la phrase courte de la machine,
  // sinon le début du texte (phrases entières), dit quand même ce qui se passe.
  const PHRASE = 140; // caractères : trois lignes au téléphone
  const phrases = m.etapes.map((E) => E.court || (E.texte.match(/.+?[.!?](?=\s|$)/g) || [E.texte]).reduce((a, x) => (`${a}${x}`.length > PHRASE ? a : a + x)).trim());
  // rien à attendre (ni à lire) quand la ligne n'est pas à l'écran : interface masquée, démo, coupe agrandie ou (téléphone) ouverte
  const ligneMontree = () => !!fil && !masquee && !demo && !(coupe?.ouvert && (coupe.grande || compact.matches));
  function majPhase(dt, p, bruit) {
    let ph = fil && !m.fini ? m.phase() || null : null; // (séquence finie : plus de geste à annoncer)
    if (fil) {
      const enMarche = marche(dt);
      if (saut || !attendreLecture || !ligneMontree()) fil.sauter(ph);
      else {
        fil.maj(dt, ph, {
          p, yeux: aide.hidden && panneau.hidden && !carteOuverte, voix: voix.ligneEn,
          libre: !m.estForage?.() && !(bruit.rotation > 0.15) && !(bruit.treuil > 0.05) && !enMarche,
        });
      }
      ph = fil.ligne;
      if (fil.arret !== attendAff) {
        attendAff = fil.arret;
        elPhase.classList.toggle('attend', attendAff);
        elPhase.title = attendAff ? 'La scène attend la fin de la lecture. Un clic sur la ligne : continuer tout de suite.' : '';
      }
      if (attendAff) elPhase.style.setProperty('--lu', fil.part.toFixed(3));
    }
    if (m.fini) ph = m.finTexte; // (carte de fin fermée : la ligne le redit)
    if (!ph && !$('#etape').classList.contains('deplie')) ph = phrases[m.etape];
    if (ph === phaseAff) return;
    phaseAff = ph;
    elPhase.hidden = !ph;
    elPhase.textContent = ponctuer(ph || '');
  }
  elPhase.addEventListener('click', () => { if (attendAff) { voix.ligne(null, true); fil.sauter(); } });
  if (fil) {
    $('.sm-gestes').insertAdjacentHTML('beforeend', ponctuer(`<li><b>Ligne jaune</b><span>Ce qui se passe. La scène attend la fin de la lecture ; ${tactile ? 'toucher' : 'cliquer sur'} la ligne pour continuer tout de suite</span></li>`));
    $('#lectureLigne').hidden = false;
    $('#attendre').setAttribute('aria-checked', String(attendreLecture));
    $('#attendre').addEventListener('click', () => {
      attendreLecture = !attendreLecture;
      ecrire(CLE_LECTURE, attendreLecture ? null : '0');
      $('#attendre').setAttribute('aria-checked', String(attendreLecture));
    });
  }

  // Consigne de sécurité en cours (machine.consigne(), facultatif) : bandeau dans l'étape. Celle qu'elle remplace avant la fin
  // de sa lecture reste dessous, « Rappel », le temps qui lui manque (lecture.js).
  const consignes = creerRappel();
  let consigneLue = null, hautAff = null, basAff = null; // dernière lue à voix haute ; textes à l'écran
  function majConsigne(dt, saute) {
    const c = (typeof m.consigne === 'function' && m.consigne()) || null;
    if (!c || (voixAuFilm && c !== consigneLue)) consigneLue = null; // (changée pendant le film : dite au retour)
    else if (c !== consigneLue && voix.actif && !pause && !carteOuverte) { consigneLue = c; voix.consigne(`Consigne de sécurité : ${c}`); }
    const { haut, bas } = consignes.maj(dt, c, { saute, montree: !masquee && !(coupe?.ouvert && coupe.grande), yeux: aide.hidden && panneau.hidden && !carteOuverte });
    if (haut !== hautAff) { hautAff = haut; $('#etConsigne').hidden = !haut; $('#etConsigneTxt').textContent = ponctuer(haut || ''); }
    if (bas !== basAff) { basAff = bas; $('#etConsigneAvant').hidden = !bas; $('#etConsigneAvantTxt').textContent = ponctuer(bas || ''); }
  }
  // Ce que dit un personnage (machine.parole(), facultatif) : bulle au-dessus de sa tête, et dite à voix haute quand le
  // son ou la lecture des étapes est en marche.
  const bulle = $('#parole'), vueEl = $('#vue');
  let paroleAff = null, _pv = null, paroleL = -1, paroleW = 0, paroleH = 0, mesG = 0, mesB = 0;
  function majParole() {
    const pa = (typeof m.parole === 'function' && m.parole()) || null;
    const txt = pa?.texte || null;
    if (txt !== paroleAff) {
      paroleAff = txt;
      bulle.hidden = !txt;
      if (txt) {
        $('#paroleQui').textContent = pa.qui || '';
        $('#paroleTxt').textContent = ponctuer(`« ${txt} »`);
        paroleL = -1;
        if (!pause && !voixAuFilm && (voix.actif || sons.actif)) voix.parler(txt);
      }
    }
    if (!txt) return;
    _pv = (_pv || pa.point.clone()).copy(pa.point).project(sc.camera);
    const dehors = _pv.z > 1 || Math.abs(_pv.x) > 1.05 || Math.abs(_pv.y) > 1.05;
    bulle.style.visibility = dehors ? 'hidden' : '';
    if (dehors) return;
    const L = vueEl.clientWidth, H = vueEl.clientHeight;
    if (paroleL !== L) { // tailles relues au changement de texte ou d'écran
      paroleL = L; paroleW = bulle.offsetWidth; paroleH = bulle.offsetHeight;
      const r = $('#mesures').getBoundingClientRect(), droite = r.left > L / 2;
      mesG = droite ? r.left : L; mesB = droite ? r.bottom : 0;
    }
    // la bulle reste dans l'écran (téléphone), et à gauche des mesures quand elles sont à sa hauteur (passage graduel,
    // sur 60 px : elle ne saute pas quand la vue tourne) ; sa pointe suit la tête de celui qui parle
    const x = (_pv.x + 1) / 2 * L, y = (1 - _pv.y) / 2 * H;
    const bord = mesG + (L - mesG) * Math.max(0, Math.min(1, (y - 14 - paroleH - mesB) / 60));
    const g = Math.max(6, Math.min(bord - paroleW - 6, x - paroleW / 2));
    bulle.style.setProperty('--pointe', `${Math.max(14, Math.min(paroleW - 14, x - g)).toFixed(1)}px`);
    bulle.style.transform = `translate3d(${g.toFixed(1)}px,${y.toFixed(1)}px,0) translate(0,-100%)`;
  }

  // ---------------------------------------------------------------- clavier

  // bouton atteint au clavier (Tab) : Espace l'actionne ; après un clic de souris, Espace reste « lecture ou pause »
  let parTab = false;
  ecouter(window, 'pointerdown', () => { parTab = false; }, true);
  ecouter(window, 'keydown', (ev) => { if (ev.key === 'Tab') parTab = true; }, true);
  ecouter(window, 'keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const t = ev.target;
    if (t?.closest?.('input, select, textarea, [contenteditable=""], [contenteditable="true"]')) return;
    const k = ev.key;
    if (k === 'Escape') {
      if (!aide.hidden) ouvrirAide(false);
      else if (!panneau.hidden) ouvrirReglages(false);
      else if (!carteQuiz.hidden) fermerQuiz();
      else if (!carteFin.hidden) fermerFin();
      else if (masquee) masquer(false);
      else if (demo) basculerDemo(false);
      else if (coupe?.ouvert && coupe.vuesOuvertes) coupe.vuesRapides(false);
      else if (coupe?.ouvert && coupe.grande) coupe.agrandir(false);
      else return;
      ev.preventDefault();
      return;
    }
    if (k === '?') { ev.preventDefault(); ouvrirAide(); return; }
    if (!aide.hidden || !panneau.hidden || !carteQuiz.hidden || !carteFin.hidden) return; // les touches restent aux boutons du panneau
    if (k === ' ' && parTab && t?.closest?.('button')) return;
    const enSeq = coupeJoue() && coupe.enSequence; // (petite fenêtre aussi : ces touches mènent la séquence, comme Espace ; les ‹ › de l'écran, la foreuse)
    const fait = () => ev.preventDefault(), cachee = coupeCache(); // (foreuse cachée par la coupe agrandie : ses touches à elle se taisent)
    // dans une carte (quiz, réglages), Espace actionne le bouton en focus : la lecture ne repart pas derrière
    if (k === ' ' && t?.closest?.('[role="dialog"] button')) return;
    if (k === ' ' || k === 'Spacebar') { fait(); basculerLecture(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { fait(); if (enSeq) coupe.voisin(-1); else precedente(); } // (Page précédente, Page suivante : télécommande de présentation)
    else if (k === 'ArrowRight' || k === 'PageDown') { fait(); if (enSeq) coupe.voisin(1); else suivante(); }
    else if (k === 'p' || k === 'P') { fait(); if (coupe?.ouvert && coupe.enSequence) coupe.pasAPas(); else if (reprise && !cachee) basculerPas(); }
    else if (/^[1-9]$/.test(k)) { if (cles[Number(k) - 1]) { fait(); vue(cles[Number(k) - 1]); } }
    else if (k === 't' || k === 'T') { if (!bSuivre.hidden && !cachee) { fait(); bSuivre.click(); } }
    else if (k === 'e' || k === 'E') { const b = $('#etiquettes'); if (b && !b.hidden && !cachee) { fait(); b.click(); } }
    else if (k === 'f' || k === 'F') { if (pleinEcranPossible()) { fait(); basculerPleinEcran(); } }
    else if (k === 'h' || k === 'H') { fait(); if (masquee || !cachee) masquer(); }
    else if (k === 'm' || k === 'M') { fait(); basculerSon(); }
    else if (k === 'i' || k === 'I') { fait(); capturer(); }
    else if (k === 'c' || k === 'C') { if (coupe) { fait(); $('#coupe').click(); } }
  });

  // ---------------------------------------------------------------- boucle

  let tHud = 0;
  const silence = { moteur: 0, rotation: 0, eau: 0, air: 0, frappe: 0, roc: 0, pompe: 0 };
  // volume des sons selon la distance de la caméra à la machine (tête suivie, relue 4 fois par seconde) et à la porte
  const oreille = { position: sc.camera.position, machine: null };
  // Coupe agrandie : la foreuse, cachée derrière, n'est plus posée (boyaux compris). Elle l'est encore si on l'entend (la
  // vitesse du treuil se mesure en la posant) ou si la caméra la suit. Au retour, l'image suivante la repose ; si elle a avancé
  // entre-temps (pas pendant un film de la coupe, où elle attend), d'abord 1,2 s par pas de 0,1 s : boyaux et foreur arrivent presque au repos,
  // sans coup de fouet.
  let aCaler = false; // chantier remis au départ (recommencer) : boyaux et foreur posés presque au repos, comme au retour de la coupe
  let tCache = null, lieuCache = 0, lieuVu = 0; // (heure et place de la foreuse à sa dernière pose, place à la dernière image cachée)
  const lieu = () => m.etape + (m.progression?.() || 0);
  function poserVisible(t) {
    const cachee = !!coupe?.ouvert && coupe.grande && (coupe.enSequence || coupe.enRonde || (!sons.actif && !suivi));
    if (cachee && tCache !== null) { lieuVu = lieu(); return; }
    if (aCaler || (tCache !== null && lieuVu !== lieuCache)) for (let u = Math.max(tCache ?? 0, t - 1.2) + 0.1; u < t - 1e-3; u += 0.1) m.poser(u);
    aCaler = false;
    m.poser(t);
    tCache = cachee ? t : null;
    if (cachee) lieuCache = lieuVu = lieu();
  }
  sc.surImage((dt, t) => {
    questionRetenue();
    majFin(dt);
    const avant = m.etape, dejaFini = m.fini;
    // coupe agrandie qui joue son film (séquence, « Head », « Bit », « Pièces ») : la foreuse, cachée derrière, attend (ni quiz, ni voix, ni bruit de ses étapes)
    const arret = pause || coupeSeule();
    if (!arret && !fil?.arret) m.avancer(dt, accel); // (la scène attend, entre deux gestes, que la ligne soit lue)
    if (m.etape !== avant || (m.fini && !dejaFini)) {
      // fin d'étape : répétition (l'étape rejoue), puis pas à pas (pause au début de l'étape qui vient)
      if (repete !== null && (m.etape !== repete || m.fini) && reprise) m.allerEtape(repete);
      if (pasAPas && !m.fini) { pause = true; enAttente = true; $('#attenteNum').textContent = avant + 1; majLecture(); }
      if (questionDue(avant)) poserQuestion(avant);
      if (demo) etapeDemo();
      emettre('etape', { avant, apres: m.etape, demo, repete: repete !== null, fin: !!m.fini });
    }
    // Séquence de la coupe : le manomètre d'eau de la console suit son cadran (même pression, image précédente)
    m.eauImposee?.(coupe?.ouvert && coupe.enSequence ? coupe.eau : null);
    poserVisible(t);
    if (!arret) m.effets(dt, fx);
    if (coupe?.ouvert) coupe.maj(pause ? 0 : dt, m.fond());
    if (camLien && coupe?.ouvert && coupe.pose.scene === (coupe.vueTete ? 'tete' : 'trou')) { // (vue prête)
      // seulement tournée : la séquence la suit ; approchée ou déplacée : prise une fois le cadrage posé (les premières images de la
      // coupe agrandie se cadrent encore : prise trop tôt, la vue du lien restait 15 % trop loin)
      const tournee = camLien.zoom === 1 && !camLien.decal.some(Boolean), r = coupe.pose.dist.toFixed(2);
      camLien.calme = coupe.pose.pret && r === camLien.r ? camLien.calme + 1 : 0; camLien.r = r; if (coupe.pose.pret) camLien.t = (camLien.t || 0) + dt;
      if ((tournee && coupe.enSequence) || camLien.calme >= 2 || camLien.t > 1) { coupe.saisir(tournee); coupe.explorer(camLien); camLien = null; }
    }
    if (demo && coupeSeule()) basculerDemo(false); // (film de la coupe agrandi pendant la démo : c'est lui qu'on regarde)
    if (demo) { demoT += dt; if (demoT > 9) { demoT = 0; vueDemoSuivante(); } }
    fx.maj(arret ? 0 : dt, 0);
    fx.echelle(sc.renderer.domElement.height / (2 * Math.tan((sc.camera.fov * Math.PI) / 360)));
    const bruit = m.son();
    sons.maj(arret ? silence : bruit, dt, oreille);
    sc.trembler(arret ? 0 : m.tremblement());
    if (m.etape !== etapeAff) majEtape();
    const p = reprise && m.progression ? m.progression() : 0, saute = saut;
    majPhase(dt, p, bruit);
    saut = false;
    if (vueAuto && (m.etape !== 0 || bruit.rotation > 0.15)) { vueAuto = false; allerVue(m.vues[m.vueDepart]); emettre('vue', { cle: m.vueDepart, auto: true }); }
    suivreFilm();
    majConsigne(dt, saute);
    direLigne();
    majParole();
    direIdee();
    if (p.toFixed(3) !== jaugeAff.p || etapeAff !== jaugeAff.etape) { // (écrite seulement quand elle change)
      jaugeAff.p = p.toFixed(3); jaugeAff.etape = etapeAff;
      boutonsEtape[etapeAff]?.querySelector('b').style.setProperty('transform', `scaleX(${jaugeAff.p})`);
      $('#etJauge').style.transform = `scaleX(${jaugeAff.p})`;
    }
    tHud -= dt;
    if (tHud <= 0) { tHud = 0.25; majMesures(); if (sons.actif && m.suivre) oreille.machine = m.suivre(); }
  });
  // rangée qui défile (téléphone) : bord estompé tant qu'il reste des commandes à droite
  const defile = $('#defile');
  const majDefile = () => defile.classList.toggle('au-bout', defile.scrollLeft + defile.clientWidth >= defile.scrollWidth - 4);
  defile.addEventListener('scroll', majDefile, { passive: true });
  ecouter(window, 'resize', majDefile);

  majLecture();
  majMesures();
  mes.hidden = false;
  $('#cycle').hidden = false;
  majDefile();
  // accès pour les essais automatisés (scripts de capture)
  window.__sim = { sc, m, gal, fx, sons, creerSons, get coupe() { return coupe; }, lecture: fil };
  // étiquettes 3D des organes (bouton « Étiquettes », touche E) : la machine donne ses repères par m.reperes()
  if (m.reperes) etiquettes = installerEtiquettes({ racine: app.querySelector('.sm-sim'), sc, m, bouton: $('#etiquettes') });
  // ---------------------------------------------------------------- quiz de fin d'étape (quiz.js)

  const carteQuiz = $('#quizCarte');
  if (QUIZ[id]) {
    $('#quizLigne').hidden = false;
    $('#quiz').setAttribute('aria-checked', String(quizOn));
    $('#quiz').addEventListener('click', () => { quizOn = !quizOn; ecrire(CLE_QUIZ, quizOn ? '1' : null); $('#quiz').setAttribute('aria-checked', String(quizOn)); });
  }
  let quizPause = false, Qc = null, etQ = 0, etRetenue = null; // lecture qui tournait avant la question (elle reprend après), question posée, son étape ; étape dont la question attend que Réglages se ferme
  // Plusieurs questions par étape (quiz.js) : elles viennent dans un ordre mélangé, sans en répéter une avant d'avoir
  // posé toutes celles de l'étape. Les choix sont aussi mélangés à l'affichage (data-k garde leur rang dans quiz.js).
  const melanger = (l) => { for (let a = l.length - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); [l[a], l[b]] = [l[b], l[a]]; } return l; };
  const tirages = {};
  function questionDe(i, k) {
    const liste = [].concat(QUIZ[id][i]);
    if (k != null) return liste[k % liste.length];
    if (!tirages[i]?.length) tirages[i] = melanger(liste.map((_, j) => j));
    return liste[tirages[i].shift()];
  }
  function poserQuestion(i, k) {
    if (carteQuiz.hidden && etRetenue === null) quizPause = !pause; // (Suivant touché sous une question ouverte : la première a déjà mis en pause)
    pause = true; majLecture();
    // Réglages ouvert : au téléphone il couvrait la question, et ailleurs le doigt en route vers un réglage y répondait. Elle
    // attend qu'il se ferme (questionRetenue), la simulation aussi ; le bilan de la tige vient après elle (jeu.js).
    if (!panneau.hidden) { etRetenue = i; carteQuiz.dataset.attend = ''; return; }
    const Q = (Qc = questionDe(i, k));
    etQ = i;
    $('#quizEtape').textContent = ponctuer(`fin de l'étape ${i + 1} : ${m.etapes[i].titre}`);
    $('#quizQ').textContent = ponctuer(Q.q);
    $('#quizChoix').innerHTML = melanger(Q.choix.map((c, j) => `<button type="button" class="sm-btn" data-k="${j}">${ponctuer(esc(c))}</button>`)).join('');
    $('#quizPourquoi').hidden = true;
    $('#quizSuite').hidden = true;
    $('#quizPasser').hidden = false;
    carteQuiz.hidden = false;
    carte(true);
    voix.dire(`${Q.q} ${[...$$('#quizChoix button')].map((b, j) => `Choix ${j + 1} : ${b.textContent}.`).join(' ')}`);
    $('#quizChoix button').focus();
  }
  // plus rien devant : la question retenue est posée (quiz coupé ou démo lancée dans Réglages : la lecture reprend sans elle)
  function questionRetenue() {
    if (etRetenue === null || !panneau.hidden || !aide.hidden || carteOuverte) return;
    delete carteQuiz.dataset.attend;
    if (quizOn && !demo) poserQuestion(etRetenue);
    else { if (quizPause) { pause = false; majLecture(); } quizPause = false; }
    etRetenue = null;
  }
  $('#quizChoix').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-k]');
    if (!b || !$('#quizSuite').hidden) return;
    const Q = Qc;
    const k = Number(b.dataset.k);
    $$('#quizChoix button').forEach((x) => { const j = Number(x.dataset.k); x.disabled = true; x.classList.toggle('bonne', j === Q.bonne); x.classList.toggle('mauvaise', j === k && k !== Q.bonne); });
    const p = $('#quizPourquoi');
    const verdict = k === Q.bonne ? 'Bonne réponse.' : Q.danger ? 'Non, c\'est dangereux : une pièce en mouvement peut blesser gravement ou tuer.' : 'Pas tout à fait.';
    p.innerHTML = ponctuer(`<strong>${verdict}</strong> ${esc(Q.pourquoi)}`
      + (Q.source ? `<small class="sm-quiz-source">Source : ${esc(Q.source)}</small>` : '')
      + (Q.aValider ? '<small class="sm-quiz-avalider">Question ajoutée, à valider par le formateur.</small>' : ''));
    voix.dire(`${verdict} ${k === Q.bonne ? '' : `La bonne réponse : ${Q.choix[Q.bonne]}.`} ${Q.pourquoi}`);
    emettre('quiz', { bonne: k === Q.bonne, question: Q.q, reponse: Q.choix[Q.bonne], etape: etQ });
    p.hidden = false;
    $('#quizSuite').hidden = false;
    $('#quizPasser').hidden = true;
    $('#quizSuite').focus();
    // bonne réponse : le temps de lire pourquoi, et la séquence continue d'elle-même (réponse manquée ou lue à voix haute : un clic)
    if (k === Q.bonne && !voix.actif) arretQuiz = compter(carteQuiz, $('#quizSuite'), Math.min(16, 5 + p.textContent.length / 22), fermerQuiz);
  });
  let arretQuiz = null;
  const fermerQuiz = () => { arretQuiz?.(); if (carteQuiz.contains(document.activeElement)) $('#lecture').focus({ preventScroll: true }); carteQuiz.hidden = true; if (quizPause) { pause = false; majLecture(); } quizPause = false; carte(false); };
  $('#quizSuite').addEventListener('click', fermerQuiz);
  $('#quizPasser').addEventListener('click', fermerQuiz);
  // essais automatisés : poser la question k de la fin de l'étape i ; rang affiché de la bonne réponse
  if (QUIZ[id]) Object.assign(window.__sim, {
    quiz: (i, k) => poserQuestion(i, k),
    quizBonne: () => [...$$('#quizChoix button')].findIndex((x) => Number(x.dataset.k) === Qc?.bonne),
  });

  // ---------------------------------------------------------------- fin de la séquence (rack vide : m.fini, cycle.js)

  // La dernière tige finit comme les autres (sa question, puis son bilan : jeu.js) ; ensuite une carte le dit en une phrase et
  // propose « Recommencer ». Le chantier est remis comme au départ derrière un fondu noir, jamais sous les yeux. En démo, la
  // phrase passe au bandeau et la séquence recommence d'elle-même.
  let finVue = false, finCalme = 0, finPause = false; // carte déjà montrée ; temps (s) sans autre carte à l'écran ; lecture qui tournait
  let remise = 0, tFondu = 0; // fondu : 1, l'écran noircit ; 2 et plus, chantier remis, images à attendre ; -1, la vue revient
  const T_FONDU = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400; // ms (.sm-fondu, ecran.css)
  defaire.push(() => clearTimeout(tFondu));
  $('#finTexte').textContent = ponctuer(m.finTexte);
  function montrerFin() {
    if (!carteFin.hidden || remise || carteOuverte || etRetenue !== null) return; // (question, bilan, badges ou défi : elle vient après)
    finVue = true; finPause = !pause;
    pause = true; enAttente = false; majLecture();
    carteFin.hidden = false;
    carte(true);
    voix.dire(`Fin de la séquence. ${m.finTexte}`);
    emettre('fin');
    $('#finRecommencer').focus({ preventScroll: true });
    arretFin = compter(carteFin, $('#finRecommencer'), 15, recommencer);
  }
  let arretFin = null; // (sans réponse, la carte recommence d'elle-même : compte.js)
  function fermerFin() {
    if (carteFin.hidden) return;
    arretFin?.();
    if (carteFin.contains(document.activeElement)) $('#lecture').focus({ preventScroll: true });
    carteFin.hidden = true;
    if (m.fini) etapeADire = false; // (la dernière étape n'est pas relue ; une étape choisie sous la carte l'est, et elle joue)
    else if (finPause) { pause = false; majLecture(); }
    finPause = false;
    carte(false);
  }
  function recommencer() {
    if (remise) return; // (double toucher)
    remise = 1;
    fondu.hidden = false; void fondu.offsetWidth;
    fondu.classList.add('noir');
    tFondu = setTimeout(() => {
      m.recommencer();
      sons.recaler(); saut = true; aCaler = true; coupe?.sauter?.(); // comme un saut d'étape
      pause = false; enAttente = false; repete = null; finPause = false;
      majLecture();
      etapeADire = false; // (la nouvelle étape est lue avec son titre, une seule fois : majEtape)
      fermerFin();
      if (demo) { demoT = 0; demoVue = 0; etapeDemo(); }
      vueAuto = !!m.vues.porte && !demo && !suivi; // la vue d'ouverture, elle aussi
      if (!suivi) allerVue(vueAuto ? A_LA_PORTE : m.vues[m.vueDepart], true);
      remise = 4; // (la nouvelle scène est dessinée avant que le noir s'en aille)
    }, T_FONDU);
  }
  function majFin(dt) {
    if (remise > 1 && --remise === 1) {
      remise = -1;
      fondu.classList.remove('noir');
      tFondu = setTimeout(() => { fondu.hidden = true; remise = 0; }, T_FONDU);
    }
    if (!m.fini) { finVue = false; finCalme = 0; fermerFin(); return; } // (étape choisie dans la frise : elle rejoue)
    if (remise) return;
    if (repete !== null && !pause) { m.allerEtape(repete); return; } // « Répéter » touché à la fin
    if (demo) {
      if (pause) return;
      if (!finVue) { finVue = true; $('#demoTitre').textContent = ponctuer(m.finTexte); voix.dire(`Fin de la séquence. ${m.finTexte}`); }
      finCalme += dt;
      if (finCalme > 6 && !voix.parle) recommencer();
      return;
    }
    const libre = carteQuiz.hidden && etRetenue === null && !carteOuverte && panneau.hidden && aide.hidden && !coupeSeule();
    finCalme = libre ? finCalme + dt : 0;
    if (!finVue && finCalme > 0.5) montrerFin();
  }
  $('#finFermer').addEventListener('click', fermerFin);
  $('#finRecommencer').addEventListener('click', recommencer);

  // ---------------------------------------------------------------- lien vers l'étape en cours

  /** Lien qui rouvre exactement la vue montrée : { url, quoi }. (Coupe agrandie en séquence : l'étape de la foreuse, cachée,
   *  n'y est pas.) */
  function lienVue() {
    const opts = options.filter((o) => !OPTION_VUE.test(o) && !/^(etape\d+|demo)$/.test(o));
    if (!coupeSeule()) opts.push(`etape${m.etape + 1}`);
    opts.push(...optionsVue(coupe, true)); // (l'arrêt qu'on voit)
    if (m.fond && profDepart !== PROF_DEFAUT && !opts.some((o) => /^prof\d+$/.test(o))) opts.push(`prof${profDepart}`);
    const url = new URL(location.href);
    url.hash = [id, ...opts].join('+');
    return { url: url.href, quoi: nomVue(coupe) || `étape ${m.etape + 1} (${m.etapes[m.etape].titre})` };
  }
  /** Copie le lien et le dit dans l'élément n (presse-papiers refusé : le lien, prêt à copier). */
  async function copierLien(n) {
    const { url, quoi } = lienVue();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch { /* presse-papiers refusé */ }
    n.innerHTML = ponctuer(ok ? `Lien copié : ${esc(quoi)}` : `Copie ce lien : <input readonly aria-label="Lien" value="${esc(url)}">`);
    n.hidden = false;
    n.querySelector('input')?.select();
    return ok;
  }
  $('#lien').addEventListener('click', () => copierLien($('#lienNote')));

  // ---------------------------------------------------------------- mode démo : le cycle tourne seul, caméra qui change de vue

  const ordreVues = cles.filter((k) => k !== 'ensemble');
  function vueDemoSuivante() {
    demoVue = (demoVue + 1) % (ordreVues.length + 1);
    const k = demoVue === 0 ? m.vueDepart : ordreVues[demoVue - 1];
    if (m.vues[k]) allerVue(m.vues[k]);
  }
  function etapeDemo() {
    $('#demoTitre').textContent = ponctuer(`${m.etape + 1}. ${m.etapes[m.etape].titre}`);
  }
  // Démo : c'est la foreuse qu'on regarde. La coupe y est petite et en direct : agrandie, elle la cachait, et le film de la
  // coupe la figeait derrière lui. Démo finie, la coupe revient comme la personne l'avait laissée, sauf si elle y a touché.
  let coupeAvant = null;
  const vueEnDemo = () => optionsVue(coupe).filter((o) => !/^cam/.test(o)).join();
  function coupeEnDemo(on) {
    if (!coupe) return;
    if (on) {
      const { ouvert, grande, pose } = coupe, film = coupe.enSequence ? [coupe.chapitreEnCours - 1, coupe.avance, coupe.enPause] : null;
      const avant = coupeAvant || { ouvert, grande, film, cam: camLien || (pose.prise ? pose.voulu : null) };
      camLien = null;
      if (grande) coupe.agrandir(false);
      if (!ouvert) $('#coupe').click();
      if (coupe.joue) coupe.trou();
      coupeAvant = { ...avant, vue: vueEnDemo() };
    } else if (coupeAvant) {
      const { ouvert, grande, film, cam, vue } = coupeAvant;
      coupeAvant = null;
      if (vueEnDemo() !== vue) return;
      if (film) { coupe.chapitre(...film); camLien = cam; }
      if (grande) coupe.agrandir(true);
      if (!ouvert) $('#coupe').click();
    }
  }
  function basculerDemo(on = !demo) {
    demo = on;
    finVue = false; finCalme = 0; // (séquence finie : dite au bandeau, ou sur la carte)
    app.querySelector('.sm-sim').classList.toggle('en-demo', on);
    $('#demoBandeau').hidden = !on;
    if (on) {
      ouvrirReglages(false);
      masquer(false);
      if (!carteQuiz.hidden) fermerQuiz();
      fermerFin();
      pasAPas = false; repete = null; enAttente = false; pause = false;
      majSuivi(false);
      demoT = 0; demoVue = 0;
      allerVue(m.vues[m.vueDepart]);
      etapeDemo();
      $('#demoStop').focus();
    }
    coupeEnDemo(on);
    majLecture();
  }
  $('#demo').addEventListener('click', () => basculerDemo(true));
  $('#demoStop').addEventListener('click', () => basculerDemo(false));

  // coupe du trou (foreuses au diamant) : bouton « Coupe du trou », touche C, ou adresse …#stm-1500+coupe (+grande :
  // agrandie, +tete : vue de la tête du tube intérieur, +sequence : tout le cycle chapitre par chapitre, +chap5 : à partir
  // du chapitre 5, +pasapas ; +couronne, +pieces, +hachure, +sansaides, +cam… : coupe-commandes.js)
  if (m.fond) {
    // remontée le long des tiges jusqu'au collet : la vue principale montre la place de travail au collet et la coupe
    // se ferme pour la laisser voir ; au départ d'une descente, la vue principale va aussi au collet
    coupe = creerCoupe(app.querySelector('.sm-sim'), {
      serie: m.carottier,
      qualite,
      sons,
      auCollet: (quand) => {
        if (m.vues.collet) allerVue(m.vues.collet);
        if (quand === 'arrivee') majCoupe(false);
      },
    });
    const bCoupe = $('#coupe');
    bCoupe.hidden = false;
    // agrandie, elle prend la place de la barre du haut : « ? » et « Plein écran » passent dans son en-tête
    const bAide = document.createElement('button');
    Object.assign(bAide, { type: 'button', className: 'sm-btn sm-icone sm-coupe-btn sm-coupe-aide', title: 'Aide : gestes et touches (?)', innerHTML: ICONES.aide });
    bAide.setAttribute('aria-label', 'Aide : gestes et touches');
    bAide.addEventListener('click', () => ouvrirAide(true));
    coupe.panneau.querySelector('[data-agrandir]').before(bAide);
    if (pleinEcranPossible()) {
      const b = bPlein.cloneNode(true);
      b.removeAttribute('id'); b.classList.add('sm-coupe-btn', 'sm-coupe-plein');
      b.addEventListener('click', basculerPleinEcran);
      coupe.panneau.querySelector('[data-agrandir]').before(b);
      bsPlein.push(b);
    }
    // petit écran (téléphone, tablette debout) : dans la petite fenêtre, la barre et le texte cachent le dessin ; elle
    // s'ouvre agrandie (sauf en démo : la scène reste visible)
    const coupeSerree = matchMedia('(max-width: 720px), (max-height: 500px), (max-width: 1024px) and (orientation: portrait)');
    // film : ouverte par son bouton ou la touche C, la coupe montre tout de suite le film, en grand (François, 2026-12-25 :
    // « pas trop de clique » ; avant, « Agrandir » puis « Séquence »). Refermée en route, elle reprend où elle était.
    const majCoupe = (on, film = false) => {
      coupe.ouvrir(on);
      if (on && !demo && !coupe.grande && (film || coupeSerree.matches)) coupe.agrandir(true);
      if (on && film) { if (coupe.enSequence) coupe.pauserSequence(false); else if (!coupe.joue) coupe.reprendre(); }
      placerCommandes(); bCoupe.setAttribute('aria-pressed', String(on)); sim.classList.toggle('avec-coupe', on); majLecture(); if (on && etroit() && !mes.classList.contains('replie')) deplierEtape(false); emettre('coupe', { ouvert: on }); retour?.suivre();
    };
    // Réglages : profondeur du trou au départ (recharge la simulation)
    $('#profLigne').hidden = false;
    $$('[data-prof]').forEach((b) => {
      b.setAttribute('aria-checked', String(Number(b.dataset.prof) === profDepart));
      b.disabled = !!oProf;
      b.addEventListener('click', () => {
        if (Number(b.dataset.prof) === profDepart) return;
        ecrire(CLE_PROF, Number(b.dataset.prof) === PROF_DEFAUT ? null : b.dataset.prof);
        relancer();
      });
    });
    $('#profNote').textContent = oProf
      ? `Imposée par l'adresse de la page (${profDepart} m).`
      : 'Tiges de 10 pi (3,048 m) déjà vissées jusqu\'au fond. Changer la profondeur recharge la simulation.';
    bCoupe.addEventListener('click', () => majCoupe(!coupe.ouvert, !demo));
    coupe.panneau.addEventListener('fermee', () => majCoupe(false));
    for (const t of ['lecture', 'sequence', 'descente']) coupe.panneau.addEventListener(t, () => majLecture());
    // ordinateur (et téléphone couché : la pause seule), coupe agrandie hors de la séquence : pause et vitesse passent au bout de la barre brune
    // (.avec-cmd, ecran.css). Le dessin a ainsi la même place à toutes les vues, et l'en-tête ne bouge pas.
    const elCmd = $('#cycle .sm-commandes'), barreCoupe = coupe.panneau.querySelector('.sm-seq'), ordi = matchMedia('(min-width: 930px) and (min-height: 501px), (min-width: 700px) and (max-height: 500px)');
    const placerCommandes = () => {
      const on = coupe.ouvert && coupe.grande && !coupe.enSequence && ordi.matches;
      if (on === coupe.panneau.classList.contains('avec-cmd')) return;
      coupe.panneau.classList.toggle('avec-cmd', on);
      (on ? barreCoupe : $('#cycle')).append(elCmd);
    };
    for (const t of ['agrandie', 'sequence']) coupe.panneau.addEventListener(t, placerCommandes);
    ecouter(ordi, 'change', placerCommandes);
    coupe.panneau.addEventListener('sequence', () => { filmTenu = false; tenirFilm(carteOuverte); }); // (film ouvert sous une question : il attend)
    // coupe agrandie : elle couvre la carte de l'étape et s'arrête au-dessus des commandes (lecture, vitesse, vues),
    // dont la hauteur est suivie
    const hCycle = () => sim.style.setProperty('--h-cycle', `${elCmd.offsetHeight}px`);
    if (typeof ResizeObserver !== 'undefined') { const roCycle = new ResizeObserver(hCycle); roCycle.observe(elCmd); defaire.push(() => roCycle.disconnect()); }
    hCycle();
    // étape gardée (« Séquence 12/20 ») et vue laissée : coupe-commandes.js. Revenu sur cette page (F5, Précédent, Suivant,
    // qualité ou profondeur changée) : la coupe comme on l'avait laissée ; sinon, celle de l'adresse
    const memoire = creerMemoire(id, coupe, options);
    defaire.push(() => memoire.detruire());
    camLien = ouvrirVue(coupe, memoire.vue(history.state?.coupe) || options, () => majCoupe(true));
    if (!coupe.ouvert && history.state?.coupe) { majCoupe(true); if (history.state.coupe > 1) coupe.agrandir(true); }
    retour = creerRetour({
      niveau: () => (coupe.ouvert ? (coupe.grande ? 2 : 1) : 0),
      poser: (n) => { if (n && coupe.grande !== (n > 1)) coupe.agrandir(n > 1); if (coupe.ouvert !== (n > 0)) majCoupe(n > 0); }, // (fermée agrandie, elle se rouvre agrandie)
    });
    defaire.push(() => retour.detruire());
    retour.suivre();
    coupe.panneau.addEventListener('agrandie', () => { retour.suivre(); majLecture(); });
    // « Copier le lien » : le bouton répond « Lien copié » ; presse-papiers refusé : le lien, sur la vue, prêt à copier
    const avis = coupe.panneau.querySelector('.sm-coupe-avis');
    let tAvis = 0;
    avis.addEventListener('pointerdown', (ev) => ev.stopPropagation()); // (le lien se sélectionne : pas un geste de la vue)
    const bLiens = [...coupe.panneau.querySelectorAll('[data-lien]')], mots = bLiens.map((b) => b.innerHTML); // (en-tête ; séquence : dans sa barre)
    const rendre = () => { avis.hidden = true; bLiens.forEach((b, i) => { b.classList.remove('copie'); b.innerHTML = mots[i]; }); };
    bLiens.forEach((b) => b.addEventListener('click', async () => {
      const ok = await copierLien(avis);
      clearTimeout(tAvis); rendre();
      if (ok) {
        $('#annonce').textContent = avis.textContent;
        bLiens.forEach((x) => { x.classList.add('copie'); x.innerHTML = `${ICONES.fait}${x.querySelector('span') ? '<span>Lien copié</span>' : ''}`; });
      } else { avis.hidden = false; avis.querySelector('input').select(); }
      tAvis = setTimeout(rendre, ok ? 2600 : 20000);
    }));
    defaire.push(() => clearTimeout(tAvis));
    majDefile();
  }
  // adresse …#stm-1500+etape3 : ouvre directement l'étape 3 ; …+demo : lance le mode démo
  const oEtape = options.map((o) => /^etape(\d+)$/.exec(o)).find(Boolean);
  if (oEtape && reprise) { m.allerEtape(Number(oEtape[1]) - 1); majEtape(); }
  if (options.includes('demo')) basculerDemo(true);
  // Préparation de l'affichage sous l'écran de chargement (matériaux compilés, textures envoyées, première image) :
  // la scène apparaît sans les secondes d'image figée du premier rendu.
  progres(1, 'Préparation de l\'affichage…');
  await sc.preparer();
  if (ferme) return;
  $('#chargement').classList.add('fini');
  const tFin = setTimeout(() => $('#chargement')?.remove(), 600);
  defaire.push(() => clearTimeout(tFin));
  // première visite : les gestes en une ligne, par-dessus la scène qui joue (avant : toute l'aide, à fermer d'un clic). La ligne s'en
  // va au premier geste, ou d'elle-même (compte : ecran.css) ; toute l'aide reste sous « ? » et dans les réglages.
  if (!lire(CLE_AIDE) && !demo && !coupeCache() && !/[?&]aide=non\b/.test(location.search)) {
    const astuce = $('#astuce'), geste = (ev) => { if (!astuce.contains(ev.target)) partir(); };
    const partir = () => { astuce.hidden = true; ecrire(CLE_AIDE, '1'); for (const e of ['pointerdown', 'wheel', 'keydown']) sim.removeEventListener(e, geste, true); };
    astuce.querySelector('[data-quiz]').hidden = quizOn || !QUIZ[id];
    astuce.hidden = false;
    astuce.addEventListener('animationend', partir);
    astuce.addEventListener('click', (ev) => { if (ev.target.closest('[data-quiz]')) $('#quiz').click(); if (ev.target.closest('[data-aide]')) ouvrirAide(true); partir(); });
    for (const e of ['pointerdown', 'wheel', 'keydown']) sim.addEventListener(e, geste, { capture: true, passive: true });
  }
  // commandes offertes aux couches ajoutées (jeu.js, tactile.js) : elles ne touchent pas à l'état ci-dessus autrement
  emettre('pret', {
    id, M, INFO, m, sc, qualite, sons, vueOuverture,
    enPause: () => pause,
    // (une pause de plus, bilan ou défi, garde l'attente du pas à pas : « Continuer » reprend l'étape au lieu de la sauter)
    mettrePause(on) { pause = !!on; if (!pause) enAttente = false; majLecture(); },
    carte, // une carte s'ouvre par-dessus l'écran ou se referme : la voix laisse l'étape pendant ce temps
    lire: (texte) => voix.dire(texte), // lu à voix haute si la voix est active (situation du défi) ; vide : silence
    aller, vue, allerVue,
    get demo() { return demo; },
    get coupe() { return coupe; },
  });
  })();
  return courante;
}
