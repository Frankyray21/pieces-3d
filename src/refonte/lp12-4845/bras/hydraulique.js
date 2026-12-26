// Organes hydrauliques propres à P004 : swivel GA068 (ligne 6), sélecteur DF10 6/2 (ligne 15), garde GP0246 (ligne 10),
// axe GA060 (ligne 4).
import { S, G, T, C, conge, bloc, fondre, prise, THREE, GA } from '../commun.js';
import { ETAGES } from './support.js';
import { vers, visFond } from './pieces.js';
import { ZB } from './base.js';
import { FLANC } from './poutre.js';

/** Pose de P008 et P009 dans P004 (transport) : origine au centre de la première couronne. */
export const POSE_SUPPORT = { pos: [1.8371, 0.7334, ZB], rot: [0, 0, -GA.T] };
export const M_SUPPORT = new THREE.Matrix4().compose(new THREE.Vector3(...POSE_SUPPORT.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...POSE_SUPPORT.rot)), new THREE.Vector3(1, 1, 1));

// Swivel SAE 06 à quatre voies, dans le repère de P008 (axe X) : bride sur la platine du support, quatre orifices radiaux
// (côté fixe), corps au travers de la couronne ; sous la table de la structure en « L », quatre orifices axiaux tournants et
// la barrette d'entraînement en T. Les boyaux tournent ainsi avec la structure sans croiser les ailes ni le bras.
export const SWIVEL = {
  fixe: [prise([-0.128, 0.048, -0.019], [0, 1, 0]), prise([-0.128, 0.048, 0.019], [0, 1, 0]), prise([-0.128, 0.022, -0.048], [0, 0, -1]), prise([-0.128, 0.022, 0.048], [0, 0, 1])],
  tournant: [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([y, z]) => prise([0.1, y * 0.017, z * 0.017], [1, 0, 0])),
};
export function swivel() {
  const an = (q, ax) => S.lathe([[0.005, -0.001], [0.0095, -0.001], [0.0095, 0.001], [0.005, 0.001], [0.005, -0.001]], C.zinc, { axis: ax, seg: 12, pos: q.p.toArray() }), o = [
    S.lathe([[0, -0.15], [0.034, -0.15], [0.036, -0.148], [0.036, -0.105], [0.042, -0.101], [0.042, 0.076], [0.04, 0.078], [0, 0.078]], C.acier, { axis: 'x', seg: 36 }),
    S.lathe([[0, 0.079], [0.037, 0.079], [0.038, 0.081], [0.038, 0.098], [0.036, 0.1], [0, 0.1]], C.zinc, { axis: 'x', seg: 32 }),
    bloc(-0.147, -0.107, -0.047, 0.047, -0.047, 0.047, C.acier, 0.003),
    T(S.extrude(conge([[-0.112, -0.05], [0.112, -0.05], [0.112, 0.05], [-0.112, 0.05]], 0.03), 0.012, C.acier), [-0.099, 0, 0], [0, Math.PI / 2, 0]),
    S.cyl(0.008, 0.09, C.acier, { axis: 'x', seg: 14, pos: [0.143, 0, 0] }), bloc(0.18, 0.192, -0.01, 0.01, -0.09, 0.09, C.acier, 0.002),
    ...SWIVEL.tournant.map((q) => an(q, 'x')), ...SWIVEL.fixe.map((q, i) => an(q, i < 2 ? 'y' : 'z')),
  ];
  const f = fondre(...o);
  f.add(visFond([-1, 1].flatMap((a) => [-1, 1].map((b) => [-0.105, a * 0.034, b * 0.095])), [-1, 0, 0], 0.0095, 0.02));
  return f;
}
/** 4 : axe GA060, bride à quatre vis sur la tablette basse, bout dans la tablette haute (repère de P008). */
export function axeHaut() {
  const x = ETAGES.bas - 0.01, o = [
    T(S.extrude(conge([[-0.075, -0.075], [0.075, -0.075], [0.075, 0.075], [-0.075, 0.075]], 0.012), 0.012, C.acier, { holes: [[0, 0, 0.02]] }), [x - 0.006, 0, 0], [0, Math.PI / 2, 0]),
    S.lathe([[0, 0.012], [0.05, 0.012], [0.05, 0.02], [0.038, 0.022], [0.038, 0.182], [0.035, 0.185], [0, 0.185]].map(([r, h]) => [r, -h]).reverse(), C.acier, { axis: 'x', seg: 40, pos: [x, 0, 0] }),
  ];
  const f = fondre(...o); f.add(visFond([-1, 1].flatMap((a) => [-1, 1].map((b) => [x - 0.012, a * 0.06, b * 0.06])), [-1, 0, 0], 0.0127, 0.03));
  return f;
}

// Sélecteur 6/2 sur le flanc du bras (côté -Z) : deux arrivées du banc 6, quatre départs (stingers A et B, extension du mât A et B)
// qui traversent tous la première couronne par les quatre voies du swivel (plan DR600-MU-HYD-114, page 2, repères 3 et 13).
const PS = [0.985, 0.565, ZB - FLANC - 0.045];
export const SELECTEUR = {
  banc: [-0.027, 0.027].map((y) => prise([PS[0] - 0.02, PS[1] + y, PS[2] - 0.036], [0, 0, -1])),        // du banc 6
  swivel: [-0.027, 0.027].map((y) => prise([PS[0] + 0.043, PS[1] + y, PS[2]], [1, 0, 0])),                // stingers A et B, vers le swivel
  extension: [-0.027, 0.027].map((y) => prise([PS[0] + 0.021, PS[1] + y, PS[2] - 0.036], [0, 0, -1])),   // extension du mât A et B, vers le swivel
};
export function selecteur() {
  const [x, y, z] = PS, o = [
    bloc(x - 0.055, x + 0.055, y - 0.045, y + 0.045, ZB - FLANC - 0.009, ZB - FLANC, C.rouge, 0.002),
    T(S.extrude(conge([[-0.043, -0.06], [0.043, -0.06], [0.043, 0.06], [-0.043, 0.06]], 0.008), 0.07, C.noir), [x, y, z - 0.001]),
    bloc(x - 0.024, x + 0.024, y + 0.06, y + 0.066, z - 0.024, z + 0.024, C.zinc, 0.001), bloc(x - 0.022, x + 0.022, y + 0.066, y + 0.128, z - 0.022, z + 0.022, C.noir, 0.003),
    S.cyl(0.013, 0.02, C.zinc, { seg: 16, pos: [x, y - 0.069, z] }), S.lathe([[0, -0.1], [0.009, -0.1], [0.009, -0.07], [0, -0.07]], C.zinc, { seg: 12, pos: [x, y, z] }),
    S.rod([x, y - 0.094, z], [x + 0.05, y - 0.118, z - 0.085], 0.0042, C.zinc, 10), S.ball(0.011, C.noir, { pos: [x + 0.053, y - 0.1195, z - 0.09] }),
  ];
  const f = fondre(...o), an = (q, axe) => S.lathe([[0.0085, 0], [0.0145, 0], [0.0145, 0.0015], [0.0085, 0.0015], [0.0085, 0]], 'steel', { axis: axe, seg: 16, pos: [q.p.x - (axe === 'x' ? 0.0005 : 0), q.p.y, q.p.z - (axe === 'z' ? 0.0005 : 0)] });
  f.add(...[...SELECTEUR.banc, ...SELECTEUR.extension].map((q) => an(q, 'z')), ...SELECTEUR.swivel.map((q) => an(q, 'x')));
  f.add(visFond([[x - 0.033, y + 0.001, z - 0.036], [x + 0.036, y + 0.001, z - 0.036]], [0, 0, -1], 0.008, 0.01));
  return f;
}

/** 10 : garde GP0246 au-dessus du fût, dans le repère du vérin (X vers le haut, Y le long du fût, Z = axe des œillets). */
export function gardeVerin(M, { R, L }) {
  const t = 0.005, x0 = R + 0.074, w = 0.07, o = [];
  const li = [[x0 - 0.04, -w - 0.026], [x0, -w], [x0 + 0.006, 0], [x0, w], [x0 - 0.04, w + 0.026]];
  const dir = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const pts = []; for (const s of [1, -1]) { const q = li.map((p, i) => { const d = dir(li[Math.max(0, i - 1)], li[Math.min(li.length - 1, i + 1)]); return [p[0] + (s * -d[1] * -t) / 2, p[1] + (s * d[0] * -t) / 2]; }); pts.push(...(s > 0 ? q : q.reverse())); }
  const y0 = 0.07, y1 = L + 0.03;
  o.push(T(S.extrude(pts.map(([x, z]) => [x, z]), y1 - y0, C.rouge), [0, (y0 + y1) / 2, 0], [Math.PI / 2, 0, 0]));
  // Deux colliers sur le fût et leurs tiges filetées.
  for (const y of [y0 + 0.07, L - 0.1]) {
    o.push(S.ring(R + 0.005, R, 0.032, C.zinc, { seg: 40, pos: [0, y, 0] }));
    for (const s of [-1, 1]) {
      const z = s * 0.045;
      o.push(bloc(0.03, R + 0.02, y - 0.016, y + 0.016, z - 0.004 + s * 0.012, z + 0.004 + s * 0.012, C.zinc, 0.001), bloc(R + 0.006, R + 0.012, y - 0.016, y + 0.016, s * 0.02, s * 0.061, C.zinc, 0.001));
      o.push(S.cyl(0.0048, 0.105, C.zinc, { axis: 'x', seg: 10, pos: [R + 0.05, y, z] }));
      for (const x of [R + 0.016, x0 - 0.004, x0 + 0.009]) o.push(S.lathe([[0, -0.004], [0.0092, -0.004], [0.0092, 0.004], [0, 0.004]], C.zinc, { axis: 'x', seg: 6, pos: [x, y, z] }));
    }
  }
  const g = fondre(...o); M.decompose(g.position, g.quaternion, g.scale); return G(g);
}
