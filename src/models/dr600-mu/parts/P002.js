// P002 — Foreuse DR600-MU : composants principaux (page 2), vue d'ensemble de la couverture (page 1).
// Repère foreuse de layout.js : origine au sol au milieu de l'empattement, X vers l'avant (tête et serre-tiges),
// Y vers le haut, Z vers la droite. Pose de transport de la couverture : mât couché vers l'avant sur l'unité de
// retenue, plaque de tilt à plat, tête avancée près du serre-tiges.
// Chaque composant principal est un sous-assemblage posé à facettes allégées (ouvert seul, il est détaillé) :
// A compartiment moteur (P003), B châssis (P005), C et D tables (P014, P015), F mât (P016), G capots (P013 ; H, le
// capot de la table coulissante, est dans le même assemblage), I écran tactile sur pied (P027, posé au sol à côté),
// J système de tilt (P026). T, le timon de remorquage FA006, n'a pas de page : dessiné d'après la vue de la page 2,
// accroché aux crochets arrière du compartiment (figure de la section 3.2 du manuel d'opération) [estimé].
// Éclaté comme la page 2 : le compartiment vers l'arrière, le mât vers le haut et l'avant, les capots vers le haut.
import { COMPART, ECRAN } from '../layout.js';
import { timon } from './_chassis.js';
import { boyaux } from './_boyaux.js';
import { usureCubex } from '../../../viewer/usure.js';
import { enJaune } from '../peinture.js';

export default enJaune(P002);
function P002(api) {
  const { at, group } = api.S;
  const q = { quality: 0.35 }; // pièces cachées ; les cylindres bien visibles gardent plus de facettes
  api.part('B', api.sub('P005', { quality: 0.7 }), [0, 0, 0]);
  api.part('A', api.sub('P003', { quality: 0.6 }), [-1.6, 0, 0]);
  api.part('D', api.sub('P015', q), [0, 0.45, 0]);
  api.part('C', api.sub('P014', q), [0, 0.9, 0]);
  api.part('J', api.sub('P026', { quality: 0.6 }), [0.6, 1.5, 0]);
  api.part('F', api.sub('P016', { quality: 0.42 }), [1.0, 2.5, 0]);
  const capots = api.part('G', api.sub('P013', { quality: 0.8 }), [-0.6, 1.8, 0]);
  api.part('I', at(group(api.sub('P027', { quality: 0.7 })), ECRAN.pos, ECRAN.rot), [0, 0, 1.2]);
  api.part('T', at(timon(api), [COMPART.crochet.x, COMPART.crochet.y, 0]), [-2.6, 0, 0]);
  api.add(boyaux(api)); // boyaux hors liste, entre les raccords que montre le manuel
  // Voile de poussière de roc sur les grandes tôles (le reste de la saleté « neuve » suit src/main.js) ; écran propre.
  const racine = capots.parent;
  for (const c of racine.children) if (c.userData.partRef !== 'I') usureCubex(c, { neuve: true, reference: racine, poussiere: 0.25 });
  return { view: { dir: [0.75, 0.4, 1] } };
}
