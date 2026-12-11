// Décor des foreuses au diamant : la galerie et le plancher de forage de la Visite Plancher MRI (dépôt
// Visite-Plancher-MRI, version 247), mêmes fichiers que la visite (galerie.txt et plancher.txt décodés en GLB,
// public/simulation/plancher/). Le plancher est l'export de src/models/plancher-dd (P02, procédure PRO-DD-ST-003).
//
// Repère de la visite : X le long de la galerie, front de taille vers X négatif (x ≈ −0,29), plancher de x = 0 à
// 9,9 m, dessus du plancher à 9 po (0,229 m). Repère de la simulation : front vers +X (comme les autres
// simulations, éclairage et vues compris) : un point (x, y, z) de la visite est en (X_VISITE − x, y, −z).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const X_VISITE = 2.0;
export const PONT = 9 * 0.0254; // dessus du plancher
/** Point du repère de la visite → repère de la simulation. */
export const versSim = (x, y, z) => new THREE.Vector3(X_VISITE - x, y, -z);

async function glb(url) {
  await MeshoptDecoder.ready;
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene;
}

/** Galerie et plancher, tournés dans le repère de la simulation. Rend { groupe, limites, front }. */
export async function chargerPlancher({ qualite, progres = () => {} }) {
  const base = new URL('plancher/', document.baseURI);
  progres(0.05, 'Galerie de la visite');
  const gal = await glb(new URL('galerie.glb', base).href);
  progres(0.15, 'Plancher de forage (PRO-DD-ST-003)');
  const pl = await glb(new URL('plancher.glb', base).href);
  // la galerie du plancher est remplacée par celle de la visite (comme dans la visite)
  pl.traverse((o) => { if (/^Galerie_/.test(o.name)) o.visible = false; });
  const groupe = new THREE.Group();
  groupe.name = 'plancher';
  groupe.add(gal, pl);
  groupe.rotation.y = Math.PI;
  groupe.position.x = X_VISITE;
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    // grillage et petites pièces : pas d'ombres portées (lignes parasites sur les machines)
    o.castShadow = qualite.ombres && !/Grillage|Treillis/i.test(o.name + (o.material?.name || ''));
  });
  groupe.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(gal);
  return {
    groupe,
    limites: { x0: b.min.x + 0.4, x1: b.max.x - 0.2, demi: (b.max.z - b.min.z) / 2 - 0.25, hauteur: b.max.y - 0.3 },
    front: X_VISITE + 0.29,
  };
}
