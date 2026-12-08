// P205 — Échappement CAT C4.4 LP12, option EX-007-CA (manuel 2011076, pages 180 et 181 ; feuilles P205, P206) :
// repère 23 de la liste principale du porteur (P028). Une ligne : l'installation de l'échappement 626-9340 (P207).
// Repère : REPÈRE DU PORTEUR (dim.js) ; P028 l'insère à l'identité à la place de son bloc « 23 ».
// Encombrement ≈ 1,3 × 0,36 × 0,55 m (voir P207).
export default function P205(api) {
  const { S } = api;
  api.part('1', S.group(api.sub('P207')), [0, 0.3, 0]);
  return { view: { dir: [0.5, 0.7, -1.0] } };
}
