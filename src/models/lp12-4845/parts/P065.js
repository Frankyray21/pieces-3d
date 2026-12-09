// P065 — Groupe électrique 2011076-ELEC (manuel 2011076, pages 40 et 41 ; feuilles P065, P066) : ligne 6 de la
// liste principale du porteur (P028).
// Repère : REPÈRE DU PORTEUR (dim.js : origine au sol sous l'axe d'articulation, x vers l'avant, y vers le haut,
// z vers la droite) ; P028 peut l'insérer à l'identité à la place de son bloc simplifié « 6 ».
// Lignes :
//  1 — alternateur 626-9709 (P067), construit dans le repère du porteur : inséré à l'identité ;
//  2 — logiciel « Phases » : représenté par l'image affichée sur l'écran du module IQAN-MD3 du tableau de bord ;
//  3 — schéma électrique 628-3095 (« voir à la fin du manuel ») : le dossier plié rangé dans la boîte à documents
//      de la console (photo ph02 : documents dans la boîte du pupitre) ;
//  4 — tableau de bord 628-3096 (P069, composant) : posé sans rotation sur le dessus de la console 626-5180, à la
//      place du boîtier de référence (repère 7) de P055 : x au milieu de la console, y = dessus de la console + 5 mm,
//      z au milieu du dessus de la console ;
//  5 — boîtier arrière 628-3098 (P073) : place estimée (photo ph26 : caisson inox devant le caisson avant gauche),
//      contre la face avant du caisson avant gauche (x = -0,38), centré à y = 1,0 et z = -0,72, porte vers l'avant.
//      Si P073 est construit dans un repère propre (boîte centrée près de son origine : origine au centre de la
//      face arrière, z vers la porte, y vers le haut), il est posé là (rotation de +90° autour de y) ; s'il est
//      construit dans le repère du porteur, il est inséré à l'identité ;
//  6 — faisceau 628-3100 (P077) : repère du porteur, à l'identité ;
//  7 — composants électriques 628-3101 (P079) : repère du porteur, à l'identité.
// Formes de secours (sous-ensembles pas encore modélisés) : alternateur, boîtier arrière, faisceau le long du cadre
// avant (trajet du bloc 6 de P028). Hors tout : celui des sous-ensembles (≈ 8,7 × 1,9 × 2,0 m).
import * as THREE from 'three';
import { inch, RAIL } from '../dim.js';
import { AR } from './P028.js';
import { CAB } from './P055.js';
import { CONSOLE } from './P057.js';
import { M, sousOu } from '../outils.js';
import { surFace } from './P069.js';

/** Pose du tableau de bord P069 dans le repère du porteur. */
export const POSE_TABLEAU = [
  AR.cab.x1 - CAB.tole - 0.084 - CONSOLE.L / 2,
  AR.cab.sol + CONSOLE.H + 0.005,
  CAB.consoleZ + (CONSOLE.dos + CONSOLE.zHaut) / 2,
];
/**
 * Pose du boîtier arrière P073 (s'il est construit dans un repère propre) : contre la face avant du caisson avant
 * gauche, porte vers l'articulation, dans la largeur de la machine (z de −0,965 à −0,355) et le dessus du coffret à
 * 1,50 m comme le coffret inox de ph33 et ph26 (au-dessus de la goupille d'articulation, rangée à droite).
 */
export const POSE_ARRIERE = { pos: [-0.376, 1.272, -0.66], rot: [0, Math.PI / 2, 0] };

export default function P065(api) {
  const { S } = api;
  const { at, group, box, cyl } = S;
  const I = inch;

  // 1 — alternateur (P067).
  api.part('1', group(sousOu(api, 'P067', () => group(
    at(cyl(0.085, 0.21, 'black', { axis: 'x' }), [-1.995, 1.5, -0.37]),
    at(cyl(0.045, 0.03, 'steel', { axis: 'x' }), [-2.12, 1.5, -0.37]),
  ))), [-0.3, 0.3, -0.3]);

  // 4 — tableau de bord (P069) sur la console.
  const tableau = sousOu(api, 'P069', () => group(
    box(0.62, 0.3, 0.262, M.inox, { pos: [0, 0.15, 0] }),
    surFace(S, box(0.6, 0.3, 0.004, 'black'), 0, 0, 0.002),
  ));
  api.part('4', at(group(tableau), POSE_TABLEAU), [0, 0.45, 0.35]);

  // 2 — logiciel Phases : image de l'écran du MD3 (pixels 456, 426 de la page 44).
  {
    const px = 0.62 / 740;
    const u = (456 - 535) * px, v = (522.5 - 426) * px;
    const lum = new THREE.MeshStandardMaterial({ color: 0x1b3d6e, emissive: 0x16407a, emissiveIntensity: 0.8, roughness: 0.15 });
    const g = group(surFace(S, new THREE.Mesh(new THREE.PlaneGeometry(0.092, 0.072), lum), u, v, 0.0168));
    api.part('2', at(g, POSE_TABLEAU), [0, 0.5, 0.6]);
  }

  // 3 — schéma électrique : dossier plié dans la boîte à documents du pupitre de la console.
  {
    const { yNez, nez, H, zHaut } = CONSOLE;
    const dz = zHaut - nez, dy = H - yNez, Ls = Math.hypot(dz, dy);
    const th = Math.atan2(dz, dy), cs = dy / Ls, sn = -dz / Ls;
    const pente = (o, x, s, n) => at(o, [x, yNez + s * cs + n * sn, nez - s * sn + n * cs], [th, 0, 0]);
    const doc = group(
      box(0.21, 0.2, 0.014, 'white', { r: 0.002, pos: [0, 0, 0.007] }),
      at(box(0.2, 0.19, 0.003, 'white', { r: 0.001 }), [0.005, 0.02, 0.03], [0.25, 0, 0.04]),
      box(0.212, 0.004, 0.016, 'lightGrey', { pos: [0, -0.098, 0.008] }),
    );
    const cons = group(pente(doc, -0.07, 0.15, -0.115));
    cons.position.set(POSE_TABLEAU[0], AR.cab.sol, CAB.consoleZ);
    api.part('3', group(cons), [0, 0.35, 0.4]);
  }

  // 5 — boîtier arrière (P073).
  {
    const [x, y, z] = POSE_ARRIERE.pos;
    // Boîtier inséré porte fermée (option du builder P073 ; sur sa propre page la porte est ouverte comme au dessin).
    let b = null;
    try { b = api.sub('P073', { ferme: true }); } catch (e) { if (!/introuvable/.test(e.message)) throw e; }
    if (b) {
      const c = new THREE.Box3().setFromObject(b).getCenter(new THREE.Vector3());
      if (c.length() < 0.7) b = at(group(b), POSE_ARRIERE.pos, POSE_ARRIERE.rot);
    } else {
      b = group(
        box(0.17, 0.39, 0.5, M.inox, { r: 0.006, pos: [x + 0.085, y, z] }),
        ...[-0.18, -0.06, 0.06, 0.18].map((dz) => at(cyl(I(0.4), 0.03, 'zinc', { seg: 12 }), [x + 0.085, y - 0.21, z + dz])),
      );
    }
    api.part('5', group(b), [0.3, 0, -0.3]);
  }

  // 6 — faisceau (P077).
  api.part('6', group(sousOu(api, 'P077', () => S.cable([[-1.2, 0.98, 0.46], [-0.5, RAIL - 0.05, 0.25], [0.6, RAIL - 0.08, I(17.5)], [4.1, RAIL - 0.08, I(17.5)]], 0.009))), [0, -0.2, 0.3]);

  // 7 — composants électriques (P079).
  api.part('7', group(sousOu(api, 'P079', () => group())), [0, 0.25, 0]);

  return { view: { dir: [0.9, 0.7, 1] } };
}
