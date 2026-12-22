// Coupe du trou (coupe.js), vue « Bit » entière : la poudre de roc (cuttings) sort avec l'eau. La coupe est fermée : on ne voit que
// l'eau qui sort des waterways (passages d'eau) et remonte dehors, le long de la bit et du reaming shell (alésoir). À la sortie de
// chaque passage, une traînée brune, chargée de grains, couchée sur la bit ; dessus, une flèche sable vers le collet.
//
// L'eau ne tourne presque plus une fois sortie : elle remonte droit, et c'est le passage qui tourne ; la traînée fait donc une vis.
// Deux dessins (instances : un passage chacune), tout est calculé dans le nuanceur : rien à refaire à chaque image. Durées,
// tailles, couleurs : valeurs non validées, à l'œil.
import * as THREE from 'three';
import { PASSAGES } from './couronne-detail.js';

const TOUR = 2 * Math.PI, V = 0.42; // u par seconde : l'eau remonte (comme coupe-eau.js, un peu moins vite : on suit une flèche des yeux)
const COURSE = 1.1; // u : longueur montrée, de la face vers le collet

export function creerPoudre({ R, basse }) {
  const u = { uT: { value: 0 }, uPhi: { value: 0 }, uTors: { value: 0 }, uOp: { value: 0 }, uAides: { value: 1 } }, o = new THREE.Group(), dessins = [];
  const nuanceur = (vertexShader, fragmentShader, ordre, g) => {
    g.instanceCount = PASSAGES.n;
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: PASSAGES.n }, (_, p) => p)), 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute float aP;
uniform float uT; uniform float uPhi; uniform float uTors; uniform float uOp; uniform float uAides;
varying vec2 vP; varying float vA; varying float vN; varying vec2 vQ;
const float RT = ${R.trou.toFixed(5)}, C = ${COURSE.toFixed(3)}, PAS = ${(TOUR / PASSAGES.n).toFixed(6)};
${vertexShader}`, fragmentShader: `varying vec2 vP; varying float vA; varying float vN; varying vec2 vQ;
${fragmentShader}` }));
    m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = ordre; m.userData.entier = true; // (par-dessus l'eau et le verre)
    o.add(m); dessins.push(m);
  };
  // la traînée : une bande couchée sur la bit, qui s'élargit et se défait
  const nS = basse ? 20 : 36, nW = 6, pos = [], idx = [];
  for (let i = 0; i <= nS; i++) for (let j = 0; j <= nW; j++) pos.push(i / nS, (2 * j) / nW - 1, 0);
  for (let i = 0; i < nS; i++) for (let j = 0; j < nW; j++) { const a = i * (nW + 1) + j, b = a + nW + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const gB = new THREE.InstancedBufferGeometry(); gB.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); gB.setIndex(idx);
  nuanceur(`void main() {
  float s = position.x * C, a = aP * PAS + uPhi + uTors * s, w = mix(0.12, 0.3, smoothstep(0.0, 0.45, s)) * position.y;
  vP = vec2(s, position.y); vN = aP;
  vQ = vec2((s - uT) * 9.0, (a + w) * RT * 26.0); // (grains : ils remontent droit, avec l'eau)
  vA = uOp * smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.3 * C, C, s));
  vec4 mv = modelViewMatrix * vec4(0.01 - s, RT * 1.012 * cos(a + w), RT * 1.012 * sin(a + w), 1.0);
  mv.z += 0.04; // (devant la bit, dont elle suit la rondeur)
  gl_Position = projectionMatrix * mv;
}`, `float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  float n = bruit(vQ * vec2(0.55, 1.0) + 40.0) * 0.6 + bruit(vQ * vec2(1.6, 2.6) + 90.0) * 0.4, bord = abs(vP.y) + 0.7 * (n - 0.5) * smoothstep(0.0, 0.25, vP.x);
  float a = vA * (1.0 - smoothstep(0.45, 0.95, bord)) * (0.62 + 0.42 * n), grain = smoothstep(0.80, 0.9, bruit(vQ * vec2(5.5, 7.5) + 11.0));
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(mix(vec3(0.105, 0.06, 0.03), vec3(0.36, 0.235, 0.125), n), vec3(0.62, 0.5, 0.35), 0.6 * grain), min(0.9, a));
  #include <colorspace_fragment>
}`, 5.3, gB);
  // la flèche : bord sombre, une tige et une pointe
  const gF = new THREE.InstancedBufferGeometry(); gF.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); gF.setIndex([0, 1, 2, 0, 2, 3]);
  nuanceur(`void main() {
  vP = position.xy; vN = aP; vQ = vP;
  float s = fract(uT / C + fract(aP * 3.0 / ${PASSAGES.n.toFixed(1)})) * C, a = aP * PAS + uPhi + uTors * s;
  vA = uOp * uAides * smoothstep(0.1, 0.24, s) * (1.0 - smoothstep(C - 0.45, C - 0.1, s));
  vec4 mv = modelViewMatrix * vec4(-s - position.x * RT * 0.32, (vec2(cos(a), sin(a)) * 1.02 + vec2(-sin(a), cos(a)) * position.y * 0.17) * RT, 1.0);
  mv.z += 0.05;
  gl_Position = vA > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`, `void main() {
  float x = vP.x, y = abs(vP.y), px = fwidth(vP.x) + fwidth(vP.y), d = x > 0.12 ? y - (1.0 - x) * 0.92 : max(y - 0.36, -0.94 - x); // (dehors : positif)
  float dedans = 1.0 - smoothstep(-0.16 - 0.5 * px, -0.16 + 0.5 * px, d), a = vA * (1.0 - smoothstep(-0.03 - 0.5 * px, -0.03 + 0.5 * px, d));
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.035, 0.022, 0.012), vec3(0.93, 0.74, 0.44), dedans), a);
  #include <colorspace_fragment>
}`, 5.4, gF);
  o.name = 'poudre de roc'; o.visible = false;
  let op = 0;
  return {
    objet: o,
    /** a : opacité voulue (0 à 1) ; aides : flèches montrées ; phi : angle de la bit (rad, un passage à 0) ; omega : sa vitesse
     *  montrée (rad/s) ; dt : temps de l'image, déjà multiplié par le débit ; dtReel ; x : place de la face. */
    maj({ a, aides, phi, omega, dt, dtReel, x }) {
      op += (a - op) * (dtReel > 0 ? 1 - Math.exp(-dtReel * 4) : 1);
      o.visible = op > 0.01;
      if (!o.visible) return;
      o.position.x = x;
      u.uOp.value = op; u.uAides.value = aides ? 1 : 0;
      u.uPhi.value = phi % TOUR; u.uTors.value = -omega / V;
      u.uT.value = (u.uT.value + dt * V) % (64 * COURSE);
    },
    liberer() { for (const m of dessins) { m.geometry.dispose(); m.material.dispose(); } }, // (pas o.children : la coupe y a mis ses pivots)
  };
}
