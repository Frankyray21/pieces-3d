// Cotes et petites pièces communes à la moitié « structure » de la Cubex/MRI 6200 refaite à neuf.
// Repère de la machine (P01) : X vers le mât, Y vers le haut, sol à y = 0, Z positif côté réservoir de lubrification.
import { S, THREE, M, PI, G, T, rr, conge, tz as tz0, tx as tx0, ty as ty0, imprime, versAxe, mSoud } from '../cubex-mri-5200/outils.js';
import { mat } from '../../viewer/materials.js';

export const PO = 0.0254;
/** Trous ronds en polygones selon leur grosseur : l'œil n'y perd rien, le modèle beaucoup de triangles. */
const trousLegers = (l = []) => l.map((h) => { if (Array.isArray(h[0])) return h; const [x, y, r] = h, n = r < 0.006 ? 10 : r < 0.016 ? 14 : r < 0.05 ? 24 : 44; return Array.from({ length: n }, (_, i) => { const a = (-(i + 0.5) / n) * 2 * PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }); });
const leger = (f) => (pts, ep, m, o = {}) => f(pts, ep, m, { ...o, trous: trousLegers(o.trous) });
export const tz = leger(tz0), tx = leger(tx0), ty = leger(ty0);
/** Vis à six pans chanfreinée sur sa rondelle, le long d'un axe ; un seul maillage. */
export function vis(pts, d = 0.0127, { axis = 'y', m = M.boulon, rondelle = true, tete = 'hex' } = {}) {
  const e = rondelle ? Math.max(d * 0.16, 0.0012) : 0, h = d * 0.64, R = tete === 'hex' ? d * 0.866 : d * 0.75, n = tete === 'hex' ? 6 : 14, pr = [];
  const tr = (prof, k) => { for (let i = 0; i < k; i++) { const a = (i / k) * 2 * PI, b = ((i + 1) / k) * 2 * PI; for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], p = (r, y, t) => [Math.cos(t) * r, y, Math.sin(t) * r]; if (r0) pr.push(p(r0, y0, a), p(r1, y1, a), p(r0, y0, b)); if (r1) pr.push(p(r0, y0, b), p(r1, y1, a), p(r1, y1, b)); } } };
  if (rondelle) tr([[d * 1.05, 0], [d * 1.05, e], [R * 0.9, e]], 14);
  tr([[R, e], [R, e + h * 0.86], [R * 0.87, e + h], [0, e + h]], n);
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(pr.flat(), 3)); g0.computeVertexNormals();
  const dir = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[axis.slice(-1)].map((v) => (axis[0] === '-' ? -v : v));
  const o = new THREE.Group();
  for (const [i, p] of pts.entries()) { const q = new THREE.Mesh(g0, mat(m)); versAxe(p, dir).decompose(q.position, q.quaternion, q.scale); q.rotateY(i * 0.73); o.add(q); }
  return o;
}
/** Cordon de soudure droit ou brisé, écaillé, léger : un anneau de quatre côtés par écaille. */
export function soud(pts, e = 0.008, m = 'red') {
  const P = [], I = [], q = pts.map((p) => new THREE.Vector3(...p));
  for (let k = 0; k < q.length - 1; k++) {
    const a = q[k], d = q[k + 1].clone().sub(a), L = d.length(); if (L < 1e-5) continue;
    d.divideScalar(L); const u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = new THREE.Vector3().crossVectors(d, u);
    const n = Math.max(2, Math.min(70, Math.round(L / (e * 1.15)))), o = P.length / 3;
    for (let i = 0; i <= n; i++) {
      const r = (e / 2) * (i === 0 || i === n ? 0.55 : i % 2 ? 1.06 : 0.88), c = a.clone().addScaledVector(d, (L * i) / n);
      for (let j = 0; j < 5; j++) { const t = (j / 5) * 2 * PI + 0.3, w = c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r); P.push(w.x, w.y, w.z); }
      if (i) for (let j = 0; j < 5; j++) { const A = o + (i - 1) * 5 + j, B = o + (i - 1) * 5 + ((j + 1) % 5); I.push(A, B, A + 5, B, B + 5, A + 5); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return new THREE.Mesh(g, mat(mSoud(m)));
}
/** Cordon circulaire écaillé, léger (rayon R, largeur e), axe y par défaut. */
export function cordon(R, e, m = 'red', axis = 'y') {
  const n = Math.max(16, Math.min(40, Math.round((R * 2 * PI) / (e * 1.1)))), geo = new THREE.TorusGeometry(R, e / 2, 4, n), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 0.88 + 0.2 * Math.abs(Math.sin((a * n) / 2 + 0.4)), cx = Math.cos(a) * R, cy = Math.sin(a) * R; p.setXYZ(i, cx + (p.getX(i) - cx) * k, cy + (p.getY(i) - cy) * k, p.getZ(i) * k); }
  geo.computeVertexNormals(); geo.rotateX(PI / 2);
  const o = new THREE.Mesh(geo, mat(mSoud(m)));
  return T(G(o), null, axis === 'z' ? [PI / 2, 0, 0] : axis === 'x' ? [0, 0, PI / 2] : [0, 0, 0]);
}
/** Filets d'un taraudage vus dans l'alésage : profil en dents de scie, sans tores. */
export const filets = (ri, h0, n = 3, pas = 0.003) => S.lathe([[ri + 0.0002, h0], ...Array.from({ length: n }, (_, k) => [[ri - 0.0007, h0 - k * pas - pas * 0.3], [ri + 0.0002, h0 - k * pas - pas * 0.75]]).flat()], 'steel', { seg: 14 });
export const BAS = 0.11;          // dessous du châssis au-dessus du sol
/** Poses de P02, P03 et P04 dans la machine : le toit y est tourné d'un demi-tour (pattes inclinées vers le mât). */
export const POSES = {
  P02: { pos: [1.483, 0.9044, 0], rot: [0, PI, 0] },
  P03: { pos: [1.595, 0.7804, 0], rot: [0, 0, 0] },
  P04: { pos: [-0.294, 0.674, 0], rot: [0, 0, 0] },
};
/** Point d'un assemblage vers la machine. */
export const versMachine = (vue, p) => { const { pos, rot } = POSES[vue]; return new THREE.Vector3(...p).applyEuler(new THREE.Euler(...rot)).add(new THREE.Vector3(...pos)).toArray(); };

/** Bague soudée taraudée le long de Z : corps, alésage fileté sombre, cordon au pied. p = centre au ras de la tôle, s = sens. */
export function bague(p, r, ri, L, s = 1, m = 'red') {
  const g = G(
    S.lathe([[ri, 0], [r, 0], [r, L - 0.0015], [r - 0.0015, L], [ri + 0.002, L], [ri, L - 0.002], [ri, 0.004]], m, { seg: 28 }),
    T(S.cyl(ri * 1.01, 0.002, 'darkSteel', { seg: 28 }), [0, 0.004, 0]),
    filets(ri, L - 0.0025, 4),
    T(cordon(r + 0.001, 0.006, m), [0, 0.001, 0]),
  );
  return T(G(T(g, null, [s > 0 ? PI / 2 : -PI / 2, 0, 0])), p);
}
/** Bague le long d'une direction quelconque. */
export function bagueDir(p, dir, r, ri, L, m = 'red') {
  const g = G(S.lathe([[ri, 0], [r, 0], [r, L - 0.0015], [r - 0.0015, L], [ri + 0.002, L], [ri, L - 0.002], [ri, 0.004]], m, { seg: 30 }), T(S.cyl(ri * 1.01, 0.002, 'darkSteel', { seg: 24 }), [0, 0.004, 0]), T(cordon(r + 0.001, 0.005, m), [0, 0.001, 0]));
  versAxe(p, dir).decompose(g.position, g.quaternion, g.scale);
  return G(g);
}
/** Autocollant du constructeur, redessiné d'après le cartouche des dessins : fond noir, « O » rouge à trois billes. */
export const logo = (w) => imprime('logo-6200', w, w * 0.56, (g, W, H) => {
  g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, W, H); g.fillStyle = '#111214'; g.fillRect(H * 0.04, H * 0.04, W - H * 0.08, H - H * 0.08);
  g.fillStyle = '#f4f4f0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ecrit = (t, y, h, l, gras = 900) => { g.save(); g.font = `${gras} ${h}px Arial Black, Arial, sans-serif`; g.translate(W / 2, y); g.scale(l / g.measureText(t).width, 1); g.fillText(t, 0, 0); g.restore(); };
  ecrit('MACHINES', H * 0.17, H * 0.17, W * 0.56); ecrit('INTERNATIONAL', H * 0.85, H * 0.13, W * 0.62);
  g.fillRect(W * 0.2, H * 0.265, W * 0.6, H * 0.014); g.fillRect(W * 0.2, H * 0.755, W * 0.6, H * 0.014);
  g.font = `900 ${H * 0.44}px Arial Black, Arial, sans-serif`; const mot = (t, x, l) => { g.save(); g.translate(x, H * 0.53); g.scale(l / g.measureText(t).width, 1); g.fillText(t, 0, 0); g.restore(); };
  mot('R', W * 0.17, W * 0.2); mot('GER', W * 0.71, W * 0.44);
  g.fillStyle = '#c8161d'; g.beginPath(); g.ellipse(W * 0.375, H * 0.52, W * 0.115, H * 0.185, 0, 0, 7); g.fill();
  g.fillStyle = '#111214'; for (const [a, b] of [[-0.055, 0.075], [0, 0], [0.055, -0.075]]) { g.beginPath(); g.arc(W * (0.375 + a), H * (0.52 + b), H * 0.045, 0, 7); g.fill(); }
}, { fond: '#111214' });
/**
 * Écusson découpé des machines (photos 2, 3 et 11 d'une 6200) : fond crème en croix, « MACHINES » et « INTERNATIONAL » clairs sur deux
 * bandeaux noirs, « ROGER » noir entre les deux, « O » rouge à trois billes. Face +Z, largeur w. fond : teinte du vinyle.
 */
export function ecusson(w, fond = '#e6e2d2') {
  const h = w * 0.6, a = w / 2, b = h * 0.265, e = w * 0.315, f = h / 2;
  const c = conge([[a, -b], [a, b], [e, b], [e, f], [-e, f], [-e, b], [-a, b], [-a, -b], [-e, -b], [-e, -f], [e, -f], [e, -b]].reverse(), w * 0.018, 3);
  const o = imprime(`ecusson-${w}-${fond}`, w, h, (g, W, H) => {
    const mot = (t, x, y, k, l, col) => { g.save(); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${k * H}px Arial Black, Arial, sans-serif`; g.translate(x * W, y * H); g.scale((l * W) / g.measureText(t).width, 1); g.fillText(t, 0, 0); g.restore(); };
    g.fillStyle = '#17181a'; g.fillRect(W * 0.215, H * 0.045, W * 0.57, H * 0.185); g.fillRect(W * 0.215, H * 0.775, W * 0.57, H * 0.18);
    mot('MACHINES', 0.5, 0.145, 0.165, 0.5, fond); mot('INTERNATIONAL', 0.5, 0.87, 0.125, 0.51, fond);
    mot('R', 0.135, 0.515, 0.5, 0.17, '#17181a'); mot('GER', 0.695, 0.515, 0.5, 0.51, '#17181a');
    g.fillStyle = '#b8161c'; g.beginPath(); g.ellipse(W * 0.32, H * 0.505, W * 0.098, H * 0.2, 0, 0, 7); g.fill();
    g.fillStyle = fond; for (const q of [-1, 0, 1]) { g.beginPath(); g.arc(W * (0.32 + q * 0.036), H * (0.505 - q * 0.075), W * 0.0165, 0, 7); g.fill(); }
  }, { fond, px: 2400 });
  // vinyle découpé : même image, contour en croix
  const g = new THREE.ShapeGeometry(new THREE.Shape(c.map((q) => new THREE.Vector2(...q)))), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h + 0.5);
  if (g.index && new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 0).z < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.computeVertexNormals(); }
  o.geometry = g;
  return o;
}
/** Tôle perforée de trous oblongs en quinconce (photos), plan (x, y), épaisseur selon Z. */
export function perforee(w, h, ep, { px = 0.062, py = 0.03, l = 0.044, e = 0.015, m = 'red', marge = 0.022 } = {}) {
  const trous = [], ny = Math.floor((h - 2 * marge) / py);
  for (let j = 0; j < ny; j++) {
    const y = -((ny - 1) * py) / 2 + j * py, dec = j % 2 ? px / 2 : 0, n = Math.floor((w - 2 * marge - (dec ? px / 2 : 0)) / px);
    for (let i = 0; i < n; i++) { const x = -((n - 1) * px) / 2 + i * px; trous.push(rr(l, e, e * 0.46, 2, x, y)); }
  }
  return tz(rr(w, h, 0.003, 1), ep, m, { trous });
}
