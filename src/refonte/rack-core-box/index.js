// Rack de boîtes à carottes (core box) refait à neuf d'après la photo du client et la fiche de cotes (P01, P02).
// Précisions du client gardées : côtés NON continus (deux arceaux séparés par côté) ; cinq boîtes de large, jusqu'à huit
// de haut (la photo en montre quatre) ; rack bleu au complet ; deux passages de fourche, en travers des boîtes, d'un côté
// à l'autre ; boîte de 1,50 m, celle de la table à carottes.
// Repère en millimètres : x d'un côté à l'autre, y vers le haut (sol à 0), z le long des boîtes, +z vers les bouts visibles.
import * as THREE from 'three';
import { cordon, matiere as peinture, appreter } from '../_racks/acier.js';
import { Tole, NAVIGATEUR, alea, suite, bruit, arc, rect, rectRond, nuage, rampe, toile, texture, peindre, matiere, essence, cordonNet } from '../_racks/bois.js';

const MM = 0.001, PO = 25.4;
const BOITE = { long: 1500, large: 197, haut: 60, paroi: 13, fond: 6, latte: 9, couvercle: 6 };
const PILE = { colonnes: 5, etages: 8, jeu: 10, decalage: [-12, 8, 19, 4, -16] };
const TUBE = 2 * PO, DIAG = 1.5 * PO, FOURCHE = { l: 7 * PO, h: 3 * PO, ep: PO * 3 / 16, z: 400 }, CADRE = { h: 3 * PO, l: 2 * PO }, TOLE = PO * 3 / 16;
const ARCEAU = { haut: 800, large: 500 }, PROF = 1600;
const LARGE = 5 * BOITE.large + 4 * PILE.jeu, W = LARGE / 2 + 30 + TUBE, D = PROF / 2, Y_TOLE = FOURCHE.h + CADRE.h + TOLE;
const X = [1, 0, 0], Y = [0, 1, 0], mY = [0, -1, 0], Z = [0, 0, 1], mZ = [0, 0, -1];
// Peinture bleue ternie (photo) : bleu-gris mat, frottée aux arêtes ; plate-forme et passages gris de poussière de roc.
const PATINE = { arete: 0.0016, eclats: 0.3, eraflures: 0.5, poussiere: 0.34, crasse: 0.28, f: 2.6, fond: 0x6d6a66, fondMetal: 0.35, fondRugosite: 0.6, terre: 0x8b8a86 };
const BLEU = peinture('bleu-rack', 'bleuRoi', { color: 0x47617f, roughness: 0.72, clearcoat: 0.08 }, 'paintSatin', { fine: 0.03, tint: 0.14 }, PATINE, { haut: 0.1, force: 0.35 });
const BLEU_SOL = peinture('bleu-rack-poussiere', 'bleuRoi', { color: 0x64727f, roughness: 0.86, clearcoat: 0 }, 'paintSatin', { fine: 0.04, tint: 0.16 }, { ...PATINE, poussiere: 1.05, crasse: 0.32, terre: 0x949390 }, { haut: 0.1, force: 0.5 });

// ------------------------------------------------------------------ acier
/** Profil extrudé le long d'un axe ; plan 'x' = (z, y), 'z' = (x, y), 'y' = (x, z). */
function corps(t, plan, profil, de, a, trous = []) {
  const conv = { x: ([z, y]) => [-z, y], z: (p) => p, y: ([x, z]) => [x, -z] }[plan];
  const [U, V, O] = { x: [mZ, Y, [de, 0, 0]], z: [X, Y, [0, 0, de]], y: [X, mZ, [0, de, 0]] }[plan];
  t.panneau({ contour: profil.map(conv), trous: trous.map((h) => h.map(conv)), O, U, V, ep: a - de });
}
const EN_PO = (p) => p.map((v) => v / PO);
/** cordons : [a, b, u, v, jambe (mm), options] : filet entre les faces de directions u et v ; b absent : a est un tracé fermé. */
function acier(S, faire, cordons = [], m = BLEU) {
  const t = new Tole({ u: MM, casse: 0.9 });
  faire(t);
  const o = new THREE.Mesh(t.geometrie(0.6), m);
  if (!cordons.length) return S.group(o);
  const c = S.merged(cordons.map(([p, q, u, v, j = 6, o]) => cordon(q ? [EN_PO(p), EN_PO(q)] : p.map(EN_PO), u, v, j / PO, m, { pas: 0.6, bombe: 0.14, ...o })), m);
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
  return acier(S, (t) => {
    for (const b of [-1, 1]) corps(t, 'x', rectRond(b > 0 ? D - l : -D, 0, b > 0 ? D : -D + l, h, 6, 4), -W, W);
    for (const c of [-1, 1]) corps(t, 'z', rectRond(c > 0 ? W - l : -W, 0, c > 0 ? W : -W + l, h, 6, 4), -D + l, D - l);
    for (const z of [-D / 3, D / 3]) corps(t, 'x', rectRond(z - l / 2, 0, z + l / 2, h, 6, 4), -W + l, W - l);
    corps(t, 'y', rect(-W, -D, W, D), h + 0.2, h + TOLE);
  }, s, BLEU_SOL);
}
/** 2 : passage de fourche, tube de 7 × 3 po ouvert aux deux bouts, soudé sous le cadre. */
function passage(S, z) {
  const { l, h, ep } = FOURCHE, s = [];
  for (const c of [-1, 1]) for (const b of [-1, 1]) s.push([[c * (W - 3), h, z + b * (l / 2 - 4)], [c * (W - 50), h, z + b * (l / 2 - 4)], [0, 0, b], mY, 9]);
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
  const s = [[tour, null, dehors, Y, 5.5, { ferme: true }], [[x - e, y, z + dedans * c], [x + e, y, z + dedans * c], [0, 0, dedans], mY, 5]];
  for (const q of [-1, 1]) s.push([[x + q * (c + 0.1), y, z - e], [x + q * (c + 0.1), y, z + e], Y, [q, 0, 0], 6, { plat: true }]);
  s.push([[x - e, y, z - dedans * (c + 0.1)], [x + e, y, z - dedans * (c + 0.1)], Y, [0, 0, -dedans], 6, { plat: true }]);
  return acier(S, (t) => corps(t, 'y', carre(x, z, TUBE), 0.4, H_M), s);
}
const traverse = (S, x, z) => acier(S, (t) => corps(t, 'z', carre(x, H_M + TUBE / 2, TUBE), z - ARCEAU.large / 2, z + ARCEAU.large / 2));
function diagonale(S, x, z) {
  const a = ARCEAU.large / 2 - TUBE, e = DIAG / 2, vy = DIAG / Math.cos(Math.atan2(H_M, 2 * a)), p = [[z + a, 1], [z + a, vy], [z - a, H_M - 1], [z - a, H_M - vy]];
  // Filet au tour de chaque bout : le long des deux joues, puis en travers dessus et dessous.
  const s = [], k = Math.hypot(2 * a, H_M), n = [0, 2 * a / k, H_M / k];
  for (const c of [-1, 1]) {
    s.push([[x + c * e, 4, z + a], [x + c * e, vy - 2, z + a], [c, 0, 0], mZ, 5]);
    s.push([[x + c * e, H_M - vy + 2, z - a], [x + c * e, H_M - 4, z - a], [c, 0, 0], Z, 5]);
  }
  s.push([[x - e + 3, vy, z + a], [x + e - 3, vy, z + a], n, mZ, 5], [[x - e + 3, H_M - vy, z - a], [x + e - 3, H_M - vy, z - a], n.map((v) => -v), Z, 5]);
  return acier(S, (t) => { t.casse = 4; corps(t, 'x', p, x - e, x + e); t.casse = 0.9; }, s);
}

// ------------------------------------------------------------------ bois des boîtes
// Un seul atlas : 5 planches larges (fonds et couvercles), 6 minces (côtés, lattes), 8 bouts, 1 bande de bois de bout.
const A = { w: 1024, large: 104, mince: 42, bout: 84, h: 5 * 104 + 6 * 42 + 2 * 84 + 24 };
let CARTE = null;
function atlas() {
  if (CARTE) return CARTE;
  const c = toile(A.w, A.h), x = c.getContext('2d');
  // Poussière frottée le long du fil : traînées fines, jamais de plaque ronde qui passerait d'une boîte à l'autre.
  const usee = (o, X0, Y0, g, t) => { const f = t * (0.35 + 0.9 * rampe(0.35, 0.75, 0.6 * bruit(X0 * 0.008 + g * 9, Y0 * 0.45 + g) + 0.4 * bruit(X0 * 0.03, Y0 * 1.7 + g))); return o.map((q, i) => q + ([150, 142, 128][i] - q) * f); };
  // Bois vieilli : nappes grises et traînées d'eau brunes, allongées dans le fil, inégales d'un bout à l'autre ; veines à demi noyées.
  const terni = (o, X0, Y0, g) => {
    const n = nuage(X0 * 0.0045 + g * 7, Y0 * 0.028 + g * 3, 4), e = rampe(0.52, 0.72, nuage(X0 * 0.003 + g * 5 + 40, Y0 * 0.06 + g, 4)), p = rampe(0.62, 0.9, bruit(X0 * 0.02 + g, Y0 * 1.3 + g * 9));
    const a = 0.46 + 0.36 * rampe(0.35, 0.65, n);
    return o.map((q, i) => { q += ([156, 151, 141][i] - q) * a; q += ([92, 84, 72][i] - q) * (0.27 * e + 0.2 * p); return q; });
  };
  const gris = (o, t) => o.map((q, i) => q + ([170, 154, 130][i] - q) * t);
  let y = 0;
  for (let k = 0; k < 5; k++, y += A.large) {
    const E = essence(k + 60, { cerne: 4.2 + 0.7 * k, coeur: [48, 95, 62, 130, 78][k], onde: 1.6, pas: 0.0022, angle: 1.57 + 0.35 * (k - 2), pale: [214, 188, 146], ete: [172, 128, 82], noeud: { z: 260 + 210 * k, a: 1.57 + 0.35 * (k - 2) + Math.PI, r: 7 + k } });
    peindre(x, 0, y, A.w, A.large, (u, v) => {
      const X0 = u * 1500, Y0 = (v - 0.5) * 200, o = gris(E(Y0, 0, X0), 0.3);
      const b = Math.min(v, 1 - v) * 200, m = 1 - 0.25 * (1 - rampe(0, 9, b)); // rives salies
      return usee(terni(o, X0, Y0, k), X0, Y0, k, 0.4).map((q) => q * m);
    });
  }
  for (let k = 0; k < 6; k++, y += A.mince) {
    const E = essence(k + 80, { cerne: 4.4 + k * 0.7, coeur: 58 + 13 * k, angle: 0.3 * (k - 2.5), onde: 1.4, pas: 0.0035, pale: [214, 190, 150], ete: [158, 120, 82] });
    peindre(x, 0, y, A.w, A.mince, (u, v) => usee(terni(E((v - 0.5) * 60 + 5 * (bruit(u * 9 + k, 3) - 0.5), 0, u * 1500), u * 1500, v * 60 + 300, k + 7), u * 1500, v * 60 + 300, k + 7, 0.3));
  }
  for (let k = 0; k < 8; k++) {
    const E = essence(k + 100, { cerne: 3 + (k % 3), coeur: 60 + 20 * (k % 4), angle: k * 1.1, onde: 0.6, pas: 0.01, pale: [222, 188, 132], ete: [176, 120, 62] });
    peindre(x, (k % 4) * 256, y + Math.floor(k / 4) * A.bout, 256, A.bout, (u, v) => { const X0 = u * 197, Y0 = v * 60, b = Math.min(X0, 197 - X0, Y0 * 1.5, (60 - Y0) * 1.5); return usee(terni(gris(E(Y0, 0, X0 + 40 * k), 0.05), X0 * 5, Y0, k + 20).map((q, i) => q * [1.05, 1.0, 0.9][i]), X0 * 5, Y0, k + 20, 0.3).map((q) => q * (1 - 0.28 * (1 - rampe(0, 10, b)))); });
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
  /** Maillage couché : fil le long de x (le grain fin de la matière suit x), puis remis le long de z par le groupe. */
  fini() {
    const g = this.geometrie(0.4), n = this.tris.length * 3, T = new Float32Array(n * 2), a = new THREE.Vector3(), b = new THREE.Vector3();
    let i = 0;
    for (const t of this.tris) { a.subVectors(t[1].p, t[0].p).cross(b.subVectors(t[2].p, t[0].p)).normalize(); for (const s of t) T.set(s.pan.uv(s.p, a), 2 * i++); }
    g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
    g.rotateY(Math.PI / 2);
    return g;
  }
}
// Boîtes d'âges différents (photo) : toutes grisées et ternies, une ou deux restées plus jaunes.
const TONS = [0xdcd8cc, 0xcac5b9, 0xb9b4aa, 0xd0cabd, 0xa8a39b, 0xdccba6, 0xb4afa7, 0xc2bcaf];
const COUV = [0xd4cec1, 0xc4beb1, 0xb9b3a8, 0xccc4b2, 0xb0aba1, 0xd0c6b0];
const debout = (m) => { m.rotation.y = -Math.PI / 2; return m; };
const MATS = [];
const boisBoite = (t) => (MATS[t] ??= matiere('woodLight', { color: NAVIGATEUR ? [...TONS, ...COUV][t] : 0xb39b75, roughness: 0.9, metalness: 0, map: NAVIGATEUR ? atlas() : null }, 'wood', { grain: 0, tint: 0.42, fine: 0.05, wave: 0, fs: 17, stretch: 0.035, tache: 0, large: 0, craie: 0 }));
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
  return debout(new THREE.Mesh(t.fini(), boisBoite(Math.floor(r(0, 7.99)))));
}
/** 7 : couvercle de contreplaqué mince, à peine plus petit que la boîte. */
function couvercle(n) {
  const r = suite(n * 5.3 + 9), t = new Planches(), w = BOITE.large / 2 - 2.5, l = BOITE.long / 2 - 7;
  // Contour manutentionné : bouts mâchés, un ou deux éclats par rive, coins cassés.
  const bord = (a, b, eclats) => { // de a à b, d : retrait vers l'intérieur
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = [-U[1], U[0]], p = [], pt = (q, d) => p.push([a[0] + U[0] * q + N[0] * d, a[1] + U[1] * q + N[1] * d]);
    const c = r() < 0.4 ? r(6, 16) : 1.5; pt(c, 0);
    const lieux = Array.from({ length: eclats }, () => r(0.06, 0.9) * L).sort((x, y) => x - y);
    let fin = c + 4;
    for (const q0 of lieux) { const q = Math.max(fin, q0), e = r(8, 34), d = r(2, 6.5); if (q + e > L - 20) continue; pt(q, 0); pt(q + e * r(0.1, 0.25), d * r(0.5, 0.9)); pt(q + e * r(0.4, 0.5), d); pt(q + e * r(0.6, 0.8), d * r(0.35, 0.8)); pt(q + e, 0); fin = q + e + 4; }
    pt(L - 1.5, 0); return p;
  };
  const cont = [...bord([-w, -l], [w, -l], 3), ...bord([w, -l], [w, l], 2), ...bord([w, l], [-w, l], 3), ...bord([-w, l], [-w, -l], 2)];
  t.panneau({ contour: cont, O: [0, 0.1, 0], U: X, V: mZ, ep: BOITE.couvercle - 0.1, casse: 0.7 }).uv = long('large', Math.floor(n / PILE.etages) * 2 + (n % PILE.etages) * 3, r() > 0.5, -w, 192);
  return debout(new THREE.Mesh(t.fini(), boisBoite(TONS.length + Math.floor(r(0, COUV.length - 0.01)))));
}

export function P01(api) {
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
    put('6', S.at(S.group(boite(n)), [x * MM, y * MM, z * MM], [0, ry, 0]), e, nom);
    put('7', S.at(S.group(couvercle(n)), [(x + (alea(n, 6) - 0.5) * 3) * MM, (y + BOITE.haut) * MM, (z + (alea(n, 7) - 0.5) * 7) * MM], [0, ry + (alea(n, 8) - 0.5) * 0.003, 0]), [0, e[1] + 0.07, e[2] - 0.45], nom);
  }
  return { view: { dir: [-0.75, 0.6, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'photo du client (P01), fiche de cotes (P02) et précisions du client ; aucun plan' };
export default { P01 };
