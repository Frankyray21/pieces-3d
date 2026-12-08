// P022 — Mandrin Boyles 12HH (page 9 du manuel DR-0119 : éclaté, coupe et détail B, liste de 31 repères ; numéros
// X-Spec 55-xxxx identiques à ceux du mandrin 12HH de la DR1500, d'où la reprise des cotes de dr1500-u/_boyles.js).
//
// REPÈRE LOCAL (même que la ligne « p9 » de P024, qui pose le mandrin à [xf + 0,09, 0, 0] du carter XHS) : axe de la
// broche le long de X, origine sur l'axe à la face d'appui du mandrin sur le nez de broche (dessous de la bride du
// cylindre 55-0007) ; le mandrin s'étend vers +X, bague de mandrin au bout, vers le serre-tiges et le trou (photos :
// porte-chapeau laiton tourné vers le serre-tiges). Construit en « colonne » (_boyles.js, sx = −1) : d (pouces)
// compté depuis le dessus de l'adaptateur de chapeau, x = (DF − d)·IN, DF = 11,45 (face d'appui).
// Angles φ depuis +Y vers +Z ; le plan de coupe du site (z = 0) passe par φ = 0° et 180° : il coupe, comme la coupe
// du manuel, deux ressorts, une mâchoire, un boulon 3/4, une entretoise du bas, un boulon de 8 po et son entretoise
// du haut, deux boulons du cylindre et une clavette.
//
// EMPILEMENT (d, pouces) : bague de mandrin 0,17–1,25 · adaptateur de chapeau 55-0004 0,33–1,85 · porte-chapeau
// 55-0003 0,96–2,42 · mâchoires 1,9–6,15 dans le bol 55-0005 1,96–6,0 · carter 55-0006 2,42–8,55 (18 ressorts,
// plancher percé des 9 entretoises du bas et de leurs bagues d'étanchéité 13-7415) · cylindre 55-0007 8,17–11,45
// avec le piston 55-0010, la butée 15-51130, le manchon 55-0001, la bague d'appui 55-0009 et l'anneau 55-0014.
// Longueur hors tout 11,3 po (0,288 m) ; Ø 12,2 po (bride du porte-chapeau, 0,31 m). Cotes : celles de la DR1500
// (mêmes pièces Boyles, relevées sur les coupes X-Spec à 300 ppp), contrôlées sur la coupe de la page 9 ; le mandrin
// de la LP12 n'a pas l'adaptateur 55-0008 : le cylindre se pose directement sur la broche XHS [estimé].
// Couleurs (photos de la MRI 4845) : carter et cylindre noirs, porte-chapeau et adaptateur laiton, visserie zinguée
// jaune.
//
// Le jeu de mâchoires et la bague de mandrin (tableau des tailles, selon le calibre) n'ont pas de ligne : dessinés hors
// liste (api.add). La goupille fendue 3/8 × 1 3/4 (30) est posée en pion d'arrêt dans la bride du cylindre [estimé].
import * as THREE from 'three';
import { IN } from '../dim.js';
import * as B from '../../dr1500-u/parts/_boyles.js';

const { H, PHI, deg } = B;
export const DF = 11.45; // face d'appui (dessous de la bride du cylindre), en d
const U0 = 7.72; // décalage entre la cote u de la coupe du cylindre (X-Spec C5872) et d
export const CYL10 = Array.from({ length: 10 }, (_, k) => 36 * k * deg); // boulons du cylindre
export const LONGUEUR = DF * IN;

/** Ressorts 55-0023 allégés (18), dans la colonne C : fil rectangulaire, 10 facettes par spire. */
export function ressortsLegers(C) {
  const s = H.spr;
  const geo = B.dieSpringGeo(s.rm * IN, s.w * IN, s.h * IN, (s.d1 - s.d0) * IN, s.turns, 10);
  return PHI.springs.map((f) => C.put(new THREE.Mesh(geo, B.mat('green')), H.hsg.rp, f, (s.d0 + s.d1) / 2));
}

/** Exécute fn avec une qualité de facettes réduite (budget de triangles), rétablie ensuite. */
export function allege(S, q, fn) {
  const prev = S.setQuality(1);
  S.setQuality(Math.min(prev, q));
  try {
    return fn();
  } finally {
    S.setQuality(prev);
  }
}

export default function P022(api) {
  const { S } = api;
  return allege(S, 0.6, () => build(api));
}

function build(api) {
  const { S } = api;
  const C = B.colonne(api, -1);
  const W = (obj) => S.at(S.group(obj), [DF * IN, 0, 0], [0, 0, -Math.PI / 2]);
  const P = (ref, obj, ex, o) => api.part(ref, W(obj), ex, o);
  // Éclaté : k > 0 = vers le fond du mandrin (−X), le long de l'axe ; option radiale (φ, r).
  const X = (k, f = null, r = 0) => (f == null ? [-k, 0, 0] : [-k, r * Math.cos(f), r * Math.sin(f)]);
  const Lu = (prof, m, seg = 72) => C.L(prof.map(([r, u]) => [r, u + U0]), m, seg);

  // --- Hors liste : bague de mandrin (calibre NQ) et jeu de 9 mâchoires.
  api.add(W(S.group(B.bagueMandrin(C), ...B.machoires(C))));

  // --- Haut : 6 adaptateur de chapeau, 5 porte-chapeau (laiton), 7 bol, 12 entretoises du haut.
  P('6', B.adaptateurChapeau(C, 'brass'), X(-0.2));
  P('5', B.porteChapeau(C, 'brass'), X(-0.1));
  P('7', B.bol(C), X(0));
  B.entretoisesHaut(C).forEach((o) => P('12', o, X(-0.17)));
  const v = B.visserieHaut(C);
  v.bague.forEach((o) => P('23', o, X(-0.32))); // 23 — boulons 1/2-13 × 1 1/2 de la bague
  v.b34.forEach((o) => P('28', o, X(-0.27)));
  v.porte.forEach((o) => P('24', o, X(-0.14)));
  const t = B.boulonsLiaison(C);
  t.court.forEach((o, i) => P('26', o, X(0.02, PHI.short[i], 0.17)));
  t.long.forEach((o, i) => P('27', o, X(-0.06, PHI.long[i], 0.22)));
  ressortsLegers(C).forEach((o) => P('21', o, X(0.13)));
  B.entretoisesBas(C).forEach((o) => P('13', o, X(0.21)));
  B.jointsRadiaux(C).forEach((o) => P('1', o, X(0.17)));

  // --- 8 — Carter 55-0006 (noir) : tranches percées (logements des ressorts, taraudages du porte-chapeau, plancher
  // des entretoises), fond lamé pour le centrage du cylindre et les têtes des boulons du cylindre.
  const g = H.hsg;
  P('8', S.group(
    C.slab(g.ro, g.rb, g.d0, 3.6, B.trousCarterHaut(), 'black', 72),
    C.slab(g.ro, g.rb, 3.6, g.dP, PHI.springs.map((f) => [g.rp, f, g.ph]), 'black', 72),
    C.slab(g.rb + 0.005, 2.95, g.dB, 6.45, B.trousPlancher(true), 'black'),
    C.slab(g.rb + 0.005, 2.95, 6.45, 7.5, B.trousPlancher(false), 'black'),
    C.slab(g.ro, 4.18, g.dP, 8.12, [], 'black', 72),
    C.slab(g.ro, 5.36, 8.12, 8.55, CYL10.map((f) => [5.68, f, 0.34]), 'black', 72),
  ), X(0.4));
  // 29 — graisseurs 1/4-28 (3) : flanc du carter et bride du cylindre.
  [[g.ro, 90, 4.6, 0.4], [g.ro, 210, 4.6, 0.4], [6.08, 150, U0 + 3.0, 0.6]].forEach(([r, a, d, k]) =>
    P('29', C.radial(B.zerk(S), r, a * deg, d), X(k, a * deg, 0.12)));

  // --- 9 — Cylindre 55-0007 (noir) : centrage, col Ø 8 1/4 et ses gorges, bride percée des 10 boulons.
  const holes = CYL10.map((f) => [5.6, f, 0.265]);
  P('9', S.group(
    Lu([[4.32, 0.45], [5.08, 0.45], [5.33, 0.62], [5.33, 0.83], [5.0, 0.83], [5.0, 1.42], [4.15, 1.42], [4.15, 1.27], [4.42, 1.27],
      [4.42, 1.0], [4.15, 1.0], [4.15, 0.97], [4.3, 0.97], [4.3, 0.72], [4.15, 0.72], [4.15, 0.66], [4.32, 0.66]], 'black'),
    C.slab(6.08, 5.0, U0 + 0.83, DF, holes, 'black', 72),
  ), X(0.6));
  // 22 — coude M-JIC #6 / M-NPT #4 sur la bride, côté +Z.
  P('22', C.radial(B.coudeJIC(S), 6.08, 90 * deg, U0 + 1.9), X(0.6, 90 * deg, 0.15));
  // 30 — goupille fendue 3/8 × 1 3/4, pion d'arrêt dépassant de la face d'appui de la bride.
  P('30', C.put(C.L([[0.13, 0], [0.1875, 0], [0.1875, 1.75], [0.13, 1.75]], 'steel', 12), 5.6, 18 * deg, DF - 1.0), X(1.4));

  // --- 11 — Piston 55-0010 avec ses quatre goupilles fendues 3/8 × 1 3/4 (sur Ø 8, à φ = 45° + 90k).
  P('11', S.group(
    Lu([[3.65, 0.45], [4.13, 0.45], [4.13, 2.36], [4.98, 2.36], [4.98, 2.42], [4.72, 2.42], [4.72, 2.72], [4.98, 2.72], [4.98, 2.8],
      [4.85, 2.8], [4.85, 3.08], [4.98, 3.08], [4.98, 3.17], [4.9, 3.25], [3.76, 3.25], [3.76, 2.2], [3.08, 2.2], [3.08, 1.55], [3.2, 1.4],
      [3.45, 1.3], [3.65, 1.22]], 'steel'),
    ...[45, 135, 225, 315].map((a) => C.put(C.L([[0.13, 0], [0.1875, 0], [0.1875, 1.75], [0.13, 1.75]], 'steel', 12), 4.0, a * deg, U0 + 2.65)),
  ), X(0.8));

  // Joints : 2 V-ring sur le col du piston ; 17 / 18 joint en U et bague d'usure Ø 8 1/4 dans le cylindre ;
  // 19 / 20 joint en U et bague d'usure Ø 10 sur la tête du piston.
  P('2', Lu([[4.13, 0.64], [4.13, 0.48], [4.22, 0.48], [4.38, 0.36], [4.42, 0.4], [4.3, 0.52], [4.3, 0.64]], 'rubber'), X(0.45));
  P('17', B.uCup(C, 4.16, 4.41, U0 + 1.01, U0 + 1.26, 1), X(0.49));
  P('18', B.wearRing(C, 4.16, 4.29, U0 + 0.73, U0 + 0.96), X(0.52));
  P('19', B.uCup(C, 4.73, 4.99, U0 + 2.43, U0 + 2.71, -1), X(0.72));
  P('20', B.wearRing(C, 4.86, 4.99, U0 + 2.81, U0 + 3.07), X(0.75));

  // --- 4 — manchon d'actionnement 55-0001 et 3 — butée 15-51130 : collet percé des 9 trous des
  // entretoises, collet fileté, portée de la butée (Ø 150 × 190 × 31 mm, garnie de graisse au montage).
  const thr = [];
  for (let u = 0.62; u < 1.2; u += 0.1) thr.push([3.62, u], [3.58, u + 0.05]);
  P('4', S.group(
    C.slab(3.62, 2.63, U0 + 0.12, U0 + 0.6, Array.from({ length: 9 }, (_, k) => [3.4, 40 * k * deg, 0.2]), 'steel'),
    Lu([[2.63, 0.6], ...thr, [3.62, 1.25], [2.95, 1.38], [2.95, 3.85], [2.85, 3.85], [2.85, 3.97], [2.95, 3.97], [2.95, 4.3], [2.88, 4.37], [2.63, 4.37]], 'steel'),
  ), X(1.1));
  P('3', C.put(S.bearing(0.095, 0.075, 0.031, 'steel', { thrust: true }), 0, 0, U0 + 2.2 + 0.031 / IN / 2), X(0.9));
  // 10 — Bague d'appui 55-0009 ; 15 — anneau de retenue 55-0014 (jonc à oreilles, fente en bas).
  P('10', Lu([[2.96, 3.43], [3.62, 3.43], [3.62, 3.85], [2.96, 3.85]], 'steel'), X(0.95));
  P('15', S.group(
    C.sector([[2.86, U0 + 3.86], [3.3, U0 + 3.86], [3.3, U0 + 3.96], [2.86, U0 + 3.96]], 190 * deg, 530 * deg, 'blackOxide', 30),
    ...[188, 172].map((a) => C.put(S.box(0.3 * IN, 0.1 * IN, 0.22 * IN, 'blackOxide'), 3.18, a * deg, U0 + 3.91)),
  ), X(1.0));

  // 25 — Boulons 1/2-13 × 4 1/2 (10) : tête dans le fond lamé du carter, au travers de la bride du cylindre ;
  // 31 — écrous 1/2-13 (10) sous la bride.
  CYL10.forEach((f) => P('25', B.hexBolt(C, 0.5, 4.5, 5.6, f, 8.55), X(1.15)));
  CYL10.forEach((f) => P('31', B.hexNut(C, 0.75, 0.44, 5.6, f, DF + 0.22), X(1.25)));

  // 16 — Clavettes 55-0015 (3) dans l'alésage du manchon, à φ = 0°, 120°, 240° ; 14 — ressort de verrouillage
  // 55-0013 (jonc en fil qui les retient en tête).
  [0, 120, 240].forEach((a) => P('16', C.put(S.box(0.5 * IN, 3.6 * IN, 0.45 * IN, 'darkSteel'), 2.37, a * deg, 9.6), X(1.3)));
  const jonc = new THREE.Mesh(new THREE.TorusGeometry(2.32 * IN, 0.07 * IN, 6, 48, 330 * deg), B.mat('steel'));
  jonc.rotation.x = Math.PI / 2;
  P('14', C.put(jonc, 0, 0, U0 + 0.15), X(1.22));

  return { view: { dir: [1, 0.6, 0.95] } };
}
