// Boyaux et câble de la place de travail (racine P001) : ils relient la foreuse, le groupe hydraulique, le waterpack
// et la console posés aux places ROOT de layout.js.
//
// HYPOTHÈSE DE DISPOSITION demandée par le client le 2026-12-11 (« comme une vraie place de travail », avec les
// boyaux qui relient les équipements) : le manuel ne dessine ni boyau ni câble et ne dit pas quel orifice du groupe
// alimente quel raccord de la foreuse. Les tracés et les affectations ci-dessous sont des hypothèses du modèle ;
// chaque bout arrive sur un raccord ou un orifice modélisé (constantes exportées par les fichiers des pièces).
//
// Approche reprise du STM-1500 (src/models/stm-1500/index.js, P002) : boyaux posés au sol (y = rayon + garde),
// chacun dans sa voie ; descentes quasi verticales aux raccords puis coudes au rayon réaliste ; étiquettes de circuit
// (userData.circuit*, outil « Circuits » de src/ui/features/circuits.js). Ici les voies parallèles d'un même faisceau
// sont des décalages d'une ligne médiane (« couloir ») qui ne se croisent pas, et les couloirs ne se coupent pas :
// aucun pont n'est nécessaire. Légère ondulation des longues portées au sol (champ commun à toutes les voies d'un
// couloir, nulle près des bouts) : pas de longs segments rectilignes, pas de coudes à angle droit.
//
// Ce qui est posé :
//   1. groupe → bloc I/O MA618 : six boyaux 1/2 po (r 0,011), des six orifices de travail de la valve directionnelle
//      M4-12-3 (dessus du réservoir), par-dessus le longeron haut du flanc −Z du groupe, en faisceau au sol jusqu'aux
//      six mamelons du bloc (montées verticales, coudes concentriques) ;
//   2. moteur de rotation AA6VM160 de la tête : orifices A et B (brides SAE des flancs du bloc arrière) vers les
//      orifices haute pression de la pompe hydrostatique AA4VG125 (1 po, r 0,022), et drain (1/2 po) vers l'orifice
//      bas du double cooler ; ils passent par-dessus la tête vers le côté −Z, pendent en boucle le long du mât (mou
//      pour la course de la table) puis vont au sol jusqu'au groupe, où ils entrent par la fenêtre du panneau bas du
//      bout +X (« bulkhead », PP7178) ;
//   3. eau : collecteur de refoulement de la pompe KF40 → foreuse, au sol le long du flanc −Z du groupe (côté opposé
//      à l'allée). La foreuse n'a aucun raccord d'eau modélisé (l'émerillon n'est pas au manuel) : le boyau s'arrête,
//      embout serti au sol, près du flanc −Z de la foreuse ;
//   4. câble de commande : prolongement du gros câble noir de la console (P026, GROS_CABLE), au sol derrière le
//      traîneau (à plat dans la zone des tiges), le long du flanc +Z du groupe (allée) jusqu'à la prise de la boîte
//      électrique PA706, avec sa fiche.
import * as THREE from 'three';
import { TABLE } from '../layout.js';
import { BLOC_IO_RACCORDS } from './ensemble-pieces.js';
import { MOTEUR_ORIFICES } from './P011.js';
import { GROUPE_ORIFICES } from './P007.js';
import { WATER_SORTIE } from './P009.js';
import { GROS_CABLE } from './P026.js';

const FLOOR = 0.004; // garde sous les boyaux posés au sol
const sol = (r) => FLOOR + r;
const R_HP = 0.022; // boyaux 1 po (rotation A et B)
const R_IO = 0.011; // boyaux 1/2 po (bloc I/O, drain)
const R_EAU = 0.019; // boyau d'eau 1 po (paroi plus mince)
const R_CABLE = GROS_CABLE.r; // câble de la console (même section que le tronçon de P026)

/** Ondulation au sol (m), champ lent commun aux voies d'un couloir : [dx, dz] au point (x, z). */
const onde = (x, z) => [
  0.03 * Math.sin(1.7 * x + 0.6) * Math.cos(0.9 * z + 0.3),
  0.03 * Math.sin(1.4 * z + 1.1) * Math.cos(1.1 * x - 0.4),
];
const lisse = (t) => t * t * (3 - 2 * t);

/**
 * Couloir au sol : ligne médiane [[x, z], ...] lissée (Catmull-Rom centripète) et ondulée (nulle à moins de 0,5 m
 * des bouts), voies décalées de off0[k] au départ à off1[k] à l'arrivée (normale à gauche du sens de parcours,
 * passage progressif). Renvoie, par voie, ses points [x, z] tous les 0,1 m.
 */
function couloir(mid, off0, off1 = off0, lache = null) {
  const c = new THREE.CatmullRomCurve3(mid.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const L = c.getLength(), n = Math.max(2, Math.ceil(L / 0.1));
  const P = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPointAt(t), s = t * L;
    const w = lisse(Math.min(1, s / 0.5)) * lisse(Math.min(1, (L - s) / 0.5));
    const [dx, dz] = onde(p.x, p.z);
    P.push([p.x + w * dx, p.z + w * dz]);
  }
  // Normales (différences centrées), à gauche du sens de parcours : (−dz, dx).
  const N = P.map((_, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l];
  });
  // Option `lache` (unité réelle) : { ecart, amp, pas } : loin des bouts, les voies s'écartent jusqu'à `ecart` (m)
  // l'une de l'autre et ondulent chacune à sa façon (amplitude `amp`, longueur d'onde voisine de `pas`) : boyaux
  // posés en vrac plutôt qu'en nappe. ecart > 2 amp + diamètre : les voies ne se croisent pas.
  const n0 = (off0.length - 1) / 2, sens = Math.sign(off0[off0.length - 1] - off0[0]) || 1;
  const moy = off0.reduce((a, b) => a + b, 0) / off0.length;
  return off0.map((o0, k) => P.map((p, i) => {
    let o = o0 + (off1[k] - o0) * lisse(i / (P.length - 1));
    if (lache) {
      const s = (i / (P.length - 1)) * L;
      const w = lisse(Math.min(1, s / 1.2)) * lisse(Math.min(1, (L - s) / 1.2));
      const f = (2 * Math.PI) / (lache.pas * (1 + 0.06 * ((k * 3) % 5))), ph = 1.7 * k + 0.4;
      o = (1 - w) * o + w * (moy + sens * (k - n0) * lache.ecart + lache.amp * Math.sin(f * s + ph));
    }
    return [p[0] + N[i][0] * o, p[1] + N[i][1] * o];
  }));
}

/** Quart de cercle d'une descente verticale à une voie au sol : arrivée au point q [x, z], sens d [dx, dz], rayon R. */
function coudeSol(q, d, R, r, n = 5) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    out.push([q[0] - d[0] * R * Math.cos(a), sol(r) + R * (1 - Math.sin(a)), q[1] - d[1] * R * Math.cos(a)]);
  }
  return out;
}

/**
 * Option `posee` (unités réelles, ../pose.js) : { tete, assise } matrices (repère foreuse) de la table et de la partie
 * basculée, et `rot` : tracés des boyaux de la tête propres à l'unité, à la place de ceux de la pose de référence :
 *   rot.couloir  ligne médiane [[x, z], …] (repère du monde) du faisceau au sol, après sa sortie du groupe ;
 *   rot.off1     décalages des trois voies [B, drain, A] à l'arrivée (normale à gauche du sens groupe → foreuse) ;
 *   rot.traces   { B, drain, A } : points [x, y, z] (monde) de chaque boyau, du raccord du moteur jusqu'au sol, le
 *                dernier point étant le bout de sa voie (bout du couloir décalé de off1) ;
 *   io, eau      points [x, z] (monde) du milieu des couloirs du bloc I/O et de l'eau (bouts inchangés) ;
 *   ioDessus     surélévation (m) des boyaux du bloc I/O au passage du longeron haut du groupe ;
 *   lache        { io, rot, eau } : réglages { ecart, amp, pas } des boyaux posés en vrac au sol (voir couloir()) ;
 *   cable        { dir, couloir } : sens du câble de commande au pied de la console (repère de la console) et points
 *                [x, z] (monde) de son couloir entre la console et le flanc +Z du groupe ; et, si le câble de l'unité
 *                ne monte pas comme sur la photo de la console (P026) : { troncon, haut, pied } (repère de la console) =
 *                points du tronçon donné à P026 (option `grosCable`), points de la descente qui le prolonge, et
 *                [x, z] du pied de cette descente (son dernier point est à sa verticale).
 * Sans option : tracés de la pose de référence, inchangés.
 */
export function boyaux(api, { drill, pack, water, cons }, posee = null) {
  const { S } = api;
  const V = (a) => new THREE.Vector3(...a);
  [drill, pack, water, cons].forEach((o) => o.updateMatrixWorld(true));
  const W = (obj, p) => obj.localToWorld(V(p)).toArray();
  const D = (obj, d) => V(d).transformDirection(obj.matrixWorld).toArray();
  const PK = (p) => W(pack, p);
  const PK2 = ([x, z]) => { const w = PK([x, 0, z]); return [w[0], w[2]]; };
  const head = (p) => {
    const q = [p[0] + TABLE.pos[0], p[1] + TABLE.pos[1], p[2] + TABLE.pos[2]];
    return W(drill, posee ? V(q).applyMatrix4(posee.tete).toArray() : q);
  }; // repère de P012 → monde

  /** Tube d'un boyau ou du câble : tronçons au sol redécoupés (≤ 0,12 m), un segment tous les 3 cm. */
  const pose = (pts, r, { mat = 'hose', radial = 10, ends } = {}) => {
    const low = (q) => q[1] < sol(r) + 0.002;
    const P = pts.flatMap((q, k) => {
      const prev = pts[k - 1];
      if (!prev || !low(prev) || !low(q)) return [q];
      const n = Math.ceil(Math.hypot(q[0] - prev[0], q[2] - prev[2]) / 0.12);
      return [...Array.from({ length: n - 1 }, (_, j) => prev.map((c, i) => c + ((q[i] - c) * (j + 1)) / n)), q];
    }).filter((q, k, a) => k === 0 || Math.hypot(q[0] - a[k - 1][0], q[1] - a[k - 1][1], q[2] - a[k - 1][2]) > 1e-4);
    let L = 0;
    for (let k = 1; k < P.length; k++) L += Math.hypot(...P[k].map((c, i) => c - P[k - 1][i]));
    const t = S.tube(P, r, mat, { seg: Math.ceil(L / 0.03), radial, ...(ends ? { ends } : {}) });
    t.userData.hose = { pts: P, r };
    return t;
  };
  const circ = (t, circuit, circuitLabel, circuitFrom, circuitTo) => Object.assign(t.userData, { circuit, circuitLabel, circuitFrom, circuitTo }) && t;
  const flat = (lane, r) => lane.map(([x, z]) => [x, sol(r), z]);
  const out = [];

  // ================================================================ 1 — Groupe → bloc I/O MA618 (six boyaux 1/2 po)
  // Côté groupe (repère local du groupe) : chaque boyau monte de son orifice de travail ; ceux du côté +Z (« int »,
  // sous le levier de leur section) s'écartent de 25 mm le long de X pour passer entre les leviers ; tous passent
  // par-dessus le longeron haut du flanc −Z (dessus à 1,18 m) et descendent le long des panneaux (z −0,645) en ruban
  // (x 0,70 à 0,825, pas de 25 mm), puis prennent leur voie au sol vers +X (z −0,665 à −0,80, pas de 27 mm).
  const GV = GROUPE_ORIFICES.valve;
  // Option `ioDessus` (unité réelle) : surélévation (m) du passage des boyaux « ext » par-dessus le longeron haut
  // (0 par défaut : tracé du modèle de type, où ils effleurent le longeron).
  const hx = posee?.ioDessus ?? 0;
  const desc = GV.map((o) => {
    const [x, y, z] = o.p, xd = o.cote === 'int' ? x + 0.025 : x;
    const up = o.cote === 'int'
      ? [[x, y, z], [x + 0.006, y + 0.012, z], [x + 0.018, y + 0.032, z - 0.006], [xd, y + 0.065, z - 0.025], [xd, y + 0.11, z - 0.075], [xd, y + 0.125, z - 0.17], [xd, y + 0.11, z - 0.26], [xd, y + 0.07, z - 0.315], [xd, y + 0.0, z - 0.338]]
      : [[x, y, z], [x, y + 0.02, z], [x, y + 0.055, z - 0.015], [xd, y + 0.083 + hx, z - 0.075], [xd, y + 0.088 + hx, z - 0.17], [xd, y + 0.07 + hx, z - 0.24], [xd, y + 0.02, z - 0.285], [xd, y - 0.05, z - 0.291]];
    return { o, xd, up };
  }).sort((a, b) => b.xd - a.xd); // de la voie intérieure (x le plus grand) à la voie extérieure
  const IO_START = 0.96, IO_Z = -0.7325, IO_R = 0.135;
  const ioOff0 = desc.map((_, k) => 0.0675 - k * 0.027);
  // Côté foreuse : colonnes du bloc (x croissant) ; dans chaque colonne, rangée basse puis haute. Montées verticales
  // dans le plan x de la colonne, coudes concentriques (rayons 0,135 et 0,172, même centre) vers les mamelons ;
  // la colonne la plus proche (x le plus petit) prend les voies intérieures.
  // Colonnes et rangées lues dans le repère du bloc (`loc`) : la bascule de l'unité décale en x les deux raccords
  // d'une même colonne, qui ne doivent pas pour autant devenir deux colonnes (boyaux voisins qui se coupaient).
  const ports = BLOC_IO_RACCORDS.map((o) => (posee ? { p: V(o.p).applyMatrix4(posee.assise).toArray(), n: V(o.n).transformDirection(posee.assise).toArray(), loc: o.p } : { ...o, loc: null }))
    .map((o) => ({ p: W(drill, o.p), n: D(drill, o.n), loc: o.loc ?? W(drill, o.p) }))
    .sort((a, b) => a.loc[0] - b.loc[0] || a.loc[1] - b.loc[1]);
  const xs = [...new Set(ports.map((q) => q.loc[0].toFixed(4)))].map(Number);
  const ioEnd = ports.map((q, k) => {
    const col = xs.indexOf(Number(q.loc[0].toFixed(4))), row = k % 2;
    const Rt = row ? 0.172 : 0.135, zs = q.p[2] - 0.02 - col * 0.074; // début du coude du haut
    return { q, col, row, Rt, zs, zr: zs - Rt };
  });
  const IO_X1 = 0.2, ioMid1 = -0.6725;
  const ioOff1 = ioEnd.map((e) => e.zr - ioMid1);
  const ioLanes = couloir([PK2([IO_START, IO_Z]), PK2([IO_START + 0.45, IO_Z]), ...(posee?.io ?? [[-1.4, -2.97], [-0.95, -2.62], [-0.64, -1.98],
    [-0.47, -1.38], [-0.3, -0.98]]), [-0.06, -0.73], [IO_X1 - 0.08, ioMid1], [IO_X1, ioMid1]], ioOff0, ioOff1, posee?.lache?.io);
  const ioDir = D(pack, [1, 0, 0]);
  desc.forEach((d, k) => {
    const e = ioEnd[k], lane = ioLanes[k];
    // Descente le long des panneaux (repère du groupe) puis coude vers la voie : départ de la voie en x_d + R.
    const zl = -0.665 - k * 0.027;
    const down = [...d.up, [d.xd, 0.75, (-0.645 + zl) / 2]].map(PK);
    const q0 = PK([d.xd + IO_R, 0, zl]);
    const arc0 = coudeSol([q0[0], q0[2]], [ioDir[0], ioDir[2]], IO_R, R_IO);
    // Raccord de la voie au couloir : tronçon droit de q0 au départ de la voie.
    const pre = [[q0[0] + (lane[0][0] - q0[0]) * 0.5, sol(R_IO), q0[2] + (lane[0][1] - q0[2]) * 0.5]];
    // Arrivée : de la fin du couloir, droit le long de +X jusqu'au pied de la montée, coude, montée, coude du haut.
    const [px, py, pz] = e.q.p, zr = e.zr, Rb = 0.135;
    // Unité posée : les deux boyaux d'une colonne montent dans le plan x du raccord bas de la colonne (coudes
    // concentriques comme au modèle de type) ; celui du raccord haut, que la bascule décale en x, rejoint son raccord
    // dans le coude du haut.
    const xp = posee ? ioEnd.find((f) => f.col === e.col && f.row === 0).q.p[0] : px;
    const rise = [];
    for (let i = 0; i <= 5; i++) { const a = (i / 5) * (Math.PI / 2); rise.push([xp - Rb + Rb * Math.sin(a), sol(R_IO) + Rb - Rb * Math.cos(a), zr]); }
    const yTop = py - e.Rt;
    rise.push([xp, (rise[rise.length - 1][1] + yTop) / 2, zr]);
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); rise.push([xp + (px - xp) * lisse(i / 6), yTop + e.Rt * Math.sin(a), e.zs - e.Rt * Math.cos(a)]); }
    rise.push([px, py, pz]);
    const pts = [...down, ...arc0, ...pre, ...flat(lane, R_IO), ...rise];
    const sec = ['avant', 'milieu', 'arrière'][Math.round((0.8 - d.o.p[0]) / 0.05)] ?? '?';
    out.push(circ(pose(pts, R_IO, { radial: 8 }), 'dr-bloc-io', `Bloc I/O : raccord ${k + 1} (colonne ${e.col + 1}, rangée ${e.row ? 'haute' : 'basse'})`,
      `Groupe : valve directionnelle M4-12-3, section ${sec}, orifice ${d.o.cote === 'ext' ? 'côté −Z' : 'côté +Z'} (hypothèse du modèle)`,
      `Foreuse : bloc I/O MA618, mamelon colonne ${e.col + 1}, rangée ${e.row ? 'haute' : 'basse'} (affectation : hypothèse du modèle)`));
  });

  // ================================================================ 2 — Moteur de rotation de la tête ↔ groupe
  // Côté tête (repère de P012) : A sort vers +Z et passe en haut par-dessus le moteur, B sort vers −Z et passe juste
  // au-dessus de l'axe de forage (0,14 m au-dessus des tiges), le drain monte de son raccord ; trois arcs imbriqués
  // (B dessous, drain, A dessus) vers le côté −Z, puis boucle pendante le long du mât jusqu'au sol (point de pose à
  // x −1,37 : la boucle donne le mou de la course de la table vers −X).
  const MO = MOTEUR_ORIFICES;
  const loop = (z, dx = 0, r = R_HP) => [[-0.70 + dx, 0.95, z], [-0.79 + dx, 0.72, z], [-0.91 + dx, 0.45, z], [-1.06 + dx, 0.2, z], [-1.21 + dx, 0.055, z], [-1.37, sol(r), z]];
  const nud = (o, e = 0.003) => o.p.map((c, i) => c + o.n[i] * e); // bout posé contre la face du raccord
  const aP = head(nud(MO.A)), bP = head(nud(MO.B)), dP = head(nud(MO.drain));
  const headB = [bP, [bP[0], bP[1] + 0.003, bP[2] - 0.05], [bP[0] - 0.01, bP[1] + 0.04, bP[2] - 0.15], [bP[0] - 0.025, bP[1] + 0.07, bP[2] - 0.29],
    [bP[0] - 0.04, bP[1] + 0.055, bP[2] - 0.45], [bP[0] - 0.06, bP[1] - 0.03, bP[2] - 0.63], [bP[0] - 0.09, bP[1] - 0.17, bP[2] - 0.77],
    [bP[0] - 0.13, bP[1] - 0.35, bP[2] - 0.85], ...loop(-0.66)];
  const headD = [dP, [dP[0], dP[1] + 0.045, dP[2]], [dP[0] - 0.005, dP[1] + 0.11, dP[2] - 0.045], [dP[0] - 0.02, dP[1] + 0.155, dP[2] - 0.165],
    [dP[0] - 0.04, dP[1] + 0.155, dP[2] - 0.325], [dP[0] - 0.065, dP[1] + 0.075, dP[2] - 0.515], [dP[0] - 0.095, dP[1] - 0.095, dP[2] - 0.715],
    [dP[0] - 0.13, dP[1] - 0.3, dP[2] - 0.865], [dP[0] - 0.17, dP[1] - 0.5, dP[2] - 0.935], ...loop(-0.70, -0.02, R_IO)];
  const headA = [aP, [aP[0], aP[1], aP[2] + 0.07], [aP[0] - 0.005, aP[1] + 0.07, aP[2] + 0.2], [aP[0] - 0.015, aP[1] + 0.24, aP[2] + 0.27],
    [aP[0] - 0.025, aP[1] + 0.43, aP[2] + 0.22], [aP[0] - 0.035, aP[1] + 0.56, aP[2] + 0.05], [aP[0] - 0.05, aP[1] + 0.6, aP[2] - 0.2],
    [aP[0] - 0.065, aP[1] + 0.56, aP[2] - 0.48], [aP[0] - 0.08, aP[1] + 0.42, aP[2] - 0.76], [aP[0] - 0.1, aP[1] + 0.19, aP[2] - 0.98],
    [aP[0] - 0.13, aP[1] - 0.06, aP[2] - 1.11], [aP[0] - 0.17, aP[1] - 0.29, aP[2] - 1.142], ...loop(-0.74, -0.04)];
  // Côté groupe (repère local) : orifices de l'AA4VG125 (flanc +Z), le long du flanc +Z des pompes à z 0,27, sous le
  // réservoir vers −Z, sortie par la fenêtre du panneau bas du bout +X (y 0,19 à 0,53 ; z −0,51 à −0,33), descente au
  // sol devant le bout +X. Drain : de l'orifice bas du double cooler, le long du flanc −Z sous les pompes.
  const ra = nud(GROUPE_ORIFICES.rotA), rb = nud(GROUPE_ORIFICES.rotB), rc = nud(GROUPE_ORIFICES.refroidisseur);
  const inPack = (p, y, zw) => [p, [p[0], p[1], p[2] + 0.04], [p[0] + 0.03, y, p[2] + 0.095], [p[0] + 0.12, y, 0.27], [0.45, y, 0.275], [0.7, y, 0.265],
    [0.83, y, 0.2], [0.89, y, 0.02], [0.93, y - 0.005, -0.2], [1.02, y - 0.01, zw + 0.03], [1.2, y - 0.015, zw]];
  const packA = [...inPack(ra, 0.335, -0.46), [1.31, 0.31, -0.46], [1.43, 0.23, -0.46], [1.53, 0.1, -0.46], [1.6, 0.035, -0.46], [1.66, sol(R_HP), -0.46]].map(PK);
  const packB = [...inPack(rb, 0.46, -0.36), [1.31, 0.44, -0.36], [1.43, 0.35, -0.36], [1.52, 0.2, -0.36], [1.59, 0.07, -0.36], [1.66, sol(R_HP), -0.36]].map(PK);
  const packD = [rc, [rc[0] + 0.05, rc[1], rc[2]], [-0.03, 0.242, -0.51], [0.4, 0.236, -0.495], [0.85, 0.236, -0.48], [1.05, 0.238, -0.44],
    [1.2, 0.24, -0.41], [1.31, 0.232, -0.41], [1.42, 0.15, -0.41], [1.52, 0.05, -0.41], [1.6, 0.017, -0.41], [1.66, sol(R_IO), -0.41]].map(PK);
  const RT = posee?.rot;
  const rotLanes = couloir([PK2([1.66, -0.41]), PK2([1.95, -0.39]), ...(RT?.couloir ?? [[-1.3, -2.4], [-1.42, -1.85], [-1.62, -1.3],
    [-1.74, -0.95], [-1.68, -0.76], [-1.5, -0.70], [-1.37, -0.70]])], [0.05, 0, -0.05], RT?.off1 ?? [0.04, 0, -0.04], posee?.lache?.rot);
  const rot = [
    [packB, RT?.traces.B ?? headB, R_HP, 'dr-rotation-b', 'Rotation B : groupe ↔ moteur de la tête', 'Groupe : pompe hydrostatique AA4VG125, orifice haute pression supérieur (hypothèse du modèle)', 'Tête : moteur AA6VM160, orifice à bride du côté −Z (B : hypothèse du modèle)'],
    [packD, RT?.traces.drain ?? headD, R_IO, 'dr-drain', 'Drain du moteur de la tête → groupe', 'Tête : raccord de drain du moteur AA6VM160', 'Groupe : orifice bas du double cooler SBV6 (hypothèse du modèle)'],
    [packA, RT?.traces.A ?? headA, R_HP, 'dr-rotation-a', 'Rotation A : groupe ↔ moteur de la tête', 'Groupe : pompe hydrostatique AA4VG125, orifice haute pression inférieur (hypothèse du modèle)', 'Tête : moteur AA6VM160, orifice à bride du côté +Z (A : hypothèse du modèle)'],
  ];
  rot.forEach(([pk, hd, r, ...lab], k) => {
    const pts = [...pk, ...flat(rotLanes[k], r).slice(1, -1), ...hd.slice().reverse()];
    const t = circ(pose(pts, r, { radial: r > 0.015 ? 10 : 8 }), ...lab);
    if (lab[0] === 'dr-drain') [t.userData.circuitFrom, t.userData.circuitTo] = [t.userData.circuitTo, t.userData.circuitFrom];
    out.push(t);
  });

  // ================================================================ 3 — Eau : pompe KF40 → foreuse
  // Côté waterpack (repère local) : du collecteur +X le long de la culasse, par-dessus le cadre du flanc +X (dessus à
  // 1,05 m), descente devant ce flanc (à l'écart du réducteur de pression), puis au sol le long du flanc −Z du groupe.
  const WS = WATER_SORTIE.p.map((c, i) => c + WATER_SORTIE.n[i] * 0.003);
  const wUp = [WS, [WS[0] + 0.06, WS[1], WS[2]], [WS[0] + 0.2, WS[1] + 0.02, WS[2] - 0.01], [WS[0] + 0.36, WS[1] + 0.1, WS[2] - 0.06],
    [WS[0] + 0.5, WS[1] + 0.24, WS[2] - 0.12], [0.62, WS[1] + 0.29, WS[2] - 0.15], [0.72, WS[1] + 0.22, WS[2] - 0.17], [0.775, WS[1] + 0.02, WS[2] - 0.19],
    [0.79, 0.45, WS[2] - 0.2]].map((p) => W(water, p));
  const wq = W(water, [0.8, 0, WS[2] - 0.2 - 0.13]), wd = D(water, [0, 0, -1]);
  const wArc = coudeSol([wq[0], wq[2]], [wd[0], wd[2]], 0.13, R_EAU);
  const wLane = couloir([[wq[0], wq[2]], [wq[0] + wd[0] * 0.25, wq[2] + wd[2] * 0.25], ...(posee?.eau ?? [[-5.15, -3.15], [-4.8, -3.55], PK2([-1.0, -1.0]),
    PK2([0.3, -1.02]), PK2([1.6, -0.99]), [-1.3, -3.28], [-0.75, -2.98], [-0.32, -2.3], [-0.14, -1.72]]), [-0.08, -1.36]], [0], [0], posee?.lache?.eau)[0];
  out.push(circ(pose([...wUp, ...wArc.slice(0, -1), ...flat(wLane, R_EAU)], R_EAU), 'dr-eau', 'Eau : waterpack → foreuse',
    'Waterpack : pompe Pratissoli KF40, collecteur de refoulement côté +X (hypothèse du modèle)',
    'Foreuse : aucun raccord d\'eau modélisé (émerillon absent du manuel) — boyau arrêté au sol près du flanc −Z'));

  // ================================================================ 4 — Câble de commande : console → boîte électrique
  // Départ au dernier point du tronçon de P026 (même section, même matériau : pas de raccord visible), dans le
  // prolongement de sa tangente ; arc vers la gauche de l'opérateur (hors de sa vue sur la tête), descente derrière
  // la console, au sol derrière le traîneau, le long du flanc +Z du groupe, montée à la prise de la boîte électrique
  // (fiche à travers la fenêtre du panneau PP7169).
  const G = posee?.cable?.troncon ?? GROS_CABLE.pts, ge = G[G.length - 1], gp = G[G.length - 2];
  const gt = V(ge).sub(V(gp)).normalize();
  const cUp = [ge, V(ge).addScaledVector(gt, 0.06).toArray(), ...(posee?.cable?.haut ?? [[-0.26, 1.63, -0.37], [-0.33, 1.68, -0.43],
    [-0.45, 1.61, -0.48], [-0.56, 1.32, -0.52], [-0.62, 0.86, -0.55], [-0.65, 0.42, -0.57]])].map((p) => W(cons, p));
  const cdl = posee?.cable?.dir ?? [-1, 0, 0]; // sens du câble au sol, au pied de sa descente (repère de la console)
  const cpi = posee?.cable?.pied ?? [-0.65, -0.57]; // pied de la descente [x, z] (repère de la console)
  const cq = W(cons, [cpi[0] + 0.16 * cdl[0], 0, cpi[1] + 0.16 * cdl[2]]), cd = D(cons, cdl);
  const cArc = coudeSol([cq[0], cq[2]], [cd[0], cd[2]], 0.16, R_CABLE);
  const cLane = couloir([[cq[0], cq[2]], [cq[0] + cd[0] * 0.3, cq[2] + cd[2] * 0.3], ...(posee?.cable?.couloir ?? [[-2.13, 0.8], [-2.14, 0.3], [-2.12, -0.3], [-2.15, -0.8],
    [-2.22, -1.2]]), PK2([1.3, 0.84]), PK2([0.4, 0.83]), PK2([-0.5, 0.82]), PK2([-1.15, 0.8]), PK2([-1.47, 0.72]), PK2([-1.56, 0.6])], [0])[0];
  const pr = GROUPE_ORIFICES.prise.p, FX = pr[0] - 0.105; // bout de la fiche (hors du panneau, x −1,2015)
  const cIn = [[-1.6, 0.1, pr[2] + 0.06], [-1.56, 0.4, pr[2] + 0.025], [-1.46, 0.7, pr[2] + 0.005], [-1.37, 0.84, pr[2]], [FX - 0.04, pr[1], pr[2]], [FX, pr[1], pr[2]]].map(PK);
  const cable = pose([...cUp, ...cArc.slice(0, -1), ...flat(cLane, R_CABLE), ...cIn], R_CABLE, { radial: 10, ends: 'none' });
  circ(cable, 'dr-commande', 'Câble de commande : console → groupe', 'Console : gros câble noir (tronçon de la photo, P026)',
    'Groupe : prise de la boîte électrique PA706 (hypothèse du modèle : seule prise modélisée)');
  // Fiche du câble : corps (dans la fenêtre du panneau, contre la prise), bague de verrouillage, presse-étoupe.
  const fiche = S.group(
    S.at(S.cyl(0.04, pr[0] - FX - 0.012, 'black', { axis: 'x', seg: 20 }), [(pr[0] + FX) / 2 - 0.006, pr[1], pr[2]]),
    S.at(S.ring(0.046, 0.039, 0.02, 'darkSteel', { axis: 'x', seg: 20 }), [pr[0] - 0.02, pr[1], pr[2]]),
    S.at(S.cyl(0.026, 0.03, 'black', { axis: 'x', seg: 6 }), [FX + 0.012, pr[1], pr[2]]),
  );
  fiche.applyMatrix4(pack.matrixWorld); // posée comme le groupe
  out.push(cable, fiche);
  return out;
}
