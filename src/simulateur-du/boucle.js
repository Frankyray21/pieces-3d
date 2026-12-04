// Boucle du simulateur (main.js) : logique par sous-pas, rendu à la demande.
//  - Logique : le temps réel est suivi jusqu'à 4 images par seconde (0,25 s au plus par image), en sous-pas d'au
//    plus 0,05 s, 5 au plus par image. Sous 10 images par seconde, le temps simulé ne ralentit donc plus (chrono,
//    délais notés comme les 4 s de l'intrusion). Au retour d'une pause ou d'un onglet caché, le temps d'absence n'est
//    pas rattrapé (main.js repart de l'heure courante). Garde-fou : quand les sous-pas d'une image dépassent 20 ms de
//    calcul (appareil faible), ceux qui restent sont abandonnés et le temps simulé ralentit, plutôt que d'allonger
//    l'image suivante, qui aurait encore plus de sous-pas (spirale de lenteur).
//  - Rendu : seulement quand l'image change. La caméra est comparée à celle de la dernière image (mouvements,
//    amortissement, animation, taille du canevas) ; le reste est demandé (machine ou travailleurs qui bougent, feux,
//    ombres, changement de rapport de pixels, canevas redimensionné…) ; un changement de l'état de la console (laser,
//    feux, modes) est relevé 10 fois par seconde ; une saisie de l'utilisateur fait dessiner 600 ms ; une image de
//    garde par seconde rattrape un oubli. Tout module qui change la scène hors de ces cas appelle rendu.demander().
//    Au niveau bas, 30 images par seconde au plus.
export const PAS_MAX = 0.05;
export const SOUS_PAS_MAX = 5;
export const DT_MAX = 0.25;

/** Découpe d'un intervalle de temps réel dt (s) : n sous-pas de h secondes. */
export function sousPas(dt) {
  const d = Math.min(DT_MAX, Math.max(0, dt || 0));
  const n = Math.min(SOUS_PAS_MAX, Math.max(1, Math.ceil(d / PAS_MAX - 1e-9)));
  return { n, h: d / n };
}

export const BUDGET_PAS = 20; // ms de calcul des sous-pas d'une image, au plus

/** Avance la logique de dt secondes de temps réel en sous-pas (pas(h)), dans le budget ; renvoie le nombre fait. */
export function avancerLogique(dt, pas, budget = BUDGET_PAS, maintenant = () => performance.now()) {
  const { n, h } = sousPas(dt);
  const t0 = maintenant();
  for (let i = 0; i < n; i++) {
    pas(h);
    if (i + 1 < n && maintenant() - t0 > budget) return i + 1;
  }
  return n;
}

/** Décide, image par image, s'il faut dessiner. ips : plafond d'images par seconde (0 : sans plafond). */
export function creerRendu({ camera, ips = 0, garde = 1000, saisie = 600 }) {
  const mw = new Float64Array(16), pm = new Float64Array(16);
  let demande = true, dernier = -Infinity, tSaisie = -Infinity;
  const noter = () => { tSaisie = performance.now(); demande = true; };
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup']) window.addEventListener(ev, noter, { passive: true, capture: true });
  /** La caméra a-t-elle changé (de plus d'un millionième) depuis l'image où elle a été relevée ? La fin de
   *  l'amortissement des commandes, invisible, ne fait donc pas dessiner des secondes durant. */
  const camera_ = () => {
    camera.updateMatrixWorld();
    const a = camera.matrixWorld.elements, b = camera.projectionMatrix.elements;
    let c = false;
    for (let i = 0; i < 16 && !c; i++) c = Math.abs(a[i] - mw[i]) > 1e-6 || Math.abs(b[i] - pm[i]) > 1e-6;
    if (c) { mw.set(a); pm.set(b); }
    return c;
  };
  return {
    demander() { demande = true; },
    /** Faut-il dessiner l'image de l'instant now ? (une fois par image, après la logique et la caméra) */
    faut(now) {
      if (camera_()) demande = true;
      if (now - tSaisie < saisie || now - dernier >= garde) demande = true;
      if (!demande) return false;
      if (ips && now - dernier < 1000 / ips - 4) return false;
      demande = false;
      dernier = now;
      return true;
    },
    /** Une image est-elle demandée mais retenue par le plafond d'images par seconde ? */
    enAttente: () => demande,
  };
}
