// Studio du catalogue (même réglage que src/viewer/Viewer.js studioEnvironment / STUDIO, recopié ici pour ne pas
// charger tout le visualiseur dans la Simulation) : dôme sombre et boîtes à lumière. Les aciers noirs (oxyde noir,
// acier foncé) y gardent leur vraie couleur ; dans une pièce claire (RoomEnvironment), ils paraissaient argentés.
// Demande de François (2026-12-17) : « Utilise les vrai couleur des pièces de backend ».
import * as THREE from 'three';

const KEY_AZEL = [35, 60];
const FILL_AZEL = [-55, 10];
const STUDIO = {
  dome: [0.32, 0.06, 0.16],
  curve: 1.6,
  boxes: [
    [16, 10, 2.0, 0, 88], // zénithale
    [7, 9, 8, KEY_AZEL[0], 42, [1, 0.97, 0.93]], // clé, haute à gauche de l'œil
    [6, 6, 0.9, FILL_AZEL[0], 12, [0.93, 0.96, 1]], // débouchage
    [12, 4, 0.25, 180, 30], // fond haut
    [2.6, 15, 4.5, 150, 10], // contre-jour gauche
    [2.6, 15, 3.8, -145, 10], // contre-jour droite
    [10, 4, 1.6, 85, -28], // réflecteur au sol, côté clé
    [10, 4, 1.0, -85, -28], // réflecteur au sol, côté débouchage
    [16, 2.2, 0.8, 0, -3], // bande basse frontale (renvoi du sol)
  ],
};
/** Intensité des reflets du studio dans le catalogue (Viewer.js : setStudio(STUDIO, 0.55)). */
export const INTENSITE_STUDIO = 0.55;
const azEl = (az, el) => {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  return new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
};
const parRendu = new WeakMap(); // une seule texture par rendu (vue Tête et coupe du trou la partagent)

/** Texture de reflets du studio du catalogue pour ce rendu (faite une fois). */
export function studioCatalogue(renderer) {
  if (parRendu.has(renderer)) return parRendu.get(renderer);
  const scene = new THREE.Scene();
  const R = 30;
  const dome = new THREE.SphereGeometry(R, 48, 24);
  const [kt, kh, kl] = STUDIO.dome;
  const top = new THREE.Color(kt, kt * 1.02, kt * 1.06), hor = new THREE.Color(kh, kh, kh * 1.02), low = new THREE.Color(kl * 1.04, kl, kl * 0.96);
  const col = [], c = new THREE.Color(), p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / R;
    if (y >= 0) c.copy(hor).lerp(top, Math.pow(y, STUDIO.curve));
    else c.copy(hor).lerp(low, Math.min(1, Math.pow(-y * 2.5, 0.8)));
    col.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [w, h, k, az, el, tint = [1, 1, 1]] of STUDIO.boxes) {
    const g = new THREE.Group();
    const c2 = new THREE.Color(k * tint[0], k * tint[1], k * tint[2]);
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c2, side: THREE.DoubleSide })));
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.2, h * 1.12), new THREE.MeshBasicMaterial({ color: c2.clone().multiplyScalar(0.3), side: THREE.DoubleSide }));
    halo.position.z = -0.05;
    g.add(halo);
    g.position.copy(azEl(az, el).multiplyScalar(19));
    g.lookAt(0, 0, 0);
    scene.add(g);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(scene, 0.015).texture;
  pm.dispose();
  scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  parRendu.set(renderer, tex);
  tex.addEventListener('dispose', () => parRendu.delete(renderer));
  return tex;
}
