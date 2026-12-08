// P209 — Couverture isolante Firwin, option EX-008-CA (manuel 2011076, pages 184 et 185 ; feuilles P209, P210) :
// repère 24 de la liste principale du porteur (P028). Une ligne : le jeu de couvertures Firwin 1013232 (P211).
// Repère : REPÈRE DU PORTEUR (dim.js) ; P028 l'insère à l'identité à la place de la couverture de son bloc « 24 ».
// Les couvertures épousent l'échappement de P207 (ligne 23 de P028). Encombrement ≈ 1,3 × 0,4 × 0,6 m.
export default function P209(api) {
  const { S } = api;
  api.part('1', S.group(api.sub('P211')), [0, 0.35, 0]);
  return { view: { dir: [0.5, 0.7, -1.0] } };
}
