// P278 garde de courroies, P390 moteur 75 HP et sa transmission, P418 courroies de la version à roues.
// Vilebrequin et moteur : axes selon X, compresseur vers +X de la poulie, moteur à z = -ENTRAXE du compresseur.
import { S, THREE, M, G, T, P, V, PI, rad, fondre, tz, tx, ty, bloc, vis, visDir, soud, bague, disque, cylE, conge, rr, arc, trousC, cercle, vers, plus, hexa, cylY, mat, texte, FM } from './fer.js';
export const DV = 0.5235, ENTRAXE = 0.75, ZG = 0.724, LP = 0.0889, PAS = 0.01746; // volant relevé sur P418 contre la poulie de 10,3 po (20,6 po) ; entraxe : courroie de 112 po et longueur de la garde
const PO = 0.0254;
/** Profil d'une jante à gorges 5V (r, x), n gorges, x centré. */
export function jante(R, n = 4, w = LP, ri = R - 0.032) {
  const p = [[ri, -w / 2], [R - 0.001, -w / 2], [R, -w / 2 + 0.001]];
  for (let i = 0; i < n; i++) { const c = (i - (n - 1) / 2) * PAS, a = 0.0076, b = 0.0044, h = 0.015; p.push([R, c - a], [R - h, c - b], [R - h, c + b], [R, c + a]); }
  p.push([R, w / 2 - 0.001], [R - 0.001, w / 2], [ri, w / 2], [ri, -w / 2]);
  return p;
}
/** Courroie dentelée jumelée à quatre brins : autour de deux poulies d'axe X (axes z1, z2 à y = 0), rayons r1, r2. */
export function courroie(z1, r1, z2, r2, n = 4, seg = 40) {
  const d = z2 - z1, b = Math.acos((r1 - r2) / d), pts = [];
  for (let i = 0; i <= seg; i++) { const a = b + ((2 * PI - 2 * b) * i) / seg; pts.push([z1 + Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= seg; i++) { const a = -b + (2 * b * i) / seg; pts.push([z2 + Math.cos(a) * r2, Math.sin(a) * r2, Math.cos(a), Math.sin(a)]); }
  const w = n * PAS - 0.002, sec = [[-w / 2, 0.0025], [w / 2, 0.0025], [w / 2, -0.0015]];
  for (let i = n - 1; i >= 0; i--) { const c = (i - (n - 1) / 2) * PAS; sec.push([c + 0.0072, -0.0015], [c + 0.0045, -0.0125], [c - 0.0045, -0.0125], [c - 0.0072, -0.0015]); }
  sec.push([-w / 2, -0.0015]);
  const pos = [], q = (p, s) => [s[0], p[1] + p[3] * s[1], p[0] + p[2] * s[1]];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; for (let j = 0; j < sec.length; j++) { const s = sec[j], t = sec[(j + 1) % sec.length], A = q(a, s), B = q(a, t), C = q(c, t), D = q(c, s); pos.push(...A, ...B, ...C, ...A, ...C, ...D); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  // peau extérieure lissée le long du brin
  return new THREE.Mesh(S.creaseNormals(g, 0.35), mat('rubber'));
}
/** Poulie 4 gorges pour moyeu E : jante, voile à lumières, moyeu alésé conique ; axe X, milieu à l'origine. */
function poulie(R, rayons) {
  const m = 'blackCast', ro = R - 0.03, rm = 0.079, tr = [[0, 0, 0.049], ...trousC(3, 0.0635, 0.0066, 0.5), ...trousC(3, 0.0635, 0.0052, 0.5 + PI / 3)];
  if (rayons) for (let i = 0; i < 6; i++) { const a = (i * 60), b = ro - 0.007; tr.push([...arc(0, 0, b, a - 19, a + 19, 6), ...arc(0, 0, rm + 0.006, a + 17, a - 17, 4)].reverse()); }
  return fondre(S.lathe(jante(R), 'steel', { axis: 'x', seg: 72 }), S.lathe([[R - 0.0322, -LP / 2 + 0.0005], [R - 0.034, -LP / 2 + 0.002], [ro - 0.003, 0], [R - 0.034, LP / 2 - 0.002], [R - 0.0322, LP / 2 - 0.0005]], m, { axis: 'x', seg: 60 }), tx(cercle(0, 0, ro, 64), 0.02, m, { trous: tr }), S.lathe([[0.049, -0.02], [rm - 0.004, -0.02], [rm, -0.016], [rm, 0.016], [rm - 0.004, 0.02], [0.049, 0.02], [0.049, -0.02]], m, { axis: 'x', seg: 44 }));
}
/** Moyeu conique fendu type E : collerette vers s (±X). */
function moyeuE(s, tour = 0.5) {
  const tr = [...arc(0, 0, 0.0302, 104, 436, 26), [0.0079, 0.0375], [-0.0079, 0.0375]].reverse();
  const fente = [[-0.0012, -0.075], [-0.0012, -0.029], [0.0012, -0.029], [0.0012, -0.075]];
  const f = conge([...arc(0, 0, 0.076, -88.8, 268.8, 60)], 0);
  return fondre(tx([...f], 0.0135, 'castIron', { x: s * 0.0268, trous: [tr, ...trousC(3, 0.0635, 0.0068, tour), ...trousC(3, 0.0635, 0.0055, tour + PI / 3)] }), tx(arc(0, 0, 0.0475, -88.5, 268.5, 48), 0.052, 'castIron', { x: -s * 0.006, trous: [tr] }), P(bloc(s * 0.0336 - 0.0002, s * 0.0336 + 0.0002, -0.075, -0.031, -0.0012, 0.0012, 'black')));
}
// ------------------------------------------------------------------------------------------------ P278
/** Origine : axe du volant, milieu de la largeur des courroies. Moteur vers -Z. */
export const P278 = (api, o = {}) => {
  const l = !!o.ensemble, R = 0.336, r = 0.204, zm = -ZG, x0 = -0.075, x1 = 0.062, yb = -0.335, t = 0.0035, n = l ? 14 : 34, C = M.rouge;
  const al = Math.asin((R - r) / ZG), a0 = 90 + (al * 180) / PI; // brin supérieur tangent aux deux arcs
  const contour = (d, yB = yb) => [[R - d, yB], ...arc(0, 0, R - d, 0, a0, n), ...arc(zm, 0, r - d, a0, 180, Math.round(n * 0.7)), [zm - r + d, yB]];
  // corps : fond plein, bandeau de pourtour, rabat avant, patte centrale à encoche, trois pieds
  const enc = { z: -0.35, r: 0.052 }, lig = (z) => { const u = [Math.cos(rad(a0)), Math.sin(rad(a0))]; const p = [u[0] * R, u[1] * R]; return p[1] + (z - p[0]) * Math.tan(al); };
  const ext = contour(0), int = contour(t).reverse();
  const g = G(tx([...ext].reverse(), t, C, { x: x0 + t / 2 }));
  // bandeau, interrompu par l'encoche du tuyau de remplissage (vers l'avant)
  const iz = [enc.z + enc.r, enc.z - enc.r];
  const bande = (xa, xb, pts) => { const out = pts.map(([z, y]) => [z, y]); g.add(tx(out, xb - xa, C, { x: (xa + xb) / 2 })); };
  bande(x0, x1 - 0.055, [...ext, ...int].reverse());
  const iA = ext.findIndex((p, i) => i > n && p[0] < iz[0]) , A1 = ext.slice(0, iA).concat([[iz[0], lig(iz[0])]]), A2 = [[iz[1], lig(iz[1])], ...ext.slice(iA).filter((p) => p[0] < iz[1])];
  const dec = (pts) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / L) * t, p[1] + ((b[0] - a[0]) / L) * t]; }).reverse();
  for (const p of [A1, A2]) bande(x1 - 0.055, x1, [...p, ...dec(p)].reverse());
  // patte avant à encoche en U, entre les deux couvercles
  const zA = -0.235, zB = -0.40, yl = -0.02, u = arc(enc.z, lig(enc.z) - 0.075, enc.r, 0, -180, l ? 6 : 14);
  g.add(tx([[zA, yl], [zA, lig(zA) - 0.002], [iz[0], lig(iz[0]) - 0.002], ...u, [iz[1], lig(iz[1]) - 0.002], [zB, lig(zB) - 0.002], [zB, yl + 0.09], [zB + 0.03, yl]], t, C, { x: x1 - t / 2 }));
  // renfort bombé du fond, face au volant
  if (!l) g.add(S.weld([[x0 + t, -0.355, 0.33], [x0 + t, 0, 0.332]], 0.004, C), S.weld([[x0 + t, -0.355, zm - r + 0.004], [x0 + t, 0, zm - r + 0.004]], 0.004, C));
  g.add(S.lathe([[0, x0 - 0.005], [0.226, x0 - 0.005], [0.232, x0 - 0.0035], [0.238, x0 + 0.001]], C, { axis: 'x', seg: l ? 32 : 72 }));
  // pieds pliés, boulonnés au pont
  const pied = (z0, z1, xa, xb, trous) => g.add(ty(conge([[xa, z0], [xb, z0], [xb, z1], [xa, z1]], 0.008).reverse(), 0.006, C, { y: yb - 0.005, trous }));
  for (const [za, s] of [[R, 1], [zm - r, -1]]) { pied(Math.min(za - s * 0.006, za + s * 0.045), Math.max(za - s * 0.006, za + s * 0.045), x0 + 0.004, x1 - 0.004, [[x0 + 0.03, za + s * 0.026, 0.0055], [x1 - 0.03, za + s * 0.026, 0.0055]]); }
  pied(-0.55, -0.27, x0 - 0.045, x0 + 0.004, [[x0 - 0.024, -0.52, 0.0055], [x0 - 0.024, -0.30, 0.0055]]); g.add(tx([[-0.55, yb - 0.004], [-0.27, yb - 0.004], [-0.285, yb + 0.05], [-0.535, yb + 0.05]], 0.005, C, { x: x0 - 0.0025 }));
  api.part('2', fondre(g), [-0.12, 0, 0], { labelAt: [x0, -0.1, -0.35] });
  // plaque de visite (fond), quatre vis 1/4
  const zc = -0.40, yc = -0.13, e1 = 0.062, vq = [[0, 0.055], [0, -0.055], [0.055, 0], [-0.055, 0]];
  api.part('1', tx(conge([[zc - e1, yc - e1], [zc + e1, yc - e1], [zc + e1, yc + e1], [zc - e1, yc + e1]], 0.004), 0.003, C, { x: x0 - 0.0018, trous: vq.map(([a, b]) => [zc + a, yc + b, 0.0036]) }), [-0.28, 0, 0]);
  vq.forEach(([a, b], i) => api.part('6', vis([[x0 - 0.0035, yc + b, zc + a]], 0.00635, { axis: '-x', len: 0.012, rondelle: false }), [-0.38, 0, 0], { noLabel: i > 0 }));
  // couvercle côté compresseur : bande suivant l'arc, panneau embouti ; couvercle côté moteur : fer à cheval autour de l'arbre
  const h = 0.215, bi = R - h, c4 = [[R - 0.001, -0.30], ...arc(0, 0, R - 0.001, 0, a0, n), [zA, lig(zA) - 0.001], [zA, lig(zA) - h * 0.93], ...arc(0, 0, bi, a0 - 6, 0, Math.round(n / 2)), [bi, -0.30]];
  const pan = [[R - 0.045, -0.265], ...arc(0, 0, R - 0.045, 0, a0, n), [zA + 0.012, lig(zA) - 0.05], [zA + 0.012, lig(zA) - h * 0.76], ...arc(0, 0, bi + 0.03, a0 - 4, 0, Math.round(n / 2)), [bi + 0.03, -0.265]];
  api.part('4', fondre(tx(c4.reverse(), 0.003, C, { x: x1 + 0.0016 }), tx(pan.reverse(), 0.003, C, { x: x1 + 0.0036, bevel: 0.0012 })), [0.18, 0, 0]);
  const ouv = 0.128, c3 = [[zB, -0.12], [zB, lig(zB) - 0.001], ...arc(zm, 0, r - 0.001, a0, 180, n), [zm - r + 0.001, -0.30], [zm - ouv, -0.30], ...arc(zm, -0.01, ouv, 180, 40, Math.round(n * 0.8)), [zB - 0.055, -0.12]];
  api.part('3', tx(c3.reverse(), 0.003, C, { x: x1 + 0.0016 }), [0.18, 0, 0]);
  const c = (z, y) => [x1 + 0.0031, y, z], b = R - 0.018, p5 = [c(b, -0.27), c(b, -0.05), ...[38, 78].map((a) => c(Math.cos(rad(a)) * b, Math.sin(rad(a)) * b)), c(zA + 0.018, lig(zA) - 0.03), c(zA + 0.018, lig(zA) - 0.17), c(zB - 0.02, lig(zB) - 0.035), c(zB - 0.02, 0.0), c(zm + 0.02, r - 0.012), c(zm - Math.cos(rad(40)) * (r - 0.018), Math.sin(rad(40)) * (r - 0.018)), c(zm - r + 0.018, -0.06), c(zm - r + 0.018, -0.27)];
  p5.forEach((p, i) => { api.part('7', bague(0.0105, 0.005, p[0], p[0] + 0.0022, 'zinc', 'x', [0, p[1], p[2]], 18), [0.24, 0, 0], { noLabel: i > 0 }); api.part('5', vis([[p[0] + 0.0022, p[1], p[2]]], 0.0095, { axis: 'x', len: 0.019, rondelle: false }), [0.30, 0, 0], { noLabel: i > 0 }); });
  return { view: { anchors: { volant: V([0, 0, 0]), moteur: V([0, 0, zm]), pont: V([0, yb - 0.008, 0]) } } };
};

// ------------------------------------------------------------------------------------------------ P390
/** Moteur 365T bâti debout (arbre vers -Y, pattes vers -Z, boîte à bornes vers +X) ; portée de l'arbre en y = 0. */
function moteur365(l) {
  const m = 'grey', g = G(), sg = l ? 30 : 72, ya = 0.012, y0 = 0.085, y1 = 0.545, yf = 0.79, ri = 0.198, re = 0.238, H = 0.2286;
  // flasque avant nervuré : moyeu, couvercle de roulement, nervures rayonnantes, couronne
  g.add(S.lathe([[0.034, 0.002], [0.045, 0], [0.05, 0.004], [0.052, 0.012], [0.098, 0.014], [0.1, 0.018], [0.1, 0.034], [0.112, 0.04], [0.165, 0.055], [0.178, 0.042], [0.205, 0.042], [0.212, 0.05], [0.214, y0], [0.03, y0]], m, { seg: sg }));
  const nr = l ? 16 : 40; for (let i = 0; i < nr; i++) g.add(P(tz([[0.108, 0.03], [0.182, 0.045], [0.182, 0.062], [0.108, 0.05]].map(([x, y]) => [x, y]), l ? 0.007 : 0.005, m), null, [0, (i * 2 * PI) / nr, 0]));
  g.add(visDir([0, 1, 2, 3].map((i) => [Math.cos(i * PI / 2 + PI / 4) * 0.085, 0.014, Math.sin(i * PI / 2 + PI / 4) * 0.085]), [0, -1, 0], 0.0095));
  // carcasse : ailettes parallèles par quartier
  const c = [], n = l ? 13 : 19, w = 0.0045;
  for (let k = 0; k < 4; k++) { const a = (k * PI) / 2, ca = Math.cos(a), sa = Math.sin(a), pt = (x, y) => c.push([x * ca - y * sa, x * sa + y * ca]); for (let i = 0; i < n; i++) { const t = (-0.66 + (1.32 * i) / (n - 1)) * re, b = Math.sqrt(ri * ri - t * t * 0.75), h = Math.sqrt(re * re - t * t); pt(b, t - w * 0.7); pt(h, t - w * 0.4); pt(h, t + w * 0.4); pt(b, t + w * 0.7); } }
  g.add(ty(c, y1 - y0, m, { y: (y0 + y1) / 2 }), cylY(ri + 0.004, y0, y1, m, sg));
  // oreilles diagonales des deux flasques, tirants, trous de levage sur les plats
  for (let i = 0; i < 4; i++) { const q = (o) => P(o, null, [0, -(PI / 4 + (i * PI) / 2), 0]);
    g.add(q(G(bloc(0.17, 0.238, 0.05, 0.106, -0.026, 0.026, m, 0.009), bloc(0.185, 0.215, 0.1, y1, -0.036, 0.036, m, 0.005), bloc(0.17, 0.24, y1 - 0.035, y1 + 0.016, -0.026, 0.026, m, 0.009), visDir([[0.222, 0.05, 0]], [0, -1, 0], 0.0127))));
    if (!l) g.add(q(G(...[0.2, 0.3, 0.42].map((y) => bloc(0.205, 0.232, y - 0.007, y + 0.007, -0.034, 0.034, m, 0.003)), T(S.torus(0.017, 0.0065, m, { axis: 'x' }), [0.226, 0.25, 0]))));
  }
  // capot du ventilateur, grille à anneaux, vis
  g.add(S.lathe([[0.205, y1], [0.236, y1], [0.239, y1 + 0.004], [0.239, y1 + 0.13], [0.232, y1 + 0.155], [0.19, yf - 0.022], [0.172, yf - 0.006], [0.155, yf], [0.138, yf], [0.138, yf - 0.004], [0.205, yf - 0.05], [0.205, y1]], m, { seg: sg }), cylY(0.142, yf - 0.03, yf - 0.02, 'black', 30));
  const na = l ? 6 : 12; for (let i = 0; i < na; i++) g.add(T(new THREE.Mesh(new THREE.TorusGeometry(0.024 + (0.114 * i) / (na - 1), 0.0022, l ? 4 : 6, l ? 26 : 56), mat(m)), [0, yf - 0.002, 0], [PI / 2, 0, 0]));
  for (let i = 0; i < 4; i++) g.add(P(bloc(0, 0.14, yf - 0.006, yf, -0.0065, 0.0065, m, 0.001), null, [0, (i * PI) / 2 + PI / 4, 0])); g.add(cylY(0.024, yf - 0.008, yf + 0.001, m, 24));
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; g.add(P(G(tz([[0.236, y1 + 0.012], [0.262, y1 + 0.012], [0.25, y1 + 0.07], [0.236, y1 + 0.095]], 0.034, m), visDir([[0.256, y1 + 0.038, 0]], [0.97, 0.2, 0], 0.0095)), null, [0, -a, 0])); }
  // pattes venues de fonte, jambes et semelles percées (vers -Z) ; entraxes NEMA 365T : 14 x 12 1/4 po
  const ym = 0.149 - 0.149 + 0.255; // milieu des pattes : 2F/2 + BA depuis la portée
  for (const s of [-1, 1]) {
    g.add(tz(conge([[s * 0.115, 0.075], [s * 0.225, 0.07], [s * 0.225, 0.165], [s * 0.205, 0.2], [s * 0.205, 0.31], [s * 0.225, 0.345], [s * 0.225, 0.44], [s * 0.115, 0.435]], 0.018), 0.024, m, { z: -H + 0.012, bevel: 0.003, trous: [[s * 0.1778, ym - 0.1556, 0.0085], [s * 0.1778, ym + 0.1556, 0.0085], ...(l ? [] : [[s * 0.1778, ym - 0.115, 0.0085], [s * 0.1778, ym + 0.115, 0.0085]])] }));
    for (const y of [0.115, 0.255, 0.395]) g.add(ty(conge([[s * 0.1, -0.15], [s * 0.185, -0.12], [s * 0.2, -H + 0.02], [s * 0.125, -H + 0.02]], 0.008), 0.045, m, { y }));
  }
  // boîte à bornes : embase, joint, couvercle en losange à quatre vis, marque
  const lo = (k) => conge([[-0.128 * k, -0.02 * k], [-0.03 * k, -0.135 * k], [0.128 * k, -0.095 * k], [0.128 * k, 0.03 * k], [0.03 * k, 0.135 * k], [-0.128 * k, 0.105 * k]], 0.024 * k);
  const b = G(bloc(-0.09, 0.09, -0.08, 0.08, 0.19, 0.256, m, 0.01), tz(lo(1), 0.06, m, { z: 0.284, bevel: 0.003 }), tz(lo(1.03), 0.006, 'rubber', { z: 0.32 }), tz(lo(1.06), 0.03, m, { z: 0.34, bevel: 0.004 }), tz(lo(0.8), 0.012, m, { z: 0.361, bevel: 0.004 }));
  if (!l) b.add(vis([[-0.108, 0.078], [0.112, -0.078], [0.036, 0.118], [-0.036, -0.118]].map(([x, y]) => [x, y, 0.3585]), 0.01, { axis: 'z' }), T(texte('WEG', 0.1, 0.045, { fond: '#a8adb2', encre: '#30343a' }), [0, 0, 0.3715]));
  b.add(vers([0, -0.105, 0.284], [0, -1, 0], hexa(0.062, 0, 0.018, 'zinc'), cylY(0.024, 0.016, 0.04, 'black')));
  g.add(P(b, [0, 0.3, 0], [0, PI / 2, 0]));
  // anneau de levage (dessus), plaque muette, bout d'arbre 2 3/8 po rainuré
  g.add(cylE('z', 0.2, 0.258, 0.013, 0, 0.3, 'zinc', 14), T(S.torus(0.027, 0.0085, 'zinc', { axis: 'x' }), [0, 0.3, 0.284]));
  if (!l) g.add(T(S.nameplate(0.12, 0.07, { material: 'inox' }), [-0.244, 0.3, 0], [0, -PI / 2, 0]));
  const rs = 0.0302, k = 0.0079, ar = [...arc(0, 0, rs, 105, 435, l ? 18 : 40), [k, rs - 0.0085], [-k, rs - 0.0085]];
  g.add(ty(ar, 0.146, 'steel', { y: -0.076, bevel: 0.0012 }), cylY(0.0115, -0.1505, -0.1495, 'black', 16), cylY(rs * 1.12, -0.003, 0.02, 'steel', 30));
  const q = fondre(g); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  return q;
}
export const HAUT = 0.366; // de l'axe du moteur au pont : 228,6 mm plus le châssis à rainures
/** Origine : axe du moteur, milieu des gorges de la poulie. Ventilateur vers +X ; compresseur (volant) à z = +ENTRAXE. */
export const P390 = (api, o = {}) => {
  const l = !!o.ensemble, xs = 0.083, H = 0.2286, C = M.rouge; // xs : portée de l'arbre
  const mo = moteur365(l); mo.position.set(xs, 0, 0);
  api.part('5', G(mo), [0.55, 0.1, 0]);
  // châssis à rainures : deux profilés pliés le long de Z, deux traverses
  const xm = xs + 0.255, hb = HAUT - H, g = G(), t = 0.0065;
  for (const s of [-1, 1]) {
    const x = xm + s * 0.1556, d = (a) => x + s * a;
    const pr = [[-0.062, 0], [0.05, 0], [0.05, -hb + t], [0.092, -hb + t], [0.092, -hb], [0.05 - t, -hb], [0.05 - t, -t], [-0.062, -t]].map(([a, y]) => [s * a, y]);
    g.add(T(tz(s > 0 ? pr.reverse() : pr, 0.56, C, {}), [x, -H, 0]));
    // rainures de réglage dans l'aile supérieure
    for (const z of [-0.1778, 0.1778]) g.add(ty(rr(0.0175, 0.15, 0.0086, 6).map(([a, b]) => [d(0) + a, z + b]), 0.0008, 'black', { y: -H + 0.0002 }));
    if (!l) for (const z of [-0.255, 0.255]) g.add(S.weld([[d(0.044), -H - 0.01, z * 0.94], [d(0.044), -H - hb + 0.01, z * 0.94]], 0.006, C));
  }
  for (const s of [-1, 1]) g.add(bloc(xm - 0.1, xm + 0.1, -H - hb + 0.022, -H - 0.004, s * 0.245 - 0.004, s * 0.245 + 0.004, C), cylE('z', s * 0.249, s * 0.2495, 0.009, xm - 0.07, -H - hb * 0.55, 'black', 14));
  return finP390(api, l, g, xs, xm, H, hb);
};
function finP390(api, l, g, xs, xm, H, hb) {
  api.part('4', fondre(g), [0.1, -0.35, 0]);
  const R = (12.5 * PO) / 2;
  api.part('1', poulie(R, true), [-0.34, 0, 0]);
  api.part('2', moyeuE(1), [-0.16, 0, 0]);
  api.part('3', courroie(0, R + 0.001, ENTRAXE, DV / 2 + 0.001, 4, l ? 22 : 48), [-0.02, 0.0, 0.35]);
  api.part('6', bloc(-0.05, 0.039, 0.0217, 0.0376, -0.0079, 0.0079, 'steel', 0.0006), [-0.08, 0.1, 0]);
  const a0 = 0.5;
  for (let i = 0; i < 3; i++) { const a = a0 + (i * 2 * PI) / 3, p = [-0.0102, Math.sin(a) * 0.0635, Math.cos(a) * 0.0635]; api.part('9', bague(0.013, 0.0066, p[0] - 0.0028, p[0], 'zinc', 'x', [0, p[1], p[2]], 18), [-0.44, 0, 0], { noLabel: i > 0 }); api.part('7', vis([[p[0] - 0.0028, p[1], p[2]]], 0.0127, { axis: '-x', len: 0.045, rondelle: false }), [-0.52, 0, 0], { noLabel: i > 0 }); }
  let k = 0;
  for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) { const p = [xm + s * (0.1556 + 0.071), -H - hb + 0.0065, z]; api.part('10', bague(0.0165, 0.0082, p[1], p[1] + 0.003, 'zinc', 'y', [p[0], 0, p[2]], 18), [0.1, -0.12, 0], { noLabel: k > 0 }); api.part('8', vis([[p[0], p[1] + 0.003, p[2]]], 0.0159, { axis: 'y', len: 0.03, rondelle: false }), [0.1, -0.05, 0], { noLabel: k++ > 0 }); }
  const bo = [xs + 0.3 - 0.105 - 0.04, 0, 0.284];
  return { view: { prises: { elec: { p: V(bo), d: V([-1, 0, 0]) } }, anchors: { volant: V([0, 0, ENTRAXE]), pont: V([xm, -H - hb, 0]) } } };
}
/** P418 (roues) : poulie 10,3 po et courroie de 100 po ; origine : axe de la petite poulie, milieu des gorges ; volant à z = +0,60. */
export const ENTRAXE_R = 0.6445;
export const P418 = (api, o = {}) => {
  const R = (10.3 * PO) / 2;
  api.part('1', poulie(R, false), [0.2, 0, 0]);
  api.part('2', moyeuE(1), [0.4, 0, 0]);
  api.part('3', courroie(0, R + 0.001, ENTRAXE_R, DV / 2 + 0.001, 4, o.ensemble ? 22 : 56), [-0.25, 0, 0]);
  return { view: { anchors: { volant: V([0, 0, ENTRAXE_R]) } } };
};
