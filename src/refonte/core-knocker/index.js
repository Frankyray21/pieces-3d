// Core knocker NQ 15222420 (Machines Roger International), refait à neuf d'après ses trois plans : assemblage 15222420
// (coupe A-A), corps soudé 15222405, ressort 3760014504. Voir RELEVE.md : cotes écrites, relevées à l'échelle, supposées.
//
// Demandes de François gardées : rouge Machines Roger et un peu de rouille sur le corps et la plaque ; tige, ressort et
// bague en acier nu. Repère en pouces : X le long de l'axe (0 au bout ouvert du tube), Y vers le haut (0 au bas de la
// plaque), Z en travers ; le plan Z = 0 est celui de la coupe A-A.
import * as THREE from 'three';
import { avecPatine } from '../../models/patine-outils.js'; // matière seulement
import { arc, grille, piece, rond, tour } from '../_serrage/formes.js';
import { congeSoude, vrai } from '../_serrage/vrai.js';

const PO = 0.0254, TAU = Math.PI * 2, AXE = 2;
const TUBE = { od: 2.715, id: 2.375, l: 16.25 };
const BRAS = { d: 3 / 8, x0: 4 + 15 / 16, entraxe: 6, haut: 2.75, pli: 9 / 16 };
const TIGE = { d: 1, l: 6, x0: 11.75, collet: 1.5, ep: 1 / 8 };
const PLAQUE = { d: 4, ep: 1 / 4, trou: 1 + 1 / 32 };
const BAGUE = { x0: 13.625, fond: 2.25, ep: 1 / 8, od: 2.375, id: 2.067, l: 2.625 };
const RESSORT = { fil: 0.113, od: 1.459, x0: 13.75, l: 2.375, tours: 6.5 };

// Endroits où la saleté et la rouille se logent (pouces) : pieds de la poignée, cordon et chants de la plaque ; t = 2 : prise en main.
const lieu = (c, r, t = 0, k = [1, 1, 1]) => ({ c: c.map((v) => v * PO), r: r * PO, t, k });
const XA = BRAS.x0 + BRAS.d / 2, XB = XA + BRAS.entraxe, YP = AXE + TUBE.od / 2;
const LIEUX = [lieu([XA, YP, 0], 0.42), lieu([XB, YP, 0], 0.5), lieu([TUBE.l - 0.12, 0, 0], 0.24, 0, [1, 0, 0]), lieu([0, 0, 0], 0.09, 0, [1, 0, 0]),
  lieu([(XA + XB) / 2, YP + BRAS.haut, 0], 2.6, 2), lieu([TUBE.l + 0.25, AXE, 0], 0.75, 0)];
const M = {
  rouge: () => vrai('knocker-rouge', 'red', { color: 0x9c1114, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.34 }, 'paint', null, { f: 26, grain: 0.02, fg: 1500, marbre: 0.22, couleur2: 0x82191a, mat: 0.42, arete: 0.00034, nu: 0x553d33, nuMetal: 0.4, nuRug: 0.55, rouille: 0.62, eclats: 0.3, raies: 0.22, salete: 0.6, terre: 0x5a5049, poussiere: 0.13, lieux: LIEUX }),
  brut: () => vrai('knocker-interieur', 'darkSteel', { color: 0x5b5049, roughness: 0.72, metalness: 0.45 }, 'cast', null, { f: 30, grain: 0.09, marbre: 0.6, couleur2: 0x4a3024, poussiere: 0.3, rouille: 0.3 }),
  tige: () => vrai('knocker-tige', 'steel', { color: 0xa3a4a2, roughness: 0.33 }, 'machined', null, { f: 34, sens: [1, 0.03, 0.03], brosse: 0.42, grain: 0.012, fg: 2100, marbre: 0.3, couleur2: 0x77756f, mat: 0.55, arete: 0.0009, nu: 0xd2d1cc, nuMetal: 0.95, nuRug: 0.3, rouille: 0.16, raies: 0.95, salete: 0.9, terre: 0x2b2621, poussiere: 0.05,
    lieux: [lieu([TUBE.l + 0.27, 0, 0], 0.13, 0, [1, 0, 0]), lieu([TUBE.l + 1.5, AXE, 0], 0.6, 2)] }),
  bague: () => vrai('knocker-bague', 'steel', { color: 0x85888a, roughness: 0.42 }, 'machined', null, { sens: [1, 0.03, 0.03], brosse: 0.35, marbre: 0.3, couleur2: 0x6c6a66, salete: 0.6, terre: 0x3a332c }),
  ressort: () => vrai('knocker-ressort', 'darkSteel', { color: 0x5c6064, roughness: 0.34, metalness: 0.9 }, 'machined', { stretch: 1 }, { arete: 0, marbre: 0.3, couleur2: 0x484440, raies: 0 }),
};
const P = { ech: PO };
const poser = (g, y = AXE) => { g.translate(0, y * PO, 0); return g; };

/** Cordon d'angle tout le tour : coin(i) donne le coin et les deux pieds du congé (pouces). */
function cordon(n, coin, o) {
  const g = grille(congeSoude(n, coin, o), { ...P, bouts: [0, 0], crease: 1.1 });
  // Face vers l'extérieur : on retourne les triangles si le volume est négatif.
  const p = g.attributes.position.array; let v = 0;
  for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (v < 0) for (const k of ['position', 'normal']) { const a = g.attributes[k].array, s = k === 'normal' ? -1 : 1; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { a[i + j] *= s; const t = a[i + 3 + j] * s; a[i + 3 + j] = a[i + 6 + j] * s; a[i + 6 + j] = t; } }
  g.userData.edgeAngle = 180;
  const o3 = piece([g, M.rouge()]);
  o3.traverse((x) => { x.userData.soudure = true; });
  return o3;
}

function tube() {
  const R = TUBE.od / 2, r = TUBE.id / 2, L = TUBE.l, c = 0.025;
  const dehors = tour([[c, r], [0, r + c], [0, R - c], [c, R], [L - c, R], [L, R - c], [L, r]], 72, { ...P, bouts: [0, 0] });
  const dedans = tour([[L, r], [c, r]], 72, { ...P, bouts: [0, 0] });
  const o = piece([poser(dehors), M.rouge()], [poser(dedans), M.brut()]);
  o.userData.hasInterior = true;
  return o;
}

function bras() {
  const R = TUBE.od / 2, { d, x0, entraxe, haut, pli } = BRAS, xa = x0 + d / 2, xb = xa + entraxe, y1 = AXE + R + haut, yb = AXE + R - 0.06;
  const pts = [[xa, yb, 0], [xa, (yb + y1 - pli) / 2, 0], ...arc(xa + pli, y1 - pli, pli, 180, 90, 12).map((p) => [...p, 0]), [(xa + xb) / 2, y1, 0], ...arc(xb - pli, y1 - pli, pli, 90, 0, 12).map((p) => [...p, 0]), [xb, (yb + y1 - pli) / 2, 0], [xb, yb, 0]];
  const o = piece([rond(pts, d / 2, { ...P, lisse: false, seg: 28 }), M.rouge()]);
  // 1/8 po tout le tour de chaque jambe, posé sur la courbure du tube.
  for (const [k, x] of [xa, xb].entries()) o.add(cordon(150, (i) => {
    const a = (i / 150) * TAU, sur = (q) => { const z = Math.sin(a) * q; return [x + Math.cos(a) * q, AXE + Math.sqrt(R * R - z * z), z]; }, c = sur(d / 2);
    return { c, a: sur(d / 2 + 0.135), b: [c[0], c[1] + 0.14, c[2]] };
  }, { rides: 26, graine: 3 + k }));
  return o;
}

function tige() {
  const { d, l, x0, collet, ep } = TIGE, r = d / 2, c = 0.05, xc = TUBE.l, R = collet / 2;
  return piece([poser(tour([[x0, r - c], [x0 + c, r], [xc - ep, r], [xc - ep, R - 0.015], [xc - ep + 0.015, R], [xc - 0.015, R], [xc, R - 0.015], [xc, r], [x0 + l - c, r], [x0 + l, r - c]], 64, P)), M.tige()]);
}

function plaque() {
  const R = PLAQUE.d / 2, r = PLAQUE.trou / 2, x = TUBE.l, e = x + PLAQUE.ep, c = 0.03;
  const o = piece([poser(tour([[x, r + 0.01], [x, R - c], [x + c, R], [e - c, R], [e, R - c], [e, r + 0.02], [e - 0.02, r], [x + 0.01, r]], 88, { ...P, ferme: true })), M.rouge()]);
  const q = TUBE.od / 2; // 1/4 po tout le tour, plaque sur tube
  o.add(cordon(420, (i) => { const a = (i / 420) * TAU, en = (X, r) => [X, AXE + Math.cos(a) * r, Math.sin(a) * r]; return { c: en(x, q), a: en(x - 0.25, q), b: en(x, q + 0.25) }; }, { rides: 105, seg: 10, graine: 8 }));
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
  return { view: { dir: [0.55, 0.4, 1], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01: avecPatine(P01), P02: avecPatine(P02) };
export const refonte = { date: '2026-12-22', sources: 'plans 15222420, 15222405 et 3760014504 de Machines Roger International' };
