// Coupe du trou (coupe.js) : le wireline (câble) au-dessus de l'overshot. Il était trop fin (1,7 mm) et noir devant un trou noir,
// et ne touchait pas l'overshot : ses deux manchons de cuivre flottaient au-dessus de l'œil. Ici, il passe dans les manchons,
// fait sa boucle dans l'œil (eye bolt) de l'overshot du catalogue et revient dans les manchons, comme sur la vraie pièce.
//
// Repère : bout de la lance tenue en x = 0, collet vers −X (celui du groupe overshot, coupe.js), unités de scène.
import * as THREE from 'three';

const RAYON = 7 * 0.00238; // (unités, à 1 unité = 1/7 m) câble de 3/16 po (4,76 mm) : celui des manchons Nicopress de la liste (P017, P032, repère 1)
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
/** Le câble : { objet (droit, dans l'axe), poser(haut, chemin, ech) }. haut : haut de l'overshot (unités au-dessus de la lance tenue) ;
 *  chemin : dans les manchons et l'œil (overshot-vrai.js ; null : overshot simple, sans œil) ; ech : unités par mètre. */
export function creerCable() {
  const m = new THREE.MeshStandardMaterial({ color: 0xd3dae0, map: rayures(), metalness: 0.35, roughness: 0.42, emissive: 0x59626b, emissiveIntensity: 0.5, transparent: true }); // (éclairci : il se voit devant le trou noir)
  const tube = (g, l) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 3, (uv.getX(i) * l) / TORON); return g; };
  const droit = new THREE.CylinderGeometry(RAYON, RAYON, LONG, 10, 1, true);
  { const uv = droit.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, (uv.getY(i) * LONG) / TORON); }
  const objet = new THREE.Mesh(droit.rotateZ(-Math.PI / 2), m);
  let boucle = null;
  return {
    objet,
    poser(haut, chemin = null, ech = 1) {
      const montee = chemin ? 0.06 * ech : 0; // le brin qui tire rejoint l'axe sur 6 cm, au-dessus des manchons (valeur non validée)
      objet.position.x = -haut - LONG / 2 - montee;
      if (!chemin) return;
      const P = ([s, z], c) => new THREE.Vector3(-haut + s * ech, 0, c * z * ech), brin = chemin.brin;
      const pts = [new THREE.Vector3(-haut - montee, 0, 0), new THREE.Vector3(-haut - 0.7 * montee, 0, 0.0006 * ech), ...brin.map((p) => P(p, 1)), ...brin.slice(0, -1).reverse().map((p) => P(p, -1))];
      const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), l = c.getLength();
      const g = tube(new THREE.TubeGeometry(c, 110, RAYON, 8), l);
      const bout = new THREE.CircleGeometry(RAYON, 8).rotateY(-Math.PI / 2).translate(-haut + brin[0][0] * ech, 0, -brin[0][1] * ech); // le bout coupé, au-dessus du manchon
      if (boucle) { boucle.geometry.dispose(); boucle.removeFromParent(); }
      boucle = new THREE.Mesh(g, m); boucle.position.x = -objet.position.x; // (l'enfant du câble droit : même place, même ombre)
      const bo = new THREE.Mesh(bout, m); boucle.add(bo);
      boucle.castShadow = boucle.receiveShadow = objet.castShadow;
      objet.add(boucle);
    },
  };
}
