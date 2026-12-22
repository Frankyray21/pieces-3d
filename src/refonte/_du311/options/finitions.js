// Feuilles d'autocollants et de finition. TVK : P012, P014, P020 ; roues : P020, P022. Origine : milieu du bas de la planche,
// planche debout dans le plan XY, face vers +Z. Aucune de ces feuilles n'a d'illustration au manuel.
import { S, M, T, G, P, THREE, fondre, geoDe, tz, rr, mat, PI, disque, PO, R } from './base.js';
import { planche, etiquette, LK16 } from './etiquettes.js';

const vue = (o = {}) => ({ view: { prises: {}, ...o } });
/** Étiquettes collées à leur place quand le montage donne les poses : opts.poses = [[numéro, [x, y, z], [rx, ry, rz], repère]]. */
const coller = (api, opts) => { for (const [num, pos, rot, ref = '1'] of opts.poses || []) api.part(ref, T(G(etiquette(num)), pos, rot || null), null, { noLabel: true }); };

const ISO_TVK = [['1', 'CP005438-ISO', 1], ['2', 'CP13002-ISO', 2], ['3', 'CP13006-ISO', 3], ['4', 'CP13010-ISO', 4], ['5', 'CP13013-ISO', 1], ['6', 'CP13014-ISO', 3], ['7', 'CP13019-ISO', 1], ['8', 'CP13046-ISO', 3], ['9', 'CX000560-ISO', 3], ['10', 'CX000561-ISO', 3], ['11', 'CX000562-ISO', 2], ['12', 'CX000564-ISO', 2], ['13', 'CX000565-ISO', 1], ['14', 'CX000568-ISO', 4], ['15', 'CX000569-ISO', 1], ['16', 'CX000573-ISO', 2], ['17', 'CX000586-ISO', 6], ['18', 'CX001054-ISO', 1], ['19', 'CX001888-ISO', 2], ['21', 'CX015559-ISO', 3], ['20', 'CX003602', 1], ['22', 'CX033296', 1], ['23', 'CX033307', 1], ['24', 'CX033308', 1], ['25', 'CX033309', 1]];
const ISO_STD = [['36', 'CX033296', 2], ['37', 'CX034020', 2], ['2', 'CP006606', 2], ['1', 'CP005438-ISO', 2], ['3', 'CP13002-ISO', 1], ['4', 'CP13006-ISO', 2], ['5', 'CP13010-ISO', 2], ['6', 'CP13013-ISO', 1], ['7', 'CP13014-ISO', 5], ['8', 'CP13019-ISO', 1], ['9', 'CP13046-ISO', 3], ['10', 'CX000560-ISO', 6], ['11', 'CX000561-ISO', 2], ['12', 'CX000562-ISO', 1], ['13', 'CX000563-ISO', 1], ['14', 'CX000564-ISO', 1], ['15', 'CX000565-ISO', 1], ['16', 'CX000566-ISO', 2], ['17', 'CX000568-ISO', 4], ['18', 'CX000569-ISO', 1], ['19', 'CX000570-ISO', 2], ['20', 'CX000573-ISO', 2], ['21', 'CX000586-ISO', 10], ['22', 'CX001054-ISO', 1], ['23', 'CX001888-ISO', 4], ['24', 'CX015559-ISO', 2], ['25', 'CX021470-ISO', 2], ['26', 'CX026441-ISO', 1], ['27', 'CX026498-ISO', 1], ['28', 'CX029194', 1], ['29', 'CX029195', 1], ['30', 'CX029204', 1], ['31', 'CX029205', 1], ['32', 'CX029206', 1], ['33', 'CX029207', 3], ['34', 'CX029208', 1], ['35', 'CX029209', 1]];
const kit = (l, large) => (api, opts = {}) => { if (opts.ensemble) coller(api, opts); else planche(api, l, { L: large }); return vue({ dir: [0.12, 0.08, 1] }); };
export const P014 = kit(LK16.map(([n], i) => [String(i + 1), n, n === 'CM19200-357' ? 2 : 1]), 0.56);
export const P020T = kit(ISO_TVK, 0.72);
export const P022R = kit(ISO_STD, 0.92);

// ---------------------------------------------------------------- petites fournitures
const cache = new Map(); const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k).clone(); };
/** Sangle auto-agrippante à boucle (« cinch strap »), refermée en anneau aplati ; L : longueur développée, l : largeur. */
const sangle = (L, l = PO) => memo(`s${L}`, () => {
  const h = 0.02, t = 0.0024, a = L * 0.86 / 2 - h * 0.5, ext = [], int = [];
  const tour = (e, o) => { for (let i = 0; i <= 14; i++) { const b = -PI / 2 + (PI * i) / 14; o.push([a / 2 + Math.cos(b) * (h / 2 + e), Math.sin(b) * (h / 2 + e)]); } for (let i = 0; i <= 14; i++) { const b = PI / 2 + (PI * i) / 14; o.push([-a / 2 + Math.cos(b) * (h / 2 + e), Math.sin(b) * (h / 2 + e)]); } };
  tour(t / 2, ext); tour(-t / 2, int);
  const bord = []; for (let i = 0; i <= 10; i++) bord.push([-a * 0.44 + (a * 0.62 * i) / 10, h / 2 + t * 1.15 + (i > 7 ? (i - 7) ** 2 * 0.0004 : 0)]);
  const q = [...bord, ...[...bord].reverse().map(([x, y]) => [x, y - t * 0.9])];
  const b = l / 2 + 0.003, x0 = -a * 0.47;
  return fondre(tz(ext, l, mat('sangle'), { trous: [int] }), tz(q, l * 0.98, mat('sangle')), S.tube([[x0, h / 2 + 0.003, -b], [x0, h / 2 + 0.003, b], [x0 + 0.011, h / 2 + 0.003, b], [x0 + 0.011, h / 2 + 0.003, -b]], 0.0012, 'zinc', { closed: true, sharp: true, seg: 24, radial: 8 }));
});
/** Collier-sangle de boyau (« hose strap ») : bande de caoutchouc, anneau à un bout et crochet à l'autre. */
const attache = () => memo('attache', () => {
  const pts = []; for (let i = 0; i <= 40; i++) { const a = -0.62 * PI + (1.24 * PI * i) / 40 + PI / 2; pts.push([Math.cos(a) * 0.036, Math.sin(a) * 0.036]); }
  const t = 0.0016, e = [...pts.map(([x, y]) => [x * (1 + t / 0.036), y * (1 + t / 0.036)]), ...pts.reverse().map(([x, y]) => [x * (1 - t / 0.036), y * (1 - t / 0.036)])];
  const g = [tz(e, 0.025, 'rubber')];
  for (const s of [-1, 1]) { const a = PI / 2 + s * 0.62 * PI, x = Math.cos(a) * 0.036, y = Math.sin(a) * 0.036; g.push(P(S.box(0.007, 0.012, 0.028, 'rubber', { r: 0.0015 }), [x, y, 0], [0, 0, a + PI])); g.push(S.cyl(0.003, 0.034, 'zinc', { axis: 'z', seg: 12, pos: [x * 1.02, y * 1.12, 0] })); }
  return fondre(g);
});
/** Pose n exemplaires en rangées sur le plan de travail (y = 0), devant la planche. */
function rangees(api, ref, f, n, [x0, z0], [dx, dz], par, h, rot = null) {
  for (let i = 0; i < n; i++) { const o = f(); if (rot) o.rotation.set(...rot); const g = G(o); g.position.set(x0 + (i % par) * dx, h, z0 + Math.floor(i / par) * dz); g.rotation.y = 0.05 * Math.sin(i * 2.7); api.part(ref, g, [0, 0.05 + 0.01 * (i % 2), 0.04], { noLabel: i > 0 }); }
}
const pose = (o, pos, ry = 0) => { o.position.set(...pos); o.rotation.y = ry; return o; };
const seul = (api, ref, num, x, y) => api.part(ref, pose(G(etiquette(num)), [x, y, 0.0012]), [0, 0, 0.08]);
const papier = (api, x0, x1, y1) => api.add(T(tz(rr(x1 - x0, y1, 0.004, 3), 0.0008, mat('dorsal')), [(x0 + x1) / 2, y1 / 2, 0]));

export function P012(api, opts = {}) {
  if (opts.ensemble) { coller(api, opts); return vue(); }
  api.part('3', pose(api.sub('P014'), [-0.4, 0, 0]), [-0.12, 0, 0.1]); api.part('7', pose(api.sub('P020'), [0.32, 0, 0]), [0.12, 0, 0.1]);
  papier(api, 0.74, 1.08, 0.36); seul(api, '1', '55214888-C', 0.81, 0.26); seul(api, '2', 'BG01113564', 0.81, 0.095); seul(api, '9', 'CX029469', 0.97, 0.24); seul(api, '8', 'CX026499', 0.965, 0.085);
  rangees(api, '4', () => sangle(8 * PO), 12, [-0.62, 0.1], [0.115, 0.05], 6, 0.0125, [PI / 2, 0, 0]);
  rangees(api, '5', () => sangle(20 * PO), 12, [0.2, 0.1], [0.27, 0.045], 4, 0.0125, [PI / 2, 0, 0]);
  rangees(api, '6', attache, 15, [-0.62, 0.26], [0.095, 0.1], 8, 0.0125, [-PI / 2, 0, 0]);
  return vue({ dir: [0.25, 0.75, 1] });
}

export function P020R(api, opts = {}) {
  if (opts.ensemble) { coller(api, opts); return vue(); }
  api.part('9', pose(api.sub('P022'), [-0.1, 0, 0]), [0, 0.05, 0.1]);
  papier(api, 0.44, 0.68, 0.48); seul(api, '1', '55214892-A', 0.508, 0.39); seul(api, '2', 'BG01113567-A', 0.612, 0.39); seul(api, '10', 'CX029187-ISO', 0.56, 0.23);
  // 3 : boyau d'air 1 1/2 po × 170 po (4,3 m), lové à plat, raccords à griffes bouchés.
  const r = 0.0255, bout = 0.27, n = 170 * PO, Rb = 0.235, pts = [], tours = (n - 0.25) / (2 * PI * Rb); for (let i = 0; i <= 130; i++) { const a = (i / 130) * tours * 2 * PI; pts.push([Math.cos(a) * (Rb + 0.0 * i), r + 0.002 + (a / (2 * PI)) * (2 * r + 0.004) * 0.98, Math.sin(a) * Rb]); }
  const lisse = pts, a0 = 0, a1 = tours * 2 * PI, tg = (a, s) => [-Math.sin(a) * s, 0, Math.cos(a) * s];
  lisse.unshift(...[0.09, 0.05].map((d) => { const t = tg(a0, -1); return [pts[0][0] + t[0] * d, r + 0.002, pts[0][2] + t[2] * d]; }));
  { const t = tg(a1, 1), p = pts.at(-1); lisse.push(...[0.05, 0.09].map((d) => [p[0] + t[0] * d, p[1], p[2] + t[2] * d])); }
  const griffe = (p, d) => { const g = fondre(S.lathe([[r * 0.8, -0.05], [r * 1.13, -0.05], [r * 1.17, -0.047], [r * 1.17, -0.036], [r * 1.05, -0.034], [r * 1.05, -0.026], [r * 1.17, -0.024], [r * 1.17, -0.012], [r * 1.05, -0.01], [r * 0.95, 0], [r * 0.95, 0.02], [r * 1.35, 0.024], [r * 1.35, 0.042], [r * 0.7, 0.042], [r * 0.7, 0.036], [0, 0.036]], 'galva', { seg: 24 }), ...[0, PI].map((a) => P(S.box(0.018, 0.02, 0.03, 'galva', { r: 0.004 }), [Math.cos(a) * r * 1.35, 0.036, Math.sin(a) * r * 1.35], [0, -a, 0]))); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d)); g.position.set(...p); return g; };
  const g = G(R.gaine(lisse, r, 'hose', { radial: 18 }), griffe(lisse[0], tg(a0, -1)), griffe(lisse.at(-1), tg(a1, 1)));
  api.part('3', pose(g, [-0.62, 0, 0.42]), [-0.15, 0, 0.15]);
  for (let i = 0; i < 4; i++) api.part('4', pose(fondre(S.lathe([[0, 0], [0.012, 0], [0.012, 0.012], [0.019, 0.016], [0.0225, 0.024], [0.022, 0.034], [0.017, 0.042], [0.008, 0.045], [0, 0.0455]], M.bobine, { seg: 32 }), S.lathe([[0.0042, 0], [0.008, 0], [0.008, 0.0125], [0.0042, 0.0125]], 'brass', { seg: 18 })), [-0.28 + i * 0.065, 0, 0.12]), [0, 0.08, 0], { noLabel: i > 0 });
  rangees(api, '5', () => sangle(8 * PO), 18, [-0.02, 0.1], [0.115, 0.05], 6, 0.0125, [PI / 2, 0, 0]);
  rangees(api, '6', () => sangle(20 * PO), 18, [-0.13, 0.27], [0.255, 0.043], 4, 0.0125, [PI / 2, 0, 0]);
  rangees(api, '7', attache, 25, [-0.22, 0.52], [0.09, 0.09], 11, 0.0125, [-PI / 2, 0, 0]);
  // 8 : gaine de protection du boyau (« sock »), toile roulée ; 11 : tube de rangement des documents, bouchon vissé.
  const spi = []; for (let i = 0; i <= 90; i++) { const a = i * 0.32; spi.push([Math.cos(a) * (0.012 + a * 0.0021), Math.sin(a) * (0.012 + a * 0.0021)]); }
  const ep = 0.0032, bande = [...spi.map((p) => { const l = Math.hypot(...p); return [p[0] * (1 + ep / 2 / l), p[1] * (1 + ep / 2 / l)]; }), ...[...spi].reverse().map((p) => { const l = Math.hypot(...p); return [p[0] * (1 - ep / 2 / l), p[1] * (1 - ep / 2 / l)]; })];
  api.part('8', pose(T(tz(bande, 0.13, mat('toile')), null, [PI / 2, 0, 0]), [0.6, 0.065, 0.92]), [0, 0.1, 0]);
  const Rt = 0.0445, Lt = 0.33, tube = G(fondre(S.lathe([[0, 0], [Rt + 0.002, 0], [Rt + 0.002, 0.03], [Rt, 0.032], [Rt, Lt - 0.03], [0, Lt - 0.03]], 'white', { axis: 'x', seg: 40 }), S.lathe([[Rt, Lt - 0.045], [Rt + 0.005, Lt - 0.044], [Rt + 0.005, Lt], [Rt + 0.003, Lt + 0.003], [0, Lt + 0.003]], M.bobine, { axis: 'x', seg: 40 }), ...Array.from({ length: 24 }, (_, i) => S.cyl(0.0014, 0.036, M.bobine, { axis: 'x', seg: 6, pos: [Lt - 0.022, Math.cos((i * PI) / 12) * (Rt + 0.005), Math.sin((i * PI) / 12) * (Rt + 0.005)] }))));
  api.part('11', pose(tube, [0.0, Rt + 0.005, 0.9], 0.12), [0, 0.1, 0.1]);
  return vue({ dir: [0.25, 0.75, 1], exceptions: 'Boyau d\'air lové, livré libre : raccords à griffes aux deux bouts.' });
}
