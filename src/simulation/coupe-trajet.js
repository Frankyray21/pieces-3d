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

// « Descendre » et « Remonter » : vitesse le long des tiges (unités par seconde) ; temps (s) pour partir du collet, pour freiner avant la
// tête, sur la tête, pour repartir, le long du tube, et pour s'arrêter au fond. Valeurs à l'œil, non validées.
const V_PARCOURS = 12, PARCOURS = { part: 2.8, freine: 1.4, tete: 3.6, repart: 1, tube: 2, arrive: 2.2 };
/** Chemin de la caméra du collet (xHaut) au cadrage du fond (xBas) : les tiges, à vitesse constante ; la tête, de tete[0] à
 *  tete[1], presque à l'arrêt, le temps de lire ses noms (avant, elle passait en une demi-seconde, sans nom) ; puis le tube
 *  intérieur, jusqu'à la bit. La vitesse est faite de droites : aucun à-coup. Rend { T : durée (s), a(t) : { x : place visée, w : 0
 *  (le long du trou) à 1 (cadrage du fond), temps : 0 (tiges), 1 (tête) ou 2 (tube, fond), lent : devant la tête, presque à l'arrêt
 *  (ses noms viennent là, plus tôt ils filaient) } }. */
export function parcours(xHaut, xBas, tete) {
  const Q = PARCOURS, x1 = Math.min(Math.max(tete[0], xHaut), xBas), x2 = Math.min(Math.max(tete[1], x1), xBas);
  const lent = Q.tete + Math.max(0, x2 - x1 - 0.6) / 0.75, v2 = (x2 - x1) / lent; // (téléphone debout : la tête ne tient pas dans la vue, on la longe)
  const croise = Math.max(0, (x1 - xHaut) / V_PARCOURS - (Q.part + Q.freine) / 2);
  const v1 = Math.max(0, x1 - xHaut - (v2 * Q.freine) / 2) / ((Q.part + Q.freine) / 2 + croise), v3 = Math.max(0, xBas - x2 - (v2 * Q.repart) / 2) / ((Q.repart + Q.arrive) / 2 + Q.tube);
  const pas = [[Q.part, 0, v1], [croise, v1, v1], [Q.freine, v1, v2], [lent, v2, v2], [Q.repart, v2, v3], [Q.tube, v3, v3], [Q.arrive, v3, 0]]; // [durée, vitesse au début, à la fin]
  const tLent = Q.part + croise + Q.freine, tQuitte = tLent + lent, T = tQuitte + Q.repart + Q.tube + Q.arrive;
  return {
    T,
    a(t) {
      let x = xHaut, r = Math.max(0, Math.min(T, t));
      for (const [d, a, b] of pas) { const s = Math.min(d, r); if (d > 0) x += a * s + ((b - a) * s * s) / (2 * d); r -= s; }
      return { x, w: lisse((t - tQuitte) / (T - tQuitte)), temps: t < tLent - 0.6 * Q.freine ? 0 : t < tQuitte + 0.4 * Q.repart ? 1 : 2, lent: t > tLent - 0.35 && t < tQuitte + 0.4 * Q.repart };
    },
  };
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
export const DEPART = { ti: 0.24, tv: 0.3125 };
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
  const u0 = DEPART[objet] || 0, a = objet === 'ti' ? 0.17 : 0.05, b = 0.22; // parts du temps pour accélérer et ralentir (tube plein : plus doucement, on voit ce qu'il quitte)
  const x = Math.max(0, Math.min(1, (u - u0) / (1 - u0))), v = 1 / (1 - (a + b) / 2);
  return x < a ? (v * x * x) / (2 * a) : x > 1 - b ? 1 - (v * (1 - x) ** 2) / (2 * b) : v * (x - a / 2);
}
/** Retard de la caméra (unités) sur un tube parti depuis d unités : elle reste d'abord en place, on le voit partir ; puis elle
 *  le rattrape (à l'œil ; plus tard, la bille et l'éclat sortaient du cadre, puis le tube avait l'air de reculer). */
export const retardCamera = (d) => d * Math.exp(-(d ** 2));
/** Tube entier en perspective : la caméra se tient près de la tête, qui vient vers nous, et regarde le long des 3 m de carotte ;
 *  à plat, ce tube de 25 unités n'était qu'un fil au milieu du vide (François, 2026-12-21 : « doit avoir 3 m de roche dans
 *  le tube »). x0, x1 : bouts à garder dans le cadre (unités, depuis la lance) ; tanR : demi-champ en travers de l'écran.
 *  Rend { vise : place visée, dx, y, z : caméra depuis cette place }. Angles à l'œil : a1, le bout loin à 82° de face (87° sur un
 *  téléphone debout : à 82°, son tube n'avait que 36 px) ; bord : place du bout proche (0 : milieu de la vue, 1 : son bord). */
export function cadreFuyant(x0, x1, tanR, a1 = 1.44 + 0.137 * Math.max(0, 1 - tanR / 0.45), bord = 0.9) {
  const am = a1 - Math.atan(0.9 * tanR), a0 = am - Math.atan(bord * tanR), z = (x1 - x0) / (Math.tan(a1) - Math.tan(a0));
  const cam = x0 - z * Math.tan(a0), dx = -z * Math.tan(am);
  return { vise: cam - dx, dx, y: 0.02 * Math.hypot(dx, z), z }; // (y : presque à la hauteur du trou ; plus haut, le fond, plus loin, montait dans l'image et le trou avait l'air de monter)
}
/** Au collet (u du chapitre). Le tube plein sort ; à u = dehors, son bas quitte le bout des tiges ; il s'arrête (arret) : la caméra
 *  reste sur le bout cassé de la carotte, tenu par l'arrache-carotte (le trophée de la passe), pendant toute sa phrase. À u = pose,
 *  la phrase passe au tube vide (COUPS.vide, coupe-coups.js) : le tube plein se range à côté, plus bas ; le vide arrive dans l'axe,
 *  s'arrête devant les tiges (vu) et y entre d'un coup (repart). Minutage à l'œil, valeurs non validées. */
export const COLLET = { dehors: 0.285, arret: 0.345, pose: 0.565, vu: 0.64, repart: 0.72 };
const ARRET = 2.4, RANGE = 0.52, FIN_VIDE = 0.98; // (unités : de la bouche des tiges au bout cassé, arrêté ; écart du tube rangé ; u : tube vide entré)
const ATTEND = 0.8; // (unités : de la bouche des tiges au bas du tube vide, qui attend)
/** u : avance du chapitre ; x : collet ; lg : du bas du tube au bout de sa lance ; bout : ce que les tiges dépassent du collet ;
 *  etroit : 0 (écran large) à 1 (téléphone debout). Rend { ti, tv : bout de la lance du tube plein, puis du tube vide (null : pas
 *  là) ; yTi : hauteur du tube plein, rangé (unités) ; cam : { x, d, biais } }. */
export function passageCollet(u, x, lg, bout, etroit = 0) {
  const C = COLLET, e = (a, b) => lisse((u - a) / (b - a)), ras = x - bout;
  // bas du tube plein : accélère, vitesse constante, puis s'arrête ARRET plus loin
  const b0 = x + lg + 0.5, u0 = 0.015, a = 0.05, v = (b0 - ras) / (C.dehors - u0 - a / 2), fr = (2 * ARRET) / v; // (fr : temps du freinage)
  let bas = b0;
  if (u > u0) bas = u < u0 + a ? b0 - (v * (u - u0) ** 2) / (2 * a) : u < C.dehors ? b0 - v * (u - u0 - a / 2) : u < C.dehors + fr ? ras - v * (u - C.dehors) + (v * (u - C.dehors) ** 2) / (2 * fr) : ras - ARRET;
  bas -= 5 * e(C.repart + 0.02, 0.86); // (puis on l'emporte)
  // bas du tube vide : il arrive, attend devant la bouche des tiges, part d'un coup à repart et finit sa lance à x + 0,3
  const at = ras - ATTEND, fin = x + 0.3 + lg, aV = 0.03, dV = 0.06, vv = (fin - at) / (FIN_VIDE - C.repart - (aV + dV) / 2), w = u - C.repart, r = FIN_VIDE - u;
  const bv = w < 0 ? at - 4 * (1 - e(C.pose, C.vu)) : r < 0 ? fin : r < dV ? fin - (vv * r * r) / (2 * dV) : w < aV ? at + (vv * w * w) / (2 * aV) : at + vv * (w - aV / 2);
  // caméra : avec le bout du tube plein jusqu'à son arrêt, de près et d'un peu devant ; puis les deux tubes et la bouche des tiges
  const pres = e(C.dehors - 0.03, C.arret + 0.02) * (1 - e(C.pose - 0.01, C.pose + 0.075)), large = e(C.pose, C.pose + 0.08);
  const base = mixage(mixage(x + 0.6, x - 1, e(0, 0.12)), mixage(x - 1.95, x - 0.6, e(C.repart + 0.02, 0.86)), large);
  return {
    ti: u < 0.88 ? bas - lg : null, tv: u > C.pose + 0.02 ? bv - lg : null, yTi: -RANGE * e(C.pose, C.pose + 0.055),
    cam: { x: mixage(base, ras - ARRET - 0.27, pres), d: Math.exp(mixage(Math.log(mixage(1.25, 1.5 - 0.35 * etroit, e(0, 0.12))), Math.log(0.52 * (1 - 0.25 * etroit)), pres)), biais: 1.5 * pres },
  };
}
/** Séquence : profondeur la plus petite (m). Machine au collet (0 m) : le carottier de 3,7 m était montré dans la galerie. */
export const PROF_SEQUENCE = 10;

/** Le bas du tube vide pompé : la caméra va y voir l'eau qu'il chasse devant lui (u du chapitre : départ, arrivée, départ,
 *  retour à la bille ; environ 2,8 s sur place dans un trou de 150 m). À l'œil. */
const VERS_BAS = [0.39, 0.525, 0.675, 0.81];
const tresLisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * k * (k * (k * 6 - 15) + 10));
/** Caméra qui longe le tube pendant un trajet (séquence). objet : ti (tube plein qui remonte), tv (tube vide pompé), ov
 *  (overshot qui descend) ; lg : du bout de la lance à la couronne, lgTete : la tête (unités). Rend { rel (place visée sous le
 *  bout de la lance), large (0 : de près ; 1 : tout le tube dans le cadre), cable (1 : sur le câble, au-dessus de l'overshot),
 *  bas (1 : au bas du tube vide), fuite (1 : en perspective) }. Minutage à l'œil, non validé.
 *  ti : le câble qui se tend, puis on glisse le long de l'overshot jusqu'à la tête, qui décolle (relDepart : place visée au départ, la
 *  bague d'appui qu'elle quitte, ou la bille que l'eau pousse, un peu à droite du milieu) ; les 3 m de carotte défilent
 *  jusqu'à l'arrache-carotte ; on recule pour voir le tube entier pendant la partie abrégée ; on finit sur la tête, au collet.
 *  tv : la tête, la bille et l'eau qui pousse ; puis le bas du tube, l'eau sort devant ; retour à la bille. ov : ses cliquets de
 *  près, puis l'overshot entier au bout de son câble, qui vient vers nous (relLarge) ; puis ses cliquets et la lance où il arrive. */
export function longer(objet, u, lg, lgTete, relLarge = lg * 0.5, relDepart = objet === 'tv' ? 1.4 : 1) {
  if (objet === 'tv') {
    const [a, b, c, d] = VERS_BAS, w = tresLisse((u - a) / (b - a)) - tresLisse((u - c) / (d - c)); // (large : peu, sinon le tube n'est plus qu'un fil)
    return { rel: mixage(relDepart, lg + 0.1, w), large: 1.3 * w * (1 - w), bas: w };
  }
  const cles = objet === 'ti'
    ? [[0, 0, 0, 1], [0.1, 0, 0, 1], [DEPART.ti - 0.04, relDepart, 0, 0], [DEPART.ti + 0.06, relDepart, 0, 0], [0.4, lgTete, 0, 0], [0.62, lg - 1.1, 0, 0], [0.67, lg - 1.1, 0, 0], [0.76, relLarge, 1, 0], [0.87, relLarge, 1, 0], [0.97, 0.4, 0.02, 0], [1, 0.4, 0.02, 0]]
    : [[0, 0.2, 0.16, 0, 0], [0.07, 0.2, 0.16, 0, 0], [0.17, -0.8, 0.1, 0, 0], [0.23, -0.8, 0.1, 0, 0], [0.36, relLarge, 0.16, 0, 1], [0.54, relLarge, 0.16, 0, 1], [FREIN.u - 0.02, 0.8, 0.42, 0, 0], [0.79, 0.8, 0.42, 0, 0], [0.9, 0.55, 0.26, 0, 0], [1, 0.4, 0.2, 0, 0]];
  const [rel, large, cable = 0, fuite = large] = clesDouces(cles, u);
  return { rel, large, cable, fuite };
}

/** Vue « Pièces » : avant de longer les pièces, l'overshot vient accrocher la tête (vue de près) et sort l'inner tube d'un
 *  mètre pendant que l'outer tube reste (la caméra recule). À T_SORTIE, un fondu (coupe.js) : le carottier au complet, qu'on
 *  longe. Le tube plein n'est jamais remis en place (on le vide, et on pompe un tube vide : étapes 15 et 16). t : s depuis le
 *  début de la vue ; rend { pres (1 : caméra sur la tête), jour (1 : overshot au repos, au-dessus ; 0 : accroché), sort (0 → 1),
 *  sens (1 : il sort, 0), replie (verrous rentrés, 0 → 1), clac (éclat : 0 → 1, sinon −1), tient } (temps à l'œil, valeurs non
 *  validées). */
export const T_SORTIE = 7;
export const T_CLAC = 3.15; // (l'overshot accroche la tête)
export function sortirInterieur(t) {
  const e = (a, b) => lisse((t - a) / (b - a)), fini = t >= T_SORTIE ? 1 : 0;
  return {
    pres: e(0.8, 2.2) - e(4.3, 6), jour: 1 - e(1.8, 3.2) + fini, sort: e(4.2, 6) - fini, sens: t > 4.2 && t < 6 ? 1 : 0,
    replie: e(3.6, 4.2) - fini, clac: t >= T_CLAC && t < T_CLAC + 0.8 ? (t - T_CLAC) / 0.8 : -1, tient: t >= T_CLAC && !fini,
  };
}

// (écran étroit : la caméra recule de moins que la largeur ne le demande, puissance ci-dessous ; à 0,8, comme au fond du trou, le tube
// du téléphone n'avait que 40 px ; valeurs à l'œil)
const ETROIT = { ov: 0.6, ti: 0.4, tv: 0.4 };
/** Caméra d'un trajet (coupe.js : sq.cam), selon l'écran : longer(), ses distances et sa perspective. ovHaut, ovBouche : du bout de
 *  la lance tenue au haut de l'overshot, et à sa bouche (unités) ; cible : du bout de la lance à ce qu'on regarde au départ, un peu à droite du
 *  milieu (la bague d'appui, la bille) ; tanR, tanV, tanH : demi-champs de l'objectif ; etroit : 0 à 1 ;
 *  l : largeur de la vue (px) ; plat : angle choisi à la main, gardé (la perspective ne vaut que pour l'angle prévu : la pièce entière
 *  se montre à plat). Rend { rel (place visée sous le bout de la lance), d, reel, bas, face, zoom, fuite, juste }. */
export function cadrerSuivi(objet, u, { lg, lgTete, ovHaut, ovBouche, cible, tanR, tanV, tanH, etroit, l, plat = false }) {
  let F = null;
  if (!plat && objet === 'ti') F = cadreFuyant(-2.1, lg + 0.5, tanR, 1.475 + 0.1 * Math.max(0, 1 - tanR / 0.45)); // (le tube plein entier, plus couché que d'habitude : sa tête plus grande ; la flèche du câble reste dans le cadre)
  else if (!plat && objet === 'ov') { // l'overshot entier, du bout de sa flèche au câble : il vient vers nous, le câble fuit vers le collet
    F = cadreFuyant(-ovBouche - 0.7, ovHaut + 0.4, tanR, 1.26 + 0.2 * etroit, 0.86);
    F.vise *= -1; F.dx *= -1;
  }
  const proche = (objet === 'ov' ? 0.8 : 1.25) * Math.max(0.72, Math.min(1, (1.8 * tanV) / tanR)); // (fenêtre très large : plus près, la tête y tient encore)
  const dn = proche * Math.max(1, Math.tan(0.52) / tanH) ** ETROIT[objet], q = longer(objet, u, lg, lgTete, plat && objet === 'ov' ? (ovBouche - ovHaut) / 2 : F?.vise, cible == null ? undefined : cible - Math.min(objet === 'tv' ? 0.95 : 0.7, (0.7 - 0.15 * etroit) * 2.8 * dn * tanR)), dG = Math.min(lg + 4, 0.034 * l) / 2 / tanR / 2.8;
  const recul = plat && objet === 'ov' ? Math.max(1, (ovHaut + ovBouche + 1) / 2 / tanR / 2.8 / dn) ** q.fuite : 1; // (l'overshot entier, à plat)
  return {
    rel: q.rel - (q.cable || 0) * (ovHaut + 0.35), d: recul * Math.exp(mixage(Math.log(dn), Math.log(dG), q.large)), bas: q.bas, reel: F ? q.fuite : q.large, face: 0.3 * q.large,
    zoom: objet === 'ti' && !plat ? 1 : mixage(1 + 2 * q.large, 1, F ? q.fuite : 0), fuite: F, juste: true, // (juste : la distance compte déjà la largeur de l'écran)
  };
}

/** Passage du point de vue p à b, autour du point visé v : direction fondue, distance en proportion (le zoom garde son allure : au téléphone, il partait d'un coup). */
export function glisser(p, b, v, k) {
  const d = p.sub(v).length(), f = b.sub(v).length();
  return p.divideScalar(d).lerp(b.divideScalar(f), k).normalize().multiplyScalar(d * Math.pow(f / d, k)).add(v);
}

/** Hauteur vue par le cadrage de base (unités ; a : largeur sur hauteur de la vue) : autour de 3, le trou fait alors 13 à 19 % de la
 *  hauteur, du téléphone debout au grand écran (avant : 7 unités au téléphone, et un fil de 14 px). À l'œil. */
export const hauteurVue = (a) => Math.max(2.2, (a < 1 ? 1.2 + 1.6 * a : Math.min(6.4, 2.8 + 3.6 * (a - 1))) / a);

/** En direct (sans séquence) : bout du carottier où se passe l'action. 0 : le bas (couronne, carotte qui monte) ; 1 : la
 *  tête (overshot qui descend et accroche, tube plein qui passe, tube vide qui arrive et se verrouille). k : moment de la
 *  fin de passe (null pendant le forage). */
export const boutDirect = (k) => (k != null && k >= 0.1 ? 1 : 0);

// ------------------------------------------------------------------ chapitre 1 : les trois ensembles
/** Avant que l'overshot vienne chercher le tube (sortirInterieur) : la bit de près, qui tourne ; la caméra recule et les 3 m du
 *  carottier paraissent derrière elle, en perspective (loin) : la bit reste devant, nommée, toute sa phrase. L'image se fond dans la
 *  suivante, à l'autre bout : les trois ensembles s'écartent sur trois rangs (outer tube en haut, inner tube au milieu, overshot en
 *  bas) et rentrent l'un dans l'autre. Puis la caméra ne bouge plus : l'overshot sort l'inner tube, l'outer tube reste. Un fondu, et on
 *  longe la carotte jusqu'à la bit. Temps (s) à l'œil, non validés. */
export const T_LONG = 6.7, T_RANGS = 12.6, T_ENSEMBLES = T_RANGS + T_SORTIE + 9.1; // (T_LONG : fin de la bit, et de sa phrase ; T_ENSEMBLES : la durée du chapitre, CHAPITRES, coupe.js)
/** La bit devant et les 3 m du carottier derrière elle, en perspective (lg : longueur du carottier, unités) : { x (place visée),
 *  dx, y, z (caméra depuis cette place) }, dans le repère du trou. */
export function fuiteBit(tanR, lg) {
  const F = cadreFuyant(-0.1, lg + 0.3, tanR, 1.5 + 0.045 * Math.max(0, 1 - tanR / 0.45), 0.55);
  return { x: -F.vise, dx: -F.dx, y: 0.16 * F.z + 0.02 * Math.abs(F.dx), z: F.z };
}
/** Cadre pendant que l'overshot sort l'inner tube (chapitre 1, « Pièces ») : [place visée, demi-largeur vue], la bouche de l'outer tube un peu
 *  à droite du milieu ; le tube sort à gauche. */
export function cadreSortie(xLance, pres) { const D = Math.min(3.7, 1.33 * pres); return [xLance - 0.28 * D, D]; }
/** t : s depuis le début du chapitre ; xLance : bout de la lance ; pres : demi-largeur vue de près (unités). Rend { bit (1 :
 *  caméra sur la bit), loin (0 → 1 : tout le carottier derrière elle), rang (0 → 1 : trois rangs), dOv (de combien l'overshot avance
 *  sur son rang), tours (1 : la bit tourne), x, demi (place visée et demi-largeur vue), passe (comme arretsPieces, coupe-pieces.js),
 *  seuls (noms permis, ou null) }. */
export function presenterEnsembles(t, xLance, pres, xCore) {
  const e = (a, b) => lisse((t - a) / (b - a)), T = T_RANGS, bit = t < T_LONG, xH = xCore - 0.25 * pres;
  // rangs : la lance à gauche, le haut du tube et sa carotte à droite ; sortie : cadreSortie ; fin : la bit
  const dR = Math.min(2.5, 0.75 * pres), [xS, D] = cadreSortie(xLance, pres), F = Math.max(1, Math.min(2.1, 0.62 * pres));
  const [x, lD] = clesDouces([[0, xLance + dR, Math.log(pres)], [T + 0.2, xLance + dR, Math.log(pres)], [T + 1.5, xS, Math.log(D)], [T + T_SORTIE - 1e-4, xS, Math.log(D)],
    // (le haut du core, un peu à droite du milieu, le temps de lire « Inner tube » et « Core » : ils s'effacent quand la caméra file le long des 3 m)
    [T + T_SORTIE, xH, Math.log(pres)], [T + T_SORTIE + 1.9, xH, Math.log(pres)], [T_ENSEMBLES - 3.6, -0.44 * F, Math.log(F)], [T_ENSEMBLES, -0.44 * F, Math.log(F)]], t);
  return {
    bit: bit ? 1 : 0, loin: e(2.9, 4.9), rang: e(T_LONG + 0.1, T_LONG + 1.3) - e(T - 1.2, T), dOv: dR + 0.4 * pres + 0.7, tours: bit ? 1 : 0, x, demi: Math.exp(lD), passe: bit ? 2 : t < T + T_SORTIE ? 0 : 1,
    seuls: bit ? ['couronne'] : t < T + T_SORTIE ? ['overshot', 'interieur', 'exterieur'] : ['interieur', 'carotte', 'couronne'], // (à la fin : les mots de la phrase)
  };
}
