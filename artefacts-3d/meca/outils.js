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
};

// Surfaces : fonte sablée sous la peinture, acier tourné, bronze usiné, tranche de métal scié. Calculées sur la pièce, sans image à charger.
const BRUIT = `varying vec3 vPiece;
float hG(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bG(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hG(i), hG(i + vec3(1, 0, 0)), f.x), mix(hG(i + vec3(0, 1, 0)), hG(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hG(i + vec3(0, 0, 1)), hG(i + vec3(1, 0, 1)), f.x), mix(hG(i + vec3(0, 1, 1)), hG(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const FINI = {
  fonte: ['float g = bG(vPiece * 34.0), n = bG(vPiece * 420.0), v = 1.0 - smoothstep(0.3, 1.1, length(fwidth(vPiece)) * 420.0); diffuseColor.rgb *= 0.86 + 0.2 * g + (n - 0.5) * 0.16 * v; roughnessFactor = clamp(roughnessFactor + (g - 0.5) * 0.3, 0.05, 1.0);',
    '{ float v = 1.0 - smoothstep(0.3, 1.1, length(fwidth(vPiece)) * 420.0); float n = bG(vPiece * 420.0) * 0.0011 * v; vec3 X = dFdx(vViewPosition), Y = dFdy(vViewPosition), a = cross(Y, normal), b = cross(normal, X); float d = dot(X, a); normal = normalize(abs(d) * normal - sign(d) * (dFdx(n) * a + dFdy(n) * b)); }'],
  tourne: ['float g = bG(vPiece * 26.0), n = bG(vec3(vPiece.x * 900.0, 1.5, 2.5)), v = 1.0 - smoothstep(0.35, 1.2, fwidth(vPiece.x) * 900.0); float m = bG(vec3(vPiece.x * 150.0, 4.5, 0.5)); diffuseColor.rgb *= 0.9 + 0.12 * g + (n - 0.5) * 0.2 * v + (m - 0.5) * 0.1; roughnessFactor = clamp(roughnessFactor + (n - 0.5) * 0.18 * v + (g - 0.5) * 0.16, 0.05, 1.0);', ''],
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
for (const k of ['gris', 'rouge', 'jaune', 'bleu', 'noir']) surface(M[k], 'fonte');
for (const k of ['acier', 'sombre', 'bronze', 'cuivre']) surface(M[k], 'tourne');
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
let suivie = false;
/** Huile suivie : tout ce qui est construit ensuite porte des grains d'huile, des orifices à la pompe ou au vérin ; vitrer() rend le reste transparent. */
export const suivre = (oui) => { suivie = !!oui; };
export const huileSuivie = () => suivie;

/** Révolution autour de X d'un contour fermé [[x, r], ...] ; un secteur ouvert montre ses faces de coupe claires. */
export function revol(contour, m, { a0 = 0, da = TAU, n = 56, coupe = M.coupe } = {}) {
  const pts = contour.map(([x, r]) => new THREE.Vector2(x, r));
  if (THREE.ShapeUtils.area(pts) < 0) pts.reverse();
  const pas = Math.max(6, Math.ceil((n * da) / TAU)), pos = [], nor = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], L = p.distanceTo(q);
    if (L < 1e-7 || (p.y < 1e-6 && q.y < 1e-6)) continue;
    const nx = (q.y - p.y) / L, nr = -(q.x - p.x) / L, b = pos.length / 3;
    for (let k = 0; k <= pas; k++) {
      const a = a0 + (da * k) / pas, c = Math.cos(a), s = Math.sin(a);
      pos.push(p.x, p.y * c, p.y * s, q.x, q.y * c, q.y * s);
      nor.push(nx, nr * c, nr * s, nx, nr * c, nr * s);
      if (k < pas) { const v = b + 2 * k; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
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
  const faces = [a0, a0 + da].map((a) => {
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y * Math.cos(a), p.y * Math.sin(a)]), 3));
    f.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 0]), 2));
    f.setIndex(tri.flat());
    f.computeVertexNormals();
    return maille(f, coupe);
  });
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

const dents = (z, rp, haut, creux) => {
  const out = [], p = TAU / z;
  for (let i = 0; i < z; i++) for (const [f, r] of [[-0.29, creux], [-0.13, haut], [0.13, haut], [0.29, creux]]) out.push(polaire(rp + r, (i + f) * p));
  return out;
};
/** Roue dentée de z dents, module mo, de x0 à x1, alésage ra ; une dent est centrée sur l'angle 0. */
export function engrenage(z, mo, x0, x1, ra, m = M.acier) {
  const rp = (z * mo) / 2, trous = ra > 0 ? [cercle(ra)] : [];
  const rm = (ra + rp - 1.3 * mo) / 2, l = rp - 1.3 * mo - ra;
  if (l > 6 * mo) for (let i = 0; i < 6; i++) { const [y, z_] = polaire(rm, ((i + 0.5) * TAU) / 6); trous.push(cercle(l * 0.27, 20, y, z_)); }
  const g = groupe(plaque(dents(z, rp, 0.95 * mo, -1.15 * mo), x0, x1, m, trous));
  g.userData.rp = rp;
  return g;
}
/** Couronne à dents intérieures. */
export const couronne = (z, mo, x0, x1, re, m = M.sombre) => plaque(cercle(re, 72), x0, x1, m, [dents(z, (z * mo) / 2, -0.95 * mo, 1.15 * mo)]);
/** Angle de la roue 2 (centre dans la direction b) engrenée sur la roue 1 tournée de t1. */
export const engrene = (t1, z1, z2, b) => b + Math.PI - (TAU / z2) * (0.5 - ((b - t1) * z1) / TAU);
export const engreneInt = (t1, z1, zc, b) => b - (TAU / zc) * (((b - t1) * z1) / TAU - 0.5);

/** Étage planétaire : solaire menant, couronne fixe, porte-satellites mené. tourner(angle du solaire) rend l'angle du porte-satellites. */
export function planetaire({ zs = 18, zp = 18, mo = 0.006, x = 0, e = 0.03, n = 3, arbre = 0.02, re = null }) {
  const zc = zs + 2 * zp, r = ((zs + zp) * mo) / 2, ext = re ?? (zc * mo) / 2 + 0.025;
  const solaire = engrenage(zs, mo, x, x + e, arbre * 0.4, M.bronze), porte = groupe(), sats = [];
  porte.add(bague(x + e * 1.12, x + e * 1.45, arbre * 0.5, r + zp * mo * 0.32, M.gris));
  for (let k = 0; k < n; k++) {
    const b = (k * TAU) / n, [y, z] = polaire(r, b), s = engrenage(zp, mo, x, x + e, zp * mo * 0.2);
    s.position.set(0, y, z); porte.add(s, en(barre(x - e * 0.15, x + e * 1.5, zp * mo * 0.19, M.chrome), 0, y, z)); sats.push([s, b]);
  }
  const cour = couronne(zc, mo, x, x + e, ext);
  cour.rotation.x = engreneInt(engrene(0, zs, zp, 0), zp, zc, 0);
  return { solaire, porte, couronne: cour, rapport: 1 + zc / zs, tourner(t) {
    const c = (t * zs) / (zs + zc);
    solaire.rotation.x = t; porte.rotation.x = c;
    for (const [s, b] of sats) s.rotation.x = engrene(t - c, zs, zp, b);
    return c;
  } };
}

/** Boucle fermée sur deux roues de rayons r1 (au centre 0) et r2 (en c = [y, z]) : point et angle à la distance s. */
export function boucle(r1, r2, c) {
  const C = Math.hypot(...c), b = Math.atan2(c[1], c[0]), g = Math.acos((r1 - r2) / C);
  const a1 = r1 * (TAU - 2 * g), st = C * Math.sin(g), a2 = r2 * 2 * g, L = a1 + a2 + 2 * st;
  const point = (s0) => {
    let s = ((s0 % L) + L) % L;
    if (s < a1) return polaire(r1, b + g + s / r1);
    s -= a1;
    if (s < st) { const p = polaire(r1, b - g), q = polaire(r2, b - g), k = s / st; return [p[0] + (c[0] + q[0] - p[0]) * k, p[1] + (c[1] + q[1] - p[1]) * k]; }
    s -= st;
    if (s < a2) { const q = polaire(r2, b - g + s / r2); return [c[0] + q[0], c[1] + q[1]]; }
    s -= a2;
    const p = polaire(r1, b + g), q = polaire(r2, b + g), k = s / st;
    return [c[0] + q[0] + (p[0] - c[0] - q[0]) * k, c[1] + q[1] + (p[1] - c[1] - q[1]) * k];
  };
  return { L, point, A1: b + g, A2: b - g, S2: a1 + st };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _1 = new THREE.Vector3(1, 1, 1);
export function exemplaires(geo, m, n) {
  const o = new THREE.InstancedMesh(geo, m, n);
  o.frustumCulled = false; o.castShadow = true;
  o.placer = (i, x, y, z, a = 0, ech = _1) => o.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(a, 0, 0)), ech));
  o.fini = () => { o.instanceMatrix.needsUpdate = true; o.boundingSphere = null; o.boundingBox = null; };
  return o;
}
/** Chaîne à rouleaux entre une roue de z1 dents (au centre 0) et une de z2 dents vers l'angle b ; l'entraxe est ajusté au nombre entier de maillons. */
export function chaine({ z1, z2, pas, entraxe, b = 0, rangs = 1, large = 0.018, x = 0 }) {
  const r1 = (pas * z1) / TAU, r2 = (pas * z2) / TAU;
  let C = entraxe, B;
  const N = 2 * Math.round(boucle(r1, r2, polaire(C, b)).L / pas / 2);
  for (let i = 0; i < 30; i++) { B = boucle(r1, r2, polaire(C, b)); C += (N * pas - B.L) / 2; }
  const c = polaire(C, b), ep = pas * 0.13, h = pas * 0.42, plaques = [];
  B = boucle(r1, r2, c);
  const contour = []; // plaque en huit adoucie, de 0 à pas suivant Y
  for (let i = 0; i <= 10; i++) contour.push([pas + h * Math.sin((i / 10) * Math.PI), h * Math.cos((i / 10) * Math.PI)]);
  for (let i = 0; i <= 10; i++) contour.push([-h * Math.sin((i / 10) * Math.PI), -h * Math.cos((i / 10) * Math.PI)]);
  const g = groupe(), l0 = -((rangs - 1) * large) / 2, fl = exemplaires(plaque(contour, -ep / 2, ep / 2).geometry, M.sombre, N * rangs * 2);
  const ro = new THREE.CylinderGeometry(pas * 0.3, pas * 0.3, rangs * large, 12).rotateZ(Math.PI / 2), rl = exemplaires(ro, M.acier, N);
  g.add(fl, rl); plaques.push(fl);
  const tourner = (s0) => {
    let k = 0;
    for (let i = 0; i < N; i++) {
      const p = B.point(s0 + i * pas), q = B.point(s0 + (i + 1) * pas), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      rl.placer(i, x, p[0], p[1]);
      for (let j = 0; j < rangs; j++) for (const s of [-1, 1]) fl.placer(k++, x + l0 + j * large + s * (large / 2 - ep * (i % 2 ? 0.6 : 1.7)), p[0], p[1], a);
    }
    fl.fini(); rl.fini();
    return [B.A1 + s0 / r1 - Math.PI / z1, B.A2 + (s0 - B.S2) / r2 - Math.PI / z2];
  };
  const roue = (z, ra, m) => { const o = groupe(); for (let j = 0; j < rangs; j++) o.add(engrenage(z, pas / Math.PI, x + l0 + j * large - large * 0.28, x + l0 + j * large + large * 0.28, ra, m)); return o; };
  return { groupe: g, r1, r2, c, C, tourner, roue1: (ra, m = M.acier) => roue(z1, ra, m), roue2: (ra, m = M.acier) => roue(z2, ra, m) };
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
const AXE = new THREE.Vector3(1, 0, 0), RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6), HUILES = new Set([M.pression, M.retour, M.huile, M.air]);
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
/** Raccord hydraulique au point A, tourné vers B : écrou à six pans et bague sertie. */
export function raccord(A, B, r) {
  const g = groupe(maille(new THREE.CylinderGeometry(r * 1.75, r * 1.75, r * 1.6, 6).rotateZ(Math.PI / 2), M.acier), bague(-r * 2.6, -r * 0.8, 0, r * 1.35, M.sombre), bague(r * 0.8, r * 1.3, r * 0.9, r * 1.4, M.acier));
  for (const o of [g, ...g.children]) o.userData.net = true;
  g.quaternion.setFromUnitVectors(AXE, new THREE.Vector3(...B).sub(new THREE.Vector3(...A)).normalize()); g.position.set(...A);
  return g;
}
const clairs = new Map(), denses = new Map(); // denses : passages qui sont le sujet du mécanisme (userData.dense)
const clair = (m, dense) => { const k = dense ? denses : clairs; if (!k.has(m)) { const c = m.clone(); c.transparent = true; c.opacity = dense ? 0.46 : 0.26; c.depthWrite = false; k.set(m, c); } return k.get(m); };
/** Rend transparents les carters et les volumes pleins d'huile ; les grains d'huile et les petites pièces mobiles restent nets.
 *  partiel : engrenages, chaînes et arbres restent pleins (réducteurs, têtes, treuil). */
export function vitrer(racine, partiel = false) {
  const fluides = new Set([M.pression, M.retour, M.huile, M.air, M.airChaud, M.eau, M.azote]), corps = new Set([M.gris, M.rouge, M.jaune, M.noir, M.bleu, M.sombre, M.verre]);
  if (partiel) corps.delete(M.sombre);
  racine.traverse((o) => {
    if (!o.isMesh || o.userData.flux || o.userData.net) return;
    if (o.userData.pale) { o.material = VITRE.acier; return; }
    if (fluides.has(o.material)) { o.userData.clair = true; o.material = clair(o.material, o.userData.dense); } else if (corps.has(o.material)) { o.material = vitre(o.material); o.castShadow = false; } else if (o.material === M.acier && !partiel) { o.material = VITRE.acier; o.castShadow = false; }
  });
}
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
  return groupe(o, raccord(pts[0], pts[1], r), raccord(pts.at(-1), pts.at(-2), r));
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

/** Vérin suivant X, ouvert. L : longueur du fût, re : rayon extérieur, rt : tige. regler(longueur totale A→B, sens) ; sens > 0 : la tige sort. */
export function verin({ L, re = 0.05, rt = 0.022, m = M.gris, o = ouvert(-60, 100), Lt = L * 1.03, oeils = true, ports = true }) {
  const ri = re * 0.82, f = L * 0.045, g = groupe(), mob = groupe(), ep = Math.min(0.06, L * 0.06);
  g.add(revol([[0, 0], [0, re * 1.06], [f, re * 1.06], [f, re], [L - f, re], [L - f, re * 1.06], [L, re * 1.06], [L, rt + 0.0006], [L - f * 1.5, rt + 0.0006], [L - f * 1.5, ri], [f, ri], [f, 0]], m, o));
  g.add(bague(L - f * 1.2, L - f * 0.8, rt, rt * 1.25, M.noir));
  mob.add(barre(0, Lt, rt, M.chrome), bague(-ep, 0, 0, ri * 0.985, M.bronze), bague(-ep * 0.7, -ep * 0.3, ri * 0.9, ri * 0.999, M.noir));
  if (oeils) { const oeil = () => { const q = bague(-re * 0.5, re * 0.5, re * 0.38, re * 0.75, M.sombre); q.rotation.y = Math.PI / 2; return q; }; g.add(en(oeil(), -re * 0.6)); mob.add(en(oeil(), Lt + re * 0.5)); }
  const fond = volume(0, ri * 0.985, M.pression, o), annulaire = volume(rt * 1.01, ri * 0.985, M.retour, o);
  g.add(mob, fond, annulaire);
  if (ports) for (const [vol, x] of [[fond, f + 0.02], [annulaire, L - 1.5 * f - 0.02]]) g.add(alimenter(vol, [[x, -re * 2.6, re * 1.2], [x, -re * 1.4, re * 0.6], [x, -re * 0.6, 0]], re * 0.26, 2.4 / (L + 0.3)));
  const bas = re * 0.6, haut = re * 0.5;
  g.userData.bas = bas;
  Object.assign(g, { corps: g, mobile: mob, min: L * 1.02 + bas + haut, max: 2 * L - 2 * f - ep + bas + haut, regler(D, sens) {
    const xp = borne(D - bas - haut - Lt, f + ep, L - 1.5 * f);
    mob.position.x = xp;
    fond.regler(f, xp - ep, sens > 0 ? M.pression : M.retour);
    annulaire.regler(xp, L - 1.5 * f, sens > 0 ? M.retour : M.pression);
  } });
  return g;
}
const _x = new THREE.Vector3(1, 0, 0);
/** Oriente un vérin du point A vers le point B ([x, y, z]) et règle sa longueur. */
export function tendre(v, A, B, sens) {
  const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), L = d.length();
  d.normalize(); v.quaternion.setFromUnitVectors(_x, d);
  v.position.copy(a);
  v.regler(L, sens);
  v.position.addScaledVector(d, v.userData.bas ?? 0);
}
/** Boyau ou accessoire qui dépasse : il ne compte pas quand on met le mécanisme à la taille de la vraie pièce. */
export const horsTaille = (o) => { o.userData.horsTaille = true; return o; };
/** Porte un objet en travers : l'axe X des outils devient vertical, vers le bas. */
export const debout = (o) => { const g = groupe(o); g.rotation.z = -Math.PI / 2; return g; };
