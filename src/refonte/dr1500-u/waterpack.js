// Waterpack PA701 (p. 9) et groupe de pompe à eau PA037 (p. 10). Repère local : origine au sol, +Z = façade ouverte,
// X = largeur. Aucune cote au manuel : 1,00 × 0,72 × 1,00 m déduits de la pompe KF40, seule pièce de taille connue.
import { S, THREE, PO, MAT, lettres, retrait, arrondi, rect, cercle, oblong, tole, pave, tubeCarre, pliage, fusion, copie, cylE, coude, boulon, chaine, pignon, visCreuse, loft, jonc } from './_outils.js';
import { brancher, prise } from './boyaux.js';

const { at, group } = S;
const R = 'red';
const BX = 0.5, BZ = 0.36, HT = 0.985, T = 0.035;
export const POSE_POMPE = [-0.03, 0.655, -0.03];
/** Départ de l'eau vers la foreuse : orifice de refoulement de la KF40, côté droit de la culasse (petit orifice du haut). */
export const EAU = { p: [-0.024, 0.9, 0.142], d: [1, 0, 0] };
/** Aspiration : gros orifice du bas de la culasse, et coude du débitmètre qui l'alimente. */
const ASPIRATION = { p: [-0.024, 0.775, 0.148], d: [1, 0, 0] }, COUDE = { p: [0.394, 0.818, 0.275], d: [0, -1, 0] };
/** Arrivée d'huile du moteur HA-028 (repère du waterpack). */
export const HUILE = [0.315, 0.86, 0.02];
const vx = (o, s, p) => at(group(o), p, [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]);
const vz = (o, s, p) => at(group(o), p, [s > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]);
const tete = (d = 0.0095) => S.bolt(d, 0.006, 'zinc', { washer: true });

function caisse(fin = false) {
  const g = [], t = (a, b) => g.push(tubeCarre(a, b, T, T, R));
  // Deux traîneaux transversaux à bouts relevés, percés de deux passages de fourches.
  for (const s of [-1, 1]) {
    const c = arrondi([[-0.6, 0.13], [-0.6, 0.075], [-0.525, 0, 0.01], [0.525, 0, 0.01], [0.6, 0.075], [0.6, 0.13]], 0.004), tr = [-0.36, 0.2].map((x) => rect(x, 0.026, x + 0.165, 0.106, 0.004));
    for (const dz of [-0.06, 0.06]) g.push(tole(c, 0.0065, R, { c: s * 0.365 + dz, holes: tr }));
    g.push(pave(-0.598, 0.598, 0.124, 0.13, s * 0.365 - 0.06, s * 0.365 + 0.06, R), pave(-0.52, 0.52, 0, 0.006, s * 0.365 - 0.06, s * 0.365 + 0.06, R));
    for (const x of [-0.36, 0.2]) for (const [a, b, u, v] of [[x - 0.006, x, 0.02, 0.112], [x + 0.165, x + 0.171, 0.02, 0.112], [x, x + 0.165, 0.02, 0.026], [x, x + 0.165, 0.106, 0.112]]) g.push(pave(a, b, u, v, s * 0.365 - 0.068, s * 0.365 + 0.068, R));
    for (const q of [-1, 1]) g.push(at(group(loft([[[-0.0032, 0, -0.06], [0.0032, 0, -0.06], [0.0032, 0, 0.06], [-0.0032, 0, 0.06]], [[-0.0032, 0.106, -0.06], [0.0032, 0.106, -0.06], [0.0032, 0.106, 0.06], [-0.0032, 0.106, 0.06]]], R)), [q * 0.525, 0.0, s * 0.365], [0, 0, -q * 0.79]));
    // Oreilles d'attache aux quatre coins.
    for (const q of [-1, 1]) g.push(tole(arrondi([[q * 0.49, 0.128], [q * 0.588, 0.128], [q * 0.588, 0.2, 0.03], [q * 0.52, 0.215, 0.03], [q * 0.49, 0.215]], 0.002), 0.0127, R, { c: s * (BZ + 0.012), holes: [[q * 0.555, 0.175, 0.0115]] }));
  }
  // Ossature : quatre montants, lisses, traverse de façade sur équerres boulonnées.
  for (const x of [-1, 1]) for (const z of [-1, 1]) t([x * (BX - T / 2 - 0.003), 0.13, z * (BZ - T / 2 - 0.003)], [x * (BX - T / 2 - 0.003), 0.93, z * (BZ - T / 2 - 0.003)]);
  for (const y of [0.147, 0.62, 0.912]) { t([-BX + 0.04, y, BZ - T / 2 - 0.003], [BX - 0.04, y, BZ - T / 2 - 0.003]); t([-BX + 0.04, y, -BZ + T / 2 + 0.003], [BX - 0.04, y, -BZ + T / 2 + 0.003]); }
  for (const x of [-1, 1]) for (const y of [0.147, 0.912]) t([x * (BX - T / 2 - 0.003), y, -BZ + 0.04], [x * (BX - T / 2 - 0.003), y, BZ - 0.04]);
  for (const x of [-1, 1]) g.push(S.box(0.05, 0.045, 0.05, R, { r: 0.004, pos: [x * (BX - 0.022), 0.912, BZ - 0.018] }), vz(tete(), 1, [x * (BX - 0.022), 0.912, BZ + 0.008]));
  // Flancs : trou en goutte, entailles du bas, bord supérieur roulé vers l'avant et garni d'un jonc noir.
  const goutte = arrondi([[-0.015, 0.83, 0.008], [0.012, 0.79, 0.03], [0.03, 0.72, 0.03], [0.02, 0.665, 0.025], [-0.02, 0.665, 0.025], [-0.022, 0.71, 0.03], [-0.008, 0.76, 0.03], [-0.018, 0.8, 0.02]], 0, 5);
  const fl = arrondi([[-BZ, 0.27], [-BZ + 0.1, 0.27, 0.004], [-BZ + 0.1, 0.165], [BZ - 0.07, 0.165], [BZ - 0.07, 0.28, 0.004], [BZ, 0.28], [BZ, HT, 0.085], [-BZ, HT, 0.01]], 0, 8);
  for (const s of [-1, 1]) {
    g.push(tole(fl, 0.003, R, { plan: 'zy', c: s * (BX + 0.0005), holes: [goutte] }));
    // Jonc fendu à cheval sur la rive : il suit l'arrondi de rayon 85 mm du flanc, bouts fermés (ce n'est pas un boyau).
    g.push(jonc([[s * BX, 0.62, BZ - 0.0008], [s * BX, 0.76, BZ - 0.0008], ...[0, 15, 30, 45, 60, 75, 90].map((d) => { const a = (d * Math.PI) / 180, q = 0.0842; return [s * BX, HT - 0.085 + Math.sin(a) * q, BZ - 0.085 + Math.cos(a) * q]; }), [s * BX, HT - 0.0008, 0.1], [s * BX, HT - 0.0008, -0.1], [s * BX, HT - 0.0008, -BZ + 0.012]], 0.0052, 'rubber', { radial: 10, pas: 3.2 }));
    // Barres de levage plates, bout rond percé, trois boulons.
    for (const z of [-0.315, 0.3]) {
      g.push(tole(arrondi([[z - 0.024, 0.7], [z + 0.024, 0.7], [z + 0.024, 1.085, 0.0235], [z - 0.024, 1.085, 0.0235]], 0.004, 8), 0.0127, R, { plan: 'zy', c: s * (BX + 0.0085), holes: [[z, 1.058, 0.0115]] }));
      for (const y of [0.735, 0.81, 0.885]) g.push(vx(tete(), s, [s * (BX + 0.0149), y, z]));
    }
    for (const [y, z] of [[0.33, -0.33], [0.33, 0.33], [0.6, -0.33], [0.95, -0.1]]) g.push(vx(tete(0.0063), s, [s * (BX + 0.002), y, z]));
  }
  // Façade : tôle basse à trou rond, volet rabattu sur charnière piano, trois taquets.
  g.push(tole(rect(-BX, 0.15, BX, 0.605, 0.004), 0.003, R, { c: BZ + 0.0005, holes: [[-0.24, 0.235, 0.056]] }));
  g.push(tole(rect(-BX, 0.35, BX, 0.612, 0.006), 0.003, R, { c: BZ + 0.0085 }));
  g.push(pave(-0.35, 0.35, 0.574, 0.6, BZ + 0.01, BZ + 0.0122, 'zinc'));
  for (let i = 0; i < 18; i++) g.push(at(S.cyl(0.0042, 0.0365, 'zinc', { axis: 'x', seg: 12 }), [-0.33 + i * 0.0388, 0.612, BZ + 0.012]));
  for (const x of [-0.31, 0, 0.31]) g.push(vz(tete(0.0063), 1, [x, 0.584, BZ + 0.0122]));
  for (const x of [-0.42, 0, 0.36]) g.push(tole(arrondi([[x - 0.028, 0.637], [x + 0.028, 0.637], [x + 0.022, 0.68, 0.014], [x - 0.022, 0.68, 0.014]], 0.002), 0.004, R, { c: BZ - 0.02, holes: [[x, 0.665, 0.0042]] }));
  // Marque du fabricant du volet, en relief noir : trois petites boucles (illisible sur la feuille).
  if (fin) g.push(at(group(lettres('DR', 0.045, { e: 0.009, t: 0.0012, material: MAT.encre })), [-0.42, 0.43, BZ + 0.0106]));
  else for (let i = 0; i < 3; i++) g.push(at(S.torus(0.009, 0.0022, 'black', { axis: 'z' }), [-0.44 + i * 0.017, 0.425, BZ + 0.0105]));
  // Dos, bande fixe du dessus, charnière et couvercle ouvert à lèvre roulée, deux vérins à gaz.
  g.push(tole(rect(-BX, 0.15, BX, HT - 0.005, 0.004), 0.003, R, { c: -BZ - 0.0005 }));
  const zh = -0.165;
  g.push(pave(-BX, BX, HT - 0.002, HT + 0.001, -BZ, zh, R), pave(-BX + 0.02, BX - 0.02, HT - 0.03, HT - 0.002, zh - 0.02, zh - 0.002, R), pave(-0.43, 0.43, HT + 0.001, HT + 0.003, zh - 0.028, zh, 'zinc'));
  for (let i = 0; i < 22; i++) g.push(at(S.cyl(0.0042, 0.0365, 'zinc', { axis: 'x', seg: 12 }), [-0.4075 + i * 0.0388, HT + 0.004, zh + 0.002]));
  if (fin) {
    // Dos : tôle repliée sur son pourtour, soudée par bouts aux flancs ; façade ourlée ; charnière plus lisible.
    const c = rect(-BX, 0.15, BX, HT - 0.005, 0.004);
    g.push(tole(retrait(c, 0.003), 0.004, R, { c: -BZ - 0.0035, holes: [retrait(c, 0.02)] }), cylE([-BX, HT - 0.001, -BZ - 0.001], [BX, HT - 0.001, -BZ - 0.001], 0.0055, R, 12), cylE([-BX, 0.61, BZ + 0.007], [-0.36, 0.61, BZ + 0.007], 0.005, R, 10), cylE([0.36, 0.61, BZ + 0.007], [BX, 0.61, BZ + 0.007], 0.005, R, 10));
    for (const s of [-1, 1]) for (let y = 0.2; y < 0.9; y += 0.165) g.push(S.weld([[s * (BX + 0.0005), y, -BZ - 0.0015], [s * (BX + 0.0005), y + 0.075, -BZ - 0.0015]], 0.01, MAT.cordon));
    for (let i = 0; i < 11; i++) g.push(at(S.cyl(0.0078, 0.075, i % 2 ? 'zinc' : 'steel', { axis: 'x', seg: 14 }), [-0.395 + i * 0.079, HT + 0.0045, zh + 0.001]));
  }
  const L = 0.44, cv = [pliage([[0, 0], [L, 0], [L + 0.085, -0.075]], 0.003, 2 * BX + 0.01, R, { r: 0.06 })];
  if (fin) {   // couvercle en caisson : joues repliées, lèvre ourlée
    for (const s of [-1, 1]) cv.push(tole([[0.012, 0.001], [L + 0.004, 0.001], [L + 0.05, -0.028], [L + 0.082, -0.072], [L + 0.05, -0.078], [L - 0.012, -0.03], [0.012, -0.03]], 0.003, R, { c: s * (BX + 0.0036) }), S.weld([[L - 0.05, -0.002, s * (BX + 0.0052)], [L + 0.02, -0.006, s * (BX + 0.0052)]], 0.007, MAT.cordon));
    cv.push(cylE([L + 0.084, -0.0745, -BX - 0.005], [L + 0.084, -0.0745, BX + 0.005], 0.0052, R, 12));
  }
  cv.push(S.tube([[L + 0.03, 0.004, -0.06], [L + 0.04, 0.034, -0.055], [L + 0.043, 0.038, -0.03], [L + 0.043, 0.038, 0.03], [L + 0.04, 0.034, 0.055], [L + 0.03, 0.004, 0.06]], 0.007, 'black', { seg: 24 }), S.box(0.03, 0.005, 0.03, 'black', { pos: [L + 0.02, 0.002, -0.06] }), S.box(0.03, 0.005, 0.03, 'black', { pos: [L + 0.02, 0.002, 0.06] }));
  g.push(at(group(at(group(...cv), [0, 0, 0], [0, -Math.PI / 2, 0])), [0, HT + 0.006, zh + 0.002], [-1.66, 0, 0]));
  for (const s of [-1, 1]) {
    const a = [s * 0.455, 0.94, 0.09], b = [s * 0.455, 1.165, zh + 0.022], m = [a[0], a[1] + (b[1] - a[1]) * 0.55, a[2] + (b[2] - a[2]) * 0.55];
    g.push(cylE(a, m, 0.009, 'black', 18), cylE(m, b, 0.0042, 'chrome', 14), at(S.ball(0.0085, 'steel'), a), at(S.ball(0.0075, 'steel'), b), S.box(0.03, 0.035, 0.008, 'black', { r: 0.002, pos: [b[0], b[1], b[2] - 0.0175] }), S.box(0.02, 0.03, 0.02, R, { pos: [a[0] + s * 0.018, a[1] - 0.003, a[2]] }));
  }
  // Plaquette à deux trous et deux loquets noirs sur la lisse arrière.
  g.push(tole(rect(-0.33, 0.84, -0.24, 0.888, 0.003), 0.004, R, { c: -BZ + 0.045, holes: [[-0.305, 0.864, 0.006], [-0.265, 0.864, 0.006]] }));
  for (const x of [-0.05, 0.34]) g.push(S.box(0.035, 0.075, 0.03, 'black', { r: 0.006, pos: [x, 0.885, -BZ + 0.055] }), S.box(0.09, 0.035, 0.005, R, { pos: [x, 0.885, -BZ + 0.043] }));
  return fusion(...g);
}

/** branche : vrai dans la place de travail (P001) ; le débitmètre y est relié à l'aspiration de la pompe. */
export function P009(api, { branche = false, fin = false } = {}) {
  api.part(1, caisse(fin), [0, 0, 0], { labelAt: [BX, 0.5, 0.1] });
  // Réservoir : cuve ouverte à rebord, trois traverses, bride ronde, indicateur de niveau, sortie basse.
  const x0 = -0.41, x1 = 0.41, z0 = -0.29, z1 = 0.23, y0 = 0.17, y1 = 0.635, e = 0.004, A = 'inox', c = [];
  c.push(pave(x0, x1, y0, y0 + e, z0, z1, A), pave(x0, x1, y0, y1, z0, z0 + e, A), pave(x0, x0 + e, y0, y1, z0, z1, A));
  c.push(tole(rect(x0, y0, x1, y1), e, A, { c: z1 - e / 2, holes: [oblong([-0.31, 0.6], [-0.26, 0.6], 0.007), oblong([0.23, 0.6], [0.28, 0.6], 0.007), [-0.2, 0.225, 0.022]] }), tole(rect(z0, y0, z1, y1), e, A, { plan: 'zy', c: x1 - e / 2, holes: [[0.11, 0.55, 0.03]] }));
  for (const [a, b, u, v] of [[x0, x1, z0, z0 + 0.03], [x0, x1, z1 - 0.03, z1], [x0, x0 + 0.03, z0, z1], [x1 - 0.03, x1, z0, z1], [-0.185, -0.145, z0, z1], [0.2, 0.24, z0, z1]]) c.push(pave(a, b, y1 - 0.008, y1 - 0.004, u, v, A), pave(a, b, y1 - 0.03, y1 - 0.004, u, u + 0.003 + (b - a > 0.5 ? 0 : 0), A));
  c.push(pave(x0, -0.165, y1 - 0.03, y1 - 0.006, z0 + 0.13, z0 + 0.15, A), at(S.ring(0.052, 0.03, 0.008, A, { axis: 'x', seg: 36 }), [x1 + 0.004, 0.55, 0.11]), ...[0, 1, 2, 3, 4, 5].map((i) => vx(S.bolt(0.0063, 0.012, 'zinc'), 1, [x1 + 0.008, 0.55 + Math.sin(i * 1.047) * 0.041, 0.11 + Math.cos(i * 1.047) * 0.041])));
  c.push(at(S.ring(0.028, 0.0215, 0.022, A, { axis: 'z', seg: 32 }), [-0.2, 0.225, z1 + 0.008]), pave(x0 - 0.03, x0, 0.36, 0.56, z1 - 0.012, z1 - 0.009, A));
  for (const [x, z] of [[-0.375, -0.26], [-0.355, -0.245], [-0.335, -0.26]]) c.push(cylE([x, y1 - 0.09, z], [x, y1 + 0.004, z], 0.006, 'black', 12));
  for (const z of [-0.18, 0.1]) c.push(S.box(0.02, 0.025, 0.03, A, { pos: [x1 + 0.008, y0 + 0.012, z] }));
  api.part(2, fusion(...c), [-1.0, 0, 0.35], { labelAt: [-0.1, 0.45, z1] });
  // Trois couvercles à poignée en fil plié.
  const couv = (a, b) => { const m = (a + b) / 2, zp = 0.06; return fusion(pave(a, b, y1 - 0.0035, y1 - 0.0005, z0 + 0.004, z1 - 0.004, 'galva'), S.tube([[m - 0.045, y1 - 0.004, zp], [m - 0.045, y1 + 0.028, zp], [m - 0.035, y1 + 0.036, zp], [m + 0.035, y1 + 0.036, zp], [m + 0.045, y1 + 0.028, zp], [m + 0.045, y1 - 0.004, zp]], 0.0042, 'zinc', { seg: 28 })); };
  api.part(4, couv(x0 + 0.003, -0.168), [-1.0, 0.35, 0.35]); api.part(5, couv(-0.164, 0.218), [-1.0, 0.42, 0.35]); api.part(6, couv(0.222, x1 - 0.003), [-1.0, 0.35, 0.35]);
  api.part(3, at(group(api.sub('P010')), POSE_POMPE), [0, 1.0, 0.1]);
  // Débitmètre électromagnétique entre deux bouts de tuyau : à gauche, le boyau en C qui plonge dans le réservoir (bout
  // coupé, sans raccord, comme au dessin) ; à droite, le coude vers le bas.
  const D = [], yd = 0.86, zd = 0.275, G = 'galva';
  D.push(cylE([0.06, yd, zd], [0.36, yd, zd], 0.0135, G, 20), S.box(0.075, 0.052, 0.05, 'gunmetal', { r: 0.005, pos: [0.21, yd, zd] }), S.box(0.05, 0.028, 0.044, 'black', { r: 0.004, pos: [0.21, yd + 0.038, zd] }), at(S.cyl(0.006, 0.016, 'zinc', { seg: 14 }), [0.232, yd + 0.058, zd]));
  for (const x of [0.16, 0.26, 0.355]) D.push(at(S.cyl(0.019, 0.02, G, { axis: 'x', seg: 6 }), [x, yd, zd]));
  D.push(S.tube([[0.355, yd, zd], [0.368, yd, zd], [0.3805, yd - 0.0035, zd], [0.3905, yd - 0.0135, zd], [0.394, yd - 0.026, zd], [0.394, yd - 0.036, zd]], 0.0175, G, { seg: 20, radial: 18, ends: 'none' }), at(S.cyl(0.0205, 0.012, G, { seg: 24 }), [0.394, yd - 0.036, zd]));
  if (!branche) D.push(at(S.cyl(0.0195, 0.012, 'brass', { seg: 6 }), [0.394, yd - 0.048, zd]), at(S.cyl(0.0125, 0.024, 'brass', { seg: 18 }), [0.394, yd - 0.064, zd]));
  // Deux colliers de serrage sur le boyau, puis le passe-tôle par où il entre dans le réservoir (place supposée).
  for (const x of [0.066, 0.04]) D.push(at(S.ring(0.0148, 0.0124, 0.009, 'zinc', { axis: 'x', seg: 24 }), [x, yd, zd]), S.box(0.012, 0.007, 0.012, 'zinc', { r: 0.001, pos: [x, yd + 0.0165, zd] }));
  D.push(at(S.torus(0.0155, 0.0042, 'rubber'), [-0.115, y1 + 0.001, 0.2]));
  const bo = S.tube([[0.085, yd, zd], [0.045, yd, zd], [0.0, yd - 0.004, zd], [-0.055, yd - 0.028, zd - 0.004], [-0.095, yd - 0.075, zd - 0.018], [-0.113, yd - 0.14, zd - 0.05], [-0.116, y1 + 0.02, 0.203], [-0.115, y1 - 0.03, 0.2], [-0.095, 0.51, 0.19], [-0.04, 0.42, 0.18], [0.04, 0.375, 0.17], [0.12, 0.365, 0.165]], 0.0125, 'grey', { seg: 64, radial: 14, ends: 'none' });
  api.part(7, group(fusion(...D), bo), [0.35, 0.95, 0.5], { labelAt: [0.21, yd + 0.05, zd] });
  if (branche) api.add(brancher(prise(COUDE.p, COUDE.d), prise(ASPIRATION.p, ASPIRATION.d), 0.015, { versA: [-1, 0, -0.62], sol: null, mou: 1.012, tours: 160 }));
  // Réducteur de pression sur l'arrivée d'eau, dans l'entaille du flanc droit.
  api.part(8, at(fusion(S.box(0.055, 0.045, 0.045, 'brass', { r: 0.008 }), at(S.lathe([[0, 0.02], [0.024, 0.02], [0.024, 0.032], [0.02, 0.038], [0.018, 0.1], [0.012, 0.112], [0.0055, 0.114], [0.0055, 0.13], [0, 0.13]], 'brass', { seg: 28 }), [0, 0, 0]), at(S.cyl(0.0095, 0.01, 'zinc', { seg: 6 }), [0, 0.118, 0]), at(S.cyl(0.017, 0.022, 'brass', { axis: 'x', seg: 6 }), [0.034, 0, 0]), at(S.lathe([[0.008, 0.045], [0.012, 0.045], ...S.thread(0.0125, 0.047, 0.066, { maxTurns: 5 }), [0.008, 0.068], [0.008, 0.045]], 'brass', { axis: 'x', seg: 18 }), [0, 0, 0]), at(S.cyl(0.02, 0.012, 'brass', { seg: 6 }), [0, -0.027, 0]), at(S.cyl(0.014, 0.03, 'brass', { axis: 'x', seg: 18 }), [-0.038, 0, 0])), [0.455, 0.215, -0.31]), [0.5, 0.0, 0]);
  api.part(9, at(fusion(S.lathe([[0, -0.075], [0.022, -0.071], [0.034, -0.055], [0.034, 0.005], [0.022, 0.021], [0, 0.025]], 'white', { axis: 'x', seg: 32 }), at(S.ring(0.045, 0.012, 0.01, 'brass', { axis: 'x', seg: 36 }), [0.055, 0, 0]), at(S.cyl(0.009, 0.05, 'brass', { axis: 'x', seg: 14 }), [0.04, 0, 0]), at(S.cyl(0.026, 0.085, 'brass', { axis: 'x', seg: 28 }), [0.1, 0, 0]), S.box(0.034, 0.13, 0.034, 'brass', { r: 0.004, pos: [0.12, -0.065, 0] })), [0.02, 0.42, -0.1]), [-0.75, 0.1, 0.9]);
  return { view: { dir: [0.75, 0.55, 1] } };
}

// ================================================================== p. 10 : pompe à eau
// Repère : dessous du support à y = 0 ; +Z = culasse de la pompe, +X = arbre et moteur hydraulique.
const YA = 0.205, XP = 0.02;       // axe de l'arbre, plan du flanc de la pompe
export function P010(api) {
  const g = [], H = 0.075, t = 0.006, x0 = -0.255, x1 = 0.2, z0 = -0.2, z1 = 0.2;
  // Support en tôle pliée : dessus percé, deux joues à dégagement et trous, console du moteur à gousset.
  g.push(tole(rect(x0, z0, x1, z1, 0.004), t, R, { plan: 'xz', c: H - t / 2, holes: [[-0.17, -0.1, 0.007], [-0.03, -0.1, 0.007], [-0.17, 0.05, 0.007], [-0.03, 0.05, 0.007], [0.1, 0.13, 0.0045], [0.14, 0.13, 0.0045]] }));
  const joue = arrondi([[x0, H - 0.003, 0.012], [x1, H - 0.003, 0.012], [x1, 0, 0.004], [x1 - 0.07, 0, 0.03], [x1 - 0.1, H * 0.5, 0.025], [x0 + 0.1, H * 0.5, 0.025], [x0 + 0.07, 0, 0.03], [x0, 0, 0.004]], 0, 6);
  for (const z of [z0 + 0.003, z1 - 0.003]) g.push(tole(joue, t, R, { c: z, holes: [[x0 + 0.032, 0.042, 0.009], [x1 - 0.032, 0.042, 0.009], [x0 + 0.018, 0.013, 0.003], [x1 - 0.018, 0.013, 0.003]] }));
  for (const x of [x0 + 0.003, x1 - 0.003]) g.push(pave(x - 0.003, x + 0.003, 0, H - 0.004, z0 + 0.004, z1 - 0.004, R), pave(x - (x > 0 ? 0.03 : 0.003), x + (x > 0 ? 0.003 : 0.03), 0, t, z0 + 0.004, z1 - 0.004, R));
  const zx = -0.05, xm = 0.185;     // axe de l'arbre en Z, plan de la console
  g.push(tole(rect(zx - 0.07, H, zx + 0.07, YA + 0.07, 0.01), 0.0127, R, { plan: 'zy', c: xm, holes: [[zx, YA, 0.041], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [zx + a * 0.054, YA + b * 0.054, 0.0066]))] }));
  g.push(tole([[xm - 0.09, H], [xm - 0.006, H], [xm - 0.006, 0.17], [xm - 0.02, 0.17]], 0.009, R, { c: zx - 0.072 }), S.weld([[xm - 0.0075, H + 0.002, zx - 0.065], [xm - 0.0075, H + 0.002, zx + 0.065]], 0.006, MAT.cordon));
  api.part(1, fusion(...g), [0, -0.12, 0], { labelAt: [0.05, H, 0.17] });
  // KF40 : carter d'embiellage nervuré, corps, culasse en deux étages à trois soupapes, bouchons, bout d'arbre.
  const B = 'charcoal', K = 'steel', p = [], xa = -0.235, xb = 0.0, cx = (xa + xb) / 2, w = xb - xa;
  const bloc = (z, a, b, y0, y1, k = 0.02) => arrondi([[a + k, y0], [b - k, y0], [b, y0 + k], [b, y1 - k], [b - k, y1], [a + k, y1], [a, y1 - k], [a, y0 + k]], 0.008, 2).map(([x, y]) => [x, y, z]);
  p.push(loft([bloc(-0.19, xa + 0.015, xb - 0.015, H + 0.02, H + 0.2, 0.03), bloc(-0.17, xa, xb, H + 0.005, H + 0.225, 0.03), bloc(0.02, xa, xb, H + 0.005, H + 0.225, 0.03), bloc(0.045, xa + 0.02, xb - 0.02, H + 0.02, H + 0.205)], B, { lisse: 0.45 }));
  p.push(loft([bloc(0.04, xa + 0.022, xb - 0.022, H + 0.025, H + 0.185), bloc(0.125, xa + 0.022, xb - 0.022, H + 0.025, H + 0.185)], B, { lisse: 0.45 }));
  for (const x of [xa + 0.015, cx - 0.03, cx + 0.03, xb - 0.015]) p.push(S.box(0.009, 0.012, 0.17, B, { r: 0.003, pos: [x, H + 0.228, -0.075] }));
  for (const [x, z] of [[xa + 0.02, -0.16], [xb - 0.02, -0.16], [xa + 0.02, 0.005], [xb - 0.02, 0.005]]) p.push(at(S.cyl(0.011, 0.016, B, { seg: 20 }), [x, H + 0.228, z]), at(S.cyl(0.0085, 0.008, 'zinc', { seg: 6 }), [x, H + 0.24, z]), S.box(0.035, 0.03, 0.03, B, { r: 0.004, pos: [x, H + 0.012, z] }));
  p.push(at(S.torus(0.017, 0.006, B, { axis: 'x' }), [cx, H + 0.225, 0.07]), at(S.lathe([[0, 0], [0.016, 0], [0.016, 0.012], [0.02, 0.014], [0.02, 0.026], [0, 0.028]], 'black', { seg: 24 }), [cx, H + 0.225, -0.13]), at(S.nameplate(0.075, 0.03), [cx, H + 0.2262, -0.055], [-Math.PI / 2, 0, 0]));
  // Culasse : étage de refoulement (haut), bandeau des tampons, étage d'aspiration (bas) à trois bouchons.
  p.push(loft([bloc(0.12, xa + 0.008, xb - 0.008, H + 0.015, H + 0.2, 0.012), bloc(0.215, xa + 0.008, xb - 0.008, H + 0.015, H + 0.2, 0.012)], K, { lisse: 0.3 }));
  p.push(S.box(w - 0.004, 0.066, 0.035, K, { r: 0.01, pos: [cx, H + 0.1, 0.222] }), S.box(w - 0.02, 0.02, 0.08, K, { r: 0.004, pos: [cx, H + 0.205, 0.168] }));
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 0.066;
    p.push(vz(S.bolt(0.0135, 0.01, 'zinc', { washer: true }), 1, [x, H + 0.1, 0.24]), vz(S.bolt(0.0185, 0.012, 'zinc', { washer: true }), 1, [x, H + 0.157, 0.216]));
    p.push(loft([[[x - 0.02, H + 0.192, 0.214], [x + 0.02, H + 0.192, 0.214], [x + 0.024, H + 0.145, 0.214], [x - 0.024, H + 0.145, 0.214]], [[x - 0.004, H + 0.186, 0.228], [x + 0.004, H + 0.186, 0.228], [x + 0.02, H + 0.148, 0.228], [x - 0.02, H + 0.148, 0.228]]], K), loft([[[x - 0.026, H + 0.064, 0.214], [x + 0.026, H + 0.064, 0.214], [x + 0.012, H + 0.02, 0.214], [x - 0.012, H + 0.02, 0.214]], [[x - 0.02, H + 0.06, 0.228], [x + 0.02, H + 0.06, 0.228], [x + 0.005, H + 0.026, 0.228], [x - 0.005, H + 0.026, 0.228]]], K));
    p.push(at(S.cyl(0.019, 0.012, 'zinc', { seg: 6 }), [x, H + 0.008, 0.17]), at(S.cyl(0.021, 0.006, K, { seg: 28 }), [x, H + 0.015, 0.17]));
  }
  for (const x of [-0.105, -0.035, 0.035, 0.105]) p.push(at(S.bolt(0.0095, 0.01, 'zinc', { washer: true }), [cx + x * 0.95, H + 0.215, 0.168]));
  for (const [x, y] of [[-0.098, 0.1], [0.098, 0.1], [-0.034, 0.122], [0.034, 0.122], [-0.034, 0.078], [0.034, 0.078]]) p.push(vz(S.bolt(0.0095, 0.01, 'zinc', { washer: true }), 1, [cx + x, H + y, 0.24]));
  for (const s of [-1, 1]) { const x = cx + s * (w / 2 - 0.004); p.push(at(S.ring(0.026, 0.016, 0.02, K, { axis: 'x', seg: 28 }), [x, H + 0.045, 0.178]), at(S.cyl(0.0162, 0.018, 'black', { axis: 'x', seg: 20 }), [x, H + 0.045, 0.178]), at(S.ring(0.02, 0.012, 0.016, K, { axis: 'x', seg: 28 }), [x, H + 0.17, 0.172]), at(S.cyl(0.0122, 0.014, 'black', { axis: 'x', seg: 20 }), [x, H + 0.17, 0.172])); }
  p.push(at(S.lathe([[0, 0], [0.056, 0], [0.056, 0.006], [0.05, 0.012], [0.032, 0.014], [0.032, 0.018], [0.02, 0.018], [0.02, 0.095], [0.0185, 0.0965], [0, 0.0965]], B, { axis: 'x', seg: 48 }), [xb - 0.004, YA, zx]), cylE([xb + 0.014, YA, zx], [xb + 0.092, YA, zx], 0.0201, 'steel', 28), S.box(0.05, 0.005, 0.012, 'steel', { pos: [xb + 0.06, YA + 0.0215, zx] }));
  for (let i = 0; i < 8; i++) p.push(vx(S.bolt(0.0063, 0.01, 'zinc'), 1, [xb + 0.002, YA + Math.sin(i * 0.785) * 0.049, zx + Math.cos(i * 0.785) * 0.049]));
  api.part(2, fusion(...p), [-0.28, 0.12, 0], { labelAt: [cx, H + 0.23, -0.02] });
  // Accouplement à chaîne double 5015 / 5016, pas de 5/8 po ; dents telles que listées.
  const pas = 0.625 * PO, xc = 0.1, ec = 0.0181, moy = (n, tr, s) => fusion(at(pignon(n, pas, 0.0087, 'steel', { trou: tr }), [0, 0, 0], [0, Math.PI / 2, 0]), at(S.shell(0.029, tr, 0.026, 'steel', { axis: 'x', seg: 32 }), [s * 0.017, 0, 0]));
  api.part(4, at(moy(15, 0.02, -1), [xc - ec / 2, YA, zx]), [-0.02, 0.24, 0]);
  api.part(6, at(moy(16, 0.0159, 1), [xc + ec / 2, YA, zx]), [0.1, 0.24, 0]);
  const rc = pas / 2 / Math.sin(Math.PI / 15.5), n = 16, tour = Array.from({ length: 64 }, (_, i) => [Math.cos(i / 32 * Math.PI) * rc, Math.sin(i / 32 * Math.PI) * rc]);
  void n;
  api.part(5, at(group(at(chaine(tour, pas, { rangs: 2, ecart: ec }), [0, 0, 0], [0, Math.PI / 2, 0])), [xc, YA, zx]), [0.04, 0.24, 0]);
  // Garde en U à fenêtres arrondies.
  const gd = [], ga = 0.035, gb = 0.168, gy = YA + 0.075, gz = 0.074;
  for (const s of [-1, 1]) gd.push(tole(rect(ga, H + 0.002, gb, gy, 0.003), 0.003, R, { c: zx + s * gz, holes: [rect(ga + 0.025, H + 0.04, gb - 0.022, gy - 0.03, 0.012), oblong([gb - 0.045, H + 0.018], [gb - 0.032, H + 0.018], 0.004)] }));
  gd.push(pave(ga, gb, gy - 0.003, gy, zx - gz - 0.0015, zx + gz + 0.0015, R));
  api.part(3, fusion(...gd), [0.05, 0.45, 0], { labelAt: [0.1, gy, zx] });
  // Moteur HA-028 : bride carrée, corps rond, orifices latéraux à quatre vis.
  const M = 'gunmetal', m = [];
  m.push(tole(rect(zx - 0.066, YA - 0.066, zx + 0.066, YA + 0.066, 0.014), 0.014, M, { plan: 'zy', c: xm + 0.0134 }), at(S.lathe([[0, 0.02], [0.05, 0.02], [0.055, 0.045], [0.06, 0.05], [0.06, 0.088], [0.0575, 0.0895], [0.06, 0.091], [0.06, 0.15], [0.052, 0.168], [0.03, 0.174], [0, 0.174]], M, { axis: 'x', seg: 52 }), [xm, YA, zx]), at(S.cyl(0.04, 0.012, M, { axis: 'x', seg: 36 }), [xm + 0.001, YA, zx]), cylE([xc + 0.012, YA, zx], [xm + 0.01, YA, zx], 0.0159, 'steel', 24));
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.push(vx(boulon(0.0127, 0.03), 1, [xm + 0.0204, YA + a * 0.054, zx + b * 0.054]));
  for (const s of [-1, 1]) m.push(S.box(0.058, 0.058, 0.03, M, { r: 0.012, pos: [xm + 0.125, YA, zx + s * 0.055] }), at(S.cyl(0.0125, 0.003, 'black', { axis: 'z', seg: 24 }), [xm + 0.125, YA, zx + s * 0.0705]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => at(S.cyl(0.004, 0.002, 'black', { axis: 'z', seg: 10 }), [xm + 0.125 + a * 0.02, YA + b * 0.02, zx + s * 0.0705]))));
  m.push(at(S.cyl(0.0095, 0.012, 'zinc', { axis: 'z', seg: 6 }), [xm + 0.04, YA + 0.01, zx + 0.054]));
  api.part(7, fusion(...m), [0.3, 0.05, 0]);
  return { view: { dir: [0.5, 0.5, 1] } };
}
void THREE; void XP; void coude; void visCreuse; void cercle; void copie; void MAT;
