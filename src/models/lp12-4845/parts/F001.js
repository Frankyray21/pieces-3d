// F001 — Foreuse BTI LP12 MRI 4845 en position de forage, d'après les trois photos de la machine au front
// (vue propre à l'unité, sans page du manuel). Même machine que P001 (mêmes lignes, mêmes sous-ensembles) ; la pose
// s'obtient en faisant jouer les articulations du bras GA035 (forage.js : POSE_FORAGE et chaîne des matrices).
// Ligne 14 (hors manuel) : tige de forage en place.
import P001 from './P001.js';
import { MAST, TABLE_X } from './P014.js';
import { chaine, repereMat, POSE_FORAGE, TIGE } from '../forage.js';
import { boyauxTeteForage } from '../cassette/boyaux-forage.js';
import { mat } from '../../../viewer/materials.js';

// Mandrin Boyles 12HH (P022) : rouge sur les photos de la machine au front (le tambour à couronne de boulons entre le
// serre-tiges noir et le boîtier de rotation), noir dans le modèle relevé à l'atelier. Peinture propre à la vue :
// clone du rouge de la machine posé sur les pièces noires du mandrin seulement ; les matières communes ne changent pas.
let ROUGE_MANDRIN = null;
const rougeMandrin = () => {
  if (!ROUGE_MANDRIN) { ROUGE_MANDRIN = mat('red').clone(); ROUGE_MANDRIN.name = 'rouge-4845-mandrin'; }
  return ROUGE_MANDRIN;
};
function repeindreMandrin(objets) {
  for (const o of objets) o.traverse((q) => {
    if (q.userData.assemblyId !== 'P022') return;
    q.traverse((m) => {
      if (!m.isMesh) return;
      if (Array.isArray(m.material)) m.material = m.material.map((x) => (x.name === 'black' ? rougeMandrin() : x));
      else if (m.material?.name === 'black') m.material = rougeMandrin();
    });
  });
}

export default function F001(api) {
  const K = chaine(POSE_FORAGE);
  const RM = repereMat(K);
  const dansMat = (o) => { const g = api.S.group(o); RM.decompose(g.position, g.quaternion, g.scale); return g; };
  // (pièces posées par P001, relevées pour repeindre le mandrin une fois la vue construite)
  const poses = [];
  const apiF = { ...api, part: (...a) => { const o = api.part(...a); poses.push(o); return o; } };
  const vue = P001(apiF, {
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
  repeindreMandrin(poses);
  return vue;
}
