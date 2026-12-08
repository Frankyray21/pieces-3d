// P029 — Installation du moteur CAT C4.4 628-2439 (manuel 2011076, page 4 ; feuilles P029, P030) : ligne 2 de la
// liste principale du porteur (P028). Repère : REPÈRE DU PORTEUR (dim.js : origine au sol sous l'axe
// d'articulation, x vers l'avant, y vers le haut, z vers la droite) ; P028 l'insère à l'identité à la place de son
// bloc « 2 ». Deux lignes : section A (P031 : moteur, supports, circuit de carburant, radiateur, capots, pédales)
// et section B (P051 : cloche de pompe et accouplement au volant), toutes deux déjà dans le repère du porteur.
// Encombrement ≈ 3,0 × 1,7 × 2,0 m (capots et garde-boue compris).
export default function P029(api) {
  const { S } = api;
  api.part('1', S.group(api.sub('P031')), [0, 0, 0]);
  api.part('2', S.group(api.sub('P051')), [0.45, 0, 0]);
  return { view: { dir: [0.9, 0.55, 1.0] } };
}
