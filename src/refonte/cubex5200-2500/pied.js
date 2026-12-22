// Pied du mât de l'unité 2500 : ce que les photos 1 et 12 montrent en plus du dessin F15, tables fermées sous la tête.
// Repère de la table ouverte du modèle de type (x vers l'avant, y le long du mât, z du côté s) ; general.js la referme.
import * as THREE from 'three';
import { S, G, T, PI, tourne, tx, ty, conge, vis, bloc, soud, verin, fondre } from '../cubex-mri-5200/outils.js';
import { uv, miroir } from '../cubex-mri-5200/mat.js';
import { surTableFermee } from './pose.js';

const Y1 = 0.285;                 // dessus des tables
const TOURNE = Math.atan2(-0.891, 0.454);
/** Pose dans la table : u le long de la face d'accouplement, v vers l'arrière de la table. */
const aT = (o, u, y, v) => { const [x, z] = uv(u, v); return T(G(o), [x, y, z], [0, TOURNE, 0]); };

export function renfortTable(s) {
  const m = 'lightGrey', g = G();       // general.js : fourreaux graissés, cadres au rouge usé, tables d'acier brun
  // fourreau de l'axe d'articulation : gros tube à collet boulonné, levé au-dessus de la table (le plus haut des deux côtés)
  g.add(tourne([[0, 0.386], [0.072, 0.386], [0.074, 0.39], [0.074, 0.432], [0.07, 0.437], [0.05, 0.437], [0.05, 0.612], [0.047, 0.616], [0.036, 0.616], [0.036, 0.56], [0, 0.56]], 'black', 'y', [0.1, 0, 0.347], 40),
    vis([0, 1, 2, 3].map((k) => [0.1 + 0.061 * Math.cos(k * PI / 2 + 0.6), 0.437, 0.347 + 0.061 * Math.sin(k * PI / 2 + 0.6)]), 0.0095, { axis: 'y', rondelle: false }));
  // cadre de protection des vérins : deux longerons sur chant, deux traverses boulonnées
  for (const u of [-0.205, 0.185]) g.add(aT(S.box(0.012, 0.1, 0.27, m, { r: 0.002 }), u, Y1 + 0.05, 0.215), aT(T(S.box(0.044, 0.01, 0.27, m, { r: 0.002 }), [Math.sign(u) * -0.016, 0, 0]), u, Y1 + 0.005, 0.215));
  for (const v of [0.105, 0.345]) g.add(aT(T(S.box(0.402, 0.012, 0.036, m, { r: 0.002 }), [0, 0, 0]), -0.01, Y1 + 0.106, v), aT(vis([[-0.195, 0.006, 0], [0.175, 0.006, 0]], 0.0127, { axis: 'y', rondelle: false }), 0, Y1 + 0.106, v));
  // couvre-joint boulonné au bord de la face, patte de levage percée
  for (const u of [-0.205, 0.15]) g.add(aT(T(S.box(0.12, 0.012, 0.05, m, { r: 0.002 }), [0, 0, 0]), u, Y1 + 0.006, 0.079 - 0.0), aT(vis([[-0.04, 0.006, 0], [0.04, 0.006, 0]], 0.0127, { axis: 'y', rondelle: false }), u, Y1 + 0.006, 0.079));
  g.add(aT(tx(conge([[-0.03, 0], [0.03, 0], [0.03, -0.09, 0.028], [-0.03, -0.09, 0.028]]).reverse(), 0.014, m, { trous: [[0, -0.062, 0.013]] }), -0.27, 0.135, 0.2));
  return s > 0 ? fondre(g) : fondre(miroir(g));
}
/** Vérin de table (F15, 20) : pied fixe au mât, tige sortie jusqu'au levier de la table fermée. */
export const PIED20 = [-0.157, 0.23, 0.14];
export const tete20 = (s) => surTableFermee([0.016, 0.23, s * 0.395], s);
const L0 = Math.hypot(0.173, 0.255);
export function verinTable(s) {
  const A = new THREE.Vector3(PIED20[0], PIED20[1], s * PIED20[2]), B = new THREE.Vector3(...tete20(s)), L = A.distanceTo(B);
  const oeil = (y) => T(S.ring(0.026, 0.0135, 0.034, 'black', { axis: 'z', seg: 22 }), [0, y, 0]);
  const g = G(T(S.cyl(0.031, L0 * 0.6, 'black', { seg: 30 }), [0, L0 * 0.38, 0]), T(S.cyl(0.034, 0.02, 'black', { seg: 30 }), [0, L0 * 0.68, 0]), T(S.cyl(0.0145, L - L0 * 0.68, 'chrome', { seg: 20 }), [0, (L + L0 * 0.68) / 2 - 0.012, 0]), oeil(0.0), oeil(L), T(S.box(0.03, 0.03, 0.03, 'black', { r: 0.004 }), [0, 0.032, 0]));
  const d = B.sub(A).normalize(), z = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(d, z);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, d, z).setPosition(A));
  // bossages des deux orifices, à l'opposé du mât
  const o = G(), n = offset20(s); for (const k of [0.47, 0.66]) { const b = T(S.cyl(0.011, 0.014, 'black', { seg: 14 }), [0, 0, 0]), w = G(b); w.position.copy(A).addScaledVector(d, L0 * k).addScaledVector(n, 0.0255); w.quaternion.setFromUnitVectors(z, n); o.add(w); }
  return fondre(G(g, o));
}
/** Direction de sortie des orifices du vérin de table : vers le haut et l'arrière, d'équerre au fût. */
export function offset20(s) { const T2 = tete20(1), dx = T2[0] - PIED20[0], dz = T2[2] - PIED20[2], l = Math.hypot(dx, dz); return new THREE.Vector3((-dz / l) * 0.8275, 0.5615, (s * dx * 0.8275) / l); }
