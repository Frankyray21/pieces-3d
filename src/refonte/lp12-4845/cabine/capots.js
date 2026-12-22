// P047 « Shrouding Installation » 628-2646 : capot moteur 16, garde-boue 1 et 2, capot de transmission 17 et ses deux panneaux
// 3 et 4, relevés sur la page 22 (vue iso, coupe B-B et élévation ; échelles : 1,397 mm/px à l'élévation, 1,07 à la coupe).
import { bloc, S, G, T, P, C, PI, conge, rr, arc, pliage, tuyau, fondre, geoDe, THREE } from '../commun.js';
import { serie, boulonGeo, rondelleGeo, ecrouGeo, cintre, ruban, attache, cordon, tx, ty, tz } from './petit.js';

const e = 0.006, R = () => C.rouge;
// Capot moteur : ligne moyenne de la coupe, côté z > 0 : dessus (yh), genou haut (zh), genou bas (zb, yb).
const M = { x0: -2.615, yh: 1.979, zh: 0.41, zb: 0.545, yb: 1.312, xh: -1.243, xb: -1.309 };
const DZ = M.zb - M.zh, DY = M.yh - M.yb, LJ = Math.hypot(DZ, DY), ANG = Math.atan2(DZ, DY);
/** Dessus de tôle du garde-boue (ligne moyenne) au droit de z. */
export const yAile = (z) => 1.306 + (Math.abs(z) - 0.545) * 0.15;
const sDe = (y) => (y - M.yb) / Math.cos(ANG);

function flancMoteur(droit) {
  const a = 0.055, b = LJ - 0.062, xf = (s) => M.xb + (M.xh - M.xb) * (s / LJ), h = sDe(1.867);
  // z < 0 : fenêtre de la prise d'air et lumière oblongue ; z > 0 : une seule grande ouverture (vues des pages 22 et 118).
  const x0 = droit ? -2.01 : -2.22;
  const trous = droit ? [conge([[-2.22, sDe(1.585)], [-2.09, sDe(1.585)], [-2.09, h], [-2.22, h]], 0.062, 8), ...[[-2.085, 1.545], [-2.085, 1.425], [-2.27, 1.47], [-2.27, 1.35]].map(([x, y]) => rr(0.012, 0.034, 0.0055, 3, x, sDe(y)))] : [];
  const av = [[-1.405, h, 0.075], [-1.392, sDe(1.62), 0.05], [-1.352, sDe(1.535), 0.05], [-1.366, sDe(1.42), 0.04], [-1.41, a]];
  const p = conge([[M.x0, a], [x0, a], [x0, h, 0.075], ...av, [xf(a), a], [xf(b), b], [M.x0, b]], 0, 7);
  const g = G(T(tz(p, e, R(), { trous }), [0, 0, 0]));
  return T(g, [0, M.yb, M.zb], [-ANG, 0, 0]);
}
/** Poignée du portillon : fer rond plié sur deux pattes. */
const poignee = () => G(tuyau([[-0.095, 0.003, 0], [-0.095, 0.03, 0], [0, 0.047, 0], [0.095, 0.03, 0], [0.095, 0.003, 0]], 0.0075, C.noir, { rc: 0.014, radial: 12 }), ...[-1, 1].map((s) => T(S.box(0.034, 0.005, 0.034, C.noir), [s * 0.1, 0.0025, 0])), S.boltSet([[-0.11, 0.005, 0.009], [-0.11, 0.005, -0.009], [0.11, 0.005, 0.009], [0.11, 0.005, -0.009]], 0.006, 0.006, 'zinc'));

function capotMoteur() {
  const g = G(), hx = [-2.267, -1.355], hz = [-0.2, 0.3];
  const oblong = [[-2.485, -0.1], [-2.415, -0.1], [-2.485, 0.1], [-2.415, 0.1]].map(([x, z]) => rr(0.036, 0.013, 0.006, 3, x, z));
  const petits = [[-2.2, -0.335, 0.006], [-2.2, -0.275, 0.006], [-1.6, -0.335, 0.006], [-1.6, -0.275, 0.006], [-1.46, -0.3, 0.006],
    rr(0.05, 0.062, 0.022, 5, -2.15, -0.2475), [-2.28, -0.174, 0.0165]];   // passages des deux boyaux du vase d'expansion
  const ouverture = rr(hx[1] - hx[0], hz[1] - hz[0], 0.075, 8, (hx[0] + hx[1]) / 2, (hz[0] + hz[1]) / 2), lb = M.zh - 0.06;
  const ha = 0.062;
  g.add(ty([[M.x0, -lb], [M.xh, -lb], [M.xh, lb], [M.x0, lb]], e, R(), { y: M.yh, trous: [ouverture, ...oblong, ...petits] }));
  const pli = cintre([lb, M.yh], [M.zh, M.yh], [M.zh + Math.sin(ANG) * ha, M.yh - Math.cos(ANG) * ha], 10);
  const bas = (l) => [[M.zb - Math.sin(ANG) * 0.055, M.yb + Math.cos(ANG) * 0.055], ...cintre([M.zb - Math.sin(ANG) * 0.04, M.yb + Math.cos(ANG) * 0.04], [M.zb, M.yb], [M.zb + 0.04, M.yb + 0.006], 6), [M.zb + l, M.yb + l * 0.15]];
  for (const s of [1, -1]) {
    const c = G(ruban(pli, e, M.x0, M.xh - 0.002), flancMoteur(s < 0), ruban(bas(0.11), e, M.x0, s > 0 ? -2.22 : -2.01), ruban(bas(0.11), e, -1.41, M.xb));
    // Console avant : tablette percée (voyant, feu) et son gousset, soudés sur le flanc.
    const zc = 0.448;
    c.add(ty(conge([[-1.345, zc - 0.002], [-1.18, zc + 0.04, 0.02], [-1.17, 0.6, 0.06], [-1.225, 0.652, 0.05], [-1.345, 0.652, 0.02]], 0, 6), e, R(), { y: 1.81, trous: [[-1.235, 0.575, 0.026], [-1.285, 0.545, 0.005], [-1.2, 0.545, 0.005], [-1.235, 0.625, 0.005]] }),
      tx(conge([[zc - 0.004, 1.81], [0.652, 1.81], [0.652, 1.862, 0.03], [zc - 0.022, 1.908]], 0, 5), e, R(), { x: -1.342 }),
      cordon([[-1.33, 1.814, zc + 0.002], [-1.2, 1.814, zc + 0.002]], 0.008, R()));
    // Raidisseur intérieur plié sous le genou (coupe B-B).
    c.add(ruban([[M.zh - 0.03, M.yh - 0.03], [M.zh - 0.065, M.yh - 0.085], [M.zh - 0.1, M.yh - 0.062]], 0.004, M.x0 + 0.02, M.xh - 0.08));
    g.add(P(c, null, null, [1, 1, s]));
  }
  // Fond arrière à grande fenêtre (radiateur) et tablier avant penché, deux ovales.
  const cont = (d, yb) => { const z = (y) => M.zh + (DZ * (M.yh - y)) / DY - d; const c = cintre([lb, M.yh - d], [M.zh - d, M.yh - d], [z(M.yh - ha), M.yh - ha], 7); const o = [...c, [z(1.33), 1.33], [0.505, 1.29], [0.505, yb]]; return [...o, ...o.slice().reverse().map(([a, b]) => [-a, b])]; };
  g.add(tx(cont(0.004, 1.075), e, R(), { x: M.x0 + 0.012, trous: [rr(0.745, 0.745, 0.03, 5, 0, 1.4925), [0, 1.915, 0.012], [0.43, 1.61, 0.012], [-0.425, 1.545, 0.012], [0.43, 1.45, 0.015]] }));
  const inc = Math.atan2(M.xh - M.xb, DY);
  const ov = (s) => conge([[s * 0.2, 1.56], [s * 0.335, 1.56], [s * 0.36, 1.78], [s * 0.225, 1.78]], 0.062, 9);
  g.add(P(tx(cont(0.004, 1.13).map(([a, b]) => [a, b - M.yb]), e, R(), { trous: [ov(1), ov(-1)].map((o) => o.map(([a, b]) => [a, b - M.yb])) }), [M.xb - 0.006, M.yb, 0], [0, 0, -inc]));
  g.add(cordon([[M.xh - 0.004, M.yh - 0.003, -0.34], [M.xh - 0.004, M.yh - 0.003, 0.34]], 0.008, R()));
  // Tablier avant soudé à la coque sur tout son tour : genou et flancs.
  for (const s of [-1, 1]) g.add(cordon(cont(0.001, 1.33).slice(0, 8).map(([z, y]) => [M.xb + ((M.xh - M.xb) * (y - M.yb)) / DY - 0.001, y - 0.001, s * z]), 0.008, R()));
  // Portillon : tôle au ras, charnières du côté z < 0, attaches et poignée du côté z > 0.
  const j = 0.006;
  const xc = (hx[0] + hx[1]) / 2;
  g.add(ty(rr(hx[1] - hx[0] - 2 * j, hz[1] - hz[0] - 2 * j, 0.071, 8, xc, 0.04), e, R(), { y: M.yh }), ty(rr(hx[1] - hx[0] + 0.03, hz[1] - hz[0] + 0.03, 0.085, 6, xc, 0.04), 0.003, C.noir, { y: M.yh - 0.0055, trous: [rr(hx[1] - hx[0] - 0.05, hz[1] - hz[0] - 0.05, 0.06, 6, xc, 0.04)] }));
  for (const x of [-2.09, -1.53]) g.add(T(S.cyl(0.0085, 0.05, R(), { axis: 'x', seg: 14 }), [x - 0.026, M.yh + 0.009, hz[0]]), T(S.cyl(0.0085, 0.05, R(), { axis: 'x', seg: 14 }), [x + 0.026, M.yh + 0.009, hz[0]]), T(S.cyl(0.004, 0.112, 'zinc', { axis: 'x', seg: 10 }), [x, M.yh + 0.009, hz[0]]));
  for (const x of [-2.1, -1.52]) g.add(T(G(attache()), [x, M.yh + 0.003, 0.288], [-PI / 2, 0, 0]));
  g.add(T(poignee(), [xc, M.yh + 0.003, 0.24]));
  return fondre(g);
}

// Lettres « LP12 » découpées dans l'aile (traits de 13 mm, ponts laissés au P).
const trait = (pts) => pliage(pts, 0.0135, 0);
const LETTRES = (() => { const h = 0.087, k = 0.001397; return [
  trait([[0.005, h], [0.005, 0.005], [35 * k, 0.005]]),
  trait([[47 * k + 0.005, 0], [47 * k + 0.005, h - 0.005], [66 * k, h - 0.005], ...arc(66 * k, h - 0.0265, 0.0215, 80, -80, 8), [47 * k + 0.0185, h - 0.048]]),
  trait([[97 * k, h - 0.016], [102 * k + 0.004, h - 0.005], [102 * k + 0.004, 0]]),
  trait([[117 * k, h - 0.026], ...arc(141 * k, h - 0.0275, 0.0225, 165, -35, 10), [118 * k, 0.005], [170 * k, 0.005]]),
]; })();
/** Garde-boue du côté z > 0 (LH) ; miroir : l'autre côté, lettres retournées pour rester lisibles. */
function aile(miroir) {
  const zo = 0.967 - e / 2, zi = 0.508, x0 = -2.556, x1 = -1.285, ys = yAile(zo), g = G(), X = (p) => -1.88 + (p - 606) * 0.001397, Y = (p) => 0.56 + (1134 - p) * 0.001397;
  const arche = [[160, 1225], [160, 1080], [168, 1010], [183, 950], [204, 902], [230, 860], [262, 818], [300, 780], [345, 745], [400, 712], [445, 694], [490, 680], [530, 671], [570, 665], [635, 662], [700, 665], [746, 671], [790, 682], [830, 696], [870, 714], [905, 734], [930, 750], [952, 764], [975, 775], [1000, 779]].map(([a, b]) => [X(a), Y(b)]);
  const lx = X(165), ly = Y(690), W = 170 * 0.001397;
  const lettres = LETTRES.map((l) => l.map(([a, b]) => [lx + (miroir ? W - a : a), ly + b]));
  // Fond noir derrière la découpe : l'intérieur de l'aile est dans l'ombre, les lettres se lisent comme sur le dessin.
  g.add(bloc(lx - 0.012, lx + W + 0.012, ly - 0.01, ly + 0.097, zo - e / 2 - 0.0016, zo - e / 2 - 0.0004, C.noir));
  g.add(tz([...arche, [x1, Y(779)], [x1, 1.3], [x0, 1.3], [x0, Y(1225)]], e, R(), { z: zo, trous: lettres }));
  const haut = [[zo, 1.3], ...cintre([zo, 1.305], [zo, ys], [zo - 0.062, yAile(zo - 0.062)], 10), ...cintre([zi + 0.06, yAile(zi + 0.06)], [zi, yAile(zi)], [zi, yAile(zi) - 0.058], 9), [zi, 1.066]];
  g.add(ruban(haut, e, x0, x1));
  // Sous le pont, le bord intérieur du fond contourne le flanc du cadre (évasé, z = 0,56 à cet endroit).
  const zf = 0.57, fond = (yb) => [[yb < 1 ? zf : zi, yb], [zo - e / 2, yb], [zo - e / 2, 1.3], ...cintre([zo - e / 2, 1.305], [zo - e / 2, ys - e / 2], [zo - 0.062, yAile(zo - 0.062) - e / 2], 6), ...cintre([zi + 0.06, yAile(zi + 0.06) - e / 2], [zi, yAile(zi) - e / 2], [zi, yAile(zi) - 0.058], 5), ...(yb < 1 ? [[zi, 1.066], [zf, 1.066]] : [])];
  g.add(tx(fond(Y(1225)), e, R(), { x: x0 + e / 2, trous: [0.6, 0.655, 0.71].map((z) => [z, 1.21, 0.0055]) }), tx(fond(1.078), e, R(), { x: x1 - e / 2 }));
  // Patte arrière (boulon 18), languette vers la cabine, bord bas du fond.
  g.add(tz(conge([[-2.628, Y(1222), 0.012], [-2.55, Y(1225)], [-2.55, Y(1130)], [-2.585, Y(1160), 0.01], [-2.628, Y(1172), 0.012]], 0, 4), e, R(), { z: zo, trous: [[-2.6, 0.464, 0.0075]] }));
  g.add(P(ty(conge([[-2.655, 0.505], [-2.55, 0.505], [-2.55, 0.7], [-2.6, 0.66, 0.03], [-2.655, 0.64, 0.012]], 0, 5), e, R()), [0, 1.306 - 0.545 * 0.15, 0], [-Math.atan(0.15), 0, 0]));
  g.add(ty([[x0, zf], [x0 + 0.03, zf], [x0 + 0.03, zo], [x0, zo]], e, R(), { y: Y(1225) + e / 2 }));
  g.add(cordon([[x0 + e + 0.002, Y(1220), zo - 0.004], [x0 + e + 0.002, 1.3, zo - 0.004]], 0.007, R()));
  return fondre(miroir ? P(g, null, null, [1, 1, -1]) : g);
}

// Capot de transmission 17 : coupe en arche à faîte léger ; panneaux 3 (z < 0) et 4 (z > 0) posés dessus.
/** Boyaux au travers du capot de transmission, chacun dans son passe-fil : [x, y, côté, rayon du trou], repère propre de P047. */
const PASSAGES_CAPOT = [[-0.75, 1.25, -1, 0.0138], [-0.86, 1.25, 1, 0.0138], [-0.7055, 1.3325, 1, 0.0385], [-0.628, 1.211, 1, 0.0092], [-1.2455, 1.3465, 1, 0.0092]];
const TR = { x0: -1.28, x1: -0.455, z: 0.405, yb: 1.17 };
const moitie = (d = 0) => [[0, 1.552 + d], ...cintre([0.285, 1.518 + d], [TR.z + d, 1.503 + d], [TR.z + d, 1.395], 10)];
function capotTransmission() {
  const m = moitie(), lig = [...m.map(([z, y]) => [-z, y]).reverse(), ...m.slice(1)];
  // Flancs percés des passages de boyaux (passe-fils posés avec les boyaux), dessus d'une seule feuille.
  const g = G(ruban(lig, e, TR.x0, TR.x1), ...[-1, 1].map((s) => tz([[TR.x0, TR.yb], [TR.x1, TR.yb], [TR.x1, 1.395], [TR.x0, 1.395]], e, R(), { z: s * TR.z, trous: PASSAGES_CAPOT.filter((q) => q[2] === s).map(([x, y, , r]) => [x, y, r]) })));
  const passeFils = G(); passeFils.userData.suit = true;   // hors du calcul des tracés : le boyau y passe
  for (const [x, y, s, r] of PASSAGES_CAPOT) { const f = Math.min(0.3 * r, 0.004), h = e / 2 + 0.003; passeFils.add(T(S.lathe([[r - f, -h], [r + f, -h], [r + f, -e / 2], [r, -e / 2], [r, e / 2], [r + f, e / 2], [r + f, h], [r - f, h], [r - f, -h]], C.caoutchouc, { axis: 'z', seg: 18 }), [x, y, s * TR.z])); }
  const int = moitie(-e / 2);
  g.add(tx([[-0.4, 1.29], ...int.map(([z, y]) => [-z, y]).reverse(), ...int.slice(1), [0.4, TR.yb], [0.36, TR.yb], [0.352, 1.2], [0.33, 1.2], [0.322, TR.yb], [-0.3, TR.yb], [-0.31, 1.262], [-0.335, 1.285]], e, R(), { x: TR.x1 - 0.02, trous: [[0.29, 1.195, 0.007], [-0.27, 1.195, 0.007], [0.02, 1.512, 0.006]] }));
  g.add(cordon([...int.map(([z, y]) => [TR.x1 - 0.013, y, -z]).reverse(), ...int.slice(1).map(([z, y]) => [TR.x1 - 0.013, y, z])], 0.007, R()));
  // Lumières des verrous entre les deux panneaux (faîte).
  for (const x of [-1.0, -0.7]) g.add(T(S.cyl(0.011, 0.004, 'zinc', { seg: 14 }), [x, 1.556, 0.018]), T(S.box(0.07, 0.003, 0.006, 'darkSteel'), [x, 1.556, 0.018]));
  return G(fondre(g), passeFils);
}
function panneau(gauche) {
  const l = moitie(e + 0.001), z0 = 0.055, xa = -1.16, xb = -0.52, g = G(), t = 0.0045;
  const y0 = (z) => 1.552 + e + 0.001 - ((1.552 - 1.518) * z) / 0.285, cur = [[z0, y0(z0)], ...l.slice(1)], yb = 1.312, zv = TR.z + e + 0.001;
  const coupe = (y) => [...cur.filter((p) => p[1] > y)];
  if (gauche) {
    const xn = [-1.043, -0.8];
    g.add(ruban([...cur, [zv, yb]], t, xa, xn[0]), ruban(coupe(1.462), t, xn[0], xn[1]), ruban([...cur, [zv, 1.395]], t, xn[1], xb),
      // Bas échancré au droit du boyau de charge.
      tz([[xn[1], yb], ...Array.from({ length: 11 }, (_, i) => { const w = PI * (1.14 - (1.28 * i) / 10); return [-0.7055 + 0.047 * Math.cos(w), 1.3325 + 0.047 * Math.sin(w)]; }), [xb, yb], [xb, 1.397], [xn[1], 1.397]], t, R(), { z: zv }));
  } else {
    // Coin arrière du dessus échancré (page 118), regard oblong côté flanc.
    g.add(ruban([...cur, [zv, 1.395]], t, xa + 0.09, xb), ruban(coupe(1.3).slice(6), t, xa, xa + 0.09), tz([[xa, yb], [xb, yb], [xb, 1.397], [xa, 1.397]], t, R(), { z: zv, trous: [rr(0.05, 0.05, 0.024, 6, xa + 0.05, 1.354)] }));
  }
  for (const x of [xa + 0.05, xb - 0.05]) g.add(T(S.cyl(0.008, 0.022, 'zinc', { seg: 12 }), [x, y0(z0 + 0.03) + 0.012, z0 + 0.03]), T(S.cyl(0.013, 0.004, 'zinc', { seg: 14 }), [x, y0(z0 + 0.03) + 0.004, z0 + 0.03]));
  return fondre(gauche ? g : P(g, null, null, [1, 1, -1]));
}
const equerre = () => fondre(ruban([[0.04, -0.028], ...cintre([-0.022, -0.028], [-0.04, -0.028], [-0.04, -0.01], 5), [-0.04, 0.085]].map(([z, y]) => [-z, y]), 0.008, -0.075, 0.075));

export function P047(api) {
  api.part('16', capotMoteur(), [0, 0.55, 0]);
  api.part('1', aile(true), [0, 0, -0.55]);
  api.part('2', aile(false), [0, 0, 0.55]);
  api.part('17', capotTransmission(), [0.45, 0.1, 0]);
  api.part('4', panneau(true), [0.45, 0.3, 0.3]);
  api.part('3', panneau(false), [0.45, 0.3, -0.3]);
  let k = 0;
  for (const s of [1, -1]) for (const x of [-1.1, -0.58]) api.part('15', T(G(attache()), [x, 1.37, s * 0.4155], s > 0 ? null : [0, PI, 0]), [0.45, 0.15, s * 0.5], { noLabel: k++ > 0 });
  // Équerres 5 : jambe haute contre l'aile, patte couchée sur le longeron du cadre motorisé (y ≈ 1,05).
  k = 0; const po12 = 0.0127, po38 = 0.0095, v = { b13: [], b11: [], r8: [], n10: [], r7: [], n9: [], r6: [], b12: [], b18: [] };
  const geo = geoDe(equerre());
  for (const s of [1, -1]) {
    for (const x of [-2.07, -1.5]) {
      const o = new THREE.Mesh(geo, C.rouge); o.position.set(x, 1.0877, s * 0.461); if (s < 0) o.rotation.y = PI; api.part('5', o, [0, -0.15, s * 0.2], { noLabel: k++ > 0 });
      for (const d of [-0.045, 0.045]) {
        v.r7.push([[x + d, 1.1337, s * 0.511], [0, 0, s]], [[x + d, 1.1337, s * 0.497], [0, 0, -s]]);
        v.b13.push([[x + d, 1.1337, s * 0.5135], [0, 0, s]], [[x + d, 1.0662, s * 0.455], [0, 1, 0]]);
        v.n9.push([[x + d, 1.1337, s * 0.4945], [0, 0, -s]]); v.r6.push([[x + d, 1.0637, s * 0.455], [0, 1, 0]]);
      }
    }
    for (const x of [-2.5, -2.28, -1.385, -1.335]) {
      const z = 0.618, y = 1.312 + (z - 0.545) * 0.15, n = [0, Math.cos(0.149), -s * Math.sin(0.149)], q = (d) => [x, y + n[1] * d, s * z + n[2] * d], m = n.map((c) => -c);
      v.r8.push([q(0.003), n], [q(-0.009), m]); v.b11.push([q(0.005), n]); v.n10.push([q(-0.011), m]);
    }
    for (const x of [-1.225, -0.487]) { v.r7.push([[x, 1.205, s * 0.442], [0, 0, s]], [[x, 1.205, s * 0.402], [0, 0, -s]]); v.b12.push([[x, 1.205, s * 0.4445], [0, 0, s]]); v.n9.push([[x, 1.205, s * 0.3995], [0, 0, -s]]); }
    v.r7.push([[-2.6, 0.464, s * 0.967], [0, 0, s]]); v.b18.push([[-2.6, 0.464, s * 0.9695], [0, 0, s]]);
  }
  serie(api, '13', boulonGeo(po12, 0.036), v.b13, 0.16); serie(api, '7', rondelleGeo(po12), v.r7, 0.08); serie(api, '9', ecrouGeo(po12), v.n9, 0.12); serie(api, '6', rondelleGeo(po12, 0.003, 1.75), v.r6, 0.09);
  serie(api, '11', boulonGeo(po38, 0.03), v.b11, 0.16); serie(api, '8', rondelleGeo(po38, 0.002), v.r8, 0.08); serie(api, '10', ecrouGeo(po38), v.n10, 0.12);
  serie(api, '12', boulonGeo(po12, 0.05), v.b12, 0.16); serie(api, '18', boulonGeo(po12, 0.024), v.b18, 0.16);
  return { view: { dir: [0.78, 0.62, 0.85] } };
}
