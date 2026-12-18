// Rendu de préparation (coupe du trou, vue « Tête ») : chaque objet de la scène, visible ou caché, est dessiné une fois
// sur un seul pixel, avec les lumières, les plans de coupe et les ombres du vrai rendu. Tous les programmes de shaders
// dont la scène aura besoin sont ainsi compilés d'un coup, au moment choisi (ouverture du panneau, arrivée des pièces du
// catalogue), au lieu de l'être en cours de route, pendant une image (à-coup visible), quand une pièce cachée apparaît.
// (compile() et compileAsync() de three ne règlent pas les plans de coupe propres à chaque matière : les matières
// coupées compilées ainsi l'étaient avec un mauvais nombre de plans, puis recompilées pendant l'image suivante.)
import * as THREE from 'three';

const _vp = new THREE.Vector4(), _sc = new THREE.Vector4();

/** Rendu de préparation de scene par renderer (caméra camera), sur le pixel du coin : rien ne change à l'écran. */
export function prechauffer(renderer, scene, camera) {
  const objets = [], matieres = [];
  scene.traverse((o) => {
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
  }
}
