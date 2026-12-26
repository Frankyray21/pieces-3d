// Atelier commun du poste de premiers soins et du lot de sécurité (refaits à neuf par Opus 5.6) : cotes en pouces, un
// « lot » par repère qui fusionne les formes par matière, textures dessinées (canevas du navigateur ; dans Node, couleur
// unie du même nom), tissu, tubes à rayon variable. Aucune ombre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { withFinish } from '../../viewer/materials.js';
import { facesPlanes } from '../../viewer/shapes.js';
import { usureCubex } from '../../viewer/usure.js';
import { uvPosition } from '../../models/plancher-dd/matieres.js';

export const PO = 0.0254;
export const RAD = Math.PI / 180;
export const NAV = typeof document !== 'undefined';
export const V = (x, y, z) => (Array.isArray(x) ? new THREE.Vector3(...x) : x.isVector3 ? x.clone() : new THREE.Vector3(x, y, z));

// ------------------------------------------------------------------ hasard et bruit

/** Suite pseudo-aléatoire répétable. */
export function hasard(s = 1) {
  let a = (s * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const NB = 256, TAB = new Float32Array(NB * NB);
{ const h = hasard(7); for (let i = 0; i < TAB.length; i++) TAB[i] = h(); }
/** Bruit de valeur, x et y en cases. */
export function bruit(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = ix & 255, b = (ix + 1) & 255, c = (iy & 255) * NB, d = ((iy + 1) & 255) * NB;
  const p = TAB[c + a], q = TAB[c + b], r = TAB[d + a], s = TAB[d + b];
  return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}
export function fbm(x, y, n = 4) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * bruit(x + i * 17.3, y + i * 9.1); t += a; a *= 0.5; x *= 2.03; y *= 2.01; } return s / t; }
export const rampe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Champ lent fn(u, v), calculé sur une grille de m cases puis interpolé : un bruit large coûte ainsi une lecture par point. */
export function grossier(fn, m = 160) {
  let T = null; const n = m + 1;
  return (u, v) => {
    if (!T) { T = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) T[j * n + i] = fn(i / m, j / m); }
    const x = Math.min(m - 1e-4, Math.max(0, u * m)), y = Math.min(m - 1e-4, Math.max(0, v * m)), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * n + i;
    return (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + n] * (1 - a) + T[k + n + 1] * a) * b;
  };
}

// ------------------------------------------------------------------ textures

const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function enTexture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
const CACHE = new Map();
/** Matière mise en cache. base : propriétés ; fin, reg : finition ; cartes() : textures, navigateur seulement. */
export function matiere(nom, base, fin = null, reg = null, cartes = null) {
  let m = CACHE.get(nom);
  if (m) return m;
  const T = base.clearcoat != null ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const c = NAV && cartes ? cartes() : null;
  m = new T({ metalness: 0, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...base, ...(c ? { color: 0xffffff, ...c } : {}) });
  m.name = nom;
  if (fin) withFinish(m, fin, reg);
  CACHE.set(nom, m);
  return m;
}
/** Imprimé : dessin (x, w, h) sur un canevas de w × h pixels ; couleur : teinte moyenne, pour Node. */
export function imprime(nom, couleur, [w, h], dessin, base = {}, fin = null, reg = null) {

  return matiere(nom, { color: couleur, roughness: 0.5, ...base }, fin, reg, () => { const c = toile(w, h); dessin(c.getContext('2d'), w, h); return { map: enTexture(c) }; });
}
/** Surface calculée point par point : fn(u, v) → [r, g, b, hauteur 0-1, rugosité 0-1]. */
export function surface(nom, couleur, n, fn, base = {}, fin = null, reg = null) {
  return matiere(nom, { color: couleur, ...base }, fin, reg, () => {
    const c = toile(n, n), b = toile(n, n), xc = c.getContext('2d'), xb = b.getContext('2d'), ic = xc.createImageData(n, n), ib = xb.createImageData(n, n);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
      const p = fn((i + 0.5) / n, 1 - (j + 0.5) / n);
      ic.data[k] = p[0]; ic.data[k + 1] = p[1]; ic.data[k + 2] = p[2]; ic.data[k + 3] = ib.data[k + 3] = 255;
      ib.data[k] = p[3] * 255; ib.data[k + 1] = (p[4] ?? 1) * 255; ib.data[k + 2] = 255;
    }
    xc.putImageData(ic, 0, 0); xb.putImageData(ib, 0, 0);
    const t = enTexture(b, false);
    return { map: enTexture(c), bumpMap: t, roughnessMap: t, bumpScale: base.bumpScale ?? 1, roughness: 1 };
  });
}
const POLICE = '"Arial Narrow", "Liberation Sans Narrow", Arial, "Liberation Sans", Helvetica, sans-serif';
/** Texte d'une ligne, centré en (cx, cy), hauteur de capitale hc, réduit à la largeur lmax. */
export function texte(x, s, cx, cy, hc, lmax, { couleur = '#111', gras = '700', align = 'center', police = POLICE, etire = 0 } = {}) {
  x.save(); x.fillStyle = couleur; x.textAlign = align; x.textBaseline = 'alphabetic';
  x.font = `${gras} ${hc / 0.716}px ${police}`;
  const l = x.measureText(s).width, k = etire ? lmax / l : Math.min(1, lmax / l);
  x.translate(cx, cy + hc / 2); x.scale(k, 1); x.fillText(s, 0, 0); x.restore();
}
export function rectR(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
/** Petites lignes de texte trop fines pour être lues. */
export function lignes(x, a, b, w, n, pas, ep, couleur = '#555', s = 3) {
  const h = hasard(s); x.fillStyle = couleur; x.globalAlpha *= 0.75;
  for (let i = 0; i < n; i++) { let p = 0; const fin = w * (i === n - 1 ? 0.6 : 0.86 + 0.14 * h()); while (p < fin) { const l = Math.min(fin - p, ep * (1.5 + 5 * h())); x.fillRect(a + p, b + i * pas, l, ep); p += l + ep * 0.9; } }
  x.globalAlpha /= 0.75;
}
/** Saleté par-dessus un imprimé : voile, dépôt au bas, éclaboussures, éraflures, coulures. */
export function crasse(x, w, h, { seed = 1, voile = 0.12, bas = 0.4, points = 60, traits = 14, coul = 3, teinte = [98, 92, 84] } = {}) {
  const r = hasard(seed), m = 96, c = toile(m, m), xc = c.getContext('2d'), im = xc.createImageData(m, m), D = Math.max(w, h);
  for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < m; i++, k += 4) {
    const f = fbm(i / 15 + seed * 3.1, j / 15 + seed * 7.7, 5), y = j / m;
    im.data[k] = teinte[0]; im.data[k + 1] = teinte[1]; im.data[k + 2] = teinte[2];
    im.data[k + 3] = 255 * Math.min(0.9, voile * rampe(0.35, 0.75, f) * 1.6 + bas * rampe(0.62, 1.02, y + (f - 0.5) * 0.45));
  }
  xc.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(c, 0, 0, w, h);
  const col = (a) => `rgba(${teinte.join(',')},${a})`;
  for (let i = 0; i < points; i++) { const s = D * (0.0008 + 0.0035 * r() ** 3); x.fillStyle = col(0.25 + 0.5 * r()); x.beginPath(); x.ellipse(r() * w, h * (1 - r() ** 1.6), s, s * (0.7 + 0.8 * r()), r() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < coul; i++) { const a = r() * w, b = r() * h * 0.5, l = h * (0.1 + 0.25 * r()), g = x.createLinearGradient(0, b, 0, b + l); g.addColorStop(0, col(0.3)); g.addColorStop(1, col(0)); x.fillStyle = g; x.fillRect(a, b, D * (0.002 + 0.004 * r()), l); }
  x.lineCap = 'round';
  for (let i = 0; i < traits; i++) { const a = r() * w, b = r() * h, t = r() * 6.3, l = D * (0.02 + 0.1 * r() ** 2); x.strokeStyle = r() < 0.5 ? `rgba(250,250,248,${0.15 + 0.3 * r()})` : `rgba(40,38,36,${0.1 + 0.2 * r()})`; x.lineWidth = D * (0.0006 + 0.0012 * r()); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(t) * l * 0.5 + r() * 6, b + Math.sin(t) * l * 0.5, a + Math.cos(t) * l, b + Math.sin(t) * l); x.stroke(); }
}

// ------------------------------------------------------------------ matières communes

const peint = (nom, color, o = {}, r = {}) => matiere(nom, { color, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.25, ...o }, 'paint', { tint: 0.12, ...r });
const metal = (nom, color, metalness, roughness, fin = 'machined', r = null) => matiere(nom, { color, metalness, roughness }, fin, r);
const plast = (nom, color, roughness = 0.5, o = {}) => matiere(nom, { color, roughness, ...o }, 'plastic');
export const M = {
  rouge: () => peint('rouge-extincteur', 0xb40f16, { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
  rougeTole: () => peint('rouge-boite', 0xb0151b),
  noirAlu: () => peint('noir-robinet', 0x1f2022, { roughness: 0.5, clearcoat: 0.25 }, { env: 1.5 }),
  chrome: () => metal('chrome-secu', 0xd6d9db, 1, 0.14, 'chrome'),
  acier: () => metal('acier-secu', 0xa9acad, 1, 0.36),
  zinc: () => metal('zinc-secu', 0xc2c6c8, 0.75, 0.42, 'machined', { tint: 0.09 }),
  galva: () => metal('galva-secu', 0xa8aeb2, 0.4, 0.55, 'galva', { tint: 0.06, tache: 0.14, fleur: 0.02, cs: 5 }),
  alu: () => metal('alu-secu', 0xc4c7c8, 0.7, 0.42, 'machined', { tint: 0.1 }),
  laiton: () => metal('laiton-secu', 0xc29a4b, 1, 0.34),
  forge: () => metal('acier-forge', 0xb2b5b3, 0.8, 0.4, 'cast', { fine: 0.03 }),
  gomme: () => matiere('caoutchouc-secu', { color: 0x1d1e1f, roughness: 0.7 }, 'rubber'),
  noir: () => plast('plastique-noir', 0x1f2022, 0.46),
  blanc: () => plast('plastique-blanc', 0xe6e6df, 0.42),
  creux: () => matiere('creux-secu', { color: 0x0b0b0c, roughness: 0.95 }),
};
export { peint, metal, plast };

// ------------------------------------------------------------------ géométries (pouces)

/** Normales adoucies entre faces voisines faisant moins de a radians (sommets soudés au millième de pouce). */
function net(geo, a = 0.55) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, nv = p.length / 3, nf = nv / 3, c = Math.cos(a);
  const cle = new Float64Array(nv), at = new Map(), fw = new Float32Array(nf * 3), fn = new Float32Array(nf * 3), out = new Float32Array(nv * 3), q = (x) => Math.round(x * 1e3) + 65536;
  for (let i = 0; i < nv; i++) cle[i] = (q(p[i * 3]) * 131072 + q(p[i * 3 + 1])) * 131072 + q(p[i * 3 + 2]);
  for (let f = 0; f < nf; f++) {
    const o = f * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
    fw.set([x, y, z], f * 3); fn.set([x / l, y / l, z / l], f * 3);
    for (let k = 0; k < 3; k++) { const l2 = at.get(cle[f * 3 + k]); if (l2) l2.push(f); else at.set(cle[f * 3 + k], [f]); }
  }
  for (let i = 0; i < nv; i++) {
    const f = ((i / 3) | 0) * 3; let x = 0, y = 0, z = 0;
    for (const h of at.get(cle[i])) { const k = h * 3; if (fn[f] * fn[k] + fn[f + 1] * fn[k + 1] + fn[f + 2] * fn[k + 2] < c) continue; x += fw[k]; y += fw[k + 1]; z += fw[k + 2]; }
    const l = Math.hypot(x, y, z); if (l > 0) out.set([x / l, y / l, z / l], i * 3); else out.set([fn[f], fn[f + 1], fn[f + 2]], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}
export const boite = (w, h, d, r = 0.05, n = 2) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
/** Contour fermé dont les coins sont arrondis au rayon r (ou un rayon par coin). */
export function arrondi(pts, r, n = 6) {
  const out = [], N = pts.length;
  pts.forEach((p, i) => {
    const P = new THREE.Vector2(...p), a = new THREE.Vector2(...pts[(i + N - 1) % N]).sub(P), b = new THREE.Vector2(...pts[(i + 1) % N]).sub(P), la = a.length(), lb = b.length();
    const rr = Array.isArray(r) ? r[i] : r; if (!rr) { out.push(p); return; }
    a.normalize(); b.normalize();
    const dem = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) / 2; let t = Math.min(rr / Math.tan(dem), la * 0.48, lb * 0.48); const R = t * Math.tan(dem);
    const c = a.clone().add(b).normalize().multiplyScalar(R / Math.sin(dem)).add(P), A = a.multiplyScalar(t).add(P), B = b.multiplyScalar(t).add(P);
    let u = Math.atan2(A.y - c.y, A.x - c.x), v = Math.atan2(B.y - c.y, B.x - c.x); if (v - u > Math.PI) v -= 2 * Math.PI; if (u - v > Math.PI) v += 2 * Math.PI;
    for (let k = 0; k <= n; k++) { const q = u + ((v - u) * k) / n; out.push([c.x + R * Math.cos(q), c.y + R * Math.sin(q)]); }
  });
  return out;
}
export const rect = (w, h, r = 0, cx = 0, cy = 0) => { const p = [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]; return r ? arrondi(p, r) : p; };
export const rond = (cx, cy, r, n = 24) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
export function forme(pts, trous = []) {
  const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  for (const t of trous) s.holes.push(new THREE.Path((typeof t[0] === 'number' ? rond(...t) : t).map(([a, b]) => new THREE.Vector2(a, b))));
  return s;
}
/** Tôle découpée, épaisseur e centrée sur z = 0, arêtes cassées de b. */
export function tole(pts, e, trous = [], b = Math.min(0.04, e * 0.2), nb = 1) {
  const g = facesPlanes(new THREE.ExtrudeGeometry(forme(pts, trous), { depth: e - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: nb, curveSegments: 8 }));
  g.translate(0, 0, -(e - 2 * b) / 2);
  // Le chanfrein rentre le contour sans refaire la découpe en triangles : dans un cadre mince, quelques-uns se replient et montrent
  // leur dos. Leur place est déjà couverte par leurs voisins : ils sont retirés.
  const p = g.attributes.position.array, n = p.length / 9, plie = (t) => { const o = t * 9, z = p[o + 2]; return p[o + 5] === z && p[o + 8] === z && z * ((p[o + 3] - p[o]) * (p[o + 7] - p[o + 1]) - (p[o + 6] - p[o]) * (p[o + 4] - p[o + 1])) < 0; };
  const garde = Array.from({ length: n }, (_, t) => t).filter((t) => !plie(t));
  if (garde.length < n) for (const [k, a] of Object.entries(g.attributes)) { const m = a.itemSize * 3, d = new Float32Array(garde.length * m); garde.forEach((t, i) => d.set(a.array.subarray(t * m, t * m + m), i * m)); g.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize)); }
  return net(g);
}
/** Face imprimée : contour plan, coordonnées de texture sur le rectangle englobant [x0, y0, w, h]. */
export function face(pts, trous = [], cadre = null) {
  const g = new THREE.ShapeGeometry(forme(pts, trous)), p = g.attributes.position, uv = g.attributes.uv;
  g.computeBoundingBox(); const b = g.boundingBox, [x0, y0, w, h] = cadre || [b.min.x, b.min.y, b.max.x - b.min.x, b.max.y - b.min.y];
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h);
  return g;
}
/** Chant d'une feuille : bande le long du contour, de z0 à z1, tournée vers le dehors quel que soit le sens du contour ; sans elle,
 *  le dos d'une image posée en avant de son support se voit par la tranche. cadre : comme pour `face`. */
export function chant(pts, z0, z1, [x0, y0, w, h]) {
  const P = THREE.ShapeUtils.isClockWise(pts.map(([x, y]) => new THREE.Vector2(x, y))) ? [...pts].reverse() : pts, pos = [], uv = [], g = new THREE.BufferGeometry();
  P.forEach((a, i) => { const b = P[(i + 1) % P.length]; for (const [q, z] of [[a, z0], [b, z0], [b, z1], [a, z0], [b, z1], [a, z1]]) { pos.push(q[0], q[1], z); uv.push((q[0] - x0) / w, (q[1] - y0) / h); } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return net(g);
}
/** Révolution autour de Y : profil [[r, y]…], de bas en haut par l'extérieur (arêtes franches gardées). */
export function tour(prof, seg = 40, a = 0.5) {
  const n = prof.length, l = [0]; for (let i = 1; i < n; i++) l.push(l[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, l[Math.round(uv.getY(i) * (n - 1))] / l[n - 1]);   // v = longueur du profil
  return net(g.toNonIndexed(), a);
}
export const cyl = (r, h, seg = 24, c = Math.min(r, h) * 0.12) => tour([[0, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r, h / 2 - c], [r - c, h / 2], [0, h / 2]], seg);
export const hexa = (plat, h) => { const g = tour([[0, -h / 2], [plat / 1.732, -h / 2], [plat / 1.732, h / 2 - plat * 0.06], [plat / 2.05, h / 2], [0, h / 2]], 6, 0.3); return g; };
/** Tube le long d'une courbe, peau vers le dehors quel que soit le sens du tracé ; r : rayon ou r(t) ; plat : aplatissement de la
 *  section selon la binormale. */
export function tuyau(points, r, { seg = 48, radial = 12, ferme = false, tension = 0.5, brut = false, plat = 1 } = {}) {
  const P = points.map((p) => V(p));
  const c = brut ? null : new THREE.CatmullRomCurve3(P, ferme, tension === 0.5 ? 'centripetal' : 'catmullrom', tension);
  const pts = brut ? (ferme ? [...P, P[0].clone()] : P) : c.getSpacedPoints(seg), n = pts.length, nn = ferme ? n - 1 : n;
  const at = (i) => pts[ferme ? (i + nn) % nn : Math.min(n - 1, Math.max(0, i))];
  const pos = [], nor = [], uv = [], idx = [];
  let N = null, l = 0; const T0 = at(1).clone().sub(at(ferme ? -1 : 0)).normalize();
  N = Math.abs(T0.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  let T = T0;
  for (let i = 0; i < n; i++) {
    T = at(i + 1).clone().sub(at(i - 1)).normalize(); if (i) l += pts[i].distanceTo(pts[i - 1]);
    N.addScaledVector(T, -N.dot(T)).normalize(); const B = T.clone().cross(N), R = typeof r === 'function' ? r(i / (n - 1)) : r;
    for (let j = 0; j <= radial; j++) { const a = (j / radial) * 2 * Math.PI, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a) * plat); pos.push(...pts[i].clone().addScaledVector(d, R).toArray()); nor.push(...N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a) / plat).normalize().toArray()); uv.push(l, j / radial); }
  }
  const w = radial + 1;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  if (!ferme) for (const [i, s] of [[0, 1], [n - 1, -1]]) {
    const o = pos.length / 3, d = at(s > 0 ? 0 : n - 1).clone().sub(at(s > 0 ? 1 : n - 2)).normalize(); pos.push(...pts[i].toArray()); nor.push(...d.toArray()); uv.push(0, 0);
    for (let j = 0; j <= radial; j++) { const q = (i * w + j) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nor.push(...d.toArray()); uv.push(0, 0); }
    for (let j = 0; j < radial; j++) idx.push(...(s > 0 ? [o, o + j + 2, o + j + 1] : [o, o + j + 1, o + j + 2]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g.toNonIndexed();
}
export const arc = (cx, cy, r, a0, a1, n = 12, z = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * RAD; return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; });
/**
 * Ruban de tissu ou de plastique : points serrés (Vector3) et normales, largeur w (ou w(t)), épaisseur e, bombe(v, t) :
 * plis en travers (décalage selon la normale). u = longueur en pouces / pas, v = travers. Couleur par sommet : saleté.
 */
export function bande(pts, nors, w, e, { nv = 6, pas = 1, bombe = null, sale = null, graine = 0 } = {}) {
  const n = pts.length, pos = [], uv = [], col = [], idx = [], W = 2 * (nv + 1);
  let l = 0;
  for (let i = 0; i < n; i++) {
    if (i) l += pts[i].distanceTo(pts[i - 1]);
    const T = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), N = nors[i].clone().addScaledVector(T, -nors[i].dot(T)).normalize(), B = T.clone().cross(N), t = i / (n - 1), L = typeof w === 'function' ? w(t) : w;
    for (const s of [1, -1]) for (let j = 0; j <= nv; j++) {
      const v = j / nv, x = (v - 0.5) * L, h = s * (e / 2) * (j === 0 || j === nv ? 0.35 : 1) + (bombe ? bombe(v, t) : 0);
      pos.push(...pts[i].clone().addScaledVector(B, x).addScaledVector(N, h).toArray()); uv.push(l / pas, 1 - v);
      if (sale) { const k = 1 - sale * (0.25 * fbm(l * 0.5 + graine, v * 1.5 + graine * 3, 4) + 0.75 * rampe(0.5, 0.75, fbm(l * 0.22 + graine * 1.7, v * 0.8 + graine, 4)) * 0.75); col.push(k, k * 0.985, k * (0.94 + 0.02 * k)); }
    }
  }
  for (let i = 0; i < n - 1; i++) { const a = i * W, b = a + W, m = nv + 1;
    for (let j = 0; j < nv; j++) { idx.push(a + j, a + j + 1, b + j, a + j + 1, b + j + 1, b + j); idx.push(a + m + j, b + m + j, a + m + j + 1, a + m + j + 1, b + m + j, b + m + j + 1); }
    idx.push(a, b, a + m, b, b + m, a + m); idx.push(a + nv, a + m + nv, b + nv, b + nv, a + m + nv, b + m + nv);
  }
  for (const i of [0, n - 1]) { const a = i * W, m = nv + 1; for (let j = 0; j < nv; j++) idx.push(...(i ? [a + j, a + j + 1, a + m + j, a + j + 1, a + m + j + 1, a + m + j] : [a + j, a + m + j, a + j + 1, a + j + 1, a + m + j, a + m + j + 1])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (sale) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return net(g.toNonIndexed(), 1.1);
}
export const lisse = (points, seg = 40, ferme = false) => new THREE.CatmullRomCurve3(points.map((p) => V(p)), ferme, 'centripetal').getSpacedPoints(seg);

// ------------------------------------------------------------------ lot

/** Pièce en construction (pouces) : une géométrie fusionnée par matière. */
export class Lot {
  constructor() { this.m = new Map(); this.pile = [new THREE.Matrix4()]; }
  /** Ajoute une géométrie : position, rotation (degrés). */
  a(mat, g, p = [0, 0, 0], r = null, s = 1) {
    if (typeof mat === 'function') mat = mat();
    if (g.index) g = g.toNonIndexed();
    const q = new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]).map((x) => x * RAD))), Array.isArray(s) ? V(s) : new THREE.Vector3(s, s, s));
    g.applyMatrix4(this.pile[this.pile.length - 1].clone().multiply(q));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && mat.vertexColors)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    if (mat.vertexColors && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    if (mat.userData.tuile) uvPosition(g, mat.userData.tuile);
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(g); return this;
  }
  /** Repère local le temps de fn. */
  dans(p, r, fn) { const q = new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]).map((x) => x * RAD))), V(1, 1, 1)); this.pile.push(this.pile[this.pile.length - 1].clone().multiply(q)); fn(this); this.pile.pop(); return this; }
  fin(k = PO) {
    const G = new THREE.Group();
    for (const [mat, l] of this.m) { const g = mergeGeometries(l.map((x) => { x.morphAttributes = {}; return x; })); g.scale(k, k, k); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); if (mat.transparent) o.renderOrder = 2; G.add(o); }
    return G;
  }
}
// ------------------------------------------------------------------ roc, béton projeté, sol de galerie (décor, mètres)

/** Bruit qui se répète toutes les p cases (p entier) : image raccordable. */
const bruitP = (x, y, p, d = 0) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), t = (q, r) => TAB[((((r % p) + p) % p) + d & 255) * NB + ((((q % p) + p) % p) + 3 * d & 255)]; const m = t(i, j), n = t(i + 1, j), o = t(i, j + 1), q = t(i + 1, j + 1); return m + (n - m) * u + (o - m) * v + (m - n - o + q) * u * v; };
/** Grain minéral, image de 0,7 m : sable serré, gravier en relief, trous ; teinte moyenne grise, colorée par sommet. */
const TUILE_ROC = 0.7;
export const matRoc = () => surface('roc-projete', 0x9c9a95, 512, (u, v) => {
  // Trames obliques et décalées par un bruit large : aucun quadrillage visible.
  const l = bruitP(u * 13, v * 13, 13, 150), l2 = bruitP(u * 11, v * 11, 11, 200), a = u + 0.014 * l, b = v + 0.014 * l2;
  const s = bruitP(a * 190, b * 190, 190), g = bruitP((a + b) * 61, (b - a) * 61, 61, 40), c = bruitP((a + 2 * b) * 14, (b - 2 * a) * 14, 14, 90);
  const gr = rampe(0.62, 0.78, g), tr = rampe(0.3, 0.14, g) * rampe(0.35, 0.6, c), h = 0.3 * s + 0.3 * g + 0.25 * c + 0.15 * l, k = 112 + 80 * h + 26 * gr * (0.4 + s) - 44 * tr;
  return [k, k * 0.985, k * 0.95, Math.min(1, h * 0.8 + 0.25 * gr - 0.3 * tr + 0.1), 0.95];
}, { vertexColors: true, bumpScale: 1.7 });
/** Arête vive : 1 sur la crête, 0 au creux. */
const crete = (x, y) => 1 - Math.abs(2 * bruit(x, y) - 1);
/** Creux rugueux du roc (m, ≥ 0) : écailles anguleuses de plus en plus fines. */
export const ecailles = (x, y) => { const a = x + 0.09 * bruit(x * 4 + 9, y * 4), b = y + 0.09 * bruit(x * 4, y * 4 + 5); return 0.034 * (1 - crete(a * 3.1 + 0.6 * b, b * 3.6)) + 0.022 * (1 - crete(a * 8.3 + 11, b * 7.1 - 0.5 * a)) + 0.013 * (1 - crete(a * 19 + 5, b * 17)) + 0.012 * bruit(a * 41, b * 41 + 3); };
/**
 * Pan minéral à contour cassé, face vers +Z : x0..x1, y0..y1, pas (m) ; relief(x, y) → z ; teinte(x, y) → facteur ou [r, g, b] ;
 * bords [gauche, droite, bas, haut] : profondeur du contour cassé, 0 = droit ; ep : épaisseur de la cassure visible au chant.
 */
export function pan({ x: [x0, x1], y: [y0, y1], pas = 0.024, relief, teinte = () => 1, bords = [0.14, 0.14, 0, 0.16], ep = 0.13, graine = 1 }) {
  const lx = x1 - x0, ly = y1 - y0, nx = Math.round(lx / pas), ny = Math.round(ly / pas), P = [], C = [], U = [], I = [];
  // Contour en écailles : grands décrochements, puis dents plus fines.
  const dent = (t, k) => (t * 0 + 0.62 * crete(t * 2.1 + k * 7.3 + graine, k + 0.5) ** 1.5 + 0.28 * crete(t * 6.7 + k, graine + 2.5) + 0.14 * crete(t * 19 + k, graine + 5.5));
  const g = (w) => bords[0] * dent(w * ly, 1), d = (w) => bords[1] * dent(w * ly, 2), b = (u) => bords[2] * dent(u * lx, 3), h = (u) => bords[3] * dent(u * lx, 4);
  const met = (x, y, z, f) => { const t = teinte(x, y), c = Array.isArray(t) ? t : [t, t, t]; P.push(x, y, z); U.push(x / TUILE_ROC, y / TUILE_ROC); C.push(c[0] * f, c[1] * f, c[2] * f); };
  const place = (i, j) => { const u = i / nx, w = j / ny, xa = x0 + g(w), xb = x1 - d(w), ya = y0 + b(u), yb = y1 - h(u); return [xa + (xb - xa) * u, ya + (yb - ya) * w]; };
  const S = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) S.push(place(i, j));
  const coupe = (i, j) => { const p = j * (nx + 1) + i, q = p + nx + 1; return (i * 7 + j * 5 + ((i * j) % 3)) & 1 ? [p, p + 1, q, p + 1, q + 1, q] : [p, p + 1, q + 1, p, q + 1, q]; };
  // Où le contour cassé est profond, quelques mailles se replient et tournent leur dos (trous vus de face) : leurs points
  // glissent vers le milieu de leurs voisins, le long du même relief, jusqu'à ce que toutes soient à l'endroit.
  const replie = (a, b, c) => (S[b][0] - S[a][0]) * (S[c][1] - S[a][1]) <= (S[c][0] - S[a][0]) * (S[b][1] - S[a][1]);
  for (let k = 0; k < 60; k++) {
    const l = new Set(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const t = coupe(i, j); if (replie(...t.slice(0, 3)) || replie(...t.slice(3))) for (const m of t) if (m % (nx + 1) % nx && m > nx && m < ny * (nx + 1)) l.add(m); }
    if (!l.size) break;
    for (const m of l) S[m] = [0, 1].map((c) => (S[m - 1][c] + S[m + 1][c] + S[m - nx - 1][c] + S[m + nx + 1][c]) / 4);
  }
  for (const [x, y] of S) met(x, y, relief(x, y), 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) I.push(...coupe(i, j));
  // Chant : cassure anguleuse vers l'arrière, tout autour.
  const tour = []; for (let i = 0; i < nx; i++) tour.push([i, 0]); for (let j = 0; j < ny; j++) tour.push([nx, j]); for (let i = nx; i > 0; i--) tour.push([i, ny]); for (let j = ny; j > 0; j--) tour.push([0, j]);
  const N = tour.length, o = P.length / 3, R = 4, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let r = 0; r <= R; r++) for (let k = 0; k <= N; k++) {
    const [i, j] = tour[k % N], [x, y] = place(i, j), t = r / R, e = r ? 0.03 * (crete(k * 0.19 + r * 3.7, r * 1.3 + graine) - 0.75) : 0, lat = i === 0 || i === nx;
    const X = x + (lat ? Math.sign(x - cx) * e : 0), Y = y + (lat ? 0 : Math.sign(y - cy) * e), z = relief(x, y) - ep * t * (0.8 + 0.4 * bruit(k * 0.13, r + graine));
    met(X, Y, z, 0.8 + 0.3 * bruit(k * 0.7, r * 2.1)); U[U.length - 2] = (k * pas) / TUILE_ROC; U[U.length - 1] = (ep * t) / TUILE_ROC;
  }
  for (let r = 0; r < R; r++) for (let k = 0; k < N; k++) { const p = o + r * (N + 1) + k, q = p + N + 1; I.push(p, q, p + 1, p + 1, q, q + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); G.userData.edgeAngle = 180;
  const m = new THREE.Mesh(G, matRoc()); m.userData.noEdges = true; return m;
}
const OEIL = new THREE.Vector3();
/** Paroi vue en coupe : l'appui (roc, treillis, plaques) ne se dessine que si l'œil est du côté de la galerie (z > −0,12 m dans le
 *  repère de `o`) ; de derrière, on voit les objets accrochés sans rien devant. */
export function devantSeulement(o) {
  o.traverse((q) => {
    if (!q.isMesh) return; q.userData.noEdges = true;
    q.onBeforeRender = (_r, _s, camera) => { OEIL.setFromMatrixPosition(camera.matrixWorld); o.worldToLocal(OEIL); q.geometry.setDrawRange(0, OEIL.z > -0.12 ? Infinity : 0); };
  });
  return o;
}

const ORIGINE = new THREE.Object3D();
/** Neuf et un peu sale (poussière de roc) sur les matières sans image. */
export function salir(o, { poussiere = 0.25, solY = 0, graisse = 0.12 } = {}) { usureCubex(o, { neuve: true, poussiere, solY, graisse, reference: ORIGINE }); return o; }
/** Pose un groupe (mètres, degrés). */
export function pose(o, p = [0, 0, 0], r = null) { o.position.set(...p); if (r) o.rotation.set(...r.map((x) => x * RAD)); return o; }
/** Enregistreur : une seule bulle par repère. */
export function poseur(api) { const vu = new Set(); return (ref, o, ec) => { api.part(ref, o, ec, { noLabel: vu.has(ref) }); vu.add(ref); return o; }; }
