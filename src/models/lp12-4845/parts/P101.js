// P101 — Distributeur de commande 1007088 « Valve Directional Control » (manuel 2011076, pages 76 et 77) :
// distributeur proportionnel à sections empilées de type PVG 32, à une section de travail, commande manuelle.
// Repère du distributeur (voir P109.js) : origine au centre du corps de section PVB ; x le long de l'empilage
// (plaque d'extrémité 7 vers −x, section d'entrée 3 vers +x) ; y le long du tiroir (levier 1 vers +y, couvercle
// PVMD 6 vers −y) ; +z = face des orifices A / B et P / T, −z = face de fixation. Vu depuis +z, c'est la vue de
// face de la page 76 (levier en haut, plaque d'extrémité à gauche, section d'entrée à droite).
// Le parent (tuyauterie P083) le pose par cette origine, en orientant ces axes dans son repère.
// Dessin de la page 76 : une seule section de travail (corps PVB 4 et son tiroir 5) entre la plaque d'extrémité
// (7, 24 mm) et la section d'entrée (3, 49 mm) ; levier (1) en haut, couvercle PVMD (6) en bas ; tirants (8)
// à trois écrous de chaque côté ; deux clapets PVLP (2) dans la face des orifices de part et d'autre de A / B.
// Les raccords coudés dessinés sur les flancs de la section d'entrée ne sont pas dans la liste : non modélisés.
// Hors tout ≈ 0,14 (x, écrous compris) × 0,28 (y, du pommeau au couvercle) × 0,12 (z) m.
import { sousOu } from '../outils.js';
import { PVG, corps } from './P109.js';

export default function P101(api) {
  const { S } = api;
  const { at, group, box, cyl } = S;
  const { L, D, t, ti, te, xi, xe, yLP } = PVG;
  const ins = (id, secours) => group(sousOu(api, id, secours));

  // 4 — module de base PVB (corps, compensateur, navette, bouchons).
  api.part('4', ins('P109', () => box(t, L, D, PVG.fonte, { r: 0.002 })), [0, 0, 0]);
  // 5 — tiroir principal PVBS, sorti par le flanc du levier en vue éclatée.
  api.part('5', ins('P111', () => cyl(0.008, 0.11, 'chrome', { pos: [0, 0.003, PVG.zs] })), [0, 0.1, 0]);
  // 1 — levier (embase PVM) sur le flanc +y.
  api.part('1', ins('P103', () => group(
    box(0.044, 0.014, 0.07, 'castAlu', { pos: [0, L / 2 + 0.007, 0.004] }),
    box(0.024, 0.05, 0.04, 'castAlu', { pos: [0, L / 2 + 0.039, 0.004] }),
    cyl(0.0035, 0.09, 'chrome', { pos: [0.02, L / 2 + 0.12, 0.018] }),
  )), [0, 0.17, 0]);
  // 6 — couvercle PVMD sur le flanc −y.
  api.part('6', ins('P113', () => box(0.044, 0.03, 0.08, 'castAlu', { pos: [0, -L / 2 - 0.015, 0.005] })), [0, -0.07, 0]);
  // 2 — clapets antichoc / anticavitation PVLP (×2) dans la face des orifices, de part et d'autre de A / B.
  for (const s of [1, -1]) {
    api.part('2', at(ins('P105', () => cyl(0.0115, 0.011, 'steel', { seg: 6, axis: 'z', pos: [0, 0, 0.0055] })), [0, s * yLP, D / 2]), [0, s * 0.015, 0.06]);
  }
  // 3 — section d'entrée (PVP) côté +x.
  api.part('3', ins('P107', () => box(ti, L, D, PVG.fonte, { r: 0.002, pos: [xi, 0, 0] })), [0.09, 0, 0]);

  // 7 — plaque d'extrémité 157B2005 : tranche de 24 mm, portée d'étanchéité et canaux côté PVB, trous de passage
  // des tirants, lamages d'appui des rondelles sur la face extérieure.
  {
    const g = group(at(corps(api, { t: te, faces: [1] }), [xe, 0, 0]));
    for (const [y, z] of PVG.tirants) g.add(S.ring(0.0085, 0.0045, 0.0006, 'darkSteel', { axis: 'x', seg: 20, pos: [xe - te / 2 - 0.0003, y, z] }));
    api.part('7', g, [-0.08, 0, 0]);
  }

  // 8 — module PVAS : tirants, écrous, rondelles et joints d'empilage.
  api.part('8', ins('P115', () => group(...PVG.tirants.map(([y, z]) => cyl(0.004, 0.14, 'zinc', { axis: 'x', pos: [0.0125, y, z] })))), [0, 0, -0.14]);

  return { view: { dir: [0.35, 0.25, 1] } };
}
