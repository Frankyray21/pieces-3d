// Rack de boîtes à carottes (core box) refait à neuf d'après la photo du client et la fiche de cotes (P01, P02).
// Précisions du client gardées : côtés NON continus (deux arceaux séparés par côté) ; cinq boîtes de large, jusqu'à huit
// de haut (la photo en montre quatre) ; rack bleu au complet ; deux passages de fourche, en travers des boîtes, d'un côté
// à l'autre ; boîte de 1,50 m, celle de la table à carottes.
// Repère en millimètres : x d'un côté à l'autre, y vers le haut (sol à 0), z le long des boîtes, +z vers les bouts visibles.
import * as THREE from 'three';
import { cordon, appreter } from '../_racks/acier.js';
import { Tole, alea, suite, rect, rectRond, cordonNet } from '../_racks/bois.js';
import { BLEU, BLEU_CORDON, BLEU_SOL, BLEU_TOLE, LONG, developper } from './peinture.js';
import { BOITE, boite, couvercle } from './boites.js';

const MM = 0.001, PO = 25.4;
const PILE = { colonnes: 5, etages: 8, jeu: 10, decalage: [-12, 8, 19, 4, -16] };
const TUBE = 2 * PO, DIAG = 1.5 * PO, FOURCHE = { l: 7 * PO, h: 3 * PO, ep: PO * 3 / 16, z: 400 }, CADRE = { h: 3 * PO, l: 2 * PO }, TOLE = PO * 3 / 16;
const ARCEAU = { haut: 800, large: 500 }, PROF = 1600;
const LARGE = 5 * BOITE.large + 4 * PILE.jeu, W = LARGE / 2 + 30 + TUBE, D = PROF / 2, Y_TOLE = FOURCHE.h + CADRE.h + TOLE;
const X = [1, 0, 0], Y = [0, 1, 0], mY = [0, -1, 0], Z = [0, 0, 1], mZ = [0, 0, -1];
// ------------------------------------------------------------------ acier
let piece = 0;
/** Profil extrudé le long d'un axe ; plan 'x' = (z, y), 'z' = (x, y), 'y' = (x, z). v0 : départ dans l'image de peinture ; par
 *  défaut chaque tube prend un quart de tour, un sens et une longueur à lui. */
function corps(t, plan, profil, de, a, trous = [], v0 = null) {
  const conv = { x: ([z, y]) => [-z, y], z: (p) => p, y: ([x, z]) => [x, -z] }[plan];
  const [U, V, O] = { x: [mZ, Y, [de, 0, 0]], z: [X, Y, [0, 0, de]], y: [X, mZ, [0, de, 0]] }[plan];
  const p = t.panneau({ contour: profil.map(conv), trous: trous.map((h) => h.map(conv)), O, U, V, ep: a - de }), k = ++piece;
  const [m, M] = [0, 1].map((i) => [Math.min(...profil.map((q) => q[i])), Math.max(...profil.map((q) => q[i]))]), ch = (h) => (h[0] + h[1]) / 2, [A, b, c, o] = { x: [X, Z, Y, [0, ch(M), ch(m)]], z: [Z, X, Y, [ch(m), ch(M), 0]], y: [Y, X, Z, [ch(m), 0, ch(M)]] }[plan];
  p.tube = tube(o, A, b, c, (m[1] - m[0]) / 2, (M[1] - M[0]) / 2, v0 ?? alea(k, 7), k);
}
const V3 = (p) => new THREE.Vector3(...p);
const tube = (o, axe, b, c, hb, hc, v0, k) => ({ o: V3(o), axe: V3(axe), b: V3(b), c: V3(c), hb, hc, v0, u0: (k % 4) / 4, sens: k % 8 < 4 ? 1 : -1 });
const EN_PO = (p) => p.map((v) => v / PO);
/** cordons : [a, b, u, v, jambe (mm), options] : filet entre les faces de directions u et v ; b absent : a est un tracé fermé. */
function acier(S, faire, cordons = [], m = BLEU) {
  const t = new Tole({ u: MM, casse: 0.9 });
  faire(t);
  const o = new THREE.Mesh(developper(t.geometrie(0.6), t.tris), m);
  if (!cordons.length) return S.group(o);
  const c = S.merged(cordons.map(([p, q, u, v, j = 6, o]) => cordon(q ? [EN_PO(p), EN_PO(q)] : p.map(EN_PO), u, v, j / PO, BLEU_CORDON, { pas: 0.62, bombe: 0.24, creux: 0.7, ...o })), BLEU_CORDON);
  cordonNet(c);
  c.geometry.userData.edgeAngle = 180; c.userData.noEdges = true; c.name = 'cordons';
  return S.group(o, c);
}
const carre = (cx, cy, c, r = 5) => rectRond(cx - c / 2, cy - c / 2, cx + c / 2, cy + c / 2, r, 4);

/** 1 : cadre de tube de 2 × 3 po, deux traverses, tôle de 3/16 po. Dessous du cadre à y = 0. */
function plateforme(S) {
  const { h, l } = CADRE, s = [];
  // Longerons contre les traverses de bout, dans l'angle intérieur ; traverses du milieu contre les longerons.
  for (const c of [-1, 1]) for (const b of [-1, 1]) s.push([[c * (W - l), 5, b * (D - l)], [c * (W - l), h - 5, b * (D - l)], [-c, 0, 0], [0, 0, -b]]);
  for (const c of [-1, 1]) for (const z of [-D / 3, D / 3]) for (const b of [-1, 1]) s.push([[c * (W - l), 5, z + (b * l) / 2], [c * (W - l), h - 5, z + (b * l) / 2], [-c, 0, 0], [0, 0, b]]);
  // Tôle sur le cadre : le bord est au ras du tube, cordons courts à la main, longueurs et pas inégaux.
  const r = suite(41), rive = (l0, l1, pt, u) => { for (let q = l0 + r(40, 80); q < l1 - 90;) { const L = r(42, 66); s.push([pt(q), pt(q + L), u, Y, 5]); q += L + r(140, 190); } };
  for (const b of [-1, 1]) rive(-W, W, (x) => [x, h - 1.6, b * (D - 0.6)], [0, 0, b]);
  for (const c of [-1, 1]) rive(-D, D, (z) => [c * (W - 0.6), h - 1.6, z], [c, 0, 0]);
  return S.group(acier(S, (t) => {
    for (const b of [-1, 1]) corps(t, 'x', rectRond(b > 0 ? D - l : -D, 0, b > 0 ? D : -D + l, h, 6, 4), -W, W);
    for (const c of [-1, 1]) corps(t, 'z', rectRond(c > 0 ? W - l : -W, 0, c > 0 ? W : -W + l, h, 6, 4), -D + l, D - l);
    for (const z of [-D / 3, D / 3]) corps(t, 'x', rectRond(z - l / 2, 0, z + l / 2, h, 6, 4), -W + l, W - l);
  }, s, BLEU_SOL), acier(S, (t) => corps(t, 'y', rect(-W, -D, W, D), h + 0.2, h + TOLE), [], BLEU_TOLE));
}
/** 2 : passage de fourche, tube de 7 × 3 po ouvert aux deux bouts, soudé sous le cadre. */
function passage(S, z) {
  const { l, h, ep } = FOURCHE, s = [];
  for (const c of [-1, 1]) for (const b of [-1, 1]) s.push([[c * (W - 3), h, z + b * (l / 2 - 4)], [c * (W - 50), h, z + b * (l / 2 - 4)], [0, 0, b], mY, 10]);
  return acier(S, (t) => corps(t, 'x', rectRond(z - l / 2, 0, z + l / 2, h, 13, 6), -W + 1, W - 1, [rectRond(z - l / 2 + ep, ep, z + l / 2 - ep, h - ep, 8.5, 6)]), s, BLEU_SOL);
}
/** 3, 4, 5 : arceau (deux montants, traverse haute, diagonale du pied avant à la tête arrière). y depuis la tôle. */
const H_M = ARCEAU.haut - TUBE;
function montant(S, x, z, dedans) {
  // Pied : un filet continu sur la tôle, qui tourne avec les coins ronds du tube. Tête : la traverse est au ras de trois
  // faces (cordon plat, arrêté avant les coins) et se prolonge du quatrième côté (filet dessous). dedans : ce côté, en z.
  const c = TUBE / 2 - 0.3, a = c - 5, e = a - 0.5, y = H_M - 0.2, borne = (v) => Math.max(-a, Math.min(a, v));
  const tour = carre(x, z, 2 * c).map(([p, q]) => [p, 0.3, q]);
  const dehors = (p) => { const dx = p.x * PO - x, dz = p.z * PO - z; return [dx - borne(dx), 0, dz - borne(dz)]; };
  const s = [[tour, null, dehors, Y, 8, { ferme: true }], [[x - e, y, z + dedans * c], [x + e, y, z + dedans * c], [0, 0, dedans], mY, 7.5]];
  for (const q of [-1, 1]) s.push([[x + q * (c + 0.1), y, z - e], [x + q * (c + 0.1), y, z + e], Y, [q, 0, 0], 9.5, { plat: true, bombe: 0.3 }]);
  s.push([[x - e, y, z - dedans * (c + 0.1)], [x + e, y, z - dedans * (c + 0.1)], Y, [0, 0, -dedans], 9.5, { plat: true, bombe: 0.3 }]);
  return acier(S, (t) => corps(t, 'y', carre(x, z, TUBE), 0.4, H_M, [], 0), s);
}
const traverse = (S, x, z) => acier(S, (t) => corps(t, 'z', carre(x, H_M + TUBE / 2, TUBE), z - ARCEAU.large / 2, z + ARCEAU.large / 2, [], 0.47 + 0.24 * alea(x, z) - (z - ARCEAU.large / 2) / LONG)); // haut de l'image : loin du pied gris
function diagonale(S, x, z) {
  const a = ARCEAU.large / 2 - TUBE, e = DIAG / 2, vy = DIAG / Math.cos(Math.atan2(H_M, 2 * a)), p = [[z + a, 1], [z + a, vy], [z - a, H_M - 1], [z - a, H_M - vy]];
  // Filet au tour de chaque bout : le long des deux joues, puis en travers dessus et dessous.
  const s = [], k = Math.hypot(2 * a, H_M), n = [0, 2 * a / k, H_M / k];
  for (const c of [-1, 1]) {
    s.push([[x + c * e, 4, z + a], [x + c * e, vy - 2, z + a], [c, 0, 0], mZ, 7]);
    s.push([[x + c * e, H_M - vy + 2, z - a], [x + c * e, H_M - 4, z - a], [c, 0, 0], Z, 7]);
  }
  s.push([[x - e + 3, vy, z + a], [x + e - 3, vy, z + a], n, mZ, 7], [[x - e + 3, H_M - vy, z - a], [x + e - 3, H_M - vy, z - a], n.map((v) => -v), Z, 7]);
  const L = Math.hypot(2 * a, H_M - vy), axe = [0, (H_M - vy) / L, (-2 * a) / L];
  return acier(S, (t) => { t.casse = 4; corps(t, 'x', p, x - e, x + e); t.casse = 0.9; t.panneaux.at(-1).tube = tube([x, vy / 2, z + a], axe, X, [0, -axe[2], axe[1]], e, e, 0, piece); }, s);
}

export function P01(api) {
  piece = 0;
  const S = api.S, vus = new Set();
  const put = (ref, o, e, nom = true) => {
    if (ref < '6') appreter(o, 0);
    api.part(ref, o, e, { noLabel: vus.has(ref) || !nom });
    if (nom) vus.add(ref);
  };
  put('1', S.at(plateforme(S), [0, FOURCHE.h * MM, 0]), [0, 0, 0]);
  for (const s of [-1, 1]) put('2', passage(S, s * FOURCHE.z), [0, -0.25, 0]);
  const pose = (g) => S.at(g, [0, Y_TOLE * MM, 0]);
  for (const s of [-1, 1]) for (const b of [1, -1]) {
    const x = s * (W - TUBE / 2), z = b * (D - ARCEAU.large / 2), e = [s * 0.35, 0, b * 0.12];
    for (const q of [1, -1]) put('3', pose(montant(S, x, z + q * (ARCEAU.large - TUBE) / 2, -q)), [e[0], 0, e[2] + q * 0.06]);
    put('4', pose(traverse(S, x, z)), [e[0], 0.25, e[2]]);
    put('5', pose(diagonale(S, x, z)), e);
  }
  const haut = BOITE.haut + BOITE.couvercle;
  for (let col = 0; col < PILE.colonnes; col++) for (let et = 0; et < PILE.etages; et++) {
    // Empilage à la main : bouts décalés d'un étage à l'autre, de 1 à 6 cm, comme sur la photo.
    const n = col * PILE.etages + et, x = -LARGE / 2 + BOITE.large / 2 + col * (BOITE.large + PILE.jeu) + (alea(n, 1) - 0.5) * 6, z = Math.max(-46, Math.min(46, PILE.decalage[col] * 0.7 + (et % 2 ? 1 : -1) * (6 + 22 * alea(n, 2)) + (alea(n, 4) - 0.5) * 12)), y = Y_TOLE + et * haut, ry = (alea(n, 3) - 0.5) * 0.007;
    const e = [0, 0.35 + et * 0.13, 0.25 + col * 0.05], nom = col === PILE.colonnes - 1 && et === PILE.etages - 1;
    put('6', S.at(boite(S, n), [x * MM, y * MM, z * MM], [0, ry, 0]), e, nom);
    put('7', S.at(couvercle(S, n, col + et * 3), [(x + (alea(n, 6) - 0.5) * 3) * MM, (y + BOITE.haut) * MM, (z + (alea(n, 7) - 0.5) * 7) * MM], [0, ry + (alea(n, 8) - 0.5) * 0.003, 0]), [0, e[1] + 0.07, e[2] - 0.45], nom);
  }
  return { view: { dir: [-0.75, 0.6, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'photo du client (P01), fiche de cotes (P02) et précisions du client ; aucun plan' };
export default { P01 };
