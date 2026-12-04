// Peinture des machines du simulateur. Les DU de Machines Roger sont repeintes au rouge MRI (décision de François,
// 2026-12-04) : la peinture de structure du modèle de pieces-3d (gris Sandvik) est remplacée par le rouge des
// modèles MRI ; composants, acier et boyaux gardent la leur.
import { mat as materiau } from '../viewer/materials.js';

/**
 * Remplace des matériaux de la palette par d'autres ({ ancien: 'nouveau' }) sur les maillages d'un objet.
 * sauf(o) : objets laissés tels quels, avec leurs enfants (ex. un vérin livré dans sa propre peinture).
 */
export function repeindre(racine, table, sauf = null) {
  const sub = (m) => (m && table[m.name] ? materiau(table[m.name]) : m);
  (function passer(o) {
    if (sauf && sauf(o)) return;
    if (o.isMesh) {
      o.material = Array.isArray(o.material) ? o.material.map(sub) : sub(o.material);
      if (o.userData.baseMaterial) o.userData.baseMaterial = Array.isArray(o.userData.baseMaterial) ? o.userData.baseMaterial.map(sub) : sub(o.userData.baseMaterial);
    }
    for (const c of o.children) passer(c);
  })(racine);
}
