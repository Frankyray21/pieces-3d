// Formes communes au groupe « eau » (pompe Bean 420, tube à l'eau). Toutes les cotes d'entrée sont en POUCES ; les
// maillages rendus sont en mètres (géométrie mise à l'échelle, pas l'objet : le grain des matières reste juste).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { mat } from '../../viewer/materials.js';

export const IN = 0.0254;
export const po = (x, y, z) => [x * IN, y * IN, z * IN];
const M = (m) => (typeof m === 'string' ? mat(m) : m);

/** Polygone aux coins arrondis : [[x, y, rayon facultatif], …]. */
export function arrondi(pts, r = 0, seg = 6) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], R = p[2] ?? r;
    const ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]];
    const la = Math.hypot(...ua), lb = Math.hypot(...ub);
    const cos = (ua[0] * ub[0] + ua[1] * ub[1]) / (la * lb), an = Math.acos(Math.max(-1, Math.min(1, cos)));
    if (R < 1e-4 || Math.PI - an < 0.03) { out.push([p[0], p[1]]); continue; }
    const t = Math.min(R / Math.tan(an / 2), la * 0.48, lb * 0.48);
    const A = [p[0] + (ua[0] / la) * t, p[1] + (ua[1] / la) * t], B = [p[0] + (ub[0] / lb) * t, p[1] + (ub[1] / lb) * t];
    const k = Math.max(2, Math.round((seg * (Math.PI - an)) / (Math.PI / 2)));
    // Arc de cercle tangent aux deux côtés.
    const rr = t * Math.tan(an / 2), bi = [ua[0] / la + ub[0] / lb, ua[1] / la + ub[1] / lb], lbi = Math.hypot(...bi), d = rr / Math.sin(an / 2);
    const C = [p[0] + (bi[0] / lbi) * d, p[1] + (bi[1] / lbi) * d];
    const a0 = Math.atan2(A[1] - C[1], A[0] - C[0]); let da = Math.atan2(B[1] - C[1], B[0] - C[0]) - a0;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    for (let j = 0; j <= k; j++) out.push([C[0] + rr * Math.cos(a0 + (da * j) / k), C[1] + rr * Math.sin(a0 + (da * j) / k)]);
  }
  return out;
}
export const rect = (x0, x1, y0, y1, r = 0, seg = 6) => arrondi([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, seg);
export const cercle = (x, y, r, n = 32) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]);

/** Enveloppe convexe de cercles [[x, y, r], …] (bride à bossages). */
export function enveloppe(cercles, n = 40) {
  const p = cercles.flatMap(([x, y, r]) => cercle(x, y, r, n)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const croix = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const demi = (l) => { const h = []; for (const q of l) { while (h.length > 1 && croix(h.at(-2), h.at(-1), q) <= 1e-9) h.pop(); h.push(q); } h.pop(); return h; };
  return [...demi(p), ...demi([...p].reverse())];
}

/** Décale un polygone vers l'intérieur (d > 0), à onglets. */
export function decale(pts, d) {
  const n = pts.length, s = Math.sign(THREE.ShapeUtils.area(pts.map(([x, y]) => new THREE.Vector2(x, y))));
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const n1 = [(-u[1] / lu) * s, (u[0] / lu) * s], n2 = [(-v[1] / lv) * s, (v[0] / lv) * s], k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
}

/**
 * Bord rentré de d vers la matière (à gauche de son parcours) : un point par point du bord, à onglet. Un coin plus petit que
 * la rentrée est avalé : ses côtés se ferment en un seul point, là où les voisins se rencontrent.
 */
function rentrer(l, d) {
  const n = l.length, u = l.map((p, i) => l[(i + 1) % n].clone().sub(p).normalize());
  const coin = (i, j) => {
    const a = u[i], b = u[j], c = a.cross(b), p = l[j].clone(), m = new THREE.Vector2(-a.y - b.y, a.x + b.x).divideScalar(Math.max(1e-6, 1 + a.dot(b)));
    if (j === (i + 1) % n) { if (m.lengthSq() > 2) m.setLength(Math.SQRT2); } else if (Math.abs(c) > 1e-6) p.addScaledVector(b, l[j].clone().sub(l[i]).cross(a) / c);
    return p.addScaledVector(m, d);
  };
  for (let vifs = u.map((_, i) => i); ; ) {
    const P = vifs.map((j, q) => coin(vifs.at(q - 1), j)), s = vifs.map((j, q) => P[(q + 1) % P.length].clone().sub(P[q]).dot(u[j])), pire = Math.min(...s);
    if (pire >= 0 || vifs.length < 4) return l.map((_, i) => P[Math.max(0, vifs.findIndex((j) => j >= i))]);
    vifs = vifs.filter((_, q) => q !== s.indexOf(pire));
  }
}
/** Part de la rentrée (0 à 1) que chaque point peut prendre sans croiser le bord d'en face : trous presque tangents, mince cloison. */
function place(bords, fonds) {
  const k = bords.map((l) => l.map(() => 1));
  bords.forEach((l, c) => l.forEach((p, i) => {
    const m = fonds[c][i].clone().sub(p);
    bords.forEach((q, d) => q.forEach((A, j) => {
      const h = (j + 1) % q.length, B = q[h]; if (A === p || B === p) return;
      const e = B.clone().sub(A), a = A.clone().sub(p), det = e.cross(m), t = e.cross(a) / det, s = m.cross(a) / det;
      if (t > 1e-9 && s >= 0 && s <= 1) { k[c][i] = Math.min(k[c][i], 0.46 * t); k[d][j] = Math.min(k[d][j], 0.46 * t); k[d][h] = Math.min(k[d][h], 0.46 * t); }
    }));
  }));
  return k;
}
/**
 * Pièce coulée ou tôle : contour extrudé de w0 à w1 le long de l'axe, arêtes arrondies au rayon r (encombrement exact).
 * axe 'z' : contour (x, y) ; axe 'x' : contour (z, y) ; axe 'y' : contour (x, z). trous : ronds [u, v, r] ou polygones.
 * Les fonds sont découpés sur leur vrai bord, rentré de l'arrondi : three.js (ExtrudeGeometry) les découpe sur le contour
 * d'origine, et les triangles minces au ras des trous s'y retournent.
 */
export function geoCoulee(pts, w0, w1, { axe = 'z', trous = [], r = 0.1, seg = 3, pli = 0.6 } = {}) {
  const su = axe === 'x' ? -1 : 1, sv = axe === 'y' ? -1 : 1;
  const V2 = ([u, v]) => new THREE.Vector2(u * su, v * sv);
  // Matière à gauche : contour direct, trous inverses ; points doublés retirés.
  const sens = (q, direct) => { const l = q.filter((p, i) => p.distanceTo(q.at(i - 1)) > 1e-6); return THREE.ShapeUtils.area(l) > 0 === direct ? l : l.reverse(); };
  const bords = [sens(pts.map(V2), true), ...trous.map((t) => sens((Array.isArray(t[0]) ? t : cercle(t[0], t[1], t[2], t[2] > 0.6 ? 34 : 14)).map(V2), false))];
  const b = Math.min(r, (w1 - w0) * 0.49), fonds = b > 0 ? bords.map((l) => rentrer(l, b)) : bords, k = b > 0 && place(bords, fonds);
  // Du fond à l'arête : hauteur, et contours rentrés de ce que l'arrondi a encore à prendre.
  const couches = b > 0 ? Array.from({ length: seg + 1 }, (_, i) => {
    const t = ((i / seg) * Math.PI) / 2, d = i < seg ? b * (1 - Math.sin(t)) : 0;
    return [b * (1 - Math.cos(t)), bords.map((l, c) => (d ? (i ? rentrer(l, d) : fonds[c]).map((q, j) => (k[c][j] < 1 ? l[j].clone().lerp(q, k[c][j]) : q)) : l))];
  }) : [[0, bords]];
  const P = [], tri = (...s) => { for (const [q, z] of s) P.push(q.x, q.y, z); }, fond = couches[0][1], tous = fond.flat(), aire = (l) => l.reduce((s, q) => s + THREE.ShapeUtils.area(q), 0);
  const decoupe = (l) => THREE.ShapeUtils.triangulateShape([...l[0]], l.slice(1).map((q) => [...q])).map((t) => { const f = t.map((i) => tous[i]); return THREE.ShapeUtils.area(f) < 0 ? f.reverse() : f; });
  let faces = decoupe(fond); if (Math.abs(aire(faces) / aire(fond) - 1) > 1e-4) faces = decoupe(bords); // un trou qui mord le contour
  for (const [p, q, s] of faces) { tri([p, w1], [q, w1], [s, w1]); tri([s, w0], [q, w0], [p, w0]); }
  const etages = [...couches.map(([h, l]) => [w0 + h, l]), ...couches.map(([h, l]) => [w1 - h, l]).reverse()];
  for (let e = 1; e < etages.length; e++) {
    const [z0, bas] = etages[e - 1], [z1, haut] = etages[e];
    bas.forEach((l, c) => l.forEach((p, i) => { const j = (i + 1) % l.length, h = haut[c]; if (!p.equals(l[j])) tri([p, z0], [l[j], z0], [h[i], z1]); if (!h[i].equals(h[j])) tri([l[j], z0], [h[j], z1], [h[i], z1]); }));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (axe === 'x') g.rotateY(Math.PI / 2); else if (axe === 'y') g.rotateX(-Math.PI / 2);
  return S.creaseNormals(g, pli); // en pouces ; mise à l'échelle par piece()
}

/** Garde les triangles que f(centre, normale) accepte. */
export function filtrer(g, f) {
  const p = g.attributes.position, n = g.attributes.normal, P = [], N = [], c = new THREE.Vector3(), m = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    m.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); c.add(a).add(b).multiplyScalar(1 / 3);
    if (!f(c, m)) continue;
    for (let k = i; k < i + 3; k++) { P.push(p.getX(k), p.getY(k), p.getZ(k)); N.push(n.getX(k), n.getY(k), n.getZ(k)); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return o;
}
/** Retourne les faces (paroi vue de l'intérieur). */
export function retourner(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) for (const t of [p, n]) { const x = [t.getX(i + 1), t.getY(i + 1), t.getZ(i + 1)]; t.setXYZ(i + 1, t.getX(i + 2), t.getY(i + 2), t.getZ(i + 2)); t.setXYZ(i + 2, ...x); }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}
/** Déforme les sommets (pouces) : f(v) modifie v ; normales refaites. */
export function deformer(g, f, pli = 0.6) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  return S.creaseNormals(g, pli);
}

/** Révolution lisse : profil [[r, le long de l'axe], …], axe x, y ou z (signe -), centre en pouces. */
export function geoTour(profil, { axe = 'y', pos = [0, 0, 0], seg = 32, pli = 0.45 } = {}) {
  const o = S.lathe(profil, 'steel', { seg }); // facettes vives, puis lissées sous l'angle du pli
  let g = o.children[0].geometry.toNonIndexed(); g.deleteAttribute('uv');
  if (axe === 'x') g.rotateZ(-Math.PI / 2); else if (axe === '-x') g.rotateZ(Math.PI / 2); else if (axe === 'z') g.rotateX(Math.PI / 2); else if (axe === '-z') g.rotateX(-Math.PI / 2); else if (axe === '-y') g.rotateX(Math.PI);
  if (seg > 8) g = S.creaseNormals(g, pli);
  return g.translate(...pos);
}
/** Prisme à pans (six-pans, carré) : surplat, de a à b le long de l'axe, chanfreiné. */
export function geoPans(plat, a, b, { n = 6, axe = 'y', pos = [0, 0, 0], tourne = 0 } = {}) {
  const R = plat / 2 / Math.cos(Math.PI / n), c = Math.min(R * 0.13, (b - a) * 0.25), h = c * 0.58;
  const g = S.lathe([[0, a], [R - c, a], [R, a + h], [R, b - h], [R - c, b], [0, b]], 'steel', { seg: n }).children[0].geometry.clone();
  const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); if (tourne) q.rotateY(tourne);
  if (axe === 'x') q.rotateZ(-Math.PI / 2); else if (axe === '-x') q.rotateZ(Math.PI / 2); else if (axe === 'z') q.rotateX(Math.PI / 2); else if (axe === '-z') q.rotateX(-Math.PI / 2); else if (axe === '-y') q.rotateX(Math.PI);
  return q.translate(...pos);
}
/** Profil d'un filet (pouces) du rayon r, de y0 à y1 en montant ; pas en pouces. */
export function filet(r, y0, y1, pas = 1 / 13, conique = 0) {
  const n = Math.max(2, Math.round((y1 - y0) / pas)), p = (y1 - y0) / n, d = p * 0.42, o = [];
  for (let i = 0; i < n; i++) { const R = r + (conique * i) / n; o.push([R - d, y0 + p * i], [R, y0 + p * (i + 0.5)]); }
  o.push([r + conique - d, y1]);
  return o;
}

/** Un maillage en mètres à partir de géométries en pouces d'une même matière. */
export function piece(matiere, ...geos) {
  const l = geos.flat(3).filter(Boolean).map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; });
  const g = l.length === 1 ? l[0].clone() : mergeGeometries(l, false);
  g.scale(IN, IN, IN);
  return new THREE.Mesh(g, M(matiere));
}
/** Géométries (pouces) d'un objet de shapes.js construit en mètres. */
export function enPouces(obj) {
  obj.updateMatrixWorld(true); const l = [];
  obj.traverse((o) => { if (o.isMesh) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); g.scale(1 / IN, 1 / IN, 1 / IN); l.push(g); } });
  return l;
}
/** Vis à tête six pans, tête vers +axe, posée en pos (pouces) : d, longueur, et rondelle au besoin. */
export const geoVis = (d, len, axe, pos, rondelle = false) => enPouces(S.bolt(d * IN, len * IN, 'steel', { axis: axe, pos: po(...pos), washer: rondelle }));

/** Lettrage sur un plan transparent (rien hors du navigateur). dessin(g, w, h) dessine en millièmes de pouce. */
const textures = new Map();
export function decalque(cle, w, h, dessin, { rugosite = 0.45 } = {}) {
  if (typeof document === 'undefined') return new THREE.Group();
  if (!textures.has(cle)) {
    const px = Math.min(220, 2048 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
    const g = c.getContext('2d'); g.scale(px, px); dessin(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: rugosite, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.name = cle;
    textures.set(cle, m);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w * IN, h * IN), textures.get(cle)); o.userData.noEdges = true; o.userData.decal = true;
  return o;
}
