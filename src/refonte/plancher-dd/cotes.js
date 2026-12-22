// Cotes et repères de mesure de la procédure, affichés à leurs étapes seulement (userData.stepOnly) : ligne jaune fléchée
// et étiquette de taille fixe à l'écran, dessinées par-dessus la scène.
import * as THREE from 'three';
import { IN, FT, B66, P3, P8, W, L, SEC, DECK, Z0, Z1, MUR, MADRIERS, APPUIS, MARCHE, SECOND, SERREE, planche, pose1, sol, hauteurPlancher } from './plan.js';

const JAUNE = 0xf2c230, POLICE = '"Barlow Condensed", "IBM Plex Sans", "Arial Narrow", Arial, sans-serif', ECH = 0.55, dessins = [];
let trait = null;
const matTrait = () => (trait ??= new THREE.MeshBasicMaterial({ color: JAUNE, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
const v = (a) => new THREE.Vector3(...a), HAUT = new THREE.Vector3(0, 1, 0);

function etiquette(texte, { h = 0.042, couleur = '#f2c230', pointe = false } = {}) {
  if (typeof document === 'undefined') { const g = new THREE.Group(); g.userData.dimText = texte; return g; } // Node : texte seul
  const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, sizeAttenuation: false }));
  if (pointe) s.center.set(0.5, 0);
  s.renderOrder = 1001; s.userData.dimText = texte;
  const f = () => {
    const x = c.getContext('2d'), p = 60, q = pointe ? 18 : 0, police = `700 ${p}px ${POLICE}`; x.font = police;
    const l = Math.ceil(x.measureText(texte).width) + 52, k = p + 24; c.width = l; c.height = k + q; x.font = police;
    x.fillStyle = 'rgba(14,17,20,0.88)'; x.strokeStyle = couleur; x.lineWidth = 4; x.beginPath(); x.roundRect(2, 2, l - 4, k - 4, 12); x.fill(); x.stroke();
    x.fillStyle = couleur; if (q) { x.beginPath(); x.moveTo(l / 2 - 14, k - 2); x.lineTo(l / 2 + 14, k - 2); x.lineTo(l / 2, k + q); x.fill(); }
    x.textBaseline = 'middle'; x.fillText(texte, 26, k / 2 + 3); t.dispose(); t.needsUpdate = true;
    s.scale.set((ECH * h * c.width) / c.height, ECH * h, 1);
  };
  f(); dessins.push(f);
  return s;
}
if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(() => dessins.forEach((f) => f())); // police du site arrivée après

function piece(geo, pos, dir) { const m = new THREE.Mesh(geo, matTrait()); m.position.copy(pos); m.quaternion.setFromUnitVectors(HAUT, dir); m.renderOrder = 1000; return m; }
const barre = (a, b, r) => { const d = b.clone().sub(a), l = d.length(); return piece(new THREE.CylinderGeometry(r, r, l, 8), a.clone().add(b).multiplyScalar(0.5), d.divideScalar(l)); };
const fleche = (p, d) => piece(new THREE.ConeGeometry(0.035, 0.11, 12), p.clone().addScaledVector(d, -0.055), d);
/** Cote de a à b, reportée de dec, avec ses lignes d'attache. */
function cote(a, b, texte, dec = [0, 0, 0], { h, lift } = {}) {
  const A = v(a), B = v(b), o = v(dec), a2 = A.clone().add(o), b2 = B.clone().add(o), d = b2.clone().sub(a2).normalize(), g = new THREE.Group();
  g.add(barre(a2, b2, 0.011), fleche(b2, d), fleche(a2, d.clone().negate()));
  if (o.length() > 1e-3) { const e = o.clone().setLength(0.06); g.add(barre(A, a2.clone().add(e), 0.006), barre(B, b2.clone().add(e), 0.006)); }
  const t = etiquette(texte, { h }); t.position.copy(a2).add(b2).multiplyScalar(0.5); if (lift) t.position.add(v(lift));
  g.add(t);
  return g;
}
const po = (m) => `${Math.round(m / IN)} po`;

export function cotes() {
  const out = [], a = (etapes, g) => { g.userData.stepOnly = etapes; g.userData.dimSteps = etapes; g.visible = false; g.traverse((o) => { o.raycast = () => {}; }); out.push(g); };
  a([1], cote([0, 0.03, Z1], [L, 0.03, Z1], '32 pi', [0, 0, 0.45]));
  a([1], cote([0, 0.03, Z0], [0, 0.03, Z1], '16 pi', [-0.45, 0, 0]));
  { // sens du forage, vers le front de taille
    const y = B66 + 0.05, A = v([2.2, y, 0.6]), B = v([-0.05, y, 0.6]), d = B.clone().sub(A).normalize(), t = etiquette('Sens du forage'); t.position.set(1.19, y + 0.12, 0.6);
    a([3], new THREE.Group().add(barre(A, B, 0.03), piece(new THREE.ConeGeometry(0.11, 0.3, 16), B, d), t));
  }
  a([3], cote([0, 0, Z0], [0, B66, Z0], '6 po', [-0.3, 0, -0.1]));
  a([4], cote([0, B66, Z0], [0, B66, Z1], '16 pi', [-0.45, 0, 0]));
  a([4], cote([0, B66, Z1], [SEC, B66, Z1], '16 pi', [0, 0, 0.45]));
  a([4], cote([2, B66 + 0.02, MADRIERS[2]], [2, B66 + 0.02, MADRIERS[3]], '≈ 32 po c/c', [0, 0.12, 0]));
  const yn = B66 + P3;
  a([5], cote([2.3, yn + 0.08, -0.4 - 24 * IN], [2.3, yn + 0.08, -0.4 + 24 * IN], 'Niveau 48 po', [0, 0.16, 0]));
  a([5], cote([2.3, yn, -0.4 - 4 * FT], [2.3, yn, -0.4 + 4 * FT], '3 × 8 de 8 pi min.', [0.28, 0, 0]));
  a([5], cote([APPUIS[3], 0, 0], [APPUIS[4], 0, 0], `≈ ${po(APPUIS[4] - APPUIS[3])}`, [0, 0, 0.3]));
  { const t = etiquette('6 appuis min. par madrier', { h: 0.04, couleur: '#ffffff', pointe: true }); t.position.set(2.4, B66 + 0.05, MADRIERS[4]); a([5], t); }
  a([6], cote([0, 0, Z1], [0, B66, Z1], '6 × 6', [-0.35, 0, 0.1], { h: 0.04 }));
  a([6], cote([0, B66, Z1], [0, DECK, Z1], '3 × 8', [-0.35, 0, 0.1], { h: 0.04, lift: [0, 0.07, 0] }));
  a([6], cote([0, 0, Z1], [0, DECK, Z1], 'Plancher 9 po', [-0.85, 0, 0.1]));
  a([6], cote([0, DECK, Z0], [P8, DECK, Z0], '8 po', [0, 0, -0.35], { h: 0.04 }));
  a([7], cote([planche(pose1(SERREE)) - P8 / 2, DECK, Z0], [planche(pose1(0)) + P8 / 2, DECK, Z0], '≈ 50 % de la section', [0, 0, -0.4]));
  a([8], cote([SEC - 2 * P8, B66, Z1], [SEC, B66, Z1], '2 planches = 16 po', [0, 0, 0.4]));
  const g = sol(L - 0.05, Z1 - 0.05);
  a([9, 10], cote([L - 0.05, g, Z1], [L - 0.05, 0, Z1], `Hauteur à soutenir ≈ ${po(-g)}`, [0.35, 0, 0.25]));
  a([10], cote([SEC, 0, Z0], [L, 0, Z0], '16 pi', [0, 0, -0.45]));
  const { z0, w, giron, haut } = MARCHE, y1 = DECK - haut, x2 = L + giron;
  a([14], cote([L, y1, z0 + w], [x2, y1, z0 + w], 'Giron 16 po min.', [0, 0, 0.3]));
  a([14], cote([L + 0.02, y1, z0], [L + 0.02, DECK, z0], `Hauteur ${po(haut)} (12 po max.)`, [0, 0, -0.3]));
  a([14], cote([x2 + giron, y1 - haut, z0], [x2 + giron, y1 - haut, z0 + w], 'Largeur 48 po (36 à 60 po)', [0.3, 0, 0], { h: 0.04 }));
  a([14, 15], cote([L, sol(L, -2.25), -2.25], [L, DECK, -2.25], `${po(hauteurPlancher(L, -2.25))} : plus de 12 po`, [0.45, 0, 0]));
  a([15], cote([L, DECK, -1.5], [L, DECK + 1.07, -1.5], '1 m à 1,2 m', [0.35, 0, 0]));
  a([17], cote([6, DECK + 0.02, Z0], [6, DECK + 0.02, -MUR], 'Écart 12 po', [0, 0.25, 0]));
  const bas = sol(6.8, -MUR);
  a([17], cote([6.8, bas, -MUR + 0.06], [6.8, bas + 24 * IN, -MUR + 0.06], 'Grillage 24 po', [0, 0, 0.25]));
  const s = SECOND, d = DECK + s.haut;
  // Longueur selon X (72 po), largeur selon Z (32 po).
  a([18], cote([s.x0, d, s.z1], [s.x1, d, s.z1], '72 po min.', [0, 0, 0.3]));
  a([18], cote([s.x1, d, s.z0], [s.x1, d, s.z1], '32 po min.', [0.3, 0, 0]));
  a([18], cote([s.x0, DECK, s.z0 - 0.02], [s.x0, d, s.z0 - 0.02], '9 po (12 po max.)', [0, 0, -0.3], { h: 0.04 }));
  return out;
}
export { W };
