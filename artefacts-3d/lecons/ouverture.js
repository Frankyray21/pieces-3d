// Ouverture en coupe : la foreuse garde ses vraies matières, mais ce qui est entre l'œil et un mécanisme est coupé. La coupe suit la caméra.
import * as THREE from 'three';

const MAX = 24;
const U = { uCoupeN: { value: 0 }, uCoupePx: { value: 0.002 }, uCoupeA: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uCoupeB: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) } };
const DEVANT = { value: 0 }; // 1 : les mécanismes passent devant la foreuse, jamais devant eux-mêmes
const GLSL = `uniform int uCoupeN; uniform float uCoupePx; uniform vec4 uCoupeA[${MAX}], uCoupeB[${MAX}];
float coupeBord = 9.0;
void couper(vec3 p) {
  if (p.z > -0.001) return;
  vec2 q = p.xy / -p.z;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uCoupeN) break;
    vec4 a = uCoupeA[i], b = uCoupeB[i];
    if (a.z > -0.05 || b.z > -0.05) continue;
    vec2 a2 = a.xy / -a.z, d = b.xy / -b.z - a2;
    float k = clamp(dot(q - a2, d) / max(dot(d, d), 1e-8), 0.0, 1.0), z = mix(-a.z, -b.z, k);
    if (-p.z > z) continue;
    float e = length(q - a2 - d * k) * z / a.w;
    if (e < 1.0) discard;
    coupeBord = min(coupeBord, (e - 1.0) * a.w / z / uCoupePx);
  }
}`;

// Intérieur d'une tôle coupée : ombré simplement, sans tout l'éclairage, pour rester rapide sur un téléphone.
const ENVERS = `
 if (!gl_FrontFacing) { vec3 n = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); gl_FragColor = linearToOutputTexel(vec4((diffuse + 0.03) * (0.16 + 0.3 * abs(n.z) + 0.1 * abs(n.y)), 1.0)); return; }`;
const origines = new WeakMap(); // programme d'une matière avant qu'on la fasse passer devant
const programme = (m) => origines.get(m) || { f: m.onBeforeCompile, k: m.customProgramCacheKey() };
const ouvertes = new WeakMap(), fermees = new WeakMap();
/** Vraie matière d'une pièce, coupée devant les mécanismes. */
export function ouvrable(m) {
  if (Array.isArray(m)) return m.map(ouvrable);
  if (!m.isMeshStandardMaterial) return m;
  if (!ouvertes.has(m)) {
    const c = new (m.isMeshPhysicalMaterial ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)().copy(m), { f, k } = programme(m);
    c.side = THREE.DoubleSide; // copie directe, sans clone() qui rattacherait la patine deux fois ; l'intérieur d'une tôle coupée se voit
    c.onBeforeCompile = (s, r) => {
      f.call(m, s, r); Object.assign(s.uniforms, U);
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${GLSL}\nvoid main() {\n couper(-vViewPosition);${m.side === THREE.DoubleSide ? '' : ENVERS}`)
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(0.93, 0.9, 0.84), 1.0 - smoothstep(1.6, 2.6, coupeBord));\n#include <opaque_fragment>');
    };
    c.customProgramCacheKey = () => `${k}-ouverte${m.side}`;
    ouvertes.set(m, c); fermees.set(c, m);
  }
  return ouvertes.get(m);
}

/** Fait passer une matière devant la foreuse (mécanismes, boyaux choisis) en gardant l'ordre entre elles ; toujours : même quand la foreuse n'est pas là. */
export function devant(m) {
  if (origines.has(m)) return m;
  const o = { f: m.onBeforeCompile, k: m.customProgramCacheKey() }; origines.set(m, o);
  m.onBeforeCompile = (s, r) => {
    o.f.call(m, s, r); s.uniforms.uDevant = DEVANT;
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uDevant;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z -= uDevant * 0.5 * (gl_Position.z + gl_Position.w);');
  };
  m.customProgramCacheKey = () => `${o.k}-devant`; m.needsUpdate = true;
  return m;
}

const voiles = new Map();
/** Part cachée d'un boyau choisi : la même matière, en voile, là où la foreuse passe devant ; le reste se dessine à sa vraie place. */
export function percevoir(o, m) {
  let j = o.userData.jumelle;
  if (!m) { if (j) j.visible = false; return; }
  if (!voiles.has(m)) voiles.set(m, Object.assign(new m.constructor().copy(m), { transparent: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, opacity: 0.42, depthFunc: THREE.GreaterDepth, depthWrite: false }));
  if (!j) { j = o.userData.jumelle = new THREE.Mesh(o.geometry, voiles.get(m)); j.raycast = () => {}; j.userData.garde = true; j.renderOrder = 1.5; o.add(j); } // après la foreuse, avant les mécanismes : le voile ne passe plus par-dessus eux
  j.material = voiles.get(m); j.userData.baseMaterial = undefined; j.visible = true;
}

const capsules = [], _c = new THREE.Vector3(), _t = new THREE.Vector3(), _m = new THREE.Matrix4();
const cles = ['x', 'y', 'z'];
/** Capsule autour d'une boîte, dans le repère de matrice. */
function capsule(b, matrice) {
  b.getSize(_t); b.getCenter(_c); const [l, m, n] = [...cles].sort((p, q) => _t[q] - _t[p]);
  const e = matrice.getMaxScaleOnAxis(), r = Math.hypot(_t[m], _t[n]) / 2 * 1.08 * e + 0.03, d = Math.max(0, _t[l] / 2 * e - r * 0.55) / e, a = _c.clone(), q = _c.clone();
  a[l] -= d; q[l] += d; capsules.push([a.applyMatrix4(matrice), q.applyMatrix4(matrice), r]);
}
const _un = new THREE.Box3();
/** Une ouverture par mécanisme ; réparti sur plusieurs vraies pièces (moteur ici, pompe là), une par morceau. */
function creuser(h, niveau) {
  const b = new THREE.Box3(), inv = h.matrixWorld.clone().invert(), n = capsules.length;
  if (h.children.length > 1 && !niveau && h.children.every((c) => !c.userData.partRef)) { for (const c of h.children) creuser(c, 1); return; }
  const voir = (o) => { if (!o.visible || o.userData.horsTaille) return; if (o.isMesh && !o.isInstancedMesh && !o.userData.flux) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(_un.copy(o.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(inv, o.matrixWorld))); } o.children.forEach(voir); };
  voir(h); if (b.isEmpty()) return;
  capsule(b, h.matrixWorld);
  if (niveau && capsules[n][2] > 0.6) capsules.length = n; // conduites tendues d'un morceau à l'autre : pas d'ouverture pour elles
}
/** Ouvre la foreuse devant ces mécanismes ; liste vide : foreuse entière. */
export function ouvrirDevant(racines) {
  capsules.length = 0; DEVANT.value = racines.length ? 1 : 0;
  for (const g of racines) {
    g.updateWorldMatrix(true, true);
    if (g.userData.cadres) { const { coffret, moteur, champ } = g.userData.cadres; for (const b of [coffret, moteur || champ]) if (b && b.getSize(_t).length() < 2) capsule(b, new THREE.Matrix4()); continue; }
    creuser(g, 0);
  }
  capsules.length = Math.min(capsules.length, MAX);
}
let coupables = []; // [maillage, matière coupée, matière entière, centre, rayon]
/** Maillages de la foreuse et leurs matières ouvrables. */
export function couvrir(habits) {
  coupables = [];
  for (const [o, m] of habits) {
    const f = !Array.isArray(m) && fermees.get(m); if (!f) continue;
    o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); o.updateWorldMatrix(true, false);
    const b = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld); coupables.push([o, m, f, b.center, b.radius]);
  }
}
/** Avant chaque image : les capsules dans le repère de la caméra. Seules les pièces que l'ouverture touche prennent la matière coupée, plus lente à dessiner. */
export function suivreCamera(scene) {
  const p = new THREE.Vector3();
  scene.onBeforeRender = (r, s, camera) => {
    const px = U.uCoupePx.value = 2 * Math.tan((camera.fov * Math.PI) / 360) / Math.max(1, r.domElement.clientHeight), A = U.uCoupeA.value, B = U.uCoupeB.value; // un pixel d'écran
    U.uCoupeN.value = capsules.length;
    capsules.forEach(([a, b, l], i) => { A[i].set(...a, 1).applyMatrix4(camera.matrixWorldInverse).setW(l); B[i].set(...b, 1).applyMatrix4(camera.matrixWorldInverse).setW(l); });
    for (const [o, ouverte, entiere, c, rayon] of coupables) {
      if (o.material !== ouverte && o.material !== entiere) continue;
      p.copy(c).applyMatrix4(camera.matrixWorldInverse); let touche = false; const pres = -p.z - rayon; // point le plus proche de l'œil
      for (let i = 0; i < capsules.length && !touche; i++) {
        const a = A[i], b = B[i]; if (pres > Math.max(-a.z, -b.z)) continue;
        if (pres < 0.05) { touche = true; break; }
        const ax = a.x / -a.z, ay = a.y / -a.z, dx = b.x / -b.z - ax, dy = b.y / -b.z - ay, x = p.x / -p.z, y = p.y / -p.z, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / Math.max(1e-8, dx * dx + dy * dy)));
        touche = Math.hypot(x - ax - dx * k, y - ay - dy * k) < a.w / Math.min(-a.z, -b.z) + (rayon / pres) * 1.1 + px * 4;
      }
      o.material = touche ? ouverte : entiere;
    }
  };
}
/** Ce point de la foreuse est-il coupé pour cette caméra ? (même calcul que la carte graphique) */
export function coupe(point, camera) {
  const p = point.clone().applyMatrix4(camera.matrixWorldInverse), q = [p.x / -p.z, p.y / -p.z];
  return capsules.some(([a0, b0, r]) => {
    const a = a0.clone().applyMatrix4(camera.matrixWorldInverse), b = b0.clone().applyMatrix4(camera.matrixWorldInverse); if (a.z > -0.05 || b.z > -0.05) return false;
    const A = [a.x / -a.z, a.y / -a.z], d = [b.x / -b.z - A[0], b.y / -b.z - A[1]], k = Math.min(1, Math.max(0, ((q[0] - A[0]) * d[0] + (q[1] - A[1]) * d[1]) / Math.max(1e-8, d[0] ** 2 + d[1] ** 2))), z = -a.z + (a.z - b.z) * k;
    return -p.z <= z && Math.hypot(q[0] - A[0] - d[0] * k, q[1] - A[1] - d[1] * k) * z < r;
  });
}
/** Rayons des ouvertures en cours (contrôle). */
export const rayons = () => capsules.map((c) => c[2]);
