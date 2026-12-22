// Étapes des missions (prise-en-main.json, « si ») : une étape est-elle faite ? Aucun DOM, pour que scripts/check-fiches.mjs
// rejoue les missions avec le vrai simulateur.
//   - un champ de sim.etat() (mode, pompe, stabAvant…) : sa valeur en ce moment ;
//   - visite, action : fait au moins une fois depuis le début de la mission ;
//   - actionDebut : début du nom du dernier geste (« swing » : horaire ou antihoraire). Fait avant son tour, il est à refaire.
export function etapeFaite(sim, si) {
  const et = sim.etat();
  return Object.entries(si).every(([k, v]) => {
    if (k === 'visite' || k === 'action') return sim.s.visite.has(v);
    if (k === 'actionDebut') return !!et.action?.startsWith(v);
    return et[k] === v;
  });
}
