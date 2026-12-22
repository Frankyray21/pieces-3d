// P01 : vue d'ensemble de la foreuse Cubex/MRI 6200.
import { G, T, mat6200, tige, moteur6200, bancs, phare, distributeurTranslation, pompeEau, filtreRetour, ligneAir, sortieAir, pompeHuile, collecteurRetour } from './organes.js';
import { boyauxMat, boyauxRaccordement } from './boyaux.js';
import { chassis, cadreAvant, glissiere, stabilisateurs } from './structure.js';
import { consoleArriere, plateforme, gyrophare } from './arriere.js';
import { colliersReservoir } from './reservoir.js';
import { POSES } from './commun6200.js';
import { chromer } from './chrome.js';
import * as PRISES from './prises.js';

/** Chenilles de la 5200 à l'échelle 0,93 : le barbotin tombe dans l'échancrure ronde du châssis, le brin haut sous la plaque. */
const CH = { k: 0.93, x: 1.979, y: 0.0214, z: 0.05 };
export const P01 = (api) => {
  const pose = (o, { pos, rot }) => T(G(o), pos, rot);
  api.part(1, chassis(), [0, 0, 0], { labelAt: [1.4, 0.35, 0.5] });
  api.part(2, pose(api.sub('P03', { quality: 0.7 }), POSES.P03), [0, 0.35, 0], { labelAt: [1.2, 0.79, 0.75] });
  api.part(3, pose(api.sub('P02'), POSES.P02), [0, 1.5, 0], { labelAt: [1.0, 1.62, 0.3] });
  const res = G(api.sub('P04', { pompe: true })); res.position.set(...POSES.P04.pos);
  api.part(4, res, [-0.9, 0.35, 0], { labelAt: [0.2, 0.6, 0.6] });
  api.part(5, cadreAvant(), [0.45, 0, 0], { labelAt: [2.85, 0.95, 0.8] });
  api.part(6, consoleArriere(), [-1.3, 0.5, 0]);
  api.part(7, plateforme(), [-1.7, 0, 0]);
  stabilisateurs().forEach((o, i) => api.part(10, chromer(o), [i < 2 ? -0.4 : 0.6, 0, i % 2 ? -1.1 : 1.1], { noLabel: i > 0 }));
  api.part(11, gyrophare(), [-0.6, 0.9, 0]);
  api.part(15, chromer(glissiere()), [0.8, 0.1, 0], { labelAt: [3.2, 0.95, 0.66] });
  for (const s of [1, -1]) api.part('F05', T(G(api.sub('F05', { cote: s, quality: 0.8 })), [CH.x, CH.y, s * CH.z], null, CH.k), [0, -0.5, s * 0.9], { labelAt: [1.9, 0.3, s * 0.85], noLabel: s < 0 });
  api.part('F14', mat6200(api), [1.5, 0, 0]);
  api.part(13, tige(), [1.9, 0, 0]);
  api.part('F10', moteur6200(api), [0, 0.8, 0]);
  const b = bancs(), ec = { 14: [0, 0.6, 0.5], 16: [0, 0.75, 0.35], 9: [0, 0.6, 0.95], 11: [0, 1.05, 0.75], 12: [0, 1.05, 0.6], 13: [0, 1.05, 0.45], 19: [0, 0.6, -0.5], 20: [0, 0.75, -0.35], 10: [0, 0.6, -0.95], 18: [0, 1.05, -0.45] };
  for (const r of Object.keys(b)) b[r].forEach((o, i) => api.part(`F09.${r}`, o, ec[r], { noLabel: i > 0 }));
  for (const [i, z] of [0.37, -0.52].entries()) api.part('F11.15', phare([0.12, 1.532, z]), [-0.5, 0.75, 0], { noLabel: i > 0 });
  // Repris de F11 de la 5200 : distributeur de translation sous le chevalet, pompe à eau sur sa console, filtre et collecteur de retour
  api.part('F11.16', distributeurTranslation(), [-0.6, 0.75, 0]);
  api.part('F11.35', pompeEau(api), [0, 0.9, 0.3], { labelAt: [0.45, 1.5, 0.33] });
  // Ligne d'air du flanc gauche dans ses deux colliers bleus, pompe d'huile de foration sur le réservoir noir
  ligneAir().forEach(([r, o], i) => api.part(`F11.${r}`, o, [i ? -0.1 : -0.75, r === 8 ? -0.35 : 0.1, -0.45], { noLabel: i === 6 }));
  colliersReservoir().forEach((o, i) => api.part('F11.2', G(T(G(o), POSES.P04.pos), i ? sortieAir() : null), [0, 0.05, -0.3], { noLabel: i > 0 }));
  api.part('F11.20', pompeHuile(), [0.1, 0.45, 0.4]);
  const [fT, fC] = filtreRetour();
  api.part('F11.29', fT, [0, 0.15, 0.55]);
  api.part('F11.30', fC, [0, -0.15, 0.55]);
  api.part('F11.32', collecteurRetour(), [0.35, 0.1, 0.55]);
  api.part(12, boyauxMat(), [1.2, 0.5, 0], { labelAt: [3.5, 1.3, -0.62] });
  api.part(16, boyauxRaccordement(PRISES), [0, 0.95, 0], { labelAt: [1.6, 1.0, 0.45] });
  return { view: { dir: [0.95, 0.45, 1.05] } };
};
