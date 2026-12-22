// Boîte de sécurité C.I.T. SECFOR CAT-3 (pages 4.6 et « Security box assembly ») : 200 × 150 × 95 mm d'après la vue de
// face 4.1. Repère : face avant vers +Z, dos à z = 0, centrée en x et y.
import * as S from '../../../viewer/shapes.js';
import { PI, fondre, pose, base, imprime, plaque, arrondi, txt, rond, encre, six, BOITE, VOYANT, ficheDin } from './outils.js';
import * as THREE from 'three';
import { gaine } from '../../_commun/raccords.js';
import { trace } from '../pose-boyau.js';
const { at, box, cyl, lathe, extrude, group } = S;

const W = 0.2, H = 0.152, D = 0.094, E = 0.0022;
const KAKI = 'castAlu';

/** Autocollant anglais de la face avant. */
export const autocollant = () => {
  const g = plaque('secfor', arrondi(-0.094, -0.07, 0.094, 0.07, 0.003), 0.0004, 0xe4e6e4, (x) => {
    const L = (s, X, Y) => txt(x, s, X, Y, 5.2);
    L('GUARD 1', 30, 14); L('GUARD 2', 72, 14); L('SPEED 1', 158, 14); L('RESET', 51, 56); txt(x, 'EMERGENCY\nSTOP', 156, 40, 5.2);
    txt(x, 'C.I.T. ÉLECTRONIQUE', 46, 129, 6); txt(x, 'SECFOR CAT-3', 150, 129, 6);
    for (const [X, Y] of [[30, 23], [72, 23], [158, 23], [51, 65], [156, 55]]) rond(x, X, Y, 3.1, '#2a2c2e');
  }, { rivets: [], px: 5, rough: 0.45 });
  return g;
};
const T = { reset: [-0.043, -0.02], stop: [0.062, -0.02] };
const voyants = () => fondre([[-0.064, 0.047, 'Vert', 0x3fae4a], [-0.022, 0.047, 'Vert', 0x3fae4a], [0.064, 0.047, 'Vert', 0x3fae4a], [-0.043, 0.005, 'Ambre', 0xe0a020], [0.062, 0.015, 'Rouge', 0xc42018]].map(([x, y, n, c]) => group(
  at(S.ring(0.0036, 0.0022, 0.0015, 'zinc', { axis: 'z' }), [x, y, 0.0008]), at(S.ball(0.0023, VOYANT(n, c)), [x, y, 0.001]))));

/** Boîtier : cuve pliée, couvercle à joint, charnière à piano, pattes de fixation, deux verrous. ouvert : angle du couvercle. */
export function cuve() {
  const mur = [box(W, E, D, BOITE, { pos: [0, H / 2 - E / 2, D / 2] }), box(E, H, D, BOITE, { pos: [-W / 2 + E / 2, 0, D / 2] }),
    at(extrude(arrondi(-W / 2, -H / 2, W / 2, H / 2, 0.004), E, BOITE), [0, 0, E / 2])];
  // Fond du bas percé des deux prises, côté droit fenêtré pour la prise HDC.
  mur.push(at(extrude(arrondi(-W / 2, 0, W / 2, D, 0), E, BOITE, { holes: [[-0.06, 0.04, 0.0125], [0.055, 0.04, 0.0125]] }), [0, -H / 2 + E / 2, 0], [PI / 2, 0, 0]));
  mur.push(at(extrude(arrondi(0, -H / 2, D, H / 2, 0), E, BOITE, { holes: [arrondi(0.03, -0.035, 0.062, 0.035, 0.012)] }), [W / 2 - E / 2, 0, 0], [0, -PI / 2, 0]));
  // Bride rentrante et joint de néoprène, pattes, charnière.
  mur.push(at(extrude(arrondi(-W / 2, -H / 2, W / 2, H / 2, 0.003), E, BOITE, { holes: [arrondi(-W / 2 + 0.014, -H / 2 + 0.014, W / 2 - 0.014, H / 2 - 0.014, 0.01)] }), [0, 0, D - E / 2]));
  for (const s of [-1, 1]) mur.push(at(extrude(conges4(s), 0.002, BOITE, { holes: [[s * (W / 2 + 0.0085), H / 2 - 0.022, 0.0035], [s * (W / 2 + 0.0085), -H / 2 + 0.022, 0.0035]] }), [0, 0, 0.001]));
  for (let i = 0; i < 9; i++) mur.push(at(cyl(0.0034, 0.0185, BOITE, { axis: 'x', seg: 14 }), [-0.076 + i * 0.019, H / 2 + 0.0024, D + 0.001]));
  return fondre(mur);
}
const conges4 = (s) => { const a = W / 2 - 0.004, b = W / 2 + 0.017, p = [[a, -H / 2 + 0.008], [b - 0.009, -H / 2 + 0.008], [b, -H / 2 + 0.018], [b, H / 2 - 0.018], [b - 0.009, H / 2 - 0.008], [a, H / 2 - 0.008]]; return s > 0 ? p : p.map(([x, y]) => [-x, y]).reverse(); };
/** Couvercle, dos à z = 0 (face avant à z = 0,012). */
export function couvercle() {
  return fondre(at(extrude(arrondi(-W / 2 - 0.0025, -H / 2 - 0.0025, W / 2 + 0.0025, H / 2 + 0.0025, 0.004), 0.002, BOITE, { holes: [[T.reset[0], T.reset[1], 0.0113], [T.stop[0], T.stop[1], 0.0113]] }), [0, 0, 0.011]),
    [[0, H / 2 + 0.0015, W + 0.005, 0.002], [0, -H / 2 - 0.0015, W + 0.005, 0.002], [-W / 2 - 0.0015, 0, 0.002, H + 0.005], [W / 2 + 0.0015, 0, 0.002, H + 0.005]].map(([x, y, w, h]) => box(w, h, 0.012, BOITE, { pos: [x, y, 0.006] })),
    at(extrude(arrondi(-W / 2 + 0.001, -H / 2 + 0.001, W / 2 - 0.001, H / 2 - 0.001, 0.004), 0.004, 'rubber', { holes: [arrondi(-W / 2 + 0.013, -H / 2 + 0.013, W / 2 - 0.013, H / 2 - 0.013, 0.01)] }), [0, 0, 0.008]));
}
const verrou = (x) => fondre(box(0.03, 0.002, 0.02, 'zinc', { pos: [x, -H / 2 - 0.0035, D - 0.004] }), box(0.03, 0.016, 0.002, 'zinc', { pos: [x, -H / 2 - 0.0055, D + 0.0135] }), box(0.03, 0.002, 0.02, 'zinc', { pos: [x, -H / 2 - 0.0125, D + 0.004] }),
  at(pose(fondre(lathe([[0, 0], [0.0058, 0], [0.0055, 0.002], [0.003, 0.0035], [0, 0.0036]], 'chaineOr', { seg: 18 }), box(0.0075, 0.0006, 0.0012, 'blackOxide', { pos: [0, 0.0036, 0] }), box(0.0012, 0.0006, 0.0075, 'blackOxide', { pos: [0, 0.0036, 0] })), [0, 0, 0], [PI, 0, 0]), [x, -H / 2 - 0.0135, D + 0.002]));

export const poussoir = () => fondre(S.ring(0.0148, 0.0102, 0.007, 'chrome', { axis: 'z', pos: [0, 0, 0.0035] }), cyl(0.0104, 0.0072, VOYANT('Jaune', 0xdfd21f), { axis: 'z', pos: [0, 0, 0.0034] }), cyl(0.011, 0.03, 'castAlu', { axis: 'z', pos: [0, 0, -0.016] }), S.ring(0.0145, 0.011, 0.005, 'castAlu', { axis: 'z', pos: [0, 0, -0.006] }));
export const arret = () => fondre(S.ring(0.0148, 0.0098, 0.008, 'chrome', { axis: 'z', pos: [0, 0, 0.004] }), cyl(0.0098, 0.014, 'chrome', { axis: 'z', pos: [0, 0, 0.012] }),
  lathe([[0, 0.017], [0.0175, 0.017], [0.0198, 0.0195], [0.02, 0.024], [0.0185, 0.0268], [0.0165, 0.0276], [0.0158, 0.0268], [0, 0.0272]], VOYANT('Coup', 0xc3161c), { axis: 'z', seg: 40 }), cyl(0.011, 0.03, 'castAlu', { axis: 'z', pos: [0, 0, -0.016] }), S.ring(0.0145, 0.011, 0.005, 'castAlu', { axis: 'z', pos: [0, 0, -0.006] }));
const contact = (deux) => fondre(box(0.03, 0.03, 0.009, 'castAlu', { pos: [0, 0, 0], r: 0.002 }), box(0.012, 0.03, 0.026, 'plastic', { pos: [0.0, 0, -0.017], r: 0.0015 }), deux ? box(0.012, 0.03, 0.026, 'plastic', { pos: [0.0125, 0, -0.017], r: 0.0015 }) : null,
  [-0.01, 0.01].map((y) => cyl(0.0026, 0.002, 'zinc', { axis: 'z', pos: [0, y, -0.0305], seg: 12 })), box(0.004, 0.034, 0.003, 'zinc', { pos: [-0.013, 0, 0.002] }));

/** Prise HDC 10B : embase à deux étriers, capot à cordon. Face d'appui x = 0, sortie vers +X. */
export const hdcEmbase = () => fondre(at(extrude(arrondi(-0.0215, -0.0465, 0.0215, 0.0465, 0.004), 0.004, 'plastic', { holes: [arrondi(-0.013, -0.032, 0.013, 0.032, 0.004)] }), [0.002, 0, 0], [0, PI / 2, 0]),
  at(extrude(arrondi(-0.0185, -0.0385, 0.0185, 0.0385, 0.006), 0.03, KAKI, { holes: [arrondi(-0.0155, -0.0355, 0.0155, 0.0355, 0.005)] }), [0.018, 0, 0], [0, PI / 2, 0]),
  [-1, 1].map((s) => box(0.03, 0.008, 0.04, 'plastic', { pos: [0.03, s * 0.0455, 0], r: 0.002 })), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(0.0024, 0.002, 'zinc', { axis: 'x', pos: [0.0045, a * 0.042, b * 0.0175], seg: 12 })),
  [-1, 1].flatMap((z) => [-1, 1].map((s) => { const p = []; for (let i = 0; i <= 10; i++) { const t = -0.2 + (i / 10) * (PI + 0.4); p.push([0.021 + Math.sin(t) * 0.0125, s * 0.0195 + Math.cos(t) * 0.0145, z * 0.0212]); } return S.tube(p, 0.0021, 'zinc', { seg: 20, radial: 8 }); })));
export const hdcCapot = (corde = true) => fondre(at(extrude(arrondi(-0.0175, -0.0375, 0.0175, 0.0375, 0.0075), 0.02, KAKI), [0.043, 0, 0], [0, PI / 2, 0]), at(extrude(arrondi(-0.013, -0.033, 0.013, 0.033, 0.006), 0.004, KAKI), [0.0545, 0, 0], [0, PI / 2, 0]),
  at(encre('weid', 0.05, 0.009, (x) => txt(x, 'Weidmüller', 25, 4.8, 8, { coul: '#2b2d30' })), [0.0567, 0, 0], [0, PI / 2, PI / 2]),
  [-1, 1].flatMap((z) => [-1, 1].map((s) => cyl(0.0032, 0.006, 'steel', { axis: 'z', pos: [0.037, s * 0.0195, z * 0.0195], seg: 12 }))),
  corde ? S.tube([[0.045, 0.036, -0.012], [0.05, 0.05, -0.03], [0.03, 0.045, -0.062], [0.008, 0.02, -0.075], [0.004, 0.012, -0.062]], 0.0009, 'steel', { seg: 24, radial: 6, tension: 0.6 }) : null);
export const hdcInsert = () => fondre(box(0.034, 0.06, 0.026, 'cream', { pos: [0.012, 0, 0], r: 0.002 }), box(0.004, 0.07, 0.03, 'cream', { pos: [0.004, 0, 0] }),
  [-2, -1, 0, 1, 2].flatMap((i) => [-1, 1].map((s) => cyl(0.0033, 0.0004, 'blackOxide', { axis: 'x', pos: [0.0292, i * 0.0098, s * 0.0062], seg: 14 }))), [-1, 1].map((s) => cyl(0.002, 0.03, 'zinc', { axis: 'x', pos: [0.015, s * 0.0325, s * 0.011], seg: 10 })));

/** Prises rondes C016 : embase vers −Y (posée sous la boîte), fiche droite, fiche coudée. */
export const c016Embase = () => fondre(lathe([[0, -0.019], [0.0105, -0.019], [0.0118, -0.018], [0.0118, -0.006], [0.0145, -0.005], [0.0145, 0], [0.0105, 0], [0.0105, 0.012], [0, 0.012]], 'plastic', { seg: 28 }), box(0.036, 0.004, 0.011, 'plastic', { pos: [0, -0.002, 0], r: 0.0015 }), [-1, 1].map((s) => cyl(0.002, 0.0015, 'zinc', { pos: [s * 0.0148, -0.0045, 0], seg: 10 })));
export const c016Fiche = () => fondre(S.gear(0.0136, 0.0143, 24, 0.012, 'plastic', { axis: 'y', pos: [0, -0.014, 0] }), lathe([[0, -0.066], [0.0088, -0.066], [0.0102, -0.064], [0.0102, -0.052], [0.0116, -0.05], [0.0128, -0.024], [0.0134, -0.021], [0.0134, -0.006], [0, -0.006]], 'plastic', { seg: 28 }));
export const c016Coude = () => fondre(S.gear(0.0136, 0.0143, 24, 0.012, 'plastic', { axis: 'y', pos: [0, -0.014, 0] }), lathe([[0, -0.034], [0.0105, -0.034], [0.012, -0.03], [0.0128, -0.006], [0, -0.006]], 'plastic', { seg: 28 }), at(S.ball(0.0112, 'plastic'), [0, -0.032, 0]),
  base(fondre(cyl(0.0108, 0.018, 'plastic', { pos: [0, 0.01, 0] }), six(0.024, 0.019, 0.03, 'plastic'), cyl(0.0062, 0.0006, 'blackOxide', { pos: [0, 0.0302, 0] })), [0, -0.032, 0], [0, 0, 1], [0, 1, 0]));
/** Fiche MIL MS3106A, coque d'aluminium kaki et bride, vers −Y. */
export const ms3106 = () => fondre(lathe([[0, -0.03], [0.0078, -0.03], [0.0078, -0.0302], [0.0112, -0.0302], [0.0125, -0.027], [0.0125, -0.02], [0.0145, -0.018], [0.0145, -0.005], [0.0135, 0], [0, 0]], 'charcoal', { seg: 28 }), S.gear(0.0145, 0.0153, 18, 0.009, 'charcoal', { axis: 'y', pos: [0, -0.0115, 0] }), cyl(0.0076, 0.0006, 'blackOxide', { pos: [0, -0.0304, 0] }), box(0.032, 0.007, 0.009, 'charcoal', { pos: [0, -0.034, 0.009], r: 0.0015 }), [-1, 1].map((s) => cyl(0.0024, 0.012, 'zinc', { axis: 'z', pos: [s * 0.012, -0.034, 0.009], seg: 10 })));

/** Fiche femelle à bague de serrage, sortie vers −X ; bout de câble coupé comme à la page 4.6, sauf quand le câble est branché. */
export const ficheCable = (branche = false) => fondre(pose(fondre(S.gear(0.0136, 0.0143, 24, 0.016, 'plastic', { axis: 'y', pos: [0, 0.012, 0] }), lathe([[0, 0.002], [0.0138, 0.002], [0.0138, 0.02], [0.0125, 0.023], [0.0118, 0.05], [0.0098, 0.056], [0.0088, 0.066], [0.0055, 0.068], [0, 0.068]], 'plastic', { seg: 28 })), [0, 0, 0], [0, 0, PI / 2]),
  branche ? null : S.tube([[-0.06, 0, 0], [-0.085, -0.001, 0], [-0.12, -0.014, 0], [-0.146, -0.036, 0], [-0.16, -0.062, 0]], 0.0045, 'rubber', { ends: 'none', seg: 30 }));
/** Départ du câble au bout de la fiche, pour une boîte P084 posée en o. */
const departCable = (o) => ({ p: new THREE.Vector3(o[0] - W / 2 - 0.012 - 0.066, o[1] + 0.13 - 0.035, o[2] + 0.04), d: [-1, 0, 0] });
export const cableCoffret = (o) => gaine(trace('P078/cable', departCable(o), { p: new THREE.Vector3(0.055, 0.771, -0.449), d: [0, -1, 0] }, 0.0045, { boites: [[-0.36, 0.36, 1.18, 1.2235, -0.378, 0.38], [-0.36, 0.36, 0.2, 1.21, -0.392, 0.36], [-0.005, 0.34, 0.79, 1.18, -0.54, -0.38]], sol: null, mou: 1.0, pas: 0.016, courbe: 11, raide: 0.45,
  via: [[-0.072, 1.357, 0.1705], [-0.118, 1.34, 0.158], [-0.13, 1.28, 0.085], [-0.06, 1.252, -0.1], [-0.045, 1.25, -0.3], [-0.036, 1.235, -0.41], [-0.034, 1.12, -0.436], [-0.032, 0.9, -0.436], [-0.024, 0.75, -0.438], [0.01, 0.69, -0.445], [0.048, 0.715, -0.449]],
  colliers: [[-0.072, 1.357, 0.1705], [-0.06, 1.252, -0.1], [-0.034, 1.12, -0.436], [-0.032, 0.86, -0.436]] }), 0.0045, 'rubber', { radial: 8, pas: 2.6 });

const relais = () => fondre(box(0.013, 0.028, 0.029, 'cream', { pos: [0, 0.03, 0], r: 0.0008 }), box(0.0133, 0.012, 0.0292, 'umBlue', { pos: [0, 0.024, 0] }), box(0.0135, 0.004, 0.0295, 'plastic', { pos: [0, 0.0145, 0] }), at(encre('g2r', 0.026, 0.01, (x) => txt(x, 'OMRON\nG2R-1-S', 13, 3, 3.4)), [0.0067, 0.037, 0], [0, PI / 2, 0]));
const socle = () => fondre(box(0.0165, 0.012, 0.034, 'plastic', { pos: [0, 0.006, 0], r: 0.001 }), box(0.003, 0.03, 0.003, 'plastic', { pos: [0, 0.02, -0.0165] }), [-1, 0, 1].map((i) => box(0.006, 0.0005, 0.004, 'zinc', { pos: [0, 0.0123, i * 0.009] })));
/** Carte SecFor C3.2 : circuit vert, borniers, relais, condensateurs, circuits intégrés (d'après la photo de la page 4.6). */
export const carte = () => {
  const vert = VOYANT('Carte', 0x1d6a48), born = VOYANT('Bornier', 0x4d6a38), g = [box(0.166, 0.118, 0.0016, vert, { pos: [0, 0, 0] })];
  g.push(box(0.012, 0.09, 0.014, born, { pos: [-0.076, 0, 0.008] }), box(0.012, 0.098, 0.014, born, { pos: [0.076, 0.004, 0.008] }), box(0.06, 0.012, 0.014, born, { pos: [0.012, 0.052, 0.008] }));
  for (const x of [0.0, 0.02]) g.push(box(0.0145, 0.03, 0.014, 'plastic', { pos: [x, 0.026, 0.008], r: 0.001 }));
  g.push(box(0.05, 0.0085, 0.004, 'plastic', { pos: [0.014, -0.024, 0.0035] }), box(0.0095, 0.026, 0.004, 'plastic', { pos: [-0.036, -0.036, 0.0035] }), box(0.0095, 0.026, 0.004, 'plastic', { pos: [0.05, -0.006, 0.0035] }));
  for (const [x, y, a] of [[-0.045, 0.053, 0], [-0.045, 0.016, 0]]) g.push(at(cyl(0.0026, 0.02, 'white', { axis: 'x' }), [x, y, 0.006]), at(cyl(0.0029, 0.005, 'zinc', { axis: 'x' }), [x - 0.009, y, 0.006]), at(cyl(0.0029, 0.005, 'zinc', { axis: 'x' }), [x + 0.009, y, 0.006]));
  g.push(at(cyl(0.0042, 0.018, 'umBlue', { axis: 'x' }), [-0.045, -0.014, 0.0055]), box(0.01, 0.013, 0.003, 'zinc', { pos: [-0.03, 0.002, 0.004] }));
  for (let i = 0; i < 16; i++) g.push(at(cyl(0.0012, 0.0066, 'cream', { axis: i % 2 ? 'x' : 'y', seg: 8 }), [-0.02 + (i % 8) * 0.0105, -0.045 + Math.floor(i / 8) * 0.036 + (i % 3) * 0.004, 0.0025]));
  for (let i = 0; i < 6; i++) g.push(at(S.ball(0.0021, VOYANT(i % 2 ? 'Rouge' : 'Vert', i % 2 ? 0xc42018 : 0x3fae4a)), [0.062, 0.04 - i * 0.015, 0.004]));
  for (const [x, y] of [[-0.075, 0.053], [0.076, -0.053], [-0.075, -0.053]]) g.push(at(S.bolt(0.004, 0, 'zinc', { head: 'button', axis: 'z' }), [x, y, 0.001]));
  return fondre(g);
};

/** Boîte fermée, montée : utilisée par P084 et par la console. */
export function boiteFermee(api, { p = null } = {}) {
  const o = [cuve(), at(couvercle(), [0, 0, D]), verrou(-0.06), verrou(0.055), at(autocollant(), [0, 0, D + 0.012]), at(voyants(), [0, 0, D + 0.0125]), at(poussoir(), [...T.reset, D + 0.012]), at(arret(), [...T.stop, D + 0.012])];
  return fondre(o);
}
const PRISE = [0.046, 0.04];
/** La boîte complète telle que montée sur la console (page 4.6). */
export const boiteConsole = () => fondre(boiteFermee(), at(hdcEmbase(), [W / 2, 0, 0.046]), at(hdcCapot(), [W / 2, 0, 0.046]), at(pose(c016Embase(), [0, 0, 0], [0, 0, -PI / 2]), [-W / 2, -0.035, 0.04]), at(ficheCable(), [-W / 2 - 0.012, -0.035, 0.04]), at(ms3106(), [-0.06, -H / 2, 0.04]), at(ms3106(), [0.055, -H / 2, 0.04]));

export function P084(api, { branche = false } = {}) {
  const y = 0.13;
  api.part('1', at(api.sub('P085', { fermee: true }), [0, y, 0]), [0, 0, 0]);
  api.part('2', at(hdcEmbase(), [W / 2, y, 0.046]), [0.09, 0, 0]);
  api.part('3', at(hdcCapot(), [W / 2, y, 0.046]), [0.19, 0, 0]);
  api.part('5', at(pose(c016Embase(), [0, 0, 0], [0, 0, -PI / 2]), [-W / 2, y - 0.035, 0.04]), [-0.05, 0, 0]);
  api.part('4', at(ficheCable(branche), [-W / 2 - 0.012, y - 0.035, 0.04]), [-0.13, 0, 0]);
  for (const x of [-0.06, 0.055]) api.part('6', at(ms3106(), [x, y - H / 2, 0.04]), [0, -0.09, 0]);
  return { view: { dir: [0.75, 0.45, 1] } };
}

export function P085(api, opts = {}) {
  const f = !!opts.fermee;
  // Page « Security box assembly » : couvercle levé sur sa charnière ; dans P084 la boîte est fermée.
  const a = f ? 0 : -2.35, ch = [0, H / 2 + 0.0024, D + 0.001];
  const surCouvercle = (o) => { const g = new THREE.Group(); const i = new THREE.Group(); i.position.set(-ch[0], -ch[1], 0); i.add(o); g.add(i); g.position.set(...ch); g.rotation.x = a; return g; };
  const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), a);
  const e = (d) => [n.x * d, n.y * d, n.z * d];
  const corps = [cuve(), surCouvercle(couvercle()), verrou(-0.06), verrou(0.055)];
  if (!f) corps.push(at(carte(), [0, 0, 0.012]));
  api.add(fondre(corps));
  api.part('10', surCouvercle(at(fondre(autocollant(), at(voyants(), [0, 0, 0.0005])), [0, 0, 0.012])), e(0.09));
  api.part('11', surCouvercle(at(poussoir(), [...T.reset, 0.012])), e(0.16));
  api.part('12', surCouvercle(at(arret(), [...T.stop, 0.012])), e(0.16));
  api.part('13', surCouvercle(at(contact(true), [...T.reset, -0.012])), e(-0.08));
  api.part('14', surCouvercle(at(contact(false), [...T.stop, -0.012])), e(-0.08));
  if (!f) {
    api.part('7', at(hdcEmbase(), [W / 2, 0, 0.046]), [0.07, 0, 0]);
    api.part('6', at(hdcInsert(), [W / 2 + 0.002, 0, 0.046]), [0.15, 0, 0]);
    api.part('8', at(hdcCapot(), [W / 2, 0, 0.046]), [0.24, 0, 0]);
    api.part('1', at(pose(c016Embase(), [0, 0, 0], [0, 0, -PI / 2]), [-W / 2, -0.035, 0.04]), [-0.05, 0, 0]);
    api.part('2', at(pose(c016Coude(), [0, 0, 0], [0, 0, -PI / 2]), [-W / 2 - 0.008, -0.035, 0.04]), [-0.12, 0, 0]);
    for (const x of [-0.06, 0.055]) {
      api.part('3', at(c016Embase(), [x, -H / 2, 0.04]), [0, -0.05, 0]);
      api.part('4', at(c016Fiche(), [x, -H / 2 - 0.008, 0.04]), [0, -0.13, 0]);
    }
  } else {
    // Dans P084, ces prises portent leurs propres repères : ici, l'intérieur seulement.
    api.part('6', at(hdcInsert(), [W / 2 - 0.02, 0, 0.046]), [0.1, 0, 0]);
  }
  api.part('9', at(pose(socle(), [0, 0, 0], [PI / 2, 0, 0]), [-0.045, 0.035, 0.013]), [0, 0, 0.12]);
  api.part('5', at(pose(relais(), [0, 0, 0], [PI / 2, 0, 0]), [-0.045, 0.035, 0.013]), [0, 0, 0.18]);
  return { view: { dir: f ? [0.75, 0.45, 1] : [-0.5, 0.35, 1] } };
}
