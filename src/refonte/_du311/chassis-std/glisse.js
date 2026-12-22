// P164 / P166 : glissière, plaque, réservoir d'air, stabilisateurs avant. Repère de la machine (P208).
import { G, S, vis, fondre } from '../outils.js';
import { monter, P164L, PIVOT } from './montage.js';
export function P164(api, opts = {}) {
  const o = monter(api, P164L, { ensemble: true });
  // 9, 10 : vis de levage de 1 po sur les semelles, derrière la plaque du porteur, et leurs contre-écrous
  [-1, 1].forEach((s, i) => {
    const p = [PIVOT[0] - 1.30, PIVOT[1] + 0.045, s * 0.42], n = { noLabel: i > 0 };
    const v = fondre(vis([[0, 0.045, 0]], 0.0254, { len: 0.06, rondelle: false })), k = S.nut(0.038, 0.014, 'zinc'); v.position.set(...p); k.position.set(p[0], p[1] + 0.008, p[2]);
    api.part('9', v, [0, 0.45, 0], n); api.part('10', G(k), [0, 0.3, 0], n);
  });
  return { view: { dir: [-0.8, 0.5, 0.7] } };
}
