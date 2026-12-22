// Réseau de boyaux de la vue d'ensemble (F04, rep. 9) : qui va où, d'après les schémas F19 à F21, le dessin F04 et les
// photos de la machine. Chaque boyau relie deux orifices modélisés ; les trajets sont calculés par trajets-calcul.mjs.
import { S, THREE, M, G, T, V, INCL, PIED, duMat } from './outils.js';
import { prise, raccord, gaine, corde } from '../_commun/raccords.js';
import { duBanc, orifice, BO, TETES, surTete, Y1 } from './plancher.js';
import { PORTS } from './moteur.js';
import { ASPI, pointPan } from './reservoir.js';
import { FILTRES } from './toit.js';
import { ACT, EQUI } from './chassis.js';
import { uv, APPUI } from './mat.js';
import { PM, AXE } from './tete.js';
import { TRAJETS, FAISCEAUX } from './trajets.js';

export const MONTE = 0.09;   // mât relevé de 90 mm sur sa table d'extension : son pied ne touche pas le sol
export const mm = ([x, y, z]) => duMat([x, y + MONTE, z]);
const dirMat = ([x, y, z]) => [x * Math.cos(INCL) - y * Math.sin(INCL), x * Math.sin(INCL) + y * Math.cos(INCL), z];
/** Bout mâle déjà posé sur la pièce : le raccord du boyau se visse dessus sans adaptateur. */
const male = (p, d) => ({ ...prise(p, d), male: true });
const surMat = (p, d, m) => ({ ...prise(mm(p), dirMat(d)), male: m });
const dirBanc = (k, d) => { const a = duBanc(k, [0, 0, 0]); return duBanc(k, d).map((v, i) => v - a[i]); };
const Or = (k, c, i) => prise(duBanc(k, orifice(c, i)), dirBanc(k, [0, 0, -1]));
const Z1 = new THREE.Vector3(0, 1, 0);
const poser = (o, p, d) => { const g = G(o); g.position.copy(V(p)); g.quaternion.setFromUnitVectors(Z1, V(d).normalize()); return g; };
const seg = (r) => (r > 0.0125 ? 16 : 12);

/** Té forgé vissé sur une prise ; rend les bouts mâles demandés. */
function te(objets, q, r, dirs) {
  const c = q.p.clone().addScaledVector(q.d, 3.1 * r);
  objets.push(poser(G(q.male ? T(S.nut(2.5 * r, 0.95 * r, 'zinc'), [0, 0.5 * r, 0]) : T(S.nut(2.35 * r, 0.8 * r, 'zinc'), [0, 0.4 * r, 0]), T(S.cyl(0.86 * r, 2.6 * r, 'zinc', { seg: seg(r) }), [0, 1.8 * r, 0])), q.p, q.d));
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.12 * r, seg(r), 8), S.box(1, 1, 1, 'zinc').material); b.position.copy(c); objets.push(G(b));
  return dirs.map((u) => { const d = V(u).normalize(); objets.push(poser(G(T(S.cyl(0.95 * r, 1.7 * r, 'zinc', { seg: seg(r) }), [0, 0.9 * r, 0]), T(S.cyl(0.78 * r, 1.0 * r, 'zinc', { seg: seg(r) }), [0, 2.2 * r, 0])), c, d)); return male(c.clone().addScaledVector(d, 2.1 * r), d); });
}
/** Traversée de cloison : union à deux écrous dans un trou de tôle d'épaisseur ep ; rend [côté n, côté opposé]. */
function cloison(objets, p, n, r, ep) {
  const L = ep / 2 + 1.7 * r, d = V(n).normalize();
  objets.push(poser(G(T(S.cyl(0.84 * r, 2 * L + 1.4 * r, 'zinc', { seg: seg(r) }), [0, 0, 0]), ...[1, -1].map((s) => T(S.nut(2.5 * r, 0.85 * r, 'zinc'), [0, s * (ep / 2 + 0.45 * r), 0]))), p, n));
  return [1, -1].map((s) => male(V(p).addScaledVector(d, s * L), d.clone().multiplyScalar(s).toArray()));
}
/** Plaques passe-cloison 19 (douze trous) et 20 (quatre trous) du support 21 (F08). */
const PLAQUE = (() => {
  const base = new THREE.Matrix4().compose(new THREE.Vector3(1.045, 1.215, -0.56), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 1.05)), new THREE.Vector3(1, 1, 1));
  const f = (dec) => new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().compose(new THREE.Vector3(...dec), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.35, 0, 0)), new THREE.Vector3(1, 1, 1)));
  return { 19: f([0, -0.012, -0.075]), 20: f([0, 0.022, 0.012]) };
})();
const trou = (pl, x, y) => ({ p: new THREE.Vector3(x, y, 0).applyMatrix4(PLAQUE[pl]).toArray(), n: new THREE.Vector3(0, 0, 1).transformDirection(PLAQUE[pl]).toArray() });

let memo = null;
/** Réseau complet : liste des boyaux { id, A, B, r, … } et pièces de raccordement (tés, traversées). */
export function reseau() {
  if (memo) return memo;
  const L = [], O = [], b = (id, A, B, r, o = {}) => { L.push({ id, A, B, r, ...o }); };
  const T1 = (q, r, ...d) => te(O, q, r, d), bas = [0, -1, 0], haut = [0, 1, 0], av = [1, 0, 0], ar = [-1, 0, 0], ext = [0, 0, -1];
  const R4 = 0.0075, R6 = 0.0095, R8 = 0.011, R10 = 0.0125, R12 = 0.015;
  const an20 = dirBanc(0, [-1, 0, 0]), an20d = dirBanc(0, [1, 0, 0]), ar20 = dirBanc(0, [0, 0, -1]), ar16 = dirBanc(1, [0, 0, -1]);

  // ---- centrale : aspirations (vannes 1 et 31 → pompes), refoulements (pompes → filtres du toit)
  b('asp-71', male(ASPI.a, av), male(PORTS.aspi71.p, PORTS.aspi71.d), 0.0315, { mat: 'hose', courbe: 7 });
  b('asp-28', male(ASPI.b, av), male(PORTS.aspi28.p, PORTS.aspi28.d), 0.022, { courbe: 7 });
  const F = (i, s) => { const [x, z] = FILTRES[i], c = Math.cos((55 * Math.PI) / 180), q = Math.sin((55 * Math.PI) / 180); return male([x + s * 0.083 * c, 1.567, z - s * 0.083 * q], [s * c, 0, -s * q]); };
  b('ref-71', male(PORTS.ref71.p, PORTS.ref71.d), F(1, 1), 0.0165);
  b('ref-28', male(PORTS.ref28.p, PORTS.ref28.d), F(0, 1), R10);
  // sorties des filtres : pompe 1 vers le banc de mise en place, la tête du banc de forage et la translation ; pompe 2 vers le pied
  const [f1a, f1b] = T1(F(1, -1), 0.0165, bas, ar), [p20a, p20b] = T1(Or(0, 'P'), R10, ar20, an20);
  b('p-tete-16', f1a, Or(1, 'P2'), R10);
  b('p-20', f1b, p20a, R12, { ra: { adapt: false } });
  b('p-16', F(0, -1), Or(1, 'P'), R10);
  const tr = (x, y, z, d) => male([x, y, z], d);
  b('p-trans', p20b, tr(-2.26, 1.636, -0.129, [0, 0, 1]), R10);
  // retours : bancs → refroidisseur 34 → collecteur 32
  const frigo = (s) => male(...pointPan([0.56 + s * 0.115, 0.158, 0.146 + 0.06], [0, 0, 1])), col = (k) => male([-1.62 + k * 0.048, 1.1785, 0.555], bas);
  const [t20a, t20b] = T1(Or(0, 'T'), R10, ar20, an20d);
  b('t-16', Or(1, 'T'), t20b, R10);
  b('t-20', t20a, frigo(1), R10);
  b('t-frigo', frigo(-1), col(0), R10);
  b('t-trans', tr(-2.235, 1.701, -0.19, haut), col(1), R8);
  b('drain-28', prise([PORTS.drain28[0], PORTS.drain28[1], PORTS.drain28[2]], haut), col(5), R8);
  b('drain-71', prise([PORTS.drain71[0], PORTS.drain71[1], PORTS.drain71[2]], haut), col(4), R8);
  const bloc13 = (i, h) => prise(duBanc(1, [[-0.09, 0.055][i] + (h ? -0.018 : 0.018), Y1 + 0.0445 + (h ? 0.018 : -0.018), -0.1395]), ar16);
  b('hb-retour', bloc13(1, 0), col(3), R8);
  b('pd-retour', bloc13(0, 0), col(2), R8);
  // blocs 13 (retenue, poussée) : pilotage par les deux premiers rangs du banc de forage
  // ---- bancs : rangs de bas en haut. Banc 20 : pivotement, glissière, basculement, extension, tables, appui bas, appui haut
  const h19 = (i, j) => { const t = trou(19, -0.115 + i * 0.046, (j - 0.5) * 0.042); return cloison(O, t.p, t.n, R6, 0.008); };
  const h20 = (i, r) => { const t = trou(20, -0.115 + (i * 0.23) / 3, 0); return cloison(O, t.p, t.n, r, 0.008); };
  const AB = ['A', 'B'];
  // pivotement : actionneur rotatif 15
  AB.forEach((c, j) => { const s = j ? 1 : -1, p = duMat([ACT[0] - 0.126, ACT[1] + s * 0.515, -0.008]); b(`swing-${c}`, Or(0, c, 0), prise(p, dirMat(ar)), R10, s > 0 ? { versB: bas } : {}); });
  // glissière : vérin 1
  AB.forEach((c, j) => b(`slide-${c}`, Or(0, c, 1), prise([0.873, 0.874, j ? -0.415 : 0.405], haut), R8, { versB: ar }));
  // basculement : valves d'équilibrage 14, celle de gauche en té vers celle de droite
  const equi = (s, i) => { const [y, dz] = EQUI[i], c = Math.cos(0.065), q = Math.sin(0.065); return prise([1.074 - 0.024 * c - y * q, 1.17 - 0.024 * q + y * c, -0.008 + s * 0.255 + dz], [-c, -q, 0]); };
  AB.forEach((c, j) => { const [a, d] = T1(equi(-1, j), R6, ar, j ? haut : bas); b(`dump-${c}`, Or(0, c, 2), a, R6); b(`dump2-${c}`, d, equi(1, j), R6); });
  // vers le mât, par les plaques passe-cloison
  const cote = (u, y, v, s = -1) => { const [x, z] = uv(u, v); return [x, y, s * z]; }, dirU = (s) => [0.454, 0, s * 0.891];
  const ligne = (nom, k, i, h, conso) => AB.forEach((c, j) => { const [dev, der] = h19(h, j); b(`${nom}-${c}`, Or(k, c, i), der, R6); conso(dev, c, j); });
  ligne('coin', 1, 1, 0, (q, c, j) => { // plaque de retenue : deux petits vérins 6 de la table gauche
    const o = (k) => surMat(cote(k * 0.0895, 0.3445, [0.244, 0.208][j]), dirU(-1).map((v) => -k * v)), [a, d] = T1(o(-1), R4, dirMat(haut), dirMat(j ? [-0.891, 0, -0.454] : [0.891, 0, 0.454]).map((v) => v)); void d;
    b(`coin-m-${c}`, q, a, R4, { ra: {} }); });
  ligne('centr', 1, 3, 1, (q, c, j) => { const o = (s) => surMat(cote(0, 0.326, [0.2696, 0.2417][j], s), haut), [a, d] = T1(o(-1), R4, dirMat(haut), dirMat(dirU(-1).map((v) => (j ? v : -v)))); b(`centr-m-${c}`, q, a, R4); b(`centr2-m-${c}`, d, o(1), R4); });
  const tb = (s, j) => { const k = [0.2, 0.6][j]; return surMat([-0.157 + 0.173 * k, 0.274, s * (0.14 + 0.255 * k)], haut); };
  ligne('table', 0, 4, 2, (q, c, j) => { const [a, d] = T1(tb(-1, j), R6, dirMat(haut), dirMat(ar)); b(`table-m-${c}`, q, a, R6); b(`table2-m-${c}`, d, tb(1, j), R6); });
  ligne('ext', 0, 3, 3, (q, c, j) => b(`ext-m-${c}`, q, surMat([-0.2345, [1.05, 1.83][j] - MONTE, 0.528], [0, 0, 1]), R6));
  ligne('appui-bas', 0, 5, 4, (q, c, j) => b(`appui-bas-m-${c}`, q, surMat([0.008, APPUI[j], 0.51], av), R6));
  ligne('appui-haut', 0, 6, 5, (q, c, j) => b(`appui-haut-m-${c}`, q, surMat([0.008, APPUI[2 + j], 0.51], av), R6));
  // avance (lente au rang 0, rapide au rang 5 : té avant la cloison) et rotation (rang 6), par la plaque 20, la console 23 et le support 7
  const con = (x, z, r) => { const p = mm([x, 1.985, z]); return cloison(O, p, dirMat(haut), r, 0.0127); }, sup = (x, z, r) => cloison(O, mm([x, 1.803, z]), dirMat(haut), r, 0.0095);
  AB.forEach((c, j) => {
    const [dev, der] = h20(j, R10), [a, d] = T1(der, R10, der.d.toArray(), [0, 0, 1]);
    b(`avance-l-${c}`, Or(1, c, 0), d, R8, { versB: der.d.toArray() }); b(`avance-r-${c}`, Or(1, c, 5), a, R8);
    const [h, l] = con(-0.04, j ? -0.47 : -0.4, R10), [h7, l7] = sup(0.18, j ? -0.48 : -0.4, R10);
    b(`avance-c-${c}`, dev, l, R10); b(`avance-b-${c}`, h, h7, R10, { points: BOUCLE(0, j) });
    b(`avance-v-${c}`, l7, surMat([0.098, j ? 2.16 : 1.06, -0.035], av, true), R10);
  });
  AB.forEach((c, j) => {
    const [dev, der] = h20(2 + j, R12), [h, l] = con(-0.095, j ? -0.47 : -0.4, R12), [h7, l7] = sup(0.238, j ? -0.485 : -0.41, R12);
    b(`rot-${c}`, Or(1, c, 6), der, R12); b(`rot-c-${c}`, dev, l, R12); b(`rot-b-${c}`, h, h7, R12, { points: BOUCLE(1, j) });
    // moteurs en parallèle (photo) : du moteur de droite, par-dessus le raccord tournant, à un té sur celui de gauche, puis en U dans le support 7
    const m = (i) => surMat(PM[i].p, av, true), [u, d] = T1(m(j ? 2 : 3), R10, dirMat(haut), dirMat(bas));
    b(`rot-m-${c}`, m(j ? 1 : 0), u, R10, { versA: dirMat(haut), via: [mm([0.655, 2.075 - j * 0.045, 0])] });
    b(`rot-u-${c}`, d, l7, R12, { ra: {}, via: [mm([0.47 - j * 0.03, 1.36 + j * 0.03, -0.31])] });
  });
  // ---- accessoires commandés par le banc de forage : moteur de la pompe à eau, actionneurs des vannes d'air
  AB.forEach((c, j) => b(`eau-${c}`, Or(1, c, 4), prise([-1.6, 1.49 + (j ? -0.017 : 0.017), 0.077 + (j ? -0.008 : 0.008)], av), R6));
  AB.forEach((c, j) => { const [a, d] = T1(prise([0.47, 1.052, -0.42 + (j ? -0.012 : 0.012)], av), R4, av, haut); b(`air-${c}`, Or(1, c, 2), a, R4); b(`air2-${c}`, d, prise([-1.093, 1.558 + (j ? 0.012 : -0.012), -0.627], av), R4); });
  // valves Rexroth 18 : alimentées par la tête du banc 20 ; marche à vide (déchargeurs des culasses) et piston à cannelures du compresseur
  const rex = (i, h) => prise(duBanc(0, [[-0.1, 0.02][i], Y1 + (h ? 0.053 : 0.026), -0.123]), ar20), [q1, q2] = T1(Or(0, 'P2'), R6, an20, ar20);
  b('pil-1', q1, rex(0, 0), R4); b('pil-2', q2, rex(1, 0), R4);
  const tC = prise(surTete(TETES[1], [0.03, 0.1085, 0.03]), haut), [u1, u2, u3] = T1(tC, R4, ar, av, [0, 0, 1]);
  b('dech-1', u1, prise(surTete(TETES[0], [0.03, 0.1085, 0.03]), [-Math.sin(TETES[0].a), Math.cos(TETES[0].a), 0]), R4);
  b('dech-3', u2, prise(surTete(TETES[2], [-0.03, 0.1085, 0.03]), [-Math.sin(TETES[2].a), Math.cos(TETES[2].a), 0]), R4);
  b('dech-0', rex(0, 1), u3, R4);
  b('piston', rex(1, 1), prise([BO.x, BO.y - 0.02, -0.2945], [0, 0, 1]), R4, { versB: haut });
  // ---- translation : distributeur 16 du réservoir → moteurs de chenille
  [[-0.29, 1], [-0.24, -1]].forEach(([z, s], k) => [[-2.29, 1.676, -1.2], [-2.235, 1.701, -1.156]].forEach(([x, y, xm], j) => b(`trans-${s > 0 ? 'd' : 'g'}-${AB[j]}`, tr(x, y, z, haut), male([xm, 0.449, s * 0.25], [0, 0, -s]), R6)));
  // ---- manomètres : bloc de transmetteurs 5 (F13)
  // ---- air de forage 2 po : clapet 2 → anneau de la console 23 → raccord tournant (photo : grande boucle à gauche du mât)
  const an = cloison(O, mm([-0.075, 1.985, -0.56]), dirMat(haut), 0.026, 0.062);
  b('air-forage-1', male([0.425, 0.905, -0.713], ext), an[0], 0.0285, { via: [[0.78, 1.04, -0.87], mm([-0.33, 2.33, -0.66])], courbe: 7 });
  b('air-forage-2', an[1], surMat([AXE, 2.035, -0.083], ext, true), 0.0285, { courbe: 7, via: [mm([0.28, 1.12, -0.78])], mou: 1.06 });
  memo = { L, O };
  return memo;
}
/**
 * Boucle de course au-dessus de la console 23 : les quatre boyaux montent serrés dans une gaine spirale depuis le support 7,
 * puis passent par-dessus et redescendent dans la console (photo de la tête). k : 0 avance (dedans), 1 rotation (dehors).
 */
const GAINE7 = [0.209, -0.44];
function BOUCLE(k, j) {
  const xs = k ? 0.238 : 0.18, zs = k ? (j ? -0.485 : -0.41) : (j ? -0.48 : -0.4), xb = GAINE7[0] + (k ? 0.0145 : -0.0135), zb = GAINE7[1] + (j ? -0.0145 : 0.0145), xc = k ? -0.095 : -0.04, zc = j ? -0.47 : -0.4, y0 = 2.33, R = (xb - xc) / 2;
  const o = [[xc, 2.09, zc], [xc, 2.2, zc]];
  for (let i = 0; i <= 8; i++) { const a = (Math.PI * i) / 8, t = i / 8; o.push([xc + R - R * Math.cos(a), y0 + R * Math.sin(a) * 1.04, zc + (zb - zc) * t]); }
  o.push([xb, 2.24, zb], [xb, 2.13, zb], [xb + (xs - xb) * 0.55, 2.0, zb + (zs - zb) * 0.55], [xs, 1.925, zs]);
  return o.map(mm);
}
/** Points où les boyaux voisins sont liés en faisceau (ruban noir des photos) ; R : portée. */
export const LIENS = [];
export const liste = () => reseau().L;

/** Raccords d'un boyau : adaptateur sauf sur un bout mâle ; coude vers versA / versB. */
export function bouts(b) {
  if (!b.pose) b.pose = { a: raccord(b.A, b.r, { adapt: !b.A.male, vers: b.versA ?? null, ...(b.ra || {}) }), b: raccord(b.B, b.r, { adapt: !b.B.male, vers: b.versB ?? null, ...(b.rb || {}) }) };
  return b.pose;
}
/** Suite de points d'un boyau : trajet calculé, bouts repris sur les raccords. */
export function trace(b) {
  const e = bouts(b), t = TRAJETS[b.id], k = 3.4 * b.r, p = (q, l) => q.p.clone().addScaledVector(q.d, l).toArray();
  if (b.points) return [p(e.a, 0), p(e.a, k), ...b.points, p(e.b, k), p(e.b, 0)];
  if (!t) return corde(e.a, e.b, b.r, { via: b.via || [], sol: false, tours: 60 }).map((v) => v.toArray());
  return [p(e.a, 0), p(e.a, k), ...t.map((v) => v.map((x) => x / 1000)), p(e.b, k), p(e.b, 0)];
}
/** Tous les boyaux. raccords : true pour ne construire que les raccords, tés et traversées (calcul des trajets). */
export function boyaux({ raccords = false } = {}) {
  const { L, O } = reseau(), g = G(...O.map((o) => o.clone()));
  for (const b of L) { const e = bouts(b); g.add(e.a.objet, e.b.objet); if (!raccords) g.add(gaine(trace(b), b.r, b.mat || 'hose', { radial: b.r > 0.02 ? 14 : b.r > 0.0125 ? 11 : 9, pas: 2.4 })); }
  return g;
}
