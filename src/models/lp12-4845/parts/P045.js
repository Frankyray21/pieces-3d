// P045 — Tuyauterie du radiateur 626-5321 (manuel 2011076, pages 20 et 21) : boyau d'évent 3/8 po (1) du dessus
// du vase d'expansion au raccord en T de la conduite haute (626-3454 de P039), boyau de chauffage 1 po (2) du bas
// du vase au piquage bas du radiateur, colliers (3, 4), raccords cannelés et coudes (5 à 8).
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, y vers le haut, z à droite ;
// P039 l'insère sans déplacement. Cotes hors tout ≈ 0,40 (x) × 1,05 (y) × 0,80 (z).
// Coté : boyau 1 po (r ext. 18 mm), boyau 3/8 po (r ext. 9 mm), raccords 1/4 NPT, 3/4 NPT et cannelé 1 po
// (désignations). Estimé : tracé des boyaux d'après le schéma de la page 20, entre les piquages de P041 et P043
// et le raccord 11 de P039 (le boyau 1 est listé 130 po, le tracé modélisé est plus court).
import * as THREE from 'three';
import { RAD_POSE, VASE_POSE, PIQ, collier, versDir } from './P043.js';
import { VASE } from './P041.js';
import { assouplir, gaine } from '../cassette/souple.js';

// Raccord en T de la conduite haute (P039, repère 11) : nipple 1/4 NPT sur le dessus.
export const TE11 = [-2.28, 1.9, -0.16];
const vG = (p) => p.map((v, i) => v + VASE_POSE[i]);
const rG = (p) => p.map((v, i) => v + RAD_POSE[i]);

export default function P045(api) {
  const { S } = api;
  const { at, group, lathe } = S;
  const I = (v) => v * 0.0254;
  const r1 = 0.0095, r2 = 0.0175;

  // Coude 2089-4-4 (1/4 NPT mâle-femelle à 90°) : sort selon +Y puis tourne vers d (dans le plan XZ ou Y).
  const coude = () => group(
    lathe([[0, 0], [I(0.27), 0], [I(0.27), 0.012], [0, 0.012]], 'brass', { seg: 16 }),
    at(S.box(0.018, 0.02, 0.018, 'brass', { r: 0.002 }), [0, 0.022, 0]),
    at(lathe([[0, 0], [I(0.24), 0], [I(0.24), 0.016], [0, 0.016]], 'brass', { seg: 16 }), [0, 0.022, 0.009], [Math.PI / 2, 0, 0]),
  );
  // Raccord cannelé 1/4 NPT mâle × 3/8 (1802224) le long de +Y : six pans, filet, trois cannelures.
  const cannele = (rb, L, hexR, hexH) => lathe([[0, 0], [hexR, 0], [hexR, hexH], [rb * 0.75, hexH], [rb * 0.75, hexH + 0.004],
    [rb, hexH + 0.006], [rb * 0.82, hexH + L * 0.33], [rb, hexH + L * 0.36], [rb * 0.82, hexH + L * 0.66], [rb, hexH + L * 0.69], [rb * 0.7, hexH + L], [0, hexH + L]], 'brass', { seg: 16 });

  // --- évent : dessus du vase → T de la conduite haute
  const ev = vG(VASE.event.p); // trou taraudé sur le dessus du vase
  ev[1] = VASE_POSE[1] + VASE.y0 + VASE.H; // face du dessus
  // 6 — coudes 2089-4-4 (×2) : sur le vase (sortie vers -z) et sur le T 11 (sortie vers +z).
  api.part('6', at(coude(), ev, [0, Math.PI, 0]), [0, 0.15, 0]);
  api.part('6', at(coude(), [TE11[0], TE11[1] + 0.035, TE11[2]]), [0, -0.12, 0.1]);
  // 5 — raccords cannelés 3/8 (×2) au bout des coudes.
  const b1 = [ev[0], ev[1] + 0.022, ev[2] - 0.025];
  const b2 = [TE11[0], TE11[1] + 0.057, TE11[2] + 0.025];
  api.part('5', versDir(cannele(0.0065, 0.026, 0.009, 0.008), b1, [0, 0, -1]), [0, 0.15, -0.05]);
  api.part('5', versDir(cannele(0.0065, 0.026, 0.009, 0.008), b2, [0, 0, 1]), [0, -0.12, 0.15]);
  // 1 — boyau d'évent 3/8 po.
  const e1 = [b1[0], b1[1], b1[2] - 0.03], e2 = [b2[0], b2[1], b2[2] + 0.03];
  api.part('1', gaine(assouplir([[e1[0], e1[1], e1[2] + 0.018], e1, [e1[0] - 0.02, e1[1] - 0.01, e1[2] - 0.05], [-2.24, 2.05, -0.06], [e2[0] + 0.02, e2[1] + 0.025, e2[2] + 0.04], e2, [e2[0], e2[1], e2[2] - 0.018]], r1, { cle: 'P045 1', tete: 0.034 }), r1), [0, 0.2, 0.15]);
  // 4 — colliers du boyau d'évent (×2).
  api.part('4', versDir(collier(api, r1, 0.008), [b1[0], b1[1], b1[2] - 0.026], [0, 0, 1]), [0, 0.15, -0.12]);
  api.part('4', versDir(collier(api, r1, 0.008), [b2[0], b2[1], b2[2] + 0.026], [0, 0, 1]), [0, -0.1, 0.2]);

  // --- retour : bas du vase → piquage 1 po du bas du radiateur
  const so = vG(VASE.sortie.p); // face du bossage 3/4 NPT (sortie vers -z)
  // 7 — adaptateur FF1162-12-12 (3/4 NPT mâle × 3/4 NPT femelle, six pans) ; 8 — cannelé 2081-16-12 (1 po × 3/4 NPT).
  api.part('7', versDir(lathe([[0, 0], [I(0.5), 0], [I(0.5), 0.004], [I(0.62), 0.006], [I(0.62), 0.024], [I(0.5), 0.026], [0, 0.026]], 'zinc', { seg: 6 }), so, [0, 0, -1]), [0, 0, -0.15]);
  const s8 = [so[0], so[1], so[2] - 0.026];
  api.part('8', versDir(cannele(0.0135, 0.04, I(0.62), 0.016), s8, [0, 0, -1]), [0, 0, -0.25]);
  const t8 = [s8[0], s8[1], s8[2] - 0.05];
  // 2 — boyau de chauffage 1 po : descend par l'ouverture du capot, longe le côté gauche, passe sous la buse et
  // remonte au piquage bas de la boîte droite du radiateur.
  const pb = rG(PIQ.bas1.p); // bout du piquage (sortie vers +z)
  const f1 = [t8[0], t8[1], t8[2] + 0.035], f2 = [pb[0], pb[1], pb[2] - 0.035];
  api.part('2', gaine(assouplir([f1, t8, [t8[0] - 0.02, t8[1] - 0.04, t8[2] - 0.07], [-2.21, 1.85, -0.31], [-2.24, 1.62, -0.37], [-2.26, 1.32, -0.37],
    [-2.29, 1.14, -0.28], [-2.3, 1.11, 0.0], [-2.3, 1.11, 0.25], [-2.33, 1.18, 0.52], [pb[0], pb[1], pb[2] + 0.06], pb, f2], r2, { cle: 'P045 2', tete: 0.062, courbure: 6 }), r2), [0.25, -0.1, 0]);
  // 3 — colliers du boyau 1 po (×2).
  api.part('3', versDir(collier(api, r2), [t8[0], t8[1], t8[2] + 0.012], [0, 0, 1]), [0, 0, -0.3]);
  api.part('3', versDir(collier(api, r2), [pb[0], pb[1], pb[2] - 0.012], [0, 0, 1]), [0.15, 0, 0.2]);
  return { view: { dir: [1, 0.5, -0.9] } };
}
