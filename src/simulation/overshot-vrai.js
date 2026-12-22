// Overshot de surface Excore II (B : planche P017 ; N : planche P032) de la Simulation, aux cotes relevées pour le catalogue
// refait (src/refonte/epiroc-ith/overshots-excore.js ; relevé et parts supposées : RELEVE-exoshot.md), avec les formes fines et
// les matières de la vue « Tête » : même méthode que la vraie tête (tete-vraie.js). Les pièces portent les repères des listes du
// catalogue : tete-carottier.js les retrouve par rôle (vue « Tête », coupe du trou, vue « Pièces »). La foreuse garde l'ancien.
//
// Repère : axe X, bouche à x = 0, câble vers +X ; les cliquets battent dans le plan XY, leur axe est selon Z. Cotes en mm.
//
// Mécanisme : les deux lifting dogs (cliquets) pivotent sur le pivot pin (axe) ; le dog spring (ressort) écarte leurs queues,
// donc ferme leurs becs ; leurs cornes butent alors sur la spring pin (goupille). Le cône de la lance écarte les becs, qui se
// referment sous sa tête, dans le cou.
//
// Adaptations (valeurs non validées, pas de plan du fabricant), pour que les pièces se touchent sans se traverser :
//   - B : alésage du nez à 13,9 mm de rayon au lieu de 12,4 (cote déjà supposée au relevé) : le corps de la lance (13,5) y entre ;
//   - vis de blocage (set screw) arrêtée au filet de la tige de coulisse ;
//   - filets : pas élargi, comme partout dans cette vue (le vrai est plus fin) ; ils s'emboîtent ;
//   - manchons du câble tournés d'un quart de tour (leurs deux passages dans le plan de la boucle, qui passe dans l'œil) et 7 mm
//     plus haut que l'œil : la boucle fait le tour de son dôme.
// Pas montrés (N) : la safety pin (goupille de sûreté, repère 18) et le latch release tool (outil de libération, repère 20). Ce
// sont des outils de surface : l'anneau de la goupille dépasse les tiges de 30 mm, et elle traverserait la lance.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { revolution } from './tete-formes.js';

const MM = 0.001, PI = Math.PI, TAU = 2 * PI, HAUT = 1.5 * PI; // (angles de paroi, comme shapes.slotted axe X : 0 vers l'œil, 3π/2 en haut)

// ------------------------------------------------------------------ cotes (mm)
// Tête à cliquets B, mesurée p. 71 ; la N est à l'échelle 1,27. s : demi-largeur entre les pans.
const TETE = { L: 244, bout: 20, pivot: 107.7, gp: 136.5, res: 146, s: 18.27 };
const U = 0.2295; // mm par pixel du dessin des cliquets
// tige : [filet, longueur, rayon, rayon de sa tête, hauteur de sa tête] ; ecrou : [surplat, hauteur] ; tube : [x, longueur, rayon,
// alésage] ; manchon : [x, longueur, rayon, alésage] ; barre : [longueur, filet, rayon du filet] ; biais : chanfrein du haut
// de la barre ; butee : angle (rad) des cliquets fermés, mesuré : cornes contre la goupille (B), dos l'un contre l'autre (N)
const COTES = {
  B: { k: 1, cou: 16.3, tar: 7.15, nez: 13.9, tige: [54, 316, 8.9, 11.9, 11], ecrou: [22.2, 12.3], tube: [426, 464, 17, 12.7], manchon: [177, 240, 21, 17.4], barre: [757, 37, 12.6], biais: 1.2, butee: -0.0175 },
  N: { k: 1.27, cou: 22, tar: 9.53, nez: 12.4, tige: [62, 489, 10.6, 14.9, 14], ecrou: [28.6, 16.3], tube: [606, 526, 22.5, 16], manchon: [226, 374, 27.3, 23], barre: [757, 45, 15.8], biais: 9, butee: -0.026 },
};
// repères des listes de pièces
const R = {
  B: { manchons: '1', oeil: '2', roulement: '3', collier: '4', ecrous: '5', graisseur: '6', barre: '7', tube: '8', manchonLib: '9', tige: '10', ecrou: '11', ressort: '12', protection: '13', vis: '14', tete: '15', axe: '16', goupille: '17', barres: '18', cliquets: '19' },
  N: { manchons: '1', oeil: '2', collier: '3', roulement: '4', ecrous: '5', graisseur: '6', barre: '7', tube: '8', manchonLib: '9', tige: '10', ressort: '11', goupille: '12', tete: '13', retenue: '14', anneau: '15', axe: '16', cliquets: '17', vis: '19', ecrou: '21' },
};

// ------------------------------------------------------------------ corps fraisés : solides convexes ajoutés et retirés
// (comme le modèle refait) Un solide : faces f = [{ v, n, a }] (sommets, normales, arête cassée) et plans pl = [nx, ny, nz, d]
// (dehors si n·p > d). Le corps = union des pleins moins les vides.
const EPS = 1e-6;
const cote = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2] - p[3];
function boite(f) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of f.v) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], p[i]); b[i + 3] = Math.max(b[i + 3], p[i]); } return b; }
const face = (v, n, a = 0) => { const f = { v, n, a }; f.b = boite(f); return f; };
function solide(f, pl) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const q of f) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], q.b[i]); b[i + 3] = Math.max(b[i + 3], q.b[i + 3]); } return { f, pl, b }; }
function couper(f, pl) { // [dehors, dedans]
  let haut = false, bas = false;
  for (const p of f.v) { const x = cote(pl, p); if (x > EPS) haut = true; else if (x < -EPS) bas = true; }
  if (!haut) return [null, f];
  if (!bas) return [f, null];
  const d = f.v.map((p) => cote(pl, p));
  const o = [[], []], n = [[], []];
  f.v.forEach((p, i) => {
    const j = (i + 1) % f.v.length, q = f.v[j];
    if (d[i] >= -EPS) { o[0].push(p); n[0].push(f.n[i]); }
    if (d[i] <= EPS) { o[1].push(p); n[1].push(f.n[i]); }
    if ((d[i] > EPS && d[j] < -EPS) || (d[i] < -EPS && d[j] > EPS)) {
      const t = d[i] / (d[i] - d[j]), m = p.map((x, k) => x + (q[k] - x) * t), nn = f.n[i].map((x, k) => x + (f.n[j][k] - x) * t);
      for (const k of [0, 1]) { o[k].push(m); n[k].push(nn); }
    }
  });
  return [0, 1].map((k) => (o[k].length > 2 ? face(o[k], n[k], f.a) : null));
}
const loin = (a, b) => [0, 1, 2].some((i) => a[i] > b[i + 3] + EPS || a[i + 3] < b[i] - EPS);
const hors = (f, s) => s.pl.some((pl) => f.v.every((p) => cote(pl, p) >= -EPS)); // toute la face du dehors d'un des plans
function trier(l, s, garde) { // garde 0 : ce qui est dehors ; 1 : ce qui est dedans
  const out = [];
  for (const f of l) {
    if (loin(f.b, s.b) || hors(f, s)) { if (!garde) out.push(f); continue; }
    let c = f; const dehors = [];
    for (const pl of s.pl) { const [o, i] = couper(c, pl); if (o) dehors.push(o); c = i; if (!c) break; }
    if (garde) { if (c) out.push(c); } else out.push(...(c ? dehors : [f]));
  }
  return out;
}
/** Géométrie (repère d'une maille : axe Y, cotes en m) du corps. k : échelle ; joints : x des bouts qui se raccordent à une partie
 *  tournée de la même pièce (pas de face). */
function corps(pleins, vides, { k: ech = 1, joints = [] } = {}) {
  const pos = [], nor = [], are = [], faces = [];
  const sortir = (f, s) => { if (!joints.some((x) => f.v.every((p) => Math.abs(p[0] - x) < 1e-5))) faces.push([f, s]); };
  pleins.forEach((s, i) => { let l = s.f; pleins.forEach((q, j) => { if (j !== i) l = trier(l, q, 0); }); vides.forEach((q) => { l = trier(l, q, 0); }); l.forEach((f) => sortir(f, 1)); });
  vides.forEach((s, i) => pleins.forEach((p, j) => {
    let l = trier(s.f, p, 1);
    for (let q = 0; q < j; q++) l = trier(l, pleins[q], 0);
    vides.forEach((q, r) => { if (r !== i) l = trier(l, q, 0); });
    l.forEach((f) => sortir(f, -1));
  }));
  // sommets posés au milieu de l'arête d'une voisine : ajoutés à celle-ci (sinon des points de lumière percent les joints)
  const vu = new Set(), som = [];
  for (const [f] of faces) for (const p of f.v) { const c = p.map((x) => Math.round(x * 2e4)).join(); if (!vu.has(c)) { vu.add(c); som.push(p); } }
  som.sort((a, b) => a[0] - b[0]);
  const debut = (x) => { let a = 0, b = som.length; while (a < b) { const m = (a + b) >> 1; if (som[m][0] < x) a = m + 1; else b = m; } return a; };
  const e = 1e-4, u = MM * ech, tri = (P, N, a, s) => {
    // chaque triangle regarde du côté de sa normale
    const p = P.map((q) => [-q[1], q[0], q[2]]), n = N.map((q) => { const l = (Math.hypot(...q) || 1) * s; return [-q[1] / l, q[0] / l, q[2] / l]; });
    const v = [0, 1, 2].map((i) => p[1][i] - p[0][i]), w = [0, 1, 2].map((i) => p[2][i] - p[0][i]), z = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
    const sens = [0, 1, 2].reduce((t, i) => t + z[i] * (n[0][i] + n[1][i] + n[2][i]), 0) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of sens) { pos.push(p[i][0] * u, p[i][1] * u, p[i][2] * u); nor.push(...n[i]); are.push(a); }
  };
  for (const [f, s] of faces) {
    const v = [], n = [];
    f.v.forEach((p, i) => {
      const j = (i + 1) % f.v.length, q = f.v[j], d = q.map((x, k) => x - p[k]), L = Math.hypot(...d), sur = [];
      if (L < 1e-5) return;
      v.push(p); n.push(f.n[i]);
      const xb = Math.max(p[0], q[0]) + e, y0 = Math.min(p[1], q[1]) - e, y1 = Math.max(p[1], q[1]) + e, z0 = Math.min(p[2], q[2]) - e, z1 = Math.max(p[2], q[2]) + e;
      for (let k = debut(Math.min(p[0], q[0]) - e); k < som.length && som[k][0] <= xb; k++) {
        const w = som[k]; if (w[1] < y0 || w[1] > y1 || w[2] < z0 || w[2] > z1) continue;
        const t = ((w[0] - p[0]) * d[0] + (w[1] - p[1]) * d[1] + (w[2] - p[2]) * d[2]) / L;
        if (t > 2e-4 && t < L - 2e-4 && Math.hypot(w[0] - p[0] - (d[0] * t) / L, w[1] - p[1] - (d[1] * t) / L, w[2] - p[2] - (d[2] * t) / L) < e) sur.push([t / L, w]);
      }
      for (const [t, w] of sur.sort((a, b) => a[0] - b[0])) { v.push(w); n.push(f.n[i].map((x, k) => x + (f.n[j][k] - x) * t)); }
    });
    if (v.length < 3) continue;
    if (v.length === f.v.length) { for (let i = 1; i + 1 < v.length; i++) tri([v[0], v[i], v[i + 1]], [n[0], n[i], n[i + 1]], f.a, s); continue; }
    const moy = (l) => [0, 1, 2].map((k) => l.reduce((t, x) => t + x[k], 0) / l.length), c = moy(v), cn = moy(n);
    v.forEach((p, i) => { const j = (i + 1) % v.length; tri([c, p, v[j]], [cn, n[i], n[j]], f.a, s); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aArete', new THREE.Float32BufferAttribute(are, 1));
  g.setIndex(Array.from({ length: are.length }, (_, i) => i));
  return g;
}
/** Solide tourné convexe autour de X : profil [[x, r, arête ?], …] (arête : la face qui part de ce point est un chanfrein) ; rond :
 *  profil courbe (dôme), aux normales continues ; dec : décalage des facettes, en pas. */
function rev(pr, n, rond = false, dec = 0) {
  const f = [], pl = [], at = ([x, r], a) => [x, r * Math.cos(a), r * Math.sin(a)];
  const S = pr.slice(1).map((q, i) => { const p = pr[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(p[1] - q[1]) / l, (q[0] - p[0]) / l]; });
  const joint = (i, s) => { const v = S[i - 1], w = S[i]; if (!rond || !v || !w || v[0] * w[0] + v[1] * w[1] < 0.9) return S[s]; const l = Math.hypot(v[0] + w[0], v[1] + w[1]); return [(v[0] + w[0]) / l, (v[1] + w[1]) / l]; }; // normale au point i, vue du segment s
  for (let i = 0; i + 1 < pr.length; i++) {
    const [p, q] = [pr[i], pr[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nr = (q[0] - p[0]) / l;
    for (let k = 0; k < n; k++) {
      const a = ((k + dec) * TAU) / n, b = ((k + 1 + dec) * TAU) / n, c = (a + b) / 2, M = [joint(i, i), joint(i + 1, i)], N = (t, j) => [M[j][0], M[j][1] * Math.cos(t), M[j][1] * Math.sin(t)];
      f.push(face([at(p, a), at(q, a), at(q, b), at(p, b)].filter((_, j) => (j === 0 || j === 3 ? p[1] > 0 || j === 0 : q[1] > 0 || j === 1)), q[1] > 0 ? [N(a, 0), N(a, 1), N(b, 1), N(b, 0)] : [N(a, 0), N(a, 1), N(b, 0)], p[2] || 0)); // (le profil ne part jamais de l'axe)
      const h = Math.cos((b - a) / 2), v = [nx * h, nr * Math.cos(c), nr * Math.sin(c)], w = at(p, a), e = Math.hypot(...v);
      pl.push([...v.map((t) => t / e), (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / e]);
    }
  }
  for (const [p, s] of [[pr[0], -1], [pr[pr.length - 1], 1]]) {
    pl.push([s, 0, 0, s * p[0]]);
    if (p[1] > 0) f.push(face(Array.from({ length: n }, (_, k) => at(p, ((k + dec) * TAU) / n)), Array(n).fill([s, 0, 0])));
  }
  return solide(f, pl);
}
/** Prisme convexe : contour [[x, y, nx, ny], …] (sens direct) étiré de z0 à z1, élargi de e0 au départ et de e1 au bout (chanfrein). */
function prisme(pts, z0, z1, e0 = 0, e1 = 0, a = 0) {
  const f = [], pl = [], n = pts.length, P = (p, e) => (e ? [p[0] + e * p[2], p[1] + e * p[3]] : p);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    if (l < 1e-9) return;
    const M = [dy / l, -dx / l], pente = e0 === e1 ? 0 : ((e1 - e0) / (z1 - z0)) * (p[2] * M[0] + p[3] * M[1]), h = Math.hypot(1, pente), N = [M[0] / h, M[1] / h, -pente / h], lisse = (u) => (u[2] == null || u[2] * M[0] + u[3] * M[1] < 0.9 ? N : [u[2] / h, u[3] / h, -pente / h]);
    const [a0, b0, b1, a1] = [P(p, e0), P(q, e0), P(q, e1), P(p, e1)];
    f.push(face([[a0[0], a0[1], z0], [b0[0], b0[1], z0], [b1[0], b1[1], z1], [a1[0], a1[1], z1]], [lisse(p), lisse(q), lisse(q), lisse(p)], a));
    pl.push([...N, N[0] * a0[0] + N[1] * a0[1] + N[2] * z0]);
  });
  for (const [z, s, e] of [[z0, -1, e0], [z1, 1, e1]]) { f.push(face(pts.map((p) => [...P(p, e).slice(0, 2), z]), Array(n).fill([0, 0, s]))); pl.push([0, 0, s, s * z]); }
  return solide(f, pl);
}
/** Contour oblong (rayon des coins c) centré sur y = 0 : x0 à x1, largeur w ; n segments par coin. */
function oblong(x0, x1, w, c = w / 2, n = 5) {
  const h = w / 2, o = [];
  for (const [cx, cy, t] of [[x1 - c, h - c, 0], [x0 + c, h - c, 1], [x0 + c, c - h, 2], [x1 - c, c - h, 3]]) for (let i = 0; i <= n; i++) { const a = ((t + i / n) * PI) / 2, u = [Math.cos(a), Math.sin(a)]; const p = [cx + c * u[0], cy + c * u[1], ...u], d = o[o.length - 1]; if (!d || Math.hypot(d[0] - p[0], d[1] - p[1]) > 1e-6) o.push(p); }
  if (Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-6) o.pop();
  return o;
}
/** Déplace un solide : rotation L sur les vecteurs, puis translation t. */
function bouger(s, L, t = [0, 0, 0]) {
  return solide(s.f.map((f) => face(f.v.map((p) => L(p).map((x, i) => x + t[i])), f.n.map(L), f.a)), s.pl.map(([a, b, c, d]) => { const n = L([a, b, c]); return [...n, d + n[0] * t[0] + n[1] * t[1] + n[2] * t[2]]; }));
}
const zVersY = (s) => bouger(s, ([x, y, z]) => [x, z, -y]); // prisme selon Z → selon Y
const autour = (s, a) => bouger(s, ([x, y, z]) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]); // vers l'angle de paroi a
const trouZ = (x, r, z0, z1, n) => bouger(rev([[z0, r], [z1, r]], n, false, 0.5), ([a, b, c]) => [b, c, a], [x, 0, 0]); // (facettes à cheval sur les plans de l'axe : tranche nette)
/** Garde la part du solide sous chaque plan [nx, ny, nz, d] (méplats). */
function meplat(s, plans) {
  for (const p of plans) {
    const n = p.slice(0, 3), a = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
    const cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    let u = cr(n, a); u = u.map((x) => x / Math.hypot(...u)); const w = cr(n, u), G = 2000;
    let c = face([[-G, -G], [G, -G], [G, G], [-G, G]].map(([i, j]) => n.map((x, k) => x * p[3] + u[k] * i + w[k] * j)), Array(4).fill(n));
    for (const q of s.pl) { c = couper(c, q)[1]; if (!c) break; }
    s = solide([...s.f.map((f) => couper(f, p)[1]).filter(Boolean), ...(c ? [c] : [])], [...s.pl, p]);
  }
  return s;
}
const carre = (h, axes = 'yz') => [...axes].flatMap((c) => (c === 'y' ? [[0, 1, 0, h], [0, -1, 0, h]] : [[0, 0, 1, h], [0, 0, -1, h]]));
const incline = (x0, h0, x1, h1, axes = 'yz') => { const l = Math.hypot(x1 - x0, h1 - h0), a = -(h1 - h0) / l, b = (x1 - x0) / l, d = a * x0 + b * h0; return [...axes].flatMap((c) => [1, -1].map((s) => (c === 'y' ? [a, s * b, 0, d] : [a, 0, s * b, d]))); };

/** Lifting dog (cliquet) d'un seul tenant, en mm (repère de l'overshot). dos : contour sur toute l'épaisseur (± ep) ; flanc : dos et
 *  palette de l'axe, du côté z > z0 ; palette : sa face de glissement, en z0 ; trou [x, r] ; s = -1 : tourné d'un demi-tour sur X.
 *  Contours [[x, y], …] ; c : chanfrein, t : arrondi des coins, n : segments d'un coin, nt : du trou. (S.extrude rentre le contour
 *  déjà arrondi : à chaque coin il se replie en petites oreilles devant le chanfrein, et la palette avait une rainure autour.) */
function cliquet({ dos, flanc, palette, trou }, ep, z0, s, { c, t, n, nt }) {
  const pos = [], nor = [], are = [], idx = [];
  const tri = (P, N, a) => {
    const v = [0, 1, 2].map((i) => P[1][i] - P[0][i]), w = [0, 1, 2].map((i) => P[2][i] - P[0][i]), z = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
    for (const i of z[0] * N[0][0] + z[1] * N[0][1] + z[2] * N[0][2] < 0 ? [0, 2, 1] : [0, 1, 2]) { const [p, q] = [P[i], N[i]]; idx.push(idx.length); pos.push(p[0] * MM, s * p[1] * MM, s * p[2] * MM); nor.push(q[0], s * q[1], s * q[2]); are.push(a); }
  };
  const vers = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
  const bord = (l) => { // [point, normale, même point rentré de c]
    const N = l.length, pts = l.reduce((a, p, i) => a + p[0] * l[(i + 1) % N][1] - p[1] * l[(i + 1) % N][0], 0) < 0 ? [...l].reverse() : l;
    const cotes = pts.map((p, i) => vers(p, pts[(i + 1) % N])), ext = (i) => { const u = cotes[(i + N) % N]; return [u[1], -u[0]]; };
    const rentre = pts.map((p, i) => { const a = ext(i - 1), b = ext(i), q = c / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - q * (a[0] + b[0]), p[1] - q * (a[1] + b[1])]; });
    const coin = (q, i, u) => { const [a, b] = [vers(q[i], q[(i - 1 + N) % N]), vers(q[i], q[(i + 1) % N])], k = Math.min(t, 0.3 * a[2], 0.3 * b[2]), v = 1 - u; return [0, 1].map((x) => q[i][x] + k * (v * v * a[x] + u * u * b[x])); };
    return pts.flatMap((p, i) => { const a = ext(i - 1), b = ext(i), doux = a[0] * b[0] + a[1] * b[1] > 0.93; return Array.from({ length: doux ? 1 : n + 1 }, (_, j) => { const u = doux ? 0.5 : j / n, m = [0, 1].map((x) => a[x] * (1 - u) + b[x] * u), h = Math.hypot(...m); return [doux ? p : coin(pts, i, u), [m[0] / h, m[1] / h], doux ? rentre[i] : coin(rentre, i, u)]; }); });
  };
  const tour = (l, f) => l.forEach((p, i) => f(p, l[(i + 1) % l.length]));
  const paroi = (l, a, b) => tour(l, (p, q) => { const P = [[...p[0], a], [...q[0], a], [...q[0], b], [...p[0], b]], N = [p, q, q, p].map((x) => [...x[1], 0]); tri([P[0], P[1], P[2]], [N[0], N[1], N[2]], 0); tri([P[0], P[2], P[3]], [N[0], N[2], N[3]], 0); });
  const biseau = (l, z, d) => tour(l, (p, q) => { const P = [[...p[0], z - d * c], [...q[0], z - d * c], [...q[2], z], [...p[2], z]], N = [p, q, q, p].map((x) => [x[1][0] * Math.SQRT1_2, x[1][1] * Math.SQRT1_2, d * Math.SQRT1_2]); tri([P[0], P[1], P[2]], [N[0], N[1], N[2]], 1); tri([P[0], P[2], P[3]], [N[0], N[2], N[3]], 1); });
  const plaque = (l, trous, z, d, i) => { const v = [l, ...trous].map((x) => x.map((p) => new THREE.Vector2(...p[i]))), tous = v.flat(); for (const f of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) tri(f.map((j) => [tous[j].x, tous[j].y, z]), Array(3).fill([0, 0, d]), 0); };
  const D = bord(dos), F = bord(flanc), T = Array.from({ length: nt }, (_, i) => { const a = (i / nt) * TAU, u = [Math.cos(a), Math.sin(a)]; return [[trou[0] + trou[1] * u[0], trou[1] * u[1]], [-u[0], -u[1]], [trou[0] + (trou[1] + c) * u[0], (trou[1] + c) * u[1]]]; });
  plaque(F, [T], ep, 1, 2); biseau(F, ep, 1); biseau(T, ep, 1); paroi(F, z0, ep - c); paroi(T, z0, ep - c); // côté de la palette
  plaque(bord(palette), [T], z0, -1, 0); // face qui glisse sur l'autre cliquet
  plaque(D, [], -ep, -1, 2); biseau(D, -ep, -1); paroi(D, c - ep, z0); // l'autre moitié : le dos seul
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aArete', new THREE.Float32BufferAttribute(are, 1));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ pièces
/** Constructeur de la page (comme ceux du catalogue : buildProcedural) ; les pièces sont à leur place, overshot monté. */
function construire(api, taille) {
  const S = api.S, B = taille === 'B', d = COTES[taille], k = d.k, r = R[taille], T = TETE, L = T.L * k;
  const fin = S.fin ?? 1, haute = fin >= 0.8, n = haute ? 48 : fin >= 0.5 ? 32 : 24, nt = haute ? 24 : fin >= 0.5 ? 16 : 12, nc = haute ? 6 : fin >= 0.5 ? 4 : 3; // facettes d'un tour, d'un trou (multiples de 4 : méridiens dans le plan de coupe)
  const pose = (ref, o) => api.part(ref, o);
  const un = (l) => l.map(([x, y]) => [y * MM, x * MM]);
  const lat = (pts, m, axis = 'x', pos) => S.lathe(un(pts), m, { axis, seg: 40, pos });
  const filet = (y, a, b, pas) => S.thread(y * MM, a * MM, b * MM, { pitch: pas * MM, maxTurns: 24 }).map(([rr, x]) => [x / MM, rr / MM]);
  const femelle = (y, a, b, pas) => S.thread(y * MM, a * MM, b * MM, { pitch: pas * MM, maxTurns: 24, chamferBottom: false }).map(([rr, x]) => [x / MM, 2 * y - rr / MM]).reverse();
  const goup = (y, l, x, m, axis = 'z') => S.cyl(y * MM, l * MM, m, { axis, pos: [x * MM, 0, 0] });
  const tournee = (pts) => revolution(un(pts), { seg: n, nC: haute ? 2 : 1 });
  /** Pièce d'un seul tenant : géométries (revolution, corps) mises bout à bout dans une maille de la matière m ; contour : profil
   *  entier [[x, r], …] (ombres de contact), part : part de matière sur un tour. */
  const piece = (geos, m, contour, part = 0.9) => {
    const g = S.lathe([[0, 0], [MM, 0], [MM, MM], [0, MM]], m, { axis: 'x', seg: 12 });
    g.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.geometry = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
      if (contour) { o.userData.profilAxe = un(contour); o.userData.profilPart = part; }
    });
    g.userData.hasInterior = true;
    return g;
  };
  // Matières des planches : tout est bruni (gris noir en B, p. 17 ; plus brun en N, p. 32), l'axe et la vis noirs ; en N, écrous
  // zingués jaunes, graisseur en laiton, goupille en acier, manchon de libération gris bleu. Deux écarts, pour que l'élève voie le
  // contact et l'attache : cliquets clairs en B aussi (noirs p. 17) ; manchons du câble cuivrés, comme p. 69 (bruns p. 17 et 32).
  const bruni = B ? 'gunmetal' : 'blackOxide', fonce = 'darkSteel', noir = 'blackOxide', jaune = B ? fonce : 'brass';

  // ---------------------------------------------------------------- tête à cliquets
  { // à l'échelle 1 (B), agrandie de k ; le cou est tourné, taraudé pour la tige de coulisse (la vis le perce)
    const s = T.s, c = d.cou / k, ta = d.tar / k, pas = (haute ? 4 : 5) / k, R1 = s / Math.cos(PI / 6), R2 = s / Math.cos(PI / 9), ep = B ? 131 : 144, haut = B ? 158 : 172;
    const xa = 178, xb = 205.5, xc = 218.5, bis = (pts, z, e = 0.7) => (fin >= 0.5 ? [1, -1].map((q) => (q > 0 ? prisme(pts, z - e, z + 0.3, 0, e + 0.3, 1) : prisme(pts, -z - 0.3, -z + e, e + 0.3, 0, 1))) : []); // chanfreins d'une lumière, sur les pans
    const pleins = [rev([[90, c], [xa, c]], n)];
    if (B) pleins.push(meplat(rev([[25, R2], [ep - 0.8, R2, 1], [ep, R2 - 0.8]], n), carre(s)), meplat(rev([[0, 18.7], [13, R1], [29.5, R1], [33.5, R2 - 0.2]], n), [...carre(s + 0.002, 'z'), ...incline(0, 15.8, 13, s, 'z')])); // (2 µm : pas deux faces dans le même plan)
    else pleins.push(meplat(rev([[0, R1 - 0.7, 1], [0.7, R1], [ep - 7, R1], [ep, c - 0.3]], n), carre(s)));
    const rond = oblong(17, haut, 15, 7.4, nc).filter((p) => p[0] > 60).map((p) => [p[0], p[1], p[2], p[3]]);
    const fente = [[17, 7.5, 0, 1], [17, -7.5, 0, -1], ...rond.filter((p) => p[1] < 0).sort((a, b) => a[0] - b[0]), ...rond.filter((p) => p[1] >= 0).sort((a, b) => b[0] - a[0])];
    const v = [zVersY(prisme(fente, -40, 40)), rev(B ? [[-1, d.nez + 2.2], [3, d.nez]] : [[-1, d.nez + 4], [6, d.nez]], n), rev([[-1, d.nez], [66, d.nez]], n), rev([[100, ta], [xa + 1, ta]], n), trouZ(T.gp, 3.25 / k, -40, 40, nt)];
    const nez = oblong(17.7, 30.5, 8.6, 4.3, nc), axe = oblong(101.2, B ? 124 : 118, 13.1, 6.55, nc);
    v.push(prisme(nez, -40, 40), ...bis(nez, s), prisme(axe, -40, 40));
    if (B) { // deux poches pour les release bars (barres de libération) ; fenêtre au bas des poches
      const poche = oblong(67, 120.5, 18.8, 2.4, 3);
      v.push(prisme(poche, 13.8, 40), prisme(poche, -40, -13.8), ...bis(poche, s), prisme(oblong(67.4, 76.5, 16.6, 2.2, 2), -40, 40));
    } else { // logement rond de la tête de l'axe et de sa retenue ; fenêtre basse (outil de libération) ; trou de la goupille de sûreté
      const logement = oblong(97, 122.4, 21.4, 10.7, nc + 1), basse = oblong(57, 81, 13, 6.5, nc);
      v.push(prisme(logement, 12.3, 40), prisme(logement, -40, -12.3), ...bis(logement, s), prisme(basse, -40, 40), ...bis(basse, s), zVersY(trouZ(9.4, 3.5 / k, -40, 40, nt)));
    }
    // filets en phase avec celui de la tige (mêmes crêtes : le bout du haut à un nombre entier de pas)
    const yM = (L - d.tige[0] + d.tige[0] + 14) / k, bout = (x) => yM - Math.ceil((yM - x) / pas) * pas;
    const h = (l) => l.map(([x, y]) => [x * k, y * k]);
    const contour = [[0, d.nez], [0, R1 * 0.97], [ep, R1 * 0.97], [ep, c], [T.L, c], [T.L, ta], [haut, ta], [haut, d.nez]];
    pose(r.tete, piece([
      corps(pleins, v, { k, joints: [xa] }),
      tournee(h([[xa, c], [xb, c]])), tournee([[xb * k, d.tar], ...femelle(d.tar, (xa + 1) * k, bout(xb - 0.5) * k, pas * k), [xa * k, d.tar]]),
      corps([rev([[xb, c], [xc, c]], n)], [rev([[xb - 1, ta], [xc + 1, ta]], n), zVersY(trouZ(212, 4.85 / k, 0, 40, nt))], { k, joints: [xb, xc] }),
      tournee([[xc * k, d.cou], [L - 1.4, d.cou], [L, d.cou - 1.4], [L, d.tar + 1.4], [L - 1.4, d.tar], ...femelle(d.tar, (xc + 0.5) * k, bout(T.L - 1.5) * k, pas * k), [xc * k, d.tar]]),
    ], bruni, h(contour), 0.75));
  }

  // ---------------------------------------------------------------- cliquets (lifting dogs), axe, ressort, goupille
  const P2 = ([u, v]) => [(T.bout + v * U) * k, (16.75 - u * U) * k], ep = 7.2 * k;
  const dos = [[0, 42], ...(B ? [[0, 547], [-17, 547], [-17, 575], [21, 575]] : [[0, 566], [9, 575], [21, 575]]), [21, 334], [70, 334], [70, 272], [28, 122], [28, 49], [53, 53], [53, 24], [36, 0]];
  const palette = [[70, 334], ...Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + 0.06 + (i / 12) * 1.72; return [73 + 48 * Math.cos(a), 382 + 48 * Math.sin(a)]; }),
    [99, 519], [91, 519], [83, 467], [76, 452], [66, 445], [57, 447], [49, 455], [21, 500]], coin = dos.findIndex(([u, v]) => u === 21 && v === 334);
  const forme = { dos: dos.map(P2), palette: [[21, 334], ...palette].map(P2), flanc: [...dos.slice(0, coin), ...[...palette].reverse(), ...dos.slice(coin + 2)].map(P2), trou: [T.pivot * k, 6.5 * k] };
  for (const s of [1, -1]) { // le deuxième : le premier tourné d'un demi-tour ; croisés sur l'axe, chacun dans sa moitié d'épaisseur
    const teton = S.cyl(2.5 * k * MM, 4.4 * k * MM, 'lightGrey', { axis: 'y', pos: [T.res * k * MM, s * 9.8 * k * MM, 0] }); // le ressort s'y enfile
    const plat = S.extrude([[0, 0], [MM, 0], [0, MM]], MM, 'lightGrey'); // (maille d'une pièce découpée : acier clair ; sa géométrie est remplacée)
    plat.geometry.dispose(); plat.geometry = cliquet(forme, ep, 0.15 * k, s, { c: 0.7 * k, t: 0.7, n: haute ? 3 : 2, nt });
    pose(r.cliquets, S.group(plat, teton));
  }
  if (B) pose(r.axe, goup(6.35, 38.1, T.pivot, noir));
  else {
    const z = (x) => x * k;
    pose(r.axe, lat([[z(-17.6), 0], [z(-17.6), z(5.55)], [z(-17), z(6.35)], [z(-16.4), z(6.35)], [z(-16.4), z(5.55)], [z(-15.2), z(5.55)], [z(-15.2), z(6.35)], [z(12.4), z(6.35)], [z(12.4), z(9.6)], [z(17.6), z(9.6)], [z(18.2), z(9)], [z(18.2), 0]], noir, 'z', [T.pivot * k * MM, 0, 0]));
    pose(r.retenue, lat([[z(-14.9), z(6.5)], [z(-14.9), z(9.8)], [z(-12.4), z(9.8)], [z(-12.4), z(6.5)]], fonce, 'z', [T.pivot * k * MM, 0, 0]));
    pose(r.anneau, lat([[z(-16.2), z(5.6)], [z(-16.2), z(7.1)], [z(-15.4), z(7.1)], [z(-15.4), z(5.6)]], 'steel', 'z', [T.pivot * k * MM, 0, 0]));
  }
  pose(r.goupille, goup(3.175, B ? 34.9 : 44.45, T.gp * k, B ? fonce : 'steel'));
  pose(r.ressort, S.spring(3.8 * k * MM, 0.55 * k * MM, 2 * (16.75 - 21 * U - 0.55) * k * MM, 8, 'steel', { axis: 'y', pos: [T.res * k * MM, 0, 0] }));
  // vis de blocage (six pans creux), dans le cou
  pose(r.vis, lat([[d.tar, 0], [d.tar, 3.4], [d.tar + 1, 4.4], [d.cou - 0.9, 4.4], [d.cou - 0.3, 3.8], [d.cou - 0.3, 2.4], [d.cou - 4.6, 2.4], [d.cou - 4.6, 0]], noir, 'y', [212 * k * MM, 0, 0]));
  if (B) {
    for (const s of [1, -1]) {
      const g = corps([prisme(oblong(78.5, 117.1, 18, 3.6, 4), 14.05, 17.1), prisme(oblong(79, 97, 17.99, 1, 2), 16, 18.1)], [trouZ(T.pivot, 6.5, 0, 40, nt)]);
      const o = piece([g], fonce);
      const p = S.group(o); if (s < 0) p.rotation.x = PI;
      pose(r.barres, S.group(p));
    }
    const m = 21.2;
    pose(r.protection, piece([corps([meplat(rev([[115.3, 20.2], [118.6, 21.9], [139, 21.9], [145.3, 20.2]], n), [...carre(m), ...incline(136, m, 145.3, 19.95)])], [rev([[110, 19.7], [150, 19.7]], n), trouZ(128, 2.6, -40, 40, 12), zVersY(trouZ(128, 2.6, -40, 40, 12))])], bruni, [[115.3, 19.7], [115.3, 20.2], [118.6, 21.7], [139, 21.7], [145.3, 20.2], [145.3, 19.7]]));
  }

  // ---------------------------------------------------------------- coulisse (jar) : écrou, tige, tube, manchon de libération
  const pas = haute ? 4 : 5; // (filets élargis : le vrai pas ferait trop de facettes)
  pose(r.ecrou, S.nut(d.ecrou[0] * MM, d.ecrou[1] * MM, jaune, { axis: 'x', pos: [(L + 0.2 + d.ecrou[1] / 2) * MM, 0, 0] }));
  {
    const [f, l, rt, rT, h] = d.tige, x = L - f, y = x + l;
    pose(r.tige, lat([[x, 0], [x, d.tar - 1.6], [x + 0.8, d.tar - 0.9], ...filet(d.tar - 0.1, x + 1, x + f + 14, pas), [x + f + 14.5, d.tar - 1], [x + f + 18, d.tar - 1], [x + f + 19.5, rt], [y - h - 2, rt], [y - h, rt + 1.2], [y - h, rT], [y - 1, rT], [y, rT - 1], [y, 0]], bruni));
  }
  const trouR = (x, a, rh, r0, r1) => autour(prisme(oblong(x - rh, x + rh, 2 * rh, rh, nt / 4), r0, r1), a);
  /** Bague percée de x − l à x + l (joints aux deux bouts) : rayon ro, alésage ri, trous de rayon rh aux angles donnés. */
  const percee = (x, l, ro, ri, rh, angles) => corps([rev([[x - l, ro], [x + l, ro]], n)], [rev([[x - l - 1, ri], [x + l + 1, ri]], n), ...angles.map((a) => trouR(x, a, rh, 0, 60))], { joints: [x - l, x + l] });
  {
    const [x, l, ro, ri] = d.tube, rt = d.tige[2] + 0.45, b = x + l, [, bf, br] = d.barre, xs = [[x + 34, 4.6, 0.35], [x + 78, 3.4, 0.35 + PI / 2], [b - 72, 3.4, 0.35 + PI / 2]].slice(0, fin >= 0.5 ? 3 : 1); // (petits trous : pas en qualité basse)
    const geos = [tournee([[xs[0][0] - 6, ri], [x + 24, ri], [x + 24, rt], [x + 0.4, rt], [x, rt + 0.4], [x, ro - 3.9], [x + 0.3, ro - 3.6], [x + 5, ro - 3.6], [x + 5, ro - 0.8], [x + 5.8, ro], [xs[0][0] - 6, ro]])];
    xs.forEach(([X, rh, a], i) => {
      geos.push(percee(X, 6, ro, ri, rh, [a, a + PI]));
      if (i < xs.length - 1) { const y0 = X + 6, y1 = xs[i + 1][0] - 6; geos.push(tournee([[y0, ro], [y1, ro]]), tournee([[y1, ri], [y0, ri]])); }
    });
    const y0 = xs[xs.length - 1][0] + 6;
    geos.push(tournee([[y0, ro], [b - 0.8, ro], [b, ro - 0.8], [b, br + 0.6], [b - 0.6, br], ...(fin >= 0.5 ? femelle(br, b - bf - 1, b - 1.5, 6) : []), [b - bf - 5, br - 1.4], [b - bf - 6, ri], [y0, ri]]));
    pose(r.tube, piece(geos, bruni, [[x, rt], [x, ro - 3.6], [x + 5, ro], [b, ro], [b, br], [b - bf - 5, br], [b - bf - 5, ri], [x + 24, ri], [x + 24, rt]]));
  }
  {
    const [x, l, ro, ri] = d.manchon, y = x + l, fente = (x0, x1, w, a) => autour(prisme(oblong(x0, x1, w), 0, 60), a), deux = (f) => [0, PI].flatMap(f);
    // B : deux encoches en haut ; N : deux lumières ouvertes en bas, deux fermées à côté
    const [xa, xb] = B ? [y - 36, y] : [x, x + 64], g = corps([rev(B ? [[xa, ro], [xb - 0.8, ro, 1], [xb, ro - 0.8]] : [[xa, ro - 0.8, 1], [xa + 0.8, ro], [xb, ro]], n)], [rev([[xa - 1, ri], [xb + 1, ri]], n),
      ...deux((a) => (B ? [fente(y - 30, y + 9, 8, a + 0.6 - PI / 2)] : [fente(x - 9, x + 34, 7.5, a + 0.75 - PI / 2), fente(x + 18, x + 58, 6.5, a + 1.45 - PI / 2)]))], { joints: [B ? xa : xb] });
    const reste = B ? tournee([[xa, ri], [x + 0.6, ri], [x, ri + 0.6], [x, ro - 0.8], [x + 0.8, ro], [xa, ro]]) : tournee([[xb, ro], [y - 0.8, ro], [y, ro - 0.8], [y, ri + 0.6], [y - 0.6, ri], [xb, ri]]);
    pose(r.manchonLib, piece([reste, g], B ? bruni : fonce, [[x, ri], [x, ro], [y, ro], [y, ri]]));
  }

  // ---------------------------------------------------------------- barre de charge (sinking bar) et émerillon de câble (swivel)
  const x0 = d.tube[0] + d.tube[1] + d.barre[0], s = x0 + 18.1, ri = 6.7; // face du haut de la barre ; épaulement de l'œil
  {
    // deux parties : la barre pleine, entière, et son bout creux, une coque qu'on ouvre pour voir l'émerillon et sa butée
    const [l, f, rf] = d.barre, x = x0 - l, ro = d.tube[2], c = d.biais, xg = x0 - 70, xj = x0 - 88;
    pose(r.barre, piece([tournee([[x - f, 0], [x - f, rf - 2.4], [x - f + 1, rf - 1.4], ...(fin >= 0.5 ? filet(rf - 0.1, x - f + 1.5, x - 1.5, 6) : [[x - f + 2, rf - 0.3], [x - 1.5, rf - 0.3]]), [x - 0.5, rf - 1.4], [x, rf - 1.4], [x, ro - 0.8], [x + 0.8, ro], [xj, ro], [xj, 0]])], bruni, [[x - f, 0], [x - f, rf], [x, rf], [x, ro], [xj, ro], [xj, 0]], 1));
    const bout = piece([
      tournee([[x0 - 84, 0], [xj, 0], [xj, ro], [xg - 9, ro]]), tournee([[xg - 9, 4.2], [x0 - 80, 4.2], [x0 - 84, 0]]),
      corps([rev([[xg - 9, ro], [xg + 9, ro]], n)], [rev([[xg - 10, 4.2], [xg + 10, 4.2]], n), trouR(xg, HAUT + 0.75, 6.6, 0, 60)], { joints: [xg - 9, xg + 9] }), // logement du graisseur
      tournee([[xg + 9, ro], [x0 - c, ro], [x0, Math.max(ro - c * 0.9, 14.4)], [x0, 12.6], [x0 - 1, 11.6], [x0 - 58, 11.6], [x0 - 60, 4.2], [xg + 9, 4.2]]),
    ], bruni, [[xj, 0], [xj, ro], [x0, ro], [x0, 11.6], [x0 - 58, 11.6], [x0 - 60, 4.2], [x0 - 80, 4.2], [x0 - 84, 0]]);
    bout.userData.coque = true;
    pose(r.barre, bout);
    const g = S.group(S.lathe(un([[4, 0], [4, 3.6], [7, 3.6], [7, 3], [9, 2.1], [10.5, 2.1], [12, 3.1], [13.3, 2.6], [14.3, 1.2], [14.3, 0]]), jaune, { axis: 'z', seg: 16 }));
    g.rotation.x = HAUT + 0.75; g.position.x = xg * MM; // (raccord graisseur, au fond de son logement)
    pose(r.graisseur, S.group(g));
  }
  { // boulon à œil (eye bolt) : trou du câble selon Z, avec ses deux gorges qui montent (contour lu p. 17 : jusqu'à 31 mm) ; dôme ; tige filetée dans la barre
    const q = haute ? 8 : 5, dome = Array.from({ length: q + 1 }, (_, i) => { const a = (i * PI) / (2 * q); return [24.2 + 14.3 * Math.sin(a), i < q ? 14.3 * Math.cos(a) : 0]; });
    const gorge = (w) => { const c = Math.cos(1.15), e = Math.sin(1.15) * w; return bouger(rev([[0, 5.6], [40, 5.6]], nt), ([x, y, z]) => [x * c - z * e, y, x * e + z * c], [s + 19, 0, 0]); };
    pose(r.oeil, S.group(piece([corps([bouger(rev([[0, 13.6, 1], [0.7, 14.3], ...dome], haute ? 48 : 32, true), (v) => v, [s, 0, 0])], [trouZ(s + 19, 5.2, -30, 30, nt), gorge(1), gorge(-1)])], fonce),
      lat([[s - 70, 0], [s - 70, 5.2], [s - 69, 6], ...(fin >= 0.5 ? filet(6.25, s - 69, s - 37, 4) : [[s - 69, 6.25]]), [s - 35, 6.25], [s + 0.5, 6.25], [s + 0.5, 0]], fonce)));
    pose(r.collier, lat([[x0 - 18.6, ri], [x0 - 18.6, 10.8], [x0 - 17.8, 11.5], [x0 - 2.6, 11.5], [x0 - 2.6, 11], [x0, 11], [x0, 14.7], [x0 + 3, 14.7], [x0 + 3, 13.5], [x0 + 17.2, 13.5], [x0 + 17.9, 12.8], [x0 + 17.9, ri]], bruni));
    { // roulement de butée : deux rondelles, quatorze billes, cage
      const rb = 1.9, rm = 9.2, xr = x0 - 23.2, bille = new THREE.SphereGeometry(rb * MM, haute ? 12 : 8, haute ? 8 : 5), billes = Array.from({ length: 14 }, (_, i) => bille.clone().translate(Math.sin((i * TAU) / 14) * rm * MM, xr * MM, Math.cos((i * TAU) / 14) * rm * MM));
      const rondelle = (a, b) => lat([[a, ri], [a, 11.7], [b, 11.7], [b, ri]], 'steel'), g = S.group(piece(billes.map((q) => { q.deleteAttribute('uv'); q.setAttribute('aArete', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count), 1)); return q; }), 'chrome'));
      bille.dispose();
      pose(r.roulement, S.group(rondelle(x0 - 27.6, x0 - 25), g, lat([[x0 - 23.9, rm - 1.7], [x0 - 23.9, rm + 1.7], [x0 - 22.5, rm + 1.7], [x0 - 22.5, rm - 1.7]], 'brass'), rondelle(x0 - 21.4, x0 - 18.8)));
    }
    for (const i of [0, 1]) pose(r.ecrous, S.nut(19.05 * MM, 11.1 * MM, jaune, { axis: 'x', pos: [(x0 - 33.35 - i * 11.3) * MM, 0, 0] }));
    for (const x of [s + 46, s + 70.4]) pose(r.manchons, manchonCable(S, x, haute ? 12 : fin >= 0.5 ? 9 : 6, B));
  }
  return { view: { anchors: { mouth: 0, top: (s + 93) * MM } } };
}

/** Manchon serti du câble (3/16 po, ovale) : deux passages, dans le plan de la boucle (XZ) ; évasé aux bouts en B (p. 17). */
function manchonCable(S, x, m, evase) {
  const L = 22.6, c = 3.9, r = 4.4, contour = [];
  for (const [s, a0] of [[1, 0], [-1, PI]]) {
    for (let i = 0; i <= m; i++) { const a = a0 + (i / m) * PI; contour.push([r * Math.cos(a), s * c + r * Math.sin(a)]); }
    for (let i = 1; i < 4; i++) { const y = s * c * (1 - i / 2); contour.push([-s * (r - 1.25 * Math.cos((y / c) * (PI / 2)) ** 2), y]); } // taille entre les deux passages
  }
  const forme = new THREE.Shape(contour.map((p) => new THREE.Vector2(...p)));
  for (const s of [1, -1]) { const h = new THREE.Path(); h.absarc(0, s * 3.3, 2.55, 0, TAU, true); forme.holes.push(h); }
  let geo = new THREE.ExtrudeGeometry(forme, { depth: L, bevelEnabled: false, steps: evase ? 6 : 1, curveSegments: m }), p = geo.attributes.position;
  const serre = evase ? 0.86 : 1; // milieu serti, bouts évasés
  for (let i = 0; i < p.count; i++) { const z = (2 * p.getZ(i)) / L - 1, q = serre + (1 - serre) * z * z; p.setXY(i, p.getX(i) * (Math.hypot(p.getX(i), Math.abs(p.getY(i)) - 3.3) < 2.6 ? 1 : q), p.getY(i) * (Math.hypot(p.getX(i), Math.abs(p.getY(i)) - 3.3) < 2.6 ? 1 : q)); }
  geo.deleteAttribute('uv');
  geo = toCreasedNormals(geo, 0.7);
  geo.setAttribute('aArete', new THREE.BufferAttribute(new Float32Array(p.count), 1));
  geo.scale(MM, MM, MM); // forme dans le plan (épaisseur x, passages y), tirée selon z → maille : axe Y, passages selon Z
  geo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
  const g = S.lathe([[0, 0], [MM, 0], [MM, MM], [0, MM]], 'brass', { axis: 'x', seg: 12 });
  g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.geometry = geo.translate(0, x * MM, 0); } });
  return g;
}

// Chemin du câble de 3/16 po (celui des manchons Nicopress de la liste), en mm sous le haut de l'overshot : [x, z] d'un brin, du
// manchon du haut au fond du trou de l'œil : il fait le tour du dôme, puis passe sous le pont entre les deux gorges. L'autre brin
// est en face.
const CABLE = { brin: [[-8, 3.3], [0, 3.3], [23.5, 3.3], [44, 3.3], [46.7, 3.38], [49, 4.5], [52.3, 7.6], [56.9, 11.9], [61.4, 15.1], [63.4, 15.3], [64.8, 14], [67.7, 7.4], [69.9, 2.2], [70.7, 0]].map((p) => p.map((w) => w * MM)) };

const faites = {};
/**
 * Overshot d'une taille ('B' ou 'N' ; null pour les autres : pas de planche relevée ici) :
 *   construire : constructeur de la page ; d : unité des cotes des cliquets (m : 40 mm en B ; overshots.js CLIQUET) ;
 *   butee : angle (rad) des cliquets fermés ; jeu : du dessous de la tête de la lance au haut des becs fermés (m ; le chanfrein du
 *   dessous, dans le cou, en prend 0,5 mm : ils portent la tête à 0,1 mm près, valeur non validée) ; attaches : points d'attache des noms [x, y] (m) ;
 *   cable : chemin du câble dans les manchons et l'œil (coupe-cable.js).
 */
export const overshotVrai = (taille) => (COTES[taille] ? (faites[taille] ||= {
  construire: (api) => construire(api, taille),
  d: 0.04 * COTES[taille].k,
  butee: COTES[taille].butee,
  jeu: 0.0006,
  attaches: { overshot: [0.165 * COTES[taille].k, -0.72 * COTES[taille].cou * MM] },
  cable: CABLE,
}) : null);
