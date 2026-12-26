// Page 2 : la foreuse en position de transport, superposée à la couverture (page 1). Assemblages posés dans le repère de la machine.
import { S, PI, JAUNE, NOIR, fus, arrondi, rect, tole, boite, boulons, axeY, bague, pose, poignee } from './outils.js';
import { brasEcran } from './caisse.js';
import { patinerDR600 } from './patine.js';
import { faisceau } from './boyaux.js';

/** Timon FA006 : triangle de deux poutres carrées, platines boulonnées et trois oreilles demi-rondes percées. */
function timon() {
  const o = [], T = NOIR, y = 0.6, xa = -2.46, xb = -4.02;
  const poutre = (s) => { const a = [xa, s * 0.37], b = [xb + 0.06, s * 0.075], l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [S.at(S.box(l, 0.075, 0.075, T, { r: 0.006 }), [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], [0, Math.atan2(-(a[1] - b[1]), a[0] - b[0]), 0])]; };
  const oreille = (x, z, s) => [tole('y', arrondi([[x, z - 0.055], [x + s * 0.1, z - 0.055], [x + s * 0.155, z - 0.03], [x + s * 0.155, z + 0.03], [x + s * 0.1, z + 0.055], [x, z + 0.055]], 0.045, 8), y, 0.024, T, [[x + s * 0.1, z, 0.026]]), S.weld([[x + s * 0.002, y + 0.013, z - 0.05], [x + s * 0.002, y + 0.013, z + 0.05]], 0.008, T)];
  const platine = (x, z, s, h) => [tole('x', rect(z - h, y - 0.075, z + h, y + 0.075, 0.008), x, 0.018, T), tole('x', rect(z - h, y - 0.075, z + h, y + 0.075, 0.008), x + s * 0.0185, 0.018, T), boulons([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [x + s * 0.0275, y + a * 0.054, z + b * (h - 0.02)]), 0.016, s > 0 ? 'x' : '-x')];
  for (const s of [-1, 1]) o.push(poutre(s), platine(xa + 0.01, s * 0.37, 1, 0.085), oreille(xa + 0.037, s * 0.37, 1));
  o.push(boite(xa - 0.09, xa - 0.02, y - 0.0365, y + 0.0365, -0.36, 0.36, T, 0.005), boite(-3.3, -3.24, y - 0.03, y + 0.03, -0.2, 0.2, T, 0.005));
  for (const s of [-1, 1]) o.push(S.weld([[xa - 0.093, y + 0.037, s * 0.31], [xa - 0.02, y + 0.037, s * 0.32]], 0.008, T));
  o.push(platine(xb + 0.05, 0, -1, 0.12), oreille(xb + 0.023, 0, -1));
  return fus(o);
}

export function P002(api) {
  const { part, sub } = api, q = 0.55;
  const poser = (r, id, d, opts = {}, p = [0, 0, 0], rot) => part(r, S.at(sub(id, { quality: q, ...opts }), p, rot), d);
  poser('A', 'P003', [-1.1, 0.35, 0], { quality: 0.6 });
  poser('B', 'P005', [0, 0, 0]);
  poser('D', 'P015', [0, 0.35, 0], { ensemble: true });
  poser('C', 'P014', [0, 0.7, 0]);
  poser('J', 'P026', [0.3, 1.05, 0]);
  poser('G', 'P013', [0, 0.95, 0.9], { quality: 0.8 });
  // Mât couché : l'axe y du mât devient -X, x devient Y.
  poser('F', 'P016', [0.7, 1.75, 0], { ensemble: true, quality: 0.6 }, [3.15, 1.89, -0.25], [0, 0, PI / 2]);
  poser('I', 'P027', [0.3, 0, 0.8], { quality: 0.8 }, [2.5, 0, 1.32], [0, 0.25, 0]);
  part('T', timon(), [-1.3, 0, 0]);
  api.add(brasEcran(), [-1.1, 0.35, 0.4]);
  api.add(faisceau());
  patinerDR600(api);
  return { view: { dir: [-0.42, 0.26, 0.9], cadre: { min: [-4.0, 0.1, -0.7], max: [3.1, 2.4, 0.8] } } };
}
