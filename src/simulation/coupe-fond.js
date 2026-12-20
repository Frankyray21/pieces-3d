// Coupe du trou (coupe.js) : la paroi du trou et le fond du trou autour de la souche (saignée de la couronne, kerf).
//
// creerFond(ctx) rend { matParoi, groupe, dessiner(tex), maj(etat), liberer() } :
//  - matParoi : matière de toute la paroi du trou, du collet au fond (le demi-tube est posé par coupe.js, qui lui donne
//    aussi son plan de coupe au collet) ; BackSide, transparente (elle s'efface en vue « Pièces »), relief du creux ;
//  - groupe : pièces du fond du trou (fond de la saignée), posé par coupe.js dans le groupe de la souche (caché en vue
//    « Pièces ») ;
//  - dessiner(tex) : textures du roc (coupe-roc.js), une seule fois, à la première ouverture ;
//  - maj(etat) : à chaque image (état de la coupe, coupe.js accroche A12).
import * as THREE from 'three';
import { TUILE } from './coupe-roc.js';

export function creerFond(ctx) {
  const { R, relief, creuxParoi, toile, alea } = ctx;
  const matParoi = relief.preparer(new THREE.MeshStandardMaterial({ roughness: 0.82, color: 0x8c847e, bumpScale: 1.2, side: THREE.BackSide, transparent: true }), creuxParoi, { toujours: true });
  // fond de la saignée : rainures concentriques laissées par les diamants (relief), sur le granite
  const matSaignee = new THREE.MeshStandardMaterial({ color: 0x9c9690, roughness: 0.85, bumpScale: 3, transparent: true, bumpMap: toile(256, 8, (x, l, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, l, h);
    const hasard = alea(2);
    for (let i = 0; i < 70; i++) { const v = hasard() < 0.5 ? 40 : 200; x.fillStyle = `rgba(${v},${v},${v},${0.25 + hasard() * 0.5})`; x.fillRect(hasard() * l, 0, 1 + hasard() * 2.5, h); }
  }) });
  matSaignee.bumpMap.channel = 1;
  matSaignee.bumpMap.colorSpace = THREE.NoColorSpace;

  /** Fond de la saignée (moitié z ≤ 0, plan x = 0, du flanc de la souche à la paroi) : roc et rainures concentriques
   *  (relief en 2e jeu de coordonnées : uv1, du centre au bord). */
  function creerFondSaignee() {
    const g = new THREE.RingGeometry(R.carotte, R.trou, 56, 3, Math.PI / 2, Math.PI);
    // anneau dans (x, y) ; rotateY(π/2) : (x, y, z) → (z, y, −x) : face vers −X, moitié x < 0 de l'anneau en z > 0 → miroir
    g.rotateY(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv, uv1 = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), z = p.getZ(i);
      uv.setXY(i, y / TUILE, z / TUILE);
      uv1[2 * i] = Math.hypot(y, z) / R.trou; uv1[2 * i + 1] = 0.5;
    }
    g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
    g.translate(-0.0008, 0, 0);
    const m = new THREE.Mesh(g, matSaignee);
    // la moitié gardée doit être derrière le plan de coupe (z ≤ 0) et regarder le collet (−X)
    if (g.boundingBox == null) g.computeBoundingBox();
    if (g.boundingBox.max.z > 1e-4) m.scale.z = -1;
    return m;
  }
  // Fond du trou autour de la souche (saignée de la couronne, kerf) : roc frotté par les diamants, en fines rainures
  // concentriques ; visible quand les tiges montent et qu'on tourne la vue.
  const groupe = new THREE.Group();
  const fondSaignee = creerFondSaignee();
  groupe.add(fondSaignee);

  function dessiner(tex) {
    for (const m of [matParoi, matSaignee]) { m.map = tex.carte; if (m !== matSaignee) m.bumpMap = tex.relief; m.needsUpdate = true; }
  }
  function maj(etat) {} // (rien au socle)
  function liberer() {
    fondSaignee.geometry.dispose();
    matSaignee.bumpMap.dispose();
    matParoi.dispose(); matSaignee.dispose();
  }
  return { matParoi, groupe, dessiner, maj, liberer };
}
