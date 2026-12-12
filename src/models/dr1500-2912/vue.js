// Vue d'ensemble de la DR1500-U MRI 2912 (racine P001) : la machine telle que sur ses photos (docs/unites/dr1500-2912.md).
// Foreuse P002 dans la pose relevée sur la photo vue-ensemble (option `pose` de P002, src/models/dr1500-u/pose.js) ;
// groupe hydraulique P007, waterpack P009 et console P026 placés d'après la photo place-de-travail (PLACE, relevé à
// l'œil) ; boyaux et câble du modèle de type (parts/_boyaux.js) menés aux raccords dans la nouvelle pose, avec les
// tracés propres à l'unité (boyaux de la tête qui pendent, couloirs au sol de la nouvelle disposition) ; plancher de
// planches (hors manuel) sous toute la place.
import { Box3, Vector3 } from 'three';
import { ROOT, TABLE, MAST, ASSISE } from '../dr1500-u/layout.js';
import { lettres } from '../dr1500-u/parts/ensemble-pieces.js';
import { MOTEUR_ORIFICES } from '../dr1500-u/parts/P011.js';
import { GROS_CABLE } from '../dr1500-u/parts/P026.js';
import { matricesPose } from '../dr1500-u/pose.js';
import { boyaux } from '../dr1500-u/parts/_boyaux.js';
import { plancherUnite } from '../unites/plancher.js';
import { mat, withFinish } from '../../viewer/materials.js';

const QUALITY = 0.35; // facettes allégées, comme la vue d'ensemble du modèle de type

/**
 * Disposition de la place relevée à l'œil sur la seule photo place-de-travail (prise du côté −Z, en arrière de la
 * foreuse) : groupe hydraulique, waterpack et console tous du côté −Z de la foreuse ; la console (dans sa cage sur la
 * photo) devant le bout +X du groupe, le groupe plus en arrière (−X), grand côté tourné vers l'appareil ; le waterpack
 * au premier plan, à gauche. Précision visée : 0,5 m et 15° (docs/unites/dr1500-2912.md).
 */
const VISE = [0.3, 0]; // [x, z] de la tête, que regarde la console (−Z local, comme au modèle de type)
const console_ = (x, z) => ({ pos: [x, 0, z], yaw: Math.atan2(x - VISE[0], z - VISE[1]) });
export const PLACE = {
  PACK: { pos: [-5.34, 0, -5.2], yaw: -0.6 },
  WATER: { pos: [-2.1, 0, -6.0], yaw: Math.PI / 2 },
  CONSOLE: console_(-3.88, -4.0),
};

/**
 * Couleurs relevées sur les photos là où l'unité diffère du modèle de type (tout rouge par choix, manuel en noir et
 * blanc) : repère de P002 → { matériau du modèle de type : matériau de l'unité } ; `sauf` : repères des
 * sous-assemblages laissés tels quels. Les matériaux partagés ne sont pas modifiés : on change d'instance.
 */
const GRIS_ASSISE = (() => { const m = mat('black').clone(); m.name = 'gris-2912-assise'; m.color.setHex(0x565c64); return withFinish(m, 'paintDark'); })();
const COULEURS = {
  '7': { red: GRIS_ASSISE }, // assise GA601 : gris foncé (tôle « DR » de vue-ensemble ; noire au tour 1)
  '13': { red: 'black' }, // frame skud : noir sous l'assise (vue-ensemble)
  '12': { black: 'grey' }, // vérins de tilt : fût gris (vue-ensemble, dessous-glissiere)
  '10': { red: 'black' }, // serre-tiges : corps noir encrassé au pied du mât (vue-ensemble)
  '14': { red: 'black', sauf: ['20'] }, // treuil : flasques et carters noirs, support de moteur rouge (vue-ensemble)
};
function recolore(drill) {
  for (const piece of drill.children) {
    const c = COULEURS[piece.userData.partRef];
    if (!c) continue;
    const garde = new Set();
    if (c.sauf) piece.traverse((o) => { if (c.sauf.includes(o.userData.partRef) && o !== piece) o.traverse((x) => garde.add(x)); });
    piece.traverse((o) => {
      if (!o.isMesh || garde.has(o)) return;
      const nouv = (n) => (typeof c[n] === 'string' ? mat(c[n]) : c[n]); // nom de matière, ou matière propre à l'unité
      if (Array.isArray(o.material)) o.material = o.material.map((m) => (c[m.name] ? nouv(m.name) : m));
      else if (c[o.material?.name]) o.material = nouv(o.material.name);
    });
  }
}

/**
 * Rouge de l'unité : sur les photos (vue-ensemble, place-de-travail), la peinture rouge est passée et ternie par
 * plaques, avec peu de rouille franche. Peintures propres à l'unité (clones de la matière « red » du modèle de type,
 * finition paintRust : larges plages ternies, rouille rare et claire) ; la matière commune n'est pas modifiée.
 * Appliquées à tout ce qui reste rouge après recolore() : la foreuse (mât, table, tête : un peu de rouille), le groupe
 * hydraulique et le waterpack (grands panneaux ternis, presque sans rouille).
 */
const ROUGES = {
  foreuse: ['rouge-2912', 0xa3262a, { rust: 0.12, rs: 5, rz: 0.9, re: 0.5, rh: 1, rc: 0.6 }],
  carter: ['rouge-2912-carter', 0xa3262a, { rust: 0.035, rs: 4, rz: 0.5, re: 0.4, rh: 1, rc: 0.5 }],
};
const PEINTURES = new Map();
function rougeTerni(sorte) {
  const [nom, couleur, reglages] = ROUGES[sorte];
  if (!PEINTURES.has(nom)) {
    const m = mat('red').clone();
    m.name = nom;
    m.color.setHex(couleur);
    PEINTURES.set(nom, withFinish(m, 'paintRust', reglages));
  }
  return PEINTURES.get(nom);
}
function ternir(sorte, ...objets) {
  const rouge = rougeTerni(sorte);
  for (const obj of objets) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      if (Array.isArray(o.material)) o.material = o.material.map((m) => (m.name === 'red' ? rouge : m));
      else if (o.material?.name === 'red') o.material = rouge;
    });
  }
}

/**
 * Vérins de tilt tels que sur la photo vue-ensemble (côté −Z ; option `verins` de la pose, src/models/dr1500-u/pose.js) :
 * vérin gris court et raide, tige chromée en haut. Son œil haut est dans une chape qui descend sous l'avant de l'assise
 * (sous le coin avant de la tôle « DR »), à 0,28 m derrière les tourillons avant et 0,08 m sous le dessous de
 * l'assise ; il descend vers l'arrière à environ 63° et son œil bas est sur une chape du patin, juste devant le
 * tambour du treuil (flasque rouge du moteur derrière lui sur la photo). Fût d'environ 0,33 m, tige sortie d'environ
 * 0,12 m à 25° (fût et tige mesurés sur la photo à ± 0,05 m ; œil bas caché par une planche, placé au bout visible du
 * fût). Le modèle de type met ces chapes à x −1,0 (frame) et 0,06 (assise) : vérin long et couché, que la photo
 * dément (docs/unites/dr1500-2912.md, « Cotes du modèle de type à revoir »).
 */
const VERINS = { frame: [0.0, 0.23], assise: [0.27, 0.54], fut: 0.33 };

/**
 * Tôle de côté −Z de l'assise telle que sur la photo vue-ensemble (option `flanc` de P003, par la pose) : au lieu du
 * flanc plein échancré en voûte du manuel (p. 3), une bande droite sous le mât, ajourée en treillis : sous l'avant,
 * deux évidements en triangle qui se suivent en zigzag (le bas vers l'avant, le haut vers l'arrière), puis les
 * lettres « DR » découpées au pochoir (lisibles du côté −Z), puis un grand triangle haut. Repère de l'assise en pose
 * de référence (x vers l'avant, y vers le haut). Places et tailles lues sur la photo (lettres d'environ 8 cm, bande
 * de 0,2 m ; ± 3 cm) ; le reste de la tôle (avant et arrière, que la photo montre pleins) est plein. Le flanc +Z,
 * qu'aucune photo ne montre et que le manuel ne dessine pas (caché par le bac), reste comme au manuel.
 */
function flancDR() {
  const [x0, x1] = [ASSISE.x0, ASSISE.x1], yT = ASSISE.top - 0.75 * 0.0254, yB = 0.62;
  const contour = [[x0, yT], [x1, yT], [x1, 0.66], [x1 - 0.05, yB], [x0 + 0.05, yB], [x0, 0.66]];
  const L = lettres(0.085), xD = 0.075; // lettres D puis R vers l'arrière (−X), lues depuis −Z
  const lettresDR = [...L.D(0), ...L.R(L.w + 0.02)].map((poly) => poly.map(([u, v]) => [xD - u, 0.685 + v]));
  const trous = [
    [[0.31, 0.74], [0.31, 0.64], [0.13, 0.64]], // triangle bas, sous l'avant
    [[0.27, 0.80], [0.09, 0.80], [0.09, 0.70]].reverse(), // triangle haut, juste devant les lettres
    ...lettresDR,
    [[-0.07, 0.80], [-0.23, 0.80], [-0.07, 0.66]].reverse(), // grand triangle derrière les lettres
  ];
  // Tôle intérieure du même côté en noir : par les jours, la photo montre l'intérieur du caisson dans l'ombre.
  return { cote: -1, contour, trous, fond: 'black' };
}

/**
 * Pose de la foreuse relevée sur la photo vue-ensemble (caméra et méthode : docs/unites/dr1500-2912.md) :
 *   bascule 25° autour des tourillons avant (arrière levé, bout côté trou vers le bas) ;
 *   table et tête reculées de 0,5 m sur le mât (la tête est vers le tiers bas du mât) ;
 *   kit de poulie basculé de 35° sur son boulon : sur la photo, la plaque penche d'environ 6° vers l'arrière ;
 *   pattes d'extension dans les chapes libres de l'assise (x = −0,32, z = ±0,46), pieds vers l'arrière sur la plaque
 *   d'ancrage MA617 (chapes à ±0,31) à x = −1,2 (pied relevé sur vue-ensemble, ± 0,15 m) : écartées ainsi, elles passent
 *   au-dessus des vérins de tilt et des oreilles du skid ;
 *   câble du treuil passé dans les deux poulies et mené dans l'axe jusque derrière le mandrin.
 */
export const POSE = {
  bascule: 25, pivot: 'avant', course: 0.5, poulie: 35, poulieRetournee: true, cable: true,
  pattes: { haut: [-0.32, 0.66], pied: [-1.2, 0.065], z: 0.46, zPied: 0.31 },
  verins: VERINS,
  assise: { flanc: flancDR() },
  kitPoulie: { plaque: { r: 0.15, echancre: { y: [-0.85, -0.4], x: -0.16 } } },
};

// Boyaux de la tête (rotation A et B, drain) tels que sur la photo vue-ensemble : ils sortent des raccords du moteur,
// passent aussitôt du côté +Z (côté opposé à l'appareil photo), pendent le long du mât sans monter au-dessus de leur
// raccord (le drain, qui sort vers le haut, s'élève de 0,13 m au plus) et descendent au plancher, où ils repartent en
// faisceau vers le groupe en contournant le bout arrière du traîneau. Rayons de courbure : 0,2 m et plus pour les
// boyaux 1 po (A, B), 0,11 m pour le drain 1/2 po. Ordre des voies au sol (de l'intérieur vers l'extérieur) : A, drain,
// B (même ordre qu'à la sortie du groupe : aucune voie ne croise l'autre).
const R_HP = 0.022, R_IO = 0.011, SOL = 0.004; // rayons des boyaux (parts/_boyaux.js) et garde au sol
const ARRIVEE = { x: -1.8, z: 0.78 }; // bout du couloir au sol (vers +X), côté +Z, derrière le traîneau (tour 4 : −1,2 avant)
// Boucle des boyaux de la tête (tour 4) : recul du point de chute vers −X, baisse, hauteur de la tangente d'arrivée (m).
const BOUCLE = { recul: 0.75, baisse: 0.3, creux: 0.3 };
const VOIES = { B: 0.10, drain: 0, A: -0.10 }; // décalage de chaque voie à l'arrivée (+Z)
const COULOIR = [[-2.8, -4.45], [-2.2, -3.4], [-2.0, -2.4], [-1.75, -1.7], [-1.95, -1.0], [-2.45, -0.6], [-2.6, 0.0], [-2.45, 0.5], [-2.1, 0.76], [ARRIVEE.x, ARRIVEE.z]];
// Autres couloirs au sol (monde), menés d'après la disposition ci-dessus sans se croiser : bloc I/O (à droite du
// faisceau de la tête), eau (plus à droite encore), câble de commande (au pied de la console, vers sa face −Z, puis
// autour de la console jusqu'au flanc +Z du groupe).
const COULOIR_IO = [[-2.85, -5.0], [-1.85, -4.15], [-1.05, -2.7], [-0.6, -1.6], [-0.35, -1.05]];
const COULOIR_EAU = [[-1.3, -4.6], [-0.9, -3.6], [-0.5, -2.5], [-0.2, -1.8]];
// Boyaux au sol en vrac (tour 4) : sur vue-ensemble, ils font des boucles lâches au lieu de nappes rangées ; loin des
// bouts, les voies de chaque faisceau s'écartent et ondulent chacune à sa façon (option `lache` de parts/_boyaux.js).
const LACHE = { io: { ecart: 0.06, amp: 0.012, pas: 1.3 }, rot: { ecart: 0.13, amp: 0.04, pas: 1.6 }, eau: { ecart: 0, amp: 0.08, pas: 1.8 } };
const CABLE = { dir: [0, 0, -1], couloir: [[-2.45, -3.45], [-2.75, -3.05], [-3.6, -2.9], [-4.45, -3.3]] };

/**
 * Gros câble de la console tel que sur la photo place-de-travail : rien ne monte au-dessus de la console, les câbles
 * pendent derrière elle jusqu'au plancher, où leur mou est lové. (Sur la photo de la console du modèle de type,
 * P026, le câble monte hors du cadre : son tronçon n'est pas repris tel quel, et le câble ne fait plus d'arche à
 * 1,7 m.) Repère de la console : il sort du presse-étoupe du dessus fuyant (incliné de 0,75 rad vers l'arrière), se
 * couche vers l'arrière (rayon 0,12 m, sommet à 3 cm au-dessus du boîtier), pend à 0,17 m du dos du boîtier et
 * descend au plancher derrière l'embase. `troncon` : rep. 14 de la console (option grosCable de P026) ; `haut` et
 * `pied` : descente qui le prolonge (option cable de parts/_boyaux.js).
 */
const CABLE_CONSOLE = (() => {
  const e = GROS_CABLE.pts[0], a0 = 0.75, R = 0.12;
  const p1 = [e[0], e[1] + 0.05 * Math.cos(a0), e[2] - 0.05 * Math.sin(a0)]; // 5 cm dans l'axe du presse-étoupe
  const c = [p1[0], p1[1] - R * Math.sin(a0), p1[2] - R * Math.cos(a0)]; // centre du coude
  const coude = Array.from({ length: 8 }, (_, i) => { const a = a0 + ((i + 1) / 8) * (Math.PI - a0); return [c[0], c[1] + R * Math.sin(a), c[2] + R * Math.cos(a)]; });
  const zb = c[2] - R; // abscisse où il pend
  return {
    troncon: [e, p1, ...coude, [e[0], 0.74, zb - 0.004]],
    haut: [[e[0], 0.5, zb - 0.01], [e[0], 0.3, zb - 0.014]],
    pied: [e[0], zb - 0.016],
  };
})();

/** Points d'une courbe de Bézier cubique (n segments, sans le premier point). */
const bezier = (a, b, c, d, n) => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n, u = 1 - t;
  return a.map((_, k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
});
const plus = (a, b, k = 1) => a.map((c, i) => c + k * b[i]);

/** Tracés { A, B, drain } (monde) : du raccord du moteur au bout de la voie au sol. */
function tracesTete(M) {
  const tete = (p) => new Vector3(p[0] + TABLE.pos[0], p[1] + TABLE.pos[1], p[2] + TABLE.pos[2]).applyMatrix4(M.table).toArray();
  const dir = (n) => new Vector3(...n).transformDirection(M.table).toArray();
  const nud = (o) => tete(o.p.map((c, i) => c + o.n[i] * 0.003));
  // Dessus du mât (plaques d'usure, y = MAST.top en pose de référence) à l'abscisse x du monde.
  const m0 = new Vector3(0, MAST.top, 0).applyMatrix4(M.bascule), m1 = new Vector3(1, MAST.top, 0).applyMatrix4(M.bascule);
  const dessusMat = (x) => m0.y + ((x - m0.x) * (m1.y - m0.y)) / (m1.x - m0.x);
  const sol = (z, r, dx) => [ARRIVEE.x + dx, SOL + r, z];
  /** Chute d'un boyau : de T (il descend) au sol en F (il y repart vers −X), le long d'une courbe de pente douce. */
  const chute = (T, F, k = 0.55, avance = 0.45, t = null) => bezier(T, t ? [T[0] + (t[0] / -t[1]) * T[1] * k, T[1] * (1 - k), T[2]] : [T[0], T[1] * (1 - k), T[2]], [F[0] + avance, F[1], F[2]], F, 24);
  /**
   * Boucle en arrière (tour 4) : sur vue-ensemble, les boyaux ne tombent pas à l'aplomb du moteur ; ils filent vers
   * l'arrière du côté +Z du mât et pendent en boucle sous le mât environ 0,6 m plus loin (−X) avant de descendre au
   * plancher. De T (où le boyau commence à descendre), le boyau part vers −X en pente douce et s'infléchit vers le
   * bas, BOUCLE.recul plus loin et BOUCLE.baisse plus bas (tangente d'arrivée réglée par BOUCLE.creux), où commence
   * la chute ; renvoie les points et le nouveau départ de la chute.
   */
  const recul = (T) => {
    const E = [T[0] - BOUCLE.recul, T[1] - BOUCLE.baisse, T[2]];
    const pts = bezier(T, [T[0], T[1] - 0.45, T[2]], [E[0] + 0.2, E[1] + BOUCLE.creux, E[2]], E, 14);
    // Tangente d'arrivée en E, que la chute prolonge (pas de pli à la jonction).
    const t = [-0.2, -BOUCLE.creux, 0], l = Math.hypot(t[0], t[1]);
    return { pts, T: E, t: [t[0] / l, t[1] / l, 0] };
  };

  // A (1 po) : sort vers +Z, se courbe vers le bas et un peu vers −X (0,2 m), pend à z = A.z + 0,27.
  const pA = nud(MOTEUR_ORIFICES.A), nA = dir(MOTEUR_ORIFICES.A.n);
  const a1 = plus(pA, nA, 0.03), TA = [pA[0] - 0.2, pA[1] - 0.26, ARRIVEE.z + VOIES.A];
  const RA = recul(TA), A = [pA, ...bezier(a1, plus(a1, nA, 0.17), [TA[0], TA[1] + 0.17, TA[2]], TA, 12), ...RA.pts, ...chute(RA.T, sol(TA[2], R_HP, 0), 0.5, 0.5, RA.t)];
  A.splice(1, 0, a1);

  // B (1 po) : sort vers −Z (vers l'axe), fait demi-tour vers le bas (rayon ≈ 0,2 m, sans monter), repasse sous le
  // moteur posé sur le dessus du mât, puis se courbe vers le bas au-delà du flanc +Z et pend à z = B.z.
  const pB = nud(MOTEUR_ORIFICES.B), nB = dir(MOTEUR_ORIFICES.B.n);
  const b1 = plus(pB, nB, 0.03), yBas = dessusMat(pB[0]) + R_HP + 0.004, R = (b1[1] - yBas) / 2;
  const cB = [b1[0], b1[1] - R, b1[2]];
  const demiTour = Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI; return [cB[0], cB[1] + R * Math.cos(t), cB[2] - R * Math.sin(t)]; });
  const zB = ARRIVEE.z + VOIES.B, Rb = 0.21, yB = yBas;
  const virage = Array.from({ length: 8 }, (_, i) => { const t = ((i + 1) / 8) * (Math.PI / 2); return [b1[0], yB - Rb + Rb * Math.cos(t), zB - Rb + Rb * Math.sin(t)]; });
  const RB = recul(virage[virage.length - 1]);
  const B = [pB, ...demiTour, [b1[0], yB, (b1[2] + zB - Rb) / 2], [b1[0], yB, zB - Rb], ...virage, ...RB.pts, ...chute(RB.T, sol(zB, R_HP, 0), 0.55, 0.45, RB.t)];

  // Drain (1/2 po) : sort vers le haut, se couche vers +Z (rayon 0,11 m), passe au-dessus du moteur et du boyau A,
  // se courbe vers le bas et pend à z = drain.z.
  const pD = nud(MOTEUR_ORIFICES.drain), nD = dir(MOTEUR_ORIFICES.drain.n), Rd = 0.11;
  const d1 = plus(pD, nD, 0.03), zD = ARRIVEE.z + VOIES.drain;
  const coude1 = Array.from({ length: 6 }, (_, i) => { const t = ((i + 1) / 6) * (Math.PI / 2); return plus(plus(d1, nD, Rd * Math.sin(t)), [0, 0, 1], Rd * (1 - Math.cos(t))); });
  const h = coude1[coude1.length - 1];
  const coude2 = Array.from({ length: 6 }, (_, i) => { const t = ((i + 1) / 6) * (Math.PI / 2); return [h[0], h[1] - Rd * (1 - Math.cos(t)), zD - Rd + Rd * Math.sin(t)]; });
  const RD = recul(coude2[coude2.length - 1]);
  const D = [pD, d1, ...coude1, [h[0], h[1], (h[2] + zD - Rd) / 2], [h[0], h[1], zD - Rd], ...coude2, ...RD.pts, ...chute(RD.T, sol(zD, R_IO, 0), 0.55, 0.5, RD.t)];
  return { A, B, drain: D };
}

/**
 * État de la machine photographiée (usure « service » de src/viewer/usure.js, appliquée à la vue d'ensemble) :
 * graisse et crasse abondantes sur le mât, la table et la tête (pièces mobiles, vue-ensemble), assise et frame ternes ;
 * profil par maillage (userData.usureProfil). Groupe et waterpack : au lieu d'une bande de boue à bord net en bas des
 * panneaux, hauteur d'usure fixée par maillage (userData.hautUsure) d'après la hauteur de son milieu : les pièces du
 * bas (patins, cadre) restent boueuses, les grands panneaux reçoivent des éclaboussures et des plaques réparties.
 */
const GRAISSE = { '5': 1, '3': 1, '2': 0.7, '7': 0.5, '13': 0.4, '10': 0.8 }; // repère de P002 → graisse (0 à 1)
function salir(drill, autres) {
  for (const piece of drill.children) {
    const g = GRAISSE[piece.userData.partRef];
    if (g != null) piece.traverse((o) => { if (o.isMesh) o.userData.usureProfil = { graisse: g, frotte: 0 }; });
  }
  const b = new Box3(), c = new Vector3();
  for (const obj of autres) {
    obj.updateMatrixWorld(true);
    obj.traverse((o) => {
      if (!o.isMesh) return;
      b.setFromObject(o).getCenter(c);
      o.userData.hautUsure = Math.max(0.08, 0.15 + 0.75 * c.y);
    });
  }
}

export default function P001(api) {
  const { at } = api.S;
  const place = (id, { pos, yaw }, opts = {}) => at(api.sub(id, { quality: QUALITY, ...opts }), pos, yaw ? [0, yaw, 0] : null);
  const drill = place('P002', ROOT.DRILL, { pose: POSE });
  recolore(drill);
  const pack = place('P007', PLACE.PACK), water = place('P009', PLACE.WATER), cons = place('P026', PLACE.CONSOLE, { grosCable: CABLE_CONSOLE.troncon });
  ternir('foreuse', drill);
  ternir('carter', pack, water);
  salir(drill, [pack, water]);
  const M = matricesPose(POSE);
  const liens = boyaux(api, { drill, pack, water, cons }, { tete: M.table, assise: M.bascule, rot: { couloir: COULOIR, off1: [VOIES.B, VOIES.drain, VOIES.A], traces: tracesTete(M) }, io: COULOIR_IO, ioDessus: 0.022, lache: LACHE, eau: COULOIR_EAU, cable: { ...CABLE, ...CABLE_CONSOLE } });
  // Cadrage par défaut (view.cadre, src/viewer/Viewer.js) : la foreuse posée, telle que photographiée ; le groupe, le
  // waterpack, la console et le reste du plancher se retrouvent en reculant.
  drill.updateMatrixWorld(true);
  const boite = new api.THREE.Box3().setFromObject(drill).expandByScalar(0.12);
  api.part('1', drill, [0, 0, 1.2]);
  api.part('2', pack, [0.6, 0, -1.2]);
  api.part('3', water, [-1.0, 0, -1.2]);
  api.part('4', cons, [0, 0, 1.2]);
  api.add(api.S.group(liens));
  // 5 — Plancher de planches de la place de travail (hors manuel, d'après les photos : tout y repose).
  api.part('5', plancherUnite(api.S, { x0: -7.0, x1: 2.2, z0: -8.0, z1: 3.3, planches: 'x' }), [0, -0.6, 0]);
  // Vue par défaut : du côté −Z comme la photo vue-ensemble (pied du mât à gauche), un peu de l'avant pour que le
  // groupe hydraulique (en retrait du côté −Z) ne cache pas la foreuse.
  return { view: { dir: [0.3, 0.42, -1.0], cadre: { min: boite.min.toArray(), max: boite.max.toArray() } } };
}
