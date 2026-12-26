// Jambes de stabilisateur : formes communes à la TVK (P332) et aux roues (P316, P324, P322, P320, P318).
// Repère d'une jambe DROITE : axe du tube = Y ; plaque de fixation du côté du châssis (−Z), face d'appui à z = −0,073 ;
// T = dessus du tube extérieur. Cotes : tube Ø 5 po (P316, P194, P010), plaque 9 × 16 × 3/8 po à 2 × 7 trous au pas de
// 2 1/4 po, semelle Ø 7 po, bloc 3 po, tige 2 po (P320, P322).
import { S, THREE, M, PI, G, T as pos, P, fondre, tz, tx, ty, rr, conge, bloc, cylE, tourne, soud, bague, disque, rad, torique } from '../outils.js';
import { mat } from '../../../viewer/materials.js';

export const RT = 0.0635, EPT = 0.0061, LT = 0.522, FIX = 0.073, RP = 0.089, EPP = 0.008, HD = 0.014;
export const PAS = 2.25 * 0.0254, HP = 0.4064, LP = 0.2286;
/** Hauteur du dessus du tube au-dessus du bas des crampons, jambe rentrée. */
export const T0 = LT + 0.044 + HD;
export const DEC = 0.0094; // dessous du bloc au-dessus du tube
/** Axes des trous de la plaque : [x, y] ; rang 0 en haut. */
export const trousPlaque = (T) => [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => [s * 0.09525, T + 0.050 - i * PAS]));

/** Tube extérieur, couvercle, plaque, goussets, bossage du capteur. */
export function fut(T, { capteur = false, ens = false, g1 = 0.337, g2 = 0.337, lisse = 0.0575 } = {}) {
  const R = M.rouge, B = T - LT, seg = ens ? 24 : 56, o = [];
  o.push(tourne([[lisse, B], [RT - 0.002, B], [RT, B + 0.002], [RT, T - 0.0015], [RT - 0.0015, T], [RT - EPT, T], [RT - EPT, T - 0.045]], M.fut, 'y', undefined, seg));
  if (!ens) o.push(tourne([[RT - EPT, T - 0.045], [RT - EPT, B + 0.13], [lisse, B + 0.12], [lisse, B]], M.acier, 'y', undefined, seg));
  // Couvercle emmanché, dépasse du tube
  o.push(tourne([[0.058, T - 0.007], [0.058, T + DEC - 0.0015], [0.0565, T + DEC], [0.0275, T + DEC], [0.0265, T + DEC - 0.001], [0.0265, T - 0.007]], M.fut, 'y', undefined, seg));
  o.push(S.torus(0.059, 0.0016, M.fut, { axis: 'y', pos: [0, T + 0.0006, 0] }));
  // Plaque : coins vifs cassés, quatorze trous, deux boutonnières de soudure
  const y1 = T + 0.072, y0 = y1 - HP, ob = (a, b) => rr(0.019, a - b, 0.0092, 6, 0, (a + b) / 2);
  o.push(tz(conge([[-LP / 2, y0], [LP / 2, y0], [LP / 2, y1], [-LP / 2, y1]], 0.003, 2), 0.0095, R, { z: -FIX + 0.00475, bevel: ens ? 0 : 0.0008, trous: [...(ens ? [] : trousPlaque(T).map(([x, y]) => [x, y, 0.0087])), ob(T + 0.037, T - 0.125), ob(T - 0.157, T - 0.319)] }));
  // Goussets tangents au tube
  for (const [s, h] of [[-1, g1], [1, g2]]) {
    o.push(tx(conge([[-RT, y0], [0.0, y0], [0.0, y0 + h], [-RT, y0 + h]], 0.002, 2), 0.0095, R, { x: s * (RT + 0.0045), bevel: ens ? 0 : 0.0008 }));
    if (!ens) o.push(soud([[s * (RT + 0.0095), y0 + 0.003, -RT + 0.001], [s * (RT + 0.0095), y0 + h - 0.003, -RT + 0.001]], 0.006), soud([[s * (RT - 0.0005), y0 + 0.003, 0.002], [s * (RT - 0.0005), y0 + h - 0.003, 0.002]], 0.006));
  }
  if (!ens) for (const s of [-1, 1]) o.push(soud([[s * 0.016, y1 - 0.08, -RT + 0.001], [s * 0.016, y0 + 0.01, -RT + 0.001]], 0.005));
  if (capteur) o.push(pos(tourne([[0.022, -0.003], [0.022, 0.0112], [0.0205, 0.0127], [0.0135, 0.0127], [0.0135, 0]], R, 'x', undefined, 24), [RT - 0.0035, T - 0.051, 0]), pos(S.cyl(0.0135, 0.002, 'black', { axis: 'x', seg: 20 }), [RT + 0.001, T - 0.051, 0]));
  return fondre(o);
}
/** Vis d'arrêt en rotation (côté opposé à la plaque), rondelle, graisseur. */
export const visArret = (T) => fondre(pos(S.nut(0.0143, 0.0062, 'zinc', { axis: 'z' }), [0, T - 0.019, RT + 0.0048]), cylE('z', RT - 0.02, RT + 0.002, 0.0047, 0, T - 0.019, 'zinc', 14));
export const rondArret = (T) => fondre(bague(0.0092, 0.0049, RT, RT + 0.0018, 'zinc', 'z', [0, T - 0.019, 0], 18));
export const graisseur = (r = 1, ens = false) => fondre(ens ? S.lathe([[0, 0], [0.0061, 0], [0.0061, 0.006], [0, 0.006]], 'zinc', { seg: 6 }) : S.nut(0.0111 * r, 0.006 * r, 'zinc', { pos: [0, 0.003 * r, 0] }), S.lathe([[0.0045 * r, 0.006 * r], [0.0036 * r, 0.0075 * r], [0.0022 * r, 0.0095 * r], [0.0032 * r, 0.0118 * r], [0.0026 * r, 0.0137 * r], [0, 0.0142 * r]], 'zinc', { seg: ens ? 6 : 12 }));
export const graisseurFut = (T) => pos(G(pos(graisseur(1), null, [PI / 2, 0, 0])), [0, T - 0.48, RT - 0.0005]);

/** Tube coulissant et semelle : bas des crampons à y = b, dessus à y = h. */
export function piedCoulisse(b, h, r, { ens = false, phi = 0 } = {}) {
  const yd = b + HD, o = [], seg = ens ? 24 : 56, enc = [];
  for (let k = 0; k < 3; k++) enc.push(phi + (k * 2 * PI) / 3);
  // Disque à trois encoches demi-rondes
  const c = [], n = ens ? 36 : 72;
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; let d = RP; for (const e of enc) { const q = Math.abs(((a - e + 3 * PI) % (2 * PI)) - PI) * RP; if (q < 0.0065) d = RP - Math.sqrt(Math.max(0, 0.0065 ** 2 - q * q)); } c.push([Math.cos(a) * d, Math.sin(a) * d]); }
  o.push(ty(c, EPP, M.rouge, { y: yd + EPP / 2, bevel: ens ? 0 : 0.001 }));
  for (const e of enc) o.push(pos(S.box(0.018, HD, 0.014, M.rouge, { r: 0.0015 }), [Math.cos(e) * (RP - 0.013), b + HD / 2, Math.sin(e) * (RP - 0.013)], [0, -e, 0]));
  o.push(S.weldRing(r, 0.007, M.rouge, { axis: 'y', pos: [0, yd + EPP, 0] }));
  o.push(tourne([[r, yd + EPP - 0.001], [r, yd + EPP + 0.034]], M.rouge, 'y', undefined, seg));
  o.push(tourne([[r - 0.0003, yd + EPP + 0.03], [r - 0.0003, h - 0.002], [r - 0.002, h], [r - 0.0065, h], [r - 0.0065, ens ? h - 0.03 : yd + EPP]], M.guide, 'y', undefined, seg));
  return fondre(o);
}
/** Orifice ORB : lamage, filet, fond noir, axe +Z, face à z = 0. */
export const orifice = (r) => G(tourne([[r * 1.5, -0.0006], [r * 1.42, 0.0002], [r, 0.0002]], 'steel', 'z', undefined, 22), tourne([[r, 0.0002], [r * 0.9, -0.0025], [r * 0.9, -0.0105]], 'darkSteel', 'z', undefined, 22), pos(S.cyl(r * 0.9, 0.001, 'black', { axis: 'z', seg: 18 }), [0, 0, -0.0105]));
/** Bloc foré : corps, joue de face (+Z) percée des orifices [[x, y, r], …] ; dessous à y = 0. */
export function blocFore(h, ports, { s = 0.0762, ens = false, m = 'zinc', alesage = 0.0254 } = {}) {
  // Extrusions sans arête cassée : le corps et la joue se touchent sans trait.
  const a = s / 2, e = 0.013, c = 0.003, o = [], brut = (pts, ep, trous = []) => {
    const f = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const [x, y, r] of trous) { const p = new THREE.Path(); p.absarc(x, y, r, 0, 2 * PI, true); f.holes.push(p); }
    const g = new THREE.ExtrudeGeometry(f, { depth: ep, bevelEnabled: false, curveSegments: ens ? 8 : 20 }); g.translate(0, 0, -ep / 2);
    return new THREE.Mesh(g, mat(m));
  }, plan = [[-a, -a + c], [-a + c, -a], [a - c, -a], [a, -a + c], [a, a - e], [-a, a - e]];
  const y0 = ens ? 0 : 0.05;
  o.push(pos(brut(plan, h - y0), [0, (h + y0) / 2, 0], [PI / 2, 0, 0]));
  if (!ens) o.push(pos(brut(plan, y0, [[0, 0, alesage]]), [0, y0 / 2, 0], [PI / 2, 0, 0]));
  o.push(pos(brut([[-a, 0], [a, 0], [a, h], [-a, h]], e, ports.map(([x, y, r]) => [x, y, r * 1.02])), [0, 0, a - e / 2]));
  for (const [x, y, r] of ports) o.push(pos(orifice(r), [x, y, a]));
  return fondre(o);
}
/** Six-pans simple des vues d'ensemble (surplat a, de y0 à y1). */
export const hexa = (a, y0, y1, m = 'zinc') => S.lathe([[0, y0], [a * 0.56, y0], [a * 0.56, y1], [0, y1]], m, { seg: 6 });
/** Bouchon ORB à six pans creux, tête vers +Y, portée à y = 0. */
export const bouchon = (rt, rf, m = 'zinc', ens = false) => ens ? fondre(tourne([[rt, 0], [rt, rt * 0.3], [rt * 0.42, rt * 0.36], [rt * 0.4, 0]], m, 'y', undefined, 14)) : fondre(tourne([[0, -rf * 1.7], [rf * 0.92, -rf * 1.7], [rf, -rf * 1.55], [rf, -rf * 0.35], [rf * 0.86, -rf * 0.3], [rf * 0.86, 0], [rt * 0.96, 0], [rt, rt * 0.06], [rt, rt * 0.28], [rt * 0.92, rt * 0.36], [rt * 0.42, rt * 0.36]], m, 'y', undefined, 26), pos(S.lathe([[rt * 0.42, rt * 0.36], [rt * 0.4, -rf * 0.5], [0, -rf * 0.5]], 'darkSteel', { seg: 6 })), torique(rf * 0.98, rf * 0.12, -rf * 0.15, M.joint));
/** Cartouche d'équilibrage, dépasse vers +Y ; portée de l'écrou à y = 0. */
export const cartouche = (ens = false) => fondre(
  ens ? null : [tourne([[0, -0.052], [0.0068, -0.052], [0.0074, -0.0505], [0.0074, -0.047], [0.0064, -0.0465], [0.0064, -0.044], [0.0076, -0.0435], [0.0076, -0.038], [0.0066, -0.037], [0.0066, -0.032], [0.0092, -0.031], [0.0092, -0.026], [0.0084, -0.0255], [0.0084, -0.023], [0.0098, -0.0225], [0.0098, -0.004], [0.0086, -0.003], [0.0086, 0]], 'steel', 'y', undefined, 24), torique(0.0072, 0.0009, -0.0455, M.joint), torique(0.0088, 0.001, -0.0243, M.joint), torique(0.0092, 0.0011, -0.0018, M.joint)],
  ens ? hexa(0.0222, 0, 0.012) : S.nut(0.0222, 0.012, 'zinc', { pos: [0, 0.006, 0] }), S.lathe([[0.0098, 0.012], [0.0098, 0.0135]], 'zinc', { seg: ens ? 8 : 18 }), ens ? [hexa(0.0175, 0.0128, 0.0203), hexa(0.0127, 0.0206, 0.0264)] : [S.nut(0.0175, 0.0075, 'zinc', { pos: [0, 0.0165, 0] }), S.nut(0.0127, 0.0058, 'zinc', { pos: [0, 0.0235, 0] })],
  tourne([[0.0046, 0.026], [0.0046, 0.0325], [0.0038, 0.0332], [0.0021, 0.0332], [0.0021, 0.029], [0, 0.029]], 'darkSteel', 'y', undefined, ens ? 8 : 16));

/** Bagues et joints fins : section rectangulaire ou ronde autour de l'axe, au centre y. */
export const rect = (re, ri, h, y, m = M.polymereBlanc) => bague(re, ri, y - h / 2, y + h / 2, m, 'y', undefined, 44);
export const oring = (R, r, y, m = M.joint) => torique(R, r, y, m);
/** Pièce posée à sa vraie place et sa course éclatée : de y à yc, avec déport. */
export const vers = (y, yc, x = 0, z = 0) => [x, yc - y, z];
/** Tige creuse, bout haut fileté dans le bloc, tube d'alimentation central. */
export const tigeCreuse = (y0, y1) => fondre(
  tourne([[0.0115, y0], [0.0225, y0], [0.0234, y0 + 0.001], [0.0234, y0 + 0.066], [0.0254, y0 + 0.067], [0.0254, y1 - 0.052], [0.0235, y1 - 0.05], [0.0235, y1 - 0.03], [0.0215, y1 - 0.028], [0.0215, y1 - 0.001], [0.0205, y1], [0.016, y1], [0.0115, y1 - 0.012]], 'chrome', 'y', undefined, 48),
  tourne([[0.0075, y0 + 0.004], [0.0095, y0 + 0.004], [0.0095, y1 - 0.014], [0.0075, y1 - 0.014]], 'steel', 'y', undefined, 24));
export const pistonP = (yc, h, r) => fondre(tourne([[0.0237, yc - h / 2], [r - 0.003, yc - h / 2], [r - 0.002, yc - h / 2 + 0.002], [r - 0.002, yc - h * 0.34], [r - 0.004, yc - h * 0.34], [r - 0.004, yc - h * 0.02], [r - 0.002, yc - h * 0.02], [r - 0.002, yc + h * 0.2], [r - 0.006, yc + h * 0.2], [r - 0.006, yc + h * 0.34], [r - 0.002, yc + h * 0.34], [r - 0.002, yc + h / 2], [0.0237, yc + h / 2], [0.0237, yc - h / 2]], M.fonte, 'y', undefined, 48));
