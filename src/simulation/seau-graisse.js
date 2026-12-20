// Bidon de graisse à filets et son pinceau, posé au plancher près du front (décor de la visite, place-travail.glb),
// refait à la préparation du décor, sans nouvel export (François, 2026-12-20 : capture du bidon, « corrige »).
//
// L'export de la scène de la visite a allégé ce petit objet à l'extrême : le bidon n'avait plus que quelques
// facettes (≈ 500 triangles au lieu de 15 000), si bien que le flanc de la graisse, à 0,3 mm de la tôle, la
// traversait entre deux sommets (triangles pâles sur le flanc) ; le dessus de la graisse était devenu plat (le
// monticule qui recouvre la tête du pinceau avait disparu). Les mailles exportées sont retirées et remplacées par le
// modèle du catalogue (graisse-a-filets), allégé (bidon à 64 facettes, 48 en qualité basse), à la même place et
// dans la même orientation (pinceau du même côté).
import * as THREE from 'three';
import { ensemble, PINCEAU } from '../models/graisse-a-filets/index.js';

// matières des mailles exportées du bidon, de la graisse et du pinceau (une maille par matière dans le .glb)
const NOMS = /^graisse-(fer-blanc|tolerie|trou|pate|pate-unie|soies|virole|bois|blanc)$/;

/** Remplace le bidon de graisse exporté par le modèle du catalogue. Rend true si le bidon a été trouvé. */
export function retoucherSeau(groupe, pdt, qualite = {}) {
  groupe.updateMatrixWorld(true);
  const mailles = [];
  pdt.traverse((o) => { if (o.isMesh && NOMS.test(o.material?.name || '')) mailles.push(o); });
  const tole = mailles.find((o) => o.material.name === 'graisse-fer-blanc');
  const blanc = mailles.find((o) => o.material.name === 'graisse-blanc');
  if (!tole || !blanc) return false;
  // pose : centre et fond du bidon (boîte de la tôle), lacet donné par la bande blanche du manche du pinceau
  const bt = new THREE.Box3().setFromObject(tole), cb = new THREE.Box3().setFromObject(blanc).getCenter(new THREE.Vector3());
  const centre = bt.getCenter(new THREE.Vector3());
  const lacet = Math.atan2(-(cb.z - centre.z), cb.x - centre.x) - PINCEAU.angle * Math.PI / 180;
  const ombre = tole.castShadow;
  for (const o of mailles) { o.parent.remove(o); o.geometry.dispose(); }

  const seau = ensemble(qualite.niveau === 'basse' ? { seg: 48, SEG: 48, ANN: 16 } : {});
  seau.position.set(centre.x, bt.min.y, centre.z);
  seau.rotation.y = lacet;
  seau.traverse((o) => { if (o.isMesh) { o.castShadow = ombre; o.receiveShadow = true; } });
  seau.updateMatrixWorld(true);
  groupe.attach(seau);
  return true;
}
