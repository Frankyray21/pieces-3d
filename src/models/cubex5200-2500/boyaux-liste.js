// Cubex MRI 5200, unité MRI 2500 : liste des boyaux de la vue d'ensemble (lignes 9, 14 et 15). Chaque boyau va d'une
// prise à l'autre ; une prise est écrite une seule fois, dans le repère de la pièce qui porte l'orifice, puis posée avec
// la pièce (pose.js). Les raccords sont ceux de la bibliothèque commune (adaptateur, écrou, coude au besoin, douille) ;
// entre les deux, le boyau est une corde lourde calculée une fois par boyaux.calcul.mjs (boyaux-cordes.js) : elle tombe,
// s'appuie sur les pièces et ne traverse rien. Repère F04 : X vers l'avant (mât), Y vers le haut, +Z à droite.
//   { nom, ref, r, a, va, oa, b, vb, ob, via, tenus, mou, mat }   va, vb : direction voulue (coude) ; oa, ob : options de
//   raccord() ; via : points de passage du tracé de départ ; tenus : [p, d] colliers.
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
const auPontCommande = (i, k) => { const x = COMMANDE.x + k * 0.03; return i ? [x + k * (0.004 + 0.002 * i), 0.13 - i * 0.026] : [x + k * 0.034, 0.03]; };
for (let i = 0; i < COMMANDE.n; i++) for (const k of [-1, 1]) {
  // i : rang depuis le bas ; les rangs du haut passent par-dessus et plongent plus loin.
  const y = COMMANDE.y - (COMMANDE.n - 1 - i) * COMMANDE.pas, x = COMMANDE.x + k * 0.03;
  boyau(`commande ${i + 1}${k < 0 ? 'A' : 'B'}`, '15', R.trois8, prise([x, y, COMMANDE.z], [0, 0, -1]), cloison(...auPontCommande(i, k)),
    i === 0 ? { vb: [-k * 0.3, 0, 1] } : { gaine: (i + (k > 0)) % 3 ? undefined : 'vert' });
}

// ---------------------------------------------------------------- 14 : banc 20, un boyau par orifice, au plancher
// Orifices A : coude vers l'intérieur ; orifices B : sortie droite, le boyau tourne lui-même vers l'intérieur.
const auPont20 = (i, k) => (k < 0 ? (i ? [-0.866, 0.205 - i * 0.026] : [-0.822, 0.1]) : (i ? [-0.735, 0.205 - i * 0.026] : [-0.79, 0.045]));
for (let i = 0; i < 6; i++) {
  boyau(`banc 20 ${i + 1}A`, '14', R.trois8, orifice(20, i, -1), cloison(...auPont20(i, -1)), { va: [0, 0, -1], ...(i ? {} : { vb: [0, 0, 1] }) });
  boyau(`banc 20 ${i + 1}B`, '14', R.trois8, orifice(20, i, 1), cloison(...auPont20(i, 1)), i ? { via: [[-0.745, 1.0775 + i * 0.045 - 0.004, 0.33]] } : { vb: [0, 0, 1], via: [[-0.785, 1.065, 0.3], [-0.79, 1.035, 0.16]] });
}
// Banc 16 : section 3 et orifices A des sections 4 à 7 au plancher ; les autres partent au mât.
boyau('banc 16 3A', '14', R.trois8, orifice(16, 2, -1), cloison(-0.515, 0.2), { va: [0, 0, -1] });
boyau('banc 16 3B', '14', R.trois8, orifice(16, 2, 1), cloison(-0.405, 0.12), { via: [[-0.42, 1.15, 0.33]] });
for (let i = 3; i < 7; i++) boyau(`banc 16 ${i + 1}A`, '14', R.trois8, orifice(16, i, -1), cloison(-0.515, 0.174 - (i - 3) * 0.026), { va: [0, 0, -1] });

// ---------------------------------------------------------------- 9 et 14 : faisceau du châssis au mât
// Huit boyaux de 1/2 po : ils sortent du banc 16, se couchent sur le plancher derrière le banc de leviers, passent sous les
// pompes ; six longent le bord avant du plancher jusqu'au côté gauche et pendent en ventre jusqu'au flanc du mât (photo de
// l'avant), deux passent à droite du support vers le vérin d'avance d'extension. c : colonne, l : couche (0 dessous).
const P1 = 0.0235, D = PONT + R.demi + 0.002;
const sousLeviers = (c, l) => tenu([-0.22, D + l * P1, 0.2 + c * P1], [1, 0, 0]);
const sousPompes = (c, l) => tenu([0.3, D + l * P1, 0.2 + c * P1], [1, 0, 0]);
const bordAvant = (c, l) => tenu([0.856 + c * P1, D + l * P1, 0.0], [0, 0, -1]);
const surGlissiere = (c, l) => tenu([1.12, 0.9985 + l * P1, -0.3 + c * P1], [1, 0, 0]);
const gauche = (c, l, ...suite) => [sousLeviers(c, l), sousPompes(c, l), bordAvant(c, l), surGlissiere(c, l), ...suite];
// Platine de jonction du flanc du mât (F15) : trous à 40 mm de pas, x 1,09 à 1,21 et y ± 0,02 le long du mât.
const platine = (i, j) => prisePosee(prise([1.09 + i * 0.04, -0.02 + j * 0.04, 0.192], [0, 0, 1]), MAT);
[[0, -1], [1, -1], [0, 1], [1, 1]].forEach(([i, k], c) => {
  boyau(`banc 16 → mât ${c + 1}`, '9', R.demi, orifice(16, i, k), platine(c >> 1, c & 1), {
    via: gauche(c, 0, [1.55, 0.98, -0.36 + c * P1], M(0.72, -0.02 + (c & 1) * 0.04, 0.42), M(0.95 + (c >> 1) * 0.02, -0.02 + (c & 1) * 0.04, 0.385)), mou: [1.02, 1.05, 1.08],
  });
});

// Vérin d'avance du mât (F14, 3) : orifices refaits sur le fût de l'unité (index.js), sous le chariot. Le boyau du bas
// passe par-dessus la glissière au pied ; celui du haut remonte dans le mât, sort au-dessus du chariot et redescend.
const cx = MAST.carriageX + POSE.chariot;
export const AVANCE = { xs: [cx - 0.46, cx + 0.46], y: 0.07 };
const [avanceBas, avanceHaut] = AVANCE.xs.map((x) => prisePosee(prise([x, AVANCE.y, 0], [0, 1, 0]), MAT));
boyau('avance, bas', '14', R.trois8, orifice(16, 3, 1), avanceBas, { vb: dM(-1, 0, 0.25), gaine: 'gris', via: gauche(0, 1, [1.5, 0.98, -0.3], M(0.36, 0.12, 0.4), M(0.2, 0.19, 0.26), M(0.24, 0.16, 0.1)), mou: [1.02, 1.05] });
boyau('avance, haut', '14', R.trois8, orifice(16, 4, 1), avanceHaut, { vb: dM(1, 0, 0), gaine: 'gris', via: gauche(1, 1, [1.5, 0.98, -0.34], M(0.75, 0.0, 0.44), M(1.25, 0.06, 0.42), M(1.72, 0.1, 0.36), M(1.86, 0.19, 0.2), M(1.7, 0.15, 0.06)), mou: [1.02, 1.05] });

// Vérin d'avance d'extension (F14, 6), côté droit du mât : œil à x 1,37, fût vers le pied (mast.js, ram) ; ses deux
// raccords droits regardent la tête.
const EXT = { x: 1.37, xs: [0.188, 0.7928], y: -0.1109, z: -0.36 };
EXT.xs.forEach((d, n) => {
  boyau(`extension ${n ? 'pied' : 'haut'}`, '14', R.trois8, orifice(16, 5 + n, 1), prisePosee(prise([EXT.x - d, EXT.y, EXT.z], [0, 1, 0]), MAT), {
    ob: { adapt: false }, vb: dM(-0.75, 0, -0.65), gaine: 'gris', mou: [1.0, 1.03, 1.06],
    via: [sousLeviers(2 + n, 1), sousPompes(2 + n, 1), [0.72, 1.0, 0.44 + n * 0.03], tenu([1.2, 1.0, 0.577 + n * 0.022], [1, -0.1, 0]), [1.55, 0.86, 0.64 + n * 0.03], M(EXT.x - d - 0.42, -0.2, -0.5 - n * 0.02), M(EXT.x - d - 0.18, -0.08, -0.47)],
  });
});

// ---------------------------------------------------------------- 9 : tête de rotation → platine du mât
// Un seul boyau par orifice de moteur : par-dessus le moteur, dans les trous du support du chariot (F16, 7), puis le
// long de la glissière gauche, en faisceau serré (spirale), jusqu'à une boucle d'où il redescend à la platine (photos).
const tete = (x, y, z) => M(cx + x, MAST.rodY + y, z);
export const FAISCEAU_TETE = [[1.62, 0.27, 0.262], [2.12, 0.21, 0.285]];
const F4 = (c, l, [x, y, z], s = 1) => tenu(M(x, y + (l - 0.5) * P1, z + (c - 0.5) * P1), dM(s, 0, 0));
[[1, 0.025, 0.2125], [1, -0.025, 0.1875], [-1, -0.025, 0.1375], [-1, 0.025, 0.1125]].forEach(([s, e, zh], n) => {
  const c = n < 2 ? 1 : 0, l = n % 2, z0 = s * 0.165 + e;
  boyau(`tête → platine ${n + 1}`, '9', R.demi, prisePosee(prise([cx + 0.2815, MAST.rodY + 0.1156, z0], [1, 0, 0]), MAT), platine(2 + (n >> 1), n % 2), {
    oa: { adapt: false }, gaine: 'gris', rayon: 0.058, droit: 3.6, mou: [1.0, 1.02],
    via: [...(s > 0 ? [tete(0.4, 0.03, z0), tete(0.4, -0.12, zh)] : [tete(0.4, 0.03, z0), tete(0.385, -0.12, -0.09), tete(0.36, -0.17, 0.03)]), tete(0.426, -0.207, zh), tete(0.53, -0.226, zh),
      F4(c, l, FAISCEAU_TETE[0]), F4(c, l, FAISCEAU_TETE[1]), M(2.42 + l * 0.02, 0.14, 0.33 + c * P1), M(2.44 + l * 0.02, 0.0, 0.42 + c * P1), M(2.1, -0.02 + l * P1, 0.44 + c * 0.01), F4(c, l, [1.5, 0.02, 0.385], -1)],
  });
});

// ---------------------------------------------------------------- 14 : vérins des tables au pied du mât (F15)
// Du banc 20, par les passe-cloisons du plancher : les boyaux filent sous la tôle le long du flanc gauche, sortent à
// l'avant sous la glissière, se couchent au sol et remontent aux vérins, deux par vérin (photo du pied du mât).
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
TABLES.forEach(({ s, q, r, adapt = true }, n) => {
  const j = n % 6, i = n >> 1, k = n & 1 ? 1 : -1, c = n % 4, l = Math.floor(n / 4), g = 0.021;
  const sol = (x, z, h = 0) => [x, 0.012 + h * 0.016, z];
  const [px, , pz] = q.p.toArray(), [dx, , dz] = q.d.toArray();
  boyau(`${NOMS[j]} ${s > 0 ? 'gauche' : 'droite'} ${(n & 1) + 1}`, '14', r, dessous(auPont20(i, k)), q, {
    ob: { adapt }, gaine: j % 3 ? undefined : 'gris', mou: [1.0, 1.03], tours: 300,
    via: [tenu([-0.45, 0.885 - l * g, -0.44 - c * g], [1, 0, -0.1]), tenu([0.55, 0.82 - l * g, -0.47 - c * g], [1, -0.15, 0]), tenu([1.18, 0.55 - l * g, -0.4 - c * g], [1, -0.45, 0.1]), sol(1.75, -0.36 - c * 0.03, l), sol(2.2, -0.34 - c * 0.03, l),
      ...(s > 0 ? [sol(2.6 + j * 0.02, -0.4 - j * 0.02)] : [sol(2.66 + j * 0.025, -0.2 - j * 0.02, 1), sol(2.86 + j * 0.02, 0.25)]),
      [px + dx * 0.1 + 0.03, Math.max(0.1, q.p.y * 0.45), pz + dz * 0.1]],
  });
});

// ---------------------------------------------------------------- 14 : gros boyau d'air de 2 po (manuel F21 : clapet 2 → joint tournant)
// Il sort du clapet sous l'avant du plancher, monte devant le toit où il est bridé, passe par-dessus et pend du côté
// gauche de la machine jusqu'au bout du joint tournant, derrière la tête (photos de l'avant et du côté droit).
boyau("air, clapet → joint tournant", '14', 0.028, prise([0.77, 0.835, 0.398], [0, 0, 1]), prisePosee(prise([cx + 0.553, MAST.rodY, 0], [1, 0, 0]), MAT), {
  va: [0, 1, 0], vb: dM(-0.1, 0, 1), mou: [1.0, 1.03, 1.06], rayon: 0.2,
  via: [[0.83, 1.35, 0.46], tenu([0.872, 1.72, 0.3], [0.05, 0.92, -0.35]), [0.98, 2.02, 0.05], [1.2, 1.95, -0.35], [1.55, 1.5, -0.62], [1.95, 1.3, -0.72], [2.3, 1.6, -0.62]],
});

// ---------------------------------------------------------------- 9 : pompes 71 et 28 (F10)
// Aspirations : brides de l'adaptateur coudé ; le boyau contourne le poteau avant du toit et longe le bord droit du
// plancher jusqu'aux vannes 1 et 31 du réservoir.
const D45 = [Math.SQRT1_2, -Math.SQRT1_2, 0];
boyau('aspiration pompe 71', '9', 0.032, prise([0.5, 1.125, 0.39], D45), prise([-1.462, 1.07, 0.81], [1, 0, 0]), {
  va: [1, 0, 0], rayon: 0.2, mou: [1.0, 1.02], via: [[0.985, 1.03, 0.6], [0.8, 1.0, 0.8], [0.3, 0.95, 0.8], [-0.4, 0.94, 0.8], [-0.9, 1.0, 0.81]],
});
boyau('aspiration pompe 28', '9', 0.026, prise([0.43, 1.135, 0.563], D45), prise([-1.411, 1.07, 0.7], [1, 0, 0]), {
  va: [0, 0, 1], rayon: 0.14, mou: [1.0, 1.02], via: [[0.44, 1.04, 0.86], [0.2, 1.04, 0.8], [-0.2, 1.03, 0.785], [-0.7, 1.01, 0.735], [-1.0, 1.03, 0.72]],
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
  cable: true, rayon: 0.06, mou: 1.01, via: [[prisConsole.x - 0.06, 0.02, prisConsole.z + 0.05], [2.3, 0.01, 1.72], [1.2, 0.01, 1.68], [0, 0.01, 1.5], [-1.0, 0.01, 1.3], [-1.38, 0.25, 1.05], [-1.36, 0.8, 0.9], [-1.24, 1.1, 0.72]],
});

// ---------------------------------------------------------------- 15 : câbles du cylindre de commande et bloc de distribution
for (const k of [0, 1]) boyau(`câble commande ${k + 1}`, '15', 0.005 + 0.002 * k, prise([-0.36, 1.635, 0.365 + 0.03 * k], [-1, 0, 0]), cloison(-0.345 - 0.045 * k, 0.33 + 0.03 * k), {
  cable: true, rayon: 0.05, gaine: k ? 'creme' : undefined, via: [[-0.42 - 0.02 * k, 1.5, 0.36 + 0.03 * k]],
});
// Bloc derrière le banc 20 (photo) : six boyaux serrés par un ruban noir et un gros voisin, du dessous de la barre au plancher.
export const BLOC = { x: -1.24, y: 1.36, z: 0.36, L: 0.25, h: 0.075 };
for (let i = 0; i < 6; i++) {
  const col = Math.floor(i / 2) - 1, l = i % 2 ? 1 : -1;
  boyau(`bloc ${i + 1}`, '15', R.trois8, prise([BLOC.x + 0.005 + (i - 2.5) * 0.034, BLOC.y - BLOC.h / 2, BLOC.z], [0, -1, 0]), cloison(BLOC.x + 0.005 + col * 0.034, BLOC.z + 0.02 + l * 0.02), {
    droit: 3.7, mou: [1.0, 1.01], via: [[BLOC.x + 0.005 + col * 0.0195, 1.13, BLOC.z + 0.02 + l * 0.0098]],
  });
}
boyau('bloc, gros', '15', R.pouce, prise([BLOC.x - BLOC.L / 2 + 0.02, BLOC.y - BLOC.h / 2, BLOC.z], [0, -1, 0]), cloison(BLOC.x - BLOC.L / 2 - 0.0, BLOC.z + 0.05), { droit: 3.7, mou: [1.0, 1.01] });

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
const passage = (i) => TRAJETS_BRAS.unite[i].filter((_, j) => j % 3 === 1);
[
  ['bascule gauche 1', valve(-1, -1), dehors(1, 0)], ['bascule gauche 2', valve(-1, 1), dehors(1, 1)],
  ['bascule droite 1', valve(1, -1), dehors(1, 2)], ['bascule droite 2', valve(1, 1), dehors(1, 3)],
  // Coudes de l'actionneur rotatif (15) et du vérin de glissière (1), déjà sur les pièces (frame.js).
  ['actionneur, bas', prise([AC.x - 0.035, AC.y - 0.48, 0.0586 + dz], [0, 0, -1]), dehors(0, 0), true],
  ['actionneur, haut', prise([AC.x - 0.035, AC.y + 0.48, 0.0814 + dz], [0, 0, 1]), dehors(0, 1), true],
  ['glissière gauche', prise([1.1, 0.8065, -0.2255], [0, 0, 1]), dehors(0, 2), true],
  ['glissière droite', prise([1.1, 0.8065, 0.2445], [0, 0, 1]), dehors(0, 3), true],
].forEach(([nom, a, b, male], i) => boyau(nom, '15', R.trois8, a, b, { oa: male ? { adapt: false } : {}, ob: { adapt: false }, gaine: 'vert', via: passage(i), mou: [1.0, 1.04, 0.97] }));
// Alimentation des cloisons, depuis les quatre leviers du haut.
for (let n = 0; n < 8; n++) {
  const l = n >> 2, i = n % 4, k = n & 1 ? 1 : -1, c = n % 4;
  boyau(`alimentation du bras ${n + 1}`, '15', R.trois8, dessous(auPontCommande(3 + (n >> 1), k)), dedans(l, i), {
    gaine: 'vert', mou: [1.0, 1.03], via: [[0.0, 0.88 - l * 0.02, -0.2 - c * 0.02], tenu([0.6, 0.76 - l * 0.02, -0.46 - c * 0.02], [1, -0.3, 0]), [1.0, 0.58 - l * 0.02, -0.46 - c * 0.02], [1.2, 0.72, -0.4 + l * 0.05], [XS[i], 0.9, -0.33 + l * 0.03]],
  });
}

export const LISTE = L;
