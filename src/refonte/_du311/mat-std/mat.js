// P058 : avance de 6 pi (poutre en deux profilés C de 12 po), P060 : barre de guidage, P098 : cadre arrière qui porte le carrousel et glisse
// dans la plaque de mât. Origine de P058 et de P098 : axe de forage, dessous de la semelle, face avant vers +X.
import { disque, tx, ty, tz, hss, soud, poser, bague, alleger, cloison90, boulon, rondelle } from './leger.js';
import { G, T, P, PI, fondre, rr, arc, conge, tuyau } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { S, bloc, capuchon, ecrou, poseur } from '../mat-tvk/commun.js';
import { M6, YB, YSUP, LBARRE, Y0BARRE, Y, D, ori, hexa, brideP, avance } from './commun.js';

const { XF, XB, HW, H, EA, XV, XA, XR, XT } = M6, R = 'rougeMRI', EL = 0.0064;
const cerc = (x, z, r, n) => arc(x, z, r, 0, 360, n).slice(0, -1);
const p2 = (api, r, o, ecl, k = 0) => api.part(r, o, ecl, k ? { noLabel: true } : {});

// ---------------------------------------------------------------- barre de guidage (P060)
/** Origine : bas de la barre, face appliquée au flanc (z = 0), x = 0 au nu de la face avant ; cote = −1 : flanc gauche ; sens = −1 : barre arrière. */
export function P060(api, { ensemble: e = false, cote = 1, sens = 1, serrage = EA } = {}) {
  alleger(e); const p = poseur(api);
  const c = [[-0.006, 0], [-0.0745, 0], [-0.0432, 0.0307], [-0.0373, 0.0307]].map(([x, z]) => [x * sens, z * cote]);
  p('1', ty(c, LBARRE, 'steel', { y: LBARRE / 2, bevel: e ? 0 : 0.0012 }), [0, 0, 0.12 * cote]);
  const longs = [1, 2, 5, 6, 10, 11]; // en partant du haut : six vis de 1 1/2 po, sept de 1 1/4 po
  if (!e) YB.forEach((y, i) => { const l = longs.includes(12 - i), b = boulon([-0.04 * sens, y, -cote * (serrage + (l ? EL : 0))], [0, 0, cote], 0.0159, l ? 0.0381 : 0.0318);
    p(l ? '3' : '4', b.vis, [0, 0, -0.1 * cote], i > 1 ? 1 : 0); p('2', b.rond, [0, 0, -0.06 * cote], i); });
  return { view: { dir: [0.8, 0.3, 1], prises: {} } };
}

// ---------------------------------------------------------------- avance de base (P058)
/** Hauteurs des raccords de cloison (onze par flanc, du haut vers le bas) ; trous libres à 1,034, 0,996 et 0,346. */
export const YC = [1.186, 1.148, 1.11, 1.072, 0.957, 0.919, 0.881, 0.843, 0.308, 0.27, 0.232];
const XE = -0.306, ZE = 0.2906, RE = 0.052, TRAV = [2.792, 2.287, 1.778, 1.269, 0.76];
const stade = (w, h, x, y, n = 6) => [...arc(x, y + h / 2 - w / 2, w / 2, 0, 180, n), ...arc(x, y - h / 2 + w / 2, w / 2, 180, 360, n)];

function poutre(e) {
  const o = [], n = e ? 18 : 40, zs = [-1, 1], b = e ? 0 : 0.0015;
  for (const s of zs) {
    // âme : trous des supports, des vis arrière, fenêtre, rainures des raccords
    const tr = [conge([[-0.443, 2.383], [-0.374, 2.383], [-0.374, 2.447], [-0.443, 2.447]], 0.012, 3)];
    if (!e) {
      for (const g of YSUP) for (const y of g) tr.push([XA + 0.0375, y, 0.0088], [XA - 0.0375, y, 0.0088]);
      for (const y of [...YB.map((y) => y + Y0BARRE), 0.278]) tr.push([XT, y, 0.0088]);
      for (const y of [3.01, 2.76, 2.52, 2.27, 2.012, 1.762, 1.482, 1.232, 0.975, 0.695]) tr.push([-0.361, y, 0.0045]);
      for (const y of [3.158, 2.991, 2.93, 2.555, 2.32, 2.13]) tr.push([-0.379, y, 0.0045], [-0.435, y, 0.0045]);
    }
    tr.push(stade(0.032, 0.106, XR, 3.018), stade(0.032, 0.07, XR, 2.043), stade(0.032, 0.377, XR, 1.0145), stade(0.032, 0.148, XR, 0.289));
    o.push(tz([[XB, 0.0254], [XF, 0.0254], [XF, H - 0.047], [XB, H - 0.047]], EA, R, { z: s * (HW - EA / 2), trous: tr }));
    // fonds de rainure, percés
    const f = (h, y, l) => o.push(tz(stade(0.0318, h, XR, y), 0.009, R, { z: s * (HW - 0.0085), trous: e ? [] : l.map((t) => [XR, t, 0.0078]) }));
    f(0.106, 3.018, [3.055, 3.018, 2.981]); f(0.07, 2.043, [2.061, 2.025]); f(0.377, 1.0145, [1.034, 0.996]); f(0.148, 0.289, [0.346]);
    // ailes à pente intérieure du profilé C
    const L = H - 0.047 - 0.0254, ym = (H - 0.047 + 0.0254) / 2;
    const aile = (x, k, y0 = 0.0254) => ty([[x, s * (HW - 0.0005)], [x, s * (HW - 0.0785)], [x + k * 0.0075, s * (HW - 0.0785)], [x + k * 0.0145, s * (HW - 0.026)], [x + k * 0.021, s * (HW - EA + 0.001)]], y0 === 0.0254 ? L : H - 0.047 - y0, R, { y: y0 === 0.0254 ? ym : (H - 0.047 + y0) / 2 });
    o.push(aile(XF - 0.0002, -1, 0.19), aile(XB + 0.0002, 1));
    // bande d'usure rapportée sur l'aile avant
    o.push(bloc(XF, XF + 0.0025, 0.165, 3.205, ...Y(s, HW - 0.074, HW - 0.002), 'steel', 0.0006));
    // doublures intérieures de 1/4 po, échancrées au droit des traverses
    const zi = s * (HW - EA - EL / 2 + 0.0002), x0 = XB + 0.021, x1 = XF - 0.022;
    const dbl = (y0, y1, bas) => conge(bas ? [[x0, y0], [x1, y0], [x1, y1], [x0 + 0.075, y1, 0.02], [x0 + 0.075, y1 - 0.13, 0.02], [x0, y1 - 0.13]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0.003, 4);
    const td = (y0, y1) => (e ? [] : YSUP.flat().filter((y) => y > y0 && y < y1).flatMap((y) => [[XA + 0.0375, y, 0.0088], [XA - 0.0375, y, 0.0088]]));
    for (const [y0, y1, k] of [[2.455, 2.947, false], [1.52, 1.938, true], [0.36, 0.777, true]]) o.push(tz(dbl(y0, y1, k), EL, R, { z: zi, trous: td(y0, y1) }));
    if (!e) o.push(soud([[XB + 0.02, 0.21, s * (HW - EA)], [XB + 0.02, 0.35, s * (HW - EA)]], 0.006), soud([[x1, 0.37, s * (HW - EA - 0.001)], [x1, 0.77, s * (HW - EA - 0.001)]], 0.006), soud([[x1, 1.53, s * (HW - EA - 0.001)], [x1, 1.93, s * (HW - EA - 0.001)]], 0.006), soud([[x1, 2.46, s * (HW - EA - 0.001)], [x1, 2.94, s * (HW - EA - 0.001)]], 0.006));
  }
  // semelle et plancher haut, oreilles des pivots du centreur
  const oreille = (s) => arc(XE, 0, RE, -25, 205, e ? 8 : 16).map(([x, z]) => [x, s * (ZE + z)]);
  const contour = (xav, xar, langue) => [[xar, -HW - 0.005], ...oreille(-1).reverse(), [xav, -HW - 0.004], ...langue, [xav, HW + 0.004], ...oreille(1), [xar, HW + 0.005]];
  const tOre = zs.map((s) => [XE, s * ZE, 0.0265]);
  o.push(ty(contour(XF + 0.021, XB - 0.022, []), 0.0254, R, { y: 0.0127, bevel: b, trous: [cerc(XV, 0, 0.046, n), ...tOre, ...(e ? [] : [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => [XV + a * 0.0497, c * 0.0497, 0.0085])), ...zs.flatMap((s) => [[-0.283, s * 0.144, 0.0105], [-0.461, s * 0.144, 0.0105]])] }));
  o.push(ty(contour(XF + 0.0005, XB + 0.022, [[XF + 0.0005, -0.1], [XF + 0.045, -0.092], [XF + 0.07, -0.07], [XF + 0.07, 0.07], [XF + 0.045, 0.092], [XF + 0.0005, 0.1]]), 0.028, R, { y: 0.1905, bevel: b, trous: [[...arc(XV, 0, 0.104, 40, 320, e ? 14 : 26), [XF + 0.03, -0.06], [XF + 0.052, -0.034], [XF + 0.052, 0.034], [XF + 0.03, 0.06]], ...tOre, ...zs.map((s) => [XF - 0.028, s * 0.137, 0.02])] }));
  for (const s of zs) {
    for (const y of [[-0.0095, 0.0365], [0.167, 0.224]]) o.push(bague(0.0455, 0.0265, y[0], y[0] + 0.0098, R, 'y', [XE, 0, s * ZE], n), bague(0.0455, 0.0265, y[1] - 0.0145, y[1], R, 'y', [XE, 0, s * ZE], n), bague(0.0267, 0.0218, y[0] + 0.004, y[1] - 0.004, 'steel', 'y', [XE, 0, s * ZE], n));
    // raidisseur incliné derrière l'oreille haute
    o.push(ty([[XE - 0.05, s * (HW - 0.002)], [XE - 0.05, s * (ZE + 0.02)], [XE - 0.084, s * (HW + 0.02)], [XE - 0.1, s * (HW - 0.002)]], 0.028, R, { y: 0.1905 }));
    if (!e) o.push(soud([[XF - 0.005, 0.0256, s * (HW + 0.002)], [XB + 0.005, 0.0256, s * (HW + 0.002)]], 0.01), soud([[XE - 0.09, 0.205, s * (HW + 0.002)], [XE + 0.05, 0.205, s * (HW + 0.002)]], 0.009));
  }
  // tôle avant du pied, échancrée en bas et en haut
  o.push(tx(conge([[-0.216, 0.054], [-0.142, 0.054], [-0.142, 0.0256], [0.142, 0.0256], [0.142, 0.054], [0.216, 0.054], [0.216, 0.17], [0.125, 0.17], [0.11, 0.164, 0.01], [-0.11, 0.164, 0.01], [-0.125, 0.17], [-0.216, 0.17]], 0.003, 2), 0.0127, R, { x: XF + 0.0045, trous: e ? [] : zs.flatMap((s) => [[s * 0.181, 0.075, 0.0052], [s * 0.181, 0.138, 0.0052]]) }));
  // traverses en tube de 6 x 2 po, à coins roulés, et tôle à brides de câbles
  for (const y of TRAV) { o.push(hss([XB + 0.027, y, -(HW - EA)], [XB + 0.027, y, HW - EA], 0.0508, 0.1524, R, { r: 0.012 }));
    if (!e) for (const s of zs) for (const k of [-1, 1]) o.push(soud([[XB + 0.008, y + k * 0.077, s * (HW - EA - 0.002)], [XB + 0.05, y + k * 0.077, s * (HW - EA - 0.002)]], 0.007)); }
  o.push(bloc(XB + 0.006, XB + 0.0155, 2.366, 2.44, -(HW - EA), HW - EA, R, 0.001));
  // barre à chapes, derrière le pied
  const bz = 0.3805, by = 0.101;
  o.push(tx([...arc(bz, by, 0.0388, -80, 88, 12), [-bz, by + 0.0388], ...arc(-bz, by, 0.0388, 92, 260, 12), [-HW - 0.005, 0.04], [-HW + 0.03, 0.0256], [HW - 0.03, 0.0256], [HW + 0.005, 0.04]], 0.0254, R, { x: XB - 0.0128, bevel: b, trous: [[bz, by, 0.0166], [-bz, by, 0.0166], ...(e ? [] : zs.flatMap((s) => [[s * 0.288, 0.129, 0.0046], [s * 0.288, 0.066, 0.0046]]))] }));
  for (const s of zs) o.push(soud([[XB - 0.0005, 0.04, s * (HW + 0.001)], [XB - 0.0005, 0.139, s * (HW + 0.001)]], 0.01));
  // tête de mât : plaque de 1 7/8 po, logement de la bride du vérin, lèvre à fente
  const poche = (r, dem, av) => [[XB - 0.001, -HW - 0.001], [XF + 0.001, -HW - 0.001], [XF + 0.001, -0.118], [XF - 0.039, -0.08], [XF - 0.039, -dem], ...arc(XV, 0, r, -av, -360 + av, e ? 14 : 28), [XF - 0.039, dem], [XF - 0.039, 0.08], [XF + 0.001, 0.118], [XF + 0.001, HW + 0.001], [XB - 0.001, HW + 0.001]];
  const vis = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => [XV + a * 0.0497, c * 0.0497, 0.0085]);
  const coins = zs.flatMap((s) => [[XF - 0.034, s * 0.19, 0.0102], [XB + 0.034, s * 0.19, 0.0102]]);
  const oblongs = zs.map((s) => arc(XF - 0.118, s * 0.14, 0.021, 0, 360, 14).slice(0, -1).map(([x, z]) => [x, s * 0.14 + (z - s * 0.14) * 1.25]));
  o.push(ty(poche(0.0835, 0.07, 57), 0.033, R, { y: H - 0.0165, bevel: b, trous: [...coins, ...oblongs] }), ty(poche(0.043, 0.0335, 51), 0.014, R, { y: H - 0.04, trous: e ? [] : [...vis, ...oblongs] }));
  for (const s of zs) o.push(bloc(XF - 0.012, XF + 0.0005, 3.205, H - 0.047, ...Y(s, HW - 0.076, HW), R, 0.001));
  return o;
}

export function P058(api, { ensemble: e = false, bouchons = true, sansCapot = false } = {}) {
  alleger(e); const p = poseur(api), zs = [-1, 1], prises = {};
  p('4', poutre(e), [0, 0, 0]);
  zs.forEach((s, i) => p('1', bague(0.0165, 0.0128, XB - 0.0262, XB - 0.0002, 'brass', 'x', [0, 0.101, s * 0.3805], 24), [-0.12, 0, s * 0.05], i));
  zs.forEach((s, i) => p2(api, '5', poser(api, 'P060', [XF, Y0BARRE, s * HW], null, { ensemble: e, cote: s }), [0.08, 0, s * 0.22], i));
  // ---- 7, 9, 3 : onze tubes de 3/8 qui traversent le mât, un raccord de cloison coudé à chaque bout, bouchon femelle dehors
  YC.forEach((y, i) => { for (const s of zs) {
    const c = cloison90([XR, y, s * (HW - 0.004)], [0, 0, s], [-1, 0, 0], 6, 0.009 + (y > 0.36 && y < 0.777 ? EL : 0), { e });
    p('7', c.o, [0, 0, s * 0.13], i || s > 0 ? 1 : 0); const nom = (s < 0 ? 'G' : 'D') + (i + 1); prises[nom] = c.devant;
    if (bouchons === true || (Array.isArray(bouchons) && bouchons.includes(nom))) p('9', ori(capuchon(D[6]), avance(c.devant.p, c.devant.d, -0.0005), [0, 0, s]), [0, 0, s * 0.24], i || s > 0 ? 1 : 0);
    if (s > 0) { const a = c.derriere.p, x0 = a.x - 0.0025, z0 = a.z, xc = XB + 0.034;
      p('3', [tuyau([[x0 - 0.012, y, z0], [xc, y, z0], [xc, y, -z0], [x0 - 0.012, y, -z0]], 0.00476, 'steel', { rc: 0.03, radial: e ? 6 : 12 }), ...[1, -1].map((q) => ori(G(hexa(D[6], 0.012, 0), S.cyl(0.0068, 0.008, 'zinc', { seg: e ? 8 : 14, pos: [0, 0.015, 0] })), [x0 + 0.004, y, q * z0], [-1, 0, 0], [0, 1, 0]))], [-0.32, 0, 0], i); }
  } });
  // ---- 8 : passage de cloison -8 du boyau qui alimente le haut du vérin (flanc droit)
  { const c = cloison90([-0.373, 1.374, HW], [0, 0, 1], [0, 1, 0], 8, EA, { e }); p('8', c.o, [0, 0, 0.13]); prises.hautDehors = c.devant; prises.hautDedans = c.derriere; }
  // ---- 2, 10, 15 : brides caoutchoutées sur le flanc droit ; 11, 18 : vis d'attente des câbles sur la tôle arrière
  [2.32, 2.13].forEach((y, i) => { p('2', P(brideP(0.0062, e, 'rubber', 0.016), [-0.435, y, HW], [PI / 2, 0, 0]), [0, 0, 0.1], i); const b = boulon([-0.435, y, HW + 0.0036], [0, 0, -1], 0.0079, 0.019, { e, rond: 0.002 }); p('10', b.vis, [0, 0, 0.18], i); p('15', b.rond, [0, 0, 0.14], i); });
  zs.forEach((s, i) => { const b = boulon([XB + 0.0155, 2.415, s * 0.101], [-1, 0, 0], 0.0095, 0.0127, { e, rond: 0.0024 }); p('11', b.vis, [0.2, 0, 0], i); p('18', b.rond, [0.14, 0, 0], i); });
  // ---- 12, 13, 16 : vis des brides du vérin (bas, haut)
  let k = 0;
  for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const b = boulon([XV + a * 0.0497, -0.0255, c * 0.0497], [0, 1, 0], 0.0159, 0.0572, { e }), h = boulon([XV + a * 0.0497, 3.331, c * 0.0497], [0, -1, 0], 0.0159, 0.0635, { e });
    p('12', b.vis, [0, -0.2, 0], k); p('16', b.rond, [0, -0.14, 0], k); p('13', h.vis, [0, 0.34, 0], k); p('16', h.rond, [0, 0.28, 0], 1); k++;
  }
  // ---- 6, 14, 17 : capot du vérin, tôle pliée à deux joues relevées, oreilles des vis, deux fentes de levage
  if (!sansCapot) {
    const t = 0.0063, y0 = H + 0.0005, yh = 3.386, o = [], z1 = HW - 0.0005;
    o.push(ty(conge([[XB + 0.012, -0.15], [XB + 0.03, -z1], [XF - 0.03, -z1], [XF - 0.012, -0.15], [XF - 0.012, 0.15], [XF - 0.03, z1], [XB + 0.03, z1], [XB + 0.012, 0.15]], 0.004, 2), t, R, { y: yh - 0.022, trous: [[-0.33, 0.09], [-0.48, -0.09]].map(([x, z]) => [[x - 0.028, z - 0.005], [x + 0.028, z - 0.005], [x + 0.028, z + 0.005], [x - 0.028, z + 0.005]]) }));
    for (const x of [XB + 0.003, XF - 0.003]) o.push(tx(conge([[-z1, y0], [z1, y0], [z1, 3.355], [0.185, yh], [-0.185, yh], [-z1, 3.355]], 0.004, 2), t, R, { x }));
    for (const s of zs) { o.push(ty(conge([[XB + 0.004, s * 0.13], [XF - 0.004, s * 0.13], [XF - 0.004, s * z1], [XB + 0.004, s * z1]], 0.004, 2), t, R, { y: y0 + t / 2, trous: [[XF - 0.034, s * 0.19, 0.0102], [XB + 0.034, s * 0.19, 0.0102]] }), bloc(XB + 0.075, XF - 0.075, y0, yh - 0.022, ...Y(s, 0.127, 0.133), R, 0.001)); }
    p('6', o, [0, 0.55, 0]);
    k = 0; for (const s of zs) for (const x of [XF - 0.034, XB + 0.034]) { const b = boulon([x, y0 + t, s * 0.19], [0, -1, 0], 0.0191, 0.0445, { e, rond: 0.003 }); p('14', b.vis, [0, 0.78, 0], k); p('17', b.rond, [0, 0.7, 0], k++); }
  }
  prises.capteur = prise([XF - 0.118, H, -0.14], [0, 1, 0]);
  return { view: { dir: [1, 0.42, 0.9], prises } };
}

// ---------------------------------------------------------------- cadre du carrousel (P098)
const XC0 = -0.779, XC1 = -0.632, ZF = HW + 0.0065; // montants : nu arrière, nu avant ; axe des tôles latérales
/** Tôles d'appui du carrousel : plan extérieur z = −0,350 ; [bas, haut] de chacune ; de x = −0,710 à −0,404. */
export const APPUIS = { z: -0.35, x: [-0.71, -0.404], y: [[0.25, 0.677], [2.066, 2.493]] };
export function P098(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 18 : 40, zs = [-1, 1], o = [], b = e ? 0 : 0.0012, prises = {};
  const YT = [2.78, 2.276, 1.759, 1.003, 0.433], fentes = [[2.53, 0.24], [2.02, 0.24], [1.39, 0.325], [0.72, 0.24]];
  for (const s of zs) {
    o.push(hss([(XC0 + XC1) / 2, 0.243, s * (HW - 0.045)], [(XC0 + XC1) / 2, 3.272, s * (HW - 0.045)], XC1 - XC0, 0.09, R, { creux: !e, t: 0.0095, r: 0.014, haut: [0, 0, 1] }));
    // tôle latérale boulonnée au flanc du mât
    o.push(tz(conge([[XC1 - 0.03, 0.262], [-0.479, 0.262], [-0.479, 3.165, 0.01], [XC1 - 0.03, 3.165]], 0.002, 3), 0.0127, R, { z: s * ZF, bevel: b, trous: [...fentes.map(([y, h]) => stade(0.062, h, -0.585, y, 8)), ...(e ? [] : YB.map((y) => [XT, y + (y < 0.1 ? 0 : 0) + Y0BARRE, 0.0088]))] }));
    o.push(soud([[XC1 + 0.002, 0.27, s * (HW - 0.001)], [XC1 + 0.002, 3.16, s * (HW - 0.001)]], 0.009));
    for (const y of YT) { // goussets intérieurs au-dessus de chaque traverse
      if (y < 2.7 || true) o.push(ty([[XC1 - 0.002, s * (HW - 0.09)], [XC1 - 0.002, s * (HW - 0.012)], [-0.575, s * (HW - 0.012)]], 0.0095, R, { y: y + 0.0828 }));
    }
    // semelle de la garde basse
    o.push(bloc(XC0, XC1, 0.234, 0.243, ...Y(s, HW - 0.092, HW), R, 0.001));
  }
  // cinq traverses en tube de 6 po, bouts débordants fermés
  for (const y of YT) { o.push(hss([-0.647, y, -(HW + 0.036)], [-0.647, y, HW + 0.036], 0.1524, 0.1524, R, { r: 0.016, haut: [0, 1, 0] }));
    if (!e) for (const s of zs) for (const k of [-1, 1]) o.push(soud([[-0.71, y + k * 0.0775, s * (ZF + 0.008)], [-0.585, y + k * 0.0775, s * (ZF + 0.008)]], 0.008)); }
  // tôles d'appui du carrousel à lumières, sur deux bouts de tube, avec les pattes des vérins à vis
  APPUIS.y.forEach(([y0, y1], i) => {
    const lum = []; for (const y of [y0 + 0.042, y0 + 0.083, y1 - 0.083, y1 - 0.042]) for (const x of [-0.655, -0.459]) lum.push(rr(0.042, 0.018, 0.0088, 4, x, y));
    o.push(tz(conge([[-0.71, y0], [-0.404, y0], [-0.404, y1], [-0.71, y1]], 0.012, 3), 0.019, R, { z: APPUIS.z + 0.0095, trous: lum, bevel: b }));
    for (const x of [-0.6]) o.push(hss([x, (y0 + y1) / 2, APPUIS.z + 0.0185], [x, (y0 + y1) / 2, -ZF], 0.15, 0.2, R, { r: 0.016 }), hss([-0.49, (y0 + y1) / 2, APPUIS.z + 0.0185], [-0.49, (y0 + y1) / 2, -ZF - 0.006], 0.06, 0.2, R, { r: 0.012 }));
    const yl = i ? y0 - 0.0125 : y1 + 0.0125;
    for (const x of [-0.65, -0.464]) o.push(ty(conge([[x - 0.022, APPUIS.z + 0.005], [x + 0.022, APPUIS.z + 0.005], [x + 0.022, APPUIS.z - 0.036], [x - 0.022, APPUIS.z - 0.036]].reverse(), 0.006, 3), 0.025, R, { y: yl, trous: [[x, APPUIS.z - 0.018, 0.0098]] }));
  });
  // tablette arrondie sous la chape, tube du pivot du vérin d'extension et ses voiles
  o.push(ty(conge([[XC0 + 0.012, -(HW - 0.09)], [XC1 - 0.005, -(HW - 0.09)], [XC1 - 0.005, HW - 0.09], [XC0 + 0.012, HW - 0.09]], 0, 3), 0.019, R, { y: 3.13, trous: [] }));
  p('9', o, [0, 0, 0]);
  // ---- 5 : chapeau et sa douille horizontale (axe X) pour le vérin d'extension
  const yp = 3.225, cx = (XC0 + XC1) / 2;
  const cap = [ty(rr(XC1 - XC0 + 0.012, 2 * HW + 0.004, 0.012, 4, cx, 0), 0.0254, R, { y: 3.2875, bevel: b, trous: zs.map((s) => [cx, s * 0.182, 0.0135]) }), bague(0.047, 0.0302, XC0 + 0.008, XC1 - 0.004, R, 'x', [0, yp, 0], n)];
  for (const s of zs) cap.push(bloc(cx - 0.0095, cx + 0.0095, 3.14, 3.274, ...Y(s, 0.04, HW - 0.091), R, 0.001), bloc(XC0 + 0.02, XC1 - 0.02, 3.2, 3.274, ...Y(s, 0.1, 0.112), R, 0.001));
  p('5', cap, [0, 0.4, 0]);
  zs.forEach((s, i) => { const v = boulon([cx, 3.3003, s * 0.182], [0, -1, 0], 0.0254, 0.0635, { e, rond: 0.004 }); p('16', v.vis, [0, 0.6, 0], i); p('23', v.rond, [0, 0.52, 0], i); });
  // ---- 1, 3, 14, 18, 20, 25 : axe du vérin d'extension, bagues, vis en travers
  p('1', [disque(0.0252, XC0 - 0.052, XC1 + 0.03, 'steel', 'x', [0, yp, 0], n), S.cyl(0.0075, 0.0008, 'black', { axis: 'z', seg: 14, pos: [XC1 + 0.02, yp, 0.0249] })], [-0.36, 0.4, 0]);
  [XC0 + 0.009, XC1 - 0.031].forEach((x, i) => p('3', [bague(0.0301, 0.0254, x, x + 0.0254, 'brass', 'x', [0, yp, 0], n), bague(0.0304, 0.03, x + 0.008, x + 0.016, 'black', 'x', [0, yp, 0], n)], [i ? 0.14 : -0.2, 0.4, 0], i));
  { const x = cx + 0.034, v = boulon([x, yp + 0.03, 0.052], [0, 0, -1], 0.0127, 0.1143, { e }); p('14', v.vis, [0, 0.4, 0.3], 0); p('18', v.rond, [0, 0.4, 0.24], 0); p('20', rondelle([x, yp + 0.03, 0.0545], [0, 0, 1], 0.0127, e, 0.002), [0, 0.4, 0.27], 0); p('18', rondelle([x, yp + 0.03, -0.052], [0, 0, -1], 0.0127, e, 0.002), [0, 0.4, -0.1], 1); p('20', rondelle([x, yp + 0.03, -0.054], [0, 0, -1], 0.0127, e, 0.002), [0, 0.4, -0.13], 1); p('25', ecrou([x, yp + 0.03, -0.056], [0, 0, -1], 0.0127), [0, 0.4, -0.17]); }
  // ---- 6, 11, 12 : axes à patin en goutte qui verrouillent le chapeau dans les montants
  let k = 0;
  for (const s of zs) for (const dx of [-0.036, 0.036]) { const x = cx + dx, y = 3.205;
    p('6', [tz([...arc(x, y, 0.02, 170, 370, 12), ...arc(x, y + 0.044, 0.0125, 20, 160, 8)], 0.0095, 'steel', { z: s * (HW + 0.005) }), S.cyl(0.015, 0.05, 'steel', { axis: 'z', seg: n - 8, pos: [x, y, s * (HW - 0.024)] })], [0, 0, s * 0.12], k);
    const g = boulon([x, y, s * (HW + 0.0098)], [0, 0, -s], 0.0127, 0.019, { e, rond: 0.002 }), f = boulon([x, y + 0.041, s * (HW + 0.0098)], [0, 0, -s], 0.0095, 0.019, { e, rond: 0.002 });
    p('12', g.vis, [0, 0, s * 0.24], k); p('20', g.rond, [0, 0, s * 0.19], 1); p('11', f.vis, [0, 0, s * 0.24], k); p('19', f.rond, [0, 0, s * 0.19], k); k++; }
  // ---- 4 : barres de guidage qui portent la plaque de mât, sur le côté extérieur des montants
  zs.forEach((s, i) => p2(api, '4', poser(api, 'P060', [XC0, Y0BARRE + 0.004, s * HW], null, { ensemble: e, cote: s, sens: -1, serrage: 0.0095 }), [-0.08, 0, s * 0.24], i));
  // ---- 7, 8 : gardes des boyaux au pied des montants, cornières effilées
  zs.forEach((s, i) => { const r = s > 0 ? '8' : '7', g = [];
    const t = 0.0063, za = s * (HW - 0.012), zb = s * (HW - 0.086);
    g.push(P(tx([[za, 0], [zb, 0], [zb + s * 0.018, -0.2], [za, -0.2]], t, R), [XC1 - 0.012, 0.228, 0], [0, 0, -0.12]), P(tz([[-0.118, 0], [0, 0], [0, -0.2], [-0.075, -0.2]], t, R), [XC1 - 0.012, 0.228, za], [0, 0, -0.12]), bloc(XC0 + 0.012, XC1 - 0.006, 0.2275, 0.2338, ...Y(s, HW - 0.088, HW - 0.004), R, 0.001));
    p(r, g, [0, -0.2, 0]);
    [[-0.045, -0.024], [0.03, -0.024], [-0.045, 0.024], [0.03, 0.024]].forEach(([a, c], j) => { const v = boulon([cx + a, 0.2275, s * (HW - 0.045) + c], [0, 1, 0], 0.0127, 0.0254, { e }); p('13', v.vis, [0, -0.36, 0], i || j); p('20', v.rond, [0, -0.3, 0], 1); }); });
  // ---- 2, 10, 24 : trois brides Ø 1 1/4 po sur l'arrière des traverses
  [2.78, 2.276, 1.759].forEach((y, i) => { const x = -0.7235, z = 0.075; p('2', P(P(brideP(0.0165, e, 'zinc', 0.019), null, [0, 0, PI / 2]), [x, y, z], [PI / 2, 0, 0]), [-0.1, 0, 0], i); const v = boulon([x - 0.0036, y, z], [1, 0, 0], 0.0095, 0.0159, { e, rond: 0.0018 }); p('10', v.vis, [-0.2, 0, 0], i); p('24', v.rond, [-0.15, 0, 0], i); });
  // ---- 15, 21, 26 : treize boulons de 5/8 par côté, à travers l'âme du mât
  k = 0; for (const s of zs) for (const y of YB) { const z = s * (HW + 0.0129), v = boulon([XT, y + Y0BARRE, z], [0, 0, -s], 0.0159, 0.0508, { e }); p('15', v.vis, [0, 0, s * 0.16], k); p('21', v.rond, [0, 0, s * 0.11], k);
    if (!e) { p('21', rondelle([XT, y + Y0BARRE, s * (HW - EA)], [0, 0, -s], 0.0159, e), [0, 0, -s * 0.06], 1); p('26', ecrou([XT, y + Y0BARRE, s * (HW - EA - 0.0025)], [0, 0, -s], 0.0159), [0, 0, -s * 0.09], k); } k++; }
  // ---- 17, 22, 27 : vis à tête carrée qui règlent la hauteur du carrousel
  k = 0; APPUIS.y.forEach(([y0, y1], i) => { for (const x of [-0.65, -0.464]) { const y = i ? y0 : y1, q = [x, y, APPUIS.z - 0.018], d = i ? 1 : -1;
    p('17', T(G(S.cyl(0.0095, 0.062, 'steel', { seg: e ? 10 : 18 }), S.box(0.0175, 0.016, 0.0175, 'steel', { r: 0.0015, pos: [0, -d * 0.039, 0] })), [q[0], y - d * 0.012, q[2]]), [0, -d * 0.12, 0], k);
    const yb = i ? y - 0.025 : y + 0.025; p('22', rondelle([q[0], yb, q[2]], [0, -d, 0], 0.0191, e, 0.003), [0, -d * 0.04, 0], k); p('27', T(S.nut(0.0286, 0.0107, 'zinc'), [q[0], yb - d * 0.0085, q[2]]), [0, -d * 0.07, 0], k++); } });
  return { view: { dir: [1, 0.4, 0.9], prises } };
}
