// Structure de la 6200 dans le repère de la machine (P01) : châssis, cadre avant incliné, glissière du mât, stabilisateurs.
// Cotes de forme mesurées au modèle SolidWorks CUBEX6200 REF (aucune surface reprise) ; stabilisateurs et rails d'après photos.
import { S, G, T, P, rad, fondre, rr, arc, conge, bloc, hss, pliage, tuyau, tourne } from '../cubex-mri-5200/outils.js';
import { prise } from '../_commun/raccords.js';
import { BAS, POSES, cordon, soud, tz, tx, ty, vis } from './commun6200.js';
import { TROUS_FIXATION } from './plaque.js';

const m = 'red';
/** Objet dessiné depuis le dessous du châssis, relevé à la garde au sol. */
const leve = (o) => T(G(o), [0, BAS, 0]);
const TRAV = [0.7015, 1.1915, 1.6735, 2.4885];        // axes des barres sous la plaque
const TB = [1.08, 1.846, 2.612];                       // tubes du fond

// ============================================================ 1 : châssis
function flanc(s) {
  const enc = TRAV.flatMap((x) => [[x - 0.0263, 0.645], [x - 0.0263, 0.5935], [x + 0.0263, 0.5935], [x + 0.0263, 0.645]]);
  const fond = [...TB].reverse().flatMap((x) => [[x + 0.0385, 0], [x + 0.0385, 0.0515], [x - 0.0385, 0.0515], [x - 0.0385, 0]]);
  const c = conge([[-0.226, 0.645], ...enc, [2.548, 0.645, 0.045], [2.665, 0.852], [2.755, 0.803], [2.804, 0.893], [3.227, 0.662], [3.178, 0.573], [3.268, 0.524], [2.9825, 0, 0.15], ...fond, [0.885, 0, 0.04], [-0.052, 0.215, 0.025], [-0.08, 0.232, 0.018], [-0.08, 0.302, 0.012], [-0.226, 0.302, 0.014]], 0, 7);
  return tz(c, 0.019, m, { z: s * 0.4857, trous: [[0.883, 0.2, 0.1395], [2.942, 0.644, 0.1335], [-0.042, 0.251, 0.0128]] });
}
export function chassis() {
  const g = G(), trav = (x, y, w, h, z = 0.476, o = {}) => hss([x, y, -z], [x, y, z], w, h, m, { creux: true, t: 0.0064, ...o });
  const Z = [1, -1];
  for (const s of Z) {
    g.add(flanc(s));
    const zx = s * 0.4952, ax = s > 0 ? 'z' : '-z';
    // portes de visite de 3/4 po, demi-lune de renfort au barbotin
    for (const [x0, b] of [[1.383, [[-0.205, 0.0445], [-0.205, -0.0755], [0, -0.1265], [0.201, -0.1265], [0.201, 0.1275], [0, 0.1275], [-0.205, 0.1275]]], [2.3445, [[-0.2015, 0.1275], [0.0015, 0.1275], [0.2055, 0.1275], [0.2055, -0.0755], [0.0015, -0.1265], [-0.2015, -0.1265]]]]) {
      g.add(T(tz(rr(0.457, 0.305, 0.022, 5), 0.019, m), [x0, 0.1585, zx + s * 0.0095]), T(G(vis(b.filter((_, i) => i || x0 > 2).map(([a, h]) => [a, h, 0]), 0.0127, { axis: ax })), [x0, 0.1585, zx + s * 0.019]));
      g.add(T(tz(rr(0.459, 0.307, 0.022, 4), 0.0016, 'rubber'), [x0, 0.1585, zx + s * 0.0006]));
    }
    const lune = [...arc(0.883, 0.2, 0.193, 123, 237, 18), ...arc(0.883, 0.2, 0.1455, 237, 123, 18)];
    g.add(tz(conge(lune.map((p, i) => [...p, [0, 18, 19, 37].includes(i) ? 0.008 : 0]), 0, 3), 0.019, m, { z: zx + s * 0.0095 }), P(vis([[0.766, 0.083, 0], [0.7175, 0.2, 0], [0.766, 0.317, 0]], 0.0127, { axis: ax }), [0, 0, zx + s * 0.019]));
    g.add(tz([...arc(0.883, 0.2, 0.1445, 110, 250, 20), ...arc(0.883, 0.2, 0.1395, 250, 110, 20)], 0.028, m, { z: s * 0.489 }));
    // cordons au passage des tubes du fond
    for (const x of TB) g.add(soud([[x - 0.0385, 0.052, zx], [x + 0.0385, 0.052, zx]], 0.007));
    for (const x of TRAV) g.add(soud([[x - 0.026, 0.593, zx], [x + 0.026, 0.593, zx]], 0.006));
    // goussets triangulaires des tubes du fond
    for (const x of TB) g.add(tx([[s * 0.476, 0.05], [s * 0.476, 0.165], [s * 0.298, 0.05]], 0.0064, m, { x }), soud([[x + 0.004, 0.0515, s * 0.3], [x + 0.004, 0.0515, s * 0.474], [x + 0.004, 0.16, s * 0.4755]], 0.0055));
    // guides de boyaux en tige ronde : boucles soudées aux flancs, crochets de la première barre
    for (const x of s > 0 ? [0.8865, 1.1915, 1.4965, 1.801, 2.1055] : [1.4965, 2.1055]) g.add(tuyau([[x, 0.588, s * 0.476], [x, 0.588, s * 0.398], [x, 0.452, s * 0.398], [x, 0.452, s * 0.476]], 0.0065, m, { rc: 0.022, radial: 10 }));
    for (const z of [0.197, 0.3875]) g.add(tuyau([[0.727, 0.602, s * z], [0.744, 0.602, s * z], [0.744, 0.514, s * z], [0.819, 0.514, s * z], [0.819, 0.595, s * z]], 0.0065, m, { rc: 0.016, radial: 10 }));
    g.add(tz(rr(0.05, 0.075, 0.004, 2), 0.0095, m, { z: 0 }).clone().translateX(0.455).translateY(0.372).translateZ(s * 0.44));
    g.add(tx([[s * 0.476, 0.345], [s * 0.402, 0.36], [s * 0.402, 0.385], [s * 0.476, 0.4]], 0.0095, m, { x: 0.468 }));
  }
  // barres 2 × 2 po affleurant les flancs, tubes 3 × 2 des bouts et du fond, percés pour les vis de la plaque
  for (const x of TRAV) g.add(trav(x, 0.6193, 0.051, 0.051, 0.495));
  for (const x of TB) g.add(trav(x, 0.0255, 0.076, 0.051, 0.495));
  g.add(trav(0.054, 0.3655, 0.076, 0.051), trav(0.1555, 0.607, 0.051, 0.076), trav(0.5235, 0.607, 0.051, 0.076), trav(0.093, 0.607, 0.074, 0.076, 0.343), trav(0.461, 0.607, 0.074, 0.076, 0.343));
  g.add(T(hss([0, 0, -0.476], [0, 0, 0.476], 0.076, 0.051, m, { creux: true }), [0.604, 0.0965, 0], [0, 0, rad(-14)]));
  for (const s of Z) for (const [x, y, a, b] of [[0.1555, 0.607, 0.026, 0.038], [0.5235, 0.607, 0.026, 0.038], [0.054, 0.3655, 0.038, 0.026]]) g.add(soud([[x - a, y - b, s * 0.4745], [x + a, y - b, s * 0.4745]], 0.007), soud([[x - a, y - b, s * 0.4745], [x - a, y + b, s * 0.4745]], 0.007), soud([[x + a, y - b, s * 0.4745], [x + a, y + b, s * 0.4745]], 0.007));
  // croisillons du fond : deux X en tube carré de 2 po
  for (const [a, b] of [[1.118, 1.808], [1.884, 2.574]]) {
    const xm = (a + b) / 2, t = (p, q) => hss(p, q, 0.05, 0.05, m, { t: 0.0064 });
    g.add(t([a - 0.004, 0.0258, -0.435], [b + 0.004, 0.0258, 0.435]));
    g.add(t([a - 0.004, 0.0256, 0.435], [xm - 0.02, 0.0256, 0.022]), t([xm + 0.02, 0.0256, -0.022], [b + 0.004, 0.0256, -0.435]));
    for (const s of Z) g.add(soud([[xm - s * 0.056, 0.0515, s * 0.012], [xm - s * 0.013, 0.0515, s * 0.054]], 0.007), soud([[a + 0.001, 0.0515, s * 0.47], [a + 0.001, 0.0515, s * 0.4]], 0.007), soud([[b - 0.001, 0.0515, s * 0.47], [b - 0.001, 0.0515, s * 0.4]], 0.007));
  }
  g.add(P(S.shell(0.028, 0.0135, 0.052, m, { seg: 28 }), [2.012, 0.077, -0.258]));
  // châssis bas du pivot : cadre ajouré et deux profils en oméga percés
  g.add(ty(rr(0.44, 0.27, 0.01, 3, 1.6875, 0.061), 0.0095, m, { y: 0.0565, trous: [rr(0.225, 0.21, 0.04, 6, 1.6875, 0.061)] }));
  for (const x of [1.516, 1.859]) {
    g.add(T(tz(pliage([[-0.049, 0.0565], [-0.049, 0.1485], [0.049, 0.1485], [0.049, 0.0565]], 0.0064, 0.01), 0.508, m), [x, 0, 0.061]));
    g.add(vis([[x, 0.1515, -0.153], [x, 0.1515, 0.286]], 0.0159), soud([[x - 0.053, 0.0535, -0.185], [x - 0.053, 0.0535, 0.308]], 0.007), soud([[x + 0.053, 0.0535, -0.185], [x + 0.053, 0.0535, 0.308]], 0.007));
  }
  // arceaux de protection suspendus aux barres
  for (const [x, z0, z1, zm] of [[1.1915, -0.366, -0.13, -0.248], [1.1915, 0.21, 0.381, null], [1.6735, -0.366, -0.116, -0.24], [1.6735, 0.32, 0.404, null], [2.4885, -0.088, 0.146, 0.029]]) {
    g.add(tuyau([[x, 0.597, z0], [x, 0.355, z0], [x, 0.355, z1], [x, 0.597, z1]], 0.0095, m, { rc: 0.03, radial: 12 }));
    if (zm != null) g.add(S.rod([x, 0.357, zm], [x, 0.597, zm], 0.0065, m, 10));
  }
  for (const x of [0.1555, 0.5235]) g.add(tuyau([[x, 0.572, -0.334], [x, 0.49, -0.334], [x, 0.49, -0.478]], 0.0065, m, { rc: 0.022, radial: 10 }));
  // passe-tôle du flanc +Z, petite patte percée, prise de graissage centralisée sur le tube arrière
  g.add(P(S.shell(0.0155, 0.01, 0.036, m, { axis: 'z', seg: 24 }), [0.303, 0.4675, 0.4865]));
  g.add(ty(conge([[0.034, 0.372], [0.034, 0.436], [0.0, 0.436], [-0.03, 0.418, 0.015], [-0.03, 0.39, 0.015], [0.0, 0.372]], 0, 5), 0.0064, m, { y: 0.394, trous: [[-0.008, 0.404, 0.0085]] }));
  g.add(bloc(0.032, 0.076, 0.391, 0.401, 0.189, 0.33, m, 0.002), T(S.box(0.044, 0.044, 0.112, 'castAlu', { r: 0.003 }), [0.054, 0.423, 0.2595]), ...[0.222, 0.247, 0.272, 0.297].map((z) => G(T(S.nut(0.014, 0.01, 'zinc', { axis: '-x' }), [0.027, 0.423, z]), T(S.cyl(0.0035, 0.012, 'zinc', { axis: 'x', seg: 10 }), [0.018, 0.423, z]))), vis([[0.054, 0.445, 0.215], [0.054, 0.445, 0.304]], 0.0079));
  const o = leve(g);
  // vis de 1 po de la plaque principale (trous de 1 1/8 po), têtes sur la plaque
  const [px, py, pz] = POSES.P03.pos;
  o.add(vis(TROUS_FIXATION.map(([x, z]) => [px + x, py - 0.0005 - BAS, pz + z]), 0.0254, { len: 0.03 }));
  return fondre(o);
}

// ============================================================ 5 : cadre avant incliné
const PEN = rad(-28.36), O = [2.709, 0.932];
/** Repère du cadre : u descend la pente vers l'avant, n sort perpendiculairement. */
export const duCadre = (u, n, z = 0) => [O[0] + u * Math.cos(PEN) - n * Math.sin(PEN), O[1] + u * Math.sin(PEN) + n * Math.cos(PEN) + BAS, z];
const pente = (o) => T(G(o), [O[0], O[1] + BAS, 0], [0, 0, PEN]);
const LU = 0.684, NB = [-0.785, -0.608, -0.405, -0.203, 0, 0.203, 0.405, 0.608, 0.785];
export function cadreAvant() {
  const g = G(), hz = 0.838;
  // longerons en U de 3/8 po, ouverts vers l'intérieur ; bouts en U ; croix découpée dans la tôle du dessus
  for (const k of [0, 1]) {
    const u = (x) => (k ? LU - x : x);
    g.add(tz(pliage([[u(0.1), -0.0048], [u(0.0048), -0.0048], [u(0.0048), -0.078], [u(0.1), -0.078]], 0.0095, 0.016), 2 * hz, m));
    // coulisseau : fourrure, bande d'usure et lame de retenue boulonnées (seul le jeu intérieur reste libre)
    const pile = (u0, u1, n0, n1, mat) => T(ty(rr(Math.abs(u1 - u0), 2 * 0.835, 0.002, 1), n1 - n0, mat), [(u(u0) + u(u1)) / 2, (n0 + n1) / 2, 0]);
    g.add(pile(0, 0.1, 0.0002, 0.01, m), pile(0, 0.05, 0.01, 0.045, m), pile(0, 0.0755, 0.0452, 0.058, m), pile(0.0535, 0.099, 0.0101, 0.0165, 'steel'));
    g.add(vis(NB.map((z) => [u(0.024), 0.0578, z]), 0.0159), vis(NB.map((z) => [u(0.055), -0.0828, z]), 0.0127, { axis: '-y' }));
    g.add(soud([[u(-0.0005), 0.0008, -0.83], [u(-0.0005), 0.0008, 0.83]], 0.007), soud([[u(0.1005), 0.0008, -0.83], [u(0.1005), 0.0008, 0.83]], 0.006));
    // goussets vers les flancs du châssis
    for (const s of [1, -1]) for (const [a, b] of [[0.378, 0.476], [0.594, 0.495]]) g.add(ty([[u(0.03), s * a], [u(0.03), s * b], [u(0.19), s * b]], 0.0095, m, { y: -0.053 }), soud([[u(0.1), -0.047, s * b], [u(0.186), -0.047, s * b]], 0.006));
  }
  for (const s of [1, -1]) {
    g.add(tx(pliage([[s * (hz - 0.105), -0.0048], [s * (hz - 0.0048), -0.0048], [s * (hz - 0.0048), -0.078], [s * (hz - 0.105), -0.078]], 0.0095, 0.016), LU - 0.012, m, { x: LU / 2 }));
    g.add(soud([[0.006, -0.0002, s * (hz - 0.1)], [0.1, -0.0002, s * (hz - 0.006)]], 0.006), soud([[LU - 0.006, -0.0002, s * (hz - 0.1)], [LU - 0.1, -0.0002, s * (hz - 0.006)]], 0.006));
    // joues de 5/8 po fendues pour les bouts de tige du vérin de translation, voiles pliés
    g.add(tz(conge([[0.249, -0.022, 0.012], [0.44, -0.022, 0.012], [0.44, -0.191, 0.012], [0.3585, -0.191, 0.008], [0.3585, -0.137, 0.0149], [0.3285, -0.137, 0.0149], [0.3285, -0.191, 0.008], [0.249, -0.191, 0.012]], 0, 6), 0.0159, m, { z: s * (hz + 0.0079) }));
    for (const u of [0.254, 0.435]) g.add(tx([[s * (hz + 0.012), -0.083], [s * (hz + 0.012), -0.186], [s * (hz - 0.02), -0.186], [s * (hz - 0.105), -0.083]], 0.0095, m, { x: u }), soud([[u, -0.0835, s * (hz - 0.1)], [u, -0.0835, s * (hz - 0.004)]], 0.007));
    g.add(soud([[0.26, -0.0205, s * (hz + 0.001)], [0.43, -0.0205, s * (hz + 0.001)]], 0.008));
  }
  const X = conge([[0.1, -0.733], [0.115, -0.733, 0.01], [LU / 2, -0.115, 0.05], [LU - 0.115, -0.733, 0.01], [LU - 0.1, -0.733], [LU - 0.1, -0.61], [LU / 2 + 0.03, 0, 0.08], [LU - 0.1, 0.61], [LU - 0.1, 0.733], [LU - 0.115, 0.733, 0.01], [LU / 2, 0.115, 0.05], [0.115, 0.733, 0.01], [0.1, 0.733], [0.1, 0.61], [LU / 2 - 0.03, 0, 0.08], [0.1, -0.61]], 0, 6);
  g.add(ty(X, 0.0095, m, { y: -0.0049 }));
  const o = G(pente(g));
  // tube 3 × 2 bas entre les flancs
  o.add(T(hss([0, 0, -0.476], [0, 0, 0.476], 0.076, 0.051, m, { creux: true }), [2.946, 0.061 + BAS, 0], [0, 0, rad(28.4)]));
  return fondre(o);
}

// ============================================================ 15 : glissière du mât
const RH = [3.382, 1.0], RB = [3.382, 0.672], CY = duCadre(0.3435, -0.137), ZB = 0.41;
/** Orifices du vérin de translation, vers l'arrière et le haut. */
const dirV = [-Math.cos(rad(40)), Math.sin(rad(40)), 0];
const portV = (z) => [CY[0] + dirV[0] * 0.0725, CY[1] + dirV[1] * 0.0725, z];
export const GLISSIERE = { gauche: prise(portV(ZB), dirV), droite: prise(portV(-ZB), dirV) };
export const RAILS = { haut: RH, bas: RB, rayon: 0.0225, face: 3.426 };
export function glissiere() {
  const g = G(), zj = 0.6455;
  // chariot : plaque de 1 po prise sous les lames de retenue du cadre
  const char = G(ty(rr(LU - 0.108, 1.31, 0.006, 3, LU / 2, 0), 0.0254, m, { y: 0.0302, trous: [rr(0.3, 0.42, 0.04, 6, LU / 2, 0.36), rr(0.3, 0.42, 0.04, 6, LU / 2, -0.36)] }));
  // tirant vers le vérin, au milieu du cadre
  g.add(pente(char));
  for (const s of [1, -1]) {
    // joues du cadre rouge qui porte les deux rails
    const a = duCadre(0.2, 0.0432), b = duCadre(0.598, 0.0432), c = duCadre(0.6, 0.0625), d = duCadre(0.69, 0.0625);
    const z = s * zj;
    g.add(tz(conge([[a[0], a[1]], [b[0], b[1]], [c[0], c[1], 0.004], [d[0], d[1], 0.02], [3.352, 0.62, 0.02], [3.412, 0.62, 0.02], [3.412, 1.04, 0.022], [3.3, 1.055, 0.03], [3.03, 1.055, 0.05]], 0, 5), 0.0191, m, { z, trous: [[...RH, 0.0232], [...RB, 0.0232], [3.17, 0.955, 0.034]] }));
    g.add(soud([[a[0], a[1] + 0.001, z - s * 0.0105], [b[0], b[1] + 0.001, z - s * 0.0105]], 0.009));
    // paliers des rails, vis d'arrêt
    for (const [x, y] of [RH, RB]) g.add(T(S.ring(0.036, 0.0228, 0.026, m, { axis: 'z', seg: 36 }), [x, y, z - s * 0.0215]), T(cordon(0.037, 0.006, m, 'z'), [x, y, z - s * 0.0105]), T(S.ring(0.034, 0.0225, 0.011, 'steel', { axis: 'z', seg: 32 }), [x, y, s * 0.6605]), vis([[x - 0.036, y, z - s * 0.0215]], 0.0079, { axis: '-x', rondelle: false }));
  }
  for (const [x, y] of [RH, RB]) g.add(T(S.cyl(0.0225, 1.33, 'chrome', { axis: 'z', seg: 36 }), [x, y, 0]));
  // entretoise haute du cadre, tube carré
  g.add(hss([3.075, 1.018, -zj + 0.0096], [3.075, 1.018, zj - 0.0096], 0.051, 0.051, m));
  // quatre patins à coussinet de bronze, fendus et vissés, réunis deux à deux par une platine
  for (const s of [1, -1]) {
    const z = s * 0.335;
    for (const [x, y] of [RH, RB]) {
      g.add(tz(rr(0.079, 0.08, 0.008, 4, x + 0.0005, y), 0.118, 'black', { z, trous: [[x, y, 0.0285]] }), T(S.ring(0.0285, 0.0228, 0.126, 'brass', { axis: 'z', seg: 36 }), [x, y, z]), T(S.ring(0.0275, 0.0227, 0.006, 'rubber', { axis: 'z', seg: 32 }), [x, y, z + 0.0625]), T(S.ring(0.0275, 0.0227, 0.006, 'rubber', { axis: 'z', seg: 32 }), [x, y, z - 0.0625]));
      g.add(T(S.nut(0.0095, 0.007, 'zinc', { axis: 'y' }), [x, y + 0.0435, z]), T(S.ball(0.0032, 'zinc'), [x, y + 0.049, z]));
      g.add(vis([[x - 0.0395, y + 0.026, z + 0.04], [x - 0.0395, y - 0.026, z + 0.04], [x - 0.0395, y + 0.026, z - 0.04], [x - 0.0395, y - 0.026, z - 0.04]], 0.0095, { axis: '-x' }));
    }
    g.add(tx(rr(0.1, RH[1] - RB[1] - 0.078, 0.004, 2, z, (RH[1] + RB[1]) / 2), 0.0159, 'black', { x: 3.414 }));
  }
  // vérin de translation traversant (724 mm de course), tige tenue par les joues du cadre avant
  const v = G(S.shell(0.0445, 0.036, 2 * ZB + 0.1, m, { axis: 'z', seg: 36 }), ...[1, -1].map((s) => G(T(S.ring(0.051, 0.0212, 0.045, m, { axis: 'z', seg: 36 }), [0, 0, s * (ZB + 0.03)]), T(S.ring(0.029, 0.0206, 0.006, 'rubber', { axis: 'z' }), [0, 0, s * (ZB + 0.055)]))),
    S.cyl(0.0205, 1.67, 'chrome', { axis: 'z', seg: 28 }), ...[1, -1].map((s) => G(T(S.cyl(0.0142, 0.075, 'steel', { axis: 'z', seg: 18 }), [0, 0, s * 0.866]), T(S.ring(0.031, 0.0146, 0.005, 'zinc', { axis: 'z' }), [0, 0, s * 0.8565]), T(S.nut(0.041, 0.024, 'zinc', { axis: 'z' }), [0, 0, s * 0.871]))));
  g.add(T(v, CY));
  for (const s of [1, -1]) { const p = portV(s * ZB); g.add(S.rod([CY[0] + dirV[0] * 0.042, CY[1] + dirV[1] * 0.042, p[2]], p, 0.0165, m, 20)); }
  // tirant : collier au milieu du fût, voile soudé sous le chariot (dans l'ouverture de la croix)
  g.add(T(S.ring(0.058, 0.0446, 0.05, m, { axis: 'z', seg: 36 }), CY), pente(tz([[0.27, 0.0178], [0.33, 0.0178], [0.33, -0.085], [0.3, -0.105]], 0.019, m, { z: 0.0 }).clone().translateZ(0.13)), T(S.ring(0.058, 0.0446, 0.04, m, { axis: 'z', seg: 36 }), [CY[0], CY[1], 0.13]));
  return fondre(g);
}

// ============================================================ 10 : quatre vérins stabilisateurs
const VERINS = {
  arriereG: { x: 0.39, z: 0.645, s: 1, y: 0.817, pied: 0.125 },
  arriereD: { x: 0.39, z: -0.645, s: -1, y: 0.817, pied: 0.125 },
  avantG: { x: 2.96, z: 1.035, s: 1, y: 0.937, pied: 0.098 },
  avantD: { x: 2.96, z: -1.035, s: -1, y: 0.937, pied: 0.098 },
};
export const ORIFICES_VERIN = Object.fromEntries(Object.entries(VERINS).map(([k, v]) => [k, { haut: [[v.x - 0.082, v.y - 0.075, v.z], [-1, 0, 0]], bas: [[v.x - 0.082, 0.33, v.z], [-1, 0, 0]] }]));
function stabilisateur(k) {
  const { x, z, s, y, pied } = VERINS[k], R = 0.057, yb = 0.262, g = G(), av = k.startsWith('avant');
  // fût rouge, collet et presse-étoupe, tige chromée, pied à rotule
  g.add(T(tourne([[0.034, yb - 0.004], [R * 0.86, yb - 0.004], [R * 0.9, yb], [R * 1.12, yb + 0.002], [R * 1.12, yb + 0.044], [R * 1.02, yb + 0.05], [R, yb + 0.052], [R, y - 0.03], [R * 1.05, y - 0.028], [R * 1.05, y - 0.004], [R * 0.98, y], [0, y]], m, 'y', undefined, 34), [x, 0, z]));
  g.add(T(S.ring(0.041, 0.0315, 0.008, 'rubber'), [x, yb - 0.006, z]), T(S.cyl(0.0315, 0.24, 'chrome', { seg: 34 }), [x, 0.175, z]), T(cordon(R + 0.001, 0.006, m), [x, y - 0.031, z]));
  g.add(T(tourne([[0, 0.005], [pied - 0.006, 0.005], [pied, 0.011], [pied, 0.021], [pied - 0.012, 0.027], [0.052, 0.034], [0.05, 0.062], [0.045, 0.068], [0, 0.068]], 'steel', 'y', undefined, 34), [x, 0, z]), T(S.torus(0.036, 0.007, 'rubber'), [x, 0.071, z]));
  g.add(vis(arc(0, 0, 0.041, 0, 270, 3).map(([a, b]) => [x + a, 0.066, z + b]), 0.0064, { rondelle: false, tete: 'socket' }));
  // orifices haut et bas, côté arrière
  for (const [[px, py]] of [ORIFICES_VERIN[k].haut, ORIFICES_VERIN[k].bas]) g.add(S.rod([x - R * 0.9, py, z], [px, py, z], 0.0145, m, 20), T(S.ring(0.0145, 0.0085, 0.001, 'steel', { axis: 'x' }), [px, py, z]), T(cordon(0.0158, 0.005, m, 'x'), [x - R * 0.965, py, z]));
  // capuchon à deux trous de clé, étiquette de mise en garde
  g.add(T(S.nut(0.022, 0.012, 'zinc'), [x, y + 0.004, z]));
  // attache : platine boulonnée et deux consoles soudées au fût
  const zp = av ? s * 0.854 : s * 0.4952, ep = 0.0159, ax = s > 0 ? 'z' : '-z', yA = av ? 0.71 : 0.3, yB = av ? 0.9 : 0.6;
  if (av) {
    // la platine épouse la joue fendue du cadre : quatre boulons de part et d'autre de la fente
    g.add(pente(tz(rr(0.215, 0.084, 0.008, 3, 0.3445, -0.066), ep, m, { z: zp + s * ep / 2 })), pente(G(vis([[0.257, -0.045], [0.432, -0.045], [0.257, -0.09], [0.432, -0.09]].map(([u, n]) => [u, n, zp + s * ep]), 0.0159, { axis: ax }))));
  } else {
    g.add(tz(rr(0.26, 0.36, 0.01, 3, 0.345, 0.4375), ep, m, { z: zp + s * ep / 2 }), vis([[0.238, 0.298], [0.238, 0.577], [0.447, 0.298], [0.447, 0.577]].map(([a, b]) => [a, b, zp + s * ep]), 0.0191, { axis: ax }));
  }
  const z0 = zp + s * ep, z1 = z - s * 0.012;
  const voile = (yv) => ty([[x - 0.062, z0], [x + 0.062, z0], [x + R + 0.006, z1], ...arc(x, z, R - 0.001, s > 0 ? 0 : 0, s > 0 ? -180 : 180, 14), [x - R - 0.006, z1]], 0.0127, m, { y: yv });
  const ys = av ? [0.755, 0.845] : [yA + 0.045, (yA + yB) / 2 + 0.01, yB - 0.02];
  for (const yv of ys) g.add(voile(yv), soud([[x - 0.06, yv + 0.0075, z0 + s * 0.002], [x + 0.06, yv + 0.0075, z0 + s * 0.002]], 0.007), soud(arc(x, z, R + 0.002, s > 0 ? -170 : 10, s > 0 ? -10 : 170, 12).map(([a, b]) => [a, yv + 0.0075, b]), 0.007));
  g.add(tx([[z0, ys[0]], [z0, ys[ys.length - 1]], [z - s * (R - 0.002), ys[ys.length - 1]], [z - s * (R - 0.002), ys[0]]], 0.0127, m, { x }));
  return fondre(g);
}
/** Les quatre stabilisateurs, dans l'ordre arrière gauche (+Z), arrière droit, avant gauche, avant droit. */
export const stabilisateurs = () => Object.keys(VERINS).map(stabilisateur);
