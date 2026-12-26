// Pages 3 et 4 : compartiment moteur PA076 et pompe à eau KF40 (repère de la machine : -X arrière, +Z côté des portes).
import { ROUGE_CAISSE, GRIS_CAISSE, INOX, MAILLE, teinte, pastilles, S, THREE, PI, V, ROUGE, NOIR, COFFRET, MOTEUR, NERVURE, FIL, fus, pose, miroir, arrondi, rect, cercle, tole, boite, cylE, tour, bague, disque, rosace, trousC,
  boulon, boulons, axeY, cannele, embouti, grillage, piano, poignee, copie, ovale, chaine, visCreuse } from './outils.js';
import { roger, caution, arretUrgence, cadenasser, hauteTension, avertissement, reflechissante, plaqueUD, plaqueDR600, clavier, coupDePoing } from './etiquettes.js';

// Contour du flanc, relevé sur la couverture (voir RELEVE.md)
export const L2 = 0.755;
const XA = -2.171, XP = -1.964, XF = -0.283, XT = -0.1, YT = 2.206, YP = 2.1;
const EPT = 0.006;
const courbe = (a, c, b, n = 9) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
const FLANC = [[XA, 0.668], [-1.56, 0.35], [-0.713, 0.35], ...courbe([-0.713, 1.0], [-0.715, 1.25], [-0.5, 1.35]), ...courbe([-0.49, 1.355], [-0.33, 1.42], [-0.33, 1.56]), ...courbe([-0.33, 1.8], [-0.325, 2.04], [XT, 2.122], 11), [XF, YT], [XP, YT], [XA, YP]];

// ---------------------------------------------------------------- moteur hydraulique Rexroth à pistons (axe Y, arbre vers +Y)
export function rexroth({ L = 0.21, r = 0.068, arbre = 0.055 } = {}) {
  const o = [cannele(0.0158, 0.006, arbre, 14), disque(0.0635, 0, 0.012, 'steel')];
  o.push(tole('y', arrondi([[-0.062, -0.062], [0.062, -0.062], [0.062, 0.062], [-0.062, 0.062]].map(([a, b]) => [a * 1.25, b * 1.25]), 0.018), -0.01, 0.02, NOIR, [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.057, b * 0.057, 0.0068])));
  for (let i = 0; i < 4; i++) o.push(S.at(S.box(0.016, 0.034, 0.03, NOIR, { r: 0.003 }), [Math.cos(i * PI / 2) * (r - 0.012), -0.034, Math.sin(i * PI / 2) * (r - 0.012)], [0, -i * PI / 2, 0]));
  o.push(tour([[0, -L], [r * 0.7, -L], [r * 0.93, -L + 0.012], [r, -L + 0.035], [r, -0.112], [r * 0.97, -0.11], [r * 0.97, -0.106], [r, -0.104], [r, -0.055], [r * 0.95, -0.052], [r * 0.95, -0.049], [r * 0.9, -0.047], [r * 0.82, -0.018], [0, -0.018]], NOIR));
  for (const s of [-1, 1]) o.push(S.at(S.group(tole('z', arrondi([[-0.036, -0.02], [-0.018, -0.037], [0.018, -0.037], [0.036, -0.02], [0.036, 0.02], [0.018, 0.037], [-0.018, 0.037], [-0.036, 0.02]], 0.005, 3), 0, 0.022, NOIR), axeY([bague(0.0165, 0.013, 0, 0.0115, 'steel'), disque(0.013, 0.002, 0.006, 'black')], 'z'), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => S.cyl(0.0052, 0.004, 'steel', { axis: 'z', seg: 12, pos: [a * 0.014, b * 0.026, 0.0112] }))), [0, -L + 0.052, s * (r - 0.002)], [0, s < 0 ? PI : 0, 0]));
  o.push(axeY([S.cyl(0.013, 0.01, 'steel', { seg: 6, pos: [0, r + 0.0, 0] })], 'x', [0, -0.045, 0]));
  return fus(o);
}

/** Pompe à pistons Pratissoli KF40 : axe de l'arbre Z (sortie +Z), carter nervuré, culasse à trois soupapes vers +X. */
function pratissoli() {
  const A = 'castAlu', o = [];
  // Carter (bas mécanique) : caisse arrondie à nervures verticales et couvercle arrière boulonné.
  const sec = (d) => arrondi([[-0.205 - d, -0.098 - d], [0.02, -0.098 - d], [0.02, 0.095 + d], [-0.18, 0.095 + d], [-0.205 - d, 0.07]], 0.03 + d, 6);
  o.push(tole('z', sec(0), 0, 0.226, A));
  for (const z of [-0.113, -0.052, 0.024, 0.07, 0.113]) o.push(tole('z', sec(0.0065), z, z === 0.113 || z === -0.113 ? 0.02 : 0.009, A));
  for (const z of [-0.12, 0.12]) for (const [x, y] of [[-0.195, -0.088], [-0.195, 0.05], [-0.1, 0.1], [-0.1, -0.103], [0.0, 0.1], [0.0, -0.103]]) o.push(axeY([S.cyl(0.0105, 0.014, A, { seg: 20 }), S.cyl(0.0065, 0.018, 'steel', { seg: 12 })], 'z', [x, y, z]));
  // Nez de l'arbre : couvercle conique à fenêtres, arbre clavetée Ø 40
  o.push(axeY([tour([[0.02, 0], [0.075, 0], [0.075, 0.008], [0.062, 0.014], [0.05, 0.03], [0.03, 0.034], [0.03, 0.03], [0.02, 0]], A), boulons(rosace(8, 0.068, ([x, z]) => [x, 0.009, z]), 0.007, 'y', 'zinc', 0.01), disque(0.02, 0, 0.1, 'steel')], 'z', [-0.085, -0.01, 0.12]));
  o.push(S.box(0.012, 0.009, 0.05, 'steel', { r: 0.002, pos: [-0.085, 0.0105, 0.19] }));
  // Bouchon de remplissage et voyant
  o.push(tour([[0, 0], [0.017, 0], [0.021, 0.018], [0.021, 0.022], [0.0, 0.022]], A, 'y', [-0.06, 0.098, 0.03]), S.gear(0.0205, 0.0225, 18, 0.018, 'black', { axis: 'y', pos: [-0.06, 0.13, 0.03] }), S.cyl(0.018, 0.006, 'black', { pos: [-0.06, 0.142, 0.03] }));
  o.push(axeY([S.cyl(0.018, 0.012, 'brass', { seg: 6 }), S.cyl(0.011, 0.004, 'glass', { pos: [0, 0.008, 0] })], 'z', [-0.15, -0.06, 0.12]));
  // Culasse : bloc à trois cylindres, bouchons six pans dessus et devant, collecteurs aspiration et refoulement.
  const C = 'castIron';
  o.push(boite(0.02, 0.055, -0.08, 0.075, -0.105, 0.105, A, 0.008));
  o.push(boite(0.055, 0.17, -0.085, 0.055, -0.118, 0.118, C, 0.01), boite(0.06, 0.13, 0.05, 0.085, -0.112, 0.112, C, 0.01));
  for (const z of [-0.073, 0, 0.073]) {
    o.push(S.cyl(0.027, 0.018, C, { pos: [0.095, 0.092, z] }), S.cyl(0.024, 0.016, 'steel', { seg: 6, pos: [0.095, 0.107, z] }));
    o.push(axeY([S.cyl(0.03, 0.018, C, { pos: [0, 0.006, 0] }), S.cyl(0.025, 0.018, 'steel', { seg: 6, pos: [0, 0.022, 0] })], 'x', [0.17, -0.01, z]));
    for (const y of [-0.07, 0.04]) o.push(axeY([S.cyl(0.0075, 0.01, 'zinc', { seg: 6 })], 'x', [0.174, y, z + 0.036]));
  }
  for (const s of [-1, 1]) o.push(axeY([bague(0.03, 0.02, 0, 0.012, C), disque(0.02, 0, 0.004, 'black')], s > 0 ? 'z' : '-z', [0.11, -0.05, s * 0.118]), axeY([bague(0.02, 0.013, 0, 0.012, C), disque(0.013, 0, 0.004, 'black')], s > 0 ? 'z' : '-z', [0.11, 0.025, s * 0.118]));
  for (const z of [-0.08, 0.08]) o.push(boite(-0.185, -0.12, -0.115, -0.1, z - 0.02, z + 0.02, A, 0.004), boite(-0.04, 0.02, -0.115, -0.1, z - 0.02, z + 0.02, A, 0.004));
  return fus(o);
}
// Accouplement 5016 : pignons 16 dents au pas de 5/8 po, chaîne double.
const P50 = 0.015875, RC = P50 / 2 / Math.sin(PI / 16);
const demi = (d) => fus([S.gear(RC - 0.0052, RC + 0.0045, 16, 0.0085, 'darkSteel', { axis: 'y', hole: d / 2, pos: [0, -0.00425, 0] }), bague(0.0305, d / 2, -0.036, -0.0085, 'darkSteel'), axeY([disque(0.004, 0.028, 0.0312, 'black', 'y', [0, 0, 0], 12)], 'x', [0, -0.026, 0])]);
export function P004(api, { plat = false } = {}) {
  // Axe d'entraînement le long de Z ; le moteur est devant (+Z), la pompe derrière, comme sur la page (moteur à gauche).
  const z0 = 0;
  api.part('5', S.at(pratissoli(), [0.085, 0.01, -0.245]), [0, 0, -0.3]);
  api.part('4', S.at(axeY(demi(0.04), 'z'), [0, 0, z0 - 0.0015]), [0, 0, -0.13]);
  const c = fus(axeY(chaine(cercle(0, 0, RC, 64), P50, 0.0181, 2), 'z')); c.userData.hasInterior = true;
  api.part('3', S.at(c, [0, 0, z0 + 0.0075]), [0, 0, 0]);
  api.part('2', S.at(axeY(demi(0.03175), '-z'), [0, 0, z0 + 0.0165]), [0, 0, 0.13]);
  api.part('1', S.at(axeY(rexroth(), '-z'), [0, 0, 0.088]), [0, 0, 0.28]);
  return { view: { dir: [1, 0.35, 0.45], section: { axis: 'x' } } };
}

// ---------------------------------------------------------------- éléments de la page 3
/** Ligne brisée dont chaque angle est arrondi au rayon R (tubes et durites formés). */
function cintrer(pts, R, n = 9) {
  const P = pts.map((p) => V(...p)), out = [P[0].clone()];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1].clone().sub(P[i]).normalize(), b = P[i + 1].clone().sub(P[i]).normalize(), an = a.angleTo(b);
    const d = R / Math.tan(an / 2), c = P[i].clone().addScaledVector(a.clone().add(b).normalize(), R / Math.sin(an / 2));
    const u = P[i].clone().addScaledVector(a, d).sub(c), axe = u.clone().cross(P[i].clone().addScaledVector(b, d).sub(c)).normalize();
    for (let k = 0; k <= n; k++) out.push(u.clone().applyAxisAngle(axe, ((PI - an) * k) / n).add(c));
  }
  out.push(P[P.length - 1].clone());
  // Points à pas régulier dans les bouts droits aussi : la courbe lissée ne fait pas de faux pli à l'entrée du coude.
  return out.flatMap((p, i) => { if (!i) return [p]; const a = out[i - 1], m = Math.max(1, Math.round((a.distanceTo(p) * n * 2) / (R * PI))); return Array.from({ length: m }, (_, k) => a.clone().lerp(p, (k + 1) / m)); });
}
/** Collier à vis sans fin serré sur un boyau de rayon r (axe Y, à l'origine) ; tour : côté de la vis. */
const collier = (r, cote = 0) => S.at(S.group(bague(r + 0.0014, r - 0.0004, -0.0055, 0.0055, 'zinc', 'y', [0, 0, 0], 28), S.box(0.011, 0.011, 0.02, 'zinc', { r: 0.002, pos: [r + 0.006, 0, 0] }), S.cyl(0.0042, 0.026, 'steel', { axis: 'z', seg: 6, pos: [r + 0.007, 0, 0] })), [0, 0, 0], [0, cote, 0]);
/** Embout lisse sur lequel s'emmanche une durite : p = face de la pièce, d = sortie ; deux colliers. Rend [objet, départ]. */
function emboutLisse(p, d, r, cote = 0) {
  const D = V(...d).normalize(), g = S.group(cylE('y', -0.008, 0.052, r * 0.84, 0, 0, 'castAlu', 24), S.torus(r * 0.86, r * 0.09, 'castAlu', { axis: 'y', pos: [0, 0.047, 0] }), S.at(collier(r, cote), [0, 0.024, 0]), S.at(collier(r, cote), [0, 0.041, 0]));
  g.position.set(...p); g.quaternion.setFromUnitVectors(V(0, 1, 0), D);
  return [g, V(...p).addScaledVector(D, 0.012)];
}
/** Durite de caoutchouc formée entre deux embouts lisses, par les angles donnés. */
function durite(A, B, angles, r, R, cotes = [0, 0]) {
  const [ga, a] = emboutLisse(...A, r, cotes[0]), [gb, b] = emboutLisse(...B, r, cotes[1]);
  return [ga, gb, S.tube(cintrer([a.toArray(), ...angles, b.toArray()], R), r, 'rubber', { ends: 'none', seg: 60, radial: 18 })];
}
/** Manchon de caoutchouc à deux colliers, sur un tube de rayon r (axe donné, centré en pos). */
const manchonAir = (r, axe, pos, L = 0.05) => axeY([tour([[r - 0.001, -L / 2], [r + 0.003, -L / 2], [r + 0.0036, -L / 2 + 0.001], [r + 0.0036, L / 2 - 0.001], [r + 0.003, L / 2], [r - 0.001, L / 2], [r - 0.001, -L / 2]], 'rubber', 'y', [0, 0, 0], 28), S.at(collier(r + 0.0036, 0.6), [0, -L * 0.3, 0]), S.at(collier(r + 0.0036, 0.6), [0, L * 0.3, 0])], axe, pos);
/** Tube d'injection : de l'injecteur (z0) à la rampe (z1), écrou à chaque bout. */
const tubeInjection = (z0, z1) => S.group(S.tube([[-0.04, 0.65, z0], [-0.035, 0.668, z0], [-0.01, 0.679, z0], [0.05, 0.668, z0 * 0.85 + z1 * 0.15], [0.11, 0.622, (z0 + z1) / 2], [0.155, 0.55, z0 * 0.1 + z1 * 0.9], [0.17, 0.51, z1], [0.17, 0.488, z1]], 0.0035, 'steel', { ends: 'none', radial: 7, seg: 40 }), S.cyl(0.0075, 0.014, 'zinc', { seg: 6, pos: [0.17, 0.498, z1] }), S.cyl(0.0068, 0.01, 'zinc', { seg: 6, pos: [-0.04, 0.653, z0] }));
/** Moteur Hatz 3H50TIC : trois cylindres verticaux, turbo, échappement, radiateur sur châssis vers +Z ; axe du vilebrequin Z. */
function hatz() {
  const o = [], B = 'blackCast', A = 'castAlu';
  // Bloc et carter d'huile (vilebrequin le long de Z)
  o.push(boite(-0.15, 0.13, 0.16, 0.44, -0.29, 0.13, B, 0.012), boite(-0.13, 0.11, 0.05, 0.165, -0.26, 0.1, A, 0.02), boite(-0.12, 0.1, 0.44, 0.53, -0.27, 0.11, A, 0.01), boite(-0.1, 0.08, 0.53, 0.585, -0.26, 0.1, NOIR, 0.022));
  for (let i = 0; i < 7; i++) o.push(boite(0.13, 0.137, 0.2, 0.42, -0.265 + i * 0.06, -0.255 + i * 0.06, B), boite(-0.157, -0.15, 0.2, 0.42, -0.265 + i * 0.06, -0.255 + i * 0.06, B));
  for (const z of [-0.2, -0.08, 0.04]) o.push(S.cyl(0.02, 0.05, A, { pos: [-0.04, 0.6, z], seg: 18 }), S.cyl(0.012, 0.03, 'steel', { seg: 6, pos: [-0.04, 0.635, z] }), tubeInjection(z, z > 0 ? -0.05 : z - 0.02));
  // Rampe, pompe d'injection et filtre côté +X
  o.push(cylE('z', -0.25, 0.012, 0.013, 0.17, 0.48, 'steel', 16), boite(0.13, 0.218, 0.28, 0.39, -0.055, 0.04, A, 0.01), S.at(S.cyl(0.036, 0.11, 'white', { seg: 28 }), [0.185, 0.24, -0.17]), S.cyl(0.03, 0.02, 'black', { pos: [0.185, 0.305, -0.17] }));
  // Volant et cloche SAE vers -Z
  o.push(axeY([bague(0.19, 0.05, 0, 0.055, A), boulons(rosace(10, 0.175, ([x, z]) => [x, 0.055, z]), 0.01, 'y')], '-z', [-0.01, 0.27, -0.29]));
  // Collecteur d'échappement, turbo, coude, silencieux vertical
  o.push(cylE('z', -0.24, 0.02, 0.024, -0.17, 0.5, 'castIron', 20));
  for (const z of [-0.2, -0.1, 0.0]) o.push(cylE('x', -0.17, -0.12, 0.018, 0.5, z, 'castIron', 16));
  o.push(axeY([tour([[0.02, -0.05], [0.055, -0.05], [0.064, -0.03], [0.064, -0.01], [0.04, 0.002], [0.04, 0.02], [0.06, 0.03], [0.066, 0.045], [0.06, 0.06], [0.035, 0.066], [0.02, 0.066]], 'castIron'), bague(0.036, 0.028, 0.066, 0.09, A)], 'z', [-0.22, 0.55, -0.13]));
  o.push(S.tube([[-0.22, 0.55, -0.18], [-0.22, 0.555, -0.24], [-0.2, 0.62, -0.27], [-0.15, 0.7, -0.27]], 0.031, 'darkSteel', { ends: 'none', seg: 30, radial: 16 }), cylE('y', 0.68, 0.78, 0.05, -0.14, -0.27, 'black', 28), bague(0.053, 0.04, 0.775, 0.79, 'black', 'y', [-0.14, 0, -0.27]));
  // Air de suralimentation (page 3, rep. 2) : du turbo à la cuve haute, puis le gros tube qui revient par-dessus la culasse ;
  // manchons de caoutchouc à colliers aux raccords.
  o.push(S.tube([[-0.22, 0.55, -0.04], [-0.222, 0.553, 0.015], [-0.218, 0.585, 0.07], [-0.206, 0.65, 0.125], [-0.2, 0.685, 0.17], [-0.2, 0.685, 0.215]], 0.027, A, { ends: 'none', seg: 44, radial: 18 }), manchonAir(0.027, 'z', [-0.2, 0.685, 0.186], 0.046), manchonAir(0.0285, 'z', [-0.2205, 0.5505, -0.028], 0.04));
  o.push(S.tube(cintrer([[-0.09, 0.69, 0.215], [-0.09, 0.69, -0.14], [0.05, 0.672, -0.14], [0.05, 0.58, -0.14]], 0.062), 0.027, A, { ends: 'none', seg: 70, radial: 18 }), manchonAir(0.027, 'z', [-0.09, 0.69, 0.186], 0.046), manchonAir(0.027, 'z', [-0.09, 0.69, 0.02], 0.05), S.at(manchonAir(0.027, 'y', [0, 0, 0], 0.03), [0.05, 0.5985, -0.14]), disque(0.036, 0.583, 0.589, A, 'y', [0.05, 0, -0.14], 24));
  // Durites de refroidissement (page 3, rep. 2) : cuve haute et cuve basse → boîtier de thermostat, côté +X
  o.push(...durite([[0.19, 0.685, 0.21], [0, 0, -1]], [[0.19, 0.39, -0.012], [0, 1, 0]], [[0.19, 0.685, -0.012]], 0.0205, 0.09, [0.7, 0.4]));
  o.push(...durite([[0.19, 0.055, 0.21], [0, 0, -1]], [[0.19, 0.28, -0.012], [0, -1, 0]], [[0.19, 0.055, -0.012]], 0.0205, 0.09, [0.7, 0.4]));
  // Alternateur, courroie, ventilateur et buse
  o.push(axeY([tour([[0, -0.06], [0.05, -0.06], [0.06, -0.045], [0.06, 0.03], [0.05, 0.045], [0, 0.045]], A), disque(0.03, 0.05, 0.066, 'steel')], 'z', [0.14, 0.45, 0.08]));
  o.push(axeY([disque(0.075, 0, 0.022, 'steel'), ...rosace(9, 0.1, ([x, z], a) => S.at(S.box(0.13, 0.004, 0.05, 'plastic', { r: 0.001 }), [x, 0.05, z], [0.5, -a, 0])), disque(0.045, 0.03, 0.065, 'plastic')], 'z', [0, 0.28, 0.13]));
  o.push(axeY([bague(0.19, 0.185, 0.03, 0.085, 'plastic')], 'z', [0, 0.32, 0.13]));
  // Radiateur : cuve haute et basse, faisceau à ailettes, bouchon, joues
  o.push(boite(-0.26, 0.26, 0.03, 0.08, 0.21, 0.32, A, 0.012), boite(-0.26, 0.26, 0.655, 0.715, 0.21, 0.32, A, 0.012), boite(-0.23, 0.23, 0.08, 0.655, 0.225, 0.3, NERVURE));
  for (const s of [-1, 1]) o.push(boite(s * 0.245 - 0.013, s * 0.245 + 0.013, 0.04, 0.7, 0.2, 0.325, NOIR, 0.004));
  for (let i = 0; i < 26; i++) o.push(boite(-0.23, 0.23, 0.093 + i * 0.0214, 0.0955 + i * 0.0214, 0.298, 0.303, 'castAlu'));
  for (let i = 0; i < 24; i++) o.push(boite(-0.2215 + i * 0.0192, -0.2195 + i * 0.0192, 0.08, 0.655, 0.296, 0.3015, 'darkSteel'));
  o.push(S.cyl(0.02, 0.022, 'black', { pos: [0.12, 0.725, 0.26] }), S.cyl(0.026, 0.012, 'black', { pos: [0.12, 0.738, 0.26], seg: 8 }));
  // Silentblocs
  for (const [x, z] of [[-0.18, -0.2], [0.17, -0.2], [-0.22, 0.24], [0.22, 0.24]]) o.push(tour([[0, 0], [0.036, 0], [0.036, 0.006], [0.02, 0.02], [0.02, 0.03], [0, 0.03]], 'rubber', 'y', [x, 0, z], 24), S.cyl(0.009, 0.014, 'zinc', { seg: 6, pos: [x, 0.036, z] }));
  for (const s of [-1, 1]) o.push(boite(Math.min(s * 0.12, s * 0.2), Math.max(s * 0.12, s * 0.2), 0.034, 0.05, -0.23, -0.17, NOIR), boite(Math.min(s * 0.12, s * 0.135), Math.max(s * 0.12, s * 0.135), 0.05, 0.2, -0.23, -0.17, NOIR));
  // Faisceau électrique
  o.push(S.tube([[0.115, 0.468, 0.02], [0.114, 0.47, -0.02], [0.118, 0.5, -0.07], [0.14, 0.505, -0.13], [0.147, 0.47, -0.19], [0.147, 0.43, -0.225]], 0.006, 'black', { ends: 'none', seg: 34, radial: 8 }), cylE('z', 0.004, 0.024, 0.009, 0.115, 0.468, 'plastic', 14), boite(0.128, 0.166, 0.385, 0.435, -0.25, -0.2, 'plastic', 0.003));
  return fus(o);
}
/** Moteur électrique 100 HP, axe X, arbre vers +X. */
function moteur100() {
  const r = 0.225, M = MOTEUR, o = [];
  o.push(axeY([tour([[0, -0.36], [r * 0.72, -0.36], [r * 0.93, -0.35], [r, -0.32], [r, -0.25], [0, -0.25]], M, 'y', [0, 0, 0], 64), cylE('y', -0.25, 0.27, r * 0.93, 0, 0, M, 64), tour([[0, 0.27], [r, 0.27], [r, 0.31], [r * 0.95, 0.335], [r * 0.7, 0.35], [0.1, 0.352], [0.09, 0.362], [0, 0.362]], M, 'y', [0, 0, 0], 64), disque(0.037, 0.36, 0.47, 'steel')], 'x'));
  for (let i = 0; i < 44; i++) { const a = (i / 44) * 2 * PI; if (Math.abs(Math.sin(a) + 1) < 0.12) continue; o.push(S.at(S.box(0.5, 0.022, 0.0045, M), [0.01, Math.sin(a) * r * 0.965, Math.cos(a) * r * 0.965], [PI / 2 - a - PI / 2 + PI / 2 - 0, 0, 0])); }
  for (let i = 0; i < 6; i++) o.push(axeY([bague(0.06 + i * 0.018, 0.053 + i * 0.018, -0.364, -0.359, 'black')], 'x'));
  // Boîte à bornes côté +Z, pieds, anneau, plaque
  o.push(boite(-0.05, 0.2, -0.1, 0.13, r * 0.9, r + 0.12, M, 0.01), boite(-0.055, 0.205, -0.105, 0.135, r + 0.12, r + 0.132, M, 0.004), boulons([[-0.04, -0.09, r + 0.132], [0.19, -0.09, r + 0.132], [-0.04, 0.12, r + 0.132], [0.19, 0.12, r + 0.132]], 0.007, 'z'));
  for (const x of [-0.2, 0.2]) for (const s of [-1, 1]) o.push(boite(x - 0.045, x + 0.045, -0.265, -0.245, s * 0.19 - 0.05, s * 0.19 + 0.05, M, 0.003), S.at(S.box(0.07, 0.12, 0.03, M), [x, -0.19, s * 0.155], [s * 0.35, 0, 0]), S.bolt(0.016, 0, 'zinc', { pos: [x, -0.245, s * 0.205] }));
  o.push(S.torus(0.026, 0.007, 'steel', { axis: 'x', pos: [0, r + 0.03, 0] }), S.at(S.nameplate(0.1, 0.06), [0.0, 0.17, 0.153], [-0.72, 0, 0]));
  return fus(o);
}
/** Crochet d'attelage à mâchoire (pintle hook) sur platine, saillie vers -X. */
function pintle() {
  const F = 'blackCast', o = [tole('x', rect(-0.075, -0.09, 0.075, 0.09, 0.01), 0, 0.016, F, [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.055, b * 0.068, 0.009]))];
  o.push(boite(-0.075, -0.004, -0.045, 0.05, -0.034, 0.034, F, 0.012));
  // corne : C ouvert vers le haut ; loquet par-dessus
  const c = [...cercle(0, 0, 0.075, 26, -PI, 0.25), ...cercle(0, 0.006, 0.037, 26, -PI, 0.3).reverse()];
  o.push(S.at(tole('z', c, 0, 0.044, F), [-0.118, -0.01, 0]));
  o.push(tole('z', arrondi([[-0.06, 0.03], [-0.06, 0.07], [-0.15, 0.072], [-0.2, 0.05], [-0.21, 0.018], [-0.17, 0.012], [-0.155, 0.032]], 0.012), 0, 0.03, F));
  o.push(axeY([S.cyl(0.011, 0.085, 'steel', { seg: 16 }), S.cyl(0.018, 0.006, 'steel', { pos: [0, 0.043, 0], seg: 6 })], 'z', [-0.064, 0.05, 0]));
  o.push(boulons([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [-0.008, b * 0.068, a * 0.055]), 0.016, '-x'));
  return fus(o);
}
/** Barre lumineuse 40 W, éclairage vers +Z du modèle. */
function phare() {
  const o = [boite(-0.085, 0.085, -0.021, 0.021, -0.03, 0.012, NOIR, 0.008), boite(-0.078, 0.078, -0.015, 0.015, 0.012, 0.015, 'glass')];
  for (let i = 0; i < 9; i++) o.push(boite(-0.075 + i * 0.0185, -0.072 + i * 0.0185, -0.021, 0.021, -0.042, -0.028, NOIR));
  for (let i = 0; i < 4; i++) o.push(axeY([tour([[0, 0], [0.007, 0], [0.0135, 0.01], [0, 0.002]], 'chrome', 'y', [0, 0, 0], 18), S.cyl(0.004, 0.003, 'lamp', { seg: 10, pos: [0, 0.003, 0] })], 'z', [-0.055 + i * 0.0367, 0, 0.001]));
  for (const s of [-1, 1]) o.push(boite(s * 0.06 - 0.011, s * 0.06 + 0.011, -0.04, -0.02, -0.015, 0.003, 'darkSteel'), S.cyl(0.005, 0.008, 'zinc', { seg: 6, pos: [s * 0.06, -0.043, -0.006] }));
  return fus(o);
}
/** Coffret électrique (couverture) : cuve à rebord, joint de caoutchouc, porte pliée aux arêtes rondes, charnières du côté
 *  donné (-1 : -Z), deux serrures quart de tour du côté opposé ; porte vers -X, face à XC. */
const XC = -0.013;
function coffret(l, h, p, cote) {
  const b = l / 2, o = [boite(0.022, p, 0.004, h - 0.004, -b + 0.004, b - 0.004, INOX, 0.004), boite(0.012, 0.024, 0, h, -b, b, INOX, 0.002)];
  o.push(boite(0.0065, 0.0125, 0.003, h - 0.003, -b + 0.003, b - 0.003, 'rubber'), boite(XC, 0.007, 0.003, h - 0.003, -b + 0.003, b - 0.003, INOX, 0.0055), boite(-0.016, 0.03, h + 0.0005, h + 0.003, -b, b, INOX, 0.001));
  for (const y of [0.09, h - 0.09]) o.push(cylE('y', y - 0.032, y + 0.032, 0.0075, -0.008, cote * (b + 0.002), NOIR, 14), boite(-0.0165, XC + 0.001, y - 0.024, y + 0.024, Math.min(cote * b, cote * (b - 0.026)), Math.max(cote * b, cote * (b - 0.026)), NOIR, 0.002));
  for (const y of [0.121, 0.516]) o.push(serrure(y, -cote * (b - 0.034)));
  return o;
}
/** Serrure quart de tour : rosace ronde noire (photo), barillet, empreinte. */
const serrure = (y, z) => S.group(tole('x', cercle(z, y, 0.0155, 28), XC - 0.0025, 0.005, NOIR), axeY([tour([[0, 0], [0.0125, 0], [0.0125, 0.009], [0.0108, 0.0115], [0.0075, 0.0115], [0.0075, 0.006], [0, 0.006]], NOIR, 'y', [0, 0, 0], 28), S.box(0.0035, 0.004, 0.011, 'steel', { pos: [0, 0.0075, 0] })], '-x', [XC - 0.005, y, z]));
/** Porte-étiquette sous une commande : plaque noire rivée, deux traits d'inscription (texte absent du manuel). */
const etiquette = (y, z) => S.group(boite(XC - 0.0016, XC, y - 0.044, y - 0.0215, z - 0.018, z + 0.018, 'black', 0.0006), ...[[-0.029, 0.022], [-0.0355, 0.014]].map(([d, w]) => boite(XC - 0.0019, XC - 0.0015, y + d - 0.0011, y + d + 0.0011, z - w / 2, z + w / 2, 'lightGrey')));
const collerette = (c = 'zinc') => tour([[0.0095, 0], [0.0155, 0], [0.0158, 0.0012], [0.0145, 0.0052], [0.0125, 0.0062], [0.0095, 0.0062], [0.0095, 0]], c, 'y', [0, 0, 0], 32);
/** Commandes de 22 mm : bouton affleurant, voyant à calotte, sélecteur à manette. */
const bouton = (y, z, m = 'black') => S.group(etiquette(y, z), axeY([collerette(), tour([[0, 0.003], [0.0098, 0.003], [0.0098, 0.0086], [0.009, 0.0096], [0, 0.0088]], m, 'y', [0, 0, 0], 28)], '-x', [XC, y, z]));
const voyant = (y, z, m = 'white') => S.group(etiquette(y, z), axeY([collerette('black'), tour([[0, 0.003], [0.0102, 0.003], [0.0102, 0.009], [0.0088, 0.0125], [0.005, 0.0148], [0, 0.0155]], m, 'y', [0, 0, 0], 28)], '-x', [XC, y, z]));
const selecteur = (y, z, a = 0.6) => S.group(etiquette(y, z), axeY([collerette(), tour([[0, 0.003], [0.0105, 0.003], [0.0112, 0.006], [0.0104, 0.013], [0, 0.0135]], 'black', 'y', [0, 0, 0], 28), S.at(S.group(tole('x', [[-0.013, 0.012], [0.024, 0.012], [0.024, 0.02], [0.0205, 0.026], [-0.0095, 0.026], [-0.013, 0.021]], 0, 0.0095, 'black'), S.box(0.0022, 0.0006, 0.013, 'white', { pos: [0, 0.0262, 0.012] })), [0, 0, 0], [0, a, 0])], '-x', [XC, y, z]));

/** Bras pivotant de l'écran, dessiné sur la couverture (page 1), sans repère dans la liste. */
export function brasEcran() {
  const z = L2 + 0.052, M = ROUGE, o = [];
  o.push(tole('z', arrondi([[-0.42, 1.455], [-0.385, 1.455], [-0.385, 1.62], [-0.56, 1.7, 0.05], [-0.6, 1.78, 0.05], [-0.585, 1.99, 0.09], [-0.5, 2.03, 0.05], [-0.385, 2.04], [-0.385, 2.1], [-1.36, 2.1], [-1.36, 1.955]], 0), z, 0.008, M, [arrondi([[-1.06, 1.975], [-0.98, 1.955], [-0.86, 1.88], [-0.76, 1.87], [-0.72, 1.93], [-0.74, 2.0], [-0.8, 2.03], [-1.05, 2.02]], 0.03, 5)]));
  o.push(boite(-1.6, 0.03, 2.1, 2.14, z - 0.02, z + 0.02, M, 0.003), boite(-1.55, -1.2, 2.094, 2.146, z - 0.026, z + 0.026, M, 0.003), boite(-1.615, -1.6, 2.104, 2.136, z - 0.016, z + 0.016, 'black'));
  o.push(S.at(S.box(1.08, 0.006, 0.03, M), [-0.89, 1.708, z], [0, 0, -0.473]));
  o.push(boite(-1.37, -1.335, 1.93, 2.1, z - 0.018, z + 0.018, M, 0.002));
  for (const y of [1.46, 1.99]) o.push(cylE('y', y - 0.05, y + 0.05, 0.0165, -0.394, z, M, 20), boite(-0.43, -0.36, y - 0.035, y + 0.035, L2 + 0.004, z - 0.014, M, 0.006), boite(-0.47, -0.41, y - 0.042, y + 0.042, L2 + 0.003, L2 + 0.011, M, 0.004), S.bolt(0.014, 0, 'zinc', { axis: 'z', pos: [-0.445, y, L2 + 0.011] }), S.bolt(0.01, 0, 'zinc', { axis: 'z', pos: [-0.394, y, z + 0.0165] }));
  // Écran vu de dos : dissipateur à ailettes, boîtier, plaque large ; support percé sous l'écran
  const e = [boite(0.02, 0.05, -0.17, 0.17, -0.2, 0.2, 'plastic', 0.012), boite(0.047, 0.054, -0.15, 0.15, -0.18, 0.18, ECR(), 0.002), boite(-0.02, 0.022, -0.14, 0.13, -0.16, 0.16, 'castAlu', 0.004), boite(-0.075, -0.02, -0.11, 0.075, -0.1, 0.1, COFFRET, 0.006)];
  for (let i = 0; i < 14; i++) e.push(boite(-0.05, -0.018, -0.13, 0.125, -0.152 + i * 0.0232, -0.149 + i * 0.0232, 'castAlu'));
  o.push(S.at(S.group(...e), [0.07, 1.97, z - 0.03]));
  o.push(boite(0.0, 0.03, 1.79, 2.14, z - 0.02, z + 0.02, NOIR, 0.002), tole('x', rect(z - 0.17, 1.59, z + 0.06, 1.79, 0.01), 0.03, 0.006, NOIR, [...Array.from({ length: 24 }, (_, i) => [z - 0.14 + (i % 6) * 0.034, 1.615 + Math.floor(i / 6) * 0.047, i % 6 === 0 ? 0.012 : 0.0065])]));
  return S.group(S.at(fus(o), [0.05, 0.03, 0]));
}
let _e = null; const ECR = () => (_e ||= new THREE.MeshPhysicalMaterial({ name: 'verreEcran', color: 0x0b1218, roughness: 0.12, metalness: 0, clearcoat: 1 }));

/** Pose un objet de face +Z sur l'arrière de la machine (face -X). */
const surArriere = (o, x, y, z) => S.at(o, [x, y, z], [0, -PI / 2, 0]);

export function P003(api) {
  teinte(ROUGE_CAISSE);
  const { part, sub } = api, J = ROUGE;
  // ------------------------------------------------ 1 caisse, gris ardoise (photo) ; seuil arrière et équerre du montant gauche rouges
  teinte(GRIS_CAISSE); const Q = ROUGE_CAISSE;
  const c = [];
  // Flancs : grande baie octogonale derrière les portes, perçages.
  const baie = [[-2.03, 0.72], [-1.575, 0.462], [-0.885, 0.462], [-0.885, 2.0], [-2.03, 2.0]];
  const f = tole('z', FLANC, L2 - EPT / 2, EPT, J, [baie]);
  c.push(f, miroir(copie(f)));
  // Toit et pentes, casquette avant rabattue ; bandeau arrière.
  c.push(boite(XP, XF, YT - 0.002, YT + 0.005, -L2 + 0.004, L2 - 0.004, J));
  const pan = (x0, y0, x1, y1, e = 0.007, w = L2 - 0.004) => S.at(S.box(Math.hypot(x1 - x0, y1 - y0), e, 2 * w, J), [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
  c.push(pan(XA, YP, XP, YT + 0.0015), pan(XF, YT + 0.0015, XT + 0.004, 2.118));
  c.push(pan(XT + 0.004, 2.118, XT - 0.03, 2.085, 0.006));
  for (const s of [-1, 1]) c.push(S.weld([[XA, YP + 0.003, s * L2], [XP, YT + 0.004, s * L2], [XF, YT + 0.004, s * L2], [XT, 2.123, s * L2]], 0.007, J));
  // Cadre arrière : montants pliés (profil à gradins), linteau, seuil et traverse à mi-hauteur.
  for (const s of [-1, 1]) { const z = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; c.push(boite(XA, XA + 0.04, 0.668, YP, ...z(L2 - 0.085, L2 - 0.003), J, 0.004), boite(XA - 0.012, XA, 0.74, 2.02, ...z(L2 - 0.1, L2 - 0.018), J, 0.004), boite(XA, XA + 0.06, 0.74, 2.0, ...z(L2 - 0.1, L2 - 0.085), J)); }
  c.push(tole('x', rect(-L2 + 0.004, 2.0, L2 - 0.004, YP), XA + 0.0035, 0.007, J, [[0, 2.058, 0.031]]), bague(0.036, 0.031, XA - 0.003, XA + 0.001, J, 'x', [0, 2.058, 0]), boite(XA - 0.012, XA, 1.965, 2.02, -L2 + 0.1, L2 - 0.1, J, 0.004), boite(XA, XA + 0.06, 1.275, 1.31, -L2 + 0.09, L2 - 0.09, J, 0.003));
  c.push(tole('x', arrondi([[-L2 + 0.02, 0.668], [L2 - 0.02, 0.668], [L2 - 0.02, 0.76], [-L2 + 0.02, 0.76]], 0.004), XA + 0.004, 0.012, Q, [[0, 0.715, 0.018], [-0.22, 0.73, 0.006], [0.22, 0.73, 0.006]]));
  c.push(tole('x', arrondi([[-0.055, 0.66], [0.055, 0.66], [0.042, 0.742, 0.036], [-0.042, 0.742, 0.036]], 0, 8), XA - 0.002, 0.012, J, [[0, 0.704, 0.021]]));
  for (const s of [-1, 1]) c.push(boite(XA + 0.012, XA + 0.018, 1.312, 1.964, Math.min(s * 0.655, s * 0.634), Math.max(s * 0.655, s * 0.634), J, 0.001), boite(XA - 0.0135, XA + 0.058, 0.742, 1.998, Math.min(s * 0.655, s * 0.6515), Math.max(s * 0.655, s * 0.6515), 'rubber'));
  c.push(boite(XA + 0.012, XA + 0.018, 1.944, 1.966, -0.655, 0.655, J, 0.001));
  // Poutre d'attelage au bas arrière, plaques des crochets, fond et pentes
  c.push(boite(XA - 0.006, XA + 0.08, 0.57, 0.668, -0.68, 0.68, J, 0.006), pan(XA + 0.03, 0.655, -1.56, 0.354), boite(-1.56, -0.713, 0.35, 0.358, -L2 + 0.004, L2 - 0.004));
  // Paroi avant basse à découpes (page 3), pliée aux flancs
  c.push(tole('x', rect(-L2 + 0.004, 0.35, L2 - 0.004, 1.02), -0.717, 0.008, J, [arrondi([[0.42, 0.5], [0.66, 0.5], [0.66, 0.86], [0.44, 0.86], [0.3, 0.74], [0.3, 0.58]], 0.03, 4), rect(0.02, 0.5, 0.2, 0.75, 0.012), rect(-0.6, 0.42, -0.3, 0.62, 0.02)]));
  c.push(tole('x', rect(-L2 + 0.004, 1.02, L2 - 0.004, 1.31), -0.7, 0.008, J, [rect(-0.1, 1.08, 0.6, 1.25, 0.02)]));
  c.push(boulons([[-0.1, 0.9], [-0.1, 0.8], [-0.35, 0.92], [-0.35, 0.82], [0.72, 0.9], [-0.72, 0.9]].map(([z, y]) => [-0.713, y, z]), 0.012, 'x'));
  // Longerons intérieurs, plancher d'équipement haut, montants
  for (const s of [-1, 1]) c.push(boite(-1.55, -0.72, 0.355, 0.375, s * 0.3 - 0.03, s * 0.3 + 0.03, J, 0.003), boite(-0.8, -0.76, 0.355, 2.19, s * 0.7 - 0.02, s * 0.7 + 0.02, J, 0.002));
  c.push(boite(-0.76, -0.33, 1.29, 1.3, -L2 + 0.01, L2 - 0.01), boite(XA + 0.05, -1.86, 1.29, 1.3, -L2 + 0.03, L2 - 0.03));
  // Toit : vis et perçages relevés sur la page 3 ; languettes des joints toit-flanc et arrière-flanc (page 2, vue A, et couverture).
  const vt = [[-1.93, 0.696], [-1.809, 0.675], [-1.88, 0.48], [-1.809, 0.351], [-1.882, 0.059], [-1.807, 0.037], [-1.912, -0.71], [-0.777, -0.643], [-0.67, -0.735], [-0.605, -0.706], [-0.958, 0.037], [-0.962, 0.355], [-0.965, 0.676], [-0.783, 0.634], [-0.694, 0.733], [-0.618, 0.698]];
  c.push(S.boltSet(vt.filter((_, i) => i % 3).map(([x, z]) => [x, YT + 0.005, z]), 0.0075, 0.003, 'zinc', { head: 'button', washer: true }), pastilles(vt.filter((_, i) => !(i % 3)).map(([x, z]) => [x, YT + 0.0052, z]), 0.0075));
  { const k = Math.hypot(XT - XF, 2.118 - YT), e = Math.atan2(2.118 - YT, XT - XF), g = S.group(...[[0.29, 0.297], [0.68, 0.297], [0.64, 0.542], [0.66, 0.651], [0.65, -0.644], [0.65, -0.538]].map(([t, z]) => S.cyl(0.006, 0.0016, 'black', { seg: 12, pos: [t * k, 0.0042, z] }))); c.push(S.at(g, [XF, YT + 0.0015, 0], [0, 0, e])); }
  for (const s of [-1, 1]) {
    for (const x of [-1.7, -1.064, -0.436]) c.push(boite(x - 0.038, x + 0.038, YT - 0.006, YT + 0.0068, Math.min(s * (L2 - 0.012), s * (L2 + 0.0016)), Math.max(s * (L2 - 0.012), s * (L2 + 0.0016)), J, 0.001), ...[-1, 1].map((k) => S.weld([[x + k * 0.04, YT + 0.005, s * (L2 - 0.012)], [x + k * 0.04, YT + 0.005, s * L2]], 0.006, J)));
    for (const y of [1.87, 0.79]) c.push(boite(XA - 0.0018, XA + 0.012, y - 0.04, y + 0.04, Math.min(s * (L2 - 0.012), s * (L2 + 0.0016)), Math.max(s * (L2 - 0.012), s * (L2 + 0.0016)), J, 0.001));
    c.push(S.weld([[XA + 0.001, 0.74, s * (L2 - 0.001)], [XA + 0.001, YP - 0.01, s * (L2 - 0.001)]], 0.006, J));
  }
  // Flanc gauche : perçages du bras de l'écran et petits trous (page 2, vue A)
  c.push(pastilles([[-0.497, 2.003], [-0.409, 2.003], [-0.489, 1.604], [-0.397, 1.604], [-0.497, 1.49], [-0.41, 1.49]].map(([x, y]) => [x, y, L2 + 0.0004]), 0.0068, 'z'), pastilles([[-0.733, 1.878], [-0.397, 1.878], [-0.733, 1.744], [-0.397, 1.744]].map(([x, y]) => [x, y, L2 + 0.0004]), 0.0034, 'z'));
  // Photo : équerre rouge au montant arrière gauche ; sortie de tuyau coudée au trou du linteau ; plaque « DR600 MU » devant les portes
  // (posée 25 cm sous sa place réelle, que le bras de l'écran replié du manuel cache).
  c.push(boite(XA - 0.018, XA - 0.012, 0.82, 1.12, L2 - 0.078, L2 - 0.022, Q, 0.001), boulons([[XA - 0.018, 0.85, L2 - 0.05], [XA - 0.018, 1.09, L2 - 0.05]], 0.009, '-x'));
  c.push(S.tube(cintrer([[XA + 0.03, 2.058, 0], [XA - 0.06, 2.058, 0], [XA - 0.06, 2.052, -0.15]], 0.045), 0.027, 'black', { ends: 'none', seg: 40, radial: 20 }), bague(0.0275, 0.022, -0.151, -0.142, 'black', 'z', [XA - 0.06, 2.052, 0], 28), disque(0.022, -0.12, -0.116, 'black', 'z', [XA - 0.06, 2.053, 0], 24));
  c.push(surArriere(avertissement(0.045, 0.066), XA - 0.0004, 2.05, 0.075), S.at(plaqueDR600(0.19, 0.15, Q), [-0.665, 1.47, L2 + 0.0005]));
  part('1', fus(c), [0, 0, 0]);
  teinte(ROUGE_CAISSE);

  // ------------------------------------------------ portes et panneaux
  const zp = L2 + 0.001, H = 0.045;
  const porte = (x0, x1, charniere) => {
    const pts = [[x0, 1.142], [x1, 1.142], [x1, 2.05], [x0, 2.05]], g = charniere === 'g';
    const w = rect(x0 + (g ? 0.115 : 0.045), 1.2, x1 - (g ? 0.045 : 0.115), 1.985, 0.004);
    const o = [embouti(pts, [0, g ? 0 : 0.045, 0, g ? 0.045 : 0], [0, g ? 0 : 0.032, 0.042, g ? 0.032 : 0], zp, H, J, [w]), grillage(rect(x0 + (g ? 0.105 : 0.035), 1.19, x1 - (g ? 0.035 : 0.105), 1.995), zp + H - 0.009, 0.0254, 0.0038, MAILLE),
      tole('z', rect(x0 + (g ? 0.1 : 0.03), 1.185, x1 - (g ? 0.03 : 0.1), 2.0, 0.004), zp + H - 0.0062, 0.0022, FIL, [rect(x0 + (g ? 0.1245 : 0.0545), 1.2095, x1 - (g ? 0.0545 : 0.1245), 1.9755, 0.008)])];
    const xc = g ? x0 + 0.03 : x1 - 0.03;
    o.push(piano('y', 1.16, 2.03, xc, zp + 0.007), boulons([1.2, 1.6, 2.0].map((y) => [g ? x0 + 0.012 : x1 - 0.012, y, zp + 0.004]), 0.008, 'z', 'darkSteel', 0.004));
    return o;
  };
  part('13', fus(porte(-2.055, -1.436, 'g'), S.box(0.012, 0.06, 0.02, NOIR, { r: 0.002, pos: [-1.442, 2.03, zp + 0.05] })), [0, 0.06, 0.5]);
  part('14', fus(porte(-1.43, -0.862, 'd'), tole('z', arrondi([[-1.48, 1.128], [-1.4, 1.128], [-1.4, 1.2, 0.014], [-1.48, 1.2, 0.014]], 0.002, 6), zp + H + 0.0035, 0.005, NOIR), boulons([[-1.463, 1.182, zp + H + 0.006], [-1.417, 1.182, zp + H + 0.006]], 0.006, 'z'), S.cyl(0.012, 0.03, 'steel', { pos: [-1.44, 1.12, zp + 0.035], seg: 20 }), boite(-1.462, -1.418, 1.128, 1.133, zp + 0.01, zp + H + 0.007, NOIR)), [0, 0.06, 0.62]);
  const bas = [[-2.085, 0.7], [-1.598, 0.425], [-0.855, 0.425], [-0.855, 1.138], [-2.085, 1.138]];
  const trouBas = [[-1.905, 0.78], [-1.52, 0.56], [-0.97, 0.56], [-0.97, 1.03], [-1.905, 1.03]];
  const gr = [[-1.86, 0.752], [-1.52, 0.552], [-0.962, 0.552], [-0.962, 1.038], [-1.86, 1.038]];
  part('15', fus(embouti(bas, [0.045, 0.045, 0.045, 0, 0.045], [0.045, 0.045, 0.032, 0, 0.032], zp, H, J, [trouBas]), grillage(gr, zp + H - 0.009, 0.0254, 0.0038, MAILLE), tole('z', [[-1.92, 0.768], [-1.527, 0.545], [-0.955, 0.545], [-0.955, 1.045], [-1.92, 1.045]], zp + H - 0.0062, 0.0022, FIL, [[[-1.8955, 0.786], [-1.518, 0.5695], [-0.9795, 0.5695], [-0.9795, 1.0205], [-1.8955, 1.0205]]]), boulons([[-2.066, 1.05], [-1.84, 0.585], [-1.2, 0.445], [-0.874, 0.52], [-0.874, 1.06]].map(([x, y]) => [x, y, zp + 0.004]), 0.009, 'z'),
    // Trois pastilles réfléchissantes au bas du cadre (photo)
    [[-1.77, 0.634, -0.512, 0.07], [-1.24, 0.512, 0, 0.07], [-0.932, 0.64, 0, 0.042]].map(([x, y, a, l]) => S.at(reflechissante([[l, 'b']], 0.036), [x, y, zp + H + 0.0004], [0, 0, a]))), [0, -0.12, 0.5]);
  // Côté droit : trois panneaux pleins empilés, à douze et huit millimètres l'un de l'autre ; articulation en tête des panneaux 10 et 12.
  // Chaque panneau porte sur un joint noir ; la charnière de tête a ses deux ailes vissées et trois charnons (page 3). Les fermetures
  // reprennent, par symétrie, l'étrier noir et sa tige du bas des portes gauches.
  const droit = (pts, br, ins, extra = []) => miroir(S.group(...[embouti(pts, br, ins, zp + 0.004, H, J), extra].flat(3)));
  const visser = (l) => boulons(l.map(([x, y]) => [x, y, zp + 0.008]), 0.0135, 'z', 'zinc', 0.008);
  const joint = (pts, t = 0.0045) => tole('z', pts, zp + 0.002, 0.004, 'rubber', [pts.map(([x, y], i) => { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; return [cx + (x - cx) * 0.955, cy + (y - cy) * 0.93]; })]);
  const large = (pts, d) => { const N = pts.length; return pts.map((q, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), n1 = [u[1] / lu, -u[0] / lu], n2 = [v[1] / lv, -v[0] / lv], k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [q[0] + (n1[0] + n2[0]) * k, q[1] + (n1[1] + n2[1]) * k]; }); };
  const charniere = (y) => [boite(-2.005, -0.915, y + 0.004, y + 0.034, zp + 0.008, zp + 0.0115, J, 0.001), boite(-2.005, -0.915, y - 0.026, y - 0.004, zp + 0.008, zp + 0.0115, J, 0.001),
    ...[[-2.0, -1.8], [-1.795, -1.125], [-1.12, -0.92]].flatMap(([a, b]) => piano('x', a, b, y, zp + 0.0155, 0.0095, 'steel')),
    S.boltSet([-1.97, -1.83, -1.6, -1.46, -1.32, -1.09, -0.95].map((x) => [x, y + 0.021, zp + 0.0115]), 0.009, 0.003, 'zinc', { axis: 'z', head: 'button' })];
  // Étrier plié à cheval sur le bas du panneau, tige à poignée et ses deux vis.
  const loquet = (x, y) => [tole('z', arrondi([[x - 0.045, y - 0.012], [x + 0.045, y - 0.012], [x + 0.045, y + 0.075, 0.016], [x - 0.045, y + 0.075, 0.016]], 0.002, 6), zp + 0.004 + H + 0.0035, 0.006, NOIR), boite(x - 0.045, x + 0.045, y - 0.012, y - 0.006, zp + 0.008, zp + H + 0.0105, NOIR), boulons([[x - 0.027, y + 0.055, zp + H + 0.0105], [x + 0.027, y + 0.055, zp + H + 0.0105]], 0.009, 'z'),
    S.cyl(0.011, 0.05, 'steel', { pos: [x, y - 0.012, zp + 0.034], seg: 20 }), axeY([bague(0.017, 0.009, 0, 0.008, 'steel', 'y', [0, 0, 0], 24)], '-y', [x, y - 0.034, zp + 0.034])];
  const p10 = [[-2.055, 1.624], [-0.862, 1.624], [-0.862, 2.06], [-2.055, 2.06]], p11 = [[-2.055, 1.146], [-0.862, 1.146], [-0.862, 1.612], [-2.055, 1.612]];
  const fente = (y) => boite(-1.985, -0.934, y - 0.022, y + 0.022, zp + 0.002, zp + 0.036, 'rubber'); // bourrelet au fond du joint entre deux panneaux
  part('10', droit(p10, [0, 0.04, 0.052, 0.04], [0, 0.03, 0.03, 0.03], [joint(large(p10, 0.004)), charniere(2.03), visser([[-2.035, 1.75], [-0.882, 1.75], [-2.035, 1.93], [-0.882, 1.93]]), loquet(-1.78, 1.642), loquet(-1.14, 1.642), fente(1.618)]), [0, 0.12, -0.5]);
  part('11', droit(p11, [0, 0.04, 0, 0.04], [0, 0.03, 0, 0.03], [joint(large(p11, 0.004)), visser([[-2.035, 1.25], [-0.882, 1.25], [-2.035, 1.52], [-0.882, 1.52]]), fente(1.138)]), [0, 0, -0.65]);
  part('12', droit(bas, [0.045, 0.045, 0.045, 0.052, 0.045], [0.045, 0.045, 0.032, 0.02, 0.032], [joint(large(bas, 0.004)), charniere(1.108), visser([[-2.063, 1.0], [-2.063, 0.79], [-1.84, 0.585], [-1.45, 0.4475], [-1.0, 0.4475], [-0.877, 0.52], [-0.877, 1.0]])]), [0, -0.12, -0.5]);
  // Panneau arrière 44 : lumière du disjoncteur à gauche, sombre sur la photo, découpe à droite pour la prise 600 V, bas incliné.
  part('44', fus([tole('x', rect(-0.645, 0.8, 0.645, 1.272, 0.01), XA + 0.022, 0.006, J, [arrondi([[0.3, 0.8 + 0.02], [0.52, 0.82], [0.52, 1.23], [0.3, 1.23]], 0.03), rect(-0.545, 0.86, -0.335, 1.225, 0.01)]),
    tole('x', rect(-0.57, 0.84, -0.32, 1.245, 0.006), XA + 0.034, 0.005, NOIR),
    // Photo : autocollant du constructeur, bandes réfléchissantes, crochet plat qui porte le câble d'alimentation
    surArriere(roger(0.235), XA + 0.0186, 1.045, -0.03), surArriere(reflechissante([[0.17, 'b'], [0.24, 'r'], [0.17, 'b']], 0.052), XA + 0.0186, 0.905, -0.03),
    surArriere(reflechissante([[0.075, 'r']], 0.042), XA + 0.0186, 0.92, -0.593), surArriere(reflechissante([[0.075, 'r']], 0.042), XA + 0.0186, 1.04, 0.583),
    S.at(tole('x', arrondi([[-0.022, 0], [0.022, 0], [0.022, 0.07], [-0.022, 0.07]], 0.004), 0, 0.008, J), [XA + 0.015, 1.19, 0.262]), S.at(tole('z', arrondi([[0, 0.012], [0, 0], [-0.105, 0], [-0.117, 0.012], [-0.117, 0.1], [-0.105, 0.1], [-0.105, 0.012]], 0.004, 4), 0, 0.034, J), [XA + 0.019, 1.2, 0.262]),
    S.weld([[XA + 0.017, 1.2, 0.243], [XA + 0.017, 1.2, 0.281]], 0.006, J), boulons([[XA + 0.011, 1.245, 0.262]], 0.009, '-x'), S.cyl(0.008, 0.01, 'steel', { axis: 'x', pos: [XA + 0.016, 1.04, -0.31] }),
    S.at(S.box(0.006, 0.085, 1.29, J), [XA + 0.045, 0.765, 0], [0, 0, 0.5]), boite(XA + 0.02, XA + 0.05, 1.262, 1.274, -0.645, 0.645), boulons([[-0.62, 0.815], [0.62, 0.815], [0.2, 1.255], [-0.2, 1.255]].map(([z, y]) => [XA + 0.018, y, z]), 0.008, '-x')]), [-0.45, -0.05, 0]);
  // 33 pare-chocs : tubes pliés au bas des flancs
  const pc = fus([tole('z', [[XA, 0.655], [-1.565, 0.344], [-0.715, 0.344], [-0.715, 0.41], [-1.545, 0.41], [XA, 0.733]], L2 + 0.02, 0.036, J), S.weld([[XA, 0.735, L2 + 0.006], [-1.545, 0.412, L2 + 0.006], [-0.72, 0.412, L2 + 0.006]], 0.007, J), boulons([[-2.09, 0.65], [-1.66, 0.435], [-1.4, 0.378], [-0.95, 0.378]].map(([x, y]) => [x, y, L2 + 0.038]), 0.01, 'z')]);
  part('33', pc, [0, -0.15, 0.3]); part('33', miroir(copie(pc)), [0, -0.15, -0.3], { noLabel: true });

  // ------------------------------------------------ groupe électrique et pompes (axe X)
  const YM = 0.655;
  part('3', S.at(moteur100(), [-1.33, YM, 0]), [0, -0.75, 0.6]);
  const X9 = -0.968; // face du moteur
  part('40', S.at(fus(axeY([bague(0.058, 0.037, 0.03, 0.07, 'darkSteel'), bague(0.052, 0.02, 0.07, 0.092, 'rubber'), bague(0.058, 0.02, 0.092, 0.13, 'darkSteel'), ...rosace(3, 0.04, ([x, z]) => S.cyl(0.006, 0.108, 'steel', { seg: 8, pos: [x, 0.08, z] }))], 'x')), [X9, YM, 0]), [0.35, -0.75, 0.6]);
  const oct = (a) => arrondi([[-a, -a * 0.45], [-a * 0.45, -a], [a * 0.45, -a], [a, -a * 0.45], [a, a * 0.45], [a * 0.45, a], [-a * 0.45, a], [-a, a * 0.45]], 0.004, 2);
  part('9', S.at(fus(axeY([bague(0.178, 0.09, 0, 0.022, 'castAlu'), boulons(rosace(8, 0.16, ([x, z]) => [x, 0.022, z]), 0.014), tole('y', oct(0.115), 0.09, 0.14, 'castAlu', [[0, 0, 0.085]]), tole('y', oct(0.12), 0.168, 0.02, 'castAlu', [[0, 0, 0.064], ...trousC(4, 0.092, 0.008, PI / 4)])], 'x')), [X9, YM, 0]), [0.62, -0.75, 0.6]);
  // 36 pompe hydrostatique HB-047 : bride, carter à plateau, culasse à orifices, commande latérale
  const p36 = [disque(0.063, -0.012, 0, 'steel'), tole('y', oct(0.11), 0.012, 0.024, NOIR), tour([[0, 0.024], [0.09, 0.024], [0.105, 0.05], [0.105, 0.15], [0.09, 0.165], [0, 0.165]], NOIR), boite(-0.115, 0.115, 0.06, 0.15, -0.07, 0.07, NOIR, 0.012), tole('y', oct(0.112), 0.19, 0.05, NOIR), bague(0.09, 0.055, 0.215, 0.235, NOIR), boulons(rosace(8, 0.095, ([x, z]) => [x, 0.215, z]), 0.011),
    boite(-0.05, 0.05, 0.065, 0.155, 0.09, 0.15, NOIR, 0.008), boite(-0.03, 0.03, 0.155, 0.2, 0.1, 0.14, 'black', 0.004), S.cyl(0.018, 0.05, 'black', { pos: [0.0, 0.225, 0.12], seg: 18 }), boite(0.1, 0.15, 0.08, 0.13, -0.04, 0.04, NOIR, 0.006)];
  for (const s of [-1, 1]) p36.push(axeY([bague(0.028, 0.018, 0, 0.012, 'steel'), disque(0.018, 0, 0.004, 'black')], 'x', [0.105, 0.19, s * 0.05]), axeY([S.cyl(0.013, 0.014, 'steel', { seg: 6 })], '-x', [-0.115, 0.1, s * 0.035]));
  part('36', S.at(fus(axeY(p36, 'x')), [X9 + 0.178, YM, 0]), [0.95, -0.75, 0.6]);
  const p37 = [disque(0.05, -0.018, 0, 'steel'), tole('y', arrondi([[-0.09, -0.03], [0, -0.065], [0.09, -0.03], [0.09, 0.03], [0, 0.065], [-0.09, 0.03]], 0.02), 0.008, 0.016, NOIR, [[-0.073, 0, 0.007], [0.073, 0, 0.007]]), tour([[0, 0.016], [0.055, 0.016], [0.062, 0.04], [0.062, 0.12], [0, 0.12]], NOIR), boite(-0.066, 0.066, 0.118, 0.175, -0.066, 0.066, NOIR, 0.01), boite(-0.03, 0.03, 0.12, 0.17, 0.06, 0.11, NOIR, 0.005), S.cyl(0.015, 0.05, 'steel', { pos: [0, 0.19, 0.085], seg: 6 })];
  for (const s of [-1, 1]) p37.push(axeY([bague(0.024, 0.016, 0, 0.01, 'steel'), disque(0.016, 0, 0.003, 'black')], s > 0 ? 'x' : '-x', [s * 0.066, 0.145, 0]));
  part('37', S.at(fus(axeY(p37, 'x')), [X9 + 0.178 + 0.235, YM, 0]), [1.25, -0.75, 0.6]);
  // 27 berceau en U autour du moteur, fenêtres et trous en tête
  const joue = (x) => tole('x', rect(-0.3, 0.376, 0.3, 1.19, 0.004), x, 0.01, J, [...[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([a, b]) => rect(a * 0.14 - 0.085, 0.42 + b * 0.38, a * 0.14 + 0.085, 0.7 + b * 0.38, 0.02)), ...[-0.24, -0.12, 0, 0.12, 0.24].map((z) => [z, 1.155, 0.009])]);
  part('27', fus([joue(-1.735), tole('x', rect(-0.3, 0.376, 0.3, 1.19, 0.004), -0.935, 0.01, J, [[0, YM, 0.182], rect(-0.24, 0.9, -0.05, 1.1, 0.02), rect(0.05, 0.9, 0.24, 1.1, 0.02), ...[-0.24, -0.12, 0, 0.12, 0.24].map((z) => [z, 1.155, 0.009])]), boite(-1.735, -0.935, 0.376, 0.388, -0.3, 0.3), S.weld([[-1.728, 0.39, -0.29], [-1.728, 0.39, 0.29]], 0.008, J), S.weld([[-0.942, 0.39, -0.29], [-0.942, 0.39, 0.29]], 0.008, J)]), [0, -0.75, 1.2]);
  // 28 support du diesel : tubes, traverses, cornières
  const s28 = [];
  for (const x of [-1.68, -0.99]) s28.push(boite(x - 0.055, x + 0.055, 1.19, 1.24, -0.3, 0.3, J, 0.004), S.box(0.09, 0.03, 0.001, 'black', { pos: [x, 1.215, 0.3005] }));
  for (const z of [-0.2, 0.02, 0.24]) s28.push(boite(-1.63, -1.04, 1.2, 1.235, z - 0.025, z + 0.025, J, 0.003));
  s28.push(boite(-1.6, -1.55, 1.24, 1.262, -0.29, 0.3, NOIR, 0.002), boite(-1.15, -1.1, 1.24, 1.262, -0.29, 0.3, NOIR, 0.002), boulons([[-1.68, 1.24, -0.24], [-1.68, 1.24, 0.24], [-0.99, 1.24, -0.24], [-0.99, 1.24, 0.24]], 0.014));
  part('28', fus(s28), [0, -0.15, 0.95]);
  part('2', S.at(hatz(), [-1.355, 1.262, 0.19]), [0, 0.2, 0.95]);
  part('38', S.at(fus(axeY([disque(0.04, 0, 0.012, 'steel'), tole('y', arrondi([[-0.075, -0.03], [0, -0.055], [0.075, -0.03], [0.075, 0.03], [0, 0.055], [-0.075, 0.03]], 0.016), 0.02, 0.016, NOIR), tour([[0, 0.026], [0.05, 0.028], [0.055, 0.05], [0.055, 0.11], [0, 0.11]], NOIR), boite(-0.056, 0.056, 0.108, 0.15, -0.056, 0.056, NOIR, 0.008), boite(-0.022, 0.022, 0.1, 0.15, -0.11, -0.05, NOIR, 0.004), S.cyl(0.012, 0.04, 'steel', { seg: 6, pos: [0, 0.165, -0.08] })], '-z')), [-1.365, 1.532, -0.155]), [0.35, 0.3, 0.6]);

  // ------------------------------------------------ coffrets électriques : façade arrière
  // Portes en inox, commandes, plaque et autocollants à leur place de la photo (le dessin de la couverture en montre une autre version).
  const X0 = XC - 0.0004, d = (o, y, z) => surArriere(o, X0, y, z), h8 = 0.636;
  const fen = [boite(XC - 0.008, XC, 0.355, 0.57, -0.287, -0.157, 'lightGrey', 0.005), boite(XC - 0.0095, XC - 0.0075, 0.385, 0.54, -0.265, -0.179, NOIR, 0.001), boite(XC - 0.0105, XC - 0.009, 0.393, 0.532, -0.257, -0.187, ECR(), 0.001)];
  const c8 = [coffret(0.64, h8, 0.29, -1), fen, selecteur(0.475, -0.03, 0.5), selecteur(0.375, -0.03, 0.5), selecteur(0.275, -0.03, 0.5), d(plaqueUD(0.185), 0.505, 0.147), d(caution(0.235, 0.375), 0.2, 0.147)];
  part('8', S.at(fus(c8), [XA + 0.05, 1.305, -0.3255]), [-0.55, 0.45, -0.2]);
  // Interrupteur général à manette, arrêt d'urgence, marche, variateur
  const general = axeY([tole('y', rect(-0.048, -0.048, 0.048, 0.048, 0.006), 0.004, 0.008, 'black'), tour([[0, 0.008], [0.037, 0.008], [0.036, 0.02], [0.031, 0.024], [0, 0.024]], 'black', 'y', [0, 0, 0], 40), S.box(0.024, 0.024, 0.105, 'black', { r: 0.006, pos: [0, 0.034, 0.014] }), S.box(0.003, 0.0008, 0.03, 'white', { pos: [0, 0.0465, 0.045] })], '-x', [XC, 0.43, -0.195]);
  const c7 = [coffret(0.64, h8, 0.29, 1), general, d(arretUrgence(0.122, 0.092), 0.318, -0.172), d(cadenasser(0.086, 0.13), 0.337, -0.06), d(hauteTension(0.122, 0.092), 0.318, 0.052), d(coupDePoing(), 0.23, -0.196), voyant(0.232, -0.128, 'green'),
    bouton(0.155, -0.19, 'green'), selecteur(0.155, -0.128, 0.6), bouton(0.072, -0.19, 'red'), bouton(0.072, -0.128, 'red'), d(clavier(0.06, 0.108), 0.108, 0.002), bouton(0.072, 0.13, 'red'), bouton(0.072, 0.196, 'green')];
  part('7', S.at(fus(c7), [XA + 0.05, 1.305, 0.3255]), [-0.55, 0.45, 0.2]);
  // 30 prise 600 V : boîtier et embase ronde à broches qui dépasse par la découpe du panneau 44
  const pr = [boite(0.03, 0.17, 0, 0.42, -0.1, 0.1, COFFRET, 0.004), axeY([
    tole('y', arrondi([[-0.078, -0.078], [0.078, -0.078], [0.078, 0.078], [-0.078, 0.078]], 0.014, 5), 0.005, 0.01, 'castAlu', [[0, 0, 0.05]]), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => S.bolt(0.008, 0, 'zinc', { pos: [a * 0.064, 0.01, b * 0.064] })),
    tour([[0.0535, 0], [0.066, 0], [0.066, 0.016], [0.0605, 0.023], [0.0605, 0.062], [0.0645, 0.065], [0.0645, 0.075], [0.0605, 0.078], [0.0605, 0.104], [0.066, 0.108], [0.066, 0.12], [0.063, 0.124], [0.0565, 0.124], [0.0535, 0.12], [0.0535, 0]], 'castAlu', 'y', [0, 0, 0], 56), bague(0.0565, 0.0515, 0.112, 0.1225, 'rubber', 'y', [0, 0, 0], 48),
    ...rosace(2, 0.0625, ([x, z], a) => S.at(S.box(0.012, 0.02, 0.026, 'castAlu', { r: 0.003 }), [x * 1.03, 0.091, z * 1.03], [0, -a, 0.12]), 0.5), ...rosace(4, 0.0612, ([x, z], a) => S.at(S.box(0.004, 0.036, 0.007, 'castAlu', { r: 0.001 }), [x, 0.042, z], [0, -a, 0]), 0.2),
    tour([[0, 0.046], [0.0533, 0.046], [0.0533, 0.05], [0, 0.05]], 'plastic', 'y', [0, 0, 0], 40), ...rosace(3, 0.028, ([x, z]) => [bague(0.0125, 0.0075, 0.048, 0.056, 'plastic', 'y', [x, 0, z], 20), tour([[0, 0.05], [0.0068, 0.05], [0.0068, 0.094], [0.005, 0.098], [0, 0.098]], 'brass', 'y', [x, 0, z], 18)], 0.52), bague(0.0125, 0.0075, 0.048, 0.056, 'plastic', 'y', [0, 0, 0], 20), tour([[0, 0.05], [0.006, 0.05], [0.006, 0.1], [0.0045, 0.104], [0, 0.104]], 'brass', 'y', [0, 0, 0], 18)].flat(2), '-x', [0.03, 0.2, 0])];
  part('30', S.at(fus(pr), [XA + 0.03, 0.82, 0.41]), [-0.6, -0.1, 0.15]);
  // 17 crochets, 16 anneaux
  part('17', S.at(pintle(), [XA - 0.014, 0.615, 0.37]), [-0.35, -0.05, 0]); part('17', S.at(pintle(), [XA - 0.014, 0.615, -0.37]), [-0.35, -0.05, 0], { noLabel: true });
  const oeil = fus(axeY([S.torus(0.033, 0.0105, 'steel', { axis: 'z', pos: [0, 0.056, 0] }), tour([[0, 0], [0.03, 0], [0.03, 0.008], [0.017, 0.022], [0, 0.03]], 'steel', 'y', [0, 0, 0], 24), S.cyl(0.0158, 0.05, 'steel', { pos: [0, -0.024, 0] })], '-x'));
  part('16', S.at(oeil, [XA - 0.006, 0.62, 0.6]), [-0.25, 0, 0.12]); part('16', S.at(copie(oeil), [XA - 0.006, 0.62, -0.6]), [-0.25, 0, -0.12], { noLabel: true });
  // 18 phares et capot du phare arrière (32) ; 23 feu à éclats
  const inc = Math.atan2(YT - YP, XP - XA);
  const m18 = phare();
  part('18', S.at(m18, [-2.075, 2.185, 0], [0, -PI / 2, 0]), [-0.25, 0.25, 0]);
  part('18', S.at(copie(m18), [-0.15, 2.05, 0.56], [0.25, PI / 2, 0, 'YXZ']), [0.35, 0, 0.1], { noLabel: true });
  part('18', S.at(copie(m18), [-0.15, 2.05, -0.56], [0.25, PI / 2, 0, 'YXZ']), [0.35, 0, -0.1], { noLabel: true });
  const arc = [...courbe([-2.125, 2.226], [-2.09, 2.262], [-1.99, 2.196], 12)];
  part('32', fus([-1, 1].map((s) => tole('z', [[-2.1, 2.137], [-1.99, 2.193], ...arc.slice().reverse()], s * 0.112, 0.004)), tole('z', [...arc, ...arc.slice().reverse().map(([x, y]) => [x, y - 0.004])], 0, 0.228), [-1, 1].map((s) => S.at(S.box(0.12, 0.004, 0.022, J), [-2.045, 2.172, s * 0.124], [0, 0, inc]))), [-0.15, 0.5, 0]);
  const st = [tole('y', arrondi([[-0.055, -0.135], [0.055, -0.135], [0.055, 0.135], [-0.055, 0.135]], 0.05, 8), 0.022, 0.016, NOIR), tole('y', arrondi([[-0.046, -0.126], [0.046, -0.126], [0.046, 0.126], [-0.046, 0.126]], 0.044, 8), 0.041, 0.024, 'lampAmber'), tole('y', arrondi([[-0.05, -0.13], [0.05, -0.13], [0.05, 0.13], [-0.05, 0.13]], 0.047, 8), 0.033, 0.007, 'steel')];
  for (const z of [-0.08, 0.08]) st.push(boite(-0.075, 0.075, 0, 0.004, z - 0.012, z + 0.012, 'steel'), S.cyl(0.006, 0.02, 'steel', { pos: [0, 0.01, z] }), boulons([[-0.066, 0.004, z], [0.066, 0.004, z]], 0.006));
  part('23', S.at(fus(st), [-0.71, YT + 0.005, 0.03]), [0, 0.35, 0]);
  // 5 coffre à outils : bac ouvert dessus, porte à deux loquets vers +X
  const b5 = [boite(-0.64, -0.36, 1.3, 1.308, -0.71, 0.18), boite(-0.64, -0.634, 1.3, 1.78, -0.71, 0.18), boite(-0.64, -0.36, 1.3, 1.6, 0.174, 0.18), boite(-0.64, -0.36, 1.3, 1.6, -0.71, -0.704), boite(-0.635, -0.36, 1.594, 1.6, -0.71, 0.18), boite(-0.63, -0.4, 1.6, 1.78, -0.32, -0.314), boite(-0.36, -0.35, 1.305, 1.602, -0.708, 0.178, J, 0.003), piano('z', -0.69, 0.16, -0.352, 1.312, 0.006)];
  for (const z of [-0.58, 0.05]) b5.push(boite(-0.35, -0.338, 1.565, 1.6, z - 0.022, z + 0.022, NOIR, 0.003), boite(-0.342, -0.332, 1.55, 1.588, z - 0.012, z + 0.012, 'steel', 0.002));
  part('5', fus(b5), [0.75, 0.1, -0.1]);
  // 6 refroidisseur d'huile, ventilateur
  const r6 = [boite(-0.64, -0.55, 1.33, 1.93, 0.21, 0.7, NOIR, 0.004), boite(-0.552, -0.515, 1.34, 1.92, 0.225, 0.685, NERVURE), boite(-0.56, -0.505, 1.32, 1.35, 0.205, 0.705, 'castAlu', 0.004), boite(-0.56, -0.505, 1.91, 1.94, 0.205, 0.705, 'castAlu', 0.004)];
  for (let i = 0; i < 26; i++) r6.push(boite(-0.517, -0.512, 1.36 + i * 0.0212, 1.363 + i * 0.0212, 0.225, 0.685, 'castAlu'));
  r6.push(axeY([bague(0.21, 0.2, 0, 0.03, NOIR), disque(0.05, 0, 0.035, NOIR), ...rosace(6, 0.12, ([x, z], a) => S.at(S.box(0.16, 0.004, 0.06, 'plastic'), [x, 0.012, z], [0.45, -a, 0])), ...[0.09, 0.14, 0.19].map((r) => S.torus(r, 0.002, 'steel', { pos: [0, 0.036, 0] }))], '-x', [-0.64, 1.63, 0.455]));
  part('6', fus(r6), [0.6, 0.15, 0.25]);
  // 39 transformateur sous le toit
  part('39', S.at(fus([boite(-0.16, 0.16, 0, 0.26, -0.12, 0.12, COFFRET, 0.004), boite(-0.165, 0.165, 0.255, 0.262, -0.125, 0.125, COFFRET, 0.002), boite(-0.2, 0.2, -0.004, 0.004, -0.09, 0.09, COFFRET), axeY(bague(0.016, 0.009, 0, 0.008, 'steel'), 'z', [-0.1, 0.06, 0.12]), S.at(S.nameplate(0.1, 0.06), [0.03, 0.15, 0.1202]), ...Array.from({ length: 6 }, (_, i) => S.box(0.003, 0.1, 0.012, 'black', { pos: [0.1605, 0.12, -0.075 + i * 0.03] }))]), [-1.0, 1.72, -0.5]), [0.25, 0.75, -0.35]);

  // ------------------------------------------------ circuit d'eau, côté droit
  const t4 = [[-1.86, 0.62], [-1.6, 0.44], [-0.86, 0.44], [-0.86, 1.13], [-1.86, 1.13]], z0 = -0.735, z1 = -0.33, w4 = [];
  for (const z of [z0, z1]) w4.push(tole('z', t4, z, 0.005, J));
  t4.forEach((a, i) => { if (i === 3) return; const b = t4[(i + 1) % 5], l = Math.hypot(b[0] - a[0], b[1] - a[1]); w4.push(S.at(S.box(l, 0.005, z1 - z0, J), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (z0 + z1) / 2], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])])); });
  for (const [a, b, c2, d] of [[-1.865, -1.835, z0, z1], [-0.885, -0.855, z0, z1], [-1.865, -0.855, z0 - 0.003, z0 + 0.025], [-1.865, -0.855, z1 - 0.025, z1 + 0.003], [-1.14, -1.11, z0, z1]]) w4.push(boite(a, b, 1.118, 1.135, c2, d, J, 0.002));
  w4.push(boite(-1.835, -1.14, 1.112, 1.118, z0 + 0.02, z1 - 0.02), boite(-1.11, -0.885, 1.108, 1.113, z0 + 0.02, -0.53, 'steel'), pose(S.group(...poignee(0.1, 0.035, 0.005, 'steel')), [-1.48, 1.118, -0.53], [-PI / 2, 0, 0]), pose(S.group(...poignee(0.09, 0.035, 0.005, 'steel')), [-1.0, 1.113, -0.62], [-PI / 2, 0, 0]));
  for (const x of [-1.07, -1.0, -0.93]) w4.push(S.cyl(0.018, 0.03, 'brass', { seg: 6, pos: [x, 1.128, -0.44] }));
  for (const x of [-1.5, -1.2, -0.92]) for (const z of [-0.68, -0.4]) w4.push(S.cyl(0.02, 0.02, 'rubber', { pos: [x, 0.43, z] }));
  part('4', fus(w4), [0.1, -0.1, -1.25]);
  part('26', fus([boite(-1.72, -1.13, 1.19, 1.2, -0.72, -0.3, J), boite(-1.72, -1.71, 1.135, 1.2, -0.72, -0.3), boite(-1.14, -1.13, 1.135, 1.2, -0.72, -0.3), tole('z', arrondi([[-1.61, 1.2], [-1.37, 1.2], [-1.395, 1.27], [-1.4, 1.42, 0.02], [-1.58, 1.42, 0.02], [-1.585, 1.27]], 0.008), -0.332, 0.012, J, [[-1.49, 1.33, 0.064]]), ...[-1.6, -1.38].map((x) => tole('x', [[-0.338, 1.2], [-0.46, 1.2], [-0.338, 1.36]], x, 0.008))]), [0.1, 0.35, -1.15]);
  const pe = sub('P004', { quality: 0.8 });
  // Sous-ensemble pompe : le moteur HA-028 (25) est une ligne à part de la page 3, montée avec la pompe.
  part('24', S.at(pe, [-1.49, 1.33, -0.42]), [0.1, 0.65, -1.15]);
  part('41', fus([boite(-1.57, -1.41, 1.412, 1.418, -0.47, -0.35, NOIR), tole('x', rect(-0.47, 1.2, -0.35, 1.418), -1.57, 0.005, NOIR, [rect(-0.45, 1.25, -0.37, 1.38, 0.006)]), tole('x', rect(-0.47, 1.2, -0.35, 1.418), -1.41, 0.005, NOIR, [rect(-0.45, 1.25, -0.37, 1.38, 0.006)])]), [0.1, 0.95, -0.95]);
  // 19 prise d'eau A-060 et ses six boulons, sur la paroi avant côté droit
  const X19 = -0.713, Y19 = 0.72, Z19 = -0.52;
  part('19', S.at(fus(axeY([bague(0.062, 0.03, 0, 0.012, 'steel'), cylE('y', -0.09, 0.012, 0.034, 0, 0, 'castAlu'), cylE('y', 0.012, 0.055, 0.03, 0, 0, 'castAlu'), tour([[0, 0.055], [0.044, 0.055], [0.044, 0.125], [0.038, 0.142], [0.02, 0.152], [0, 0.154]], 'castAlu')], 'x'), cylE('y', -0.15, 0, 0.02, -0.06, 0, 'castAlu')), [X19, Y19, Z19]), [0.8, -0.1, -0.35]);
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; part('20', S.at(S.bolt(0.0127, 0.0318, 'zinc', { axis: 'x' }), [X19 + 0.012, Y19 + Math.sin(a) * 0.05, Z19 + Math.cos(a) * 0.05]), [0.95, -0.1 + Math.sin(a) * 0.08, -0.35 + Math.cos(a) * 0.08], { noLabel: i > 0 }); }
  // 21, 22, 29 : batterie sous le radiateur, côté des portes
  const xb = -1.16, yb = 0.36, zb = 0.52;
  part('22', S.at(fus([boite(-0.16, 0.16, 0.012, 0.2, -0.082, 0.082, 'black', 0.006), boite(-0.162, 0.162, 0.185, 0.205, -0.084, 0.084, 'plastic', 0.005), ...[-1, 1].map((s) => S.cyl(0.009, 0.02, 'brass', { pos: [s * 0.12, 0.214, 0.045] }))]), [xb, yb, zb]), [0, 0.1, 1.05]);
  part('21', S.at(fus([tole('y', rect(-0.185, -0.1, 0.185, 0.1, 0.02), 0.005, 0.008, 'plastic'), ...[[-0.18, 0], [0.18, 0]].map(([x]) => boite(x - 0.004, x + 0.004, 0.005, 0.19, -0.095, 0.095, 'plastic')), boite(-0.184, 0.184, 0.005, 0.19, -0.1, -0.093, 'plastic'), boite(-0.184, 0.184, 0.005, 0.19, 0.093, 0.1, 'plastic'), boite(-0.2, 0.2, 0.185, 0.205, -0.112, 0.112, 'plastic', 0.006), boite(-0.185, 0.185, 0.203, 0.252, -0.1, 0.1, 'plastic', 0.016), boite(-0.1, 0.1, 0.25, 0.262, -0.085, 0.085, 'plastic', 0.005), ...[-1, 1].map((s) => [boite(s * 0.13 - 0.03, s * 0.13 + 0.03, 0.16, 0.235, 0.108, 0.12, 'plastic', 0.004), S.tube([[s * 0.19, 0.17, -0.05], [s * 0.222, 0.15, -0.04], [s * 0.222, 0.15, 0.04], [s * 0.19, 0.17, 0.05]], 0.006, 'black', { ends: 'none', seg: 24 })])]), [xb, yb, zb]), [0, -0.05, 1.45]);
  const b29 = fus([boite(-0.03, 0.03, -0.006, 0.0, -0.13, 0.13, NOIR, 0.002), boite(-0.03, 0.03, 0, 0.17, -0.135, -0.129, NOIR, 0.002), boite(-0.03, 0.03, 0.165, 0.171, -0.135, -0.105, NOIR, 0.002), S.cyl(0.005, 0.17, 'zinc', { pos: [0, 0.085, 0.118], seg: 12 }), boite(-0.03, 0.03, 0, 0.03, 0.124, 0.13, NOIR, 0.002)]);
  part('29', S.at(b29, [xb - 0.11, yb, zb]), [-0.15, -0.25, 1.05]); part('29', S.at(copie(b29), [xb + 0.11, yb, zb]), [0.15, -0.25, 1.05], { noLabel: true });

  // ------------------------------------------------ 34, 35, 43, 42 : liaison au châssis et support d'écran
  // Bras : semelle boulonnée haute, caisson qui descend en biais vers le châssis (couverture et page 3)
  const bras = (s) => {
    const o = [boite(-0.695, -0.683, 1.0, 1.4, 0.4, 0.5, J, 0.002), boulons([[-0.683, 1.36, 0.425], [-0.683, 1.36, 0.475], [-0.683, 1.2, 0.425], [-0.683, 1.2, 0.475]], 0.012, 'x')];
    const q = [[0.4, 1.12], [0.5, 1.12], [0.36, 0.56], [0.25, 0.56]];
    o.push(tole('x', q, -0.632, 0.008), ...[[0.4, 0.25], [0.5, 0.36]].map(([a, b]) => { const l = Math.hypot(a - b, 0.56); return S.at(S.box(0.06, l, 0.008, J), [-0.662, 0.84, (a + b) / 2], [Math.atan2(a - b, 0.56), 0, 0]); }), S.at(S.box(0.012, 0.13, 0.12, J), [-0.63, 0.6, 0.3]), boulons([[-0.624, 0.63, 0.27], [-0.624, 0.63, 0.33], [-0.624, 0.57, 0.27], [-0.624, 0.57, 0.33]], 0.012, 'x'));
    return s > 0 ? fus(o) : miroir(S.group(...o));
  };
  part('35', bras(1), [0.45, -0.1, 0.55]); part('34', bras(-1), [0.45, -0.1, -0.55]);
  part('43', fus(tole('x', arrondi([[-0.36, 0.535], [-0.26, 0.535], [-0.24, 0.56], [-0.24, 0.665], [-0.36, 0.665]], 0.004), -0.642, 0.01, J, [[-0.27, 0.63, 0.007], [-0.33, 0.63, 0.007], [-0.27, 0.57, 0.007], [-0.33, 0.57, 0.007]])), [0.65, -0.1, -0.4]);
  part('42', S.at(fus([tole('y', rect(-0.045, -0.035, 0.045, 0.035, 0.004), 0.004, 0.008, NOIR, [[-0.034, 0, 0.005], [0.034, 0, 0.005]]), tole('y', rect(-0.016, -0.016, 0.016, 0.016, 0.003), 0.055, 0.1, NOIR, [rect(-0.0125, -0.0125, 0.0125, 0.0125)]), S.weld([[-0.016, 0.009, -0.016], [0.016, 0.009, -0.016], [0.016, 0.009, 0.016], [-0.016, 0.009, 0.016]], 0.005, NOIR, { closed: true })]), [-0.48, 1.6, 0.1]), [0.35, 0.45, 0.1]);
  teinte(null);
  return { view: { dir: [-0.75, 0.42, 1] } };
}
