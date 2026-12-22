// Outils propres à la Diamec U6 : matières, tôles découpées, tubes rectangulaires, boyaux qui tombent sous leur poids,
// chaîne porte-câbles, marquages. Unités : mètres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { withFinish } from '../../viewer/materials.js';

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
  jaune: peinture('jauneEpiroc', 0xf1c10c),
  gris: peinture('grisAnthracite', 0x4a5157, { roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintSatin'),
  grisPale: peinture('grisMoteur', 0x7f878b, { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'paintSatin'),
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
    const ang = o.geometry.userData.edgeAngle || 0, cle = o.material.uuid + ang;
    if (!lots.has(cle)) lots.set(cle, { mat: o.material, ang, geos: [] });
    lots.get(cle).geos.push(geo);
  });
  const out = new THREE.Group();
  for (const { mat, ang, geos } of lots.values()) {
    const geo = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    if (ang) geo.userData.edgeAngle = ang;
    const o = new THREE.Mesh(geo, mat);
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
export const vis = (pts, d = 0.016, axis = 'z', mat = 'zinc', len = 0) => S.boltSet(pts, d, len, mat, { axis });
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

// ------------------------------------------------------------------ boyaux
/**
 * Boyau ou câble qui tombe sous son poids entre deux raccords. a, b : bouts ; da, db : direction de sortie de chaque
 * raccord (vers le boyau) ; mou : longueur en plus de la corde ; sol : hauteur du plancher ; appuis : points de passage
 * (colliers) ; murs : boîtes [[x0,y0,z0],[x1,y1,z1]] à contourner ; g : direction de la pesanteur.
 */
export function chute(a, da, b, db, r, { mou = 0.15, sol = -Infinity, appuis = [], murs = [], g = [0, -1, 0], n = 0, tours = 260, raide = 1 } = {}) {
  const pas = [V3(a), ...appuis.map(V3), V3(b)], G = V3(g).normalize(), out = [];
  const dirs = pas.map((p, i) => (i === 0 ? V3(da).normalize() : i === pas.length - 1 ? V3(db).normalize() : pas[i + 1].clone().sub(pas[i - 1]).normalize()));
  for (let s = 0; s < pas.length - 1; s++) {
    const A = pas[s], B = pas[s + 1], corde = A.distanceTo(B), L = corde * (1 + mou) + r * 4;
    const N = n || Math.max(10, Math.min(44, Math.round(L / Math.max(0.035, r * 2.2)))), l = L / N;
    const dA = dirs[s], dB = s === pas.length - 2 ? dirs[s + 1] : dirs[s + 1].clone().negate();
    const P = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      P.push(A.clone().lerp(B, t).addScaledVector(dA, l * 2 * Math.sin(Math.PI * t) * (1 - t)).addScaledVector(dB, l * 2 * Math.sin(Math.PI * t) * t)
        .addScaledVector(G, L * mou * Math.sin(Math.PI * t)));
    }
    const Q = P.map((p) => p.clone()), k = Math.min(3, Math.max(1, Math.round((r * 5 * raide) / l)));
    const fixe = new Set([0, N]);
    for (let j = 1; j <= k; j++) { P[j].copy(A).addScaledVector(dA, l * j); P[N - j].copy(B).addScaledVector(dB, l * j); fixe.add(j).add(N - j); }
    const v = new THREE.Vector3(), min2 = l * 2 * Math.cos(Math.min(0.6, l / (r * 12 * raide) / 2 + 0.12));
    const tirer = (i, j, d, seulMin) => {
      v.subVectors(P[j], P[i]); const e = v.length() || 1e-6;
      if (seulMin && e >= d) return;
      const fi = fixe.has(i), fj = fixe.has(j); if (fi && fj) return;
      v.multiplyScalar((e - d) / e * (fi || fj ? 1 : 0.5));
      if (!fi) P[i].add(v); if (!fj) P[j].sub(v);
    };
    for (let it = 0; it < tours; it++) {
      for (let i = 0; i <= N; i++) if (!fixe.has(i)) { v.subVectors(P[i], Q[i]).multiplyScalar(0.9); Q[i].copy(P[i]); P[i].add(v).addScaledVector(G, l * 0.012); }
      // raideur du boyau : chaque point tiré vers le milieu de ses voisins (à une et deux mailles)
      for (let c = 0; c < 3; c++) for (let i = 1; i < N; i++) if (!fixe.has(i)) {
        v.addVectors(P[i - 1], P[i + 1]).multiplyScalar(0.5).sub(P[i]).multiplyScalar(0.45); P[i].add(v); Q[i].add(v);
        if (i > 1 && i < N - 1) { v.addVectors(P[i - 2], P[i + 2]).multiplyScalar(0.5).sub(P[i]).multiplyScalar(0.16 * raide); P[i].add(v); Q[i].add(v); }
      }
      for (let c = 0; c < 6; c++) {
        for (let i = 0; i < N; i++) tirer(i, i + 1, l);
        for (let i = 0; i < N - 1; i++) tirer(i, i + 2, min2, true);
        for (let i = 0; i <= N; i++) if (!fixe.has(i)) {
          if (P[i].y < sol + r) { P[i].y = sol + r; Q[i].lerp(P[i], 0.6); }
          for (const [m, M2] of murs) {
            const p = P[i];
            if (p.x > m[0] - r && p.x < M2[0] + r && p.y > m[1] - r && p.y < M2[1] + r && p.z > m[2] - r && p.z < M2[2] + r) {
              const e = [[p.x - m[0] + r, 'x', m[0] - r], [M2[0] + r - p.x, 'x', M2[0] + r], [M2[1] + r - p.y, 'y', M2[1] + r], [p.y - m[1] + r, 'y', m[1] - r], [p.z - m[2] + r, 'z', m[2] - r], [M2[2] + r - p.z, 'z', M2[2] + r]].sort((x, y) => x[0] - y[0])[0];
              p[e[1]] = e[2];
            }
          }
        }
      }
    }
    out.push(...(s ? P.slice(1) : P));
  }
  return out;
}
function gainer(curve, r, mat, { n, radial = 12, relief = null } = {}) {
  const L = curve.getLength(), seg = n || Math.max(12, Math.min(170, Math.round(L / Math.max(0.018, r * 1.5))));
  const geo = new THREE.TubeGeometry(curve, seg, r, radial, false);
  if (relief) {
    const p = geo.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, c);
      for (let j = 0; j <= radial; j++) { const id = i * (radial + 1) + j; q.fromBufferAttribute(p, id).sub(c).multiplyScalar(relief(i / seg * L, j / radial)).add(c); p.setXYZ(id, q.x, q.y, q.z); }
    }
    geo.computeVertexNormals();
  }
  geo.userData.edgeAngle = 80;
  return new THREE.Mesh(geo, mat);
}
const courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
/** Boyau hydraulique à embouts sertis suivant chute(). */
export function boyau(a, da, b, db, r, opts = {}) {
  return S.hose(chute(a, da, b, db, r, opts), r);
}
/** Câble électrique : presse-étoupes, plus souple. */
export function fil(a, da, b, db, r, opts = {}) {
  const pts = chute(a, da, b, db, r, { raide: 0.7, ...opts });
  return S.tube(pts, r, opts.mat || 'rubber', { seg: Math.min(160, pts.length * 3), ends: 'gland', endMaterial: 'plastic', radial: 8, tension: 0.4 });
}
/** Gaine spiralée (protection de faisceau) : bande enroulée, creux entre les spires. */
export function gaineSpirale(pts, r, mat, pasSpire = 0.045) {
  return gainer(courbe(pts.map(V3)), r, mat, {
    n: Math.min(520, Math.round(courbe(pts.map(V3)).getLength() / (pasSpire / 6))), radial: 14,
    relief: (s, u) => { const f = ((s / pasSpire + u) % 1 + 1) % 1; return f < 0.18 ? 0.88 : 1 + 0.03 * Math.sin((f - 0.18) / 0.82 * Math.PI); },
  });
}
export const nappe = (pts, r, mat) => gainer(courbe(pts.map(V3)), r, mat, { radial: 10 });
/** Raccord vissé sur une face : bossage six-pans et embout ; renvoie le bout où part le boyau. */
export function raccord(g, p, dir, d = 0.03, coude = null) {
  const P = V3(p), D = V3(dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
  const f = group(S.nut(d * 1.25, d * 0.55, 'zinc'), at(S.cyl(d * 0.42, d * 1.1, 'zinc', { seg: 14 }), [0, d * 0.55, 0]));
  f.position.copy(P).addScaledVector(D, d * 0.27); f.quaternion.copy(q);
  g.add(f);
  const bout = P.clone().addScaledVector(D, d * 1.2);
  if (!coude) return bout;
  const C = V3(coude).normalize(), corps = S.ball(d * 0.56, 'zinc'); corps.position.copy(bout); g.add(corps);
  g.add(S.rod(bout, bout.clone().addScaledVector(C, d * 1.1), d * 0.46, 'zinc', 14));
  return bout.addScaledVector(C, d * 1.1);
}
/** Collier de faisceau (deux demi-colliers et une vis) autour d'un point, axe du boyau donné. */
export function collier(p, axe, r, mat = 'plastic') {
  const g = group(S.ring(r * 1.35, r * 0.97, r * 0.9, mat, { seg: 18 }));
  g.position.copy(V3(p)); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(axe).normalize());
  return g;
}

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
const L = {
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]], C: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]], D: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0.7, 1, 1, 0.7], [1, 0.7, 1, 0.3], [1, 0.3, 0.7, 0], [0.7, 0, 0, 0]],
  E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]], I: [[0.5, 0, 0.5, 1]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.3], [0.5, 0.3, 1, 1], [1, 1, 1, 0]], S: [[1, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [1, 0, 0, 0]],
  R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [1, 0.5, 0, 0.5], [0.45, 0.5, 1, 0]], T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]], X: [[0, 0, 1, 1], [0, 1, 1, 0]], 6: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 1, 0.5], [1, 0.5, 0, 0.5]],
  1: [[0.2, 0.75, 0.5, 1], [0.5, 1, 0.5, 0]], 0: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0]], K: [[0, 0, 0, 1], [0, 0.4, 1, 1], [0.35, 0.6, 1, 0]], G: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 1, 0.5], [1, 0.5, 0.5, 0.5]],
};
/** Traits [x0, y0, x1, y1] du plan XY, face vers +Z, largeur w. */
export function traits(segs, w, mat) {
  const geos = segs.map(([x0, y0, x1, y1]) => new THREE.PlaneGeometry(Math.hypot(x1 - x0, y1 - y0) + w, w).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0));
  const m = new THREE.Mesh(mergeGeometries(geos.map((q) => q.toNonIndexed())), mat);
  m.geometry.userData.edgeAngle = 179;
  return m;
}
/** Texte à traits, centré, hauteur h. */
export function texte(str, h, mat = M.blanc, gras = 0.17) {
  const lw = h * 0.58, pas = h * 0.86, x0 = -(str.length * pas - (pas - lw)) / 2, segs = [];
  [...str].forEach((c, i) => (L[c] || []).forEach(([a, b, d, e]) => segs.push([x0 + i * pas + a * lw, (b - 0.5) * h, x0 + i * pas + d * lw, (e - 0.5) * h])));
  return traits(segs, h * gras, mat);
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
