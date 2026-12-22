// Boyaux de la foreuse, d'après le schéma hydraulique de la page 4.14 (repères cités : 17 moteur du treuil, 26A et 26B valves de
// sélection, 27C et 27D robinets, 40A et 40B blocs de retenue) et les raccords des listes 1.1, 1.9 et 1.16. Le manuel ne dessine
// pas les boyaux : le tracé est supposé, les bouts sont ceux des raccords modélisés. Cotes en mètres, repère de P010.
import { THREE, k, te, cy, gr, memo } from './outils.js';
import { poseBoyau } from '../pose-boyau.js';

/** Rayon extérieur du boyau (m) selon la grosseur (16es de pouce). */
export const RAYON = { 6: 0.009, 8: 0.011, 10: 0.0125, 12: 0.015, 16: 0.019, 20: 0.024, 24: 0.028 };
/** Raccord déjà modélisé sur la pièce (mâle JIC) : l'écrou tournant du boyau s'y visse. */
export const MALE = { adapt: false };
export const bout = (q) => (q.femelle ? {} : MALE);

/** Orifices nommés (userData.prise) des objets donnés : { nom, p, d, femelle }, en mètres, repère de leur parent. */
export function orifices(objets) {
  const l = [];
  for (const o of [objets].flat()) {
    o.updateWorldMatrix(true, true);
    o.traverse((c) => { const q = c.userData.prise; if (q) l.push({ nom: q.nom, femelle: !!q.femelle, p: new THREE.Vector3(...q.p).applyMatrix4(c.matrixWorld).toArray(), d: new THREE.Vector3(...q.d).transformDirection(c.matrixWorld).toArray() }); });
  }
  return (nom, cote = 0) => { const q = l.find((x) => x.nom === nom && (!cote || Math.sign(x.p[2]) === cote)); if (!q) throw new Error(`orifice introuvable : ${nom}`); return q; };
}

/** Traîneau : patins, caissons de fourche, poteaux, contrefiches, traverse avant, valves. */
export const TRAINEAU = [
  ...[-1, 1].flatMap((s) => { const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]); return [
    [-1.13, 2.02, 0, 0.158, ...z(0.352, 0.447)], [-0.54, -0.428, 0.14, 0.66, ...z(0.345, 0.435)], [0.428, 0.54, 0.14, 0.66, ...z(0.345, 0.435)], [0.65, 1.105, 0.157, 0.21, ...z(0.36, 0.435)],
    ...[-1, 1].map((c) => ({ b: [c * 0.2875 - 0.21, c * 0.2875 + 0.21, 0.252, 0.318, ...z(0.358, 0.422)], c: [c * 0.2875, 0.285], a: c * 0.794 })),
    [-0.47, -0.23, 0.13, 0.216, ...z(0.199, 0.253)], [-1.22, -1.13, 0, 0.216, ...z(0.375, 0.43)],
    // Bouts de tubes et axes qui dépassent du patin vers le dehors.
    ...[[-1.13, -0.97], [-0.93, -0.83], [-0.51, -0.42], [0.89, 1.03], [1.39, 1.49], [1.79, 2.03]].map(([a, b]) => [a, b, 0, 0.14, ...z(0.447, 0.54)])]; }),
  [-0.408, -0.197, 0, 0.131, -0.356, 0.356], [0.197, 0.413, 0, 0.131, -0.356, 0.356], [-0.506, -0.442, 0.44, 0.53, -0.352, 0.352], [-0.39, -0.27, 0.214, 0.335, 0.2, 0.262],
];
/** Treuil : bâti et moteur ; dx : place sur le traîneau (m), inverse : mécanique inversée (moteur du côté −Z). */
export const boitesTreuil = (dx = 0, inverse = false) => [[1.17, 1.245, 0.05, 0.17, -0.39, 0.39], [1.17, 1.98, 0.05, 0.225, -0.39, -0.3], [1.17, 1.98, 0.05, 0.225, 0.3, 0.39], inverse ? [1.22, 1.46, 0.09, 0.3, -0.34, -0.2] : [1.22, 1.46, 0.09, 0.3, 0.2, 0.34]].map(([a, b, ...q]) => [a + dx, b + dx, ...q]);

/** Support d'avance (repère du support à plat) : pivots, traverses, longerons, plaques, fût du vérin de relevage. */
export const SUPPORT = [[-0.53, -0.434, 0.549, 0.645, -0.424, 0.424], [-0.424, -0.36, 0.557, 0.62, -0.349, 0.349], [-0.588, -0.525, 0.557, 0.62, -0.349, 0.349], [-0.586, -0.37, 0.62, 0.633, -0.111, 0.111], [-0.165, 0.165, 0.601, 0.62, -0.292, 0.292], [-0.59, 0.6, 0.62, 0.713, 0.225, 0.352], [-0.59, 0.6, 0.62, 0.713, -0.352, -0.225], [0.438, 0.503, 0.581, 0.645, 0.34, 0.425], [0.438, 0.503, 0.581, 0.645, -0.425, -0.34], [-0.42, 1.0, 0.643, 0.723, -0.04, 0.04]];

/** Boyaux propres à la foreuse. orif : voir orifices() ; u : point du support → repère de P010 ; pivot, bascule (rad) du support ; angle des vérins.
 * Machine réelle : cle (préfixe des tracés), treuil ({ dx, inverse }), viaA et viaB (chemins vers les deux orifices du moteur du treuil), plus (obstacles), mat. */
export function boyauxForeuse(orif, u, pivot, bascule, angle, { cle = `P010@${Math.round((bascule * 180) / Math.PI)}`, treuil = {}, viaA = null, viaB = null, plus = [], mat = 'hose' } = {}) {
  const l = [], cyl = (s) => [{ b: [-0.03, 0.4, 0.118, 0.218, s * 0.465 - 0.05, s * 0.465 + 0.05], c: [0, 0.168], a: angle }, { b: [0.236, 0.316, -0.082, 0.073, s * 0.465 - 0.02, s * 0.465 + 0.02], c: [0, 0.168], a: angle }];
  const boites = [...TRAINEAU, ...boitesTreuil(treuil.dx, treuil.inverse), ...cyl(-1), ...cyl(1), ...plus];
  const mene = (A, B, r, o) => { const g = poseBoyau(`${cle}/${l.length}`, A, B, r, { raccordA: bout(A), raccordB: bout(B), boites, mou: 1.02, mat, ...o }); l.push(g); return g; };
  // 26A → moteur du treuil (17), le long du patin gauche puis par-dessus la traverse du treuil.
  mene(orif('DF1_0_1'), orif('TREUIL_A'), RAYON[10], { versA: [0.6, 0.8, 0], versB: [-1, 0, 0.1], via: [[-0.2, 0.27, 0.32], [0.05, 0.22, 0.3], [0.3, 0.2, 0.28], [0.55, 0.14, 0.26], [0.95, 0.1, 0.22], [1.16, 0.28, 0.17]], ...viaA, circuit: ['treuil', 'Treuil : sélecteur gauche → moteur White (orifice avant)', 'Foreuse : sélecteur DF10-6B-12L gauche (6400-8-8)', 'Moteur White du treuil : orifice avant (6400-12-12)'] });
  mene(orif('DF1_1_1'), orif('TREUIL_B'), RAYON[10], { versA: [1, 0, 0], versB: [-0.35, 0, -1], via: [[-0.1, 0.16, 0.31], [0.15, 0.19, 0.27], [0.32, 0.19, 0.24], [0.6, 0.12, 0.2], [0.95, 0.06, 0.12], [1.15, 0.3, 0.02], [1.3, 0.36, 0.0]], ...viaB, circuit: ['treuil', 'Treuil : sélecteur gauche → moteur White (orifice arrière)', 'Foreuse : sélecteur DF10-6B-12L gauche (6400-8-8)', 'Moteur White du treuil : orifice arrière (6400-12-12)'] });
  // 26A → robinets 27C et 27D → 26B : deux ponts entre les deux valves.
  for (const [a, b, n] of [['DF1_P', 'DF-1_0_1', 'avant'], ['DF1_Q', 'DF-1_1_1', 'arrière']]) { const A = orif(a), B = orif(b); mene(A, B, RAYON[8], { versA: [0, 0, -1], mou: 1.0, courbe: 9, via: [[A.p[0], 0.37, 0.09], [B.p[0], 0.21, -0.03]], circuit: ['mat', `Sélecteur gauche → sélecteur droit (robinet ${n})`, `Foreuse : sélecteur gauche, robinet BKH-12NPT ${n}`, 'Foreuse : sélecteur DF10-6B-12L droit (6400-8-8)'] }); }
  // 26B → vérins de bascule en parallèle (40A) : un té sur chaque coude du bloc de droite, un boyau traverse jusqu'au bloc de gauche.
  for (const [a, b, vers, n] of [['DF-1_P', 'INCL_B', [0.85, 0, -0.5], 'haut'], ['DF-1_Q', 'INCL_A', [1, 0, -0.25], 'bas']]) {
    const C = orif(b, -1), G = orif(b, 1), D = 0.0197, X = new THREE.Vector3(...C.d), Y = new THREE.Vector3(0, -1, 0), c = new THREE.Vector3(...C.p).addScaledVector(X, 1.25 * D);
    const t = new THREE.Group(); t.add(te(8, [0, 0, 0], undefined, 'zinc'), gr([memo('ecrouTe8', () => cy('x', 13.6, -36, -21, 0, 0, 'zinc', 6))]));
    t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y))); t.position.copy(c); l.push(t);
    const h = 1.12 * D, bas = { p: c.clone().addScaledVector(Y, h).toArray(), d: Y.toArray() }, passe = { p: c.clone().addScaledVector(X, h).toArray(), d: X.toArray() };
    const A = orif(a);
    mene(A, bas, RAYON[8], { versA: vers, via: [[bas.p[0] - 0.12, 0.3, -0.33], [bas.p[0] - 0.01, bas.p[1] - 0.12, bas.p[2] + 0.02]], circuit: ['bascule', 'Bascule : sélecteur droit → vérin de bascule droit', 'Foreuse : sélecteur DF10-6B-12L droit (6400-8-8)', `Vérin de bascule droit : bloc YEJ, orifice du ${n} (6801F-8-8, té)`] });
    mene(passe, G, RAYON[8], { mou: 1.035, circuit: ['bascule', 'Bascule : vérin droit ↔ vérin gauche (en parallèle)', `Vérin de bascule droit : bloc YEJ, orifice du ${n} (té)`, `Vérin de bascule gauche : bloc YEJ, orifice du ${n} (6801F-8-8)`] });
  }
  // 26B → vérin de relevage (40B), par l'ouverture du support ; du bloc à l'orifice de tige, le long du fût.
  for (const [a, b, dx] of [['DF-1_0_-1', 'RELEV_A', -0.02], ['DF-1_1_-1', 'RELEV_B', 0.02]]) mene(orif(a), orif(b), RAYON[8], { versA: [0, 1, 0], boites: [...boites, ...SUPPORT.map((o) => ({ b: o, c: pivot, a: bascule }))], via: [[orif(a).p[0], 0.32, -0.33], u([-0.265 + dx, 0.5, -0.2]), u([-0.265 + dx, 0.62, -0.15]), u([-0.29, b === 'RELEV_A' ? 0.742 : 0.625, -0.085])], circuit: ['relevage', 'Relevage : sélecteur droit → bloc YEJ du vérin de relevage', 'Foreuse : sélecteur DF10-6B-12L droit (6400-8-8)', 'Vérin de relevage UM-064-300Z : bloc YEJ (6801F-8-8)'] });
  mene(orif('RELEV_C'), orif('RELEV_T'), RAYON[8], { mou: 1.0, boites: [], sol: null, circuit: ['relevage', 'Relevage : bloc YEJ → orifice de la tige', 'Vérin de relevage UM-064-300Z : bloc YEJ (6801F-8-8)', 'Vérin de relevage : orifice de la tige (coude 2501F-08-08)'] });
  return l;
}
