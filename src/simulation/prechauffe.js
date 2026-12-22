// Rendu de préparation (coupe du trou, vue « Tête ») : chaque objet de la scène, visible ou caché, est dessiné une fois
// sur un seul pixel, avec les lumières, les plans de coupe et les ombres du vrai rendu. Tous les programmes de shaders
// dont la scène aura besoin sont ainsi compilés d'un coup, au moment choisi (ouverture du panneau, arrivée des pièces du
// catalogue), au lieu de l'être en cours de route, pendant une image (à-coup visible), quand une pièce cachée apparaît.
// (compile() et compileAsync() de three ne règlent pas les plans de coupe propres à chaque matière : les matières
// coupées compilées ainsi l'étaient avec un mauvais nombre de plans, puis recompilées pendant l'image suivante.)
import * as THREE from 'three';

const _vp = new THREE.Vector4(), _sc = new THREE.Vector4();
const essais = new WeakMap(); // rendu → nombre de plans → scène d'une maille d'essai (gardées : un petit programme chacune)

/**
 * Lance d'un coup la compilation de tous les programmes de la scène (pièces cachées comprises), sans en attendre aucun : la
 * carte graphique les prépare en parallèle pendant que l'image continue (KHR_parallel_shader_compile : Chrome, Edge…), au lieu
 * d'un à la fois, chacun arrêtant l'image. Rend faux si le navigateur ne sait pas faire (rien n'est lancé).
 * compile() de three ne règle pas les plans de coupe propres à chaque matière : il garde le nombre du dernier dessin. Une
 * maille d'essai sans surface, avec autant de plans que les matières qui suivent, est donc dessinée avant chaque groupe.
 */
export function lancerProgrammes(renderer, scene, camera) {
  if (!renderer.extensions.has('KHR_parallel_shader_compile')) return false;
  const groupes = new Map(); // nombre de plans → objets
  scene.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return;
    const n = (renderer.localClippingEnabled && [].concat(o.material)[0].clippingPlanes?.length) || 0;
    if (!groupes.has(n)) groupes.set(n, []);
    groupes.get(n).push(o);
  });
  if (!essais.has(renderer)) essais.set(renderer, new Map());
  const E = essais.get(renderer), efface = renderer.autoClear;
  renderer.autoClear = false;
  try {
    for (const [n, objets] of groupes) {
      if (!E.has(n)) {
        const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
        const essai = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ clippingPlanes: Array.from({ length: n }, () => new THREE.Plane()) }));
        essai.frustumCulled = false;
        E.set(n, new THREE.Scene().add(essai));
      }
      renderer.render(E.get(n), camera);
      renderer.compile({ traverse(f) { objets.forEach(f); }, traverseVisible() {} }, camera, scene);
    }
  } finally { renderer.autoClear = efface; }
  return true;
}
/** Tous les programmes lancés sont-ils prêts ? (n'attend pas) */
export const programmesPrets = (renderer) => (renderer.info.programs || []).every((p) => p.isReady());

/**
 * Programmes de pièces qui vont arriver (places : [[futur parent, pièce ou rien], …]), préparés à côté pendant que l'image
 * continue : les pièces attendent, cachées, sous leur futur parent. habiller() : ce qui change encore leurs matières ; arrete() :
 * vrai si l'on n'en a plus besoin. À attendre (await), puis monter les pièces. Le navigateur ne compile pas à côté : rend la
 * main tout de suite, prechauffer() fera tout. (Au plus 8 s, relu toutes les 40 ms : valeurs non validées.)
 */
export async function preparerArrivees(renderer, scene, camera, places, habiller, arrete = () => false) {
  if (!renderer?.extensions.has('KHR_parallel_shader_compile')) return;
  const attente = [];
  for (const [parent, piece] of places) {
    if (!piece) continue;
    const g = new THREE.Group();
    g.visible = false;
    parent.add(g.add(piece));
    attente.push(g);
  }
  habiller();
  lancerProgrammes(renderer, scene, camera);
  const t0 = performance.now();
  while (!programmesPrets(renderer) && !arrete() && performance.now() - t0 < 8000) await new Promise((ok) => { setTimeout(ok, 40); });
  for (const g of attente) g.removeFromParent();
}

/** Rendu de préparation de scene par renderer (caméra camera), sur le pixel du coin : rien ne change à l'écran. */
export function prechauffer(renderer, scene, camera) {
  lancerProgrammes(renderer, scene, camera);
  const objets = [], matieres = [], ombres = []; // (ombres : cartes refaites seulement au besoin, coupe-ombre.js : ici oui, et à l'image suivante)
  scene.traverse((o) => {
    if (o.isLight && o.shadow) { ombres.push(o.shadow); o.shadow.needsUpdate = true; }
    objets.push([o, o.visible, o.frustumCulled]);
    o.visible = true;
    o.frustumCulled = false;
    for (const m of [].concat(o.material || [])) if (!m.visible) { matieres.push(m); m.visible = true; }
  });
  renderer.getViewport(_vp); renderer.getScissor(_sc);
  const test = renderer.getScissorTest();
  renderer.setViewport(0, 0, 1, 1);
  renderer.setScissor(0, 0, 1, 1);
  renderer.setScissorTest(true);
  try {
    renderer.render(scene, camera);
  } finally {
    renderer.setViewport(_vp); renderer.setScissor(_sc); renderer.setScissorTest(test);
    for (const [o, v, f] of objets) { o.visible = v; o.frustumCulled = f; }
    for (const m of matieres) m.visible = false;
    for (const s of ombres) s.needsUpdate = true;
  }
}
