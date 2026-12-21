// P025 — Vis d'enroulement C3399 du treuil wireline 900M (page 25 : éclaté, détails des rouleaux 13-A et 13-B, liste
// de 23 repères, 1 à 23 sans le 14), P024 rep. 8.
//
// MÊME VIS que la 206-019 du treuil XW-900 de la LP12 MRI 4845 (dessin X-Spec C3399 : le numéro du dessin est le
// numéro de pièce de cette page ; rouleaux 206-013H et 206-013V communs) : la géométrie est celle de
// src/models/lp12-4845/parts/P013.js (cotes tirées des poids du manuel X-Spec), reprise par l'adaptateur de
// _tete600.js avec les repères de la page 25 :
//   porte-roulements = attaches 20 et 21 ; vis sans fin 11 ; arbre de guidage 12 ; barre support 15 ; bloc suiveur =
//   boîtier 17 ; bagues 5 et joncs 4 ; bague 8 et jonc 7 ; suiveur 10 et chapeau 9 (2 vis 3/8 × 1, rep. 1) ;
//   cadre de guidage 16, rouleaux horizontaux 13-A (2) et verticaux 13-B (2), 4 vis à épaulement (rep. 2), 2 écrous
//   Nylock (rep. 3) et 2 rondelles C3605 (rep. 22) ; rondelle C2906 (rep. 23) ; 2 vis 5/16 × 1 1/4 (rep. 18).
// Ajoutées ici : les 8 vis 3/8-16 × 1 3/4 (rep. 19) qui tiennent les deux attaches aux plaques de côté du treuil
// (elles traversent les plaques : dans le treuil de la LP12, elles sont dans la liste du treuil).
// Sans ligne ici, retirés : graisseurs, vis de pression, rondelles Grower, troisième rouleau vertical et sa vis,
// vis 1/2-13 du bout de la vis et les 4 vis du cadre de guidage. La goupille 5/16 × 2 du pignon est au treuil
// (P024 rep. 30).
//
// REPÈRE LOCAL (celui de la LP12) : origine sur l'axe de la vis, au milieu entre les deux attaches ; Z le long de la
// vis (attache 20 et bout d'entraînement côté +Z), Y vers le haut, X vers le tambour.
import P013src, { VIS } from '../../lp12-4845/parts/P013.js';
import { adapte, IN } from './_tete600.js';
import { enJaune } from '../peinture.js';

export { VIS };

const MAP = {
  1: '20', 3: '21', 2: '6', 4: '11', 5: '23', 9: '12', 14: '15', 6: '17', 7: '5', 8: '4', 10: '8', 11: '7', 12: '10', 13: '9',
  24: '1', 25: '18', 18: '16', 19: '13-A', 20: ['13-B', 2], 27: ['2', 4], 28: ['3', 2], 16: ['22', 2],
};
// Épaisseur des plaques de côté du treuil (P024) : les vis 19 sont posées tête contre leur face extérieure.
export const T_PLAQUE = 0.5;

export default enJaune(P025);
function P025(api, opts = {}) {
  const { S } = api;
  adapte(api, P013src, { map: MAP, opts });
  const z0 = VIS.zOut + T_PLAQUE + 0.09;
  for (const s of [1, -1]) {
    for (const [x, y] of VIS.taps) {
      api.part('19', S.at(S.bolt(0.375 * IN, 1.75 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), [x * IN, y * IN, s * z0 * IN]), [0, 0, s * 0.2]);
    }
  }
  return { view: { dir: [-1, 0.6, 0.9] } };
}
