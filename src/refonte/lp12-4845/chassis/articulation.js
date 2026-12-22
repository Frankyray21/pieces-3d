// P197 axes d'articulation, P199 goupille de verrouillage, P201 graissage des axes. Coupe A-A de la page 172 (19 px/po),
// recalée sur les chapes du dessin coté 628-2450 : l'articulation est à 0,94 m et 0,43 m du sol. Repère de P028.
import { THREE, S, G, T, C, fondre, tourne, PI, PO, RAIL, prise } from '../commun.js';
import { raccord, corde, gaine } from '../../_commun/raccords.js';
import { S as SL } from '../roulage/pieces.js';
import { p, enPlan, copie } from './outils.js';
import { CHAPES } from './avant.js';
import { X as etire, ESS, AXE_OSC, OEIL_AR, FLANC, zFlanc } from './arriere.js';

/** Graisseur 1/8 NPT droit, pied à l'origine, le long de +Y. */
export const graisseur = () => copie('graisseur', () => fondre(T(S.nut(0.0112, 0.0055, 'zinc'), [0, 0.0028, 0]),
  tourne([[0.0032, 0.005], [0.0032, 0.0078], [0.0022, 0.009], [0.0022, 0.0105], [0.0034, 0.0125], [0.0028, 0.0145], [0, 0.0152]], 'zinc', 'y', null, 10)));
/** Graisseur coudé 1/8 NPT × 90° : corps vissé selon +Y, tétine vers +X. */
export const graisseurCoude = () => copie('graisseurCoude', () => fondre(T(S.nut(0.0112, 0.006, 'zinc'), [0, 0.003, 0]), T(S.box(0.0092, 0.0098, 0.0092, 'zinc', { r: 0.0012 }), [0, 0.0105, 0]),
  T(G(tourne([[0.0036, 0], [0.0036, 0.0045], [0.0022, 0.0058], [0.0022, 0.0072], [0.0034, 0.009], [0.0028, 0.011], [0, 0.0117]], 'zinc', 'y', null, 10)), [0.0044, 0.0108, 0], [0, 0, -PI / 2])));

/** Un étage de l'articulation, dessiné pour le haut ; bas : même pile retournée. ym : milieu de la chape arrière. */
function etage(api, haut) {
  const [HM, HB] = haut ? [CHAPES[0], CHAPES[1]] : [CHAPES[3], CHAPES[2]], s = haut ? 1 : -1;
  // v : hauteur comptée vers l'écrou depuis la chape intérieure de la fourche avant.
  const H = haut ? HM[1] : -HM[0], hi = haut ? HM[0] : -HM[1], B = haut ? HB[1] : -HB[0], bi = haut ? HB[0] : -HB[1];
  const tour = (l, m, seg) => { const g = G(tourne(l.map(([a, b]) => [a * PO, b * PO]), m, 'y', null, seg)); if (!haut) g.rotation.x = PI; g.position.y = RAIL; return g; };
  const e = (d) => [0, s * d, 0], o = { noLabel: false };
  const mid = (hi + B) / 2, hb = 1.02;
  api.part('1', fondre(tour([[0, bi - 0.98], [1.32, bi - 0.98], [1.38, bi - 0.92], [1.38, bi - 0.52], [1.25, bi - 0.48], [1.25, mid - 0.25], [1.2, mid - 0.2], [1.2, mid + 0.2], [1.25, mid + 0.25], [1.25, H + 0.5], [1.0, H + 0.56], [1.0, H + 2.42], [0.88, H + 2.56], [0.24, H + 2.56], [0.12, H + 2.3], [0, H + 2.3]], 'steel', 32)), e(-0.16), o);
  api.part('2', fondre(tour([[1.27, bi - 0.93], [1.95, bi - 0.93], [2.0, bi - 0.88], [2.0, bi - 0.03], [1.62, bi], [1.62, B + 0.02], [1.27, B + 0.02], [1.27, bi - 0.93]], 'darkSteel', 32)), e(-0.08), o);
  api.part('3', fondre(tour([[1.27, hi - 0.02], [1.62, hi - 0.02], [1.62, H], [2.0, H + 0.02], [2.0, H + 0.48], [1.95, H + 0.53], [1.27, H + 0.53], [1.27, hi - 0.02]], 'darkSteel', 32)), e(0.12), o);
  api.part('4', fondre(tour([[1.27, B], [2.55, B], [2.55, B + 0.245], [1.27, B + 0.245], [1.27, B]], 'brass', 32)), e(-0.04), o);
  api.part('5', fondre(tour([[1.27, hi - 0.19], [2.5, hi - 0.19], [2.5, hi], [1.27, hi], [1.27, hi - 0.19]], 'brass', 32)), e(0.08), o);
  // Rotule : bague extérieure fendue et gorge de graissage, noix sphérique dépassant de part et d'autre.
  api.part('6', fondre(tour([[1.66, mid - 0.86], [1.97, mid - 0.86], [1.97, mid - 0.12], [1.9, mid - 0.08], [1.9, mid + 0.08], [1.97, mid + 0.12], [1.97, mid + 0.86], [1.66, mid + 0.86], [1.74, mid], [1.66, mid - 0.86]], 'steel', 32),
    tour([[1.26, mid - hb], [1.5, mid - hb], [1.62, mid - 0.6], [1.7, mid], [1.62, mid + 0.6], [1.5, mid + hb], [1.26, mid + hb], [1.26, mid - hb]], 'chrome', 32)), e(0.02), o);
  api.part('7', fondre(T(S.nut(2.95 * PO, 1.15 * PO, 'zinc'), [0, RAIL + s * p(H + 0.53 + 0.6), 0]), tour([[1.0, H + 1.6], [1.46, H + 1.6], [1.46, H + 2.15], [1.36, H + 2.28], [1.05, H + 2.28], [1.0, H + 1.6]], 'zinc', 28)), e(0.3), o);
  const z = graisseurCoude(); if (!haut) z.rotation.x = 0; else z.rotation.x = PI;
  api.part('8', T(G(z), [0, RAIL + s * p(bi - 0.98), 0]), e(-0.26), o);
}
export function P197(api) { etage(api, true); etage(api, false); return { view: { dir: [0.9, 0.35, 0.7] } }; }

// ---------------------------------------------------------------- P199 : goupille en position de route, sur le réservoir
/** Trou de la goupille dans la tôle du haut du réservoir (détail A de la page 174), repère de P028 : x, z. */
export const RANGEMENT = { x: p(-10), z: p(21.2), yHaut: 1.045 };
const DEC = 0.26; // repère propre des assemblages arrière (guide)
/** Goupille d'arrêt à anneau, le long de −Y sous sa tête. */
const arretoir = () => copie('arretoir', () => fondre(tourne([[0, -0.052], [0.0042, -0.049], [0.0055, -0.044], [0.0055, 0], [0.009, 0], [0.009, 0.007], [0.0075, 0.009], [0.004, 0.01], [0.004, 0.02], [0, 0.0205]], 'zinc', 'y', null, 18),
  T(S.torus(0.0145, 0.0016, 'zinc', { axis: 'z' }), [0, 0.029, 0])));
export function P199(api) {
  const { x, z, yHaut: h } = RANGEMENT, X = x - DEC, r = 1.5 * PO, L = 0.665;
  // Axe plein de 3 po, collet, poignée plate debout de 6 po percée pour l'arrêtoir.
  const poignee = T(S.extrude([[-0.076, 0], [0.076, 0], [0.076, 0.022], [0.05, 0.062], [-0.05, 0.062], [-0.076, 0.022]], 0.0095, C.rouge, { holes: [[[-0.036, 0.024], [0.036, 0.024], [0.03, 0.047], [-0.03, 0.047]]] }), [X, h + 0.0127, z], [0, PI / 2, 0]);
  api.part('1', fondre(tourne([[0, h - L], [r - 0.006, h - L], [r, h - L + 0.008], [r, h + 0.0005]], 'steel', 'y', [X, 0, z], 36),
    T(G(enPlan([[-2.05, -2, 0.7], [1, -2, 1], [3.6, -0.7, 0.7], [3.6, 0.7, 0.7], [1, 2, 1], [-2.05, 2, 0.7]], 0, 0.5, C.rouge, [[2.86, 0, 0.27]])), [X, h, z]),
    poignee, T(S.weldRing(r + 0.002, 0.006, C.rouge), [X, h - 0.001, z])), [0, 0.35, 0]);
  api.part('2', T(G(arretoir()), [X + 2.86 * PO, h + 0.0127, z], [0, 0.5, 0]), [0.05, 0.2, 0]);
  // Second arrêtoir : dans son petit trou, près du trou de blocage de la chape avant.
  api.part('2', T(G(arretoir()), [p(2.1) - DEC, RAIL + p(CHAPES[0][1]), p(7.9)], [0, -0.6, 0]), [0.1, 0.2, 0], { noLabel: true });
  return { view: { dir: [0.8, 0.5, 0.9] } };
}

// ---------------------------------------------------------------- P201 : graissage centralisé des axes du cadre arrière
const R14 = 0.0068; // boyau 1/4 po
/** brancher() des raccords communs, avec une gaine à pas plus long : ces boyaux font 1 à 1,5 m pour 14 mm de diamètre. */
function brancher(A, B, r, { raccordA, raccordB, circuit: [id, nom, de, vers], radial, ...o }) {
  const a = raccord(A, r, raccordA), b = raccord(B, r, raccordB), m = gaine(corde(a, b, r, o), r, 'hose', { radial, pas: 4.5 });
  Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers });
  return G(m, a.objet, b.objet);
}
/** Raccord droit mâle-mâle posé en q (bossage, six-pans, cône JIC) ; rend l'objet et la prise du bout mâle. */
export function maleDroit(q, r = R14, L = 3.4, m = 'zinc') {
  const o = fondre(tourne([[r * 0.95, 0], [r * 0.95, r * 0.4], [0, r * 0.4]], m, 'y', null, 14), T(SL.nut(r * 2.4, r * 1.1, m), [0, r * 0.95, 0]), tourne([[r * 0.92, r * 1.4], [r * 0.92, r * (L - 0.45)], [r * 0.6, r * L], [r * 0.42, r * L], [r * 0.42, r * (L - 0.6)], [0, r * (L - 0.6)]], m, 'y', null, 14));
  o.position.copy(q.p); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d);
  // Le raccord commun recouvre le filet : la prise est donnée au pied du cône fileté.
  return { objet: G(o), q: prise(q.p.clone().addScaledVector(q.d, r * (L - 1.5)).toArray(), q.d.toArray()) };
}
/** Raccord coudé à 90° : pied en q, bout mâle vers w. */
export function maleCoude(q, w, r = R14, m = 'zinc') {
  const W = new THREE.Vector3(...w).normalize(), c = q.p.clone().addScaledVector(q.d, r * 2.35);
  const pied = fondre(T(S.nut(r * 2.2, r * 1.1, m), [0, r * 0.55, 0]), tourne([[r * 0.95, r], [r * 0.95, r * 2.4], [0, r * 2.4]], m, 'y', null, 14));
  pied.position.copy(q.p); pied.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d);
  const corps = G(S.box(r * 2.1, r * 2.1, r * 2.1, m, { r: r * 0.25 })); corps.position.copy(c); corps.quaternion.copy(pied.quaternion);
  const b = maleDroit(prise(c.clone().addScaledVector(W, r * 0.95).toArray(), W.toArray()), r, 3, m);
  return { objet: G(pied, corps, b.objet), q: b.q };
}
/** Têtes des axes à graisser (repère de P028) : dessus des axes arrière de direction, bout intérieur des axes d'oscillation. */
export const POINTS = {
  dirG: prise([p(OEIL_AR[0]), RAIL + p(-4.78) + 0.0127, -p(OEIL_AR[2])], [0, 1, 0]),
  dirD: prise([p(OEIL_AR[0]), RAIL + p(-4.78) + 0.0127, p(OEIL_AR[2])], [0, 1, 0]),
  oscAV: prise([p(ESS + 9.8), RAIL + p(AXE_OSC), 0], [-1, 0, 0]),
  oscAR: prise([p(ESS - 9.8), RAIL + p(AXE_OSC), 0], [1, 0, 0]),
};
/** Petites pièces (6 à 16 mm) : facettes comptées, la feuille entre telle quelle dans la machine. */
export function P201(api) { const q = S.setQuality(0.6); try { return graissage(api); } finally { S.setQuality(q); } }
function graissage(api) {
  const xF = -8.35, zF = zFlanc(xF), n = [Math.sin(FLANC.angle), 0, Math.cos(FLANC.angle)]; // flanc gauche : normale intérieure vers +z
  const pt = (y, d) => [p(xF) + n[0] * d, RAIL + p(y), -p(zF) + n[2] * d];
  const Y4 = [10.7, 9.25, 7.8, 6.35], dep = [];
  Y4.forEach((y, i) => {
    const f = maleDroit(prise(pt(y, p(0.5)), n), R14, 3.4);
    const tige = S.rod(pt(y, -0.0165), pt(y, p(0.5)), 0.0056, 'zinc', 12);
    api.part('1', fondre(f.objet, tige), [0, 0, 0.12], { noLabel: i > 0 }); dep.push(f.q);
    const z = graisseur(); z.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-n[0], 0, -n[2]));
    api.part('3', T(G(fondre(z, G(T(S.nut(0.0165, 0.004, 'zinc'), null)).rotateX(PI / 2))), pt(y, -0.0165)), [0, 0, -0.12], { noLabel: i > 0 });
  });
  const bouts = [maleCoude(POINTS.dirG, [0.75, 0, 0.66]), maleCoude(POINTS.dirD, [-0.3, 0, -0.95]), maleCoude(POINTS.oscAR, [0, 1, -0.0001]), maleCoude(POINTS.oscAV, [0, 1, -0.0001])];
  bouts.forEach((b, i) => api.part('2', fondre(b.objet), [0, 0.1, 0], { noLabel: i > 0 }));
  const P = ([x, y, z]) => [p(x), RAIL + p(y), p(z)], opt = { raccordA: { adapt: false }, raccordB: { adapt: false }, sol: 0, radial: 6 };
  const voute = [[p(ESS - 8.6), p(ESS + 8.6), 0.4, RAIL + p(-2.9), -0.6, 0.6]]; // dessus du caisson d'essieu
  const pont = [[p(-96), p(-46.2), RAIL - 0.007, RAIL + p(0.32), -0.57, -p(10.4)]];
  const y4 = [RAIL + p(3.45), RAIL + p(4.25)], tole = [[p(-29.6), p(-9), ...y4, -0.46, -p(10.05)], ...[0, 1, 2, 3].map((i) => [p(-16.8 + i * 1.9), p(-8.3), ...y4, -0.46, -p(8.95 - i * 1.16)])]; // tôle du haut
  const ame = [p(ESS + 2.05), etire(-43.4) * PO + 0.006, RAIL + p(0.3), RAIL + p(7.6), -p(16.1), -p(15.4)]; // âme intérieure du longeron, devant la porte
  const joue = [p(-40.3), p(-38.3), RAIL + p(-4), RAIL + p(8), -0.6, -p(12.95)]; // tôle de la chape du vérin et départ du voile
  const flanc = [p(-98), p(-41.6), RAIL - 0.4, RAIL + 0.2, -p(22.4), -p(21.6)];
  api.part('7', brancher(dep[3], bouts[0].q, R14, { ...opt, via: [[-9.8, 5.2, -11.8], [-13, 4.7, -8.2], [-17.5, 3.6, -8.6], [-22, 1.2, -9.4], [-27, -2, -12]].map(P), boites: tole, mou: 1.02, circuit: ['graisse', 'Graissage des axes', 'Raccord du flanc', 'Axe arrière du vérin gauche'] }), [0, 0.12, 0.05]);
  const collier = [p(ESS + 20.3), RAIL + p(-1.8) + 0.0105, 0.017];
  api.part('10', brancher(dep[2], bouts[1].q, R14, { ...opt, via: [[-9.8, 5.8, -11.4], [-13, 4.8, -7.9], [-17, 3.6, -7.6], [-26, 1.4, -5], [-38, -1, -1.6]].map(P).concat([collier], [[-36, -1.3, 4.5], [-32.5, -2.2, 10]].map(P)), colliers: [collier], boites: tole, mou: 1.01, circuit: ['graisse', 'Graissage des axes', 'Raccord du flanc', 'Axe arrière du vérin droit'] }), [0, 0.2, 0.1]);
  // Les deux longs boyaux passent sous la tôle du haut, entrent dans le longeron gauche (note du dessin) en s'appuyant sur le
  // bord du trou du voile, suivent le plancher du longeron et sortent par la porte ronde.
  const xt = etire(-43.4) + (-38.9 - etire(-43.4)) * 0.52;
  const trou = (d) => [p(xt - 0.35 - d), RAIL + p(3.02), p(-14.5 - d * 0.6)];
  const long = (dep, bout, d, fin, nom, ref) => {
    const t = trou(d), seuil = P([ESS + d * 3, 0.62, -15.7]), via = [...[[-9.8, 5.8, -12 + d], [-13.2, 4.8, -8.4 + d], [-17.5, 3.8, -9.2 + d], [-24, 3, -9.3 + d], [-32, 2.9, -10.4 + d], [-38.6, 3, -12.2 + d]].map(P), t, ...[[-44.6, 1.9, -17 + d], [-49, 0.7, -17.6 + d], [-55, 0.65, -17.8 + d], ...fin].map(P)];
    api.part(ref, brancher(dep, bout, R14, { ...opt, via, colliers: [t, seuil], mou: 1.008, boites: [...voute, ...pont, ...tole, ame, joue, flanc], circuit: ['graisse', 'Graissage des axes', 'Raccord du flanc', nom] }), [0, ref === '9' ? 0.28 : 0.36, 0]);
  };
  long(dep[1], bouts[3].q, 0.35, [[ESS + 3, 0.65, -17], [ESS + 1.05, 0.62, -15.7], [ESS + 1.9, 0.65, -13], [ESS + 5, 0.8, -8.5], [ESS + 8.2, 1.2, -2.2]], "Axe avant d'oscillation", '9');
  long(dep[0], bouts[2].q, -0.35, [[ESS + 1.5, 0.65, -17.4], [ESS - 1.05, 0.62, -15.7], [ESS - 1.9, 0.65, -13], [ESS - 5, 0.8, -8.5], [ESS - 8.2, 1.2, -2.2]], "Axe arrière d'oscillation", '8');
  // Collier en « P » vissé sur la patte du berceau.
  const [cx, cy, cz] = collier, yp = RAIL + p(-1.8);
  api.part('4', fondre(T(S.ring(0.0098, 0.0072, 0.013, 'zinc', { axis: 'x', seg: 20 }), [cx, cy, cz]), T(S.box(0.013, 0.0024, 0.03, 'zinc'), [cx, yp + 0.0012, 0.0045])), [0.05, 0.04, 0]);
  api.part('6', T(S.washer(0.0082, 0.005, 0.0022, 'zinc'), [cx, yp + 0.0035, -0.0015]), [0.05, 0.08, 0]);
  api.part('5', T(S.bolt(0.0095, 0.019, 'zinc'), [cx, yp + 0.0046, -0.0015]), [0.05, 0.12, 0]);
  return { view: { dir: [0.8, 0.7, 0.55] } };
}
