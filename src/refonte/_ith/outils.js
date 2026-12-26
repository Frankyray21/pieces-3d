// Outils communs du lot ITH (epiroc-ith, train-forage-ith) : pièces tournées, tubes percés, filets en hélice, ressorts,
// goupilles, gravures, vue éclatée. Tout est construit le long de l'axe X, en mètres (MM pour convertir).
// Angle de paroi a (radians) : 0 = +Y (dessus), PI/2 = +Z (vers la vue d'ouverture), PI = dessous, -PI/2 = derrière.
// Un profil est une liste [[x, r], …] à x croissant ; deux points au même x font un épaulement.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { mat, withFinish } from '../../viewer/materials.js';

export { THREE, S };
export const MM = 0.001, PO = 0.0254, PI = Math.PI, TAU = 2 * PI;

// ------------------------------------------------------------------ matières (teintes des images du catalogue)
const metal = (n, color, metalness, roughness, fin, o) => () => withFinish(nom(new THREE.MeshStandardMaterial({ color, metalness, roughness }), n), fin, o);
const laque = (n, color, roughness, fin = 'plastic', o = null) => () => withFinish(nom(new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.3, clearcoatRoughness: 0.4 }), n), fin, o);
function nom(m, n) { m.name = n; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m; }
// caoutchouc moulé : teinte et lustre un peu inégaux à l'échelle de la pièce, grain de moule
const GOMME = { tint: 0.16, rough: 0.34, fine: 0.03, fs: 34, cs: 17, wave: 0.002 };
const DEF = {
  olive: metal('olive', 0x57574d, 0.9, 0.2, 'oxide', { tint: 0.14, rough: 0.2, wave: 0.0004, fine: 0.009, fs: 24, stretch: 2.5, cs: 6.3, env: 2.2 }), // bruni huilé (DiscovOre, Arrow 3S)
  bruni: metal('bruni', 0x4b4c50, 0.9, 0.19, 'oxide', { tint: 0.14, rough: 0.2, wave: 0.0004, fine: 0.009, fs: 24, stretch: 2.5, cs: 6.3, env: 2.3 }), // bruni noir (Excore, OWL)
  noir: metal('noir', 0x3f4045, 0.88, 0.2, 'oxide', { tint: 0.14, rough: 0.2, wave: 0.0004, fine: 0.009, fs: 24, stretch: 2.5, cs: 6.3, env: 2.2 }),
  grisBleu: metal('grisBleu', 0x7c8790, 0.85, 0.4, 'machined', { tint: 0.22, rough: 0.42, wave: 0.0005, fine: 0.011, fs: 16, stretch: 4.5, cs: 5.7, tache: 0.8 }), // corps Excore (dessins)
  usine: metal('usine', 0xb4b4b0, 0.95, 0.32, 'machined', { tint: 0.22, rough: 0.42, wave: 0.0005, fine: 0.011, fs: 16, stretch: 4.5, cs: 5.7, tache: 0.8 }), // acier usiné clair
  acier: metal('acier', 0x8d8e90, 0.92, 0.37, 'machined', { tint: 0.22, rough: 0.42, wave: 0.0005, fine: 0.011, fs: 16, stretch: 4.5, cs: 5.7, tache: 0.8 }),
  acierFonce: metal('acierFonce', 0x64666a, 0.88, 0.4, 'machined', { tint: 0.22, rough: 0.42, wave: 0.0005, fine: 0.011, fs: 16, stretch: 4.5, cs: 5.7, tache: 0.8 }),
  inox: metal('inox', 0xcaccce, 1, 0.24, 'machined', { tint: 0.05, rough: 0.16, wave: 0.001 }),
  poli: metal('poli', 0xd4d6d8, 1, 0.1, 'chrome'), // billes
  filetHuile: metal('filetHuile', 0x6b6963, 0.88, 0.46, 'machined', { tint: 0.24, rough: 0.35, wave: 0.0005, fine: 0.012, cs: 6.1, tache: 0.8, env: 1.5 }),
  ressort: metal('ressort', 0x8e9092, 0.92, 0.33, 'machined', { tint: 0.08, rough: 0.2, wave: 0.001 }),
  zingueJaune: metal('zingueJaune', 0xc9a24c, 0.95, 0.33, 'machined', { tint: 0.14, rough: 0.2, wave: 0.001 }), // écrous dorés
  laiton: metal('laiton', 0xc99f4a, 1, 0.3, 'machined'),
  cuivre: metal('cuivre', 0xb06a48, 1, 0.34, 'machined'),
  bronze: metal('bronze', 0xa9824a, 0.95, 0.38, 'machined'),
  fonte: metal('fonte', 0x6b6d70, 0.7, 0.6, 'cast', { fine: 0.06 }),
  carbure: metal('carbure', 0xa9acae, 0.95, 0.26, 'chrome'),
  matrice: metal('matrice', 0xb59a62, 0.8, 0.6, 'cast', { fine: 0.1 }), // matrice diamantée frittée
  vertRessort: laque('vertRessort', 0x1f8a4c, 0.38),
  jauneClapet: laque('caoutchoucJaune', 0xe4bd17, 0.45, 'plastic', GOMME), // clapets d'arrêt jaunes
  noirClapet: laque('caoutchoucNoir', 0x1d1e1f, 0.5, 'plastic', GOMME),
  bleuJoint: laque('caoutchoucBleu', 0x2342b8, 0.42, 'plastic', GOMME), // joints de propulsion DiscovOre
  jauneJoint: laque('caoutchoucJauneJoint', 0xd2a41c, 0.45, 'plastic', GOMME), // joints Excore souterrains
  rougeJoint: laque('caoutchoucRouge', 0xcc2a22, 0.42, 'plastic', GOMME), // joints OWL souterrains
  teflon: laque('plastiqueTeflon', 0xe9e7df, 0.5),
  joint: laque('rubberJoint', 0x202122, 0.6, 'rubber'),
  jaune: () => withFinish(nom(new THREE.MeshPhysicalMaterial({ color: 0xe0b01c, roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.3 }), 'jauneEpiroc'), 'paint'),
};
const cache = new Map();
/** Matière du lot (ci-dessus) ou de la palette commune (materials.js). */
export function M(n) {
  if (typeof n !== 'string') return n;
  if (!DEF[n]) return mat(n);
  if (!cache.has(n)) cache.set(n, DEF[n]());
  return cache.get(n);
}

// ------------------------------------------------------------------ géométrie de base
class Sac { // triangles à normales données, orientés d'après la normale
  constructor() { this.p = []; this.n = []; }
  tri(a, b, c, na, nb, nc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * cx + cy * cy + cz * cz < 1e-26) return;
    if (cx * (na[0] + nb[0] + nc[0]) + cy * (na[1] + nb[1] + nc[1]) + cz * (na[2] + nb[2] + nc[2]) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); this.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
  }
  quad(a, b, c, d, na, nb = na, nc = na, nd = na) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.p.length / 3) * 2), 2));
    return g;
  }
}
const P = (x, r, a) => [x, r * Math.cos(a), r * Math.sin(a)];
const Nr = (nx, nr, a) => [nx, nr * Math.cos(a), nr * Math.sin(a)];
export const maille = (geo, m, creux = false) => { const g = new THREE.Group(); const o = new THREE.Mesh(geo, M(m)); geo.userData.edgeAngle = 40; g.add(o); if (creux) g.userData.hasInterior = true; return g; };

/** Normales (nx, nr) aux deux bouts de chaque segment ; lissées quand le profil tourne de moins de 0,42 rad. */
function normales(pr, s) {
  const seg = [];
  for (let i = 0; i + 1 < pr.length; i++) {
    const dx = pr[i + 1][0] - pr[i][0], dr = pr[i + 1][1] - pr[i][1], l = Math.hypot(dx, dr) || 1;
    seg.push([(-dr / l) * s, (dx / l) * s, l]);
  }
  const mix = (a, b) => { if (!a || !b || a[2] < 1e-9 || b[2] < 1e-9 || a[0] * b[0] + a[1] * b[1] < 0.913) return null; const n = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...n); return [n[0] / l, n[1] / l]; };
  return seg.map((n, i) => [mix(seg[i - 1], n) || n.slice(0, 2), mix(n, seg[i + 1]) || n.slice(0, 2)]);
}

/**
 * Pièce tournée : contour [[x, r], …] parcouru par l'extérieur vers +X ; une pièce creuse revient par son alésage vers -X
 * et se referme (creux: true ferme le contour). Une pièce pleine part de l'axe (r = 0) et y revient.
 */
export function tour(contour, m = 'acier', { seg = 64, creux = false, arc = TAU, a0 = 0 } = {}) {
  const pr = creux ? [...contour, contour[0]] : contour, nn = normales(pr, 1), s = new Sac();
  for (let i = 0; i + 1 < pr.length; i++) {
    const [xa, ra] = pr[i], [xb, rb] = pr[i + 1], [na, nb] = nn[i];
    if (Math.abs(xa - xb) + Math.abs(ra - rb) < 1e-9) continue;
    for (let k = 0; k < seg; k++) {
      const t = a0 + (k * arc) / seg, u = a0 + ((k + 1) * arc) / seg;
      s.quad(P(xa, ra, t), P(xb, rb, t), P(xb, rb, u), P(xa, ra, u), Nr(...na, t), Nr(...nb, t), Nr(...nb, u), Nr(...na, u));
    }
  }
  return maille(s.geo(), m, creux);
}
/** Tube simple, arêtes chanfreinées de c. */
export const tube = (x0, x1, ro, ri, m, { c = 0.0006, seg = 64 } = {}) => tour([[x0, ro - c], [x0 + c, ro], [x1 - c, ro], [x1, ro - c], [x1, ri + c], [x1 - c, ri], [x0 + c, ri], [x0, ri + c]], m, { creux: true, seg });
/** Barre ronde pleine chanfreinée. */
export const barre = (x0, x1, r, m, { c = 0.0006, seg = 48 } = {}) => tour([[x0, 0], [x0, r - c], [x0 + c, r], [x1 - c, r], [x1, r - c], [x1, 0]], m, { seg });

/**
 * Bouts d'une paroi mince : quand le chanfrein du dehors et celui de l'alésage se croisent avant le bout, la face du bout regarde vers
 * l'intérieur. Les deux sont alors réduits ensemble, à la même pente, et laissent un méplat d'un cinquième de la paroi ; la longueur ne
 * change pas. ext et int : profils [x, r] à x croissant, mêmes extrémités ; rendus tels quels s'ils ne se croisent pas.
 */
export function bouts(ext, int) {
  const E = ext.map((p) => [...p]), I = int.map((p) => [...p]);
  for (const [[a, b], [c, d]] of [[E, I], [E.slice(-2).reverse(), I.slice(-2).reverse()]]) { // a, c : le bout ; b, d : pied du chanfrein
    const paroi = b[1] - d[1], prof = b[1] - a[1] + c[1] - d[1];
    if (a[1] >= c[1] || paroi <= 0) continue;
    const q = (0.8 * paroi) / prof;
    for (const [u, v] of [[a, b], [c, d]]) if (u[1] !== v[1]) { v[0] = u[0] + (v[0] - u[0]) * q; u[1] = v[1] + (u[1] - v[1]) * q; }
  }
  return [E, I];
}
/** Profil ou contour à angles arrondis : [x, r, congé]. */
export function adoucir(pts, rd = 0, n = 5) {
  const out = [];
  pts.forEach((p, i) => {
    const a = pts[i - 1], b = pts[i + 1], r0 = p[2] ?? rd;
    if (!a || !b || !(r0 > 0)) { out.push([p[0], p[1]]); return; }
    let u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    const lu = Math.hypot(...u), lv = Math.hypot(...v);
    u = u.map((q) => q / lu); v = v.map((q) => q / lv);
    const ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (!(ang < 3.1)) { out.push([p[0], p[1]]); return; }
    const d = Math.min(r0 / Math.tan(ang / 2), lu * 0.48, lv * 0.48);
    for (let k = 0; k <= n; k++) { // courbe de Bézier : assez proche de l'arc à cette taille
      const t = k / n, w = 1 - t;
      out.push([0, 1].map((j) => w * w * (p[j] + u[j] * d) + 2 * w * t * p[j] + t * t * (p[j] + v[j] * d)));
    }
  });
  return out;
}

// ------------------------------------------------------------------ tubes percés
/** Contours de perçage, en [x, a] : trou rond de rayon r (R : rayon de la paroi), aplati en ellipse par ex. */
export const trou = (x, a, r, R, n = 28) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * TAU) / n + 0.01), a + (r * Math.sin((i * TAU) / n + 0.01)) / R]);
/** Lumière (fente) de x0 à x1, largeur l, coins de rayon c (l / 2 : bouts ronds). */
export function lumiere(x0, x1, a, l, R, c = l / 2) {
  const h = l / 2, k = Math.max(1e-6, Math.min(c, h, (x1 - x0) / 2)), out = [];
  for (const [cx, cy, t] of [[x1 - k, h - k, 0], [x0 + k, h - k, 1], [x0 + k, -h + k, 2], [x1 - k, -h + k, 3]]) {
    for (let i = 0; i <= 6; i++) { const q = ((t + i / 6) * PI) / 2; out.push([cx + k * Math.cos(q), a + (cy + k * Math.sin(q)) / R]); }
  }
  return out;
}
/** Contour quelconque [[x, s], …] : s = distance développée sur la paroi de rayon R autour de l'angle a. */
export const decoupe = (pts, a, R) => pts.map(([x, s]) => [x, a + s / R]);
/** Cassure en dents de scie du bout d'un tube (vue rompue du catalogue) : sens +1 = bout vers +X. */
export function rupture(x, sens, { n = 9, h = 0.006 } = {}) {
  const pts = [], loin = x + sens * 10;
  for (let i = 0; i <= n * 2; i++) pts.push([x + (i % 2 ? h : -h) * (0.7 + 0.3 * Math.sin(i * 2.7)), -0.001 + (i * (TAU + 0.002)) / (n * 2)]);
  pts[pts.length - 1][0] = pts[0][0];
  return [...pts, [loin, TAU + 0.001], [loin, -0.001]];
}
const rayon = (pr, x, cote) => { // rayon du profil en x ; cote -1 / +1 : de quel côté d'un épaulement
  if (cote < 0) { for (let i = 0; i + 1 < pr.length; i++) { const [a, ra] = pr[i], [b, rb] = pr[i + 1]; if (b > a && x > a - 1e-9 && x <= b + 1e-9) return ra + ((rb - ra) * (x - a)) / (b - a); } return pr[pr.length - 1][1]; }
  for (let i = pr.length - 2; i >= 0; i--) { const [a, ra] = pr[i], [b, rb] = pr[i + 1]; if (b > a && x >= a - 1e-9 && x < b + 1e-9) return ra + ((rb - ra) * (x - a)) / (b - a); }
  return pr[0][1];
};
/**
 * Corps creux tourné puis percé : profil extérieur ext et alésage int (listes [x, r] à x croissant, mêmes extrémités),
 * trous = contours [x, a] (trou, lumiere, decoupe, rupture). Un contour peut déborder du bout : encoche ouverte.
 * Les contours peuvent se chevaucher. bouts: false laisse les extrémités ouvertes.
 */
export function perce(ext, int, trous, m = 'acier', { seg = 72 } = {}) {
  [ext, int] = bouts(ext, int);
  const X0 = ext[0][0], X1 = ext[ext.length - 1][0], s = new Sac(), E = 1e-7;
  const cont = [];
  for (const t of trous) for (const d of [-TAU, 0, TAU]) { const c = t.map(([x, a]) => [x, a + d]); if (c.some((p) => p[1] > 0) && c.some((p) => p[1] < TAU)) cont.push(c); }
  const angs = cont.flatMap((c) => c.map((p) => p[1]).filter((a) => a > 0 && a < TAU)).sort((a, b) => a - b), pasA = TAU / seg;
  // pas de colonne filiforme entre un rayon de la grille et un sommet de contour (points clairs au rendu)
  const bords = [0, TAU, ...Array.from({ length: seg }, (_, k) => k * pasA).filter((a) => !angs.some((b) => Math.abs(a - b) < pasA * 0.3)), ...angs].sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 1e-6);
  const seuils = [...new Set([...ext, ...int].map((p) => p[0]))].sort((a, b) => a - b).filter((x) => x > X0 + E && x < X1 - E);
  const Ne = normales(ext, 1), Ni = normales(int, -1);
  const mur = (a0, x0, a1, x1, n) => { // paroi de perçage, coupée aux épaulements
    const ts = [0, 1, ...seuils.map((x) => (x - x0) / (x1 - x0)).filter((t) => Number.isFinite(t) && t > 1e-4 && t < 1 - 1e-4)].sort((a, b) => a - b);
    for (let i = 0; i + 1 < ts.length; i++) {
      const xa = x0 + (x1 - x0) * ts[i], xb = x0 + (x1 - x0) * ts[i + 1], aa = a0 + (a1 - a0) * ts[i], ab = a0 + (a1 - a0) * ts[i + 1], c = Math.abs(xb - xa) < E ? 1 : Math.sign(xb - xa);
      s.quad(P(xa, rayon(int, xa, c), aa), P(xa, rayon(ext, xa, c), aa), P(xb, rayon(ext, xb, -c), ab), P(xb, rayon(int, xb, -c), ab), n);
    }
  };
  const mi = (e) => e[0] + e[1], borne = (e) => e.map((x) => Math.min(X1, Math.max(X0, x)));
  const cols = bords.slice(1).map((a1, k) => { // colonnes de matière : bandes pleines [bas, haut], chacune par ses x aux deux bords a0 et a1
    const a0 = bords[k], am = (a0 + a1) / 2, tr = [];
    for (const c of cont) {
      const xs = [];
      for (let i = 0; i < c.length; i++) {
        let p = c[i], q = c[(i + 1) % c.length];
        if (p[1] > q[1]) [p, q] = [q, p];
        if (q[1] - p[1] < 1e-6 || p[1] > am || q[1] < am) continue;
        const f = (a) => p[0] + ((q[0] - p[0]) * (Math.min(Math.max(a, p[1]), q[1]) - p[1])) / (q[1] - p[1]);
        xs.push([f(a0), f(a1)]);
      }
      xs.sort((u, v) => u[0] + u[1] - v[0] - v[1]);
      for (let i = 0; i + 1 < xs.length; i += 2) tr.push([xs[i], xs[i + 1]]);
    }
    tr.sort((u, v) => u[0][0] + u[0][1] - v[0][0] - v[0][1]);
    const plein = [];
    let bas = [X0, X0];
    for (const [l, h] of tr) {
      if (mi(l) > mi(bas) + E) plein.push([bas, l]);
      if (mi(h) > mi(bas)) bas = h;
    }
    if (mi(bas) < 2 * X1 - E) plein.push([bas, [X1, X1]]);
    return { a0, a1, am, plein: plein.map(([b, h]) => [borne(b), borne(h)]).filter(([b, h]) => mi(h) - mi(b) >= E) };
  });
  cols.forEach(({ a0, a1, am, plein }, k) => {
    // sommets des deux colonnes voisines sur les bords communs : quand l'un tombe au milieu d'un côté, ce côté déborde un peu, sans quoi
    // une fente claire paraît entre les deux ; partout ailleurs les colonnes ont les mêmes sommets
    const vg = cols.at(k - 1).plein.flatMap((e) => e.map((x) => x[1])), vd = cols[(k + 1) % cols.length].plein.flatMap((e) => e.map((x) => x[0]));
    for (const [b, h] of plein) {
      const bm = mi(b) / 2, hm = mi(h) / 2;
      for (const [pr, nn, sg] of [[ext, Ne, 1], [int, Ni, -1]]) {
        for (let i = 0; i + 1 < pr.length; i++) {
          const [xa, ra] = pr[i], [xb, rb] = pr[i + 1], [na, nb] = nn[i];
          if (xb - xa < E) { // épaulement
            if (xa > bm && xa < hm && Math.abs(ra - rb) > E) { const n = [-Math.sign(rb - ra) * sg, 0, 0]; s.quad(P(xa, ra, a0), P(xa, rb, a0), P(xa, rb, a1), P(xa, ra, a1), n); }
            continue;
          }
          let poly = [[b[0], a0], [h[0], a0], [h[1], a1], [b[1], a1]];
          for (const [lim, cs] of [[xa, 1], [xb, -1]]) {
            const o = [];
            poly.forEach((p, j) => { const q = poly[(j + 1) % poly.length], dp = (p[0] - lim) * cs, dq = (q[0] - lim) * cs; if (dp >= 0) o.push(p); if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); o.push([lim, p[1] + (q[1] - p[1]) * t]); } });
            poly = o;
          }
          if (poly.length < 3) continue;
          const [ga, dr] = [[a0, vg, -2e-4], [a1, vd, 2e-4]].map(([c, l, e]) => { const q = poly.filter((p) => p[1] === c).map((p) => p[0]), lo = Math.min(...q) + E, hi = Math.max(...q) - E; return l.some((x) => x > lo && x < hi) ? e : 0; });
          const v = poly.map(([x, a]) => { const t = (x - xa) / (xb - xa); return [P(x, ra + (rb - ra) * t, a + (a === a0 ? ga : a === a1 ? dr : 0)), Nr(na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t, a)]; });
          for (let j = 1; j + 1 < v.length; j++) s.tri(v[0][0], v[j][0], v[j + 1][0], v[0][1], v[j][1], v[j + 1][1]);
        }
      }
      for (const [e, sg, X] of [[b, 1, X0], [h, -1, X1]]) {
        if (Math.abs(mi(e) / 2 - X) < E) { // face du bout
          const re = rayon(ext, X, sg), ri = rayon(int, X, sg);
          s.quad(P(X, ri, a0), P(X, re, a0), P(X, re, a1), P(X, ri, a1), [-sg, 0, 0]);
        } else {
          const R = rayon(ext, mi(e) / 2, 1), da = (a1 - a0) * R, dx = e[1] - e[0], l = Math.hypot(da, dx);
          mur(a0, e[0], a1, e[1], Nr2(-sg * da / l, sg * dx / l, am));
        }
      }
    }
  });
  // chants le long de l'axe (côtés des lumières) : la matière est d'un côté, le vide de l'autre
  const dans = (c, x, a) => { let r = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > a) !== (c[j][1] > a) && x < ((c[j][0] - c[i][0]) * (a - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) r = !r; return r; };
  const vide = (x, a) => cont.some((c) => dans(c, x, a));
  for (const c of cont) {
    for (let i = 0; i < c.length; i++) {
      const p = c[i], q = c[(i + 1) % c.length], a = p[1];
      if (Math.abs(p[1] - q[1]) >= 1e-6 || a < 0 || a >= TAU) continue;
      const lo = Math.max(X0, Math.min(p[0], q[0])), hi = Math.min(X1, Math.max(p[0], q[0]));
      if (hi - lo < E) continue;
      const coupes = [lo, hi, ...cont.flatMap((d) => (d === c ? [] : d.map((v) => v[0]))).filter((x) => x > lo + 1e-6 && x < hi - 1e-6)].sort((u, v) => u - v);
      for (let j = 0; j + 1 < coupes.length; j++) {
        const xm = (coupes[j] + coupes[j + 1]) / 2, g = vide(xm, a - 1e-4), d = vide(xm, a + 1e-4);
        if (g === d) continue;
        mur(a, coupes[j], a, coupes[j + 1], Nr2(0, g ? -1 : 1, a));
      }
    }
  }
  return maille(s.geo(), m, true);
}
const Nr2 = (nx, nt, a) => [nx, -nt * Math.sin(a), nt * Math.cos(a)]; // axiale + tangentielle

/**
 * Arête cassée autour des trous d'une paroi lisse de rayon R : fine couronne de largeur l posée au bord de chaque contour, dont la
 * normale penche vers le vide. C'est elle qui rend un trou lisible sur une pièce noire. x0, x1 : bouts de la paroi.
 */
export function aretesTrous(trous, R, m, { l = 0.0006, x0 = -1e9, x1 = 1e9 } = {}) {
  const s = new Sac(), r = R + 0.00007; // au-dessus de la flèche des facettes de la paroi
  for (const c of trous) {
    const aire = c.reduce((t, p, i) => { const q = c[(i + 1) % c.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0), sg = Math.sign(aire), n = c.length;
    const nor = (i) => { const p = c[(i + n) % n], q = c[(i + 1 + n) % n], dx = q[0] - p[0], ds = (q[1] - p[1]) * R, d = Math.hypot(dx, ds) || 1; return [(sg * ds) / d, (-sg * dx) / d]; };
    const pts = c.map((p, i) => { const a = nor(i - 1), b = nor(i), v = [a[0] + b[0], a[1] + b[1]], k = Math.max(0.5, (v[0] * v[0] + v[1] * v[1]) / 2); return { p, v: [v[0] / k, v[1] / k] }; });
    for (let i = 0; i < n; i++) {
      const A = pts[i], B = pts[(i + 1) % n];
      if (Math.min(A.p[0], B.p[0]) < x0 + l || Math.max(A.p[0], B.p[0]) > x1 - l) continue;
      const q = (o, k) => P(o.p[0] + o.v[0] * l * k, r, o.p[1] + (o.v[1] * l * k) / R), N = (o) => { const a = o.p[1], d = Math.hypot(...o.v) || 1, e = [o.v[0] / d, o.v[1] / d]; return [-e[0] * 0.7, 0.71 * Math.cos(a) + e[1] * 0.7 * Math.sin(a), 0.71 * Math.sin(a) - e[1] * 0.7 * Math.cos(a)]; };
      s.quad(q(A, 0), q(A, 1), q(B, 1), q(B, 0), N(A), N(A), N(B), N(B));
    }
  }
  const g = s.geo(); g.userData.sansAretes = true;
  return maille(g, m);
}

// ------------------------------------------------------------------ filets, ressorts, goupilles
/**
 * Vrai filet en hélice (à droite), posé sur une âme : de x0 à x1, rayon au sommet R en x0 (R + (x1-x0)*cone en x1),
 * profondeur prof. Mâle : l'âme de la pièce doit être à R - prof ; interne (femelle) : R = rayon au sommet des filets, côté
 * axe, et l'alésage de la pièce doit être à R + prof. forme : 'trapeze' (tiges, tubes) ou 'v' (boulonnerie). entrees : nombre de filets.
 */
export function filet(x0, x1, R, { pas = 0.008, prof = 0.0012, cone = 0, interne = false, forme = 'trapeze', entrees = 1, m = 'filetHuile', seg = 56 } = {}) {
  const sg = interne ? -1 : 1, L = x1 - x0, tr = forme === 'v' ? [[0, 0], [0.44, 1], [0.56, 1], [1, 0]] : [[0, 0], [0.12, 1], [0.5, 1], [0.62, 0], [1, 0]];
  const fin = Math.min(pas * 0.6, L * 0.2);
  const jeu = Math.min(0.08, 0.0001 / prof); // fond du filet juste au-dessus de l'âme : pas de scintillement
  const haut = (x, h) => jeu + (1 - jeu) * h * Math.min(1, Math.max(0, Math.min(x - x0, x1 - x) / fin));
  const n = Math.ceil(L / pas) + 1, pts = [];
  for (let k = -entrees - 1; k <= n * 1; k++) tr.forEach(([t, h], i) => { if (i || k === -entrees - 1) pts.push([(k + t) * pas, h]); });
  const s = new Sac(), av = pas * entrees;
  const at = ([x, h], a) => { const X = x0 + x + (a / TAU) * av, xc = Math.min(x1, Math.max(x0, X)); return [xc, R + (xc - x0) * cone - sg * prof * (1 - haut(xc, h)) , X !== xc]; };
  for (let i = 0; i + 1 < pts.length; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dr = (pts[i + 1][1] - pts[i][1]) * prof * sg, l = Math.hypot(dx, dr) || 1, nx = (-dr / l) * sg, nr = (dx / l) * sg;
    for (let k = 0; k < seg; k++) {
      const a = (k * TAU) / seg, b = ((k + 1) * TAU) / seg, p = at(pts[i], a), q = at(pts[i + 1], a), u = at(pts[i + 1], b), v = at(pts[i], b);
      if (p[2] && q[2] && u[2] && v[2]) continue;
      s.quad(P(p[0], p[1], a), P(q[0], q[1], a), P(u[0], u[1], b), P(v[0], v[1], b), Nr(nx, nr, a), Nr(nx, nr, a), Nr(nx, nr, b), Nr(nx, nr, b));
    }
  }
  const g = s.geo(); g.userData.sansAretes = true;
  // le filet est posé un rien au-dessus de l'âme : une couronne ferme chacun de ses bouts jusque dans la matière, sinon on le voit par-dessous
  const f = new Sac(), o = maille(g, m);
  for (const [x, n] of [[x0 + prof * 0.05, -1], [x1 - prof * 0.05, 1]]) {
    const r = R + (x - x0) * cone - sg * prof * (1 - jeu), q = R + (x - x0) * cone - sg * prof * 1.4;
    for (let k = 0; k < seg; k++) { const a = (k * TAU) / seg, b = ((k + 1) * TAU) / seg; f.quad(P(x, r, a), P(x, q, a), P(x, q, b), P(x, r, b), [n, 0, 0]); }
  }
  const c = maille(f.geo(), m).children[0]; Object.assign(c.geometry.userData, { sansAretes: true, bout: true });
  o.add(c); return o;
}
/** Fil ou toron de rayon r le long de la courbe c, en n tronçons, coupé net : un disque ferme chacun de ses bouts. */
export function brin(c, n, r, m, rad = 6) {
  const g = new THREE.TubeGeometry(c, n, r, rad, false), o = maille(g, m);
  for (const [i, s] of [[0, -1], [n, 1]]) {
    const d = new THREE.CircleGeometry(r, rad, PI).toNonIndexed().applyMatrix4(new THREE.Matrix4().makeBasis(g.normals[i], g.binormals[i].clone().multiplyScalar(s), g.tangents[i].clone().multiplyScalar(s)).setPosition(c.getPointAt(i / n)));
    Object.assign(d.userData, { sansAretes: true, bout: true }); o.add(new THREE.Mesh(d, M(m)));
  }
  return o;
}
/** Ressort de compression à spires d'extrémité jointives et meulées, de x0 à x1. R : rayon moyen, f : rayon du fil. */
export function ressort(x0, x1, R, f, spires, m = 'ressort', { rad = 10, tour: pt = 28 } = {}) {
  const L = x1 - x0 - 2 * f, mortes = 1, n = Math.round((spires + 2 * mortes) * pt), pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / pt, T = spires + 2 * mortes, e = 2 * f * 0.96;
    const x = t < mortes ? t * e : t > T - mortes ? L - (T - t) * e : e + ((t - mortes) / spires) * (L - 2 * e);
    pts.push(new THREE.Vector3(x0 + f + x, R * Math.cos(t * TAU), R * Math.sin(t * TAU)));
  }
  const c = new THREE.CatmullRomCurve3(pts); c.getPoint = (t, o = new THREE.Vector3()) => { const u = t * n, i = Math.min(n - 1, Math.floor(u)); return o.lerpVectors(pts[i], pts[i + 1], u - i); }; c.getPointAt = c.getPoint;
  const g = new THREE.TubeGeometry(c, n, f, rad, false);
  const o = maille(g, m);
  for (const p of [pts[0], pts[n]]) o.add(new THREE.Mesh(new THREE.CircleGeometry(f, rad).rotateX(p === pts[0] ? PI : 0).translate(p.x, p.y, p.z), M(m)));
  return o;
}
/** Goupille élastique fendue, centrée à l'origine, le long de l'axe ('x' | 'y' | 'z'). spirale : goupille enroulée. */
export function goupille(r, L, m = 'usine', { axe = 'z', spirale = false } = {}) {
  const e = r * 0.24, c = r * 0.22;
  const g = tour([[-L / 2, r - c], [-L / 2 + c, r], [L / 2 - c, r], [L / 2, r - c], [L / 2, r - e], [-L / 2, r - e]], m, { creux: true, seg: 26, arc: TAU * 0.93, a0: 0.22 });
  // lèvres de la fente ; le haut du chanfrein, ajouté après coup, ne compte pas dans la teinte
  g.add(...[0.22, 0.22 + TAU * 0.93].flatMap((a) => [0, 1].map((haut) => {
    const s = new Sac(), n = Nr2(0, a < 1 ? -1 : 1, a), [q, w, d] = haut ? [r - c, r, c] : [r - e, r - c, 0];
    s.quad(P(-L / 2, q, a), P(-L / 2 + d, w, a), P(L / 2 - d, w, a), P(L / 2, q, a), n);
    const f = s.geo(); if (haut) Object.assign(f.userData, { sansAretes: true, bout: true }); return new THREE.Mesh(f, M(m));
  })));
  if (spirale) for (const k of [0.68, 0.42]) g.add(tour([[-L / 2 + c * 0.4, r * k], [L / 2 - c * 0.4, r * k], [L / 2 - c * 0.4, r * (k - 0.2)], [-L / 2 + c * 0.4, r * (k - 0.2)]], m, { creux: true, seg: 18 }));
  return tourner(g, axe);
}
/** Tourne un objet construit selon X vers un autre axe ('y', '-y', 'z', '-z', '-x'). */
export function tourner(o, axe) {
  const g = new THREE.Group(); g.add(o);
  if (o.userData.hasInterior) g.userData.hasInterior = true;
  if (axe === 'y') g.rotation.z = PI / 2; else if (axe === '-y') g.rotation.z = -PI / 2; else if (axe === 'z') g.rotation.y = -PI / 2; else if (axe === '-z') g.rotation.y = PI / 2; else if (axe === '-x') g.rotation.y = PI;
  return g;
}
/**
 * Bande moletée en croix, de x0 à x1, sommets au rayon R : pointes de diamant en relief vrai (n sur le tour, pas tiré de n,
 * nombre entier de rangs), donc régulières et sans moiré de texture. prof : creux, au rayon R - prof (âme de la pièce).
 */
export function moletage(x0, x1, R, { n = 48, prof = 0.0005, m = 'acier' } = {}) {
  const s = new Sac(), da = TAU / n, rangs = Math.max(1, Math.round((x1 - x0) / (da * R))), dx = (x1 - x0) / rangs, r = R - prof;
  for (let j = 0; j <= rangs * 2; j++) for (let k = 0; k < n; k++) {
    const x = x0 + (j * dx) / 2, a = (k + (j % 2) / 2) * da, g = Math.max(x0, x - dx / 2), d = Math.min(x1, x + dx / 2), c = P(x, R, a);
    const pts = [P(g, r, a), P(x, r, a + da / 2), P(d, r, a), P(x, r, a - da / 2)];
    pts.forEach((p, i) => { const q = pts[(i + 1) % 4], u = [0, 1, 2].map((t) => p[t] - c[t]), v = [0, 1, 2].map((t) => q[t] - c[t]);
      let w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...w) || 1, e = w[1] * c[1] + w[2] * c[2] < 0 ? -1 / l : 1 / l; w = w.map((t) => t * e); s.tri(c, p, q, w, w, w); });
  }
  const g = s.geo(); g.userData.sansAretes = true;
  return maille(g, m);
}
/** Bille. */
export const bille = (r, m = 'poli', pos = [0, 0, 0]) => { const g = maille(new THREE.SphereGeometry(r, 40, 28), m); g.position.set(...pos); return g; };
/** Prisme six-pans (surplat sp) de x0 à x1, chanfreiné à 30°, percé de ri (0 : plein). */
export function sixpans(x0, x1, sp, ri = 0, m = 'acier', { chanfrein = [true, true], pans = 6 } = {}) {
  const s = new Sac(), n = 12, rc = sp / 2 / Math.cos(PI / pans), k = Math.tan(PI / 6), re = (sp / 2) * 0.96;
  for (let f = 0; f < pans; f++) {
    const am = (f * TAU) / pans, nf = Nr(0, 1, am);
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((j) => am - PI / pans + (j * TAU) / pans / n), [ra, rb] = [a, b].map((t) => sp / 2 / Math.cos(t - am));
      const h = (r, c) => (c ? Math.max(0, r - re) * k : 0), [c0, c1] = chanfrein;
      s.quad(P(x0 + h(ra, c0), ra, a), P(x1 - h(ra, c1), ra, a), P(x1 - h(rb, c1), rb, b), P(x0 + h(rb, c0), rb, b), nf);
      for (const [x, d, c] of [[x0, 1, c0], [x1, -1, c1]]) {
        const r1 = c ? re : null, e = (r) => r1 ?? r;
        if (c) s.quad(P(x, re, a), P(x + d * h(ra, 1), ra, a), P(x + d * h(rb, 1), rb, b), P(x, re, b), Nr(-d * 0.866, 0.5, (a + b) / 2));
        s.quad(P(x, ri, a), P(x, e(ra), a), P(x, e(rb), b), P(x, ri, b), [-d, 0, 0]);
      }
      if (ri) s.quad(P(x0, ri, a), P(x1, ri, a), P(x1, ri, b), P(x0, ri, b), Nr(0, -1, a), Nr(0, -1, a), Nr(0, -1, b), Nr(0, -1, b));
    }
  }
  return maille(s.geo(), m, ri > 0);
}
/** Écrou de surplat sp, trou taraudé de diamètre d, de x0 à x1. */
export const ecrou = (x0, x1, sp, d, m = 'zingueJaune') => S.group(sixpans(x0, x1, sp, d / 2, m), filet(x0, x1, d / 2 - d * 0.05, { pas: d * 0.13, prof: d * 0.05, interne: true, forme: 'v', m, seg: 36 }));
/** Vis à tête six-pans : dessous de tête en x = 0, tige filetée vers -X (d, longueur L, tête sp × h). */
export function vis(d, L, sp, h, m = 'acier', { filete = L * 0.7 } = {}) {
  const r = d / 2, pr = d * 0.07;
  return S.group(sixpans(0, h, sp, 0, m, { chanfrein: [false, true] }), tour([[-L, 0], [-L, r - pr * 1.6], [-L + pr, r - pr], [-L + filete, r - pr], [-L + filete + pr, r], [0, r]], m, { seg: 36 }), filet(-L + pr, -L + filete, r, { pas: d * 0.14, prof: pr, forme: 'v', m, seg: 36 }));
}
/** Butée à billes ou roulement : deux bagues et billes visibles, de x0 à x1. */
export function butee(x0, x1, ro, ri, { n = 12, m = 'inox' } = {}) {
  const L = x1 - x0, b = L * 0.27, rm = (ro + ri) / 2, e = L * 0.3, g = [];
  g.push(tube(x0, x0 + e, ro, ri, m, { c: L * 0.05, seg: 48 }), tube(x1 - e, x1, ro, ri, m, { c: L * 0.05, seg: 48 }), tube((x0 + x1) / 2 - L * 0.1, (x0 + x1) / 2 + L * 0.1, rm + b * 0.75, rm - b * 0.75, 'laiton', { c: L * 0.02, seg: 40 }));
  for (let i = 0; i < n; i++) { const a = (i * TAU) / n; g.push(new THREE.Mesh(BILLE, M('poli')).translateX((x0 + x1) / 2).translateY(rm * Math.cos(a)).translateZ(rm * Math.sin(a))); g[g.length - 1].scale.setScalar(b); }
  return fondre(g);
}
const BILLE = new THREE.SphereGeometry(1, 16, 10);
/** Graisseur 1/4-28 en laiton, pied en r, sortant radialement à l'angle a. */
export function graisseur(x, r, a = 0, m = 'laiton', k = 1) {
  const g = S.group(sixpans(0, 0.003 * k, 0.0072 * k, 0, m), tour([[0.003 * k, 0.003 * k], [0.0055 * k, 0.0021 * k], [0.007 * k, 0.0021 * k], [0.0085 * k, 0.0031 * k], [0.0098 * k, 0.0026 * k], [0.0108 * k, 0.0012 * k], [0.0108 * k, 0]], m, { seg: 24 }));
  return radial(g, x, r, a);
}
/** Pose un objet construit selon X pour qu'il sorte de la paroi en (x, r, a), son axe X vers l'extérieur. */
export function radial(o, x, r, a) {
  const g = new THREE.Group(); g.add(o); o.rotation.set(0, 0, PI / 2);
  const h = new THREE.Group(); h.add(g); g.position.set(x, r, 0); h.rotation.x = a;
  return h;
}

// ------------------------------------------------------------------ gravures et marquages
/**
 * Marquage gravé ou peint sur une paroi de rayon R, centré en (x, a), lu le long de l'axe. h : hauteur des lettres.
 * Rien dans Node (pas de document). dessin(ctx, w, h) remplace le texte par un motif.
 */
export function marque(texte, x, R, a, h, { couleur = 'rgba(214,214,206,.8)', police = '600 {h}px Arial, sans-serif', dessin = null, l = null, retourne = false } = {}) {
  const g = new THREE.Group();
  if (typeof document === 'undefined') return g;
  const H = dessin ? 256 : 160, c = document.createElement('canvas'), k = c.getContext('2d'), f = police.replace('{h}', H * 0.78);
  k.font = f;
  const L = l ?? ((k.measureText(texte).width + 16) / H) * h;
  c.height = H; c.width = Math.min(4096, Math.ceil((L / h) * H));
  if (dessin) dessin(k, c.width, H); else { k.font = f; k.fillStyle = couleur; k.textBaseline = 'middle'; k.fillText(texte, 8, H * 0.54); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, metalness: 0.4, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, name: 'marquage' });
  const n = 16, pos = [], nor = [], uv = [], idx = [], da = h / R / 2, s = retourne ? -1 : 1;
  for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const t0 = (i / n) * 2 - 1, q = a + t0 * da; pos.push(...P(x + (e * L) / 2, R + 0.00006, q)); nor.push(...Nr(0, 1, q)); uv.push((e * s + 1) / 2, (1 - t0 * s) / 2); }
  for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  m.side = THREE.DoubleSide;
  g.add(new THREE.Mesh(geo, m));
  return g;
}

// ------------------------------------------------------------------ assemblage
export const pose = (o, p = [0, 0, 0], rot = null) => S.at(o, p, rot);
// Usure de l'atelier : arêtes vives polies par les clés et le frottement, un peu de graisse, acier terni par endroits.
// L'attribut aUsure (x, y, z : distance aux arêtes convexes du triangle, w : hauteur) nourrit le shader commun
// (viewer/usure-shader.js), réglé pour des machines : les distances sont multipliées par LOUPE pour un outil de 5 à 10 cm.
const LOUPE = 15, SANS = /^(poli|laiton|cuivre|bronze|carbure|matrice|fonte)/;
function aretes(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, nv = p.length / 3, nt = nv / 3, out = new Uint16Array(nv * 4).fill(65535);
  g.setAttribute('aUsure', new THREE.BufferAttribute(out, 4, true));
  if (nt > 80000) return;
  const ids = new Uint32Array(nv), sommets = new Map(), bords = new Map();
  for (let v = 0, o = 0; v < nv; v++, o += 3) { // soudure à 0,13 mm
    const c = (Math.round(p[o] * 7700) + 131072) * 68719476736 + (Math.round(p[o + 1] * 7700) + 131072) * 262144 + (Math.round(p[o + 2] * 7700) + 131072);
    let i = sommets.get(c); if (i === undefined) sommets.set(c, (i = sommets.size)); ids[v] = i;
  }
  const N = sommets.size;
  for (let v = 0; v < nv; v++) { // demi-arête opposée au sommet v
    const t = v - (v % 3), a = ids[t + ((v + 1) % 3)], b = ids[t + ((v + 2) % 3)];
    if (a === b) continue;
    const c = a < b ? a * N + b : b * N + a, l = bords.get(c);
    if (l === undefined) bords.set(c, v); else if (typeof l === 'number') bords.set(c, [l, v]); else l.push(v);
  }
  const face = (t) => { const o = t * 9, a = p[o + 3] - p[o], b = p[o + 4] - p[o + 1], c = p[o + 5] - p[o + 2], d = p[o + 6] - p[o], e = p[o + 7] - p[o + 1], f = p[o + 8] - p[o + 2]; return [b * f - c * e, c * d - a * f, a * e - b * d]; };
  const vif = new Uint8Array(nv), sur = new Uint8Array(N), larg = new Float32Array(nv);
  for (const l of bords.values()) {
    if (typeof l === 'number') continue; // bord libre : raccord de bandes, pas une arête
    const pareils = (v, u) => n[v * 3] * n[u * 3] + n[v * 3 + 1] * n[u * 3 + 1] + n[v * 3 + 2] * n[u * 3 + 2] > 0.64; // moins de 50° : filet, gorge douce, plat ou chanfrein, jamais poli
    if (l.some((v, i) => l.some((u, j) => j > i && pareils(v, u)))) continue; // surface continue (ou deux tronçons bout à bout)
    for (const v of l) {
      const t = (v / 3) | 0, q = t * 3 + ((v + 1) % 3), r = t * 3 + ((v + 2) % 3), f = face(t), aire = Math.hypot(...f) || 1;
      let ok = false;
      for (const u of l) {
        if (((u / 3) | 0) === t) continue;
        const d = ((p[u * 3] - p[q * 3]) * f[0] + (p[u * 3 + 1] - p[q * 3 + 1]) * f[1] + (p[u * 3 + 2] - p[q * 3 + 2]) * f[2]) / aire;
        if (d < -2e-5) ok = true; // convexe
      }
      if (ok) { vif[v] = 1; larg[v] = aire / (Math.hypot(p[r * 3] - p[q * 3], p[r * 3 + 1] - p[q * 3 + 1], p[r * 3 + 2] - p[q * 3 + 2]) || 1); sur[ids[q]] = sur[ids[r]] = 1; }
    }
  }
  const ech = (d) => Math.min(1, (d * LOUPE) / 2) * 65535;
  for (let t = 0; t < nv; t += 3) {
    let libre = [0, 1, 2].filter((k) => !vif[t + k]);
    for (let k = 0; k < 3; k++) if (vif[t + k]) { out[(t + ((k + 1) % 3)) * 4 + k] = out[(t + ((k + 2) % 3)) * 4 + k] = 0; out[(t + k) * 4 + k] = ech(larg[t + k]); }
    for (let k = 0; k < 3 && libre.length; k++) { // sommet posé sur une arête que ce triangle ne borde pas
      if (!sur[ids[t + k]] || vif[t + ((k + 1) % 3)] || vif[t + ((k + 2) % 3)]) continue;
      const c = libre.pop(), face2 = vif[t + k] ? ech(larg[t + k]) : -1; // bande entre deux arêtes : vraie distance
      for (let j = 0; j < 3; j++) out[(t + j) * 4 + c] = j === k ? 0 : face2 >= 0 ? face2 : ech(Math.hypot(p[(t + j) * 3] - p[(t + k) * 3], p[(t + j) * 3 + 1] - p[(t + k) * 3 + 1], p[(t + j) * 3 + 2] - p[(t + k) * 3 + 2]));
    }
  }
}
// Retouches du shader commun pour un outil neuf de quelques centimètres : [ligne de viewer/usure-shader.js ou de
// materials.js, ce qui la remplace] ; scripts/check-usure-ith.mjs échoue si l'une d'elles n'y est plus.
const RETOUCHES = [
  // ni rouille ni coulées ;
  ['float tache = ', 'float tache = 0.0 * '], ['float coulee = ', 'float coulee = 0.0 * '],
  // phosphate et acier restent satinés : le reflet garde un bord net ;
  ['usRug = mix( usRug, 0.55, 0.6 * usV );', `usRug = mix( usRug, 0.36, 0.15 );
  // paroi tournée vers l'axe de la pièce (alésage, fond de trou) : elle ne voit presque pas le ciel, elle reste sombre ;
  float usCreux = smoothstep( 0.25, 0.8, - dot( normalize( sN.yz + 1e-5 ), normalize( sP.yz + 1e-5 ) ) ) * ( 1.0 - smoothstep( 0.6, 0.9, abs( sN.x ) ) );
  diffuseColor.rgb *= 1.0 - 0.72 * usCreux; usRug = mix( usRug, 0.7, usCreux );`],
  // poli d'arête : quelques touches de largeur inégale (0,1 à 0,4 mm), jamais un trait continu ;
  [`float poli = ( 1.0 - smoothstep( 0.0, mix( 0.006 + 0.012 * nM, 0.001 + 0.003 * nC, uPhoto ), dBord ) ) * usFace * usV
    * mix( 1.0, 0.25 + 0.75 * smoothstep( 0.36, 0.58, nC * 0.6 + nM * 0.4 ), uPhoto * ( 1.0 - uUsure.z ) );`, `float usTou = usB( sP, sW, 37.0, 0.21 ) * 0.6 + usB( sP, sW, 121.0, 0.67 ) * 0.4;
  float poli = smoothstep( 0.5, 0.72, usTou ) * ( 1.0 - smoothstep( 0.0, 0.0015 + 0.006 * usTou, dBord ) ) * usFace * usV;`],
  ['mix( vec3( 0.55, 0.54, 0.52 ), vec3( 0.4, 0.39, 0.37 ), uPhoto ), poli * 0.8 );', 'min( diffuseColor.rgb * 2.4 + 0.03, vec3( 0.5 ) ), poli * 0.6 );'],
  ['usRug = mix( usRug, mix( 0.2, 0.32, uPhoto ), poli );', 'usRug = mix( usRug, 0.26, poli * 0.6 );'],
  // faces de bout (normale selon X) : stries d'outil concentriques autour de l'axe de la pièce.
  ['vec2 uFX = sP.zy * sF,', 'float sRay = length( sP.yz ); vec2 sRad = sP.zy / max( sRay, 1e-5 );\nvec2 uFX = vec2( sRay * sF.x * 1.3, sP.y * sF.y * 0.25 ),'],
  ['float sBlot = ', 'fX.rg = 0.5 + ( fX.r - 0.5 ) * sRad;\nfloat sBlot = '],
];
/** Programme d'un outil : celui des machines, retouché ; absente(ligne) : ligne que le programme commun n'a plus. */
export function retoucher(f, absente) {
  for (const [a, b] of RETOUCHES) { if (!f.includes(a)) absente(a); f = f.replace(a, b); }
  return f;
}
const usees = new Map();
/** Matière d'une pièce : acier usé et un peu gras, de teinte et de lustre légèrement différents d'une pièce à l'autre. */
function patine(m, graine) {
  if (!(m.metalness >= 0.5) || m.map || m.transparent || SANS.test(m.name) || !m.userData.fin || m.userData.usee) return m;
  const k = Math.abs(graine) % 4, c = `${m.uuid}|${k}`;
  if (!usees.has(c)) {
    const v = m.clone(), f = m.userData.fin; v.name = m.name;
    v.color.multiplyScalar([1.0, 1.1, 0.92, 1.04][k]); v.roughness = m.roughness * [1, 0.9, 1.12, 1.05][k];
    withFinish(v, typeof f === 'string' ? f : 'machined', { ...(typeof f === 'string' ? {} : f), usure: { v: [1, [0.3, 0.12, 0.45, 0.2][k], 0, 0.55] } });
    // outil neuf : ni rouille ni coulées ; graisse et arêtes seulement
    const avant = v.onBeforeCompile, cle = v.customProgramCacheKey();
    v.onBeforeCompile = (sh) => {
      avant(sh);
      sh.fragmentShader = retoucher(sh.fragmentShader, (a) => console.warn('usure ITH : ligne introuvable', a));
    };
    v.customProgramCacheKey = () => `${cle}-ith4`;
    v.userData.usee = true;
    usees.set(c, v);
  }
  return usees.get(c);
}

/** Groupe → un maillage par matière (moins d'appels de dessin). À faire pour chaque pièce avant api.part. */
export function fondre(...objs) {
  const src = new THREE.Group(); src.add(...objs.flat(3).filter(Boolean)); src.updateMatrixWorld(true);
  const par = new Map(), out = new THREE.Group();
  src.traverse((o) => {
    if (o.userData.hasInterior) out.userData.hasInterior = true;
    if (!o.isMesh) return;
    if (o.material.map) { const c = o.clone(); c.matrix.copy(o.matrixWorld); c.matrix.decompose(c.position, c.quaternion, c.scale); out.add(c); return; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aUsure'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const lisse = o.geometry.userData.sansAretes || o.geometry.index; // filets et sphères : pas d'arête à chercher
    if (lisse && !g.attributes.aUsure) g.setAttribute('aUsure', new THREE.BufferAttribute(new Uint16Array(g.attributes.position.count * 4).fill(65535), 4, true));
    g.applyMatrix4(o.matrixWorld);
    if (!par.has(o.material)) par.set(o.material, []);
    par.get(o.material).push(g);
  });
  for (const [m, tout] of par) {
    const nus = tout.filter((g) => !g.attributes.aUsure), l = tout.filter((g) => g.attributes.aUsure && !g.userData.bout), bts = tout.filter((g) => g.userData.bout);
    if (nus.length) { const g = nus.length === 1 ? nus[0] : mergeGeometries(nus, false); aretes(g); l.push(g); }
    let g = l.length === 1 ? l[0] : mergeGeometries(l, false);
    const p = g.attributes.position, graine = Math.round((p.getX(0) + p.getX(p.count >> 1)) * 3e3) + p.count / 3; // sans les bouts de filet et de fil : ils ne changent pas la teinte
    if (bts.length) g = mergeGeometries([g, ...bts], false);
    g.userData = { edgeAngle: 40 };
    out.add(new THREE.Mesh(g, patine(m, graine)));
  }
  return out;
}

/**
 * Vue éclatée en rangées, comme les dessins du catalogue, sans chevauchement :
 *   const E = eclate(api); E.part('1', objet, { rang: 'A' }); … ; E.poser(['P', 'A', 'S']);
 * Les objets sont donnés À LEUR PLACE assemblée. poser() range chaque rangée de gauche (bas du trou) à droite dans l'ordre
 * de l'axe (ou de ordre), la rangée axe ('A') restant sur y = 0, les autres empilées au-dessus ou au-dessous selon la liste
 * (du haut vers le bas). suit : repère d'une pièce déjà ajoutée qu'on accompagne, avec dec: [dx, dy, dz] depuis elle.
 */
export function eclate(api, tourne = 0) { // tourne : l'outil entier roulé sur son axe (rad), pour montrer la même face que la planche
  const l = [];
  return {
    part(ref, obj, { rang = 'A', ordre = null, suit = null, dec = [0, 0, 0], ...opts } = {}) {
      if (tourne) { const g = new THREE.Group(); g.add(obj); g.rotation.x = tourne; if (obj.userData.hasInterior) g.userData.hasInterior = true; obj = g; }
      obj.updateMatrixWorld(true);
      const e = { ref: String(ref), obj, rang, ordre, suit, dec, opts, b: new THREE.Box3().setFromObject(obj) };
      l.push(e);
      return obj;
    },
    poser(rangs = ['A'], { ecart = 0.018, axe = 'A', centre = null } = {}) {
      const tout = new THREE.Box3(); l.forEach((e) => tout.union(e.b));
      const cx = centre ?? (tout.min.x + tout.max.x) / 2, H = {};
      for (const r of rangs) { const m = l.filter((e) => !e.suit && e.rang === r); H[r] = Math.max(0.004, ...m.map((e) => e.b.max.y - e.b.min.y)); }
      const Y = {}, ia = rangs.indexOf(axe); Y[axe] = null;
      let y = H[axe] / 2; for (let i = ia - 1; i >= 0; i--) { y += ecart + H[rangs[i]] / 2; Y[rangs[i]] = y; y += H[rangs[i]] / 2; }
      y = -H[axe] / 2; for (let i = ia + 1; i < rangs.length; i++) { y -= ecart + H[rangs[i]] / 2; Y[rangs[i]] = y; y -= H[rangs[i]] / 2; }
      for (const r of rangs) {
        const m = l.filter((e) => !e.suit && e.rang === r).map((e) => ({ e, k: e.ordre ?? (e.b.min.x + e.b.max.x) / 2 })).sort((a, b) => a.k - b.k).map((q) => q.e);
        const larg = m.reduce((t, e) => t + e.b.max.x - e.b.min.x, 0) + ecart * Math.max(0, m.length - 1);
        let x = cx - larg / 2;
        for (const e of m) {
          const c = e.b.getCenter(new THREE.Vector3());
          e.d = [x - e.b.min.x, Y[r] == null ? 0 : Y[r] - c.y, Y[r] == null ? 0 : -c.z];
          x += e.b.max.x - e.b.min.x + ecart;
        }
      }
      for (const e of l) {
        if (e.suit) { const h = l.find((q) => q.ref === e.suit && q.d); e.d = [0, 1, 2].map((i) => (h?.d[i] ?? 0) + e.dec[i]); }
        if (!e.d) throw new Error(`Rangée inconnue : ${e.rang} (repère ${e.ref})`);
        api.part(e.ref, e.obj, e.d, e.opts);
      }
    },
  };
}
export const VUE = { dir: [0.12, 0.38, 1] }; // vue de côté, un peu plongeante

// ------------------------------------------------------------------ dimensions des séries (mm, diamètres)
// Tiges et tubes : normes DCDMA des séries Q et cotes publiées (hors catalogue : « supposées » pour les séries W, sauf la p. 107).
export const TAILLES = {
  B: { trou: 60.0, carotte: 36.4, tige: [55.6, 46.0], ext: [57.2, 46.0], int: [42.9, 38.1] },
  BTW: { trou: 60.0, carotte: 42.0, tige: [56.5, 48.4], ext: [57.2, 48.4], int: [47.6, 44.5] },
  N: { trou: 75.7, carotte: 47.6, tige: [69.9, 60.3], ext: [73.0, 60.3], int: [55.6, 50.0] },
  N2: { trou: 75.7, carotte: 50.6, tige: [69.9, 60.3], ext: [73.0, 60.3], int: [55.6, 52.0] },
  NTW: { trou: 75.7, carotte: 56.1, tige: [73.0, 64.3], ext: [73.0, 64.3], int: [61.9, 58.0] },
  H: { trou: 96.0, carotte: 63.5, tige: [88.9, 77.8], ext: [92.1, 77.8], int: [73.0, 66.7] },
  HTW: { trou: 96.0, carotte: 70.9, tige: [90.5, 80.9], ext: [92.1, 80.9], int: [77.0, 73.0] },
  P: { trou: 122.6, carotte: 85.0, tige: [114.3, 101.6], ext: [117.5, 103.2], int: [95.3, 88.9] },
};
/** Diamètre (m) du corps des têtes et overshots, qui passe dans la tige avec 1,5 à 2,5 mm de jeu, et de l'épaulement. */
export const CORPS = { B: 0.0425, BTW: 0.0425, N: 0.0560, N2: 0.0560, NTW: 0.0605, H: 0.0735, HTW: 0.0770, P: 0.0980 };
export const EPAULEMENT = { B: 0.0452, BTW: 0.0474, N: 0.0594, N2: 0.0594, NTW: 0.0634, H: 0.0768, HTW: 0.0800, P: 0.1020 };
