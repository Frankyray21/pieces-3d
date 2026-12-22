// Coupe du trou (coupe.js), vue « Bit » entière : la poudre de roc (cuttings) sort avec l'eau. La coupe est fermée : on ne voit que
// l'eau qui sort des waterways (passages d'eau) et remonte dehors, le long de la bit et du reaming shell (alésoir). À la sortie de
// chaque passage, une bouffée brune qui s'étale ; puis une flèche sable, qui remonte vers le collet. Peu, mais franches.
//
// Une bouffée ou une flèche garde la place du passage au moment où elle en sort : l'eau, elle, ne tourne presque plus.
// Un seul dessin (instances), tout est calculé dans le nuanceur : rien à refaire à chaque image. Durées, tailles, couleurs :
// valeurs non validées, à l'œil.
import * as THREE from 'three';
import { PASSAGES } from './couronne-detail.js';

const TOUR = 2 * Math.PI, V = 0.42; // u par seconde : l'eau remonte (comme coupe-eau.js, un peu moins vite : on suit une flèche des yeux)
const COURSE = 1.55; // u : longueur montrée, de la face vers le collet

export function creerPoudre({ R, basse }) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const I = [], nB = basse ? 2 : 4; // par passage : une flèche, nB bouffées (un même jet, étalé)
  for (let p = 0; p < PASSAGES.n; p++) {
    const de = ((p * 3) % PASSAGES.n) / PASSAGES.n; // (les passages ne lâchent pas tous en même temps)
    for (let b = 0; b < nB; b++) I.push(p, de - (b * 0.055), 0, (b + 0.5) / nB);
    I.push(p, de + 0.07, 1, 0);
  }
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(I), 4)); // passage, départ (0 à 1), genre (0 bouffée, 1 flèche), hasard
  g.instanceCount = I.length / 4;
  const u = { uT: { value: 0 }, uPhi: { value: 0 }, uTors: { value: 0 }, uOp: { value: 0 }, uAides: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aI;
uniform float uT; uniform float uPhi; uniform float uTors; uniform float uOp; uniform float uAides;
varying vec2 vP; varying vec4 vI; varying float vA;
const float RT = ${R.trou.toFixed(5)}, C = ${COURSE.toFixed(3)};
void main() {
  vP = position.xy; vI = aI;
  float s = fract(uT + aI.y) * C, fleche = aI.z;
  float a = aI.x * ${(TOUR / PASSAGES.n).toFixed(6)} + uPhi + uTors * s;
  vec3 N = vec3(0.0, cos(a), sin(a)), T = vec3(0.0, -sin(a), cos(a)), p;
  vec4 mv;
  if (fleche > 0.5) { // couchée sur la bit, pointe vers le collet
    vA = smoothstep(0.1, 0.24, s) * (1.0 - smoothstep(C - 0.4, C - 0.05, s)) * uAides;
    float l = 0.105 * RT / 0.33, w = 0.052 * RT / 0.33;
    p = vec3(-s, 0.0, 0.0) + N * (RT * 1.012) - vec3(1.0, 0.0, 0.0) * position.x * l + T * position.y * w;
    mv = modelViewMatrix * vec4(p, 1.0);
  } else { // bouffée : elle sort, grandit et se défait
    float k = s / 0.62;
    vA = (1.0 - smoothstep(0.35, 1.0, k)) * smoothstep(0.0, 0.08, k);
    a += (aI.w - 0.5) * 0.34 * k;
    N = vec3(0.0, cos(a), sin(a));
    p = vec3(0.012 - s, 0.0, 0.0) + N * RT * mix(1.0, 1.05, k);
    mv = modelViewMatrix * vec4(p, 1.0);
    mv.xy += position.xy * mix(0.028, 0.105, k) * RT / 0.33 * (0.8 + 0.4 * aI.w);
    mv.z += 0.04; // (devant la bit, dont elle suit la rondeur)
  }
  vA *= uOp;
  gl_Position = vA > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: `varying vec2 vP; varying vec4 vI; varying float vA;
float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  if (vI.z > 0.5) { // flèche sable, bord sombre : une tige et une pointe
    float x = vP.x, y = abs(vP.y), pointe = (1.0 - x) * 0.92, tige = 0.36, px = fwidth(vP.x) + fwidth(vP.y);
    float d = x > 0.12 ? y - pointe : max(y - tige, -0.94 - x); // (dehors : positif)
    float dedans = 1.0 - smoothstep(-0.16 - 0.5 * px, -0.16 + 0.5 * px, d), tout = 1.0 - smoothstep(-0.03 - 0.5 * px, -0.03 + 0.5 * px, d);
    float a = tout * vA;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.035, 0.022, 0.012), vec3(0.93, 0.74, 0.44), dedans), a);
  } else {
    float r = length(vP), n = bruit(vP * 3.1 + vI.xw * 9.0) * 0.6 + bruit(vP * 7.3 + vI.wx * 5.0) * 0.4;
    float a = (1.0 - smoothstep(0.25, 1.0, r + 0.55 * (n - 0.5))) * vA * 0.62;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.17, 0.115, 0.066), vec3(0.42, 0.31, 0.2), n), a);
  }
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, m);
  o.name = 'poudre de roc'; o.frustumCulled = false; o.visible = false; o.raycast = () => {}; o.renderOrder = 5.4; // (par-dessus l'eau et le verre)
  o.userData.entier = true;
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
      u.uT.value = (u.uT.value + (dt * V) / COURSE) % 1024;
    },
    liberer() { g.dispose(); m.dispose(); },
  };
}
