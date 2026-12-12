// F001 — Foreuse BTI LP12 MRI 4845 en position de forage, d'après les trois photos de la machine au front
// (vue propre à l'unité, sans page du manuel). Même machine que P001 (mêmes lignes, mêmes sous-ensembles) ; la pose
// s'obtient en faisant jouer les articulations du bras GA035 (forage.js : POSE_FORAGE et chaîne des matrices).
// Ligne 14 (hors manuel) : tige de forage en place.
import P001 from './P001.js';
import { MAST, TABLE_X } from './P014.js';
import { chaine, repereMat, POSE_FORAGE, TIGE } from '../forage.js';
import { boyauxTeteForage } from '../cassette/boyaux-forage.js';

export default function F001(api) {
  const K = chaine(POSE_FORAGE);
  const RM = repereMat(K);
  const dansMat = (o) => { const g = api.S.group(o); RM.decompose(g.position, g.quaternion, g.scale); return g; };
  return P001(api, {
    chaine: K,
    // Boyaux vers la tête refaits pour la pose (cassette/boyaux-forage.js).
    boyauxTete: (api) => boyauxTeteForage(api, K),
    ajouts(api) {
      const { S } = api;
      // 14 — tige NQ sur l'axe de la broche : de l'intérieur du boîtier de rotation à travers le mandrin, le
      // serre-tiges et la plaque d'ancrage, jusque dans le trou (bout arrêté là où la photo la voit entrer).
      const x0 = TABLE_X - 0.25, x1 = TIGE.sortie;
      const g = S.group(
        S.at(S.shell(TIGE.r, TIGE.ri, x1 - x0, 'blackOxide', { axis: 'x', seg: 32 }), [(x0 + x1) / 2, MAST.broche, 0]),
      );
      api.part('14', dansMat(g), [0.6, 0, 0]);
    },
    // Vue du côté gauche (côté de la tête de rotation), cadrée sur la machine et la tige.
    view: { dir: [0.75, 0.4, -1.0], cadre: { min: [-4.2, 0, -1.8], max: [8.6, 2.5, 1.2] } },
  });
}
