// Carte d'ombre du soleil de la coupe (coupe.js) : refaite seulement quand une pièce qui porte ombre, un plan de coupe ou le soleil
// a bougé depuis la dernière fois. Avant, elle l'était à chaque image : un tiers à la moitié des pièces dessinées deux fois.
// Rien à dire à ce module : juste avant chaque rendu, il compare ce qui porte ombre à ce que montre la carte. Un rendu de
// préparation (prechauffe.js) lui fait relever les pièces de nouveau.
//
// Trois économies (critique « vitesse » du 2026-12-22 : cette carte faisait 30 à 43 % des triangles de l'image aux étapes 1, 2, 10, 14, 15 et 16) :
//  - une pièce ronde qui tourne sur l'axe du trou garde la même ombre (userData.ombre = 'ronde' sur son groupe, dont l'axe est x) ;
//  - la couronne qui tourne ('tourne') refait la carte une image sur deux, pas plus ;
//  - une pièce qui bouge hors du champ de la carte n'y change rien.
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
  let droite = 0, large = 0, loin = 0, tour = 0, dernier = -9;
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _c = new THREE.Vector3();
  ombre.autoUpdate = false; ombre.needsUpdate = true;

  function relever() {
    pieces.length = plans.length = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !o.castShadow) return;
      let axe = null; // groupe qui tourne, s'il est rond ou s'il tourne tout le temps
      for (let a = o; a && !axe; a = a.parent) if (a.userData.ombre) axe = a;
      pieces.push({ o, m: new Float32Array(16), vu: false, forme: 0, dehors: false, axe: axe?.userData.ombre === 'ronde' ? axe : null, tourne: axe?.userData.ombre === 'tourne' });
      for (const m of [].concat(o.material)) if (m.clipShadows) for (const p of m.clippingPlanes || []) if (!plans.some((q) => q.p === p)) plans.push({ p, n: new THREE.Vector3(), c: 0 });
    });
  }
  const visible = (o) => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return Array.isArray(o.material) || o.material.visible; };
  const forme = (g) => g.id * 4096 + (g.attributes.position?.version ?? 0) + (g.drawRange.count === Infinity ? 0 : g.drawRange.count / 1e6);
  /** Place de la pièce q, comparée d'une image à l'autre : ses 16 nombres, ou, pour une pièce ronde, l'axe de son groupe et sa place le long de lui. */
  const _n = new Float32Array(16);
  function place(q) {
    const e = q.o.matrixWorld.elements;
    if (!q.axe) return e;
    const g = q.axe.matrixWorld.elements;
    _n[0] = g[0]; _n[1] = g[1]; _n[2] = g[2]; _n[3] = g[12]; _n[4] = g[13]; _n[5] = g[14];
    _n[6] = (e[12] - g[12]) * g[0] + (e[13] - g[13]) * g[1] + (e[14] - g[14]) * g[2];
    return _n;
  }
  /** Hors du champ de la carte (celui du dernier dessin) ? */
  function dehors(q) {
    const g = q.o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius * q.o.matrixWorld.getMaxScaleOnAxis();
    _c.copy(g.boundingSphere.center).applyMatrix4(q.o.matrixWorld).sub(cible);
    return Math.abs(_c.dot(_x)) > droite * 1.02 + r || Math.abs(_c.dot(_y)) > large * 1.02 + r;
  }
  function bouge(q) {
    const v = visible(q.o);
    if (v !== q.vu) return true;
    if (!v) return false;
    if (forme(q.o.geometry) !== q.forme) return true;
    const e = place(q), m = q.m;
    for (let i = 0; i < 16; i++) if (Math.abs(e[i] - m[i]) > ECART) return true;
    return false;
  }
  /** L'état que montre la carte n'est plus celui de l'image ? */
  function change() {
    if (cam.right !== droite || cam.top !== large || cam.far !== loin || cam.up.distanceToSquared(haut) > ECART) return true;
    if (soleil.target.position.distanceTo(cible) > MARGE * droite) return true;
    for (const { p, n, c } of plans) if (Math.abs(p.constant - c) > ECART || p.normal.distanceToSquared(n) > ECART * ECART) return true;
    for (const q of pieces) {
      if (!bouge(q) || (q.dehors && dehors(q))) continue; // (déjà hors de la carte, et elle y reste)
      if (q.tourne && tour === dernier + 1 && q.vu === visible(q.o)) continue;
      return true;
    }
    return false;
  }
  function noter() {
    droite = cam.right; large = cam.top; loin = cam.far; haut.copy(cam.up); cible.copy(soleil.target.position); dernier = tour;
    _z.copy(soleil.position).sub(cible).normalize(); _x.crossVectors(haut, _z).normalize(); _y.crossVectors(_z, _x);
    for (const q of plans) { q.c = q.p.constant; q.n.copy(q.p.normal); }
    for (const q of pieces) { q.vu = visible(q.o); q.forme = forme(q.o.geometry); q.m.set(place(q)); q.dehors = dehors(q); }
  }
  let nb = 0;
  const compter = (o) => { if (o.isMesh && o.castShadow) nb++; };
  // (appelée par le rendu, places à jour, juste avant la carte d'ombre)
  scene.onBeforeRender = () => {
    if (++tour % 30 === 0) { nb = 0; scene.traverse(compter); if (nb !== pieces.length) ombre.needsUpdate = true; } // (pièce ajoutée ou retirée en route)
    if (ombre.needsUpdate) relever(); else if (!change()) return;
    noter();
    ombre.needsUpdate = true;
  };
}
