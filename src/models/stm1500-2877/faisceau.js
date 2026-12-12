// Faisceau des boyaux de la tête d'une STM-1500 réelle (unités 2877 et 2885), d'après leurs photos.
//
// Sur les photos des deux unités, un faisceau de six à huit boyaux quitte l'arrière de la tête, longe le flanc +Z de
// la poutre vers le haut du mât, puis pend en vrac jusqu'au plancher, du côté +Z, et file au sol vers l'arrière du
// traîneau et la console. Seuls sont menés ici les boyaux dont un raccord est connu :
//   — rotation A et B (console → coudes 290T du moteur A6VM160, raccords du manuel, page 2.2) ;
//   — drain du moteur (coude de drain du moteur, page 2.2) ;
//   — ouverture du mandrin Boyles H (coude 2501-8-6 du dessus du mandrin, page 2.7).
// Les deux derniers sont hors manuel (le manuel ne dessine pas leur boyau) : leur autre bout n'est visible sur
// aucune photo ; ils s'arrêtent au sol, couchés le long des boyaux de rotation, près de la console.
//
// Repère : celui de la foreuse au repos (X vers le pied du mât, Y vers le haut, Z à droite quand on regarde le pied)
// pour la partie portée par le mât (corps « Mat », la table étant à avance 0), puis celui de la vue pour la partie
// qui pend et la partie au sol. Les boyaux quittent le flanc l'un après l'autre (le drain le premier, le boyau de
// rotation B le dernier) et se posent au sol de l'intérieur vers l'extérieur (chaque boyau qui pend passe
// au-dessus de ceux déjà posés au sol) : ils ne se croisent pas.
import { HEAD_PORTS, MECA } from '../stm-1500/drill.js';
import { HEAD_PORT_N, SPY } from '../stm-1500/head.js';
import { pointPose } from '../stm-1500/pose.js';

const HX = MECA.headX, HB = MECA.axisY - SPY; // milieu de la tête, face d'appui de la tête (repère du mât au repos)
// Bouts des coudes (repère du mât au repos) et sortie : coude de drain du moteur (P048, à x −0,59 de la tête, sur
// l'axe du moteur, tourné vers l'arrière) ; coude 2501-8-6 du dessus du mandrin (x −0,262, sur l'axe de la broche).
export const RACCORD_DRAIN = [HX - 0.623, HB + 0.425, 0.35];
export const RACCORD_MANDRIN = [HX - 0.286, HB + 0.426, 0];
const R_ROT = 0.022, R_PETIT = 0.011; // boyaux de rotation 1 po ; drain et mandrin 1/2 po
const SOL = 0.025; // garde au sol du routeur de la vue d'ensemble (axe à SOL + rayon)

/**
 * Tracés des quatre boyaux, du sol vers le raccord. réglages : départ du flanc (abscisse du mât au repos), point
 * de pose au sol (z), contour de l'arrière du traîneau (x), décalages propres à l'unité.
 *   k = 0 rotation A, 1 rotation B, 2 drain, 3 mandrin.
 */
export function tracesFaisceau(J, { departs = [-1.17, -1.28, -0.95, -1.06], solZ = [1.05, 0.95, 0.72, 0.8], contours = [-2.42, -2.32, -2.12, -2.2],
  avance = [0.3, 0.42, 0.12, 0.2], bombe = [0.1, 0.04, 0.16, 0.06], finZ = -2.55 } = {}) {
  const P = (q) => pointPose(J, 'Mat', q).toArray();
  const [nx, ny] = HEAD_PORT_N;
  const pA = HEAD_PORTS[0], pB = HEAD_PORTS[1];
  // Voies le long du flanc +Z de la poutre (longeron : face extérieure à z 0,277, de y 0,715 à 0,964), en escalier :
  // B contre le flanc en bas, le mandrin au-dessus, le drain plus haut et un peu dehors, A en dehors. Chacun gagne sa
  // voie avant que le suivant n'arrive (B le plus près de la tête, A le dernier) : aucun ne passe à travers un autre.
  const voie = [[0.84, 0.385], [0.79, 0.312], [0.91, 0.345], [0.87, 0.31]];
  // Du raccord à l'entrée de la voie (repère du mât au repos).
  const tete = [
    [pA, [pA[0] + nx * 0.06, pA[1] + ny * 0.06, pA[2]], [pA[0] + nx * 0.15, pA[1] + ny * 0.15 - 0.02, pA[2] - 0.01], [pA[0] - 0.27, 1.16, 0.48], [pA[0] - 0.44, 0.95, 0.41]],
    [pB, [pB[0] + nx * 0.06, pB[1] + ny * 0.06, pB[2]], [pB[0] + nx * 0.15, pB[1] + ny * 0.15 - 0.02, pB[2] + 0.01], [-0.62, 1.1, 0.24], [-0.7, 0.99, 0.3]],
    // Drain : il sort vers l'arrière, remonte aussitôt par-dessus le bloc arrière du moteur, puis redescend derrière lui.
    [RACCORD_DRAIN, [RACCORD_DRAIN[0] - 0.012, RACCORD_DRAIN[1] + 0.006, 0.35], [-0.255, 1.5, 0.355], [-0.34, 1.54, 0.37], [-0.47, 1.45, 0.385], [-0.62, 1.2, 0.37], [-0.8, 1.0, 0.35]],
    // Mandrin : vers l'arrière au-dessus du mandrin et de la broche, puis vers le flanc +Z derrière le moteur.
    [RACCORD_MANDRIN, [RACCORD_MANDRIN[0] - 0.015, RACCORD_MANDRIN[1] + 0.003, 0], [-0.05, 1.45, 0.02], [-0.3, 1.47, 0.06], [-0.56, 1.38, 0.11], [-0.72, 1.12, 0.22], [-0.82, 1.0, 0.29]],
  ];
  return [0, 1, 2, 3].map((k) => {
    const r = k < 2 ? R_ROT : R_PETIT, fl = SOL + r;
    const [yv, zv] = voie[k];
    const xd = departs[k];
    const debut = tete[k];
    const entree = debut[debut.length - 1][0] - 0.1;
    // Le long du flanc, jusqu'au départ.
    const flanc = [];
    for (let x = entree; x > xd + 0.05; x -= 0.12) flanc.push([x, yv, zv]);
    flanc.push([xd, yv, zv]);
    // Le boyau s'écarte du flanc (vers +Z, au-dessus des voies restantes), puis pend : repère de la vue.
    const ecart = [P([xd - 0.03, yv + 0.04, zv + 0.09]), P([xd - 0.06, yv + 0.05, [0.64, 0.58, 0.48, 0.52][k]])];
    const W = ecart[1];
    const F = [W[0] - avance[k], fl, solZ[k]];
    // Chute : presque d'aplomb, bombée vers l'extérieur, puis courbe de pose (rayon ≈ 0,25 m) sur le plancher.
    const h = W[1] - fl;
    const chute = [
      [W[0] + 0.02, W[1] - 0.25 * h, W[2] + 0.5 * bombe[k] + 0.06],
      [W[0] - 0.02, W[1] - 0.55 * h, (W[2] + F[2]) / 2 + bombe[k]],
      [F[0] + 0.16, fl + 0.3, F[2] + 0.4 * bombe[k]],
      [F[0] + 0.07, fl + 0.09, F[2] + 0.02],
    ];
    // Au sol : vers l'arrière, contour de l'arrière du traîneau, puis vers la console (côté −Z).
    const c = contours[k];
    // Bout du côté de la console : rotation, repris par le routeur jusqu'à la console ; drain et mandrin, couchés au sol.
    const loin = k < 2 ? [c, fl, -0.75 - 0.06 * k] : [c, fl, finZ - 0.12 * (k - 2)];
    const sol = [loin, [c, fl, solZ[k]]];
    const gaine = [...debut.slice(2), ...flanc.slice(0, 4)].map(P); // du coude au début du flanc (gaines de la 2885)
    const pts = [...sol, [F[0] - 0.35, fl, F[2]], F, ...chute, ...ecart.slice().reverse(), ...flanc.reverse().map(P), ...debut.slice().reverse().map(P)];
    return { pts, r, gaine };
  });
}

/** Coins arrondis (rayon ≈ rc) et points intermédiaires tous les 0,15 m sur les segments au sol d'un tracé. */
function adoucir(pts, r, rc = 0.2) {
  const bas = (q) => q[1] < SOL + r + 0.005;
  const sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a);
  const out = [pts[0]];
  for (let k = 1; k < pts.length - 1; k++) {
    const p0 = pts[k - 1], p = pts[k], p1 = pts[k + 1];
    if (!bas(p0) || !bas(p) || !bas(p1)) { out.push(p); continue; }
    const a = sub(p, p0), b = sub(p1, p), la = len(a), lb = len(b);
    const t = Math.min(rc, 0.45 * la, 0.45 * lb);
    const t1 = p.map((v, i) => v - (a[i] / la) * t), t2 = p.map((v, i) => v + (b[i] / lb) * t);
    for (let j = 0; j <= 6; j++) { const u = j / 6, m = 1 - u; out.push(t1.map((v, i) => m * m * v + 2 * m * u * p[i] + u * u * t2[i])); }
  }
  out.push(pts[pts.length - 1]);
  return out.flatMap((q, k) => {
    const prev = out[k - 1];
    if (!prev || !bas(prev) || !bas(q)) return [q];
    const n = Math.ceil(len(sub(q, prev)) / 0.15);
    return [...Array.from({ length: n - 1 }, (_, j) => prev.map((v, i) => v + ((q[i] - v) * (j + 1)) / n)), q];
  });
}

/**
 * Lignes « hors manuel » de l'unité : boyaux du drain du moteur et de l'ouverture du mandrin (tracés de
 * tracesFaisceau), au repère `ligne` de la vue d'ensemble. Renvoie la fonction `ajouts` de vueEnsembleUnite.
 */
export function boyauxHorsManuel(ligne, reglages, { gaines = false } = {}) {
  return (api, { J }) => {
    const { tube, group, at, cyl } = api.S;
    const t = tracesFaisceau(J, reglages);
    const noms = [null, null, ['drain-tete', 'Drain du moteur de la tête (hors manuel)'], ['mandrin', 'Ouverture du mandrin (hors manuel)']];
    const objets = [2, 3].map((k) => {
      const { r } = t[k], pts = adoucir(t[k].pts, r);
      let L = 0;
      for (let i = 1; i < pts.length; i++) L += Math.hypot(...pts[i].map((v, j) => v - pts[i - 1][j]));
      const tb = tube(pts, r, 'hose', { seg: Math.ceil(L / 0.025) });
      tb.userData.hose = { pts: pts.map((p) => new api.THREE.Vector3(...p)), r };
      Object.assign(tb.userData, { circuit: noms[k][0], circuitLabel: noms[k][1] });
      // Bout couché au sol : bouchon (le raccord de l'autre bout n'est pas visible sur les photos).
      const a = pts[0];
      const bouchon = at(cyl(r * 1.25, 0.04, 'steel', { axis: 'z', seg: 12 }), [a[0], a[1], a[2] - 0.015]);
      return group(tb, bouchon);
    });
    objets.forEach((o) => api.part(ligne, o, [0, 0.3, 0.6]));
    // Gaines des boyaux de rotation : avec les boyaux du manuel (sans ligne propre).
    if (gaines) api.add(gainesRotation(api, J, reglages));
  };
}

/**
 * Gaines de protection annelées sur les deux boyaux de rotation, du coude du moteur au début du flanc de la poutre
 * (unité 2885 : tete-glissiere, vue-ensemble). Rangées avec les lignes hors manuel du faisceau.
 */
export function gainesRotation(api, J, reglages) {
  const { tube, group, at, torus } = api.S;
  const V = api.THREE.Vector3;
  return group(...tracesFaisceau(J, reglages).slice(0, 2).map(({ gaine }) => {
    const c = new api.THREE.CatmullRomCurve3(gaine.map((q) => new V(...q)));
    const L = c.getLength(), n = Math.ceil(L / 0.03);
    const pts = c.getSpacedPoints(n).map((q) => q.toArray());
    // Gaine (Ø 64 mm) et ses annelures tous les 6 cm.
    const anneaux = [];
    for (let k = 1; k < n; k += 2) {
      const p = c.getPointAt(k / n), t = c.getTangentAt(k / n);
      const a = torus(0.031, 0.004, 'grey', { axis: 'z' });
      a.quaternion.setFromUnitVectors(new V(0, 0, 1), t);
      anneaux.push(at(a, p.toArray()));
    }
    return group(tube(pts, 0.031, 'grey', { seg: n * 2 }), ...anneaux);
  }));
}

/** Tracé des boyaux de rotation pour vueEnsembleUnite (option rotation.via). */
export function viaRotationFaisceau(reglages) {
  return (J, i) => tracesFaisceau(J, reglages)[i].pts;
}
