// Décor des foreuses au diamant : la « place de travail prête » de la Visite Plancher MRI (dépôt
// Visite-Plancher-MRI, version 247, projet 3D place de travail DD) : galerie et sa suite, soutènement, plancher
// de forage et plancher secondaire, table à carottes, racks, coffre, tuyauterie, câble 600 V, outils… La scène
// de la visite a été exportée telle quelle (sans la foreuse ni le travailleur) dans place-travail.glb ; la console
// et le groupe hydraulique de chaque foreuse, aux places de la visite, dans equipement-stm.glb et equipement-dr.glb.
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

// Galerie de la visite (repère de la visite) : du front (x −0,29) à la fin de la suite (x 36,6), ±2,7 m, toit à 4,9 m.
const GALERIE = { x0: -0.29, x1: 36.6, demi: 2.7, toit: 4.9 };

/** Place de travail et équipement de la foreuse (« stm » ou « dr »), tournés dans le repère de la simulation.
 *  Rend { groupe, limites, front }. */
export async function chargerPlancher({ qualite, foreuse = 'stm', progres = () => {} }) {
  const base = new URL('plancher/', document.baseURI);
  progres(0.05, 'Place de travail de la visite');
  const [pdt, eq] = await Promise.all([
    glb(new URL('place-travail.glb', base).href),
    glb(new URL(`equipement-${foreuse}.glb`, base).href),
  ]);
  progres(0.2, 'Console et groupe hydraulique');
  const groupe = new THREE.Group();
  groupe.name = 'plancher';
  groupe.add(pdt, eq);
  groupe.rotation.y = Math.PI;
  groupe.position.x = X_VISITE;
  const lumieres = [];
  groupe.traverse((o) => {
    if (o.isLight) { lumieres.push(o); return; }
    if (!o.isMesh) return;
    o.receiveShadow = true;
    // grillage et petites pièces : pas d'ombres portées (lignes parasites sur les machines)
    o.castShadow = qualite.ombres && !/Grillage|Treillis|Soutenement/i.test(o.name + (o.parent?.name || '') + (o.material?.name || ''));
  });
  // l'éclairage est celui de la simulation
  for (const l of lumieres) l.parent.remove(l);
  groupe.updateMatrixWorld(true);
  return {
    groupe,
    limites: { x0: X_VISITE - GALERIE.x1 + 0.4, x1: X_VISITE - GALERIE.x0 - 0.2, demi: GALERIE.demi - 0.25, hauteur: GALERIE.toit - 0.3 },
    front: X_VISITE - GALERIE.x0,
  };
}
