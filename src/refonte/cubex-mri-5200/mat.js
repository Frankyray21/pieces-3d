// F14 à F17 : mât, tables, chariot de la tête et table d'extension.
// Repère du mât : X vers l'avant (tête), Y le long du mât, Z positif du côté du vérin d'appui (stinger).
import { S, cordonRond, THREE, M, G, T, P, PI, rad, V, fondre, geoDe, repete, rr, arc, conge, tz, tx, ty, bloc, hss, pliage, vis, visDir, tourne, soud, tuyau, boyauPts, versAxe, barre, m4 } from './outils.js';

const cyl = (x, y0, y1, z, r, m = 'red', seg = 32) => T(S.cyl(r, y1 - y0, m, { seg }), [x, (y0 + y1) / 2, z]);
export const miroir = (o) => T(G(o), null, null, [1, 1, -1]);
/** Boulon seul (tête vers la direction donnée), rondelle, écrou : géométries partagées des pièces répétées. */
const gBoulon = (d, L, carre) => geoDe(S.bolt(d, L, 'zinc', { washer: false, head: carre ? 'square' : 'hex' }));
const gRondelle = (d, ep = d * 0.16, k = 1.05) => geoDe(T(S.ring(d * k, d * 0.53, ep, 'zinc', { seg: 20 }), [0, ep / 2, 0]));
const gEcrou = (d) => geoDe(T(S.nut(d * 1.5, d * 0.85, 'zinc'), [0, d * 0.42, 0]));

// ============================================================ F15 : mât
const PIV = { x: 0.1, z: 0.347 };                         // axe d'articulation des tables
const YL = [[0, 0.045], [0.108, 0.152], [0.207, 0.25], [0.306, 0.348]];  // charnons du mât
const YT = [[0.048, 0.105], [0.155, 0.204], [0.253, 0.303]];             // charnons de la table

/** tete : tête en tôle pliée à coins coupés, bordée de boulons (unité 2500, photos) ; sinon la tête du dessin F15. */
function corps(tete = false) {
  const m = 'red', g = G(), L = 3.14, yb = 0.0, LA = tete ? L - 0.14 : L;
  for (const s of [1, -1]) {
    // profilé en I : âme percée, ailes avant et arrière tournées vers l'extérieur
    const ame = tz(conge([[-0.198, yb], [0.045, yb], [0.045, L], ...(tete ? [[-0.13, L], [-0.198, LA]] : [[-0.198, L]])]).reverse(), 0.0127, m, { z: s * 0.236, trous: [rr(0.09, 0.15, 0.02, 4, -0.115, 0.23).reverse(), ...[0.62, 1.0, 1.4, 1.8, 2.2, 2.6].map((y) => [0.018, y, 0.0085]), ...[1.05, 1.1].flatMap((y) => [[-0.1, y, 0.007], [-0.06, y, 0.007]])] });
    g.add(ame, bloc(-0.21, -0.197, yb, LA, s * 0.23, s * 0.312, m, 0.003), bloc(0.036, 0.05, yb, L, s * 0.23, s * 0.312, m, 0.003));
    g.add(T(visDir([0.62, 1.0, 1.4, 1.8, 2.2, 2.6, 2.98].map((y) => [0.0355, y, s * 0.285]), [-1, 0, 0], 0.0127)));
    // platines percées du flanc
    g.add(bloc(-0.13, -0.02, 0.6, 0.78, s * 0.243, s * 0.251, m, 0.002), bloc(-0.12, -0.04, 1.86, 2.02, s * 0.243, s * 0.25, m, 0.002));
    // goussets et bloc de tête, oreilles de levage inclinées
    if (tete) g.add(tx([[s * 0.232, 3.095], [s * 0.075, 3.095], [s * 0.1, 3.0], [s * 0.2, 2.8], [s * 0.232, 2.76]], 0.014, m, { x: 0.022 }), tz([[-0.2, LA - 0.006], [-0.132, L + 0.0], [-0.141, L + 0.005], [-0.212, LA]], 0.084, m, { z: s * 0.271 }), vis([[0.0295, 3.06, s * 0.2], [0.0295, 2.95, s * 0.2], [0.0295, 2.85, s * 0.215], [0.0295, 3.06, s * 0.11]], 0.0127, { axis: 'x' }), vis([1.72, 2.1, 2.48, 2.66, 2.84, 3.02].map((y) => [-0.012, y, s * 0.2297]), 0.0127, { axis: s > 0 ? '-z' : 'z', rondelle: false }), vis([1.72, 2.1, 2.48, 2.72, 2.92].map((y) => [-0.165, y, s * 0.2297]), 0.0127, { axis: s > 0 ? '-z' : 'z', rondelle: false }));
    else g.add(tx([[s * 0.232, 3.09], [s * 0.15, 3.09], [s * 0.232, 2.87]].map(([z, y]) => [z, y]), 0.016, m, { x: 0.03 }), tx([[s * 0.232, 3.09], [s * 0.15, 3.09], [s * 0.232, 2.87]], 0.016, m, { x: -0.18 }));
    g.add(P(T(G(T(tz(conge([[-0.045, 0], [0.045, 0], [0.045, -0.13, 0.04], [-0.045, -0.13, 0.04]]).reverse(), 0.02, m, { trous: [[0, -0.095, 0.018]] }))), null, [s * -0.78, 0, 0]), [tete ? -0.08 : -0.145, 3.13, s * 0.318]));
    // caissons arrière du pied, bouts biseautés
    g.add(tz([[-0.21, 0.24], [-0.318, 0.31], [-0.318, 0.6], [-0.21, 0.66]], 0.0064, m, { z: s * 0.23 }), tz([[-0.21, 0.24], [-0.318, 0.31], [-0.318, 0.6], [-0.21, 0.66]], 0.0064, m, { z: s * 0.297 }), bloc(-0.32, -0.313, 0.31, 0.6, s * 0.227, s * 0.3, m, 0.002));
    for (const y of [0.66, 1.0, 1.4, 1.8, 2.2, 2.6, 3.0]) g.add(soud([[-0.196, y - 0.03, s * 0.244], [-0.196, y + 0.03, s * 0.244]], 0.006));
    // charnons des tables : quatre par côté
    for (const [y0, y1] of YL) g.add(ty(conge([[0.0, s * 0.225], [0.05, s * 0.315], [0.045, s * 0.36, 0.02], [0.062, s * 0.395, 0.02], [0.1, s * 0.41, 0.03], [0.142, s * 0.385, 0.03], [0.15, s * 0.34, 0.02], [0.115, s * 0.21], [0.0, s * 0.21]], 0), y1 - y0, m, { y: (y0 + y1) / 2, bevel: 0.002, trous: [[PIV.x, s * PIV.z, 0.0225]] }), P(T(S.cyl(0.0055, 0.01, 'zinc', { seg: 10 }), [0, 0, 0]), [0.135, (y0 + y1) / 2, s * 0.385], [PI / 2, 0, s * 0.8]));
    // paliers des axes inférieurs des vérins de table
    for (const y of [0.158, 0.2, 0.262, 0.304]) g.add(ty(conge([[-0.197, s * 0.1], [-0.197, s * 0.18], [-0.135, s * 0.165, 0.02], [-0.135, s * 0.115, 0.02]]).slice(), 0.012, m, { y, trous: [[-0.157, s * 0.14, 0.0135]] }));
  }
  // traverses : profilés en U, plus large au pied
  for (const [y0, y1] of [[0.49, 0.88], [1.5, 1.64], [2.26, 2.4]]) g.add(tz(pliage([[-0.075, y0 + 0.005], [-0.17, y0 + 0.005], [-0.17, y1 - 0.005], [-0.075, y1 - 0.005]], 0.01, 0.012), 0.46, m), ...[1, -1].map((s) => soud([[-0.164, y0 + 0.02, s * 0.229], [-0.164, y1 - 0.02, s * 0.229]], 0.007)));
  // tête : plaque, chape du vérin d'avance
  g.add(bloc(tete ? -0.135 : -0.2, 0.045, 3.1, 3.14, -0.232, 0.232, m, 0.003));
  if (tete) {   // bandeau arrière à goussets, pan coupé, retour plié sous le bandeau
    g.add(tx([[-0.312, LA], [-0.312, 2.6], [-0.243, 2.6], [-0.225, 2.7], [-0.13, 2.87], [0.13, 2.87], [0.225, 2.7], [0.243, 2.6], [0.312, 2.6], [0.312, LA]].reverse(), 0.01, m, { x: -0.215 }), tz([[-0.2, LA - 0.006], [-0.132, L], [-0.141, L + 0.005], [-0.212, LA]], 0.46, m), bloc(-0.21, -0.15, 2.865, 2.875, -0.13, 0.13, m, 0.002));
    g.add(vis([...[-0.27, -0.16, -0.055, 0.055, 0.16, 0.27].map((z) => [-0.2205, 2.965, z]), ...[1, -1].flatMap((k) => [[-0.2205, 2.8, k * 0.27], [-0.2205, 2.65, k * 0.28]])], 0.0127, { axis: '-x' }));
  }
  for (const s of [1, -1]) g.add(tx(conge([[-0.05 + s * 0.055, 3.1], [0.05 + s * 0.055, 3.1], [0.05 + s * 0.055, 3.0, 0.02], [-0.05 + s * 0.055, 3.0, 0.02]].map(([z, y, r]) => [z * 0.7, y, r])), 0.02, m, { x: -0.09 }));
  // pied : plaque de base, plaque avant sous les tables, cloison, tôle d'appui du vérin d'avance
  const bas = conge([[-0.205, -0.24, 0.01], [-0.205, 0.24, 0.01], [0.02, 0.315], [0.1, 0.235], [0.1, -0.235], [0.02, -0.315]], 0);
  g.add(ty(bas, 0.025, m, { y: 0.0125, trous: [[-0.05, 0, 0.028], [-0.05, 0.13, 0.012], [-0.05, -0.13, 0.012]] }), ty(bas, 0.02, m, { y: 0.327, trous: [[-0.036, 0, 0.055]] }), bloc(0.088, 0.1, 0, 0.37, -0.228, 0.228, m, 0.002), bloc(-0.2, -0.19, 0, 0.13, -0.23, 0.23, m, 0.002), bloc(-0.2, 0.09, 0.02, 0.32, -0.006, 0.006, m));
  g.add(vis([-0.19, -0.095, 0.095, 0.19].flatMap((z) => [[0.1, 0.34, z], [0.1, 0.05, z]]), 0.0127, { axis: 'x' }));
  // pattes du vérin d'extension et du carré d'accouplement, à l'arrière du pied
  g.add(tx(conge([[0.24, 0.02], [0.24, 0.25], [0.36, 0.235, 0.03], [0.5, 0.195, 0.035], [0.5, 0.115, 0.035], [0.36, 0.06, 0.04]].map(([z, y, r]) => [z, y, r])), 0.02, m, { x: -0.222, trous: [[0.46, 0.155, 0.0135]] }));
  g.add(tz(conge([[-0.19, 0.03], [-0.1, 0.03], [-0.1, 0.13, 0.035], [-0.19, 0.13, 0.035]]).reverse(), 0.02, m, { z: -0.33, trous: [[-0.145, 0.085, 0.016]] }), tz(conge([[-0.19, 0.03], [-0.1, 0.03], [-0.1, 0.13, 0.035], [-0.19, 0.13, 0.035]]).reverse(), 0.02, m, { z: 0.33, trous: [[-0.145, 0.085, 0.016]] }));
  // bras des colliers du vérin d'appui (demi-colliers fixes)
  for (const y of [0.468, 2.755]) {
    g.add(ty([[-0.13, 0.24], [-0.02, 0.24], [-0.02, 0.45], [0.03, 0.45], [0.03, 0.5095], ...arc(-0.07, 0.51, 0.0515, 0, -180, 12).map(([x, z]) => [x, z]), [-0.17, 0.5095], [-0.17, 0.45], [-0.13, 0.45]], 0.036, m, { y, bevel: 0.002 }), tx([[0.31, y - 0.018], [0.4, y - 0.018], [0.31, y - 0.095]], 0.012, m, { x: -0.075 }));
  }
  // bras de levage du flanc gauche, oeil tournant
  g.add(tx([[-0.315, 0.555], [-0.315, 0.683], [-0.49, 0.683], [-0.49, 0.61]], 0.02, m, { x: -0.1 }), bloc(-0.15, -0.05, 0.55, 0.685, -0.32, -0.312, m), cyl(-0.1, 0.595, 0.69, -0.54, 0.05, m), cyl(-0.1, 0.69, 0.7, -0.54, 0.038, m), tx(conge([[-0.575, 0.69], [-0.505, 0.69], [-0.505, 0.77, 0.034], [-0.575, 0.77, 0.034]]), 0.022, m, { x: -0.1, trous: [[-0.54, 0.733, 0.016]] }), T(S.cyl(0.006, 0.02, 'zinc', { axis: 'z', seg: 10 }), [-0.1, 0.675, -0.6]));
  return g;
}

// ---- tables : plan (z, x) relevé tables ouvertes ; u le long de la face d'accouplement, v vers l'intérieur de la table
const C = [0.505, 0.62], tU = [0.891, 0.454], nV = [0.454, -0.891];
/** Hauteurs des orifices du vérin d'appui double : tige basse (rentrée, sortie), tige haute (sortie, rentrée). */
export const APPUI = [0.3, 1.52, 1.72, 2.97];
export const uv = (u, v) => [C[1] + u * tU[1] + v * nV[1], C[0] + u * tU[0] + v * nV[0]];   // (x, z)
/** Pose d'un objet dessiné en (X = u, Y, Z = v) dans la table. */
const aT = (o, u, y, v, ry = 0) => { const [x, z] = uv(u, v); return T(G(o), [x, y, z], [0, Math.atan2(-tU[0], tU[1]) + ry, 0]); };
const dansBore = ([x, z]) => Math.hypot(x - C[1], z - C[0]) < 0.088;
/** Contour de la table, entaillé du passage de tige (rayon 88 mm) et, sur le dessus, de la fente du vérin. */
function plan(fente) {
  // entaille : arc centré sur C entre ses deux rencontres avec la face
  const v0 = 0.052, a0 = Math.acos(v0 / 0.088);
  const bord = []; for (let i = 0; i <= 14; i++) { const a = -a0 + (2 * a0 * i) / 14; if (fente && Math.abs(0.088 * Math.sin(a)) < 0.043) { if (!bord.f) { bord.f = 1; bord.push(uv(-0.043, 0.0768), uv(-0.043, 0.335), uv(0.043, 0.335), uv(0.043, 0.0768)); } continue; } bord.push(uv(0.088 * Math.sin(a), 0.088 * Math.cos(a))); }
  const F0 = uv(-0.31, v0), F1 = uv(0.21, v0);
  const reste = conge([[F0[0], F0[1]], [PIV.x + 0.12, 0.292, 0.02], [0.15, 0.332, 0.02], [0.05, 0.322, 0.02], [-0.02, 0.36, 0.03], [-0.052, 0.4, 0.03], [-0.005, 0.437, 0.03], [0.155, 0.505, 0.015], [0.425, 0.862, 0.05], [0.56, 0.79, 0.012], [F1[0], F1[1]]].reverse(), 0);
  return [...bord, ...reste];
}
function table(gauche) {
  const m = 'red', g = G(), y0 = 0.135, y1 = 0.285;
  g.add(ty(plan(true), 0.016, m, { y: y1 - 0.008 }), ty(plan(false), 0.016, m, { y: y0 + 0.008 }));
  // parois : suivent le contour en retrait, sauf la face ouverte de la fourrure
  const c = plan(false), n = c.length;
  const milieu = c.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  const ret = (p) => { const d = Math.hypot(p[0] - milieu[0], p[1] - milieu[1]); return [milieu[0] + ((p[0] - milieu[0]) * (d - 0.012)) / d, milieu[1] + ((p[1] - milieu[1]) * (d - 0.012)) / d]; };
  for (let i = 0; i < n; i++) { if (i < 14 && dansBore([(c[i][0] + c[(i + 1) % n][0]) / 2, (c[i][1] + c[(i + 1) % n][1]) / 2])) continue; const a = ret(c[i]), b = ret(c[(i + 1) % n]); if (a[0] < 0.075 && b[0] < 0.075) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.002) continue; g.add(T(S.box(L + 0.006, y1 - y0 - 0.03, 0.012, m), [(a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2], [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0])); }
  // joues du logement de la fourrure
  for (const s of [1, -1]) g.add(aT(T(S.box(0.012, 0.12, 0.29, m), [0, 0, 0]), s * 0.097, 0.21, 0.2));
  // charnons d'articulation et graisseurs, raidisseurs du dessous
  for (const [a, b] of YT) g.add(cyl(PIV.x, a, b, PIV.z, 0.042, m, 36), ty([[PIV.x + 0.0, PIV.z - 0.042], [0.27, 0.3], [0.2, 0.46], [PIV.x - 0.03, PIV.z + 0.035]], b - a - 0.004, m, { y: (a + b) / 2 }));
  g.add(P(T(S.cyl(0.005, 0.016, 'zinc', { seg: 10 }), [0, 0, 0]), [0.098, 0.285, 0.393], [PI / 2, 0, 0]));
  for (const [z, x0, x1] of [[0.33, 0.12, 0.33], [0.46, 0.14, 0.4], [0.6, 0.26, 0.5]]) g.add(tz([[x0, y0], [x1, y0], [x0 + (x1 - x0) * 0.62, 0.03], [x0 + 0.02, 0.03]], 0.014, m, { z }));
  g.add(P(T(S.box(0.3, 0.012, 0.05, m), [0, 0, 0]), [0.27, 0.075, 0.46], [0, 0.55, 0]));
  // levier du vérin de table : deux plats percés
  for (const y of [0.185, 0.275]) g.add(ty(conge([[0.05, 0.36], [-0.03, 0.365, 0.03], [-0.03, 0.43, 0.03], [0.08, 0.45]]), 0.02, m, { y, trous: [[0.016, 0.395, 0.0135]] }));
  // chape de verrouillage au bout de la face
  for (const y of gauche ? [0.16, 0.218] : [0.189, 0.247]) { const [x, z] = [0.75, 0.665]; g.add(ty(conge([[0.55, 0.62], [0.66, 0.625], [0.782, 0.638, 0.03], [0.782, 0.694, 0.03], [0.62, 0.72]]), 0.024, m, { y, trous: [[x, z, 0.0165]] })); }
  // plats boulonnés de la face, oreilles des vérins du dessus
  for (const u of [-0.15, 0.13]) g.add(aT(T(S.box(0.05, 0.1, 0.014, m, { r: 0.002 }), [0, 0, 0]), u, 0.21, 0.046), aT(vis([[0, 0.03, -0.007], [0, -0.03, -0.007]], 0.0095, { axis: '-z' }), u, 0.21, 0.046));
  for (const s of [1, -1]) g.add(aT(tx(conge([[-0.02, 0], [0.03, 0], [0.022, 0.05, 0.014], [-0.012, 0.05, 0.014]]), 0.01, m, { trous: [[0.004, 0.032, 0.0066]] }), s * 0.024, 0.262, 0.325));
  g.add(soud([uv(-0.2, 0.36), uv(0.12, 0.36)].map(([x, z]) => [x, y1 + 0.001, z]), 0.006));
  if (gauche) for (const s of [1, -1]) {
    // glissières et capots de la plaque de retenue
    for (const k of [0.018, -0.018]) g.add(aT(tx(conge([[-0.022, 0], [0.03, 0], [0.022, 0.055, 0.014], [-0.012, 0.055, 0.014]]), 0.009, m, { trous: [[0.004, 0.036, 0.0066]] }), s * 0.118 + k, y1, 0.315));
    g.add(aT(T(tz(pliage([[-0.045, 0], [-0.045, 0.118], [0.03, 0.118]].map(([a, b]) => [a * s * -1, b]), 0.006, 0.012), 0.24, m), [0, 0, 0]), s * 0.128 + s * 0.02, y1, 0.225));
  }
  return g;
}
/** Petit vérin noir à six pans arrondis (réf. 6, 8), de l'œil arrière (v1) vers la chape (v0). */
function petitVerin(L, R, r, cote = 0) {
  return G(tourne([[0, 0.022], [R * 0.9, 0.022], [R, 0.026], [R, L * 0.62], [R * 0.86, L * 0.64], [r * 1.5, L * 0.64], [r * 1.5, L * 0.66], [0, L * 0.66]], 'black', 'y', undefined, 26), T(S.cyl(r, L * 0.3, 'chrome', { seg: 18 }), [0, L * 0.78, 0]), T(S.ring(0.0135, 0.0066, 0.022, 'black', { axis: 'x', seg: 22 }), [0, 0.004, 0]), T(S.box(0.02, 0.02, 0.022, 'black'), [0, 0.018, 0]),
    ...[1, -1].map((s) => T(tx(conge([[-0.012, -0.03], [0.012, -0.03], [0.012, 0.012, 0.011], [-0.012, 0.012, 0.011]]), 0.007, 'zinc', { x: 0, trous: [[0, 0, 0.0066]] }), [s * 0.012, L, 0])), T(S.box(0.031, 0.012, 0.024, 'zinc'), [0, L - 0.034, 0]),
    ...[0.09 / 0.3, 0.5].map((k) => T(S.nut(0.016, 0.012, 'zinc', { axis: cote ? 'x' : 'z' }), [cote * (R + 0.004), L * (0.1 + k * 0.9), cote ? 0 : R + 0.004])));
}
const axe12 = (L) => geoDe(T(S.cyl(0.0063, L, 'zinc', { seg: 14 }), [0, -L / 2, 0]), T(S.cyl(0.0095, 0.005, 'zinc', { seg: 18 }), [0, 0.0025, 0]));
const bague = (R, r, L) => geoDe(S.ring(R, r, L, 'brass', { seg: 22 }));
const fourrure = (R) => ty([...arc(0, 0, R, 0, 180, 16).map(([u, v]) => [u, v]), [-0.0885, 0], [-0.0885, 0.1], [0.0885, 0.1], [0.0885, 0]], 0.108, 'grey', { bevel: 0.002 });
const retenue = (R) => G(ty([[0.155, -0.02], [0.155, 0.16], [0.095, 0.16], [0.075, 0.2], [-0.075, 0.2], [-0.095, 0.16], [-0.155, 0.16], [-0.155, -0.02], [-R - 0.012, -0.02], [-R, 0.0], ...arc(0, 0.03, R, 180, 0, 16), [R, 0.0], [R + 0.012, -0.02]], 0.025, 'grey', { bevel: 0.0015 }), ...[1, -1].flatMap((s) => [1, -1].map((k) => T(tx(conge([[-0.014, 0], [0.016, 0], [0.014, 0.05, 0.012], [-0.012, 0.05, 0.012]]), 0.008, 'grey', { trous: [[0, 0.036, 0.0066]] }), [s * 0.118 + k * 0.02, 0.01, 0.045]))));

export const F15 = (api, { sub = false, tete = false } = {}) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  pt('M', corps(tete), [0, 0, 0], { labelAt: [0.05, 2.0, -0.28] });
  // barres de guidage en V, couvercles
  for (const s of [1, -1]) pt(24, guide(s), [0.35, 0, s * 0.12], { noLabel: s < 0 });
  const couvercle = (s) => G(ty(rr(0.2, 0.42, 0.006, 2, -0.03, 0), 0.006, 'red', { y: s * 0.067 }), ...[[-0.13, 0.07, 0.207, 0.213], [-0.13, 0.07, -0.213, -0.207]].map(([a, b, c, d]) => bloc(a, b, 0, s * 0.068, c, d, 'red')), ...[-0.128, 0.068].map((x) => bloc(x - 0.003, x + 0.003, 0, s * 0.068, -0.21, 0.21, 'red')), ...[1, -1].map((k) => bloc(-0.13, 0.07, 0, s * 0.006, k * 0.21, k * 0.272, 'red', 0.002)), vis([1, -1].flatMap((k) => [[-0.1, s * 0.006, k * 0.245], [0.04, s * 0.006, k * 0.245]]), 0.0127, { axis: s > 0 ? 'y' : '-y' }));
  pt(25, T(couvercle(1), [0, 3.14, 0]), [0, 0.4, 0]);
  pt(29, T(couvercle(-1), [0, 0, 0]), [0, -0.4, 0]);
  // tables et axes
  const cote = [['12', -1], ['26', 1]];
  for (const [ref, s] of cote) {
    const w = (o) => (s > 0 ? G(o) : miroir(o)), e = (x, y, z) => [x, y, s * z];
    pt(ref, w(table(s < 0)), e(0.35, 0, 0.35));
    pt(21, w(G(cyl(PIV.x, -0.003, 0.395, PIV.z, 0.0215, 'steel', 28), T(S.nut(0.075, 0.024, 'zinc'), [PIV.x, -0.013, PIV.z]), T(S.nut(0.073, 0.036, 'zinc'), [PIV.x, 0.367, PIV.z]), T(S.cyl(0.0035, 0.09, 'steel', { axis: 'x', seg: 8 }), [PIV.x, 0.38, PIV.z]))), e(0.1, -0.55, 0.12), { noLabel: s < 0 });
    // vérin de table (20), axes 14 et 17 / 27, bagues 15, 16, 18, 19, 28
    const A = [-0.157, 0.14], Bt = [0.016, 0.395], ex = (y, k = 1) => e(-0.32 * k, y, 0.12);
    const v = G(); { const L = Math.hypot(Bt[0] - A[0], Bt[1] - A[1]), g = G(T(S.cyl(0.031, L * 0.6, 'black', { seg: 30 }), [0, L * 0.38, 0]), T(S.cyl(0.034, 0.02, 'black', { seg: 30 }), [0, L * 0.68, 0]), T(S.cyl(0.0145, L * 0.3, 'chrome', { seg: 20 }), [0, L * 0.8, 0]), T(S.ring(0.026, 0.0165, 0.05, 'black', { axis: 'x', seg: 26 }), [0, 0, 0]), T(S.ring(0.026, 0.0165, 0.055, 'steel', { axis: 'x', seg: 26 }), [0, L, 0]), ...[]); versAxe([A[0], 0.23, A[1]], [Bt[0] - A[0], 0, Bt[1] - A[1]]).decompose(g.position, g.quaternion, g.scale); v.add(g, ...[0.2, 0.6].map((k) => T(S.nut(0.022, 0.014, 'zinc'), [A[0] + (Bt[0] - A[0]) * k, 0.266, A[1] + (Bt[1] - A[1]) * k]))); }
    pt(20, w(v), ex(0), { noLabel: s < 0 });
    pt(14, w(G(cyl(Bt[0], 0.168, 0.297, Bt[1], 0.0128, 'zinc', 20), cyl(Bt[0], 0.294, 0.302, Bt[1], 0.0185, 'zinc', 20))), ex(0.42), { noLabel: s < 0 });
    pt(15, w(T(new THREE.Mesh(bague(0.0163, 0.013, 0.036), S.box(1, 1, 1, 'brass').material), [Bt[0], 0.24, Bt[1]])), ex(0.3), { noLabel: s < 0 });
    pt(16, w(T(new THREE.Mesh(bague(0.0163, 0.013, 0.016), S.box(1, 1, 1, 'brass').material), [Bt[0], 0.212, Bt[1]])), ex(0.24), { noLabel: s < 0 });
    pt(17, w(G(cyl(A[0], 0.232, 0.322, A[1], 0.0128, 'zinc', 20), cyl(A[0], 0.32, 0.328, A[1], 0.0185, 'zinc', 20))), ex(0.34, 1.4), { noLabel: s < 0 });
    pt(27, w(G(cyl(A[0], 0.14, 0.23, A[1], 0.0128, 'zinc', 20), cyl(A[0], 0.134, 0.142, A[1], 0.0185, 'zinc', 20))), ex(-0.34, 1.4), { noLabel: s < 0 });
    const bg = (ref2, ys, k) => ys.forEach((y, i) => pt(ref2, w(T(new THREE.Mesh(bague(0.0163, 0.013, 0.013), S.box(1, 1, 1, 'brass').material), [A[0], y, A[1]])), ex((y - 0.231) * 3, 1.4 + k), { noLabel: s < 0 || i > 0 }));
    bg(18, [0.2235, 0.2385], 0); bg(19, [0.262, 0.304], 0.15); bg(28, [0.158, 0.2], 0.3);
    // fourrure de centrage (3), son vérin (8), axes 7 et bague 11
    pt(3, w(aT(fourrure(0.046), 0, 0.21, 0.05)), e(0.65, 0.1, 0.45), { noLabel: s < 0 });
    const Lc = 0.155; pt(8, w(aT(T(petitVerin(Lc, 0.021, 0.008), [0, 0, 0], [-PI / 2, 0, 0]), 0, 0.294, 0.327)), e(0.35, 0.35, 0.35), { noLabel: s < 0 });
    const gl = axe12(0.062);
    for (const v2 of [0.327, 0.172]) pt(7, w(aT(T(new THREE.Mesh(gl, S.box(1, 1, 1, 'zinc').material), [0.031, 0, 0], [0, 0, -PI / 2]), 0, 0.294, v2)), e(0.35, 0.48, 0.35), { noLabel: s < 0 || v2 < 0.3 });
    pt(11, w(aT(T(new THREE.Mesh(bague(0.0092, 0.0066, 0.022), S.box(1, 1, 1, 'brass').material), [0, 0, 0], [0, 0, PI / 2]), 0, 0.294, 0.323)), e(0.35, 0.56, 0.35), { noLabel: s < 0 });
    if (s < 0) {
      // plaque de retenue (1), deux vérins (6), axes 5 et 10, bagues 9
      pt(1, w(aT(retenue(0.047), 0, 0.299, 0.07)), e(0.65, 0.35, 0.45));
      for (const k of [1, -1]) {
        const y = 0.3445, u = k * 0.118, vA = 0.318, Ls = 0.2;
        pt(6, w(aT(T(petitVerin(Ls, 0.019, 0.008, -k), [0, 0, 0], [-PI / 2, 0, 0]), u, y - 0.023 + 0.023, vA)), e(0.4, 0.6, 0.45), { noLabel: k < 0 });
        pt(9, w(aT(T(new THREE.Mesh(bague(0.0092, 0.0066, 0.022), S.box(1, 1, 1, 'brass').material), [0, 0, 0], [0, 0, PI / 2]), u, y, vA - 0.004)), e(0.4, 0.75, 0.45), { noLabel: k < 0 });
        const gc = axe12(0.026);
        for (const [r5, v3] of [[10, vA - 0.003], [5, vA - Ls]]) for (const q of [1, -1]) pt(r5, w(aT(T(new THREE.Mesh(gc, S.box(1, 1, 1, 'zinc').material), [q * 0.0265, 0, 0], [0, 0, -q * PI / 2]), u, y, v3)), e(0.4, 0.68, 0.45), { noLabel: k < 0 || q < 0 });
      }
    }
  }
  if (!sub) {   // jeu de rechange 5 1/2 po (réf. 2 et 4), posé à côté : il remplace 1 et 3
    pt(2, T(retenue(0.0715), [0.55, 0.014, 1.15]), [0, 0, 0.1]);
    for (const k of [0, 1]) pt(4, T(fourrure(0.0715), [0.3 + k * 0.35, 0.054, 1.5]), [0, 0, 0.15], { noLabel: k > 0 });
  }
  // console de jonction des boyaux (23)
  pt(23, G(bloc(-0.13, -0.01, 1.9, 2.06, -0.262, -0.252, 'red', 0.002), ty(conge([[-0.115, -0.26], [-0.025, -0.26], [-0.02, -0.43], [-0.045, -0.54], [-0.105, -0.54], [-0.115, -0.43]], 0.004), 0.0127, 'red', { y: 1.985, trous: [[-0.04, -0.4, 0.011], [-0.095, -0.4, 0.013], [-0.04, -0.47, 0.011], [-0.095, -0.47, 0.013]] }), T(S.shell(0.038, 0.027, 0.062, 'red', { seg: 32 }), [-0.075, 1.985, -0.56]), vis([[-0.11, 1.92, -0.262], [-0.03, 1.92, -0.262], [-0.11, 2.045, -0.262], [-0.03, 2.045, -0.262]], 0.0127, { axis: '-z' })), [0, 0, -0.35]);
  // vérin d'appui « stinger » (38), demi-colliers (41), boulons 36, rondelles 39, écrous 40
  const zs = 0.51, xs = -0.07;
  pt(38, G(tourne([[0, 0.255], [0.047, 0.255], [0.0505, 0.26], [0.0505, 3.015], [0.047, 3.02], [0, 3.02]], 'red', 'y', [xs, 0, zs], 44), cyl(xs, 0.13, 0.256, zs, 0.031, 'chrome', 36), cyl(xs, 3.019, 3.14, zs, 0.031, 'chrome', 36), ...[0.44, 2.782].map((y) => cyl(xs, y - 0.004, y + 0.004, zs, 0.064, 'red', 44)), ...APPUI.map((y) => G(T(S.cyl(0.014, 0.02, 'red', { axis: 'x', seg: 18 }), [xs + 0.055, y, zs]), T(S.nut(0.026, 0.014, 'zinc', { axis: 'x' }), [xs + 0.07, y, zs]))), T(cordonRond(0.0505, 0.004, 'red'), [xs, 0.436, zs]), T(cordonRond(0.0505, 0.004, 'red'), [xs, 2.777, zs])), [0, 0, 0.45], { labelAt: [xs, 1.5, zs + 0.05] });
  const mB = [], mR = [], mE = [];
  for (const y of [0.468, 2.755]) {
    pt(41, ty([[0.03, 0.512], [0.03, 0.592], [-0.17, 0.592], [-0.17, 0.512], ...arc(xs, 0.51, 0.0515, 180, 0, 14)], 0.036, 'red', { y, bevel: 0.002 }), [0, 0, 0.75], { noLabel: y > 1 });
    for (const x of [-0.147, 0.009]) { mB.push(versAxe([x, y, 0.592], [0, 0, 1])); mR.push(versAxe([x, y, 0.45], [0, 0, -1])); mE.push(versAxe([x, y, 0.447], [0, 0, -1])); }
  }
  repete(api, 36, gBoulon(0.0159, 0.165), M.boulon, mB, [0, 0, 0.95]); repete(api, 39, gRondelle(0.0159), M.boulon, mR, [0, 0, -0.08]); repete(api, 40, gEcrou(0.0159), M.boulon, mE, [0, 0, -0.13]);
  // tirette d'arrêt d'urgence : équerres 30, 34, étrier 33, interrupteur et câble 35, ressort 32, anneau 31, étriers en U 37
  for (const y of [0.69, 2.46]) pt(37, G(tuyau([[0.012, y, zs + 0.057], ...arc(xs, zs, 0.057, 90, 270, 12).map(([x, z]) => [x, y, z]), [0.012, y, zs - 0.057]], 0.005, 'zinc', { rc: 0.008, radial: 12 }), ...[1, -1].map((s) => T(S.nut(0.016, 0.008, 'zinc', { axis: 'x' }), [0.007, y, zs + s * 0.057]))), [-0.3, 0, 0.35], { noLabel: y > 1 });
  pt(30, G(bloc(-0.0185, -0.0125, 0.66, 0.72, zs - 0.07, zs + 0.07, 'red', 0.002), ty(conge([[-0.016, zs - 0.035], [-0.016, zs + 0.035], [0.185, zs + 0.022, 0.02], [0.185, zs - 0.022, 0.02]]), 0.006, 'red', { y: 0.717, trous: [[0.17, zs, 0.005]] }), tz([[-0.014, 0.714], [0.08, 0.714], [-0.014, 0.665]], 0.006, 'red', { z: zs })), [0.12, -0.12, 0.4]);
  const xr = 0.17;
  pt(31, G(T(S.torus(0.0095, 0.003, 'zinc', { axis: 'z' }), [xr, 0.744, zs]), T(S.cyl(0.0035, 0.04, 'zinc', { seg: 10 }), [xr, 0.716, zs]), T(S.nut(0.012, 0.006, 'zinc'), [xr, 0.7235, zs]), T(S.nut(0.012, 0.006, 'zinc'), [xr, 0.71, zs])), [0.12, 0.0, 0.5]);
  { const p = [[xr, 0.75, zs]], nT = 15, h0 = 0.775, h1 = 0.915; for (let i = 0; i <= nT * 10; i++) { const a = (i / 10) * 2 * PI; p.push([xr + 0.0135 * Math.cos(a), h0 + ((h1 - h0) * i) / (nT * 10), zs + 0.0135 * Math.sin(a)]); } p.push([xr, 0.938, zs]);
    const c = new THREE.CatmullRomCurve3(p.map(V)); pt(32, G(new THREE.Mesh(new THREE.TubeGeometry(c, 300, 0.0019, 6), S.box(1, 1, 1, 'steel').material), T(S.torus(0.009, 0.0019, 'steel', { axis: 'z' }), [xr, 0.762, zs]), T(S.torus(0.009, 0.0019, 'steel', { axis: 'z' }), [xr, 0.932, zs])), [0.12, 0.08, 0.5]); }
  pt(34, G(bloc(-0.0185, -0.0125, 2.43, 2.49, zs - 0.07, zs + 0.07, 'red', 0.002), tz(conge([[-0.014, 2.432], [-0.014, 2.488], [0.158, 2.6], [0.158, 2.52], [0.05, 2.47, 0.02], [0.02, 2.432]]).reverse(), 0.008, 'red', { z: zs - 0.028 }), tz(conge([[-0.014, 2.432], [-0.014, 2.488], [0.158, 2.6], [0.158, 2.52], [0.05, 2.47, 0.02], [0.02, 2.432]]).reverse(), 0.008, 'red', { z: zs + 0.028 }), bloc(0.156, 0.163, 2.45, 2.625, zs - 0.042, zs + 0.042, 'red', 0.002)), [0.1, 0.1, 0.45]);
  pt(33, T(tz(pliage([[0.1, 2.488], [0.15, 2.488], [0.15, 2.432], [0.232, 2.432], [0.232, 2.51], [0.245, 2.522]], 0.004, 0.008), 0.088, 'red'), [0, 0, zs]), [0.2, -0.05, 0.55]);
  pt(35, G(T(S.box(0.044, 0.15, 0.06, 'yellow', { r: 0.006 }), [0.186, 2.535, zs]), T(S.box(0.012, 0.154, 0.064, 'blackCast', { r: 0.004 }), [0.172, 2.535, zs]), T(tourne([[0, 0.208], [0.012, 0.208], [0.012, 0.222], [0.0145, 0.224], [0.0145, 0.234], [0, 0.236]], 'red', 'x', undefined, 24), [0, 2.54, zs]), T(tourne([[0.004, 2.438], [0.009, 2.44], [0.012, 2.447], [0.012, 2.456], [0.016, 2.46], [0, 2.462]], 'rubber', 'y', undefined, 18), [0.188, 0, zs]),
    boyauPts([[0.188, 2.44, zs], [0.187, 1.8, zs], [0.183, 1.2, zs], [0.175, 1.0, zs], [0.171, 0.94, zs]], 0.0022, { m: 'steel', bouts: false, radial: 6, pas: 14 }), boyauPts([[0.183, 1.05, zs], [0.172, 0.985, zs + 0.004], [0.166, 0.945, zs + 0.002], [0.172, 0.936, zs]], 0.0022, { m: 'steel', bouts: false, radial: 6 }), T(S.cyl(0.0055, 0.03, 'zinc', { seg: 10 }), [0.182, 1.06, zs])), [0.35, 0.05, 0.55]);
  return { view: { dir: [1, 0.35, 0.9] } };
};
/** Barre de guidage : section en V (arête vers l'extérieur), 2,75 m, trous de fixation fraisés. */
function guide(s) {
  const p = [[0.0505, s * 0.262], [0.1095, s * 0.262], [0.1095, s * 0.29], [0.08, s * 0.323], [0.0505, s * 0.29]];
  const y0 = 0.39, y1 = 3.14;
  return G(ty(p, y1 - y0, M.guide, { y: (y0 + y1) / 2, bevel: 0.001 }), ...[0.62, 1.0, 1.4, 1.8, 2.2, 2.6, 2.98].map((y) => T(S.cyl(0.009, 0.0016, 'darkSteel', { axis: 'x', seg: 16 }), [0.1098, y, s * 0.276])));
}

// ============================================================ F16 : table supérieure (chariot de la tête)
const YC = 1.775, TOUR = [[0.262, 1.505], [-0.262, 1.505], [0.262, 1.955], [-0.262, 1.955]];
function platine() {
  const m = 'red', xp = 0.1275, g = G();
  g.add(tx([[-0.37, 1.44], [0.37, 1.44], [0.37, 2.108], [0.29, 2.108], [0.175, 1.945], [-0.175, 1.945], [-0.29, 2.108], [-0.37, 2.108]], 0.0254, m, { x: xp, bevel: 0.002, trous: [...TOUR.map(([z, y]) => [z, y, 0.032]), ...[1.54, 1.62, 1.7, 1.78].flatMap((y) => [[0.19, y, 0.013], [-0.19, y, 0.013]])] }));
  for (const s of [1, -1]) {
    g.add(bloc(0.022, 0.116, 1.44, 2.108, s * 0.364, s * 0.383, m, 0.003), bloc(0.018, 0.037, 1.44, 2.108, s * 0.326, s * 0.383, m, 0.003));
    g.add(tuyau([[0.1, 1.45, s * 0.38], [0.1, 1.51, s * 0.428], [0.1, 2.045, s * 0.428], [0.1, 2.1, s * 0.38]], 0.0065, m, { rc: 0.03 }), ...[1.66, 1.895].map((y) => barre([0.1, y, s * 0.38], [0.1, y, s * 0.428], 0.006, m, 10)));
    g.add(soud([[0.116, 1.46, s * 0.3835], [0.116, 2.09, s * 0.3835]], 0.006));
  }
  for (const [z, y] of TOUR) g.add(T(S.shell(0.044, 0.033, 0.036, m, { axis: 'x', seg: 36 }), [0.158, y, z]), T(cordonRond(0.044, 0.005, m, { axis: 'x' }), [0.1405, y, z]));
  return g;
}
export const F16 = (api, { leger = false } = {}) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt), rep = (ref, geo, m, mats, e) => repete(api, ref, geo, m, mats, e, { leger });
  pt(1, platine(), [0, 0, 0], { labelAt: [0.14, 1.47, 0.0] });
  // coulisses en téflon à gorge en V (4) dans leur porte-coulisse (5)
  for (const s of [1, -1]) {
    pt(4, ty([[0.045, s * 0.325], [0.045, s * 0.353], [0.114, s * 0.353], [0.114, s * 0.296], [0.0795, s * 0.33]], 0.655, M.teflonB, { y: YC }), [-0.12, 0.0, s * -0.0], { noLabel: s < 0 });
    pt(5, T(ty(pliage([[0.041, s * 0.318], [0.041, s * 0.3575], [0.1125, s * 0.3575], [0.1125, s * 0.318]], 0.0035, 0.003), 0.655, 'black'), [0, YC, 0]), [-0.3, 0, 0], { noLabel: s < 0 });
  }
  // couvercles de retenue (3) aux quatre bouts, boulons 11, rondelles 13
  const b11 = [], r13 = [], b12 = [];
  for (const s of [1, -1]) for (const [y, d] of [[1.4365, -1], [2.1115, 1]]) {
    pt(3, ty(conge([[0.021, s * 0.312, 0.006], [0.021, s * 0.382, 0.006], [0.139, s * 0.382, 0.006], [0.139, s * 0.312, 0.006], [0.112, s * 0.3], [0.08, s * 0.331], [0.046, s * 0.3]], 0), 0.0064, 'red', { y }), [0, d * 0.22, 0], { noLabel: s < 0 || d > 0 });
    for (const [x, z] of [[0.029, 0.322], [0.029, 0.372], [0.13, 0.322], [0.13, 0.372]]) { r13.push(versAxe([x, y + d * 0.0032, s * z], [0, d, 0])); b11.push(versAxe([x, y + d * 0.005, s * z], [0, d, 0])); }
  }
  // support des boyaux (7), boulons 12
  pt(7, G(bloc(0.1405, 0.15, 1.68, 1.925, -0.372, -0.302, 'red', 0.002), ty(conge([[0.148, -0.305], [0.27, -0.375], [0.27, -0.532], [0.148, -0.532]], 0.003), 0.0095, 'red', { y: 1.803, trous: [[0.18, -0.4, 0.012], [0.18, -0.48, 0.012], [0.238, -0.41, 0.0155], [0.238, -0.485, 0.0155], [0.18, -0.44, 0.006]] })), [0.35, 0, -0.2]);
  for (const y of [1.7, 1.905]) for (const z of [-0.32, -0.355]) { r13.push(versAxe([0.15, y, z], [1, 0, 0])); b12.push(versAxe([0.152, y, z], [1, 0, 0])); }
  const eB = (k) => (i) => (i < 16 ? [0, (Math.floor(i / 4) % 2 ? 1 : -1) * k, 0] : [0.35 + k * 0.4, 0, -0.2]);
  rep(11, gBoulon(0.0127, 0.028), 'zinc', b11, eB(0.36)); rep(12, gBoulon(0.0127, 0.028), 'zinc', b12, [0.55, 0, -0.2]); rep(13, gRondelle(0.0127), 'zinc', r13, eB(0.3));
  // entretoise (2) : deux semelles et deux âmes ; boulons 1 po (14) et rondelles (15)
  pt(2, G(bloc(0.1405, 0.166, 1.505, 1.812, -0.228, 0.228, 'red', 0.004), bloc(0.286, 0.3115, 1.485, 1.79, -0.225, 0.225, 'red', 0.004), ...[1, -1].map((s) => tz([[0.165, 1.515], [0.165, 1.805], [0.287, 1.78], [0.287, 1.49]], 0.0254, 'red', { z: s * 0.09 })), ...[1, -1].flatMap((s) => [soud([[0.167, 1.52, s * 0.104], [0.167, 1.8, s * 0.104]], 0.008), soud([[0.285, 1.5, s * 0.104], [0.285, 1.775, s * 0.104]], 0.008)]), ...[1.52, 1.582, 1.637, 1.692, 1.754].flatMap((y) => [1, -1].map((s) => T(S.cyl(0.0103, 0.0012, 'darkSteel', { axis: 'x', seg: 16 }), [0.3118, y, s * 0.185])))), [0.45, 0, 0]);
  const b14 = [], r15 = []; for (const s of [1, -1]) for (const y of [1.54, 1.62, 1.7, 1.78]) { r15.push(versAxe([0.166, y, s * 0.19], [1, 0, 0])); b14.push(versAxe([0.17, y, s * 0.19], [1, 0, 0])); }
  rep(14, gBoulon(0.0254, 0.06), 'zinc', b14, [0.75, 0, 0]); rep(15, gRondelle(0.0254), 'zinc', r15, [0.65, 0, 0]);
  // attaches flottantes du vérin d'avance (6) : semelle à quatre trous, fenêtre carrée du tourillon ; boulons 16, rondelles 17
  const b16 = [], r17 = [];
  for (const s of [1, -1]) {
    pt(6, G(tz(conge([[0.1, 1.53, 0.01], [0.1, 1.79, 0.01], [-0.06, 1.73, 0.07], [-0.105, 1.66, 0.05], [-0.06, 1.59, 0.07]]).reverse(), 0.028, 'red', { z: s * 0.137, bevel: 0.003, trous: [rr(0.066, 0.066, 0.014, 4, -0.036, 1.66).reverse()] }), tx(conge([[-0.062, 1.5, 0.012], [0.062, 1.5, 0.012], [0.062, 1.56, 0.01], [0.03, 1.575], [0.03, 1.745], [0.062, 1.76, 0.01], [0.062, 1.82, 0.012], [-0.062, 1.82, 0.012], [-0.062, 1.76, 0.01], [-0.03, 1.745], [-0.03, 1.575], [-0.062, 1.56, 0.01]].map(([z, y, r]) => [z + s * 0.137, y, r])), 0.022, 'red', { x: 0.103 })), [-0.5, 0, 0], { noLabel: s < 0 });
    for (const z of [0.04, -0.04]) for (const y of [1.475 + 0.0, 1.845]) { r17.push(versAxe([0.1405, y, s * 0.137 + z], [1, 0, 0])); b16.push(versAxe([0.1435, y, s * 0.137 + z], [1, 0, 0])); }
  }
  rep(16, gBoulon(0.0191, 0.045), 'zinc', b16, [0.3, 0, 0]); rep(17, gRondelle(0.0191), 'zinc', r17, [0.22, 0, 0]);
  // quatre poussoirs : téflon 8, plaque 9, couvercle 10, vis à tête carrée 18, vis 1/4 (21) et rondelles (20)
  const b21 = [], r20 = [];
  TOUR.forEach(([z, y], i) => {
    const o = { noLabel: i > 0 };
    pt(8, T(S.cyl(0.0322, 0.045, M.teflonB, { axis: 'x', seg: 32 }), [0.138, y, z]), [0.28, 0, 0], o);
    pt(9, T(S.cyl(0.032, 0.0095, 'steel', { axis: 'x', seg: 32 }), [0.1655, y, z]), [0.36, 0, 0], o);
    pt(10, T(S.ring(0.044, 0.0098, 0.0095, 'zinc', { axis: 'x', seg: 36 }), [0.181, y, z]), [0.44, 0, 0], o);
    pt(18, vcarree(0.0191, 0.055, [0.202, y, z], [1, 0, 0]), [0.56, 0, 0], o);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI + 0.2, p = [y + 0.0355 * Math.sin(a), z + 0.0355 * Math.cos(a)]; r20.push(versAxe([0.1858, ...p], [1, 0, 0])); b21.push(versAxe([0.1868, ...p], [1, 0, 0])); }
  });
  rep(20, gRondelle(0.0064), 'zinc', r20, [0.48, 0, 0]); rep(21, gBoulon(0.0064, 0.016), 'zinc', b21, [0.52, 0, 0]);
  // vis de réglage latérales à tête carrée (19) et contre-écrous (22)
  const e22 = []; let n = 0;
  for (const s of [1, -1]) for (const y of [1.545, 1.775, 2.01]) { pt(19, vcarree(0.0191, 0.05, [0.078, y, s * 0.412], [0, 0, s]), [0, 0, s * 0.24], { noLabel: n++ > 0 }); e22.push(versAxe([0.078, y, s * 0.383], [0, 0, s])); }
  rep(22, gEcrou(0.0191), 'zinc', e22, (i) => [0, 0, (i < 3 ? 1 : -1) * 0.14]);
  return { view: { dir: [1, 0.55, 0.8] } };
};
/** Vis de réglage à tête carrée : tête vers dir à partir de p. */
function vcarree(d, L, p, dir) { const g = G(T(S.box(d * 1.5, d * 0.7, d * 1.5, 'zinc', { r: 0.002 }), [0, d * 0.35, 0], [0, 0.4, 0]), T(S.cyl(d / 2, L, 'zinc', { seg: 18 }), [0, -L / 2, 0])); versAxe(p, dir).decompose(g.position, g.quaternion, g.scale); return G(g); }

// ============================================================ F17 : table inférieure (extension)
export const F17 = (api, { leger = false } = {}) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt), rep = (ref, geo, mats, e) => repete(api, ref, geo, M.boulon, mats, e, { leger });
  const x0 = -0.247, x1 = -0.2225, xm = (x0 + x1) / 2, yc = 1.636, ys = [1.235, 1.36, 1.485, 1.805, 1.93, 2.055];
  pt(1, tx(conge([[-0.38, 1.19], [0.38, 1.19], [0.38, 1.9], [0.44, 1.905, 0.02], [0.5, 1.92, 0.03], [0.5, 1.99, 0.035], [0.42, 1.985, 0.03], [0.38, 2.04], [0.38, 2.1], [-0.38, 2.1]], 0), x1 - x0, 'red', { x: xm, bevel: 0.0015, trous: [[-0.008, yc, 0.078, 40], [0.46, 1.952, 0.0135], ...arc(-0.008, yc, 0.113, 0, 330, 11).map(([a, b]) => [a, b, 0.007]), ...arc(-0.008, yc, 0.157, 15, 345, 11).map(([a, b]) => [a, b, 0.0095]), ...[1, -1].flatMap((s) => ys.map((y) => [s * 0.357, y, 0.0085]))] }), [0, 0, 0], { labelAt: [xm, 1.3, 0] });
  pt(6, T(S.ring(0.097, 0.066, 0.022, 'steel', { axis: 'x', seg: 48 }), [x0 - 0.0115, yc, -0.008]), [-0.3, 0, 0]);
  for (const s of [1, -1]) {
    const o = { noLabel: s < 0 };
    pt(4, bloc(x1, x1 + 0.0035, 1.19, 2.1, s * 0.205, s * 0.38, 'black', 0.0005), [0.12, 0, 0], o);
    // coulisse orangée : plat sous l'aile du mât, retours aux deux bouts
    pt(2, G(bloc(-0.196, -0.1885, 1.215, 2.075, s * 0.258, s * 0.322, M.teflon, 0.001), bloc(-0.2185, -0.196, 1.215, 2.075, s * 0.3145, s * 0.322, M.teflon, 0.001), ...[[1.17, 1.215], [2.075, 2.12]].map(([a, b]) => bloc(-0.2185, -0.166, a, b, s * 0.258, s * 0.334, M.teflon, 0.002))), [0.4, 0, 0], o);
    pt(5, G(bloc(-0.2185, -0.19, 1.2, 2.09, s * 0.3225, s * 0.332, 'blackCast', 0.001), ...[1.2, 2.08].map((y) => bloc(-0.2185, -0.19, y, y + 0.01, s * 0.327, s * 0.375, 'blackCast', 0.001))), [0.26, 0, 0], o);
    pt(3, G(ty([[-0.2185, s * 0.3325], [-0.2185, s * 0.378], [-0.166, s * 0.378], [-0.166, s * 0.262], [-0.188, s * 0.262], [-0.188, s * 0.3325]], 0.86, 'grey', { y: 1.645, bevel: 0.001 }), ...[1.3, 1.645, 1.99].map((y) => T(S.cyl(0.007, 0.0012, 'darkSteel', { axis: 'z', seg: 16 }), [-0.193, y, s * 0.3782]))), [0.55, 0, 0], o);
  }
  const zb = [1, -1].flatMap((s) => ys.map((y) => [y, s * 0.357]));
  rep(7, gBoulon(0.0143, 0.095), zb.map(([y, z]) => versAxe([-0.1635, y, z], [1, 0, 0])), [0.75, 0, 0]);
  rep(8, gRondelle(0.0143, 0.0025, 1.25), [...zb.map(([y, z]) => versAxe([-0.166, y, z], [1, 0, 0])), ...zb.map(([y, z]) => versAxe([x0, y, z], [-1, 0, 0]))], (i) => (i < 12 ? [0.68, 0, 0] : [-0.12, 0, 0]));
  rep(9, gEcrou(0.0143), zb.map(([y, z]) => versAxe([x0 - 0.0025, y, z], [-1, 0, 0])), [-0.2, 0, 0]);
  return { view: { dir: [1, 0.45, 0.8] } };
};

// ============================================================ F14 : mât et tables assemblés
/** monte : course du vérin d'extension (le mât coulisse dans la table F17, fixée à l'actionneur). */
export const F14 = (api, { monte = 0, tete = false } = {}) => {
  const h = (o) => T(G(o), [0, monte, 0]), pt = (ref, o, e, opt) => api.part(ref, h(fondre(o)), e, opt);
  api.part(4, h(api.sub('F15', { sub: true, tete })), [0, 0, 0], { labelAt: [0, 2.6, -0.3] });
  api.part('F16', h(api.sub('F16', { leger: true })), [0.55, 0, 0], { labelAt: [0.15, 2.05, -0.3] });
  api.part(1, h(api.sub('F18', { leger: true })), [1.0, 0, 0], { labelAt: [0.7, 1.65, 0] });
  api.part(5, api.sub('F17', { leger: true }), [-0.5, 0, 0], { labelAt: [-0.24, 1.25, -0.35] });
  // 2 : fourche d'arrêt du raccord tournant, prise sous deux boulons de la tête
  pt(2, G(bloc(0.34, 0.352, 1.742, 1.79, -0.17, 0.17, 'red', 0.002), bloc(0.352, 0.372, 1.75, 2.08, -0.03, 0.03, 'red', 0.003), ty(conge([[0.352, -0.045], [0.43, -0.075, 0.01], [0.6, -0.075, 0.01], [0.6, -0.04, 0.004], [0.482, -0.036, 0.004], [0.482, 0.036, 0.004], [0.6, 0.04, 0.004], [0.6, 0.075, 0.01], [0.43, 0.075, 0.01], [0.352, 0.045]], 0), 0.0127, 'red', { y: 2.045 }), soud([[0.374, 2.037, -0.03], [0.374, 2.037, 0.03]], 0.007)), [1.0, 0.45, 0]);
  // 3 : vérin d'avance télescopique, tourillonné sur les attaches flottantes du chariot
  const x = -0.036;
  pt(3, G(tourne([[0, 0.985], [0.094, 0.985], [0.1, 0.991], [0.1, 1.02], [0.098, 1.022], [0.098, 2.195], [0.1, 2.197], [0.1, 2.232], [0.094, 2.238], [0, 2.238]], 'red', 'y', [x, 0, 0], 52), T(S.box(0.062, 0.062, 0.31, 'red', { r: 0.006 }), [x, 1.66, 0]), cyl(x, 0.35, 0.986, 0, 0.0505, 'chrome', 40), cyl(x, 2.237, 2.59, 0, 0.0505, 'chrome', 40), cyl(x, 2.572, 2.594, 0, 0.0545, 'steel', 40), cyl(x, 2.59, 3.1, 0, 0.0255, 'chrome', 32), cyl(x, 0.327, 0.36, 0, 0.034, 'steel', 32), T(S.nut(0.075, 0.03, 'zinc'), [x, 0.3, 0]), cyl(x, 3.045, 3.1, 0, 0.055, 'steel', 40), ...[1.06, 2.16].map((y) => G(T(S.cyl(0.016, 0.03, 'red', { axis: 'x', seg: 18 }), [x + 0.105, y, -0.035]), T(S.nut(0.03, 0.016, 'zinc', { axis: 'x' }), [x + 0.125, y, -0.035])))), [0.28, 0, 0], { labelAt: [0.06, 1.1, 0] });
  // 6 : vérin d'extension : chape du fût sur la table F17, chape de tige sur l'oreille du pied
  const xe = -0.2345, ze = 0.46, ch = (m) => G(...[1, -1].map((s) => T(tx(conge([[-0.021, -0.06], [0.021, -0.06], [0.021, 0.021, 0.02], [-0.021, 0.021, 0.02]]), 0.012, m, { trous: [[0, 0, 0.0132]] }), [s * 0.02, 0, 0])), T(S.box(0.052, 0.018, 0.042, m, { r: 0.002 }), [0, -0.062, 0]), T(S.cyl(0.0128, 0.075, 'zinc', { axis: 'x', seg: 20 }), [0, 0, 0]), T(S.cyl(0.018, 0.006, 'zinc', { axis: 'x', seg: 20 }), [-0.0405, 0, 0]));
  pt(6, G(T(ch('red'), [xe, 1.952 - monte, ze]), T(ch('zinc'), [xe, 0.155, ze], [PI, 0, 0]), tourne([[0, 0.98], [0.036, 0.98], [0.041, 0.984], [0.041, 1.02], [0.038, 1.024], [0.038, 1.87], [0.034, 1.878], [0, 1.878]], 'red', 'y', [xe, -monte, ze], 36), cyl(xe, 0.22, 0.982 - monte, ze, 0.019, 'chrome', 28), ...[1.05 - monte, 1.83 - monte].map((y) => G(T(S.cyl(0.011, 0.02, 'red', { axis: 'z', seg: 14 }), [xe, y, ze + 0.044]), T(S.nut(0.022, 0.014, 'zinc', { axis: 'z' }), [xe, y, ze + 0.06])))), [-0.5, -0.05, 0.4]);
  return { view: { dir: [1, 0.3, 0.75] } };
};
