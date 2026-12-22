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
export const dureeTrajet = (prof) => Math.max(10, Math.min(21.5, 8 + 0.06 * prof)); // (225 m et plus : 21,5 s)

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
export const DEPART = { ti: 0.24, tv: 0.25 };
/** L'overshot freine : à FREIN.u du chapitre, il est à FREIN.reste (unités) du bout de sa course et finit au ralenti, la lance
 *  dans l'image (COUPS.voit) ; FREIN.d : temps du freinage, juste avant (part du chapitre). Valeurs non validées, à l'œil. */
export const FREIN = { u: 0.72, reste: 3, d: 0.16 };
/** Trajet fait (0 à 1) à l'avance u du chapitre : départ sec, vitesse constante, puis ralenti ; l'overshot (ov) part doucement,
 *  freine à l'approche de la lance et finit très lentement (D : longueur du trajet, unités). */
export function avanceTrajet(objet, u, D = 100) {
  if (objet === 'ov') {
    const a = 0.16, e = Math.min(0.4, FREIN.reste / D), v1 = (2 * e) / (1 - FREIN.u), b = FREIN.d;
    const v = (1 - e - (v1 * b) / 2) / (FREIN.u - (a + b) / 2), x = Math.max(0, Math.min(1, u)); // (v : vitesse de croisière ; v1 : au bout du freinage)
    if (x < a) return (v * x * x) / (2 * a);
    if (x < FREIN.u - b) return v * (x - a / 2);
    if (x < FREIN.u) { const q = x - FREIN.u + b; return v * (FREIN.u - b - a / 2) + v * q + ((v1 - v) * q * q) / (2 * b); }
    return 1 - e * ((1 - x) / (1 - FREIN.u)) ** 2;
  }
  const u0 = DEPART[objet] || 0, a = 0.05, b = 0.22; // parts du temps pour accélérer et ralentir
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
/** Au collet (u du chapitre). Le tube plein sort ; à u = dehors, son bas quitte le bout des tiges ; il s'arrête (arret) : la caméra
 *  reste sur le bout cassé de la carotte, tenu par l'arrache-carotte (le trophée de la passe). À u = pose, il se range à côté,
 *  plus bas ; le tube vide arrive dans l'axe (vu : son bout entre dans l'image) et entre dans les tiges (repart). Il y a donc
 *  toujours un tube dans l'image. Minutage à l'œil, valeurs non validées. */
export const COLLET = { dehors: 0.34, arret: 0.405, pose: 0.51, vu: 0.59, repart: 0.63 };
const ARRET = 2.4, RANGE = 0.52, FIN_VIDE = 0.98; // (unités : de la bouche des tiges au bout cassé, arrêté ; écart du tube rangé ; u : tube vide entré)
/** u : avance du chapitre ; x : collet ; lg : du bas du tube au bout de sa lance ; bout : ce que les tiges dépassent du collet ;
 *  Rend { ti, tv : bout de la lance du tube plein, puis du tube vide (null : pas là) ; yTi : hauteur du tube plein, rangé
 *  (unités) ; cam : { x, d, biais } }. */
export function passageCollet(u, x, lg, bout) {
  const C = COLLET, e = (a, b) => lisse((u - a) / (b - a)), ras = x - bout;
  // bas du tube plein : accélère, vitesse constante, puis s'arrête ARRET plus loin
  const b0 = x + lg + 0.5, u0 = 0.015, a = 0.05, v = (b0 - ras) / (C.dehors - u0 - a / 2), fr = (2 * ARRET) / v; // (fr : temps du freinage)
  let bas = b0;
  if (u > u0) bas = u < u0 + a ? b0 - (v * (u - u0) ** 2) / (2 * a) : u < C.dehors ? b0 - v * (u - u0 - a / 2) : u < C.dehors + fr ? ras - v * (u - C.dehors) + (v * (u - C.dehors) ** 2) / (2 * fr) : ras - ARRET;
  bas -= 5 * e(0.68, 0.84); // (puis on l'emporte)
  // bas du tube vide : vitesse constante, il passe la bouche des tiges à repart et finit sa lance à x + 0,3
  const vv = (x + 0.3 + lg - ras) / (FIN_VIDE - C.repart - 0.04);
  const bv = u > FIN_VIDE ? x + 0.3 + lg : u > FIN_VIDE - 0.08 ? x + 0.3 + lg - (vv * (FIN_VIDE - u) ** 2) / 0.16 : ras + vv * (u - C.repart);
  // caméra : avec le bout du tube plein jusqu'à son arrêt, de près et d'un peu devant ; puis les deux tubes et la bouche des tiges
  const pres = e(C.dehors - 0.03, C.arret + 0.02) * (1 - e(C.pose - 0.015, C.pose + 0.075)), large = e(C.pose, C.pose + 0.08);
  const base = mixage(mixage(x + 0.6, x - 1, e(0, 0.12)), mixage(x - 1.75, x - 1, e(0.68, 0.84)), large);
  return {
    ti: u < 0.86 ? bas - lg : null, tv: u > C.pose - 0.01 ? bv - lg : null, yTi: -RANGE * e(C.pose, C.pose + 0.055),
    cam: { x: mixage(base, ras - ARRET - 0.22, pres), d: Math.exp(mixage(Math.log(mixage(1.25, 1.7, e(0, 0.12))), Math.log(0.7), pres)), biais: 1.5 * pres },
  };
}
/** Séquence : profondeur la plus petite (m). Machine au collet (0 m) : le carottier de 3,7 m était montré dans la galerie. */
export const PROF_SEQUENCE = 10;

/** Le bas du tube vide pompé : la caméra va y voir l'eau qu'il chasse devant lui (u du chapitre : départ, arrivée, départ,
 *  retour à la bille ; environ 2,8 s sur place dans un trou de 150 m). À l'œil. */
const VERS_BAS = [0.31, 0.42, 0.54, 0.65];
const tresLisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * k * (k * (k * 6 - 15) + 10));
/** Caméra qui longe le tube pendant un trajet (séquence). objet : ti (tube plein qui remonte), tv (tube vide pompé), ov
 *  (overshot qui descend) ; lg : du bout de la lance à la couronne, lgTete : la tête (unités). Rend { rel (place visée sous le
 *  bout de la lance), large (0 : de près ; 1 : tout le tube dans le cadre), cable (1 : sur le câble, au-dessus de l'overshot),
 *  bas (1 : au bas du tube vide) }. Minutage à l'œil, non validé.
 *  ti : le câble qui se tend, puis on glisse le long de l'overshot jusqu'à la tête, qui décolle (relDepart : place visée au départ, la
 *  bague d'appui qu'elle quitte, ou la bille que l'eau pousse, un peu à droite du milieu) ; les 3 m de carotte défilent
 *  jusqu'à l'arrache-carotte ; on recule pour voir le tube entier pendant la partie abrégée ; on finit sur la tête, au collet.
 *  tv : la tête, la bille et l'eau qui pousse ; puis le bas du tube, l'eau sort devant ; retour à la bille. ov : l'overshot,
 *  puis la lance où il arrive : la caméra regarde devant lui pour qu'on la voie venir. */
export function longer(objet, u, lg, lgTete, relLarge = lg * 0.5, relDepart = objet === 'tv' ? 1.4 : 1) {
  if (objet === 'tv') {
    const [a, b, c, d] = VERS_BAS, w = tresLisse((u - a) / (b - a)) - tresLisse((u - c) / (d - c)), l = lisse((u - 0.66) / 0.1) - lisse((u - 0.8) / 0.12);
    return { rel: mixage(relDepart, lg + 0.1, w), large: 2.3 * w * (1 - w) + 0.2 * l, bas: w };
  }
  const cles = objet === 'ti'
    ? [[0, 0, 0, 1], [0.1, 0, 0, 1], [DEPART.ti - 0.04, relDepart, 0, 0], [DEPART.ti + 0.06, relDepart, 0, 0], [0.4, lgTete, 0, 0], [0.62, lg - 1.1, 0, 0], [0.67, lg - 1.1, 0, 0], [0.76, relLarge, 1, 0], [0.87, relLarge, 1, 0], [0.97, 0.1, 0.1, 0], [1, 0.1, 0.1, 0]]
    : [[0, 0.2, 0.16], [0.09, 0.2, 0.16], [0.2, -0.9, 0.08], [0.3, -0.9, 0.2], [0.52, -0.9, 0.2], [FREIN.u, 1.5, 0.26], [0.88, 1.5, 0.26], [1, 0.95, 0.16]];
  const [rel, large, cable = 0] = clesDouces(cles, u);
  return { rel, large, cable };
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

// ------------------------------------------------------------------ chapitre 1 : les trois ensembles
/** Avant que l'overshot vienne chercher le tube (sortirInterieur) : la bit de près, qui tourne ; on recule le long des 3 m du
 *  carottier jusqu'à sa tête (tout entier, il n'était qu'un fil au milieu du vide) ; là, les trois ensembles s'écartent sur
 *  trois rangs (outer tube en haut, inner tube au milieu, overshot en bas) et rentrent l'un dans l'autre. Après : on longe la
 *  carotte jusqu'à la bit. Temps (s) à l'œil, non validés. */
export const T_LONG = 5, T_RANGS = 11, T_ENSEMBLES = T_RANGS + T_SORTIE + 7; // (T_LONG : fin du recul le long des 3 m ; 28 s : la durée du chapitre, CHAPITRES, coupe.js)
/** t : s depuis le début du chapitre ; xLance : bout de la lance ; pres : demi-largeur vue de près (unités). Rend { bit (1 :
 *  caméra sur la bit), rang (0 → 1 : trois rangs), tours (1 : la bit tourne), x, large (0 : de près, 1 : tout), passe (comme
 *  arretsPieces, coupe-pieces.js), seuls (noms permis, ou null) }. */
export function presenterEnsembles(t, xLance, pres) {
  const e = (a, b) => lisse((t - a) / (b - a)), T = T_RANGS, xR = xLance + 0.1, xP = xLance + 0.2 * pres;
  const [x, large] = clesDouces([[0, xR, 0], [T + 0.6, xR, 0], [T + 1.8, xP, 0], [T + 4.2, xP, 0], [T + 6, xLance - 4.1, 0.25],
    [T + 8.4, xLance - 4.1, 0.25], [T + 10, xLance + 0.4 * pres, 0], [T_ENSEMBLES - 2.2, -0.9, -0.3], [T_ENSEMBLES, -0.9, -0.3]], t);
  return {
    bit: 1 - e(1.8, 5.5), rang: e(5.1, 6.5) - e(T - 1.2, T), tours: 1 - e(3, 4), x, large, passe: t < 4.6 ? 2 : t < T + 9 ? 0 : 1,
    seuls: t < 4.6 ? ['couronne'] : t < T + 0.4 ? ['overshot', 'interieur', 'exterieur'] : t < T + 8.8 ? null : ['interieur', 'carotte', 'couronne'], // (à la fin : les mots de la phrase)
  };
}
