// Blocs et distributeurs de la console (pages 4.4 et 4.4.1). Chaque unité rend ses pièces [{ r, o, e }] dans son propre
// repère : P080 / P081 les montrent pièce par pièce, P079 les reprend assemblées à leur place dans la console.
// Position des cartouches : relevée sur la vue de face 4.1 (à l'échelle) et les vues isométriques 4.4.
import * as S from '../../../viewer/shapes.js';
import {
  PI, fondre, pose, vers, six, droit, coude, bouchon, orifice, cartouche, bouton, ficheDin, bobine, imprime, txt, plaque, arrondi, rJic,
  BLOC, BLOC_ALU, BLOC_BLEU, VALVE, POMPE, LAITON, queue, repete, encre, base, visCreuse, conges, GRIS_FONTE,
} from './outils.js';
const { at, box, cyl, lathe, extrude, group } = S;

const liste = () => { const l = []; const p = (r, o, e) => { l.push({ r: String(r), o, e }); return o; }; return [l, p]; };
/** Toute l'unité fondue en un seul groupe (une seule pièce du niveau supérieur). */
export const uni = (l) => fondre(group(l.map((x) => x.o)));
/** Marquage gravé sur une face (texte noir, fond de la couleur du bloc). */
const grave = (cle, w, h, fond, d, metal = 0.6) => {
  if (fond == null) return encre(cle, w, h, d);
  const g = plaque(cle, arrondi(-w / 2, -h / 2, w / 2, h / 2, 0), 0.0002, fond, d, { rivets: [], metal, rough: 0.42 });
  g.children.splice(0, 1); return g;
};

// ------------------------------------------------------------------ bloc de sécurité n° 2 (repère 45 du schéma)
export function blocSecurite(ref = (n) => n) {
  const [l, p] = liste();
  const W = 0.165, H = 0.125, D = 0.15, t = H;
  const face = (x, y, r) => at(orifice(r, BLOC_ALU), [x, y, D / 2], [PI / 2, 0, 0]);
  p(ref(1), fondre(box(W, H, D, BLOC, { pos: [0, H / 2, 0], r: 0.0016 }), face(-0.052, 0.034, 0.0165), face(0.052, 0.034, 0.0165), face(-0.05, 0.09, 0.0075), face(0, 0.09, 0.0075), face(0.05, 0.09, 0.0075),
    [[-1, 0.02], [1, 0.02], [-1, 0.1], [1, 0.1]].map(([s, y]) => at(orifice(0.0045), [W / 2, y, s * 0.055], [0, 0, -PI / 2])),
    at(grave('gSecu', 0.15, 0.02, null, (x) => { txt(x, 'GA', 25, 6, 7); txt(x, 'DR', 75, 6, 7); txt(x, 'GB', 125, 6, 7); txt(x, 'VA', 23, 16, 7); txt(x, 'VB', 127, 16, 7); }), [0, 0.065, D / 2])), [0, 0, 0]);
  for (const [x, z] of [[-0.062, 0.052], [0.062, 0.052]]) p(ref(7), at(cartouche('reglage', 0.019), [x, t, z]), [0, 0.1, 0]);
  const Q = [[-0.055, 0.008], [0.055, 0.008], [-0.055, -0.042], [0.055, -0.042]];
  Q.forEach(([x, z], i) => {
    p(ref(2), at(fondre(lathe([[0, 0], [0.0205, 0], [0.0205, 0.0012], [0, 0.0012]], 'zinc'), six(0.032, 0.001, 0.02)), [x, t, z]), [0, 0.09, 0]);
    p(ref(i === 0 || i === 3 ? 3 : 6), at(fondre(cyl(0.012, 0.004, 'steel', { pos: [0, 0.022, 0] }), six(0.022, 0.024, 0.034)), [x, t, z]), [0, 0.17, 0]);
  });
  [[0, 0.022, 5, 0], [0, -0.036, 4, PI]].forEach(([x, z, r, rot]) => {
    p(ref(r), at(fondre(six(0.0222, 0, 0.012), cyl(0.0065, 0.066, 'steel', { pos: [0, 0.045, 0] }), at(lathe([[0, 0], [0.013, 0], [0.0155, 0.003], [0.0155, 0.012], [0.012, 0.015], [0, 0.015]], 'plastic', { seg: 8 }), [0, 0.066, 0]), cyl(0.006, 0.0025, 'safety', { pos: [0, 0.0815, 0] })), [x, t, z]), [0, 0.14, 0]);
    p(ref(8), at(bobine(0.019, 0.05), [x, t + 0.014, z], [0, rot + PI / 2, 0]), [0, 0.22, 0]);
    p(ref(9), at(pose(ficheDin(), [0, 0, 0], [0, 0, -PI / 2]), [x + (rot ? -0.0315 : 0.0315), t + 0.04, z], [0, rot, 0]), [rot ? -0.09 : 0.09, 0.22, 0]);
  });
  return l;
}

// ------------------------------------------------------------------ distributeurs à leviers SDS150 et SD25
// Y : dessus du corps (côté leviers), Z : côté leviers, −Z : côté ressorts. Dessus à y = 0.
const ruban = (pts, w, m) => at(extrude(pts, w, m), [0, 0, 0], [0, PI / 2, 0]); // profil (−z, y) épaissi selon X
function levier(L, d, manche) {
  const k = manche;
  return fondre(cyl(d / 2, L * 0.72, 'steel', { pos: [0, L * 0.36, 0], seg: 14 }), six(d * 1.7, L * 0.04, L * 0.04 + d * 0.9),
    lathe([[0, 0], [k * 0.62, 0], [k * 0.7, L * 0.02], [k, L * 0.2], [k * 1.02, L * 0.26], [k * 0.9, L * 0.31], [k * 0.55, L * 0.325], [0, L * 0.325]], 'rubber', { seg: 20, pos: [0, L * 0.675, 0] }));
}
const soufflet = (r, h) => lathe([[0, 0], [r, 0], [r, h * 0.2], [r * 0.82, h * 0.26], [r * 0.9, h * 0.4], [r * 0.66, h * 0.5], [r * 0.74, h * 0.62], [r * 0.45, h * 0.75], [r * 0.45, h], [0, h]], 'rubber', { seg: 24 });

export function sds150(ref = (n) => n) {
  const [l, p] = liste();
  const pas = 0.05, w = pas - 0.0012, H = 0.066, a = 0.05, b = 0.058; // a : devant, b : derrière
  const prof = (h = 0) => conges([[-a, -0.012], [-a + 0.012, h], [b - 0.004, h], [b, -0.006], [b, -H * 0.55], [b - 0.018, -H], [-a + 0.02, -H], [-a, -H * 0.6]], 0.003, 2);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * pas;
    // Section : corps, chapeau de levier à pans coupés devant, orifices A et B dessous.
    p(ref(13), at(fondre(ruban(prof(), w, VALVE),
      at(pose(lathe([[0, -0.021], [0.017, -0.021], [0.0225, -0.013], [0.0225, 0.013], [0.017, 0.021], [0, 0.021]], VALVE, { seg: 8 }), [0, 0, 0], [PI / 2, 0, 0]), [0, -0.034, a + 0.019]),
      lathe([[0, -0.012], [0.0185, -0.012], [0.0185, 0], [0.015, 0.003], [0, 0.003]], VALVE, { seg: 24, pos: [0, -0.008, a + 0.016] }),
      [-0.022, 0.024].map((z) => at(orifice(0.0095, 'zinc'), [0, -H, z], [PI, 0, 0]))), [x, 0, 0]), [x * 1.6, 0, 0]);
    p(ref(14), at(group(soufflet(0.0185, 0.03), levier(0.2, 0.0095, 0.0125)), [x, -0.005, a + 0.016]), [x * 1.6, 0.16, 0.02]);
    p(ref(i < 2 ? 15 : 16), at(lathe(i < 2 ? [[0, 0], [0.0175, 0], [0.0175, 0.03], [0.0155, 0.034], [0.0155, 0.044], [0.012, 0.048], [0, 0.048]] : [[0, 0], [0.0175, 0], [0.0175, 0.034], [0.0145, 0.039], [0, 0.039]], 'zinc', { axis: '-z', seg: 28 }), [x, -0.03, -b]), [x * 1.6, 0, -0.12]);
  }
  const flanc = (s, k) => fondre(at(ruban(conges([[-a + 0.004, -0.01], [-a + 0.016, -0.004], [b * 0.6, -0.004], [b, -0.02], [b, -H * 0.6], [b - 0.02, -H * 1.02], [-a + 0.02, -H * 1.02], [-a + 0.004, -H * 0.6]], 0.004, 2), 0.034, VALVE), [s * (1.5 * pas + 0.017), 0, 0]),
    [[-0.024, 0.03], [-0.024, -0.036], [-0.054, -0.002]].map(([y, z]) => at(pose(six(0.015, 0, 0.008), [0, 0, 0], [0, 0, -s * PI / 2]), [s * (1.5 * pas + 0.034), y, z])),
    at(pose(k, [0, 0, 0], [0, 0, -s * PI / 2]), [s * (1.5 * pas + 0.034), -0.04, 0.01]));
  p(ref(10), flanc(-1, orifice(0.0105, 'zinc')), [-0.16, 0, 0]);
  p(ref(11), flanc(1, orifice(0.0105, 'zinc')), [0.16, 0, 0]);
  p(ref(12), at(vers(fondre(six(0.022, 0, 0.012, 'darkSteel'), cyl(0.0085, 0.018, 'darkSteel', { pos: [0, 0.02, 0] }), six(0.015, 0.027, 0.035, 'darkSteel'), cyl(0.0035, 0.012, 'steel', { pos: [0, 0.04, 0] })), [0, 0, 0], [0, 0, 1]), [1.5 * pas + 0.018, -0.03, a - 0.004]), [0.16, 0, 0.14]);
  return l;
}

export function sd25(ref = (n) => n) {
  const [l, p] = liste();
  const pas = 0.0665, w = pas - 0.0014, H = 0.094, a = 0.068, b = 0.082;
  const prof = conges([[-a, -0.016], [-a + 0.018, 0], [b - 0.03, 0], [b - 0.022, -0.008], [b, -0.012], [b, -H * 0.5], [b - 0.02, -H], [-a + 0.025, -H], [-a, -H * 0.62]], 0.004, 2);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * pas;
    p(ref(21), at(fondre(ruban(prof, w, VALVE),
      // Boîte de levier rapportée (fonte claire) et ses vis.
      box(0.042, 0.036, 0.04, GRIS_FONTE, { pos: [0, -0.04, a + 0.019], r: 0.005 }), lathe([[0, 0], [0.0235, 0], [0.022, 0.012], [0.016, 0.016], [0, 0.016]], GRIS_FONTE, { pos: [0, -0.024, a + 0.022] }),
      [-1, 1].map((s) => at(visCreuse(0.006, 0.01), [s * 0.026, -0.05, a], [PI / 2, 0, 0])),
      [-0.03, 0.036].map((z) => fondre(at(queue(0.013, 0.004, LAITON), [0, -H, z], [PI, 0, 0]), at(six(0.032, 0, 0.009, LAITON), [0, -H - 0.009, z])))), [x, 0, 0]), [x * 1.6, 0, 0]);
    p(ref(i === 0 ? 22 : 23), at(lathe(i === 0 ? [[0, 0], [0.021, 0], [0.021, 0.04], [0.018, 0.045], [0.018, 0.058], [0.014, 0.062], [0, 0.062]] : [[0, 0], [0.021, 0], [0.021, 0.042], [0.017, 0.05], [0, 0.05]], 'zinc', { axis: '-z', seg: 28 }), [x, -0.045, -b]), [x * 1.6, 0, -0.14]);
    if (i) p(ref(24), at(group(soufflet(0.021, 0.034), levier(0.26, 0.0115, 0.0155)), [x, -0.009, a + 0.022]), [x * 1.6, 0.2, 0.03]);
  }
  // Manche à gâchette (vissage-dévissage) : garde ronde, poignée à bourrelets, bouton au bout.
  const bourrelets = []; for (let k = 0; k < 6; k++) { const y = 0.202 + k * 0.0088; bourrelets.push([0.0165, y], [0.0182, y + 0.0022], [0.0182, y + 0.005], [0.0165, y + 0.0072]); }
  p(ref(20), at(fondre(soufflet(0.021, 0.034), cyl(0.006, 0.13, 'steel', { pos: [0, 0.07, 0], seg: 14 }),
    lathe([[0, 0.112], [0.012, 0.112], [0.017, 0.118], [0.029, 0.124], [0.0305, 0.128], [0.029, 0.131], [0.0165, 0.134], [0.0145, 0.142], [0.0165, 0.17], [0.0165, 0.2], ...bourrelets, [0.0172, 0.257], [0.0172, 0.268], [0.0135, 0.274], [0, 0.274]], 'rubber', { seg: 28 }),
    box(0.02, 0.0035, 0.006, 'plastic', { pos: [0, 0.2745, 0] }), box(0.008, 0.022, 0.006, 'plastic', { pos: [0, 0.19, 0.0175], r: 0.002 }),
    cyl(0.0032, 0.1, 'plastic', { pos: [0, 0.065, -0.011], seg: 10 })), [-pas, -0.009, a + 0.022]), [-pas * 1.6, 0.24, 0.03]);
  const X = 1.5 * pas;
  const flanc = (s, ep) => fondre(at(ruban(conges([[-a + 0.004, -0.02], [-a + 0.03, -0.004], [b * 0.55, -0.004], [b, -0.026], [b, -H * 0.62], [b - 0.022, -H * 1.02], [-a + 0.028, -H * 1.02], [-a + 0.004, -H * 0.66]], 0.005, 2), ep, VALVE), [s * (X + ep / 2), 0, 0]),
    [[-0.03, 0.046], [-0.03, -0.052], [-0.078, 0]].map(([y, z]) => at(pose(six(0.018, 0, 0.009), [0, 0, 0], [0, 0, -s * PI / 2]), [s * (X + ep), y, z])));
  p(ref(17), fondre(flanc(1, 0.044), at(pose(bouchon(20, { mat: LAITON }), [0, 0, 0], [0, 0, -PI / 2]), [X + 0.044, -0.045, -0.012])), [0.2, 0, 0]);
  p(ref(18), fondre(flanc(-1, 0.03), at(pose(bouchon(16, { mat: LAITON }), [0, 0, 0], [0, 0, PI / 2]), [-X - 0.03, -0.045, -0.012])), [-0.2, 0, 0]);
  p(ref(19), at(vers(fondre(six(0.027, 0, 0.014, 'darkSteel'), cyl(0.0105, 0.02, 'darkSteel', { pos: [0, 0.024, 0] }), six(0.019, 0.032, 0.041, 'darkSteel'), cyl(0.0042, 0.014, 'steel', { pos: [0, 0.047, 0] })), [0, 0, 0], [0, 0, 1]), [X + 0.023, -0.042, a - 0.004]), [0.2, 0, 0.18]);
  return l;
}

// ------------------------------------------------------------------ bloc synchro (repère 65), face des cartouches vers +Y
export function blocSynchro(ref = (n) => n) {
  const [l, p] = liste();
  const W = 0.203, H = 0.105, D = 0.205;
  p(ref(25), fondre(box(W, H, D, BLOC_BLEU, { pos: [0, H / 2, 0], r: 0.0016 }), at(cyl(0.014, 0.018, BLOC_BLEU, { axis: 'x' }), [-W / 2 - 0.008, 0.045, 0.02]),
    [[0.03, 0.05], [0.03, -0.04], [0.07, 0.005]].map(([y, z]) => at(orifice(0.011), [-W / 2, y, z], [0, 0, PI / 2])),
    [[-0.05, 0.05], [0.03, 0.05]].map(([x, z]) => at(pose(bouchon(12), [0, 0, 0], [PI, 0, 0]), [x, 0, z]))), [0, 0, 0]);
  const P = (r, x, z, g, af, e = 0.1) => p(ref(r), at(cartouche(g, af), [x, H, z]), [0, e, 0]);
  P(30, -0.0415, -0.0725, 'ecrou', 0.019); P(30, -0.0415, 0.0695, 'ecrou', 0.019);
  P(31, 0.0015, -0.0725, 'double', 0.021); P(31, 0.0015, 0.0695, 'double', 0.021);
  P(29, -0.0635, -0.0395, 'ecrou', 0.0254); P(29, -0.0635, 0.0375, 'ecrou', 0.0254);
  P(27, -0.0155, -0.0395, 'reglage', 0.0222); P(27, -0.0185, 0.0425, 'reglage', 0.0222);
  P(28, -0.0035, -0.0005, 'selecteur', 0.024, 0.13);
  // Distributeur manuel 4WMM10 : corps, plaque du fabricant, tête de commande et tige à boule.
  p(ref(26), fondre(box(0.075, 0.064, 0.108, BLOC_BLEU, { pos: [0.0625, H + 0.032, -0.012], r: 0.002 }), box(0.042, 0.052, 0.05, BLOC_BLEU, { pos: [0.0625, H + 0.03, -0.09], r: 0.004 }),
    [[0.031, 0.034], [0.094, 0.034], [0.031, -0.058], [0.094, -0.058]].map(([x, z]) => at(visCreuse(0.008, 0.01), [x, H + 0.0585, z])),
    at(pose(grave('g4wmm', 0.05, 0.036, 0x1b1c1e, (x) => { x.fillStyle = '#e8e6e4'; x.fillRect(24, 3, 23, 10); txt(x, 'Rexroth', 35.5, 8, 5.4, { coul: '#c4122f' }); txt(x, '4WMM10D03XF', 25, 19, 5, { coul: '#d8d8d8' }); txt(x, 'P max 315 bar', 25, 27, 4, { coul: '#b8b8b8', gras: false }); }, 0), [0, 0, 0], [-PI / 2, 0, 0]), [0.0625, H + 0.0642, -0.012]),
    at(fondre(lathe([[0, 0], [0.015, 0], [0.0165, 0.006], [0.012, 0.014], [0.014, 0.02], [0.0085, 0.026], [0, 0.026]], 'rubber', { seg: 24 }), cyl(0.0042, 0.095, 'steel', { pos: [0, 0.068, 0], seg: 14 }),
      lathe([[0, 0.108], [0.006, 0.108], [0.0135, 0.124], [0.0145, 0.131], [0.012, 0.139], [0, 0.142]], 'plastic', { seg: 24 })), [0.0625, H + 0.056, -0.096])), [0, 0.2, 0]);
  return l;
}

// ------------------------------------------------------------------ distributeur électrique SWH-G02 (D03), étiquette vers +Y
export function swh(ref = (n) => n) {
  const [l, p] = liste();
  p(ref(32), fondre(box(0.064, 0.044, 0.046, POMPE, { pos: [0, 0.022, 0], r: 0.0015 }), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => at(visCreuse(0.005, 0.01), [a * 0.0235, 0.0405, b * 0.0165])),
    at(pose(grave('gSwh', 0.036, 0.044, 0x2f6f96, (x) => { x.fillStyle = '#d9b64a'; x.fillRect(0, 3, 36, 4); x.fillRect(0, 37, 36, 4); txt(x, 'NORTHMAN', 18, 13, 5.2, { coul: '#fff' }); txt(x, 'SWH-G02-C2', 18, 21, 5, { coul: '#fff' }); txt(x, 'D12-20', 18, 28, 5, { coul: '#fff' }); }, 0.1), [0, 0, 0], [-PI / 2, 0, 0]), [0, 0.0442, 0]),
    at(grave('gApt', 0.05, 0.014, null, (x) => txt(x, 'A   P   T', 25, 7.5, 11, { coul: '#9a9ca0' }), 0.1), [0, 0.012, 0.0231]), box(0.026, 0.006, 0.0012, POMPE, { pos: [0, 0.03, 0.0236] })), [0, 0, 0]);
  for (const s of [-1, 1]) {
    p(ref(34), at(pose(fondre(cyl(0.0215, 0.05, POMPE, { pos: [0, 0.026, 0] }), box(0.041, 0.028, 0.034, POMPE, { pos: [-0.012, 0.026, 0], r: 0.003 }), S.gear(0.0165, 0.0185, 8, 0.017, 'plastic', { axis: 'y', pos: [0, 0.06, 0] }), lathe([[0, 0.05], [0.0165, 0.05], [0.0165, 0.066], [0.013, 0.071], [0, 0.071]], 'plastic', { seg: 24 }), cyl(0.0055, 0.002, 'steel', { pos: [0, 0.0715, 0], seg: 14 })), [0, 0, 0], [0, 0, -PI / 2]), [s * 0.032, 0.022, 0], s < 0 ? [0, PI, 0] : null), [s * 0.11, 0, 0]);
    p(ref(33), at(ficheDin(), [s * 0.057, 0.0425, 0], [0, s > 0 ? -PI / 2 : PI / 2, 0]), [s * 0.11, 0.09, 0]);
  }
  // Le côté fiche du corps de bobine de gauche est retourné par la symétrie : on le garde vers le haut.
  l.filter((q) => q.r === String(ref(34)) && q.o.position.x < 0).forEach((q) => { q.o.rotation.set(0, PI, 0); });
  return l;
}

// ------------------------------------------------------------------ bloc pompe à eau et malaxeur (repère 66), cartouches vers +Y
export function blocEau(ref = (n) => n) {
  const [l, p] = liste();
  const W = 0.135, H = 0.12, D = 0.155;
  const f = (x, y, r) => at(orifice(r), [x, y, D / 2], [PI / 2, 0, 0]);
  p(ref(3), fondre(box(W, H, D, BLOC_BLEU, { pos: [0, H / 2, 0], r: 0.0016 }), f(-0.045, 0.09, 0.0125), f(-0.045, 0.062, 0.008), f(0.042, 0.092, 0.0085), f(0.035, 0.03, 0.0085), at(orifice(0.0095), [0.01, H, 0.0]),
    at(pose(grave('gEau', 0.09, 0.016, null, (x) => txt(x, '2011F03-06744-51', 45, 8, 9), 0.3), [0, 0, 0], [-PI / 2, 0, 0]), [0, H + 0.0001, 0.069])), [0, 0, 0]);
  const P = (r, x, z, g, af, e = 0.1) => p(ref(r), at(cartouche(g, af), [x, H, z]), [0, e, 0]);
  const tige = (r, x, z) => {
    p(ref(r), at(fondre(lathe([[0, 0], [0.0145, 0], [0.0145, 0.0008], [0, 0.0008]], 'zinc'), six(0.0222, 0, 0.018), cyl(0.0088, 0.012, 'steel', { pos: [0, 0.024, 0] }), six(0.013, 0.03, 0.034, 'darkSteel')), [x, H, z]), [0, 0.09, 0]);
    p(ref(12), at(bouton(0.0148, 0.021), [x, H + 0.034, z]), [0, 0.17, 0]);
  };
  tige(7, -0.043, 0.05); tige(5, -0.043, -0.0525);
  P(13, -0.043, 0.0, 'selecteur', 0.0222, 0.12); P(13, 0.003, -0.0525, 'selecteur', 0.0222, 0.12);
  P(6, 0.047, -0.0525, 'chapeau', 0.0205); P(8, 0.003, 0.035, 'chapeau', 0.0222); P(9, 0.047, 0.05, 'ecrou', 0.0222);
  p(ref(11), at(pose(bouchon(12), [0, 0, 0], [PI / 2, 0, 0]), [-0.005, 0.062, D / 2]), [0, 0, 0.09]);
  for (const z of [0.045, -0.045]) p(ref(10), base(coude(12), [W / 2, 0.05, z], [1, 0, 0], [0, -1, 0]), [0.1, 0, 0]);
  for (const y of [0.035, 0.085]) p(ref(4), at(pose(cartouche('ecrou', 0.0222), [0, 0, 0], [0, 0, PI / 2]), [-W / 2, y, 0.025]), [-0.09, 0, 0]);
  const pt = () => repete('snk', () => fondre(six(0.017, 0, 0.012), cyl(0.0085, 0.02, 'zinc', { pos: [0, 0.02, 0], seg: 18 }), S.gear(0.0098, 0.0105, 20, 0.012, 'zinc', { axis: 'y', pos: [0, 0.026, 0] }), cyl(0.0088, 0.003, 'plastic', { pos: [0, 0.0335, 0], seg: 18 })));
  for (const [x, y] of [[-0.043, 0.085], [0.0, 0.085], [0.012, 0.045]]) p(ref(14), at(pose(pt(), [0, 0, 0], [-PI / 2, 0, 0]), [x, y, -D / 2]), [0, 0, -0.09]);
  return l;
}

// ------------------------------------------------------------------ bloc d'avance (repère 64), cartouches vers +Z
export function blocAvance(ref = (n) => n) {
  const [l, p] = liste();
  const W = 0.19, H = 0.12, D = 0.255;
  const h = (x, z, r) => at(orifice(r), [x, H, z]), c = (y, z, r) => at(orifice(r), [-W / 2, y, z], [0, 0, PI / 2]);
  p(ref(1), fondre(box(W, H, D, BLOC_ALU, { pos: [0, H / 2, 0], r: 0.0016 }), h(-0.03, 0.04, 0.0165), h(0.045, 0.055, 0.0165), h(-0.08, 0.1, 0.0045), h(0.08, 0.1, 0.0045), h(-0.08, -0.115, 0.0045), h(0.08, -0.115, 0.0045),
    c(0.085, 0.085, 0.0195), c(0.035, 0.08, 0.0125), c(0.055, 0.0, 0.0125), c(0.06, -0.085, 0.0125),
    at(pose(grave('gAv', 0.12, 0.012, null, (x) => { txt(x, 'VA2', 25, 6, 9); txt(x, 'VB2', 98, 6, 9); }, 0.75), [0, 0, 0], [-PI / 2, 0, 0]), [0, H + 0.0001, 0.085])), [0, 0, 0]);
  for (const x of [-0.0325, 0.0325]) p(ref(2), at(pose(fondre(lathe([[0, 0], [0.024, 0], [0.024, 0.001], [0, 0.001]], 'zinc'), six(0.0318, 0, 0.024), lathe([[0, 0.024], [0.0158, 0.024], [0.0145, 0.052], [0.0125, 0.055], [0, 0.055]], 'steel'), six(0.0145, 0.055, 0.061), lathe([[0, 0.0612], [0.0035, 0.0612], [0.0035, 0.0614], [0, 0.0614]], 'blackOxide', { seg: 6 })), [0, 0, 0], [PI / 2, 0, 0]), [x, 0.058, D / 2]), [0, 0, 0.12]);
  return l;
}

// ------------------------------------------------------------------ pages
/** Pose une unité sur la page : ses pièces, déplacées ensemble (vue éclatée dans le repère de l'unité). */
function etale(api, l, pos) {
  for (const { r, o, e } of l) { o.position.x += pos[0]; o.position.y += pos[1]; o.position.z += pos[2]; api.part(r, o, e); }
}
export function P080(api) {
  etale(api, blocSecurite(), [-0.36, 0, -0.2]);
  etale(api, sds150(), [0.0, 0.069, -0.2]);
  etale(api, sd25(), [0.42, 0.105, -0.2]);
  etale(api, swh(), [-0.3, 0, 0.2]);
  etale(api, blocSynchro(), [0.16, 0.012, 0.22]);
  return { view: { dir: [0.35, 0.75, 1] } };
}
export function P081(api) {
  etale(api, blocEau(), [-0.2, 0, 0]);
  etale(api, blocAvance(), [0.2, 0, 0]);
  return { view: { dir: [0.75, 0.75, 1] } };
}
