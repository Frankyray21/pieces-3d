// P186 / P188 : châssis équipé. Repère de la machine : sol y = 0, x = 0 au milieu des chenilles, X avant, Z droite.
import { S, T, G, fondre, tole, tx, rr, bague, cylE, bloc, PI, M } from '../outils.js';
import { male, ori } from '../mat-tvk/commun.js';
import { monter } from './montage.js';
import { reseau } from './reseau.js';

const R = M.rouge;
/** 5 : attelage de remorquage, deux flasques soudés à l'arrière du marchepied et leur axe. */
function attelage() {
  const f = [[-3.36, 0.36], [-3.33, 0.31], [-3.27, 0.30], [-3.10, 0.30], [-3.10, 0.47], [-3.24, 0.47], [-3.33, 0.43]];
  const flasque = (z) => { const o = S.extrude(f, 0.019, R, { holes: [[-3.30, 0.365, 0.017]] }); o.position.z += z; return o; };
  return fondre(flasque(0), flasque(0.3), bloc(-3.112, -3.09, 0.31, 0.46, -0.01, 0.31, R), cylE('z', -0.045, 0.345, 0.016, -3.30, 0.365, 'steel', 14), cylE('z', -0.052, -0.045, 0.026, -3.30, 0.365, 'steel', 14));
}
/** 8 : support du transformateur, tôle pliée percée. */
const support8 = () => fondre(bloc(-2.95, -2.75, 0.494, 0.5, -0.44, -0.2, R), bloc(-2.95, -2.75, 0.5, 0.56, -0.446, -0.44, R), bloc(-2.95, -2.75, 0.5, 0.56, -0.2, -0.194, R), ...[[-2.91, -0.40], [-2.79, -0.40], [-2.91, -0.24], [-2.79, -0.24]].map(([x, z]) => cylE('y', 0.499, 0.508, 0.012, x, z, 'zinc', 8)));
/** 14 : té de distribution soudé, trois mâles JIC-12 ; prises 14.a, 14.b, 14.c (liens.js). */
export const TE14 = { c: [-0.125, 0.885, 0.09], dirs: { a: [0, 0, -1], b: [0, 1, 0], c: [0, 0, 1] }, L: 0.075 };
function te14() {
  const { c, dirs, L } = TE14, o = [bloc(c[0] - 0.03, c[0] + 0.03, 0.824, 0.83, c[2] - 0.03, c[2] + 0.03, R), cylE('y', 0.83, c[1], 0.012, c[0], c[2], R, 10)];
  for (const d of Object.values(dirs)) o.push(ori(S.cyl(0.019, L, R, { seg: 14, pos: [0, L / 2, 0] }), c, d), ori(T(G(male(0.027, true)), [0, L, 0]), c, d));
  return fondre(o);
}
export const prisesTe14 = () => Object.fromEntries(Object.entries(TE14.dirs).map(([k, d]) => [`14.${k}`, { p: TE14.c.map((v, i) => v + d[i] * (TE14.L + 0.0045)), d, male: true }]));
/** 20 : porte-fiche du dévidoir, gobelet vertical sur le cadre du marchepied. */
const gobelet = () => T(fondre(bague(0.055, 0.05, 0.5, 0.75, R, 'y', [0, 0, 0], 22), bague(0.058, 0.05, 0.742, 0.75, R, 'y', [0, 0, 0], 22), S.cyl(0.055, 0.006, R, { seg: 22, pos: [0, 0.503, 0] })), [-3.2, -0.0098, -0.25]);

export function P186(api, opts = {}) {
  monter(api, (ref, o, ecl) => api.part(ref, o, ecl), opts);
  api.part('5', attelage(), [-0.5, 0, 0]); api.part('8', support8(), [-0.3, -0.3, 0]); api.part('14', te14(), [0, 0.7, 0]); api.part('20', gobelet(), [-0.4, 0.4, -0.2]);
  if (!opts.sansBoyaux) api.add(reseau('c'));
  return { view: { dir: [0.8, 0.55, 0.8] } };
}
