// Têtes de carottier DiscovOre : planches P007, P019, P035, P050 (surface) et P065, P074, P083, P092 (souterrain).
// Cotes et sources dans RELEVE-discovore.md. Tout est écrit en millimètres, converti par k().
// Bas du chapeau de tube intérieur à x = 0, boîtier de rappel vers +X ; cliquets dessus et dessous (a = 0 et PI).
import {
  THREE, S, M, MM, PI, TAU, VUE, perce, trou, lumiere, filet, ressort, sixpans, ecrou, bille, radial,
  tourner, fondre, maille, eclate, decoupe, aretesTrous,
} from '../_ith/outils.js';

/**
 * Pièce tournée locale (même contour que tour() des outils communs, dont les normales des angles vifs sont fausses au
 * 22 décembre 2026). Contour [[x, r], …] en m, parcouru par l'extérieur vers +X ; creux : referme par l'alésage.
 */
function tour(contour, m, { seg = 64, creux = false } = {}) {
  const pr = creux ? [...contour, contour[0]] : contour, sg = [], pos = [], nor = [];
  for (let i = 0; i + 1 < pr.length; i++) { const dx = pr[i + 1][0] - pr[i][0], dr = pr[i + 1][1] - pr[i][1], l = Math.hypot(dx, dr); sg.push(l < 1e-9 ? null : [-dr / l, dx / l]); }
  const mix = (a, b) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.913) return null; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const cs = Array.from({ length: seg + 1 }, (_, i) => [Math.cos((i * TAU) / seg), Math.sin((i * TAU) / seg)]);
  sg.forEach((n, i) => {
    if (!n) return;
    const na = mix(sg[i - 1], n) || n, nb = mix(n, sg[i + 1]) || n, [xa, ra] = pr[i], [xb, rb] = pr[i + 1];
    for (let j = 0; j < seg; j++) {
      const p = cs[j], q = cs[j + 1], v = (x, r, c, m2) => { pos.push(x, r * c[0], r * c[1]); nor.push(m2[0], m2[1] * c[0], m2[1] * c[1]); };
      if (rb > 1e-9) { v(xa, ra, p, na); v(xb, rb, q, nb); v(xb, rb, p, nb); }
      if (ra > 1e-9) { v(xa, ra, p, na); v(xa, ra, q, na); v(xb, rb, q, nb); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return maille(g, m, creux);
}
const tube = (x0, x1, ro, ri, m, { c = 0.0006, seg = 64 } = {}) => tour([[x0, ro - c], [x0 + c, ro], [x1 - c, ro], [x1, ro - c], [x1, ri + c], [x1 - c, ri], [x0 + c, ri], [x0, ri + c]], m, { creux: true, seg });
const k = (l) => l.map(([x, r]) => [x * MM, r * MM]);
const T = (l, m, o) => tour(k(l), m, o); // pièce tournée, cotes en mm
const C = (l, m, o) => tour(k(l), m, { creux: true, ...o });
const PC = (ext, int, trous, m, o) => perce(k(ext), k(int), trous, m, { seg: 48, ...o });
const tr = (x, a, r, R) => trou(x * MM, a, r * MM, R * MM, r < 4 ? 10 : 18);
const lu = (x0, x1, a, l, R, c) => lumiere(x0 * MM, x1 * MM, a, l * MM, R * MM, c === undefined ? undefined : c * MM);
const tb = (x0, x1, ro, ri, m, c = 0.6, seg = 64) => tube(x0 * MM, x1 * MM, ro * MM, ri * MM, m, { c: c * MM, seg });
const fl = (x0, x1, R, { pas = 3, prof = 0.9, ...o } = {}) => filet(x0 * MM, x1 * MM, R * MM, { pas: pas * MM, prof: prof * MM, seg: 40, ...o });
const PF = 0.9; // profondeur de filet
// Filets mâle et femelle de rayon commun R : l'âme mâle est à R - PF, l'alésage femelle à R + 0,1.
const male = (x0, x1, R, o) => fl(x0, x1, R, { prof: PF, ...o });
const femelle = (x0, x1, R, o) => fl(x0, x1, R + 0.1 - PF * 0.8, { seg: 26, prof: PF * 0.8, interne: true, m: 'acierFonce', ...o });
const tous = (n, f, a0 = 0) => Array.from({ length: n }, (_, i) => f(a0 + (i * TAU) / n));

// ------------------------------------------------------------------ décor gravé du boîtier (photos p. 5 et 63)
let decor = null;
function matDecor(m) { // volutes noires sur acier poli, « DiscovOre » près des cliquets ; teinte simple dans Node
  if (typeof document === 'undefined') return M(m);
  if (decor) return decor;
  const W = 1536, H = 768, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  // Encre marbrée de la photo p. 5 : filets coulés, étirés dans l'axe, d'épaisseur inégale, enroulés autour de tourbillons amples.
  const { sin, cos, exp, atan2 } = Math, tb = [[1.2, 1, 2.2, 1.1], [2.9, 3.9, -2.6, 0.9], [4.6, 5.6, 1.9, 1], [5.6, 2.1, -2.3, 1.2], [7.6, 4.6, 2.5, 0.9], [8.9, 1.2, -1.9, 1.1], [10.4, 3.2, 2.3, 1], [11.8, 5.4, -2.2, 1]];
  for (let j = 0; j < H; j++) {
    const v = (j / H) * TAU;
    for (let i = 0; i < W; i++) {
      let p = (i / W) * 13, q = v;
      p += 0.5 * sin(q + 0.7 * p); q += 0.55 * sin(0.55 * p + 1) + 0.35 * sin(0.9 * p - q);
      for (const [x0, v0, f, l] of tb) { const dx = p - x0, dv = atan2(sin(q - v0), cos(q - v0)), r2 = (dx * dx * 0.55 + dv * dv) / (l * l); if (r2 < 6) { const w = f * exp(-r2 * 1.3), c = cos(w), s = sin(w); p = x0 + dx * c - dv * s; q += dv * c + dx * s - dv; } }
      p += 0.25 * sin(2 * q + 1.1 * p); q += 0.16 * sin(1.7 * p + 2 * q);
      const s = sin(14 * q + 1.1 * sin(0.8 * p + q)) + 0.8 * sin(27 * q + 1.3 * p + sin(2 * q)) + 0.3 * sin(4 * q - 0.9 * p);
      const t = Math.min(1, Math.max(0, (s - 0.12) * 2)), o = 0.5 + 0.5 * sin(1.1 * p - 2 * q), n = (j * W + i) * 4;
      d[n] = 20 + t * (152 + 34 * o); d[n + 1] = 19 + t * (149 + 30 * o); d[n + 2] = 17 + t * (128 + 22 * o); d[n + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  g.font = '700 74px Georgia, serif'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const ar of [0, 1]) { // devant, puis derrière (retourné, pour se lire à l'endroit)
    let x = W * 0.12; const y = H * 0.25;
    g.setTransform(ar ? -1 : 1, 0, 0, ar ? -1 : 1, ar ? W * 0.5 : 0, ar ? H : 0);
    [...'DiscovOre'].forEach((l) => { const G = /[DO]/.test(l); g.font = `700 ${G ? 92 : 68}px Georgia, serif`; g.lineWidth = 16; g.strokeStyle = '#1b1a16'; g.strokeText(l, x, y); g.fillStyle = '#d9d2b4'; g.fillText(l, x, y); x += g.measureText(l).width + 3; });
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping;
  decor = new THREE.MeshStandardMaterial({ map: t, metalness: 0.72, roughness: 0.33, envMapIntensity: 1.6, name: 'boitierGrave' });
  return decor;
}
/** Pose le décor sur la peau extérieure (r > Rmin) d'un tube percé ; le reste garde la matière m. */
function graver(o, x0, x1, Rmin, m) {
  const src = o.children[0].geometry, p = src.attributes.position, n = src.attributes.normal, lots = [[[], [], []], [[], [], []]];
  for (let i = 0; i < p.count; i += 3) {
    const v = [0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]), nr = [0, 1, 2].map((j) => [n.getX(i + j), n.getY(i + j), n.getZ(i + j)]);
    const a = v.map((q) => (Math.atan2(q[2], q[1]) + TAU) % TAU), mx = Math.max(...a);
    const peau = v.every((q, j) => Math.hypot(q[1], q[2]) > Rmin * MM && nr[j][1] * q[1] + nr[j][2] * q[2] > 0.5 * Math.hypot(q[1], q[2]));
    const l = lots[peau ? 1 : 0];
    v.forEach((q, j) => { l[0].push(...q); l[1].push(...nr[j]); l[2].push((q[0] / MM - x0) / (x1 - x0), 1 - (mx - a[j] > PI ? a[j] + TAU : a[j]) / TAU); });
  }
  const g = new THREE.Group(); g.userData.hasInterior = true;
  lots.forEach((l, i) => { if (!l[0].length) return; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(l[0], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(l[1], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(l[2], 2)); q.userData.edgeAngle = 40; g.add(new THREE.Mesh(q, i ? matDecor(m) : M(m))); });
  return g;
}

// ------------------------------------------------------------------ petites pièces
/** Boulon d'assemblage 1/4" à embase ; sens -1 : tête vers le haut (+X), dessous d'embase en x. sens +1 : tête en bas. */
function boulon(x, L, sens, m) {
  const g = S.group(sixpans(1.8 * MM, 8 * MM, 9.5 * MM, 0, m, { chanfrein: [false, true] }), T([[-L, 0], [-L, 2.2], [-L + 0.8, 2.75], [-L + 18, 2.75], [-L + 18.5, 3.17], [0, 3.17]], m, { seg: 32 }), fl(-L + 0.8, -L + 18, 3.17, { pas: 1.27, prof: 0.42, forme: 'v', m, seg: 24 }), C([[0, 5], [0.3, 6.9], [1.3, 6.9], [2.2, 5], [2.2, 3], [0, 3]], m, { seg: 36 }));
  const o = sens > 0 ? tourner(g, '-x') : g; const h = new THREE.Group(); h.add(o); h.position.x = x * MM; return fondre(h);
}
/** Rondelle de blocage à rampes 1/4" : deux demi-rondelles crantées. */
const rondelle = (x, m = 'acier') => fondre(tb(x, x + 1.2, 5.6, 3.4, m, 0.2, 36), tb(x + 1.3, x + 2.5, 5.6, 3.4, m, 0.2, 36), ...tous(12, (a) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5 * MM, 1.9 * MM, 0.5 * MM), M(m)); b.position.set((x + 1.25) * MM, 4.6 * MM * Math.cos(a), 4.6 * MM * Math.sin(a)); b.rotation.x = a; return b; }));
/** Tige d'assemblage cannelée, percée au milieu, posée en travers (axe Z) en x. */
function tige(x, r, L, m) {
  const h = L / 2, R = r * 0.9, p = h - (R - r + 0.8), t = (rr) => [0, PI].map((a) => tr(0, a, 3.25, rr)); // p : où le chanfrein passe de l'âme à la peau cannelée
  const g = S.group(
    PC([[-p, R], [-h + 0.8, r], [h - 0.8, r], [p, R]], [[-p, R], [p, R]], [...t(r), ...tous(8, (a) => lu(-h - 2, h + 2, a, 1.3, r, 0.2), PI / 8)], m, { seg: 32 }),
    PC([[-h, r - 0.8], [-p, R], [p, R], [h, r - 0.8]], [[-h, 0.05], [h, 0.05]], t(R), m, { seg: 32 }));
  const o = new THREE.Group(); o.add(tourner(g, 'z')); o.position.x = x * MM; o.userData.hasInterior = true;
  return fondre(o);
}
/** Ressort de matrice, fil plat, de x0 à x1. */
function ressortPlat(x0, x1, ro, ri, spires, m) {
  const N = 40, n = Math.round((spires + 1.5) * N), pos = [], nor = [], L = x1 - x0, ep = (L / (spires + 1.5)) * 0.62;
  const s = (i) => { const t = i / N, e = t < 0.75 ? t * ep * 0.9 : t > spires + 0.75 ? L - ep - (spires + 1.5 - t) * ep * 0.9 : ep * 0.675 + ((t - 0.75) / spires) * (L - ep * 2.35); return [x0 + e, t * TAU]; };
  const pt = (x, r, a) => [x * MM, r * MM * Math.cos(a), r * MM * Math.sin(a)], c = 0.5;
  const prof = [[0, ri], [0, ro - c], [c, ro], [ep - c, ro], [ep, ro - c], [ep, ri]];
  const quad = (a, b, cc, d, na, nb) => { const T3 = (p, q, r, i, j, l) => { const u = p.map((v, z) => q[z] - v), w = p.map((v, z) => r[z] - v), cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (cr[0] * i[0] + cr[1] * i[1] + cr[2] * i[2] < 0) { [q, r] = [r, q]; [j, l] = [l, j]; } pos.push(...p, ...q, ...r); nor.push(...i, ...j, ...l); }; T3(a, b, cc, na, na, nb); T3(a, cc, d, na, nb, nb); };
  for (let i = 0; i < n; i++) {
    const [xa, a] = s(i), [xb, b] = s(i + 1);
    prof.forEach(([dx, r], j) => { const [ex, r2] = prof[(j + 1) % prof.length], l = Math.hypot(ex - dx, r2 - r), nx = -(r2 - r) / l, nr = (ex - dx) / l, na = [nx, nr * Math.cos(a), nr * Math.sin(a)], nb = [nx, nr * Math.cos(b), nr * Math.sin(b)]; quad(pt(xa + dx, r, a), pt(xa + ex, r2, a), pt(xb + ex, r2, b), pt(xb + dx, r, b), na, nb); });
  }
  for (const i of [0, n]) { const [x, a] = s(i), sg = i ? 1 : -1, na = [0, -Math.sin(a) * sg, Math.cos(a) * sg]; quad(pt(x, ri, a), pt(x, ro, a), pt(x + ep, ro, a), pt(x + ep, ri, a), na, na); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return maille(g, m, true);
}
/** Goupille de sûreté à anneau double, axe Z, passée dans le boîtier à x. L : longueur, anneau du côté +Z. */
function surete(x, L, ra, m = 'acierFonce') {
  const r = 3.6, g = S.group(tourner(T([[-L / 2, 0], [-L / 2, 1.8], [-L / 2 + 2.4, r], [-L / 2 + 5, r], [-L / 2 + 5.6, r - 0.7], [-L / 2 + 6.6, r - 0.7], [-L / 2 + 7.2, r], [L / 2 - 1.2, r], [L / 2, r - 1.2], [L / 2, 0]], m, { seg: 32 }), 'z'));
  for (const d of [-0.75, 0.75]) { const t = new THREE.Mesh(new THREE.TorusGeometry(ra * MM, 0.85 * MM, 8, 48), M('acier')); t.rotation.y = PI / 2; t.position.set(d * MM, -(ra - 1.6) * 0.7 * MM, (L / 2 - 4 + (ra - 1.6) * 0.7) * MM); g.add(t); }
  g.position.x = x * MM;
  return fondre(g);
}
/** Cliquet en tôle épaisse découpée ; contour [[x, y], …] vu de côté, côté sens = +1 (dessus) ou -1 (dessous). */
function cliquet(pts, ep, sens, m) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * MM, y * MM))), b = 0.7 * MM, e = ep * MM - 2 * b;
  const g = S.facesPlanes(new THREE.ExtrudeGeometry(sh, { depth: e, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 1 }));
  g.translate(0, 0, -e / 2); const o = maille(g, m); if (sens < 0) o.rotation.x = PI;
  return fondre(o);
}
/** Arrondit les sommets d'un contour fermé [x, y, rayon]. */
function arrondi(pts) {
  const out = [], n = pts.length;
  pts.forEach(([x, y, r = 1.5], i) => {
    const A = pts[(i + n - 1) % n], B = pts[(i + 1) % n], la = Math.hypot(A[0] - x, A[1] - y), lb = Math.hypot(B[0] - x, B[1] - y), d = Math.min(r, la * 0.45, lb * 0.45);
    const p = [x + ((A[0] - x) / la) * d, y + ((A[1] - y) / la) * d], q = [x + ((B[0] - x) / lb) * d, y + ((B[1] - y) / lb) * d];
    for (let j = 0; j <= 4; j++) { const t = j / 4, w = 1 - t; out.push([w * w * p[0] + 2 * w * t * x + t * t * q[0], w * w * p[1] + 2 * w * t * y + t * t * q[1]]); }
  });
  return out;
}
/** Roulement étroit à billes apparentes. */
function roulement(x0, x1, ro, ri, m = 'inox') {
  const e = (ro - ri) * 0.27, rm = (ro + ri) / 2, g = [tb(x0, x1, ro, ro - e, m, 0.5, 48), tb(x0, x1, ri + e, ri, m, 0.5, 48), tb(x0 + 1.6, x1 - 1.6, ro - e, ri + e, 'noir', 0.1, 40)];
  for (const a of tous(11, (q) => q)) { const b = new THREE.Mesh(new THREE.SphereGeometry((ro - ri) * 0.23 * MM, 10, 6), M('poli')); b.position.set((x0 + 2.2) * MM, rm * MM * Math.cos(a), rm * MM * Math.sin(a)); g.push(b); const c = b.clone(); c.position.x = (x1 - 2.2) * MM; g.push(c); }
  return fondre(g);
}
/** Butée à billes à bague extérieure pleine. */
function buteeB(x0, x1, ro, ri, m = 'inox') {
  const L = x1 - x0, e = L * 0.3, rm = (ro - 1.7 + ri) / 2, c = (x0 + x1) / 2, rb = L * 0.2, n = 14;
  return fondre(tb(x0, x0 + e, ro - 2, ri, m, 0.4, 48), tb(x1 - e, x1, ro - 2, ri, m, 0.4, 48), tb(x0 + 0.4, x1 - 0.4, ro, ro - 1.7, m, 0.6, 56), ...tous(n, (a) => { const b = new THREE.Mesh(BILLE, M('poli')); b.scale.setScalar(rb * MM); b.position.set(c * MM, rm * MM * Math.cos(a), rm * MM * Math.sin(a)); return b; }));
}
const BILLE = new THREE.SphereGeometry(1, 10, 7);
/** Graisseur 1/4-28 en laiton, pied en r (mm), sortant de la paroi à l'angle a. */
const graisseur = (x, r, a, m = 'laiton', e = 1) => radial(S.group(sixpans(0, 3 * e * MM, 7.2 * e * MM, 0, m), T([[3, 3], [5.5, 2.1], [7, 2.1], [8.5, 3.1], [9.8, 2.6], [10.8, 1.2], [10.8, 0]].map(([u, v]) => [u * e, v * e]), m, { seg: 24 })), x * MM, r * MM, a);

// ------------------------------------------------------------------ série des cotes (mm)
// Bas en haut : c chapeau, h logement de butée, v clapets, s broche, n contre-écrou, b portée, r épaulement, m corps médian, f corps à
// cliquets (bas du boîtier), t haut du boîtier.
const haut = (o) => { const x = {}; let p = 0; for (const [n, l] of Object.entries(o)) { p += l; x[n] = p; } return x; };
const B = {
  fam: 'B', R: 21.25, Rcase: 20.4, icase: 17.2, Rs: 16.6, ep: 9.5, rl: 24.6, rn: 21.8, stem: 14.2, Lstem: 60, rt: 14.6, sh: [8, 8], thr: 18.2, thc: 20,
  bille: 11, bague: [14, 9.8, 13], rep: 22.6, rod: [4.6, 38], bolt: 57, mats: { corps: 'olive', case: 'olive', cliquet: 'acier', boulon: 'zingueJaune', rond: 'inox', log: 'usine' },
};
const N = {
  fam: 'N', R: 28, Rcase: 24.6, icase: 20.5, Rs: 19.6, ep: 11.5, rl: 32.2, rn: 28.6, stem: 20, Lstem: 80, rt: 18.6, sh: [12.4, 9.4], thr: 23.6, thc: 24,
  bille: 11, bague: [15, 9.8, 14], rep: 29.7, rod: [5.6, 46], bolt: 74, mats: { corps: 'olive', case: 'olive', cliquet: 'acier', boulon: 'zingueJaune', rond: 'acier', log: 'usine' },
};
const H = {
  fam: 'H', R: 36.75, Rcase: 32, icase: 26.6, Rs: 25.4, ep: 13, rl: 41, rn: 36.5, stem: 21, Lstem: 92, rt: 22, sh: [16, 9.5], thr: 23.4, thc: 25,
  bille: 11, bague: [15, 9.8, 14], rep: 38.4, rod: [6.6, 60], bolt: 74, mats: { corps: 'olive', case: 'olive', cliquet: 'acier', boulon: 'zingueJaune', rond: 'acier', log: 'usine' },
};
const conf = (b, o, x, d = {}) => ({ ...b, ...d, x: haut(x), o, mats: { ...b.mats, ...d.mats } });

// ------------------------------------------------------------------ pièces principales
/** Chapeau de tube intérieur : rainures en hélice creusées, trous de rinçage, écrou-clapet six-pans au fond, filets aux deux bouts. */
function chapeau(q) {
  const { x, R, thr, thc, fam } = q, m = q.mats.corps, c = x.c, g = [];
  if (fam === 'P') { // P : corps de chapeau à cannelures, filet dans l'adaptateur et nez conique
    const a = 30, nez = [[a, 21], [a + 1.5, 22.5], [a + 10, 26], [a + 18, 32.5], [a + 18.5, 33.4], [a + 45, 33.4], [a + 46, 35], [a + 48, R], [a + 79, R], [a + 87, 28.5], [c - 1, 28.5], [c, 27.5]];
    const e = 2.2, ext = nez.slice(6);
    g.push(PC(nez.slice(0, 6), [[a, 14], [a + 6, 12], [a + 12, 8], [a + 40, 8], [a + 40.01, thr + 0.1], [a + 45, thr + 0.1]], [], m));
    g.push(PC(ext.map(([u, r]) => [u, r - e]), [[ext[0][0], thr + 0.1], [c, thr + 0.1]], tous(6, (t) => tr(a + 64, t, 4, R), PI / 6), m, { seg: 36 }));
    g.push(PC(ext, ext.map(([u, r]) => [u, r - e]), [...tous(6, (t) => lu(a + 52, c - 22, t, 5.5, 28.5, 2)), ...tous(6, (t) => tr(a + 64, t, 4, R), PI / 6)], m, { seg: 36 }));
    g.push(male(a + 20, a + 44, 34.3, { pas: 4, m: 'acierFonce' }), femelle(c - thc, c - 1, thr));
    return fondre(g);
  }
  if (fam === 'H') {
    const bas = 66, rj = 27.5, e = 1.8, ext = [[0, R - 1], [1, R], [bas, R], [bas + 15, rj], [c - 1, rj], [c, rj - 1]];
    const int = [[0, 33.4], [34, 33.4], [34.01, 9], [47, 9], [47.01, thr + 0.1], [c, thr + 0.1]];
    const pet = tous(10, (a) => tr(55, a, 3.6, R), PI / 10);
    g.push(PC(ext, ext.map(([u, r]) => [u, r - e]), [...pet, ...tous(10, (a) => lu(74, c - 28, a, 5, rj, 2))], m, { seg: 40 }));
    g.push(PC(ext.map(([u, r]) => [u, r - e]), int, pet, m, { seg: 40 }));
    g.push(femelle(1, 32, 33.3, { pas: 4 }), sixpans(24 * MM, 34 * MM, 34 * MM, 9 * MM, m), femelle(c - thc, c - 1, thr));
    return fondre(g);
  }
  // B et N : cylindre lisse, rainures inclinées fines (six ; planche P007 : deux voisines à environ 60°, fond d'acier clair), trou de rinçage
  const e = 2.6, n = 6, nt = fam === 'N' ? 3 : 4, xt = fam === 'N' ? 60 : 44, rr = fam === 'N' ? 4.6 : 4.2, g0 = xt + (fam === 'N' ? 13 : 20), g1 = c - (fam === 'N' ? 32 : 28), rb = R - 3.5;
  const ext = [[0, R - 1], [1, R], [c - 1, R], [c, R - 1]], larg = fam === 'N' ? 3.4 : 2.6, dev = fam === 'N' ? 17 : 9;
  const rain = tous(n, (a) => decoupe([[g0, -larg / 2 - dev / 2], [g1, -larg / 2 + dev / 2], [g1 + 2, dev / 2], [g1, larg / 2 + dev / 2], [g0, larg / 2 - dev / 2], [g0 - 2, -dev / 2]].map(([u, s]) => [u * MM, -s * MM]), a, R * MM), PI / 2);
  const trs = tous(nt, (a) => tr(xt, a, rr, R), PI / 2);
  g.push(PC(ext, [[0, R - e], [c, R - e]], [...rain, ...trs], m), PC([[0, R - e], [c, R - e]], [[0, rb], [32, rb], [32.01, 9], [xt - rr - 4, 9], [xt - rr - 3.99, thr + 0.1], [c, thr + 0.1]], trs, m));
  g.push(femelle(1, 30, rb - 0.1, { pas: 4 }), femelle(c - thc, c - 1, thr));
  g.push(tb(g0 - 4, g1 + 4, R - 1.5, R - e - 0.4, 'usine', 0.05, 72));
  if (fam === 'N') g.push(sixpans(22 * MM, 32 * MM, 28 * MM, 8 * MM, 'acier'), ...tous(3, (a) => bouchonGraisse(xt, R - 4.5, a), PI / 2)); else g.push(tb(24, 32, 15, 9, m, 1));
  return fondre(g);
}
const bouchonGraisse = (x, r, a) => graisseur(x, r - 6, a, 'inox', 0.75);
/** Logement de butée (acier clair) : tête à chambre, fût fileté qui se visse dans le chapeau. */
function logement(q) {
  const { x, R, thr, thc, sh, but } = q, m = q.mats.log, a = x.c, h = x.h, d = but[1] * but[2];
  const pc = [[h - 1, R], [h, R - 1], [h, but[0] + 0.3], [h - d - 0.5, but[0] + 0.3], [h - d - 0.5, sh[0] + 0.5], [a - thc + 1, sh[0] + 0.5]];
  const base = [[a - thc + 1, thr - 3], [a - thc + 3, thr - PF], [a - 1.5, thr - PF], [a - 1.5, thr - 2], [a, thr - 2]];
  const ext = q.evase ? [...base, [a, 26.5], [a + 1, 27.5], [h - 67, 27.5], [h - 37, R], ...pc] : [...base, [a, R - 1], [a + 1, R], ...pc];
  return fondre(C(ext, m), male(a - thc + 3, a - 2, thr, { m }));
}
/** Broche : tête taraudée (la tige du corps inférieur s'y visse), fût étagé, bout fileté. */
function broche(q) {
  const { x, R, sh, stem, fam } = q, m = q.mats.corps, a = x.v, s = x.s, b = q.bout, f1 = q.f1, r1 = sh[0], r2 = sh[1], fond = s - q.prof;
  const fut = [[b, r2 - 2.4], [b + 1.6, r2 - PF], [b + 26, r2 - PF], [b + 27, r2], ...(r1 > r2 ? [[f1 - 1, r2], [f1, r1 - 0.8], [f1 + 0.8, r1]] : [])];
  const al = [[s, stem + 1], [s - 1, stem + 0.1], [fond, stem + 0.1], [fond - 6, 0]], g = [];
  if (q.evase) g.push(T([[b, 0], ...fut, [a, r1], [a, R - 1], [a + 1, R], [a + 8, R], [a + 32, 28], [s - 1, 28], [s, 27], ...al], m));
  else if (fam === 'B') { // deux méplats de clé sur la tête
    g.push(T([[b, 0], ...fut, [a, r1], [a, R - 1], [a + 1, R], [a + 12, R], [a + 12, 0]], m));
    g.push(meplats(a + 12, s, R, stem + 0.1, fond, m));
  } else g.push(T([[b, 0], ...fut, [a, r1], [a, R - 1], [a + 1, R], [s - 1, R], [s, R - 1], ...al], m));
  g.push(male(b + 1.6, b + 25, r2, { pas: 2 }), femelle(fond + 1, s - 1.5, stem, { pas: q.evase ? 4 : 3 }));
  return fondre(g);
}
/** Cylindre à deux méplats (dessus-devant et dessous), foré de ri jusqu'à fond. */
function meplats(x0, x1, R, ri, fond, m, f = 0.87) {
  const n = 72, sh = new THREE.Shape(), rr = (a) => Math.min(R, (f * R) / Math.max(1e-3, Math.abs(Math.cos(a - 0.6))));
  for (let i = 0; i < n; i++) { const a = (i * TAU) / n, r = rr(a) * MM; sh[i ? 'lineTo' : 'moveTo'](r * Math.sin(a) * -1, r * Math.cos(a)); }
  sh.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, ri * MM, 0, TAU, true);
  const bout = (a, b, trou1) => { const s2 = sh.clone(); s2.holes = trou1 ? [h] : []; const g = new THREE.ExtrudeGeometry(s2, { depth: (b - a) * MM, bevelEnabled: false, curveSegments: 40 }); g.rotateY(PI / 2); g.translate(a * MM, 0, 0); const t = g.index ? g.toNonIndexed() : g; lisser(t, R * MM); return maille(t, m, true); };
  return fond > x0 + 0.5 ? S.group(bout(x0, x1, true), T([[x0 + 0.02, 0], [x0 + 0.02, ri], [fond, ri], [fond, 0]], m, { seg: 40 })) : bout(x0, x1, true);
}
/** Normales radiales sur les facettes cylindriques (méplats et bouts laissés plats). */
function lisser(g, R) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), r = Math.hypot(y, z) || 1, d = (n.getY(i) * y + n.getZ(i) * z) / r; if (Math.abs(n.getX(i)) < 0.5 && Math.abs(d) > 0.996 && (d < 0 || r > R * 0.999)) n.setXYZ(i, 0, (Math.sign(d) * y) / r, (Math.sign(d) * z) / r); }
}
/** Contre-écrou de broche. */
function contreEcrou(q) {
  const { x, R, stem, fam } = q, m = q.mats.corps, re = q.evase ? 28 : R, a = x.s, b = x.n;
  return fondre(fam === 'B' ? meplats(a, b, re, stem + 0.1, 0, m) : tb(a, b, re, stem + 0.1, m, 1), femelle(a + 1, b - 1, stem, { pas: q.evase ? 4 : 3 }));
}
/** Corps inférieur : tige filetée creuse, lumières de passage d'eau, portée de l'épaulement, siège de la bague. */
function corpsInferieur(q) {
  const { x, R, stem, rt, Lstem, fam } = q, m = q.mats.bas || q.mats.corps, n = x.n, b = x.b, r = x.r, y = n - Lstem, [bo, , bh] = q.bague;
  const bi = Math.min(stem - 4.5, bo - 3), xb = r - 21 - bh, rs = q.rspig;
  const tigeP = [[y, stem - 3.4], [y + 2, stem - PF], [n - 6, stem - PF]];
  let ext, trs;
  if (q.evase) { // H et P : ogive, lumières allongées dans le cône
    const rr = R;
    ext = [...tigeP, [n - 6, stem - 1.6], [n, stem - 1.6], [n, 27], [n + 1, 28], [n + 10, 28.3], [b - 24, rr], [b - 1, rr], [b, rs + 0.6], [b, rs], [r - 0.6, rs], [r, rs - 0.6]];
    const rm = 33;
    trs = tous(4, (a) => lu(n + 16, n + 42, a, 13, rm, 6.5), PI / 2);
  } else {
    const sl = R * (fam === 'N' ? 0.89 : 0.9), hb = fam === 'N' ? 14 : 12;
    ext = [...tigeP, [n - 6, stem - 1.6], [n, stem - 1.6], [n, sl - 1], [n + 1, sl], [b - hb - 1.5, sl], [b - hb, R - 0.5], [b - hb + 0.5, R], [b - 0.8, R], [b, R - 0.8], [b, rs], [r - 0.6, rs], [r, rs - 0.6]];
    const l = fam === 'N' ? [15, 41, 13] : [7, 23, 10];
    trs = tous(4, (a) => lu(n + l[0], n + l[1], a, l[2], sl), PI / 2);
  }
  const int = [[y, bi], [xb - 4, bi], [xb, bo - 2.5], [xb + 0.01, bo + 0.15], [r - 20, bo + 0.15], [r - 19.99, rt + 0.1], [r, rt + 0.1]];
  return fondre(PC(ext, int, trs, m), male(y + 2, n - 6, stem, { pas: q.evase ? 4 : 3 }), femelle(r - 18, r - 1, rt));
}
/** Bague indicatrice de portée (la bille y passe en force) et bague d'atterrissage. */
const bagueInd = (q) => { const [o, i, h] = q.bague, a = q.x.r - 21 - h; return fondre(C([[a, o - 0.8], [a + 0.8, o], [a + h * 0.6, o], [a + h * 0.62, o - 0.7], [a + h * 0.72, o - 0.7], [a + h * 0.74, o], [a + h - 0.8, o], [a + h, o - 0.8], [a + h, i + 1.2], [a + h - 2.5, i], [a + 2, i], [a, i + 0.8]], 'usine')); };
const epaulement = (q) => { const a = q.x.b, b = q.x.r, R = q.rep, i = q.rspig + 0.25; return fondre(C(q.fam === 'P' ? [[a, i + 7], [a + 9, R - 1], [a + 10, R], [b - 13, R], [b - 12.4, R - 1.6], [b - 10.6, R - 1.6], [b - 10, R], [b - 2, R], [b, R - 2], [b, i + 2], [b - 2, i], [a, i]] : [[a, R - 1.6], [a + 1.4, R], [b - 0.8, R], [b, R - 0.8], [b, i + 0.5], [b - 0.5, i], [a + 0.5, i], [a, i + 0.5]], q.mats.epaul || 'usine')); };
/** Corps médian de surface ou souterrain (portée des joints de propulsion). */
function corpsMedian(q) {
  const { x, R, rt, ug, fam } = q, m = q.mats.med || q.mats.corps, a = x.r, b = x.m, y = a - 18, bi = rt - 3.2, rth = q.rth;
  const pied = [[y, rt - 2.6], [y + 1.6, rt - PF], [a, rt - PF]];
  const g = [male(y + 1.6, a - 1.5, rt)];
  let ext, int, trs = [];
  const w = (p) => [[p, bi], [p + 0.01, 4.2], [p + 4, 4.2], [p + 4.01, bi]]; // appui du boulon inférieur
  if (fam === 'B') { // filetage mâle vers le corps à cliquets
    const u = rth, fin = b + 16;
    ext = ug ? [...pied, [a, R], [a + 11, R], [a + 12, R - 1], [a + 13, u + 1.6], [b - 0.5, u + 1.6], [b, u - PF], [fin - 1.5, u - PF], [fin, u - 2.4]]
      : [...pied, [a, R - 0.6], [a + 0.6, R], [a + 6, R], [a + 7.5, R * 0.93], [b, R * 0.93], [b, u - PF], [fin - 1.5, u - PF], [fin, u - 2.4]];
    int = [[y, bi], [fin, bi]];
    if (!ug) trs = tous(4, (t) => tr(a + 16, t, 4.6, R * 0.93), PI / 4);
    g.push(male(b + 1, fin - 1.5, u));
  } else {
    const tete = [[b - 18, rth + 0.1], [b, rth + 0.1]], rc = q.rcyl;
    if (ug || q.evase) ext = [...pied, [a, R - 1], [a + 1, R], [a + q.col - 5, R], [a + q.col, q.evase ? rc + 4 : R - 1], [a + q.col, rc], [b - 0.8, rc], [b, rc - 0.8]];
    else ext = [...pied, [a, R - 3], [a + 9, R - 2.4], [a + 11, R - 0.2], [b - 0.8, R - 0.2], [b, R - 1]];
    int = [[y, bi], ...(q.vis2 ? w(q.xv2 - 1) : []), [b - 18.01, bi], ...tete];
    g.push(femelle(b - 17, b - 1, rth));
  }
  g.push(PC(ext, int, trs, m));
  return fondre(g);
}
/** Corps à cliquets : fût à lumières (cliquets, tige d'assemblage), collerette évasée à encoches, filetage. */
function corpsCliquets(q) {
  const { x, R, Rs, ep, fam, rth, ug } = q, m = q.mats.cor || q.mats.corps, a = x.m, f = x.f, h = q.haut, bi = Rs - 6.5, g = [];
  const lat = [0, PI], cote = [PI / 2, -PI / 2], xc = q.cliq;
  const futE = [[f, Rs], [h - 1.2, Rs], [h, Rs - 1.2]];
  let ext, int, y = a;
  const trs = [...lat.map((t) => lu(f - (fam === 'B' ? 16 : 20), xc + 17, t, ep + 0.9, Rs, 3)), ...lat.map((t) => lu(xc + 47, xc + 71, t, ep + 0.9, Rs, 3)), ...cote.map((t) => lu(q.xrod - 7 - q.rod[0], q.xrod + 13, t, q.rod[0] * 2 + 0.8, Rs)), ...cote.map((t) => lu(f + 6, f + 22, t, 8, Rs))];
  if (fam === 'B') { // jupe taraudée, tige visible dans la gorge, collerette
    ext = [[a, R * 0.93 - 0.8], [a + 0.8, R * 0.93], [a + 19, R * 0.93], [a + 22, R * 0.87], [a + 26, R * 0.87], [a + 29, R], [f - 6, R], [f - 2, R - 2], [f, Rs + 0.8], [f, Rs], [f + 38, Rs], [f + 38.6, Rs - 1.1], [h - 1.2, Rs - 1.1], [h, Rs - 2.3]];
    int = [[a, rth + 0.1], [a + 17, rth + 0.1], [a + 17.01, bi], [h - 10, bi], [h - 10 + 0.01, 3.5], [h, 3.5]];
    g.push(femelle(a + 1, a + 16, rth));
    trs.push(...cote.map((t) => tr(a + 24, t, q.rod[0] + 0.2, R * 0.87)), ...tous(4, (t) => tr(a + 23, t, 2.6, R * 0.87), PI / 4));
  } else {
    y = a - 17;
    const pied = [[y, rth - 2.6], [y + 1.6, rth - PF], [a, rth - PF]];
    const col = q.evase ? [[a, 27], [a + 1, 28], [a + 22, 28], [a + 24, 29.5], [a + 25, q.rcol - 1], [a + 26, q.rcol], [f - 8, q.rcol], [f - 7, q.rcol - 1.6], [f - 3, q.rcol - 2.4], [f, Rs + 3], [f, Rs]]
      : [[a, R - 2.5], [a + 1, R - 1.5], [a + 15, R - 1.5], [a + 18, R - 3.6], [a + 22, R - 3.6], [a + 26, R - 1.6], [a + 40, R], [f - 7, R], [f - 3, R - 1.4], [f, Rs + 1.6], [f, Rs]];
    ext = [...pied, ...col, ...futE.slice(1)];
    const web = q.vis2 && !ug ? [[a - 2, bi], [a - 2 + 0.01, 3.1], [a + 9, 3.1], [a + 9.01, bi]] : [];
    int = [[y, rth - 4], [a - 3, Math.min(rth - 4, bi)], ...web, [h - 10, bi], [h - 10 + 0.01, 3.5], [h, 3.5]];
    if (rth - 4 > bi) int.splice(1, 1, [a - 3, rth - 4], [a - 2.99, bi]);
    g.push(male(y + 1.6, a - 1.5, rth));
    const rc = q.evase ? 28 : R - 1.5;
    // lumières de la gorge (la tige inférieure s'y loge en souterrain) et encoches de la collerette
    trs.push(...cote.map((t) => tr(a + 11, t, q.rod[0] + (ug ? 1.6 : 0.8), rc)));
    trs.push(...tous(4, (t) => lu(a + (q.evase ? 29 : 27), f - (q.evase ? 10 : 9), t, q.evase ? 9 : 7.5, R), PI / 4));
  }
  g.push(PC(ext, int, trs, m, { seg: 48 }));
  return fondre(g);
}
/** Boîtier de rappel : lumières des cliquets et de leurs becs, trous d'extraction, tige, encoches ouvertes en bas. */
function boitier(q) {
  const { x, Rcase: R, icase: ri, ep } = q, m = q.mats.case, a = x.f + 0.6, t = x.t, xc = q.cliq, lat = [0, PI], cote = [PI / 2, -PI / 2], dR = q.rod[0];
  const enc = q.evase ? 20 : q.fam === 'N' ? 16 : 13, pr = q.evase ? 27 : 22;
  const trs = [
    ...lat.map((u) => lu(a + 6, xc + 13, u, ep + 1.6, R, 1.5)), // cliquets
    ...lat.map((u) => lu(xc + 45, xc + 72, u, ep + 1.6, R, 1.5)), // becs
    ...cote.map((u) => lu(a - 40, a + pr, u, enc, R, enc * 0.3)), // encoches
    ...cote.map((u) => tr(q.xrod, u, dR + 0.15, R)), // tige d'assemblage
    ...tous(4, (u) => tr(a + (q.evase ? 14 : 19), u, q.evase ? 5 : 4.2, R), PI / 4),
    ...tous(4, (u) => tr(q.xrod - (q.evase ? 46 : 32), u, 3.6, R), PI / 4),
  ];
  const e = 1;
  let ext = [[a, R - 0.8], [a + 0.8, R], [t - e, R], [t, R - e]], int = [[a, ri], [t - 6, ri], [t, ri + 1.6]];
  if (q.evase) { // tête de prise, gorge d'extraction et ses trous
    ext = [[a, R - 0.8], [a + 0.8, R], [t - 109, R], [t - 94, 26], [t - 67, 26], [t - 45, R], [t - e, R], [t, R - e]];
    int = [[a, ri], [t - 109, ri], [t - 98, 21], [t - 64, 21], [t - 44, 27], [t - 8, 27], [t, 29.5]];
    trs.push(...tous(6, (u) => tr(t - 104, u, 4.6, R - 2), PI / 6), ...tous(4, (u) => tr(q.xpin, u, 4.3, 26), 0), ...tous(4, (u) => tr(t - 88, u, 3, 26), PI / 4));
  } else if (q.fam === 'N') trs.push(...tous(6, (u) => tr(q.xpin, u, 5.2, R), PI / 2));
  else trs.push(...tous(4, (u) => tr(q.xpin, u, 4.2, R), 0), ...tous(4, (u) => tr(t - 38, u, 4, R)), ...lat.flatMap((u) => [tr(t - 60, u, 4.2, R), tr(t - 76, u, 2.4, R)])); // P007 : trous en file sur la face de la tige et sur celle des cliquets
  return fondre(graver(PC(ext, int, trs, m, { seg: 40 }), a, t, ri + 1.5, m), q.evase ? null : aretesTrous(trs, R * MM, 'acier', { l: 0.0009, x0: a * MM, x1: t * MM }));
}
/** Contours du cliquet : pied dans la collerette, rampe, épaule de verrouillage (face vers le haut), col, bec. */
function contourCliquet(q) {
  const { rl, rn, Rs, cliq: X, x } = q, f = x.f, re = Rs - 1, pi = Rs - 13, P = q.fam === 'P', d = P ? 5 : 0;
  const bas = f - (q.fam === 'B' ? 14 : 17);
  return arrondi([
    [bas, pi + 2, 1.5], [bas, re, 2], [bas + 5, re + 2, 1.5], [bas + 11, re + 0.6, 1.5], [bas + 13, re - 4.5, 2], [f + 8, re - 4, 3], // talon
    [X - 14 - d, rl - 1.5, 2.5], [X - 9, rl, 2], [X + 8, rl, 1.2], [X + 9 + d * 0.4, Rs - 7.3, 2.5], // rampe et épaule
    [X + 47, Rs - 7.3, 5], [X + 56, re - 2.5, 3], [X + 60, rn, 1.6], [X + 68, rn, 1.4], [X + 69, pi + 6, 2], [X + 58, pi + 2, 4], // col et bec
    [X + 36, pi - 0.5, 4], [X + 13, pi - 0.5, 4], [X + 2, pi + 6.5, 4], [X - 9, pi + 6.5, 4], [X - 19, pi - 0.5, 4], [f + 3, pi - 1, 4], // dos en S qui suit la rampe (P007, repère 7)
  ]);
}

// ------------------------------------------------------------------ joints, clapets, rondelles
const clapet = (a, b, R, r) => { const e = b - a; return fondre(C([[a, R - e * 0.42], [a + e * 0.42, R - 0.3], [a + e * 0.55, R], [b - 1, R], [b, R - 1], [b, r + 0.6], [b - 0.6, r], [a + 0.6, r], [a, r + 0.6]], 'jauneClapet', { seg: 80 })); };
const plate = (a, b, R, r, m) => fondre(tb(a, b, R, r, m, 0.35, 72));
const conique = (a, b, R, r, m, sens) => { const p = [[a, R - 9], [a + 1.4, R - 8], [b - 1.8, R - 0.4], [b - 1.2, R], [b, R], [b, r], [a, r]]; return fondre(C(sens > 0 ? p : p.map(([u, v]) => [a + b - u, v]).reverse(), m, { seg: 72 })); };
/** Joint de propulsion supérieur (jupe à lèvre) et inférieur (bombé). */
const jointHaut = (a, b, R, r, m) => fondre(C([[a, R - 1.5], [a + 1.5, R], [a + 4, R], [b - 7, R - 0.5], [b - 5.6, R - 1.5], [b - 4.2, R - 0.4], [b - 1, R - 0.4], [b, R - 1.4], [b, r + (R - r) * 0.55], [b - 8, r + 0.2], [b - 9, r], [a, r]], m, { seg: 80 }));
function jointBas(a, b, R, r, m) { const l = []; for (let i = 0; i <= 12; i++) { const t = i / 12; l.push([a + 1 + (b - a - 2) * t, R - 3.2 * Math.abs(2 * t - 0.9) ** 2.4]); } return fondre(C([[a, r + 3], ...l, [b, r + 3], [b, r], [a, r]], m, { seg: 80 })); }

// ------------------------------------------------------------------ étiquettes d'avertissement (P092)
function etiquette(l, h, ug) {
  const g = new THREE.Group(), sh = new THREE.Shape(), a = l / 2 * MM, b = h * MM, c = 3 * MM;
  sh.moveTo(-a + c, 0); sh.lineTo(a - c, 0); sh.quadraticCurveTo(a, 0, a, -c); sh.lineTo(a, -b + c); sh.quadraticCurveTo(a, -b, a - c, -b); sh.lineTo(-a + c, -b); sh.quadraticCurveTo(-a, -b, -a, -b + c); sh.lineTo(-a, -c); sh.quadraticCurveTo(-a, 0, -a + c, 0);
  const t = new THREE.Path(); t.absarc(0, -5 * MM, 2.6 * MM, 0, TAU, false); sh.holes.push(t); // contour horaire, trou direct : sinon sa paroi est à l'envers
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.6 * MM, bevelEnabled: false, curveSegments: 16 }), M('usine')));
  if (typeof document === 'undefined') return g;
  const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 640; const k2 = c2.getContext('2d');
  k2.fillStyle = '#f4f4f0'; k2.fillRect(0, 0, 1024, 640); k2.fillStyle = '#e2701d'; k2.fillRect(0, 0, 1024, 190);
  const tri = (x, y, s) => { k2.beginPath(); k2.moveTo(x, y - s); k2.lineTo(x + s * 0.95, y + s * 0.65); k2.lineTo(x - s * 0.95, y + s * 0.65); k2.closePath(); k2.fillStyle = '#f5c518'; k2.fill(); k2.lineWidth = s * 0.12; k2.lineJoin = 'round'; k2.strokeStyle = '#111'; k2.stroke(); k2.fillStyle = '#111'; k2.font = `900 ${s}px Arial`; k2.textAlign = 'center'; k2.fillText('!', x, y + s * 0.5); k2.textAlign = 'left'; };
  tri(270, 110, 62); k2.fillStyle = '#111'; k2.font = '900 100px Arial'; k2.fillText('WARNING', 360, 143);
  k2.font = 'italic 33px Arial';
  (ug ? ['Read the entire safety', 'warning prior to use.'] : ['Product not intended for above', 'zero degree or up hole drilling.', 'Utilize product on down holes only.', 'Failure to do so could result in', 'serious injury or death.', 'Read the entire safety warning', 'prior to use.']).forEach((s, i) => { k2.font = i > 4 || ug ? '700 33px Arial' : 'italic 33px Arial'; k2.fillText(s, 40, 260 + i * 54); });
  tri(810, 440, 140);
  const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const p = new THREE.Mesh(new THREE.PlaneGeometry((l - 4) * MM, (h - 13) * MM), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, name: 'etiquetteAvertissement' }));
  p.position.set(0, (-h / 2 - 4.5) * MM, 0.75 * MM); g.add(p);
  return g;
}

// ------------------------------------------------------------------ assemblage d'une tête
function tete(api, q) {
  const { x, R, o, mats: mm, ug, fam } = q, E = eclate(api, q.tourne);
  // rangée du haut du dessin (boîtier → corps inférieur) et rangée du bas (contre-écrou → chapeau) ; ordre du dessin
  let nh = 1000, na = 1000;
  const h = (ref, ob, op = {}) => { E.part(ref, ob, { rang: 'H', ordre: nh--, ...op }); return ob; };
  const a = (ref, ob, op = {}) => { E.part(ref, ob, { rang: 'A', ordre: na--, ...op }); return ob; };
  // --- cotes déduites
  q.but = { B: [17.3, 9, 1], N: [25, 12, 1], H: [29.3, 9, 2], P: [29.3, 9, 2] }[fam];
  q.rspig = { B: R - 1.6, N: R - 2, H: R - 1.9, P: R - 1.9 }[fam];
  q.rcyl = q.evase ? 28 : 23; q.rcol = 35; q.rth = { B: 16.2, N: 18.6, H: 22, P: 22 }[fam];
  q.col = q.evase ? 22 : 15; q.prof = Math.min(q.Lstem - (x.n - x.s) + 2, x.s - x.v - (q.evase ? 8 : 12));
  q.haut = q.evase ? x.f + 168 : fam === 'N' ? x.f + 190 : x.f + 148; q.xrod = q.haut - (fam === 'N' ? 62 : q.evase ? 48 : 50);
  q.cliq = x.f + (fam === 'B' ? 34 : q.evase ? 35 : 41); q.xpin = q.evase ? x.t - 78 : fam === 'N' ? x.t - 45 : x.t - 22;
  const bas = x.c - q.thc + 1, xv2 = x.r + (q.evase ? 16 : 14); q.xv2 = xv2;
  const ht = { B: [9, 34, 0, 8, 12], N: [12, 44, 3, 11, 15], H: [12, 58, 3, 11, 15], P: [12, 58, 3, 11, 15] }[fam]; // roulement, ressort, rondelle, roulement, écrou
  const st = []; let y = bas; for (const l of ht) { st.push([y - l, y]); y -= l; }
  q.bout = y - 5; q.f1 = bas;
  // --- partie haute
  h(o.boitier, boitier(q));
  h(o.boulon, boulon(q.haut + 2.6, q.bolt, -1, mm.boulon));
  h(o.rond, rondelle(q.haut, mm.rond));
  h(o.res, ressort((q.xrod + q.rod[0] + 0.2) * MM, (q.haut - 10.2) * MM, 4.55 * MM, 0.62 * MM, fam === 'B' ? 13 : 17, 'ressort', { rad: 6, tour: 18 }));
  h(o.tige, tige(q.xrod, q.rod[0], q.rod[1], mm.tige || 'acierFonce'));
  const cc = contourCliquet(q);
  h(o.corps, corpsCliquets(q));
  const dl = (q.rl + 36) * MM;
  E.part(o.cliq, cliquet(cc, q.ep, 1, mm.cliquet), { suit: o.corps, dec: [0, dl, 0] });
  E.part(o.cliq, cliquet(cc, q.ep, -1, mm.cliquet), { suit: o.corps, dec: [q.evase ? 0.18 : 0.16, dl + (q.rl + q.Rs - 12) * MM, 0] });
  { const r = q.Rs - 13 - 0.6, s = ressort(-r * MM, r * MM, 3.4 * MM, 0.4 * MM, 7, 'ressort', { rad: 6, tour: 18 }), g = new THREE.Group(); g.add(tourner(s, 'y')); g.position.x = (q.cliq + 22) * MM; E.part(o.resc, fondre(g), { suit: o.corps, dec: [24 * MM, dl * 0.72, 0] }); }
  if (ug && o.boulon2) { // tige, rondelle et boulon inférieurs, tête en bas
    const xr = x.m + (fam === 'B' ? 24 : 11), L = fam === 'B' ? 50 : xr - xv2 - 4 + 10, xt = fam === 'B' ? xr - 40 : xv2 + 0;
    h(o.tige, tige(xr, q.rod[0], (fam === 'B' ? R * 0.87 : q.evase ? 28 : R - 1.5) * 2 - 0.6, mm.tige || 'acierFonce'));
    h(o.rond, rondelle(xt - 3.8, mm.rond));
    h(o.boulon2, boulon(xt - 3.8, fam === 'B' ? L : xr - xt + 13, 1, mm.boulon));
  } else if (o.deuxBoulons) h(o.boulon, boulon(xv2 - 1, x.m + 7 - xv2, 1, mm.boulon));
  const corpsMed = () => h(o.med, corpsMedian(q));
  if (!ug) corpsMed();
  if (o.manchon) { // PU : manchon poli par-dessus le corps médian, porte les deux joints
    const u = x.r + q.col + 0.2, w = x.m + 23.6;
    h(o.manchon, fondre(C([[u, 35.5], [u + 1, 36.5], [w - 10, 36.5], [w - 8, 40.5], [w - 0.8, 40.5], [w, 39.7], [w, 36], [w - 8, 28.3], [u, 28.3]], 'inox')));
  }
  if (ug) {
    const [u0, l1, l2, Rj, rj] = q.joints; const u = x.r + u0;
    h(o.j1, jointHaut(u + l2 + 0.4, u + l2 + l1, Rj, rj, mm.joint1 || 'bleuJoint'));
    h(o.j2, jointBas(u, u + l2, Rj + 0.5, rj, mm.joint2 || jointFonce()));
    if (!q.epaulAvant) corpsMed();
  }
  h(o.epaul, epaulement(q));
  if (q.epaulAvant) corpsMed();
  h(o.bille, bille(q.bille * MM, 'poli', [(x.r - 23.4 + Math.sqrt(q.bille ** 2 - q.bague[1] ** 2)) * MM, 0, 0]));
  h(o.bague, bagueInd(q));
  h(o.inf, corpsInferieur(q));
  // --- partie basse
  a(o.nut, contreEcrou(q));
  a(o.broche, broche(q));
  const r1 = q.sh[0] + 0.3;
  if (fam === 'P') { // rondelles coniques de part et d'autre, clapets au diamètre P
    const v = x.v, Rv = 48.5;
    a(o.con, conique(v - 5, v, Rv, r1, mm.rondV || 'usine', -1)); a(o.clap, clapet(v - 14, v - 5, Rv, r1)); a(o.rondV, plate(v - 17, v - 14, Rv, r1, mm.rondV || 'usine'));
    a(o.clap, clapet(v - 26, v - 17, Rv, r1)); a(o.con, conique(v - 31, v - 26, Rv, r1, mm.rondV || 'usine', 1));
  } else {
    let v = x.v; const e = (x.v - x.h) / 2, w = 2.8, Rv = R - (q.evase ? 1.4 : 0.3);
    for (let i = 0; i < 2; i++) { a(o.clap, clapet(v - e + w, v, Rv, r1)); a(o.rondV, plate(v - e, v - e + w, R, r1, mm.rondV || 'usine')); v -= e; }
  }
  const [bR, bL, bn] = q.but;
  for (let i = 0; i < bn; i++) a(o.but, buteeB(x.h - (i + 1) * bL, x.h - i * bL - 0.2, bR, r1));
  a(o.log, logement(q));
  const r2 = q.sh[1] + 0.2;
  if (fam === 'B') a(o.but, buteeB(...st[0], 17.3, r2)); else a(o.sus, buteeB(...st[0], Math.min(20, q.thr - 2.2), r2));
  const rsp = fam === 'B' ? 12.6 : 19.4;
  a(o.vert, fam === 'B' ? fondre(ressort(st[1][0] * MM, st[1][1] * MM, 11.2 * MM, 1.75 * MM, 5, 'vertRessort', { rad: 12, tour: 36 })) : ressortPlat(st[1][0], st[1][1], rsp, 11.4, 5.5, 'vertRessort'));
  if (o.rondR) a(o.rondR, plate(...st[2], 19, r2, mm.rondR || 'acier'));
  a(o.roul, roulement(...st[3], fam === 'B' ? 17 : 19.6, r2));
  { const [p0, p1] = st[4], sp = (fam === 'B' ? 25 : 28.5) * MM, d = q.sh[1] * 2 * MM, mt = mm.ecrou || 'zingueJaune'; a(o.ecr, fondre(ecrou((p0 + 4) * MM, p1 * MM, sp, d, mt), C([[p0, 11], [p0 + 1.5, sp / 2 / MM - 1.8], [p0 + 4.4, sp / 2 / MM - 0.8], [p0 + 4.4, q.sh[1] + 0.2], [p0, q.sh[1] + 0.2]], mt, { seg: 48 }))); }
  a(o.chap, chapeau(q));
  if (o.graisseur) { const g = new THREE.Group(); g.add(graisseur(88, 33, PI / 2)); E.part(o.graisseur, fondre(g), { suit: o.chap, dec: [0, -0.06, 0.02] }); }
  if (o.bouchon) { const c = T([[0, 4.6], [0.8, 5.2], [6.5, 5], [8.5, 3.6], [9, 0]], 'bleuJoint', { seg: 28 }), g = new THREE.Group(), s = new THREE.Group(); s.add(c); c.rotation.z = PI / 2; g.add(s); s.position.y = 38 * MM; g.rotation.x = PI / 2; g.position.x = 88 * MM; E.part(o.bouchon, fondre(g), { suit: o.chap, dec: [0, -0.085, 0.02] }); }
  if (o.adapt) {
    const ri = 34.4;
    a(o.bille, bille(q.bille * MM, 'poli', [15.2 * MM, 0, 0]));
    const Re = 49;
    a(o.adapt, fondre(C([[0, Re - 6.5], [1, Re - 5.9], [18, Re - 5.9], [18, Re - 5], [19, Re], [75, Re], [76, Re - 1], [76, ri + 1.5], [75, ri + 0.1], [46, ri + 0.1], [45, 33], [38, 27], [30, 23.6], [24, 20], [14, 18], [8, 14.6], [6, 13], [0, 13]], mm.adapt || mm.corps), male(1, 17, Re - 5, { pas: 4, m: 'acierFonce' }), femelle(47, 75, ri, { pas: 4 })));
  }
  if (o.protege) a(o.protege, fondre(C([[-14, R - 1.6], [-13, R - 0.6], [-1.6, R - 0.6], [-0.6, R - 1.6], [-0.6, R - 4.4], [15, R - 4.4], [16, R - 5.2], [16, R - 6.6], [-14, R - 6.6]], mm.corps), male(0.6, 15, R - 3.5, { pas: 4, m: 'acierFonce' })));
  // --- goupille de sûreté et étiquettes
  const Rp = q.evase ? 26 : q.Rcase, La = Rp * 2 + 22;
  if (o.surete) E.part(o.surete, surete(q.xpin, La, fam === 'N' ? 15 : 12), { suit: o.boitier, dec: [0, 0.095, 0] });
  if (o.anneau) {
    const zc = La / 2 - 4 + (12 - 1.6) * 0.7, yc = -(12 - 1.6) * 0.7, y0 = yc - 12 - 8.5, X = q.xpin; // l'anneau porte-étiquettes pend de celui de la goupille
    const an = new THREE.Group(); for (const d of [-0.8, 0.8]) { const t = new THREE.Mesh(new THREE.TorusGeometry(9.5 * MM, 0.8 * MM, 8, 40), M('acier')); t.position.set(X * MM, y0 * MM, (zc + d) * MM); an.add(t); }
    E.part(o.anneau, fondre(an), { suit: o.boitier, dec: [0.03, 0.085, 0] });
    const et = (l, hh, u, dz, inc) => { const g = etiquette(l, hh, u); g.position.set(X * MM, (y0 - 9.5 + 5) * MM, (zc + dz) * MM); g.rotation.z = inc; g.updateMatrixWorld(true); const w = new THREE.Group(); w.add(g); return w; };
    E.part(o.et1, et(72, 48, false, 1.4, 0.05), { suit: o.boitier, dec: [-0.07, 0.2, 0] });
    E.part(o.et2, et(72, 48, true, -2.6, -0.28), { suit: o.boitier, dec: [0.03, 0.2, 0] });
  }
  E.poser(['H', 'A'], { ecart: q.ecart ?? 0.014 });
  return { view: { ...VUE, anchors: { shoulder: x.b * MM, latch: q.cliq * MM, top: x.t * MM } } };
}
const JF = {}; function jointFonce() { return (JF.m ||= (() => { const m = M('bleuJoint').clone(); m.color.setHex(0x34367f); m.name = 'caoutchoucBleuFonce'; return m; })()); }
const bleuClair = () => (JF.c ||= (() => { const m = M('bleuJoint').clone(); m.color.setHex(0x2f78d8); m.name = 'caoutchoucBleuClair'; return m; })());

// ------------------------------------------------------------------ repères de chaque planche
const commun = { boitier: '1', boulon: '2', rond: '3', res: '4', tige: '5', resc: '6', cliq: '7', corps: '8' };
const surf = { ...commun, med: '9', epaul: '10', bille: '11', bague: '12', inf: '13', nut: '14', broche: '15' };
const xN = { c: 178, h: 46, v: 29, s: 69, n: 41, b: 71, r: 20, m: 51, f: 55, t: 265 };
const xH = { c: 180, h: 147, v: 26, s: 80, n: 43, b: 84, r: 22, m: 70, f: 57, t: 280 };
const xP = { c: 205, h: 147, v: 31, s: 80, n: 43, b: 84, r: 38, m: 70, f: 57, t: 280 };
const xB = { c: 168, h: 33, v: 21, s: 55, n: 25, b: 50, r: 18, m: 26, f: 50, t: 205 };
const Pd = { fam: 'P', evase: true, bille: 15.87, bague: [20.6, 14.6, 15], rep: 51, rl: 52 };

export default {
  P007: (api) => tete(api, conf(B, { ...surf, clap: '16', rondV: '17', but: '18', log: '19', vert: '20', roul: '21', ecr: '22', chap: '23', surete: '24' }, xB, { tourne: 0.58, mats: { ecrou: 'inox' } })),
  P019: (api) => tete(api, conf(N, { ...surf, clap: '16', rondV: '17', but: '18', log: '19', sus: '20', vert: '21', rondR: '22', roul: '23', ecr: '24', chap: '25', surete: '26' }, xN, { vis2: true })),
  P035: (api) => tete(api, conf(H, { ...surf, clap: '16', rondV: '17', but: '18', log: '19', sus: '20', vert: '21', rondR: '22', roul: '23', ecr: '24', chap: '25', surete: '26' }, xH, { evase: true, mats: { rondR: 'noir' } })),
  P050: (api) => tete(api, conf(H, { ...commun, med: '9', epaul: '10', bille: '27', bague: '12', inf: '13', nut: '14', broche: '15', clap: '16', con: '17', rondV: '18', but: '19', log: '20', sus: '21', vert: '22', rondR: '23', roul: '24', ecr: '25', chap: '26', adapt: '28' }, xP, { ...Pd, mats: { corps: 'olive', rondR: 'zingueJaune', ecrou: 'acierFonce' } })),
  P065: (api) => tete(api, conf(B, { ...commun, boulon2: '9', j1: '10', j2: '11', med: '12', epaul: '13', bille: '14', bague: '15', inf: '16', nut: '17', broche: '18', clap: '19', rondV: '20', but: '21', log: '22', vert: '23', roul: '24', ecr: '25', chap: '26', surete: '27', protege: '28' },
    { ...xB, r: 9, m: 54 }, { ug: true, joints: [13, 19, 21.6, 22.6, 17.95], rspigUG: true, mats: { ecrou: 'inox' } })),
  P074: (api) => tete(api, conf(N, { ...commun, boulon2: '2', j1: '9', j2: '10', med: '11', epaul: '12', bille: '13', bague: '14', inf: '15', nut: '16', broche: '17', clap: '18', rondV: '19', but: '20', log: '21', sus: '22', vert: '23', rondR: '24', roul: '25', ecr: '26', chap: '27' },
    { ...xN, r: 10, m: 67 }, { ug: true, vis2: true, joints: [15.2, 25, 26.6, 29.6, 23.1], mats: { cliquet: 'noir', tige: 'olive', rondV: 'acierFonce', rondR: 'noir' } })),
  P083: (api) => tete(api, conf(H, { ...commun, boulon2: '2', j1: '9', j2: '10', med: '11', epaul: '12', bille: '13', bague: '14', inf: '15', nut: '16', broche: '17', clap: '18', rondV: '19', but: '20', log: '21', sus: '22', vert: '23', rondR: '24', roul: '25', ecr: '26', chap: '27' },
    { ...xH, r: 20, m: 86 }, { ug: true, evase: true, vis2: true, joints: [22.2, 30, 33.6, 38.4, 28.1], mats: { cliquet: 'noir', tige: 'olive', log: 'acierFonce', rondV: 'acier', ecrou: 'inox' } })),
  P092: (api) => tete(api, conf(H, { ...commun, manchon: '9', j1: '10', j2: '11', med: '12', epaul: '13', bille: '14', bague: '15', inf: '16', nut: '17', broche: '18', con: '19', clap: '20', rondV: '21', but: '22', log: '23', sus: '24', vert: '25', chap: '26', rondR: '27', roul: '28', ecr: '29', graisseur: '30', adapt: '31', bouchon: '32', surete: '33', anneau: '34', et1: '35', et2: '36' },
    { ...xP, m: 86 }, { ...Pd, ug: true, epaulAvant: true, joints: [23, 31, 33, 50.4, 36.6], mats: { corps: 'acierFonce', case: 'acierFonce', cor: 'noir', med: 'noir', cliquet: 'noir', tige: 'acier', boulon: 'acier', log: 'acierFonce', epaul: 'acierFonce', rondV: 'noir', ecrou: 'acier', joint1: bleuClair(), joint2: bleuClair() } })),
};
