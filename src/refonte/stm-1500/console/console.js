// Console de commande UM-051-FMC-036 : tôlerie (page 4.2, P078) et composants hydrauliques (page 4.3, P079). Cotes hors tout
// 791 × 778 × 1 496 mm (page 4.1) ; le reste relevé à l'échelle sur la vue de face et la vue de côté 4.1. Commandes vers +Z.
// L'arrière de P078 suit les photos de vraies consoles (plaques crème, neuf traversées, boîte de jonction dehors).
import * as S from '../../../viewer/shapes.js';
import {
  PI, nez, capuchon, fondre, pose, base, vers, six, droit, coude, bouchon, orifice, cartouche, encre, txt, rond, cadre, fleche, sigle, plaque, arrondi, conges, boulon,
  rondelle, repete, coupleur, vanneBkh, manette, visCreuse, rNpt, ALU, TOLE, BLOC, BLOC_ALU, BLOC_BLEU, POMPE, BOITE, LAITON, CREME, VOYANT,
} from './outils.js';
import { uni, blocSecurite, sds150, sd25, blocSynchro, swh, blocEau, blocAvance } from './blocs.js';
import { boiteConsole, cableCoffret } from './securite.js';
const { at, box, cyl, lathe, extrude, group, ring } = S;

const XB = 0.355, ZA = 0.39, ZR = -0.383, ZH = 0.183, YP = 0.66, YH = 0.865, YT = 1.217, E = 0.006;
const INOX = 0xc3c4c4; // fond des plaques gravées du devant
const PLI = [0, YP, ZA], INC = [-PI / 4, 0, 0]; // repère de la pente : X, montée le long de la pente, Z normale
const pente = (o) => at(group(o), PLI, INC);
const v = (y) => (y - YP) * Math.SQRT2; // hauteur vue de face → distance le long de la pente
const devant = (pts, e, m, z, holes = []) => at(extrude(pts, e, m, { holes }), [0, 0, z]);
const flanc = (pts, e, m, x, holes = []) => at(extrude(pts.map(([z, y]) => [-z, y]), e, m, { holes: holes.map((h) => (Array.isArray(h[0]) ? h.map(([z, y]) => [-z, y]) : [-h[0], h[1], h[2]])) }), [x, 0, 0], [0, PI / 2, 0]);
const cone = (x0, y0, x1, y1, r = 0.02) => arrondi(x0, y0, x1, y1, r, 4);

// ------------------------------------------------------------------ bâti soudé en tôle d'aluminium (sans repère au manuel)
const PROFIL = (d = 0, bas = 0) => conges([[ZR + d, bas], [ZA - d, bas], [ZA - d, YP - d * 0.41], [ZH - d, YH - d * 0.41], [ZH - d, YT - d, 0.075], [ZR + d, YT - d]], 0.0001, 6);
function bati() {
  const g = [], t = [];
  for (const s of [-1, 1]) {
    const hautF = conges([[-0.335, 0.885], [0.125, 0.885], [0.125, 1.155], [-0.335, 1.155]], 0.035);
    const basF = conges([[-0.335, 0.075], [0.345, 0.075], [0.345, 0.63], [0.2, 0.775], [-0.335, 0.775]], 0.04);
    g.push(flanc(PROFIL(), E, ALU, s * XB, [hautF, basF]));
    // Écharpe de la fenêtre haute, oreilles de levage, bouts des barres du bas.
    g.push(flanc([[0.125, 0.96], [0.125, 0.915], [-0.06, 0.885], [-0.12, 0.885]], E, ALU, s * XB));
    for (const z of [0.055, -0.275]) g.push(flanc(conges([[z - 0.092, YT - 0.03], [z + 0.092, YT - 0.03], [z + 0.092, YT, 0.01], [z + 0.045, 1.318, 0.05], [z - 0.045, 1.318, 0.05], [z - 0.092, YT, 0.01]], 0, 7), 0.009, ALU, s * 0.345, [[z, 1.24, 0.032]]));
    for (const z of [0.365, -0.365]) g.push(at(cyl(0.0145, 0.012, 'zinc', { axis: 'x', seg: 6 }), [s * 0.351, 0.024, z]), at(cyl(0.0185, 0.03, ALU, { axis: 'x' }), [s * 0.337, 0.024, z]));
  }
  // Devant, partie basse : pieds en arche, fenêtre du bloc synchro, grande fenêtre du panneau 710P, passages.
  const arche = (a, b) => { const r = 0.05, h = 0.074, p = [[a, 0]]; for (let i = 0; i <= 8; i++) { const t = (i / 8) * PI / 2; p.push([a + r - r * Math.cos(t), h - r + r * Math.sin(t)]); } for (let i = 8; i >= 0; i--) { const t = (i / 8) * PI / 2; p.push([b - r + r * Math.cos(t), h - r + r * Math.sin(t)]); } return [...p, [b, 0]]; };
  const pieds = [[-0.352, 0], ...arche(-0.28, -0.1), ...arche(0, 0.28), [0.352, 0], [0.352, 0.51], [-0.352, 0.51]];
  g.push(devant(pieds, E, ALU, ZA - E / 2, [cone(-0.318, 0.2, -0.075, 0.425, 0.004), cone(0.018, 0.185, 0.33, 0.402, 0.012), [0.033, 0.457, 0.022], [0.207, 0.125, 0.023], [-0.242, 0.46, 0.011], [0.242, 0.46, 0.011], [-0.02, 0.3, 0.016]]));
  // Montants du devant et de la pente : deux rives, une barre médiane, traverses.
  for (const [a, b] of [[-0.352, -0.318], [-0.085, -0.035], [0.318, 0.352]]) {
    g.push(devant(arrondi(a, 0.5, b, YP + 0.002, 0), E, ALU, ZA - E / 2));
    g.push(pente(at(extrude(arrondi(a, 0, b, 0.29, 0), E, ALU), [0, 0, -E / 2])));
  }
  g.push(pente(at(extrude(arrondi(-0.352, 0.245, 0.352, 0.291, 0), E, ALU, { holes: [cone(-0.245, 0.2455, -0.145, 0.289, 0.004)] }), [0, 0, -E / 2])));
  // Pattes à trous oblongs qui retiennent les deux distributeurs.
  for (const [x, y, s] of [[-0.302, 0.78, 1], [-0.302, 0.7, 1], [-0.115, 0.74, -1], [-0.115, 0.685, -1], [-0.018, 0.78, 1], [-0.018, 0.7, 1], [0.255, 0.74, -1], [0.255, 0.685, -1]])
    g.push(pente(at(extrude(arrondi(-0.042, -0.02, 0.042, 0.02, 0.016), E, ALU, { holes: [arrondi(s * 0.014 - 0.014, -0.006, s * 0.014 + 0.014, 0.006, 0.0058)] }), [x, v(y), -E * 1.5]), at(S.bolt(0.009, 0, 'zinc', { axis: 'z', washer: true }), [x + s * 0.014, v(y), -E])));
  // Plaque du haut : échancrure du bloc bleu, perçages des commandes.
  const haut = conges([[-0.352, 0.862], [0.352, 0.862], [0.352, 1.115], [0.008, 1.115], [0.008, 1.108], [-0.14, 1.108], [-0.14, 0.94, 0.004], [-0.28, 0.94, 0.004], [-0.28, 1.112], [-0.352, 1.112]], 0.004, 3);
  g.push(devant(haut, E, ALU, ZH - E / 2, [...BOUTONS.map(([x, y]) => [x, y, 0.014]), [0.233, 0.93, 0.023], [0.086, 1.083, 0.008], [0.243, 1.083, 0.008]]));
  // Dessus : cadre à quatre fenêtres et retour avant.
  t.push(extrude(arrondi(-0.352, ZR, 0.352, 0.1, 0.004), E, ALU, { holes: [cone(-0.3, -0.34, -0.03, -0.14), cone(0.03, -0.34, 0.3, -0.14), cone(-0.3, -0.09, -0.03, 0.06), cone(0.03, -0.09, 0.3, 0.06)] }));
  // Plancher : cadre du bas à trois jours, au ras du sol.
  g.push(at(t[0], [0, YT - E / 2, 0], [PI / 2, 0, 0]));
  g.push(at(extrude(arrondi(-0.352, ZR, 0.352, ZA - 0.005, 0.004), E, ALU, { holes: [cone(-0.29, -0.33, -0.03, 0.0, 0.03), cone(0.03, -0.33, 0.29, 0.0, 0.03), cone(-0.29, 0.06, 0.29, 0.33, 0.03)] }), [0, 0.012, 0], [PI / 2, 0, 0]));
  // Derrière : deux montants, traverses, plaque du bas percée.
  g.push(devant(arrondi(-0.352, 0.035, 0.352, YT - 0.004, 0.004), E, ALU, ZR + E / 2, [cone(-0.29, 0.86, 0.29, 1.15, 0.03), cone(-0.29, 0.47, 0.29, 0.8, 0.03), cone(-0.29, 0.07, 0.29, 0.13, 0.02), ...RACCORDS.map(([, x, y, n]) => [x, y, n * 0.00125 + 0.004])]));
  // Tablettes : bloc de sécurité, bloc de retour, distributeurs, supports des blocs.
  const eq = (o, x, y, z) => at(o, [x, y, z]);
  g.push(box(0.215, E, 0.2, ALU, { pos: [0.243, 0.397, -0.275] }), eq(flanc([[-0.375, 0.394], [-0.175, 0.394], [-0.375, 0.29]], E, ALU, 0), 0.34, 0, 0));
  g.push(box(0.09, E, 0.3, ALU, { pos: [0.205, 0.232, -0.15] }), box(E, 0.22, 0.1, ALU, { pos: [0.205, 0.12, -0.15] }));
  g.push(box(0.2, E, 0.26, ALU, { pos: [0.175, 0.197, 0.2175] }), box(E, 0.185, 0.2, ALU, { pos: [0.12, 0.105, 0.2175] }));
  g.push(box(0.22, E, 0.11, ALU, { pos: [-0.2165, 0.2, 0.3] }));
  for (const [x0, x1, z] of [[-0.335, -0.09, 0.225], [-0.05, 0.335, 0.195]]) g.push(box(x1 - x0, 0.035, E, ALU, { pos: [(x0 + x1) / 2, 0.555, z] }));
  g.push(box(0.05, E, 0.44, ALU, { pos: [-0.03, 0.77, -0.1] }), box(0.24, 0.045, E, ALU, { pos: [-0.215, 0.93, -0.115] }));
  return fondre(g);
}

// ------------------------------------------------------------------ plaques gravées du devant (page 4.5, textes du manuel)
const BOUTONS = [[-0.025, 0.985], [0.1, 0.995], [0.205, 0.995], [0.325, 0.995], [0.297, 0.905]];
const T = (x, s, X, Y, h, o) => txt(x, s, X, Y, h, o);
/** Plaque décalée : contour en coordonnées de face (x, y en m). Le dessin reçoit X(x), Y(y) en mm. */
const etiquette = (cle, pts, dessin, o = {}) => {
  const x0 = Math.min(...pts.map((p) => p[0])), y1 = Math.max(...pts.map((p) => p[1]));
  const X = (x) => (x - x0) * 1000, Y = (y) => (y1 - y) * 1000;
  return plaque(cle, pts, 0.0013, o.fond ?? INOX, (c) => dessin(c, X, Y), { metal: 0.15, rough: 0.62, px: 3.2, ...o });
};
const chiffres = (c, X, Y, x, y) => { fleche(c, X(x) - 12, Y(y) + 30, X(x) + 12, Y(y) + 30, 0.7); };
const plaquesHaut = () => repete('plaquesHaut', () => at(group(
  etiquette('CA1', [[-0.347, 0.87], [0.03, 0.87], [0.03, 0.953], [-0.052, 0.953], [-0.052, 1.043], [-0.08, 1.043], [-0.08, 1.106], [-0.139, 1.106], [-0.139, 0.938], [-0.281, 0.938], [-0.281, 1.106], [-0.347, 1.106]], (c, X, Y) => {
    T(c, 'WATER\nPUMP', X(-0.314), Y(1.085), 11); T(c, 'PRESSURE', X(-0.314), Y(1.045), 7); T(c, 'SPEED', X(-0.314), Y(1.0), 7); fleche(c, X(-0.334), Y(1.02), X(-0.294), Y(1.02), 0.9);
    T(c, 'MUD\nMIXER', X(-0.11), Y(1.083), 10); T(c, 'SPEED', X(-0.11), Y(1.045), 7); fleche(c, X(-0.13), Y(1.03), X(-0.09), Y(1.03), 0.9);
    T(c, 'WATER PUMP  /  MUD MIXER', X(-0.225), Y(0.917), 11); T(c, 'CONTROL', X(-0.225), Y(0.898), 8, { gras: false }); sigle(c, X(-0.1), Y(0.965), 20); T(c, 'STM-1500', X(-0.1), Y(0.94), 8); T(c, 'ROTATION\nSPEED', X(-0.01), Y(0.925), 9); cadre(c, X(-0.049), Y(0.945), 74, 66, 0.6);
  }, { rivets: [[-0.33, 1.095], [-0.33, 0.96], [-0.335, 0.88], [-0.15, 0.88], [0.018, 0.88], [0.018, 0.942], [-0.092, 1.095], [-0.064, 1.02]] }),
  etiquette('CA13', arrondi(-0.076, 1.046, 0.003, 1.104, 0.002), (c, X, Y) => T(c, 'WATER\nPRESSURE\nGAGE', X(-0.036), Y(1.09), 10), { rivets: [[-0.066, 1.056], [-0.008, 1.096]] }),
  etiquette('CA2', [[0.01, 0.957], [0.176, 0.957], [0.176, 0.87], [0.35, 0.87], [0.35, 1.111], [0.01, 1.111]], (c, X, Y) => {
    for (const [x, y, a] of [[0.1, 0.995, 'SCREW ROD'], [0.205, 0.995, 'TORQUE\nROTATION'], [0.31, 0.995, 'PRESSURE\nFAST FEED']]) { T(c, a, X(x), Y(y) - 47, 9); chiffres(c, X, Y, x, y); }
    T(c, 'LOW FEED', X(0.208), Y(0.895), 9); fleche(c, X(0.238), Y(0.895), X(0.262), Y(0.895), 0.9, false);
    ['PRESSURE', 'ROTATION', 'SCREW ROD', 'FEED'].forEach((s, i) => T(c, s, X(0.04 + i * 0.0825), Y(1.104), 7));
    c.strokeStyle = '#17181a'; c.lineWidth = 0.6; for (const x of [0.153, 0.257]) { c.beginPath(); c.moveTo(X(x), Y(1.09)); c.lineTo(X(x), Y(0.965)); c.stroke(); }
  }, { trous: BOUTONS.slice(1).map(([x, y]) => [x, y, 0.0235]), rivets: [[0.024, 1.1], [0.024, 0.968], [0.164, 0.968], [0.188, 0.88], [0.34, 0.88], [0.34, 1.1], [0.153, 1.1], [0.257, 1.1]] }),
), [0, 0, ZH]));
const plaquesPente = () => group(
  etiquette('CA3', arrondi(-0.344, v(0.69), 0.006, v(0.783), 0.003), (c, X, Y) => {
    const h = 131; sigle(c, 34, 48, 26); T(c, 'STM-1500', 34, 78, 9);
    [['WIRE LINE', 0.265], ['CLAMP', 0.215], ['CHUCK', 0.163]].forEach(([s, x], i) => { const X0 = X(-x); cadre(c, X0 - 22, 10, 44, h - 20, 0.7); T(c, s, X0, 20, 7.4); fleche(c, X0, 34, X0, h - 20, 1.3); });
    cadre(c, X(-0.128), 10, 128, h - 20, 0.7); T(c, 'MAST FUNCTIONS', X(-0.064), 22, 10); T(c, 'CHUCK  –  CLAMP', X(-0.064), 38, 9); T(c, 'LOW FEED  –  WIRE LINE', X(-0.064), 54, 8);
    for (const i of [0, 1, 2, 3, 4]) { c.strokeStyle = '#17181a'; c.lineWidth = 0.8; c.beginPath(); c.arc(X(-0.112 + i * 0.024), 86, 8, 0, 7); c.stroke(); }
  }, { px: 3.4 }),
  etiquette('CA4', [[0.017, v(0.69)], [0.268, v(0.69)], [0.268, v(0.725)], [0.342, v(0.725)], [0.342, v(0.782)], [0.268, v(0.782)], [0.268, v(0.836)], [0.017, v(0.836)]], (c, X) => {
    const h = 206; [['SCREW\nUNSCREW', 0.06], ['ROTATION\nA & B', 0.128], ['FAST\nFEED', 0.195]].forEach(([s, x]) => { cadre(c, X(x) - 31, 34, 62, h - 46, 0.7); T(c, s, X(x), 45, 9.5); fleche(c, X(x), 70, X(x), h - 26, 1.4); });
    T(c, 'TRIGGER FUNCTION  –  PUMP SPEED  –  FEED CONTROL', X(0.142), 16, 8.4); T(c, 'FEED\nCONTROL', X(0.31), 112, 7.5);
  }, { px: 3.2, rivets: [[0.03, v(0.697)], [0.255, v(0.697)], [0.03, v(0.829)], [0.255, v(0.829)], [0.333, v(0.731)], [0.333, v(0.776)]] }),
);
const plaquesBas = () => at(group(
  etiquette('CA5', arrondi(-0.3, 0.502, -0.072, 0.587, 0.003), (c) => { T(c, 'CHUCK LOCK', 57, 14, 9.5); T(c, 'SYNCHRO CONTROL', 171, 14, 9.5); cadre(c, 6, 5, 102, 75); cadre(c, 114, 5, 108, 75); fleche(c, 30, 48, 84, 48, 1.4); fleche(c, 141, 48, 195, 48, 1.4); }),
  etiquette('CA7', arrondi(0.154, 0.521, 0.338, 0.612, 0.003), (c) => { T(c, 'FEED SET', 92, 14, 11); T(c, 'LOCK  /  UNLOCK\nWIRELINE', 92, 40, 10); fleche(c, 40, 72, 144, 72, 1.4);  }),
), [0, 0, ZA]);

// ------------------------------------------------------------------ composants hydrauliques (P079)
const boitePoste = () => repete('10250H', () => fondre( // Poste à deux boutons 10250H, dos z = 0, bas y = 0
  box(0.074, 0.15, 0.064, POMPE, { pos: [0, 0.075, 0.032], r: 0.004 }), box(0.066, 0.128, 0.012, POMPE, { pos: [0, 0.07, 0.069], r: 0.005 }), box(0.058, 0.026, 0.026, POMPE, { pos: [0, 0.15, 0.05], r: 0.006 }), cyl(0.0055, 0.06, POMPE, { axis: 'x', pos: [0, 0.158, 0.034] }),
  [[0.088, 'black'], [0.048, 'red']].map(([y, m]) => fondre(at(ring(0.0165, 0.0125, 0.007, 'plastic', { axis: 'z' }), [0, y, 0.0775]), at(cyl(0.0122, 0.009, m, { axis: 'z' }), [0, y, 0.0775]), at(encre(`b${m}`, 0.02, 0.008, (x) => T(x, m === 'red' ? 'STOP' : 'START', 10, 4.4, 6, { coul: '#f2f0ea' })), [0, y, 0.0823]))),
  [[-1, 0.012], [1, 0.012], [-1, 0.128], [1, 0.128]].map(([s, y]) => at(visCreuse(0.004, 0.006, 'steel'), [s * 0.028, y, 0.075], [PI / 2, 0, 0])),
  pose(six(0.026, 0, 0.013, 'plastic'), [0, -0.013, 0.03]), pose(six(0.022, 0, 0.012, 'plastic'), [0, -0.026, 0.03])));
const jauge = (r) => fondre(S.gauge(r, { axis: 'z' }));
/** Réglage Sun : corps acier derrière la tôle, cartouche à bouton devant (face de tôle à z = 0). */
const reglage = (large) => fondre(box(large ? 0.076 : 0.057, 0.066, 0.05, BLOC, { pos: [0, 0, -E - 0.027], r: 0.0016 }), at(pose(cartouche('bouton', 0.0286), [0, 0, 0], [PI / 2, 0, 0]), [0, 0, 0]), at(pose(droit(6), [0, 0, 0], [0, 0, 0]), [0, 0.033, -E - 0.027]), at(pose(droit(6), [0, 0, 0], [PI, 0, 0]), [0, -0.033, -E - 0.027]));
const debit = () => repete('ndrv', () => fondre(box(0.04, 0.064, 0.042, BLOC_ALU, { pos: [0, 0, -0.027], r: 0.0016 }), at(pose(fondre(six(0.0254, 0, 0.008), cyl(0.009, 0.012, 'steel', { pos: [0, 0.012, 0] })), [0, 0, 0], [PI / 2, 0, 0]), [0, 0, 0]),
  at(pose(fondre(S.gear(0.0155, 0.0165, 28, 0.026, 'plastic', { axis: 'y', pos: [0, 0.014, 0] }), lathe([[0, 0], [0.0155, 0], [0.0155, 0.03], [0.013, 0.033], [0, 0.033]], 'plastic', { seg: 28 }), box(0.003, 0.0006, 0.02, 'white', { pos: [0, 0.0333, 0] })), [0, 0, 0], [PI / 2, 0, 0]), [0, 0, 0.012]),
  [-1, 1].map((s) => at(pose(droit(10, { mat: LAITON }), [0, 0, 0], [s > 0 ? 0 : PI, 0, 0]), [0, s * 0.032, -0.027]))));
/** Coquille à deux calottes elliptiques : rayon r, calottes c, hauteur h, cols de rayon q. */
const coquille = (r, c, h, q) => { const p = [[0, 0], [q, 0]], a0 = Math.acos(q / r); for (let i = 0; i <= 12; i++) { const a = -a0 * (1 - i / 12); p.push([r * Math.cos(a), c + c * Math.sin(a) * 0.96]); } for (let i = 0; i <= 12; i++) { const a = (a0 * i) / 12; p.push([r * Math.cos(a), h - c + c * Math.sin(a) * 0.96]); } return [...p, [q, h], [0, h]]; };
const accu1gal = () => fondre(lathe(coquille(0.0855, 0.075, 0.333, 0.03), 'red', { seg: 48 }), pose(six(0.052, 0, 0.03, 'zinc'), [0, -0.03, 0]), pose(six(0.034, 0, 0.026, 'zinc'), [0, 0.333, 0]), cyl(0.0095, 0.02, 'zinc', { pos: [0, 0.368, 0] }),
  ring(0.0895, 0.0852, 0.038, 'zinc', { pos: [0, 0.185, 0], seg: 48 }), box(0.03, 0.038, 0.02, 'zinc', { pos: [0, 0.185, -0.095] }), at(S.bolt(0.008, 0.02, 'zinc', { axis: 'x' }), [0.018, 0.185, -0.098]), pose(six(0.034, 0, 0.024, LAITON), [0, -0.054, 0]), pose(droit(12, { mat: LAITON }), [0, -0.054, 0], [PI, 0, 0]),
  at(encre('am305', 0.09, 0.05, (x) => { T(x, 'AM3051003', 45, 25, 11, { coul: '#f4f2ee' }); }), [0, 0.13, 0.0859]));
const accuDemi = () => fondre(lathe(coquille(0.0685, 0.085, 0.2, 0.024), POMPE, { seg: 48 }), ring(0.071, 0.067, 0.026, 'zinc', { pos: [0, 0.098, 0], seg: 48 }), box(0.03, 0.026, 0.05, 'zinc', { pos: [0, 0.098, -0.09] }),
  pose(six(0.03, 0, 0.016, 'darkSteel'), [0, 0.2, 0]), pose(six(0.034, 0, 0.018, LAITON), [0, -0.018, 0]), pose(droit(8, { mat: LAITON }), [0, -0.018, 0], [PI, 0, 0]));
/** Bloc de retour HA250 : 60 × 60 × 280, orifices dessus et sur le flanc. */
const ha250 = () => fondre(box(0.062, 0.062, 0.28, BLOC_ALU, { r: 0.0016 }), [-0.09, 0, 0.09].map((z) => [at(orifice(0.0165), [0, 0.031, z]), at(orifice(0.0125), [0.031, 0, z + 0.01], [0, 0, -PI / 2])]), at(orifice(0.0165), [0, 0, 0.14], [PI / 2, 0, 0]), at(pose(bouchon(16), [0, 0, 0], [-PI / 2, 0, 0]), [0, 0, -0.14]));
/** Grande vanne de la conduite d'eau : corps carré, passage selon Z, manette vers −Z. */
const vanneEau = () => repete('tr16', () => fondre(box(0.05, 0.05, 0.062, 'zinc', { r: 0.002 }), at(pose(six(0.042, 0, 0.02), [0, 0, 0], [PI / 2, 0, 0]), [0, 0, 0.031]), at(pose(six(0.042, 0, 0.02), [0, 0, 0], [-PI / 2, 0, 0]), [0, 0, -0.031]),
  at(group(cyl(0.012, 0.012, 'steel', { axis: 'z', pos: [0, 0, 0.03] }), at(pose(six(0.024, 0, 0.008), [0, 0, 0], [PI / 2, 0, 0]), [0, 0, 0.03]), ...manette([0, 0, 0.042], [1, 0.12, 0], 0.155)), [0, 0, 0], [0, PI / 2, 0])));

export function P079(api, opts = {}) {
  const c = !!opts.dansConsole, p = (r, o, e = [0, 0, 0]) => api.part(r, o, e);
  if (!c) { api.add(bati()); api.add(plaquesHaut()); }
  // Vers l'avant : ordre des plans de la page 4.3.
  // Bloc de la conduite d'eau, côté +X.
  const wx = 0.38, wy = 0.455, wz = 0.3075;
  if (!c) p('1', blocConduite([wx, wy, wz]), [0.16, 0, 0]);
  // Autocollant : trois légendes fléchées, illisibles au manuel (traits seulement).
  p('5', at(etiquette('CE7', arrondi(-0.027, -0.047, 0.027, 0.047, 0.002), (x) => { x.fillStyle = '#17181a'; for (const [a, y, w] of [[13, 15, 28], [18, 19, 18], [12, 45, 28], [12, 49, 30], [13, 74, 28], [16, 78, 22]]) x.fillRect(a, y, w, 2.2); fleche(x, 27, 13, 27, 4, 1, false); fleche(x, 42, 48, 50, 48, 1, false); fleche(x, 27, 81, 27, 91, 1, false); }, { fond: 0xf3f3ee, metal: 0, rivets: [], px: 6 }), [wx + 0.0222, wy, wz + 0.004], [0, PI / 2, 0]), [0.2, 0, 0]);
  for (const s of [-1, 1]) {
    p('9', at(base(coude(16, { mat: LAITON }), [0, 0, 0], [0, s, 0], [0, 0, -1]), [wx, wy + s * 0.05, wz]), [0.16, s * 0.05, 0]);
    p('2', at(vanneEau(), [wx + 0.002, wy + s * 0.089, wz - 0.108]), [0.16, s * 0.05, -0.12]);
    p('6', at(pose(droit(16), [0, 0, 0], [-PI / 2, 0, 0]), [wx + 0.002, wy + s * 0.089, wz - 0.159]), [0.16, s * 0.05, -0.2]);
    if (c && s < 0) api.add(capuchon(nez(16, [wx + 0.002, wy - 0.089, wz - 0.159 - droit(16).userData.bout], [0, 0, -1]))); // sortie d'eau du bas : aucun boyau au manuel
    p('3', at(pose(bouchon(12, { mat: 'zinc' }), [0, 0, 0], [PI / 2, 0, 0]), [wx, wy + s * 0.02, wz + 0.0375]), [0.16, 0, 0.07]);
  }
  p('7', at(pose(droit(16, { mat: LAITON }), [0, 0, 0], [-PI / 2, 0, 0]), [wx - 0.002, wy, wz - 0.0375]), [0.16, 0, -0.04]);
  p('4', fondre(at(pose(six(0.038, 0, 0.022, LAITON), [0, 0, 0], [-PI / 2, 0, 0]), [wx - 0.002, wy, wz - 0.062]), at(cyl(0.0165, 0.05, LAITON, { axis: 'z' }), [wx - 0.002, wy, wz - 0.108]), at(pose(droit(16, { mat: LAITON }), [0, 0, 0], [0, 0, PI / 2]), [wx - 0.012, wy, wz - 0.108])), [0.16, 0, -0.1]);
  p('8', at(pose(fondre(six(0.038, 0, 0.02, LAITON), pose(droit(4), [0, 0.02, 0])), [0, 0, 0], [-PI / 2, 0, 0]), [wx - 0.002, wy, wz - 0.133]), [0.16, 0, -0.17]);

  // Haut de la console.
  if (!c) p('11', at(boitePoste(), [-0.199, 1.243, 0.155]), [0, 0.1, 0.1]);
  p('12', at(pose(uni(blocEau()), [0, 0, 0], [PI / 2, 0, 0]), [-0.21, 1.02, 0.071]), [-0.05, 0, 0.32]);
  p('29', at(jauge(0.054), [-0.06, 1.18, 0.188]), [0, 0.06, 0.26]);
  [0.04, 0.123, 0.205, 0.287].forEach((x) => p('28', at(jauge(0.0335), [x, 1.158, 0.184]), [0, 0.06, 0.2]));
  const R = [['20', 0], ['21', 0], ['21', 1], ['19', 0], ['19', 0]];
  BOUTONS.forEach(([x, y], i) => p(R[i][0], at(reglage(R[i][1]), [Math.min(x, 0.318), y, ZH + 0.0015]), [0, 0, 0.18]));
  p('10', at(fondre(box(0.09, 0.075, 0.05, POMPE, { r: 0.002 }), [-1, 1].map((s) => at(visCreuse(0.006, 0.01), [s * 0.037, 0.028, 0.025], [PI / 2, 0, 0])), [-1, 1].map((s) => at(pose(bouchon(8), [0, 0, 0], [0, 0, s * PI / 2]), [-s * 0.045, 0, 0]))), [0.13, 0.91, ZH + 0.027]), [0, 0, 0.22]);
  p('24', at(pose(uni(swh()), [0, 0, 0], [PI / 2, 0, 0]), [0.13, 0.91, ZH + 0.052]), [0, 0, 0.34]);
  for (const y of [0.845, 0.745]) p('33', at(group(at(debit(), [0.287, v(y), 0])), PLI, INC), [0, 0.12, 0.12]);
  // Distributeurs derrière la pente, inclinés à 45°.
  p('23', at(pose(uni(sds150()), [0, 0, 0], [PI / 4, 0, 0]), [-0.2145, 0.655, 0.342]), [0, 0.2, 0.2]);
  p('22', at(pose(uni(sd25()), [0, 0, 0], [PI / 4, 0, 0]), [0.128, 0.665, 0.328]), [0, 0.24, 0.24]);
  // Bas de la console.
  for (const s of [-1, 1]) p('25', at(vanneBkh(0.048, { npt: 8, levier: 0.1, bras: [0.59, -0.8] }), [s * 0.242, 0.46, 0.364]), [0, 0, 0.2]);
  p('30', at(vanneBkh(0.066, { npt: 12, levier: 0.168, bras: [0, -1] }), [-0.02, 0.3, 0.355]), [0, 0, 0.24]);
  p('32', at(pose(uni(blocSynchro()), [0, 0, 0], [PI / 2, 0, 0]), [-0.2165, 0.3075, 0.217]), [0, 0, 0.3]);
  p('31', at(uni(blocAvance()), [0.175, 0.2, 0.2175]), [0, 0, 0.3]);
  // Intérieur.
  p('16', at(accu1gal(), [-0.195, 0.755, -0.02]), [-0.1, 0.3, -0.2]);
  p('17', at(accuDemi(), [0.2, 0.62, -0.265]), [0.3, 0.1, -0.2]);
  p('18', at(ha250(), [0.205, 0.266, -0.15]), [0.3, 0, -0.1]);
  p('34', at(pose(uni(blocSecurite()), [0, 0, 0], [0, PI / 2, 0]), [0.255, 0.4, -0.272]), [0.36, 0.05, -0.1]);
  if (c) p('26', jonction(), [0, 0, -0.3]);
  else p('26', fondre(box(0.11, 0.1, 0.085, BOITE, { pos: [0.27, 0.74, -0.17], r: 0.003 }), box(0.114, 0.014, 0.089, BOITE, { pos: [0.27, 0.785, -0.17], r: 0.002 }), at(pose(six(0.024, 0, 0.018, 'plastic'), [0, 0, 0], [PI, 0, 0]), [0.27, 0.69, -0.17])), [0.3, 0.15, 0]);
  if (!c) p('27', at(boiteConsole(), [0.1425, 1.3925, 0.13]), [0, 0.12, 0.1]);
  if (!c) api.add(supports());
  return { view: { dir: [0.75, 0.42, 1] } };
}
const blocConduite = (p) => at(fondre(box(0.044, 0.1, 0.075, BLOC_BLEU, { r: 0.0016 }), [[0.041, 0.026], [-0.041, 0.026], [0.041, -0.029], [-0.041, -0.029]].map(([y, z]) => at(visCreuse(0.005, 0.01), [0.0205, y * 1.04, z * 1.08], [0, 0, -PI / 2]))), p);

// ------------------------------------------------------------------ dos de la console, d'après les photos
// Nom, x, y, grosseur JIC, bague, texte de la plaque.
const RACCORDS = [
  ['G_PRESSION', 0.295, 0.335, 16, 'red', 'PRESSION'], ['G_DRAIN', 0.232, 0.24, 12, 'umBlue', 'DRAIN'], ['INCL_A', 0.18, 0.34, 8, 'yellow', 'INCL. A'],
  ['G_RETOUR', 0.115, 0.245, 24, 'safety', 'RETOUR'], ['ROT_A', 0.045, 0.335, 16, 'red', 'ROTATION A'],
  ['ROT_B', -0.115, 0.335, 16, 'umBlue', 'ROTATION B'], ['INCL_B', -0.17, 0.24, 8, 'yellow', 'INCL. B'], ['AVANCE_A', -0.232, 0.335, 12, 'safety', 'AVANCE A'], ['AVANCE_B', -0.292, 0.24, 12, 'red', 'AVANCE B'],
];
const HAUT = [['WATER_PUMP', -0.13, 1.135, 16, 'umBlue', 'WATER PUMP OUT', '#2f6fc0'], ['MUD_MIX', -0.245, 1.135, 16, 'orange', 'MUD MIX OUT', '#e07a1e'], ['WIRE_LINE', -0.115, 1.035, 12, 'yellow', 'WIRE LINE', '#e2b81c'], ['PRESSION_3', -0.3, 1.035, 12, 'red', 'PRESSION 3', '#c4231f']];
const SETUP = [['SETUP_1', -0.25, 0.905], ['SETUP_2', -0.31, 0.905]];
/** Coupleurs sans boyau dans l'ensemble P002 : pompe à eau, malaxeur et réglage, qui servent à des appareils hors du manuel. */
const LIBRES = new Set(['WATER_PUMP', 'MUD_MIX', 'SETUP_1', 'SETUP_2']);
const RAY = { 8: 0.0125, 12: 0.0165, 16: 0.0205, 24: 0.0285 };
const TEINTE = { red: '#c4231f', umBlue: '#2f6fc0', yellow: '#e2b81c', safety: '#e2b81c', orange: '#e07a1e' };
function jonction() {
  const x = 0.165, y = 0.985, W = 0.33, H = 0.38, D = 0.15, z = ZR - 0.006;
  const g = [box(W, H, D - 0.02, BOITE, { pos: [x, y, z - (D - 0.02) / 2], r: 0.003 }), box(W + 0.012, H + 0.012, 0.022, BOITE, { pos: [x, y, z - D + 0.011], r: 0.004 })];
  for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.push(box(0.03, 0.05, 0.003, 'zinc', { pos: [x + a * (W / 2 - 0.03), y + b * (H / 2 + 0.012), z - 0.002] }), at(S.bolt(0.008, 0, 'zinc', { axis: '-z', washer: true }), [x + a * (W / 2 - 0.03), y + b * (H / 2 + 0.022), z - 0.004]));
  for (const s of [-1, 1]) g.push(box(0.012, 0.05, 0.028, 'zinc', { pos: [x - W / 2 - 0.01, y + s * 0.12, z - D + 0.016], r: 0.002 }), at(cyl(0.005, 0.07, 'zinc'), [x + W / 2 + 0.008, y + s * 0.12, z - D + 0.022]));
  g.push(at(pose(plaque('CJB', arrondi(-0.075, -0.026, 0.075, 0.026, 0.002), 0.0008, 0xe9c21c, (c) => { cadre(c, 2.5, 2.5, 145, 47, 1.2); T(c, 'CONSOLE\nJUNCTION BOX', 75, 17, 15); }, { rivets: [], px: 5 }), [0, 0, 0], [0, PI, 0]), [x, y + 0.07, z - D]));
  // Presse-étoupes du dessous et du flanc.
  const pe = () => repete('pe', () => fondre(six(0.027, 0, 0.007, 'plastic'), lathe([[0, 0.007], [0.012, 0.007], [0.0125, 0.02], [0.0105, 0.026], [0.006, 0.027], [0.006, 0.02], [0, 0.02]], 'plastic', { seg: 20 })));
  for (const dx of [-0.11, -0.04, 0.04, 0.11]) g.push(at(pe(), [x + dx, y - H / 2, z - 0.06], [PI, 0, 0]));
  return fondre(g);
}
/** Texte lu de l'arrière : plaque tournée de 180° (x décroissant de gauche à droite). */
const plaqueDos = (cle, x0, y0, x1, y1, fond, dessin, trous, rivets) => at(group(plaque(cle, arrondi(-x1, y0, -x0, y1, 0.004), 0.003, fond, (c) => dessin(c, (x) => (x1 - x) * 1000, (y) => (y1 - y) * 1000), { rough: 0.45, px: 3.4, trous: trous.map(([x, y, r]) => [-x, y, r]), rivets: rivets.map(([x, y]) => [-x, y]) })), [0, 0, ZR - 0.0035], [0, PI, 0]);
function dos(branches) {
  const g = [], A = {};
  g.push(plaqueDos('dosBas', -0.345, 0.178, 0.345, 0.405, CREME, (c, X, Y) => {
    for (const [, x, y, n, b, s] of RACCORDS) { const h = Y(y) - n * 1.65 - 13; T(c, s, X(x), h, 7.2); rond(c, X(x) + (y > 0.3 ? n * 1.75 + 8 : -n * 1.75 - 8), Y(y) + 14, 4.2, TEINTE[b]); }
    sigle(c, X(-0.032), Y(0.288), 24); T(c, 'STM-1500', X(-0.032), Y(0.256), 11);
  }, RACCORDS.map(([, x, y, n]) => [x, y, n * 0.00125 + 0.0045]), [[-0.335, 0.19], [0.335, 0.19], [-0.335, 0.393], [0.335, 0.393], [-0.03, 0.19], [-0.03, 0.393]]));
  g.push(plaqueDos('dosHaut', -0.345, 0.965, -0.06, 1.195, CREME, (c, X, Y) => {
    for (const [, x, y, , , s, t] of HAUT) { const [a, b] = s === 'PRESSION 3' || s === 'WIRE LINE' ? [0, -37] : [0, 38]; T(c, s, X(x) + a, Y(y) + (b < 0 ? 33 : 37), 8); rond(c, X(x) - 33, Y(y) + 20, 4.4, t); }
    sigle(c, X(-0.2), Y(1.02), 24); T(c, 'STM-1500', X(-0.2), Y(0.988), 10);
  }, HAUT.map(([, x, y, n]) => [x, y, n * 0.00125 + 0.0045]), [[-0.334, 1.184], [-0.071, 1.184], [-0.334, 0.976], [-0.071, 0.976], [-0.19, 1.184]]));
  g.push(plaqueDos('dosSetup', -0.342, 0.862, -0.218, 0.948, CREME, (c) => T(c, 'SETUP', 62, 11, 11), SETUP.map(([, x, y]) => [x, y, 0.0145]), [[-0.335, 0.94], [-0.225, 0.94], [-0.335, 0.87], [-0.225, 0.87]]));
  for (const [nom, x, y, n, b] of [...RACCORDS, ...HAUT, ...SETUP.map((s, i) => [...s, 8, i ? 'umBlue' : 'red'])]) {
    const q = coupleur(n, b, { bouchonne: LIBRES.has(nom) && !branches.includes(nom) }), h = q.userData.bout, z = ZR - 0.0065; // coupleurs libres : bouchon
    g.push(at(pose(q, [0, 0, 0], [-PI / 2, 0, 0]), [x, y, z]), at(pose(droit(n), [0, 0, 0], [PI / 2, 0, 0]), [x, y, ZR + 0.006]));
    A[nom] = { p: [x, y, z - h], d: [0, 0, -1], r: RAY[n] };
  }
  return [fondre(g), A];
}

// ------------------------------------------------------------------ tôlerie boulonnée (P078)
const serrure = (x, y) => [...arrondi(x - 0.0095, y - 0.021, x + 0.0095, y - 0.004, 0.0094, 3)];
/** Supports du dessus : équerre du contrôleur (703P), équerre et glissière du poste (713P, 716P). */
const E703 = () => fondre(devant(arrondi(0.022, YT + 0.0045, 0.265, 1.496, 0.004), 0.004, TOLE, 0.1275), box(0.243, 0.004, 0.08, TOLE, { pos: [0.1435, YT + 0.0065, 0.087] }));
const E713 = () => fondre(box(0.03, 0.12, 0.004, TOLE, { pos: [-0.199, 1.283, 0.139] }), box(0.075, 0.03, 0.004, TOLE, { pos: [-0.199, 1.238, 0.139] }), box(0.075, 0.004, 0.06, TOLE, { pos: [-0.199, YT + 0.0065, 0.111] }));
const E716 = () => fondre(box(0.05, 0.15, 0.003, TOLE, { pos: [-0.199, 1.323, 0.1515] }), [-1, 1].map((s) => [box(0.003, 0.15, 0.013, TOLE, { pos: [-0.199 + s * 0.026, 1.323, 0.1455] }), box(0.012, 0.15, 0.003, TOLE, { pos: [-0.199 + s * 0.02, 1.323, 0.1355] })]));
const supports = () => fondre(E703(), E713(), E716());

/** branches : coupleurs normalement bouchés (LIBRES) où une machine réelle branche un boyau. */
export function P078(api, { branches = [] } = {}) {
  const p = (r, o, e = [0, 0, 0]) => api.part(r, o, e);
  api.add(bati());
  api.add(plaquesHaut());
  p('17', api.sub('P079', { dansConsole: true }), [0, 0, 0]);
  p('2', blocConduite([0.38, 0.455, 0.3075]), [0.25, 0, 0]);
  // Flancs : même tôle, l'ouverture de la conduite d'eau du côté +X seulement.
  const trouS = [[0.117, 1.15], [-0.34, 1.175], [0.17, 0.805], [-0.036, 0.78], [-0.34, 0.78]], vis = [...trouS, [0.114, 1.02], [0.345, 0.08], [-0.34, 0.08]];
  const oblong = (a, y0, b, y1) => arrondi(a, y0, b, y1, (y1 - y0) / 2 - 0.0002, 6);
  const tole = (s) => flanc(PROFIL(0.017, 0.055), 0.002, TOLE, s * (XB + 0.0045), [oblong(0.066, 0.08, 0.218, 0.155), oblong(-0.34, 0.08, -0.19, 0.155), arrondi(0.1, 0.995, 0.127, 1.035, 0.013, 4), ...trouS.map(([z, y]) => serrure(z, y)), ...(s > 0 ? [[[0.157, 0.415], [0.345, 0.415], [0.345, 0.495], [0.157, 0.495]]] : [])]);
  p('5', tole(-1), [-0.3, 0, 0]); p('6', tole(1), [0.4, 0, 0]);
  // Boulons 1/4 et rondelles : 16 aux flancs, 6 + 4 devant, 4 + 2 dessus, 8 derrière.
  const fixe = (o, d, e) => { const q = [e[0] + d[0] * 0.09, e[1] + d[1] * 0.09, e[2] + d[2] * 0.09], w = [e[0] + d[0] * 0.05, e[1] + d[1] * 0.05, e[2] + d[2] * 0.05]; const D = [d[0] || 0, d[1] || 0, d[2] || 0]; p('10', vers(rondelle(0.00635, 'steel'), o.map((a, i) => a + D[i] * 0.0006), d), w); p('1', vers(boulon(0.00635, 0.019, 'steel'), o.map((a, i) => a + D[i] * 0.0012), d), q); };
  for (const s of [-1, 1]) for (const [z, y] of vis) fixe([s * (XB + 0.0055), y, z], [s, 0, 0], [s > 0 ? 0.4 : -0.3, 0, 0]);
  // Dessus : échancré au droit du grand manomètre.
  const arc = []; for (let i = 0; i <= 10; i++) { const a = PI + (i / 10) * PI; arc.push([-0.055 + 0.085 * Math.cos(a), -(0.13 + 0.085 * Math.sin(a))]); }
  const dessus = [[-0.352, 0.375], [0.352, 0.375], [0.352, -0.1], [0.03, -0.13], ...arc.reverse(), [-0.14, -0.13], [-0.352, -0.13]].reverse();
  p('7', at(extrude(dessus, 0.002, TOLE), [0, YT + 0.0035, 0], [-PI / 2, 0, 0]), [0, 0.22, 0]);
  for (const [x, z] of [[-0.33, -0.35], [0.33, -0.35], [-0.31, 0.1], [0.32, 0.075]]) fixe([x, YT + 0.0045, z], [0, 1, 0], [0, 0.22, 0]);
  // Panneau 708P, plié à 45° ; fenêtres des leviers à cheval sur le pli.
  const encoche = conges([[-0.345, v(0.845)], [-0.27, v(0.845)], [-0.245, v(0.79)], [-0.14, v(0.79)], [-0.115, v(0.845)], [0.345, v(0.845)]], 0.012, 3).reverse();
  g708(p, encoche);
  for (const x of [-0.325, -0.055, 0.332]) { const a = PLI.map((q, i) => q + [0, Math.SQRT1_2, -Math.SQRT1_2][i] * v(0.832)); fixe([x, a[1] + 0.0018, a[2] + 0.0018], [0, Math.SQRT1_2, Math.SQRT1_2], [0, 0.12, 0.3]); fixe([x, 0.497, ZA + 0.0025], [0, 0, 1], [0, 0.12, 0.3]); }
  // Panneau 710P et sa plaque à fenêtre oblongue.
  const f710 = oblong(0.098, 0.227, 0.253, 0.297);
  p('9', fondre(devant(conges([[-0.06, 0.247], [0.02, 0.247], [0.02, 0.17 + 0.163], [-0.06, 0.333], [-0.06, 0.427], [0.01, 0.427], [0.02, 0.412], [0.09, 0.412], [0.1, 0.43], [0.345, 0.43], [0.345, 0.172], [-0.06, 0.172]].reverse(), 0.006, 2), 0.002, TOLE, ZA + 0.0015, [f710]),
    at(etiquette('CA9', arrondi(0.025, 0.196, 0.311, 0.331, 0.003), (c, X, Y) => { T(c, 'RETURN BLOC  /  FEED', X(0.175), 13, 10.5); T(c, 'FEED SET', X(0.06), Y(0.262), 9.5); T(c, 'FAST FEED', X(0.135), Y(0.212), 8.5); T(c, 'LOW FEED', X(0.215), Y(0.212), 8.5); sigle(c, X(0.283), Y(0.272), 15); T(c, 'STM', X(0.283), Y(0.25), 7); }, { trous: [f710] }), [0, 0, ZA + 0.0025])), [0, 0, 0.3]);
  for (const [x, y] of [[-0.045, 0.415], [0.335, 0.415], [-0.045, 0.186], [0.335, 0.186]]) fixe([x, y, ZA + 0.0025], [0, 0, 1], [0, 0, 0.3]);
  // Dos : 714P (haut) et 327P (dessous), chacune à lumière ronde.
  p('4', devant(conges([[-0.347, 0.665], [0.347, 0.665], [0.347, 1.205], [-0.347, 1.205]], 0.006, 2), 0.002, TOLE, ZR - 0.0015, [[-0.12, 0.765, 0.06], ...HAUT.map(([, x, y]) => [x, y, 0.024]), ...SETUP.map(([, x, y]) => [x, y, 0.0142])]), [0, 0, -0.28]);
  p('3', devant(conges([[-0.347, 0.42], [0.347, 0.42], [0.347, 0.6645], [-0.347, 0.6645]], 0.006, 2), 0.002, TOLE, ZR - 0.0015, [[-0.16, 0.555, 0.055], cone(0.07, 0.5, 0.26, 0.6, 0.012)]), [0, 0, -0.28]);
  for (const [x, y] of [[-0.334, 0.682], [0.334, 0.682], [0.0, 0.682], [-0.334, 0.835], [-0.334, 0.434], [0.334, 0.434], [-0.334, 0.645], [0.334, 0.645]]) fixe([x, y, ZR - 0.0025], [0, 0, -1], [0, 0, -0.28]);
  const [d, A] = dos(branches); api.add(d);
  // Sortie du haut du bloc d'eau (repère 6 de P079) : boyau vers l'émerillon de la tête.
  A.EAU = { ...nez(16, [0.382, 0.544, 0.1485 - droit(16).userData.bout], [0, 0, -1]), r: 0.0205, male: true };
  // Accessoires du dessus.
  p('12', E703(), [0, 0.32, 0]);
  for (const x of [0.06, 0.225]) fixe([x, YT + 0.0085, 0.08], [0, 1, 0], [0, 0.32, 0]);
  p('11', E713(), [0, 0.32, 0]); p('13', E716(), [0, 0.42, 0]);
  p('15', at(boitePoste(), [-0.199, 1.243, 0.155]), [0, 0.42, 0.12]);
  p('16', at(api.sub('P084', { branche: true }), [0.1425, 1.2625, 0.1305]), [0, 0.32, 0.16]);
  // Câble du coffret de sécurité : de la fiche à un presse-étoupe de la boîte de jonction, par le dessus puis le dos.
  api.add(cableCoffret([0.1425, 1.2625, 0.1305]));
  p('14', fondre(devant(conges([[0.27, YT + 0.005], [0.322, YT + 0.005], [0.322, 1.295], [0.27, 1.295], [0.27, 1.283], [0.295, 1.283, 0.011], [0.311, 1.267, 0.011], [0.295, 1.25, 0.011], [0.27, 1.25]], 0.003, 4), 0.004, TOLE, -0.103), box(0.052, 0.004, 0.05, TOLE, { pos: [0.296, YT + 0.0065, -0.128] })), [0, 0.32, 0]);
  return { view: { dir: [0.75, 0.42, 1], anchors: A } };
}
function g708(p, encoche) {
  const e = 0.002;
  // Pente : fenêtres ouvertes sur le pli (découpées dans le contour), trous des réglages de débit.
  const bas = [[-0.345, 0], [-0.275, 0], [-0.275, v(0.683)], [-0.105, v(0.683)], [-0.105, 0], [0.038, 0], [0.038, v(0.683)], [0.245, v(0.683)], [0.245, 0], [0.345, 0]];
  const haut = pente(fondre(at(extrude([...bas, ...encoche], e, TOLE, { holes: [[0.287, v(0.845), 0.0135], [0.287, v(0.745), 0.0135]] }), [0, 0, e / 2]), at(plaquesPente(), [0, 0, e])));
  const vert = devant([[-0.345, 0.488], ...conges([[-0.185, 0.488], [-0.17, 0.5], [-0.02, 0.5], [0, 0.488]], 0.006, 2), ...conges([[0.09, 0.488], [0.105, 0.5], [0.19, 0.5], [0.205, 0.488]], 0.006, 2), [0.345, 0.488], [0.345, YP], [0.245, YP], [0.245, 0.596], [0.038, 0.596], [0.038, YP], [-0.105, YP], [-0.105, 0.596], [-0.275, 0.596], [-0.275, YP], [-0.345, YP]], e, TOLE, ZA + 0.001);
  p('8', fondre(haut, vert, at(plaquesBas(), [0, 0, ZA + 0.002])), [0, 0.12, 0.3]);
}
