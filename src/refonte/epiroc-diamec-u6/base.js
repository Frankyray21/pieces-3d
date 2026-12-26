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
  // trois états du jaune : tôle pliée (lustrée, à peine voilée), pièce moulée (mate, grain de fonderie sous la peinture),
  // pièce tournée (satinée, fines stries d'outil sous la peinture)
  jaune: patiner(peinture('jauneEpiroc', 0xf1c10c, { roughness: 0.42, clearcoat: 0.72, clearcoatRoughness: 0.15 }), { voile: 0.004, grain: 0.035, eclat: 0.0019 }),
  fonte: patiner(peinture('jauneMoule', 0xdda80f, { roughness: 0.74, clearcoat: 0.1, clearcoatRoughness: 0.55 }, 'cast', { fine: 0.12, wave: 0.03, rough: 0.22, tint: 0.1, fs: 17, env: 0.9 }), { grain: 0.2, eclat: 0.0022 }),
  tourne: patiner(peinture('jauneTourne', 0xe9b60b, { roughness: 0.54, clearcoat: 0.34, clearcoatRoughness: 0.32 }, 'machined', { fine: 0.02, tint: 0.04, env: 1, tache: 0 }), { sale: 0.55 }),
  gris: patiner(peinture('grisAnthracite', 0x4a5157, { roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintSatin'), { voile: 0.006, sale: 0.4, neutre: 0.8 }),
  grisPale: peinture('grisMoteur', 0x7f878b, { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'paintSatin'),
  fonteGrise: patiner(peinture('griseMoulee', 0x9b9d95, { roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.5 }, 'cast', { fine: 0.085, wave: 0.022, rough: 0.2, tint: 0.1, fs: 22, env: 1.1 }), { grain: 0.2 }),
  // cordons de soudure : la poussière tient dans l'angle ; tour des vis : crasse grasse, en deux voiles
  cordon: patiner(peinture('jauneCordon', 0xa47f1c, { roughness: 0.72, clearcoat: 0.08 }, 'cast'), { sale: 0.9 }),
  cordonGris: patiner(peinture('grisCordon', 0x767d7f, { roughness: 0.6, clearcoat: 0.2 }, 'cast'), { sale: 0.35, neutre: 0.8 }),
  graisse: simple('graisseNoire', { color: 0x15120d, roughness: 0.34 }),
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
  tige: simple('acierTige', { color: 0x3b3e42, metalness: 0.85, roughness: 0.36 }, 'machined'),
  trou: simple('fondSombre', { color: 0x050506, roughness: 1 }),
  gaine: peinture('spiraleJaune', 0xcda21b, { roughness: 0.68, clearcoat: 0.08 }, 'plastic'),
  gaineNoire: simple('spiraleNoire', { color: 0x1d1e20, roughness: 0.55 }, 'plastic'),
  maille: simple('plastiqueChaine', { color: 0x2b2d30, roughness: 0.5 }, 'plastic'),
  ecran: simple('ecran', { color: 0x123a6e, roughness: 0.12, emissive: 0x0c3568, emissiveIntensity: 0.6 }),
};

M.graisse.userData.usee = true; M.trou.userData.usee = true; // fond des perçages : noir franc, ni poussière ni reflet du site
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
/** Dépôt de crasse net dans un angle : de a à b (au pied de l'obstacle), largeur w vers u ; n : normale de la face. Bord inégal. */
export function depot(a, b, u, n, w = 0.012) {
  a = V3(a); b = V3(b); u = V3(u).normalize(); n = V3(n).normalize();
  const L = a.distanceTo(b), N = Math.max(3, Math.min(160, Math.round(L / 0.012))), pos = [], nor = [];
  [1, 0.5].forEach((k, c) => {
    const P = (i, f) => { const h = Math.abs(Math.sin(i * 12.9898 + a.x * 78.2 + a.y * 37.7 + c * 4.1) * 43758.5) % 1, g = 0.5 + 0.5 * Math.sin(i * 0.23 + a.x * 9 + a.z * 5); return a.clone().lerp(b, i / N).addScaledVector(u, f * w * k * (0.35 + 0.35 * g + 0.3 * h)).addScaledVector(n, 0.0004 + c * 0.0003); };
    for (let i = 0; i < N; i++) {
      const q = [P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)], s = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).dot(n) > 0;
      for (const j of s ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(q[j].x, q[j].y, q[j].z); nor.push(n.x, n.y, n.z); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.userData.edgeAngle = 179;
  return new THREE.Mesh(g, M.crasse);
}
/** Coulure étroite sous une pièce : part de p, descend de l sur une face verticale de normale n, en s'amincissant. */
export function coulure(p, l, n, w = 0.005) {
  p = V3(p); n = V3(n).normalize();
  const t = new THREE.Vector3(0, 1, 0).cross(n), N = 14, pos = [], nor = [];
  const P = (i, s, k) => { const f = i / N; return p.clone().addScaledVector(t, 0.0012 * Math.sin(f * 9 + p.x * 40) + s * k * w / 2 * (1 - 0.8 * f) * (1 + 0.25 * Math.sin(f * 23 + p.x * 70))).addScaledVector(n, 0.0005 + (k < 1 ? 0.0003 : 0)).add(new THREE.Vector3(0, -l * f * (k < 1 ? 0.6 : 1), 0)); };
  for (const k of [1, 0.5]) for (let i = 0; i < N; i++) for (const [a, s] of [[i, -1], [i + 1, -1], [i + 1, 1], [i, -1], [i + 1, 1], [i, 1]]) { const v = P(a, s, k); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.userData.edgeAngle = 179;
  return new THREE.Mesh(g, M.crasse);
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
  k: [[[0.1, 0], [0.1, 1]], [[0.8, 0.68], [0.1, 0.26]], [[0.36, 0.42], [0.88, 0]]], g: [arcL(0.45, 0.34, 0.38, 0.34, 0, 360, 18), [[0.84, 0.68], [0.84, -0.06], ...arcL(0.46, -0.06, 0.38, 0.24, 0, -150, 9)]],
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
/** Fond de plaque de la section 3.2 : tôle nue, champ à coins coupés, quatre trous de rivet ; face vers +Z. */
function fondPlaque(w, h, champ) {
  const m = Math.min(w, h), a = w / 2 - m * 0.07, b = h / 2 - m * 0.07, c = m * 0.15;
  return group(S.box(w, h, 0.0015, 'inox'), toleXY([[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], 0.0006, champ, { z: 0.001 }),
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => S.cyl(m * 0.032, 0.001, M.visTerne, { axis: 'z', pos: [u * (w / 2 - m * 0.1), v * (h / 2 - m * 0.1), 0.0008], seg: 10 })));
}
const chemin = (p) => p.slice(1).map((q, i) => [...p[i], ...q]);
/** Plaque de danger « écrasement des mains » (section 3.2 du manuel RHS), redessinée simplement. */
export function plaqueMain(c) {
  const t = c * 0.36, y0 = -c * 0.27, y1 = c * 0.33;
  return group(fondPlaque(c, c, M.jaune), at(traits([[-t, y0, t, y0], [t, y0, 0, y1], [0, y1, -t, y0]], c * 0.045, M.encre), [0, 0, 0.0016]),
    at(traits([[-c * 0.17, -c * 0.1, -c * 0.07, -c * 0.1], [c * 0.17, -c * 0.1, c * 0.07, -c * 0.1], [0, -c * 0.18, 0, c * 0.02], [c * 0.03, -c * 0.16, c * 0.05, 0]], c * 0.05, M.encre), [0, 0, 0.0016]));
}
/** Plaque « point de levage » (P11) : flèche dans un cercle, crochet dessous. */
export function plaqueLevage(c) {
  const p = (l) => l.map(([a, b]) => [a * c, b * c]), y = 0.14;
  return group(fondPlaque(c, c, M.blanc), at(traits([...chemin(p(arcL(0, y, 0.15, 0.15, 0, 360, 24))), ...chemin(p([[-0.075, y + 0.01], [0, y + 0.09], [0.075, y + 0.01]])), ...chemin(p([[0, y + 0.08], [0, y - 0.09]]))], c * 0.028, M.encre), [0, 0, 0.0016]),
    at(traits(chemin(p([[0.02, -0.03], [0.02, -0.11], ...arcL(0.0, -0.215, 0.09, 0.095, 70, -170, 12)])), c * 0.062, M.encre), [0, 0, 0.0016]));
}
/** Plaque « MAX 100 kg » (P11) : poids barré dans un cercle rouge. */
export function plaqueMax(h) {
  const w = h * 2.05, x = -h * 0.5, y = -h * 0.02, p = (l) => l.map(([a, b]) => [x + a * h, y + b * h]);
  return group(fondPlaque(w, h, M.blanc), at(toleXY(p([[-0.16, -0.12], [0.16, -0.12], [0.1, 0.1], [-0.1, 0.1]]), 0.0004, M.encre), [0, 0, 0.0014]),
    at(traits([...chemin(p(arcL(0, 0.13, 0.05, 0.05, 0, 180, 8))), ...chemin(p([[-0.2, -0.16], [0.2, -0.16]]))], h * 0.03, M.encre), [0, 0, 0.0018]),
    at(traits([...chemin(p(arcL(0, 0, 0.3, 0.3, 0, 360, 30))), ...chemin(p([[-0.21, 0.21], [0.21, -0.21]]))], h * 0.04, M.rouge), [0, 0, 0.0021]),
    at(texte('MAX', h * 0.15, M.encre), [h * 0.42, h * 0.11, 0.0016]), at(texte('100 kg', h * 0.15, M.encre), [h * 0.42, -h * 0.13, 0.0016]));
}
/** Bouton d'arrêt d'urgence coup-de-poing, vers +Y. */
export function arretUrgence(k = 1) {
  return group(S.cyl(0.033 * k, 0.004 * k, M.jaune, { pos: [0, 0.002 * k, 0] }), S.cyl(0.016 * k, 0.026 * k, 'black', { pos: [0, 0.015 * k, 0] }),
    S.lathe([[0, 0.026 * k], [0.013 * k, 0.026 * k], [0.02 * k, 0.034 * k], [0.021 * k, 0.042 * k], [0.018 * k, 0.049 * k], [0.01 * k, 0.052 * k], [0, 0.0525 * k]], M.rouge));
}
