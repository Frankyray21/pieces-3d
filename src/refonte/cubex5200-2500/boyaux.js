// Boyaux de l'unité 2500. Chaque boyau va d'un orifice du modèle à un autre, selon les fonctions du manuel (bancs 16 et 20
// de F09, collecteur de retour 32 et banc de translation 16 de F11, cloisons 19 à 21 de F08, console 23 de F15) et les
// trajets des photos. Repère de la vue d'ensemble (m).
import * as THREE from 'three';
import { S, G, T, rad, M } from '../cubex-mri-5200/outils.js';
import { PORTS } from '../cubex-mri-5200/moteur.js';
import { FILTRES } from '../cubex-mri-5200/toit.js';
import { PM } from '../cubex-mri-5200/tete.js';
import { duBanc, COFFRET } from '../cubex-mri-5200/plancher.js';
import { prise } from '../_commun/raccords.js';
import { POSE, SOL, duMat, duChariot, dirMat, priseMat, priseChariot, priseFixe, mMat, fixe } from './pose.js';
import { orifice, pression, retour, versArriere } from './bancs.js';
import { mener, faisceau, spirale, ruban, te, bouchon, departBoyaux, pendre } from './gaines.js';

const v3 = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));
const mat2 = (pts) => pts.map((p) => duMat(p));
/** Orifices d'une cloison de raccords (F08, 19), colonne c et rang r ; face avant (vers le mât) ou arrière. */
const M19 = new THREE.Matrix4().makeTranslation(1.045, 1.215 + SOL, -0.56).multiply(new THREE.Matrix4().makeRotationZ(1.05)).multiply(new THREE.Matrix4().makeTranslation(0, -0.012, -0.075)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.35));
const cloison = (c, r, avant) => prise(v3([-0.115 + c * 0.046, (r - 0.5) * 0.042, avant ? 0.0045 : -0.0045]).applyMatrix4(M19), v3([0, 0, avant ? 1 : -1]).transformDirection(M19));
/** Départ d'un boyau derrière un banc : il sort droit, tombe et rejoint le plancher. */
const chute = (k, i, b, e = 0.1) => { const q = orifice(k, i, b), h = (q.p.y - 0.9) * 0.34; return [q.p.clone().addScaledVector(q.d, e + h * 0.55).add(v3([0, -0.02 - h * 0.35, 0])), q.p.clone().addScaledVector(q.d, e + h * 0.6).add(v3([k ? 0.03 : 0.05, -h * 1.7, 0])).setY(Math.max(0.93, q.p.y - 0.05 - h * 2.0))]; };

// ---------------------------------------------------------------- 9 : boyaux du manuel (pompes, réservoir, filtres), câble de console
export function boyauxMachine() {
  departBoyaux();
  const g = G(), pf = (q) => prise(fixe(q.p), q.d);
  // aspirations : vannes 1 et 31 du réservoir vers les deux pompes, couchées sur le bord du plancher
  g.add(mener(priseFixe([-1.587, 0.937, 0.7], [1, 0, 0]), pf(PORTS.aspi71), 0.0315, [[-1.3, 0.93, 0.745], [-1.05, 0.9, 0.765], [-0.75, 0.897, 0.775], [-0.5, 0.897, 0.745], [-0.34, 0.925, 0.655]], { sorte: 'noir', versB: [-0.7, -0.25, 0.68], droit: 4 }));
  g.add(mener(priseFixe([-1.588, 0.937, 0.565], [1, 0, 0]), pf(PORTS.aspi28), 0.022, [[-1.36, 0.985, 0.62], [-1.2, 0.975, 0.72], [-0.95, 0.95, 0.75], [-0.6, 0.95, 0.76], [-0.35, 0.955, 0.78]], { sorte: 'noir', versB: [-0.9, -0.25, 0.3], droit: 4 }));
  // refoulements : pompes → filtres haute pression du toit → pied des bancs (photo du groupe)
  const F = (i, s) => { const [x, z] = FILTRES[i], c = Math.cos(rad(55)), q = Math.sin(rad(55)); return priseFixe([x + s * 0.083 * c, 1.567, z - s * 0.083 * q], [s * c, 0, -s * q]); };
  g.add(mener(pf(PORTS.ref71), F(1, 1), 0.019, [[0.27, 1.36, 0.52], [0.285, 1.46, 0.33], [0.25, 1.555, 0.16], [0.17, 1.587, 0.06]], { sorte: 'jaune', droit: 4 }));
  g.add(mener(pf(PORTS.ref28), F(0, 1), 0.015, [[0.235, 1.35, 0.745], [0.27, 1.48, 0.56], [0.3, 1.55, 0.3], [0.22, 1.585, 0.09], [0.08, 1.587, 0.05]], { sorte: 'jaune', droit: 4 }));
  g.add(mener(F(1, -1), pression(1), 0.015, [[-0.265, 1.55, 0.625], [-0.3, 1.45, 0.58], [-0.23, 1.29, 0.4], [-0.235, 1.15, 0.31], [-0.29, 1.04, 0.16], [-0.44, 1.0, 0.105]], { sorte: 'jaune', droit: 4 }));
  g.add(mener(F(0, -1), pression(0), 0.015, [[-0.3, 1.578, 0.47], [-0.45, 1.565, 0.44], [-0.6, 1.53, 0.33], [-0.75, 1.42, 0.24], [-0.98, 1.25, 0.2], [-1.12, 1.05, 0.18], [-1.14, 0.97, 0.22]], { sorte: 'vert', droit: 4 }));
  // retours et drains : collecteur 32, faisceau ceinturé de ruban noir (photo du collecteur)
  const c32 = (k) => priseFixe([-1.62 + k * 0.048, 1.177, 0.555], [0, -1, 0]);
  const hb = (x, y, s) => prise(v3(duBanc(1, [x, y, -0.1])).add(v3([0, SOL, 0])), versArriere(1, [s, 0, 0]));
  const fins = [
    [retour(0), [[-1.2, 1.3, 0.24], [-1.16, 1.43, 0.26]]],
    [prise(fixe([0.112, 1.112 + 0.121, 0.476]), [0, 1, 0]), [[-0.6, 0.905, 0.11], [-0.35, 0.905, 0.115], [-0.18, 0.96, 0.25], [-0.1, 1.05, 0.36], [-0.06, 1.2, 0.38], [-0.01, 1.36, 0.42], [0.07, 1.4, 0.46]]],
    [retour(1), [[-0.82, 1.02, 0.16], [-0.72, 1.3, 0.2], [-0.65, 1.44, 0.24]]],
    [hb(-0.1285, 1.5105, -1), [[-0.86, 1.02, 0.22], [-0.74, 1.35, 0.38], [-0.71, 1.485, 0.49]]],
    [hb(0.0935, 1.4865, 1), [[-0.55, 0.92, 0.2], [-0.3, 1.0, 0.24], [-0.24, 1.35, 0.33], [-0.27, 1.49, 0.41]]],
  ];
  const lien = [[-1.47, 1.0, 0.5], [-1.41, 0.95, 0.44], [-1.3, 0.91, 0.35]], f = faisceau(lien, fins.map(() => 0.009), { tour: 0.15, pas: 0.06 });
  fins.forEach(([q, via], i) => g.add(mener(c32(i), q, 0.009, [...f[i], [-1.12 + i * 0.012, 0.9 + (i % 3) * 0.012, 0.2 + i * 0.012], ...via], { sorte: i % 2 ? 'vert' : 'noir' })));
  g.add(ruban([[-1.475, 1.02, 0.505], [-1.42, 0.96, 0.45], [-1.385, 0.94, 0.42]], 0.032), bouchon(c32(5), 0.009));
  // moteurs de chenille : banc de translation 16 du dessus du réservoir, par la fenêtre du plancher
  for (const k of [0, 1]) for (const b of [0, 1]) {
    const s = k ? 1 : -1, z = -0.29 + k * 0.05, A = b ? priseFixe([-2.235, 1.701, z], [0, 1, 0]) : priseFixe([-2.29, 1.6765, z], [0, 1, 0]), dz = (k * 2 + b - 1.5) * 0.022;
    g.add(mener(A, priseFixe([-1.178 + s * (b ? 0.022 : -0.022), 0.449, s * 0.246], [0, 0, -s]), 0.0085, [[-2.0, 1.72 + b * 0.02, -0.24 + dz], [-1.83, 1.665, -0.23 + dz], [-1.66, 1.56, -0.2 + dz], [-1.45, 1.36, -0.16 + dz], [-1.3, 1.05, -0.1 + dz], [-1.2, 0.8, -0.04 + dz], [-1.17 + dz * 0.6, 0.58, s * 0.02], [-1.178 + s * (b ? 0.022 : -0.022), 0.48, s * 0.11]], { sorte: 'noir', versA: [1, 0.15, 0.05], droit: 6 }));
  }
  g.add(cable());
  return g;
}
/** Câble de la console : prise arrière du pupitre, au sol le long du flanc droit, par-dessus la chenille, coffret 10. */
function cable() {
  const { x, z, rot } = POSE.console, C = Math.cos(rot), Q = Math.sin(rot), P = ([a, y, c]) => [x + a * C + c * Q, y, z - a * Q + c * C];
  const A = prise(P([0, 0.876, -0.212]), [-Q, 0, -C]), B = prise(v3(duBanc(0, [COFFRET[0] + DECAL - 0.171, COFFRET[1] - 0.12, COFFRET[2] + 0.05])).add(v3([0, SOL, 0])), versArriere(0, [-1, 0, 0]));
  const s = 0.0085;
  return mener(A, B, 0.0085, [P([0, 0.78, -0.3]), P([0.01, 0.4, -0.3]), P([0.02, 0.1, -0.31]), [2.86, s, 1.18], [2.62, s, 1.5], [2.3, s, 1.62], [1.8, s, 1.42], [1.2, s, 1.5], [0.5, s, 1.32], [-0.1, s, 1.4], [-0.5, s, 1.2], [-0.72, 0.05, 1.02], [-0.8, 0.4, 0.93], [-0.83, 0.78, 0.895], [-0.85, 0.9, 0.87], [-0.9, 0.985, 0.82], [-0.96, 1.05, 0.79]], { sorte: 'noir', tenue: 0.12, onde: 0.03 });
}
export const DECAL = 0.1;      // coffrets écartés des leviers, comme sur la photo du banc

// ---------------------------------------------------------------- 14 : bancs, faisceau châssis-mât, tête, pied du mât
const R = 0.0095;
export function boyauxPhotos() {
  const g = G();
  // --- faisceau A : banc de forage (et tables) → derrière la pompe, par-dessus les rails, → mât
  const cheminA = [[-0.36, 0.925, 0.165], [-0.2, 0.92, 0.24], [-0.07, 0.91, 0.36], [0.09, 0.908, 0.425], [0.3, 0.908, 0.4], [0.45, 0.908, 0.24], [0.53, 0.93, 0.05], [0.57, 0.985, -0.09], [0.587, 1.075, -0.21], [0.655, 1.2, -0.33], [0.755, 1.255, -0.46], [0.81, 1.275, -0.61], [0.88, 1.31, -0.75], [1.0, 1.36, -0.82], [1.2, 1.4, -0.78], [1.37, 1.44, -0.66]];
  const lignes = [];      // [orifice du banc, départ, arrivée, passages près du mât, sorte]
  const con = (x, z, dessus) => priseMat([x, 1.985 + (dessus ? 0.0065 : -0.0065), z], [0, dessus ? 1 : -1, 0]);
  const TROUS = [[-0.045, -0.4], [-0.045, -0.47], [-0.09, -0.4], [-0.09, -0.47]];
  [[1, 6, 0], [1, 6, 1], [1, 5, 0], [1, 5, 1]].forEach(([k, i, b], n) => { const [x, z] = TROUS[n]; lignes.push([k, i, b, con(x, z, false), mat2([[-0.28 + n * 0.01, 1.58, -0.56], [x - 0.05, 1.68, z - 0.03]]), 'vert']); });
  // vérin d'avance : boyaux blancs le long du flanc gauche du mât (orifices du fût)
  const av = (y) => priseChariot([0.0935, y, -0.035], [1, 0, 0]);
  lignes.push([1, 0, 0, av(2.16), mat2([[-0.27, 1.62, -0.5], [-0.13, 1.72, -0.4], [0.03, 1.68, -0.37], [0.15, 1.62, -0.33], [0.24, 1.57, -0.2]]), 'blanc']);
  lignes.push([1, 0, 1, av(1.06), mat2([[-0.27, 1.5, -0.5], [-0.14, 1.25, -0.4], [-0.03, 0.95, -0.36], [0.03, 0.62, -0.365], [0.16, 0.47, -0.35], [0.24, 0.42, -0.2]]), 'blanc']);
  // pied du mât : tables (F15, 20), centreurs (8), plaque de retenue (6) ; un té sur l'orifice gauche, un pont vers la droite
  const tU = [0.891, 0.454], nV = [0.454, -0.891], uv = (u, v, s) => [0.62 + u * tU[1] + v * nV[1], s * (0.505 + u * tU[0] + v * nV[0])];
  const surTable = (u, v, y, s) => { const [x, z] = uv(u, v, s); return priseMat([x, y, z], [0, 1, 0]); };
  const L20 = Math.hypot(0.173, 0.255), dx = 0.173 / L20, dz = 0.255 / L20, w = [0.6848, -0.5615, 0.4646];
  const verT = (k, s) => priseMat([-0.157 + dx * L20 * k - w[0] * 0.03, 0.23 - w[1] * 0.03, s * (0.14 + dz * L20 * k + w[2] * 0.03)], [-w[0], -w[1], s * w[2]]);
  const pied = [];
  const montee = (n) => mat2([[-0.27, 1.42, -0.56], [-0.17 + (n % 2) * 0.022, 1.12, -0.47 - n * 0.006], [-0.005 + (n % 2) * 0.02, 0.84, -0.4 - n * 0.018]]);
  const pont = (A, B, via, sorte = 'vert') => pied.push(mener(A, B, 0.0072, mat2(via), { sorte }));
  for (const b of [0, 1]) {
    const v = [0.2697, 0.2418][b], o = b ? 1 : -1;
    // centreurs
    const a = te(surTable(0, v, 0.3265, -1), dirMat([b ? 0.55 : 0.25, 0, 0.5]), 0.0072, 0.07), d = surTable(0, v, 0.3265, 1);
    pied.push(a.objet);
    lignes.push([1, 3, b, a.droit, [...montee(b), ...mat2([[0.06, 0.68, -0.44 - b * 0.025], [0.2, 0.64, -0.46 - b * 0.03], [0.34 + b * 0.03, 0.61, -0.45 - b * 0.02]])], 'vert', 0.0072]);
    pont(a.cote, d, [[0.42 + b * 0.05, 0.47 + b * 0.03, -0.24], [0.4 + b * 0.05, 0.52 + b * 0.03, 0], [0.4 + b * 0.05, 0.53 + b * 0.03, 0.24], [0.42 + b * 0.03, 0.47 + b * 0.02, 0.36]]);
    // plaque de retenue : les deux vérins en parallèle
    const v6 = [0.244, 0.208][b], p = te(surTable(-0.118, v6, 0.375, -1), dirMat([0.4 * o, 0, -0.9]), 0.0072, 0.07), q = surTable(0.118, v6, 0.375, -1);
    pied.push(p.objet);
    lignes.push([1, 1, b, p.droit, [...montee(2 + b), ...mat2([[0.07, 0.7, -0.48 - b * 0.02], [0.2, 0.66, -0.52 - b * 0.03]])], 'noir', 0.0072]);
    pont(p.cote, q, []);
    // vérins de table : le long du creux du profilé, un pont derrière le mât
    const t = te(verT(0.47 + b * 0.19, -1), dirMat([-0.3, 0, -1]), 0.0072), u = verT(0.47 + b * 0.19, 1);
    pied.push(t.objet);
    lignes.push([0, 5, b, t.cote, mat2([[-0.29, 1.42, -0.55], [-0.24 + b * 0.022, 1.12, -0.5], [-0.25 + b * 0.024, 0.8, -0.52], [-0.26 + b * 0.024, 0.48, -0.55], [-0.2 + b * 0.02, 0.3 + b * 0.02, -0.5]]), 'vert', 0.0072]);
    pont(t.droit, u, [[-0.3, 0.33 - b * 0.03, -0.42], [-0.42 - b * 0.03, 0.42 + b * 0.05, -0.25], [-0.44 - b * 0.03, 0.45 + b * 0.05, 0.05], [-0.42 - b * 0.03, 0.42 + b * 0.05, 0.27], [-0.3, 0.33 - b * 0.03, 0.42]], 'noir');
  }
  const f = faisceau(cheminA, lignes.map(() => R), { tour: 0.35 });
  // Les boyaux du pied (plus nombreux) au cœur, ceux de la console autour.
  lignes.forEach(([k, i, b, fin, via, sorte, r], n) => g.add(mener(orifice(k, i, b), fin, r || R, [...chute(k, i, b), ...(k ? [] : [[-0.92, 0.925, 0.17], [-0.62, 0.925, 0.15]]), ...f[n], ...via], { sorte })));
  for (const [a, b, r] of [[3, 5, 0.045], [11, 14, 0.046]]) g.add(spirale(cheminA.slice(a, b + 1), r));
  g.add(...pied);
  // --- commande de la vanne d'air (levier AIR) et moteur de la pompe à eau (levier WATER PUMP)
  for (const b of [0, 1]) {
    g.add(mener(orifice(1, 2, b), priseFixe([0.47, 1.052, -0.42 + (b ? 0.012 : -0.012)], [1, 0, 0]), 0.0055, [...chute(1, 2, b, 0.09), [-0.35, 0.985, 0.13 + b * 0.012], [-0.2, 0.98, 0.21 + b * 0.012], [-0.07, 0.965, 0.375], [0.1, 0.958, 0.4 + b * 0.012], [0.33, 0.958, 0.37], [0.46, 0.97, 0.2 + b * 0.015], [0.526 + b * 0.012, 1.03, 0.02], [0.528 + b * 0.012, 1.13, -0.17], [0.522 + b * 0.008, 1.185, -0.33 - b * 0.02], [0.508, 1.165, -0.42 + (b ? 0.012 : -0.012)]], { sorte: 'noir', versB: [0.1, 1, 0.1] }));
    const m = prise(fixe([-1.5985, 1.49 + (b ? 0.017 : -0.017), 0.077 + (b ? 0.008 : -0.008)]), [1, 0, 0]);
    g.add(mener(orifice(1, 4, b), m, 0.0085, [[-0.66, 1.22 - b * 0.02, 0.2], [-0.8, 1.18 - b * 0.02, 0.12], [-1.05, 1.24 - b * 0.02, 0.08], [-1.35, 1.44 + (b ? 0.02 : -0.02), 0.07]], { sorte: 'vert' }));
  }
  for (const b of [0, 1]) g.add(bouchon(orifice(0, 6, b), 0.0095));     // septième tranche du banc de mise en place : pas de fonction connue
  // --- vérin d'appui et vérin d'extension : par-dessus le rail, côté droit
  const cheminD = [[-0.36, 0.92, 0.25], [-0.2, 0.92, 0.335], [-0.05, 0.91, 0.45], [0.09, 0.9, 0.55], [0.33, 0.9, 0.57], [0.5, 0.97, 0.64], [0.585, 1.14, 0.7], [0.67, 1.235, 0.735], [0.79, 1.235, 0.745], [0.93, 1.07, 0.745], [1.07, 0.95, 0.745], [1.22, 0.915, 0.75], [1.4, 0.94, 0.755], [1.53, 1.03, 0.76]];
  const appui = (y) => priseMat([0.0075, y, 0.51], [1, 0, 0]), ext = (y) => priseMat([-0.2345 - 0.0545, y, 0.46], [-1, 0, 0]);
  const D = [
    [3, 0, appui(0.3), [[-0.36, 1.0, 0.6], [-0.22, 0.78, 0.65], [-0.04, 0.62, 0.655], [0.075, 0.49, 0.6]], 'noir', [0, 1, 0.35]],
    [3, 1, appui(2.97), [[-0.32, 1.25, 0.6], [-0.16, 1.6, 0.585], [-0.145, 2.1, 0.575], [-0.13, 2.5, 0.585], [-0.06, 2.68, 0.64], [0.03, 2.84, 0.61]], 'noir', [0, -1, 0.35]],
    [4, 0, ext(EXT[0]), [[-0.42, 0.95, 0.53], [-0.36, 0.65, 0.48]], 'vert', [0, 1, 0]],
    [4, 1, ext(EXT[1]), [[-0.46, 1.17, 0.54], [-0.41, 1.3, 0.48]], 'vert', [0, 1, 0]],
  ];
  const fd = faisceau(cheminD, D.map(() => R), { tour: 0.4 });
  D.forEach(([i, b, fin, via, sorte, versB], n) => g.add(mener(orifice(0, i, b), fin, R, [...chute(0, i, b), [-0.9, 0.93, 0.24], [-0.62, 0.93, 0.225], ...fd[n], ...mat2(via)], { sorte, versB })));
  g.add(spirale(cheminD.slice(5, 10), 0.029));
  // --- tête de rotation : boucles des moteurs au support 7 du chariot, col gainé, arceaux blancs jusqu'à la console 23
  const sup = [[0.18, -0.4], [0.18, -0.48], [0.238, -0.41], [0.238, -0.485]], y7 = 1.803, ch = (l) => l.map((p) => duChariot(p));
  PM.forEach(({ p }, i) => {
    const loin = i < 2, k = i % 2, [x, z] = sup[i];
    const via = loin ? [[0.67, 2.0 + k * 0.03, 0.17 - k * 0.03], [0.69, 2.08 + k * 0.03, 0.02], [0.73, 2.0 + k * 0.03, -0.15 - k * 0.02], [0.73, 1.78 + k * 0.03, -0.31], [0.62, 1.58 + k * 0.02, -0.42], [0.44, 1.52 + k * 0.015, -0.47]]
      : [[0.76, 1.79 - k * 0.04, -0.24 - k * 0.02], [0.68, 1.6 - k * 0.04, -0.4 - k * 0.02], [0.44, 1.5 - k * 0.03, -0.51]];
    g.add(mener(priseChariot([p[0] + 0.0015, p[1], p[2]], [1, 0, 0]), priseChariot([x, y7 - 0.006, z], [0, -1, 0]), 0.0125, ch(via), { sorte: loin ? 'vert' : 'blanc', versA: loin ? [-0.342 * 0.2, 1, -0.05] : null, versB: dirMat([0.75, -0.7, -0.15]), droit: 5.5 }));
  });
  const col = [[0.215, 1.3, -0.45], [0.2, 1.45, -0.455], [0.16, 1.66, -0.465], [0.125, 1.86, -0.47]], fc = faisceau(mat2(col), [0.0125, 0.0125, 0.0125, 0.0125], { tour: 0.1, pas: 0.08 });
  sup.forEach(([x, z], i) => { const [cx, cz] = TROUS[i], h = 2.36 + (i % 2) * 0.07 + (i >> 1) * 0.03, e = 0.03 * (i - 1.5);
    g.add(mener(priseChariot([x, y7 + 0.006, z], [0, 1, 0]), con(cx, cz, true), 0.0125, [...fc[i], ...mat2([[0.13 + e, 2.05, -0.47 + e], [0.145 + e, h - 0.1, -0.48 + e * 1.4], [0.05 + e * 0.6, h, -0.47 + e], [-0.045 + e * 0.4, h - 0.1, (-0.46 + cz) / 2]])], { sorte: 'blanc', droit: 5 })); });
  g.add(spirale(mat2(col), 0.036), ruban(mat2([[0.128, 1.84, -0.47], [0.122, 1.9, -0.47]]), 0.037));
  // --- gros boyau d'air : clapet de la vanne d'air principale → col de cygne → joint tournant de la tête
  const sw = priseChariot([0.522, 2.035, -0.11], [0, 0, -1]);
  const nip = T(S.cyl(0.0135, 0.06, 'zinc', { seg: 18 }), [0, 0.03, 0]), gn = G(nip); gn.position.copy(duChariot([0.522, 2.035, -0.058])); gn.quaternion.setFromUnitVectors(v3([0, 1, 0]), dirMat([0, 0, -1]));
  g.add(gn, mener(priseFixe([0.425, 0.905, -0.716], [0, 0, -1]), sw, 0.027, [[0.47, 1.25, -0.87], [0.62, 1.58, -0.95], [0.92, 1.78, -0.98], [1.22, 1.62, -0.98], [1.42, 1.25, -0.95], [1.66, 1.02, -0.85], [1.93, 1.16, -0.66], [2.13, 1.45, -0.42], [2.25, 1.68, -0.2]], { sorte: 'noir', versA: [0.1, 1, -0.12], droit: 4.5, radial: 18 }));
  return g;
}
/** Orifices du vérin d'extension (6) de cette machine : fût au pied du mât, tige en haut (photos). */
export const EXT = [0.36, 1.1];

// ---------------------------------------------------------------- 15 : boyaux du bras (F08) et câbles du banc de commande
export function boyauxBras() {
  const g = G(), z0 = -0.008 + POSE.cote;
  const chemin = [[-0.36, 0.995, 0.19], [-0.2, 0.985, 0.27], [-0.07, 0.95, 0.4], [0.08, 0.912, 0.495], [0.31, 0.912, 0.48], [0.475, 0.925, 0.3], [0.57, 1.04, 0.08], [0.585, 1.16, -0.06], [0.605, 1.255, -0.19], [0.68, 1.325, -0.33], [0.76, 1.355, -0.45], [0.82, 1.365, -0.56]];
  // valves d'équilibrage 14 (orifices haut et bas du bloc), un té côté gauche et un pont vers la droite
  const valve = (s, b) => prise(fixe([1.074 + (b ? 0.0035 : -0.0035), 1.17 + (b ? 0.0535 : -0.0535), z0 + s * 0.255 + (b ? -0.01 : 0.012)]), [b ? -0.065 : 0.065, b ? 1 : -1, 0]);
  const swing = (h) => { const p = v3([-0.51 - 0.1255, 1.636 + h * 0.515, -0.008]).applyMatrix4(mMat); return prise(p, dirMat([-1, 0, 0])); };
  const slide = (s) => priseFixe([0.873, 0.8755, -0.005 + s * 0.41 + POSE.cote], [0, 1, 0]);
  const bouts = [], avant = (i) => cloison([0, 1, 2, 3, 4, 5][i % 6], 0, true), arriere = (i) => cloison(i % 6, 0, false);
  const l = [];
  // glissière : sous la semelle du support, le long du vérin
  l.push([0, 0, slide(-1), [[0.98, 0.98, -0.47], [0.9, 0.93, -0.38]], { versB: [0, 0, -1] }]);
  l.push([0, 1, slide(1), [[1.02, 1.02, -0.45], [0.93, 0.955, -0.33], [0.82, 0.915, -0.08], [0.738, 0.905, 0.1], [0.735, 0.905, 0.27], [0.8, 0.915, 0.43]], { versB: [0, 0, -1] }]);
  for (const b of [0, 1]) {
    const t = te(valve(-1, b), [-1, 0, 0.1], 0.0085);
    bouts.push(t.objet);
    l.push([1, b, t.droit, b ? [[1.22, 1.36, -0.5], [1.12, 1.57, -0.36], [0.99, 1.62, -0.19], [0.98, 1.5, -0.07], [1.05, 1.42, -0.06]] : [[1.17, 1.33, -0.5], [1.05, 1.55, -0.33], [0.92, 1.55, -0.16], [0.87, 1.33, -0.07], [0.88, 1.1, -0.05], [0.98, 0.985, -0.04]], {}]);
    bouts.push(mener(t.cote, valve(1, b), 0.0085, b ? [[0.93, 1.3, 0.02], [0.91, 1.31, 0.15], [0.94, 1.36, 0.33], [1.03, 1.375, 0.43]] : [[0.93, 1.09, 0.02], [0.91, 1.06, 0.15], [0.94, 1.035, 0.32], [1.03, 1.03, 0.43]], { sorte: 'noir' }));
  }
  l.push([2, 0, swing(-1), [[1.24, 1.16, -0.48], [1.27, 1.075, -0.28], [1.255, 1.055, -0.05]], { versB: [0, 0, -1] }]);
  l.push([2, 1, swing(1), [[1.27, 1.42, -0.52], [1.17, 1.68, -0.45], [0.98, 1.93, -0.3], [0.9, 2.015, -0.08]], { versB: [0, 0, -1] }]);
  const f = faisceau(chemin, l.map(() => R), { tour: 0.3 });
  l.forEach(([i, b, fin, via, o], n) => {
    const q = arriere(n), a = avant(n);
    g.add(mener(orifice(0, i, b), q, R, [...chute(0, i, b), [-0.9, 0.985, 0.19], [-0.62, 0.99, 0.17], ...f[n], q.p.clone().addScaledVector(q.d, 0.17).add(v3([-0.02, 0.03, -0.02]))], { sorte: n % 2 ? 'noir' : 'vert' }));
    g.add(mener(a, fin, 0.0085, [a.p.clone().addScaledVector(a.d, 0.12), ...via], { sorte: n % 2 ? 'vert' : 'noir', ...o }));
  });
  g.add(spirale(chemin.slice(3, 6), 0.034), ...bouts);
  return g;
}
