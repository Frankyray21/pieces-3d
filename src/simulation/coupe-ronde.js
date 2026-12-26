// Coupe du trou (coupe.js) : ce qui avance tout seul, pour cliquer moins. François (2026-12-25), en recevant la coupe :
// « jaime mais pas trop de clique ». La règle : ouvrir une vue la fait jouer ; un clic sert à choisir (ce qu'on choisit joue
// tout de suite, et reste) ou à arrêter. Et ce qui avance tout seul attend dès qu'on touche à l'image (François, 2026-12-21 :
// « lorsque je veux bouger la caméra je suis bloqué »).
//
//  - creerRonde(arrets, aller) : une vue à plusieurs arrêts les montre l'un après l'autre, puis recommence (« Bit ») ;
//  - creerPatience(vue) : la séquence qui attend (vue tenue, ou finie) repart d'elle-même quand la souris ne bouge plus ;
//  - auSurvol(zone, panneau) : un panneau s'ouvre quand la souris s'arrête sur sa zone ; un clic le garde ouvert.
// Durées : valeurs non validées, à l'œil (le temps de lire la phrase et les noms).
import './coupe-ronde.css';

/** Séquence : ce qu'elle attend, la souris immobile, avant de continuer (s) : vue tenue à la fin d'une étape ; après la dernière. */
export const ATTENTE = 6, FIN_SEQUENCE = 9;

/** « Bit » : ses arrêts et leur durée (s) ; « lever » : le core (carotte) entre, le core lifter serre, il casse, puis on regarde. */
export const RONDE_BIT = [['entiere', 7], ['ouverte', 8], ['lever', 19], ['face', 8]];

/** arrets : [[nom, durée (s)], …] ; aller(nom) : montre cet arrêt (rend false s'il ne se peut pas : au suivant). */
export function creerRonde(arrets, aller) {
  let i = -1, t = 0; // i : l'arrêt montré ; −1 : pas de ronde (vue fermée, ou arrêt choisi : on y reste)
  return {
    get on() { return i >= 0; },
    /** L'arrêt montré, ou null. */
    get nom() { return arrets[i]?.[0] ?? null; },
    /** Où elle en est dans l'arrêt montré, de 0 à 1 (trait sous son bouton). */
    get part() { return i < 0 ? 0 : Math.min(1, t / arrets[i][1]); },
    /** Elle part de l'arrêt nom, déjà montré. */
    lancer(nom = arrets[0][0]) { i = arrets.findIndex((a) => a[0] === nom); t = 0; },
    arreter() { i = -1; },
    maj(dt) {
      if (i < 0 || (t += dt) < arrets[i][1]) return;
      t = 0;
      for (let n = 0; n < arrets.length; n++) {
        i = (i + 1) % arrets.length;
        if (aller(arrets[i][0]) !== false) return;
      }
    },
  };
}

/** Le temps passé sans toucher à l'image : la souris qui montre quelque chose à la classe le remet à zéro, comme un geste. */
export function creerPatience(vue) {
  let t = 0;
  const zero = () => { t = 0; };
  for (const e of ['pointermove', 'pointerdown', 'wheel']) vue.addEventListener(e, zero, { passive: true });
  return {
    zero,
    /** Avance de dt (s) ; rend ce qui reste sur total (0 : on continue). */
    reste(dt, total) { t += dt; return Math.max(0, total - t); },
  };
}

const VIENT = 220, PART = 420; // ms : la souris s'arrête sur la zone ; elle en sort (le temps d'aller du bouton au panneau)
/** zones : le bouton et son panneau ; ouvert(), ouvrir(), fermer() : ceux du panneau ; si() : la souris suffit-elle ici ? Rend
 *  clic() : à appeler au clic sur son bouton (déjà ouvert par la souris : il reste ; sinon, il s'ouvre ou se ferme). Au doigt,
 *  rien ne change. */
export function auSurvol(zones, { ouvert, ouvrir, fermer, si = () => true }) {
  let minuterie = 0, parSouris = false; // parSouris : ouvert par le passage de la souris, il se refermera avec elle
  const dans = (f, ms) => { clearTimeout(minuterie); minuterie = setTimeout(f, ms); };
  const souris = (ev) => ev.pointerType === 'mouse' && !ev.buttons;
  for (const zone of zones) {
    zone.addEventListener('pointerenter', (ev) => { if (souris(ev) && si()) dans(() => { if (!ouvert()) { ouvrir(); parSouris = true; } }, VIENT); });
    zone.addEventListener('pointerleave', () => dans(() => { if (parSouris && ouvert()) fermer(); parSouris = false; }, PART));
  }
  return {
    clic() {
      clearTimeout(minuterie);
      if (parSouris && ouvert()) parSouris = false; else if (ouvert()) fermer(); else ouvrir();
    },
  };
}
