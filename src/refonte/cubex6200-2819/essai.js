// Banc d'essai de l'unité 2819 (non importé par le site) : les morceaux propres à l'unité, posés sur le châssis, les chenilles,
// la plaque et le réservoir de la 5200 refaite, en attendant la 6200 de type. Pour le voir : un index.js LOCAL, jamais commité :
//   export { default, refonte } from './essai.js';
import base from '../cubex-mri-5200/index.js';
import { T, G, ty, rr } from '../cubex-mri-5200/outils.js';
import { repeindre, pieces, retirer } from '../_machines/peinture.js';
import { C, poser } from './matieres.js';
import { SOL, PLATEAU } from './accroches.js';
import * as orion from './orion.js';
import * as ajouts from './ajouts.js';
import * as boyaux from './boyaux.js';

const garder = (racine, ...refs) => { const g = pieces(racine, ...refs); for (const o of [...racine.children]) if (!g.includes(o)) racine.remove(o); if (racine.userData.parts) racine.userData.parts = g; return racine; };
const terne = (o) => repeindre(o, { red: C.rouge, black: C.bati, zinc: C.acierB });
const h = -SOL;
export const morceaux = (api, o = {}) => [
  ...['matOrion', 'tige', 'madriersMat'].map((f) => orion[f](api, o)),
  ...ajouts.TOUS.map((f) => f(api, o)),
  ...boyaux.TOUS.map((f) => f(api, o)),
];
const P01 = (api) => {
  const sub = (ref, id, e, o, prep = (x) => x) => api.part(ref, T(G(terne(prep(api.sub(id, o)))), [0, h, 0]), e);
  sub('F05', 'F05', [0, -0.5, 0.7], { cote: 1 }); sub('F05', 'F05', [0, -0.5, -0.7], { cote: -1 });
  sub('1', 'F08', [0, 0, 0], {}, (x) => retirer(x, ...['5', '6', '7', '8', '9', '10', '11', '12', '13', '19', '20', '21']));
  api.part('2', G(T(ty(rr(PLATEAU.x1 - PLATEAU.x0, 2 * PLATEAU.z, 0.045, 6, (PLATEAU.x0 + PLATEAU.x1) / 2, 0), 0.0254, C.rouge, { y: PLATEAU.y - 0.0127 + h }))), [0, 0.4, 0]);
  sub('4', 'F11', [-0.8, 0.3, 0], {}, (x) => garder(x, CUVE));
  poser(api, morceaux(api), h);
  return { view: { dir: [0.95, 0.42, -1.1] } };
};
const CUVE = '36';
const MAT = (api) => { poser(api, [orion.matOrion(api, { montee: 0 })]); return { view: { dir: [1, 0.3, 0.7] } }; };
export default { ...base, P01, P02: MAT };
export const refonte = { date: '2026-12-22', sources: 'Banc d’essai' };
