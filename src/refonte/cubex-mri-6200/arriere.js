// Arrière de la 6200 dans le repère de la machine (P01) : console électrique 600 V, plateforme, gyrophare. D'après les photos.
import { S, THREE, M, G, T, PI, fondre, rr, arc, conge, bloc, hss, pliage, tuyau, tourne, texte, imprime } from '../cubex-mri-5200/outils.js';
import { logo, perforee, cordon, soud, tz, tx, ty, vis } from './commun6200.js';

const m = 'red';
// ============================================================ 6 : console électrique
const CX0 = -0.245, CX1 = 0.0005, CY0 = 0.6, CY1 = 1.478, CZ0 = -0.3, CZ1 = 0.25;
const PE = [[-0.1, 0.12], [-0.1, 0.02], [-0.1, -0.18]];       // presse-étoupes du dessous
export const CABLES_CONSOLE = PE.map(([x, z]) => [[x, CY0 - 0.044, z], [0, -1, 0]]);
const danger = (w) => imprime('danger600', w, w * 0.72, (g, W, H) => {
  g.fillStyle = '#c8161d'; g.fillRect(W * 0.03, H * 0.04, W * 0.94, H * 0.3); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.23}px Arial, sans-serif`; g.fillText('DANGER', W / 2, H * 0.2);
  g.fillStyle = '#f0c419'; g.beginPath(); g.moveTo(W * 0.2, H * 0.42); g.lineTo(W * 0.36, H * 0.9); g.lineTo(W * 0.04, H * 0.9); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(W * 0.215, H * 0.52); g.lineTo(W * 0.165, H * 0.71); g.lineTo(W * 0.2, H * 0.71); g.lineTo(W * 0.18, H * 0.86); g.lineTo(W * 0.24, H * 0.66); g.lineTo(W * 0.205, H * 0.66); g.fill();
  g.font = `900 ${H * 0.25}px Arial, sans-serif`; g.fillText('600 V', W * 0.67, H * 0.56); g.font = `700 ${H * 0.11}px Arial, sans-serif`; g.fillText('60 Hz  3 PH', W * 0.67, H * 0.8);
}, { fond: '#f3f3ee' });
const NOMS = ['600 V', 'PHASE', 'CONTROL', 'OIL LEVEL', 'WATER PRESS.', 'OIL TEMP.'];
export function consoleArriere() {
  const g = G(), c = 'grey', xm = (CX0 + CX1) / 2, ym = (CY0 + CY1) / 2, zm = (CZ0 + CZ1) / 2, W = CZ1 - CZ0, H = CY1 - CY0, xf = CX0 - 0.024;
  // caisse, gorge du joint, porte à bords pliés, pavillon
  g.add(T(S.box(CX1 - CX0, H, W, c, { r: 0.006 }), [xm, ym, zm]), T(S.box(0.004, H - 0.018, W - 0.018, 'rubber'), [CX0 - 0.0015, ym, zm]), T(S.box(0.021, H - 0.008, W - 0.008, c, { r: 0.007 }), [CX0 - 0.0135, ym, zm]));
  g.add(bloc(CX0 - 0.034, CX0 + 0.05, CY1 - 0.001, CY1 + 0.004, CZ0 - 0.004, CZ1 + 0.004, c, 0.0015), bloc(CX0 - 0.034, CX0 - 0.03, CY1 - 0.016, CY1 + 0.003, CZ0 - 0.004, CZ1 + 0.004, c, 0.001));
  for (const y of [CY0 + 0.09, ym, CY1 - 0.09]) g.add(T(S.cyl(0.0075, 0.062, 'zinc', { seg: 16 }), [CX0 - 0.004, y, CZ1 + 0.005]), T(S.cyl(0.004, 0.072, 'steel', { seg: 12 }), [CX0 - 0.004, y, CZ1 + 0.005]), T(S.box(0.026, 0.05, 0.003, 'zinc'), [CX0 + 0.012, y, CZ1 + 0.0012]));
  // cadre intérieur en relief et vis des serrures quart de tour
  for (const y of [CY0 + 0.1, CY1 - 0.1]) g.add(T(S.cyl(0.013, 0.005, 'zinc', { axis: 'x', seg: 24 }), [xf - 0.002, y, CZ0 + 0.032]), T(S.box(0.003, 0.015, 0.003, 'black'), [xf - 0.005, y, CZ0 + 0.032]));
  // sectionneur à poignée rouge et jaune
  const zs = CZ0 + 0.09, ys = CY1 - 0.13;
  g.add(T(tx(rr(0.09, 0.1, 0.006, 3), 0.005, 'safety'), [xf - 0.0025, ys, zs]), T(S.cyl(0.03, 0.02, 'red', { axis: 'x', seg: 32 }), [xf - 0.014, ys, zs]), T(tx(conge([[-0.011, -0.038, 0.006], [0.011, -0.038, 0.006], [0.0085, 0.05, 0.006], [-0.0085, 0.05, 0.006]], 0, 4), 0.017, 'red'), [xf - 0.031, ys, zs]), T(texte('ON', 0.02, 0.009, { cadre: false }), [xf - 0.0055, ys + 0.043, zs + 0.03], [0, -PI / 2, 0]), T(texte('OFF', 0.02, 0.009, { cadre: false }), [xf - 0.0055, ys - 0.0, zs + 0.0375], [0, -PI / 2, 0]));
  // six voyants verts étiquetés, trois boutons, sélecteur
  NOMS.forEach((t, i) => {
    const z = -0.075 + (i % 3) * 0.105, y = ys + 0.035 - Math.floor(i / 3) * 0.1;
    g.add(T(S.lathe([[0.0135, 0], [0.0165, 0], [0.0165, 0.004], [0.0145, 0.009], [0.0122, 0.009]], 'zinc', { axis: 'x', seg: 28 }), [xf, y, z], [0, PI, 0]), T(S.lathe([[0, 0], [0.0122, 0], [0.0122, 0.01], [0.0095, 0.016], [0, 0.018]], 'repereVert', { axis: 'x', seg: 26 }), [xf, y, z], [0, PI, 0]), T(texte(t, 0.066, 0.0125, { fond: '#1b1c1f', encre: '#f2f2ee', cadre: false }), [xf - 0.0008, y - 0.031, z], [0, -PI / 2, 0]));
  });
  [['START', 'green'], ['STOP', 'red'], ['RESET', 'black']].forEach(([t, col], i) => { const z = -0.075 + i * 0.105, y = ys - 0.185; g.add(T(S.ring(0.0175, 0.012, 0.007, 'zinc', { axis: 'x' }), [xf - 0.0035, y, z]), T(S.cyl(i === 1 ? 0.02 : 0.012, i === 1 ? 0.012 : 0.01, col, { axis: 'x', seg: 28 }), [xf - (i === 1 ? 0.016 : 0.007), y, z]), T(texte(t, 0.045, 0.0125, { fond: '#1b1c1f', encre: '#f2f2ee', cadre: false }), [xf - 0.0008, y - 0.033, z], [0, -PI / 2, 0])); });
  g.add(T(danger(0.16), [xf - 0.0008, ys - 0.36, 0.03], [0, -PI / 2, 0]), T(logo(0.22), [xf - 0.0008, ys - 0.53, 0.0], [0, -PI / 2, 0]));
  // équerres soudées à la paroi du réservoir, deux boulons chacune ; presse-étoupes et bouchons dessous
  for (const y of [CY0 + 0.06, CY1 - 0.06]) for (const s of [1, -1]) { const z = s > 0 ? CZ1 : CZ0; g.add(bloc(-0.052, 0.002, y - 0.02, y + 0.02, z + s * 0.0005, z + s * 0.0055, m, 0.0015), vis([[-0.032, y, z + s * 0.0055]], 0.0095, { axis: s > 0 ? 'z' : '-z' })); }
  for (const [x, z] of PE) g.add(T(S.nut(0.036, 0.012, 'plastic'), [x, CY0 - 0.006, z]), T(tourne([[0, -0.044], [0.0115, -0.044], [0.015, -0.034], [0.0165, -0.014], [0, -0.014]], 'plastic', 'y', undefined, 22), [x, CY0, z]));
  return fondre(g);
}

// ============================================================ 7 : plateforme arrière
const ZP = 0.735, XA = -0.72, XB = -0.325, Y0 = 0.345, Y1 = 1.5;
/** Panneau latéral : cadre en tube plat, montant central, deux tôles perforées, main courante, crochet à boyaux. */
function panneau(s) {
  const g = G(), z = s * ZP, t = 0.032, l = 0.038, xm = (XA + XB) / 2;
  const tube = (a, b) => hss([a[0], a[1], z], [b[0], b[1], z], t, l, m, { haut: Math.abs(a[0] - b[0]) > 0.01 ? [0, 1, 0] : [1, 0, 0], t: 0.004 });
  g.add(tube([XA + l / 2, Y0], [XA + l / 2, Y1 - 0.002]), tube([XB - l / 2, Y0], [XB - l / 2, Y1 - 0.002]), tube([XA, Y1 - l / 2], [XB, Y1 - l / 2]), tube([XA + l, Y0 + l / 2], [XB - l, Y0 + l / 2]), tube([xm, Y0 + l], [xm, Y1 - l]));
  const w = (XB - XA) / 2 - l * 1.5 + 0.012, h = Y1 - Y0 - 2 * l + 0.012;
  for (const q of [-1, 1]) {
    const cx = xm + q * ((XB - XA) / 4 - l / 4);
    g.add(T(perforee(w, h, 0.003, { m: M.grisPanier, px: 0.042, py: 0.0305, l: 0.03, e: 0.0125, marge: 0.012 }), [cx, (Y0 + Y1) / 2, z + s * 0.006]));
    for (const y of [Y0 + l + 0.002, Y1 - l - 0.002]) g.add(soud([[cx - w * 0.4, y, z + s * 0.009], [cx + w * 0.4, y, z + s * 0.009]], 0.0045));
  }
  // onglets et pieds soudés
  for (const x of [XA + l / 2, XB - l / 2]) g.add(soud([[x - l / 2, Y0 + 0.002, z + s * (t / 2 + 0.001)], [x + l / 2, Y0 + 0.002, z + s * (t / 2 + 0.001)]], 0.007));
  g.add(soud([[XA + 0.003, Y1 - 0.003, z + s * (t / 2)], [XA + l, Y1 - l, z + s * (t / 2)]], 0.004), soud([[XB - 0.003, Y1 - 0.003, z + s * (t / 2)], [XB - l, Y1 - l, z + s * (t / 2)]], 0.004));
  // main courante : tube bleu foncé cintré, du haut du panneau au tiers inférieur (photo)
  g.add(tuyau([[XA + 0.01, Y1 - 0.02, z], [-0.805, Y1 - 0.02, z], [-0.805, 0.86, z], [XA + 0.01, 0.86, z]], 0.0165, 'blue', { rc: 0.075, radial: 20 }));
  for (const y of [Y1 - 0.02, 0.86]) g.add(T(cordon(0.0175, 0.006, 'blue', 'x'), [XA - 0.001, y, z]));
  // crochet plat pour le boyau d'air enroulé (photos), soudé à la traverse haute
  g.add(T(tx(conge([[0, 0.06, 0.008], [0.045, 0.06, 0.02], [0.075, -0.03, 0.02], [0.105, -0.03, 0.014], [0.165, 0.09, 0.012], [0.185, 0.082, 0.01], [0.135, -0.075, 0.03], [0.05, -0.075, 0.03], [0.0, 0.0, 0.01]].map(([a, b, r]) => [s * a * 0.8, b, r]), 0, 5), 0.0127, m), [xm, Y1 - 0.14, z + s * 0.0155]));
  g.add(soud([[xm + 0.0075, Y1 - 0.135, z + s * 0.0165], [xm + 0.0075, Y1 - 0.085, z + s * 0.0165]], 0.006));
  return g;
}
export function plateforme() {
  const g = G(), yt = 0.303, hs = 0.0475;
  // deux longerons sous le châssis, platines boulonnées aux flancs, traverses
  for (const s of [1, -1]) {
    const z = s * 0.5385;
    g.add(hss([-0.805, yt, z], [0.09, yt, z], hs, hs, m, { creux: true, t: 0.0048 }));
    g.add(tz(conge([[-0.215, 0.327], [0.075, 0.327], [0.075, 0.44, 0.02], [-0.06, 0.55, 0.02], [-0.215, 0.55, 0.01]], 0, 4), 0.0127, m, { z: s * 0.5018 + s * 0.0001 }), vis([[-0.19, 0.445], [-0.19, 0.525], [-0.1, 0.445], [-0.1, 0.525], [0.045, 0.4]].map(([a, b]) => [a, b, s * 0.508]), 0.0159, { axis: s > 0 ? 'z' : '-z' }));
    g.add(soud([[-0.21, 0.328, s * 0.5095], [0.07, 0.328, s * 0.5095]], 0.008));
    g.add(hss([-0.805, yt + 0.0215, s * ZP], [-0.285, yt + 0.0215, s * ZP], 0.038, 0.0445, m, { t: 0.004 }));
  }
  for (const x of [-0.781, -0.545, -0.275]) g.add(hss([x, yt, -ZP + 0.018], [x, yt, ZP - 0.018], hs - 0.0005, hs - 0.0005, m, { t: 0.0048 }));
  // plancher caillebotis : barres porteuses et torsades, cornière de rive
  const y1 = 0.3535, x0 = -0.78, x1 = -0.258, zz = 0.712;
  for (let i = 0; i <= 47; i++) { const z = -zz + (i * 2 * zz) / 47; { const b = T(S.box(1, 1, 1, 'galva'), [(x0 + x1) / 2, y1 - 0.0133, z]); b.geometry = new THREE.BoxGeometry(x1 - x0, 0.0265, 0.0044); g.add(b); }; }
  for (let i = 0; i <= 10; i++) { const x = x0 + 0.01 + (i * (x1 - x0 - 0.02)) / 10; g.add(T(S.box(0.006, 0.006, 2 * zz, 'galva'), [x, y1 - 0.0035, 0], [0, 0, 0.5])); }
  for (const x of [x0 - 0.002, x1 + 0.002]) g.add(bloc(x - 0.0025, x + 0.0025, y1 - 0.0275, y1 + 0.001, -zz - 0.003, zz + 0.003, 'galva'));
  for (const [x, z] of [[-0.545, -0.5], [-0.545, 0.5], [-0.545, 0]]) g.add(bloc(x - 0.02, x + 0.02, y1 - 0.0005, y1 + 0.003, z - 0.02, z + 0.02, 'galva', 0.001), vis([[x, y1 + 0.003, z]], 0.0095));
  g.add(panneau(1), panneau(-1));
  return fondre(g);
}

// ============================================================ 11 : gyrophare
/** Gyrophare ambre boulonné au couvercle avant du réservoir ; son câble descend dans le presse-étoupe du couvercle. */
export function gyrophare() {
  const x = 0.1, z = 0.07, y = 1.527, g = G();
  g.add(T(G(ty(rr(0.13, 0.11, 0.012, 4), 0.0048, 'black', { y: 0.0024 }), vis([[-0.052, 0.0048, -0.042], [0.052, 0.0048, -0.042], [-0.052, 0.0048, 0.042], [0.052, 0.0048, 0.042]], 0.0064),
    tourne([[0, 0.0045], [0.05, 0.0045], [0.052, 0.007], [0.052, 0.03], [0.056, 0.033], [0.056, 0.042], [0.053, 0.046], [0, 0.046]], 'black', 'y', undefined, 48),
    tourne([[0.0475, 0.046], ...Array.from({ length: 7 }, (_, k) => [[0.0475, 0.05 + k * 0.0112], [0.0487, 0.0535 + k * 0.0112], [0.0475, 0.057 + k * 0.0112]]).flat(), [0.0475, 0.128], [0.044, 0.146], [0.035, 0.158], [0.018, 0.165], [0, 0.1665]], 'lampAmber', 'y', undefined, 48),
    T(S.cyl(0.011, 0.05, 'zinc', { seg: 20 }), [0, 0.07, 0]), T(tourne([[0, 0], [0.012, 0], [0.013, 0.02], [0.009, 0.03], [0, 0.031]], 'lamp', 'y', undefined, 18), [0, 0.092, 0]), T(tz(arc(0, 0, 0.034, 100, 260, 10).concat(arc(0, 0, 0.0325, 260, 100, 10)), 0.05, 'chrome'), [0, 0.1, 0], [PI / 2, 0, 0]),
    ...[0, 1, 2].map((k) => { const a = 0.4 + (k * 2 * PI) / 3; return vis([[Math.cos(a) * 0.052, 0.042, Math.sin(a) * 0.052]], 0.0045, { rondelle: false }); })), [x, y, z]));
  g.add(tuyau([[x - 0.05, y + 0.02, z - 0.0], [x - 0.085, y + 0.02, z], [x - 0.085, y - 0.006, z]], 0.0042, 'rubber', { rc: 0.014, radial: 10 }), T(S.nut(0.016, 0.008, 'plastic'), [x - 0.085, y + 0.003, z]));
  return fondre(g);
}
