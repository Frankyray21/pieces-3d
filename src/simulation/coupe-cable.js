// Coupe du trou (coupe.js) : le wireline (câble) au-dessus de l'overshot. Il était trop fin (1,7 mm) et noir devant un trou noir,
// et ne touchait pas l'overshot : ses deux manchons de cuivre flottaient au-dessus de l'œil. Ici, il passe dans les manchons,
// fait sa boucle dans l'œil (eye bolt) de l'overshot du catalogue et revient dans les manchons, comme sur la vraie pièce.
//
// Repère : bout de la lance tenue en x = 0, collet vers −X (celui du groupe overshot, coupe.js), unités de scène.
import * as THREE from 'three';

const RAYON = 0.021; // (unités : 6 mm de diamètre à 1 unité = 1/7 m ; valeur non validée, à confirmer au manuel du câble)
const LONG = 14, TORON = 0.17; // longueur montrée (plus que la vue la plus large où on le suit) ; pas des torons à l'image, à l'œil

/** Rayures des torons : une petite image qui se répète le long du câble (4 × 16 points, en diagonale). */
function rayures() {
  const n = 16, d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = ((i + j) % n) / n, v = Math.round(255 * (0.42 + 0.58 * Math.sin(Math.PI * k) ** 0.7)); // (creux sombre entre deux torons)
    d.set([v, v, v, 255], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}
/** Le câble : { objet (droit, dans l'axe), poser(haut, d) }. haut : bout de l'œil (unités au-dessus de la lance tenue) ; d : échelle
 *  de l'overshot du catalogue (unités ; null : overshot simple, sans œil). */
export function creerCable() {
  const m = new THREE.MeshStandardMaterial({ color: 0xd3dae0, map: rayures(), metalness: 0.35, roughness: 0.42, emissive: 0x59626b, emissiveIntensity: 0.5, transparent: true }); // (éclairci : il se voit devant le trou noir)
  const tube = (g, l) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 3, (uv.getX(i) * l) / TORON); return g; };
  const droit = new THREE.CylinderGeometry(RAYON, RAYON, LONG, 10, 1, true);
  { const uv = droit.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, (uv.getY(i) * LONG) / TORON); }
  const objet = new THREE.Mesh(droit.rotateZ(-Math.PI / 2), m);
  let boucle = null;
  return {
    objet,
    poser(haut, d = null) {
      objet.position.x = -haut - LONG / 2 - (d ? 0.9 * d : 0);
      if (!d) return;
      const r = RAYON / d, x0 = -haut, P = (s, z) => new THREE.Vector3(x0 + s * d, 0, z * d); // (s : sous le haut de l'œil, en d ; z : de part et d'autre)
      const pts = [P(-0.95, 0), P(-0.6, r * 0.6), P(-0.2, r * 1.05), P(0.9, r * 1.05), P(1.16, 0.12 + r), P(1.32, 0.1 + r), P(1.42, 0.09), P(1.45, 0),
        P(1.42, -0.09), P(1.32, -0.1 - r), P(1.16, -0.12 - r), P(0.9, -r * 1.05), P(-0.2, -r * 1.05), P(-0.3, -r * 1.05)];
      const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), l = c.getLength();
      const g = tube(new THREE.TubeGeometry(c, 90, RAYON, 8), l);
      const bout = new THREE.CircleGeometry(RAYON, 8).rotateY(-Math.PI / 2).translate(x0 - 0.3 * d, 0, -r * 1.05 * d); // le bout coupé, au-dessus du manchon
      if (boucle) { boucle.geometry.dispose(); boucle.removeFromParent(); }
      boucle = new THREE.Mesh(g, m); boucle.position.x = -objet.position.x; // (l'enfant du câble droit : même place, même ombre)
      const bo = new THREE.Mesh(bout, m); boucle.add(bo);
      boucle.castShadow = boucle.receiveShadow = objet.castShadow;
      objet.add(boucle);
    },
  };
}
