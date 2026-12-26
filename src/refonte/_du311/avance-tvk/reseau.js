// Réseau de boyaux du mât : raccords des trousses (tés, coudes, unions, adaptateurs) et trajet de chaque boyau, d'une prise réelle à une autre.
// Mètres, repère du mât. Les prises et les points calculés sont dans boyaux.data.js, écrit par calculer.mjs : relancer celui-ci après tout
// déplacement d'une pièce ou d'un trajet. Bouts de mâles JIC : l'écrou tournant du boyau s'y pose sans autre adaptateur.
import { S, THREE, G, T, fondre, M, tole, rect, bloc } from '../outils.js';
import { prise, raccord, gaine } from '../../_commun/raccords.js';
import { D, ori, male, hexa, droit, coude, ecrouT, avance, cloison } from '../mat-tvk/commun.js';
import { DATA } from './boyaux.data.js';
import { T_G, T_D } from '../glissiere/cadre.js';

const V = (a) => new THREE.Vector3(...a);
export const RB = { 6: 0.009, 8: 0.011, 12: 0.015, 32: 0.034 };
const X = [1, 0, 0], nX = [-1, 0, 0], Y = [0, 1, 0], nY = [0, -1, 0], Z = [0, 0, 1], nZ = [0, 0, -1];

// ---------------------------------------------------------------- raccords
const bras = (d, c, dir, e) => ori(G(S.cyl(d * 0.44, d * 0.5, 'zinc', { seg: e ? 8 : 18, pos: [0, d * 0.45, 0] }), T(male(d, e), [0, d * 0.62, 0])), c, dir);
const sortie = (c, dir, d) => prise(avance(c, dir, d * 0.87), dir);
const corps = (d, c, e) => T(S.box(d * 0.98, d * 0.98, d * 0.95, 'zinc', { r: e ? 0 : d * 0.18 }), c);
/** Té ou coude à écrou tournant vissé sur le mâle q ; dirs : ses sorties mâles. */
const tournant = (q, dirs, t, e) => { const d = D[t], dir = q.d.toArray(), c = avance(q.p, dir, d * 1.55); return { o: G(ori(G(ecrouT(d, e), S.cyl(d * 0.44, d * 0.7, 'zinc', { seg: e ? 8 : 18, pos: [0, d * 1.1, 0] })), q.p.toArray(), dir), corps(d, c, e), ...dirs.map((v) => bras(d, c, v, e))), q: dirs.map((v) => sortie(c, v, d)) }; };
/** Té union (trois mâles) ou union droite (deux mâles) centré en c. */
const union = (c, dirs, t, e) => { const d = D[t]; return { o: G(dirs.length > 2 ? corps(d, c, e) : ori(hexa(d, d * 0.5, -d * 0.25), c, dirs[0]), ...dirs.map((v) => bras(d, c, v, e))), q: dirs.map((v) => sortie(c, v, d)) }; };

/** Raccords de chaque trousse : [repère, objet] et nouvelles prises. P : prises des feuilles ({ 'P150.1A': {p, d} }). */
export function raccordsDe(kit, P, e = false) {
  const o = [], q = {}, add = (ref, r, ...noms) => { o.push([ref, r.o]); (Array.isArray(r.q) ? r.q : [r.q]).forEach((x, i) => { if (noms[i]) q[noms[i]] = x; }); return r; };
  const t = (n) => P[n] || q[n], a = (v) => v.toArray(), o2 = { e };
  if (kit === 'P058') {
    // moteur droit : adaptateurs longs et tés ; moteur gauche : adaptateurs courts et coudes tournants
    for (const s of ['A', 'B']) {
      const l = droit(a(t(`P138.${s}_D`).p), X, 12, { ...o2, L: 0.85 }); add('5', l); add('1', tournant(l.q, s === 'A' ? [X, [0, 0.3, -0.954]] : [[0, 0.3, 0.954], X], 12, e), `te${s}`, `te${s}2`); // branches tournées pour passer sous le boyau d'air 45
      const c = droit(a(t(`P138.${s}_G`).p), X, 12, o2); add('4', c); add('2', tournant(c.q, [Y], 12, e), `cd${s}`);
    }
    add('3', coude(a(t('P138.haut').p), Y, Z, 6, o2), 'haut3');
  } else if (kit === 'P060') {
    for (const n of ['male1', 'femelle1', 'femelle2', 'male2']) add('1', droit(a(t(`P160.${n}`).p), a(t(`P160.${n}`).d), 6, o2), `r_${n}`);
    for (const n of ['verinGfond', 'verinGtige', 'verinDfond', 'verinDtige']) add('2', coude(a(t(`P036.${n}`).p), a(t(`P036.${n}`).d), Y, 6, o2), `d_${n}`);
  } else if (kit === 'P064') {
    // tés des vérins de cales : au-dessus des orifices, un tuyau droit vers le vérin arrière, un arqué vers le vérin avant
    for (const [n, z] of [['fond', 0.541], ['tige', 0.425]]) add('5', union([-0.038, 0.475, z], [Y, nY, X], 6, e), `${n}E`, `${n}Ar`, `${n}Av`);
    const biais = [-Math.SQRT1_2, Math.SQRT1_2, 0];
    add('3', tournant(t('P130.G9'), [biais, nZ], 6, e), 'teAv1', 'teAv1b'); add('3', tournant(t('P130.G10'), [biais, nZ], 6, e), 'teAv2', 'teAv2b');
    add('2', tournant(t('P126.T'), [nX], 6, e), 'coudeT');
    ['PA', 'PB', 'T'].forEach((n, i) => add('4', union([[-0.848, 1.15, -0.47], [-0.76, 1.15, -0.47], [-0.804, 1.15, -0.52]][i], [nY, Y], 6, e), `u${n}`, `h${n}`));
  } else if (kit === 'P084') {
    [0, 1, 2, 3].forEach((i) => add('1', union([-0.93, 1.52, -0.54 + i * 0.037], [nY, Y], 6, e), `u${i + 1}`, `h${i + 1}`));
    add('3', union([-0.44, 1.19, -0.35], [Y, nY, nX], 6, e), 'b1h', 'b1b', 'b1e'); add('3', union([-0.40, 1.13, -0.31], [Y, nY, nX], 6, e), 'b2h', 'b2b', 'b2e');
    add('3', union([-0.243, 1.235, -0.402], [Y, nY, X], 6, e), 'ce', 'cb', 'ch');
    add('2', tournant(t('P070.rotH2'), [nY], 6, e), 'rh2'); add('2', tournant(t('P070.rotB2'), [Y], 6, e), 'rb2'); add('2', tournant({ p: t('b2e') .p, d: t('b2e').d }, [nY], 6, e), 'b2e2');
  }
  return { o, q };
}

/**
 * Faisceau P088 : place de chaque boyau dans l'anneau du collier 26 (rayon utile 64,5 mm), dans le repère de l'anneau : u vers le mât (X), w vers la
 * droite (Z). Ceux qui sortent loin à droite sont au dehors du virage. Les places de départ sont serrées sans se pénétrer.
 */
const VOULU = [[-0.012, -0.036], [-0.045, -0.034], [-0.012, -0.006], [-0.045, -0.004], [-0.022, 0.018], [0.025, -0.012], [0.045, -0.012], [0.025, -0.032], [0.045, -0.032],
  [0.022, 0.006], [0.045, 0.006], [0.022, 0.022], [0.045, 0.022], [0.0, 0.018], [-0.045, 0.02], [0.015, 0.05], [0.038, 0.045], [0.022, 0.04], [0.045, 0.036], [-0.02, 0.055], [-0.04, 0.045], [-0.025, 0.036], [-0.05, 0.034], [0.005, -0.06], [-0.025, -0.06], [0.0, 0.036]];
const RANGS = (() => {
  const p = VOULU.map(([x, y], i) => ({ x, y, r: i < 4 ? 0.015 : 0.009 }));
  for (let it = 0; it < 6000; it++) {
    for (const a of p) { const l = Math.hypot(a.x, a.y), m = 0.0648 - a.r; if (l > m) { a.x *= m / l; a.y *= m / l; } }
    for (let i = 0; i < 26; i++) for (let j = 0; j < i; j++) { const a = p[i], b = p[j], dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1e-6, d = (a.r + b.r) * 1.03; if (l < d) { const k = ((d - l) / l) * 0.5; a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; } }
  }
  return p.map((a) => [a.x, a.y]);
})();
// ---------------------------------------------------------------- passe-cloisons (P088) : dans les deux plaques percées du chariot de la glissière
/** Trou de chaque passe-cloison : [côté (-1 gauche, 1 droite), rang dans T_G ou T_D de glissiere/cadre.js]. P010 et P168 montrent 20 trous à gauche et 18 à
 * droite, dont quatre grands (JIC-12, repères 13 et 14). L'ordre suit celui des boyaux du mât, pour que les nappes ne se croisent pas. */
const PLACE88 = [[1, 14], [1, 1], [1, 2], [1, 13], [1, 0], [-1, 12], [-1, 13], [-1, 14], [-1, 15], [-1, 8], [-1, 9], [-1, 10], [-1, 11], [1, 16], [1, 5], [-1, 4], [-1, 5], [-1, 6], [-1, 7], [-1, 2], [-1, 3], [-1, 0], [-1, 1], [1, 15], [1, 4], [-1, 17]];
/** Face avant des plaques et axe de l'actionneur, repère du mât (chassis-tvk/machine.js, glissiere/RELEVE.md : à vérifier si la pose change). */
const XC = -1.39725, YC = 1.458, EP = 0.0095;
export const CLOISON = PLACE88.map(([s, k], i) => { const [z, y] = (s < 0 ? T_G : T_D)[k]; return { t: i < 4 ? 12 : 6, s, p: [XC, YC + y, s * z] }; });
/** Joints JIC (P090) : unions en ligne dans la nappe, sans tôle (aucune feuille n'en montre) ; places écrites par chassis-tvk/nappes.mjs. */
export const JOINTS = DATA.joints || [...Array(12)].map((_, i) => [-2.2, 0.8, -0.5 + 0.04 * i]);
const plaque = (s) => { const r = [[0.2, -0.19], [0.337, -0.19], [0.337, 0.19], [0.2, 0.19]].map(([a, b]) => [s * a, b + YC]); return tole('x', s > 0 ? r : r.reverse(), XC - EP / 2, EP, M.rouge, (s < 0 ? T_G : T_D).map(([z, y, q]) => [s * z, YC + y, q])); };
export function cloisonContexte(e = false) { return fondre([plaque(-1), plaque(1), ...CLOISON.map((c) => cloison(c.p, X, c.t, EP, { e }).o)]); }
/** Union JIC : six-pans et deux mâles, centrée sur p, dans l'axe X. */
export const joint = (p, e = false) => union(p, [X, nX], 6, e);
export const jointsContexte = (e = false) => fondre(JOINTS.map((p) => joint(p, e).o));
export const prisesCloison = () => { const q = {}; CLOISON.forEach((c, i) => { const r = cloison(c.p, X, c.t, EP, { e: true }); q[`c${i + 1}`] = r.devant; q[`m${i + 1}`] = r.derriere; }); JOINTS.forEach((p, i) => { q[`j${i + 1}`] = joint(p, true).q[0]; }); return q; };

// ---------------------------------------------------------------- trajets : [trousse, repère, départ, arrivée, grosseur, longueur (po), passages, options]
/** Stations du faisceau : point de l'âme et direction ; la même section, sans torsion. */
const STATIONS = [[[-1.10, 1.40, -0.55], [0.12, 0.93, -0.22]], [[-1.035, 1.62, -0.625], [0.38, 0.9, -0.16]], [[-0.93, 1.84, -0.65], [0.42, 0.9, 0.05]], [[-0.835, 2.01, -0.61], [0.11, 0.9, 0.39]], [[-0.815, 2.055, -0.588], [0.11, 0.9, 0.39]], [[-0.812, 2.125, -0.552], [0.02, 0.84, 0.54]], [[-0.822, 2.19, -0.492], [-0.06, 0.5, 0.86]], [[-0.838, 2.213, -0.41], [-0.08, 0.02, 1]]];
const section = (i, k) => { const [c, d] = STATIONS[k], n = V(d).normalize(), u = V([1, 0, 0]).addScaledVector(n, -n.x).normalize(), w = u.clone().cross(n), [a, b] = RANGS[i], g = k ? 1 : 1.5; return V(c).addScaledVector(u, a * g).addScaledVector(w, b * g).toArray(); };
export const LIENS = [];
const L = (kit, ref, a, b, t, po, via = [], opt = {}) => LIENS.push({ kit, ref, a, b, t, po, via, opt, id: `${kit}.${ref}.${LIENS.filter((l) => l.kit === kit && l.ref === ref).length}` });
// --- P054 : stingers
L('P054', '4', 'P150.1A', 'P164G.fondHaut', 6, 10.25, [[-0.785, 1.48, -0.515], [-0.835, 1.50, -0.50], [-0.835, 1.57, -0.49]]); L('P054', '4', 'P150.1B', 'P164G.fondBas', 6, 10.25, [[-0.76, 1.47, -0.555], [-0.79, 1.44, -0.515]]);
L('P054', '1', 'P148.1A', 'P164D.fondHaut', 6, 29, [[-0.739, 1.69, 0.493], [-0.748, 1.56, 0.525], [-0.69, 1.46, 0.62], [-0.64, 1.51, 0.675]]); L('P054', '1', 'P148.1B', 'P164D.fondBas', 6, 29, [[-0.725, 1.58, 0.505], [-0.72, 1.40, 0.59], [-0.64, 1.40, 0.67]]);
L('P054', '2', 'P150.3AT', 'P164G.teteHaut', 6, 57, [[-0.80, 1.70, -0.66], [-0.93, 1.95, -0.52], [-0.93, 2.2, -0.50], [-0.80, 2.60, -0.47]]); L('P054', '2', 'P150.3BT', 'P164G.teteBas', 6, 57, [[-0.75, 1.52, -0.66], [-0.76, 1.25, -0.63], [-0.76, 0.75, -0.60], [-0.76, 0.42, -0.55]]);
L('P054', '3', 'P130.D3', 'P164D.teteHaut', 6, 70, [[-0.66, 1.53, 0.34], [-0.765, 1.75, 0.37], [-0.765, 2.45, 0.42], [-0.73, 2.68, 0.60], [-0.66, 2.77, 0.665]]); L('P054', '3', 'P130.D4', 'P164D.teteBas', 6, 70, [[-0.66, 1.42, 0.335], [-0.76, 1.30, 0.36], [-0.76, 0.55, 0.42], [-0.73, 0.38, 0.60], [-0.65, 0.33, 0.655]]);
L('P054', '5', 'P150.2AT', 'P130.G1', 6, 42, [[-0.80, 1.42, -0.37], [-0.76, 1.30, -0.33], [-0.66, 1.46, -0.32]]); L('P054', '5', 'P150.2BT', 'P130.G2', 6, 42, [[-0.745, 1.40, -0.38], [-0.70, 1.27, -0.35], [-0.63, 1.42, -0.335]]);
L('P054', '5', 'P130.D1', 'P148.2A', 6, 42, [[-0.66, 1.47, 0.36], [-0.745, 1.42, 0.40]]); L('P054', '5', 'P130.D2', 'P148.2B', 6, 42, [[-0.64, 1.42, 0.375], [-0.71, 1.36, 0.42], [-0.71, 1.5, 0.43]]);
L('P054', '6', 'P130.D5', 'P148.3A', 6, 43, [[-0.70, 1.425, 0.36], [-0.79, 1.45, 0.45], [-0.80, 1.62, 0.52]]); L('P054', '6', 'P130.D6', 'P148.3B', 6, 43, [[-0.68, 1.39, 0.35], [-0.76, 1.40, 0.46], [-0.77, 1.58, 0.545]]);
// sélecteur, côté centreur : derrière le mât jusqu'aux raccords rapides des unions PA et PB
L('P054', '6', 'P152.SA', 'P162.femelle1', 6, 43, [[-0.66, 1.05, 0.68], [-0.75, 1.19, 0.57], [-0.79, 1.255, 0.40], [-0.80, 1.32, 0.1], [-0.82, 1.385, -0.17], [-0.848, 1.40, -0.38], [-0.848, 1.36, -0.455]]); L('P054', '6', 'P152.SB', 'P162.male2', 6, 43, [[-0.67, 1.00, 0.70], [-0.755, 1.155, 0.58], [-0.79, 1.23, 0.41], [-0.79, 1.295, 0.1], [-0.785, 1.36, -0.17], [-0.765, 1.385, -0.38], [-0.76, 1.35, -0.455]]);
// --- P058 : boucle vers la tête
const ZB = { 1: 0.6175, 2: 0.5815, 5: 0.546, 6: 0.517, 3: 0.4865, 4: 0.45 };
const boucle = (n, dx = 0) => { const z = ZB[n]; return [[-0.4625, 1.95, z], [-0.4625, 2.259, z], [-0.4615, 2.695, z], [-0.449, 2.80, z], [-0.427, 2.93, z], [-0.389, 3.0205, z], [-0.297, 3.0585, z], [-0.15, 3.07, z], [0.02, 3.03, z], [0.16 + dx, 2.92, z], [0.23 + dx, 2.78, z], [0.235 + dx, 2.64, z], [0.17 + dx, 2.50, z]]; }, tenu = (n) => ({ rappel: 0.05, courbe: 5.6, colliers: [[-0.4625, 2.259, ZB[n]], [-0.4625, 2.695, ZB[n]], [-0.297, 3.0585, ZB[n]]] });
L('P058', '6', 'P156.boucle5', 'P046.boucle5', 6, 90, boucle(5, 0.03), tenu(5)); L('P058', '8', 'P156.boucle6', 'P046.boucle6', 8, 89, [...boucle(6, 0.03).slice(0, -1), [0.17, 2.43, 0.505], [0.03, 2.385, 0.45], [-0.08, 2.40, 0.37], [-0.14, 2.43, 0.345]], tenu(6));
L('P058', '10', 'P156.boucle3', 'P046.boucle3', 12, 89, boucle(3, -0.01), tenu(3)); L('P058', '10', 'P156.boucle4', 'P046.boucle4', 12, 89, boucle(4, 0.01), tenu(4));
L('P058', '13', 'P156.boucle1', 'P046.boucle1', 12, 85, boucle(1), tenu(1)); L('P058', '13', 'P156.boucle2', 'P046.boucle2', 12, 85, boucle(2), tenu(2));
L('P058', '15', 'P046.tete1', 'P130.verinFutHaut', 12, 44, [[-0.10, 2.85, 0.56], [-0.18, 3.10, 0.33], [-0.28, 3.10, 0.12]]);
L('P058', '16', 'P046.tete2', 'P130.verinFutBas', 12, 80, [[-0.11, 2.86, 0.47], [-0.18, 3.08, 0.34], [-0.40, 3.15, 0.20], [-0.62, 3.14, 0.15], [-0.82, 3.06, 0.10], [-0.93, 2.80, 0.05], [-0.86, 2.55, 0.01]], { versB: [-0.7, 0.7, 0], rappel: 0.12, boites: [] });
L('P058', '9', 'P046.tete3', 'teA', 12, 23, [[-0.09, 2.63, 0.44], [0.0, 2.68, 0.39], [0.13, 2.625, 0.38], [0.255, 2.59, 0.32], [0.29, 2.615, 0.22]]); L('P058', '9', 'P046.tete4', 'teB', 12, 23, [[-0.09, 2.65, 0.41], [-0.03, 2.72, 0.385], [0.06, 2.71, 0.345]]);
L('P058', '11', 'teA2', 'cdA', 12, 27, [[0.125, 2.74, 0.02], [0.13, 2.81, -0.10], [0.11, 2.80, -0.20]]); L('P058', '11', 'teB2', 'cdB', 12, 27, [[0.36, 2.676, 0.13], [0.36, 2.786, -0.02], [0.20, 2.836, -0.15]]);
L('P058', '7', 'P046.tete5', 'haut3', 6, 35, [[-0.10, 2.756, 0.46], [-0.06, 2.956, 0.27]]);
L('P058', '12', 'P156.derive1', 'P130.verinHaut', 12, 67, [[-0.515, 2.2, 0.62], [-0.515, 2.7, 0.61], [-0.50, 2.95, 0.42], [-0.42, 3.10, 0.22], [-0.32, 3.11, 0.09], [-0.31, 3.06, 0.01]]);
L('P058', '14', 'P156.derive2', 'P130.verinBas', 12, 98, [[-0.50, 1.70, 0.38], [-0.49, 1.2, 0.35], [-0.49, 0.62, 0.35], [-0.60, 0.42, 0.355], [-0.78, 0.42, 0.33], [-0.91, 0.44, 0.22], [-0.91, 0.45, 0.10], [-0.80, 0.43, 0.03], [-0.70, 0.33, 0], [-0.67, 0.20, 0]], { versB: [0, 1, 0], rappel: 0.15, boites: [] });
// --- P060 : déflecteur
L('P060', '9', 'P152.EB', 'r_femelle1', 6, 9); L('P060', '10', 'P152.EA', 'r_male2', 6, 11.5, [[-0.65, 0.92, 0.72]]);
L('P060', '8', 'r_male1', 'P052.valve1', 6, 77, [[-0.76, 0.45, 0.64], [-1.02, 0.24, 0.42], [-1.09, 0.05, 0.05], [-1.06, -0.12, -0.30], [-0.93, -0.215, -0.55]]); L('P060', '8', 'r_femelle2', 'P052.valve2', 6, 77, [[-0.74, 0.42, 0.62], [-0.99, 0.22, 0.38], [-1.06, 0.03, 0.05], [-1.0, -0.14, -0.16]]);
L('P060', '7', 'P052.cyl1', 'P050.entree', 6, 15, [[-0.50, -0.14, -0.41], [-0.49, -0.12, -0.55], [-0.54, -0.15, -0.67]]);
L('P060', '3', 'P050.sortieA', 'd_verinGfond', 6, 20, [[-0.36, -0.17, -0.575], [-0.45, -0.115, -0.635], [-0.75, -0.14, -0.64], [-0.96, -0.18, -0.50], [-1.03, -0.21, -0.33]]); L('P060', '5', 'P050.sortieB', 'd_verinDfond', 6, 41, [[-0.35, -0.17, -0.50], [-0.42, -0.115, -0.585], [-0.62, -0.13, -0.60], [-0.90, -0.17, -0.56], [-1.08, -0.21, -0.35], [-1.12, -0.23, 0.0], [-1.07, -0.23, 0.22]]);
L('P060', '4', 'P052.te', 'd_verinGtige', 6, 30, [[-0.565, -0.225, -0.325], [-0.575, -0.185, -0.365], [-0.65, -0.155, -0.385], [-0.78, -0.155, -0.39], [-0.88, -0.17, -0.41]]); L('P060', '6', 'P052.coude', 'd_verinDtige', 6, 49, [[-0.590, -0.224, -0.285], [-0.590, -0.205, -0.335], [-0.615, -0.178, -0.385], [-0.75, -0.162, -0.425], [-0.96, -0.18, -0.40], [-1.07, -0.21, -0.20], [-1.09, -0.22, 0.10], [-1.05, -0.21, 0.33], [-0.95, -0.21, 0.43]]);
// --- P064 : centreur ouvrant
L('P064', '22', 'P126.CSP1', 'P092.ouvertureGfond', 6, 20.5, [[-0.92, 0.22, -0.20]]); L('P064', '23', 'P126.CSR1', 'P092.ouvertureGtige', 6, 21.5, [[-0.92, 0.33, -0.08], [-0.86, 0.27, -0.26], [-0.80, 0.12, -0.37]]);
L('P064', '21', 'P126.CSP2', 'P092.ouvertureDfond', 6, 22, [[-0.92, 0.22, 0.20]]); L('P064', '16', 'P126.CSR2', 'P092.ouvertureDtige', 6, 22.5, [[-0.88, 0.33, 0.09], [-0.86, 0.26, 0.28], [-0.80, 0.12, 0.37]]);
// clapet du centreur (P042) vers les tés 3 ; de là, vérin de mors gauche (19, 20) et, par les tubes du mât, vérin de mors droit (17, 18)
L('P064', '11', 'P042.MA1', 'teAv1', 6, 34, [[-0.70, 0.90, -0.245], [-0.72, 0.60, -0.26], [-0.70, 0.42, -0.25]]); L('P064', '13', 'P042.MA2', 'teAv2', 6, 32.5, [[-0.68, 0.90, -0.28], [-0.75, 0.60, -0.29], [-0.74, 0.42, -0.26]]);
L('P064', '19', 'teAv1b', 'P092.morsGfond', 6, 40, [[-0.57, 0.33, -0.36], [-0.40, 0.35, -0.44], [-0.22, 0.28, -0.60], [-0.10, 0.14, -0.63]]); L('P064', '20', 'teAv2b', 'P092.morsGtige', 6, 39.5, [[-0.55, 0.27, -0.35], [-0.40, 0.29, -0.40], [-0.27, 0.27, -0.44], [-0.24, 0.13, -0.54], [-0.12, -0.03, -0.47]]);
L('P064', '17', 'P130.D9', 'P092.morsDfond', 6, 34.5, [[-0.57, 0.33, 0.34], [-0.40, 0.33, 0.42], [-0.22, 0.27, 0.59], [-0.10, 0.14, 0.63]]); L('P064', '18', 'P130.D10', 'P092.morsDtige', 6, 35, [[-0.55, 0.26, 0.33], [-0.40, 0.27, 0.39], [-0.27, 0.25, 0.44], [-0.24, 0.12, 0.54], [-0.12, -0.03, 0.47]]);
// clapet de la plaque à cales (P056) vers les tés 5, puis les quatre boyaux courts des vérins de cales
L('P064', '9', 'P056.cyl1', 'fondE', 6, 57, [[-0.54, 0.86, 0.33], [-0.42, 0.72, 0.36], [-0.22, 0.70, 0.44], [-0.09, 0.66, 0.52]]); L('P064', '10', 'P056.cyl2', 'tigeE', 6, 53, [[-0.58, 0.84, 0.34], [-0.43, 0.67, 0.36], [-0.22, 0.65, 0.39], [-0.09, 0.62, 0.42]]);
for (const n of ['fond', 'tige']) { L('P064', '8', `${n}Ar`, `P092.calesAr${n}`, 6, 7); L('P064', '8', `${n}Av`, `P092.calesAv${n}`, 6, 7, [[0.036, 0.44, n === 'fond' ? 0.53 : 0.435]]); }
// extension d'avance : sortie de côté des tés de P042, en boucle courte vers les tubes du mât (vérin droit)
L('P064', '14', 'P042.VA1T', 'P130.G8', 6, 14.75, [[-0.665, 0.98, -0.385], [-0.635, 0.90, -0.385]]); L('P064', '15', 'P042.VA2T', 'P130.G7', 6, 12, [[-0.632, 0.985, -0.35], [-0.624, 0.93, -0.35]]);
// verrou : du bloc P126 par la droite et sous le vérin de mors
L('P064', '9', 'P126.CLP', 'P092.verrouFond', 6, 57, [[-0.85, 0.06, 0.29], [-0.81, 0.055, 0.40], [-0.62, 0.04, 0.42], [-0.42, 0.01, 0.43], [-0.2, -0.08, 0.43], [0, -0.115, 0.41], [0.2, -0.09, 0.33], [0.23, -0.06, 0.23]]); L('P064', '9', 'P126.CLR', 'P092.verrouTige', 6, 57, [[-0.87, 0.03, 0.30], [-0.81, 0.025, 0.415], [-0.62, 0.01, 0.42], [-0.42, -0.02, 0.42], [-0.2, -0.10, 0.40], [0, -0.095, 0.38], [0.22, -0.05, 0.31], [0.235, 0.01, 0.23]]);
L('P064', '12', 'P126.PA', 'uPA', 6, 72, [[-0.95, 0.18, -0.24], [-0.93, 0.60, -0.45], [-0.855, 1.0, -0.47]]); L('P064', '12', 'P126.PB', 'uPB', 6, 72, [[-0.90, 0.14, -0.25], [-0.87, 0.60, -0.45], [-0.77, 1.0, -0.47]]);
L('P064', '24', 'coudeT', 'uT', 6, 180, [[-0.99, 0.0, 0.12], [-1.05, 0.07, 0.07], [-1.03, 0.18, -0.10], [-0.96, 0.60, -0.50], [-0.82, 1.0, -0.52]]);
// --- P084 : bras à tiges
L('P084', '4', 'u4', 'P070.valve1', 6, 62, [[-0.86, 1.32, -0.40], [-0.72, 1.24, -0.33], [-0.52, 1.38, -0.30], [-0.485, 1.55, -0.34]]); L('P084', '4', 'u3', 'P070.valve2', 6, 62, [[-0.86, 1.28, -0.42], [-0.72, 1.20, -0.35], [-0.50, 1.30, -0.27], [-0.48, 1.50, -0.30]]);
L('P084', '12', 'u2', 'b1e', 6, 69, [[-0.86, 1.18, -0.42], [-0.70, 1.10, -0.35]]); L('P084', '12', 'u1', 'b2e2', 6, 69, [[-0.86, 1.10, -0.44], [-0.72, 0.98, -0.36], [-0.50, 0.98, -0.30]]);
L('P084', '6', 'b1h', 'P070.rotH1', 6, 23, [[-0.42, 1.40, -0.36]]); L('P084', '6', 'b2h', 'rh2', 6, 23, [[-0.40, 1.33, -0.36], [-0.40, 1.42, -0.52]]);
L('P084', '10', 'b1b', 'P070.rotB1', 6, 23, [[-0.42, 1.0, -0.36]]); L('P084', '11', 'b2b', 'rb2', 6, 27, [[-0.40, 1.02, -0.36], [-0.40, 0.92, -0.52]]);
L('P084', '8', 'P070.cyl1', 'ce', 6, 46, [[-0.47, 1.29, -0.53], [-0.36, 1.28, -0.50], [-0.29, 1.42, -0.47]], { courbe: 5.6, rappel: 0.03, colliers: [[-0.243, 1.383, -0.388]] });
L('P084', '5', 'ch', 'P070.pinceH_fond', 6, 16, [[-0.165, 1.25, -0.40]]); L('P084', '5', 'cb', 'P070.pinceB_fond', 6, 16, [[-0.232, 1.067, -0.394]], { colliers: [[-0.2325, 1.067, -0.394]] });
L('P084', '7', 'P070.cyl2', 'P070.pinceH_tige', 6, 36, [[-0.46, 1.24, -0.47], [-0.33, 1.13, -0.48], [-0.17, 1.22, -0.35]]); L('P084', '9', 'P070.cyl2bis', 'P070.pinceB_tige', 6, 50, [[-0.45, 1.26, -0.44], [-0.36, 1.12, -0.49], [-0.27, 1.13, -0.42], [-0.18, 0.99, -0.33]], { colliers: [[-0.2515, 1.067, -0.388]] });
// --- P088 : cloison du châssis vers le mât, par l'anneau du collier 26 ; P090 : de la cloison vers les joints du châssis
const FA = [['13', 'P156.bas1', 154], ['13', 'P156.bas2', 154], ['14', 'P156.bas3', 154], ['14', 'P156.bas4', 154], ['12', 'P156.bas5', 146], ['1', 'P042.VB1', 121.5], ['1', 'P042.VB2', 121.5], ['2', 'P042.MB1', 122], ['2', 'P042.MB2', 122],
  ['3', 'P130.G3', 122.5], ['3', 'P130.G4', 122.5], ['4', 'P130.G5', 123], ['4', 'P130.G6', 123], ['5', 'P056.valve1', 123.5], ['5', 'P056.valve2', 123.5], ['6', 'P150.2A', 124], ['6', 'P150.2B', 124], ['7', 'P150.3A', 124.5], ['7', 'P150.3B', 124.5], ['8', 'h1', 125], ['8', 'h2', 125], ['9', 'h3', 140], ['9', 'h4', 140], ['10', 'P152.PA', 148], ['10', 'P152.PB', 148], ['11', 'hT', 180]];
FA.forEach(([ref, b, po], i) => {
  const droite = [2, 3, 4, 5, 6][i] ?? { 13: 8, 14: 9, 23: 0, 24: 1 }[i]; // boyaux qui passent derrière le mât vers la droite, en nappe étagée
  const g = i < 4 ? 12 : 6, c = CLOISON[i].p, u = i % 6, S0 = (droite === undefined ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6, 7]).map((k) => section(i, k)), v = [g > 6 ? [-1.153, c[1] + 0.07, c[2]] : [-1.19, c[1] + 0.055, c[2]], ...S0];
  if (droite !== undefined) {
    const n = droite, r = n >> 1, x = -0.84 - (n % 2) * 0.035, y = [2.270, 2.243, 2.209, 2.182, 2.158][r], z = [0.40, 0.372, 0.338, 0.311, 0.287][r]; v.push([x, y, -0.25], [x, y - 0.01, 0.05], [x, y - 0.13, z - 0.03], [x, 1.70, z]);
    if (i < 5) { const k = [4, 3, 1, 0, 2][i], zb = [0.60, 0.555, 0.485, 0.445, 0.522][i]; v.push([-0.68, 1.345 - k * 0.031, 0.335], [-0.49, 1.365 - k * 0.031, zb - 0.03]); }
    else if (n > 7) v.push([x, 1.45, z], [-0.73, 1.19, 0.33], [-0.60 - (n - 8) * 0.036, 1.13, 0.365]);
    else v.push([x - 0.01, 1.50, 0.47], [-0.80, 1.32, 0.60], [-0.57, 1.18 - n * 0.05, 0.70]);
  } else if (b === 'hT') v.push([-0.85, 2.0, -0.43], [-0.852, 1.85, -0.46], [-0.82, 1.35, -0.52]);
  else if (b[0] === 'h') { const j = i - 19, z = -0.54 + j * 0.037, x = -0.876 - (j % 2) * 0.022, xh = -0.93, z1 = -0.432 + (j >> 1) * 0.023; v.push([x, 2.03, z1 + 0.004], [x, 1.92, z1], [xh, 1.70, z]); }
  else if (b.startsWith('P150')) { const j = i - 15, z = [-0.493, -0.468, -0.592, -0.567][j], x = -0.826 + (j % 2) * 0.023, z1 = -0.433 + (j >> 1) * 0.023; v.push([x, 2.03, z1 + 0.01], [x, 1.93, z1], [-0.868, 1.70, z], [-0.868, 1.56, z], [-0.81, 1.45, z]); }
  else if (b.startsWith('P042')) { const j = i - 5, x = -0.824 + (j % 2) * 0.024, z = -0.311 + (j >> 1) * 0.024; v.push([x, 2.08, z + 0.004], [x, 1.85, z], [x, 1.48, z], [b.endsWith('1') ? -0.675 : -0.638, 1.24, b[5] === 'V' ? -0.275 : -0.236]); }
  else { const j = i - 9, y = 1.512 - j * 0.037, x = -0.824 + (j % 2) * 0.024, z = -0.337 - (j >> 1) * 0.024; v.push([x, 2.06, z + 0.004], [x, 1.85, z], [x, y + 0.13, -0.355], [-0.70, y, -0.345]); }
  L('P088', ref, `c${i + 1}`, b, g, po, v, { colliers: S0 });
});
[60.5, 61, 61.5, 62, 69, 69, 69, 69, 76, 78, 80, 82].forEach((po, i) => { const j = JOINTS[i], m = CLOISON[i + 14].p; L('P090', String(i < 4 ? i + 1 : i < 8 ? 5 : i - 2), `m${i + 15}`, `j${i + 1}`, 6, po, [[-1.7, (m[1] + j[1]) / 2 - 0.12, m[2]], [-2.2, (m[1] + j[1]) / 2 - 0.12, j[2]]]); });
// --- P032 : air de 2 po (repères 45, 46, 47)
L('P032', '45', 'P046.airTete', 'coude43', 32, 20, [], { tete: 1, courbe: 4 });
L('P032', '46', 'P156.airBas', 'air46', 32, 162, [[-0.62, 1.0, 0.75], [-0.75, 0.36, 0.73], [-1.02, 0.09, 0.60], [-1.16, 0.26, 0.30]]);
L('P032', '47', 'P156.airHaut', 'P046.air', 32, 85, [[-0.60, 2.15, 0.74], [-0.54, 2.55, 0.76], [-0.36, 2.82, 0.74], [-0.14, 2.88, 0.70]]);

// Volumes à contourner (m) : mât, stingers, supports, châssis du bras, corps du centreur, blocs.
export const BOITES = [
  [-0.79, -0.47, -0.06, 3.05, -0.2125, 0.2125], [-0.67, -0.56, 0.1, 2.95, 0.4365, 0.5485], [-0.67, -0.56, 0.1, 2.95, -0.5485, -0.4365],
  ...[2.672, 1.8934, 1.6866, 0.6756, 0.499].map((y) => [-0.71, -0.52, y - 0.045, y + 0.045, -0.565, -0.2125]), ...[2.672, 1.694, 0.499].map((y) => [-0.71, -0.52, y - 0.045, y + 0.045, 0.2125, 0.565]),
  [-0.722, -0.535, 0.45, 1.89, -0.60, -0.578], [-0.378, -0.21, 0.4, 1.85, -0.35, -0.281], [-0.18, 0.2, -0.05, 0.219, -0.36, 0.36], [-0.36, 0.36, -0.60, -0.3, -0.6, 0.6], [-0.95, -0.81, -0.01, 0.2, -0.08, 0.08], [-0.775, -0.70, 1.80, 1.97, 0.43, 0.56], [-0.775, -0.69, 1.60, 1.74, -0.59, -0.46], [-1.0, -0.5, -0.12, -0.02, 0.21, 0.40], [-1.0, -0.5, -0.12, -0.02, -0.40, -0.21],
];
export const priseLibre = () => ({ air46: prise([-1.40, 0.51, 0.05], [1, 0, 0]) });

/** Trajet tenu par ses passages : poutre encastrée aux deux bouts, rappelée doucement vers le tracé, sans pli, hors des volumes pleins. */
export function trajet(A, B, r, via, { rappel = 0.02, colliers = [], boites = BOITES, courbe = r < 0.012 ? 7.5 : 5.8, tete = 3 } = {}) {
  const t = tete * r, pts = [A.p, A.p.clone().addScaledVector(A.d, t), ...via.map(V), B.p.clone().addScaledVector(B.d, t), B.p], c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n = Math.max(12, Math.min(130, Math.round(c.getLength() / Math.max(0.012, 1.3 * r)))), o = c.getSpacedPoints(n), p = o.map((v) => v.clone()), seg = c.getLength() / n, k = Math.max(1, Math.round((1.6 * r) / seg));
  const fixe = new Set([0, n]), m = new THREE.Vector3(), v = new THREE.Vector3(), w = o.map((q) => (colliers.some((x) => q.distanceTo(V(x)) < 0.02) ? 0.5 : rappel));
  for (let j = 1; j <= k; j++) { p[j].copy(A.p).addScaledVector(A.d, seg * j); p[n - j].copy(B.p).addScaledVector(B.d, seg * j); fixe.add(j); fixe.add(n - j); }
  const pas = (it) => {
    for (let i = 2; i <= n - 2; i++) if (!fixe.has(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(m, it < 560 ? 0.85 : 0.2).lerp(o[i], w[i] * (it < 300 ? 1 : it < 560 ? 0.4 : 0.1)); }
    for (const e of [2, 4, 7]) {
      if (e > n) continue; const an = (e * seg) / (2 * courbe * r); if (an > 1.3) continue; const c0 = 2 * courbe * r * Math.sin(an);
      for (let i = 0; i + e <= n; i++) { v.copy(p[i + e]).sub(p[i]); const l = v.length() || 1e-6; if (l >= c0) continue; const f = fixe.has(i), h = fixe.has(i + e); if (f && h) continue; const q = ((l - c0) / l) * (f || h ? 0.9 : 0.45); if (!f) p[i].addScaledVector(v, q); if (!h) p[i + e].addScaledVector(v, -q); }
    }
    for (let i = 2; i <= n - 2; i++) if (!fixe.has(i)) for (const [x0, x1, y0, y1, z0, z1] of boites) {
      const q = p[i]; if (q.x > x0 - r && q.x < x1 + r && q.y > y0 - r && q.y < y1 + r && q.z > z0 - r && q.z < z1 + r) { const f = [[q.x - x0 + r, 'x', x0 - r], [x1 + r - q.x, 'x', x1 + r], [q.y - y0 + r, 'y', y0 - r], [y1 + r - q.y, 'y', y1 + r], [q.z - z0 + r, 'z', z0 - r], [z1 + r - q.z, 'z', z1 + r]].sort((a, b) => a[0] - b[0])[0]; q[f[1]] = f[2]; }
    }
  };
  return { p, r, seg, fixe, pas };
}
/** Écarte les boyaux qui se touchent (grille de 6 cm), à chaque pas du calcul ; les raccords (fixes) repoussent aussi les boyaux voisins. */
export function ecarter(L) {
  const G6 = new Map(), T0 = 0.06, a = new THREE.Vector3(), tg = new THREE.Vector3(), pr = new THREE.Vector3();
  L.forEach((b, i) => b.p.forEach((q, j) => { const k = `${Math.floor(q.x / T0)},${Math.floor(q.y / T0)},${Math.floor(q.z / T0)}`; if (!G6.has(k)) G6.set(k, []); G6.get(k).push([i, j]); }));
  L.forEach((b, i) => { for (let j = 1; j < b.p.length - 1; j++) {
    const q = b.p[j], [x, y, z] = [q.x, q.y, q.z].map((u) => Math.floor(u / T0));
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const [i2, j2] of G6.get(`${x + dx},${y + dy},${z + dz}`) || []) {
      if (i2 <= i) continue; const c = L[i2]; const h0 = c.p[j2]; let h = h0; const d = (b.r + c.r) * (b.faisceau && c.faisceau ? 1.06 : 1.1); a.copy(q).sub(h0);
      // point le plus proche sur les deux tronçons voisins de l'autre boyau, pas seulement sur ses nœuds
      { const s1 = c.p[a.dot(tg.copy(c.p[Math.min(j2 + 1, c.p.length - 1)]).sub(c.p[Math.max(j2 - 1, 0)])) > 0 ? Math.min(j2 + 1, c.p.length - 1) : Math.max(j2 - 1, 0)]; tg.copy(s1).sub(h0); const k = tg.lengthSq() > 1e-9 ? Math.max(0, Math.min(0.5, a.dot(tg) / tg.lengthSq())) : 0; h = pr.copy(h0).addScaledVector(tg, k); a.copy(q).sub(h); }
      let l = a.length(); if (l >= d) continue; if (l < 1e-5) { a.set(0.001, 0.0007, -0.0008); l = a.length(); }
      const f = b.fixe.has(j) || b.r > 0.03, g = c.fixe.has(j2) || c.r > 0.03; /* les gros boyaux d'air ne cèdent pas : les autres les contournent */ if (f && g) continue; const u = ((d - l) / l) * 0.5; if (!f) q.addScaledVector(a, g ? 2 * u : u); if (!g) h0.addScaledVector(a, f ? -2 * u : -u);
    }
  } });
}

/** Raccord vu comme un petit boyau fixe, plus gros : les voisins s'en écartent. */
const bras3 = (p, q, r) => { const n = Math.max(3, Math.ceil(p.distanceTo(q) / (0.9 * r))), P = [...Array(n + 1)].map((_, i) => p.clone().lerp(q, i / n)); return { p: [P[0], ...P, P[n]], r: 1.3 * r, fixe: { has: () => true } }; };
/** Bouts allégés de la vue d'ensemble : mêmes cotes que raccord(), moins de facettes. */
const memo = {};
function bout(q, r, vers, adapt, e) {
  if (r > 0.03) { // boyau d'air de 2 po : écrou et douille courts (le n° 45 n'a que 20 po)
    const k = `air${e}`, n = e ? 14 : 32, g = (memo[k] ||= fondre([T(S.nut(2.42 * r, 0.95 * r, 'zinc'), [0, 0.48 * r, 0]), S.lathe([[1.1 * r, 0.9 * r], [1.1 * r, 1.2 * r], [0.72 * r, 1.4 * r], [0.72 * r, 1.75 * r], [1.2 * r, 1.85 * r], ...[0, 1, 2, 3].flatMap((i) => [[1.27 * r, (1.95 + i * 0.5) * r], [1.27 * r, (2.2 + i * 0.5) * r], [1.2 * r, (2.28 + i * 0.5) * r], [1.2 * r, (2.4 + i * 0.5) * r]]), [1.24 * r, 4.05 * r], [0.98 * r, 4.05 * r], [0.98 * r, 3 * r]], 'zinc', { seg: n })]));
    return { objet: ori(g.clone(), q.p.toArray(), q.d.toArray()), p: q.p.clone().addScaledVector(q.d, 2.6 * r), d: q.d.clone() };
  }
  if (!e || vers) return raccord(q, r, { vers, adapt });
  const g = (memo[`${r}${adapt}`] ||= (() => { const b = adapt ? 0.95 * r : 0, n = r > 0.02 ? 12 : 7, y = b + 1.5 * r; return [fondre([S.lathe([[adapt ? 1.2 * r : 0.6 * r, 0], [1.4 * r, b], [1.4 * r, b + 0.95 * r], [0.7 * r, b + 1.5 * r]], 'zinc', { seg: 6 }), S.lathe([[0.7 * r, y - 0.2 * r], [0.66 * r, y + 0.45 * r], [1.34 * r, y + 0.8 * r], [1.34 * r, y + 5.2 * r], [0.95 * r, y + 5.3 * r], [0.95 * r, y + 3.5 * r]], 'zinc', { seg: n })]), y + 1.8 * r]; })());
  const o = ori(g[0].clone(), q.p.toArray(), q.d.toArray());
  return { objet: o, p: q.p.clone().addScaledVector(q.d, g[1]), d: q.d.clone() };
}

// ---------------------------------------------------------------- lecture des données et pose
const lu = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, { p: V(v.slice(0, 3)), d: V(v.slice(3)) }]));
export const PRISES = lu(DATA.prises);
const vus = new Map();
/** Toutes les prises : feuilles, raccords des trousses, cloison. */
export const toutes = () => { if (!vus.size) { const t = { ...PRISES, ...prisesCloison(), ...priseLibre() }; for (const k of ['P058', 'P060', 'P064', 'P084']) Object.assign(t, raccordsDe(k, t, true).q); vus.set(0, t); } return vus.get(0); };
export const NUS = /^(P132|P162|P130\.verin|P164)/; // orifices nus : l'adaptateur vient avec le boyau
/** Raccords des deux bouts et trajet d'un boyau ; calculer : refait la corde au lieu de lire les points. */
export function boyau(l, t = toutes(), { e = false, calculer = false } = {}) {
  const r = RB[l.t], [A, B] = [t[l.a], t[l.b]]; if (!A || !B) throw new Error(`Prise inconnue : ${A ? l.b : l.a}`);
  const { versA = null, versB = null, ...o } = l.opt, a = bout(A, r, versA, NUS.test(l.a), e), b = bout(B, r, versB, NUS.test(l.b), e);
  let pts;
  if (calculer) return Object.assign(trajet(a, b, r, l.via, o), { faisceau: l.kit === 'P088', embouts: [[A, a], [B, b]].map(([q, x]) => bras3(q.p, x.p, r)) });
  pts = DATA.points[l.id]; if (!pts) throw new Error(`Trajet à calculer (calculer.mjs) : ${l.id}`);
  const q = []; for (let i = 0; i < pts.length; i += 3) q.push(new THREE.Vector3(pts[i], pts[i + 1], pts[i + 2])); q[0] = a.p; q[q.length - 1] = b.p;
  const L1 = q.reduce((s, p, i) => (i ? s + p.distanceTo(q[i - 1]) : 0), 0), m = e ? gaine(q, r, 'hose', { radial: r > 0.02 ? 9 : 6, pas: Math.max(3.4, L1 / (r * 40)) }) : gaine(q, r, 'hose', { radial: r > 0.0125 ? 12 : 9 });
  m.userData.boyau = l.id; return { g: G(m, a.objet, b.objet) }; // boyau : identifiant, pour chassis-tvk/polir.mjs
}
/** Axe d'un boyau, tiré des données (contacts.mjs). */
export const axe = (l, t = toutes()) => { const P = DATA.points[l.id], p = [t[l.a].p.clone()]; for (let i = 0; i < P.length; i += 3) p.push(new THREE.Vector3(P[i], P[i + 1], P[i + 2])); p.push(t[l.b].p.clone()); return { p }; };
/** Trousse posée : raccords puis boyaux. rendre(repère, objet, rang) ; sans(id) : boyau retracé ailleurs (machine complète), place gardée vide. */
export function poserTrousse(kit, rendre, e = false, sans = () => false) {
  const n = {}, dire = (ref, o) => { rendre(ref, o, n[ref] || 0); n[ref] = (n[ref] || 0) + 1; };
  if (raccordsDe(kit, toutes(), e).o.length) for (const [ref, o] of raccordsDe(kit, toutes(), e).o) dire(ref, fondre(o));
  for (const l of LIENS) if (l.kit === kit) dire(l.ref, sans(l.id) ? Object.assign(G(), { name: l.id }) : boyau(l, toutes(), { e }).g);
}
