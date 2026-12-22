// Animation « Dévisser une tige » de la Cubex MRI 5200 dans le site : la scène (mât debout, sol, paroi
// grillagée) autour du mât rendu mobile par cubex-mat.js, qui porte aussi la séquence et ses étapes.
import * as THREE from 'three';
import { Viewer } from '../viewer/Viewer.js';
import { buildProcedural } from '../viewer/assembly.js';
import builders from '../models/cubex-mri-5200/index.js';
import { MAST } from '../models/cubex-mri-5200/mast.js';
import { ajusterMat, animerMat, hauteurTete } from './cubex-mat.js';
import { usureCubex } from '../viewer/usure.js';

export { ETAPES, DUREE, etapeA } from './cubex-mat.js';

/** Vue conseillée au début d'une étape (lecture automatique) : le joint de près, tout le mât quand le train monte. */
export function vueEtape(i) {
  return { 1: 'tables', 3: 'ensemble', 5: 'tables', 7: 'ensemble' }[i] || null;
}

/**
 * Monte la scène dans container. Rend { viewer, poser(t), vue(nom), detruire() }.
 */
export function monter(container) {
  const model = buildProcedural(builders, 'F14');
  const root = model.root;
  const { rodY } = MAST;
  const anim = animerMat(root);
  ajusterMat(root, anim.corps, anim.extra);
  const { bascule } = anim.corps;
  // Ici le pied du mât (bas des tables ouvertes) : le sol de la galerie.
  const boite = new THREE.Box3();
  for (const { p } of bascule) if (['12', '26'].includes(p.userData.partRef)) boite.union(new THREE.Box3().setFromObject(p));
  const xSol = Number.isFinite(boite.min.x) ? boite.min.x : -0.4;

  // ---------------------------------------------------------------- mât debout, sol

  root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0),
  ));
  root.position.set(0, -xSol, -rodY);
  model.view = { dir: [0.8, 0.45, 1] };
  // Usure normale (mât debout : hauteurs mesurées depuis le sol de la galerie, y = 0).
  usureCubex(root, { reference: new THREE.Object3D(), solY: 0 });

  const viewer = new Viewer(container, { onHover: () => {}, onSelect: () => {} });
  viewer.setLabels(false);
  let courant = 0;
  // La visionneuse replace les pièces à leur position de repos (cadrage, éclatement) : la pose
  // courante est remise par-dessus.
  const applyAll = viewer._applyAll.bind(viewer);
  viewer._applyAll = () => { applyAll(); poser(courant); };
  viewer.setModel(model);
  viewer.grid.visible = false;

  const decor = new THREE.Group();
  decor.name = 'sol';
  // Sol de galerie : boue grise, déblais plus clairs autour du collet, trou foré.
  const boue = new THREE.MeshStandardMaterial({ color: 0x5c5b57, roughness: 0.96, metalness: 0 });
  const sol = new THREE.Mesh(new THREE.CircleGeometry(4, 64), boue);
  sol.rotation.x = -Math.PI / 2;
  decor.add(sol);
  const deblais = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.42, 48), new THREE.MeshStandardMaterial({ color: 0x6f6e69, roughness: 1 }));
  deblais.rotation.x = -Math.PI / 2;
  deblais.position.y = 0.002;
  decor.add(deblais);
  const trou = new THREE.Mesh(new THREE.CircleGeometry(0.07, 40), new THREE.MeshBasicMaterial({ color: 0x0b0b0b }));
  trou.rotation.x = -Math.PI / 2;
  trou.position.y = 0.003;
  decor.add(trou);
  // Paroi de la galerie derrière le mât : roc sombre couvert de grillage soudé (mailles de 10 cm),
  // comme sur les vidéos de chantier.
  const roc = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ color: 0x3b3a38, roughness: 1 }));
  roc.position.set(0, 2, -1.3);
  decor.add(roc);
  const fils = [];
  for (let x = -3; x <= 3.001; x += 0.1) fils.push(x, 0, -1.27, x, 4, -1.27);
  for (let y = 0.05; y <= 4.001; y += 0.1) fils.push(-3, y, -1.27, 3, y, -1.27);
  const grillage = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(fils, 3)),
    new THREE.LineBasicMaterial({ color: 0x5f5e5a }));
  decor.add(grillage);
  viewer.scene.add(decor);

  // ---------------------------------------------------------------- pose

  function poser(t) {
    courant = t;
    anim.poser(t);
    viewer.invalidate();
  }

  const VUES = {
    ensemble: { pos: [3.6, 2.2, 4.6], cible: [0, 1.35, 0] },
    tables: { pos: [0.85, 0.85, 1.15], cible: [0, 0.42, 0.05] },
  };
  // Tête : à sa hauteur du moment (basse en fin de forage, remontée d'une tige ensuite).
  const tete = () => { const y = hauteurTete(courant) - xSol; return { pos: [1.1, y + 0.45, 1.5], cible: [0, y, 0.1] }; };
  const vue = (nom, instant = false) => {
    const v = nom === 'tete' ? tete() : VUES[nom] || VUES.ensemble;
    viewer.lookAt(v.pos, v.cible, { instant });
  };

  poser(0);
  vue('ensemble', true);
  return {
    viewer,
    poser,
    vue,
    detruire() {
      viewer.scene.remove(decor);
      decor.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      viewer.dispose();
    },
  };
}
