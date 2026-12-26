// DR1500-U de DR Fabrication : modèle refait à neuf d'après le manuel de pièces (21 assemblages). Cotes et sources : RELEVE.md.
import { S } from './_outils.js';
import { SELLE, SERRE_X, AXE, TREUIL } from './cotes.js';
import { P003, P004, P005, P006, traineau, cordonsPatins, verinTilt, pinTilt, patte, ancrage, blocIO } from './structure.js';
import { P018, P020, P021, P023, P024, P025, montage } from './boyles.js';
import { P011, P012 } from './tete.js';
import { P014, P016 } from './treuil.js';
import { P007, P008 } from './groupe.js';
import { P009, P010 } from './waterpack.js';
import { P026 } from './console.js';
import { P001 } from './ensemble.js';
import { avec, enrichir, SOL } from './matieres.js';

const { at, group } = S;

/** Foreuse complète (p. 2). Les sous-assemblages de structure sont tracés dans son repère, les autres sont posés. */
function P002(api, { fin = false } = {}) {
  api.part(1, blocIO());
  api.part(13, fin ? group(traineau(), cordonsPatins()) : traineau());
  for (const s of [-1, 1]) {
    api.part(12, verinTilt(s));
    api.part(15, pinTilt(s));
    api.part(8, patte(s));
  }
  api.part(9, ancrage());
  api.part(7, api.sub('P003'));
  api.part(5, api.sub('P004', { fin }));
  api.part(3, api.sub('P005'));
  api.part(6, api.sub('P006'));
  api.part(16, at(group(api.sub('P025')), [SELLE.x, SELLE.y, 0]));
  api.part(2, at(group(api.sub('P012')), [0, AXE, 0]));
  api.part(14, at(group(api.sub('P014')), [TREUIL.x, TREUIL.y, 0]));
  montage.machine = true;    // serre-tiges monté : la variante de couvercle (P024) reste sur sa planche
  api.part(10, at(group(api.sub('P021')), [SERRE_X, AXE, 0], [0, 0, Math.PI / 2]));
  montage.machine = false;
  return { view: { dir: [0.75, 0.45, -1] } };
}

// Finitions par sous-ensemble (matieres.js), aux matières de mêmes noms : le mât, l'assise, le traîneau, la tête, le treuil, le
// groupe et le waterpack n'ont ni le même lustre ni la même salissure.
export default {
  P001: (api, o) => avec(P001, 'mat')({ ...api, part: (r, x, ...a) => api.part(r, enrichir(x), ...a), add: (x, ...a) => api.add(enrichir(x), ...a) }, o), P002: avec(P002, 'mat', { 1: 'tete', 13: 'bati', 12: 'bati', 15: 'bati', 8: 'assise' }), P003: avec(P003, 'assise'), P004: avec(P004, 'mat'), P005: avec(P005, 'tete'),
  P006: avec(P006, 'assise'), P007: avec(P007, 'groupe', { 1: 'chassis' }), P008: avec(P008, 'groupe'), P009: avec(P009, 'water'), P010: avec(P010, 'water'), P011: avec(P011, 'tete'), P012: avec(P012, 'tete'),
  P014: avec(P014, 'treuil', { 20: 'tete' }), P016: avec(P016, 'treuil'), P018: avec(P018, 'tete'), P020: avec(P020, 'tete'), P021: avec(P021, 'tete'), P023: avec(P023, 'tete'), P024: avec(P024, 'tete'), P025: avec(P025, 'mat'), P026: avec(P026, 'tete'),
};

export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel de pièces DR1500-U de DR Fabrication (couverture et vues éclatées, pages 2 à 26) ; console : photo du client. Disposition et boyaux au sol : hors manuel, demandés pour le site.',
  // Sol de l'usure commune abaissé : la salissure graduelle est celle de matieres.js. Un peu de graisse aux pièces mobiles.
  usure: { vue: 'P001', options: { neuve: true, solY: -SOL, feuilles: { P012: { graisse: 0.25 }, P014: { graisse: 0.35 } } } },
};
