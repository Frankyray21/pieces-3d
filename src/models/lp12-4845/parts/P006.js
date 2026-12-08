// P006 — Base pivot du bras GA036 (manuel DR Fab GA035, rév. B, page 3/10).
// Repère : celui de P004 (bras GA035) : cotes écrites dans le repère de la machine puis décalées de
// O = [-BRAS.x, -BRAS.y, 0] (origine sur le dessus du cadre avant, au milieu du socle) ; x vers l'avant, y vers
// le haut, z vers la droite. P004 l'insère sans transformation : api.part('1', api.sub('P006'), éclaté).
// Hors tout (repère machine) : x 2,99 à 3,80 m, y 1,235 à 2,07 m, z −0,52 à −0,10 m (tour de 0,35 m de large
// centrée sur le plan du bras ZB = −0,31 m, chapeaux d'axe compris).
// Composition : tour mécano-soudée (deux flasques de 30 mm, paroi arrière, voile inférieur ; ensemble GA036 lui-même,
// sans ligne dans la liste) ; renfort arrière en T (6) qui dépasse au-dessus des flasques ; axe de pivot du bras
// de 3 po (3) dans deux bagues (2), retenu par deux plaques d'arrêt (4) à quatre vis 3/8 (12 à 14) et graisseur
// central (8) ; en bas, axe du vérin de levée (7) dans deux bagues (1), tête à encoche tenue par une vis 1/2 et,
// de l'autre côté, plaque chapeau (5) à deux vis 1/2 (9 à 11).
// Cotes : contour des flasques, axe A et œil du vérin de levée repris de P004 (relevés sur le profil gauche) ;
// axe de 3 po (désignation GP0345) ; visserie d'après les désignations (HFBOLT 3/8-16 × 1,5, 1/2-13 × 1,5 ;
// rondelles SAE « preferred narrow » et frein « regular ») ; axe du vérin 1,75 po, bagues, fenêtres, renfort en T
// estimés d'après l'échelle du dessin.
import * as THREE from 'three';
import { inch, BRAS } from '../dim.js';
import { GA } from './P004.js';
import { tole, decal } from '../outils.js';

// ------------------------------------------------------------------ aides communes au lot GA035 (P006 à P011)

/** Rotation qui amène l'axe +y d'un objet sur l'axe nommé ('x', '-x', 'y', '-y', 'z', '-z'). */
export const ROT = { x: [0, 0, -Math.PI / 2], '-x': [0, 0, Math.PI / 2], y: null, '-y': [Math.PI, 0, 0], z: [Math.PI / 2, 0, 0], '-z': [-Math.PI / 2, 0, 0] };
/** Vecteur unitaire de l'axe nommé. */
export const VEC = { x: [1, 0, 0], '-x': [-1, 0, 0], y: [0, 1, 0], '-y': [0, -1, 0], z: [0, 0, 1], '-z': [0, 0, -1] };
export const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const fois = (v, k) => v.map((c) => c * k);
const nu = (ax) => ax.replace('-', '');

// Rondelles (pouces) : [diamètre intérieur, extérieur, épaisseur]. SAE « preferred narrow / wide », frein « regular ».
export const RP = {
  n25: [0.281, 0.625, 0.065], n375: [0.406, 0.812, 0.065], n5: [0.531, 1.062, 0.095], n1: [1.062, 2.0, 0.134],
  w625: [0.688, 1.75, 0.134], w75: [0.812, 2.0, 0.148],
  m16: [17 / 25.4, 30 / 25.4, 3 / 25.4],
};
export const RF = {
  25: [0.262, 0.487, 0.062], 375: [0.385, 0.68, 0.094], 5: [0.51, 0.87, 0.125], 625: [0.635, 1.079, 0.156],
  75: [0.76, 1.271, 0.188], 1: [1.012, 1.68, 0.25],
};

/** Rondelle plate [di, de, ép] (pouces) d'axe ax, face d'appui à pos. */
export function rondelle(api, [di, de, t], pos, ax, mat = 'zinc') {
  return api.S.washer(inch(de) / 2, inch(di) / 2, inch(t), mat, { axis: nu(ax), pos: plus(pos, VEC[ax], inch(t) / 2) });
}
/** Rondelle frein fendue (coupe biaise suggérée par une encoche sombre). */
export function frein(api, [di, de, t], pos, ax, mat = 'zinc') {
  const { S } = api;
  const g = S.group(S.washer(inch(de) / 2, inch(di) / 2, inch(t), mat, { axis: 'y' }));
  g.add(S.box(inch(0.06), inch(t) * 1.05, inch((de - di) / 2) + 0.001, 'blackOxide', { pos: [0, 0, inch((de + di) / 4)] }));
  return S.at(S.group(g), plus(pos, VEC[ax], inch(t) / 2), ROT[ax]);
}
/** Écrou hexagonal (surplat sp, hauteur h en pouces) posé sur pos, axe ax. */
export function ecrou(api, sp, h, pos, ax, mat = 'zinc') {
  return api.S.nut(inch(sp), inch(h), mat, { axis: nu(ax), pos: plus(pos, VEC[ax], inch(h) / 2) });
}
/** Vis (d, longueur en pouces) dont la tête porte sur pos, tige vers −ax. bride : vis à embase (HFBOLT). */
export function vis(api, d, len, pos, ax, mat = 'zinc', bride = false) {
  return api.S.bolt(inch(d), inch(len), mat, { axis: ax, pos, washer: bride });
}

/**
 * Empilage d'une fixation sur une face : rondelle plate, rondelle frein, puis tête de vis (ou écrou).
 * Renvoie { fw, lw, tete, h } posés ; h = hauteur de l'empilage des rondelles (m). Pièces absentes : null.
 */
export function pile(api, pos, ax, { fw, lw, d, len, ecrou: e, mat = 'zinc', bride = false }) {
  let p = pos;
  const out = {};
  out.fw = fw ? rondelle(api, fw, p, ax) : null;
  if (fw) p = plus(p, VEC[ax], inch(fw[2]));
  out.lw = lw ? frein(api, lw, p, ax) : null;
  if (lw) p = plus(p, VEC[ax], inch(lw[2]));
  out.tete = e ? ecrou(api, e[0], e[1], p, ax, mat) : d ? vis(api, d, len, p, ax, mat, bride) : null;
  out.h = Math.hypot(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]);
  return out;
}
/** Enregistre une pile : chaque pièce avec son repère, éclatée le long de son axe (k mètres de base). */
export function poser(api, refs, pl, ax, k = 0.06) {
  const v = VEC[ax];
  if (pl.fw && refs.fw) api.part(refs.fw, pl.fw, fois(v, k));
  if (pl.lw && refs.lw) api.part(refs.lw, pl.lw, fois(v, k * 1.5));
  if (pl.tete && refs.tete) api.part(refs.tete, pl.tete, fois(v, k * 2.1));
}

/** Graisseur droit 1/8 NPT (six-pans, col, tête sphérique) sortant de pos selon ax. */
export function graisseur(api, pos, ax) {
  const { S } = api;
  const g = S.group(
    S.lathe([[0, -0.007], [0.0045, -0.007], [0.0048, 0], [0, 0]], 'zinc', { seg: 10 }),
    S.nut(0.011, 0.006, 'zinc', { pos: [0, 0.003, 0] }),
    S.lathe([[0, 0.006], [0.0035, 0.006], [0.0035, 0.012], [0.0028, 0.013], [0, 0.013]], 'zinc', { seg: 12 }),
    S.ball(0.0042, 'zinc', { pos: [0, 0.0155, 0] }),
  );
  return S.at(S.group(g), pos, ROT[ax]);
}

/** Bague lisse en bronze (laiton sur les photos) : rainure de graissage intérieure, chanfreins. Axe ax, centrée. */
export function bague(api, rOut, rIn, L, pos, ax, mat = 'brass') {
  const { S } = api;
  const c = Math.min(0.002, (rOut - rIn) * 0.3);
  const prof = [[rIn + c, -L / 2], [rOut - c, -L / 2], [rOut, -L / 2 + c], [rOut, L / 2 - c], [rOut - c, L / 2], [rIn + c, L / 2],
    [rIn, L / 2 - c], [rIn, 0.004], [rIn + 0.0015, 0.003], [rIn + 0.0015, -0.003], [rIn, -0.004], [rIn, -L / 2 + c], [rIn + c, -L / 2]];
  return S.at(S.group(S.lathe(prof, mat, { seg: 32 })), pos, ROT[ax]);
}

/**
 * Axe usiné de rayon r et longueur L le long de ax (centré sur pos) : chanfreins, gorge de graissage, perçage
 * central ; tete : plaque d'arrêt à encoche soudée au bout −ax (rayon de la plaque, décalage de l'encoche).
 */
export function axe(api, r, L, pos, ax, { tete = null, trous = 0 } = {}) {
  const { S } = api;
  const c = Math.min(0.003, r * 0.12), h = L / 2;
  const prof = [[0, -h], [r - c, -h], [r, -h + c], [r, -h * 0.35], [r - 0.0015, -h * 0.33], [r - 0.0015, -h * 0.3], [r, -h * 0.28],
    [r, h * 0.28], [r - 0.0015, h * 0.3], [r - 0.0015, h * 0.33], [r, h * 0.35], [r, h - c], [r - c, h], [0, h]];
  const g = S.group(S.lathe(prof, 'steel', { seg: 28 }));
  // Perçage de graissage et taraudages des plaques d'arrêt aux deux bouts.
  for (const s of [-1, 1]) {
    g.add(S.cyl(0.0035, 0.002, 'blackOxide', { pos: [0, s * (h + 0.0002), 0] }));
    for (let k = 0; k < trous; k++) {
      const a = (k / trous) * Math.PI * 2 + Math.PI / 4;
      g.add(S.cyl(0.004, 0.002, 'blackOxide', { pos: [Math.cos(a) * r * 0.6, s * (h + 0.0002), Math.sin(a) * r * 0.6] }));
    }
  }
  if (tete) {
    // Plaque à encoche : disque prolongé d'une patte dont l'encoche vient sur la vis d'arrêt.
    const { R, e } = tete;
    const pts = [];
    for (let k = 0; k <= 16; k++) { const a = Math.PI / 2 + (k / 16) * Math.PI; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
    pts.push([e, -R * 0.7], [e + R * 0.55, -R * 0.45], [e + R * 0.55, -0.009], [e - 0.004, -0.009], [e - 0.004, 0.009], [e + R * 0.55, 0.009], [e + R * 0.55, R * 0.45], [e, R * 0.7]);
    const pl = S.extrude(pts, 0.012, 'steel', { bevel: 0.0015 });
    g.add(S.at(pl, [0, -h - 0.006, 0], [Math.PI / 2, 0, 0]));
  }
  return S.at(S.group(g), pos, ROT[ax]);
}

/** Contour oblong (fente) centré : demi-entraxe e le long de x, rayon r. */
export function oblong(e, r, n = 10) {
  const pts = [];
  for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + (k / n) * Math.PI; pts.push([e + Math.cos(a) * r, Math.sin(a) * r]); }
  for (let k = 0; k <= n; k++) { const a = Math.PI / 2 + (k / n) * Math.PI; pts.push([-e + Math.cos(a) * r, Math.sin(a) * r]); }
  return pts;
}

// ------------------------------------------------------------------ P006

export default function P006(api) {
  const { S } = api;
  const { at, group, box, cyl, ring } = S;
  const { ZB, A } = GA;
  const O = [-BRAS.x, -BRAS.y, 0];
  const Y0 = BRAS.y;                     // dessus du cadre avant
  const YD = Y0 + 0.385;                 // dessus de la dalle du bras, pied de la tour
  const L = (o) => at(group(o), O);      // pose dans le repère de P004
  const part = (ref, o, ex, opt) => api.part(ref, L(o), ex, opt);
  const V = [3.12, 1.3];                 // œil arrière du vérin de levée (P004, repère 13)
  const zf = 0.16, ef = 0.03;            // plans des flasques (ZB ± zf) et épaisseur
  const zo = zf + ef / 2;                // faces extérieures des flasques
  const rA = inch(1.5), rV = inch(0.875); // axe de pivot 3 po, axe du vérin 1-3/4 po (estimé)

  // ---------------------------------------------------------------- tour mécano-soudée (GA036, sans ligne)
  {
    const g = group();
    const flasque = [[3.0, YD], [3.0, 1.86], [3.05, 1.95], [3.14, 2.0], [3.3, 2.03], [3.36, 1.98], [3.38, 1.86], [3.44, 1.74], [3.8, YD]];
    // Fenêtre oblongue parallèle au chant avant (rebord soudé), bossages des alésages.
    const ang = Math.atan2(YD - 1.74, 3.8 - 3.44);
    const fen = oblong(0.09, 0.02);
    const fenM = fen.map(([u, v]) => [3.53 + u * Math.cos(ang) - v * Math.sin(ang), 1.47 + u * Math.sin(ang) + v * Math.cos(ang)]);
    const jours = [[A[0], A[1], 0.05], [V[0], V[1], inch(1.25)], fenM];
    for (const s of [-1, 1]) {
      const z = ZB + s * zf;
      g.add(at(tole(api, flasque, ef, 'red', jours), [0, 0, z]));
      // Rebord de la fenêtre et bossages autour des alésages (côté extérieur).
      g.add(at(S.extrude(oblong(0.09, 0.032), 0.008, 'red', { holes: [fen], bevel: 0.001 }), [3.53, 1.47, z + s * (ef / 2 + 0.004)], [0, 0, ang]));
      g.add(at(ring(0.078, 0.05, 0.012, 'red', { axis: 'z', seg: 40 }), [A[0], A[1], z + s * (ef / 2 + 0.006)]));
      g.add(at(ring(0.05, inch(1.25), 0.01, 'red', { axis: 'z', seg: 32 }), [V[0], V[1], z + s * (ef / 2 + 0.005)]));
      // Cordons de soudure flasque / paroi arrière et flasque / voile inférieur.
      g.add(S.weld([[3.022, YD + 0.03, z - s * (ef / 2 + 0.003)], [3.022, 1.8, z - s * (ef / 2 + 0.003)]], 0.006, 'red'));
      g.add(S.weld([[3.05, YD + 0.022, z - s * (ef / 2 + 0.003)], [3.52, YD + 0.022, z - s * (ef / 2 + 0.003)]], 0.006, 'red'));
    }
    // Paroi arrière et voile inférieur entre les flasques.
    g.add(box(0.02, 0.58, 2 * zf - ef, 'red', { pos: [3.01, YD + 0.29, ZB] }));
    g.add(box(0.5, 0.02, 2 * zf - ef, 'red', { pos: [3.27, YD + 0.01, ZB] }));
    // Écusson « Machines Roger » sur le flasque gauche (photos).
    g.add(at(decal(api, 'roger', 0.3), [3.2, 1.47, ZB - zo - 0.001], [0, Math.PI, 0]));
    api.add(L(g));
  }

  // ---------------------------------------------------------------- 6 — renfort arrière en T
  {
    const t = 0.02;
    const pts = [[-zf, 0], [zf, 0], [zf, 0.05], [0.07, 0.11], [0.07, 0.2], [0.17, 0.2], [0.17, 0.24], [-0.17, 0.24], [-0.17, 0.2], [-0.07, 0.2], [-0.07, 0.11], [-zf, 0.05]];
    const pl = S.extrude(pts, t, 'red', { holes: [[0.13, 0.22, 0.008], [-0.13, 0.22, 0.008]], bevel: 0.0015 });
    const g = group(at(pl, [2.99, 1.82, ZB], [0, Math.PI / 2, 0]));
    g.add(S.weld([[2.982, 1.83, ZB - 0.15], [2.982, 1.83, ZB + 0.15]], 0.006, 'red'));
    part('6', g, [-0.25, 0.15, 0]);
  }

  // ---------------------------------------------------------------- 2 — bagues de pivot, 3 — axe de pivot 3 po
  for (const s of [-1, 1]) part('2', bague(api, 0.05, rA, ef + 0.012, [A[0], A[1], ZB + s * (zf + 0.006)], 'z'), [0, 0, s * 0.22]);
  part('3', axe(api, rA, 2 * zo + 0.012, [A[0], A[1], ZB], 'z', { trous: 4 }), [0, 0, 0.5]);

  // ---------------------------------------------------------------- 4 — plaques d'arrêt, 12 à 14 — vis 3/8, 8 — graisseurs
  for (const s of [-1, 1]) {
    const ax = s > 0 ? 'z' : '-z';
    const z0 = ZB + s * (zo + 0.012);        // face d'appui de la plaque (sur le bossage)
    const tp = 0.016;
    const pl = group(cyl(0.072, tp, 'red', { axis: 'z', seg: 36 }));
    part('4', at(pl, [A[0], A[1], z0 + s * tp / 2]), [0, 0, s * 0.32]);
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const p = [A[0] + Math.cos(a) * 0.045, A[1] + Math.sin(a) * 0.045, z0 + s * tp];
      const pl2 = pile(api, p, ax, { fw: RP.n375, lw: RF[375], d: 0.375, len: 1.5, mat: 'brass', bride: true });
      poser(api, { fw: '12', lw: '13', tete: '14' }, { fw: L(pl2.fw), lw: L(pl2.lw), tete: L(pl2.tete) }, ax, 0.12);
    }
    part('8', graisseur(api, [A[0], A[1], z0 + s * tp], ax), [0, 0, s * 0.62]);
  }

  // ---------------------------------------------------------------- 1 — bagues du vérin, 7 — axe du vérin de levée
  for (const s of [-1, 1]) part('1', bague(api, inch(1.25), rV, ef, [V[0], V[1], ZB + s * zf], 'z'), [0, -0.12, s * 0.2]);
  // Tête à encoche côté gauche (−z) ; l'encoche vient sur la vis d'arrêt.
  const Lv = 2 * zo + 0.014;
  part('7', at(axe(api, rV, Lv, [0, 0, 0], 'z', { tete: { R: 0.032, e: 0.045 } }), [V[0], V[1], ZB - 0.006]), [0, -0.25, -0.45]);
  {
    const p = [V[0] + 0.075, V[1], ZB - zo - 0.012];
    const pl = pile(api, p, '-z', { fw: RP.n5, lw: RF[5], d: 0.5, len: 1.5, mat: 'brass', bride: true });
    poser(api, { fw: '9', lw: '10', tete: '11' }, { fw: L(pl.fw), lw: L(pl.lw), tete: L(pl.tete) }, '-z', 0.2);
  }
  // 5 — plaque chapeau côté droit : plaque ovale à deux trous et douille qui coiffe le bout de l'axe.
  {
    const z0 = ZB + zo;
    const pts = [];
    for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + (k / 12) * Math.PI; pts.push([0.055 + Math.cos(a) * 0.022, Math.sin(a) * 0.022]); }
    for (let k = 0; k <= 12; k++) { const a = Math.PI / 2 + (k / 12) * Math.PI; pts.push([-0.055 + Math.cos(a) * 0.022, Math.sin(a) * 0.022]); }
    const g = group(
      at(S.extrude(pts, 0.01, 'red', { holes: [[0.055, 0, 0.0075], [-0.055, 0, 0.0075]], bevel: 0.001 }), [0, 0, 0.005]),
      ring(rV + 0.006, rV - 0.004, 0.012, 'red', { axis: 'z', pos: [0, 0, -0.006] }),
    );
    part('5', at(g, [V[0], V[1], z0], [0, 0, 0.35]), [0, -0.1, 0.4]);
    for (const s of [-1, 1]) {
      const p = [V[0] + s * 0.055 * Math.cos(0.35), V[1] + s * 0.055 * Math.sin(0.35), z0 + 0.01];      const pl = pile(api, p, 'z', { fw: RP.n5, lw: RF[5], d: 0.5, len: 1.5, mat: 'brass', bride: true });
      poser(api, { fw: '9', lw: '10', tete: '11' }, { fw: L(pl.fw), lw: L(pl.lw), tete: L(pl.tete) }, 'z', 0.2);
    }
  }

  void THREE;
  return { view: { dir: [-0.6, 0.35, -1] } };
}
