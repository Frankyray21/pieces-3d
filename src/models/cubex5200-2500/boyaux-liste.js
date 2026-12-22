// Cubex MRI 5200, unité MRI 2500 : liste des boyaux de la vue d'ensemble (lignes 9, 14 et 15). Chaque boyau va d'une
// prise à l'autre ; une prise est écrite une seule fois, dans le repère de la pièce qui porte l'orifice, puis posée avec
// la pièce (pose.js). Les raccords sont ceux de la bibliothèque commune (adaptateur, écrou, coude au besoin, douille) ;
// entre les deux, le boyau est une corde lourde calculée une fois par boyaux.calcul.mjs (boyaux-cordes.js) : elle tombe,
// s'appuie sur les pièces et ne traverse rien. Repère F04 : X vers l'avant (mât), Y vers le haut, +Z à droite.
//   { nom, ref, r, a, va, oa, b, vb, ob, via, tenus, mou, mat }   va, vb : direction voulue (coude) ; oa, ob : options de
//   raccord() ; via : points de passage du tracé de départ, { p, d } = collier ; couche 1 : couché sur les autres.
import * as THREE from 'three';
import { prise, prisePosee } from '../../refonte/_commun/raccords.js';
import { FRAME } from '../cubex-mri-5200/frame.js';
import { MAST } from '../cubex-mri-5200/mast.js';
import { POSE, MAT, TABLE } from './pose.js';
import { TRAJETS_BRAS } from './boyaux-bras-trajets.js';

/** Rayons extérieurs : 1/4, 3/8, 1/2, 3/4 et 1 po (raccords.js). */
export const R = { quart: 0.007, trois8: 0.009, demi: 0.011, trois4: 0.015, pouce: 0.019 };
export const PONT = 0.975; // dessus du plancher F09
/** Passe-cloison du plancher : contre-écrou de 8 mm posé sur la tôle, raccord vissé dessus. */
export const cloison = (x, z) => ({ ...prise([x, PONT + 0.008, z], [0, 1, 0]), cloison: true });

/** Même passe-cloison, vu de dessous (tôle de 25 mm). */
export const dessous = ([x, z]) => ({ ...prise([x, PONT - 0.033, z], [0, -1, 0]), cloison: true });
const M = (...p) => new THREE.Vector3(...p).applyMatrix4(MAT).toArray();
const dM = (...d) => new THREE.Vector3(...d).transformDirection(MAT).toArray();
/** Collier : boyau tenu au point p dans la direction d. */
const tenu = (p, d) => ({ p, d });

// Bancs de distributeurs 16 (7 sections) et 20 (6 sections) de la plaque F09 : orifices A / B sur la face +X (floor.js,
// valveBank, posé en (-0,21 ; 0,975 ; 0)).
const BANCS = { 16: -0.62, 20: -0.97 };
export const orifice = (banc, i, k) => prise([BANCS[banc] + 0.083, 1.0775 + i * 0.045, 0.395 + k * 0.025], [1, 0, 0]);

// Banc de commande manuel (boyaux-bras.js, corpsCommande) : sept sections derrière la plaque des leviers, deux orifices
// par section sur la face opposée aux leviers (photo du banc), nappe de boyaux qui plonge au plancher.
export const COMMANDE = { x: -0.22, y: 1.535, pas: 0.075, z: 0.3, n: 7 };

const L = [];
const boyau = (nom, ref, r, a, b, o = {}) => L.push({ nom, ref, r, a, b, ...o });

// ---------------------------------------------------------------- 15 : banc de commande
const auPontCommande = (i, k) => { const x = COMMANDE.x + k * 0.03; return i ? [x + k * (0.004 + 0.002 * i), 0.13 - i * 0.026] : [x + k * 0.046, 0.03]; }; // rang du bas : à côté de la file
for (let i = 0; i < COMMANDE.n; i++) for (const k of [-1, 1]) {
  // i : rang depuis le bas ; les rangs du haut passent par-dessus et plongent plus loin.
  const y = COMMANDE.y - (COMMANDE.n - 1 - i) * COMMANDE.pas, x = COMMANDE.x + k * 0.03;
  boyau(`commande ${i + 1}${k < 0 ? 'A' : 'B'}`, '15', R.trois8, prise([x, y, COMMANDE.z], [0, 0, -1]), cloison(...auPontCommande(i, k)),
    i === 0 ? { vb: [0, 0, 1] } : { gaine: (i + (k > 0)) % 3 ? undefined : 'vert' });
}

// ---------------------------------------------------------------- 14 : banc 20, un boyau par orifice, au plancher
// Orifices A : coude vers l'intérieur ; orifices B : sortie droite, le boyau tourne lui-même vers l'intérieur.
// Au plancher : une file, et le boyau du bas (i = 0) à côté, au bout ; côté A, tout tient entre deux raidisseurs de la tôle.
const auPont20 = (i, k) => [(k < 0 ? -0.812 : -0.6) + (i ? 0 : k * 0.036), 0.205 - (i || 6) * 0.026];
for (let i = 0; i < 6; i++) {
  boyau(`banc 20 ${i + 1}A`, '14', R.trois8, orifice(20, i, -1), cloison(...auPont20(i, -1)), { va: [0, 0, -1], ...(i ? {} : { vb: [0, 0, 1] }) });
  boyau(`banc 20 ${i + 1}B`, '14', R.trois8, orifice(20, i, 1), cloison(...auPont20(i, 1)), i ? { via: [[-0.725, 1.0775 + i * 0.045, 0.31]] } : { vb: [0, 0, 1], via: [[-0.725, 1.07, 0.35], [-0.6, 1.045, 0.225]] });
}
// Banc 16 : section 3 et orifices A des sections 4 à 7 au plancher ; les autres partent au mât.
boyau('banc 16 3A', '14', R.trois8, orifice(16, 2, -1), cloison(-0.515, 0.2), { va: [0, 0, -1] });
boyau('banc 16 3B', '14', R.trois8, orifice(16, 2, 1), cloison(-0.385, 0.12), { via: [[-0.4, 1.15, 0.33]] });
for (let i = 3; i < 7; i++) boyau(`banc 16 ${i + 1}A`, '14', R.trois8, orifice(16, i, -1), cloison(-0.515, 0.174 - (i - 3) * 0.026), { va: [0, 0, -1] });

// ---------------------------------------------------------------- 9 et 14 : faisceau du châssis au mât
// Huit boyaux : ils sortent du banc 16, se couchent sur le plancher derrière le banc de leviers et passent sous les pompes ;
// six contournent les vannes bleues, longent le bord avant du plancher jusqu'au côté gauche et pendent en ventre jusqu'au flanc
// du mât (photo de l'avant), deux passent à droite du support vers le vérin d'avance d'extension. Virages en arcs concentriques :
// les boyaux restent parallèles. c : colonne (demi-valeur : dans le creux entre deux boyaux de dessous), haut : couche du dessus.
const P1 = 0.0255, q45 = Math.SQRT1_2;
const nappe = (c, r) => {
  const haut = c % 1 !== 0, y = PONT + 0.002 + (haut ? 0.011 + Math.sqrt((0.012 + r) ** 2 - (P1 / 2) ** 2) : r), e = c * P1, a = 0.13 + e, b = 0.2 - e;
  return {
    leviers: haut ? [-0.2, y + 0.02, 0.19 + e] : tenu([-0.22, y, 0.18 + e], [1, 0, 0]), pompes: tenu([0.3, y, 0.26 + e], [1, 0, 0]),
    vannes: [[0.62, y, 0.13 + a], [0.765, y, 0.13 + a], [0.765 + a * q45, y, 0.13 + a * q45]], bord: tenu([0.895 + e, y, 0], [0, 0, -1]),
    glissiere: [[1.095 - b * q45, y + 0.012, -0.1 - b * q45], tenu([1.14, y + 0.024, -0.3 + e], [1, 0, 0])], y, z: -0.3 + e,
  };
};
const gauche = (c, r, ...suite) => { const n = nappe(c, r); return [n.leviers, n.pompes, ...n.vannes, n.bord, ...n.glissiere, ...suite.map((f) => (typeof f === 'function' ? f(n) : f))]; };
// Platine de jonction du flanc du mât (F15) : trous à 40 mm de pas, x 1,09 à 1,21 et y ± 0,02 le long du mât. Coudes à 45° :
// vers le pied pour le châssis, vers le haut pour la tête ; les quatre boyaux de chaque côté partent parallèles.
const platine = (i, j) => prisePosee(prise([1.09 + i * 0.04, -0.02 + j * 0.04, 0.192], [0, 0, 1]), MAT);
[[0, -1, 1], [1, -1, 2], [0, 1, 3], [1, 1, 2.5]].forEach(([i, k, c], n) => {
  const e = (n & 1 ? 1 : -1) * 0.02, z = (n >> 1) * 0.028;
  boyau(`banc 16 → mât ${n + 1}`, '9', R.demi, orifice(16, i, k), platine(n >> 1, n & 1), {
    va: k < 0 ? [0.7, 0, -0.7] : undefined, // coudes à 45° du côté A : ils laissent la place au virage des deux autres
    vb: dM(-0.7, 0, 0.7), couche: c % 1 ? 1 : 0, via: gauche(c, R.demi, (f) => [1.55, f.y - 0.01, f.z - 0.06], M(0.68, e, 0.44 + z), M(0.9, e, 0.38 + z)), mou: [1.0, 1.02, 1.05],
  });
});

// Vérin d'avance du mât (F14, 3), à double tige : le fût et ses deux orifices suivent le chariot. Orifice du bas : bossage
// plus haut, courte rallonge et coude, le boyau s'appuie sur la barre de la glissière gauche. Orifice du haut, sous la plaque du chariot : le boyau sort vers le haut,
// tourne au-dessus de la glissière et redescend le long du flanc, à côté de la platine.
const cx = MAST.carriageX + POSE.chariot;
export const AVANCE = [[cx - 0.46, 0.115], [cx + 0.46, 0.07]]; // position le long du mât, hauteur de l'orifice
const [avanceBas, avanceHaut] = AVANCE.map(([x, y]) => prisePosee(prise([x, y, 0], [0, 1, 0]), MAT));
boyau('avance, bas', '14', R.trois8, orifice(16, 3, 1), avanceBas, { droit: 3.8, vb: dM(0, 0, 1), rallonge: 0.03, gaine: 'gris', couche: 1, via: gauche(1.5, R.trois8, [1.5, 0.99, -0.31], M(0.42, -0.15, 0.44), M(0.42, 0.03, 0.39), M(0.42, 0.125, 0.315), tenu(M(0.42, 0.159, 0.2), dM(0, 0, -1))), mou: [1.02, 1.05] });
boyau('avance, haut', '14', R.trois8, orifice(16, 4, 1), avanceHaut, {
  vb: dM(1, 0, 0), gaine: 'gris', mou: [1.0, 1.02], poids: 0.2,
  via: gauche(0, R.trois8, [1.5, 0.98, -0.37], M(0.72, 0.03, 0.48), tenu(M(1.15, 0.095, 0.335), dM(1, 0, 0)), tenu(M(1.45, 0.13, 0.33), dM(1, 0.12, 0)), M(1.58, 0.19, 0.285), tenu(M(1.65, 0.205, 0.17), dM(0, 0, -1)), M(1.6, 0.175, 0.05), M(1.53, 0.135, 0.005)),
});

// Vérin d'avance d'extension (F14, 6), côté droit du mât : œil à x 1,37, fût vers le pied (mast.js, ram) ; ses deux
// raccords droits regardent la tête.
const EXT = { x: 1.37, xs: [0.188, 0.7928], y: -0.1109, z: -0.36 };
EXT.xs.forEach((d, n) => {
  const N = nappe(4 - n / 2, R.trois8), sous = PONT + 0.002 + R.trois8; // à l'avant, les deux à plat sous le raccord d'aspiration de la pompe 71
  boyau(`extension ${n ? 'pied' : 'haut'}`, '14', R.trois8, orifice(16, 5 + n, 1), prisePosee(prise([EXT.x - d, EXT.y, EXT.z], [0, 1, 0]), MAT), {
    ob: { adapt: false }, vb: dM(-0.75, 0, -0.65), gaine: 'gris', mou: [1.0, 1.03, 1.06], couche: n,
    via: [N.leviers, ...(n ? [[0.08, N.y + 0.006, 0.342]] : []), N.pompes, [0.55, sous, 0.362 + n * 0.028], [0.7, sous, 0.4 + n * 0.028], [0.8, sous + 0.004, 0.43 + n * 0.028], tenu([1.2, 1.0, 0.577 + n * P1], [1, -0.1, 0]), [1.55, 0.86, 0.64 + n * 0.03], M(EXT.x - d - 0.42, -0.2, -0.5 - n * 0.02), M(EXT.x - d - 0.18, -0.08, -0.47)],
  });
});

// ---------------------------------------------------------------- 9 : tête de rotation → platine du mât
// Un seul boyau par orifice de moteur : par-dessus le moteur, dans les trous du support du chariot (F16, 7), puis le
// long de la glissière gauche, en faisceau serré (spirale), jusqu'à une boucle d'où il redescend à la platine (photos).
const tete = (x, y, z) => M(cx + x, MAST.rodY + y, z);
/** Stations du faisceau : montée le long de la glissière, descente au droit du support 23 (F15). */
export const FAISCEAU_TETE = [[1.74, 0.25, 0.268], [2.04, 0.235, 0.274], [1.5, 0.02, 0.385]];
const F4 = (c, l, [x, y, z], s = 1) => tenu(M(x, y + s * (l - 0.5) * P1, z + (c - 0.5) * P1), dM(s, 0, 0));
[[1, 0.025, 0.2125], [1, -0.025, 0.1875], [-1, -0.025, 0.1375], [-1, 0.025, 0.1125]].forEach(([s, e, zh], n) => {
  const c = n < 2 ? 1 : 0, l = n % 2, z0 = s * 0.165 + e, [mt, md, sup] = FAISCEAU_TETE, R0 = 0.115 + (l - 0.5) * P1, z = (c - 0.5) * P1;
  boyau(`tête → platine ${n + 1}`, '9', R.demi, prisePosee(prise([cx + 0.2815, MAST.rodY + 0.1156, z0], [1, 0, 0]), MAT), platine(2 + (n < 2 ? 0 : 1), 1 - l), {
    oa: { adapt: false }, vb: dM(0.7, 0, 0.7), gaine: 'gris', rayon: 0.088, droit: 3.6, mou: [1.0, 1.01], poids: 0.3, lache: 0,
    via: [...(s > 0 ? [tete(0.4, 0.03, z0), tete(0.4, -0.12, zh)] : [tete(0.4, 0.03, z0), tete(0.385, -0.12, -0.09), tete(0.36, -0.17, 0.03)]), tete(0.426, -0.207, zh), tete(0.53, -0.235, zh + 0.01),
      F4(c, l, mt), F4(c, l, md), M(2.12 + R0 * 0.75, 0.1275 + R0 * 0.66, 0.29 + z), M(2.12 + R0, 0.1275, 0.32 + z), M(2.12 + R0 * 0.75, 0.1275 - R0 * 0.66, 0.35 + z), M(1.98, 0.02 - (l - 0.5) * P1, 0.37 + z), F4(c, l, sup, -1)],
  });
});

// ---------------------------------------------------------------- 14 : vérins des tables au pied du mât (F15)
// Du banc 20, par les passe-cloisons du plancher : les boyaux passent sous la tôle, au-dessus du longeron gauche, filent
// entre le longeron et la chenille, sortent à l'avant sous la glissière, se couchent au sol et remontent aux vérins, deux par
// vérin (photo du pied du mât).
const TABLES = [];
for (const s of [1, -1]) {
  // Vérins de mâchoires (6) et de centreurs (8) couchés sur la table : fût de rayon 24 mm, orifices refaits sur son dessus.
  for (const xc of [-0.3, -0.07]) for (const z of [0.238, 0.189]) TABLES.push({ s, q: prisePosee(prise([xc, 0.765 + 0.0225, s * z], [0, 1, 0]), TABLE(s)), r: R.quart });
  // Vérin de table (20), entre la patte du bloc de pied et l'oreille de la table : deux raccords droits tournés vers le bas.
  const A = new THREE.Vector3(-0.16, -0.1, s * 0.33), B = new THREE.Vector3(-0.16, 0.26, s * 0.33).applyMatrix4(MAT.clone().invert().multiply(TABLE(s)));
  const d = B.clone().sub(A), len = d.length(), u = d.clone().normalize(), xb1 = 0.041 + (len - 0.0836) * 0.88, cap = Math.min(0.0455, (xb1 - 0.041) * 0.12);
  for (const x of [0.041 + cap + 0.0315, xb1 - cap - 0.0315]) TABLES.push({ s, q: prisePosee({ p: A.clone().addScaledVector(u, x).add(new THREE.Vector3(-0.0652, 0, 0)), d: new THREE.Vector3(-1, 0, 0) }, MAT), r: R.trois8, adapt: false });
}
const NOMS = ['mâchoire', 'mâchoire', 'centreur', 'centreur', 'table', 'table'];
// Rang dans la nappe, de l'intérieur vers l'extérieur : ceux qui montent les premiers sont du côté du mât, rien ne se croise.
const RANG = [8, 9, 10, 11, 0, 1, 4, 5, 6, 7, 2, 3], SECTION = [1, 2, 3, 4, 5, 0];
const parCouche = TABLES.map((t, n) => ({ ...t, n })).sort((a, b) => (RANG[b.n] % 3) - (RANG[a.n] % 3)); // la couche du dessous d'abord
parCouche.forEach(({ s, q, r, adapt = true, n }) => {
  const j = n % 6, w = RANG[n], k = w & 1 ? -1 : 1, c = Math.floor(w / 3), l = w % 3, g = 0.0215, i = SECTION[w >> 1], zs = -0.27 - w * g, zc = -0.5 - c * g;
  const sol = (x, z) => [x, 0.0115, z], p = q.p, d = q.d, D0 = dessous(auPont20(i, k)), z0 = D0.p.z, au = (a, b = 0) => [p.x + d.x * a, p.y + d.y * a - b, p.z + d.z * a];
  boyau(`${NOMS[j]} ${s > 0 ? 'gauche' : 'droite'} ${(n & 1) + 1}`, '14', r, D0, q, {
    ob: { adapt }, gaine: j % 3 ? undefined : 'gris', mou: [1.0, 1.02], tours: 300,
    via: [...(k < 0 ? [[-0.815, 0.775, z0 - 0.05], [-0.73, 0.765, z0 - 0.17]] : [[-0.59, 0.795, z0 - 0.05], [-0.565, 0.79, z0 - 0.15]]), tenu([-0.49 - w * 0.0225, 0.915, -0.44], [0.5, 0, -0.87]), tenu([-0.2, 0.872 - l * g, zc], [1, 0, 0]), tenu([0.55, 0.835 - l * g, zc], [1, -0.12, 0]), tenu([1.07, 0.672 - l * 0.0235, zc], [1, -0.5, 0]), tenu(sol(1.9, zs), [1, 0, 0]),
      ...(j > 3 ? (s > 0 ? [sol(2.2, zs + 0.03), [2.5, 0.12, -0.17]] : [sol(2.4, zs + 0.03), tenu(sol(2.86 + (w - 2) * g, 0.05), [0, 0, 1]), sol(2.8, 0.42), [2.62, 0.1, 0.56]])
        : s > 0 ? [sol(2.6, zs - 0.06), sol(3.0, zs - 0.18), au(0.2, 0.32), au(0.17, 0.09)]
          : [sol(2.45, zs + 0.03), tenu(sol(2.86 + (w - 2) * g, 0.05), [0, 0, 1]), sol(3.0 + (w - 4) * g, 0.6), au(0.2, 0.32), au(0.17, 0.09)])],
  });
});

// ---------------------------------------------------------------- 14 : gros boyau d'air de 2 po (manuel F21 : clapet 2 → joint tournant)
// Il sort du clapet sous l'avant du plancher, monte devant le toit où il est bridé, passe par-dessus et pend du côté
// gauche de la machine jusqu'au bout du joint tournant, derrière la tête (photos de l'avant et du côté droit).
boyau("air, clapet → joint tournant", '14', 0.028, prise([0.77, 0.835, 0.398], [0, 0, 1]), prisePosee(prise([cx + 0.553, MAST.rodY, 0], [1, 0, 0]), MAT), {
  va: [0, 1, 0], vb: dM(-0.1, 0, 1), mou: [1.0, 1.03], rayon: 0.24, poids: 0.25, raide: 0.4, tours: 700,
  via: [[0.85, 1.35, 0.42], tenu([0.885, 1.7, 0.33], [0.03, 1, -0.25]), [0.95, 2.0, 0.12], [1.08, 2.0, -0.15], [1.25, 1.75, -0.4], [1.6, 1.32, -0.6], [2.0, 1.3, -0.62], [2.35, 1.65, -0.5]],
});

// ---------------------------------------------------------------- 9 : pompes 71 et 28 (F10)
// Aspirations : brides de l'adaptateur coudé ; le boyau contourne le poteau avant du toit et longe le bord droit du
// plancher jusqu'aux vannes 1 et 31 du réservoir.
const D45 = [Math.SQRT1_2, -Math.SQRT1_2, 0];
boyau('aspiration pompe 71', '9', 0.032, prise([0.5, 1.125, 0.39], D45), prise([-1.462, 1.07, 0.81], [1, 0, 0]), {
  va: [1, 0, 0], rayon: 0.19, droit: 3, mou: [1.0, 1.01], via: [[0.88, 1.035, 0.44], [0.97, 1.03, 0.6], [0.87, 1.0, 0.76], tenu([0.42, 0.945, 0.802], [-1, 0, 0]), tenu([-0.55, 0.945, 0.802], [-1, 0.04, 0])],
});
boyau('aspiration pompe 28', '9', 0.026, prise([0.43, 1.135, 0.563], D45), prise([-1.411, 1.07, 0.7], [1, 0, 0]), {
  va: [-0.12, -0.12, 0.98], rayon: 0.14, droit: 3, mou: [1.0, 1.01], via: [[0.43, 1.02, 0.83], [0.33, 1.012, 0.89], [0.17, 1.006, 0.87], tenu([-0.1, 1.006, 0.808], [-1, 0, 0]), tenu([-0.6, 1.006, 0.803], [-1, 0.04, -0.05])],
});
// Refoulements : le 71 descend devant le banc de leviers et passe sous les leviers jusqu'à l'entrée du banc 16 ; le 28
// passe par-dessus la plaque des leviers, où il s'appuie, et descend entre les deux bancs dans l'entrée du banc 20.
boyau('refoulement pompe 71', '9', 0.017, prise([0.04, 1.435, 0.39], [-1, 0, 0]), prise([-0.54, 1.03, 0.395], [1, 0, 0]), {
  va: [0, -1, 0], rayon: 0.11, via: [[-0.05, 1.12, 0.42], [-0.13, 1.0, 0.458], [-0.27, 0.995, 0.452]],
});
boyau('refoulement pompe 28', '9', 0.017, prise([0.07, 1.405, 0.563], [-1, 0, 0]), prise([-0.879, 1.35, 0.395], [1, 0, 0]), {
  va: [-0.7, 0.72, 0], vb: [0, 1, 0], rayon: 0.13, rallonge: 0.011, via: [[-0.2, 1.62, 0.48], [-0.5, 1.68, 0.47], [-0.72, 1.62, 0.41]],
});

// ---------------------------------------------------------------- 9 : câble de la console
const { x: xc, z: zc, rot } = POSE.console;
const prisConsole = new THREE.Vector3(-0.277, 0.4275, 0.242).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(new THREE.Vector3(xc, 0, zc));
boyau('câble console', '9', 0.0075, { p: prisConsole, d: new THREE.Vector3(0, -1, 0) }, prise([-1.08, 1.12, 0.6], [-1, 0, 0]), {
  cable: true, rayon: 0.06, mou: [1.0, 1.005], via: [[prisConsole.x - 0.06, 0.02, prisConsole.z + 0.05], [2.3, 0.01, 1.72], [1.2, 0.01, 1.68], [0, 0.01, 1.5], [-1.0, 0.01, 1.3], [-1.36, 0.22, 1.08], tenu([-1.4, 0.72, 0.93], [0, 1, -0.12]), tenu([-1.27, 1.115, 0.72], [0.45, 0.1, -0.85])],
});

// ---------------------------------------------------------------- 15 : câbles du cylindre de commande et bloc de distribution
for (const k of [0, 1]) boyau(`câble commande ${k + 1}`, '15', 0.005 + 0.002 * k, prise([-0.36, 1.635, 0.365 + 0.03 * k], [-1, 0, 0]), cloison(-0.345 - 0.045 * k, 0.33 + 0.03 * k), {
  cable: true, rayon: 0.05, gaine: k ? 'creme' : undefined, via: [[-0.42 - 0.02 * k, 1.5, 0.36 + 0.03 * k]],
});
// Bloc derrière le banc 20 (photo) : six boyaux serrés par un ruban noir et un gros voisin, du dessous de la barre au plancher.
export const BLOC = { x: -1.24, y: 1.36, z: 0.48, L: 0.25, h: 0.075 };
for (let i = 0; i < 6; i++) {
  const col = Math.floor(i / 2) - 1, l = i % 2 ? 1 : -1;
  boyau(`bloc ${i + 1}`, '15', R.trois8, prise([BLOC.x - 0.0575 + i * 0.03, BLOC.y - BLOC.h / 2, BLOC.z], [0, -1, 0]), cloison(BLOC.x + 0.005 + col * 0.034, BLOC.z + 0.02 + l * 0.02), {
    droit: 3.7, mou: [1.0, 1.01], via: [[BLOC.x + 0.005 + col * 0.0195, 1.13, BLOC.z + 0.02 + l * 0.0098]],
  });
}
boyau('bloc, gros', '15', R.pouce, prise([BLOC.x - BLOC.L / 2 + 0.02, BLOC.y - BLOC.h / 2, BLOC.z], [0, -1, 0]), cloison(BLOC.x - BLOC.L / 2 + 0.02, BLOC.z), { droit: 3.7, mou: 1 });

// ---------------------------------------------------------------- 15 : boyaux du bras (F08)
// Cloisons de raccords 19 et 20 (avant gauche) : huit passe-cloisons ; côté extérieur, un boyau par orifice des vérins
// du bras ; côté intérieur, l'alimentation vient sous le plancher des passe-cloisons du banc de commande.
const TH = (32 * Math.PI) / 180, inc = (s, h) => [0.96 + s * Math.cos(TH) + h * Math.sin(TH), 0.95 - s * Math.sin(TH) + h * Math.cos(TH)];
const xA = inc(0.16, -0.04)[0], xB = inc(0.36, -0.04)[0], XS = [xA + 0.035, xA + 0.1, xB - 0.1, xB - 0.035];
const dehors = (l, i) => prise([XS[i], l ? 0.985 : 1.065, -(FRAME.halfW + 0.068)], [0, 0, -1]);
const dedans = (l, i) => prise([XS[i], l ? 0.985 : 1.065, -(FRAME.halfW + 0.03)], [0, 0, 1]);
const { actuator: AC, dumpBase, dumpLever } = FRAME, dz = POSE.cote;
const ang = Math.atan2(dumpLever.y - dumpBase.y, dumpLever.x - dumpBase.x), uv = [Math.cos(ang), Math.sin(ang)];
// Valves d'équilibrage (14) : deux orifices de 44 mm d'entraxe sur leur face extérieure.
const valve = (s, k) => prise([AC.x + dumpBase.x + uv[0] * (0.1 + k * 0.022), AC.y + dumpBase.y + uv[1] * (0.1 + k * 0.022), s * 0.398 + dz], [0, 0, s]);
// Rangée du haut : coudes vers le haut, le boyau retombe en arche ; rangée du bas : coudes vers le bas, il passe sous la cloison,
// entre les deux glissières. Trajets sans interférence : boyaux-bras-trajets.js (un point sur trois).
const T = TRAJETS_BRAS.unite, H = [0, 1, 0], B = [0, -1, 0], entre = (i, a, b) => T[i].slice(a, b).filter((_, j) => j % 3 === 0);
const bras = (nom, a, b, o) => boyau(nom, '15', R.trois8, a, b, { ob: { adapt: false }, gaine: 'vert', mou: [1.0, 1.04, 0.97], ...o });
bras('bascule gauche 1', valve(-1, -1), dehors(0, 1), { va: [-0.3, 1, 0], vb: H, mou: [0.96, 1.0], poids: 0.4, via: [[1.13, 1.24, -0.29], [1.145, 1.272, -0.39], [1.168, 1.23, -0.5]] });
bras('bascule gauche 2', valve(-1, 1), dehors(0, 3), { va: [0.2, 1, 0], vb: H, mou: [0.96, 1.0], poids: 0.4, via: [[1.225, 1.28, -0.29], [1.225, 1.31, -0.39], [1.215, 1.27, -0.5]] });
// Valve droite : le boyau passe derrière le pied du bras.
[[-1, 0], [1, 2]].forEach(([k, i], n) => bras(`bascule droite ${n + 1}`, valve(1, k), dehors(0, i), { va: [-1, -0.4, 0], vb: H, via: [...entre(2 + n, 3, 16), [1.08 + n * 0.03, 1.13, -0.2], [1.09 + n * 0.03, 1.27, -0.38], [XS[i], 1.27, -0.51]] }));
// Trois boyaux de la rangée du bas contournent le pied avant de la cloison, sans se croiser, et remontent dans leur coude.
bras('actionneur, bas', prise([AC.x - 0.035, AC.y - 0.48, 0.0586 + dz], [0, 0, -1]), dehors(1, 1), { oa: { adapt: false }, vb: B, via: [[1.505, 0.91, -0.04], [1.475, 0.84, -0.2], [1.41, 0.815, -0.33], [1.355, 0.805, -0.44], [1.3, 0.8, -0.53], [1.215, 0.83, -0.567]] });
bras('actionneur, haut', prise([AC.x - 0.035, AC.y + 0.48, 0.0814 + dz], [0, 0, 1]), dehors(1, 3), { oa: { adapt: false }, va: [-0.75, -0.66, 0], vb: [0.8, 0.6, 0], via: [[1.42, 1.95, 0.3], ...entre(5, 6, 18), tenu([1.227, 1.436, -0.13], [-0.1, -0.93, -0.35]), [1.262, 1.29, -0.185], [1.36, 1.14, -0.44], [1.36, 1.09, -0.53]] });
bras('glissière gauche', prise([1.1, 0.8065, -0.2255], [0, 0, 1]), dehors(1, 0), { oa: { adapt: false }, va: [1, 0, 0], vb: B, rayon: 0.07, via: [[1.26, 0.802, -0.2], [1.31, 0.798, -0.28], [1.325, 0.796, -0.4], [1.3, 0.796, -0.51], [1.23, 0.796, -0.578], [1.14, 0.825, -0.584]] });
bras('glissière droite', prise([1.1, 0.8065, 0.2445], [0, 0, 1]), dehors(1, 2), { oa: { adapt: false }, va: [0.93, -0.36, 0], vb: B, rayon: 0.07, via: [[1.245, 0.73, 0.2], [1.235, 0.715, 0.07], [1.23, 0.715, -0.09], [1.265, 0.725, -0.25], [1.32, 0.745, -0.38], [1.32, 0.75, -0.47], [1.28, 0.755, -0.54], [1.2, 0.785, -0.567]] });
// Côté intérieur : alimentation depuis les quatre leviers du haut, sous le plancher puis entre le longeron et la chenille ;
// les huit boyaux entrent par la fenêtre de la cloison, à plat sur l'aile inclinée du longeron, en deux couches : celle du
// dessous monte aux coudes de la rangée du haut (sur rallonge), celle du dessus à ceux de la rangée du bas.
// Par section de levier : bascule (deux sections, un vérin chacune), glissière, actionneur rotatif.
for (const n of [4, 5, 6, 7, 0, 1, 2, 3]) {
  const l = n >> 2, i = n % 4, rang = [0, 2, 1, 3][i], h = l ? 0 : 0.05, k = i < 2 ? 1 : -1, A = dessous(auPontCommande(3 + [1, 0, 1, 0, 2, 3, 2, 3][n], k)), b = dedans(l, i);
  const x = XS[i], y = 0.8755 - (x - 1.109) * 0.62 + l * 0.022, zr = -0.503 - rang * 0.0215;
  b.p.z += h;
  boyau(`alimentation du bras ${n + 1}`, '15', R.trois8, A, b, {
    vb: B, rallonge: h, gaine: 'vert', mou: [1.0, 1.02], rayon: 0.07, droit: 3.8, via: [[A.p.x + 0.015, k > 0 ? 0.8 : 0.765, A.p.z - 0.05], tenu([-0.05 - (rang + 4 * l) * 0.0235, 0.928 - l * 0.021, -0.44], [0.5, 0, -0.87]),
      ...[0.3, 0.68].map((x) => tenu([x, (x < 0.5 ? 0.925 : 0.88) - l * 0.0215, -0.5 - rang * 0.0215], [1, x < 0.5 ? 0 : -0.15, 0])),
      [0.88, 0.81 - l * 0.0215, zr], [0.99, 0.765 - l * 0.0215, zr], [x - 0.036 + l * 0.022, y - 0.07 - l * 0.03, -0.513 - l * 0.02], tenu([x, y, -0.45], [0, 0.2, 0.98])],
  });
}

export const LISTE = L;
