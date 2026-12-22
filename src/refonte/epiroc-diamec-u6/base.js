// Outils propres à la Diamec U6 : matières, tôles découpées, tubes rectangulaires,
// chaîne porte-câbles, marquages. Unités : mètres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { withFinish } from '../../viewer/materials.js';
import { patiner } from './patine.js';

export const V3 = (a) => (a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(...a));
const { at, group } = S;

// ------------------------------------------------------------------ matières
function peinture(name, color, extra = {}, fin = 'paint', reglages = null) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.48, clearcoat: 0.5, clearcoatRoughness: 0.24, ...extra });
  m.name = name;
  m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
  return withFinish(m, fin, reglages);
}
function simple(name, p, fin) {
  const m = new THREE.MeshStandardMaterial(p);
  m.name = name;
  m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
  return fin ? withFinish(m, fin) : m;
}
export const M = {
  // trois états du jaune : tôle pliée (à peine voilée), pièce moulée (grain de fonderie sous la peinture)
  jaune: patiner(peinture('jauneEpiroc', 0xf1c10c), { voile: 0.007 }),
  fonte: patiner(peinture('jauneMoule', 0xecba0e, { roughness: 0.56, clearcoat: 0.32, clearcoatRoughness: 0.34 }, 'cast', { fine: 0.06, wave: 0.022, rough: 0.2, tint: 0.09, fs: 21, env: 1 }), { grain: 0.2 }),
  gris: patiner(peinture('grisAnthracite', 0x4a5157, { roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintSatin'), { voile: 0.006, sale: 0.4 }),
  grisPale: peinture('grisMoteur', 0x7f878b, { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'paintSatin'),
  fonteGrise: patiner(peinture('griseMoulee', 0x9b9d95, { roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.5 }, 'cast', { fine: 0.085, wave: 0.022, rough: 0.2, tint: 0.1, fs: 22, env: 1.1 }), { grain: 0.2 }),
  // cordons de soudure : la poussière tient dans l'angle ; tour des vis : crasse grasse, en deux voiles
  cordon: patiner(peinture('jauneCordon', 0xb98f16, { roughness: 0.72, clearcoat: 0.08 }, 'cast'), { sale: 0.9 }),
  crasse: new THREE.MeshStandardMaterial({ name: 'crasse', color: 0x2c2417, roughness: 0.95, transparent: true, opacity: 0.26, depthWrite: false }),
  // acier : tubes étirés (lisses, reflets longs), raccords zingués ternes, visserie brunie ou zinguée ternie
  tube: simple('acierEtire', { color: 0xc3c6c8, metalness: 1, roughness: 0.15 }, 'chrome'),
  raccord: simple('raccordZingue', { color: 0x8f9088, metalness: 0.95, roughness: 0.43 }, 'machined'),
  visNoire: simple('visBrunie', { color: 0x34363a, metalness: 0.8, roughness: 0.42 }, 'oxide'),
  visTerne: simple('visTernie', { color: 0x9c9a90, metalness: 0.95, roughness: 0.5 }, 'machined'),
  noir: peinture('noirVerin', 0x232527, { roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2 }, 'paintDark'),
  rouge: peinture('rougeUrgence', 0xc4161a, { roughness: 0.35 }),
  bleu: simple('bandeBleue', { color: 0x0f8ea3, roughness: 0.5 }),
  blanc: simple('encreBlanche', { color: 0xe9eae6, roughness: 0.6 }),
  encre: simple('encreNoire', { color: 0x141516, roughness: 0.6 }),
  tige: simple('acierTige', { color: 0x6a6d70, metalness: 0.9, roughness: 0.44 }, 'machined'),
  trou: simple('fondSombre', { color: 0x0b0c0d, roughness: 0.95 }),
  gaine: peinture('spiraleJaune', 0xe2b312, { roughness: 0.55, clearcoat: 0.15 }, 'plastic'),
  gaineNoire: simple('spiraleNoire', { color: 0x1d1e20, roughness: 0.55 }, 'plastic'),
  maille: simple('plastiqueChaine', { color: 0x2b2d30, roughness: 0.5 }, 'plastic'),
  ecran: simple('ecran', { color: 0x0e2f55, roughness: 0.16, emissive: 0x0b3a6e, emissiveIntensity: 0.55 }),
  tuile: simple('tuile', { color: 0x9ec4de, roughness: 0.3, emissive: 0x4d86ad, emissiveIntensity: 0.55 }),
};

M.tube.userData.usee = true; // tubes coulissants : essuyés à chaque course, donc sans voile ni marbrure

// ------------------------------------------------------------------ fusion
/** Fusionne par matière tous les maillages d'un groupe (moins d'appels de dessin) ; repère du groupe conservé. */
export function fondre(g, hautUsure = null) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), lots = new Map();
  let creux = false;
  g.traverse((o) => {
    if (o.userData.hasInterior) creux = true;
    if (!o.isMesh) return;
    let geo = o.geometry.clone();
    if (geo.index) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    const m = inv.clone().multiply(o.matrixWorld);
    geo.applyMatrix4(m);
    if (m.determinant() < 0) { // pièce en miroir : sens des triangles rétabli
      for (const k of ['position', 'normal']) {
        const a = geo.attributes[k].array;
        for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; }
      }
    }
    // un boyau étiqueté (outil Circuits) garde son maillage à lui
    const ang = o.geometry.userData.edgeAngle || 0, circuit = o.userData.circuit ? o.userData : null, cle = circuit ? o.uuid : o.material.uuid + ang;
    if (!lots.has(cle)) lots.set(cle, { mat: o.material, ang, geos: [], circuit });
    lots.get(cle).geos.push(geo);
  });
  const out = new THREE.Group();
  for (const { mat, ang, geos, circuit } of lots.values()) {
    const geo = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    if (ang) geo.userData.edgeAngle = ang;
    const o = new THREE.Mesh(geo, mat);
    if (circuit) for (const k of ['circuit', 'circuitLabel', 'circuitFrom', 'circuitTo', 'noEdges', 'hautUsure']) if (circuit[k] != null) o.userData[k] = circuit[k];
    if (hautUsure != null) o.userData.hautUsure = hautUsure; // boyaux au sol : saleté légère, pas de boue uniforme
    out.add(o);
  }
  out.position.copy(g.position); out.quaternion.copy(g.quaternion); out.scale.copy(g.scale);
  if (creux) out.userData.hasInterior = true;
  return out;
}

// ------------------------------------------------------------------ tôlerie
/** Arrondit les coins d'un polygone [[x, y, r?]…] (r : rayon du coin, sinon r0). */
export function arrondi(pts, r0 = 0, n = 5) {
  const out = [];
  pts.forEach((p, i) => {
    const r = p[2] ?? r0;
    if (!r) { out.push([p[0], p[1]]); return; }
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const u = new THREE.Vector2(a[0] - p[0], a[1] - p[1]), v = new THREE.Vector2(b[0] - p[0], b[1] - p[1]);
    const lu = u.length(), lv = v.length();
    u.normalize(); v.normalize();
    const demi = Math.acos(THREE.MathUtils.clamp(u.dot(v), -1, 1)) / 2;
    const d = Math.min(r / Math.tan(demi), lu * 0.49, lv * 0.49), rr = d * Math.tan(demi);
    const c = u.clone().add(v).normalize().multiplyScalar(rr / Math.sin(demi)).add(new THREE.Vector2(p[0], p[1]));
    const A = new THREE.Vector2(p[0], p[1]).addScaledVector(u, d), B = new THREE.Vector2(p[0], p[1]).addScaledVector(v, d);
    const a0 = Math.atan2(A.y - c.y, A.x - c.x);
    let da = Math.atan2(B.y - c.y, B.x - c.x) - a0;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= n; k++) out.push([c.x + rr * Math.cos(a0 + (da * k) / n), c.y + rr * Math.sin(a0 + (da * k) / n)]);
  });
  return out;
}
/** Tôle découpée dans le plan XY (épaisseur selon Z), centrée sur z. */
export const toleXY = (pts, e, mat, { trous = [], z = 0, r = 0 } = {}) => at(S.extrude(arrondi(pts, r), e, mat, { holes: trous }), [0, 0, z]);
/** Tôle découpée dans le plan ZY (points [z, y]), épaisseur selon X, centrée sur x. */
export function toleZY(pts, e, mat, { trous = [], x = 0, r = 0 } = {}) {
  const inv = (h) => (Array.isArray(h[0]) ? h.map(([z, y]) => [-z, y]) : [-h[0], h[1], h[2]]);
  return at(S.extrude(arrondi(pts.map(([z, y, q]) => [-z, y, q]), r), e, mat, { holes: trous.map(inv) }), [x, 0, 0], [0, Math.PI / 2, 0]);
}
/** Trou oblong pour toleXY / toleZY (polygone). */
export function oblong(x, y, w, h, n = 6) {
  const r = Math.min(w, h) / 2, out = [], hx = w / 2 - r, hy = h / 2 - r;
  for (const [cx, cy, a0] of [[hx, hy, 0], [-hx, hy, 1], [-hx, -hy, 2], [hx, -hy, 3]]) {
    for (let k = 0; k <= n; k++) { const a = (a0 + k / n) * Math.PI / 2; out.push([x + cx + r * Math.cos(a), y + cy + r * Math.sin(a)]); }
  }
  return out;
}
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Boulons posés sur une face : points, axe des têtes. */
export function vis(pts, d = 0.016, axis = 'z', mat = null, len = 0) {
  // sans matière imposée : petites vis brunies, grosses zinguées, quelques-unes ternies ; têtes arrêtées à des angles différents
  const g = new THREE.Group(), l = axis.at(-1);
  pts.forEach((p, i) => {
    const h = Math.abs(Math.sin(p[0] * 91.7 + p[1] * 53.3 + p[2] * 37.1 + i * 2.4) * 437.5) % 1;
    const o = S.boltSet([[0, 0, 0]], d, len, mat || (d <= 0.0125 ? M.visNoire : h > 0.68 ? M.visTerne : 'zinc'), { axis }), q = new THREE.Group();
    if (d > 0.005) for (const k of [0.98, 1.22]) { // dépôt net au pied de la tête
      const c = new THREE.Mesh(new THREE.CircleGeometry(d * k, 16), M.crasse), n = axis[0] === '-' ? -1 : 1;
      c.geometry.userData.edgeAngle = 179;
      if (l === 'x') c.rotation.y = n * Math.PI / 2; else if (l === 'y') c.rotation.x = -n * Math.PI / 2; else if (n < 0) c.rotation.y = Math.PI;
      c.position[l] = n * 0.0004; q.add(c);
    }
    q.add(o); q.rotation[l] = h * 1.05; q.position.set(...p); g.add(q);
  });
  return g;
}
/** Tube rectangulaire creux le long de X, de x0 à x1, centré en (y, z). */
export function tubeRectX(x0, x1, y, z, h, w, e, mat) {
  const p = rect(-w / 2, -h / 2, w / 2, h / 2), i = rect(-w / 2 + e, -h / 2 + e, w / 2 - e, h / 2 - e);
  return at(S.extrude(arrondi(p, e * 1.6, 3), x1 - x0, mat, { holes: [arrondi(i, e * 0.8, 3)] }), [(x0 + x1) / 2, y, z], [0, Math.PI / 2, 0]);
}
/** Le même le long de Z. */
export function tubeRectZ(z0, z1, x, y, h, w, e, mat) {
  const p = rect(-w / 2, -h / 2, w / 2, h / 2), i = rect(-w / 2 + e, -h / 2 + e, w / 2 - e, h / 2 - e);
  return at(S.extrude(arrondi(p, e * 1.6, 3), z1 - z0, mat, { holes: [arrondi(i, e * 0.8, 3)] }), [x, y, (z0 + z1) / 2]);
}
/** Vérin posé entre deux axes A (fond) et B (tige). */
export function verin(A, B, alesage, rTige, mat, fut) {
  A = V3(A); B = V3(B);
  const r = alesage / 2, D = A.distanceTo(B), len = D - 0.6 * r - 0.9 * rTige;
  const g = S.hydCylinder(len, alesage, { material: mat, rodR: rTige, ext: 1 - fut / len, piston: 0.6 });
  const dir = B.clone().sub(A).normalize();
  const z = new THREE.Vector3(0, 0, 1), y = new THREE.Vector3().crossVectors(z, dir).normalize();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, y, z.crossVectors(dir, y)));
  g.position.copy(A).addScaledVector(dir, 0.6 * r);
  return g;
}

// ------------------------------------------------------------------ chaîne porte-câbles (boyaux, câbles et gaines : boyaux.js)
/** Chaîne porte-câbles le long d'une courbe plane ; W : largeur (selon Z), H : hauteur des maillons. */
export function chaine(pts, W, H, pas = 0.062) {
  const c = new THREE.CatmullRomCurve3(pts.map(V3), false, 'centripetal'), L = c.getLength(), n = Math.floor(L / pas), g = new THREE.Group();
  const flasque = toleXY([[-pas * 0.62, -H / 2, H * 0.3], [pas * 0.45, -H / 2, 0.004], [pas * 0.62, 0, H * 0.3], [pas * 0.45, H / 2, 0.004], [-pas * 0.62, H / 2, H * 0.3]], 0.011, M.maille);
  const maillon = fondre(group(
    ...[-1, 1].flatMap((s) => [at(flasque.clone(), [0, 0, s * (W / 2 - 0.006 - 0)]), S.cyl(H * 0.17, 0.004, 'darkSteel', { axis: 'z', seg: 12, pos: [pas * 0.18, 0, s * (W / 2 + 0.001)] })]),
    S.box(pas * 0.34, 0.006, W - 0.02, M.maille, { pos: [0, H / 2 - 0.004, 0] }), S.box(pas * 0.34, 0.006, W - 0.02, M.maille, { pos: [0, -H / 2 + 0.004, 0] })));
  for (const src of maillon.children) {
    const inst = new THREE.InstancedMesh(src.geometry, src.material, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, d = c.getTangentAt(t); o.position.copy(c.getPointAt(t)); o.rotation.z = Math.atan2(d.y, d.x); o.scale.z = i % 2 ? 0.965 : 1; o.updateMatrix(); inst.setMatrixAt(i, o.matrix);
    }
    inst.computeBoundingBox?.(); inst.computeBoundingSphere?.();
    g.add(inst);
  }
  return g;
}

// ------------------------------------------------------------------ marquages (traits plats, sans image)
// Lettres sans empattement en traits à bouts ronds : lignes brisées dans une case de 1 × 1, arcs compris.
const arcL = (cx, cy, rx, ry, a0, a1, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const L = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.17, 0.34], [0.83, 0.34]]], C: [arcL(0.52, 0.5, 0.52, 0.5, 48, 312, 16)],
  D: [[[0, 0], [0, 1], [0.42, 1], ...arcL(0.42, 0.5, 0.58, 0.5, 90, -90, 14), [0, 0]]], E: [[[0.92, 1], [0, 1], [0, 0], [0.92, 0]], [[0, 0.52], [0.8, 0.52]]], I: [[[0.5, 0], [0.5, 1]]],
  M: [[[-0.05, 0], [-0.05, 1], [0.5, 0.22], [1.05, 1], [1.05, 0]]], R: [[[0, 0], [0, 1], [0.55, 1], ...arcL(0.6, 0.755, 0.38, 0.245, 90, -90, 10), [0, 0.51]], [[0.56, 0.51], [1, 0]]],
  S: [[...arcL(0.5, 0.755, 0.46, 0.245, 28, 262, 12), ...arcL(0.5, 0.25, 0.5, 0.25, 82, -152, 12)]], T: [[[-0.02, 1], [1.02, 1]], [[0.5, 1], [0.5, 0]]], X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
  6: [[...arcL(0.62, 0.62, 0.6, 0.38, 62, 180, 9), ...arcL(0.5, 0.31, 0.48, 0.31, 180, 540, 20)]], 1: [[[0.2, 0.78], [0.55, 1], [0.55, 0]]], 0: [arcL(0.5, 0.5, 0.46, 0.5, 0, 360, 22)],
  K: [[[0, 0], [0, 1]], [[0.95, 1], [0, 0.4]], [[0.34, 0.62], [1, 0]]], G: [[...arcL(0.52, 0.5, 0.52, 0.5, 48, 330, 16), [1.0, 0.46], [0.6, 0.46]]],
};
/** Traits [x0, y0, x1, y1] du plan XY, face vers +Z, largeur w. */
export function traits(segs, w, mat) {
  const geos = segs.map(([x0, y0, x1, y1]) => new THREE.PlaneGeometry(Math.hypot(x1 - x0, y1 - y0) + w, w).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0));
  const m = new THREE.Mesh(mergeGeometries(geos.map((q) => q.toNonIndexed())), mat);
  m.geometry.userData.edgeAngle = 179;
  return m;
}
/** Texte centré, hauteur h, traits à bouts et coudes ronds. */
export function texte(str, h, mat = M.blanc, gras = 0.17) {
  const lw = h * 0.6, e = h * gras, chasse = (c) => (c === ' ' ? h * 0.4 : c === 'I' ? h * 0.34 : lw * (c === 'M' ? 1.12 : 1) + h * 0.3), geos = [];
  let x = -([...str].reduce((s, c) => s + chasse(c), 0) - h * 0.3) / 2;
  for (const c of str) {
    const dx = c === 'I' ? x - 0.5 * lw : c === 'M' ? x + 0.06 * lw : x;
    for (const l of L[c] || []) {
      const p = l.map(([a, b]) => [dx + a * lw, (b - 0.5) * (h - e)]);
      p.forEach(([u, v], i) => {
        if (i) { const [s, t] = p[i - 1]; geos.push(new THREE.PlaneGeometry(Math.hypot(u - s, v - t), e).rotateZ(Math.atan2(v - t, u - s)).translate((u + s) / 2, (v + t) / 2, 0).toNonIndexed()); }
        geos.push(new THREE.CircleGeometry(e / 2, 10).translate(u, v, 0).toNonIndexed());
      });
    }
    x += chasse(c);
  }
  const m = new THREE.Mesh(mergeGeometries(geos), mat);
  m.geometry.userData.edgeAngle = 179;
  return m;
}
/** Plaque de danger « écrasement des mains » (section 3.2 du manuel RHS), redessinée simplement ; face vers +Z. */
export function plaqueMain(c) {
  const t = c * 0.36, y0 = -c * 0.3, y1 = c * 0.32;
  return group(S.box(c, c, 0.0015, 'inox'), at(S.box(c * 0.86, c * 0.86, 0.0006, M.jaune), [0, 0, 0.001]),
    at(traits([[-t, y0, t, y0], [t, y0, 0, y1], [0, y1, -t, y0]], c * 0.045, M.encre), [0, 0, 0.0016]),
    at(traits([[-c * 0.17, -c * 0.1, -c * 0.07, -c * 0.1], [c * 0.17, -c * 0.1, c * 0.07, -c * 0.1], [0, -c * 0.18, 0, c * 0.02], [c * 0.03, -c * 0.16, c * 0.05, 0]], c * 0.05, M.encre), [0, 0, 0.0016]));
}
/** Plaque « point de levage » : crochet redessiné. */
export function plaqueLevage(c) {
  return group(S.box(c, c, 0.0015, 'inox'), at(S.box(c * 0.86, c * 0.86, 0.0006, M.blanc), [0, 0, 0.001]),
    at(traits([[0, c * 0.05, 0, -c * 0.1], [0, -c * 0.1, c * 0.1, -c * 0.17], [c * 0.1, -c * 0.17, 0.02 * c, -c * 0.3], [0.02 * c, -c * 0.3, -c * 0.1, -c * 0.22], [-c * 0.1, c * 0.2, c * 0.1, c * 0.2], [0, c * 0.32, 0, c * 0.12]], c * 0.055, M.encre), [0, 0, 0.0016]));
}
/** Bouton d'arrêt d'urgence coup-de-poing, vers +Y. */
export function arretUrgence(k = 1) {
  return group(S.cyl(0.033 * k, 0.004 * k, M.jaune, { pos: [0, 0.002 * k, 0] }), S.cyl(0.016 * k, 0.026 * k, 'black', { pos: [0, 0.015 * k, 0] }),
    S.lathe([[0, 0.026 * k], [0.013 * k, 0.026 * k], [0.02 * k, 0.034 * k], [0.021 * k, 0.042 * k], [0.018 * k, 0.049 * k], [0.01 * k, 0.052 * k], [0, 0.0525 * k]], M.rouge));
}
