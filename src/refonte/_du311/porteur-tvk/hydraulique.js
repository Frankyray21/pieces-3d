// Collecteurs de pression P346 et de retour P376, filtres haute pression P350 et P352, pompe de remplissage P354 et P356.
import { S, G, T, PI, X, Y, Z, bx, fondre, tole, hss, conge, rr, cylE, texte, J, droit, boutDroit, coudeJ, boutCoude, bouchon, bouchonNoye, te, boutTe, repere, pose, nez, PF, orifice, prise, prisePosee, poser, decale, boulons, rondelle, ecrouF, m4, soud } from './base.js';

const d2 = Math.SQRT1_2;
/** Raccord posé avec sa prise : f = 'droit' | 'coude' ; rend l'objet et inscrit le nez. */
export function poserR(api, ref, prises, nom, sorte, a, b, p, dir, sortie, ecl, angle = 90) {
  const M = repere(p, dir, sortie), o = sorte === 'coude' ? coudeJ(a, b, angle) : droit(a, b);
  api.part(ref, pose(G(o), M), ecl);
  const t = (angle * PI) / 180;
  const q = sorte === 'coude' ? nez(M, boutCoude(a, b, angle), [Math.sin(t), Math.cos(t), 0]) : nez(M, [0, boutDroit(a, b), 0], [0, 1, 0]);
  if (nom) prises[nom] = q;
  return q;
}
const blocAlu = (l, h, w, faces) => fondre(T(S.box(w, h, l, 'castAlu', { r: 0.0025 }), [0, h / 2, 0]), faces.map(([p, d, r]) => PF(orifice(r), p, d)));

// ------------------------------------------------------------ P346 : bloc de 2,75 × 2,75 × 5,5 po, long selon Z
// Origine : milieu du dessous du bloc. Bout gauche (-Z) et bout droit (+Z) : arrivée et départ de 1 po ; dessus et avant : 3/4 po.
export const P346 = (api, opts = {}) => {
  const h = 0.07, w = 0.066, l = 0.142, c = 0.033, a = l * 0.25, pr = {}, e = opts.ensemble;
  api.part('1', blocAlu(l, h, w, e ? [] : [[[0, h, -a], [0, 1, 0], J[12]], [[0, h, a], [0, 1, 0], J[12]], [[w / 2, c, -a], [1, 0, 0], J[12]], [[w / 2, c, a], [1, 0, 0], J[12]], [[-w / 2, c, -a], [-1, 0, 0], J[12]], [[-w / 2, c, a], [-1, 0, 0], J[12]], [[0, c, -l / 2], [0, 0, -1], J[16]], [[0, c, l / 2], [0, 0, 1], J[16]]]), [0, 0, 0]);
  poserR(api, '2', pr, 'P1', 'coude', 12, 12, [0, h, -a], [0, 1, 0], [d2, 0, -d2], [0, 0.12, -0.01]);
  poserR(api, '2', pr, 'P2', 'coude', 12, 12, [w / 2, c, -a], [1, 0, 0], [0, -0.35, -1], [0.13, 0, 0]);
  poserR(api, '3', pr, 'P3', 'coude', 16, 12, [0, c, -l / 2], [0, 0, -1], [1, 0, 0], [0, 0, -0.12]);
  poserR(api, '4', pr, 'P', 'droit', 16, 16, [0, c, l / 2], [0, 0, 1], null, [0, 0, 0.12]);
  [[[0, h, a], [0, 1, 0]], [[w / 2, c, a], [1, 0, 0]], [[-w / 2, c, a], [-1, 0, 0]], [[-w / 2, c, -a], [-1, 0, 0]]].forEach(([p, d], i) => api.part('5', PF(bouchon(12), p, d), d.map((v) => v * 0.11), { noLabel: i > 0 }));
  const b = [[0.02, h, 0], [-0.02, h, 0]];
  boulons(api, '6', b.map(([x, y, z]) => [x, y + 0.0016, z]), [0, 1, 0], 0.00635, 0.0826, [0, 0.16, 0], { e });
  boulons(api, '7', b, [0, 1, 0], 0, 0, [0, 0.12, 0], { e, fin: true, forme: rondelle(0.00635, 0.0016) });
  return { view: { dir: [1, 0.8, 1], prises: pr } };
};

// ------------------------------------------------------------ P376 : bloc de 3 × 3 × 6,5 po, long selon Z ; origine dessous
export const P376 = (api, opts = {}) => {
  const h = 0.076, w = 0.076, l = 0.165, c = 0.038, a = l * 0.23, pr = {}, e = opts.ensemble;
  api.part('1', blocAlu(l, h, w, e ? [] : [[[0, h, -a], [0, 1, 0], J[16]], [[0, h, a], [0, 1, 0], J[16]], [[w / 2, c, -a], [1, 0, 0], J[16]], [[w / 2, c, a], [1, 0, 0], J[16]], [[-w / 2, c, -a], [-1, 0, 0], J[16]], [[-w / 2, c, a], [-1, 0, 0], J[16]], [[0, c, -l / 2], [0, 0, -1], J[20]], [[0, c, l / 2], [0, 0, 1], J[20]]]), [0, 0, 0]);
  const reduc = (nom, q, ecl, i) => { const M = repere(q.p.clone().addScaledVector(q.d, -J[8] * 1.1), q.d); const r = J[8]; api.part('2', pose(G(fondre(S.nut(r * 2.4, r * 1.5, 'zinc', { pos: [0, r * 0.75, 0] }), T(G(droit(6, 6)), [0, r * 1.4, 0]))), M), ecl, { noLabel: i > 0 }); return nez(M, [0, r * 1.4 + boutDroit(6, 6), 0], [0, 1, 0]); };
  poserR(api, '9', pr, 'T', 'droit', 20, 20, [0, c, l / 2], [0, 0, 1], null, [0, 0, 0.13]);
  poserR(api, '6', pr, 'T1', 'coude', 20, 16, [0, c, -l / 2], [0, 0, -1], [1, 0, 0], [0, 0, -0.14]);
  const q4 = poserR(api, '4', pr, null, 'coude', 16, 8, [0, h, a], [0, 1, 0], [1, 0, 0.15], [0, 0.13, 0.01]);
  pr.T2 = reduc('T2', q4, [0.09, 0.13, 0.02], 0);
  poserR(api, '5', pr, 'T3', 'coude', 16, 12, [0, h, -a], [0, 1, 0], [d2, 0, -d2], [0, 0.13, -0.01]);
  poserR(api, '8', pr, 'T4', 'droit', 16, 12, [w / 2, c, a], [1, 0, 0], null, [0.12, 0, 0]);
  const q7 = poserR(api, '7', pr, null, 'droit', 16, 8, [w / 2, c, -a], [1, 0, 0], null, [0.12, 0, 0]);
  pr.T5 = reduc('T5', q7, [0.2, 0, 0], 1);
  const q7b = poserR(api, '7', pr, null, 'droit', 16, 8, [-w / 2, c, -a], [-1, 0, 0], null, [-0.12, 0, 0]);
  const r7 = reduc('T6', q7b, [-0.2, 0, 0], 2);
  { const M = repere(r7.p.clone().addScaledVector(r7.d, -J[6] * 1.1), r7.d, [0, 1, 0]); api.part('3', pose(te(6), M), [-0.28, 0, 0]); const b = boutTe(6); pr.T6 = nez(M, b.droit, [0, 1, 0]); pr.T7 = nez(M, b.cote, [1, 0, 0]); }
  api.part('10', PF(bouchon(16), [-w / 2, c, a], [-1, 0, 0]), [-0.12, 0, 0]);
  const b = [[0.024, h, 0], [-0.024, h, 0]];
  boulons(api, '11', b.map(([x, y, z]) => [x, y + 0.0016, z]), [0, 1, 0], 0.00635, 0.095, [0, 0.17, 0], { e });
  boulons(api, '12', b, [0, 1, 0], 0, 0, [0, 0.12, 0], { e, fin: true, forme: rondelle(0.00635, 0.0016) });
  return { view: { dir: [1, 0.8, 1], prises: pr } };
};

// ------------------------------------------------------------ P352 filtre haute pression Argo ; tête, cuve vissée dessous
// Origine : milieu de la face des deux bossages de fixation (vers -X), axe du filtre à x = 0,082 ; entrée -Z, sortie +Z.
const AX = 0.082, YP = 0.012;
export const PF352 = { entree: [AX, YP, -0.062], sortie: [AX, YP, 0.062] };
export const P352 = (api, opts = {}) => {
  const e = opts.ensemble, seg = e ? 28 : 48, L = (p) => T(G(p), [AX, 0, 0]);
  // Tête en fonte (non détaillée dans la liste) : corps à quatre pans creusés, dessus en relief, deux bossages taraudés
  const face = conge([[-0.044, -0.05, 0.014], [0.044, -0.05, 0.014], [0.05, -0.036, 0.012], [0.043, -0.02, 0.02], [0.043, 0.02, 0.02], [0.05, 0.036, 0.012], [0.044, 0.05, 0.014], [-0.044, 0.05, 0.014], [-0.05, 0.036, 0.012], [-0.043, 0.02, 0.02], [-0.043, -0.02, 0.02], [-0.05, -0.036, 0.012]], 0);
  api.add(L(fondre(
    T(S.extrude(face, 0.08, 'blackCast', { bevel: 0.004 }), [0, 0.012, 0], [PI / 2, 0, 0]),
    [-1, 1].map((s) => T(S.extrude(rr(0.074, 0.072, 0.012), 0.022, 'blackCast', { bevel: 0.003 }), [0, YP, s * 0.048])),
    T(S.extrude(conge([[-0.03, -0.034, 0.01], [0.03, -0.034, 0.01], [0.036, 0, 0.01], [0.03, 0.034, 0.01], [-0.03, 0.034, 0.01], [-0.036, 0, 0.01]], 0), 0.012, 'blackCast', { bevel: 0.003 }), [0, 0.061, 0], [PI / 2, 0, 0]),
    S.lathe([[0.043, -0.066], [0.06, -0.066], [0.0615, -0.06], [0.0615, -0.04], [0.056, -0.03], [0, -0.026], [0, -0.04], [0.043, -0.04], [0.043, -0.066]], 'blackCast', { seg }),
    [-1, 1].map((s) => [S.cyl(0.0125, 0.045, 'blackCast', { axis: 'x', seg: 18, pos: [-0.0595, 0.012, s * 0.03] }), S.cyl(0.0055, 0.001, 'black', { axis: 'x', seg: 12, pos: [-0.0822, 0.012, s * 0.03] })]),
    [-1, 1].map((s) => PF(orifice(J[20]), [0, YP, s * 0.0615], [0, 0, s])),
    S.nut(0.03, 0.006, 'blackCast', { pos: [0, 0.068, -0.02] }),
  )));
  api.part('1', L(S.lathe([[0, -0.294], [0.014, -0.294], [0.015, -0.286], [0.04, -0.283], [0.05, -0.274], [0.0535, -0.262], [0.0535, -0.098], [0.0515, -0.093], [0.0515, -0.087], [0.0535, -0.083], [0.0535, -0.07], ...(e ? [[0, -0.07]] : [[0.05, -0.066], [0.0425, -0.066], [0.0425, -0.034], [0.036, -0.034], [0.036, -0.268], [0, -0.272]])], 'blackCast', { seg })), [0, -0.33, 0]);
  if (!e) {
    api.part('2', L(S.ring(0.0428, 0.0385, 0.0018, 'plastic', { seg: 40, pos: [0, -0.052, 0] })), [0, -0.28, 0]);
    api.part('3', L(S.torus(0.0405, 0.002, 'rubber', { pos: [0, -0.0485, 0] })), [0, -0.23, 0]);
    const n = 60, pl = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 2 * PI, r = i % 2 ? 0.0315 : 0.0255; return [Math.cos(a) * r, Math.sin(a) * r]; });
    api.part('4', L(fondre(T(S.extrude(pl, 0.17, 'white'), [0, -0.155, 0], [PI / 2, 0, 0]), S.lathe([[0.016, -0.07], [0.034, -0.07], [0.034, -0.058], [0.028, -0.052], [0.02, -0.052], [0.02, -0.045], [0.016, -0.045], [0.016, -0.07]], 'zinc', { seg: 36 }), S.lathe([[0, -0.248], [0.034, -0.248], [0.034, -0.238], [0, -0.238]], 'zinc', { seg: 36 }))), [0.17, -0.14, 0]);
    api.part('6', L(S.torus(0.0095, 0.0013, 'rubber', { pos: [0, 0.072, -0.02] })), [0, 0.05, 0]);
  }
  api.part('5', L(T(fondre(S.lathe([[0, -0.012], [0.0085, -0.012], [0.0085, 0], [0, 0]], 'brass', { seg: 16 }), S.nut(0.022, 0.008, 'brass', { pos: [0, 0.004, 0] }), S.lathe([[0, 0.008], [0.0075, 0.008], [0.0075, 0.018], [0, 0.018]], 'brass', { seg: 18 }), S.lathe([[0, 0.018], [0.0088, 0.018], [0.009, 0.027], [0.006, 0.03], [0, 0.03]], 'plastic', { seg: 18 })), [0, 0.071, -0.02])), [0, 0.1, 0]);
  return { view: { dir: [1, 0.35, 0.8], prises: { entree: prise(PF352.entree, [0, 0, -1]), sortie: prise(PF352.sortie, [0, 0, 1]) } } };
};

// ------------------------------------------------------------ P356 pompe électrique 24 V : moteur vertical, corps, filtre couché
// Origine : centre de la bride du moteur (dessous du corps). Filtre selon Z, tête à six pans vers +Z ; moteur vers -Y.
export const P356 = (api, opts = {}) => {
  const e = opts.ensemble, seg = e ? 26 : 44, yc = 0.088;
  const anse = (s) => { const p = [[-0.05, 0.022, s * 0.05], [-0.05, 0.05, s * 0.072], [0, 0.056, s * 0.076], [0.05, 0.05, s * 0.072], [0.05, 0.022, s * 0.05]]; return S.tube(p, 0.0135, 'blackCast', { ends: 'none', seg: e ? 14 : 28, radial: 10 }); };
  api.add(fondre(
    // corps de pompe et embases à flèche des deux orifices
    T(S.box(0.09, 0.05, 0.1, 'blackCast', { r: 0.008 }), [0, 0.03, 0]), T(S.box(0.1, 0.012, 0.1, 'blackCast', { r: 0.004 }), [0, 0.006, 0]),
    [-1, 1].map((s) => [T(S.box(0.044, 0.04, 0.034, 'blackCast', { r: 0.009 }), [s * 0.058, 0.026, 0.036]), S.cyl(0.0135, 0.004, 'steel', { axis: 'z', seg: 18, pos: [s * 0.058, 0.026, 0.054] }), S.cyl(0.0098, 0.005, 'black', { axis: 'z', seg: 16, pos: [s * 0.058, 0.026, 0.054] })]),
    [-1, 1].map((s) => anse(s)),
    // porte-filtre
    S.lathe([[0, -0.1], [0.046, -0.1], [0.052, -0.094], [0.052, 0.07], [0.055, 0.074], [0.055, 0.092], [0.052, 0.097], [0.044, 0.097], [0.042, 0.09], [0.018, 0.088], [0.018, 0.092], [0, 0.092]], 'castAlu', { axis: 'z', seg, pos: [0, yc, 0] }),
    S.nut(0.03, 0.014, 'castAlu', { axis: 'z', pos: [0, yc, 0.097] }), T(S.box(0.05, 0.04, 0.09, 'blackCast', { r: 0.006 }), [0, 0.055, 0]),
    // moteur 24 V : carcasse, flasque, bornes, porte-balais
    S.lathe([[0, -0.224], [0.04, -0.224], [0.0445, -0.218], [0.0445, -0.004], [0.049, -0.004], [0.049, 0], [0, 0]], 'black', { seg }),
    S.ring(0.0452, 0.0444, 0.003, 'darkSteel', { seg, pos: [0, -0.2, 0] }),
    [[0.4, 0.045], [2.5, 0.045]].map(([a]) => T(S.cyl(0.0095, 0.014, 'plastic', { axis: 'x', seg: 16 }), [Math.cos(a) * 0.048, -0.19, Math.sin(a) * 0.048], [0, -a, 0])),
    [-0.014, 0.014].map((z) => [S.cyl(0.0032, 0.03, 'brass', { axis: '-x', seg: 10, pos: [-0.055, -0.205, z] }), S.nut(0.0105, 0.005, 'brass', { axis: 'x', pos: [-0.052, -0.205, z] })]),
  ));
  if (!e) for (const s of [-1, 1]) api.add(T(texte(s > 0 ? 'OUT' : 'IN', 0.026, 0.009, { cadre: false }), [s * 0.058, 0.052, 0.0535]));
  api.part('1', T(G(e ? cylE('z', -0.04, 0.05, 0.03, 0, 0, 'white', 12) : fondre(S.lathe([[0.016, -0.07], [0.038, -0.07], [0.038, 0.07], [0.016, 0.07], [0.016, -0.07]], 'white', { axis: 'z', seg: 40 }), [-1, 1].map((q) => S.ring(0.041, 0.015, 0.006, 'plastic', { axis: 'z', seg: 40, pos: [0, 0, q * 0.072] })))), [0, yc, -0.012]), [0, 0, 0.3]);
  return { view: { dir: [0.8, 0.5, 1], prises: { aspiration: prise([-0.058, 0.026, 0.056], [0, 0, 1]), refoulement: prise([0.058, 0.026, 0.056], [0, 0, 1]) } } };
};

// P354 : origine au centre de la plaque de la pompe ; coffret à bouton poussoir en avant, face vers +Z.
export const P354 = (api, opts = {}) => {
  const e = opts.ensemble, prises = {};
  api.part('1', poser(api, 'P356', [0, 0.006, 0], null, opts), [0, 0.16, 0]);
  // Élément filtrant de la ligne 1.1 : exemplaire de rechange visible à côté du filtre dans la vue éclatée, dans la cuve au montage
  api.part('1.1', T(G(e ? S.cyl(0.02, 0.05, 'white', { axis: 'z', seg: 10 }) : fondre(S.lathe([[0.016, -0.066], [0.0365, -0.066], [0.0365, 0.066], [0.016, 0.066], [0.016, -0.066]], 'white', { axis: 'z', seg: 36 }), [-1, 1].map((q) => S.ring(0.0395, 0.015, 0.005, 'plastic', { axis: 'z', seg: 36, pos: [0, 0, q * 0.066] })))), [0, 0.094, -0.012]), [0, 0.16, 0.32]);
  api.part('3', fondre(tole('y', conge([[-0.06, -0.058, 0.008], [0.12, -0.058, 0.008], [0.12, -0.02, 0.008], [0.075, -0.004, 0.01], [0.075, 0.058, 0.008], [-0.06, 0.058, 0.008]], 0), 0, 0.006, 'rougeMRI', [[0, 0, 0.0465], ...[[-0.04, -0.04], [0.04, -0.04], [-0.04, 0.04], [0.04, 0.04]].map(([a, b]) => [a, b, 0.0036]), conge([[0.094, -0.046, 0.0045], [0.094, -0.036, 0.0045], [0.11, -0.036, 0.0045], [0.11, -0.046, 0.0045]], 0, 3)])), [0, 0, 0]);
  const co = [0.058, -0.105, 0.012];
  api.part('2', fondre(tole('x', conge([[-0.055, -0.055, 0.008], [0.055, -0.055, 0.008], [0.055, 0.055, 0.008], [-0.055, 0.055, 0.008]], 0).map(([a, b]) => [a + co[2] - 0.01, b + co[1]]), co[0] + 0.056, 0.005, 'rougeMRI', [[co[2] - 0.05, co[1] + 0.03, 0.005], [co[2] - 0.05, co[1] - 0.03, 0.005]])), [0.14, 0, 0]);
  api.part('4', T(fondre(T(S.box(0.09, 0.085, 0.052, 'grey', { r: 0.005 }), [0.006, 0, 0]), T(S.box(0.094, 0.089, 0.016, 'grey', { r: 0.005 }), [0.006, 0, 0.034]), S.lathe([[0, 0.042], [0.0185, 0.042], [0.0185, 0.048], [0.015, 0.05], [0.015, 0.058], [0.012, 0.062], [0, 0.062]], 'black', { axis: 'z', seg: 26 }), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => S.cyl(0.0035, 0.003, 'zinc', { axis: 'z', seg: 10, pos: [0.006 + a * 0.038, b * 0.036, 0.043] })), T(S.cyl(0.009, 0.014, 'black', { seg: 14 }), [0.006, -0.05, 0])), co), [0.06, -0.02, 0.18]);
  const b = [[-0.04, -0.04], [0.04, -0.04], [-0.04, 0.04], [0.04, 0.04]].map(([x, z]) => [x, -0.003, z]);
  boulons(api, '5', b.map(([x, y, z]) => [x, y - 0.0016, z]), [0, 1, 0], 0, 0, [0, -0.1, 0], { e, fin: true, forme: rondelle(0.00635, 0.0016) });
  boulons(api, '6', b.map(([x, y, z]) => [x, y - 0.0016, z]), [0, -1, 0], 0.00635, 0.032, [0, -0.16, 0], { e, fin: true });
  const m = m4([0, 0.006, 0]);
  prises.aspiration = prisePosee(prise([-0.058, 0.026, 0.056], [0, 0, 1]), m); prises.refoulement = prisePosee(prise([0.058, 0.026, 0.056], [0, 0, 1]), m);
  return { view: { dir: [0.8, 0.5, 1], prises } };
};

// ------------------------------------------------------------ P350 : filtres sur leur potence, dessus droit du châssis
export const O350 = [X(677), Y(1327), Z(972)];
/** Écrit dans le repère de la machine, ramené au dessous du pied du poteau (O350). */
export const P350 = (api0, opts = {}) => {
  const api = decale(api0, O350), e = opts.ensemble, z = Z(972), yb = Y(1232), m = 'rougeMRI', pr = api.prises;
  const xp = X(580), xt = X(673);
  api.part('4', fondre(
    hss([xp, yb, z], [xt - 0.0235, yb, z], 0.05, 0.05, m, { t: 0.006, creux: !e }), hss([xt, Y(1326), z], [xt, yb + 0.025, z], 0.05, 0.05, m),
    tole('y', conge([[X(664), Z(964), 0.012], [X(690), Z(964), 0.012], [X(690), Z(981), 0.012], [X(664), Z(981), 0.012]], 0), Y(1327) + 0.005, 0.01, m, [[X(686), Z(968), 0.0065], [X(686), Z(977), 0.0065]]),
    // plaque avant du stabilisateur : crosse en haut, décrochement, patte percée en bas
    tole('x', conge([[Z(964), Y(1219), 0.02], [Z(981), Y(1219), 0.02], [Z(981), Y(1258), 0.02], [Z(966), Y(1290), 0.02], [Z(966), Y(1345), 0.008], [Z(954), Y(1345), 0.008], [Z(954), Y(1262), 0.02], [Z(964), Y(1246), 0.02]], 0), xp, 0.0095, m, [[Z(960), Y(1328), 0.007], [Z(960), Y(1341), 0.007]]),
    // bras de la pompe
    hss([xp - 0.004, Y(1271), Z(966)], [X(541), Y(1271), Z(966)], 0.05, 0.04, m, { creux: !e }),
    // pattes des filtres
    [600, 637].map((x) => tole('x', conge([[Z(958), Y(1237)], [Z(980), Y(1237)], [Z(980), Y(1262), 0.012], [Z(958), Y(1262), 0.012]], 0), X(x) - 0.004, 0.008, m)),
    // demi-collier d'appui : bas soudé au tube, chapeau boulonné
    tole('x', demiCollier(-1), X(625), 0.03, m), tole('x', demiCollier(1), X(625), 0.03, m),
    e ? null : soud([[xp + 0.006, yb + 0.026, z - 0.02], [xp + 0.006, yb + 0.026, z + 0.02]], 0.007, m),
  ), [0, 0, 0]);
  // Filtres : entrées vers la machine, sorties vers l'extérieur
  const filtres = [600, 637].map((x) => [X(x), Y(1250) - 0.012, Z(969)]);
  filtres.forEach((p, i) => api.part('2', poser(api0, 'P352', p, null, opts), [0, -0.1, 0.25], { noLabel: i > 0 }));
  const port = (i, s) => [filtres[i][0] + AX, filtres[i][1] + YP, filtres[i][2] + s * 0.062];
  const bas = [0, -1, 0];
  poserR(api, '12', pr, 'sortie1', 'coude', 20, 16, port(0, 1), [0, 0, 1], bas, [0, 0, 0.4]);
  poserR(api, '11', pr, 'sortie2', 'coude', 20, 12, port(1, 1), [0, 0, 1], bas, [0, 0, 0.4]);
  [0, 1].forEach((i) => {
    const q = poserR(api, '12', {}, null, 'coude', 20, 16, port(i, -1), [0, 0, -1], bas, [0, 0, -0.18]);
    const M = repere(q.p.clone().addScaledVector(q.d, -J[16] * 1.1), q.d, [0, 0, -1]); api.part('6', pose(te(16), M), [0, -0.12, -0.18], { noLabel: i > 0 });
    const b = boutTe(16); pr[`entree${i + 1}`] = nez(M, b.cote, [1, 0, 0]);
    const n = nez(M, b.droit, [0, 1, 0]);
    if (i) pr.pont2 = n; else { const M5 = repere(n.p.clone().addScaledVector(n.d, -J[16] * 1.1), n.d, [1, 0, 0]), q5 = J[16]; api.part('5', pose(G(fondre(S.nut(q5 * 2.4, q5 * 1.3, 'zinc', { pos: [0, q5 * 0.65, 0] }), T(G(coudeJ(12, 16)), [0, q5 * 1.2, 0]))), M5), [0, -0.22, -0.18]); const b5 = boutCoude(12, 16); pr.pont1 = nez(M5, [b5[0], b5[1] + q5 * 1.2, 0], [1, 0, 0]); }
  });
  // Pompe de remplissage sur le bras
  const pp = [X(556), Y(1266) + 0.003, Z(967)];
  api.part('3', poser(api0, 'P354', pp, null, opts), [-0.35, 0.05, 0]);
  const pm = (s) => [pp[0] + s * 0.058, pp[1] + 0.032, pp[2] + 0.056];
  api.part('8', pose(droit(8, 8), repere(pm(1), [0, 0, 1])), [-0.35, 0.05, 0.14]); pr.remplissage = nez(repere(pm(1), [0, 0, 1]), [0, boutDroit(8, 8), 0], [0, 1, 0]);
  { const M = repere(pm(-1), [0, 0, 1], [-0.4, -1, 0]); api.part('7', pose(coudeJ(8, 8, 45), M), [-0.4, 0.05, 0.14]); pr.aspiration_pompe = nez(M, boutCoude(8, 8, 45), [d2, d2, 0]); }
  [-1, 1].forEach((s) => api.part('13', PF(bouchonNoye(0.0105), [pp[0] + s * 0.058, pp[1] + 0.012, pp[2] + 0.036], [0, -1, 0]), [-0.35, -0.04, 0.05], { noLabel: s > 0 }));
  // Robinet d'arrêt électrique du déplacement
  const vb = [X(590), Y(1308), Z(961)];
  api.part('1', fondre(T(S.box(0.06, 0.075, 0.045, 'castAlu', { r: 0.003 }), vb), cylE('x', vb[0] + 0.03, vb[0] + 0.044, 0.014, vb[1] + 0.012, vb[2], 'zinc', 20), T(S.box(0.045, 0.046, 0.04, 'plastic', { r: 0.005 }), [vb[0] + 0.067, vb[1] + 0.012, vb[2]]), cylE('x', vb[0] + 0.0895, vb[0] + 0.097, 0.008, vb[1] + 0.012, vb[2], 'zinc', 14), T(S.box(0.022, 0.026, 0.024, 'plastic', { r: 0.003 }), [vb[0] + 0.067, vb[1] - 0.02, vb[2]])), [0.02, -0.3, 0]);
  poserR(api, '9', pr, 'arret_B', 'coude', 12, 12, [vb[0], vb[1] - 0.0375, vb[2]], [0, -1, 0], [0.2, 0, 1], [0.02, -0.42, 0], 45);
  poserR(api, '10', pr, 'arret_A', 'coude', 12, 12, [vb[0] - 0.006, vb[1] + 0.0375, vb[2]], [0, 1, 0], [0, 0, 1], [0.02, -0.18, 0.08]);
  // Boulonnerie
  const by = Y(1192) + 0.0008, bcol = [Z(953.5), Z(975.5)].map((q) => [X(625), by, q]);
  boulons(api, '19', bcol.map((p) => [p[0], p[1] + 0.003, p[2]]), [0, 1, 0], 0.0127, 0.089, [0, 0.2, 0], { e });
  boulons(api, '26', bcol, [0, 1, 0], 0, 0, [0, 0.14, 0], { e, fin: true, forme: rondelle(0.0127, 0.003) });
  const bf = filtres.flatMap((p) => [-1, 1].map((s) => [p[0] - 0.008, p[1] + 0.012, p[2] + s * 0.03]));
  boulons(api, '18', bf.map(([a, b, c]) => [a - 0.0028, b, c]), [-1, 0, 0], 0.0111, 0.032, [-0.12, 0, 0], { e });
  boulons(api, '25', bf, [-1, 0, 0], 0, 0, [-0.08, 0, 0], { e, fin: true, forme: rondelle(0.0111, 0.0028) });
  const ba = [0.1, 0.032].map((q) => [pp[0] + q - 0.03, pp[1] + 0.003, pp[2] - 0.041 + 0.03]);
  boulons(api, '15', ba.map(([a, b, c]) => [a, b + 0.0036, c]), [0, 1, 0], 0.0079, 0.076, [-0.35, 0.24, 0], { e, fin: true });
  boulons(api, '20', [...ba, ...ba.map(([a, , c]) => [a, Y(1277) - 0.004, c])], [0, 1, 0], 0, 0, [-0.35, 0.18, 0], { e, fin: true, forme: rondelle(0.0079, 0.0016) });
  boulons(api, '23', ba.map(([a, b, c]) => [a, b + 0.0018, c]), [0, 1, 0], 0, 0, [-0.35, 0.21, 0], { e, fin: true, forme: rondelle(0.0079, 0.0018) });
  boulons(api, '27', ba.map(([a, , c]) => [a, Y(1277) - 0.005, c]), [0, -1, 0], 0, 0, [-0.35, -0.14, 0], { e, fin: true, forme: ecrouF(0.0079) });
  const bc = [-0.03, 0.03].map((q) => [xp - 0.0048 - 0.012, Y(1284) + q, Z(960)]);
  boulons(api, '16', bc.map(([a, b, c]) => [a - 0.004, b, c]), [-1, 0, 0], 0.0095, 0.032, [-0.16, -0.1, 0], { e });
  const bv = [-0.022, 0.022].map((q) => [vb[0] + q * 0.6, vb[1] + q, vb[2] + 0.0225]);
  boulons(api, '17', bv.map(([a, b, c]) => [a, b, c + 0.004]), [0, 0, 1], 0.0095, 0.057, [0.02, -0.3, 0.16], { e });
  boulons(api, '21', [...bc, ...bv], [0, 0, 1], 0, 0, [0, -0.2, 0.1], { e, fin: true, forme: rondelle(0.0095, 0.0018) });
  boulons(api, '24', [...bc.map(([a, b, c]) => [a - 0.002, b, c]), ...bv.map(([a, b, c]) => [a, b, c + 0.002])], [0, 0, 1], 0, 0, [0, -0.2, 0.13], { e, fin: true, forme: rondelle(0.0095, 0.002) });
  boulons(api, '28', bc.map(([, b, c]) => [xp + 0.0048, b, c]), [1, 0, 0], 0, 0, [0.12, -0.1, 0], { e, fin: true, forme: ecrouF(0.0095) });
  const bp = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [pp[0] + a * 0.047, pp[1] + 0.021, pp[2] + b * 0.047]);
  boulons(api, '14', bp.map(([a, b, c]) => [a, b + 0.0016, c]), [0, 1, 0], 0.00635, 0.016, [-0.35, 0.3, 0], { e, fin: true });
  boulons(api, '22', bp, [0, 1, 0], 0, 0, [-0.35, 0.27, 0], { e, fin: true, forme: rondelle(0.00635, 0.0016) });
  return { view: { dir: [0.9, 0.5, 1], prises: api.fin() } };
};
/** Moitié du collier (profil z, y) : alésage de 89 mm autour du milieu du bloc. */
function demiCollier(s) {
  const zc = Z(964.5), yc = Y(1209), w = 0.078, h = 0.1, r = 0.0445, p = [], j = 0.0015;
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI; p.push([zc + Math.cos(a) * r, yc + s * (j + Math.sin(a) * r)]); }
  const c = [[zc + w, yc + s * j], ...p, [zc - w, yc + s * j], [zc - w, yc + s * h], [zc + w, yc + s * h]];
  return s > 0 ? c.reverse() : c;
}
