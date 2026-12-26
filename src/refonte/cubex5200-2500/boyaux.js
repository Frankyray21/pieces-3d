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
import { POSE, SOL, duMat, duChariot, dirMat, priseMat, priseChariot, priseFixe, mMat, fixe, surTableFermee, dirTableFermee } from './pose.js';
import { PIED20, tete20, offset20 } from './pied.js';
import { orifice, pression, retour, versArriere } from './bancs.js';
import { mener, faisceau, spirale, ruban, te, bouchon, departBoyaux, sangle, habillage } from './gaines.js';

/** Étiquette d'un boyau, lue par l'outil « Circuits » : circuit commun à l'aller et au retour, nom, départ, arrivée. */
export const etiquette = (g, id, nom, de, a) => { const m = g.children[0]; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a }); return g; };
const BANCS = ['Banc de mise en place 20', 'Banc de forage 16'];
const FONCTION = [['glisse|Glissière du mât', 'bascule|Bascule du mât', 'pivot|Pivotement du mât', 'appui|Vérin d\'appui', 'ext|Extension du mât', 'tables|Tables du pied'], ['avance|Avance', 'retenue|Plaque de retenue', 'vanne-air|Commande de la vanne d\'air', 'centr|Centreurs', 'pompe-eau|Pompe à eau', 'rotation|Rotation', 'rotation|Rotation']];
/** Boyau d'un distributeur : banc k, tranche i, orifice b. */
const duDistributeur = (g, k, i, b, a) => { const [id, nom] = FONCTION[k][i].split('|'); return etiquette(g, id, nom, `${BANCS[k]}, tranche ${i + 1}, orifice ${b ? 'B' : 'A'}`, a); };
/** Arceau : demi-ellipse debout de A à B ([x, z]), sommet à la hauteur h, flèche f. */
const arche = (A, B, h, f) => [0, 26, 52, 78, 104, 130, 156, 180].map((a) => { const t = (a * Math.PI) / 180, k = (1 - Math.cos(t)) / 2; return [A[0] + (B[0] - A[0]) * k, h - f + f * Math.sin(t), A[1] + (B[1] - A[1]) * k]; });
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
  g.add(etiquette(mener(priseFixe([-1.587, 0.937, 0.7], [1, 0, 0]), pf(PORTS.aspi71), 0.0315, [[-1.3, 0.93, 0.745], [-1.05, 0.9, 0.765], [-0.75, 0.897, 0.775], [-0.5, 0.897, 0.745], [-0.34, 0.925, 0.655]], { sorte: 'noir', versB: [-0.7, -0.25, 0.68], droit: 4 }), 'aspiration', 'Aspiration d\'huile', 'Vanne 1 du réservoir', 'Pompe principale 71'));
  g.add(etiquette(mener(priseFixe([-1.588, 0.937, 0.565], [1, 0, 0]), pf(PORTS.aspi28), 0.022, [[-1.36, 0.985, 0.62], [-1.2, 0.975, 0.72], [-0.95, 0.95, 0.75], [-0.6, 0.95, 0.76], [-0.35, 0.955, 0.78]], { sorte: 'noir', versB: [-0.9, -0.25, 0.3], droit: 4 }), 'aspiration', 'Aspiration d\'huile', 'Vanne 31 du réservoir', 'Pompe auxiliaire 28'));
  // refoulements : pompes → filtres haute pression du toit → pied des bancs (photo du groupe)
  const F = (i, s) => { const [x, z] = FILTRES[i], c = Math.cos(rad(55)), q = Math.sin(rad(55)); return priseFixe([x + s * 0.083 * c, 1.567, z - s * 0.083 * q], [s * c, 0, -s * q]); };
  g.add(etiquette(mener(pf(PORTS.ref71), F(1, 1), 0.019, [[0.27, 1.36, 0.52], [0.285, 1.46, 0.33], [0.25, 1.555, 0.16], [0.17, 1.587, 0.06]], { sorte: 'jaune', droit: 4 }), 'pression-1', 'Pression, pompe principale', 'Pompe principale 71', 'Filtre haute pression'));
  g.add(etiquette(mener(pf(PORTS.ref28), F(0, 1), 0.015, [[0.235, 1.35, 0.745], [0.27, 1.48, 0.56], [0.3, 1.55, 0.3], [0.22, 1.585, 0.09], [0.08, 1.587, 0.05]], { sorte: 'jaune', droit: 4 }), 'pression-2', 'Pression, pompe auxiliaire', 'Pompe auxiliaire 28', 'Filtre haute pression'));
  g.add(etiquette(mener(F(1, -1), pression(1), 0.015, [[-0.265, 1.55, 0.625], [-0.3, 1.45, 0.58], [-0.23, 1.29, 0.4], [-0.235, 1.15, 0.31], [-0.29, 1.04, 0.16], [-0.44, 1.0, 0.105]], { sorte: 'jaune', droit: 4 }), 'pression-1', 'Pression, pompe principale', 'Filtre haute pression', BANCS[1]));
  g.add(etiquette(mener(F(0, -1), pression(0), 0.015, [[-0.3, 1.578, 0.47], [-0.45, 1.565, 0.44], [-0.6, 1.53, 0.33], [-0.75, 1.42, 0.24], [-0.98, 1.25, 0.2], [-1.12, 1.05, 0.18], [-1.14, 0.97, 0.22]], { sorte: 'vert', droit: 4 }), 'pression-2', 'Pression, pompe auxiliaire', 'Filtre haute pression', BANCS[0]));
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
  const DRAINS = [`${BANCS[0]}, retour`, 'Drain de la pompe', `${BANCS[1]}, retour`, 'Drain, bloc de tête', 'Drain, bloc de tête'];
  const lien = [[-1.47, 1.0, 0.5], [-1.41, 0.95, 0.44], [-1.3, 0.91, 0.35]], f = faisceau(lien, fins.map(() => 0.009), { tour: 0.15, pas: 0.06 });
  fins.forEach(([q, via], i) => g.add(etiquette(mener(c32(i), q, 0.009, [...f[i], [-1.12 + i * 0.012, 0.9 + (i % 3) * 0.012, 0.2 + i * 0.012], ...via], { sorte: i % 2 ? 'vert' : 'noir' }), 'retour', 'Retours et drains', `Collecteur de retour 32, orifice ${i + 1}`, DRAINS[i])));
  g.add(ruban([[-1.475, 1.02, 0.505], [-1.42, 0.96, 0.45], [-1.385, 0.94, 0.42]], 0.032), bouchon(c32(5), 0.009));
  // moteurs de chenille : banc de translation 16 du dessus du réservoir, par la fenêtre du plancher
  for (const k of [0, 1]) for (const b of [0, 1]) {
    const s = k ? 1 : -1, z = -0.29 + k * 0.05, A = b ? priseFixe([-2.235, 1.701, z], [0, 1, 0]) : priseFixe([-2.29, 1.6765, z], [0, 1, 0]), dz = (k * 2 + b - 1.5) * 0.022;
    g.add(etiquette(mener(A, priseFixe([-1.178 + s * (b ? 0.022 : -0.022), 0.449, s * 0.246], [0, 0, -s]), 0.0085, [[-2.0, 1.72 + b * 0.02, -0.24 + dz], [-1.83, 1.665, -0.23 + dz], [-1.66, 1.56, -0.2 + dz], [-1.45, 1.36, -0.16 + dz], [-1.3, 1.05, -0.1 + dz], [-1.2, 0.8, -0.04 + dz], [-1.17 + dz * 0.6, 0.58, s * 0.02], [-1.178 + s * (b ? 0.022 : -0.022), 0.48, s * 0.11]], { sorte: 'noir', versA: [1, 0.15, 0.05], droit: 6 }), `chenille-${k}`, `Chenille ${k ? 'droite' : 'gauche'}`, 'Banc de translation 16', `Moteur de chenille ${k ? 'droit' : 'gauche'}`));
  }
  g.add(cable());
  return g;
}
/** Câble de la console : prise arrière du pupitre, au sol le long du flanc droit, par-dessus la chenille, coffret 10. */
function cable() {
  const { x, z, rot } = POSE.console, C = Math.cos(rot), Q = Math.sin(rot), P = ([a, y, c]) => [x + a * C + c * Q, y, z - a * Q + c * C];
  const A = prise(P([0, 0.876, -0.212]), [-Q, 0, -C]), B = prise(v3(duBanc(0, [COFFRET[0] + DECAL - 0.171, COFFRET[1] - 0.12, COFFRET[2] + 0.05])).add(v3([0, SOL, 0])), versArriere(0, [-1, 0, 0]));
  const s = 0.0085;
  return etiquette(mener(A, B, 0.0085, [P([0, 0.78, -0.3]), P([0.01, 0.4, -0.3]), P([0.02, 0.1, -0.31]), [2.86, s, 1.18], [2.62, s, 1.5], [2.3, s, 1.62], [1.8, s, 1.42], [1.2, s, 1.5], [0.5, s, 1.32], [-0.1, s, 1.4], [-0.5, s, 1.2], [-0.72, 0.05, 1.02], [-0.8, 0.4, 0.93], [-0.83, 0.78, 0.895], [-0.85, 0.9, 0.87], [-0.9, 0.985, 0.82], [-0.96, 1.05, 0.79]], { sorte: 'noir', tenue: 0.12, onde: 0.03 }), 'console', 'Câble de la console', 'Pupitre 7', 'Coffret de mise en place 10');
}
export const DECAL = 0.1;      // coffrets écartés des leviers, comme sur la photo du banc

// ---------------------------------------------------------------- 14 : bancs, faisceau châssis-mât, tête, pied du mât
const R = 0.0095;
// Gros boyau d'air (photos 3, 10 et 12) : il monte de la vanne le long de la jambe avant du toit, où il est sanglé, passe
// au-dessus du châssis, se couche contre le faisceau du mât, puis pend en large U jusqu'à la tête, bien au-dessus du sol.
const AIR = [[0.445, 1.06, -0.8], [0.475, 1.2, -0.72], [0.53, 1.36, -0.585], [0.57, 1.5, -0.515], [0.605, 1.65, -0.505], [0.665, 1.79, -0.54], [0.775, 1.87, -0.61], [0.905, 1.83, -0.7], [1.02, 1.7, -0.78], [1.13, 1.545, -0.84], [1.27, 1.4, -0.875], [1.44, 1.265, -0.89], [1.63, 1.18, -0.87], [1.83, 1.19, -0.8], [2.02, 1.285, -0.69], [2.17, 1.46, -0.53], [2.245, 1.665, -0.36]];
export function boyauxPhotos() {
  const g = G();
  // --- faisceau A : banc de forage (et tables) → derrière la pompe, par-dessus les rails, → mât
  const cheminA = [[-0.36, 0.925, 0.165], [-0.2, 0.92, 0.24], [-0.07, 0.91, 0.36], [0.09, 0.908, 0.425], [0.3, 0.908, 0.4], [0.45, 0.908, 0.24], [0.53, 0.93, 0.05], [0.57, 0.985, -0.09], [0.587, 1.075, -0.21], [0.655, 1.218, -0.33], [0.755, 1.262, -0.46], [0.81, 1.275, -0.61], [0.88, 1.31, -0.75], [1.0, 1.36, -0.82], [1.2, 1.4, -0.78], [1.37, 1.44, -0.66]];
  const lignes = [];      // [orifice du banc, départ, arrivée, passages près du mât, sorte]
  const con = (x, z, dessus) => priseMat([x, 1.985 + (dessus ? 0.0065 : -0.0065), z], [0, dessus ? 1 : -1, 0]);
  const TROUS = [[-0.045, -0.4], [-0.045, -0.47], [-0.09, -0.4], [-0.09, -0.47]];
  [[1, 6, 0], [1, 6, 1], [1, 5, 0], [1, 5, 1]].forEach(([k, i, b], n) => { const [x, z] = TROUS[n]; lignes.push([k, i, b, con(x, z, false), mat2([[-0.28 + n * 0.01, 1.58, -0.56], [x - 0.05, 1.68, z - 0.03]]), 'blanc', 0.0115]); });
  // vérin d'avance : boyaux blancs le long du flanc gauche du mât (orifices du fût)
  const av = (y) => priseChariot([0.0935, y, -0.035], [1, 0, 0]);
  // ils montent avec ceux de la rotation : par l'anneau de la console 23, en boucle, puis dans le col gainé du chariot (photos 1 et 12)
  const col = [[0.215, 1.3, -0.45], [0.2, 1.45, -0.455], [0.16, 1.66, -0.465], [0.125, 1.86, -0.47]], fc = faisceau(mat2(col), [0.0125, 0.0125, 0.0125, 0.0125, 0.0125, 0.0125], { tour: 0.1, pas: 0.08 });
  // boucle ronde : demi-ellipse qui monte en A, retombe en B, sommet à h (photos 1 et 12 : arceaux réguliers, sans coude)
  const parAnneau = (i, h, dz) => mat2([[-0.265, 1.55, -0.6], [-0.15 + i * 0.022, 1.74, -0.58], [-0.082 + i * 0.018, 1.86, -0.562], [-0.078 + i * 0.018, 1.92, -0.56], [-0.0835 + i * 0.018, 1.955, -0.56], [-0.0835 + i * 0.018, 1.985, -0.56], [-0.0835 + i * 0.018, 2.015, -0.56], [-0.085 + i * 0.02, 2.06, -0.56], ...arche([-0.1 + i * 0.02, -0.558], [0.15 + i * 0.02, -0.51 + dz], h, 0.16), [0.15 + i * 0.012, 2.06, -0.48]]);
  const n0 = fc[0].length;
  lignes.push([1, 0, 0, av(2.16), [...parAnneau(0, 2.6, 0), ...fc[4].slice(Math.round(n0 * 0.22)).reverse(), ...mat2([[0.225, 1.38, -0.4], [0.25, 1.375, -0.27], [0.245, 1.45, -0.12]])], 'blanc', 0.0088]);
  lignes.push([1, 0, 1, av(1.06), [...parAnneau(1, 2.36, -0.03), ...fc[5].slice(Math.round(n0 * 0.1)).reverse(), ...mat2([[0.265, 1.24, -0.36], [0.285, 1.12, -0.285], [0.275, 0.95, -0.27], [0.255, 0.72, -0.245], [0.245, 0.53, -0.14]])], 'blanc', 0.0088]);
  // pied du mât : tables (F15, 20), centreurs (8), plaque de retenue (6) ; un té sur l'orifice gauche, un pont vers la droite
  const tU = [0.891, 0.454], nV = [0.454, -0.891], uv = (u, v, s) => [0.62 + u * tU[1] + v * nV[1], s * (0.505 + u * tU[0] + v * nV[0])];
  const ferme = (u, v, y, s) => { const [x, z] = uv(u, v, s); return surTableFermee([x, y, z], s); };   // tables fermées sous la tête
  const surTable = (u, v, y, s) => priseMat(ferme(u, v, y, s), [0, 1, 0]);
  const L20 = Math.hypot(0.173, 0.255), T20 = tete20(1), l20 = Math.hypot(T20[0] - PIED20[0], T20[2] - PIED20[2]), d20 = [(T20[0] - PIED20[0]) / l20, (T20[2] - PIED20[2]) / l20];
  const verT = (k, s) => { const w = offset20(s); return priseMat([PIED20[0] + d20[0] * L20 * k + w.x * 0.0325, PIED20[1] + w.y * 0.0325, s * (PIED20[2] + d20[1] * L20 * k) + w.z * 0.0325], w.toArray()); };
  const pied = [];
  const montee = (n) => mat2([[-0.27, 1.42, -0.56], [-0.17 + (n % 2) * 0.022, 1.12, -0.47 - n * 0.006], [-0.005 + (n % 2) * 0.02, 0.84, -0.4 - n * 0.018]]);
  const pont = (A, B, via, i, sorte = 'vert') => { const [id, nom] = FONCTION[i === 5 ? 0 : 1][i].split('|'); pied.push(etiquette(mener(A, B, 0.0072, mat2(via), { sorte }), id, nom, 'Té, vérin gauche', i === 1 ? 'Second vérin de la plaque' : 'Vérin droit')); };
  for (const b of [0, 1]) {
    const v = [0.2697, 0.2418][b], o = b ? 1 : -1;
    // centreurs
    const a = te(surTable(0, v, 0.3265, -1), dirMat([b ? -0.75 : -0.45, 0, 0.5]), 0.0072, 0.07), d = surTable(0, v, 0.3265, 1);
    pied.push(a.objet);
    lignes.push([1, 3, b, a.droit, [...montee(b), ...mat2([[0.07, 0.7, -0.445 - b * 0.025], [0.25, 0.66, -0.45 - b * 0.03], [0.41 + b * 0.02, 0.6, -0.38 + b * 0.02]])], 'vert', 0.0072]);
    pont(a.cote, d, [[0.34 - b * 0.04, 0.44 + b * 0.012, -0.11], [0.28 - b * 0.045, 0.45 + b * 0.015, 0.02], [0.33 - b * 0.05, 0.5 + b * 0.02, 0.17], [0.44 - b * 0.03, 0.53 + b * 0.02, 0.235]], 3);
    // plaque de retenue : les deux vérins en parallèle
    const v6 = [0.244, 0.208][b], p = te(surTable(-0.118, v6, 0.375, -1), dirMat(dirTableFermee([0.4 * o, 0, -0.9], -1)), 0.0072, 0.07), q = surTable(0.118, v6, 0.375, -1);
    pied.push(p.objet);
    lignes.push([1, 1, b, p.droit, [...montee(2 + b), ...mat2([[0.07, 0.72, -0.49 - b * 0.02], [0.2, 0.68, -0.5 - b * 0.025], [0.31, 0.62, -0.41 - b * 0.02]])], 'noir', 0.0072]);
    pont(p.cote, q, [], 1);
    // vérins de table : le long du creux du profilé, un pont derrière le mât
    const t = te(verT(0.47 + b * 0.19, -1), dirMat([-0.3, 0, -1]), 0.0072), u = verT(0.47 + b * 0.19, 1);
    pied.push(t.objet);
    lignes.push([0, 5, b, t.cote, mat2([[-0.29, 1.42, -0.55], [-0.24 + b * 0.022, 1.12, -0.5], [-0.25 + b * 0.024, 0.8, -0.52], [-0.26 + b * 0.024, 0.48, -0.55], [-0.2 + b * 0.02, 0.3 + b * 0.02, -0.5]]), 'vert', 0.0072]);
    pont(t.droit, u, [[-0.3, 0.33 - b * 0.03, -0.42], [-0.42 - b * 0.03, 0.42 + b * 0.05, -0.25], [-0.44 - b * 0.03, 0.45 + b * 0.05, 0.05], [-0.42 - b * 0.03, 0.42 + b * 0.05, 0.27], [-0.3, 0.33 - b * 0.03, 0.42]], 5, 'noir');
  }
  const f = faisceau(cheminA, lignes.map(() => 0.0105), { tour: 0.35 });
  // Les boyaux du pied (plus nombreux) au cœur, ceux de la console autour.
  const ou = (k, i) => (!k ? 'Vérins de table 20' : ['Vérin d\'avance 3', 'Vérins de retenue 6', '', 'Vérins des centreurs 8', '', 'Console de jonction 23', 'Console de jonction 23'][i]);
  lignes.forEach(([k, i, b, fin, via, sorte, r], n) => g.add(duDistributeur(mener(orifice(k, i, b), fin, r || R, [...chute(k, i, b), ...(k ? [] : [[-0.92, 0.925, 0.17], [-0.62, 0.925, 0.15]]), ...f[n], ...via], { sorte }), k, i, b, ou(k, i))));
  for (const [a, b, r] of [[3, 5, 0.05], [11, 14, 0.052]]) g.add(spirale(cheminA.slice(a, b + 1), r));
  g.add(...pied);
  // --- commande de la vanne d'air (levier AIR) et moteur de la pompe à eau (levier WATER PUMP)
  for (const b of [0, 1]) {
    g.add(duDistributeur(mener(orifice(1, 2, b), priseFixe([0.47, 1.052, -0.42 + (b ? 0.012 : -0.012)], [1, 0, 0]), 0.0055, [...chute(1, 2, b, 0.09), [-0.35, 0.985, 0.13 + b * 0.012], [-0.2, 0.98, 0.21 + b * 0.012], [-0.07, 0.965, 0.375], [0.1, 0.958, 0.4 + b * 0.012], [0.33, 0.958, 0.37], [0.46, 0.97, 0.2 + b * 0.015], [0.526 + b * 0.012, 1.03, 0.02], [0.528 + b * 0.012, 1.13, -0.17], [0.522 + b * 0.008, 1.185, -0.33 - b * 0.02], [0.508, 1.165, -0.42 + (b ? 0.012 : -0.012)]], { sorte: 'noir', versB: [0.1, 1, 0.1] }), 1, 2, b, 'Vanne d\'air principale'));
    const m = prise(fixe([-1.5985, 1.49 + (b ? 0.017 : -0.017), 0.077 + (b ? 0.008 : -0.008)]), [1, 0, 0]);
    g.add(duDistributeur(mener(orifice(1, 4, b), m, 0.0085, [[-0.66, 1.22 - b * 0.02, 0.2], [-0.8, 1.18 - b * 0.02, 0.12], [-1.05, 1.24 - b * 0.02, 0.08], [-1.35, 1.44 + (b ? 0.02 : -0.02), 0.07]], { sorte: 'vert' }), 1, 4, b, 'Moteur de la pompe à eau'));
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
  D.forEach(([i, b, fin, via, sorte, versB], n) => g.add(duDistributeur(mener(orifice(0, i, b), fin, R, [...chute(0, i, b), [-0.9, 0.93, 0.24], [-0.62, 0.93, 0.225], ...fd[n], ...mat2(via)], { sorte, versB }), 0, i, b, i === 3 ? 'Vérin d\'appui 38' : 'Vérin d\'extension 6')));
  g.add(spirale(cheminD.slice(5, 10), 0.029));
  // --- tête de rotation : boucles des moteurs au support 7 du chariot, col gainé, arceaux blancs jusqu'à la console 23
  const sup = [[0.18, -0.4], [0.18, -0.48], [0.238, -0.41], [0.238, -0.485]], y7 = 1.803, ch = (l) => l.map((p) => duChariot(p));
  PM.forEach(({ p }, i) => {
    const loin = i < 2, k = i % 2, [x, z] = sup[i];
    const via = loin ? [[0.67, 2.0 + k * 0.03, 0.17 - k * 0.03], [0.69, 2.08 + k * 0.03, 0.02], [0.73, 2.0 + k * 0.03, -0.15 - k * 0.02], [0.73, 1.78 + k * 0.03, -0.31], [0.62, 1.58 + k * 0.02, -0.42], [0.44, 1.52 + k * 0.015, -0.47]]
      : [[0.76, 1.79 - k * 0.04, -0.24 - k * 0.02], [0.68, 1.6 - k * 0.04, -0.4 - k * 0.02], [0.44, 1.5 - k * 0.03, -0.51]];
    g.add(etiquette(mener(priseChariot([p[0] + 0.0015, p[1], p[2]], [1, 0, 0]), priseChariot([x, y7 - 0.006, z], [0, -1, 0]), 0.0125, ch(via), { sorte: loin ? 'vert' : 'blanc', versA: loin ? [-0.342 * 0.2, 1, -0.05] : null, versB: dirMat([0.75, -0.7, -0.15]), droit: 5.5 }), 'rotation', 'Rotation', 'Support de boyaux 7 du chariot', `Moteur de rotation ${i + 1}`));
  });
  // boucles inégales : chacune a sa longueur, elles s'écartent en gerbe au-dessus de la gaine (photo 1)
  const LIBRE = [[2.5, -0.012, 0.035], [2.66, 0.03, -0.012], [2.38, -0.03, 0.012], [2.57, 0.012, -0.05]];
  sup.forEach(([x, z], i) => { const [cx, cz] = TROUS[i], [h, dx, dz] = LIBRE[i];
    g.add(etiquette(mener(priseChariot([x, y7 + 0.006, z], [0, 1, 0]), con(cx, cz, true), 0.0125, [...fc[i], ...mat2([[0.12 + dx * 0.5, 2.03, -0.47 + dz * 0.6], ...arche([0.165 + dx, -0.475 + dz * 1.3], [cx - 0.012, cz + dz * 0.6], h, 0.17)])], { sorte: ['blanc', 'noir', 'blanc', 'jaune'][i], droit: 5 }), 'rotation', 'Rotation', 'Console de jonction 23', 'Support de boyaux 7 du chariot')); });
  g.add(spirale(mat2([[0.198, 1.47, -0.4555], [0.16, 1.66, -0.465], [0.13, 1.84, -0.47], [0.116, 1.97, -0.472]]), 0.0475), ruban(mat2([[0.119, 1.95, -0.472], [0.112, 2.01, -0.472]]), 0.049));
  // --- gros boyau d'air : clapet de la vanne d'air principale → joint tournant de la tête ; parcours : AIR
  const sw = priseChariot([0.522, 2.035, -0.11], [0, 0, -1]);
  const nip = T(S.cyl(0.021, 0.06, 'zinc', { seg: 18 }), [0, 0.03, 0]), gn = G(nip); gn.position.copy(duChariot([0.522, 2.035, -0.058])); gn.quaternion.setFromUnitVectors(v3([0, 1, 0]), dirMat([0, 0, -1]));
  const air = etiquette(mener(priseFixe([0.425, 0.905, -0.716], [0, 0, -1]), sw, 0.027, AIR, { sorte: 'noir', versA: [0.15, 1, 0], droit: 3.4, radial: 18, tenue: 0.12, onde: 0 }), 'air-forage', 'Air de forage', 'Clapet de la vanne d\'air principale', 'Raccord tournant de la tête');
  // photo 12 : enrubanné là où il frotte (jambe du toit, faisceau, sortie de la tête), colliers à vis derrière les douilles
  g.add(gn, air, habillage(air, 0.027, { rubans: [[0.4, 0.58], [1.24, 1.5], [-0.42, -0.24]], colliers: [0.135, 1.22, 1.52, -0.135] }));
  g.add(sangle(AIR[3], [0.2, 1, 0.1], 0.027, [0.535, 1.5, -0.462]), sangle(AIR[10], [1, -0.9, -0.15], 0.027, [1.25, 1.43, -0.78]));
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
    bouts.push(etiquette(mener(t.cote, valve(1, b), 0.0085, b ? [[0.93, 1.3, 0.02], [0.91, 1.31, 0.15], [0.94, 1.36, 0.33], [1.03, 1.375, 0.43]] : [[0.93, 1.09, 0.02], [0.91, 1.06, 0.15], [0.94, 1.035, 0.32], [1.03, 1.03, 0.43]], { sorte: 'noir' }), 'bascule', 'Bascule du mât', 'Té, valve de gauche', 'Valve d\'équilibrage 14, droite'));
  }
  l.push([2, 0, swing(-1), [[1.24, 1.16, -0.48], [1.27, 1.075, -0.28], [1.255, 1.055, -0.05]], { versB: [0, 0, -1] }]);
  l.push([2, 1, swing(1), [[1.27, 1.42, -0.52], [1.17, 1.68, -0.45], [0.98, 1.93, -0.3], [0.9, 2.015, -0.08]], { versB: [0, 0, -1] }]);
  const f = faisceau(chemin, l.map(() => R), { tour: 0.3 });
  l.forEach(([i, b, fin, via, o], n) => {
    const q = arriere(n), a = avant(n);
    g.add(duDistributeur(mener(orifice(0, i, b), q, R, [...chute(0, i, b), [-0.9, 0.985, 0.19], [-0.62, 0.99, 0.17], ...f[n], q.p.clone().addScaledVector(q.d, 0.17).add(v3([-0.02, 0.03, -0.02]))], { sorte: n % 2 ? 'noir' : 'vert' }), 0, i, b, 'Cloison de raccords 19'));
    g.add(etiquette(mener(a, fin, 0.0085, [a.p.clone().addScaledVector(a.d, 0.12), ...via], { sorte: n % 2 ? 'vert' : 'noir', ...o }), ...FONCTION[0][i].split('|'), 'Cloison de raccords 19', ['Vérin de glissière 1', 'Valve d\'équilibrage 14, gauche', 'Actionneur de pivotement'][i]));
  });
  g.add(spirale(chemin.slice(3, 6), 0.034), ...bouts);
  return g;
}
