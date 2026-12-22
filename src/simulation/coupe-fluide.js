// Coupe du trou : fluidité, sans rien changer à l'image.
//   creerRepos    : en pause, la coupe n'est plus redessinée une seconde après la dernière commande ou le dernier mouvement.
//   creerFinesse  : finesse du rendu choisie toute seule quand les images sont trop lentes (même règle que scene.js).
//   surContexte, refaireReflets : carte graphique reprise puis rendue (veille de l'ordinateur, pilote relancé).
// Aucun nuanceur recompilé, rien d'alloué à chaque image. (Durées et seuils : valeurs non validées.)

// ---------------------------------------------------------------- repos en pause

// calme : temps dessiné après la dernière commande ; relire : au repos, la coupe relit son état quatre fois par seconde ;
// filet : une image quand même deux fois par seconde, si un changement échappait au relevé (jamais d'écran figé) ; ms
const REPOS = { calme: 1000, relire: 250, filet: 500, filetNet: 5000 }; // filetNet : le même, quand l'image à l'écran est la nette (quatre fois plus de pixels)
const ECART = 2e-5; // plus petit changement qui compte (unités de la scène : bien moins d'un pixel)
const GESTES = ['pointerdown', 'pointerup', 'pointercancel', 'wheel', 'touchstart', 'touchmove', 'keydown', 'keyup', 'click', 'dblclick', 'input', 'change', 'resize', 'focus', 'fullscreenchange'];

/**
 * Repos. dort(joue) : au début de l'image ; vrai si rien n'a bougé (rien à calculer ni à dessiner). aDessiner(rendu, scene,
 * camera, joue) : juste avant le rendu ; faux si l'image à l'écran est encore la bonne. joue : quelque chose avance (lecture,
 * descente, présentation des pièces). Deux gardes : toute commande (geste, bouton, clavier, molette, taille de la fenêtre,
 * window.__sim.coupe) réveille la coupe tout de suite ; et l'état montré (caméra, places, matières, réglages des nuanceurs,
 * lumières) est relu et comparé à celui de l'image à l'écran, quoi qui l'ait changé. surRepos(on) : début et fin du repos.
 */
export function creerRepos(surRepos = () => {}) {
  let tReveil = performance.now(), tRepere = 0, tRelu = 0, tVu = 0, tGeste = -1e9, au = false, force = false, seul = false;
  let T = new Float64Array(16384), R = new Float64Array(16384), n = 0, nR = -1;
  // réglages en temps réel, même en pause (flèches qui coulent) : arrêtés pendant le repos, sinon chaque image du filet les ferait sauter
  const reels = new Map(); // réglage → sa valeur sur l'image à l'écran
  const arreterReels = () => { for (const [u, v] of reels) u.value = v; };
  const dormir = (on) => {
    if (on === au) return;
    au = on;
    if (on) for (const u of reels.keys()) reels.set(u, u.value); else arreterReels();
    surRepos(on);
  };
  const reveiller = () => { tReveil = performance.now(); nR = -1; seul = false; dormir(false); };
  const surGeste = () => { tGeste = performance.now(); reveiller(); };
  const surPointeur = (ev) => { if (ev.buttons || ev.pointerType === 'touch') surGeste(); }; // (survol seul : rien ne change dans la vue)
  for (const g of GESTES) window.addEventListener(g, surGeste, { capture: true, passive: true });
  window.addEventListener('pointermove', surPointeur, { capture: true, passive: true });
  document.addEventListener('visibilitychange', reveiller);

  const mele = (x) => {
    if (n === T.length) { const p = new Float64Array(2 * n); p.set(T); T = p; }
    T[n++] = x;
  };
  function valeur(v) {
    if (typeof v === 'number') mele(v);
    else if (v == null || typeof v !== 'object') mele(v ? 1 : 0);
    else if (v.isTexture) { mele(v.id); mele(v.version); } else if (v.isColor) { mele(v.r); mele(v.g); mele(v.b); } else if (v.elements) for (const x of v.elements) mele(x);
    else if (typeof v.x === 'number') { mele(v.x); mele(v.y); if (typeof v.z === 'number') mele(v.z); if (typeof v.w === 'number') mele(v.w); } else if (typeof v.length === 'number' && v.length < 65) for (const x of v) valeur(x);
  }
  // réglages des nuanceurs (uXxx, ceux du projet) ; reel : avance en temps réel, même en pause (flèches qui coulent) : il ne compte pas
  const listes = new WeakMap(); // matière → { de, liste }
  function reglages(rendu, m) {
    const de = m.uniforms || rendu.properties.get(m).uniforms;
    if (!de) return [];
    let l = listes.get(m);
    if (!l || l.de !== de) {
      listes.set(m, l = { de, liste: Object.entries(de).filter(([k, u]) => u && !u.reel && (m.uniforms || /^u[A-Z]/.test(k))).map(([, u]) => u) });
      for (const k in de) if (de[k]?.reel) reels.set(de[k], de[k].value);
    }
    return l.liste;
  }
  function matiere(rendu, m) {
    mele(m.id); mele(m.visible ? m.opacity : -1); mele(m.emissiveIntensity ?? 0); mele(m.stencilFunc); mele(m.depthTest ? 1 : 0); mele(m.depthWrite ? 1 : 0);
    if (m.color) valeur(m.color);
    if (m.map) { mele(m.map.version); valeur(m.map.offset); }
    if (m.clippingPlanes) for (const p of m.clippingPlanes) { mele(p.constant); valeur(p.normal); }
    for (const u of reglages(rendu, m)) valeur(u.value);
  }
  function objet(rendu, o) {
    if (!o.visible) return;
    mele(o.id);
    if (o.matrixAutoUpdate) { valeur(o.position); valeur(o.quaternion); valeur(o.scale); } else valeur(o.matrix);
    if (o.isLight) { mele(o.intensity); valeur(o.color); }
    const g = o.geometry;
    if (g) {
      mele(g.id); mele(g.attributes.position?.version ?? 0);
      if (g.drawRange.count !== Infinity) mele(g.drawRange.count);
      if (g.isInstancedBufferGeometry && g.instanceCount !== Infinity) { // (flèches, éclats : leurs quelques places)
        mele(g.instanceCount);
        for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInstancedBufferAttribute && a.count < 65) { let s = 0; for (let i = Math.min(a.count, g.instanceCount) * a.itemSize - 1; i >= 0; i--) s += a.array[i] * (i + 1); mele(s); } }
      }
      if (o.instanceMatrix) { mele(o.count); mele(o.instanceMatrix.version); }
      if (Array.isArray(o.material)) for (const m of o.material) matiere(rendu, m); else if (o.material) matiere(rendu, o.material);
    }
    for (const c of o.children) objet(rendu, c);
  }
  /** Relève ce que montrerait l'image. */
  function relever(rendu, scene, camera) {
    n = 0;
    valeur(camera.position); valeur(camera.quaternion); mele(camera.zoom); mele(camera.aspect); mele(camera.fov);
    mele(rendu.domElement.width); mele(rendu.domElement.height); mele(scene.environmentRotation.z); mele(scene.environmentIntensity);
    objet(rendu, scene);
  }
  function pareil(ecart = ECART) {
    if (n !== nR) return false;
    for (let i = 0; i < n; i++) if (Math.abs(T[i] - R[i]) > ecart) return false;
    return true;
  }
  return {
    reveiller,
    dort(joue) {
      if (joue || force) { reveiller(); return false; }
      if (!au) return false;
      const t = performance.now();
      if (t - tRelu < REPOS.relire) return true;
      tRelu = t;
      return false;
    },
    /** nette : 1, l'image nette est à l'écran ; 2, c'est elle qu'on va dessiner : elle devient le repère du repos (creerNettete). */
    aDessiner(rendu, scene, camera, joue, nette = 0) {
      const t = performance.now();
      if (nette === 2 && au) { arreterReels(); relever(rendu, scene, camera); [T, R] = [R, T]; nR = n; tVu = tRelu = tRepere = t; return true; }
      if (joue || force || t - tReveil < REPOS.calme || (!au && nR >= 0 && t - tRepere < REPOS.relire)) { tVu = t; return true; }
      relever(rendu, scene, camera);
      const meme = pareil(nette ? 5 * ECART : ECART); // (image nette à l'écran : la fin d'un amorti, invisible, ne la défait pas)
      if (au && meme && t - tVu < (nette ? REPOS.filetNet : REPOS.filet)) return false;
      if (!meme) { // il bouge encore : ce relevé sert de repère ; au repos, il réveille la coupe
        if (au) { reveiller(); seul = true; }
        [T, R] = [R, T]; nR = n; tRepere = t;
      } else if (au) arreterReels(); else dormir(true); // deux relevés pareils à un quart de seconde : cette image-ci, puis plus rien
      tVu = tRelu = t;
      return true;
    },
    /** Une commande à la main vient d'arriver (glisser, molette, clavier) : la vue doit suivre la main. */
    get geste() { return performance.now() - tGeste < 400; },
    get auRepos() { return au; },
    /** Réveillé sans commande : l'image montrée au repos n'était plus la bonne. */
    get seul() { return seul; },
    /** Dessine sans arrêt, même en pause (on), ou reprend la règle (off) : essais, mesures. */
    toujours(on = true) { force = !!on; reveiller(); return force; },
    /** Chaque commande de l'objet donné (window.__sim.coupe) réveille la coupe. maj : appelée à chaque image. */
    brancher(o) {
      for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(o))) {
        if (typeof d.value === 'function' && k !== 'maj') o[k] = (...a) => { reveiller(); return d.value(...a); };
      }
      return o;
    },
    detruire() {
      for (const g of GESTES) window.removeEventListener(g, surGeste, { capture: true });
      window.removeEventListener('pointermove', surPointeur, { capture: true });
      document.removeEventListener('visibilitychange', reveiller);
    },
  };
}

// ---------------------------------------------------------------- finesse automatique

// ms ; images : au moins autant d'images pour décider (une image isolée très lente ne change rien)
const FIN = {
  lente: 40, moyenne: 28, vite: 20, gain: 0.9, vain: 1.3, // (valeurs non validées, essayées hors de la page)
  fenetre: 1500, images: 6, haut: 8000, hautDoux: 60000, attente: 1000, depart: 2500, rechute: 20000, rechutes: 3,
};
const CRANS = [1.25, 1, 0.9, 0.8, 0.7]; // pixels du rendu par pixel de la page, sous la finesse de départ

/**
 * Finesse automatique, comme adapter() de scene.js : images trop lentes en moyenne pendant 1,5 s : un cran de moins. Trop lentes :
 * plus de 28 ms (moins de 36 images par seconde) tant que le cran d'après garde au moins un pixel par pixel de la page, plus de
 * 40 ms (25 images par seconde) pour descendre dessous. Le cran descendu doit gagner au moins 10 %, sinon il est rendu et n'est
 * plus réessayé à cette vitesse-là (le processeur, ou un écran à 30 Hz, fixe le rythme : l'image serait moins fine pour rien).
 * Longtemps rapides (qualité Automatique) : un cran de plus, après 8 s, ou après une minute s'il a été quitté pour une lenteur
 * moyenne : cet essai-là n'a lieu qu'une fois, pas d'aller-retour qui se voie. Après trois rechutes, on ne remonte plus. Les
 * noms, en HTML, restent nets ; traits et hachures gardent leur largeur (réglés en pixels de la page).
 * Au dernier cran, encore trop lente (plus de 40 ms) : dernier() une seule fois (coupe.js : carte d'ombre deux fois moins fine).
 * depart : finesse de départ ; auto : peut remonter ; poser(finesse).
 * image(compte) : au début de chaque image ; compte : l'image d'avant a été dessinée et mesure bien la vitesse de la coupe.
 */
export function creerFinesse({ depart, auto, poser, dernier = null }) {
  const crans = [depart, ...CRANS.filter((x) => x < depart * 0.95)];
  let i = 0, tPrec = 0, attente = FIN.depart, duree = 0, somme = 0, nb = 0, dureeH = 0, sommeH = 0, nbH = 0, rechutes = 0, depuisHausse = Infinity;
  let essai = 0, vain = 0; // ms par image avant le cran qu'on vient de descendre (0 : rien à vérifier), et là où descendre n'a rien donné
  const doux = []; // cran quitté pour une lenteur moyenne
  const vider = () => { duree = somme = nb = dureeH = sommeH = nbH = 0; };
  const changer = (j) => { i = j; attente = FIN.attente; vider(); poser(crans[i]); };
  // onglet caché puis revenu : le temps passé ailleurs ne compte pas
  const surVisible = () => { tPrec = 0; attente = Math.max(attente, FIN.attente); vider(); };
  document.addEventListener('visibilitychange', surVisible);
  return {
    image(compte) {
      const t = performance.now(), ecoule = tPrec ? t - tPrec : 0;
      tPrec = compte ? t : 0;
      if (!ecoule || !compte) return;
      const x = Math.min(ecoule, 250); // (un arrêt isolé, comme l'arrivée d'une pièce, ne compte que pour un quart de seconde)
      depuisHausse += x;
      if (attente > 0) { attente -= x; return; }
      if (i < crans.length - 1 || essai || dernier) {
        duree += x; somme += x; nb++;
        if (duree >= FIN.fenetre && nb >= FIN.images) {
          const moy = somme / nb, avant = essai;
          duree = somme = nb = essai = 0;
          if (avant && moy > FIN.gain * avant) { vain = avant; changer(i - 1); return; } // (rien gagné : cran rendu)
          if (i < crans.length - 1 && moy > (crans[i + 1] >= 0.9 ? FIN.moyenne : FIN.lente) && moy > FIN.vain * vain) {
            doux[i] = moy <= FIN.lente;
            if (depuisHausse < FIN.rechute) rechutes = doux[i] ? FIN.rechutes : rechutes + 1;
            essai = moy; changer(i + 1); return;
          }
          if (i === crans.length - 1 && dernier && moy > FIN.lente) { const d = dernier; dernier = null; d(); }
        }
      }
      if (!auto || !i || rechutes >= FIN.rechutes) return;
      dureeH += x; sommeH += x; nbH++;
      if (dureeH < (doux[i - 1] ? FIN.hautDoux : FIN.haut * 2 ** rechutes)) return;
      const vite = sommeH / nbH < FIN.vite;
      dureeH = sommeH = nbH = 0;
      if (vite) { depuisHausse = 0; changer(i - 1); }
    },
    get etat() { return { finesse: crans[i], cran: i, crans: crans.slice(), rechutes, auto }; },
    detruire() { document.removeEventListener('visibilitychange', surVisible); },
  };
}

// ---------------------------------------------------------------- image nette à l'arrêt

// vite, lente : temps moyen d'une image (ms). Images rapides : à l'arrêt, deux pixels calculés par pixel de la page (bords lisses, petits détails lisibles,
// aussi sur le projecteur) ; moins rapides : la finesse de l'écran seulement ; très lentes (pas de carte graphique) : rien. pixels : pas plus
// qu'un écran 4K. gain : au moins 10 % de finesse en plus, sinon rien. (Valeurs non validées.)
const NET = { vite: 22, lente: 120, fois: 2, pixels: 8.3e6, gain: 1.1 };

/**
 * Image nette à l'arrêt : en pause, la coupe n'est plus redessinée (creerRepos) ; sa dernière image peut donc être bien plus fine que celles
 * qui bougent. Une seule image, dessinée d'un coup avec sa nouvelle taille ; au réveil, la finesse fluide revient dans la même image. Traits,
 * hachures et flèches gardent leur largeur (réglés en pixels de la page). ecran : pixels de l'écran par pixel de la page ; leger : téléphone.
 */
export function creerNettete({ ecran, leger }) {
  let tPrec = 0, moy = NaN, forcee = null, interdite = false, ratees = 0;
  return {
    on: false, // l'image à l'écran est la nette
    /** Au début de chaque image ; compte : la coupe bouge, le temps écoulé mesure sa vitesse. */
    mesurer(compte) {
      const t = performance.now();
      if (compte && tPrec) { const x = Math.min(t - tPrec, 250); moy = moy > 0 ? moy + (x - moy) * 0.08 : x; }
      tPrec = compte ? t : 0;
    },
    /** Finesse à prendre à l'arrêt, ou 0 : rien à gagner. l, h : taille de la vue (px) ; fluide : finesse du moment. */
    voulue(l, h, fluide) {
      if (interdite || forcee === false || !l || !h || !(forcee || moy < NET.lente)) return 0;
      const pr = Math.min(forcee || (moy < NET.vite && !leger) ? Math.max(ecran, NET.fois) : Math.min(ecran, 2), Math.sqrt(NET.pixels / (l * h)));
      return pr > fluide * NET.gain ? pr : 0;
    },
    /** true : toujours ; false : jamais ; null : selon la vitesse (essais). */
    forcer(v = null) { forcee = v; return v; },
    /** Fin de l'image nette ; seul : la vue s'est réveillée d'elle-même. Deux fois de suite : plus d'image nette, sinon la finesse changerait sans arrêt. */
    lacher(seul) { ratees = seul ? ratees + 1 : 0; if (ratees > 1) interdite = true; },
    /** Carte graphique perdue une fois : plus d'image nette. */
    interdire() { interdite = true; },
    get etat() { return { nette: this.on, moyenne: Math.round(moy), forcee, interdite }; },
  };
}

// ---------------------------------------------------------------- carte graphique reprise, puis rendue

/** Écoute la perte et le retour de la carte graphique sur la toile ; un avis si elle tarde (vue : où le poser). Au retour :
 *  refaire(). Rend la fonction qui arrête l'écoute. */
export function surContexte(toile, vue, refaire) {
  let avis = null, minuterie = 0;
  const effacer = () => { clearTimeout(minuterie); avis?.remove(); avis = null; };
  const perte = (ev) => {
    ev.preventDefault();
    effacer();
    minuterie = setTimeout(() => {
      avis = document.createElement('p');
      avis.setAttribute('role', 'alert');
      avis.style.cssText = 'position:absolute;inset:0;margin:0;display:grid;place-content:center;text-align:center;color:#e9eef4;font-weight:600;pointer-events:none';
      avis.textContent = 'Affichage 3D interrompu. Il se rétablit…';
      vue.append(avis);
    }, 700);
  };
  const retour = () => { effacer(); refaire(); };
  toile.addEventListener('webglcontextlost', perte);
  toile.addEventListener('webglcontextrestored', retour);
  return () => { effacer(); toile.removeEventListener('webglcontextlost', perte); toile.removeEventListener('webglcontextrestored', retour); };
}

/** Reflets dessinés une seule fois (cibles de rendu, que three ne recharge pas) : refaits par faire(), puis donnés à
 *  l'ancienne texture. Toutes les matières qui s'en servent, montrées ou non, les retrouvent sans être touchées.
 *  liste : [texture, faire]. */
export function refaireReflets(renderer, liste) {
  for (const [vieille, faire] of liste) {
    if (!vieille) continue;
    vieille.dispose(); // (le studio qui l'a faite l'oublie)
    const neuve = faire(), P = renderer.properties;
    if (neuve !== vieille) P.get(vieille).__webglTexture = P.get(neuve).__webglTexture;
  }
}
