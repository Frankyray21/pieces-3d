// Outils des mécanismes animés : corps de révolution ouverts, engrenages, chaînes, vérins, filets de fluide.
// Repère commun : l'axe de rotation est X ; l'angle a part du haut (+Y) et va vers l'œil (+Z). Un carter est ouvert de ce côté.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;
export const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const doux = (t) => { const k = borne(t); return k * k * (3 - 2 * k); };
/** Avancement doux de la phase p entre a et b. */
export const part = (p, a, b) => doux((p - a) / (b - a));
export const phase = (t, T) => (((t / T) % 1) + 1) % 1;

const std = (color, roughness, metalness, plus = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...plus });
export const M = {
  acier: std(0xb4b9bf, 0.32, 0.9), sombre: std(0x565c64, 0.42, 0.85), chrome: std(0xe2e6ea, 0.12, 1), bronze: std(0xc08a3e, 0.35, 0.85),
  cuivre: std(0xb8622c, 0.4, 0.8), noir: std(0x1d2024, 0.6, 0.2), caoutchouc: std(0x17181a, 0.9, 0), carbure: std(0x3a3f47, 0.3, 0.9),
  rouge: std(0xa81820, 0.42, 0.1), gris: std(0x6d7780, 0.55, 0.15), bleu: std(0x2d5f96, 0.45, 0.2), jaune: std(0xd9a514, 0.5, 0.1), cable: std(0x8b8f94, 0.5, 0.8),
  ressort: std(0x2f7a49, 0.4, 0.4), coupe: std(0xc4c7ca, 0.5, 0.45, { side: THREE.DoubleSide }),
  pression: std(0xe0261d, 0.35, 0, { emissive: 0x5a0a06 }), retour: std(0x2368d8, 0.35, 0, { emissive: 0x06184a }),
  air: std(0x7fd6ec, 0.4, 0, { emissive: 0x10424e }), airChaud: std(0xf08a2c, 0.4, 0, { emissive: 0x4e2406 }), eau: std(0x35a7e8, 0.25, 0, { emissive: 0x06344e }),
  azote: std(0x8fcf5a, 0.4, 0, { emissive: 0x1e3a0c }), huile: std(0xd99a24, 0.3, 0, { emissive: 0x3e2604 }), roche: std(0x8a8279, 0.95, 0),
  verre: std(0xcfe3f0, 0.1, 0, { transparent: true, opacity: 0.28, depthWrite: false }),
  // Pièces d'un vrai écorché : fonte brute, surface usinée, visserie, joints, bagues, gaz brûlé.
  fonte: std(0x555a60, 0.72, 0.45), usine: std(0xc9ced3, 0.28, 0.9), rectifie: std(0xd6dade, 0.16, 1), alu: std(0xb9bfc4, 0.48, 0.7), zingue: std(0xc3c6bd, 0.36, 0.85), laiton: std(0xc9a63f, 0.32, 0.9),
  joint: std(0x1a1b1d, 0.78, 0), polyurethane: std(0x3f6f8f, 0.5, 0), teflon: std(0xe4dfcf, 0.55, 0), papier: std(0xd8c79a, 0.9, 0), peinture: std(0x2b3036, 0.5, 0.15), fumee: std(0x7c7f84, 0.6, 0, { emissive: 0x1a1b1d }),
};
/** Nom d'une matière de M (pour les solides cuits d'avance). */
export const nomMatiere = (m) => Object.keys(M).find((k) => M[k] === m);

// Surfaces : fonte sablée sous la peinture, acier tourné, bronze usiné, tranche de métal scié. Calculées sur la pièce, sans image à charger.
const BRUIT = `varying vec3 vPiece;
float hG(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bG(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hG(i), hG(i + vec3(1, 0, 0)), f.x), mix(hG(i + vec3(0, 1, 0)), hG(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hG(i + vec3(0, 0, 1)), hG(i + vec3(1, 0, 1)), f.x), mix(hG(i + vec3(0, 1, 1)), hG(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const FINI = {
  // Fonte peinte : ondulation douce, puis un grain de sable qui s'efface dès qu'un grain fait moins de deux pixels (sinon il neige des points blancs et noirs).
  fonte: ['float w = length(fwidth(vPiece)), g = bG(vPiece * 7.0), k = bG(vPiece * 160.0), n = bG(vPiece * 420.0), vk = 1.0 - smoothstep(0.2, 0.6, w * 160.0), v = 1.0 - smoothstep(0.2, 0.6, w * 420.0); diffuseColor.rgb *= 0.95 + 0.07 * g + (k - 0.5) * 0.07 * vk + (n - 0.5) * 0.12 * v; roughnessFactor = clamp(roughnessFactor + (g - 0.5) * 0.14 + (k - 0.5) * 0.12 * vk, 0.05, 1.0);',
    '{ float v = 1.0 - smoothstep(0.15, 0.5, length(fwidth(vPiece)) * 420.0); float n = bG(vPiece * 420.0) * 0.0008 * v; vec3 X = dFdx(vViewPosition), Y = dFdy(vViewPosition), a = cross(Y, normal), b = cross(normal, X); float d = dot(X, a); normal = normalize(abs(d) * normal - sign(d) * (dFdx(n) * a + dFdy(n) * b)); }'],
  // Acier tourné : des stries autour de l'axe X, jamais de taches.
  tourne: ['float g = bG(vec3(vPiece.x * 34.0, 0.5, 6.5)), n = bG(vec3(vPiece.x * 900.0, 1.5, 2.5)), v = 1.0 - smoothstep(0.35, 1.2, fwidth(vPiece.x) * 900.0); float m = bG(vec3(vPiece.x * 150.0, 4.5, 0.5)); diffuseColor.rgb *= 0.92 + 0.08 * g + (n - 0.5) * 0.2 * v + (m - 0.5) * 0.1; roughnessFactor = clamp(roughnessFactor + (n - 0.5) * 0.18 * v + (g - 0.5) * 0.08, 0.05, 1.0);', ''],
  scie: ['float t = dot(vPiece, vec3(1.0, 0.8, 0.8)) * 110.0, v = 1.0 - smoothstep(0.25, 0.7, fwidth(t)); diffuseColor.rgb *= 1.0 - 0.3 * v * smoothstep(0.62, 0.8, abs(fract(t) * 2.0 - 1.0)); diffuseColor.rgb *= 0.93 + 0.14 * bG(vPiece * 60.0);', ''],
};
function surface(m, genre) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vPiece;\nvoid main() {\n vPiece = position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${BRUIT}\nvoid main() {`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n{ ${FINI[genre][0]} }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${FINI[genre][1]}`);
    if (m.userData.vitre) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = mix(diffuseColor.a, 0.88, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.2));\n#include <opaque_fragment>'); // carter de démonstration : clair de face, net sur ses bords
  };
  m.customProgramCacheKey = () => `meca-${genre}${m.userData.vitre ? '-vitre' : ''}`;
  return m;
}
for (const k of ['gris', 'rouge', 'jaune', 'bleu', 'noir', 'fonte', 'alu', 'peinture']) surface(M[k], 'fonte');
for (const k of ['acier', 'sombre', 'bronze', 'cuivre', 'usine', 'laiton']) surface(M[k], 'tourne');
surface(M.coupe, 'scie');

export const groupe = (...o) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g; };
export const maille = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
export const en = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
export const polaire = (r, a) => [r * Math.cos(a), r * Math.sin(a)]; // [y, z]

/** Ouverture d'un carter, en degrés depuis le haut vers l'œil. */
export const ouvert = (a = -15, b = 105) => ({ get a0() { return ferme ? 0 : b * RAD; }, get da() { return ferme ? TAU : TAU - (b - a) * RAD; } });
let ferme = false;
/** Carters fermés (mécanisme vu de dehors) pour tout ce qui est construit ensuite ; sans effet sur ce qui existe déjà. */
export const fermer = (oui) => { ferme = !!oui; };
/** Le mécanisme se construit fermé, vu de dehors : un solide taillé (solide.js) ne doit alors pas être ouvert. */
export const estFerme = () => ferme;
let suivie = false;
/** Huile suivie : tout ce qui est construit ensuite porte des grains d'huile, des orifices à la pompe ou au vérin ; vitrer() rend le reste transparent. */
export const suivre = (oui) => { suivie = !!oui; };
export const huileSuivie = () => suivie;

/** Coins d'un contour fermé [[x, r, rayon?], ...] arrondis : r pour tous, ou le rayon écrit en troisième place d'un point (0 : coin vif). */
export function arrondir(contour, r = 0, n = 3) {
  const out = [], N = contour.length;
  for (let i = 0; i < N; i++) {
    const p = contour[i], a = contour[(i + N - 1) % N], b = contour[(i + 1) % N], ray = p[2] ?? r, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], k = Math.min(ray, la * 0.49, lb * 0.49);
    if (!(k > 1e-5) || (p[1] < 1e-6) || u[0] * v[0] + u[1] * v[1] < -0.985) { out.push([p[0], p[1]]); continue; }
    for (let j = 0; j <= n; j++) { const t = j / n, A = (1 - t) * (1 - t), B = 2 * t * (1 - t), C = t * t; out.push([A * (p[0] + u[0] * k) + B * p[0] + C * (p[0] + v[0] * k), A * (p[1] + u[1] * k) + B * p[1] + C * (p[1] + v[1] * k)]); }
  }
  return out;
}
/** Réunit des pièces qui ne bougent pas entre elles : une seule maille par matière. À faire pour tout carter, toute visserie, tout arbre et ses roues. Un groupe animé se passe entier : souder(groupe). Les tronçons d'huile, exemplaires et pièces « vif » restent à part. */
export function souder(...objets) {
  const g = objets.length === 1 && objets[0].isGroup ? objets[0] : groupe(...objets), lots = new Map(), restes = [], inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), n3 = new THREE.Matrix3();
  g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert();
  const voir = (o) => {
    if (o !== g && (o.userData.vif || o.userData.flux || o.isInstancedMesh || o.regler || o.avancer || o.userData.horsTaille || !o.visible)) { m4.multiplyMatrices(inv, o.matrixWorld); o.userData.pose = m4.clone(); restes.push(o); return; }
    if (o.isMesh) { const u = o.userData, k = [o.material.uuid, !!u.net, !!u.dense, !!u.pale].join(); if (!lots.has(k)) lots.set(k, { m: o.material, u: { ...(u.net && { net: true }), ...(u.dense && { dense: true }), ...(u.pale && { pale: true }) }, L: [] }); lots.get(k).L.push([o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]); }
    for (const c of [...o.children]) voir(c);
  };
  voir(g); g.clear();
  for (const { m, u, L } of lots.values()) {
    let nv = 0, ni = 0; for (const [q] of L) { nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const [q, t] of L) {
      const p = q.attributes.position, r = q.attributes.normal, x = q.index, miroir = t.determinant() < 0; n3.getNormalMatrix(t);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(t); P.set([v.x, v.y, v.z], (a + i) * 3); v.fromBufferAttribute(r, i).applyMatrix3(n3).normalize(); N.set([v.x, v.y, v.z], (a + i) * 3); }
      const c = x ? x.count : p.count; for (let i = 0; i < c; i++) I[b + i] = a + (x ? x.getX(miroir ? (i % 3 === 0 ? i + 1 : i % 3 === 1 ? i - 1 : i) : i) : miroir ? (i % 3 === 0 ? i + 1 : i % 3 === 1 ? i - 1 : i) : i); a += p.count; b += c;
    }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.BufferAttribute(N, 3)); s.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); s.setIndex(new THREE.BufferAttribute(I, 1));
    const o = maille(s, m); Object.assign(o.userData, u); g.add(o);
  }
  for (const o of restes) { o.userData.pose.decompose(o.position, o.quaternion, o.scale); delete o.userData.pose; g.add(o); }
  return g;
}

/** Révolution autour de X d'un contour fermé [[x, r], ...] ; un secteur ouvert montre ses faces de coupe claires. Les angles de moins de 35 degrés sont lissés. */
export function revol(contour, m, { a0 = 0, da = TAU, n = 56, coupe = M.coupe } = {}) {
  const pts = contour.map(([x, r]) => new THREE.Vector2(x, r));
  if (THREE.ShapeUtils.area(pts) < 0) pts.reverse();
  const pas = Math.max(6, Math.ceil((n * da) / TAU)), pos = [], nor = [], idx = [], N = pts.length;
  const cotes = pts.map((p, i) => { const q = pts[(i + 1) % N], L = p.distanceTo(q); return L < 1e-7 ? null : [(q.y - p.y) / L, -(q.x - p.x) / L]; });
  const pres = (i, s) => { for (let k = 1; k < N; k++) { const c = cotes[(i + s * k + N * k) % N]; if (c) return c; } return null; };
  const lisse = (c, d) => { if (!d || c[0] * d[0] + c[1] * d[1] < 0.819) return c; const l = Math.hypot(c[0] + d[0], c[1] + d[1]); return [(c[0] + d[0]) / l, (c[1] + d[1]) / l]; };
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[(i + 1) % N], c0 = cotes[i];
    if (!c0 || (p.y < 1e-6 && q.y < 1e-6)) continue;
    const u = lisse(c0, pres(i, -1)), w = lisse(c0, pres(i, 1)), b = pos.length / 3;
    for (let k = 0; k <= pas; k++) {
      const a = a0 + (da * k) / pas, c = Math.cos(a), s = Math.sin(a);
      pos.push(p.x, p.y * c, p.y * s, q.x, q.y * c, q.y * s);
      nor.push(u[0], u[1] * c, u[1] * s, w[0], w[1] * c, w[1] * s);
      if (k < pas) { const v = b + 2 * k; if (p.y > 1e-6) idx.push(v, v + 1, v + 2); if (q.y > 1e-6) idx.push(v + 1, v + 3, v + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setIndex(orienter(pos, nor, idx));
  const corps = maille(g, m);
  if (da > TAU - 1e-4) return corps;
  const tri = THREE.ShapeUtils.triangulateShape(pts, []);
  const faces = [a0, a0 + da].map((a, k) => {
    const f = new THREE.BufferGeometry(), s = k ? 1 : -1, n_ = [0, -Math.sin(a) * s, Math.cos(a) * s], P = pts.flatMap((p) => [p.x, p.y * Math.cos(a), p.y * Math.sin(a)]), R = pts.flatMap(() => n_);
    f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    f.setAttribute('normal', new THREE.Float32BufferAttribute(R, 3));
    f.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 0]), 2));
    f.setIndex(orienter(P, R, tri.flat()));
    return maille(f, coupe);
  });
  if (coupe === m) return souder(corps, ...faces).children[0].removeFromParent(); // fluide, joint : une seule maille
  return groupe(corps, ...faces);
}
/** Triangles tournés du côté de leurs normales. */
function orienter(pos, nor, idx) {
  const v = (i) => new THREE.Vector3(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], A = v(a);
    const n = v(b).sub(A).cross(v(c).sub(A));
    if (n.x * nor[3 * a] + n.y * nor[3 * a + 1] + n.z * nor[3 * a + 2] < 0) { idx[i + 1] = c; idx[i + 2] = b; }
  }
  return idx;
}

const rect = (x0, x1, r0, r1) => [[x0, r0], [x1, r0], [x1, r1], [x0, r1]];
/** Bague (ou disque plein si r0 = 0) entre x0 et x1. */
export const bague = (x0, x1, r0, r1, m, o) => revol(rect(x0, x1, r0, r1), m, o);
export const barre = (x0, x1, r, m) => revol([[x0, 0], [x0, r * 0.94], [x0 + r * 0.06, r], [x1 - r * 0.06, r], [x1, r * 0.94], [x1, 0]], m, { n: 32 });
export const boite = (lx, ly, lz, m) => maille(new THREE.BoxGeometry(lx, ly, lz), m);

/** Plaque : contour [[y, z], ...] (et trous) extrudé de x0 à x1. */
export function plaque(contour, x0, x1, m, trous = []) {
  const V = ([y, z]) => new THREE.Vector2(-z, y), s = new THREE.Shape(contour.map(V));
  s.holes = trous.map((t) => new THREE.Path(t.map(V)));
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 24 });
  g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
  return maille(g, m);
}
export const cercle = (r, n = 48, y = 0, z = 0) => Array.from({ length: n }, (_, i) => { const [a, b] = polaire(r, (i / n) * TAU); return [y + a, z + b]; });
/** Contour en stade autour de deux cercles (centre 0 et centre c). */
export function stade(r1, r2, c, n = 28) {
  const d = Math.hypot(...c), b = Math.atan2(c[1], c[0]), g = Math.acos(borne((r1 - r2) / d, -1, 1)), out = [];
  for (let i = 0; i <= n; i++) { const [y, z] = polaire(r1, b + g + ((TAU - 2 * g) * i) / n); out.push([y, z]); }
  for (let i = 0; i <= n; i++) { const [y, z] = polaire(r2, b - g + (2 * g * i) / n); out.push([c[0] + y, c[1] + z]); }
  return out;
}

/** Contour d'une denture en développante (angle de pression 20 degrés) ; interieure : le même contour vu de la couronne. Une dent est centrée sur l'angle 0. */
export function denture(z, mo, { interieure = false, tete = 0.95, pied = 1.18, epais = 0.487, flancs = 5 } = {}) {
  const rp = (z * mo) / 2, rb = rp * Math.cos(20 * RAD), inv = (r) => { const f = Math.acos(borne(rb / r, 0, 1)); return Math.tan(f) - f; }, ip = inv(rp), demi = (epais * Math.PI) / z;
  const angle = (r) => (interieure ? demi - ip + inv(r) : demi + ip - inv(r)), rt = interieure ? rp - tete * mo : rp + tete * mo, rc = interieure ? rp + pied * mo : rp - pied * mo, out = [];
  const r0 = interieure ? rc : Math.max(rc, rb), L = Array.from({ length: flancs + 1 }, (_, k) => { const r = r0 + ((rt - r0) * k) / flancs; return [r, Math.max(0.0012, angle(r))]; });
  if (!interieure && rc < rb) L.unshift([rc, angle(rb) * 1.12]); // flanc droit et congé sous le cercle de base
  for (let i = 0; i < z; i++) { const c = (i * TAU) / z; for (const [r, a] of L) out.push(polaire(r, c - a)); for (const [r, a] of [...L].reverse()) out.push(polaire(r, c + a)); }
  return out;
}
/** Extrusion d'un contour [[y, z], ...] de x0 à x1, vrillée d'un angle total : denture en hélice, vis, cannelure en spirale. */
export function plaqueTordue(contour, x0, x1, m, trous = [], vrille = 0, couches = Math.max(1, Math.ceil(Math.abs(vrille) / 0.09))) {
  const V = ([y, z]) => new THREE.Vector2(-z, y), s = new THREE.Shape(contour.map(V)); s.holes = trous.map((t) => new THREE.Path(t.map(V)));
  let g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, steps: couches, curveSegments: 24 }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = (vrille * (P.getX(i) - x0)) / (x1 - x0), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, P.getX(i), y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)); }
  g.computeVertexNormals(); return maille(g, m);
}
/** Roue dentée de z dents, module mo, de x0 à x1, alésage ra ; une dent est centrée sur l'angle 0. Options : trous (nombre de trous d'allégement), moyeu [rayon, débord de chaque côté], helice (vrille totale, en radians). */
export function engrenage(z, mo, x0, x1, ra, m = M.acier, { trous: nt = 0, moyeu = null, helice = 0 } = {}) {
  const rp = (z * mo) / 2, trous = ra > 0 ? [cercle(ra, 36)] : [], rm = (ra + rp - 1.3 * mo) / 2, l = rp - 1.3 * mo - ra;
  for (let i = 0; i < nt; i++) { const [y, z_] = polaire(rm, ((i + 0.5) * TAU) / nt); trous.push(cercle(l * 0.27, 20, y, z_)); }
  const g = groupe(helice ? plaqueTordue(denture(z, mo), x0, x1, m, trous, helice) : plaque(denture(z, mo), x0, x1, m, trous));
  if (moyeu) for (const [a, b] of [[x0 - moyeu[1], x0], [x1, x1 + moyeu[1]]]) g.add(bague(a, b, Math.max(ra, 0), moyeu[0], m));
  g.userData.rp = rp;
  return g;
}
/** Couronne à dents intérieures ; o : même ouverture que le carter (ouvert(...)), dents visibles dans la tranche. */
export function couronne(z, mo, x0, x1, re, m = M.sombre, o = null) {
  const dedans = denture(z, mo, { interieure: true }), da = o ? o.da : TAU, a0 = o ? o.a0 : 0;
  if (da > TAU - 1e-3) return plaque(cercle(re, 72), x0, x1, m, [dedans]);
  const ang = ([y, z_]) => ((Math.atan2(z_, y) - a0) % TAU + TAU) % TAU, L = dedans.map((p) => [ang(p), p]).filter(([a]) => a < da).sort((a, b) => a[0] - b[0]).map(([, p]) => p), n = Math.ceil((72 * da) / TAU);
  return plaque([...Array.from({ length: n + 1 }, (_, i) => polaire(re, a0 + (da * i) / n)), ...L.reverse()], x0, x1, m);
}
/** Angle de la roue 2 (centre dans la direction b) engrenée sur la roue 1 tournée de t1. */
export const engrene = (t1, z1, z2, b) => b + Math.PI - (TAU / z2) * (0.5 - ((b - t1) * z1) / TAU);
export const engreneInt = (t1, z1, zc, b) => b - (TAU / zc) * (((b - t1) * z1) / TAU - 0.5);


const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _1 = new THREE.Vector3(1, 1, 1);
export function exemplaires(geo, m, n) {
  const o = new THREE.InstancedMesh(geo, m, n);
  o.frustumCulled = false; o.castShadow = true;
  o.placer = (i, x, y, z, a = 0, ech = _1) => o.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(a, 0, 0)), ech));
  o.fini = () => { o.instanceMatrix.needsUpdate = true; o.boundingSphere = null; o.boundingBox = null; };
  return o;
}

/** Ressort hélicoïdal de longueur 1 suivant X (à mettre à l'échelle sur X). */
export function ressort(r, fil, spires, m = M.ressort) {
  const pts = Array.from({ length: spires * 10 + 1 }, (_, i) => new THREE.Vector3(i / (spires * 10), ...polaire(r, (i / 10) * TAU)));
  return maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), spires * 12, fil, 6), m);
}
/** Volume de fluide de longueur variable : regler(x0, x1, matière). */
export function volume(r0, r1, m, o) {
  const v = revol(rect(0, 1, r0, r1), m, { ...o, coupe: m });
  const regler = (x0, x1, mat) => { v.visible = x1 - x0 > 1e-4; v.position.x = x0; v.scale.x = Math.max(1e-4, x1 - x0); if (mat) teinter(v, mat); };
  if (!suivie || o?.brut || !HUILES.has(m)) { v.regler = regler; return v; }
  const gr = grainsDe(r0, r1, m, o), g = groupe(v, gr);
  g.regler = (x0, x1, mat) => { regler(x0, x1, mat); if (mat) teinter(gr, mat); gr.remplir(x0, x1); g.userData.alim?.pousser(x1 - x0, mat); };
  return g;
}
const AXE = new THREE.Vector3(1, 0, 0), RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6), HUILES = new Set([M.pression, M.retour, M.huile, M.air, M.airChaud, M.eau, M.azote]);
/** Tronçons d'huile d'une chambre, comme dans les boyaux : ils avancent avec le bout qui bouge (piston) et passent par le bout fixe. */
export function grainsDe(r0, r1, m, o = {}) {
  const ep = r1 - r0, pas = Math.max(0.03, Math.min(0.09, ep * 1.3)), l = pas * 0.5, N = 60, geo = revol(rect(0, 1, r0 + ep * 0.06, r1 - ep * 0.06), m, { ...o, coupe: m, n: 40 });
  const parts = geo.isMesh ? [geo] : geo.children, lots = parts.map((q) => exemplaires(q.geometry, m, N)), g = groupe(...lots);
  let a0 = null, a1 = null, q = 0; const e = new THREE.Vector3(1, 1, 1);
  for (const t of lots) { t.castShadow = false; t.userData.flux = true; }
  g.userData.flux = true;
  g.remplir = (x0, x1) => {
    if (a0 != null) q += Math.abs(x1 - a1) >= Math.abs(x0 - a0) ? x1 - a1 : x0 - a0;
    a0 = x0; a1 = x1; let k = 0;
    for (let x = q + Math.floor((x0 - q) / pas) * pas; x < x1 && k < N; x += pas) { const u = Math.max(x, x0), v = Math.min(x + l, x1); if (v - u > 1e-4) { e.set(v - u, 1, 1); for (const t of lots) t.placer(k, u, 0, 0, 0, e); k++; } }
    if (!k) { for (const t of lots) t.placer(0, x0, 0, 0, 0, RIEN); k = 1; } // jamais zéro exemplaire : la boîte englobante serait vide
    for (const t of lots) { t.count = k; t.fini(); }
  };
  g.remplir(0, 0); a0 = null;
  return g;
}
/** Conduite courte qui remplit et vide une chambre (volume) : points de l'extérieur vers la chambre. Vide quand l'huile n'est pas suivie. */
export function alimenter(vol, pts, r = 0.014, gain = 4) {
  if (!suivie) return groupe();
  // Le bout près de la chambre seulement, fini par un vrai raccord : rien ne pend dans le vide.
  const tout = courbe(pts), L = tout.getLength(), garde = Math.min(L, Math.max(r * 7, L * 0.45)), q = [0, 0.33, 0.67, 1].map((k) => tout.getPointAt(1 - (garde / L) * (1 - k)).toArray());
  const f = flux(q, M.pression, { n: Math.max(4, Math.round(garde / (r * 2.6))), r: r * 0.62 });
  vol.userData.alim = { pousser(l, mat) { f.avancer(l * gain); if (mat) teinter(f, mat); } };
  return horsTaille(groupe(tuyau(q, r, M.verre), f));
}
const raccords = new Map();
/** Raccord de boyau au point A, tourné vers B : écrou tournant à six pans chanfreinés, douille sertie à gorges, bout fileté. Creux, pour laisser voir passer l'huile. */
export function raccord(A, B, r) {
  const k = r.toFixed(5); if (!raccords.has(k)) {
    const d = r * 0.98, sertie = [[-r * 3.1, d], [-r * 3.1, r * 1.24], ...[0, 1, 2].flatMap((i) => [[-r * (2.95 - i * 0.66), r * 1.4], [-r * (2.5 - i * 0.66), r * 1.4], [-r * (2.44 - i * 0.66), r * 1.28]]), [-r * 1.05, r * 1.28], [-r * 1.05, d]];
    const pan = revol([[-r * 0.95, d], [-r * 0.95, r * 1.52], [-r * 0.78, r * 1.72], [r * 0.5, r * 1.72], [r * 0.67, r * 1.52], [r * 0.67, d]], M.zingue, { n: 6 }), g = pan.geometry.toNonIndexed(); g.computeVertexNormals();
    raccords.set(k, [revol(sertie, M.zingue, { n: 20 }).geometry, g, revol([[r * 0.67, d], [r * 0.67, r * 1.3], [r * 1.35, r * 1.3], [r * 1.35, d]], M.sombre, { n: 20 }).geometry]);
  }
  const [a, b, c] = raccords.get(k), g = groupe(maille(a, M.zingue), maille(b, M.zingue), maille(c, M.sombre));
  for (const o of [g, ...g.children]) o.userData.net = true;
  g.quaternion.setFromUnitVectors(AXE, new THREE.Vector3(...B).sub(new THREE.Vector3(...A)).normalize()); g.position.set(...A);
  return g;
}
const clairs = new Map(), denses = new Map(); // denses : passages qui sont le sujet du mécanisme (userData.dense)
const clair = (m, dense) => { const k = dense ? denses : clairs; if (!k.has(m)) { const c = m.clone(); c.transparent = true; c.opacity = dense ? 0.46 : 0.26; c.depthWrite = false; k.set(m, c); } return k.get(m); };
const FLUIDES = new Set([M.pression, M.retour, M.huile, M.air, M.airChaud, M.eau, M.azote, M.fumee]), CORPS = new Set([M.gris, M.rouge, M.jaune, M.noir, M.bleu, M.sombre, M.verre, M.fonte, M.alu, M.peinture]);
/** Volumes de fluide clairs : on y suit les tronçons. Le reste du mécanisme garde sa vraie matière (écorché). */
export function huiler(racine) {
  racine.traverse((o) => { if (o.isMesh && !o.userData.flux && !o.userData.net && !o.userData.pale && !o.userData.clair && FLUIDES.has(o.material)) { o.userData.clair = true; o.material = clair(o.material, o.userData.dense); } });
}
/** Un alésage suit le corps où il est percé : resté clair et opaque dans un carter de verre, il se lirait comme un trou blanc. */
const perce = (o, partiel) => !!o.parent?.children.some((q) => { const m = q.isMesh && (q.userData.opaque || q.userData.baseMaterial || q.material); return CORPS.has(m) && !(partiel && m === M.sombre); });
/** Carters en verre (oui) ou de nouveau dans leur vraie matière (non). partiel : engrenages, chaînes et arbres restent pleins. */
export function voiler(racine, oui = true, partiel = false) {
  racine.traverse((o) => {
    if (!o.isMesh || o.userData.flux || o.userData.net || o.userData.clair) return;
    const u = o.userData, m = u.opaque || u.baseMaterial || o.material; let q = m;
    if (oui) { if (u.pale) q = VITRE.acier; else if ((CORPS.has(m) && !(partiel && m === M.sombre)) || (m === M.usine && perce(o, partiel))) q = vitre(m); else if (m === M.acier && !partiel) q = VITRE.acier; }
    if (q !== m) u.opaque = m; else delete u.opaque;
    if (u.baseMaterial) u.baseMaterial = q; o.material = q; o.castShadow = !oui;
  });
}
/** Habits d'un mécanisme monté avec son huile. f.ecorche : vraies matières et coupe ouverte vers l'œil (verrer) ; sinon carters en verre. */
export function habillerGroupes(groupes, f, partiel) { for (const g of groupes) { huiler(g); if (f.ecorche) g.userData.ecorche = { partiel: !!partiel }; else voiler(g, true, partiel); } }
/** Un écorché garde ses vraies matières vu du côté ouvert ; vu de dos, ou en vue translucide, ses carters passent en verre : on voit toujours dedans.
 *  racine.userData.regard : d'où la coupe se voit (vecteur unitaire) ; oeil : direction du mécanisme vers la caméra. Rend vrai quand l'habit change. */
export function verrer(racine, oeil = null, translucide = false) {
  const u = racine.userData, c = u.regard && oeil ? u.regard.dot(oeil) : 1, oui = !!translucide || c < (u.verre ? 0.12 : -0.04); if (!!u.verre === oui) return false;
  u.verre = oui; racine.traverse((g) => { if (g.userData.ecorche) voiler(g, oui, g.userData.ecorche.partiel); }); return true;
}
/** Rend transparents les carters et les volumes pleins d'huile ; les grains d'huile et les petites pièces mobiles restent nets.
 *  partiel : engrenages, chaînes et arbres restent pleins (réducteurs, têtes, treuil). */
export function vitrer(racine, partiel = false) { huiler(racine); voiler(racine, true, partiel); }
const vitres = new Map();
/** Carter peint rendu clair de face et net sur ses bords : on lit sa forme, sa couleur, et l'huile dedans. */
const vitre = (m) => { if (!vitres.has(m)) { const c = std(m === M.verre ? 0xcfe3f0 : m.color.getHex(), 0.4, 0.1, { transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }); c.userData.vitre = true; vitres.set(m, surface(c, 'fonte')); } return vitres.get(m); };
const VITRE = { acier: std(0xa9b2bb, 0.35, 0.4, { transparent: true, opacity: 0.42, depthWrite: false }) };
/** Change la matière d'un objet, y compris sous une matière posée par la visionneuse. */
export function teinter(o, voulue) {
  if (o.userData.teinte === voulue) return;
  o.userData.teinte = voulue;
  o.traverse((q) => { if (!q.isMesh) return; const m = q.userData.clair ? clair(voulue, q.userData.dense) : voulue, mis = q.material === q.userData.baseMaterial || !q.userData.baseMaterial; if (q.userData.baseMaterial) q.userData.baseMaterial = m; if (mis) q.material = m; });
}
/** Conduit ; en verre ou en caoutchouc, c'est un boyau : ses deux bouts portent un raccord. */
export const tuyau = (pts, r, m) => {
  const o = maille(new THREE.TubeGeometry(courbe(pts), Math.max(16, pts.length * 12), r, 12), m);
  if ((m !== M.verre && m !== M.caoutchouc) || pts.length > 12) return o;
  return souder(groupe(o, raccord(pts[0], pts[1], r), raccord(pts.at(-1), pts.at(-2), r)));
};
export function courbe(pts) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.12); c.arcLengthDivisions = 120; return c; }
const LIQUIDES = new Set([M.pression, M.retour, M.huile, M.eau, M.air, M.airChaud, M.azote]);
/** Fluide qui suit un trajet : avancer(distance de 0 à 1). Liquide guidé : tronçons qui remplissent le conduit, comme dans les boyaux ; jet ou roche : grains. */
export function flux(pts, m, { n = 18, r = 0.008, dispersion = 0 } = {}) {
  const c = courbe(pts), suit = LIQUIDES.has(m) && dispersion < r, v = new THREE.Vector3();
  if (suit) { // chaque tronçon plie avec le conduit : trois maillons articulés
    const L = c.getLength(), nb = Math.max(2, Math.round(n / 2.4)), K = 3, pas = L / nb, l = (pas * 0.55) / K, S = 160, ray = r * 1.35 + dispersion * 0.4, T = Array.from({ length: S + 1 }, (_, i) => c.getPointAt(i / S)), D = T.map((p, i) => T[Math.min(S, i + 1)].clone().sub(T[Math.max(0, i - 1)]).normalize());
    const o = exemplaires(new THREE.CapsuleGeometry(1, 1, 3, 12).rotateZ(Math.PI / 2).scale(1, 1, 1), m, nb * K), d = new THREE.Vector3(), e = new THREE.Vector3(l / 2 + ray * 0.35, ray, ray).multiply(new THREE.Vector3(2 / 3, 1, 1));
    o.castShadow = false; o.userData.flux = true;
    o.avancer = (q) => { for (let i = 0; i < nb * K; i++) { const u = (((q + Math.floor(i / K) / nb + ((i % K) * l) / L) % 1) + 1) % 1, f = u * S, a = Math.floor(f), b = Math.min(S, a + 1); v.lerpVectors(T[a], T[b], f - a); d.lerpVectors(D[a], D[b], f - a).normalize(); o.setMatrixAt(i, _m.compose(v, _q.setFromUnitVectors(AXE, d), e)); } o.fini(); };
    o.avancer(0);
    return o;
  }
  const o = exemplaires(new THREE.SphereGeometry(r, 10, 8), m, n);
  const h = Array.from({ length: n }, (_, i) => [Math.sin(i * 12.9) * dispersion, Math.sin(i * 7.3 + 1) * dispersion, Math.sin(i * 4.1 + 2) * dispersion]);
  o.castShadow = false; o.userData.flux = true;
  o.avancer = (d) => { for (let i = 0; i < n; i++) { c.getPointAt((((d + i / n) % 1) + 1) % 1, v); o.placer(i, v.x + h[i][0], v.y + h[i][1], v.z + h[i][2]); } o.fini(); };
  o.avancer(0);
  return o;
}
/** Roulement à billes entre r0 et r1 ; tourner(angle de la bague intérieure). */
export function roulement(x0, x1, r0, r1, o = {}) {
  const rm = (r0 + r1) / 2, rb = Math.min((r1 - r0) * 0.3, (x1 - x0) * 0.45), n = Math.floor((TAU * rm) / (rb * 2.5)), g = groupe(), e = (r1 - r0) * 0.26, b = groupe();
  const geo = new THREE.SphereGeometry(rb, 14, 10);
  for (let i = 0; i < n; i++) b.add(en(maille(geo, M.chrome), (x0 + x1) / 2, ...polaire(rm, (i / n) * TAU)));
  g.add(bague(x0, x1, r0, r0 + e, M.acier), bague(x0, x1, r1 - e, r1, M.acier, o), b);
  g.tourner = (t) => { b.rotation.x = t * 0.42; };
  return g;
}

/** Boyau ou accessoire qui dépasse : il ne compte pas quand on met le mécanisme à la taille de la vraie pièce. */
export const horsTaille = (o) => { o.userData.horsTaille = true; return o; };
/** Porte un objet en travers : l'axe X des outils devient vertical, vers le bas. */
export const debout = (o) => { const g = groupe(o); g.rotation.z = -Math.PI / 2; return g; };
export { verin, tendre } from './verin.js';
export { planetaire } from './planetaire.js';
export { boucle, chaine } from './chaine.js';
