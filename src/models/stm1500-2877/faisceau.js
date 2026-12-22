// Faisceau des boyaux de la tête d'une STM-1500 réelle (unités 2877 et 2885), d'après leurs photos.
//
// Sur les photos des deux unités, un faisceau de six à huit boyaux quitte l'arrière de la tête, longe le flanc +Z de
// la poutre vers le haut du mât, puis pend en vrac jusqu'au plancher, du côté +Z, et file au sol vers l'arrière du
// traîneau et la console. Seuls sont menés ici les boyaux dont un raccord est connu :
//   — rotation A et B (console → coudes 290T du moteur A6VM160, raccords du manuel, page 2.2) ;
//   — drain du moteur (coude de drain du moteur, page 2.2) ;
//   — ouverture du mandrin Boyles H (coude 2501-8-6 du dessus du mandrin, page 2.7).
// Les deux derniers sont hors manuel (le manuel ne dessine pas leur boyau) : leur autre bout n'est visible sur
// aucune photo. François veut les boyaux branchés, même sans certitude : ils contournent l'arrière du traîneau et
// vont à un petit bloc de deux coupleurs sur son longeron −Z (blocTete, boyaux-photo.js ; hypothèse du modèle).
//
// Repère : celui de la foreuse au repos (X vers le pied du mât, Y vers le haut, Z à droite quand on regarde le pied)
// pour la partie portée par le mât (corps « Mat », la table étant à avance 0), puis celui de la vue pour la partie
// qui pend et la partie au sol. Les boyaux quittent le flanc l'un après l'autre (le drain le premier, le boyau de
// rotation B le dernier) et se posent au sol de l'intérieur vers l'extérieur (chaque boyau qui pend passe
// au-dessus de ceux déjà posés au sol) : ils ne se croisent pas.
import { HEAD_PORTS, MECA } from '../stm-1500/drill.js';
import { HEAD_PORT_N, SPY, DRAIN_MOTEUR } from '../stm-1500/head.js';
import { blocTete, versBloc, CIRCUIT_TETE } from '../stm-1500/boyaux-photo.js';
import { pointPose } from '../stm-1500/pose.js';
import { BEAM } from '../stm-1500/layout.js';
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';

const HX = MECA.headX, HB = MECA.axisY - SPY; // milieu de la tête, face d'appui de la tête (repère du mât au repos)
// Bouts des coudes (repère du mât au repos) et sortie : coude de drain du moteur (P048, à x −0,59 de la tête, sur
// l'axe du moteur, tourné vers le flanc +Z) ; coude 2501-8-6 du dessus du mandrin (x −0,262, sur l'axe de la broche).
export const RACCORD_DRAIN = [HX + DRAIN_MOTEUR.p[0], HB + DRAIN_MOTEUR.p[1], DRAIN_MOTEUR.p[2]];
export const RACCORD_MANDRIN = [HX - 0.286, HB + 0.426, 0];
const R_ROT = 0.022, R_PETIT = 0.011; // boyaux de rotation 1 po ; drain et mandrin 1/2 po
const BLOC = 0.295; // milieu du bloc des boyaux de la tête (longeron −Z du traîneau, à l'arrière du vérin de bascule)
const SOL = 0.025; // garde au sol du routeur de la vue d'ensemble (axe à SOL + rayon)

/**
 * Tracés des quatre boyaux, du sol vers le raccord. réglages : point où chaque boyau quitte le dessus de la poutre
 * (abscisse du mât au repos), surépaisseur de la couche des petits boyaux (couche : gaines des gros), hauteur de la boucle au-dessus de la poutre (m, 0 : couchés à plat), point de pose au
 * sol (z), contour de l'arrière du traîneau (x), décalages propres à l'unité.
 *   k = 0 rotation A, 1 rotation B, 2 drain, 3 mandrin.
 * Photos : les boyaux montent de la tête sur le dessus de la poutre, couchés sur le longeron +Z (photo-5, photo-3 de la
 * 2877 ; tete-glissiere, vue-ensemble de la 2885), qui les porte ; vers le bout arrière de la poutre, près du haut des
 * jambes, ils passent par-dessus son bord +Z (sur photo-1 de la 2877, en boucle au-dessus de la poutre) et pendent en
 * vrac du côté +Z jusqu'au plancher (photo-4, vue-arriere : faisceau bombé vers l'extérieur), puis filent au sol.
 */
export function tracesFaisceau(J, { departs = [-1.6, -1.72, -1.2, -1.28], couche = 0, boucles = [0, 0, 0, 0], solZ = [1.05, 0.95, 0.72, 0.8],
  contours = [-2.42, -2.32, -2.12, -2.2], avance = [0.3, 0.42, 0.12, 0.2], bombe = [0.1, 0.04, 0.16, 0.06] } = {}) {
  const P = (q) => pointPose(J, 'Mat', q).toArray();
  const [nx, ny] = HEAD_PORT_N;
  const pA = HEAD_PORTS[0], pB = HEAD_PORTS[1];
  // Voies sur le dessus du longeron +Z (z 0,167 à 0,277 ; dessus à 0,964, peau des glissières 0,8 mm) : les deux boyaux
  // de rotation côte à côte, couchés ; le drain et le mandrin couchés par-dessus, dans le creux entre eux et le bord.
  const T = BEAM.top + 0.007;
  const voie = [[T + R_ROT, 0.25], [T + R_ROT, 0.19], [T + 2 * R_ROT + R_PETIT + 0.006 + couche, 0.262], [T + 2 * R_ROT + R_PETIT + 0.006 + couche, 0.196]];
  // Du raccord à l'entrée de la voie (repère du mât au repos).
  const tete = [
    [pA, [pA[0] + nx * 0.06, pA[1] + ny * 0.06, pA[2]], [pA[0] + nx * 0.16, pA[1] + ny * 0.16, pA[2] - 0.005], [pA[0] - 0.3, 1.33, 0.49], [pA[0] - 0.42, 1.21, 0.42], [pA[0] - 0.52, 1.07, 0.3]],
    [pB, [pB[0] + nx * 0.06, pB[1] + ny * 0.06, pB[2]], [pB[0] + nx * 0.16, pB[1] + ny * 0.16, pB[2] + 0.002], [-0.7, 1.3, 0.195], [-0.83, 1.19, 0.193], [-0.95, 1.06, 0.19]],
    // Drain : il sort vers le flanc +Z (droit sur la longueur de l'embout, puis quart de tour de onze rayons), recule par-dessus le coude de rotation A, puis redescend sur la poutre.
    [RACCORD_DRAIN, [RACCORD_DRAIN[0], RACCORD_DRAIN[1], RACCORD_DRAIN[2] + 0.075], ...[30, 60, 90].map((g) => (g * Math.PI) / 180).map((g) => [RACCORD_DRAIN[0] - 0.12 * (1 - Math.cos(g)), RACCORD_DRAIN[1] + 0.014 * Math.sin(g), RACCORD_DRAIN[2] + 0.075 + 0.12 * Math.sin(g)]), [-0.33, 1.47, 0.53], [-0.55, 1.45, 0.47], [-0.76, 1.33, 0.4], [-0.92, 1.19, 0.33], [-1.02, 1.085, 0.272]],
    // Mandrin : vers l'arrière au-dessus du mandrin et de la broche, puis vers le longeron +Z derrière le moteur.
    [RACCORD_MANDRIN, [RACCORD_MANDRIN[0] - 0.015, RACCORD_MANDRIN[1] + 0.003, 0], [-0.05, 1.45, 0.02], [-0.3, 1.47, 0.06], [-0.56, 1.42, 0.12], [-0.76, 1.36, 0.17], [-0.96, 1.2, 0.19], [-1.08, 1.1, 0.196]],
  ];
  const V = (a) => new THREE.Vector3(...a);
  return [0, 1, 2, 3].map((k) => {
    const r = k < 2 ? R_ROT : R_PETIT, fl = SOL + r;
    const [yv, zv] = voie[k];
    const xd = departs[k], bk = boucles[k];
    const debut = tete[k];
    const entree = debut[debut.length - 1][0] - 0.2;
    // Couché sur le longeron, jusqu'au départ.
    const dessus = [];
    for (let x = entree; x > xd + 0.05; x -= 0.12) dessus.push([x, yv, zv]);
    dessus.push([xd, yv, zv]);
    // Passage par-dessus le bord +Z de la poutre (boucle de hauteur bk au-dessus de la poutre si bk > 0), puis le
    // boyau pend : point E juste dehors du bord, sous le dessus de la poutre (repère de la vue).
    const bord = BEAM.w / 2;
    // Le virage s'étale sur 0,4 à 0,5 m le long de la poutre : rayon de courbure de plus de quatre diamètres.
    const e = k < 2 ? 1.3 : 1; // virage plus long pour les gros boyaux
    const passe = bk > 0
      ? [[xd - 0.16 * e, yv + 0.45 * bk, zv + 0.02], [xd - 0.36 * e, yv + bk, bord - 0.01], [xd - 0.56 * e, yv + 0.6 * bk, bord + r + 0.1]]
      : k < 2
        ? [[xd - 0.12 * e, yv + 0.006, zv + 0.025], [xd - 0.27 * e, BEAM.top + r + 0.008, bord + 0.015], [xd - 0.4 * e, BEAM.top - 0.05, bord + r + 0.08]]
        // Petits boyaux, couchés sur les gros : ils glissent d'abord vers le bord, au-dessus du boyau A, puis passent le bord.
        : [[xd - 0.12, yv, zv + 0.02], [xd - 0.24, yv - 0.012, bord + 0.012], [xd - 0.36, BEAM.top + r + 0.006, bord + r + 0.014], [xd - 0.48, BEAM.top - 0.05, bord + r + 0.08]];
    const Ex = passe[passe.length - 1][0] - 0.12;
    const E = P([Ex, BEAM.top - 0.2 - (bk > 0 ? 0 : 0.03), bord + r + 0.16 + [0.04, 0.02, 0, 0.06][k]]);
    // Chute : courbe de Bézier du bord de la poutre au plancher, partant vers l'extérieur et vers le bas, arrivant
    // couchée au sol vers l'arrière ; longueurs inégales (départs, poses, bombés propres à chaque boyau).
    const F = [E[0] - avance[k], fl, solZ[k]];
    const h = E[1] - fl;
    const t0 = V(E).sub(V(P(passe[passe.length - 1]))).normalize().add(V([0, -0.5, 0.45])).normalize(), t3 = V([-1, 0, 0.15]).normalize();
    const B0 = V(E), B3 = V(F), B1 = B0.clone().addScaledVector(t0, (0.3 + bombe[k]) * h), B2 = B3.clone().addScaledVector(t3, -(0.42 + 0.5 * bombe[k]) * h);
    const chute = [];
    for (let j = 1; j < 12; j++) {
      const u = j / 12, m = 1 - u;
      chute.push(B0.clone().multiplyScalar(m * m * m).addScaledVector(B1, 3 * m * m * u).addScaledVector(B2, 3 * m * u * u).addScaledVector(B3, u * u * u).toArray());
    }
    // Au sol : vers l'arrière, contour de l'arrière du traîneau, puis vers la console (côté −Z).
    const c = contours[k];
    // Bout du côté de la console : rotation, repris par le routeur jusqu'à la console ; drain et mandrin, au bloc du traîneau.
    const j = k - 2, w = 0.08 * j;
    const loin = k < 2 ? [[c, fl, -0.75 - 0.06 * k]] : [...versBloc(BLOC, j, fl).reverse(), [BLOC - 0.45, fl, -1.13 - w], [-1.3, fl, -1.1 - w], [c + 0.25, fl, -0.92 - w], [c, fl, -0.5]];
    const sol = [...loin, [c, fl, F[2]], [F[0] - 0.35, fl, F[2]]];
    const pts = [...sol, F, ...chute.reverse(), E, ...passe.slice().reverse().map(P), ...dessus.slice().reverse().map(P), ...debut.slice().reverse().map(P)];
    return { pts, r };
  });
}

/**
 * Lignes « hors manuel » de l'unité : boyaux du drain du moteur et de l'ouverture du mandrin (tracés de
 * tracesFaisceau), au repère `ligne` de la vue d'ensemble. Renvoie la fonction `ajouts` de vueEnsembleUnite.
 */
export function boyauxHorsManuel(ligne, reglages, { gaines = false } = {}) {
  return (api, { J, rot, suivre, finir }) => {
    const { group } = api.S;
    const t = tracesFaisceau(J, reglages);
    const objets = [2, 3].map((k) => {
      const { r } = t[k];
      const tb = suivre(t[k].pts.map((p) => new api.THREE.Vector3(...p)), r, { serti: [true, false] });
      finir([tb]);
      Object.assign(tb.userData, CIRCUIT_TETE[k - 2]);
      return k === 2 ? group(tb, blocTete(api, BLOC)) : tb;
    });
    objets.forEach((o) => api.part(ligne, o, [0, 0.3, 0.6]));
    // Gaines des boyaux de rotation : avec les boyaux du manuel (sans ligne propre).
    if (gaines) api.add(gainesRotation(api, J, rot));
  };
}

// Plastique gris des gaines annelées : le nom en « plastique » le range avec les plastiques pour l'usure (usure.js), sans
// éclats d'acier en dents de scie au bord du tube comme sur une peinture.
let ANNELE = null;
function plastiqueAnnele() {
  if (!ANNELE) {
    const m = mat('plastic').clone();
    m.name = 'plastique-annele';
    m.color.setHex(0x9da2a8);
    m.roughness = 0.6;
    ANNELE = withFinish(m, 'plastic');
  }
  return ANNELE;
}

/**
 * Gaines de protection annelées sur les deux boyaux de rotation, du coude du moteur au début du flanc de la poutre
 * (unité 2885 : tete-glissiere, vue-ensemble). Rangées avec les lignes hors manuel du faisceau.
 */
export function gainesRotation(api, J, rot) {
  const { tube, group, at, torus } = api.S;
  const V = api.THREE.Vector3, inv = J.get('Mat').clone().invert(), R = 0.031;
  return group(...rot.slice(0, 2).map((t) => {
    // La gaine suit le boyau posé, du bout de sa douille jusqu'à l'arrivée sur la poutre (elle toucherait le longeron).
    const { pts, r } = t.userData.hose, suite = [];
    for (let k = pts.length - 2, s = 0; k > 0 && s < 1.4; k--) {
      s += pts[k].distanceTo(pts[k + 1]);
      if (s < 7 * r) continue;
      if (pts[k].clone().applyMatrix4(inv).y < BEAM.top + R + 0.006) break;
      suite.push(pts[k].clone());
    }
    const c = new api.THREE.CatmullRomCurve3(suite);
    const L = c.getLength(), n = Math.ceil(L / 0.03);
    const trace = c.getSpacedPoints(n).map((q) => q.toArray());
    // Gaine (Ø 62 mm) et ses annelures tous les 6 cm.
    const anneaux = [];
    for (let k = 1; k < n; k += 2) {
      const p = c.getPointAt(k / n), d = c.getTangentAt(k / n);
      const a = torus(R, 0.004, plastiqueAnnele(), { axis: 'z' });
      a.quaternion.setFromUnitVectors(new V(0, 0, 1), d);
      anneaux.push(at(a, p.toArray()));
    }
    return group(tube(trace, R, plastiqueAnnele(), { seg: n * 2 }), ...anneaux);
  }));
}

/** Tracé des boyaux de rotation pour vueEnsembleUnite (option rotation.via). */
export function viaRotationFaisceau(reglages) {
  return (J, i) => tracesFaisceau(J, reglages)[i].pts;
}
