// Boyaux pendants du modèle de type Cubex 6200 : bouts et passages de départ (voir cordes-cubex6200.mjs).
export const SANS = ['3'];
export default [
  // Boyau d'eau gris : du joint tournant, le long du flanc droit du mât, jusqu'au dessus du cadre avant.
  { nom: 'gris', r: 0.03, tenue: [0.2, 0.14], a: { p: [4.15, 2.378, 0], d: [-0.3, 0, 1], coude: 0.03 }, b: { p: [2.76, 1.066, 0.5], d: [1, 0, 0], coude: 0.03 },
    mid: [[4.0, 2.3, 0.5], [3.85, 1.6, 0.6], [3.55, 1.0, 0.62], [3.15, 1.0, 0.55]], mou: 1.0, raide: 1 },
  // Faisceau en gaine spirale : raccordé au chariot de la tête, pend jusqu'au sol, remonte au cadre avant.
  { nom: 'noir', r: 0.042, tenue: [0.16, 0.14], a: { p: [3.72, 2.0, -0.262], d: [0, 0, -1] }, b: { p: [2.76, 1.066, -0.72], d: [1, 0, 0], coude: 0.042 },
    mid: [[3.74, 1.2, -0.55], [3.7, 0.35, -0.72], [3.55, 0.06, -0.95], [3.35, 0.4, -0.95], [3.15, 1.1, -0.78]], mou: 1.0, raide: 1 },
  // Refoulements des deux pompes vers les banques de valves (bouts des boyaux de la 5200).
  { nom: 'refoulement pompe 71', r: 0.017, a: { p: [1.91, 1.24, 0.39], d: [-1, 0, 0] }, b: { p: [1.33, 0.835, 0.395], d: [1, 0, 0] }, mid: [[1.68, 1.1, 0.4]] },
  { nom: 'refoulement pompe 28', r: 0.017, a: { p: [1.94, 1.21, 0.563], d: [-1, 0, 0] }, b: { p: [0.98, 1.155, 0.395], d: [1, 0, 0] }, rayon: 0.08,
    mid: [[1.6, 1.3, 0.47], [1.3, 1.42, 0.42], [1.13, 1.3, 0.4]] },
  // Banque 16 vers la platine du mât : sur le plateau sous les pompes, par-dessus le cadre avant, puis le flanc gauche.
  ...[[0.8825, 0.37, 3.58, 1.51], [0.8825, 0.42, 3.62, 1.51], [0.9275, 0.37, 3.58, 1.55], [0.9275, 0.42, 3.62, 1.55]].map(([y, z, x, yb], i) => ({
    nom: `banc 16 → mât ${i + 1}`, r: 0.011, a: { p: [1.329, y, z], d: [1, 0, 0] }, b: { p: [x, yb, -0.192], d: [0, 0, -1] }, raide: 0.8, rayon: 0.1,
    mid: [[1.7, 0.83, 0.34 + (i % 2) * 0.03], [2.24, 0.86, 0.25 - i * 0.02], [2.55, 0.95, 0.05 - i * 0.02], [2.76, 1.12, -0.12 - i * 0.025], [3.1, 1.12, -0.32 - i * 0.02], [3.42, 1.25, -0.42 - i * 0.015]] })),
];
