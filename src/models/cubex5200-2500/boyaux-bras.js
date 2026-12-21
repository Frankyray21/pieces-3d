// Cubex MRI 5200, unité MRI 2500 : boyaux du bras (support coulissant du mât, F08) et du banc de commande manuel,
// vus sur les photos et absents du modèle de type (ligne 15 de la vue d'ensemble ; docs/unites/cubex5200-2500.md).
// Repère F04 : X vers l'avant (mât), Y vers le haut, +Z à droite.
//
// Bras : les cloisons de raccords 19 et 20 (avant gauche du châssis, huit passe-cloisons) alimentent les vérins du
// bras : valves d'équilibrage (14) des deux vérins de bascule, actionneur rotatif (15) et vérin de glissière (1).
// Banc de commande : corps de distributeurs derrière la plaque des leviers, deux boyaux par levier qui plongent vers
// le plancher, cylindre de commande sur le dessus et ses câbles gainés (photo du banc).
//
// Règle suivie (retours de François sur la BTI 4845) : un boyau ne fait jamais d'arche libre ; il repose sur les
// pièces ou pend entre ses deux bouts.
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';
import { FRAME } from '../cubex-mri-5200/frame.js';
import { flexReel as flex } from './boyau-reel.js';
import { TRAJETS_BRAS } from './boyaux-bras-trajets.js';
import { mat } from '../../viewer/materials.js';

const { xf, box, cyl, aim, V3, bag } = KIT;

let VERT = null, CREME = null;
const gaine = (nom, couleur) => { const m = mat('hose').clone(); m.color.setHex(couleur); m.name = nom; return m; };
// Boyaux à bande verte imprimée (photo du banc : « 448 BAR / 6500 PSI ») : rendus vert-noir.
const vert = () => (VERT ||= gaine('hoseVert', 0x2c3a30));
const creme = () => (CREME ||= gaine('hoseCreme', 0xb9b79a));

// Plan incliné de la glissière (frame.js) : point haut A, pente de 32°.
const TH = (32 * Math.PI) / 180;
const inc = (s, h = 0) => [0.96 + s * Math.cos(TH) + h * Math.sin(TH), 0.95 - s * Math.sin(TH) + h * Math.cos(TH)];

/** Les huit passe-cloisons des plaques 19 (haut) et 20 (bas), côté extérieur gauche : [x, y, z], sortie vers -Z. */
function passeCloisons() {
  const legA = inc(0.16, -0.04), legB = inc(0.36, -0.04);
  const xs = [legA[0] + 0.035, legA[0] + 0.1, legB[0] - 0.1, legB[0] - 0.035];
  const z = -(FRAME.halfW + 0.09);
  const out = [];
  for (const y of [1.065, 0.985]) for (const x of xs) out.push([x, y, z]);
  return out;
}

/**
 * Boyaux du bras : leurs deux bouts (point, direction de sortie), rayon, embouts.
 * @param cote déplacement du support coulissant vers +Z (m, POSE.cote)
 */
export function orificesBras(cote) {
  const pc = passeCloisons();
  const C = FRAME.actuator;
  const sortie = [0, 0, -1];
  const L = [];
  const ajoute = (nom, a, da, i) => L.push({ nom, a, da, b: pc[i], db: sortie, r: 0.0095, k: 0.8, ends: [true, true] });
  // Valves d'équilibrage (14) sur les fûts des vérins de bascule : deux orifices par valve, face extérieure (frame.js).
  const Lp = [C.x + FRAME.dumpBase.x, C.y + FRAME.dumpBase.y];
  const ang = Math.atan2(FRAME.dumpLever.y - FRAME.dumpBase.y, FRAME.dumpLever.x - FRAME.dumpBase.x);
  const u = [Math.cos(ang), Math.sin(ang)];
  const vp = [Lp[0] + u[0] * 0.1, Lp[1] + u[1] * 0.1];
  for (const [s, i0] of [[-1, 4], [1, 6]]) {
    [-1, 1].forEach((k, i) => ajoute(`bascule ${s < 0 ? 'gauche' : 'droite'} ${i + 1}`,
      [vp[0] + u[0] * k * 0.022, vp[1] + u[1] * k * 0.022, s * (0.31 + 0.092) + cote], [0, s < 0 ? 0.6 : -0.3, s], i0 + i));
  }
  // Actionneur rotatif (15) : orifices sur les chapeaux haut et bas (coudes vers le haut / le bas).
  ajoute('actionneur, bas', [C.x - 0.035, C.y - 0.47, 0.07 + cote], [0, -1, 0], 0);
  ajoute('actionneur, haut', [C.x - 0.035, C.y + 0.47, 0.07 + cote], [0, 1, 0], 1);
  // Vérin de glissière (1, à double tige, fixe dans le châssis) : coudes sur les deux bouts du fût, sous la glissière.
  ajoute('glissière gauche', [1.1, 0.79, -0.235], [0, 1, 0], 2);
  ajoute('glissière droite', [1.1, 0.79, 0.235], [0, 1, 0], 3);
  // Côté intérieur des passe-cloisons : nappe qui descend le long du support (21) et file vers l'arrière, le long du
  // flanc, sous le bord du plancher, jusqu'aux bancs de distributeurs (la suite est cachée par la tôle).
  pc.forEach((p, i) => L.push({
    nom: `alimentation ${i + 1}`, a: [p[0], p[1], -(FRAME.halfW + 0.03)], da: [0, 0, 1], b: [0.62 - 0.02 * i, 0.9 - 0.02 * (i % 4), -(FRAME.halfW + 0.024 + 0.02 * (i >> 2))], db: [1, 0, 0],
    r: 0.0085, k: 0.8, ends: [false, false],
  }));
  return L;
}

/**
 * Trace les boyaux du bras dans le sac B. Trajets calculés sans interférence (scripts/trajets-bras.mjs) pour les deux
 * poses du support : centré (modèle de type) ou poussé de POSE.cote (unité 2500).
 */
export function boyauxBras(B, cote) {
  const trajets = TRAJETS_BRAS[cote ? 'unite' : 'type'];
  orificesBras(cote).forEach((o, i) => {
    let t = trajets[i];
    // Orifice du haut de l'actionneur : le boyau sort droit vers le haut, il lui faut une boucle (rayon d'environ quatre
    // diamètres) avant de redescendre ; le trajet calculé y faisait un coude vif.
    if (o.nom === 'actionneur, haut' && t?.length > 5) {
      const [x, y, z] = o.a;
      t = [[x - 0.012, y + 0.115, z - 0.012], [x - 0.048, y + 0.118, z - 0.048], [x - 0.072, y + 0.06, z - 0.075], ...t.slice(4)];
    }
    if (t?.length) flex(B, o.a, o.da, o.b, o.db, t, o.r, { k: o.k, cover: vert(), ends: o.ends, mou: 0.3 });
  });
  return B;
}

/**
 * Banc de commande manuel : corps de distributeurs derrière la plaque des leviers (details.js, bancLeviers, posé en p),
 * deux boyaux par levier, cylindre de commande sur le dessus et ses câbles gainés.
 */
export function boyauxCommande(p = [-0.2, 1.0, 0.43], n = 7) {
  const B = bag();
  const [x, y, z] = p;
  const pas = 0.075, h = n * pas + 0.06;
  // Corps des sections (une par levier), empilées derrière la plaque, un peu vers l'arrière de la machine.
  const xc = x - 0.02, zc = z - 0.07;
  for (let i = 0; i < n; i++) {
    const yy = y + h - 0.05 - i * pas;
    B.add('darkSteel', xf(box(0.11, pas - 0.004, 0.12, 0.004), [xc, yy, zc]));
    B.add('steel', xf(cyl(0.006, 0.02, { seg: 8 }), [xc + 0.04, yy, zc + 0.065], [Math.PI / 2, 0, 0]));
  }
  B.add('darkSteel', xf(box(0.11, 0.03, 0.12, 0.004), [xc, y + 0.015, zc]));
  // Deux orifices par section sur la face arrière (-X) ; les boyaux tombent en nappe derrière le banc et plongent au
  // plancher (photo : faisceau serré de boyaux noirs et verts sous le banc).
  for (let i = 0; i < n; i++) {
    const yy = y + h - 0.05 - i * pas;
    for (const [j, dz] of [[0, -0.03], [1, 0.03]]) {
      const a = [xc - 0.055, yy, zc + dz];
      const ecart = 0.022 + 0.011 * i + 0.006 * j;
      const sol = [xc - 0.07 - ecart, 0.985, zc + dz * 1.3 - 0.01 * i];
      flex(B, a, [-1, 0, 0], sol, [0, 1, 0], [
        [a[0] - ecart * 0.8, yy - 0.015, a[2]],
        [sol[0] + 0.004, (yy + 0.985) / 2, (a[2] + sol[2]) / 2],
      ], 0.0085, { k: 0.8, cover: (i + j) % 3 ? 'hose' : vert(), ends: [true, false] });
      B.add('black', new THREE.CylinderGeometry(0.014, 0.014, 0.01, 12).translate(sol[0], 0.98, sol[2]));
    }
  }
  // Cylindre de commande couché sur le dessus du banc (photo : corps gris poussiéreux et son bloc de bout).
  const yt = y + h + 0.05;
  B.add('lightGrey', aim(cyl(0.035, 0.26, { seg: 20 }), V3([x - 0.03, yt, z - 0.05]), V3([1, 0, 0])));
  B.add('grey', xf(box(0.07, 0.08, 0.08, 0.006), [x + 0.13, yt, z - 0.05]));
  B.add('grey', xf(box(0.16, 0.012, 0.1, 0.003), [x + 0.02, y + h + 0.006, z - 0.05]));
  // Ses deux câbles gainés (gaine spiralée au départ) pendent derrière le banc jusqu'au plancher.
  const dep = [x - 0.16, yt, z - 0.05];
  for (const [k, cover] of [[0, 'hose'], [1, creme()]]) {
    const fin = [x - 0.2 - 0.05 * k, 0.99, z - 0.02 + 0.04 * k];
    flex(B, dep, [-1, 0, 0], fin, [0, 1, 0], [
      [dep[0] - 0.08, yt - 0.02, dep[2] + 0.02 * k],
      [dep[0] - 0.1 - 0.04 * k, yt - 0.25, dep[2] + 0.03 * k],
      [fin[0] + 0.01, 1.2, fin[2]],
    ], 0.005 + 0.002 * k, { k: 0.6, cover, ends: [k === 0, false] });
  }
  return B;
}
