// Coupe du trou (coupe.js) : longueurs du trou à l'échelle, trajets dans les tiges et place de la caméra le long du
// carottier. Demande de François (2026-12-21) : « doit avoir 3 m de roche dans le tube pour être représentatif » : les
// tubes et les tiges sont maintenant à la même échelle que leurs diamètres (1 unité de scène = 1/7 m partout).
//
// Un trou de 150 m fait alors 1050 unités : à vitesse égale, les joints et le roc défileraient trop vite pour l'œil.
// Trou abrégé (la « vue interrompue » du dessin technique) : les tiges sont toutes pareilles, on en saute un nombre
// entier au milieu du trajet (sautees). Le trou montré garde quelques tiges (V_TRAJET unités par seconde à l'écran) ; le
// joint suivant tombe juste, rien ne saute à l'image. La profondeur et le numéro de la tige restent les vrais : ils
// défilent plus vite dans la partie abrégée (entre xA et xC, « accéléré » à l'écran), et les repères posés sur le trou y
// sont cachés. Au départ et à l'arrivée, tout est vrai. Trou peu profond : rien n'est sauté.
//
// Repère du trou (unités) : fond en x = 0, collet vers −X.

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mixage = (a, b, k) => a + (b - a) * k;

// Vitesse moyenne d'un trajet à l'écran (unités par seconde ; valeur non validée, réglée à l'œil : 6 à 10 se lisent bien)
const V_TRAJET = 7;
/** Durée d'un trajet dans les tiges (s), selon la profondeur (m) : 150 m → 17 s (valeurs non validées, à l'œil). */
export const dureeTrajet = (prof) => Math.max(10, Math.min(26, 8 + 0.06 * prof));

/** Trou montré. ech : unités par mètre ; rod : longueur d'une tige (unités). */
export function creerTrou({ ech, rod }) {
  const T = {
    P: 0, collet: 0, sautees: 0, xA: 0, xC: 0, lExt: 0,
    /** prof : profondeur (m) ; lExt : haut du carottier, premier joint de tige (unités au-dessus du fond). */
    poser(prof, lExt) {
      T.P = prof * ech; T.lExt = lExt;
      T.sautees = Math.max(0, Math.floor((T.P - lExt - V_TRAJET * dureeTrajet(prof)) / rod));
      T.collet = -(T.P - T.sautees * rod);
      const D = -T.collet - lExt;
      T.xA = -lExt - 0.4 * D; T.xC = -lExt - 0.84 * D;
    },
    /** Part des tiges sautées déjà passées en x : 0 près du fond, 1 près du collet. */
    saut: (x) => (T.sautees ? lisse((T.xA - x) / (T.xA - T.xC)) : 0),
    /** x est dans la partie abrégée du trajet. */
    abrege: (x) => T.sautees > 0 && x < T.xA && x > T.xC,
    /** Vraie profondeur sous le collet (m) en x. */
    sous: (x) => (x + T.P - T.saut(x) * T.sautees * rod) / ech,
    /** Vrai numéro de la tige en x (1 : la première vissée sur le carottier ; 0 ou moins : dans le carottier). */
    tige: (x) => Math.floor((-T.lExt - x) / rod + T.saut(x) * T.sautees) + 1,
    /** Repères de profondeur autour de xCam (portee : demi-largeur vue) : [[x, mètres sous le collet], …], tous les mètres. */
    metres(xCam, portee, prof) {
      const l = [], haut = T.saut(xCam) > 0.5, base = haut ? -T.collet : T.P;
      if (T.abrege(xCam)) return l;
      const pas = portee > 20 ? 2 : 1;
      for (let m = Math.max(1, Math.ceil((xCam - portee + base) / ech)); m <= (xCam + portee + base) / ech && m < prof - 0.4; m++) {
        const x = m * ech - base;
        if (m % pas === 0 && !T.abrege(x)) l.push([x, m]);
      }
      return l;
    },
    /** Numéros des tiges autour de xCam : [[x, numéro], …]. De près, de chaque côté des joints vus ; dès qu'une tige tient
     *  presque en entier dans la vue, un seul numéro par tige, en son milieu. */
    tiges(xCam, portee, n) {
      const l = [], m = T.saut(xCam) > 0.5 ? T.sautees : 0;
      if (T.abrege(xCam)) return l;
      for (let i = Math.max(1, Math.floor((-T.lExt - xCam - portee) / rod)); i <= (-T.lExt - xCam + portee) / rod + 1; i++) {
        if (i + m > n) break;
        const bas = -T.lExt - (i - 1) * rod, haut = bas - rod; // la tige i va de haut (côté collet) à bas
        for (const x of portee > rod / 2 - 1.6 ? [(bas + haut) / 2] : [bas - 1.6, haut + 1.6]) if (Math.abs(x - xCam) < portee && x > T.collet - 0.5 && !T.abrege(x)) l.push([x, i + m]);
      }
      return l;
    },
  };
  return T;
}

/** Valeur le long de clés [[u, a, b], …] : [a, b] entre les deux clés qui entourent u ; vitesse constante entre deux
 *  clés, départ et arrivée adoucis (un quart du temps pour accélérer, autant pour ralentir). */
function clesDouces(cles, u) {
  if (u <= cles[0][0]) return cles[0].slice(1);
  for (let i = 1; i < cles.length; i++) {
    const [u1, ...b] = cles[i], [u0, ...a] = cles[i - 1];
    if (u > u1) continue;
    let k = (u - u0) / Math.max(1e-6, u1 - u0);
    const r = 0.25, v = 1 / (1 - r); // trapèze de vitesse
    k = k < r ? (v * k * k) / (2 * r) : k > 1 - r ? 1 - (v * (1 - k) * (1 - k)) / (2 * r) : v * (k - r / 2);
    return a.map((x, j) => mixage(x, b[j], k));
  }
  return cles.at(-1).slice(1);
}
/** Départ du tube plein (ti) et du tube vide (tv), en part du chapitre : avant, l'effort grandit (câble tendu, pompe qui
 *  s'ouvre) et rien ne bouge ; là, le tube part d'un coup (coupe-coups.js : COUPS.decolle, COUPS.pousse). Réglé à l'œil. */
export const DEPART = { ti: 0.2, tv: 0.27 };
/** Trajet fait (0 à 1) à l'avance u du chapitre : départ sec, vitesse constante, puis ralenti ; l'overshot (ov) part doucement
 *  et ralentit plus longtemps, jusqu'au-dessus de la lance. */
export function avanceTrajet(objet, u) {
  const u0 = DEPART[objet] || 0, [a, b] = u0 ? [0.05, 0.22] : [0.2, 0.34]; // parts du temps pour accélérer et ralentir
  const x = Math.max(0, Math.min(1, (u - u0) / (1 - u0))), v = 1 / (1 - (a + b) / 2);
  return x < a ? (v * x * x) / (2 * a) : x > 1 - b ? 1 - (v * (1 - x) ** 2) / (2 * b) : v * (x - a / 2);
}
/** Retard de la caméra (unités) sur un tube parti depuis d unités : elle reste d'abord en place, on le voit partir ; puis elle
 *  le rattrape (à l'œil). */
export const retardCamera = (d) => d * Math.exp(-((d / 2.4) ** 2));
/** Tube entier en perspective : la caméra se tient près de la tête, qui vient vers nous, et regarde le long des 3 m de carotte ;
 *  à plat, ce tube de 25 unités n'était qu'un fil au milieu du vide (François, 2026-12-21 : « doit avoir 3 m de roche dans
 *  le tube »). x0, x1 : bouts à garder dans le cadre (unités, depuis la lance) ; tanR : demi-champ en travers de l'écran.
 *  Rend { vise : place visée, dx, y, z : caméra depuis cette place }. Angles à l'œil : le bout loin à 82° de face. */
export function cadreFuyant(x0, x1, tanR) {
  const a1 = 1.44, a0 = a1 - 2 * Math.atan(0.9 * tanR), z = (x1 - x0) / (Math.tan(a1) - Math.tan(a0));
  const cam = x0 - z * Math.tan(a0), dx = -z * Math.tan((a0 + a1) / 2);
  return { vise: cam - dx, dx, y: 0.02 * Math.hypot(dx, z), z }; // (y : presque à la hauteur du trou ; plus haut, le fond, plus loin, montait dans l'image et le trou avait l'air de monter)
}
const lisseInv = (f) => 0.5 - Math.sin(Math.asin(1 - 2 * f) / 3); // (l'inverse de lisse)
/** Au collet : le bas du tube plein quitte le bout des tiges à u = dehors, celui du tube vide y entre à u = repart. */
export const COLLET = { dehors: 0.4, repart: 0.65 };
/** Au collet, à l'avance u du chapitre : place du bout de la lance du tube plein qui sort (ti), puis du tube vide qui entre
 *  (tv) ; null : hors du cadre. x : collet ; lg : du bas du tube au bout de sa lance ; hors : du collet au bord du cadre (il part
 *  et arrive par là : rien n'apparaît d'un coup) ; bout : ce que les tiges dépassent du collet (unités). Minutage à l'œil. */
export function passageCollet(u, x, lg, hors, bout) {
  const plein = x + 0.5, vide = x + 0.3, loin = x - hors - lg, ras = x - bout - lg;
  const u1 = 0.02 + (COLLET.dehors - 0.02) / lisseInv((plein - ras) / (plein - loin));
  const s = lisseInv((ras - loin) / (vide - loin)), u0 = (COLLET.repart - 0.98 * s) / (1 - s);
  return { ti: u < u1 ? mixage(plein, loin, lisse((u - 0.02) / (u1 - 0.02))) : null, tv: u > u0 ? mixage(loin, vide, lisse((u - u0) / (0.98 - u0))) : null };
}
/** Séquence : profondeur la plus petite (m). Machine au collet (0 m) : le carottier de 3,7 m était montré dans la galerie. */
export const PROF_SEQUENCE = 10;

/** Caméra qui longe le tube pendant un trajet (séquence). objet : ti (tube plein qui remonte), tv (tube vide pompé), ov
 *  (overshot qui descend) ; lg : du bout de la lance à la couronne, lgTete : la tête (unités). Rend { rel (place visée
 *  sous le bout de la lance), large (0 : de près ; 1 : tout le tube dans le cadre) }. Minutage à l'œil, non validé.
 *  ti : la tête, puis les 3 m de carotte défilent jusqu'à l'arrache-carotte ; on recule pour voir le tube entier pendant
 *  la partie abrégée ; on finit sur la tête, au collet. tv : toujours la tête, la bille et l'eau qui pousse. ov : l'overshot,
 *  puis la lance où il arrive. */
export function longer(objet, u, lg, lgTete, relLarge = lg * 0.5) {
  const cles = objet === 'ti'
    ? [[0, 1, 0], [DEPART.ti + 0.07, 1, 0], [0.36, lgTete, 0], [0.6, lg - 1.1, 0], [0.65, lg - 1.1, 0], [0.75, relLarge, 1], [0.86, relLarge, 1], [0.97, 0.1, 0.1], [1, 0.1, 0.1]]
    : objet === 'tv'
      ? [[0, 1.4, 0], [DEPART.tv + 0.05, 1.4, 0], [0.45, 1.5, 0.25], [0.72, 1.5, 0.25], [0.86, 1.4, 0], [1, 1.4, 0]]
      : [[0, 0.2, 0.16], [0.09, 0.2, 0.16], [0.2, -0.9, 0.08], [0.3, -0.9, 0.2], [0.6, -0.9, 0.2], [0.72, -0.6, 0.12], [0.86, 0.75, 0.16], [1, 0.75, 0.16]];
  const [rel, large] = clesDouces(cles, u);
  return { rel, large };
}

/** Vue « Pièces » (t : s depuis l'ouverture ; T : durée du passage) : d'abord tout le carottier, de l'overshot à la
 *  couronne ; puis la caméra s'approche et longe les pièces, du haut vers la couronne ; puis tout, de nouveau.
 *  x0, x1 : bouts de l'ensemble (unités) ; demi : demi-largeur vue de près ; petit : petit écran
 *  (30 unités n'y seraient qu'un fil : on finit de près, sur la couronne). Rend { x, large (1 : tout), passe (0 : pas encore, 1 : on longe, 2 : fini) }. */
export function longerPieces(t, T, x0, x1, demi, petit = false) {
  const m = (x0 + x1) / 2, a = Math.min(m, x0 + 0.62 * demi), b = Math.max(m, x1 - 0.62 * demi);
  const cles = [[0, m, 1], [0.14, m, 1], [0.26, a, 0], [0.31, a, 0], [0.76, b, 0], [0.86, b, 0], petit ? [1, b, 0] : [1, m, 1]];
  const u = Math.min(1, t / T), [x, large] = clesDouces(cles, u);
  return { x, large, passe: u < 0.2 ? 0 : u < 0.93 ? 1 : 2 };
}

/** Vue « Pièces » : avant de longer les pièces, l'overshot vient accrocher la tête (vue de près), sort l'inner tube d'un
 *  mètre pendant que l'outer tube reste (la caméra recule), le remet et repart. t : s depuis le début de la vue ; rend
 *  { pres (1 : caméra sur la tête), jour (1 : overshot au repos, au-dessus ; 0 : accroché), sort (0 → 1), sens (1 : il sort,
 *  −1 : il revient, 0), replie (verrous rentrés, 0 → 1), clac (éclat : 0 → 1, sinon −1), tient } (temps à l'œil, valeurs non
 *  validées). */
export const T_SORTIE = 10;
const T_CLAC = 3.15;
export function sortirInterieur(t) {
  const e = (a, b) => lisse((t - a) / (b - a));
  return {
    pres: e(0.8, 2.2) - e(4.3, 6), jour: 1 - e(1.8, 3.2) + e(8.8, 9.8), sort: e(4.2, 6) - e(7, 8.4), sens: t > 4.2 && t < 6 ? 1 : t > 7 && t < 8.4 ? -1 : 0,
    replie: e(3.6, 4.2) - e(8.4, 8.8), clac: t >= T_CLAC && t < T_CLAC + 0.8 ? (t - T_CLAC) / 0.8 : -1, tient: t >= T_CLAC && t < 8.8,
  };
}

/** En direct (sans séquence) : bout du carottier où se passe l'action. 0 : le bas (couronne, carotte qui monte) ; 1 : la
 *  tête (overshot qui descend et accroche, tube plein qui passe, tube vide qui arrive et se verrouille). k : moment de la
 *  fin de passe (null pendant le forage). */
export const boutDirect = (k) => (k != null && k >= 0.1 ? 1 : 0);
