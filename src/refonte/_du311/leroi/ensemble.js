// P288 (= P440) compresseur nu et P282 (= P434) compresseur avec volant, filtre et remplissage ; P410 outillage des clapets.
// Origine : axe du vilebrequin, x = 0 dans le plan du cylindre du milieu (milieu du carter à 5 mm près). Volant à −X, pompe à +X.
import { prise, prisePosee, brancher } from '../../_commun/raccords.js';
import { conge } from '../outils.js';
import { S, PI, G, F, T0, DECK, POSES, COURSE2, fondre, tole, memo, poseur, visH, surAxe, surCyl, versCyl, rond, m4p, dirCyl } from './commun.js';
import { jointCylindre } from './cylindre.js';
import { pieces, jointCulasse, brideAsp, brideRef, FA, FR, YP, TROUS_ASP, TROUS_REF } from './culasse.js';
import { volant, boutArbre, piston, axePiston, baguePiston, segments, coussinet, freinPied, angleBielle } from './embiellage.js';
import { carter, jointBoitier, bagueJoint } from './carter.js';
import { cale, entreeHuile, jointEntree, PRISES_HUILE } from './pompe.js';
import { jointPlatine } from './remplissage.js';
import { bloc, mamelon, cartouche, console_, raccordAvant, indicateur, PORTS } from './filtre.js';

const dz = (i) => COURSE2 * Math.sin(POSES[i].a);
/** Pose de l'embiellage i : maneton en haut (cylindre du milieu au point mort haut). */
const surBielle = (o, i) => { const g = G(o); g.position.set(POSES[i].x, COURSE2, 0); g.rotation.x = POSES[i].a; return g; };
const TROIS = [0, 1, 2];
const J_CUL = ['16', '18', '19', '32', '35', '36', '37'];

export const P288 = (id) => (api, opts = {}) => {
  const e = !!opts.ensemble, p = poseur(api, opts), h = opts.horsDe || {}, sub = (s, o = {}) => api.sub(id(s), { ensemble: e, ...o, hors: [...(o.hors || []), ...(h[s] || [])] });
  // trousse de joints (4) : les joints de cylindre, de culasse et de boîtier, repris de leurs feuilles
  p('3', sub('P296', { hors: opts.horsDe ? [] : ['26'] }), [0, 0, 0]);
  p('5', sub('P298', { sansVolant: true }), [-0.55, 0, 0]);
  p('7', sub('P302'), [0.22, 0, 0]);
  p('2', sub('P294'), [0.44, 0, 0]);
  p('6', G(TROIS.map((i) => surCyl(sub('P300', { hors: ['3'] }), i, T0))), [0, 0.42, 0]);
  if (!e) p('8', G(TROIS.map((i) => surBielle(sub('P304', { dz: dz(i) }), i))), [0, 0.02, 0.75]);
  p('1', G(TROIS.map((i) => surCyl(sub('P290', { hors: ['37'] }), i, DECK))), [0, 0.68, 0]);
  if (!e && !opts.horsDe) p('4', G(TROIS.map((i) => [surCyl(jointCylindre(), i, T0), surCyl(jointCulasse(), i, DECK)]).flat(), jointBoitier()), [0, 0.34, 0]);
  return { view: { prises: prisesCompresseur(!!opts.horsDe) } };
};
export function prisesCompresseur(nu) {
  const P = {}, noms = ['milieu', 'droite', 'gauche'];
  TROIS.forEach((i) => {
    const X = m4p([POSES[i].x, ...dirCyl(i).slice(1).map((v) => v * DECK)], POSES[i].a);
    P[`aspiration_${noms[i]}`] = prisePosee(prise([FA, YP, 0], [-1, 0, 0]), X); P[`refoulement_${noms[i]}`] = prisePosee(prise([FR, YP, 0], [1, 0, 0]), X);
    P[`decharge_${noms[i]}`] = prisePosee(prise([-0.0345, 0.1085, 0], [0, 1, 0]), X);
  });
  P.entreeHuile = prise(PRISES_HUILE.entree.p, [1, 0, 0]); P.refoulementHuile = prise(PRISES_HUILE.refoulement.p, [1, 0, 0]);
  P.vidange = prise([0.1545, -0.156, 0], [1, 0, 0]); P.niveau = prise([0.088, -0.102, 0.1635], [0, 0, 1]);
  if (!nu) P.reniflard = prise([-0.098, 0.3732, -0.150], [0, 1, 0]);
  return P;
}
/** Plaque d'expédition d'une bride de culasse, avec ses vis. */
const plaqueExp = (asp) => memo(`plExp${asp}`, () => {
  const x = asp ? FA - 0.0025 : FR + 0.0025, s = asp ? -1 : 1, b = asp ? brideAsp() : brideRef(), t = asp ? TROUS_ASP : TROUS_REF;
  return [tole('x', b, x, 0.0042, 'galva'), t.map(([z, y]) => surAxe(visH(0.0079, 0.016), [x + s * 0.0021, YP + y, z], [s, 0, 0]))].flat();
});
const bouchon = (q) => surAxe(memo('bouP', () => [S.lathe([[0, -0.006], [0.0066, -0.006], [0.0066, 0.0006], [0.0085, 0.0006], [0.0085, 0.006], [0.0078, 0.0068], [0.0042, 0.0068], [0.0042, 0.002], [0, 0.002]], 'zinc', { seg: 24 })]), q.p, q.d);
const soupape = (q) => surAxe(memo('soupS', () => [S.lathe([[0, -0.004], [0.0066, -0.004], [0.0066, 0.002], [0, 0.002]], 'brass', { seg: 20 }), S.nut(0.0159, 0.008, 'brass', { pos: [0, 0.006, 0] }), S.lathe([[0, 0.01], [0.0074, 0.01], [0.0074, 0.021], [0.0062, 0.0225], [0.0045, 0.0225], [0.0045, 0.027], [0, 0.027]], 'brass', { seg: 24 }), S.lathe([[0, 0.027], [0.0055, 0.0275], [0.0055, 0.031], [0, 0.0315]], 'zinc', { seg: 18 }), ...[0, 1, 2, 3].map((i) => S.at(S.cyl(0.0015, 0.0152, 'black', { axis: 'x', seg: 10 }), [0, 0.0165, 0], [0, (i * PI) / 4, 0]))]), q.p, q.d);
/** Rallonge de tuyauterie : mamelon fileté le long de l'orifice (éloigne le coude du boyau). */
const HUILE_R = 0.011;
const flexibles = () => {
  const B = PRISES_HUILE, dep = prise(PORTS.depart.p, PORTS.depart.d), arr = prise(PORTS.arrivee.p, PORTS.arrivee.d);
  const bloc3 = [[-0.14, 0.158, -0.17, 0.14, -0.14, 0.14], [0.14, 0.172, -0.13, 0.13, -0.13, 0.13]];
  const o = { sol: null, mou: 1.02, tours: 200, pas: 0.026, boites: bloc3, courbe: 10 };
  // photo de P306 : du bloc, les deux boyaux partent vers l'avant, descendent devant le palier, font une boucle vers le bas
  // (l'une dans l'autre, sans se croiser) et remontent droit dans les coudes du couvercle
  const f = (A, C, z, x, zd, y, nom) => { const zm = (z + zd) / 2, r = (zd - z) / 2; return brancher(A, C, HUILE_R, { ...o, versA: [1, 0, 0], versB: [0, -1, 0], via: [[0.253, 0.370, A.p.z], [0.274, 0.325, A.p.z], [0.272, 0.23, A.p.z], [x + 0.008, 0.10, (A.p.z + zd) / 2], [x, y + 0.03, zd], [x, y - r * 0.7, zm + r * 0.7], [x, y - r, zm], [x, y - r * 0.7, zm - r * 0.7], [x, y + 0.004, z]], circuit: nom }); };
  return G(f(arr, prise(B.refoulement.p, [1, 0, 0]), B.refoulement.p[2], 0.238, 0.165, -0.055, ['huile-pression', 'Huile sous pression vers le filtre', 'Pompe à huile du compresseur', 'Bloc du filtre']),
    f(dep, prise(B.entree.p, [1, 0, 0]), 0, 0.250, 0.125, -0.055, ['huile-filtree', 'Huile filtrée vers le vilebrequin', 'Bloc du filtre', "Couvercle d'entrée d'huile"]));
};

export const P282 = (id) => (api, opts = {}) => {
  const e = !!opts.ensemble, p = poseur(api, opts), b = boutArbre;
  // le compresseur nu (11) laisse à cette liste les pièces qu'elle nomme elle-même
  p('11', api.sub(id('P288'), { ensemble: e, horsDe: { P290: J_CUL, P294: ['2'], P296: ['1', '2', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '26'], P302: ['2', '3', '4', '8', '9'], P304: ['1', '2', '3', '8', '9', '10'] } }), [0, 0, 0]);
  p('7', carter(e, true), [0, -0.32, 0]);
  p('3', api.sub(id('P286'), { ensemble: e, hors: ['3'] }), [-0.05, 0.05, -0.32]);
  p('33', api.sub(id('P306'), { ensemble: e, monte: true, hors: ['1', '2', '4', '8', '9', '10', '11', '12'] }), [0, 0.32, 0.36]);
  p('1', console_(e), [0, 0.22, 0.10]); p('4', bloc(e), [0, 0.32, 0.30]); p('35', cartouche(e), [0, 0.12, 0.30]);
  p('34', indicateur(), [-0.07, 0.32, 0.30]); p('37', raccordAvant(), [0, 0.32, 0.36]);
  p('6', entreeHuile(), [0.30, 0, 0]);
  p('9', volant(e), [-0.36, 0, 0]);
  p('20', b.rondelle(), [-0.47, 0, 0]); p('21', b.frein(), [-0.50, 0, 0]); p('22', b.vis(), [-0.54, 0, 0]);
  p('10', soupape(PORTS.petit1), [0, 0.38, 0.30]);
  p('38', bouchon(PORTS.petit2), [0, 0.38, 0.33]);
  p('41', flexibles(), [0.34, 0.10, 0.10]);
  if (e) return { view: { prises: prises282() } };
  p('42', b.vis(), [-0.65, 0, 0]); p('43', b.frein(), [-0.60, 0, 0]); p('19', b.clavette(), [-0.30, 0.09, 0]);
  p('5', mamelon(), [0, 0.24, 0.30]); p('36', jointEntree(), [0.25, 0, 0]);
  p('8', bagueJoint(), [-0.24, 0, 0]); p('32', jointBoitier(), [-0.14, 0, 0]); p('31', jointPlatine(), [0, 0.05, -0.16]);
  TROIS.forEach((i) => {
    const D = (d, x = 0) => { const v = versCyl(i, d); return [x, v[1], v[2]]; }, H = (o) => surCyl(o, i, DECK);
    const an = angleBielle(dz(i)), PB = (o) => S.at(G(o), [0, an.h, dz(i)]), BI = (o) => { const g = G(o); g.rotation.x = an.rot; return g; };
    p('2', surBielle(fondre(PB(piston()), PB(axePiston()), [1, -1].map((s) => PB(baguePiston(s)))), i), D(0.36, 0.10), i);
    p('23', surBielle(BI(freinPied()), i), D(0.02, 0.12), i); p('25', surBielle(BI(coussinet()), i), D(0.05, 0.2), i);
    p('12', surCyl(jointCylindre(), i, T0), D(0.10), i); p('18', H(jointCulasse()), D(0.20), i);
    p('13', H(pieces[18]()), D(0.34, -0.02), i); p('14', H(pieces[19](0)), D(0.32, -0.02), i * 2); p('14', H(pieces[19](1)), D(0.36, -0.02), i * 2 + 1);
    p('15', H(pieces[16]()), D(0.27, -0.02), i * 2); p('15', H(pieces[32]()), D(0.27, 0.02), i * 2 + 1);
    p('16', H(pieces[35]()), D(0.42, -0.02), i * 2); p('16', H(pieces[35](true)), D(0.42, 0.02), i * 2 + 1);
    p('17', H(pieces[36]()), D(0.40, 0.02), i);
    ['26', '27', '28'].forEach((r, k) => p(r, cale(2 - k).translateX(i * 0.00012), [0.16 + k * 0.03 + i * 0.008, 0, 0], i));
    p('39', H(plaqueExp(true)), D(0.0, -0.14), i); p('40', H(plaqueExp(false)), D(0.0, 0.14), i);
  });
  p('24', G(TROIS.map((i) => { const an = angleBielle(dz(i)); return surBielle(S.at(G(segments()), [0, an.h, dz(i)]), i); })), [0.10, 0.5, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2, u = [Math.sin(a), Math.cos(a)], t = (o) => S.at(G(o), [0, 0, 0], [-a, 0, 0]);
    p('29', t(S.box(0.0138, 0.0042, 0.0085, 'darkSteel', { r: 0.0008, pos: [0.1522, 0, 0.0305] })), [0.26, u[0] * 0.06, u[1] * 0.06], i);
    p('30', t(S.spring(0.0014, 0.00035, 0.005, 5, 'steel', { axis: 'z', pos: [0.1522, 0, 0.0238] })), [0.26, u[0] * 0.035, u[1] * 0.035], i);
  }
  return { view: { prises: prises282() } };
};
function prises282() {
  const P = prisesCompresseur(true); delete P.entreeHuile; delete P.refoulementHuile;
  P.remplissage = prise([-0.098, 0.4136, -0.505], [0, 1, 0]); P.poulie = prise([-0.271, 0, 0], [-1, 0, 0]);
  return P;
}

/** P410 : clés des couvercles de clapets. Sans illustration au manuel : forme déduite des créneaux des fourreaux (P290). */
export function P410(api) {
  const cle = (asp) => memo(`cle${asp}`, () => {
    const n = 4, w = []; for (let i = 0; i < n; i++) w.push({ a: (i / n) * 2 * PI, w: 1.12, y0: -0.001, y1: 0.011 });
    const L = asp ? 0.085 : 0.062;
    return [S.slotted(0.0281, 0.0222, 0, L - 0.006, w, 'blackOxide', { seg: 64 }), S.lathe([[0, L - 0.007], [0.0281, L - 0.007], [0.0281, L - 0.0015], [0.0266, L], [0, L]], 'blackOxide', { seg: 56 }), tole('y', rond(0.0246, 6), L + 0.0085, 0.017, 'blackOxide', [conge([[-0.0064, -0.0064], [0.0064, -0.0064], [0.0064, 0.0064], [-0.0064, 0.0064]], 0.0008, 2)]), S.box(0.0126, 0.0006, 0.0126, 'black', { pos: [0, L + 0.0012, 0] })];
  });
  api.part('1', S.at(cle(false), [-0.055, 0, 0]), [-0.05, 0, 0]); api.part('2', S.at(cle(true), [0.055, 0, 0]), [0.05, 0, 0]);
  return { view: {} };
}
