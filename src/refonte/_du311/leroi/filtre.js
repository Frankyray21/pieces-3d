// P306 (= P458) : trousse de filtre à huile. Origine : axe du vilebrequin, comme P296 (bloc devant, à droite du cylindre du milieu).
// Hors du compresseur, le couvercle d'entrée d'huile (4) et son joint (10) sont montrés près du bloc.
import { prise } from '../../_commun/raccords.js';
import { bague, conge, pliage } from '../outils.js';
import { S, G, F, M, T0, fondre, tole, memo, poseur, surAxe, visH, BLANC } from './commun.js';
import { entreeHuile, jointEntree, PRISES_HUILE } from './pompe.js';

const X0 = 0.0585, X1 = 0.148, Y0 = 0.254, Y1 = 0.333, Z0 = 0.1247, Z1 = 0.2156, CX = 0.103, CZ = 0.1715;
export const PORTS = {
  arrivee: { p: [0.1095, Y1, 0.1905], d: [0, 1, 0] }, depart: { p: [0.1095, Y1, 0.1535], d: [0, 1, 0] },
  controle: { p: [X0, 0.295, 0.1555], d: [-1, 0, 0] }, indicateur: { p: [X0, 0.295, 0.1925], d: [-1, 0, 0] },
  retenue: { p: [X1, 0.293, 0.1715], d: [1, 0, 0] }, avant: { p: [0.111, 0.293, Z1], d: [0, 0, 1] },
  petit1: { p: [0.073, Y1, 0.1535], d: [0, 1, 0] }, petit2: { p: [0.073, Y1, 0.1905], d: [0, 1, 0] },
};
export const bloc = (e) => memo(`blocF${e}`, () => {
  const o = [S.box(X1 - X0, Y1 - Y0, Z1 - Z0, 'castAlu', { r: 0.0016, pos: [(X0 + X1) / 2, (Y0 + Y1) / 2, (Z0 + Z1) / 2] })];
  if (!e) for (const [k, q] of Object.entries(PORTS)) { const r = k.startsWith('petit') ? 0.006 : 0.0105; o.push(surAxe(fondre(S.lathe([[r * 0.8, 0.0003], [r * 1.35, 0.0003]], 'steel', { seg: 28 }), S.cyl(r * 0.85, 0.0004, 'black', { seg: 22, pos: [0, 0.0003, 0] })), q.p, q.d)); }
  return o;
});
export const mamelon = () => S.lathe([[0.0085, 0.232], [0.0118, 0.232], [0.0122, 0.234], [0.0122, 0.262], [0.0085, 0.262], [0.0085, 0.232]], 'zinc', { seg: 28, pos: [CX, 0, CZ] });
export const cartouche = (e) => {
  const g = memo(`cart${e}`, () => [
    S.lathe([[0, 0.1305], [0.030, 0.1305], [0.0375, 0.1325], [0.0408, 0.138], [0.0408, 0.2425], [0.0425, 0.2435], [0.0425, 0.2475], [0.04, 0.2495], [0.0365, 0.2495], [0.036, 0.247], [0.0135, 0.246], [0.0135, 0.24]], BLANC, { seg: e ? 28 : 72, pos: [CX, 0, CZ] }),
    bague(0.0352, 0.0305, 0.2475, 0.2537, M.joint, 'y', [CX, 0, CZ], e ? 24 : 48)]);
  if (!e) {
    // bande imprimée neutre du boîtier (traits seulement : la marque n'est pas lisible au manuel)
    const n = 14; for (let i = 0; i < n; i++) { const a = 0.55 + (i / (n - 1)) * 0.95; g.add(S.at(S.box(0.0003, 0.001, 0.0031, 'grey'), [CX + Math.cos(a) * 0.0409, 0.196, CZ + Math.sin(a) * 0.0409], [0, -a, 0]), S.at(S.box(0.0003, i % 3 ? 0.0015 : 0.0006, 0.0024, 'grey'), [CX + Math.cos(a) * 0.0409, 0.187, CZ + Math.sin(a) * 0.0409], [0, -a, 0])); }
  }
  return g;
};
export const console_ = (e) => memo(`consoleF${e}`, () => [
  // équerre : pied sur le dessus du carter (deux vis), voile derrière le bloc avec gousset
  tole('x', pliage([[-0.056, T0 + 0.004], [Z0 - 0.0042, T0 + 0.004], [Z0 - 0.0042, Y1 - 0.001]], 0.008, 0.012), 0.1225, 0.046, F()),
  tole('z', conge([[0.0995, T0 + 0.012], [0.1455, T0 + 0.012], [0.1475, 0.245], [0.1475, Y1 - 0.001], [X0 + 0.001, Y1 - 0.001], [X0 + 0.001, 0.262]], 0.006, 3), Z0 - 0.0042, 0.0079, F()),
  ...[-0.044, 0.044].map((z) => S.at(visH(0.0095, 0.02, F()), [0.124, T0 + 0.0082, z])), ...(e ? [] : [[0.075, 0.313], [0.132, 0.313]].map(([x, y]) => surAxe(visH(0.0079, 0.02), [x, y, Z0 - 0.0082], [0, 0, -1])))]);
/** Bouchon à six pans noyé, raccord (CP48007) du devant. */
export const raccordAvant = () => surAxe(memo('racAv', () => [S.lathe([[0, 0], [0.0135, 0], [0.0135, 0.002], [0.011, 0.002]], 'zinc', { seg: 24 }), S.nut(0.0205, 0.008, 'zinc', { pos: [0, 0.006, 0] }), S.lathe([[0.0085, 0.01], [0.0085, 0.013], [0.007, 0.014], [0.0045, 0.014], [0.0045, 0.009], [0, 0.009]], 'zinc', { seg: 24 })]), PORTS.avant.p, PORTS.avant.d);
export const indicateur = () => surAxe(memo('indic', () => [S.nut(0.0254, 0.009, 'brass', { pos: [0, 0.0045, 0] }), S.lathe([[0, 0.009], [0.0115, 0.009], [0.0115, 0.022], [0.0105, 0.0235], [0, 0.0235]], 'castAlu', { seg: 28 }), S.lathe([[0, 0.0235], [0.0062, 0.0235], [0.0062, 0.0285], [0.0045, 0.03], [0, 0.0302]], M.rouge, { seg: 22 })]), PORTS.indicateur.p, PORTS.indicateur.d);
const controle = () => surAxe(memo('ctrl', () => [S.nut(0.0254, 0.010, 'zinc', { pos: [0, 0.005, 0] }), S.lathe([[0, 0.01], [0.0098, 0.01], [0.0098, 0.024], [0.009, 0.0255], [0, 0.0255]], 'zinc', { seg: 28 }), S.nut(0.0143, 0.005, 'zinc', { pos: [0, 0.028, 0] }), S.lathe([[0, 0.0305], [0.004, 0.0305], [0.004, 0.0385], [0.0033, 0.0395], [0, 0.0395]], 'zinc', { seg: 18 })]), PORTS.controle.p, PORTS.controle.d);
const retenue = () => surAxe(memo('reten', () => [S.nut(0.0286, 0.010, 'zinc', { pos: [0, 0.005, 0] }), S.lathe([[0, 0.01], [0.0115, 0.01], [0.0115, 0.0145], [0.0105, 0.0155], [0.0052, 0.0155], [0.0052, 0.012], [0, 0.012]], 'zinc', { seg: 28 })]), PORTS.retenue.p, PORTS.retenue.d);

export function P306(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts), DC = opts.monte ? [0, 0, 0] : [0.02, 0.19, 0.17], q = (o) => S.at(G(o), DC);
  p('12', () => console_(e), [0, 0, -0.12]); p('1', () => bloc(e), [0, 0, 0]);
  p('2', mamelon, [0, -0.05, 0]); p('9', () => cartouche(e), [0, -0.14, 0]);
  p('4', () => q(entreeHuile()), [0.12, 0, 0]); p('10', () => q(jointEntree()), [0.07, 0, 0]);
  p('6', controle(), [-0.08, 0, 0]); p('7', retenue(), [0.07, 0.05, 0]);
  p('8', indicateur, [-0.08, 0, 0.02]); p('11', raccordAvant, [0, 0, 0.08]);
  const P = PRISES_HUILE.entree;
  return { view: { prises: { arriveeHuile: prise(PORTS.arrivee.p, [0, 1, 0]), departHuile: prise(PORTS.depart.p, [0, 1, 0]), entreeHuile: prise(P.p.map((v, i) => v + DC[i]), P.d) } } };
}
