// P208 / P210 / P212 : châssis équipé de la DU311 sur roues. Repère de la machine : sol y = 0, x = 0 au milieu des essieux.
import { S, T, G, M, V, THREE, fondre, tole, conge, bloc, cylE, bague, vis, tuyau, versAxe, rr } from '../outils.js';
import { retracer } from './retraces.js';
import { monter, P208L, COUDE35 } from './montage.js';
import { gaine } from '../../_commun/raccords.js';
import { reseau, graisse } from './reseau.js';

const R = M.rouge;
const suivant = (o, p, d) => { const g = G(o); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return G(g); };
/** 2 : support du réservoir de graisse et de la pompe : fond plié sous la pompe, joue devant, tôle de pose contre le flanc. */
const support2 = () => fondre(
  tole('y', conge([[0.335, -0.535], [0.335, -0.90, 0.03], [0.62, -0.905, 0.03], [0.80, -0.79, 0.02], [0.80, -0.535]], 0, 4), 0.372, 0.0095, R),
  tole('x', conge([[-0.79, 0.367], [-0.535, 0.367], [-0.535, 0.80, 0.02], [-0.62, 0.80, 0.04], [-0.79, 0.52, 0.02]], 0, 4), 0.80, 0.0095, R),
  tole('z', conge([[0.335, 0.367], [0.805, 0.367], [0.805, 0.62, 0.02], [0.335, 0.62, 0.02]], 0, 4), -0.5385, 0.0095, R, [[0.40, 0.56, 0.007], [0.72, 0.56, 0.007]]),
  bloc(0.335, 0.3445, 0.367, 0.545, -0.90, -0.70, R), bloc(0.335, 0.41, 0.535, 0.545, -0.90, -0.62, R),
  S.weld([[0.34, 0.378, -0.545], [0.795, 0.378, -0.545]], 0.007, R), vis([[0.40, 0.56, -0.5435], [0.72, 0.56, -0.5435]], 0.0127, { axis: '-z' }));
/** 6 : support du coffret de la pompe d'huile, tôle pliée en pente à deux lumières. */
const support6 = () => fondre(T(G(tole('y', rr(0.11, 0.075, 0.006, 3), 0, 0.004, R, [-0.022, 0.022].map((z) => rr(0.05, 0.012, 0.0055, 4, 0, z)))), [0.685, 1.75, -0.47], [0, 0, 0.62]), bloc(0.640, 0.644, 1.66, 1.724, -0.508, -0.432, R), bloc(0.64, 0.69, 1.657, 1.661, -0.508, -0.432, R));
/** 10 : bouton-poussoir de la pompe de remplissage : boîtier, bride chromée, champignon vert, presse-étoupe. */
const bouton10 = () => fondre(S.box(0.075, 0.11, 0.055, 'grey', { r: 0.006, pos: [0.60, 1.655, -0.572] }), S.box(0.071, 0.106, 0.004, 'lightGrey', { r: 0.001, pos: [0.60, 1.655, -0.6005] }), cylE('z', -0.607, -0.602, 0.016, 0.60, 1.662, 'chrome', 24), cylE('z', -0.614, -0.606, 0.011, 0.60, 1.662, 'green', 20), bague(0.0105, 0.004, 1.585, 1.601, 'black', 'y', [0.60, 0, -0.572], 12), vis([[0.572, 1.70, -0.602], [0.628, 1.61, -0.602]], 0.004, { axis: '-z', rondelle: false }));
/** 19 : support du pupitre ERIS sur le toit du capot : cadre ouvert, deux oreilles, quatre pieds. */
const support19 = () => { const y = 2.128, x0 = -1.845, x1 = -1.56, z0 = -0.50, z1 = -0.045;
  return fondre(tole('y', conge([[x0, z0], [x1, z0], [x1, z0 - 0.025], [x1 + 0.024, z0 - 0.025], [x1 + 0.024, z1 + 0.025], [x1, z1 + 0.025], [x1, z1], [x0, z1]], 0.003, 2), y, 0.005, R, [rr(x1 - x0 - 0.085, z1 - z0 - 0.11, 0.004, 2, (x0 + x1) / 2, (z0 + z1) / 2), [x1 + 0.012, z0 - 0.012, 0.005], [x1 + 0.012, z1 + 0.012, 0.005]]),
    [[x0 + 0.02, z0 + 0.03], [x1 - 0.02, z0 + 0.03], [x0 + 0.02, z1 - 0.03], [x1 - 0.02, z1 - 0.03]].map(([x, z]) => cylE('y', 2.075, y, 0.011, x, z, 'black', 14))); };
/** 25, 26 : couvercle d'un banc de soupapes (x0 à x1), bord roulé vers l'extérieur, en pente vers les leviers ; s : côté. */
const couvercle = (x0, x1, s) => { const p = [[0.808, 1.440], [0.808, 1.500, 0.012], [0.70, 1.492, 0.006], [0.646, 1.462]], t = 0.003, q = conge([...p, ...p.slice().reverse().map(([z, y, r]) => [z - (y < 1.45 && z > 0.8 ? t : 0.0012), y - t, r])], 0, 4).map(([z, y]) => [s * z, y]);
  return fondre(tole('x', s > 0 ? q : q.reverse(), (x0 + x1) / 2, x1 - x0, R), [x0 + 0.04, (x0 + x1) / 2, x1 - 0.04].map((x) => suivant(S.bolt(0.0095, 0, 'zinc'), [x, 1.4965, s * 0.755], [0, 1, -s * 0.074]))); };
/** 1, 36, 35 : adaptateur à bride code 61, mamelon court et coude femelle à 45° au bout du tuyau d'air arrière. */
function coudeAir(api) {
  const p = [-2.765, 1.147, -0.096], n = 24, y = p[1];
  api.part('1', T(fondre(S.lathe([[0.0245, 0], [0.0355, 0], [0.0355, 0.0095], [0.032, 0.012], [0.032, 0.02], [0.041, 0.022], [0.041, 0.052], [0.038, 0.055], [0.0245, 0.055]], 'zinc', { seg: 6 }), S.lathe([[0.0245, 0], [0.0355, 0], [0.0355, 0.0095], [0.032, 0.02]], 'zinc', { seg: n })), p), [0, 0.15, -0.05]);
  api.part('36', bague(0.0301, 0.0245, y + 0.045, y + 0.082, 'zinc', 'y', [p[0], 0, p[2]], n), [0, 0.28, -0.1]);
  const d = COUDE35.d, c = [p[0], y + 0.094, p[2]], b = COUDE35.p, r = (q, u) => suivant(bague(0.0425, 0.0301, -0.026, 0, 'zinc', 'y', [0, 0, 0], n), q, u);
  api.part('35', fondre(tuyau([[c[0], y + 0.07, c[2]], c, [b[0] - d[0] * 0.006, b[1] - d[1] * 0.006, b[2] - d[2] * 0.006]], 0.0375, 'zinc', { rc: 0.03, radial: 18 }), r([c[0], y + 0.068, c[2]], [0, -1, 0]), r(b, d)), [0, 0.42, -0.2]);
}
/** 37 : boyau de 2 po × 38 po à brides, entre les deux tuyaux d'air du porteur (P292), par-dessus l'articulation. */
function boyau37() {
  const r = 0.0335, a = V([-0.263, 0.800, 0.399]), da = V([0.973, 0.093, -0.214]).normalize(), b = V([0.425, 0.720, -0.212]), db = V([-0.762, -0.256, 0.595]).normalize();
  const bride = (p, d) => suivant(fondre(S.lathe([[0.0245, 0], [0.0357, 0], [0.0357, 0.0095], [0.029, 0.013], [0.029, 0.05], [0.036, 0.052], [0.0445, 0.055], [0.0455, 0.13], [0.0335, 0.133]], 'zinc', { seg: 22 }), [-1, 1].map((s) => [-1, 1].map((t) => T(G(S.bolt(0.0127, 0, 'zinc')), [s * 0.0389, 0.0255, t * 0.0215]))), T(G(tole('y', conge([[-0.057, -0.040], [0.057, -0.040], [0.057, 0.040], [-0.057, 0.040]], 0.017, 4), 0.0175, 0.016, 'zinc', [Array.from({ length: 20 }, (_, i) => [0.0297 * Math.cos(i * 0.31416), 0.0297 * Math.sin(i * 0.31416)])])), [0, 0, 0])), p.toArray(), d.toArray());
  const k = 0.10, p0 = a.clone().addScaledVector(da, k), p3 = b.clone().addScaledVector(db, k), h = p0.distanceTo(p3) * 0.36, c = new THREE.CubicBezierCurve3(p0, p0.clone().addScaledVector(da, h), p3.clone().addScaledVector(db, h), p3);
  return G(gaine(c.getPoints(24), r, 'hose', { radial: 18 }), bride(a, da), bride(b, db));
}

export function P208(api, opts = {}) {
  const o = monter(api, P208L, { ensemble: true }, { P220: { sansTuyauAv: true, dessous: opts.dessous }, P410: graisse('P410', [-0.28, 0.98, 0.61], opts.sansBoyaux) });
  api.part('2', support2(), [0, -0.35, -0.7]); api.part('6', support6(), [0, 0.7, -0.4]); api.part('10', bouton10(), [0, 0.5, -0.7]); api.part('19', support19(), [0, 0.6, 0]);
  api.part('25', couvercle(1.16, 1.80, -1), [0.2, 0.45, -0.7]); api.part('26', couvercle(1.10, 1.76, 1), [0.2, 0.45, 0.7]); coudeAir(api);
  api.part('37', boyau37(), [0, 0.7, 0]);
  if (!opts.sansBoyaux) { api.add(reseau('c')); retracer(o.P220); }
  return { view: { dir: [0.8, 0.5, 0.8] } };
}
