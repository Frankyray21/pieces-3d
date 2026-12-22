// Cubex MRI 5200, unité MRI 2500 : liste des boyaux de la vue d'ensemble (lignes 9, 14 et 15). Chaque boyau va d'une
// prise à l'autre ; une prise est écrite une seule fois, dans le repère de la pièce qui porte l'orifice, puis posée avec
// la pièce (pose.js). Les raccords sont ceux de la bibliothèque commune (adaptateur, écrou, coude au besoin, douille) ;
// entre les deux, le boyau est une corde lourde calculée une fois par boyaux.calcul.mjs (boyaux-cordes.js) : elle tombe,
// s'appuie sur les pièces et ne traverse rien. Repère F04 : X vers l'avant (mât), Y vers le haut, +Z à droite.
//   { nom, ref, r, a, va, oa, b, vb, ob, via, tenus, mou, mat }   va, vb : direction voulue (coude) ; oa, ob : options de
//   raccord() ; via : points de passage du tracé de départ ; tenus : [p, d] colliers.
import { prise } from '../../refonte/_commun/raccords.js';

/** Rayons extérieurs : 1/4, 3/8, 1/2, 3/4 et 1 po (raccords.js). */
export const R = { quart: 0.007, trois8: 0.009, demi: 0.011, trois4: 0.015, pouce: 0.019 };
export const PONT = 0.975; // dessus du plancher F09
/** Passe-cloison du plancher : contre-écrou de 8 mm posé sur la tôle, raccord vissé dessus. */
export const cloison = (x, z) => ({ ...prise([x, PONT + 0.008, z], [0, 1, 0]), cloison: true });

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
for (let i = 0; i < COMMANDE.n; i++) for (const k of [-1, 1]) {
  // i : rang depuis le bas ; les rangs du haut passent par-dessus et plongent plus loin.
  const y = COMMANDE.y - (COMMANDE.n - 1 - i) * COMMANDE.pas, x = COMMANDE.x + k * 0.03;
  const zp = 0.13 - i * 0.026;
  boyau(`commande ${i + 1}${k < 0 ? 'A' : 'B'}`, '15', R.trois8, prise([x, y, COMMANDE.z], [0, 0, -1]), cloison(x + k * (0.004 + 0.002 * i), zp),
    i === 0 ? { vb: [-k * 0.3, 0, 1], b: cloison(x + k * 0.034, 0.03) } : { gaine: (i + (k > 0)) % 3 ? undefined : 'vert' });
}

// ---------------------------------------------------------------- 14 : banc 20, un boyau par orifice, au plancher
for (let i = 0; i < 6; i++) {
  // Orifices A : coude vers l'intérieur ; orifices B : sortie droite, le boyau tourne lui-même vers l'intérieur.
  const zp = 0.205 - i * 0.026;
  boyau(`banc 20 ${i + 1}A`, '14', R.trois8, orifice(20, i, -1), i ? cloison(-0.866, zp) : cloison(-0.822, 0.1), { va: [0, 0, -1], ...(i ? {} : { vb: [0, 0, 1] }) });
  boyau(`banc 20 ${i + 1}B`, '14', R.trois8, orifice(20, i, 1), i ? cloison(-0.735, zp) : cloison(-0.79, 0.045), i ? { via: [[-0.745, 1.0775 + i * 0.045 - 0.004, 0.33]] } : { vb: [0, 0, 1], via: [[-0.785, 1.065, 0.3], [-0.79, 1.035, 0.16]] });
}

export const LISTE = L;
