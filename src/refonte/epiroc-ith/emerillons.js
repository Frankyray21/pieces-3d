// Émerillons d'eau et presse-étoupes du catalogue Epiroc ITH : P056-057 (peu profond), P058-059 (profond), P097 (AWJ),
// P098 (Pro 18+), P099 (Pro 25+), P100-101 (presse-étoupe standard), P102-103 (presse-étoupe rotatif RPT).
// Axe X, bas (tige) vers -X, x = 0 au bas du filet côté tige. Les cotes ci-dessous sont en mm (sources : RELEVE-emerillons.md).
import { withFinish } from '../../viewer/materials.js';
import { THREE, S, M, MM, PI, TAU, maille, perce, trou, decoupe, filet, ressort, tourner, sixpans, radial, pose, fondre, eclate, VUE } from '../_ith/outils.js';

// ------------------------------------------------------------------ matières propres à ces planches
const memo = new Map();
const locale = (n, f) => () => { if (!memo.has(n)) { const m = f(); m.name = n; memo.set(n, m); } return memo.get(n); };
const rougeCage = locale('bronzeRouge', () => withFinish(new THREE.MeshStandardMaterial({ color: 0xb4553d, metalness: 0.8, roughness: 0.36 }), 'machined', { tint: 0.1, rough: 0.2, wave: 0.001 })); // cage, fouloir, siège (rouge cuivré)
const graphite = locale('garnitureGraphite', () => withFinish(new THREE.MeshStandardMaterial({ color: 0x55565a, metalness: 0.15, roughness: 0.62 }), 'plastic')); // garnitures téflon chargé
const garnitureJaune = locale('garnitureJaune', () => withFinish(new THREE.MeshPhysicalMaterial({ color: 0xd8cb2e, roughness: 0.5, clearcoat: 0.2 }), 'plastic')); // coupe p. 101
const garnitureBeige = locale('garnitureBeige', () => withFinish(new THREE.MeshPhysicalMaterial({ color: 0xdcc391, roughness: 0.6, clearcoat: 0.1 }), 'plastic')); // p. 102
const raccordJaune = locale('raccordZingueJaune', () => withFinish(new THREE.MeshStandardMaterial({ color: 0xb3914c, metalness: 0.95, roughness: 0.33 }), 'chrome'));
const laitonSombre = locale('laitonSombre', () => withFinish(new THREE.MeshStandardMaterial({ color: 0x5c4722, metalness: 0.8, roughness: 0.55 }), 'machined', { tint: 0.1, rough: 0.2, wave: 0.001 })); // fond du coude, dans l'ombre de l'alésage
const peintNoir = locale('peintureNoire', () => withFinish(new THREE.MeshPhysicalMaterial({ color: 0x20262e, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 }), 'paint')); // réduction du RPT, photo p. 103

const jauneFonte = locale('jauneFonte', () => withFinish(new THREE.MeshPhysicalMaterial({ color: 0xdca915, roughness: 0.6, clearcoat: 0.14, clearcoatRoughness: 0.5 }), 'paint', { fine: 0.03, wave: 0.0015, tint: 0.15, rough: 0.28, large: 0.3, craie: 0.1 })); // peinture sur acier forgé, satinée
const grisMoyen = locale('acierGrisMoyen', () => withFinish(new THREE.MeshStandardMaterial({ color: 0xcbccd0, metalness: 0.56, roughness: 0.5 }), 'machined', { tint: 0.14, rough: 0.24, wave: 0.001, large: 0.2, tache: 0.4 })); // teinte unie des dessins p. 100 et 101
const grisFilet = locale('acierGrisFilet', () => withFinish(new THREE.MeshStandardMaterial({ color: 0xa3a5a8, metalness: 0.78, roughness: 0.36 }), 'machined', { tint: 0.12, rough: 0.2, wave: 0.001 }));

// ------------------------------------------------------------------ formes en mm
const k = (l) => l.map(([x, r]) => [x * MM, r * MM]);
/** Pièce tournée (contour en mètres) : même usage que tour() d'outils.js, avec des normales exactes. */
function tour(contour, m, { seg = 56, creux = false, vif = 0.93 } = {}) { // vif : cosinus au-delà duquel deux pentes sont lissées
  const pr = creux ? [...contour, contour[0]] : contour, s = new Faces(), nn = [];
  for (let i = 0; i + 1 < pr.length; i++) { const dx = pr[i + 1][0] - pr[i][0], dr = pr[i + 1][1] - pr[i][1], l = Math.hypot(dx, dr); nn.push(l < 1e-9 ? null : [-dr / l, dx / l]); }
  const mix = (a, b) => { if (!a) return b; if (!b || a[0] * b[0] + a[1] * b[1] < vif) return a; const n = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...n); return [n[0] / l, n[1] / l]; };
  for (let i = 0; i + 1 < pr.length; i++) {
    if (!nn[i]) continue;
    const [xa, ra] = pr[i].map((v) => v / MM), [xb, rb] = pr[i + 1].map((v) => v / MM), na = mix(nn[i], nn[i - 1]), nb = mix(nn[i], nn[i + 1]);
    for (let j = 0; j < seg; j++) { const t = (j * TAU) / seg, u = ((j + 1) * TAU) / seg; s.quad(pt(xa, ra, t), pt(xb, rb, t), pt(xb, rb, u), pt(xa, ra, u), pt(na[0], na[1], t), pt(nb[0], nb[1], t), pt(nb[0], nb[1], u), pt(na[0], na[1], u)); }
  }
  return s.fin(m, creux);
}
/** Corps creux : profil extérieur et alésage, x croissants, mêmes extrémités. */
const corps = (ext, int, m, o) => tour([...k(ext), ...k(int).reverse()], m, { creux: true, ...o });
const bague = (x0, x1, ro, ri, m, c = 0.4, o) => corps([[x0, ro - c], [x0 + c, ro], [x1 - c, ro], [x1, ro - c]], [[x0, ri + c * 0.6], [x0 + c * 0.6, ri], [x1 - c * 0.6, ri], [x1, ri + c * 0.6]], m, o);
/** Filet mâle de sommet R (âme à R - prof) ou femelle (sommet R côté axe, alésage à R + prof). */
const fil = (x0, x1, R, pas, prof, o = {}) => filet(x0 * MM, x1 * MM, R * MM, { pas: pas * MM, prof: prof * MM, ...o });
const torique = (x, R, f, m = 'joint') => maille(new THREE.TorusGeometry(R * MM, f * MM, 10, 64).rotateY(PI / 2).translate(x * MM, 0, 0), m);

class Faces { // triangles à normales données
  constructor() { this.p = []; this.n = []; }
  tri(a, b, c, na, nb = na, nc = na) {
    const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]);
    const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (x[0] ** 2 + x[1] ** 2 + x[2] ** 2 < 1e-10) return;
    if (x[0] * na[0] + x[1] * na[1] + x[2] * na[2] < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc);
  }
  quad(a, b, c, d, na, nb = na, nc = na, nd = na) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); }
  fin(m, creux = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p.map((v) => v * MM), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.p.length / 3) * 2), 2));
    return maille(g, m, creux);
  }
}
const pt = (x, r, a) => [x, r * Math.cos(a), r * Math.sin(a)];

/** Filet mâle à crêtes arrondies (grand pas des tiges) : sinusoïde aplatie, noyau à R - prof. Mêmes réglages que fil(). */
function filRond(x0, x1, R, pas, prof, { entrees = 1, cone = 0, m, seg = 72, n = 14, raide = 1.5 } = {}) {
  const av = pas * entrees, fin = pas * 0.7, s = new Faces(), N = Math.ceil(((x1 - x0) / pas) * n);
  const h = (x, a) => { const u = Math.cos(((x - x0) / pas) * TAU - a * entrees), b = Math.min(1, Math.max(0, Math.min(x - x0, x1 - x) / fin)); return R + (x - x0) * cone - prof * (1 - (b * (0.04 + 0.96 * (0.5 + 0.5 * Math.min(1, Math.tanh(raide * u + 0.35) / Math.tanh(raide)))))); };
  const no = (x, a) => { const e = 0.02, dx = (h(x + e, a) - h(x - e, a)) / (2 * e), da = (h(x, a + 0.002) - h(x, a - 0.002)) / 0.004 / R, l = Math.hypot(1, dx, da), c = Math.cos(a), q = Math.sin(a); return [-dx / l, (c + da * q) / l, (q - da * c) / l]; };
  for (let k = 0; k < seg; k++) for (let i = 0; i < N; i++) { const a = (k * TAU) / seg, b = ((k + 1) * TAU) / seg, u = x0 + ((x1 - x0) * i) / N, v = x0 + ((x1 - x0) * (i + 1)) / N; s.quad(pt(u, h(u, a), a), pt(v, h(v, a), a), pt(v, h(v, b), b), pt(u, h(u, b), b), no(u, a), no(v, a), no(v, b), no(u, b)); }
  const o = s.fin(m); o.children[0].geometry.userData.sansAretes = true; return o; // pas d'arête à polir sur une crête ronde
}
/** Congé entre un bossage de rayon rb (axe Y, en x = xb) et un corps de rayon rc (axe X) : f, longueur du raccord ; haut, dessus du bossage. */
function doublure(x0, x1, r, m) { // peau continue du côté opposé au perçage, 0,03 mm au-dessus de la paroi en bandes : pas de rangée de points clairs
  const s = new Faces();
  for (let i = -24; i < 24; i++) { const a = PI + i * 0.0785, b = a + 0.0785; s.quad(pt(x0, r, a), pt(x1, r, a), pt(x1, r, b), pt(x0, r, b), pt(0, 1, a), pt(0, 1, a), pt(0, 1, b), pt(0, 1, b)); }
  return s.fin(m);
}
function conge(xb, rb, rc, f, haut, m) {
  const s = new Faces(), n = 72, q = 7, P = [];
  for (let i = 0; i <= n; i++) {
    const t = (i * TAU) / n, c = Math.cos(t), e = Math.sin(t), al = Math.asin((rb * e) / rc), y = rc * Math.cos(al), g = Math.min(f, (haut - y) * 0.8), be = al + (g * 1.3 * e) / rc;
    const A = [xb + rb * c, y + g, rb * e], C = [xb + rb * c, y, rb * e], B = [xb + rb * c + g * 1.3 * c, rc * Math.cos(be), rc * Math.sin(be)];
    P.push(Array.from({ length: q + 1 }, (_, j) => { const u = j / q, w = 1 - u; return [0, 1, 2].map((z) => w * w * A[z] + 2 * w * u * C[z] + u * u * B[z]); }));
  }
  const nr = (i, j) => { const a = P[(i + 1) % n][j], b = P[(i - 1 + n) % n][j], c = P[i % n][Math.min(q, j + 1)], d = P[i % n][Math.max(0, j - 1)], u = [0, 1, 2].map((z) => a[z] - b[z]), v = [0, 1, 2].map((z) => c[z] - d[z]); let w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const p = P[i % n][j], l = Math.hypot(...w) || 1; const sg = w[0] * (p[0] - xb) + w[1] * p[1] + w[2] * p[2] < 0 ? -1 : 1; return w.map((z) => (z * sg) / l); };
  for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) s.quad(P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j], nr(i, j), nr(i, j + 1), nr(i + 1, j + 1), nr(i + 1, j));
  return s.fin(m);
}
/** Corps creux à méplats fraisés : n plats à la distance d de l'axe, de x0 à x1 (le premier face à l'angle a0). */
function corpsPlats(ext, int, { x0, x1, d, a0 = PI / 2, n = 2 }, m, { seg = 64 } = {}) {
  const ry = (x, cote) => { let r = null; for (let i = 0; i + 1 < ext.length; i++) { const [a, ra] = ext[i], [b, rb] = ext[i + 1]; if (b > a && (cote > 0 ? x >= a && x < b : x > a && x <= b)) r = ra + ((rb - ra) * (x - a)) / (b - a); } return r; };
  const avant = ext.filter((p) => p[0] < x0), apres = ext.filter((p) => p[0] > x1), R0 = ry(x0, -1), R1 = ry(x1, 1);
  avant.push([x0, R0]); apres.unshift([x1, R1]);
  const g = [tour(k([...apres, ...[...int].reverse(), ...avant]), m, { seg })];
  g[0].userData.hasInterior = true;
  const s = new Faces(), pas = TAU / n, mil = [[x0, ry(x0, 1)], ...ext.filter((p) => p[0] > x0 && p[0] < x1), [x1, ry(x1, -1)]];
  const noeuds = (r) => { const ac = Math.acos(Math.min(1, d / r)), o = []; for (let q = 0; q < n; q++) { const c = a0 + q * pas; for (let i = 0; i <= 10; i++) o.push([c - ac + (2 * ac * i) / 10, true, c]); const L = pas - 2 * ac, N = Math.round(seg / n); for (let i = 0; i <= N; i++) o.push([c + ac + (L * i) / N, false, c]); } return o; };
  const ra = (r, [a, plat, c]) => (plat ? Math.min(r, d / Math.cos(a - c)) : r);
  for (let i = 0; i + 1 < mil.length; i++) {
    const [xa, r0] = mil[i], [xb, r1] = mil[i + 1];
    if (xb - xa < 1e-6) { if (r0 !== r1) s.quad(pt(xa, r0, 0), pt(xa, r1, 0), pt(xa, r1, 0.01), pt(xa, r0, 0.01), [Math.sign(r0 - r1), 0, 0]); continue; }
    const t = [0, 1]; if ((r0 - d) * (r1 - d) < 0) t.push((d - r0) / (r1 - r0)); if (r0 !== r1) for (let j = 1; j < 10; j++) t.push(j / 10);
    t.sort((a, b) => a - b);
    const l = Math.hypot(xb - xa, r1 - r0), nx = -(r1 - r0) / l, nr = (xb - xa) / l;
    for (let j = 0; j + 1 < t.length; j++) {
      const X0 = xa + (xb - xa) * t[j], X1 = xa + (xb - xa) * t[j + 1], A = r0 + (r1 - r0) * t[j], B = r0 + (r1 - r0) * t[j + 1], u = noeuds(A), v = noeuds(B);
      for (let q = 0; q + 1 < u.length; q++) {
        if (u[q][1] !== u[q + 1][1]) continue;
        const nn = (e) => (e[1] ? pt(0, 1, e[2]) : pt(nx, nr, e[0]));
        s.quad(pt(X0, ra(A, u[q]), u[q][0]), pt(X1, ra(B, v[q]), v[q][0]), pt(X1, ra(B, v[q + 1]), v[q + 1][0]), pt(X0, ra(A, u[q + 1]), u[q + 1][0]), nn(u[q]), nn(v[q]), nn(v[q + 1]), nn(u[q + 1]));
      }
    }
  }
  for (const [x, r, sg, R] of [[x0, ry(x0, 1), 1, R0], [x1, ry(x1, -1), -1, R1]]) { // parois aux bouts de la zone fraisée
    const u = noeuds(r);
    for (let q = 0; q + 1 < u.length; q++) {
      if (u[q][1] !== u[q + 1][1]) continue;
      const A = ra(r, u[q]), B = ra(r, u[q + 1]);
      if (Math.abs(A - R) + Math.abs(B - R) > 1e-4) s.quad(pt(x, R, u[q][0]), pt(x, A, u[q][0]), pt(x, B, u[q + 1][0]), pt(x, R, u[q + 1][0]), [(A + B) / 2 > R ? -sg : sg, 0, 0]);
    }
  }
  return [...g, s.fin(m)];
}

/** Face annulaire percée (trous borgnes [r, angle, rayon]) en x, normale vers -X, avec les parois des trous. */
function faceTrouee(x, ri, re, trous, prof, m) {
  const sh = new THREE.Shape(); sh.absarc(0, 0, re, 0, TAU);
  for (const [r, a, q] of [[0, 0, ri], ...trous]) { const h = new THREE.Path(); h.absarc(r * Math.sin(a), r * Math.cos(a), q, 0, TAU, true); sh.holes.push(h); }
  const g = new THREE.ShapeGeometry(sh, 32).rotateY(-PI / 2).scale(MM, MM, MM).translate(x * MM, 0, 0); // (u, v) -> (z, y)
  return [maille(g, m), ...trous.map(([r, a, q]) => pose(tour(k([[x + prof, 0], [x + prof, q], [x, q]]), m, { seg: 20 }), [0, r * MM * Math.cos(a), r * MM * Math.sin(a)]))];
}

/** Retire les sommets inutiles des zones plates ou peu courbes d'un maillage (contraction d'arêtes), congés intacts. */
function alleger(pos, nor, idx, { ecart = 0.06, long = 10, pli = 0.985 } = {}) {
  const nv = pos.length / 3, T = [], de = Array.from({ length: nv }, () => []), P = (i) => [pos[i * 3] / MM, pos[i * 3 + 1] / MM, pos[i * 3 + 2] / MM], N = (i) => [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
  for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; t.forEach((v) => de[v].push(T.length)); T.push(t); }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vois = (v) => { const s = new Set(); for (const t of de[v]) for (const w of T[t]) if (w !== v) s.add(w); return s; };
  for (let tour = 0; tour < 7; tour++) {
    let n = 0; const fige = new Uint8Array(nv);
    for (let v = 0; v < nv; v++) {
      if (fige[v] || !de[v].length) continue;
      const vs = vois(v), nV = N(v), pV = P(v);
      if (vs.size !== de[v].length) continue; // bord ouvert
      let best = -1, bc = 1e9;
      for (const u of vs) {
        const pu = P(u), l = Math.hypot(...sub(pu, pV)), nu = N(u);
        if (l > long || dot(nu, nV) < pli) continue;
        const vu = vois(u); let com = 0; for (const w of vs) if (vu.has(w)) com++;
        if (com !== 2) continue;
        let ok = true, c = 0;
        for (const t of de[v]) {
          if (T[t].includes(u)) continue;
          const [a, b, d] = T[t].map((w) => (w === v ? pu : P(w))), e = sub(b, a), g = sub(d, a), x = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], q = Math.hypot(...x);
          const m = Math.max(dot(e, e), dot(g, g), dot(sub(d, b), sub(d, b))), y = x.map((z) => z / (q || 1));
          if (q < m * 0.12 || T[t].some((w) => dot(y, N(w === v ? u : w)) < 0.96)) { ok = false; break; }
          c = Math.max(c, Math.abs(dot(y, sub(pV, a))));
        }
        if (ok && c < ecart && c + l * 0.002 < bc) { bc = c + l * 0.002; best = u; }
      }
      if (best < 0) continue;
      for (const w of vs) fige[w] = 1;
      for (const t of de[v]) { if (T[t].includes(best)) { for (const w of T[t]) if (w !== v) de[w] = de[w].filter((q) => q !== t); T[t] = null; } else { T[t] = T[t].map((w) => (w === v ? best : w)); de[best].push(t); } }
      de[v] = []; n++;
    }
    if (n < nv * 0.004) break;
  }
  return T.filter(Boolean).flat();
}

/** Surface d'une pièce forgée ou coulée donnée par une distance signée f(x, y, z) en mm : filet dual, sommets ramenés sur f = 0. */
function forge(f, [a, b, c], [A, B, C], h, fin) {
  const nx = Math.ceil((A - a) / h), ny = Math.ceil((B - b) / h), nz = Math.ceil((C - c) / h), NX = nx + 1, NY = ny + 1, v = new Float32Array(NX * NY * (nz + 1));
  const id = (i, j, l) => i + NX * (j + NY * l);
  for (let l = 0; l <= nz; l++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[id(i, j, l)] = f(a + i * h, b + j * h, c + l * h);
  const som = new Int32Array(v.length).fill(-1), pos = [], nor = [], idx = [];
  const grad = (p, e) => { const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]; return g.map((q) => q / (2 * e)); };
  const co = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => [q & 1, (q >> 1) & 1, q >> 2]), ar = [];
  for (let p = 0; p < 8; p++) for (const q of [1, 2, 4]) if (!(p & q)) ar.push([p, p | q]);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const w = co.map(([x, y, z]) => v[id(i + x, j + y, l + z)]), neg = w.filter((q) => q < 0).length;
    if (!neg || neg === 8) continue;
    let s = [0, 0, 0], n = 0;
    for (const [p, q] of ar) if (w[p] < 0 !== w[q] < 0) { const t = w[p] / (w[p] - w[q]); for (let e = 0; e < 3; e++) s[e] += co[p][e] + (co[q][e] - co[p][e]) * t; n++; }
    const p = [a + (i + s[0] / n) * h, b + (j + s[1] / n) * h, c + (l + s[2] / n) * h];
    for (let e = 0; e < 4; e++) { const d = f(...p), g = grad(p, 0.02), q = Math.max(0.2, g[0] ** 2 + g[1] ** 2 + g[2] ** 2); for (let z = 0; z < 3; z++) p[z] -= (g[z] * d) / q; }
    const g = grad(p, 0.12), q = Math.hypot(...g) || 1;
    som[id(i, j, l)] = pos.length / 3; pos.push(...p.map((x) => x * MM)); nor.push(...g.map((x) => x / q));
  }
  const face = (p, q, r, t, inv) => { if (p < 0 || q < 0 || r < 0 || t < 0) return; if (inv) idx.push(p, r, q, p, t, r); else idx.push(p, q, r, p, r, t); };
  for (let l = 1; l < nz; l++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const o = v[id(i, j, l)] < 0;
    if (o !== v[id(i + 1, j, l)] < 0) face(som[id(i, j - 1, l - 1)], som[id(i, j, l - 1)], som[id(i, j, l)], som[id(i, j - 1, l)], !o);
    if (o !== v[id(i, j + 1, l)] < 0) face(som[id(i - 1, j, l - 1)], som[id(i - 1, j, l)], som[id(i, j, l)], som[id(i, j, l - 1)], !o);
    if (o !== v[id(i, j, l + 1)] < 0) face(som[id(i - 1, j - 1, l)], som[id(i, j - 1, l)], som[id(i, j, l)], som[id(i - 1, j, l)], !o);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(alleger(pos, nor, idx, fin));
  return g;
}
const geos = new Map();
const forgee = (nom, m, ...a) => { if (!geos.has(nom)) geos.set(nom, forge(...a)); return maille(geos.get(nom).clone(), m, true); };
const smax = (a, b, r) => { const h = Math.max(0, r - Math.abs(a - b)) / r; return Math.max(a, b) + h * h * r * 0.25; };
const smin = (a, b, r) => -smax(-a, -b, r);

/** Roulement à billes de x0 à x1 (bagues chanfreinées) ; etanche : flasques de caoutchouc, sinon billes et cage visibles. */
function roulement(x0, x1, ro, ri, { etanche = true, flasque = 'joint', acier = 'inox', n = 11, rangs = 1, cage = 'teflon' } = {}) {
  const e = ro - ri, a = ri + e * 0.27, b = ro - e * 0.24, L = x1 - x0, g = [bague(x0, x1, ro, b, acier, 0.7), bague(x0, x1, a, ri, acier, 0.7)];
  if (etanche) g.push(corps([[x0 + 0.5, b + 0.1], [x1 - 0.5, b + 0.1]], [[x0 + 0.5, a - 0.1], [x1 - 0.5, a - 0.1]], flasque), torique(x0 + 0.5, (a + b) / 2, 0.5, flasque), torique(x1 - 0.5, (a + b) / 2, 0.5, flasque));
  else for (let q = 0; q < rangs; q++) {
    const xm = x0 + (L * (q + 0.5)) / rangs, rb = Math.min((L / rangs) * 0.36, e * 0.3), rm = (a + b) / 2;
    g.push(bague(xm - rb * 0.25, xm + rb * 0.25, rm + rb * 0.62, rm - rb * 0.62, cage, 0.2));
    g.push(...billes(xm, rm, rb, n, q / 2));
  }
  return fondre(g);
}
const billes = (x, R, r, n, dec = 0) => Array.from({ length: n }, (_, i) => { const t = (TAU * (i + dec)) / n, o = new THREE.Mesh(BILLE, M('poli')); o.scale.setScalar(r * MM); o.position.set(x * MM, R * MM * Math.cos(t), R * MM * Math.sin(t)); return o; });
const BILLE = new THREE.SphereGeometry(1, 14, 9);

/** Anneau d'arrêt à oreilles de x0 à x1 : R rayon côté gorge, l largeur, interne ou externe, ouverture en radians, vers l'angle a. */
function circlip(x0, x1, R, l, { interne = false, ouv = 0.35, a = 0, m = 'noir' } = {}) {
  const s = interne ? -1 : 1, e = (x1 - x0) * MM, sh = new THREE.Shape(), N = 60, pts = [];
  const larg = (t) => l * (0.62 + 0.38 * Math.sin(((t - ouv) / (TAU - 2 * ouv)) * PI));
  for (let i = 0; i <= N; i++) { const t = ouv + ((TAU - 2 * ouv) * i) / N; pts.push([R * Math.sin(t), R * Math.cos(t)]); }
  for (let i = N; i >= 0; i--) { const t = ouv + ((TAU - 2 * ouv) * i) / N, r = R + s * larg(t); pts.push([r * Math.sin(t), r * Math.cos(t)]); }
  sh.setFromPoints(pts.map((p) => new THREE.Vector2(p[0] * MM, p[1] * MM)));
  const o = { depth: e, bevelEnabled: false, curveSegments: 14 }, g = [new THREE.Mesh(new THREE.ExtrudeGeometry(sh, o), M(m))], q = l * 0.55;
  for (const c of [-1, 1]) {
    const t = c * (ouv + (q * 0.4) / R), r = R + s * q * 1.05, or = new THREE.Shape(), h = new THREE.Path();
    or.absarc(r * Math.sin(t) * MM, r * Math.cos(t) * MM, q * MM, 0, TAU); h.absarc(r * Math.sin(t) * MM, r * Math.cos(t) * MM, q * 0.45 * MM, 0, TAU, true); or.holes.push(h);
    const b = new THREE.Mesh(new THREE.ExtrudeGeometry(or, { ...o, depth: e * 0.98 }), M(m)); b.position.z = e * 0.01; g.push(b);
  }
  const G = new THREE.Group(); G.add(...g); G.rotation.y = PI / 2; G.position.x = x0 * MM;
  const T = new THREE.Group(); T.add(G); T.rotation.x = a;
  return fondre(T);
}

/** Prisme six-pans percé, arêtes du bout tombées ; sp surplat. */
const six = (x0, x1, sp, ri, m) => { const g = corps([[x0, sp * 0.49], [x0 + 0.02, sp * 0.49], [x1 - 0.02, sp * 0.49], [x1, sp * 0.49]], [[x0, ri], [x1, ri]], m, { seg: 48 }); return [g, sixPeau(x0, x1, sp, m)]; };
function sixPeau(x0, x1, sp, m) {
  const s = new Faces(), re = sp * 0.49, h = (r) => Math.max(0, r - re) * 0.5774;
  for (let f = 0; f < 6; f++) for (let i = 0; i < 10; i++) {
    const am = (f * PI) / 3, [a, b] = [i, i + 1].map((j) => am - PI / 6 + (j * PI) / 30), [A, B] = [a, b].map((t) => sp / 2 / Math.cos(t - am));
    s.quad(pt(x0 + h(A), A, a), pt(x1 - h(A), A, a), pt(x1 - h(B), B, b), pt(x0 + h(B), B, b), pt(0, 1, am));
    for (const [x, d] of [[x0, 1], [x1, -1]]) s.quad(pt(x, re, a), pt(x + d * h(A), A, a), pt(x + d * h(B), B, b), pt(x, re, b), pt(-d * 0.866, 0.5, (a + b) / 2));
  }
  return s.fin(m);
}
/** Bout mâle JIC 37° de x0 à x0 + L : filet de rayon R, alésage b. */
const jic = (x0, L, R, b, m) => { const p = 0.95, n = x0 + L, r = R - p - 0.6, h = (r - b - 1) / Math.tan(0.646); return [corps([[x0, R - p - 0.7], [x0 + 2.4, R - p - 0.7], [x0 + 3, R - p], [n - h - 0.8, R - p], [n - h, r], [n, b + 1]], [[x0, b], [n, b]], m), fil(x0 + 2.8, n - h - 0.6, R, 2.117, p, { forme: 'v', m })]; };
/** Bout mâle NPT, la pointe en x0, de rayon R au gros bout x1. */
const npt = (x0, x1, R, b, m) => { const p = 1.05, c = 1 / 32, r = (x) => R - (x1 - x) * c - p; return [corps([[x0, r(x0) - 0.8], [x0 + 0.8, r(x0)], [x1, r(x1)]], [[x0, b + 0.6], [x0 + 0.6, b], [x1, b]], m), fil(x0 + 0.6, x1 - 0.6, R - (x1 - x0 - 0.6) * c, 2.209, p, { forme: 'v', cone: c, m })]; };
/** Raccord coudé à 45° à corps six-pans : NPT de -ln à 0 le long de X, sortie JIC tournée vers -Y. */
function coude45({ ln, Rn, sp, a, b, Lj, Rj, al, m }) {
  const c = Math.SQRT1_2, s = new Faces(), d1 = sp / 2, d2 = d1 * 1.105; // hexagone forgé, arêtes tombées
  const dp = (q) => (q % 2 ? d2 : d1), po = Array.from({ length: 12 }, (_, i) => { const u = (i * PI) / 6, a1 = dp(i), a2 = dp(i + 1), q = PI / 6, v = (a2 - a1 * Math.cos(q)) / Math.sin(q); return [a1 * Math.cos(u) - v * Math.sin(u), a1 * Math.sin(u) + v * Math.cos(u)]; });
  const ray = (t) => { let r = 1e9; for (let i = 0; i < 12; i++) { const q = Math.cos(t - (i * PI) / 6); if (q > 0.2) r = Math.min(r, dp(i) / q); } return r; };
  const P0 = po.map(([y, z]) => [1.6, y, z]), Pm = po.map(([y, z]) => [a + (y * c) / (1 + c), y, z]), P1 = po.map(([y, z]) => [a + b * c + y * c, -b * c + y * c, z]);
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12, t = ((i + 1) * PI) / 6, n0 = [0, Math.cos(t), Math.sin(t)], n1 = [Math.cos(t) * c, Math.cos(t) * c, Math.sin(t)];
    s.quad(P0[i], Pm[i], Pm[j], P0[j], n0); s.quad(Pm[i], P1[i], P1[j], Pm[j], n1);
    s.tri([1.6, 0, 0], P0[i], P0[j], [-1, 0, 0]);
  }
  const f1 = [c, -c, 0], o1 = [a + b * c, -b * c, 0], u = [c, c, 0], N = 48; // face de sortie, ouverte sur l'alésage
  const rayons = [...Array.from({ length: N }, (_, i) => (i * TAU) / N), ...po.map(([y, z]) => (Math.atan2(z, y) + TAU) % TAU)].sort((x, y) => x - y); // un rayon par coin : sinon la face les coupe
  for (let q = 0; q < rayons.length; q++) { const h = [q, q + 1].map((e) => { const t = rayons[e % rayons.length], R = ray(t); return [al, R].map((r) => [o1[0] + u[0] * r * Math.cos(t), o1[1] + u[1] * r * Math.cos(t), r * Math.sin(t)]); }); s.quad(h[0][0], h[0][1], h[1][1], h[1][0], f1); }
  const g = new THREE.Group(), out = new THREE.Group();
  out.add(...jic(0, Lj, Rj, al, m), tour(k([[0, al], [-b + 0.1, al]]), m, { seg: 32 }), corps([[-1, sp * 0.47], [1.4, sp * 0.47]], [[-1, al], [1.4, al]], m), corps([[-b - 1, al + 0.3], [-b, al + 0.3]], [[-b - 1, 0.05], [-b, 0.05]], laitonSombre())); // le fond du coude ferme la vue
  out.rotation.z = -PI / 4; out.position.set(o1[0] * MM, o1[1] * MM, 0);
  g.add(s.fin(m), ...npt(-ln, 0, Rn, al, m), corps([[0, Rn - 0.6], [0.4, Rn + 0.3], [1.7, Rn + 0.3]], [[0, al], [1.7, al]], m), out);
  g.userData.hasInterior = true;
  return g;
}
const zerk = (x, r, a, m = 'laiton', q = 0.7) => radial(new THREE.Group().add(sixpans(-1 * q * MM, 3 * q * MM, 7.2 * q * MM, 0, m), tour(k([[3, 3], [5.5, 2.1], [7, 2.1], [8.5, 3.1], [9.8, 2.6], [10.8, 1.2], [10.8, 0]].map((p) => p.map((v) => v * q))), m, { seg: 24 }), tour(k([[-5, 0], [-5, 2.4], [-1, 2.9]].map((p) => p.map((v) => v * q))), m, { seg: 20 })), x * MM, r * MM, a);
const cadre = (seat, top, rFilet, femelle = false) => ({ view: { ...VUE, anchors: { seat: seat * MM, top: top * MM, rFilet: rFilet * MM, femelle } } });

// ------------------------------------------------------------------ P056-057, émerillon peu profond (279 × 76 mm, filet AW femelle, prise 1 po NPT)
function P056(api) {
  const E = eclate(api), J = jauneFonte();
  const anse = forgee('P056', J, (x, y, z) => {
    const Y = Math.abs(y), Z = Math.abs(z), xc = 247.6;
    const W = 34 - ((x - 153) * 3) / 94, bord = x > xc ? Math.hypot(x - xc, y) - 31 : Y - W;
    let plaque = smax(bord, Z - (12.6 - (Math.max(0, x - 153) * 3.2) / 125), 2.4); // branches évasées vers la base
    const fx = Math.max(0, x - 246.7), fy = x > 220 ? Math.hypot(fx, y) - 13.4 : 0, fente = x > 220 ? fy : Math.hypot(Math.max(0, 209.6 - x), Math.max(0, Y - 10.4)) - 3;
    plaque = smax(plaque, -fente, 2.4);
    const q = [Math.abs(x - 170.3) - 36.3 + 8, Y - 26.6 + 8, Z - 27.8 + 8], bloc = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(0, Math.max(...q)) - 8;
    const r = Math.hypot(y, z), collerette = smax(r - 35, Math.abs(x - 146.95) - 6.25, 1.6);
    let d = smin(smax(smin(plaque, bloc, 3.4), 146 - x, 0.8), collerette, 3); // anse, bossage et collerette d'un seul volume, congé au pied
    d = smax(d, r - 35, 1.2); // rien ne dépasse la collerette, dessinée du même diamètre
    d = smax(d, -Math.max(r - 24.9, x - 148), 0.8); // alésage de la cage
    d = smax(d, -Math.max(r - 19.5, x - 172), 0.8); // logement du siège de ressort
    d = Math.max(d, -Math.max(r - 12, x - 193)); // chambre d'eau
    return smax(d, -Math.max(Math.hypot(x - 180, y) - 15.9, 6 - z), 0.8); // prise d'eau, 1 po NPT
  }, [139, -37, -37], [281, 37, 37], 0.92, { ecart: 0.012, long: 14, pli: 0.9992 });
  const bale = fondre(anse,
    corps([[116.5, 30.2], [117.3, 31], [137.4, 31], [138.4, 29.4], [142, 29.4]], [[116.5, 25.2], [117.2, 24.7], [142, 24.7]], J),
    fil(117, 137.6, 32.1, 2.1, 1.1, { forme: 'v' }),
    pose(tourner(fil(12, 27.4, 14.7, 2.209, 1.1, { interne: true, forme: 'v' }), 'z'), [180 * MM, 0, 0]));
  E.part('1', bale);
  const co = coude45({ ln: 22, Rn: 16.7, sp: 35.4, a: 20, b: 16.5, Lj: 18, Rj: 16.67, al: 11.2, m: raccordJaune() }), tour1 = new THREE.Group();
  tour1.add(co); tour1.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0))); tour1.position.set(180 * MM, 0, 34.4 * MM); // sortie vers la tige ; trois filets coniques restent dehors
  E.part('2', fondre(tour1), { suit: '1', dec: [0, 0, 0.055] });
  E.part('3', corps([[163, 19], [163.4, 19.3], [167, 19.3], [167, 18], [171.6, 18], [172, 17.6]], [[163, 13.4], [172, 13.4]], rougeCage()));
  E.part('4', ressort(141 * MM, 163 * MM, 15.9 * MM, 1.2 * MM, 3.6, 'inox'));
  E.part('5', torique(147.1, 26 - 2.4, 1.6), { ordre: 0.1405 });
  E.part('6', corps([[137, 18.8], [137.4, 19.2], [139, 19.2], [139, 17], [141, 17]], [[137, 13], [141, 13]], rougeCage()));
  for (let i = 0; i < 3; i++) E.part('7', bague(113 + i * 8 + 0.1, 121 + i * 8 - 0.1, 19.2, 12.8, graphite(), 0.7), { ordre: 0.125 + i * 0.001 });
  E.part('8', corps([[97, 29.8], [97.6, 30.5], [115.8, 30.5], [116.4, 29.9], [116.4, 24.5], [144.9, 24.5], [144.9, 22], [147.2, 22]], [[97, 21], [107.5, 20.6], [107.5, 13.2], [113, 13.2], [113, 19.3], [145.5, 19.3], [147.2, 20.6]], rougeCage()), { ordre: 0.105 });
  E.part('9', fondre(corps([[42, 12.4], [43, 13.2], [68, 13.2], [69, 14], [70.5, 14.95], [96, 14.95]], [[42, 9.4], [43, 8.6], [96, 8.6]], 'noir'), six(96, 105.5, 33, 8.6, 'noir'),
    corps([[105.5, 12.7], [152, 12.7], [152.4, 11.8], [154.6, 11.8], [155, 12.7], [158.4, 12.7], [159.4, 11.6]], [[105.5, 8.6], [158.4, 8.6], [159.4, 9.6]], 'noir'), fil(43, 68, 14.2, 2.1, 1, { forme: 'v' })), { rang: 'B', ordre: 0.2 });
  E.part('10', roulement(80, 96, 31, 15), { rang: 'B' });
  E.part('11', torique(77.6, 15.3, 1.3), { rang: 'B' });
  E.part('12', fondre(corps([[0, 19.4], [1.8, 20.4], [79, 20.4], [79.8, 19.6]], [[0, 18.6], [0.8, 17.6], [30, 16.6], [33, 14], [37, 11], [40, 11], [40, 14.2], [75.6, 14.2], [75.6, 16.6], [79.8, 16.6]], 'noir'),
    fil(1.2, 29, 16.4, 8.47, 1.15, { interne: true, cone: -1 / 28 }), fil(43, 74, 13.2, 2.1, 1, { interne: true, forme: 'v' })), { rang: 'B', ordre: 0.05 });
  E.part('13', fondre(corps([[66.4, 31.8], [73, 38], [127, 38], [138.6, 35]], [[66.4, 24.7], [73.4, 24.7], [73.4, 26], [80, 26], [80, 31.05], [113, 31.05], [114.5, 32.3], [137.4, 32.3], [138.6, 33.2]], 'noir', { seg: 96, vif: 0.99 }),
    fil(115.5, 137.6, 31.2, 2.1, 1.05, { interne: true, forme: 'v' })), { rang: 'B', ordre: 0.03 });
  E.part('14', zerk(113, 36.2, PI / 2), { suit: '13', dec: [0, 0, 0.03] });
  E.part('15', corps([[66.6, 24], [67.2, 24.6], [73.2, 24.6]], [[66.6, 21.6], [68, 20.6], [70, 21.6], [73.2, 22.6]], 'joint'), { rang: 'B', ordre: 0.01 });
  E.poser(['A', 'B']);
  return cadre(0, 279, 16.4, true);
}

// ------------------------------------------------------------------ P058-059, émerillon profond (296,8 × 98,5 mm, alésage 30, filet BW femelle, JIC 20)
function P058(api) {
  const E = eclate(api), J = jauneFonte(), R = 49.25, xp = 202.5;
  const tete = forgee('P058', J, (x, y, z) => {
    const Y = Math.abs(y), Z = Math.abs(z), xc = 249.3;
    const t = Math.min(1, Math.max(0, (x - 218) / 8)), W = 47.5 + (1 - t * t * (3 - 2 * t)) * 3;
    const bord = x > xc ? Math.hypot(x - xc, y) - 47.5 : Y - W, plat = (Z - smax(18, 18 + (222 - x) * 0.4735, 0.8)) * 0.904;
    let d = smax(smax(Math.hypot(y, z) - R, bord, 2), plat, 1.3);
    d = smin(d, smax(Math.hypot(x - xp, z) - 27, Math.abs(y - 41.2) - 7.2, 2.4), 3.5); // bossage de la prise d'eau
    const u = x > 247.5 ? Math.abs(Math.hypot(x - 247.5, y) - 33.4) : x > 230 ? Math.abs(Y - 33.4) : Math.hypot(x - 230, Y - 33.4);
    d = smax(d, -smax(u - 5.6, 15.8 - Z, 2), 1.8); // gorge en U autour de l'œil
    d = smax(d, -(Math.hypot(x - 247.5, y) - 18.9), 2.6);
    const r = Math.hypot(y, z);
    d = Math.max(d, -Math.max(r - 26, x - 185), -Math.max(r - 15.5, x - 216 + 0.35 * r)); // logement du ressort, chambre d'eau
    return Math.max(d, -Math.max(Math.hypot(x - xp, z) - 20, 8 - y), -smax(Math.hypot(x - xp, z) - 22.6, 46.6 - y, 0.6));
  }, [147.5, -51, -51], [298.2, 51, 51], 1.6);
  tete.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < 0.1505) p.setX(i, 0.1495); } });
  E.part('1', fondre(tete,
    corps([[98.6, 48.4], [99.5, R], [149.6, R]], [[98.6, 46.6], [99.6, 45.9], [128, 45.9], [128.4, 44.2], [133.6, 44.2], [133.6, 38.3], [149.6, 38.3]].slice(0), J, { seg: 84 }),
    corps([[149.6, 38.4], [163, 38.4]], [[149.6, 38.3], [163, 38.3]], J), corps([[162.8, 38.4], [163.2, 38.4]], [[162.8, 25.8], [163.2, 25.8]], J),
    fil(100, 127, 44.9, 2.1, 1, { interne: true, seg: 48, forme: 'v' }), pose(tourner(fil(14, 45.6, 19, 2.209, 1.1, { interne: true, forme: 'v' }), 'y'), [xp * MM, 0, 0])));
  const co = coude45({ ln: 17, Rn: 20.8, sp: 44.4, a: 24, b: 21, Lj: 22, Rj: 20.6, al: 14.5, m: raccordJaune() }), g2 = new THREE.Group();
  g2.add(co); g2.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1))); g2.position.set(xp * MM, 46.7 * MM, 0);
  E.part('2', fondre(g2), { suit: '1', dec: [0, 0.045, 0] });
  E.part('3', ressort(161 * MM, 185 * MM, 22.8 * MM, 1.5 * MM, 3.2, 'inox'));
  E.part('4', torique(145.2, 29.845 + 2.665, 2.665), { ordre: 0.165 });
  E.part('5', corps([[157, 25], [157.5, 25.5], [159, 25.5], [159, 24], [161, 24]], [[157, 18.6], [161, 18.6]], rougeCage()));
  for (let i = 0; i < 3; i++) E.part('6', bague(136 + i * 7 + 0.1, 143 + i * 7 - 0.1, 25.5, 18.3, graphite(), 0.6));
  E.part('7', corps([[124.4, 39.4], [125, 39.9], [128.2, 39.9], [128.2, 43.1], [128.7, 43.6], [132.8, 43.6], [133.4, 43], [133.4, 35.6], [142, 30], [148.5, 30], [150, 37.4], [151, 38.1], [158, 38.1], [159.4, 36.8]], [[124.4, 23.5], [131.5, 23.5], [131.5, 18.6], [136, 18.6], [136, 25.7], [156, 25.7], [159.4, 27.4]], rougeCage()), { ordre: 0.13 });
  E.part('8', circlip(124.5, 126.2, 18.4, 3.6, { ouv: 0.3, a: PI, m: 'acier' }), { ordre: 0.12 });
  E.part('9', roulement(94, 124.2, 40, 20, { etanche: false, n: 11, rangs: 2 }), { rang: 'B' });
  E.part('10', fondre(corps([[0, 24.2], [1, 25], [15, 25], [16, 24.3], [58, 24.3], [59, 24.95], [82, 24.95], [82, 33.2], [83, 34], [85, 34], [93.4, 25.5], [94, 25.5], [94, 19.98], [124.3, 19.98], [124.3, 18.4], [126.4, 18.4], [126.4, 19.6], [127, 19.6], [128, 18.2], [176.6, 18.2], [178, 16.8]], [[0, 22.6], [0.8, 22], [40, 20.8], [46, 15], [176.6, 15], [178, 16]], 'noir'),
    fil(1, 38, 20.8, 8.47, 1.2, { interne: true, seg: 48, cone: -1 / 32 })), { rang: 'B', ordre: 0.085 });
  E.part('11', fondre(bague(60, 67.6, 39, 25.1, 'inox', 0.8), bague(74.4, 82, 38.8, 25, 'inox', 0.8), bague(70, 72, 36.6, 27, 'laiton', 0.2), billes(71, 31.8, 4.3, 15)), { rang: 'B' });
  E.part('12', torique(54, 26.1, 1.25), { rang: 'B' });
  const vis3 = [0, 1, 2].map((i) => [34, PI / 6 + (i * TAU) / 3, 3.25]);
  E.part('13', fondre(tour(k([[47.1, 42.5], [56.8, 48.9], [57.6, R], [97.4, R], [98.4, 48.4], [98.4, 43.9], [126.6, 43.9], [128, 42.6], [128, 40.6], [127.5, 40.1], [60, 40.1], [60, 25.3], [55.6, 25.3], [55.6, 27.4], [52.4, 27.4], [52.4, 25.3], [47.1, 25.3]]), 'noir', { seg: 84 }), faceTrouee(47.1, 25.3, 42.5, vis3, 12.6, 'noir'), fil(100, 126.8, 44.8, 2.1, 0.9, { forme: 'v', seg: 48 })), { rang: 'B', ordre: 0.04 }).userData.hasInterior = true;
  E.part('14', pose(zerk(0, 0, 0), [52.2 * MM, 45.4 * MM * Math.cos(PI / 2 - 0.5), 45.4 * MM * Math.sin(PI / 2 - 0.5)], [PI / 2 - 0.5, 0, 0]), { suit: '13', dec: [-0.012, 0.008, 0.028] });
  for (const [r, a] of vis3) E.part('15', pose(fondre(corps([[47.4, 1.75], [47.9, 2.7], [59, 2.7], [59.5, 2.1]], [[47.4, 1.55], [51, 1.55], [51, 0.02], [59.5, 0.02]], 'noir', { seg: 24 }), fil(47.9, 59, 3.15, 1.27, 0.45, { forme: 'v', m: 'noir', seg: 14 })), [0, r * MM * Math.cos(a), r * MM * Math.sin(a)]), { suit: '13', dec: [-0.03, 0, 0] });
  E.poser(['A', 'B']);
  return cadre(0, 296.8, 20.8, true);
}

// ------------------------------------------------------------------ P097, émerillon AWJ téflon et céramique (190,5 mm, axe 26,9 percé 15,8)
function P097(api) {
  const E = eclate(api), U = 'usine';
  E.part('1', fondre(corps([[140.5, 22.2], [141.6, 23.1], [154.6, 23.1], [155.6, 22.4], [155.6, 26.4], [156.6, 27.4], [173.5, 27.4], [174.5, 26.4], [174.5, 17.8], [189.3, 17.8], [190.5, 16.6]], [[140.5, 14.6], [141.4, 13.7], [152, 13.7], [154, 9.5], [170, 9.5], [173, 11.9], [189.3, 12.7], [190.5, 13.6]], U), fil(141.6, 154.8, 24.2, 2.1, 1.1, { forme: 'v' }), fil(173.4, 189.45, 11.4, 1.814, 1, { interne: true, forme: 'v', cone: 1 / 32 })));
  E.part('2', fondre(corps([[49, 29], [50.2, 30.6], [154.3, 30.6], [155.5, 29.4]], [[49, 26.9], [49.8, 26.15], [63, 26.15], [63, 27.5], [65, 27.5], [65, 26.02], [96, 26.02], [96, 20], [102, 20], [102, 22.5], [139, 22.5], [140, 24.3], [154.6, 24.3], [155.5, 25.2]], U, { seg: 84 }), fil(141, 154.8, 23.2, 2.1, 1.05, { interne: true, forme: 'v' })), { ordre: 0.15 });
  for (const x of [102, 138.5]) E.part('3', bague(x + 0.05, x + 1.95, 22.3, 13.8, 'noir', 0.2));
  for (let i = 0; i < 3; i++) { // garnitures tressées fendues en biais
    const x = 104 + i * 11.5, t = i * 2.1 + 1.2, g = [bague(x + 0.1, x + 11.4, 22.2, 13.6, 'teflon', 0.8)], s = new Faces();
    for (let q = 0; q < 8; q++) { const u = (q) => pt(x + 0.8 + (q * 9.9) / 8, 22.24, t + (q - 4) * 0.055), a = u(q), b = u(q + 1), d = (p) => [p[0] + 0.35, p[1], p[2]]; s.quad(a, b, d(b), d(a), pt(0, 1, t)); }
    g.push(s.fin('noirClapet')); E.part('4', fondre(g));
  }
  E.part('5', circlip(96.7, 98.3, 12.6, 4.2, { a: PI / 2 }), { rang: 'A' });
  for (const x of [66, 81]) E.part('6', roulement(x, x + 15, 26, 13.45, { acier: 'acierFonce' }), { rang: 'B' });
  E.part('7', circlip(63.2, 64.8, 27.3, 4.6, { interne: true, ouv: 0.5, a: PI / 2 }), { rang: 'B' });
  const e1 = [[0, 12.6], [2.8, 14.6], [38, 15.3], [40, 15.3], [40, 25.1], [40.8, 25.9], [57.2, 25.9], [58, 25.1], [58, 14.6], [66, 14.6], [66, 13.43], [96.6, 13.43], [96.6, 12.7], [98.4, 12.7], [98.4, 13.43], [106, 13.43]], i1 = [[0, 8.8], [0.9, 7.9], [106, 7.9]];
  E.part('8', fondre(corpsPlats(e1, i1, { x0: 40, x1: 58, d: 22.5 }, 'inox'), corps([[106, 13.45], [143.4, 13.45]], [[106, 7.9], [143.4, 7.9]], 'noirClapet'), corps([[143.4, 13.43], [146, 13.43], [148.6, 11]], [[143.4, 7.9], [147.6, 7.9], [148.6, 8.9]], 'inox'),
    fil(2.2, 38.4, 15.5, 6.35, 1.35, { cone: 1 / 32, m: 'inox' })), { rang: 'B', ordre: 0.03 });
  E.poser(['A', 'B']);
  return cadre(40, 190.5, 16.6);
}

// ------------------------------------------------------------------ P098, émerillon Pro 18+ (147 mm de la portée au haut du boîtier, alésage 18, JIC 12)
function P098(api) {
  const E = eclate(api), I = 'inox';
  E.part('1', fondre(npt(165, 180.4, 13.4, 8.2, I), six(180.4, 191.4, 31.8, 8.2, I), jic(191.4, 21.6, 13.5, 8.2, I)));
  E.part('2', fondre(corpsPlats([[70, 29.6], [71, 30.6], [100, 30.6], [101, 31], [112.6, 31], [129, 21], [179.2, 21], [180, 20.2]], [[70, 26.6], [70.6, 26.05], [100, 26.05], [100, 19.6], [113.6, 19.6], [113.6, 13.6], [162, 13.6], [164.5, 12.3], [179.2, 12.9], [180, 13.8]], { x0: 107, x1: 126, d: 25.4 }, I, { seg: 80 }), fil(72, 99.6, 31.05, 2, 0.45, { forme: 'v', m: I }), fil(165, 179.2, 11.7, 1.814, 0.9, { interne: true, forme: 'v', cone: 1 / 32, m: I })), { ordre: 0.15 });
  E.part('3', fondre(bague(112.2, 158, 13.4, 9, I, 0.5), bague(158, 161.6, 13.3, 9.4, 'joint', 0.5)), { ordre: 0.11 });
  E.part('4', fondre(corps([[38, 11.6], [39, 12.3], [58, 12.3], [58, 11.9], [59.6, 11.9], [59.6, 12.95], [100, 12.95]], [[38, 9.8], [38.8, 9], [100, 9]], I), six(100, 111, 30, 9, I), bague(111, 112.1, 13.6, 9, 'carbure', 0.2), fil(39, 58, 13, 1.5, 0.7, { forme: 'v', m: I })), { ordre: 0.105 });
  for (const x of [70, 85]) E.part('5', roulement(x + 0.05, x + 14.95, 26, 13));
  E.part('6', fondre(corpsPlats([[57.999, 23.6], [58, 23.6], [58, 32.4], [60, 34.5], [104, 34.5], [106, 32.2]], [[58, 23.6], [58.8, 22.4], [69.6, 22.4], [69.6, 30.8], [71, 31.65], [105, 31.65], [106, 32]], { x0: 58, x1: 69, d: 29.5 }, I, { seg: 80 }), fil(73, 103, 31.12, 2, 0.5, { interne: true, forme: 'v', m: I })), { ordre: 0.0645 });
  E.part('7', fondre(corps([[0, 14], [2.4, 15.8], [32.4, 16.75], [33, 16.75], [33, 23.6], [33.8, 24.4], [38.2, 24.4], [39, 23.6], [39, 21.6], [56.6, 21.6], [57.6, 20.6], [57.6, 19.4], [61, 19.4], [61, 21.4], [63, 21.4], [66.2, 16], [70, 16]], [[0, 9.9], [0.9, 9], [36, 9], [37.4, 12.4], [60, 12.4], [60.6, 13], [70, 13]], I),
    fil(2, 32.4, 17.2, 4.23, 1.4, { cone: 1 / 32, m: 'acierFonce' }), torique(59.3, 20.3, 1.1, 'joint')), { ordre: 0.02 });
  E.poser(['A']);
  return cadre(33, 213, 17.2);
}

// ------------------------------------------------------------------ P099, émerillon Pro 25+ (raccord JIC 16, passage 25)
function P099(api) {
  const E = eclate(api), I = 'inox';
  E.part('1', fondre(npt(189, 211.4, 20.6, 12.5, I), six(211.4, 225, 44.4, 11, I), corps([[211, 13], [212, 13]], [[211, 11], [212, 11]], I), jic(225, 21, 16.67, 11, I)));
  E.part('2', fondre(corps([[106, 34.6], [107, 35.3], [135, 35.3], [135, 37], [135.6, 37.6], [150, 37.6], [158, 28.8], [161, 26.4], [165, 26.4], [165, 24.4], [210, 24.4], [211, 23.4]], [[106, 31.6], [106.6, 31.05], [131, 31.05], [131, 25.6], [145.6, 25.6], [145.6, 17.2], [183, 17.2], [187, 19], [210, 19.8], [211, 20.8]], I, { seg: 80 }), fil(108, 134.4, 35.9, 2, 0.6, { forme: 'v', m: I }), fil(188, 210.4, 18.5, 2.209, 1, { interne: true, forme: 'v', cone: 1 / 32, m: I })), { ordre: 0.18 });
  E.part('3', fondre(bague(143.8, 160, 17, 12.5, 'carbure', 0.6), bague(160, 184, 17, 12.5, 'noirClapet', 0.8)), { ordre: 0.14 });
  E.part('4', fondre(corps([[66, 15.4], [67, 16.2], [86, 16.2], [86, 15.6], [88, 15.6], [88, 17.45], [131, 17.45]], [[66, 13.3], [66.8, 12.5], [131, 12.5]], 'acier'), six(131, 142.4, 42, 12.5, 'acier'), bague(142.4, 143.6, 17, 12.5, 'carbure', 0.2), fil(67, 86, 17, 1.5, 0.8, { forme: 'v', m: 'acier' })), { ordre: 0.135 });
  for (const x of [103, 117]) E.part('5', roulement(x + 0.05, x + 13.95, 31, 17.5, { flasque: 'teflon' }));
  E.part('6', fondre(corps([[95, 36.4], [96.6, 38], [133.4, 38], [134.8, 36.8]], [[95, 22.8], [96.2, 21.3], [102.8, 21.3], [102.8, 30], [105, 36.55], [134, 36.55], [134.8, 36.7]], I, { seg: 80 }), fil(108, 133.8, 35.98, 2, 0.55, { interne: true, forme: 'v', m: I })), { ordre: 0.0965 });
  E.part('7', fondre(corps([[0, 40.7], [1.4, 42.1], [24.6, 42.67], [26, 42.67], [26, 56], [27.2, 57.2], [54.8, 57.2], [56, 56], [56, 27], [83, 27], [83, 26.5], [84, 26.5], [84, 27], [91, 27], [95.6, 20.8], [103, 20.8]], [[0, 24], [2, 20], [14, 12.5], [64, 12.5], [65, 16.3], [88, 16.3], [89, 17.5], [102, 17.5], [103, 18.4]], I, { seg: 84 }),
    fil(2, 24.6, 43.5, 6.35, 1.4, { cone: 1 / 40, m: I })), { ordre: 0.02 });
  E.poser(['A']);
  return cadre(26, 246, 43.5);
}

// ------------------------------------------------------------------ P100-101, presse-étoupe standard (coupe p. 101, réduction dessinée en N)
function P100(api) {
  const E = eclate(api), A = grisMoyen(), xp = 96.6;
  E.part('1', corps([[187.5, 16.4], [188.1, 17], [191.6, 17], [192.4, 16.2], [192.4, 12.2], [195.6, 10.7], [213.4, 7.7], [214, 7]], [[187.5, 4], [188.6, 2.9], [212.4, 2.9], [214, 4.2]], A));
  E.part('2', fondre(corps([[157, 23.4], [158, 24.4], [194.6, 24.4], [195.6, 23.4]], [[157, 19.2], [157.9, 18.4], [184, 18.4], [184, 17.3], [192.6, 17.3], [192.6, 12.6], [195.6, 11.1]], A, { seg: 80 }), fil(158, 178, 17.25, 3, 1.1, { interne: true, m: grisFilet() })));
  E.part('3', corps([[151.5, 12.8], [152, 13.25], [186.8, 13.25], [187.4, 12.7]], [[151.5, 2.8], [161, 2.8], [168, 10], [186.4, 10], [187.4, 10.8]], A));
  for (let i = 0; i < 3; i++) E.part('4', bague(126.3 + i * 8.4 + 0.05, 134.7 + i * 8.4 - 0.05, 13.3, 2.75, garnitureJaune(), 0.4));
  E.part('5', corps([[116.2, 12.8], [116.6, 13.25], [119.1, 13.25], [119.1, 10.9], [122.6, 10.9], [122.6, 13.25], [125.8, 13.25], [126.2, 12.8]], [[116.2, 5.4], [118.6, 2.9], [126.2, 2.9]], A));
  E.part('6', torique(120.85, 12.05, 1.5, 'jauneJoint'));
  const ext = k([[-8.9, 13], [-7.9, 14], [-3.5, 14], [-3.5, 13.1], [-1.6, 13.1], [-1.6, 14], [1.6, 14], [1.6, 12.4], [4.8, 12.4], [4.8, 14.05], [66, 14.05], [66, 24.3], [72.4, 24.3], [77.6, 19.2], [139, 19.2], [144.2, 24.3], [149, 24.3], [149, 17], [175.6, 17], [176.4, 16.9], [185.7, 16.9], [186.5, 16.1]]);
  const int = k([[-8.9, 11.2], [-8, 10.3], [107, 10.3], [110, 7.7], [116, 7.7], [116, 13.4], [185.7, 13.4], [186.5, 14]]);
  E.part('7', fondre(perce(ext, int, [trou(xp * MM, 0, 13.4 * MM, 19.2 * MM, 40)], A, { seg: 80 }), doublure(77.6, 139, 19.23, A), filRond(150, 175.8, 18.2, 3, 1.15, { m: grisFilet(), n: 10 }), conge(xp, 16.9, 19.2, 3, 19.3, A),
    pose(tourner(corps([[9, 16.9], [18.9, 16.9], [19.4, 16.4]], [[9, 13.2], [19.4, 13.2]], A), 'y'), [xp * MM, 0, 0]), pose(tourner(fil(10, 19.2, 12.2, 1.814, 1, { interne: true, forme: 'v', m: A }), 'y'), [xp * MM, 0, 0])));
  const nip = fondre(corps([[9.6, 11.3], [10.8, 12.4], [19, 12.4], [19.8, 11.6], [22, 11.6], [22, 15], [24, 15]], [[9.6, 9.8], [11, 8.6], [24, 8.6]], A), six(23, 33, 32, 8.6, A), corps([[33, 14.8], [34.6, 14.8], [34.6, 11.4], [38, 11.4], [39, 12.4], [50.4, 12.4], [51.7, 11.2]], [[33, 8.6], [47.6, 8.6], [51.7, 11]], A), fil(10.8, 19, 13.2, 1.814, 0.85, { forme: 'v', m: A }), fil(39, 50.4, 13.2, 1.814, 0.85, { forme: 'v', m: A }));
  E.part('8', pose(tourner(nip, 'y'), [xp * MM, 0, 0]), { suit: '7', dec: [0, 0.075, 0] });
  E.part('9', pose(tourner(fondre(bague(19.4, 21.9, 17.4, 14.8, A, 0.3), corps([[19.7, 14.9], [21.6, 14.9]], [[19.7, 13.3], [21.6, 13.3]], 'joint')), 'y'), [xp * MM, 0, 0]), { suit: '7', dec: [0, 0.04, 0] });
  E.part('10', zerk(55, 34.9, PI / 2, 'usine', 0.8), { suit: '11', dec: [0, 0, 0.035] });
  E.part('11', fondre(corps([[0, 30.6], [1, 31.7], [4.6, 31.7], [5.6, 31.6], [42, 32], [43.5, 32], [43.5, 34.7], [44.5, 35.7], [65, 35.7], [66, 34.7]], [[0, 15], [0.9, 14.1], [65, 14.1], [66, 15.1]], A, { seg: 84 }), filRond(5, 43.2, 33.4, 7.7, 1.75, { entrees: 3, cone: 0.2 / 38, m: grisFilet(), seg: 84, n: 22, raide: 3.6 })));
  E.part('12', torique(3.2, 12.95, 1.15, 'jauneJoint'), { ordre: 0.0 });
  E.part('13', bague(-1.55, -0.05, 17, 14.1, A, 0.2), { ordre: -0.02 });
  E.part('14', circlip(-3.4, -1.7, 13.1, 3.9, { ouv: 0.16, a: 0, m: grisFilet() }), { ordre: -0.03 });
  E.poser(['A']);
  return cadre(43.5, 214, 33.6);
}

// ------------------------------------------------------------------ P102-103, presse-étoupe rotatif RPT (trou de l'écrou 16 mm ; réduction dessinée en N)
function P102(api) {
  const E = eclate(api), I = 'inox', xp = 195, R = 29.7, dem = 14.7;
  E.part('1', fondre(six(311, 322.4, 54, 8, 'usine'), corps([[259, 19.4], [260, 20.3], [306, 20.3], [307, 19.4], [310, 19.4], [310, 24], [311.2, 24]], [[259, 9.4], [260.4, 8], [311.2, 8]], 'acierFonce'), fil(259.8, 306.4, 21.5, 2.1, 1.15, { forme: 'v', m: 'acierFonce' })));
  for (let i = 0; i < 2; i++) E.part('2', bague(215.8 + i * 21.6 + 0.05, 237.4 + i * 21.6 - 0.05, 20.4, 3, garnitureBeige(), 0.6));
  E.part('3', bague(210.6, 215.7, 20.4, 8.2, 'usine', 0.5));
  const s0 = R * Math.asin(dem / R), fen = [], z0 = Math.sqrt(R * R - dem * dem);
  for (const [sx, sg] of [[1, 1], [-1, -1]]) for (let i = 0; i <= 10; i++) { const u = sg * (1 - i / 5); fen.push([(xp + sx * (16.5 + 2.6 * (1 - u * u))) * MM, s0 * u * MM]); }
  const pav = new THREE.Shape(fen.map(([x, s]) => new THREE.Vector2(x, R * MM * Math.sin(s / (R * MM))))), tr = new THREE.Path(); tr.absarc(xp * MM, 0, 13.2 * MM, 0, TAU, true); pav.holes.push(tr);
  const e4 = k([[65.7, 17.4], [66.7, 18.3], [94, 18.3], [95, 19.4], [172.3, 19.4], [172.3, 28.9], [173.1, R], [277, R], [279, 27.8]]), i4 = k([[65.7, 13.4], [66.6, 12.5], [210.5, 12.5], [210.5, 20.6], [258, 20.6], [259, 21.6], [278, 21.6], [279, 22.4]]);
  E.part('4', fondre(perce(e4, i4, [decoupe(fen, PI / 2, R * MM), decoupe([[60, -2.6], [92.4, -2.6], [94.2, -1.8], [95, 0], [94.2, 1.8], [92.4, 2.6], [60, 2.6]].map((p) => p.map((v) => v * MM)), PI / 2, 19.4 * MM)], I, { seg: 84 }),
    maille(new THREE.ShapeGeometry(pav, 40).translate(0, 0, z0 * MM), I), pose(tourner(corps([[11.6, 13.3], [z0 - 0.02, 13.3]], [[11.6, 13.2], [z0 - 0.02, 13.2]], I), 'z'), [xp * MM, 0, 0]), pose(tourner(fil(12, z0 - 0.4, 12.2, 1.814, 1, { interne: true, forme: 'v', m: 'acier' }), 'z'), [xp * MM, 0, 0]),
    fil(259.4, 278, 20.5, 2.1, 1.05, { interne: true, forme: 'v', m: 'acier' })), { ordre: 0.19 });
  E.part('5', torique(165.4, 20.9, 1.6), { ordre: 0.168 });
  E.part('6', zerk(150, 32.6, 0, 'noir', 1), { suit: '7', dec: [0, 0.03, 0] });
  E.part('7', fondre(perce(k([[93.6, 29.5], [94.4, 30.3], [96.4, 30.3], [96.4, 27.6], [100.6, 27.6], [100.6, 30.3], [111, 30.3], [111, 31], [128.6, 31], [128.6, 34], [129.4, 34.8], [170.8, 34.8], [171.8, 33.8]]), k([[93.6, 20.4], [94.6, 19.6], [163.6, 19.6], [163.6, 22.6], [167.2, 22.6], [167.2, 19.6], [170.8, 19.6], [171.8, 20.6]]), [trou(150 * MM, 0, 4.6 * MM, 34.8 * MM)], I, { seg: 84 }), fil(112, 127.6, 32.3, 5.08, 1.25, { m: I }), radial(corps([[-8, 4.7], [-2.4, 4.7]], [[-8, 0.1], [-2.4, 0.1]], 'acier', { seg: 24 }), 150 * MM, 34.8 * MM, 0)));
  E.part('8', torique(98.5, 29.15, 1.5));
  E.part('9', bague(88.1, 93.5, 28.2, 19.6, 'laiton', 0.5));
  const cran = (R0, n, w, d, ri, e, m, bis, languette = false) => { // écrou à encoches, rondelle à languettes
    const p = [], N = 14; for (let i = 0; i < n; i++) { const c = (i * TAU) / n, h = Math.asin(w / 2 / R0); p.push([R0 * Math.cos(c - h), R0 * Math.sin(c - h)], [(R0 - d) * Math.cos(c) + (w / 2) * Math.sin(c), (R0 - d) * Math.sin(c) - (w / 2) * Math.cos(c)], [(R0 - d) * Math.cos(c) - (w / 2) * Math.sin(c), (R0 - d) * Math.sin(c) + (w / 2) * Math.cos(c)]); for (let j = 0; j <= N; j++) { const a = c + h + ((TAU / n - 2 * h) * j) / N; p.push([R0 * Math.cos(a), R0 * Math.sin(a)]); } }
    const sh = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * MM, y * MM))), h = new THREE.Path();
    if (languette) { const a = Math.asin(2.3 / ri); h.absarc(0, 0, ri * MM, PI + a, PI - a + TAU, false); h.lineTo(-(ri - 2.4) * MM, 2.3 * MM); h.lineTo(-(ri - 2.4) * MM, -2.3 * MM); } else h.absarc(0, 0, ri * MM, 0, TAU, true);
    sh.holes.push(h);
    const g = S.facesPlanes(new THREE.ExtrudeGeometry(sh, { depth: (e - 2 * bis) * MM, bevelEnabled: bis > 0, bevelSize: bis * MM, bevelThickness: bis * MM, bevelOffset: -bis * MM, bevelSegments: 1, curveSegments: 40 })).translate(0, 0, bis * MM).rotateY(PI / 2).rotateX(PI);
    return maille(g, m);
  };
  for (const x of [79.1, 68.7]) E.part('10', fondre(pose(cran(27, 4, 6, 3, 19.3, 8.8, 'acier', 1), [x * MM, 0, 0]), fil(x + 1, x + 7.8, 18.4, 1.5, 0.8, { interne: true, forme: 'v', m: 'acier' })));
  E.part('11', pose(cran(28.6, 12, 4, 1.9, 19.55, 1.2, 'acierFonce', 0, true), [77.7 * MM, 0, 0]));
  E.part('12', fondre(corps([[0, 24.8], [1.4, 25.5], [36, 26.6], [37.6, 26.6], [37.6, 27.8], [44, 34], [45, 34.8], [127.6, 34.8], [128.5, 34]], [[0, 20], [1, 19], [45, 19], [58, 30.6], [109, 30.6], [111, 32.4], [127.4, 32.4], [128.5, 33.4]], peintNoir(), { seg: 84 }), fil(1.2, 37, 26.9, 6.35, 1.4, { cone: 1 / 32, m: 'noir' }), fil(112, 127.4, 31.1, 5.08, 1.2, { interne: true, m: 'noir' })));
  E.poser(['A']);
  return cadre(37.6, 322.4, 28);
}

export default { P056, P058, P097, P098, P099, P100, P102 };
