// Réseau de boyaux de la vue d'ensemble (F04, rep. 9) : qui va où, d'après les schémas F19 à F21, le dessin F04 et les
// photos de la machine. Chaque boyau relie deux orifices modélisés ; les trajets sont calculés par trajets-calcul.mjs.
import { S, THREE, M, G, T, V, INCL, PIED, duMat, tourne } from './outils.js';
import { prise, gaine, corde } from '../_commun/raccords.js';
import { raccord } from './embouts.js';
import { duBanc, orifice, BO, TETES, surTete, Y1 } from './plancher.js';
import { PORTS } from './moteur.js';
import { ASPI, pointPan } from './reservoir.js';
import { FILTRES } from './toit.js';
import { ACT, EQUI, GL, collier } from './chassis.js';
import { uv, APPUI } from './mat.js';
import { PM, AXE } from './tete.js';
import { TRAJETS } from './trajets.js';
import { ordonner } from './nappes.js';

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
const seg = (r) => (r > 0.0125 ? 14 : 10);

/** Té forgé vissé sur une prise ; rend les bouts mâles demandés. */
function te(objets, q, r, dirs) {
  const c = q.p.clone().addScaledVector(q.d, 3.1 * r);
  objets.push(poser(G(q.male ? T(S.nut(2.5 * r, 0.95 * r, 'zinc'), [0, 0.5 * r, 0]) : T(S.nut(2.35 * r, 0.8 * r, 'zinc'), [0, 0.4 * r, 0]), T(S.cyl(0.86 * r, 2.6 * r, 'zinc', { seg: seg(r) }), [0, 1.8 * r, 0])), q.p, q.d));
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.12 * r, 10, 6), S.box(1, 1, 1, 'zinc').material); b.position.copy(c); objets.push(G(b));
  return dirs.map((u) => { const d = V(u).normalize(); objets.push(poser(G(T(S.cyl(0.95 * r, 1.7 * r, 'zinc', { seg: seg(r) }), [0, 0.9 * r, 0]), T(S.cyl(0.78 * r, 1.0 * r, 'zinc', { seg: seg(r) }), [0, 2.2 * r, 0])), c, d)); return male(c.clone().addScaledVector(d, 2.1 * r), d); });
}
/** Rallonge mâle-femelle de longueur L vissée sur un orifice ; rend le bout mâle. */
function rallonge(objets, q, L, r) {
  objets.push(poser(G(T(S.nut(2.35 * r, 0.9 * r, 'zinc'), [0, 0.45 * r, 0]), T(S.cyl(0.95 * r, L, 'zinc', { seg: seg(r) }), [0, L / 2, 0]), T(S.nut(2.2 * r, 1.2 * r, 'zinc'), [0, L - 1.6 * r, 0])), q.p, q.d));
  return male(q.p.clone().addScaledVector(q.d, L), q.d);
}
/** Traversée de cloison : union à deux écrous dans un trou de tôle d'épaisseur ep ; rend [côté n, côté opposé]. */
function cloison(objets, p, n, r, ep, trouR = 0) {
  const L = ep / 2 + 1.7 * r, d = V(n).normalize();
  objets.push(poser(G(T(S.cyl(0.84 * r, 2 * L + 1.4 * r, 'zinc', { seg: seg(r) }), [0, 0, 0]), ...(trouR ? [1, -1].map((s) => T(S.cyl(trouR + 0.0035, 0.0016, 'zinc', { seg: 16 }), [0, s * (ep / 2 + 0.0008), 0])) : []), ...[1, -1].map((s) => T(S.nut(2.5 * r, 0.85 * r, 'zinc'), [0, s * (ep / 2 + 0.45 * r), 0]))), p, n));
  return [1, -1].map((s) => male(V(p).addScaledVector(d, s * L), d.clone().multiplyScalar(s).toArray()));
}
/** Plaques passe-cloison 19 (douze trous) et 20 (quatre trous) du support 21 (F08). */
const PLAQUE = (() => {
  const base = new THREE.Matrix4().compose(new THREE.Vector3(1.045, 1.215, -0.56), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 1.05)), new THREE.Vector3(1, 1, 1));
  const f = (dec) => new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().compose(new THREE.Vector3(...dec), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.35, 0, 0)), new THREE.Vector3(1, 1, 1)));
  return { 19: f([0, -0.012, -0.075]), 20: f([0, 0.022, 0.012]) };
})();
const trou = (pl, x, y) => ({ p: new THREE.Vector3(x, y, 0).applyMatrix4(PLAQUE[pl]).toArray(), n: new THREE.Vector3(0, 0, 1).transformDirection(PLAQUE[pl]).toArray() });

/** Circuits de l'outil « Circuits » : motif de l'identifiant → [circuit, nom, départ, arrivée]. */
const CIRCUITS = [
  [/^asp-71/, 'aspiration', 'Aspiration des pompes', 'Vanne 1 du réservoir', 'Pompe 71'], [/^asp-28/, 'aspiration', 'Aspiration des pompes', 'Vanne 31 du réservoir', 'Pompe 28'],
  [/^ref-/, 'pression', 'Pression des pompes', 'Pompe', 'Filtre haute pression du toit'], [/^p-trans/, 'pression', 'Pression des pompes', 'Banc de mise en place 20', 'Banc de translation'], [/^p-/, 'pression', 'Pression des pompes', 'Filtre haute pression', 'Bancs de distributeurs'],
  [/^t-20/, 'retour', 'Retour au réservoir', 'Banc 20', 'Refroidisseur 34'], [/^t-frigo/, 'retour', 'Retour au réservoir', 'Refroidisseur 34', 'Banc 16'], [/^t-/, 'retour', 'Retour au réservoir', 'Bancs', 'Collecteur 32'],
  [/^drain/, 'fuites', 'Fuites des pompes', 'Carters des pompes', 'Collecteur 32'], [/^(hb-|pd-|avance-s)/, 'retenue', 'Retenue et poussée', 'Valve de séquence 8 et blocs 13', 'Collecteur 32'],
  [/^swing/, 'pivotement', 'Pivotement du mât', 'Banc 20', 'Actionneur rotatif 15'], [/^slide/, 'glissiere', 'Glissière du support', 'Banc 20', 'Vérin de glissière 1'], [/^dump/, 'basculement', 'Basculement du mât', 'Banc 20', "Valves d'équilibrage 14"],
  [/^coin/, 'plaque-retenue', 'Plaque de retenue', 'Banc 16', 'Vérins 6 de la table'], [/^centr/, 'centreur', 'Centreurs', 'Banc 16', 'Vérins 8 des tables'], [/^table/, 'tables', 'Tables du pied de mât', 'Banc 20', 'Vérins de table 20'],
  [/^ext/, 'extension', 'Extension du mât', 'Banc 20', "Vérin d'extension 6"], [/^appui-bas/, 'appui-bas', "Vérin d'appui, bas", 'Banc 20', "Vérin d'appui 38"], [/^appui-haut/, 'appui-haut', "Vérin d'appui, haut", 'Banc 20', "Vérin d'appui 38"],
  [/^avance/, 'avance', 'Avance de la tête', 'Banc 16', "Vérin d'avance 3"], [/^rot/, 'rotation', 'Rotation', 'Banc 16', 'Moteurs de rotation 4'], [/^eau/, 'pompe-eau', 'Moteur de la pompe à eau', 'Banc 16', 'Moteur de la pompe'],
  [/^trans/, 'translation', 'Translation', 'Banc de translation', 'Moteurs de chenille'], [/^air-forage/, 'air-forage', 'Air de forage (2 po)', 'Clapet 2 du plancher', 'Raccord tournant de la tête'], [/^air2?-[AB]/, 'vannes-air', "Commande des vannes d'air", 'Banc 16', 'Actionneurs 3'],
  [/^(dech|pil)/, 'marche-vide', 'Marche à vide du compresseur', 'Valve 18', 'Déchargeurs des culasses'], [/^piston/, 'piston', 'Piston à cannelures', 'Valve 18', 'Coude 5 de la tête'], [/^refoul/, 'refoulement', 'Refoulement du compresseur', 'Culasses', 'Collecteur 8'],
  [/^huile-comp/, 'pression-huile', "Pression d'huile du compresseur", 'Couvercle du compresseur', 'Transmetteurs 5 du toit'], [/^huile/, 'huile-marteau', 'Huile du marteau', 'Lubrificateur 15 et pompe 20', "Conduite d'air de forage"], [/^air-/, 'air-pilote', 'Air de commande', "Réservoir d'air et air de mine", 'Transmetteurs 5 et valves 18'],
];
export const etiqueter = (m, id) => { const c = CIRCUITS.find(([re]) => re.test(id)); if (c) Object.assign(m.userData, { circuit: c[1], circuitLabel: c[2], circuitFrom: c[3], circuitTo: c[4] }); return m; };

let memo = null;
/** Air de forage, premier boyau : de la vanne, couché sur la première glissière, puis bridé au mât sous la console 23. */
const BRIDE = [-0.12, 1.3, -0.495], AIR1 = [[0.55, 1.07, -0.785], [0.635, 1.158, -0.8], [0.74, 1.19, -0.8], [0.86, 1.172, -0.79], [1.0, 1.125, -0.77], [1.17, 1.078, -0.735], [1.33, 1.058, -0.69], [1.46, 1.068, -0.645], [1.56, 1.11, -0.59], [1.63, 1.19, -0.54], mm([-0.121, 1.21, -0.503]), mm(BRIDE), mm([-0.119, 1.345, -0.495]), mm([-0.105, 1.5, -0.505]), mm([-0.085, 1.68, -0.54]), mm([-0.076, 1.8, -0.557])];
/** Axes des deux faisceaux : sous les pompes, devant le moteur, par-dessus la vanne 4 et le rail, puis en crosse vers la plaque. */
const CENTRE19 = [[-0.9, 0.905, 0.165], [-0.62, 0.905, 0.15], [-0.36, 0.905, 0.15], [-0.2, 0.903, 0.21], [-0.07, 0.9, 0.32], [0.09, 0.9, 0.39], [0.28, 0.9, 0.375], [0.42, 0.9, 0.25], [0.53, 0.9, 0.06], [0.55, 0.93, -0.07], [0.555, 1.0, -0.16], [0.575, 1.1, -0.25], [0.61, 1.19, -0.36], [0.665, 1.265, -0.48], [0.735, 1.31, -0.59], [0.82, 1.318, -0.665], [0.89, 1.29, -0.695]];
const CENTRE20 = [[-0.36, 1.0, 0.17], [-0.2, 0.985, 0.25], [-0.07, 0.93, 0.4], [0.09, 0.9, 0.48], [0.3, 0.9, 0.47], [0.46, 0.92, 0.33], [0.545, 0.985, 0.08], [0.565, 1.08, -0.06], [0.6, 1.19, -0.18], [0.645, 1.285, -0.3], [0.71, 1.355, -0.42], [0.785, 1.375, -0.53], [0.865, 1.33, -0.6]];
const ENTREE0 = [-0.78, 0.905, 0.16], ENTREE1 = [-0.28, 0.95, 0.18], FAISCEAU = {};
/** Réseau complet : liste des boyaux { id, A, B, r, … } et pièces de raccordement (tés, traversées). */
export function reseau() {
  if (memo) return memo;
  const L = [], O = [], b = (id, A, B, r, o = {}) => { L.push({ id, A, B, r, ...o }); };
  const T1 = (q, r, ...d) => te(O, q, r, d), bas = [0, -1, 0], haut = [0, 1, 0], av = [1, 0, 0], ar = [-1, 0, 0], ext = [0, 0, -1];
  const R4 = 0.0075, R6 = 0.0095, R8 = 0.011, R10 = 0.0125, R12 = 0.015;
  const an20 = dirBanc(0, [-1, 0, 0]), an20d = dirBanc(0, [1, 0, 0]), ar20 = dirBanc(0, [0, 0, -1]), ar16 = dirBanc(1, [0, 0, -1]);

  // ---- centrale : aspirations (vannes 1 et 31 → pompes), refoulements (pompes → filtres du toit)
  b('asp-71', male(ASPI.a, av), male(PORTS.aspi71.p, PORTS.aspi71.d), 0.0315, { mat: 'hose', courbe: 8 });
  b('asp-28', male(ASPI.b, av), male(PORTS.aspi28.p, PORTS.aspi28.d), 0.022, { courbe: 7 });
  const F = (i, s) => { const [x, z] = FILTRES[i], c = Math.cos((55 * Math.PI) / 180), q = Math.sin((55 * Math.PI) / 180); return male([x + s * 0.083 * c, 1.567, z - s * 0.083 * q], [s * c, 0, -s * q]); };
  b('ref-71', male(PORTS.ref71.p, PORTS.ref71.d), F(1, 1), 0.0165, { dessus: true });
  b('ref-28', male(PORTS.ref28.p, PORTS.ref28.d), F(0, 1), R10, { dessus: true });
  // sorties des filtres : pompe 1 vers le banc de mise en place, la tête du banc de forage et la translation ; pompe 2 vers le pied
  const [f1a, f1b] = T1(F(1, -1), 0.0165, bas, ar), [p20a, p20b] = T1(Or(0, 'P'), R10, ar20, an20);
  b('p-tete-16', f1a, Or(1, 'P2'), R10);
  b('p-20', f1b, p20a, R12, { ra: { adapt: false } });
  b('p-16', F(0, -1), Or(1, 'P'), R10, { versA: bas });
  const tr = (x, y, z, d) => male([x, y, z], d);
  b('p-trans', p20b, tr(-2.26, 1.636, -0.129, [0, 0, 1]), R10, { versB: av });
  // retours : bancs → refroidisseur 34 → collecteur 32
  const frigo = (s) => male(...pointPan([0.56 + s * 0.115, 0.158, 0.146 + 0.06], [0, 0, 1])), col = (k) => male([-1.62 + k * 0.048, 1.1785, 0.555], bas);
  const [t16a, t16b] = T1(Or(1, 'T'), R10, ar16, dirBanc(1, [1, 0, 0]));   // F19 : banc 20 → refroidisseur → banc 16 → collecteur
  b('t-20', Or(0, 'T'), frigo(1), R10);
  b('t-frigo', frigo(-1), t16a, R10);
  b('t-16', t16b, col(0), R10, { versA: ar16 });
  b('t-trans', tr(-2.235, 1.701, -0.19, haut), col(1), R8, { versA: av });
  b('drain-28', prise([PORTS.drain28[0], PORTS.drain28[1], PORTS.drain28[2]], haut), col(5), R8);
  b('drain-71', prise([PORTS.drain71[0], PORTS.drain71[1], PORTS.drain71[2]], haut), col(4), R8);
  const bloc13 = (i, h) => prise(duBanc(1, [[-0.09, 0.055][i] + (h ? -0.018 : 0.018), Y1 + 0.0445 + (h ? 0.018 : -0.018), -0.1395]), ar16);
  b('hb-retour', bloc13(1, 0), col(3), R8);
  b('pd-retour', bloc13(0, 0), col(2), R8);
  // valve de séquence 8 sur l'avance lente, bloc 13 de retenue à sa suite ; bloc 13 de poussée sur la commande de charge (F19, 44, 45 et 29)
  const sq = (x, z, d) => prise(duBanc(1, [x, 0.866, z]), dirBanc(1, d)), sqA = sq(0.032, 0.075, [0, 0, -1]), [sB0, sB1] = T1(Or(1, 'B', 0), R8, ar16, dirBanc(1, [1, 0, 0]));
  b('hb-seq', sq(0.0125, 0.1, [-1, 0, 0]), bloc13(1, 1), R6);
  b('pd-ls', Or(1, 'LS'), bloc13(0, 1), R4);
  // faisceau des bancs vers l'avant : sous les pompes, le long du moteur, par-dessus le tuyau de la vanne 4 (portes de passage)
  const PORTES = [[0, 0.03, 0.85, 1.0, 0.24, 0.47], [0.38, 0.6, 0.87, 1.05, -0.035, -0.01], [0.47, 0.72, 0.95, 1.12, -0.345, -0.32]], place = (_, n = 3) => PORTES.slice(0, n);
  // ---- bancs : rangs de bas en haut. Banc 20 : pivotement, glissière, basculement, extension, tables, appui bas, appui haut
  const h19 = (i, j, r) => { const t = trou(19, -0.115 + i * 0.046, (j - 0.5) * 0.042); return cloison(O, t.p, t.n, r, 0.008, 2.5 * r < 0.0235 ? 0.0115 : 0); };
  const nap19 = [], nap20 = [];   // boyaux à ranger en faisceaux ordonnés, une fois tous posés
  const h20 = (i, r) => { const t = trou(20, -0.115 + (i * 0.23) / 3, 0); return cloison(O, t.p, t.n, r, 0.008); };
  const AB = ['A', 'B'];
  // pivotement : actionneur rotatif 15
  AB.forEach((c, j) => { const s = j ? 1 : -1, p = duMat([ACT[0] - 0.126, ACT[1] + s * 0.515, -0.008]); b(`swing-${c}`, Or(0, c, 0), prise(p, dirMat(ar)), R10, { portes: place(j ? 13 : 6, 2), ...(s > 0 ? { versB: bas } : {}) }); });
  // glissière : vérin 1
  AB.forEach((c, j) => b(`slide-${c}`, Or(0, c, 1), prise([0.873, 0.874, j ? -0.415 : 0.405], haut), R8, { versB: ar, portes: place(5, j ? 2 : 1) }));
  // basculement : valves d'équilibrage 14, celle de gauche en té vers celle de droite
  const equi = (s, i) => { const [y, dz] = EQUI[i], c = Math.cos(0.065), q = Math.sin(0.065); return prise([1.074 - 0.024 * c - y * q, 1.17 - 0.024 * q + y * c, -0.008 + s * 0.255 + dz], [-c, -q, 0]); };
  AB.forEach((c, j) => { const [a, d] = T1(equi(-1, j), R6, ar, j ? haut : bas); b(`dump-${c}`, Or(0, c, 2), a, R6, { portes: place(j ? 20 : 12, 2) }); b(`dump2-${c}`, d, equi(1, j), R6); });
  // vers le mât, par les plaques passe-cloison
  const cote = (u, y, v, s = -1) => { const [x, z] = uv(u, v); return [x, y, s * z]; }, dirU = (s) => [0.454, 0, s * 0.891];
  const ligne = (nom, k, i, h, conso, r = R6) => AB.forEach((c, j) => { const [dev, der] = h19(h, j, r); b(`${nom}-${c}`, Or(k, c, i), der, r); nap19.push([L.at(-1), k]); conso(dev, c, j); });
  ligne('coin', 1, 1, 0, (q, c, j) => { // plaque de retenue : deux petits vérins 6 de la table gauche
    const o = (k) => surMat(cote(k * 0.0895, 0.3445, [0.244, 0.208][j]), dirU(-1).map((v) => -k * v)), [a, d] = T1(o(-1), R4, dirMat([0.891, 1, 0.454]), dirMat(j ? haut : [-0.891, 1, -0.454])); b(`coin-m-${c}`, q, a, R4); b(`coin2-m-${c}`, d, o(1), R4, { versB: d.d.toArray(), arche: 0.68 }); }, R4);
  ligne('centr', 1, 3, 1, (q, c, j) => { const o = (s) => surMat(cote(0, 0.326, [0.2696, 0.2417][j], s), haut), [a, d] = T1(rallonge(O, o(-1), 0.06, R4), R4, dirMat(haut), dirMat(dirU(-1).map((v) => -v))); b(`centr-m-${c}`, q, a, R4); b(`centr2-m-${c}`, d, o(1), R4); }, R4);
  const tb = (s, j) => { const k = [0.2, 0.6][j]; return surMat([-0.157 + 0.173 * k, 0.274, s * (0.14 + 0.255 * k)], haut); };
  ligne('table', 0, 4, 2, (q, c, j) => { // vérins de table 20 en parallèle : A par l'intérieur du pied de mât, B par-derrière
    if (!j) { const [a, d] = T1(rallonge(O, tb(-1, 0), 0.06, R6), R6, dirMat(ar), [0, 0, 1]); b('table-m-A', q, a, R6); b('table2-m-A', d, rallonge(O, tb(1, 0), 0.06, R6), R6, { versB: [0, 0, -1], arche: 0.36 }); return; }
    const [a, d] = T1(tb(-1, 1), R6, [0, 0, -1], dirMat(haut)); b('table-m-B', q, a, R6); b('table2-m-B', d, tb(1, 1), R6, { versB: [0, 0, 1], via: [[1.59, 0.8, -0.35], [1.58, 0.83, 0], [1.59, 0.8, 0.35], [1.74, 0.62, 0.42]] }); });
  ligne('ext', 0, 3, 3, (q, c, j) => b(`ext-m-${c}`, q, surMat([-0.2345, [1.05, 1.83][j] - MONTE, 0.528], [0, 0, 1]), R6));
  ligne('appui-bas', 0, 5, 4, (q, c, j) => b(`appui-bas-m-${c}`, q, surMat([0.008, APPUI[j], 0.51], av), R6, { versB: dirMat(j ? bas : haut) }));
  ligne('appui-haut', 0, 6, 5, (q, c, j) => b(`appui-haut-m-${c}`, q, surMat([0.008, APPUI[2 + j], 0.51], av), R6, { versB: dirMat(bas) }));
  // avance (lente au rang 0, rapide au rang 5 : té avant la cloison) et rotation (rang 6), par la plaque 20, la console 23 et le support 7
  const con = (x, z, r) => { const p = mm([x, 1.985, z]); return cloison(O, p, dirMat(haut), r, 0.0127); }, sup = (x, z, r) => cloison(O, mm([x, 1.803, z]), dirMat(haut), r, 0.0095);
  AB.forEach((c, j) => {
    const [dev, der] = h20(j, R10), [a, d] = T1(der, R10, der.d.toArray(), [0, 0, 1]);
    if (j) b('avance-s', sB0, sqA, R8); b(`avance-l-${c}`, j ? sB1 : Or(1, c, 0), d, R8, { versB: der.d.toArray() }); nap20.push([L.at(-1), 1]); b(`avance-r-${c}`, Or(1, c, 5), a, R8); nap20.push([L.at(-1), 1]);
    const [h, l] = con(-0.04, j ? -0.47 : -0.4, R10), [h7, l7] = sup(0.18, j ? -0.48 : -0.4, R10);
    b(`avance-c-${c}`, dev, l, R10); b(`avance-b-${c}`, h, h7, R10, { points: BOUCLE(0, j) });
    b(`avance-v-${c}`, l7, surMat([0.098, j ? 2.16 : 1.06, -0.035], av, true), R10);
  });
  AB.forEach((c, j) => {
    const [dev, der] = h20(2 + j, R12), [h, l] = con(-0.095, j ? -0.47 : -0.4, R12), [h7, l7] = sup(0.238, j ? -0.485 : -0.41, R12);
    b(`rot-${c}`, Or(1, c, 6), der, R12); nap20.push([L.at(-1), 1]); b(`rot-c-${c}`, dev, l, R12); b(`rot-b-${c}`, h, h7, R12, { points: BOUCLE(1, j) });
    // moteurs en parallèle (photo) : du moteur de droite, par-dessus le raccord tournant, à un té sur celui de gauche, puis en U dans le support 7
    const m = (i) => surMat(PM[i].p, av, true), [u, d] = T1(m(j ? 2 : 3), R10, dirMat(haut), dirMat(bas));
    b(`rot-m-${c}`, m(j ? 1 : 0), u, R10, { versA: dirMat(haut), via: [mm([0.655, 2.075 - j * 0.045, 0])] });
    b(`rot-u-${c}`, d, l7, R12, { ra: {}, via: [mm([0.47 - j * 0.03, 1.36 + j * 0.03, -0.31])] });
  });
  // faisceaux ordonnés : douze lignes vers la plaque 19, six vers la plaque 20
  const chute = (l, k) => { const a = bouts(l).a, h = (a.p.y - 0.9) * 0.34; if (a.p.y < 1.03) return [a.p.clone().addScaledVector(a.d, 0.13).add(V([0.02, -0.015, 0]))]; return [a.p.clone().addScaledVector(a.d, 0.09 + h * 0.5).add(V([0, -0.01 - h * 0.35, 0])), a.p.clone().addScaledVector(a.d, 0.1 + h * 0.55).add(V([k ? 0.03 : 0.05, -h * 1.7, 0])).setY(Math.max(0.93, a.p.y - 0.05 - h * 2))]; };
  const ranger = (centre, r, l) => ordonner(centre, r, l.map(([x, k]) => ({ b: x, A: bouts(x).a, B: bouts(x).b, depart: chute(x, k), entree: k ? ENTREE1 : ENTREE0 })));
  FAISCEAU[19] = ranger(CENTRE19, 0.0098, nap19); FAISCEAU[20] = ranger(CENTRE20, 0.0132, nap20);
  // ---- accessoires commandés par le banc de forage : moteur de la pompe à eau, actionneurs des vannes d'air
  AB.forEach((c, j) => b(`eau-${c}`, Or(1, c, 4), prise([-1.6, 1.49 + (j ? -0.017 : 0.017), 0.077 + (j ? -0.008 : 0.008)], av), R6));
  AB.forEach((c, j) => { const [a, d] = T1(prise([0.47, 1.052, -0.42 + (j ? -0.012 : 0.012)], av), R4, av, haut); b(`air-${c}`, Or(1, c, 2), a, R4, { portes: place(j ? 21 : 27, 2), versB: [0.25, 1, 0] }); b(`air2-${c}`, d, prise([-1.093, 1.558 + (j ? 0.012 : -0.012), -0.627], av), R4); });
  // ---- petites lignes d'air (F21). Valves Rexroth 18 : air du réservoir pris au bloc de transmetteurs 5 du toit (F13).
  const rex = (i, h) => prise(duBanc(0, [[-0.1, 0.02][i], Y1 + (h ? 0.053 : 0.026), -0.123]), ar20), bloc5 = (z) => male([0.5, 1.128, z], bas), [q1, q2] = T1(rex(1, 0), R4, ar20, an20d);
  b('air-rec', prise([-0.393, 0.7165, 0.043], haut), bloc5(0.21), R4, { versA: [-1, 0, 0.4], sous: true });
  b('air-cmd', bloc5(0.26), q2, R4, { portes: PORTES.slice(0, 1) }); b('pil-1', q1, rex(0, 0), R4, { arche: 0.62 });
  // marche à vide : valve 18 → sélecteur 7 du toit → déchargeurs des trois culasses (F21, rep. 4, 3 et 5)
  const tC = prise(surTete(TETES[1], [0.03, 0.1085, 0.03]), haut), [u1, u2, u3] = T1(tC, R4, ar, av, [0, 0, 1]);
  b('dech-1', u1, prise(surTete(TETES[0], [0.03, 0.1085, 0.03]), [-Math.sin(TETES[0].a), Math.cos(TETES[0].a), 0]), R4);
  b('dech-3', u2, prise(surTete(TETES[2], [-0.03, 0.1085, 0.03]), [-Math.sin(TETES[2].a), Math.cos(TETES[2].a), 0]), R4);
  b('dech-0', rex(0, 1), prise([0.5, 1.241, 0.347], [0, 0, 1]), R4, { versB: av, portes: PORTES.slice(0, 1) });
  b('dech-2', prise([0.5, 1.267, 0.31], haut), u3, R4);
  // piston à cannelures de la tête : valve 18 → coude 5 de la tête (F21, rep. 2 et 9), le long du boyau d'air de forage
  b('piston', rex(1, 1), surMat([AXE, 2.11, -0.05], ext, true), R4);
  // pression d'huile du compresseur : pompe au centre du couvercle avant → bloc 5 (F21, rep. 39 et 41)
  b('huile-comp', prise([BO.x, BO.y - 0.02, -0.2945], [0, 0, 1]), bloc5(0.31), R4);
  // air de mine pris au bout du collecteur d'aspiration : bloc 5, et valve 33 de l'injection d'huile du marteau
  const [m1, m2] = T1(prise([-0.0595, 1.558, -0.782], av), R4, av, haut);
  b('air-mine', m1, bloc5(0.4), R4); b('huile-0', m2, prise([-1.605, 1.232, 0.316], ext), R4);
  // valve 33 → lubrificateur 15 du plancher → régulateur 21 de la pompe d'huile ; clapet 27 → conduite d'air après le clapet 2 (F21, rep. 13, 50, 51, 18, 7)
  const lub = (s) => male([-1.225 + s * 0.077 * Math.cos(0.55), 0.873, 0.705 - s * 0.077 * Math.sin(0.55)], [s * Math.cos(0.55), 0, -s * Math.sin(0.55)]);
  b('huile-1', prise([-1.605, 1.232, 0.382], [0, 0, 1]), lub(1), R6, { versA: bas, versB: haut });
  b('huile-2', lub(-1), prise([-2.1425, 1.734, 0.64], ar), R6, { versB: [0, 0, 1] });
  b('huile-inj', prise([-1.945, 1.404, 0.637], bas), prise([0.425, 0.96, -0.682], haut), R4, { nappe: [[-1.922,1.286,0.63],[-1.886,1.241,0.618],[-1.842,1.202,0.603],[-1.796,1.167,0.59],[-1.749,1.133,0.58],[-1.706,1.097,0.579],[-1.664,1.06,0.583],[-1.622,1.026,0.588],[-1.576,0.999,0.593],[-1.526,0.983,0.595],[-1.473,0.98,0.595],[-1.42,0.987,0.591],[-1.369,0.994,0.58],[-1.319,0.988,0.561],[-1.275,0.963,0.546],[-1.237,0.926,0.544],[-1.201,0.89,0.56],[-1.166,0.865,0.59],[-1.128,0.854,0.626],[-1.089,0.852,0.662],[-1.047,0.852,0.695],[-1,0.852,0.72],[-0.948,0.852,0.73],[-0.897,0.852,0.719],[-0.855,0.853,0.687],[-0.825,0.863,0.644],[-0.799,0.885,0.603],[-0.768,0.91,0.568],[-0.727,0.927,0.538],[-0.684,0.934,0.508],[-0.645,0.942,0.474],[-0.611,0.963,0.439],[-0.583,0.999,0.412],[-0.55,1.037,0.395],[-0.5,1.05,0.383],[-0.453,1.029,0.373],[-0.416,0.994,0.358],[-0.373,0.985,0.33],[-0.331,1.004,0.303],[-0.286,1.013,0.278],[-0.245,0.988,0.257],[-0.206,0.954,0.243],[-0.171,0.92,0.222],[-0.134,0.892,0.197],[-0.088,0.87,0.184],[-0.038,0.856,0.195],[0.011,0.852,0.214],[0.11,0.854,0.205],[0.18,0.856,0.175],[0.25,0.858,0.155],[0.32,0.862,0.12],[0.372,0.868,0.075],[0.4,0.872,0.025],[0.412,0.874,-0.02],[0.416,0.9,-0.075],[0.414,0.922,-0.124],[0.417,0.938,-0.174],[0.429,0.942,-0.225],[0.446,0.936,-0.274],[0.464,0.924,-0.322],[0.475,0.917,-0.373],[0.48,0.922,-0.425],[0.48,0.948,-0.47],[0.477,0.99,-0.503],[0.47,1.034,-0.534],[0.459,1.069,-0.572],[0.444,1.081,-0.62],[0.43,1.058,-0.664]] });
  // ---- refoulement du compresseur (F09, rep. 17) : droit devant chaque culasse, en crosse vers les trois entrées du collecteur 8
  TETES.forEach((t, i) => b(`refoul-${i}`, prise(surTete(t, [0, 0.03, 0.102]), [0, 0, 1]), i === 1 ? male([-0.6, 0.913, 0.042], haut) : male([-0.6 + (i - 1) * 0.0745, 0.856, 0.042], [(i - 1) * 0.913, 0.408, 0]), 0.0215, { hors: true, mat: M.tresse, crosse: i === 1 }));
  // ---- translation : distributeur 16 du réservoir → moteurs de chenille
  [[-0.29, 1], [-0.24, -1]].forEach(([z, s], k) => [[-2.29, 1.7285, -1.2], [-2.235, 1.701, -1.156]].forEach(([x, y, xm], j) => b(`trans-${s > 0 ? 'd' : 'g'}-${AB[j]}`, tr(x, y, z, haut), male([xm, 0.449, s * 0.25], [0, 0, -s]), R6, { versA: av, versB: haut })));
  // ---- manomètres : bloc de transmetteurs 5 (F13)
  // ---- air de forage 2 po : clapet 2 → anneau de la console 23 → raccord tournant (photo : grande boucle à gauche du mât)
  const an = cloison(O, mm([-0.075, 1.985, -0.56]), dirMat(haut), 0.026, 0.062);
  // photo 12 : du clapet, le boyau monte le long du bras et se visse SOUS la console ; au-dessus, un coude, et le second boyau pend en U jusqu'à la tête
  b('air-forage-1', male([0.425, 0.905, -0.713], ext), an[1], 0.0285, { versA: [0.55, 0.835, 0], points: AIR1 });
  // bride en deux coquilles sur une patte boulonnée au flanc du mât, à mi-montée : le boyau pèse sur la glissière et sur elle
  O.push(poser(T(collier(0.0285, 0.095, 0.045, 'red'), [0, 0, 0], [0, 0, Math.PI / 2]), mm(BRIDE), dirMat([0, 1, 0])));
  { const p = G(T(S.box(0.09, 0.05, 0.13, 'red', { r: 0.003 }), [0, 0, 0.115]), T(S.box(0.16, 0.12, 0.01, 'red', { r: 0.002 }), [0, 0, 0.175]), ...[-0.06, 0.06].map((x) => T(S.nut(0.019, 0.01, 'zinc', { axis: 'z' }), [x, 0.035, 0.166]))); O.push(poser(p, mm(BRIDE), dirMat([0, 1, 0]))); }
  // l'U s'ouvre vers l'extérieur : il descend sous la console, passe au large et remonte droit au raccord tournant ; de derrière, on voit ses deux branches
  b('air-forage-2', an[0], surMat([AXE, 2.035, -0.083], ext, true), 0.0285, { versA: [0.75, 0, -0.66], points: [[1.8, 2.226, -0.742], [1.853, 2.178, -0.785], [1.884, 2.09, -0.806], [1.888, 1.98, -0.818], [1.877, 1.86, -0.828], [1.876, 1.74, -0.842], [1.905, 1.625, -0.865], [1.972, 1.54, -0.893], [2.064, 1.507, -0.917], [2.155, 1.54, -0.932], [2.218, 1.625, -0.935], [2.246, 1.74, -0.921], [2.25, 1.86, -0.887], [2.243, 1.97, -0.828], [2.23, 2.063, -0.74], [2.216, 2.128, -0.625], [2.206, 2.16, -0.49], [2.202, 2.167, -0.35]] });
  { // piston : par-dessus le faisceau de la plaque 20, puis le long du boyau d'air de forage
    const P = L.find((x) => x.id === 'piston'), e = bouts(P);
    P.nappe = [e.a.p.clone().addScaledVector(e.a.d, 0.06), [-0.93, 1.42, 0.27], [-0.78, 1.26, 0.2], [-0.56, 1.1, 0.17], ...CENTRE20.slice(0, -1).map(([x, y, z], i) => [x, y + 0.052, z + (i < 6 ? 0 : -0.01)]), [0.93, 1.46, -0.6], [1.14, 1.5, -0.64], [1.34, 1.62, -0.64], [1.47, 1.8, -0.62], mm([-0.12, 1.9, -0.64]), mm([-0.03, 1.99, -0.66]), mm([0.08, 1.92, -0.67]), mm([0.2, 1.68, -0.68]), mm([0.36, 1.55, -0.65]), mm([0.5, 1.68, -0.6]), [2.225, 2.104, -0.492], [2.206, 2.179, -0.419], [2.224, 2.213, -0.32], [2.222, 2.227, -0.214], e.b.p.clone().addScaledVector(e.b.d, 0.07)].map((v) => (v.isVector3 ? v.toArray() : v));
  }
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
const N19 = /^(coin|centr|table|ext|appui-bas|appui-haut)-[AB]$/, N20 = /^(avance-[lr]|rot)-[AB]$/;
export const LIENS = [
  ...[[0.553, 1.0, -0.16], [0.57, 1.11, -0.25], [0.605, 1.23, -0.36], [0.63, 1.285, -0.43], [0.655, 1.325, -0.49], [-0.07, 0.9, 0.32], [0.28, 0.9, 0.375], [0.42, 0.9, 0.25]].map((p) => ({ p, R: 0.13, seul: N19 })),
  ...[[0.565, 1.08, -0.06], [0.6, 1.2, -0.18], [0.64, 1.315, -0.3], [0.7, 1.405, -0.42], [0.3, 0.9, 0.47], [0.46, 0.92, 0.33], [0.545, 0.985, 0.08]].map((p) => ({ p, R: 0.13, seul: N20 })),
];
/** Gaine spiralée et rubans serrés autour des deux faisceaux (photos 1 et 12), au centre des boyaux tels que posés. */
function gaines() {
  const g = G(), L = liste(), T0 = new Map(), courbeDe = (b) => { if (!T0.has(b)) { const c = new THREE.CatmullRomCurve3(trace(b).map(V), false, 'centripetal'); T0.set(b, c.getSpacedPoints(Math.round(c.getLength() / 0.008))); } return T0.get(b); };
  for (const [re, pts, pas, creux] of [[N19, [[0.585, 1.17, -0.3], [0.605, 1.23, -0.36], [0.63, 1.285, -0.43], [0.655, 1.325, -0.49]], 0.021, 0.055], [N20, [[0.61, 1.23, -0.21], [0.64, 1.315, -0.3], [0.675, 1.37, -0.37], [0.7, 1.405, -0.42]], 0.021, 0.055], [N19, [[0.25, 0.9, 0.385], [0.28, 0.9, 0.375], [0.31, 0.9, 0.355]], 0.011, 0.02], [N20, [[0.27, 0.9, 0.47], [0.3, 0.9, 0.47], [0.33, 0.9, 0.462]], 0.011, 0.02], [N19, [[0.7, 1.36, -0.605], [0.72, 1.372, -0.635]], 0.009, 0.02], [N20, [[0.76, 1.41, -0.51], [0.785, 1.4, -0.54]], 0.009, 0.02]]) {
    const bs = L.filter((b) => re.test(b.id)); let R = 0;
    const c = pts.map((p) => { const q = bs.map((b) => { let m = null, d = 1e9; for (const v of courbeDe(b)) { const e = v.distanceTo(V(p)); if (e < d) { d = e; m = v; } } return [m, b.r]; }), o = q.reduce((s, [v]) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / q.length); q.forEach(([v, r]) => { R = Math.max(R, v.distanceTo(o) + r); }); return o; });
    const k = new THREE.CatmullRomCurve3(c, false, 'centripetal'), l = k.getLength(), n = Math.round((l / pas) * 5), geo = new THREE.TubeGeometry(k, n, Math.min(R, 0.062) + 0.0012, 18, false), P = geo.attributes.position, N = geo.attributes.normal;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= 18; j++) { const v = i * 19 + j, f = ((((i / n) * l) / pas) + j / 18) % 1, h = f < 0.14 || f > 0.92 ? -creux : creux * 0.3 * Math.sin(f * Math.PI); P.setXYZ(v, P.getX(v) + N.getX(v) * R * h, P.getY(v) + N.getY(v) * R * h, P.getZ(v) + N.getZ(v) * R * h); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, S.box(1, 1, 1, 'plastic').material); m.userData.noEdges = true; g.add(m);
  }
  return g;
}
export const liste = () => reseau().L;

/** Raccords d'un boyau : adaptateur sauf sur un bout mâle ; coude vers versA / versB. */
export function bouts(b) {
  if (!b.pose) b.pose = { a: raccord(b.A, b.r, { adapt: !b.A.male, vers: b.versA ?? null, ...(b.ra || {}) }), b: raccord(b.B, b.r, { adapt: !b.B.male, vers: b.versB ?? null, ...(b.rb || {}) }) };
  return b.pose;
}
/** Suite de points d'un boyau : trajet calculé, bouts repris sur les raccords. */
export function trace(b) {
  const e = bouts(b), t = TRAJETS[b.id], k = 3.4 * b.r, p = (q, l) => q.p.clone().addScaledVector(q.d, l).toArray();
  if (b.arche && !b.points) { // arceau court entre deux raccords : courbe calculée, sans solveur
    const P0 = V(p(e.a, k)), P3 = V(p(e.b, k)), w = P0.distanceTo(P3), h = b.arche * w, u = e.a.d.dot(e.b.d) > 0.9 ? P0.clone().sub(P3).dot(e.a.d) : 0, P1 = P0.clone().addScaledVector(e.a.d, h + Math.max(0, -u)), P2 = P3.clone().addScaledVector(e.b.d, h + Math.max(0, u)), c = new THREE.CubicBezierCurve3(P0, P1, P2, P3);
    b.points = Array.from({ length: 9 }, (_, i) => c.getPoint((i + 1) / 10).toArray());
  }
  if (b.crosse && !b.points) { // quart de tour depuis A, puis tout droit dans l'axe de B
    const P0 = V(p(e.a, k)), v = V(p(e.b, k)).sub(P0), R = v.dot(e.a.d), H = -v.dot(e.b.d), cote = v.clone().addScaledVector(e.a.d, -R).addScaledVector(e.b.d, H), S = (Math.PI / 2) * R + H - R, pt = (l) => { const a = Math.min(Math.PI / 2, l / R), t = l / S; return P0.clone().addScaledVector(e.a.d, R * Math.sin(a)).addScaledVector(e.b.d, -R * (1 - Math.cos(a)) - Math.max(0, l - (Math.PI / 2) * R)).addScaledVector(cote, t * t * (3 - 2 * t)).toArray(); };
    b.points = Array.from({ length: 10 }, (_, i) => pt((S * (i + 1)) / 11));
  }
  const hors = (q, v) => new THREE.Vector3(...v).sub(q.p).length() > 5.4 * b.r;   // les nœuds tenus dans la douille sont repris des raccords
  if (b.nappe && !t) b.points = b.nappe;
  if (b.points) return [p(e.a, 0), p(e.a, k), ...b.points.filter((v) => b.arche || b.crosse || (hors(e.a, v) && hors(e.b, v))), p(e.b, k), p(e.b, 0)];
  if (!t) return corde(e.a, e.b, b.r, { via: b.via || [], sol: false, tours: 60 }).map((v) => v.toArray());
  return [p(e.a, 0), p(e.a, k), ...t.map((v) => v.map((x) => x / 1000)).filter((v) => hors(e.a, v) && hors(e.b, v)), p(e.b, k), p(e.b, 0)];
}
/** Tous les boyaux. raccords : true pour ne construire que les raccords, tés et traversées (calcul des trajets). */
export function boyaux({ raccords = false } = {}) {
  const { L, O } = reseau(), g = G(...O.map((o) => o.clone()));
  for (const b of L) { if (b.hors) continue; const e = bouts(b); g.add(e.a.objet, e.b.objet); if (!raccords) g.add(etiqueter(gaine(trace(b), b.r, b.mat || 'hose', { radial: b.r > 0.02 ? 14 : b.r > 0.0125 ? 10 : 7, pas: b.r > 0.02 ? 1.5 : b.r > 0.0125 ? 2.2 : 3.6 }), b.id)); }
  if (!raccords) g.add(spirale(), gaines(), brideRail());
  return g;
}
/** Appui du gros boyau d'air sur le rail arrière de la glissière : bride en deux coquilles sur un talon boulonné (supposée). */
function brideRail() {
  const b = liste().find((x) => x.id === 'air-forage-1'), c = new THREE.CatmullRomCurve3(trace(b).map(V), false, 'centripetal'), n = new THREE.Vector3(-Math.sin(GL.a), Math.cos(GL.a), 0), O = new THREE.Vector3(GL.A[0], GL.A[1], 0);
  let u = 0, d = 1e9; for (let i = 0; i <= 300; i++) { const e = Math.abs(c.getPointAt(i / 300).x - 0.752); if (i < 150 && e < d) { d = e; u = i / 300; } }
  const p = c.getPointAt(u), x = c.getTangentAt(u), y = n.clone().addScaledVector(x, -n.dot(x)).normalize(), z = new THREE.Vector3().crossVectors(x, y), h = p.clone().sub(O).dot(n) - 0.0897, g = G(), demi = Math.min(0.0475, h - 0.004);
  const k = G(collier(b.r + 0.0006, demi * 2, 0.042, 'zinc')); k.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); k.position.copy(p); g.add(k);
  // talon et semelle, d'équerre au rail
  const q = p.clone().addScaledVector(n, -h), o = G(T(S.box(0.05, Math.max(0.006, h - demi + 0.004), 0.06, 'red', { r: 0.002 }), [0, (h - demi) / 2 + 0.002, 0]), T(S.box(0.056, 0.007, 0.15, 'red', { r: 0.002 }), [0, 0.0035, 0]), ...[-0.055, 0.055].map((w) => T(S.nut(0.019, 0.009, 'zinc'), [0, 0.0115, w])));
  o.position.copy(q); o.rotation.z = GL.a; g.add(o);
  return g;
}
/** Gaine spirale noire autour des quatre boyaux, au-dessus du support 7 (photo de la tête). */
function spirale() {
  const y0 = 2.142, n = 13, pas = 0.0148, profil = [[0.0362, 0]];
  for (let i = 0; i < n; i++) profil.push([0.0385, i * pas + 0.0008], [0.0398, i * pas + 0.003], [0.0398, i * pas + 0.0108], [0.0385, i * pas + 0.013], [0.0366, i * pas + 0.0139]);
  profil.push([0.0362, n * pas]);
  return poser(tourne(profil, 'plastic', 'y', undefined, 22), mm([GAINE7[0], y0, GAINE7[1]]), dirMat([0, 1, 0]));
}
/** Boyaux tressés du refoulement du compresseur (rep. 17 du plancher F09). */
export function refoulement({ raccords = false } = {}) {
  const g = G(); for (const b of reseau().L) if (b.hors) { const e = bouts(b); g.add(e.a.objet, e.b.objet); if (!raccords) g.add(etiqueter(gaine(trace(b), b.r, b.mat, { radial: 14, pas: 2.2 }), b.id)); }
  return g;
}
