// Réservoir hydraulique de 110 gal (page 3.6) et filtre de retour RTF-47 (page 3.7). Cuve 1 105 × 405 × 926 mm, relevée
// sur les vues 3.0 et 3.1. Repère : cuve centrée en x et z, fond à y = Y0, bout « panneaux avant » vers +X.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { PI, fondre, pose, base, six, droit, coude, queue, bouchon, boulon, rondelle, rNpt, arrondi, IVOIRE, imprime, plaque, txt, repete, nez } from './outils.js';
import { etiquette } from '../pose-boyau.js';
const { at, box, cyl, lathe, extrude, group, ring } = S;

export const Y0 = 0.36, HT = 0.405, LX = 0.5525, LZ = 0.463;
const T = 0.006;
export const TAMPONS = [[0.3325, 0], [-0.1575, 0]];
const FILTRES = [[-0.4775, 0.355, -PI / 2], [-0.4775, -0.15, 0]];
const PLATINES = [[-0.1575, 0.355], [-0.4775, -0.368]];
const COUDE_8 = -PI / 4; // sortie du coude de remplissage : vers le coin −X +Z, d'où descend le boyau du collecteur
const RB = 0.128;

// ------------------------------------------------------------------ filtre RTF-47 : bride à y = 0, sortie vers +Z
export function P073(api, opts = {}) {
  const dehors = 'castAlu', y = opts.enPlace ? 0 : 0.3;
  const caches = opts.enPlace ? new Set(['3', '8', '9', '10', '11']) : new Set(); // enfermés dans la tête : dessinés à la page 3.7
  const p = (r, o, e) => { if (caches.has(r)) return o; o.position.y += y; return api.part(r, o, e); };
  // Tête coulée : bride carrée, fût, dessus carré, bride d'orifice à quatre bossages.
  p('5', fondre(at(extrude(arrondi(-0.07, -0.07, 0.07, 0.07, 0.012), 0.009, dehors, { holes: [[0, 0, 0.0565], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.059, b * 0.059, 0.0045])] }), [0, 0.0045, 0], [PI / 2, 0, 0]),
    lathe([[0.053, 0.007], [0.0625, 0.007], [0.059, 0.02], [0.059, 0.07], [0.053, 0.07]], dehors, { seg: 40 }),
    at(extrude(arrondi(-0.06, -0.06, 0.06, 0.06, 0.014), 0.02, dehors, { holes: [[0, 0, 0.0535]] }), [0, 0.079, 0], [PI / 2, 0, 0]),
    at(lathe([[0.0245, 0.048], [0.034, 0.048], [0.034, 0.066], [0.0245, 0.066]], dehors, { axis: 'z', seg: 32 }), [0, 0.044, 0]),
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => at(cyl(0.0088, 0.02, dehors, { axis: 'z', seg: 18 }), [a * 0.027, 0.044 + b * 0.0195, 0.0565])),
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => cyl(0.0045, 0.0005, 'blackOxide', { axis: 'z', pos: [a * 0.027, 0.044 + b * 0.0195, 0.0667], seg: 12 }))), [0, 0, 0]);
  p('12', at(extrude(arrondi(-0.07, -0.07, 0.07, 0.07, 0.008), 0.003, 'rubber', { holes: [[0, 0, 0.058], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.059, b * 0.059, 0.005])] }), [0, -0.0015, 0], [PI / 2, 0, 0]), [0, -0.03, 0]);
  p('6', lathe([[0.012, -0.262], [0.02, -0.262], [0.02, -0.255], [0.04, -0.252], [0.049, -0.246], [0.0525, -0.232], [0.0525, -0.004], [0.0562, -0.003], [0.0562, 0.004], [0.05, 0.004], [0.0495, -0.23], [0.045, -0.242], [0.012, -0.25]], 'plastic', { seg: 40 }), [0, -0.3, 0]);
  // Élément plissé entre deux coupelles.
  const n = 44, pts = []; for (let i = 0; i < n * 2; i++) { const a = (i / (2 * n)) * PI * 2, r = i % 2 ? 0.0345 : 0.044; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  p('9', fondre(at(extrude(pts, 0.2, 'charcoal', { holes: [[0, 0, 0.027]] }), [0, -0.13, 0], [PI / 2, 0, 0]), ring(0.046, 0.02, 0.006, 'plastic', { pos: [0, -0.028, 0] }), ring(0.046, 0.012, 0.006, 'plastic', { pos: [0, -0.232, 0] }), S.shell(0.0268, 0.0258, 0.2, 'zinc', { pos: [0, -0.13, 0] })), [0, 0.23, 0]);
  p('3', fondre(lathe([[0.014, -0.045], [0.0185, -0.045], [0.0185, -0.004], [0.026, -0.003], [0.026, 0.003], [0.014, 0.003]], 'plastic', { seg: 28 }), [0, 1, 2].map((i) => { const a = (i / 3) * PI * 2; return box(0.012, 0.012, 0.006, 'plastic', { pos: [Math.cos(a) * 0.028, 0.006, Math.sin(a) * 0.028], rot: [0, -a, 0] }); }), S.spring(0.0125, 0.0011, 0.034, 6, 'steel', { pos: [0, -0.022, 0] })), [0, 0.36, 0]);
  p('8', S.spring(0.024, 0.0018, 0.066, 6, 'steel', { pos: [0, 0.045, 0] }), [0, 0.42, 0]);
  p('10', S.torus(0.0555, 0.0016, 'rubber', { pos: [0, 0.0895, 0] }), [0, 0.47, 0]);
  p('11', S.torus(0.0545, 0.0018, 'rubber', { pos: [0, 0.0055, 0] }), [0, -0.05, 0]);
  p('7', fondre(at(extrude(arrondi(-0.06, -0.06, 0.06, 0.06, 0.014), 0.009, dehors, { holes: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.047, b * 0.047, 0.0042]) }), [0, 0.0945, 0], [PI / 2, 0, 0]),
    ring(0.0375, 0.032, 0.003, dehors, { pos: [0, 0.1005, 0] }), box(0.066, 0.0032, 0.007, dehors, { pos: [0, 0.1006, 0], r: 0.001 }), box(0.007, 0.0032, 0.066, dehors, { pos: [0, 0.1006, 0], r: 0.001 }), cyl(0.0125, 0.0045, dehors, { pos: [0, 0.101, 0] })), [0, 0.53, 0]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p('2', at(rondelle(0.008), [a * 0.047, 0.0997, b * 0.047]), [0, 0.57, 0]);
    p('1', at(boulon(0.008, 0.028, 'darkSteel'), [a * 0.047, 0.1005, b * 0.047]), [0, 0.63, 0]);
  }
  if (!opts.sansRaccord) p('4', at(pose(droit(24, { npt: true }), [0, 0, 0], [PI / 2, 0, 0]), [0, 0.044, 0.067]), [0, 0, 0.14]);
  return { view: { dir: [0.7, 0.35, 1], anchors: { SORTIE: { p: [0, 0.044 + y, 0.067 + 0.055], d: [0, 0, 1], r: 0.024 } } } };
}

// ------------------------------------------------------------------ robinetterie sous la cuve (passage vertical, haut à y = 0)
/** Vanne à boisseau deux pièces : six-pans, corps rond, tige et levier à gaine qui pend. L : longueur ; az : côté du levier. */
function vanne(n, L, az, bouch = false) {
  const r = rNpt(n), g = [
    pose(six(r * 2.5, 0, L * 0.26, IVOIRE), [0, -L * 0.26, 0]), pose(six(r * 2.5, 0, L * 0.24, IVOIRE), [0, -L, 0]),
    lathe([[0, -L * 0.8], [r * 1.12, -L * 0.8], [r * 1.42, -L * 0.7], [r * 1.5, -L * 0.52], [r * 1.42, -L * 0.34], [r * 1.12, -L * 0.24], [0, -L * 0.24]], IVOIRE, { seg: 32 }),
    ring(r * 1.56, r, L * 0.05, IVOIRE, { pos: [0, -L * 0.62, 0] }),
  ];
  const t = [cyl(r * 0.42, r * 0.7, IVOIRE, { axis: 'z', pos: [0, 0, r * 1.7], seg: 20 }), pose(six(r * 0.55 + 0.008, 0, 0.006), [0, 0, r * 2.05 + 0.004], [PI / 2, 0, 0]),
    box(0.022, 0.05, 0.004, 'zinc', { pos: [0, -0.018, r * 2.05 + 0.002], r: 0.0015 }), at(box(0.02, 0.05, 0.004, 'zinc', { r: 0.0015 }), [0, -0.055, r * 2.05 + 0.014], [-0.62, 0, 0]),
    at(extrude(arrondi(-0.013, -0.075 - r, 0.013, 0.05, 0.011), 0.011, 'rubber'), [0, -0.12, r * 2.05 + 0.029])];
  g.push(at(group(...t), [0, -L * 0.52, 0], [0, az, 0]));
  if (bouch) g.push(at(pose(bouchon(n, { npt: true }), [0, 0, 0], [PI, 0, 0]), [0, -L, 0]));
  return fondre(g);
}
/** Mamelon court (deux filets, six-pans facultatif). */
const mamelon = (n, L, hexa) => { const r = rNpt(n); return fondre(S.lathe([[r * 0.82, -L], ...S.thread(r * 0.97, -L, -L * 0.62, { maxTurns: 5, pitch: 0.0025 }), [r, -L * 0.58], [r, -L * 0.42], ...S.thread(r, -L * 0.38, 0, { maxTurns: 5, pitch: 0.0025, r1: r * 0.97 }), [r * 0.82, 0]], 'zinc', { seg: 28 }), hexa ? pose(six(r * 2.35, 0, L * 0.3), [0, -L * 0.65, 0]) : null); };
/** « King nipple » : filet en haut, cannelures à boyau en bas. */
export const cannele = (n, L, mat = 'zinc') => { const r = rNpt(n), k = [], m = 6, d = (L * 0.6) / m; for (let i = 0; i < m; i++) k.push([r * 0.93, -L + i * d], [r * 1.02, -L + (i + 0.82) * d], [r * 0.93, -L + (i + 0.95) * d]); return lathe([[r * 0.8, -L], ...k, [r * 1.06, -L * 0.39], [r * 1.06, -L * 0.26], [r, -L * 0.24], ...S.thread(r, -L * 0.22, 0, { maxTurns: 5, pitch: 0.0025, r1: r * 0.97 }), [r * 0.8, 0]], mat, { seg: 32 }); };

export function P072(api, opts = {}) {
  const R = 'red', y1 = Y0 + HT, t = [];
  const trousHaut = [...TAMPONS.map(([x, z]) => [x, z, RB]), ...FILTRES.map(([x, z]) => [x, z, 0.057]), ...PLATINES.map(([x, z]) => [x, z, 0.052])];
  // Cuve : dessus percé, quatre côtés, fond, cordons de soudure, longerons d'appui sous les deux longs côtés.
  t.push(at(S.plate(2 * LX, 2 * LZ, T, R, { holes: trousHaut, r: 0.004 }), [0, y1 - T / 2, 0]), box(2 * LX, T, 2 * LZ, R, { pos: [0, Y0 + T / 2, 0] }));
  t.push(box(2 * LX, HT - T, T, R, { pos: [0, Y0 + HT / 2, LZ - T / 2] }), box(2 * LX, HT - T, T, R, { pos: [0, Y0 + HT / 2, -LZ + T / 2] }), box(T, HT - T, 2 * LZ, R, { pos: [LX - T / 2, Y0 + HT / 2, 0] }), box(T, HT - T, 2 * LZ, R, { pos: [-LX + T / 2, Y0 + HT / 2, 0] }));
  for (const [y, k] of [[y1 - T, 1], [Y0 + 0.001, 1]]) t.push(S.weld([[-LX, y, LZ], [LX, y, LZ], [LX, y, -LZ], [-LX, y, -LZ]].map(([x, q, z]) => [x * 1.0004, q, z * 1.0004]), 0.005 * k, R, { closed: true }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.push(S.weld([[sx * LX, Y0, sz * LZ], [sx * LX, y1, sz * LZ]], 0.005, R));
  for (const s of [-1, 1]) t.push(box(2 * LX, 0.026, 0.006, R, { pos: [0, Y0 - 0.013, s * (LZ - 0.05)] }), box(2 * LX, 0.006, 0.04, R, { pos: [0, Y0 - 0.026, s * (LZ - 0.068)] }));
  // Rebords des regards et platines carrées soudées.
  for (const [x, z] of TAMPONS) t.push(ring(0.176, RB, 0.012, R, { pos: [x, y1 + 0.006, z], seg: 64 }), S.weldRing(0.1775, 0.005, R, { pos: [x, y1 + 0.001, z] }));
  for (const [x, z] of [...FILTRES, ...PLATINES]) t.push(at(extrude(arrondi(-0.07, -0.07, 0.07, 0.07, 0.008), 0.012, R, { holes: [[0, 0, 0.056]] }), [x, y1 + 0.006, z], [PI / 2, 0, 0]));
  // Bossages de vidange et d'aspiration sous la cuve.
  // Places mesurées sur la petite vue du réservoir complet (page 3.6) ; S15 : aspirations 34A et 34B, puis la vanne bouchée.
  const G = -PI / 2, S3 = [0.385, 0.22], S15 = [[0.429, -0.19, G], [0.293, -0.294, G], [0.293, -0.178, G]], S1 = [0.402, -0.36];
  for (const [x, z, r] of [[...S3, 0.056], ...S15.map(([x, z]) => [x, z, 0.033]), [...S1, 0.025]]) t.push(ring(r, r * 0.7, 0.01, R, { pos: [x, Y0 - 0.005, z] }), S.weldRing(r, 0.004, R, { pos: [x, Y0 - 0.001, z] }));
  api.part('10', fondre(t), [0, 0, 0]);

  for (const [i, [x, z]] of TAMPONS.entries()) {
    const u = i ? 0 : 0;
    api.part('11', fondre(box(0.3, 0.022, 0.012, 'zinc', { pos: [x, y1 - 0.024, z] }), [-1, 1].map((s) => box(0.012, 0.04, 0.03, 'zinc', { pos: [x + s * 0.15, y1 - 0.022, z] })), S.nut(0.024, 0.02, 'zinc', { pos: [x, y1 - 0.02, z] })), [0, 0.12 + u, 0]);
    // Tampon embouti : bord roulé, gradin, cône bas.
    etiquette(api.part('18', lathe([[0, 0.041], [0.02, 0.0405], [0.021, 0.0445], [0.115, 0.026], [0.13, 0.0215], [0.146, 0.021], [0.149, 0.0185], [0.166, 0.018], [0.1715, 0.0135], [0.1715, 0.001], [0.166, 0], [0, 0]].reverse(), R, { seg: 72, pos: [x, y1 + 0.012, z] }), [0, 0.22, 0]), 'inspection', 'reservoir-trappes');
    api.part('24', at(rondelle(0.0127), [x, y1 + 0.0535, z]), [0, 0.27, 0]);
    api.part('16', at(boulon(0.0127, 0.089), [x, y1 + 0.0556, z]), [0, 0.33, 0]);
  }
  const coins = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  FILTRES.forEach(([x, z, a], i) => {
    const f = api.sub('P073', { enPlace: true, sansRaccord: true });
    etiquette(api.part('9', at(f, [x, y1 + 0.015, z], [0, a, 0]), [0, 0.22, 0]), 'filtre', 'reservoir-filtres');
    const d = [Math.sin(a), 0, Math.cos(a)];
    api.part('1', base(droit(24, { npt: true }), [x + d[0] * 0.067, y1 + 0.059, z + d[2] * 0.067], d, [0, 1, 0]), [d[0] * 0.12, 0.22, d[2] * 0.12]);
    for (const [p, q] of coins) {
      const X = x + p * 0.059, Z = z + q * 0.059;
      api.part('26', at(rondelle(0.0079), [X, y1 + 0.0242, Z]), [0, 0.3, 0]);
      api.part('7', at(repete('grower', () => ring(0.0072, 0.0043, 0.002, 'darkSteel', { seg: 16 })), [X, y1 + 0.0261, Z]), [0, 0.33, 0]);
      api.part('5', at(boulon(0.0079, 0.0254), [X, y1 + 0.0272, Z]), [0, 0.37, 0]);
    }
    void i;
  });
  PLATINES.forEach(([x, z], i) => {
    const h = y1 + 0.012;
    api.part('12', at(fondre(at(extrude(arrondi(-0.07, -0.07, 0.07, 0.07, 0.008), 0.009, R, { holes: [[0, 0, 0.03], ...coins.map(([a, b]) => [a * 0.059, b * 0.059, 0.0045])] }), [0, 0.0045, 0], [PI / 2, 0, 0]), lathe([[0.03, 0.009], [0.042, 0.009], [0.0385, 0.018], [0.0385, 0.03], [0.03, 0.03]], R, { seg: 36 })), [x, h, z]), [0, 0.12, 0]);
    for (const [a, b] of coins) {
      api.part('26', at(rondelle(0.0079), [x + a * 0.059, h + 0.0097, z + b * 0.059]), [0, 0.19, 0]);
      api.part('6', at(boulon(0.0079, 0.0318), [x + a * 0.059, h + 0.0105, z + b * 0.059]), [0, 0.24, 0]);
    }
    api.part('21', at(mamelon(32, 0.05), [x, h + 0.012, z]), [0, 0.05, 0]);
    // Crépine plongée dans la cuve.
    api.part('17', at(fondre(cyl(0.0425, 0.17, 'charcoal', { pos: [0, -0.115, 0] }), ring(0.0455, 0.02, 0.016, 'plastic', { pos: [0, -0.034, 0] }), cyl(0.0455, 0.014, 'plastic', { pos: [0, -0.203, 0] }), pose(six(0.07, 0, 0.012, 'plastic'), [0, -0.027, 0])), [x, h, z]), [0, -0.03, 0]);
    api.part(i ? '3' : '4', at(fondre(queue(0.0285, 0.018), six(0.066, 0, 0.018), ring(0.027, 0.014, 0.004, 'zinc', { pos: [0, 0.019, 0] })), [x, h + 0.03, z]), [0, 0.3, 0]);
    if (i) api.part('25', at(fondre(cyl(0.013, 0.03, 'zinc', { pos: [0, 0.012, 0] }), lathe([[0, 0.022], [0.031, 0.022], [0.0345, 0.024], [0.0345, 0.05], [0.032, 0.056], [0.022, 0.06], [0, 0.061]], 'chrome', { seg: 40 }), S.gear(0.0338, 0.0352, 30, 0.012, 'chrome', { axis: 'y', pos: [0, 0.031, 0] }), lathe([[0, 0.06], [0.02, 0.06], [0.0185, 0.0616], [0, 0.0618]], 'zinc', { seg: 24 })), [x, h + 0.048, z]), [0, 0.38, 0]);
    else api.part('8', at(coude(16, { bas: 20, npt: true }), [x, h + 0.048, z], [0, COUDE_8, 0]), [0, 0.38, 0]);
  });
  // Robinetterie : 3 po (aspiration de la grosse pompe), trois 1 1/2 po (deux aspirations, une bouchée), vidange 1 po.
  const b = Y0 - 0.008;
  api.part('22', at(mamelon(48, 0.05), [S3[0], b + 0.004, S3[1]]), [0, -0.1, 0]);
  api.part('13', at(vanne(48, 0.155, 0), [S3[0], b - 0.03, S3[1]]), [0, -0.2, 0]);
  api.part('20', at(cannele(48, 0.13), [S3[0], b - 0.165, S3[1]]), [0, -0.32, 0]);
  S15.forEach(([x, z, a], i) => {
    api.part('2', at(mamelon(24, 0.045, true), [x, b + 0.004, z]), [0, -0.08, 0]);
    api.part('14', at(vanne(24, 0.1, a, i === 2), [x, b - 0.026, z]), [0, -0.17, 0]);
    if (i < 2) api.part('19', at(cannele(24, 0.095), [x, b - 0.11, z]), [0, -0.26, 0]);
  });
  api.part('15', at(fondre(at(mamelon(16, 0.036, true), [0, 0.004, 0]), at(vanne(16, 0.078, G, true), [0, -0.022, 0])), [S1[0], b, S1[1]]), [0, -0.17, 0]);
  // Niveau-thermomètre au bout de la cuve.
  api.part('23', at(fondre(box(0.03, 0.17, 0.009, 'zinc', { pos: [0, 0, 0.0045], r: 0.002 }), [-1, 1].map((s) => box(0.034, 0.03, 0.017, 'plastic', { pos: [0, s * 0.082, 0.0085], r: 0.003 })), [-1, 1].map((s) => at(pose(six(0.014, 0, 0.005), [0, 0, 0], [PI / 2, 0, 0]), [0, s * 0.082, 0.017])),
    at(plaque('thermo', arrondi(-0.0105, -0.064, 0.0105, 0.064, 0.002), 0.003, 0xf0efe8, (x) => { x.strokeStyle = '#c4231f'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(6, 116); x.lineTo(6, 58); x.stroke(); for (let i = 0; i < 12; i++) { x.fillStyle = '#222'; x.fillRect(9, 12 + i * 9, i % 2 ? 3 : 5.5, 0.6); } txt(x, '°C', 16, 7, 5); }, { rivets: [], px: 6, rough: 0.15 }), [0, 0, 0.0095])), [LX, Y0 + 0.24, -0.385], [0, PI / 2, 0]), [0.14, 0, 0]);
  const F = FILTRES[1], b24 = droit(24, { npt: true }).userData.bout, b16 = coude(16, { bas: 20, npt: true }).userData.bout;
  // Bouts mâles où prennent les boyaux : filtres RTF-47 (1 côté refroidisseurs, 2 au milieu), coude du bouchon de remplissage, vannes.
  const filtre = ([x, z, an]) => { const d = [Math.sin(an), 0, Math.cos(an)]; return nez(24, [x + d[0] * (0.067 + b24), y1 + 0.059, z + d[2] * (0.067 + b24)], d); };
  const anchors = {
    RETOUR: { p: [F[0], y1 + 0.059, F[1] + 0.12], d: [0, 0, 1], r: 0.024 }, FILTRE_1: filtre(FILTRES[0]), FILTRE_2: filtre(FILTRES[1]),
    REMPLISSAGE: nez(16, [PLATINES[0][0] + b16[2] * Math.sin(COUDE_8), y1 + 0.06 + b16[1], PLATINES[0][1] + b16[2] * Math.cos(COUDE_8)], [Math.sin(COUDE_8), 0, Math.cos(COUDE_8)]),
    VANNE_3PO: { p: [S3[0], b - 0.295, S3[1]], d: [0, -1, 0], n: 48 }, VANNE_K: { p: [S15[1][0], b - 0.205, S15[1][1]], d: [0, -1, 0], n: 24 }, VANNE_N: { p: [S15[0][0], b - 0.205, S15[0][1]], d: [0, -1, 0], n: 24 },
  };
  return { view: { dir: [1, 0.7, 1.1], anchors } };
}
