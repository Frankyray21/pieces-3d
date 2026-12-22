// Rack de boîtes à carottes (core box) refait à neuf d'après la photo du client et la fiche de cotes (P01, P02).
// Précisions du client gardées : côtés NON continus (deux arceaux séparés par côté) ; cinq boîtes de large, jusqu'à huit
// de haut (la photo en montre quatre) ; rack bleu au complet ; deux passages de fourche, en travers des boîtes, d'un côté
// à l'autre ; boîte de 1,50 m, celle de la table à carottes.
// Repère en millimètres : x d'un côté à l'autre, y vers le haut (sol à 0), z le long des boîtes, +z vers les bouts visibles.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { salir } from '../../models/plancher-dd/matieres.js';
import { Tole, NAVIGATEUR, alea, suite, arc, rect, rectRond, nuage, rampe, toile, texture, peindre, matiere, essence } from '../_racks/bois.js';

const MM = 0.001, PO = 25.4;
const BOITE = { long: 1500, large: 197, haut: 60, paroi: 13, fond: 6, latte: 9, couvercle: 6 };
const PILE = { colonnes: 5, etages: 8, jeu: 10, decalage: [-45, 0, 45, 15, -25] };
const TUBE = 2 * PO, DIAG = 1.5 * PO, FOURCHE = { l: 7 * PO, h: 3 * PO, ep: PO * 3 / 16, z: 400 }, CADRE = { h: 3 * PO, l: 2 * PO }, TOLE = PO * 3 / 16;
const ARCEAU = { haut: 800, large: 500 }, PROF = 1600;
const LARGE = 5 * BOITE.large + 4 * PILE.jeu, W = LARGE / 2 + 30 + TUBE, D = PROF / 2, Y_TOLE = FOURCHE.h + CADRE.h + TOLE;
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], mZ = [0, 0, -1];
const BLEU = 'bleuRoi';

// ------------------------------------------------------------------ acier
/** Profil extrudé le long d'un axe ; plan 'x' = (z, y), 'z' = (x, y), 'y' = (x, z). */
function corps(t, plan, profil, de, a, trous = []) {
  const conv = { x: ([z, y]) => [-z, y], z: (p) => p, y: ([x, z]) => [x, -z] }[plan];
  const [U, V, O] = { x: [mZ, Y, [de, 0, 0]], z: [X, Y, [0, 0, de]], y: [X, mZ, [0, de, 0]] }[plan];
  t.panneau({ contour: profil.map(conv), trous: trous.map((h) => h.map(conv)), O, U, V, ep: a - de });
}
function acier(S, faire, cordons = []) {
  const t = new Tole({ u: MM, casse: 0.9 });
  faire(t);
  const o = new THREE.Mesh(t.geometrie(0.6), mat(BLEU));
  if (!cordons.length) return S.group(o);
  const c = S.merged(cordons.map(([l, e = 6]) => S.weld(l.map((p) => p.map((v) => v * MM)), e * MM, BLEU)), BLEU);
  c.geometry.userData.edgeAngle = 85;
  return S.group(o, c);
}
const carre = (cx, cy, c, r = 5) => rectRond(cx - c / 2, cy - c / 2, cx + c / 2, cy + c / 2, r, 4);

/** 1 : cadre de tube de 2 × 3 po, deux traverses, tôle de 3/16 po. Dessous du cadre à y = 0. */
function plateforme(S) {
  const { h, l } = CADRE, s = [];
  for (const b of [-1, 1]) for (const c of [-1, 1]) s.push([[[c * (W - l), 3, b * (D - l)], [c * (W - l), h - 3, b * (D - l)]]], [[[c * (W - l), 1, b * (D - 3)], [c * (W - l), 1, b * (D - l)]], 5], [[[c * (W - l), 3, b * (D + 0.5)], [c * (W - l), h - 3, b * (D + 0.5)]], 0.1]);
  // Tôle pointée sur le cadre : cordons courts espacés.
  for (const b of [-1, 1]) for (let x = -W + 70; x < W - 60; x += 210) s.push([[[x, h + 0.5, b * (D + 0.3)], [x + 55, h + 0.5, b * (D + 0.3)]], 5]);
  for (const c of [-1, 1]) for (let z = -D + 80; z < D - 80; z += 230) s.push([[[c * (W + 0.3), h + 0.5, z], [c * (W + 0.3), h + 0.5, z + 55]], 5]);
  return acier(S, (t) => {
    for (const b of [-1, 1]) corps(t, 'x', rectRond(b > 0 ? D - l : -D, 0, b > 0 ? D : -D + l, h, 6, 4), -W, W);
    for (const c of [-1, 1]) corps(t, 'z', rectRond(c > 0 ? W - l : -W, 0, c > 0 ? W : -W + l, h, 6, 4), -D + l, D - l);
    for (const z of [-D / 3, D / 3]) corps(t, 'x', rectRond(z - l / 2, 0, z + l / 2, h, 6, 4), -W + l, W - l);
    corps(t, 'y', rect(-W, -D, W, D), h + 0.2, h + TOLE);
  }, s.filter((q) => q[1] !== 0.1));
}
/** 2 : passage de fourche, tube de 7 × 3 po ouvert aux deux bouts, soudé sous le cadre. */
function passage(S, z) {
  const { l, h, ep } = FOURCHE, s = [];
  for (const c of [-1, 1]) for (const b of [-1, 1]) s.push([[[c * (W - 4), h, z + b * (l / 2 - 5)], [c * (W - 50), h, z + b * (l / 2 - 5)]], 7]);
  return acier(S, (t) => corps(t, 'x', rectRond(z - l / 2, 0, z + l / 2, h, 13, 6), -W + 1, W - 1, [rectRond(z - l / 2 + ep, ep, z + l / 2 - ep, h - ep, 8.5, 6)]), s);
}
/** 3, 4, 5 : arceau (deux montants, traverse haute, diagonale du pied avant à la tête arrière). y depuis la tôle. */
const H_M = ARCEAU.haut - TUBE;
function montant(S, x, z) {
  const c = TUBE / 2 - 1;
  const tour = (y) => [[x - c, y, z - c], [x + c, y, z - c], [x + c, y, z + c], [x - c, y, z + c], [x - c, y, z - c]];
  return acier(S, (t) => corps(t, 'y', carre(x, z, TUBE), 0.4, H_M), [[tour(1.5), 8], [tour(H_M), 6]]);
}
const traverse = (S, x, z) => acier(S, (t) => corps(t, 'z', carre(x, H_M + TUBE / 2, TUBE), z - ARCEAU.large / 2, z + ARCEAU.large / 2));
function diagonale(S, x, z) {
  const a = ARCEAU.large / 2 - TUBE, e = DIAG / 2, vy = DIAG / Math.cos(Math.atan2(H_M, 2 * a)), p = [[z + a, 1], [z + a, vy], [z - a, H_M - 1], [z - a, H_M - vy]];
  const s = [];
  for (const c of [-1, 1]) s.push([[[x + c * e, 3, z + a], [x + c * e, vy - 2, z + a]]], [[[x + c * e, H_M - 3, z - a], [x + c * e, H_M - vy + 2, z - a]]]);
  return acier(S, (t) => { t.casse = 4; corps(t, 'x', p, x - e, x + e); t.casse = 0.9; }, s);
}

// ------------------------------------------------------------------ bois des boîtes
// Un seul atlas : 5 planches larges (fonds et couvercles), 6 minces (côtés, lattes), 8 bouts, 1 bande de bois de bout.
const A = { w: 1024, large: 104, mince: 42, bout: 84, h: 5 * 104 + 6 * 42 + 2 * 84 + 24 };
let CARTE = null;
function atlas() {
  if (CARTE) return CARTE;
  const c = toile(A.w, A.h), x = c.getContext('2d');
  const boue = (o, X0, Y0, g, f) => { const t = f * rampe(0.46, 0.74, nuage(X0 * 0.006 + g * 9, Y0 * 0.013 + g, 5)); for (let i = 0; i < 3; i++) o[i] += ([126, 116, 100][i] - o[i]) * t; return o; };
  const gris = (o, t) => o.map((q, i) => q + ([170, 154, 130][i] - q) * t);
  let y = 0;
  for (let k = 0; k < 5; k++, y += A.large) {
    const E = essence(k + 60, { cerne: 5 + k, coeur: 24 + 22 * k, angle: 1.57 + 0.35 * (k - 2), pale: [214, 188, 146], ete: [172, 128, 82], noeud: { z: 260 + 210 * k, a: 1.57 + 0.35 * (k - 2) + Math.PI, r: 7 + k } });
    peindre(x, 0, y, A.w, A.large, (u, v) => {
      const X0 = u * 1500, Y0 = (v - 0.5) * 200, o = E(Y0, 0, X0).map((q, i) => q + ([168, 156, 136][i] - q) * 0.42);
      const b = Math.min(v, 1 - v) * 200, m = 1 - 0.25 * (1 - rampe(0, 9, b)); // rives salies
      return boue(o, X0, Y0, k, 0.62).map((q) => q * m);
    });
  }
  for (let k = 0; k < 6; k++, y += A.mince) {
    const E = essence(k + 80, { cerne: 3.4 + k * 0.4, coeur: 50 + 30 * k, angle: k, pale: [218, 188, 140], ete: [170, 120, 70] });
    peindre(x, 0, y, A.w, A.mince, (u, v) => boue(gris(E((v - 0.5) * 60, 0, u * 1500), 0.4), u * 1500, v * 60 + 300, k + 7, 0.55));
  }
  for (let k = 0; k < 8; k++) {
    const E = essence(k + 100, { cerne: 3 + (k % 3), coeur: 40 + 20 * (k % 4), angle: k * 1.1, pale: [222, 188, 132], ete: [176, 120, 62] });
    peindre(x, (k % 4) * 256, y + Math.floor(k / 4) * A.bout, 256, A.bout, (u, v) => { const X0 = u * 197, Y0 = v * 60, b = Math.min(X0, 197 - X0, Y0 * 1.5, (60 - Y0) * 1.5); return boue(gris(E(Y0, 0, X0 + 40 * k), 0.15), X0 * 3, Y0 * 3, k + 20, 0.6).map((q) => q * (1 - 0.28 * (1 - rampe(0, 10, b)))); });
  }
  y += 2 * A.bout;
  const E = essence(133, { cerne: 3, coeur: 60, pale: [196, 164, 118], ete: [140, 98, 58] });
  peindre(x, 0, y, A.w, 24, (u, v) => E(u * 800, v * 20, 0, true).map((q) => q * (u > 0.9 ? 0.34 : 1))); // à droite : fond sombre des demi-lunes
  return (CARTE = texture(c));
}
/** Coordonnées dans l'atlas : [n° de ligne de pixels, u 0-1, v 0-1, hauteur en pixels]. */
const uvA = (y0, h, u, v) => [Math.min(0.999, Math.max(0.001, u)), 1 - (y0 + 1 + Math.min(1, Math.max(0, v)) * (h - 2)) / A.h];
const LIGNE = { large: (k) => (k % 5) * A.large, mince: (k) => 5 * A.large + (k % 6) * A.mince, bout: (k) => 5 * A.large + 6 * A.mince + Math.floor((k % 8) / 4) * A.bout, debout: 5 * A.large + 6 * A.mince + 2 * A.bout };

/** Planches assemblées en un maillage ; chaque planche donne ses coordonnées de texture à partir du point et de la normale. */
class Planches extends Tole {
  constructor() { super({ u: MM, casse: 0.8 }); }
  planche(x0, x1, y0, y1, z0, z1, uv, casse = 0.8) { this.panneau({ contour: rect(x0, y0, x1, y1), O: [0, 0, z0], U: X, V: Y, ep: z1 - z0, casse }).uv = uv; }
  fini() {
    const g = this.geometrie(0.4), n = this.tris.length * 3, T = new Float32Array(n * 2), a = new THREE.Vector3(), b = new THREE.Vector3();
    let i = 0;
    for (const t of this.tris) { a.subVectors(t[1].p, t[0].p).cross(b.subVectors(t[2].p, t[0].p)).normalize(); for (const s of t) T.set(s.pan.uv(s.p, a), 2 * i++); }
    g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
    return g;
  }
}
const TONS = [0xf4ead8, 0xd6c8b0, 0xc7b89f, 0xe6d8bd, 0xb3a48c, 0xdcc7a2];
const MATS = [];
const boisBoite = (t) => (MATS[t] ??= matiere('woodLight', { color: NAVIGATEUR ? TONS[t] : 0xb39b75, roughness: 0.9, metalness: 0, map: NAVIGATEUR ? atlas() : null }, 'wood', { grain: 0, tint: 0.08, fine: 0.1 }));
/** Planche dont le fil suit z : grandes faces dans une ligne de l'atlas, bouts en bois de bout. */
const long = (genre, k, retourne, c0, large) => (p, n) => {
  if (Math.abs(n.z) > 0.6) return uvA(LIGNE.debout, 24, (p.x + 200 * alea(k, 4)) / 800 + 0.3, (p.y % 20) / 20);
  const u = p.z / BOITE.long + 0.5, w = Math.abs(n.y) > Math.abs(n.x) ? p.x : p.y;
  return uvA(LIGNE[genre](k), A[genre], retourne ? 1 - u : u, (w - c0) / large);
};

/** 6 : boîte ouverte : fond, deux côtés, deux lattes, deux bouts à trois demi-lunes borgnes. */
function boite(n) {
  const r = suite(n * 3.1 + 2), t = new Planches(), w = BOITE.large / 2, l = BOITE.long / 2, { paroi: p, fond: f, haut: h, latte: e } = BOITE, rg = (BOITE.large - 2 * p - 2 * e) / 3;
  const k = () => Math.floor(r(0, 240)), inv = () => r() > 0.5;
  t.planche(-w, w, 0, f, -l + r(0, 3), l + r(-3, 1.5), long('large', k(), inv(), -w, 200));
  for (const s of [-1, 1]) t.planche(s > 0 ? w - p : -w, s > 0 ? w : -w + p, f, h, -l + r(0, 4), l - r(0, 4), long('mince', k(), inv(), 0, 62));
  for (const s of [-1, 1]) t.planche(s * (rg / 2 + e / 2) - e / 2, s * (rg / 2 + e / 2) + e / 2, f, h - 4, -l + 18, l - 18, long('mince', k(), inv(), 0, 62));
  for (const s of [-1, 1]) {
    const q = k(), b = Math.floor(q % 4), y0 = LIGNE.bout(q), i = w - p - 0.4, uv = (P, m) => (Math.abs(m.z) < 0.3 && Math.abs(P.x) < i - 2 && P.y > f + 2 && P.y < h - 3 ? uvA(LIGNE.debout, 24, 0.95 + P.x / 4000, 0.5) : uvA(y0, A.bout, (b + 0.02 + 0.96 * (P.x / BOITE.large + 0.5)) / 4, 1 - P.y / 60)), z = s * (l - 5);
    const y = f + (h - f) * (0.36 + r(0, 0.12)), lunes = [-1, 0, 1].map((j) => { const R = r(10, 12.5), c = j * (rg + e) + r(-1.5, 1.5); return arc(c, y + r(-1, 1), R, 0, 180, 9); });
    // Planche de bout de 13 mm : demi-lunes creusées de 8 mm (borgnes), bois sombre au fond.
    t.panneau({ contour: rect(-i, f, i, h - r(0, 1.5)), trous: lunes, O: [0, 0, s > 0 ? z - 8 : z], U: X, V: Y, ep: 8 }).uv = uv;
    t.panneau({ contour: rect(-i, f, i, h - 2), O: [0, 0, s > 0 ? z - 13 : z + 8.05], U: X, V: Y, ep: 4.95 }).uv = (P) => uvA(LIGNE.debout, 24, 0.95 + P.x / 4000, P.y / 60);
  }
  return new THREE.Mesh(t.fini(), boisBoite(Math.floor(r(0, 5.99))));
}
/** 7 : couvercle de contreplaqué mince, à peine plus petit que la boîte. */
function couvercle(n) {
  const r = suite(n * 5.3 + 9), t = new Planches(), w = BOITE.large / 2 - 2.5, l = BOITE.long / 2 - 7;
  t.planche(-w, w, 0.1, BOITE.couvercle, -l, l, long('large', Math.floor(n / PILE.etages) * 2 + (n % PILE.etages) * 3, r() > 0.5, -w, 192), 1.1);
  return new THREE.Mesh(t.fini(), boisBoite(Math.floor(r(0, 5.99))));
}

export function P01(api) {
  const S = api.S, vus = new Set();
  const put = (ref, o, e, nom = true) => {
    if (ref < '6') salir(o, { poussiere: 0.5, solY: -0.45, teintes: { [BLEU]: 0x2f62a8 } });
    api.part(ref, o, e, { noLabel: vus.has(ref) || !nom });
    if (nom) vus.add(ref);
  };
  put('1', S.at(plateforme(S), [0, FOURCHE.h * MM, 0]), [0, 0, 0]);
  for (const s of [-1, 1]) put('2', passage(S, s * FOURCHE.z), [0, -0.25, 0]);
  const pose = (g) => S.at(g, [0, Y_TOLE * MM, 0]);
  for (const s of [-1, 1]) for (const b of [1, -1]) {
    const x = s * (W - TUBE / 2), z = b * (D - ARCEAU.large / 2), e = [s * 0.35, 0, b * 0.12];
    for (const q of [1, -1]) put('3', pose(montant(S, x, z + q * (ARCEAU.large - TUBE) / 2)), [e[0], 0, e[2] + q * 0.06]);
    put('4', pose(traverse(S, x, z)), [e[0], 0.25, e[2]]);
    put('5', pose(diagonale(S, x, z)), e);
  }
  const haut = BOITE.haut + BOITE.couvercle;
  for (let col = 0; col < PILE.colonnes; col++) for (let et = 0; et < PILE.etages; et++) {
    // Empilage à la main : bouts jamais tout à fait alignés, comme sur la photo.
    const n = col * PILE.etages + et, x = -LARGE / 2 + BOITE.large / 2 + col * (BOITE.large + PILE.jeu) + (alea(n, 1) - 0.5) * 6, z = PILE.decalage[col] * (et % 3 === 1 ? 0.55 : 1) + (alea(n, 2) - 0.5) * 34, y = Y_TOLE + et * haut, ry = (alea(n, 3) - 0.5) * 0.007;
    const e = [0, 0.35 + et * 0.13, 0.25 + col * 0.05], nom = col === PILE.colonnes - 1 && et === PILE.etages - 1;
    put('6', S.at(S.group(boite(n)), [x * MM, y * MM, z * MM], [0, ry, 0]), e, nom);
    put('7', S.at(S.group(couvercle(n)), [(x + (alea(n, 6) - 0.5) * 3) * MM, (y + BOITE.haut) * MM, (z + (alea(n, 7) - 0.5) * 7) * MM], [0, ry + (alea(n, 8) - 0.5) * 0.003, 0]), [0, e[1] + 0.07, e[2] - 0.45], nom);
  }
  return { view: { dir: [-0.75, 0.6, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'photo du client (P01), fiche de cotes (P02) et précisions du client ; aucun plan' };
export default { P01 };
