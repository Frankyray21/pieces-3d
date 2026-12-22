// Sous-ensembles du mât : stingers P164, supports P118 P120 P122, blocs P042 P148 P150 P152, transducteur P040, cloison de la boucle P046,
// graissage P048, arrêt d'urgence P154, boucle P156, raccords rapides P160 P162 (et P096 P390 de la version à roues).
import { THREE, G, T, P, V, PI, rad, fondre, bague, disque, tx, ty, tz, rr, arc, conge, pliage,  soud, tuyau, torique, visDir, texte, imprime, circlip, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { S, bloc, alleger, D, MAT, ori, male, hexa, droit, coude, cloison, cloison90, capuchon, ecrouT, collier4, ecrousCollier, LC, boulon, ecrou, rondelle, cable, antifouet, droit32, L32, poseur, avance } from './commun.js';

const R = 'rougeMRI';
const cercle = (cx, cy, r, n = 32) => arc(cx, cy, r, 0, 360, n).slice(0, -1);

// ---------------------------------------------------------------- stinger 50/50 (P164)
/** Origine : axe, milieu du bloc central. Orifices vers +Z, clapets selon X. */
export const HS = 1.379;
export function P164(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 24 : 48, Rt = 0.0508, Re = 0.0381, prises = {};
  const c = [S.lathe([[0, -0.0715], [0.0493, -0.0715], [Rt, -0.069], [Rt, 0.069], [0.0493, 0.0715], [0, 0.0715]], M.fut, { seg: n })];
  for (const s of [-1, 1]) {
    const Y = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    c.push(bague(Rt - 0.001, 0.0445, ...Y(0.0715, 0.0775), M.fut, 'y', [0, 0, 0], n), bague(Rt, 0.0445, ...Y(0.0775, HS - 0.105), M.fut, 'y', [0, 0, 0], n));
    c.push(bague(0.0562, Rt - 0.0005, ...Y(1.131, 1.1437), M.fut, 'y', [0, 0, 0], n));                       // bagues d'appui des supports
    if (!e) for (const y of [0.0745, 1.1305, 1.1442]) c.push(S.weldRing(0.0512, 0.004, M.fut, { pos: [0, s * y, 0] }));
    c.push(S.lathe([[0.012, 0.04], [0.014, 0.05], [0.014, 0.0655], [0.013, 0.067], [0.0075, 0.067], [0.0075, 0.058], [0, 0.058]], M.fut, { axis: 'z', seg: 20, pos: [0, s * (HS - 0.15), 0] }), S.cyl(0.0074, 0.0006, 'black', { axis: 'z', seg: 16, pos: [0, s * (HS - 0.15), 0.0586] }));
    prises[s > 0 ? 'teteHaut' : 'teteBas'] = prise([0, s * (HS - 0.15), 0.067], [0, 0, 1]);
    // méplat usiné et orifice du fond, face +Z du bloc
    c.push(bloc(-0.024, 0.024, ...Y(0.004, 0.066), 0.0435, 0.0462, 'steel', 0.0006));
    const x = s * -0.012; c.push(bague(0.0125, 0.0072, 0.046, 0.0505, 'steel', 'z', [x, s * 0.037, 0], 20), S.cyl(0.0072, 0.0006, 'black', { axis: 'z', seg: 16, pos: [x, s * 0.037, 0.0502] }));
    prises[s > 0 ? 'fondHaut' : 'fondBas'] = prise([x, s * 0.037, 0.0505], [0, 0, 1]);
  }
  p('4', c, [0, 0, 0]);
  [1, -1].forEach((s, i) => {
    const Y = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)], yi = e ? HS - 0.06 : 0.11;
    p('5', [T(S.cyl(Re, HS + 0.064 - yi, 'chrome', { seg: n }), [0, (s * (HS + 0.064 + yi)) / 2, 0]), ...[-1, 1].map((k) => bloc(k * 0.0318, k * 0.0384, ...Y(HS + 0.028, HS + 0.055), -0.021, 0.021, 'steel', 0.0008))], [0, s * 1.0, 0], i);
    const t = [bague(0.0584, 0.0383, ...Y(HS - 0.11, HS), M.fut, 'y', [0, 0, 0], n), bague(0.0445, 0.0381, ...Y(HS, HS + 0.0025), 'rubber', 'y', [0, 0, 0], n)];
    if (!e) for (const y of [0.021, 0.048]) t.push(S.cyl(0.0032, 0.001, 'black', { axis: 'z', seg: 12, pos: [0, s * (HS - 0.11 + y), 0.0583] }));
    p('7', t, [0, s * 0.42, 0], i);
    if (!e) p('3', T(S.cyl(0.0031, 0.008, 'black', { axis: 'z', seg: 10 }), [0, s * (HS - 0.089), 0.0545]), [0, s * 0.42, 0.08], i);
    // pastille d'usure moletée
    const w = [disque(0.0378, ...Y(HS + 0.064, HS + 0.0725), 'steel', 'y', [0, 0, 0], n)];
    const pas = e ? 0.0125 : 0.0082; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const x = a * pas, z = b * pas; if (Math.hypot(x, z) < 0.034) w.push(T(S.cone ? S.cone(1, 1) : S.cyl(pas * 0.62, 0.0035, 'steel', { seg: 4, r2: pas * 0.3 }), [x, s * (HS + 0.0742), z], [s > 0 ? 0 : PI, PI / 4, 0])); }
    p('9', w, [0, s * 1.12, 0], i);
    // clapet d'équilibrage en cartouche, sur le côté du bloc
    const q = [s * -0.0488, s * 0.037, 0], d = [-s, 0, 0];
    p('2', ori(G(hexa(0.0205, 0.0085, 0), S.cyl(0.0085, 0.006, 'zinc', { seg: 18, pos: [0, 0.011, 0] }), T(S.nut(0.011, 0.005, 'zinc'), [0, 0.0145, 0]), S.cyl(0.0032, 0.014, 'steel', { seg: 12, pos: [0, 0.0165, 0] }), ...(e ? [] : [S.cyl(0.0095, 0.03, 'steel', { seg: 18, pos: [0, -0.015, 0] })])), q, d), [-s * 0.12, 0, 0], i);
    if (!e) {
      p('6', [bague(0.0444, 0.02, ...Y(0.084, 0.118), 'steel', 'y', [0, 0, 0], n), bague(0.0446, 0.0415, ...Y(0.092, 0.102), 'black', 'y', [0, 0, 0], n)], [0.24, s * 0.12, 0], i);
      p('8', bague(0.0442, 0.0384, ...Y(0.128, 0.29), 'steel', 'y', [0, 0, 0], n), [0.24, s * 0.26, 0], i);
      p('1', T(S.nut(0.038, 0.014, 'zinc'), [0, s * 0.079, 0]), [0.24, s * 0.02, 0], i);
    }
  });
  if (!e) p('10', [0, 1, 2, 3, 4, 5, 6, 7].map((i) => torique(i % 4 < 2 ? 0.0445 : 0.04, i % 2 ? 0.0028 : 0.0018, (i - 3.5) * 0.022, i % 2 ? 'black' : 'rubber')), [0.42, 0, 0]);
  return { view: { dir: [0.75, 0.35, 1], prises } };
}

// ---------------------------------------------------------------- supports de stinger (P118, P120, P122)
/** Origine : axe du stinger, dessus du bras. La platine se boulonne au flanc du mât à z = −0,280 (côté droit) ; côté gauche : demi-tour autour de Y. */
export const ZP = 0.280;
export function support(type) {
  return (api, { ensemble: e = false, sansVis = false } = {}) => {
    alleger(e); const p = poseur(api), eb = 0.051, court = type === 'P122', oreille = type === 'P120', n = e ? 14 : 30;
    const pl = court ? { h: 0.1375, haut: 0.073, b: [0.0555, 0.0185] } : { h: 0.2032, haut: 0.075, b: [0.0595, -0.1125] };
    const o = [], b = e ? 0 : 0.0016, al = 0.0511;
    // bras découpé et sa demi-coquille ; le chapeau est l'autre moitié
    const bras = [[0.0944, 0.0004], [0.0944, -0.037], [0.054, -0.105, 0.02], [0.044, -0.138, 0.02], [0.044, -(ZP - 0.0254)], [-0.044, -(ZP - 0.0254)], [-0.044, -0.138, 0.02], [-0.054, -0.105, 0.02], [-0.0944, -0.037], [-0.0944, 0.0004]];
    const demi = (s) => arc(0, 0, al, s > 0 ? 180 : 360, s > 0 ? 0 : 180, n / 2).map(([x, z]) => [x, z]);
    o.push(ty([...conge(bras, 0, 4), ...arc(0, 0, al, 180, 360, n / 2).map(([x, z]) => [x, z + 0.0004])], eb, M.fonteR, { y: -eb / 2, bevel: b, trous: e ? [] : [[0, -0.082, 0.0128], ...[-1, 1].flatMap((s) => [[s * 0.057, -0.075, 0.0042], [s * 0.066, -0.097 + 0.02, 0.0042]].slice(0, 1)), [-0.045, -0.097, 0.0042], [0.045, -0.097, 0.0042]] }));
    o.push(ty([[-0.0944, 0.0016], [-0.0944, 0.0775], [0.0944, 0.0775], [0.0944, 0.0016], ...arc(0, 0, al, 0, 180, n / 2).map(([x, z]) => [x, z + 0.0016])], eb, M.fonteR, { y: -eb / 2, bevel: b }));
    // platine, nervure et cordons
    const zp = -(ZP - 0.0127);
    o.push(tz(conge([[-0.048, pl.haut - pl.h], [0.048, pl.haut - pl.h], [0.048, pl.haut, 0.008], [-0.048, pl.haut, 0.008]], 0, 3), 0.0254, M.fonteR, { z: zp, bevel: b }));
    o.push(tx([[-0.106, 0], [-(ZP - 0.0254), 0], [-(ZP - 0.0254), pl.haut - 0.012], [-0.106, 0.008]], 0.019, M.fonteR, { x: 0, bevel: e ? 0 : 0.001 }));
    if (!e) o.push(soud([[-0.044, 0.002, -(ZP - 0.0264)], [0.044, 0.002, -(ZP - 0.0264)]], 0.01), soud([[0.045, 0, -(ZP - 0.0264)], [0.045, -eb, -(ZP - 0.0264)]], 0.01), soud([[-0.045, 0, -(ZP - 0.0264)], [-0.045, -eb, -(ZP - 0.0264)]], 0.01), soud([[0.0105, 0.001, -0.11], [0.0105, 0.001, -0.25]], 0.007), soud([[-0.0105, 0.001, -0.11], [-0.0105, 0.001, -0.25]], 0.007));
    if (oreille) o.push(ty([[0.088, -0.02], [0.1, -0.02], [0.13, -0.075], ...arc(0.124, -0.043, 0.032, -80, 85, 12), [0.088, 0.02]], 0.027, M.fonteR, { y: -0.0375, bevel: b, trous: [[0.124, -0.043, 0.013]] }));
    if (!court && !e) o.push(tx([[-0.15, -eb], [-(ZP - 0.0254), -eb], [-(ZP - 0.0254), pl.haut - pl.h + 0.01]], 0.019, M.fonteR, { x: 0 }));
    p('1', o, [0, 0, 0]);
    let k = 0; const v = [];
    for (const x of [-0.034, 0.034]) for (const y of court ? pl.b : pl.b) v.push([x, y, -(ZP - 0.0254)]);
    for (const q of v) {
      const w = boulon(q, [0, 0, -1], 0.0159, 0.0635, { e }); p('2', w.vis, [0, 0, 0.16], k); p('4', w.rond, [0, 0, 0.11], k);
      const zb = -ZP - 0.0195; p('4', rondelle([q[0], q[1], zb], [0, 0, -1], 0.0159, e), [0, 0, -0.08], 1); p('5', ecrou([q[0], q[1], zb - 0.0025], [0, 0, -1], 0.0159), [0, 0, -0.12], k); k++;
    }
    [-1, 1].forEach((s, i) => { const w = boulon([s * 0.0755, -eb / 2, 0.0775], [0, 0, -1], 0.0159, 0.1143, { e }); if (!sansVis) { p('3', w.vis, [0, 0, 0.2], i); p('4', w.rond, [0, 0, 0.14], 1); } });
    return { view: { dir: [0.9, 0.7, 1.1], prises: {} } };
  };
}

// ---------------------------------------------------------------- blocs
const chiffre = (m, h, pos, rot, fond = '#8d8e8d') => T(texte(m, h, h, { cadre: false, fond }), pos, rot);
/** Clapet double P042. Origine : milieu de la face arrière (contre le flanc du mât), sorties des raccords selon ±X ; la face étiquetée regarde vers l'extérieur (−Z). */
export function P042(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), h = 0.0381, W = 0.0786, L = 0.0726, prises = {};
  // Pile : les deux blocs l'un sur l'autre selon Z, vis enfoncées vers le mât (+Z)
  [0, 1].forEach((i) => {
    const z0 = -(i * h), z1 = z0 - h, o = [bloc(-L / 2, L / 2, -W / 2, W / 2, z1 + 0.0002, z0 - 0.0002, 'castAlu', e ? undefined : 0.0025)];
    if (!e) o.push(tz(rr(L * 0.86, W * 0.86, 0.004), 0.0006, 'castAlu', { z: z1 - 0.0001 }));
    for (const s of [-1, 1]) o.push(ori(G(hexa(0.0205, 0.008), S.cyl(0.009, 0.004, 'zinc', { seg: 16, pos: [0, 0.009, 0] })), [0, s * W / 2, (z0 + z1) / 2], [0, s, 0]));
    if (!e) {
      const et = imprime('lcv', L * 0.8, W * 0.8, (g, w, hh) => { g.fillStyle = '#33342f'; g.font = `700 ${hh * 0.13}px Arial`; g.textAlign = 'center'; g.fillText('VALVE 1', w / 2, hh * 0.32); g.fillText('VALVE 2', w / 2, hh * 0.78); g.strokeStyle = '#33342f'; g.lineWidth = 6; g.strokeRect(w * 0.04, hh * 0.04, w * 0.92, hh * 0.92); }, { fond: '#c3c3bd' });
      o.push(T(et, [0, 0, z1 - 0.0012], [0, PI, 0]));
    }
    p('1', o, [0, 0, -i * 0.12 + 0.02], i);
    for (const s of [-1, 1]) for (const y of [-0.0185, 0.0185]) {
      const q = [s * L / 2, y, (z0 + z1) / 2], nom = `${i ? 'V' : 'M'}${s > 0 ? 'A' : 'B'}${y > 0 ? 2 : 1}`;
      if (i === 1 && s > 0) { // té JIC en ligne
        const d = D[6], g = G(hexa(d, 0.007, 0), S.cyl(d * 0.44, 0.016, 'zinc', { seg: e ? 8 : 16, pos: [0, 0.014, 0] }), T(S.box(d * 0.95, d * 1.05, d * 0.95, 'zinc', { r: 0.003 }), [0, 0.021, 0]), T(male(d, e), [0, 0.0285, 0]), ori(male(d, e), [0, 0.021, 0].map((v, j) => (j === 0 ? 0.0065 : v)), [1, 0, 0]));
        p('3', ori(g, q, [s, 0, 0], [0, 0, -1]), [s * 0.12, 0, -0.1], y > 0 ? 1 : 0);
        prises[nom] = prise(avance(q, [s, 0, 0], 0.032), [s, 0, 0]); prises[nom + 'T'] = prise([q[0] + s * 0.021, y, q[2] - 0.01], [0, 0, -1]);
      } else { const a = droit(q, [s, 0, 0], 6, { e }); p('2', a.o, [s * 0.1, 0, i ? -0.1 : 0.02], 0); prises[nom] = a.q; }
    }
  });
  [[-0.026, 0.028], [0.026, -0.028]].forEach(([x, y], k) => { const b = boulon([x, y, -2 * h], [0, 0, 1], 0.0079, 0.0889, { e, rond: 0.0016 }); p('4', b.vis, [0, 0, -0.3], k); p('5', b.rond, [0, 0, -0.24], k); });
  return { view: { dir: [0.7, 0.5, -1], prises } };
}
/** Bloc double de clapets d'équilibrage (P148, P150) : x0 = face de portée (vers −X), haut du bloc à y = yh. */
function blocEquilibrage(p, x0, yh, e, tes) {
  const prises = {}, w = 0.064, h = 0.067, t = 0.0317;
  for (let i = 0; i < 2; i++) {
    const x1 = x0 - i * (t + 0.0003), xc = x1 - t / 2, o = [];
    // corps fraisé, gorge des vis au bas des côtés
    const y1 = yh - h, c = [[-w / 2, y1], [w / 2, y1], [w / 2, yh], [-w / 2, yh]];
    const g = [[-w / 2, y1], [w / 2, y1], [w / 2, y1 + 0.0085], [w / 2 - 0.005, y1 + 0.0085], [w / 2 - 0.005, y1 + 0.0165], [w / 2, y1 + 0.0165], [w / 2, yh], [-w / 2, yh], [-w / 2, y1 + 0.0165], [-w / 2 + 0.005, y1 + 0.0165], [-w / 2 + 0.005, y1 + 0.0085], [-w / 2, y1 + 0.0085]];
    o.push(tx(e ? c : g, t, 'castAlu', { x: xc, bevel: e ? 0 : 0.0008 }));
    o.push(T(S.nut(0.0238, 0.0155, 'zinc'), [xc, yh + 0.0078, 0]), S.lathe([[0.0122, 0.0155], [0.01275, 0.0165], [0.01275, 0.064], [0.0118, 0.066], [0, 0.066]], 'zinc', { seg: e ? 14 : 28, pos: [xc, yh, 0] }));
    if (!e && i) for (const [m, z, y] of [['2', -0.024, -0.036], ['3', 0.026, -0.022], ['1', 0, -0.054]]) { const l = tes ? { 2: '3', 3: '2', 1: '1' }[m] : m; o.push(chiffre(l, 0.01, [x1 - t - 0.0012, yh + y, z], [0, -PI / 2, 0])); }
    p('1', o, [0, 0.06, 0], i);
    const A = 'BA'[i];
    for (const [s, y] of tes ? [[1, yh - 0.034], [-1, yh - 0.019]] : [[1, yh - 0.019], [-1, yh - 0.034]]) {
      const k = coude([xc, y, s * w / 2], [0, 0, s], [0, -1, 0], 6, { e, L: 0.75 }), nom = `${(tes ? s < 0 : s > 0) ? '3' : '2'}${A}`;
      p('3', k.o, [0, 0, s * 0.09], i || s < 0 ? 1 : 0);
      if (!tes) prises[nom] = k.q;
      else { // té tournant : écrou sur le coude, sortie droite et sortie latérale
        const d = D[6], q = k.q.p.toArray(), g = G(ecrouT(d, e), S.cyl(d * 0.44, 0.03, 'zinc', { seg: e ? 8 : 16, pos: [0, 0.028, 0] }), T(S.box(d * 0.95, d * 1.25, d * 0.95, 'zinc', { r: 0.003 }), [0, 0.031, 0]), T(male(d, e), [0, 0.0405, 0]), ori(male(d, e), [0.0068, 0.031, 0], [1, 0, 0]));
        p('2', ori(g, q, [0, -1, 0], [0, 0, s]), [0, -0.12, s * 0.09], i || s < 0 ? 1 : 0);
        prises[nom] = prise([q[0], q[1] - 0.044, q[2]], [0, -1, 0]); prises[nom + 'T'] = prise([q[0], q[1] - 0.031, q[2] + s * 0.0103], [0, 0, s]);
      }
    }
    const f = droit([xc, yh - h, 0], [0, -1, 0], 6, { e }); p('4', f.o, [0, -0.1, 0], i); prises[`1${A}`] = f.q;
  }
  return prises;
}
/** P148. Origine : axe du stinger, mi-hauteur du collier ; bloc du côté −X (arrière du mât). */
export function P148(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), yh = -0.0043;
  p('2', [P(collier4({ e }), [0, 0, 0], [0, -PI / 2, 0]), tx(conge([[-0.068, -0.0715], [0.068, -0.0715], [0.068, 0.011], [-0.068, 0.011]], 0.006, 4), 0.005, 'zinc', { x: -LC - 0.0025, trous: [[-0.057, 0, 0.0055], [0.057, 0, 0.0055], [-0.025, yh - 0.0545, 0.0035], [0.025, yh - 0.0545, 0.0035]] }), P(ecrousCollier(LC + 0.005), [0, 0, 0], [0, -PI / 2, 0])], [0.12, 0, 0]);
  const x0 = -LC - 0.0052, prises = blocEquilibrage(p, x0, yh, e, false);
  [-1, 1].forEach((s, i) => { const q = [x0 - 0.0638, yh - 0.0545, s * 0.0275]; const b = boulon(q, [1, 0, 0], 0.00635, 0.0826, { e, rond: 0.0014 }); p('5', b.vis, [-0.16, 0, 0], i); p('6', b.rond, [-0.12, 0, 0], i); p('6', rondelle([-LC, q[1], q[2]], [1, 0, 0], 0.00635, e, 0.0014), [0.18, 0, 0], 1); p('7', ecrou([-LC + 0.0014, q[1], q[2]], [1, 0, 0], 0.00635), [0.22, 0, 0], i); });
  return { view: { dir: [-1, 0.6, 1], prises } };
}
/** P150. Origine : face de portée du bloc (contre la plaque du bras à tiges), milieu ; bloc du côté −X. */
export function P150(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), yh = 0.0335, prises = blocEquilibrage(p, 0, yh, e, true);
  [-1, 1].forEach((s, i) => { const b = boulon([-0.0638, yh - 0.0545, s * 0.0275], [1, 0, 0], 0.00635, 0.0762, { e, rond: 0.0014 }); p('5', b.vis, [-0.16, 0, 0], i); p('6', b.rond, [-0.12, 0, 0], i); });
  return { view: { dir: [-1, 0.6, 1], prises } };
}
/** P152. Origine : axe du stinger, mi-hauteur entre les deux colliers ; plaque et sélecteur du côté +Z. */
export function P152(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), z = LC, prises = {};
  [0.059, -0.059].forEach((y, i) => p('1', [P(collier4({ e }), [0, y, 0]), P(ecrousCollier(z + 0.006), [0, y, 0])], [0, 0, -0.14], i));
  p('3', tz(conge([[-0.068, -0.0765], [0.068, -0.0765], [0.068, 0.1775], [-0.068, 0.1775]], 0.007, 4), 0.006, 'zinc', { z: z + 0.003, trous: [[-0.057, 0.059, 0.0055], [0.057, 0.059, 0.0055], [-0.057, -0.059, 0.0055], [0.057, -0.059, 0.0055]] }), [0, 0, 0]);
  p('4', tz(conge([[-0.051, -0.049], [0.051, -0.049], [0.051, 0.05], [-0.051, 0.05]], 0.009, 4), 0.0095, 'zinc', { z: z + 0.01075 }), [0, 0, 0.05]);
  const et = imprime('selecteur', 0.127, 0.0865, (g, W, H) => {
    const L = '#17181a'; g.strokeStyle = L; g.fillStyle = L; g.lineWidth = H * 0.012; g.strokeRect(H * 0.02, H * 0.02, W - H * 0.04, H * 0.96);
    const corps = (x, dy, sens) => {
      const a = H * 0.17; g.beginPath(); g.rect(x - a, H * (0.36 + 0.0), a * 2, H * 0.58); g.stroke();
      g.strokeRect(x - H * 0.055, H * (0.1 + dy), H * 0.11, H * (0.26 - dy)); g.strokeRect(x - H * 0.13, H * (0.05 + dy), H * 0.26, H * 0.075);
      [['A', 0.53], ['B', 0.8]].forEach(([l, y], i) => { g.beginPath(); g.arc(x, H * y, H * 0.075, 0, 7); g.stroke(); g.save(); g.font = `700 ${H * 0.1}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, x, H * y); g.restore();
        const s = sens * (i ? -1 : 1), cx = x + sens * H * 0.34, w = H * 0.1; g.beginPath(); g.moveTo(cx + s * w, H * y); g.lineTo(cx, H * (y - 0.1)); g.lineTo(cx, H * (y - 0.05)); g.lineTo(cx - s * w, H * (y - 0.05)); g.lineTo(cx - s * w, H * (y + 0.05)); g.lineTo(cx, H * (y + 0.05)); g.lineTo(cx, H * (y + 0.1)); g.closePath(); g.stroke(); });
    };
    corps(W * 0.31, 0, -1); corps(W * 0.7, 0.12, 1);
  }, { fond: '#e9e8e1' });
  const lab = G(P(et, [0, 0.1315, z + 0.0072])); if (!e) lab.add(visDir([[-0.0595, 0.0925, z + 0.0062], [0.0595, 0.0925, z + 0.0062], [-0.0595, 0.1705, z + 0.0062], [0.0595, 0.1705, z + 0.0062]], [0, 0, 1], 0.003, 'zinc'));
  api.part('5', fondre(lab), [0, 0.02, 0.05]);
  // corps en fonte, quatre lobes latéraux, dôme avant à deux orifices, tiroir à bouton
  const zc = z + 0.0155, prof = 0.062, o = [];
  o.push(bloc(-0.0445, 0.0445, -0.045, 0.043, zc, zc + prof * 0.72, 'blackCast', 0.006), bloc(-0.019, 0.019, -0.051, 0.05, zc + 0.006, zc + prof, 'blackCast', 0.012));
  for (const s of [-1, 1]) for (const y of [0.024, -0.024]) o.push(S.lathe(s > 0 ? [[0.021, 0], [0.021, 0.01], [0.018, 0.0135], [0, 0.0135]] : [[0, 0], [0.018, 0], [0.021, 0.0035], [0.021, 0.0135]], 'blackCast', { axis: 'x', seg: e ? 14 : 28, pos: [s > 0 ? 0.034 : -0.034 - 0.0135, y, zc + 0.026] }));
  for (const y of [0.024, -0.024]) o.push(S.lathe([[0.021, 0], [0.021, 0.004], [0.0185, 0.0065], [0, 0.0065]], 'blackCast', { axis: 'z', seg: e ? 14 : 28, pos: [0, y, zc + prof - 0.003] }));
  o.push(S.lathe([[0.0165, 0.045], [0.0165, 0.056], [0.0095, 0.058], [0.0093, 0.0915], [0.012, 0.0925]], 'chrome', { seg: 28, pos: [0, 0, zc + 0.03] }), S.lathe([[0, 0.0915], [0.0205, 0.0915], [0.0225, 0.0935], [0.0225, 0.0995], [0.02, 0.102], [0, 0.103]], 'black', { seg: 36, pos: [0, 0, zc + 0.03] }), S.cyl(0.0085, 0.006, 'steel', { seg: 20, pos: [0, -0.054, zc + 0.03] }));
  p('2', o, [0, 0, 0.14]);
  let k = 0;
  for (const s of [-1, 1]) for (const y of [0.024, -0.024]) { const c = coude([s * 0.0475, y, zc + 0.026], [s, 0, 0], [0, -0.42, 0.9], 6, { e, L: 0.7 }); p('6', c.o, [s * 0.09, 0, 0.14], k++); prises[`${s < 0 ? 'E' : 'S'}${y > 0 ? 'A' : 'B'}`] = c.q; }
  for (const y of [0.024, -0.024]) { const c = coude([0, y, zc + prof + 0.0035], [0, 0, 1], [0.55, 0.83, 0], 6, { e, L: 0.7 }); p('6', c.o, [0, 0, 0.24], k++); prises[`P${y > 0 ? 'A' : 'B'}`] = c.q; }
  [-1, 1].forEach((s, i) => { const q = [s * 0.0345, 0, zc + prof * 0.72], b = boulon(q, [0, 0, -1], 0.0095, 0.0699, { e, rond: 0.0016 }); p('7', b.vis, [0, 0, 0.3], i); p('8', b.rond, [0, 0, 0.25], i); p('8', rondelle([q[0], 0, z], [0, 0, -1], 0.0095, e, 0.0016), [0, 0, -0.05], 1); p('9', ecrou([q[0], 0, z - 0.0016], [0, 0, -1], 0.0095), [0, 0, -0.08], i); });
  return { view: { dir: [0.55, 0.45, 1], prises } };
}

// ---------------------------------------------------------------- transducteur de longueur (P040)
/** Repère du mât. yAimant : hauteur du curseur magnétique (suit la plaque de tête ; dessin : tête basse). */
export function P040(api, { ensemble: e = false, yAimant = 0.98 } = {}) {
  alleger(e); const p = poseur(api), x = MAT.XM + 0.07, z = -0.157, y0 = 0.8, y1 = 3.19, zm = -(MAT.HW - 0.0127), n = e ? 8 : 18, prises = {};
  p('1', [S.cyl(0.0051, y1 - 0.075 - y0, 'inox', { seg: n, pos: [x, (y1 - 0.075 + y0) / 2, z] }), S.cyl(0.0068, 0.02, 'inox', { seg: n, pos: [x, y0 + 0.01, z] }), T(S.nut(0.03, 0.01, 'inox'), [x, y1 - 0.075, z]), S.lathe([[0, 0], [0.0205, 0], [0.0205, 0.052], [0.018, 0.055], [0, 0.055]], 'inox', { seg: e ? 14 : 30, pos: [x, y1 - 0.07, z] }), S.cyl(0.006, 0.014, 'zinc', { seg: 14, pos: [x, y1 - 0.009, z] })], [0, 0.35, 0]);
  p('3', S.lathe([[0, 0], [0.0078, 0], [0.0078, 0.012], [0.0068, 0.014], [0.0068, 0.034], [0.0035, 0.037], [0, 0.037]], 'black', { seg: 18, pos: [x, y1 - 0.004, z] }), [0, 0.5, 0]);
  // cordon coudé : descend derrière la plaque du haut le long du flanc (longueur visible abrégée)
  p('2', [bloc(x - 0.028, x + 0.008, y1 + 0.03, y1 + 0.046, z - 0.008, z + 0.008, 'black', 0.004), S.cyl(0.0075, 0.012, 'zinc', { axis: 'x', seg: 14, pos: [x - 0.03, y1 + 0.038, z] }), tuyau([[x - 0.03, y1 + 0.038, z], [x - 0.09, y1 + 0.038, z], [MAT.XB + 0.02, y1 - 0.02, z - 0.012], [MAT.XB + 0.02, MAT.H + 0.03, z - 0.02], [MAT.XB - 0.012, MAT.H + 0.02, z - 0.02], [MAT.XB - 0.012, MAT.H - 0.35, z - 0.02]], 0.0033, 'black', { rc: 0.02, radial: 8 })], [-0.1, 0.55, 0]);
  prises.capteur = prise([x, y1 + 0.02, z], [0, 1, 0]);
  // garde du capteur : tôle pliée en U ouvert, patte de fixation
  const yp = MAT.H;
  p('6', [ty(pliage([[x - 0.045, z + 0.028], [x - 0.045, z - 0.012], [x - 0.02, z - 0.034], [x + 0.025, z - 0.034], [x + 0.045, z - 0.012], [x + 0.045, z + 0.034]], 0.005, 0.01), 0.11, R, { y: yp + 0.055 }), ty(rr(0.085, 0.062, 0.008, 4, x, z), 0.006, R, { y: yp + 0.003, trous: [[x, z, 0.012]] }), bloc(x - 0.043, x - 0.0095, yp + 0.045, yp + 0.05, z - 0.028, z + 0.02, R, 0.001), bloc(x + 0.0095, x + 0.043, yp + 0.045, yp + 0.05, z - 0.028, z + 0.02, R, 0.001), ...(e ? [] : [-1, 1].map((s) => bloc(x + s * 0.0445 - 0.004, x + s * 0.0445 + 0.004, yp + 0.02, yp + 0.045, z + 0.0355, z + 0.037, 'black')))], [0, 0.18, 0]);
  [-1, 1].forEach((s, i) => { const b = boulon([x + s * 0.028, yp + 0.0062, z + 0.008], [0, -1, 0], 0.0127, 0.0381, { e }); p('10', b.vis, [0, 0.62, 0], i); p('12', b.rond, [0, 0.55, 0], i); });
  [2.41, 1.64, 0.9].forEach((y, i) => { // trois supports équerres, pinces et leurs vis
    p('4', [tz(conge([[x - 0.024, y - 0.055], [x + 0.02, y - 0.055], [x + 0.02, y + 0.045], [x - 0.01, y + 0.055], [x - 0.024, y + 0.055]], 0.006, 3), 0.0048, R, { z: zm + 0.0024, trous: [[x, y + 0.036, 0.0052], [x, y - 0.038, 0.0052]] }), ty(conge([[x - 0.024, zm], [x + 0.02, zm], [x + 0.02, zm + 0.03], [x + 0.008, zm + 0.042], [x - 0.024, zm + 0.042]], 0.004, 3), 0.0048, R, { y, trous: [[x - 0.012, zm + 0.024, 0.0052], [x + 0.008, zm + 0.024, 0.0052]] })], [0, 0, -0.0], i);
    p('5', ty(conge([[x - 0.024, zm + 0.01], [x + 0.018, zm + 0.01], [x + 0.02, zm + 0.03], [x + 0.01, zm + 0.04], [x + 0.0095, z + 0.004], [x + 0.005, z + 0.012], [x - 0.005, z + 0.012], [x - 0.0095, z + 0.004], [x - 0.012, zm + 0.04], [x - 0.024, zm + 0.038]], 0.003, 3), 0.0127, 'zinc', { y: y + 0.0088, trous: [[x, z, 0.0053]] }), [0.08, 0.05, 0.04], i);
    [-0.012, 0.008].forEach((dx, j) => { const q = [x + dx, y + 0.0152, zm + 0.024], b = boulon(q, [0, -1, 0], 0.0095, 0.0254, { e, rond: 0.0016 }); p('8', b.vis, [0.08, 0.12, 0.04], i || j); if (!e || j) p('11', rondelle([q[0], y - 0.0024, q[2]], [0, -1, 0], 0.0095, e, 0.0016), [0.08, -0.04, 0.04], i || j); p('13', ecrou([q[0], y - 0.004, q[2]], [0, -1, 0], 0.0095), [0.08, -0.07, 0.04], i || j); });
    [0.036, -0.038].forEach((dy, j) => { const b = boulon([x, y + dy, -MAT.HW], [0, 0, 1], 0.0095, 0.0318, { e, rond: 0.0001 }); p('9', b.vis, [0, 0, -0.14], i || j); p('11', rondelle([x, y + dy, zm + 0.0048], [0, 0, 1], 0.0095, e, 0.0016), [0, 0, 0.07], 1); p('13', ecrou([x, y + dy, zm + 0.0064], [0, 0, 1], 0.0095), [0, 0, 0.1], 1); });
  });
  // 7 porte-aimant : équerre, cale isolante, aimant en U autour de la tige
  const ya = yAimant;
  p('7', [ty(pliage([[x + 0.066, z + 0.004], [x + 0.03, z + 0.03], [x + 0.03, z + 0.085]], 0.004, 0.006), 0.085, R, { y: ya }), bloc(x + 0.018, x + 0.028, ya - 0.04, ya + 0.04, z + 0.018, z + 0.08, 'plastic', 0.002), ty([...arc(x, z, 0.024, -135, 135, 18), ...arc(x, z, 0.0095, 135, -135, 14)], 0.012, 'black', { y: ya }), bloc(x + 0.012, x + 0.022, ya - 0.006, ya + 0.006, z + 0.008, z + 0.045, 'black', 0.001), ...[-0.03, 0.03].map((dy) => ori(G(hexa(0.0085, 0.005), S.cyl(0.0032, 0.01, 'zinc', { seg: 10 })), [x + 0.033, ya + dy, z + 0.05], [1, 0, 0]))], [0.16, 0, 0]);
  return { view: { dir: [1, 0.35, 0.75], prises } };
}

// ---------------------------------------------------------------- bloc de graissage (P048)
/** Origine : milieu de la face arrière ; face des graisseurs vers +X, sorties PA1 (haut) à PA10 (bas) sur le chanfrein vers −Z. */
export function P048(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), L = 0.216, prises = {}, y0 = L / 2, k = L / 576, yy = [33, 115, 165, 214, 264, 313, 362, 411, 461, 544].map((d) => y0 - d * k);
  p('1', [T(S.extrude([[0, -0.0175], [0.021, -0.0175], [0.031, -0.0015], [0.031, 0.0175], [0, 0.0175]], L, 'zinc', { bevel: e ? 0 : 0.001 }), [0, 0, 0], [PI / 2, 0, 0]), ...yy.map((y) => ori(bague(0.0062, 0.0042, -0.0002, 0.0004, 'black', 'y', [0, 0, 0], 14), [0.0262, y, -0.0092], [0.848, 0, -0.53]))], [0, 0, 0]);
  yy.forEach((y, i) => {
    p('2', ori(G(hexa(0.0088, 0.006, 0), S.lathe([[0.0042, 0.006], [0.0035, 0.009], [0.0022, 0.0105], [0.0034, 0.013], [0.0028, 0.0155], [0, 0.0165]], 'zinc', { seg: e ? 8 : 16 })), [0.031, y, 0.008], [1, 0, 0]), [0.06, 0, 0], i);
    prises[`PA${i + 1}`] = prise([0.0262, y, -0.0092], [0.848, 0, -0.53]);
  });
  [74, 502].forEach((d, i) => { const b = boulon([0.031, y0 - d * k, 0.0085], [-1, 0, 0], 0.0095, 0.0445, { e, rond: 0.0018 }); p('3', b.vis, [0.12, 0, 0], i); p('4', b.rond, [0.09, 0, 0], i); });
  return { view: { dir: [1, 0.3, -0.35], prises } };
}

// ---------------------------------------------------------------- cloison de tête de la boucle (P046)
/** Origine : milieu des quatre vis de 3/4 po, face d'appui (x = 0) contre la plaque de tête ; le bras part vers +Z, le raccord tournant est au bout. */
export function P046(api, { ensemble: e = false, sansFourche = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 6 : 14, o = [], ep = 0.0095, prises = {}, yb = -0.168;
  // tôle principale : haut découpé en arc, fenêtre, patte haute pliée
  const haut = []; for (let i = 0; i <= n; i++) { const t = i / n, z = 0.31 + 0.294 * t; haut.push([z, 0.05 - 0.093 * t - 0.028 * Math.sin(PI * t)]); }
  o.push(tx([[-0.156, -0.056], [0, -0.056], [0.43, yb], [0.604, yb], ...haut.slice().reverse(), [0.054, 0.095], [-0.156, 0.095]], ep, R, { x: ep / 2, bevel: e ? 0 : 0.0008, trous: [conge([[0.34, -0.092], [0.56, -0.125], [0.575, -0.065], [0.45, -0.045], [0.345, -0.004]], 0.014, 4), ...[[0.117, 0.023], [0.117, -0.023], [-0.117, 0.023], [-0.117, -0.023]].map(([z, y]) => [z, y, 0.0102])] }));
  o.push(ty(conge([[0.0015, -0.156], [0.062, -0.156, 0.012], [0.062, 0.054, 0.012], [0.0015, 0.054]], 0, 4), ep, R, { y: 0.095 - ep / 2, trous: [[0.036, -0.12, 0.0068], [0.036, 0.02, 0.0068]] }));
  // plancher à trous, plat puis relevé vers l'avant (relu sur P032 et P034 : +0,113 m sur 0,236 m), rebord ; côté extérieur à fenêtre
  const zf = [0.545, 0.4985, 0.458, 0.4155, 0.369], XP = 0.137, XT = 0.373, YT = yb + 0.113, pente = Math.atan2(YT - yb, XT - XP), Lp = Math.hypot(XT - XP, YT - yb), rampe = (x) => yb + ((x - XP) * (YT - yb)) / (XT - XP), nR = [-Math.sin(pente), Math.cos(pente), 0];
  o.push(tz(conge([[0, yb], [XP, yb], [XT - 0.004, YT - 0.002], [XT - 0.004, -0.045, 0.006], [0, -0.043]], 0, 3), ep, R, { z: 0.604 - ep / 2, trous: [conge([[0.03, yb + 0.03], [0.135, yb + 0.03], [0.27, yb + 0.095], [0.03, yb + 0.095]], 0.01, 3)] }));
  o.push(ty([[0.002, 0.285], [XP + 0.002, 0.285], [XP + 0.002, 0.606], [0.002, 0.606]], ep, R, { y: yb - ep / 2, bevel: e ? 0 : 0.0008, trous: [...zf.map((z, i) => [0.117, z, i === 2 ? 0.0075 : 0.0138]), [0.067, 0.437, 0.01]] }));
  o.push(T(G(ty(conge([[0, 0.285], [Lp, 0.345], [Lp, 0.645, 0.012], [Lp * 0.45, 0.645, 0.012], [Lp * 0.3, 0.606, 0.01], [0, 0.606]], 0, 3), ep, R, { y: -ep / 2, bevel: e ? 0 : 0.0008, trous: [0.306, 0.344].map((x) => rr(0.014, 0.05, 0.0068, 4, (x - XP) / Math.cos(pente), 0.49)) })), [XP, yb, 0], [0, 0, pente]));
  o.push(tx(conge([[0.345, YT], [0.645, YT], [0.645, YT - 0.042, 0.01], [0.345, YT - 0.03, 0.01]], 0, 3), ep, R, { x: XT - ep / 2 }));
  // gousset courbe du dessous et nervure
  const gs = [[0, 0]]; for (let i = 0; i <= n; i++) { const t = i / n; gs.push([0.445 * t, 0.012 + 0.125 * t * t + 0.02 * t]); } gs.push([0.445, 0]);
  { const u = new THREE.Vector3(0, -0.112, 0.43).normalize(), w = new THREE.Vector3(1, 0, 0), h = tz(gs, ep, R); h.applyMatrix4(new THREE.Matrix4().makeBasis(u, w, new THREE.Vector3().crossVectors(u, w)).setPosition(0.002, -0.0605, 0)); o.push(h); }
  o.push(tz([[0.008, -0.12], [0.008, 0.045], [0.02, 0.045], [0.135, -0.15], [0.135, yb], [0.1, yb]], ep, R, { z: 0.292 }));
  // bloc de retenue du câble anti-fouet
  o.push(bloc(0.02, 0.05, yb, yb + 0.028, 0.53, 0.575, R, 0.002), S.cyl(0.0068, 0.0008, 'black', { seg: 14, pos: [0.035, yb + 0.0283, 0.553] }));
  o.push(bloc(0.02, 0.05, yb, yb + 0.028, 0.345, 0.375, R, 0.002), S.cyl(0.0068, 0.0008, 'black', { seg: 14, pos: [0.035, yb + 0.0283, 0.36] }));
  if (!e) o.push(soud([[0.0105, yb + 0.001, 0.34], [0.0105, yb + 0.001, 0.6]], 0.007), soud([[0.0105, yb, 0.594], [0.0105, -0.045, 0.594]], 0.007), soud([[0.02, yb + 0.001, 0.594], [0.14, yb + 0.001, 0.594]], 0.006), soud([[0.0105, -0.1, 0.298], [0.0105, 0.04, 0.298]], 0.006));
  p('4', o.filter(Boolean), [0, 0, 0]);
  // raccords de cloison
  const pose = (r, x, z, t, k, ecl = [0, -0.16, 0], vers = [1, 0, 0]) => { const c = cloison90([x, yb, z], [0, 1, 0], vers, t, ep, { e }); p(r, c.o, ecl, k); return c; };
  [0, 1, 3, 4].forEach((i, k) => { const c = pose('8', 0.117, zf[i], 12, k); prises[`tete${k + 1}`] = c.devant; prises[`boucle${k + 1}`] = c.derriere; });
  { const c = pose('6', 0.117, zf[2], 6, 0); prises.tete5 = c.devant; prises.boucle5 = c.derriere; }
  { const c = pose('7', 0.067, 0.437, 8, 0, undefined, [0, 0, -1]); /* derrière la rangée, comme au dessin : sa sortie longe les gros coudes par l'arrière */ prises.boucle6 = c.derriere; p('9', ori(capuchon(D[8]), avance(c.devant.p, [0, 1, 0], -0.001), [0, 1, 0]), [0, 0.1, 0]); }
  // support du raccord tournant : tube, voile plié, nervure, pied
  const xs = 0.372, ya = yb + 0.236, z0 = 0.44, z1 = 0.54, xf = 0.325, yf = rampe(xf), T2 = [];
  T2.push(bague(0.037, 0.0298, z0, z1, R, 'z', [xs, ya, 0], e ? 18 : 36), T(G(ty(rr(0.08, 0.09, 0.01, 4, 0, 0), ep, R, { y: ep / 2, trous: [[-0.0211, 0, 0.0068], [0.0211, 0, 0.0068]] })), [xf, yf, 0.49], [0, 0, pente]));
  T2.push(tz([[xf - 0.036, rampe(xf - 0.036) + 0.006], [xf + 0.036, rampe(xf + 0.036) + 0.006], [xs + 0.034, ya - 0.012], [xs - 0.034, ya - 0.012]], ep, R, { z: z1 - 0.012 }), tx([[z1 - 0.018, rampe(xs) + ep], [z1 - 0.018, ya - 0.03], [z0 + 0.01, ya - 0.034], [z0 + 0.03, rampe(xs) + ep]], ep, R, { x: xs }));
  if (!e) T2.push(soud([[xf - 0.034, rampe(xf - 0.034) + ep + 0.001, z1 - 0.019], [xf + 0.034, rampe(xf + 0.034) + ep + 0.001, z1 - 0.019]], 0.006));
  p('2', T2, [0, 0.12, 0]);
  // vers −Z : adaptateur droit JIC 32 ; vers +Z : raccord 2 po, plaque anti-fouet, coude tournant d'air
  p('10', ori(droit32(e, 0.028), [xs, ya, z0 - 0.0005], [0, 0, -1]), [0, 0.12, -0.14]); prises.airTete = prise([xs, ya, z0 - 0.0005 - L32], [0, 0, -1]);
  p('3', ori(antifouet(e), [xs, ya, z1 + 0.0004], [0, 0, 1], [0, 1, 0]), [0, 0.12, 0.12]);
  const zr = z1 + 0.0103;
  p('11', [ori(G(S.lathe([[0.0385, 0], [0.0385, 0.004]], 'zinc', { seg: 6 }), T(S.nut(0.0715, 0.045, 'zinc'), [0, 0.0225, 0]), S.cyl(0.0302, 0.05, 'zinc', { seg: e ? 14 : 28, pos: [0, -0.02, 0] })), [xs, ya, zr], [0, 0, 1])], [0, 0.12, 0.24]);
  // corps tournant : hexagone, fût, dôme, sortie taraudée 2 po dirigée vers le haut et l'arrière
  const zc = zr + 0.045, dirS = [-0.866, 0.5, 0], c0 = [xs, ya, zc + 0.082];
  p('1', [ori(G(S.cyl(0.03, 0.02, 'zinc', { seg: 24, pos: [0, 0, 0] }), T(S.nut(0.078, 0.026, 'zinc'), [0, 0.014, 0]), S.lathe([[0, 0.027], [0.046, 0.027], [0.049, 0.03], [0.049, 0.055], [0.0515, 0.057], [0.0515, 0.112], [0.049, 0.117], [0.045, 0.119], [0.045, 0.121], [0, 0.121]], 'steel', { seg: e ? 22 : 48 })), [xs, ya, zc], [0, 0, 1]), ori(G(S.lathe([[0, 0], [0.04, 0], [0.04, 0.066], [0.038, 0.069], [0.0302, 0.069], [0.0302, 0.05], [0, 0.05]], 'steel', { seg: e ? 20 : 40 })), c0, dirS)], [0, 0.12, 0.4]);
  prises.air = prise(avance(c0, dirS, 0.069), dirS);
  if (!e) p('1.1', [bague(0.04, 0.032, zc + 0.045, zc + 0.05, 'black', 'z', [xs, ya, 0]), bague(0.038, 0.034, zc + 0.095, zc + 0.099, 'rubber', 'z', [xs, ya, 0])], [0.26, 0.12, 0.4]);
  // fourche d'arrêt du raccord tournant de tête (tête 6245)
  if (!sansFourche) p('5', ty(conge([[0.012, -0.156, 0.006], [0.23, -0.156, 0.008], [0.23, -0.11, 0.008], [0.115, -0.11, 0.035], [0.115, 0.002, 0.035], [0.23, 0.002, 0.008], [0.23, 0.054, 0.008], [0.012, 0.054, 0.006]], 0, 6), ep, R, { y: 0.095 + ep / 2 + 0.0002, bevel: e ? 0 : 0.0008, trous: [[0.036, -0.12, 0.0068], [0.036, 0.02, 0.0068]] }), [0, 0.16, 0]);
  // boulonnerie
  let k = 0;
  const v13 = (q, dir, L, ecl) => { const b = boulon(q, dir, 0.0127, 0.0445, { e }); p('13', b.vis, ecl.map((c) => c * 1.5), k); p('16', b.rond, ecl.map((c) => c * 1.3), k); const f = avance(q, dir, L); p('16', rondelle(f, dir, 0.0127, e), [0, -0.1, 0], 1); p('18', ecrou(avance(f, dir, 0.0025), dir, 0.0127), [0, -0.14, 0], k); k++; };
  if (!sansFourche) { v13([0.036, 0.1045, -0.12], [0, -1, 0], 0.019, [0, 0.16, 0]); v13([0.036, 0.1045, 0.02], [0, -1, 0], 0.019, [0, 0.16, 0]); }
  for (const x of [-0.0211, 0.0211]) v13([xf + x * Math.cos(pente) + nR[0] * ep, yf + x * Math.sin(pente) + nR[1] * ep, 0.49], nR.map((v) => -v), 0.019, [0, 0.16, 0]);
  [0.553, 0.36].forEach((z, i) => { const b = boulon([0.05, yb + 0.014, z], [-1, 0, 0], 0.0127, 0.0318, { e, jeu: 0.0095 }); p('12', b.vis, [0.16, 0, 0], i); p('19', T(S.nut(0.019, 0.008, 'zinc', { axis: 'x' }), [0.0545, yb + 0.014, z]), [0.09, 0, 0], i); p('15', rondelle([0.0585, yb + 0.014, z], [1, 0, 0], 0.0127, e), [0.12, 0, 0], i); });
  [[0.117, 0.023], [0.117, -0.023], [-0.117, 0.023], [-0.117, -0.023]].forEach(([z, y], i) => { const b = boulon([ep, y, z], [-1, 0, 0], 0.01905, 0.0445, { e, rond: 0.003 }); p('14', b.vis, [0.22, 0, 0], i); p('17', b.rond, [0.17, 0, 0], i); });
  return { view: { dir: [1, 0.6, -0.8], prises } };
}

// ---------------------------------------------------------------- boucle de boyaux, côté mât (P156)
/** Origine : axe du stinger droit, hauteur des vis du chapeau du support P122. La goulotte est devant (+X), l'émerillon d'air dehors (+Z). */
export const B156 = { tube: [0.026, 0.209], yt: 0.054, xg: 0.128, zg: 0.039, ys: 0.0405, trous: [[0.2, 0.091], [0.2, 0.066]] };
export function P156(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), { xg, zg, ys } = B156, n = e ? 14 : 30, o = [], ep = 0.0095, b = e ? 0 : 0.001, prises = {};
  const [xt, zt] = B156.tube, yt = B156.yt, hz = 0.1355, xc = xg + 0.024;
  // ---- 6 support : plaque de fixation, plaque de dos, tablette, blocs de câble, bras et manchon de 2 po
  o.push(tz(conge([[-0.11, -0.045], [xg, -0.045], [xg, 0.045], [-0.11, 0.045]], 0.016, 4), 0.012, R, { z: 0.0835, bevel: b, trous: [[-0.0755, 0, 0.0085], [0.0755, 0, 0.0085]] }));
  o.push(tx(conge([[zg - hz, -0.05], [zg + hz, -0.05], [zg + hz, 0.05 + ys], [zg - hz, 0.05 + ys]], 0.018, 4), 0.012, R, { x: xg - 0.006, bevel: b, trous: [[zg + 0.0815, ys + 0.03, 0.0145], [zg + 0.0345, ys + 0.03, 0.0145]] }));
  const zz = [0.0815, 0.0345, -0.0015, -0.037, -0.082].map((z) => zg + z);
  o.push(ty(conge([[xg, zg - hz], [xg + 0.048, zg - hz], [xg + 0.048, zg - 0.04], [xg + 0.097, zg - 0.04, 0.01], [xg + 0.097, zg + 0.07, 0.01], [xg + 0.048, zg + 0.07, 0.008], [xg + 0.048, zg + hz], [xg, zg + hz]], 0, 4), ep, R, { y: ys - ep / 2, bevel: b, trous: [...zz.map((z, i) => [xc, z, i === 2 ? 0.0075 : 0.0138]), [xg + 0.05, zg - 0.037 + 0.02, 0.0098], ...[[0.2, 0.091], [0.2, 0.066]].map(([x, z]) => [x, z, 0.0052]), ...[-1, 1].map((s) => [xc, zg + s * 0.12, 0.0068])] }));
  for (const s of [-1, 1]) o.push(ty([[xg + 0.001, zg + s * 0.12 - 0.0145], [xg + 0.047, zg + s * 0.12 - 0.0145], [xg + 0.047, zg + s * 0.12 + 0.0145], [xg + 0.001, zg + s * 0.12 + 0.0145]], 0.026, R, { y: ys - ep - 0.013, trous: [[xc, zg + s * 0.12, 0.0068]] }));
  o.push(bague(0.0368, 0.0298, yt - 0.1, yt, R, 'y', [xt, 0, zt], n));
  o.push(tx([[0.0895, -0.044], [zt - 0.032, -0.044], [zt - 0.032, yt - 0.012], [0.0895, 0.03]], ep, R, { x: xt - 0.012 }), bloc(xt + 0.03, xg - 0.004, -0.02, -0.0105, zt - 0.03, zt + 0.012, R, 0.001), ty([[xt + 0.034, zt - 0.02], [xg - 0.001, zg + hz - 0.05], [xg - 0.001, zg + hz], [xt + 0.03, zt + 0.02]], ep, R, { y: 0.014 }));
  if (!e) o.push(soud([[xg - 0.0125, -0.04, 0.0895], [xg - 0.0125, 0.04, 0.0895]], 0.008), soud([[xg + 0.001, ys + 0.001, zg - hz + 0.01], [xg + 0.001, ys + 0.001, zg + hz - 0.01]], 0.006), soud([[xt - 0.006, -0.04, zt - 0.0365], [xt - 0.006, yt - 0.015, zt - 0.0365]], 0.006));
  p('6', o, [0, 0, 0]);
  // ---- 5 goulotte de protection : tôle à bords pliés, haut rabattu vers l'avant en fuseau
  const w = 0.122, yb = ys + 0.014, yh = 1.09, g = [], tg = 0.003;
  g.push(tx(conge([[zg - w, yb], [zg + w, yb], [zg + w, yh], [zg - w, yh]], 0.0, 2).map(([z, y], i) => [z, y]), tg, R, { x: xg + 0.0017, trous: [...[-0.035, 0.035].flatMap((z) => [0.943, 0.965, 0.9].map((y) => [zg + z, y, 0.0052])), [zg + 0.0815, ys + 0.03, 0.0145], [zg + 0.0345, ys + 0.03, 0.0145]] }));
  for (const s of [-1, 1]) g.push(bloc(xg - 0.018, xg + 0.003, yb + 0.035, yh, zg + s * w - tg / 2, zg + s * w + tg / 2, R, 0.0006));
  { const L = Math.hypot(0.062, 0.285), a = Math.atan2(0.062, 0.285), f = tx([[-w, 0], [w, 0], [0.082, L], [-0.082, L]], tg, R); g.push(P(f, [xg + 0.0017, yh, zg], [0, 0, -a])); for (const s of [-1, 1]) g.push(P(tx([[s * w, 0], [s * 0.082, L], [s * 0.082 , L]], tg, R), [xg, yh, zg], [0, 0, -a]), (() => { const c = P(bloc(-0.016, 0.001, 0, Math.hypot(L, w - 0.082), -tg / 2, tg / 2, R, 0.0006), null, [-s * Math.atan2(w - 0.082, L), 0, 0]); return P(c, [xg + 0.0017, yh, zg + s * w], [0, 0, -a]); })()); }
  // rabat par-dessus la bride du haut : les boyaux passent dessous, jamais au travers
  { const b = Math.atan2(0.037, 0.112); g.push(P(bloc(0, Math.hypot(0.112, 0.037) + 0.001, 0, tg, zg - 0.082, zg + 0.082, R, 0.0006), [xg + 0.062, yh + 0.2845, 0], [0, 0, b]), bloc(xg + 0.173, xg + 0.207, yh + 0.3215, yh + 0.3245, zg - 0.082, zg + 0.082, R, 0.0006)); }
  p('5', g, [-0.0, 0, 0]);
  // ---- 3 bride haute : bras plat et plaque, sur les vis du support P118
  const yk = 0.978;
  p('3', [tz(conge([[-0.11, yk - 0.035], [xg - 0.014, yk - 0.035], [xg - 0.014, yk + 0.035], [-0.11, yk + 0.035]], 0.004, 2), 0.0095, R, { z: 0.0823, trous: [[-0.0755, yk, 0.0085], [0.0755, yk, 0.0085]] }), tx(conge([[zg - 0.075, yk - 0.075], [zg + 0.075, yk - 0.075], [zg + 0.075, yk + 0.045], [zg - 0.075, yk + 0.045]], 0.004, 3), 0.0095, R, { x: xg - 0.0095, trous: [[zg - 0.035, yk - 0.035, 0.005], [zg + 0.035, yk - 0.035, 0.005]] }), ...(e ? [] : [soud([[xg - 0.0145, yk - 0.03, 0.088], [xg - 0.0145, yk + 0.03, 0.088]], 0.007)])], [-0.2, 0, 0.1]);
  let k = 0;
  for (const s of [-1, 1]) { const b1 = boulon([xg + 0.0034, yk - 0.035, zg + s * 0.035], [-1, 0, 0], 0.0095, 0.0254, { e, rond: 0.0016 }); p('16', b1.vis, [0.2, 0, 0], k); p('21', b1.rond, [0.15, 0, 0], k++); }
  for (const s of [-1, 1]) { const b1 = boulon([xg - 0.012, yb + 0.012 - 0.0, zg - 0.045 + s * 0.05], [1, 0, 0], 0.0095, 0.0254, { e, rond: 0.0016 }); p('16', b1.vis, [-0.16, 0, 0], k); p('21', b1.rond, [-0.12, 0, 0], k++); }
  // 18, 20 : quatre longues vis qui remplacent celles des chapeaux
  k = 0; for (const y of [yk, 0]) for (const s of [-1, 1]) { const b1 = boulon([s * 0.0755, y, y ? 0.0871 : 0.0895], [0, 0, -1], 0.0159, 0.1143, { e }); p('18', b1.vis, [0, 0, 0.3], k); p('20', b1.rond, [0, 0, 0.24], k++); }
  // ---- 7 brides de boyaux : deux demi-barres percées, vis
  const bride = (cx, cy, sens) => { // sens 'v' : boyaux verticaux (percés selon Y) ; 'h' : boyaux selon X
    const L = 0.29, q = [], tr = [[-0.12, 0.0067], [-0.0815, 0.0156], [-0.045, 0.0156], [-0.0145, 0.0116], [0.0145, 0.0096], [0.05, 0.0156], [0.086, 0.0156], [0.12, 0.0067]]; // trous au diamètre des boyaux de P058 (plus petits, ils les repoussaient hors de la bride)
    for (const s of [-1, 1]) { const c = [[-L / 2, 0.0004], [-L / 2, 0.021], [L / 2, 0.021], [L / 2, 0.0004]]; for (const [z, r] of tr.slice().reverse()) for (let i = 0; i <= (e ? 4 : 10); i++) { const t = (i / (e ? 4 : 10)) * PI; c.push([z + Math.cos(t) * r, 0.0004 + Math.sin(t) * r]); }
      q.push(ty(c.map(([z, x]) => [s * x, z]), 0.032, 'plastic', { y: 0, bevel: e ? 0 : 0.0008 })); }
    for (const z of [-0.138, -0.1, -0.03, 0.03, 0.1, 0.138]) q.push(ori(G(hexa(0.0088, 0.0045), S.cyl(0.0058, 0.0012, 'zinc', { seg: 12 })), [0.021, 0, z], [1, 0, 0]));
    const h = G(q); if (sens === 'h') h.rotation.z = PI / 2; const f = G(h); f.position.set(cx, cy, zg); return f;
  };
  p('7', bride(xg + 0.0245, ys + 0.55, 'v'), [0.12, 0, 0]); p('7', bride(xg + 0.0245, ys + 0.986, 'v'), [0.12, 0, 0], 1); p('7', bride(xg + 0.19, yh + 0.3, 'h'), [0.06, 0.16, 0], 2);
  // ---- 1 câbles anti-fouet de 96 po
  const xs = xg + 0.0245;
  [-1, 1].forEach((s, i) => { const z = zg + s * 0.12; const yc = yh + 0.3, x3 = xg + 0.19;
    p('1', [cable([[xs, ys - 0.045, z], [xs, ys + 0.2, z], [xs, ys + 0.6, z], [xs, yh - 0.05, z], [xs + 0.004, yh + 0.09, z], [xs + 0.0365, yh + 0.18, z], [xs + 0.075, yc - 0.038, z], [x3, yc, z], [x3 + 0.075, yc - 0.022, z], [x3 + 0.14, yc - 0.088, z], [x3 + 0.178, yc - 0.18, z], [x3 + 0.19, yc - 0.27, z], [x3 + 0.19, yc - 0.4, z], [x3 + 0.19, yc - 0.6, z]], 0.00635, e), bague(0.0068, 0.004, yc - 0.606, yc - 0.595, 'galva', 'y', [x3 + 0.19, 0, z], 12)], [0.1 + 0.05 * i, 0.25, 0], i);
    const b1 = boulon([xg + 0.047, ys - 0.0225, z], [-1, 0, 0], 0.0127, 0.0318, { e, jeu: 0.0095 }); p('17', b1.vis, [0.16, 0, 0], i); p('22', T(S.nut(0.019, 0.008, 'zinc', { axis: 'x' }), [xg + 0.0515, ys - 0.0225, z]), [0.09, 0, 0], i); p('19', rondelle([xg + 0.0556, ys - 0.0225, z], [1, 0, 0], 0.0127, e), [0.12, 0, 0], i);
  });
  // ---- raccords de cloison : vers le haut (boucle) et vers le bas (faisceau du porteur)
  [0, 1, 3, 4].forEach((i, j) => { const c = cloison([xc, ys, zz[i]], [0, 1, 0], 12, ep, { e }); p('10', c.o, [0, 0.0, 0], j); prises[`bas${j + 1}`] = c.derriere;
    if (j < 2) { // té tournant en ligne, puis coude dont la branche traverse la goulotte
      const d = D[12], q = c.devant.p.toArray(); q[1] -= 0.002;
      p('13', ori(G(ecrouT(d, e), T(S.nut(d * 1.12, d * 1.5, 'zinc'), [0, d * 1.75, 0]), T(male(d, e), [0, d * 2.5, 0]), ori(G(S.cyl(d * 0.45, d * 0.55, 'zinc', { seg: e ? 10 : 18, pos: [0, d * 0.5, 0] }), T(male(d, e), [0, d * 0.62, 0])), [0, d * 1.75, 0], [1, 0, 0])), q, [0, 1, 0], [-1, 0, 0]), [0, 0.12, 0], j);
      prises[`boucle${j + 1}`] = prise([q[0], q[1] + d * 2.75, q[2]], [0, 1, 0]);
      const qb = [q[0] - d * 0.87, q[1] + d * 1.75, q[2]], ct = coude(qb, [-1, 0, 0], j ? [0, 0, -1] : [0, 1, 0], 12, { e, L: 0.75 });
      p('12', ct.o, [-0.18, 0.12, 0], j); prises[`derive${j + 1}`] = ct.q;
    } else prises[`boucle${j + 1}`] = c.devant; });
  { const c = cloison([xc, ys, zz[2]], [0, 1, 0], 6, ep, { e }); p('8', c.o, [0, 0.0, 0]); prises.boucle5 = c.devant; prises.bas5 = c.derriere; }
  { const c = cloison([xg + 0.05, ys, zg - 0.017], [0, 1, 0], 8, ep, { e }); p('9', c.o, [0, 0, 0]); prises.boucle6 = c.devant; p('11', ori(capuchon(D[8]), avance(c.derriere.p, [0, -1, 0], -0.001), [0, -1, 0]), [0, -0.1, 0]); }
  // ---- colonne d'air : 14, 4, manchon, 15, 2, 4, 14
  const col = (r, y, up, ecl, kk) => p(r, ori(r === '4' ? antifouet(e) : droit32(e), [xt, y, zt], [0, up, 0], [-0.55, 0, 0.83]), ecl, kk);
  col('4', yt + 0.0003, 1, [0, 0.12, 0], 0); col('14', yt + 0.0102, 1, [0, 0.24, 0], 0); prises.airHaut = prise([xt, yt + 0.0102 + L32, zt], [0, 1, 0]);
  p('15', bague(0.0301, 0.024, yt - 0.128, yt - 0.075, 'steel', 'y', [xt, 0, zt], n), [0, -0.1, 0]);
  const y2 = yt - 0.105, l2 = 0.108;
  p('2', [bague(0.0372, 0.0302, y2 - 0.018, y2, 'zinc', 'y', [xt, 0, zt], n), bague(0.036, 0.0302, y2 - 0.0195, y2 - 0.018, 'black', 'y', [xt, 0, zt], n), bague(0.0372, 0.0302, y2 - l2 + 0.018, y2 - 0.0195, 'zinc', 'y', [xt, 0, zt], n), bague(0.0372, 0.0302, y2 - l2, y2 - l2 + 0.018, 'zinc', 'y', [xt, 0, zt], n), ...(e ? [] : [0, 90, 180, 270].flatMap((a) => [y2 - 0.009, y2 - l2 + 0.009].map((y) => P(bloc(0.0362, 0.0376, y - 0.007, y + 0.007, -0.011, 0.011, 'steel', 0.0004), [xt, 0, zt], [0, rad(a + 20), 0]))))], [0, -0.22, 0]);
  col('4', y2 - l2 - 0.0098, 1, [0, -0.32, 0], 1); col('14', y2 - l2 - 0.0102, -1, [0, -0.42, 0], 1); prises.airBas = prise([xt, y2 - l2 - 0.0102 - L32, zt], [0, -1, 0]);
  return { view: { dir: [1, 0.45, 1], prises } };
}

// ---------------------------------------------------------------- arrêt d'urgence à câble (P154)
/** Origine : axe du stinger, mi-hauteur du collier ; bras vers +X, câble vertical à x = 0,281 jusqu'à l'interrupteur (ici relevé de la vue d'installation). */
export function P154(api, { ensemble: e = false, pied = 0.8655 } = {}) {
  alleger(e); const p = poseur(api), xh = 0.281, ya = -0.0275, n = e ? 10 : 20, prises = {};
  p('1', [P(collier4({ e }), [0, 0, 0], [0, PI / 2, 0]), P(ecrousCollier(LC + 0.0065), [0, 0, 0], [0, PI / 2, 0])], [-0.12, 0, 0]);
  // bras : aile montante, plaque en triangle, nervure
  const xf = LC + 0.0032;
  p('6', [tx(conge([[-0.07, ya], [0.07, ya], [0.07, 0.013], [-0.07, 0.013]], 0.005, 3), 0.0063, R, { x: xf, trous: [[-0.057, 0, 0.0055], [0.057, 0, 0.0055]] }), ty(conge([[xf - 0.003, -0.05], [xh - 0.008, -0.022, 0.012], [xh + 0.022, -0.013, 0.012], [xh + 0.022, 0.013, 0.012], [xh - 0.008, 0.022, 0.012], [xf - 0.003, 0.05]], 0, 5), 0.0063, R, { y: ya - 0.0032, trous: [[xh, 0, 0.0053]], bevel: e ? 0 : 0.0006 }), tz([[xf + 0.003, ya], [xf + 0.125, ya], [xf + 0.125, ya + 0.006], [xf + 0.003, 0.01]], 0.0063, R, { z: 0 }), ...(e ? [] : [soud([[xf + 0.004, ya + 0.001, -0.045], [xf + 0.004, ya + 0.001, 0.045]], 0.005)])], [0, 0, 0]);
  // 5 crochet en J ; 4 ressort à boucles d'étirement ; 7 câble ; 3 serre-câbles ; 2 interrupteur ; 8 équerre
  const y5 = ya + 0.075, yr0 = y5 + 0.013, yr1 = yr0 + 0.075;
  p('5', [tuyau([[xh, ya - 0.02, 0], [xh, y5 - 0.012, 0], [xh, y5 + 0.004, 0.002], [xh + 0.004, y5 + 0.013, 0.012], [xh + 0.004, y5 + 0.002, 0.026], [xh + 0.004, y5 + 0.012, 0.036]], 0.0045, 'zinc', { rc: 0.008, radial: e ? 7 : 12 }), T(S.nut(0.0143, 0.008, 'zinc'), [xh, ya + 0.0042, 0]), T(S.nut(0.0143, 0.008, 'zinc'), [xh, ya - 0.0108, 0])], [0.05, -0.08, 0]);
  const zr = 0, bo = (y0, y1, w) => tuyau([[xh - 0.002, y0, zr - w], [xh - 0.002, y1 - w * 0.3, zr - w], [xh - 0.002, y1, zr], [xh - 0.002, y1 - w * 0.3, zr + w], [xh - 0.002, y0, zr + w], [xh - 0.002, y0 - w * 0.4, zr], [xh - 0.002, y0, zr - w]], 0.0017, 'galva', { rc: 0.007, radial: e ? 5 : 8 });
  p('4', [S.spring(0.0098, 0.0017, yr1 - yr0, e ? 8 : 15, 'galva', { pos: [xh, (yr0 + yr1) / 2, zr], perTurn: e ? 8 : 18, radial: e ? 4 : 7 }), bo(y5 + 0.004, yr1 + 0.05, 0.0062), bo(yr0 + 0.006, yr1 + 0.036, 0.0045)], [0.07, 0, 0]);
  const yc0 = yr1 + 0.046, yI = pied + 0.1095, yb = yI - 0.1025, yRing = yb - 0.06, z = zr;
  const y1 = yRing - 0.0045;
  p('7', [cable([[xh, yc0, z], [xh, yc0 + 0.05, z], [xh, (yc0 + y1) / 2, z], [xh, y1 - 0.05, z], [xh, y1, z]], 0.0016, true), cable([[xh, yc0, z], [xh + 0.0058, yc0 + 0.006, z], [xh + 0.0062, yc0 + 0.022, z], [xh + 0.0034, yc0 + 0.045, z], [xh + 0.0034, yc0 + 0.1, z]], 0.0016, true), cable([[xh, y1, z], [xh + 0.0058, y1 - 0.006, z], [xh + 0.0062, y1 - 0.022, z], [xh + 0.0034, y1 - 0.045, z], [xh + 0.0034, y1 - 0.1, z]], 0.0016, true)], [0.14, 0, 0]);
  [yc0 + 0.052, yc0 + 0.078, y1 - 0.078, y1 - 0.052].forEach((y, i) => p('3', [bloc(xh - 0.0045, xh + 0.0075, y - 0.0045, y + 0.0045, z - 0.006, z - 0.0005, 'galva', 0.001), tuyau([[xh - 0.0033, y, z - 0.011], [xh - 0.0033, y, z + 0.0038], [xh + 0.0065, y, z + 0.0038], [xh + 0.0065, y, z - 0.011]], 0.0015, 'galva', { rc: 0.003, radial: 6 }), ...[-0.0033, 0.0065].map((d) => T(S.nut(0.0055, 0.003, 'galva', { axis: 'z' }), [xh + d, y, z - 0.0078]))], [0.2, 0, 0], i));
  // interrupteur : boîtier en alliage, couvercle vissé, tête, bouton de réarmement, soufflet, anneau
  // couvercle vers +X, équerre vers le stinger : bâtis selon Z puis tournés d'un quart de tour autour du câble
  const quart = (o) => { const g = P(G(o), [-xh, 0, -z]); const h = G(g); h.rotation.y = PI / 2; h.position.set(xh, 0, z); return h; };
  const zi = z, x0 = xh - 0.024, x1 = xh + 0.024;
  p('2', quart([bloc(x0, x1, yb + 0.024, yI, zi - 0.02, zi + 0.019, 'castAlu', 0.005), bloc(x0 + 0.003, x1 - 0.003, yb + 0.028, yI - 0.004, zi + 0.019, zi + 0.0235, 'safety', 0.002), bloc(x0 + 0.008, x1 - 0.008, yb + 0.036, yI - 0.013, zi + 0.0235, zi + 0.0243, 'black', 0.0005), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => S.cyl(0.0028, 0.002, 'zinc', { axis: 'z', seg: 12, pos: [xh + a * 0.0175, yb + 0.0645 + b * 0.031, zi + 0.0242] })), bloc(xh - 0.019, xh + 0.019, yb, yb + 0.024, zi - 0.018, zi + 0.018, 'castAlu', 0.004), S.lathe([[0.0062, 0], [0.0062, 0.01], [0.0088, 0.011], [0.0088, 0.02], [0.0075, 0.022], [0, 0.022]], 'plastic', { axis: 'z', seg: n, pos: [xh, yb + 0.012, zi + 0.018] }), S.lathe([[0, -0.036], [0.0052, -0.036], [0.0062, -0.033], [0.0055, -0.03], [0.0078, -0.027], [0.0068, -0.023], [0.0096, -0.02], [0.0085, -0.015], [0.0118, -0.012], [0.0105, -0.006], [0.014, 0]], 'rubber', { seg: n, pos: [xh, yb, zi] }), S.cyl(0.0035, 0.014, 'zinc', { seg: 12, pos: [xh, yb - 0.04, zi] }), S.torus(0.0088, 0.0024, 'zinc', { axis: 'x', pos: [xh, yRing + 0.002, zi] }), S.cyl(0.0085, 0.0012, 'black', { seg: 16, pos: [xh, yI + 0.0004, zi] })]), [0.14, 0.05, 0]);
  prises.cable = prise([xh, yI + 0.001, zi], [0, 1, 0]);
  const zq = zi - 0.0232; // tôle pliée : dos contre le boîtier, pied à plat vissé sur la tablette de P156
  p('8', quart([T(S.extrude(pliage([[0, 0], [0, yI + 0.004 - (yb - 0.004)]], 0.006, 0.004), 0.05, R), [xh, yb - 0.004, zq], [0, PI / 2, 0]), bloc(xh - 0.025, xh + 0.025, yb - 0.007, yb - 0.001, zq - 0.05, zq + 0.003, R, 0.002)]), [-0.1, 0.05, 0]);
  [-1, 1].forEach((s, i) => { const q = [xh + s * 0.0125, yb - 0.001, zq - 0.032], b = boulon(q, [0, -1, 0], 0.0095, 0.0381, { e, rond: 0.0016 }); p('9', quart(b.vis), [-0.1, 0.15, 0], i); p('10', quart(b.rond), [-0.1, 0.11, 0], i); p('10', quart(rondelle([q[0], q[1] - 0.016, q[2]], [0, -1, 0], 0.0095, e, 0.0016)), [-0.1, -0.02, 0], 1); p('11', quart(ecrou([q[0], q[1] - 0.0176, q[2]], [0, -1, 0], 0.0095)), [-0.1, -0.05, 0], i); });
  return { view: { dir: [0.5, 0.35, 1], prises } };
}

// ---------------------------------------------------------------- raccords rapides (P160, P162, P096, P390)
/** Origine : au sol sous le milieu des deux paires ; axes verticaux, embouts accouplables face à face, bouchons au bout de leur lanière. */
export function rapides(k, refs) {
  return (api, { ensemble: e = false, accouple = false } = {}) => {
    alleger(e); const p = poseur(api), n = e ? 14 : 36, prises = {}, f = k; // f : grosseur (1 = 1/4 po ; 1,16 = 3/8 po)
    const [cache, bouchon, malR, femR] = refs;
    const mal = () => G(T(S.nut(0.0205 * f, 0.0125 * f, 'zinc'), [0, 0.0062 * f, 0]), S.lathe([[0.0098 * f, 0.0125 * f], [0.0098 * f, 0.0175 * f], [0.0085 * f, 0.0185 * f], [0.0085 * f, 0.0205 * f], [0.0095 * f, 0.0215 * f], [0.0095 * f, 0.024 * f], [0.0071 * f, 0.0262 * f], [0.0071 * f, 0.0292 * f], [0.0078 * f, 0.031 * f], [0.0078 * f, 0.043 * f], [0.0066 * f, 0.0458 * f], [0.0036 * f, 0.0462 * f], [0.003 * f, 0.0482 * f], [0.0014 * f, 0.0502 * f], [0, 0.0504 * f]], 'zinc', { seg: n }), S.cyl(0.0068 * f, 0.0006, 'black', { seg: 18, pos: [0, -0.0002, 0] }), bague(0.0091 * f, 0.0068 * f, -0.0007, 0.001, 'zinc', 'y', [0, 0, 0], 20));
    const fem = () => { const r = 0.0131 * f, q = [T(S.nut(0.0222 * f, 0.0145 * f, 'zinc'), [0, 0.0072 * f, 0]), S.cyl(0.0068 * f, 0.0006, 'black', { seg: 18, pos: [0, -0.0002, 0] }), bague(0.0098 * f, 0.0068 * f, -0.0007, 0.001, 'zinc', 'y', [0, 0, 0], 20)];
      q.push(S.lathe([[0.0112 * f, 0.0145 * f], [0.0112 * f, 0.031 * f], [r * 0.95, 0.033 * f], [r, 0.0345 * f], [r, 0.04 * f], [r * 0.93, 0.041 * f], [r * 0.93, 0.043 * f], [r * 1.05, 0.044 * f], [r * 1.05, 0.05 * f], [r * 0.95, 0.051 * f], [r * 0.95, 0.053 * f], [r * 1.05, 0.054 * f], [r * 1.05, 0.061 * f], [r * 1.0, 0.0625 * f], [0.0098 * f, 0.0625 * f], [0.0081 * f, 0.0605 * f], [0.0081 * f, 0.047 * f], [0, 0.047 * f]], 'zinc', { seg: n }), S.cyl(0.0079 * f, 0.0005, 'black', { seg: 20, pos: [0, 0.0475 * f, 0] }), S.lathe([[0.003 * f, 0.047 * f], [0.002 * f, 0.053 * f], [0, 0.054 * f]], 'brass', { seg: 14 }));
      if (!e) for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; q.push(S.ball(0.0017 * f, 'chrome', { pos: [Math.cos(a) * 0.0081 * f, 0.0572 * f, Math.sin(a) * 0.0081 * f] })); } return G(q); };
    // lanière moulée : anneau autour du raccord, bande, capuchon ou bouchon au bout
    const M = 'rubber', L = 0.1125 * f;
    const lan = (ri, y, cap, sens, yFin) => { const h = 0.0032 * f, ro = ri + 0.0024 * f, x1 = sens * L, o = [bague(ro, ri, y, y + h, M, 'y', [0, 0, 0], n), bloc(Math.min(sens * ro * 0.95, x1 - sens * 0.012 * f), Math.max(sens * ro * 0.95, x1 - sens * 0.012 * f), y, y + h * 0.8, -0.0032 * f, 0.0032 * f, M, 0.0008), bloc(-sens * ro - 0.0025, -sens * ro + 0.0025, y, y + h, -0.004 * f, 0.004 * f, M, 0.001)];
      const c = cap === 'cache' ? S.lathe([[0.0142 * f, 0], [0.0145 * f, 0.001], [0.0145 * f, 0.0035 * f], [0.0108 * f, 0.0045 * f], [0.0105 * f, 0.0295 * f], [0.01 * f, 0.03 * f], [0.0081 * f, 0.03 * f], [0.0081 * f, 0.004 * f], [0, 0.004 * f]], M, { seg: n }) : S.lathe([[0, 0], [0.0145 * f, 0], [0.0145 * f, 0.0048 * f], [0.0082 * f, 0.0058 * f], [0.0078 * f, 0.0095 * f], [0.0062 * f, 0.0105 * f], [0.0062 * f, 0.0125 * f], [0.0078 * f, 0.0135 * f], [0.0078 * f, 0.0165 * f], [0.007 * f, 0.0175 * f], [0, 0.0175 * f]], M, { seg: n });
      o.push(yFin ? T(c, [x1, y + h, 0], [PI, 0, 0]) : T(c, [x1, y, 0])); return G(o); };
    // Paire de gauche : femelle en haut, mâle en bas ; paire de droite : l'inverse
    const xa = -0.038 * f, zb = (accouple ? 0 : 0.05) * f, H1 = (accouple ? 0.03 : 0.09) * f, H2 = accouple ? 0.0423 * f : H1; // accouple : paires emboîtées, posées en ligne
    const poseT = (o, x, y, z, rot) => P(o, [x, y, z], rot);
    p(malR, poseT(mal(), xa, 0.001, zb), [0, -0.0, 0]); p(cache, poseT(lan(0.0096 * f, 0.0135 * f, 'cache', -1), xa, 0.001, zb), [-0.02, -0.0, 0]);
    p(femR, poseT(fem(), xa, H1 + 0.0625 * f, zb, [PI, 0, 0]), [0, 0.05, 0]); p(bouchon, poseT(lan(0.0114 * f, -0.0195 * f - 0.0, 'bouchon', -1, true), xa, H1 + 0.0625 * f, zb), [-0.02, 0.05, 0]);
    p(femR, poseT(fem(), -xa, 0.001, -zb), [0, 0, 0], 1); p(bouchon, poseT(lan(0.0114 * f, 0.0155 * f, 'bouchon', 1), -xa, 0.001, -zb), [0.02, 0, 0], 1);
    p(malR, poseT(mal(), -xa, H2 + 0.0502 * f, -zb, [PI, 0, 0]), [0, 0.05, 0], 1); p(cache, poseT(lan(0.0096 * f, -0.017 * f, 'cache', 1, true), -xa, H2 + 0.0502 * f, -zb), [0.02, 0.05, 0], 1);
    prises.male1 = prise([xa, 0, zb], [0, -1, 0]); prises.femelle1 = prise([xa, H1 + 0.0635 * f, zb], [0, 1, 0]); prises.femelle2 = prise([-xa, 0, -zb], [0, -1, 0]); prises.male2 = prise([-xa, H2 + 0.0512 * f, -zb], [0, 1, 0]);
    return { view: { dir: [0.7, 0.75, 1], prises } };
  };
}
