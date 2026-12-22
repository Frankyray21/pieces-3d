// Carte d'ombre du soleil de la coupe (coupe.js) : refaite seulement quand une pièce qui porte ombre, un plan de coupe ou le soleil
// a bougé depuis la dernière fois. Avant, elle l'était à chaque image : un tiers à la moitié des pièces dessinées deux fois.
// Rien à dire à ce module : juste avant chaque rendu, il compare ce qui porte ombre à ce que montre la carte. Un rendu de
// préparation (prechauffe.js) lui fait relever les pièces de nouveau.
import * as THREE from 'three';

const ECART = 2e-5; // plus petit déplacement qui compte (unités de la scène : bien moins d'un texel)
const MARGE = 0.1; // glissement du centre de la carte avant de la refaire, en demi-largeur (suivreOmbre en garde 0,13 de trop)
const MENUE = 0.010, BAGUE = 0.031, MINCE = 0.007; // m (valeurs non validées, à l'œil : comparées à l'image avec toutes les ombres)

/** Petite pièce du dedans : moins d'un centimètre (vis, petit ressort, bille), ou bague mince d'un roulement (cage, chemin,
 *  billes, rondelle). Son ombre tombe sur sa voisine, dans la même boîte, et ne se voit pas. */
export function menue(o) {
  const g = o.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const { min: a, max: b } = g.boundingBox, [p, m, l] = [b.x - a.x, b.y - a.y, b.z - a.z].sort((x, y) => x - y);
  return l < MENUE || (p < MINCE && l < BAGUE && l - m < 0.002);
}

export function creerOmbre(scene, soleil) {
  const ombre = soleil.shadow, cam = ombre.camera, cible = new THREE.Vector3(), haut = new THREE.Vector3();
  const pieces = [], plans = [];
  let droite = 0, large = 0, loin = 0;
  ombre.autoUpdate = false; ombre.needsUpdate = true;

  function relever() {
    pieces.length = plans.length = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !o.castShadow) return;
      pieces.push({ o, m: new Float32Array(16), vu: false, forme: 0 });
      for (const m of [].concat(o.material)) if (m.clipShadows) for (const p of m.clippingPlanes || []) if (!plans.some((q) => q.p === p)) plans.push({ p, n: new THREE.Vector3(), c: 0 });
    });
  }
  const visible = (o) => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return Array.isArray(o.material) || o.material.visible; };
  const forme = (g) => g.id * 4096 + (g.attributes.position?.version ?? 0) + (g.drawRange.count === Infinity ? 0 : g.drawRange.count / 1e6);
  /** L'état que montre la carte n'est plus celui de l'image ? */
  function change() {
    if (cam.right !== droite || cam.top !== large || cam.far !== loin || cam.up.distanceToSquared(haut) > ECART) return true;
    if (soleil.target.position.distanceTo(cible) > MARGE * droite) return true;
    for (const { p, n, c } of plans) if (Math.abs(p.constant - c) > ECART || p.normal.distanceToSquared(n) > ECART * ECART) return true;
    for (const q of pieces) {
      const v = visible(q.o);
      if (v !== q.vu) return true;
      if (!v) continue;
      if (forme(q.o.geometry) !== q.forme) return true;
      const e = q.o.matrixWorld.elements, m = q.m;
      for (let i = 0; i < 16; i++) if (Math.abs(e[i] - m[i]) > ECART) return true;
    }
    return false;
  }
  function noter() {
    droite = cam.right; large = cam.top; loin = cam.far; haut.copy(cam.up); cible.copy(soleil.target.position);
    for (const q of plans) { q.c = q.p.constant; q.n.copy(q.p.normal); }
    for (const q of pieces) { q.vu = visible(q.o); q.forme = forme(q.o.geometry); q.m.set(q.o.matrixWorld.elements); }
  }
  let tour = 0, nb = 0;
  const compter = (o) => { if (o.isMesh && o.castShadow) nb++; };
  // (appelée par le rendu, places à jour, juste avant la carte d'ombre)
  scene.onBeforeRender = () => {
    if (++tour % 30 === 0) { nb = 0; scene.traverse(compter); if (nb !== pieces.length) ombre.needsUpdate = true; } // (pièce ajoutée ou retirée en route)
    if (ombre.needsUpdate) relever(); else if (!change()) return;
    noter();
    ombre.needsUpdate = true;
  };
}
