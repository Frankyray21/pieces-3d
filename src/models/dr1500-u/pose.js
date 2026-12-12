// Pose de la foreuse DR1500-U (P002) autre que celle de la couverture : mât basculé, table et tête reculées sur le
// mât, pattes d'extension posées ailleurs, vérins de tilt sortis, câble du treuil passé dans le kit de poulie.
// Sert aux unités réelles du registre (src/models/<unité>/), qui posent la foreuse telle que sur leurs photos :
//   api.sub('P002', { quality: 0.35, pose: { bascule: 22, pivot: 'avant', course: 0.3, pattes: {…}, cable: true } })
// Sans option `pose`, P002 garde exactement la pose de référence (mât à 0°, rentré, table en avant) : les vues du
// modèle de type ne changent pas.
//
// GRANDEURS DE LA POSE (toutes facultatives ; valeur par défaut = pose de référence) :
//   bascule  angle du mât en degrés, positif quand le bout côté trou (+X) descend et l'arrière monte ;
//   pivot    'avant' ou 'arriere' : tourillons de l'assise qui restent dans leurs split-blocs (TILT.x de layout.js) ;
//            les autres sortent des leurs. Défaut : 'avant' si bascule > 0, 'arriere' sinon ;
//   course   recul de la table et de la tête le long du mât depuis la position avant, en mètres (0 à TABLE.travel) ;
//            le fût du vérin d'avance suit la table (option `course` de P004) ;
//   pattes   { haut: [x, y], pied: [x, y], z } : œil haut dans le repère de l'assise et du mât en pose de référence
//            (il suit la bascule), œil bas dans le repère foreuse (fixe, sol à y = 0), axe des pattes à ±z à l'œil
//            haut et à ±zPied à l'œil bas (défaut : z ; PATTE.z pour garder les chapes de la plaque d'ancrage).
//            Défaut : oreilles de la plaque de pied du mât et chapes de la plaque d'ancrage (PATTE, layout.js). La
//            plaque d'ancrage MA617 suit l'œil bas (ses chapes restent sous les pattes) ;
//   poulie   angle en degrés du kit de poulie P006 autour de son boulon de bascule (rep. 14, PF.pivot), par rapport
//            au mât ; positif quand le haut du kit part vers l'arrière (−X). Défaut 0 (pose de la couverture) ;
//   poulieRetournee  true : kit de poulie monté retourné (demi-tour autour de la droite des deux arbres) : poulies
//            aux mêmes places, flasque MA616 du côté −Z au lieu de +Z (face lisse et écrous d'arbre vers −Z) ;
//   cable    true : câble du treuil, du tambour à la poulie arrière #2, à la poulie avant, puis dans l'axe de forage
//            jusqu'au mandrin (pas de tige dans la machine : il s'arrête derrière le mandrin) ; rayon CABLE_R.
//   verins  { frame: [x, y], assise: [x, y], fut } : chapes des vérins de tilt relevées sur l'unité, quand elles ne
//            sont pas aux cotes estimées du modèle de type : chape du frame (repère foreuse, fixe ; le frame et les pins
//            GA608 la suivent), chape de l'assise (repère de l'assise en pose de référence ; P003 la dessine là),
//            longueur du fût (m, de l'œil de fond au presse-étoupe). Défaut : TILT.cylFrame, TILT.cylAssise.
// Les vérins de tilt restent sur leurs chapes (TILT.cylFrame sur le frame, TILT.cylAssise sur l'assise, ou celles de
// l'option `verins`) : leur longueur suit la bascule, le fût garde sa longueur (de référence, ou `verins.fut`) et la
// tige sort.
//   assise  options passées telles quelles à l'assise P003 (ex. `flanc` : tôle de côté propre à l'unité).
//   kitPoulie  options passées telles quelles au kit de poulie P006 (ex. `plaque` : flasque oblong de l'unité).
//
// matricesPose(pose) donne les matrices (repère foreuse) de la partie basculée et de la table : un appelant s'en sert
// pour mener ses boyaux aux raccords de la tête ou du bloc I/O dans la nouvelle pose.
import * as THREE from 'three';
import { IN, TILT, TABLE, RCB, RC, POULIE, HOIST, PATTE, AXIS_Y, CHUCK } from './layout.js';
import { ensemblePieces, eclate, pattesExtension, plaqueAncrage, PATTE_EYES } from './parts/ensemble-pieces.js';
import { verin, PF } from './parts/_structure.js';

const DEG = Math.PI / 180;
export const CABLE_R = 0.008; // câble du treuil Ø 5/8 po environ [estimé : le manuel ne le désigne pas]

/** Pose complétée par ses valeurs par défaut. */
export function poseComplete(pose = {}) {
  const bascule = pose.bascule || 0;
  const pattes = { haut: PATTE_EYES.top, pied: PATTE_EYES.foot, z: PATTE.z, ...(pose.pattes || {}) };
  pattes.zPied ??= pattes.z;
  return {
    bascule,
    pivot: pose.pivot || (bascule > 0 ? 'avant' : 'arriere'),
    course: Math.min(Math.max(pose.course || 0, 0), TABLE.travel),
    pattes,
    poulie: pose.poulie || 0,
    poulieRetournee: !!pose.poulieRetournee,
    cable: !!pose.cable,
    verins: pose.verins || null,
    assise: pose.assise || null,
    kitPoulie: pose.kitPoulie || null,
  };
}

/**
 * Matrices de la pose dans le repère foreuse : `bascule` (assise, mât et tout ce qu'il porte), `table` (table, tête,
 * mandrin : bascule puis recul de la course), `pivot` [x, y] de l'axe de bascule.
 */
export function matricesPose(pose = {}) {
  const P = poseComplete(pose);
  const [px, py] = [TILT.x[P.pivot === 'avant' ? 0 : 1], TILT.y];
  const bascule = new THREE.Matrix4().makeTranslation(px, py, 0)
    .multiply(new THREE.Matrix4().makeRotationZ(-P.bascule * DEG))
    .multiply(new THREE.Matrix4().makeTranslation(-px, -py, 0));
  const table = bascule.clone().multiply(new THREE.Matrix4().makeTranslation(-P.course, 0, 0));
  // Kit de poulie : rotation autour du boulon de bascule (repère foreuse de référence), puis bascule du mât.
  const [kx, ky] = PF.pivotAbs;
  const poulie = bascule.clone().multiply(new THREE.Matrix4().makeTranslation(kx, ky, 0))
    .multiply(new THREE.Matrix4().makeRotationZ(P.poulie * DEG)).multiply(new THREE.Matrix4().makeTranslation(-kx, -ky, 0));
  if (P.poulieRetournee) {
    // Kit retourné d'un demi-tour autour de la droite des deux arbres : poulies aux mêmes places, flasque de l'autre côté.
    const [ax, ay] = POULIE.pos, axe = new THREE.Vector3(PF.lower[0], PF.lower[1], 0).normalize();
    poulie.multiply(new THREE.Matrix4().makeTranslation(ax, ay, 0)).multiply(new THREE.Matrix4().makeRotationAxis(axe, Math.PI))
      .multiply(new THREE.Matrix4().makeTranslation(-ax, -ay, 0));
  }
  return { bascule, table, poulie, pivot: [px, py], pose: P };
}

/** Point [x, y, z] du repère de référence transformé par la matrice M. */
export const transforme = (M, p) => new THREE.Vector3(...p).applyMatrix4(M).toArray();

/**
 * Foreuse P002 dans la pose donnée. Même découpage et mêmes repères que P002 (chaque ligne de la liste a son objet,
 * en même quantité), mêmes sous-assemblages ; appelée par P002 quand l'option `pose` est donnée.
 */
export function foreusePosee(api, pose, { quality }) {
  const { S } = api;
  const { bascule: MB, table: MT, poulie: MK, pose: P } = matricesPose(pose);
  const q = { quality };
  const pose3 = (obj, M) => { obj.applyMatrix4(M); return obj; };
  const sub = (id, pos, M, extra = {}) => {
    const o = api.sub(id, { ...q, ...extra });
    if (pos) S.at(o, pos);
    return pose3(S.group(o), M);
  };
  const V = P.verins;
  const optsAssise = { ...(P.assise || {}), ...(V?.assise ? { chapeVerin: V.assise } : {}) };
  api.part('7', sub('P003', null, MB, optsAssise), [0, 0.35, 0]);
  api.part('5', sub('P004', null, MB, P.course ? { course: P.course } : {}), [0, 0.8, 0]);
  api.part('3', sub('P005', TABLE.pos, MT), [0.2, 1.25, 0]);
  api.part('2', sub('P012', TABLE.pos, MT), [0.2, 1.8, 0]);
  api.part('6', sub('P006', POULIE.pos, MK, P.kitPoulie || {}), [-0.7, 1.2, 0]);
  api.part('16', sub('P025', RCB.pos, MB), [0.75, 0.45, 0.35]);
  api.part('10', sub('P021', RC.pos, MB), [1.15, 0.55, 0.75]);
  api.part('14', sub('P014', HOIST.pos, new THREE.Matrix4()), [-0.55, 0.6, -1.75]);

  // Pièces sans page : frame et pins fixes ; bloc I/O sur l'assise (bascule) ; pattes, plaque d'ancrage et vérins
  // de tilt refaits entre leurs points d'attache dans la pose.
  const E = ensemblePieces(api, { cylFrame: V?.frame });
  const haut = transforme(MB, [...P.pattes.haut, 0]);
  E['1'] = E['1'].map((o) => pose3(o, MB));
  E['8'] = pattesExtension(api, { top: [haut[0], haut[1]], foot: P.pattes.pied, z: P.pattes.z, zPied: P.pattes.zPied });
  E['9'] = plaqueAncrage(api, { foot: P.pattes.pied, z: P.pattes.zPied });
  E['12'] = verinsTiltPoses(api, MB, V);
  for (const [ref, objs] of Object.entries(E)) objs.forEach((o, i) => api.part(ref, o, eclate(ref, i)));

  if (P.cable) api.add(cableTreuil(api, MB, MT, MK));
  return { view: { dir: [0.75, 0.45, -0.9] } };
}

/** Vérins de tilt HBU3532 entre la chape du frame (fixe) et celle de l'assise (basculée) ; fût de longueur fixe
 * (option `verins` : chapes et fût relevés sur l'unité). */
function verinsTiltPoses(api, MB, V = null) {
  const a = V?.frame || TILT.cylFrame, b0 = V?.assise || TILT.cylAssise;
  const b = transforme(MB, [...b0, 0]);
  const bore = 3.5 * IN, rodR = 0.875 * IN, r = bore / 2;
  const L0 = Math.hypot(b0[0] - a[0], b0[1] - a[1]), len0 = L0 - 0.6 * r - 0.9 * rodR, fut = V?.fut ?? len0 * (1 - 0.35);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), len = L - 0.6 * r - 0.9 * rodR;
  const rod = Math.min(0.75, Math.max(0.05, 1 - fut / len));
  return [-1, 1].map((s) => verin(api, a, [b[0], b[1]], s * TILT.cylZ, bore, { rodR, rod }));
}

/**
 * Câble du treuil, tracé dans le plan z = 0 du repère basculé (tambour ramené dans ce repère) : du dessus du tambour
 * vers l'arrière, sous la poulie arrière #2 qu'il contourne par l'arrière, montée le long du côté arrière des deux
 * poulies, passage par-dessus la poulie avant, puis descente vers l'avant jusque derrière le mandrin (dans l'axe).
 */
function cableTreuil(api, MB, MT, MK) {
  const { S } = api;
  const inv = MB.clone().invert();
  const dr = transforme(inv, [HOIST.pos[0], HOIST.pos[1] + HOIST.drumY, 0]);
  const cD = [dr[0], dr[1]], rD = 0.11; // rayon d'enroulement [estimé : tambour garni]
  const P0 = POULIE.pos, R = POULIE.r + CABLE_R;
  const dansMat = (p) => { const q = transforme(inv, transforme(MK, [...p, 0])); return [q[0], q[1]]; };
  const cL = dansMat([P0[0] + PF.lower[0], P0[1] + PF.lower[1]]), cU = dansMat([P0[0], P0[1]]);
  const fe = transforme(inv, transforme(MT, [TABLE.pos[0] + CHUCK.x0 - CHUCK.len - 0.05, AXIS_Y, 0]));
  const E = [fe[0], fe[1]];
  const ang = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const sur = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  /** Angle du point de tangence sur le cercle (c, r) d'une droite issue de p ; haut = celui de plus grand y. */
  const tangence = (p, c, r, haut) => {
    const d = Math.hypot(p[0] - c[0], p[1] - c[1]), phi = ang(c, p), al = Math.acos(Math.min(1, r / d));
    const [a1, a2] = [phi + al, phi - al];
    return (Math.sin(a1) > Math.sin(a2)) === haut ? a1 : a2;
  };
  const arc = (c, r, a0, a1, k = 10) => Array.from({ length: k + 1 }, (_, i) => sur(c, r, a0 + ((a1 - a0) * i) / k));
  // Tangente extérieure commune aux deux poulies, du côté arrière (−X).
  const u = [cU[0] - cL[0], cU[1] - cL[1]], lu = Math.hypot(...u);
  const aN = Math.atan2(u[0] / lu, -u[1] / lu); // normale côté −X (u monte de la poulie #2 à la poulie avant)
  const aIn = tangence(cD, cL, R, false); // arrivée sous la poulie #2
  const aDep = tangence(sur(cL, R, aIn), cD, rD, true); // départ du dessus du tambour
  const aOut = tangence(E, cU, R, true); // sortie par-dessus la poulie avant
  const norm = (a, ref) => { while (a > ref) a -= 2 * Math.PI; return a; }; // angle décroissant depuis ref
  const pts2 = [
    sur(cD, rD, aDep),
    ...arc(cL, R, aIn, norm(aN, aIn)),
    ...arc(cU, R, aN, norm(aOut, aN)),
    E,
  ];
  const pts = pts2.map(([x, y]) => transforme(MB, [x, y, 0]));
  return S.tube(pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2]) > 1e-3),
    CABLE_R, 'darkSteel', { seg: 200, radial: 8, sharp: true });
}

