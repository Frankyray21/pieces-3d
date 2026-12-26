// Core knocker NQ 15222420 (Machines Roger International), refait à neuf d'après ses trois plans : assemblage 15222420
// (coupe A-A), corps soudé 15222405, ressort 3760014504. Voir RELEVE.md : cotes écrites, relevées à l'échelle, supposées.
//
// Demandes de François gardées : rouge Machines Roger et un peu de rouille sur le corps et la plaque ; tige, ressort et
// bague en acier nu. Repère en pouces : X le long de l'axe (0 au bout ouvert du tube), Y vers le haut (0 au bas de la
// plaque), Z en travers ; le plan Z = 0 est celui de la coupe A-A.
import * as THREE from 'three';
import { arc, grille, piece, rond, tour } from '../_serrage/formes.js';
import { avecVrai, vrai } from '../_serrage/vrai.js';
import { couche, etat, peinture } from './atelier.js';
import { cordonAngle, enCordon } from './cordon.js';

const PO = 0.0254, TAU = Math.PI * 2, AXE = 2;
const TUBE = { od: 2.715, id: 2.375, l: 16.25 };
const BRAS = { d: 3 / 8, x0: 4 + 15 / 16, entraxe: 6, haut: 2.75, pli: 9 / 16 };
const TIGE = { d: 1, l: 6, x0: 11.75, collet: 1.5, ep: 1 / 8 };
const PLAQUE = { d: 4, ep: 1 / 4, trou: 1 + 1 / 32 };
const BAGUE = { x0: 13.625, fond: 2.25, ep: 1 / 8, od: 2.375, id: 2.067, l: 2.625 };
const RESSORT = { fil: 0.113, od: 1.459, x0: 13.75, l: 2.375, tours: 6.5 };

const XA = BRAS.x0 + BRAS.d / 2, XB = XA + BRAS.entraxe, YH = AXE + TUBE.od / 2; // pieds de la poignée, dessus du tube
const J8 = 1 / 8, J4 = 1 / 4; // jambes des cordons du plan
const BAS = 0.0125; // jeu de la tige dans son trou (1/64 po de rayon) : elle repose au fond, le jour est en haut
const pres = (d, l) => Math.exp(-Math.max(0, d) / l), doux = THREE.MathUtils.smoothstep;

// Peinture rouge satinée, usée jusqu'à l'acier gris là où l'outil cogne ou pose : lèvre du tube, chant de la plaque, coudes et
// dessus de la poignée, tour du trou ; un peu de rouille au bord des éclats, poussière sur les dessus, crasse au pied des cordons.
const PEINT = { arete: 0.0003, f: 36, poussiere: 0.26, grain: 0.012, rouille: 0.3, raies: 0.1, nu: 0x868685, loin: true };
const M = {
  rouge: () => peinture('knocker-rouge', 0xa4171a, PEINT),
  cordon: () => peinture('knocker-cordon', 0xa4171a, { ...PEINT, arete: 0 }),
  brut: () => vrai('knocker-interieur', 'darkSteel', { color: 0x53504e, roughness: 0.72, metalness: 0.5 }, 'cast', null, { f: 30, grain: 0.09, marbre: 0.55, couleur2: 0x43352d, poussiere: 0.3, rouille: 0.3 }),
  // Rond étiré, terni ; poli par le glissement dans la plaque, bout maté par les coups.
  tige: () => couche('knocker-tige', 'steel', { color: 0x6c6d6e, roughness: 0.46 }, 'machined', { env: 1.7 }, { arete: 0.0004, f: 48, poussiere: 0.08, grain: 0.008, nuMetal: 1, nuRug: 0.3, rouille: 0, raies: 0.3, gain: 1.15, brosse: 0.55, sens: [0.025, 1, 1], fondu: 1, nu: 0xa4a5a5, terre: 0x191614, loin: true }),
  bague: () => vrai('knocker-bague', 'steel', { color: 0x85888a, roughness: 0.42 }, 'machined', null, { sens: [1, 0.03, 0.03], brosse: 0.35, marbre: 0.3, couleur2: 0x6c6a66, salete: 0.6, terre: 0x3a332c }),
  ressort: () => vrai('knocker-ressort', 'darkSteel', { color: 0x5c6064, roughness: 0.34, metalness: 0.9 }, 'machined', { stretch: 1 }, { arete: 0, marbre: 0.3, couleur2: 0x484440, raies: 0 }),
};
const P = { ech: PO };
const poser = (g, y = AXE) => { g.translate(0, y * PO, 0); return g; };
/** Abscisses serrées près des endroits p (pouces), larges ailleurs. */
function pas(x0, x1, p, fin = 0.07, large = 0.3, portee = 0.6) {
  const out = [x0];
  for (let x = x0; x < x1 - 1e-6;) { const d = Math.min(...p.map((q) => Math.abs(x - q))); x += fin + (large - fin) * doux(d, portee * 0.7, portee * 2.4); out.push(Math.min(x, x1)); }
  if (out.at(-1) - out.at(-2) < fin * 0.4) out.splice(-2, 1);
  return out;
}

function tube() {
  const R = TUBE.od / 2, r = TUBE.id / 2, L = TUBE.l, c = 0.03;
  const xs = pas(c, L - c, [0, XA, XB, L - J4]);
  const dehors = tour([[c, r], [0, r + c], [0, R - c], ...xs.map((x) => [x, R]), [L, R - c], [L, r]], 112, { ...P, bouts: [0, 0] });
  const dedans = tour([[L, r], [c, r]], 72, { ...P, bouts: [0, 0] });
  etat(poser(dehors), ([x, y, z], n) => {
    const h = (y - AXE) / R, pied = Math.min(...[XA, XB].map((q) => Math.hypot(x - q, z))) + (h < 0 ? 9 : 0);
    // Lèvre du bout ouvert, puis dessous du tube, où il pose par terre.
    const u = 0.95 * pres(x, 0.13) + 0.34 * pres(x, 0.75) + 0.45 * pres(x, 1.4) * doux(-h, 0.75, 1);
    return [u, Math.max(0.95 * pres(pied - BRAS.d / 2 - J8 * 0.95, 0.075), 0.9 * pres(L - J4 * 0.97 - x, 0.08), 0.3 * pres(L - J4 - x, 0.4)) * (n[0] < -0.9 ? 0 : 1)];
  }, PO);
  const o = piece([dehors, M.rouge()], [poser(dedans), M.brut()]);
  o.userData.hasInterior = true;
  return o;
}

function bras() {
  const R = TUBE.od / 2, { d, haut, pli } = BRAS, y1 = AXE + R + haut, yb = AXE + R - 0.06, seg = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
  const pts = [...seg(yb, y1 - pli, 26).map((y) => [XA, y, 0]), ...arc(XA + pli, y1 - pli, pli, 180, 90, 14).map((p) => [...p, 0]), ...seg(XA + pli, XB - pli, 48).slice(1).map((x) => [x, y1, 0]), ...arc(XB - pli, y1 - pli, pli, 90, 0, 14).map((p) => [...p, 0]), ...seg(y1 - pli, yb, 26).slice(1).map((y) => [XB, y, 0]), [XB, yb, 0]];
  const g = etat(rond(pts, d / 2, { ...P, lisse: false, seg: 26 }), ([x, y, z], n) => {
    // Dehors des deux coudes et fil du dessus : c'est là que la poignée cogne ; milieu : prise en main.
    const coude = Math.min(...[[XA, -1], [XB, 1]].map(([q, s]) => Math.hypot(x - q - s * 0.02, y - y1 - 0.02, z * 1.3)));
    const dessus = y > y1 - 0.1 ? doux(n[1], 0.45, 0.95) : 0, main = y > y1 - 0.3 ? 1 - doux(Math.abs(x - (XA + XB) / 2), 1.2, 2.3) : 0;
    return [0.98 * pres(coude - 0.1, 0.3) + 0.36 * dessus, 0.95 * pres(y - (AXE + R) - J8 * 0.95, 0.07), 0.9 * main, 0.5 * main];
  }, PO);
  const o = piece([g, M.rouge()]);
  // 1/8 po tout le tour de chaque jambe, posé sur la courbure du tube.
  for (const [k, x] of [XA, XB].entries()) o.add(enCordon(cordonAngle((t, m) => {
    const a = t * TAU, sur = (q) => { const z = Math.sin(a) * q; return [x + Math.cos(a) * q, AXE + Math.sqrt(R * R - z * z), z]; }, c = sur(d / 2);
    return { c, a: sur(d / 2 + J8 * m), b: [c[0], c[1] + J8 * m, c[2]] };
  }, { long: Math.PI * (d + J8), jambe: J8, pas: 0.68, creux: 0.085, sale: 0.35, graine: 3 + k }), M.cordon()));
  return o;
}

/** Tige : rond étiré ; bout du dehors refoulé et bosselé par les coups. */
function tige() {
  const { d, l, x0, collet, ep } = TIGE, r = d / 2, c = 0.05, xc = TUBE.l, R = collet / 2, x1 = x0 + l, seg = 72;
  const b = (y, z, f) => Math.sin(y * f + 1.3 * Math.sin(z * f * 0.7 + 2)) * Math.sin(z * f * 1.1 + 1.7 * Math.sin(y * f * 0.6)); // coups : creux ronds, inégaux
  const anneau = (x, q, f = null) => Array.from({ length: seg }, (_, j) => { const a = (j / seg) * TAU, k = f ? f(a) : 0, y = Math.cos(a) * (q + k), z = Math.sin(a) * (q + k); return [x - (f ? 0 : 0), y, z]; });
  const corps = [[x0, r - c], [x0 + c, r], [xc - ep, r], [xc - ep, R - 0.015], [xc - ep + 0.015, R], [xc - 0.015, R], [xc, R - 0.015], [xc, r], ...pas(xc + 0.02, x1 - 0.14, [xc + 0.25, x1], 0.05, 0.12, 0.3).map((x) => [x, r])].map(([x, q]) => anneau(x, q));
  const refoule = (a) => 0.006 + 0.007 * Math.sin(3 * a + 1) * Math.sin(5 * a) + 0.004 * Math.sin(11 * a);
  const bout = [[x1 - 0.09, r, (a) => 0.45 * refoule(a)], [x1 - 0.045, r, refoule], [x1 - 0.015, r - 0.012, refoule], [x1 - 0.002, r - 0.04, refoule]].map(([x, q, f]) => anneau(x, q, f));
  for (const q of [0.42, 0.38, 0.33, 0.28, 0.22, 0.16, 0.1, 0.05]) bout.push(anneau(x1, q).map(([x, y, z]) => [x - 0.007 * (1 + b(y, z, 11)) * 0.5 - 0.005 * (1 + b(y + 3, z, 23)) * 0.5, y, z]));
  const g = etat(poser(grille([...corps, ...bout], { ...P, crease: 0.45 }), AXE - BAS), ([x, y, z], n) => {
    const face = n[0] > 0.7 && x > x1 - 0.1, sort = x - xc - PLAQUE.ep;
    return [face ? 0.35 : 0.5 + 0.3 * pres(x1 - x, 0.12), face ? 0.3 : sort > -0.05 ? Math.max(0.95 * pres(sort, 0.07), 0.4 * pres(sort, 0.4)) : 0.35, 0, 0];
  }, PO);
  return piece([g, M.tige()]);
}

function plaque() {
  const R = PLAQUE.d / 2, r = PLAQUE.trou / 2, x = TUBE.l, e = x + PLAQUE.ep, c = 0.03, q = TUBE.od / 2;
  const devant = [R - c, R - 0.1, R - 0.2, R - 0.35, R - 0.55, 1.2, 1, 0.85, 0.75, 0.68, 0.62, 0.58, r + 0.035], dos = [q - 0.1, q + J4 * 0.9, q + J4 + 0.06, q + J4 + 0.13, q + J4 + 0.22, R - 0.06, R - c];
  const g = etat(poser(tour([[x, r + 0.01], ...dos.map((k) => [x, k]), [x + c, R], [x + 0.125, R], [e - c, R], ...devant.map((k) => [e, k]), [e - 0.035, r], [x + 0.01, r]], 112, { ...P, ferme: true })), ([X, y, z], n) => {
    const p = Math.hypot(y - AXE, z), rive = 0.72 * pres(R - p, 0.075) + 0.22 * pres(R - p, 0.3);
    if (n[0] < -0.5) return [rive, 0.95 * pres(p - q - J4 * 0.97, 0.07)];
    if (n[0] > 0.3) return [Math.max(rive, 1.1 * pres(p - r - 0.05, 0.1)), 0.7 * pres(p - r - 0.12, 0.2) * doux(p - r, 0.03, 0.12)];
    return p < 1 ? [0.5, 1] : [0.44 + 0.3 * Math.abs(X - x - 0.125) / 0.125];
  }, PO);
  const o = piece([g, M.rouge()]);
  // 1/4 po tout le tour, plaque sur tube.
  o.add(enCordon(cordonAngle((t, k) => { const a = t * TAU, en = (X, p) => [X, AXE + Math.cos(a) * p, Math.sin(a) * p]; return { c: en(x, q), a: en(x - J4 * k, q), b: en(x, q + J4 * k) }; }, { long: TAU * (q + J4 / 2), jambe: J4, pas: 0.36, creux: 0.02, sale: 0.07, graine: 8 }), M.cordon()));
  o.userData.hasInterior = true;
  return o;
}

function bague() {
  const { x0, fond, ep, od, id, l } = BAGUE, t = PLAQUE.trou / 2, x1 = x0 + l, c = 0.015;
  const o = piece([poser(tour([[x0, t + c], [x0, fond / 2 - c], [x0 + c, fond / 2], [x0 + ep, fond / 2], [x0 + ep, od / 2 - c], [x0 + ep + c, od / 2], [x1 - c, od / 2], [x1, od / 2 - c], [x1, id / 2], [x0 + ep, id / 2], [x0 + ep, t], [x0 + c, t]], 64, { ...P, ferme: true })), M.bague()]);
  o.userData.hasInterior = true;
  return o;
}

/** Ressort : spires d'extrémité rapprochées et meulées à plat, comme au plan. */
function ressort() {
  const { fil, od, x0, l, tours } = RESSORT, f = fil / 2, R = od / 2 - f, n = 300, seg = 14, bord = 0.045;
  const pas = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * tours, k = THREE.MathUtils.smoothstep(Math.min(u, tours - u), 0.25, 0.95); return 0.3 + 0.7 * k; });
  const som = [0]; for (let i = 1; i <= n; i++) som.push(som[i - 1] + (pas[i] + pas[i - 1]) / 2);
  const g = grille(som.map((s, i) => {
    const a = (i / n) * tours * TAU, x = x0 + bord + ((l - 2 * bord) * s) / som[n];
    return Array.from({ length: seg }, (_, j) => { const b = -(j / seg) * TAU, q = R + Math.cos(b) * f; return [Math.min(x0 + l, Math.max(x0, x + Math.sin(b) * f)), Math.cos(a) * q, Math.sin(a) * q]; });
  }), { ...P, crease: 0.9 });
  return piece([poser(g), M.ressort()]);
}

/** Corps NQ 15222405 : tube et poignée soudée. */
function P02(api) {
  api.part('1', tube(), [0, -0.03, 0], { labelAt: [12.6 * PO, (AXE + TUBE.od / 2) * PO, 0] });
  api.part('2', bras(), [0, 0.09, 0], { labelAt: [(BRAS.x0 + 3.2) * PO, (AXE + TUBE.od / 2 + BRAS.haut) * PO, 0] });
  return { view: { dir: [-0.6, 0.45, 1], section: { axis: 'z', pos: 0.5 } } };
}

/** Core knocker NQ 15222420 : la bague, la tige et son ressort sortent du tube par le bout de la plaque. */
function P01(api) {
  api.part('1', api.sub('P02'), [-0.05, 0, 0], { labelAt: [2.4 * PO, (AXE + TUBE.od / 2) * PO, 0] });
  api.part('2', tige(), [0.36, 0, 0], { labelAt: [17.4 * PO, (AXE + 0.5) * PO, 0] });
  api.part('3', plaque(), [0.52, 0, 0], { labelAt: [(TUBE.l + 0.125) * PO, 3.8 * PO, 0] });
  api.part('4', ressort(), [0.22, 0, 0], { labelAt: [15 * PO, (AXE + RESSORT.od / 2) * PO, 0] });
  api.part('5', bague(), [0.09, 0, 0], { labelAt: [14.3 * PO, (AXE + BAGUE.od / 2) * PO, 0] });
  return { view: { dir: [0.85, 0.45, 1], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01: avecVrai(P01), P02: avecVrai(P02) };
export const refonte = { date: '2026-12-26', sources: 'plans 15222420, 15222405 et 3760014504 de Machines Roger International' };
