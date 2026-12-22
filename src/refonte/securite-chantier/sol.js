// Ce qui se pose au sol : cône rouge, casings de collet, couvercle de trou, couvercle de monterie.
import * as THREE from 'three';
import { Lot, M, RAD, V, arc, arrondi, boite, bruit, fbm, hasard, matiere, metal, plast, rampe, rect, rond, surface, tole, tour, tuyau } from '../_racks/securite.js';

const mel = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const BOUE = [103, 100, 95];

// ------------------------------------------------------------------ cône

export function cone() {
  const o = new Lot(), h = 18, b = 10.5, eb = 0.8, r0 = 4.35, r1 = 1.05, e = 0.13, y0 = eb;
  const m = surface('cone-rouge', 0xcf2a1c, 1024, (u, v) => {
    // Plastique rouge : boue sur le bas, traces de frottement claires, éclaboussures.
    const f = fbm(u * 10, v * 8, 5), g = bruit(u * 150, v * 200), bas = rampe(0.42, 0.02, v + (f - 0.5) * 0.5), pt = rampe(0.86, 0.94, bruit(u * 90 + 3, v * 100)) * rampe(0.75, 0.25, v);
    const ray = (1 - rampe(0, 0.018, Math.abs(bruit(u * 22 + v * 3, v * 9) - 0.5))) * rampe(0.55, 0.68, fbm(u * 8 + 5, v * 8, 3)), s = Math.min(0.94, 0.98 * bas * (0.55 + 0.6 * f) + 0.6 * pt + 0.05 * g);
    let c = [184 + 12 * f, 30 + 8 * f, 24]; c = mel(c, [226, 120, 104], 0.5 * ray); c = mel(c, BOUE, s); return [...c, 0.5 + 0.2 * s * g, 0.4 + 0.5 * s];
  }, { bumpScale: 0.6 });
  // Paroi de 1/8 po, ourlet du haut, évasement moulé dans la base.
  const g = tour([[r0 + 0.95, y0 - 0.1], [r0 + 0.95, y0 + 0.02], [r0 + 0.85, y0 + 0.13], [r0 + 0.4, y0 + 0.2], [r0, y0 + 0.65], [r1 + 0.02, h - 0.35], [r1 + 0.1, h - 0.28], [r1 + 0.1, h - 0.06], [r1 + 0.03, h], [r1 - e, h], [r1 - e, h - 0.4], [r0 - e, y0 + 0.5], [r0 - e, 0.05]], 96, 0.7);
  { const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setY(i, p.getY(i) / h); }   // boue selon la hauteur
  o.a(m, g);
  const n = surface('cone-base', 0x2b2b2a, 512, (u, v) => { const f = fbm(u * 5, v * 5, 5), s = Math.min(0.9, 0.85 * rampe(0.35, 0.68, f) + 0.12 * bruit(u * 140, v * 140)); return [...mel([30, 30, 31], BOUE, s * 0.85), 0.5 + 0.2 * f, 0.75 + 0.2 * s]; }, { bumpScale: 1 }, 'rubber');
  n.userData.tuile = 14;
  const k = 1.5, c = b / 2, ct = arrondi([[-c + k, -c], [c - k, -c], [c, -c + k], [c, c - k], [c - k, c], [-c + k, c], [-c, c - k], [-c, -c + k]], 0.3, 4);
  o.a(n, tole(ct, eb - 0.18, [[0, 0, r0 - 0.15]], 0.12, 3), [0, 0.18 + (eb - 0.18) / 2, 0], [-90, 0, 0]);
  // Patins sous la base.
  for (const x of [-1, 1]) for (const z of [-1, 1]) o.a(n, boite(1.7, 0.2, 1.7, 0.06), [x * 3.4, 0.1, z * 3.4], [0, 45, 0]);
  return o.fin();
}

// ------------------------------------------------------------------ casings

const peintDehors = () => surface('casing-dehors', 0x77625c, 1024, (u, v) => {
  // Peinture rouge sous la boue grise séchée, coulures ; acier rouillé aux éraflures.
  const f = fbm(u * 12, v * 6, 6), c = fbm(u * 34, v * 3 + 7, 3), g = bruit(u * 200, v * 200), s = Math.min(1, rampe(0.27, 0.6, f * 0.4 + c * 0.35 + g * 0.25) * 0.9 + 0.1), er = rampe(0.62, 0.7, fbm(u * 26 + 9, v * 22, 4));
  let k = [124 + 20 * f, 24, 24]; k = mel(k, [84, 52, 38], er); k = mel(k, [116 + 20 * g, 112 + 20 * g, 105 + 18 * g], s * 0.9); return [...k, 0.35 + 0.4 * s * f + 0.1 * g, 0.6 + 0.35 * s];
}, { bumpScale: 1.4 });
const peintDedans = () => surface('casing-dedans', 0xb32019, 1024, (u, v) => {
  const f = fbm(u * 11, v * 7, 6), g = bruit(u * 180, v * 180), cou = rampe(0.52, 0.75, fbm(u * 30, v * 2.5, 3)), er = rampe(0.69, 0.8, fbm(u * 52 + 3, v * 20 + 5, 4)), pt = rampe(0.88, 0.95, bruit(u * 80, v * 80));
  let k = [158 + 16 * g, 22 + 6 * g, 22]; k = mel(k, [88, 48, 34], er * 0.9); k = mel(k, BOUE, Math.min(0.85, 0.5 * cou * rampe(0.35, 0.6, f) + 0.6 * pt + 0.12 * f)); return [...k, 0.5 + 0.15 * f - 0.12 * er, 0.42 + 0.35 * cou];
}, { bumpScale: 1 });
/** Bout de tube de 8 5/8 po à collerette soudée ; hors sol de `sortie` po, enfoui de 5,9 po. */
export function casing(sortie, k) {
  const o = new Lot(), R = 4.3125, r = R - 0.375, C = 5.75, t = 0.42, bas = -5.906, y = sortie, h = hasard(90 + k);
  const cogne = (g) => { // bord cogné : quelques creux au pourtour de la collerette, faux rond
    const p = g.attributes.position, b = Array.from({ length: 7 }, () => [h() * 6.283, 0.14 + 0.25 * h(), 0.03 + 0.09 * h()]);
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), q = Math.hypot(X, Z), a = Math.atan2(Z, X); if (q < R + 0.1) continue; const f = (q - R) / (C - R); let d = 0, dy = 0; for (const [a0, l, pr] of b) { let e = a - a0; e = Math.atan2(Math.sin(e), Math.cos(e)); const w = Math.exp(-((e / l) ** 2)); d += pr * w; dy -= pr * 0.7 * w; } p.setXYZ(i, X * (1 - (d * f) / q), p.getY(i) + dy * f + 0.03 * f * Math.sin(2 * a + k), Z * (1 - (d * f) / q)); }
    return g; };
  o.a(peintDehors(), tour([[R, bas], [R, y - t]], 72)).a(M.creux, tour([[r, bas], [R, bas]], 48));
  o.a(peintDedans(), tour([[r, y - 0.05], [r, bas]], 72));
  const lib = tour([[R, y - t], [C - 0.04, y - t], [C, y - t + 0.05], [C, y - 0.05], [C - 0.05, y], [r + 0.05, y], [r, y - 0.05]], 120), rd = peintDedans(); o.a(rd, cogne(lib));
  // Cordon de soudure sous la collerette.
  const c = arc(0, 0, R + 0.06, 0, 360, 140).slice(0, -1).map(([a, b]) => [a, y - t - 0.06, b]); o.a(peintDehors(), tuyau(c, (q) => 0.14 + 0.03 * Math.sin(q * 6.283 * 46), { ferme: true, brut: true, radial: 8 }));
  // Eau boueuse, 120 mm sous le sol.
  o.a(matiere('eau-boueuse', { color: 0x4b4843, roughness: 0.12, clearcoat: 0.9, clearcoatRoughness: 0.05 }), new THREE.CircleGeometry(r + 0.01, 48), [0, -4.72, 0], [-90, 0, 0]);
  return o.fin();
}

// ------------------------------------------------------------------ couvercle de trou

const TROUS = [[11.4, 20, 0.75], [11.4, 200, 0.75], [6.3, 95, 0.5], [4.7, 300, 0.5], [8.3, 140, 0.5], [2, 30, 0.5]].map(([r, a, d]) => [r * Math.cos(a * RAD), r * Math.sin(a * RAD), d]);
export function couvercle() {
  const o = new Lot(), R = 15, e = 0.5, h = hasard(3);
  const m = surface('couvercle-trou', 0x7b5a52, 1024, (u, v) => {
    // PH1 : rouge frotté qui perce une boue grise en plaques, bord et trous rouillés, traces d'outils traînés.
    const x = (u - 0.5) * 30.6, y = (v - 0.5) * 30.6, q = Math.hypot(x, y), f = fbm(u * 6, v * 6, 6), f2 = fbm(u * 17 + 4, v * 17, 5), g = bruit(u * 230, v * 230), ray = (1 - rampe(0, 0.012, Math.abs(bruit(u * 5 + v * 7, v * 21) - 0.5))) * rampe(0.5, 0.62, fbm(u * 6 + 8, v * 6, 3));
    let bord = rampe(1.9, 0.1, R - q + (f2 - 0.5) * 2); for (const [a, b, d] of TROUS) bord = Math.max(bord, rampe(0.9, 0.05, Math.hypot(x - a, y - b) - d + (f2 - 0.5) * 0.9));
    let c = [132 + 26 * f2, 30 + 10 * f2, 28 + 8 * f2]; c = mel(c, [92 + 34 * g, 52 + 14 * g, 34], Math.max(bord * 0.9, rampe(0.6, 0.7, f2) * 0.75));
    const s = rampe(0.33, 0.62, f * 0.42 + f2 * 0.36 + bruit(u * 60, v * 60) * 0.1 + g * 0.12) * (1 - 0.45 * bord); c = mel(c, [118 + 24 * g, 114 + 23 * g, 107 + 21 * g], s * 0.93); c = mel(c, [168, 158, 150], ray * 0.5);
    return [...c, 0.3 + 0.35 * s + 0.12 * f2 + 0.08 * g - 0.1 * ray, 0.55 + 0.4 * s];
  }, { bumpScale: 2.2 });
  m.userData.tuile = 30.6;
  // Coupe au chalumeau : bord ondulé, stries ; disque un peu voilé.
  const c = Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * 2 * Math.PI, r = R - 0.06 + 0.07 * Math.sin(5 * a + 1) + 0.05 * (h() - 0.5) + 0.05 * Math.sin(23 * a); return [r * Math.cos(a), r * Math.sin(a)]; });
  const tr = TROUS.map(([x, y, d], k) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI, r = d * (1 + 0.05 * Math.sin(3 * a + k) + 0.05 * (h() - 0.5)); return [x + r * Math.cos(a), y + r * Math.sin(a)]; }));
  const g = tole(c, e, tr, 0.05).rotateX(-Math.PI / 2).translate(0, e / 2, 0), p = g.attributes.position, uv = (i) => [p.getX(i) / 30.6 + 0.5, 0.5 - p.getZ(i) / 30.6];
  // L'image couvre le disque une fois : dessus et dessous en plan, chant en longueur.
  m.userData.tuile = null; const U = g.attributes.uv; for (let i = 0; i < p.count; i++) { U.setXY(i, ...uv(i)); }
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i); p.setY(i, p.getY(i) + 0.1 + 0.0009 * (X * X - Z * Z * 0.5) * 0.5); }
  let min = 9; for (let i = 0; i < p.count; i++) min = Math.min(min, p.getY(i)); g.translate(0, -min, 0);
  o.a(m, g); return o.fin();
}

// ------------------------------------------------------------------ couvercle de monterie

export function monterie() {
  const o = new Lot(), W = 48, e = 0.375, pas = 1.5, haut = 2;
  const larme = (x, y) => { // hauteur des larmes : losanges allongés, croisés à 90°
    const i = Math.round(x / pas), j = Math.round(y / pas), s = (i + j) % 2 ? 1 : -1, a = x - i * pas, b = y - j * pas, u = (a + s * b) * 0.7071, w = (-s * a + b) * 0.7071;
    return Math.max(0, 1 - (u / 0.62) ** 2 - (Math.abs(w) / 0.17) ** 1.6); };
  const m = surface('monterie-jaune', 0xcaa224, 1024, (u, v) => {
    const x = (u - 0.5) * W, y = (v - 0.5) * W, f = fbm(u * 6, v * 6, 6), f2 = fbm(u * 21, v * 21, 5), g = bruit(u * 230, v * 230), pas2 = rampe(0.48, 0.66, fbm(u * 3.5 + 6, v * 3.5 + 2, 5)), L = larme(x, y), bord = rampe(1.6, 0, W / 2 - Math.max(Math.abs(x), Math.abs(y)) + (f2 - 0.5) * 1.6);
    let c = [205 + 14 * f2, 158 + 12 * f2, 30]; const use = Math.min(1, (L > 0.25 ? 0.35 + 0.65 * pas2 : 0) + bord * 0.8 * rampe(0.4, 0.6, f2) + 0.95 * rampe(0.62, 0.68, f2 * 0.75 + pas2 * 0.18));
    c = mel(c, mel([146, 142, 136], [104, 66, 42], rampe(0.45, 0.62, fbm(u * 30 + 3, v * 30, 3))), use * 0.85);
    const s = Math.min(1, 0.75 * rampe(0.36, 0.7, f * 0.5 + f2 * 0.35 + g * 0.15) + 0.1 * g) * (L > 0.2 ? 0.35 : 1); c = mel(c, BOUE, s * 0.8); return [...c, 0.3 + 0.3 * f2, 0.5 + 0.4 * s - 0.12 * use];
  }, { bumpScale: 0.8 });
  const uvPlan = (g) => { const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setXY(i, p.getX(i) / W + 0.5, 0.5 - p.getZ(i) / W); return g; };
  const y = haut + e / 2;
  o.a(m, uvPlan(tole(rect(W, W, 0.35), e, [], 0.05).rotateX(-Math.PI / 2).translate(0, y, 0)));
  // Larmes en relief : 12 triangles chacune.
  { const P = [], N = Math.floor(W / 2 / pas); for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const cx = i * pas, cz = -j * pas, s = (i + j) % 2 ? 1 : -1; if (Math.max(Math.abs(cx), Math.abs(cz)) > W / 2 - 0.45) continue;
    if ([[18, 18], [18, -18], [-18, 18], [-18, -18]].some(([a, b]) => Math.hypot(cx - a, cz - b) < 1.9)) continue;
    const T = (u, w, h) => { const a = (u - s * w) * 0.7071, b = (s * u + w) * 0.7071; return [cx + a, haut + e + h, cz - b]; };
    const A = [T(-0.62, 0, 0), T(-0.3, -0.13, 0), T(0.3, -0.13, 0), T(0.62, 0, 0), T(0.3, 0.13, 0), T(-0.3, 0.13, 0)], B = [T(-0.44, 0, 0.055), T(-0.24, -0.06, 0.075), T(0.24, -0.06, 0.075), T(0.44, 0, 0.055), T(0.24, 0.06, 0.075), T(-0.24, 0.06, 0.075)], tri = [];
    for (let k = 0; k < 6; k++) { const l = (k + 1) % 6; tri.push(A[k], A[l], B[k], A[l], B[l], B[k]); } tri.push(B[0], B[1], B[5], B[1], B[2], B[5], B[2], B[4], B[5], B[2], B[3], B[4]);
    for (let k = 0; k < tri.length; k += 3) { const [a, b, c] = tri.slice(k, k + 3), n = V(b).sub(V(a)).cross(V(c).sub(V(a))); P.push(...a, ...(n.y >= 0 ? [...b, ...c] : [...c, ...b])); }
  } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); o.a(m, uvPlan(g)); }
  // Rebord de cornière sous la tôle, en retrait de 3 po, onglets soudés.
  const j = matiere('monterie-dessous', { color: 0xc79f22, roughness: 0.55, clearcoat: 0.2 }, 'paint', { tint: 0.2 }), D = W - 6;
  for (let k = 0; k < 4; k++) o.dans([0, 0, 0], [0, k * 90, 0], () => {
    o.a(j, tole([[-D / 2, 0], [D / 2, 0], [D / 2 - 0, haut], [-D / 2, haut]], 0.25), [0, 0, D / 2 - 0.125]).a(j, boite(D - 0.6, 0.25, 1.75, 0.04), [0, haut - 0.13, D / 2 - 1.1]);
    for (let q = -3; q <= 3; q++) o.a(j, tuyau([[q * 6 - 1, haut - 0.02, D / 2 + 0.04], [q * 6, haut - 0.05, D / 2 + 0.05], [q * 6 + 1, haut - 0.02, D / 2 + 0.04]], (t) => 0.11 + 0.02 * Math.sin(t * 60), { seg: 24, radial: 8 }));
  });
  // Oreilles de levage soudées à 6 po des coins, trou de 5/8 po ; cordon au pied.
  for (const [x, z, a] of [[18, 18, 45], [18, -18, -45], [-18, 18, -45], [-18, -18, 45]]) o.dans([x, haut + e, z], [0, a, 0], () => {
    o.a(j, tole(arrondi([[-1.5, -0.02], [1.5, -0.02], [1.5, 1.3], [0.85, 2.5], [-0.85, 2.5], [-1.5, 1.3]], [0, 0, 0.5, 0.9, 0.9, 0.5], 8), 0.5, [[0, 1.5, 0.3125]], 0.05, 2));
    const l = [[-1.55, 0.06, -0.31], [1.55, 0.06, -0.31], [1.55, 0.06, 0.31], [-1.55, 0.06, 0.31]], c = []; l.forEach((p, i) => { const q = l[(i + 1) % 4], n = i % 2 ? 6 : 28; for (let k = 0; k < n; k++) c.push([p[0] + (q[0] - p[0]) * k / n, 0.06, p[2] + (q[2] - p[2]) * k / n]); });
    o.a(j, tuyau(c, (t) => 0.14 + 0.03 * Math.sin(t * 6.283 * 22), { ferme: true, brut: true, radial: 8 }));
  });
  return o.fin();
}
