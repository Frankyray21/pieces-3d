// Circuits du D914L04, dans le repère du moteur (même origine que P260) : P262 et P264 filtres déportés, P266 échappement,
// P268 admission d'air. Cotes : P262, P264, P266, P268 (853 px d'écran par m), places lues sur P242 et P256.
import { S, G, T, PI, rr, conge, tz, tx, ty, tuyau, tourne, vis, atelier, chacun, dir, hexa, plein6, cylD, rond, vis1, rondelle, ecrou, collierT, collierU, jic, alumine, cercleV } from './commun.js';
import { arc, bloc, V } from '../outils.js';
import { prise, brancher } from '../../_commun/raccords.js';
import { POT, ADM, CARB, TETE_H, cartouche, silencieux } from './moteur.js';

const zt = (prof, m, seg = 48, pos) => tourne(prof, m, 'z', pos, seg);
const pave = (x0, x1, y0, y1, z0, z1, m, r = 0.004) => bloc(x0, x1, y0, y1, z0, z1, m, r);

// ---------------------------------------------------------------- plaque des filtres (P256 n° 8) et filtres déportés
export const FH = { x: -0.14, z: -0.115, y: 0.236 };                    // filtre à huile déporté : axe, dessus de la tête
export const FC = { x: -0.272, z: -0.115, y: 0.275 };                   // filtre à carburant
const ZP = -0.026;                                                       // milieu de la plaque (tôle de 8 mm)
const trousP = [[FH.x + 0.03, 0.205], [FH.x - 0.03, 0.205], [FH.x, 0.235], [FC.x + 0.025, 0.262], [FC.x - 0.025, 0.262]];
export const plaqueFiltres = () => G(
  tz(conge([[0.11, 0.17], [0.11, 0.212], [0.055, 0.29], [-0.312, 0.29], [-0.312, 0.17]].reverse(), 0.004, 2), 0.008, 'rougeMRI', { z: ZP, trous: trousP.map(([x, y]) => [x, y, 0.0055]) }),
  pave(0.104, 0.112, 0.17, 0.212, ZP - 0.004, 0.09, 'rougeMRI', 0.002),
  ...[0.082, -0.082].map((x) => G(ty(rr(0.05, 0.095, 0.008, 3, x, 0.02), 0.006, 'rougeMRI', { y: 0.2355, trous: [[x, 0.045, 0.006]] }), T(S.weld([[x - 0.022, 0.2385, ZP + 0.005], [x + 0.022, 0.2385, ZP + 0.005]], 0.006, 'rougeMRI')))));
const flex = (i) => [FH.x + (i ? -0.024 : 0.024), FH.y + 0.012, FH.z];

/** Machine montée : TRACE.boyau(nom) rend un boyau retracé autour du châssis (repère du moteur) ; chassis-tvk/montage.js le règle le temps de poser P242. */
export const TRACE = { boyau: null, prises: {} };
const relie = (nom, A, B, f) => { if (!TRACE.boyau) return f(); TRACE.prises[nom + 'a'] = { ...A, male: true }; TRACE.prises[nom + 'b'] = { ...B, male: true }; return TRACE.boyau(nom); };
/** P264 : trousse du filtre à huile (tête, cartouche, équerre, deux boyaux 3/4 po de 4 pi, adaptateur vissé au moteur). */
export const P264 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, { x, y, z } = FH, [ax, ay, az] = TETE_H;
  pt(1, G(cartouche([x, y - 0.034, z], 0.0475, 0.15, 'white'), opts.ensemble ? [] : T(S.nameplate(0.06, 0.045), [x, y - 0.11, z - 0.0477], [0, PI, 0])), [0, -0.22, 0]);
  pt(3, G(rond([x, y - 0.034, z], [0, 1, 0], [[0, 0], [0.05, 0], [0.053, 0.003], [0.053, 0.014], [0.048, 0.018], [0.04, 0.022], [0, 0.022]], 'castAlu', 40), ...[0, 1].map((i) => cylD([flex(i)[0], y - 0.014, z], [0, 1, 0], 0.0185, 0.026, 'castAlu', 28)), pave(x - 0.024, x + 0.024, y - 0.014, y + 0.004, z - 0.014, z + 0.014, 'castAlu', 0.004)), [0, 0, 0]);
  pt(4, G(tz(conge([[x - 0.046, 0.21], [x - 0.046, 0.228], [x - 0.024, 0.254], [x + 0.024, 0.254], [x + 0.046, 0.228], [x + 0.046, 0.21]].reverse(), 0.004, 2).map(([a, b]) => [a, b - 0.006]), 0.005, 'zinc', { z: ZP - 0.0065, trous: trousP.slice(0, 3).map(([a, b]) => [a, b, 0.0045]) }), ty(conge([[x - 0.046, ZP - 0.004], [x - 0.046, z + 0.045], [x - 0.03, z + 0.03], [x + 0.03, z + 0.03], [x + 0.046, z + 0.045], [x + 0.046, ZP - 0.004]], 0.004, 2), 0.005, 'zinc', { y: 0.2065 })), [0, 0.04, 0.16]);
  pt(2, rond([ax, ay - 0.004, az], [0, -1, 0], [[0, 0.004], [0.03, 0.004], [0.032, 0], [0.044, 0], [0.047, 0.004], [0.047, 0.022], [0.044, 0.026], [0.034, 0.032], [0.034, 0.044], [0, 0.044]], 'castAlu', 40), [0, -0.1, 0.1]);
  pt(5, T(S.torus(0.038, 0.0022, 'rubber'), [ax, ay - 0.002, az]), [0, -0.03, 0.1], { cache: true });
  const r = 0.0152, bas = (i) => [ax, ay - 0.048, az + (i ? 0.02 : -0.02)];
  [0, 1].forEach((i) => pt(7, jic([...flex(i)], [0, 1, 0], r * 0.88), [0, 0.07, 0], { noLabel: i > 0 }));
  // le JIC de la tête reçoit l'écrou du boyau ; en bas le boyau se visse dans l'adaptateur
  [0, 1].forEach((i) => {
    const A = prise([flex(i)[0], flex(i)[1] + r * 0.8, z], [0, 1, 0]), B = prise(bas(i), [0, -1, 0]);
    pt(6, G(relie(`huile${i}`, A, B, () => brancher(A, B, r, { raccordA: { adapt: false }, sol: -0.4, mou: 1.03, pas: 0.019, tours: ens ? 40 : 90, courbe: 5, circuit: ['huile-moteur', "Huile du moteur, filtre déporté", i ? 'Adaptateur du moteur' : 'Tête de filtre', i ? 'Tête de filtre' : 'Adaptateur du moteur'],
      colliers: [[A.p.x - 0.03, 0.486, -0.098], [A.p.x - 0.082, 0.508 + i * 0.012, -0.066], [-0.306 - i * 0.012, 0.4 + i * 0.012, 0.03 + i * 0.022], [-0.335 - i * 0.012, 0.18, 0.095 + i * 0.032]],
      via: [[A.p.x - 0.004, 0.43, -0.112], [A.p.x - 0.03, 0.486, -0.098], [A.p.x - 0.082, 0.508 + i * 0.012, -0.066], [A.p.x - 0.142, 0.478 + i * 0.016, -0.02], [-0.306 - i * 0.012, 0.4 + i * 0.012, 0.03 + i * 0.022], [-0.335 - i * 0.012, 0.18, 0.095 + i * 0.032], [-0.318 - i * 0.012, 0.0, 0.135 + i * 0.045], [-0.312 - i * 0.012, -0.085, 0.145 + i * 0.045], [-0.272 - i * 0.006, -0.132, 0.177 + i * 0.044], [-0.228, -0.095, 0.207 + i * 0.041]] }))), [-0.06, 0.03, 0.05], { noLabel: i > 0 });
  });
  return { view: { dir: [-1, 0.7, -0.9], prises: { filtreHuile: prise(TETE_H, [0, 1, 0]) } } };
};

/** P262 : filtres déportés, tête et cartouche de carburant, deux boyaux de 3 pi à banjos, boulonnerie. */
export const P262 = (api, opts = {}) => {
  const pt = atelier(api, opts), { x, y, z } = FC;
  if (!opts.monte && !opts.ensemble && api.add) api.add(plaqueFiltres());
  pt(7, api.sub('P264', { ensemble: opts.ensemble }), [0, -0.12, -0.12]);
  pt(8, G(cartouche([x, y - 0.052, z], 0.0395, 0.12, 'white'), opts.ensemble ? [] : T(S.nameplate(0.05, 0.04), [x, y - 0.12, z - 0.0398], [0, PI, 0])), [0, -0.24, -0.06]);
  // tête de fonte d'aluminium : bride verticale, deux nervures, quatre bossages
  pt(9, G(rond([x, y - 0.052, z], [0, 1, 0], [[0, 0], [0.042, 0], [0.044, 0.003], [0.044, 0.012], [0.038, 0.02], [0.034, 0.034], [0.03, 0.038], [0, 0.038]], 'castAlu', 36), tz(conge([[x - 0.036, y - 0.034], [x - 0.036, y - 0.002], [x - 0.02, y + 0.014], [x + 0.02, y + 0.014], [x + 0.036, y - 0.002], [x + 0.036, y - 0.034]].reverse(), 0.006, 3), 0.01, 'castAlu', { z: ZP - 0.009 }), ...[1, -1].map((s) => tx([[z + 0.018, y - 0.02], [ZP - 0.012, y - 0.02], [ZP - 0.012, y + 0.01]], 0.006, 'castAlu', { x: x + s * 0.014 })), pave(x - 0.026, x + 0.026, y - 0.044, y - 0.018, z, ZP - 0.012, 'castAlu', 0.005),
    cylD([x, y - 0.016, z], [0, 1, 0], 0.012, 0.012, 'castAlu', 20), ...[[1, 0, 0], [-1, 0, 0], [0, 0, -1]].map((d) => cylD([x + d[0] * 0.02, y - 0.033, z + d[2] * 0.02], d, 0.0125, 0.024, 'castAlu', 20)), cylD([x + 0.02, y - 0.016, z - 0.018], [0, 1, 0], 0.007, 0.006, 'castAlu', 14)), [0, 0, 0]);
  // banjos : sur le dessus (retour vers la pompe d'injection) et sur le côté -X (arrivée de la pompe d'alimentation)
  const banjo = (p, d) => dir(p, d, T(S.ring(0.0115, 0.0065, 0.011, 'zinc', { seg: 20 }), [0, 0.0055, 0]));
  const H = [x, y - 0.004, z], C = [x - 0.044, y - 0.033, z], j = 0.0015, r = 0.0072;
  const lignes = [
    { base: H, d: [0, 1, 0], s: opts.ensemble ? [-0.75, 0, 0.66] : [-0.8, 0, -0.6], fin: CARB.inj, t: ['carburant-moteur', 'Carburant filtré', 'Filtre à carburant', "Pompe d'injection"], via: [...(opts.ensemble ? [[x - 0.09, 0.30, z + 0.02], [x - 0.125, 0.13, 0.035]] : [[x - 0.09, 0.27, z - 0.05], [x - 0.115, 0.05, -0.02]]), [x - (opts.ensemble ? 0.145 : 0.08), opts.ensemble ? -0.08 : -0.1, opts.ensemble ? 0.15 : 0.13], [x - 0.05, -0.03, 0.27]] },
    { base: C, d: [-1, 0, 0], s: opts.ensemble ? [0, -0.45, 0.89] : [0, -0.35, -0.94], fin: CARB.alim, t: ['carburant-moteur', 'Carburant non filtré', "Pompe d'alimentation", 'Filtre à carburant'], via: [...(opts.ensemble ? [[x - 0.065, 0.12, 0.06], [x - 0.085, 0.0, 0.1]] : [[x - 0.06, 0.16, z - 0.07], [x - 0.09, 0.0, -0.03]]), // en machine : en deçà du bras du dévidoir P198
      [x - (opts.ensemble ? 0.09 : 0.07), -0.14, opts.ensemble ? 0.2 : 0.15], [x - 0.04, -0.1, 0.32]] },
  ];
  lignes.forEach((l, i) => {
    const D = V(l.d), b = V(l.base).addScaledVector(D, j), c = b.clone().addScaledVector(D, 0.0055), s = V(l.s).normalize();
    const A = prise(c.clone().addScaledVector(s, 0.0118), s), B = prise(l.fin.p, l.fin.d), g = V(l.fin.d).normalize();
    const M = l.fin === CARB.inj ? [-0.246, 0.118, 0.405] : [-0.256, 0.036, 0.5];
    pt(1, G(banjo(b, l.d), banjo([M[0] - 0.0005, M[1], M[2]], [-1, 0, 0]), relie(`carb${i}`, A, B, () => brancher(A, B, r, { raccordA: { adapt: false }, raccordB: { adapt: false }, via: l.via, sol: -0.4, mou: 1.0, tours: 70, courbe: 8, circuit: l.t }))), i ? [-0.14, -0.05, 0] : [-0.05, 0.14, 0], { noLabel: i > 0 });
    pt(2, G(hexa(b.clone().addScaledVector(D, 0.011 + j), l.d, 0.017, 0.008), cylD(b.clone().addScaledVector(D, -0.014), l.d, 0.006, 0.026, 'zinc', 14)), D.clone().multiplyScalar(0.12).toArray(), { noLabel: i > 0 });
    [-j, 0.011].forEach((h, k) => pt(3, dir(b.clone().addScaledVector(D, h), l.d, T(S.ring(0.0108, 0.0065, j, 'copper', { seg: 20 }), [0, j / 2, 0])), D.clone().multiplyScalar(k ? 0.1 : 0.05).toArray(), { cache: true, noLabel: i + k > 0 }));
    // les deux autres joints : au banjo du moteur
    [0, 0.0125].forEach((h) => pt(3, dir([M[0] + 0.0005 - h, M[1], M[2]], [-1, 0, 0], T(S.ring(0.0108, 0.0065, j, 'copper', { seg: 20 }), [0, j / 2, 0])), [h ? -0.08 : -0.04, 0, 0], { cache: true, noLabel: true }));
  });
  // deux bouchons des orifices non employés, leurs joints ; purge et son joint
  [[1, 0, 0], [0, 0, -1]].forEach((d, i) => { const p = V([x, y - 0.033, z]).addScaledVector(V(d), 0.044); pt(3, dir(p, d, T(S.ring(0.0108, 0.0065, j, 'copper', { seg: 20 }), [0, j / 2, 0])), V(d).multiplyScalar(0.05).toArray(), { cache: true, noLabel: true }); pt(4, plein6(p.addScaledVector(V(d), j), d, 0.017, 0.009), V(d).multiplyScalar(0.1).toArray(), { noLabel: i > 0 }); });
  const pu = [x + 0.02, y - 0.01, z - 0.018];
  pt(6, dir(pu, [0, 1, 0], T(S.ring(0.006, 0.003, 0.001, 'copper', { seg: 16 }), [0, 0.0005, 0])), [0, 0.05, 0], { cache: true });
  pt(5, plein6([pu[0], pu[1] + 0.001, pu[2]], [0, 1, 0], 0.009, 0.007), [0, 0.1, 0]);
  // boulonnerie : équerre d'huile (3 × 5/16 × 1 po), tête de carburant (2 × 3/8 × 1 1/4 po), tête d'huile (4 × 5/16 × 3/4 po)
  const O = { cache: true };
  trousP.slice(0, 3).forEach(([a, b], i) => { pt(11, vis1([a, b, ZP - 0.009], [0, 0, -1], 0.0079, 0.0254), [0, 0, -0.1], { ...O, noLabel: i > 0 }); pt(13, rondelle([a, b, ZP + 0.004], [0, 0, 1], 0.0079), [0, 0, 0.08], { ...O, noLabel: i > 0 }); pt(15, ecrou([a, b, ZP + 0.006], [0, 0, 1], 0.0079), [0, 0, 0.12], { ...O, noLabel: i > 0 }); });
  trousP.slice(3).forEach(([a, b], i) => { pt(12, vis1([a, b, ZP - 0.014], [0, 0, -1], 0.0095, 0.0318), [0, 0, -0.1], { noLabel: i > 0 }); pt(14, rondelle([a, b, ZP + 0.004], [0, 0, 1], 0.0095), [0, 0, 0.08], { ...O, noLabel: i > 0 }); pt(16, ecrou([a, b, ZP + 0.006], [0, 0, 1], 0.0095), [0, 0, 0.12], { ...O, noLabel: i > 0 }); });
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b], i) => { const p = [FH.x + a * 0.039, 0.209, FH.z + 0.018 + b * 0.012]; pt(13, rondelle(p, [0, 1, 0], 0.0079), [0, 0.05, 0], { ...O, noLabel: true }); pt(10, vis1([p[0], p[1] + 0.0016, p[2]], [0, 1, 0], 0.0079, 0.019), [0, 0.1, 0], { ...O, noLabel: i > 0 }); });
  return { view: { dir: [-1, 0.7, -0.9], prises: { carburantInjection: prise(CARB.inj.p, CARB.inj.d), carburantVersFiltre: prise(CARB.alim.p, CARB.alim.d) } } };
};

// ---------------------------------------------------------------- P266 : échappement vers -Z, purificateur catalytique
export const P266 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, a = alumine(), X = POT.sx, Y = POT.sy, zV = -0.335, yH = 0.735;
  const mon = ens ? 24 : 44, z = (p, m) => zt(p, m, mon, [X, Y, 0]);
  if (!opts.monte && !ens && api.add) api.add(silencieux(false));
  // adaptateur 1 7/8 à 2 po
  pt(5, z([[0.024, 0.125], [0.0262, 0.125], [0.0262, 0.18], [0.0252, 0.186], [0.0252, 0.245], [0.0238, 0.245], [0.024, 0.125]], a), [0, 0, 0.02]);
  // purificateur : deux demi-coques serties à brides, cônes, tubulures, sondes, pattes
  pt(1, G(z([[0.0254, -0.09], [0.0275, -0.09], [0.0275, -0.045], [0.034, -0.038], [0.062, -0.028], [0.07, -0.022], [0.088, -0.021], [0.0905, -0.017], [0.0905, -0.008], [0.088, -0.004], [0.075, -0.003], [0.073, 0.0], [0.073, 0.07], [0.075, 0.073], [0.088, 0.074], [0.0905, 0.078], [0.0905, 0.087], [0.088, 0.091], [0.07, 0.092], [0.062, 0.098], [0.034, 0.108], [0.0275, 0.115], [0.0275, 0.158], [0.0265, 0.158], [0.0265, -0.09]], 'inox'),
    ...[-0.0125, 0.0825].map((zz) => G(cylD([X - 0.05, Y - 0.06, zz], [-0.62, -0.78, 0], 0.0055, 0.055, 'inox', 12), cylD([X + 0.05, Y - 0.06, zz], [0.62, -0.78, 0], 0.0055, 0.055, 'inox', 12))), hexa([X + 0.052, Y - 0.012, 0.09], [0.35, 0, 1], 0.016, 0.012, 'inox'), hexa([X - 0.05, Y + 0.02, -0.02], [-0.35, 0, -1], 0.016, 0.012, 'inox')), [0, 0, -0.1]);
  pt(6, z([[0.0238, -0.165], [0.0254, -0.165], [0.0254, -0.06], [0.0238, -0.06], [0.0238, -0.165]], a), [0, 0, -0.2]);
  // coude cintré à la verticale, bout évasé
  const R = 0.105, P = [[X, Y, -0.135], [X, Y, zV + R]]; for (let i = 1; i <= 12; i++) { const t = (i / 12) * (PI / 2); P.push([X, Y + R * (1 - Math.cos(t)), zV + R - R * Math.sin(t)]); } P.push([X, yH - 0.03, zV]);
  pt(2, G(tuyau(P, 0.027, a, { rc: 0.012, radial: ens ? 16 : 28 }), z([[0.0265, -0.2], [0.0288, -0.2], [0.0288, -0.135], [0.0265, -0.135], [0.0265, -0.2]], a)), [0, 0.05, -0.32]);
  // colliers en U
  [[0.215, 0.0258], [0.15, 0.0282], [-0.083, 0.0282], [-0.148, 0.0295]].forEach(([zz, r], i) => pt(3, collierU([X, Y, zz], [0, 0, 1], r), [0, -0.14, [0.02, -0.06, -0.14, -0.28][i]], { noLabel: i > 0 }));
  pt(3, collierU([X, 0.625, zV], [0, 1, 0], 0.028, [0, 0, 1]), [0.06, 0.05, -0.42], { noLabel: true });
  // patte de fixation, boulons, rondelles
  pt(7, G(tz(rr(0.16, 0.042, 0.004, 3, X + 0.035, 0.625), 0.005, 'zinc', { z: zV + 0.0325, trous: [[X + 0.085, 0.615, 0.0045], [X + 0.085, 0.637, 0.0045]] }), pave(X + 0.11, X + 0.115, 0.604, 0.646, zV - 0.005, zV + 0.034, 'zinc', 0.002)), [0.08, 0.05, -0.36]);
  [0.615, 0.637].forEach((y, i) => { pt(9, rondelle([X + 0.085, y, zV + 0.035], [0, 0, 1], 0.0079), [0.08, 0.05, -0.28], { cache: true, noLabel: i > 0 }); pt(8, vis1([X + 0.085, y, zV + 0.0366], [0, 0, 1], 0.0079, 0.0508), [0.08, 0.05, -0.2], { noLabel: i > 0 }); });
  // clapet de pluie : bague, clapet basculant, contrepoids
  pt(4, G(dir([X, yH - 0.062, zV], [0, 1, 0], S.lathe([[0.0275, 0], [0.0305, 0], [0.0305, 0.036], [0.034, 0.044], [0.034, 0.05], [0.031, 0.05], [0.0275, 0.042], [0.0275, 0]], 'zinc', { seg: mon })), P2([X, yH - 0.009, zV]), pave(X + 0.028, X + 0.066, yH - 0.03, yH - 0.008, zV - 0.004, zV + 0.004, 'zinc', 0.002), pave(X - 0.05, X - 0.03, yH - 0.02, yH + 0.004, zV - 0.007, zV + 0.007, 'zinc', 0.002)), [0, 0.14, -0.32]);
  function P2(p) { return T(rond([0, 0, 0], [0, 1, 0], [[0, 0], [0.036, 0], [0.037, 0.002], [0.036, 0.0045], [0.026, 0.007], [0, 0.009]], 'zinc', mon), p, [0, 0, 0.12]); }
  return { view: { dir: [1, 0.6, -0.9], prises: { sortieGaz: prise([X, yH, zV], [0, 1, 0]), collecteur: prise([X, Y, 0.245], [0, 0, 1]) } } };
};

// ---------------------------------------------------------------- P268 : filtre à air à cuve, préfiltre, tubulures 3 po
export const AIR = { y: 0.718, z0: 0.145, z1: 0.581, r: 0.1143, zh: 0.508, zp: 0.885 };
/** Coude de caoutchouc à 90° de p0 (sens d0) vers p1 par le coin c. */
const coudeAir = (p0, c, p1, ens) => G(tuyau([p0, c, p1], 0.0445, 'rubber', { rc: 0.088, radial: ens ? 18 : 32 }));
export const P268 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, { y, z0, z1, r, zh, zp } = AIR, s = ens ? 30 : 64;
  const z = (p, m, c = [0, y, 0], n = s) => zt(p, m, n, c), blanc = 'black';
  // cuve de tôle : couvercle à trois attaches, col d'entrée, sortie 4 po, évacuateur de poussière
  pt(3, G(z([[0, z0], [r - 0.012, z0], [r - 0.004, z0 + 0.003], [r, z0 + 0.012], [r, z0 + 0.075], [r + 0.0045, z0 + 0.078], [r + 0.0045, z0 + 0.089], [r, z0 + 0.092], [r, z1 - 0.01], [r - 0.003, z1 - 0.003], [r - 0.01, z1], [0.0535, z1], [0.0505, z1 + 0.003], [0.0505, z1 + 0.052], [0.0485, z1 + 0.054], [0.0465, z1 + 0.052], [0.0465, z1 - 0.02], [0, z1 - 0.02]], blanc),
    rond([0, y + 0.07, zh], [0, 1, 0], [[0, 0], [0.066, 0], [0.066, 0.036], [0.0605, 0.045], [0.0585, 0.05], [0.0585, 0.135], [0.0605, 0.137], [0.0605, 0.143], [0, 0.143]], blanc, s),
    rond([0, y - 0.085, z0 + 0.047], [0, -1, 0], [[0, 0], [0.043, 0], [0.043, 0.018], [0.039, 0.028], [0.039, 0.072], [0.043, 0.073], [0.043, 0.094], [0, 0.094]], blanc, ens ? 20 : 36),
    rond([0, y - 0.179, z0 + 0.047], [0, -1, 0], [[0, 0], [0.022, 0], [0.024, 0.004], [0.023, 0.022], [0, 0.022]], 'rubber', 24), T(S.box(0.044, 0.022, 0.012, 'rubber', { r: 0.004 }), [0, y - 0.21, z0 + 0.047]),
    ...[70, 190, 310].map((d) => { const a = (d * PI) / 180, c = Math.cos(a), q = Math.sin(a); return T(G(T(S.box(0.01, 0.018, 0.045, 'zinc', { r: 0.002 }), [r + 0.0075, 0, z0 + 0.09]), T(S.cyl(0.0025, 0.026, 'zinc', { seg: 8 }), [r + 0.011, 0, z0 + 0.074])), [0, y, 0], [0, 0, a]); })), [0, 0, 0]);
  // chapeau de préfiltre : deux gradins emboutis, jupe et collet
  pt(1, rond([0, y, zh], [0, 1, 0], [[0, 0.21], [0.0595, 0.21], [0.0595, 0.226], [0.122, 0.228], [0.126, 0.231], [0.126, 0.249], [0.129, 0.2505], [0.146, 0.2505], [0.1465, 0.2525], [0.129, 0.285], [0.123, 0.291], [0.104, 0.293], [0.1, 0.296], [0.0925, 0.311], [0.086, 0.317], [0.05, 0.3235], [0.02, 0.326], [0, 0.3262]], blanc, ens ? 40 : 72), [0, 0.25, 0]);
  // sangles de montage et leur socle, boulonnées à l'équerre du côté +X
  [0.268, 0.419].forEach((zz, i) => pt(2, G(z([[r + 0.0003, zz - 0.016], [r + 0.0022, zz - 0.016], [r + 0.0022, zz + 0.016], [r + 0.0003, zz + 0.016], [r + 0.0003, zz - 0.016]], blanc), pave(0.09, 0.1225, y - 0.095, y - 0.088, zz - 0.016, zz + 0.016, blanc, 0.001), pave(0.09, 0.1225, y + 0.088, y + 0.095, zz - 0.016, zz + 0.016, blanc, 0.001), pave(0.119, 0.1225, y - 0.095, y + 0.095, zz - 0.016, zz + 0.016, blanc, 0.001), hexa([-0.02, y - r - 0.004, zz], [-1, 0, 0], 0.013, 0.012), cylD([0.02, y - r - 0.004, zz], [-1, 0, 0], 0.0035, 0.055, 'zinc', 10)), [i ? 0.18 : 0.16, 0, 0], { noLabel: i > 0 }));
  // indicateur de colmatage
  pt(8, G(cylD([0, y + r - 0.004, z1 - 0.012 + 0.003].map((v, i) => (i === 0 ? 0.03 : v)), [0.2, 1, 0], 0.0135, 0.045, 'glass', 18), cylD([0.03, y + r - 0.004, z1 - 0.009], [0.2, 1, 0], 0.0115, 0.044, 'safety', 16), cylD([0.0385, y + r + 0.038, z1 - 0.009], [0.2, 1, 0], 0.0175, 0.024, 'black', 20), hexa([0.029, y + r - 0.01, z1 - 0.009], [0.2, 1, 0], 0.017, 0.01, 'brass')), [0, 0.16, 0]);
  // manchette réductrice 4 à 3 po à soufflet, colliers, tube, premier coude, tube de 5 po, second coude, tube, admission
  const e = 0.0381, zr = z1 + 0.012;
  pt(4, z([[0.0515, zr], [0.0575, zr], [0.0575, zr + 0.052], [0.062, zr + 0.056], [0.064, zr + 0.063], [0.062, zr + 0.071], [0.052, zr + 0.077], [0.0445, zr + 0.08], [0.0445, zr + 0.127], [0.0385, zr + 0.127], [0.0385, zr + 0.078], [0.0515, zr + 0.05], [0.0515, zr]], 'rubber'), [0, 0, 0.1]);
  pt(7, collierT([0, y, zr + 0.022], [0, 0, 1], 0.0577), [0, 0, 0.05]);
  const K = [0, y, zp], L = [ADM.x, ADM.y, zp], u = V(L).sub(V(K)), Lu = u.length(); u.normalize();
  const c1 = V(K).addScaledVector(u, Lu / 2 - 0.008), c2 = V(L).addScaledVector(u, -Lu / 2 + 0.008);
  const tb = (p, d, l) => dir(p, d, S.lathe([[e - 0.0016, 0], [e, 0], [e, l], [e - 0.0016, l], [e - 0.0016, 0]], 'zinc', { seg: ens ? 20 : 40 }));
  pt(9, tb([0, y, zr + 0.098], [0, 0, 1], 0.0762), [0, 0, 0.22]);
  pt(6, collierT([0, y, zr + 0.11], [0, 0, 1], 0.0447), [0, 0, 0.16]);
  pt(5, coudeAir([0, y, zr + 0.137], K, c1.toArray(), ens), [0, 0.06, 0.34]);
  pt(6, collierT([0, y, zr + 0.153], [0, 0, 1], 0.0447), [0, 0, 0.28], { noLabel: true });
  pt(10, tb(V(K).addScaledVector(u, Lu / 2 - 0.0635), u, 0.127), [0.16, 0, 0.34]);
  pt(6, collierT(c1.clone().addScaledVector(u, -0.017), u, 0.0447), [0.08, 0.05, 0.42], { noLabel: true });
  pt(6, collierT(c2.clone().addScaledVector(u, 0.017), u, 0.0447), [0.2, -0.03, 0.42], { noLabel: true });
  pt(5, coudeAir(c2.toArray(), L, [ADM.x, ADM.y, ADM.z + 0.042], ens), [0.22, -0.1, 0.34], { noLabel: true });
  // manchon de l'entrée d'admission : le second tube de 3 po, un collier de chaque côté
  pt(6, collierT([ADM.x, ADM.y, ADM.z + 0.058], [0, 0, 1], 0.0447), [0.22, -0.1, 0.22], { noLabel: true });
  pt(9, tb([ADM.x, ADM.y, ADM.z - 0.0005], [0, 0, 1], 0.0762), [0.22, -0.1, 0.16], { noLabel: true });
  pt(6, G(collierT([ADM.x, ADM.y, ADM.z + 0.012], [0, 0, 1], 0.0447), T(S.shell(0.0444, e, 0.034, 'rubber', { axis: 'z' }), [ADM.x, ADM.y, ADM.z + 0.012])), [0.22, -0.1, 0.06], { noLabel: true });
  return { view: { dir: [1, 0.5, 0.9], prises: { entreeAir: prise([0, y + 0.2505, zh], [0, -1, 0]), sortieAir: prise([ADM.x, ADM.y, ADM.z], [0, 0, -1]) } } };
};
