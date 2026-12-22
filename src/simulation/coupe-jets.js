// Coupe du trou (coupe.js), vue « Couronne » : l'eau de forage qui sort par les passages d'eau (waterways) de la couronne
// et remonte le long de la paroi. Un filet bleu à chevrons par passage, au fond du passage puis contre le dehors de la
// couronne ; il tourne avec elle. Une seule géométrie, un seul appel de dessin.
//
// creerJets({ n, demi, rI, rE, xFond, xHaut }) : n passages, demi-largeur (rad), rayons intérieur et extérieur, cote du
// filet dans le passage et haut du filet dehors (m, repère du trou : x vers le fond, face de la couronne à 0).
import * as THREE from 'three';
import { COULEURS_EAU } from './eau-forage.js';

const PAS = 0.075, VITESSE = 0.22; // pas des chevrons (m) et vitesse (m/s) à l'écran : valeurs non validées, à l'œil

export function creerJets({ n, demi, rI, rE, xFond, xHaut }) {
  const pos = [], uv = [], ind = [];
  // chemin : du trou central vers le dehors, au fond du passage, puis le long du corps (dégagé de 2 mm)
  const NR = 6, NX = 8, chemin = [];
  for (let i = 0; i <= NR; i++) chemin.push([xFond, rI + ((rE - rI) * i) / NR]);
  for (let i = 1; i <= NX; i++) chemin.push([xFond + ((xHaut - xFond) * i) / NX, rE + 0.002]);
  for (let p = 0; p < n; p++) {
    const a = (p * 2 * Math.PI) / n, base = pos.length / 3;
    let s = 0;
    chemin.forEach(([x, r], i) => {
      if (i) s += Math.hypot(x - chemin[i - 1][0], r - chemin[i - 1][1]);
      for (const c of [-1, 0, 1]) { const t = a + c * demi * 0.8; pos.push(x, r * Math.cos(t), r * Math.sin(t)); uv.push(c, s); }
    });
    for (let i = 0; i < chemin.length - 1; i++) for (const c of [0, 1]) { const q = base + 3 * i + c; ind.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  }
  const total = (rE - rI) + (xFond - xHaut);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ind);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uOpacite: { value: 0 }, uBleu: { value: COULEURS_EAU.bleu }, uVif: { value: COULEURS_EAU.bleuVif } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uOpacite; uniform vec3 uBleu; uniform vec3 uVif; varying vec2 vU;
void main() {
  float q = fract((vU.y + 0.02 * abs(vU.x) - uT) / ${PAS.toFixed(4)});
  float chev = smoothstep(0.5, 0.56, q) * (1.0 - smoothstep(0.78, 0.84, q)) * (1.0 - smoothstep(0.62, 0.75, abs(vU.x)));
  float a = (0.5 + 0.5 * chev) * (1.0 - smoothstep(0.8, 1.0, abs(vU.x))) * (1.0 - smoothstep(${(0.55 * total).toFixed(4)}, ${total.toFixed(4)}, vU.y));
  gl_FragColor = vec4(mix(uBleu, uVif, chev), a * uOpacite);
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const objet = new THREE.Mesh(geo, mat);
  objet.renderOrder = 5;
  objet.raycast = () => {};
  objet.visible = false;
  return {
    objet,
    /** opacite 0 à 1 ; dt : temps de l'image ; rotation : celle de la couronne (rad). */
    maj(opacite, dt, rotation) {
      objet.visible = opacite > 0.01;
      mat.uniforms.uOpacite.value = opacite;
      mat.uniforms.uT.value = (mat.uniforms.uT.value + dt * VITESSE) % (PAS * 1000);
      objet.rotation.x = rotation;
    },
  };
}
