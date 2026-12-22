// Points d'entretien d'une vue (entretien.js) : ceux que la 3D montre, et ceux dont la pièce n'y est pas dessinée. Un point
// du manuel ne disparaît jamais de la liste de sa machine : retiré sans le dire, on croit avoir tout graissé.

/** Assemblages contenus dans `id`, lui compris, à tous les niveaux (« children » : liens des listes, src/data/equipment.js). */
export function contenus(assemblies, id, vus = new Set()) {
  if (!vus.has(id) && assemblies.has(id)) {
    vus.add(id);
    assemblies.get(id).children.forEach((k) => contenus(assemblies, k, vus));
  }
  return vus;
}

/** Points de l'assemblage `vue`, numérotés ; trouve(point) rend { objs, marks }, ses objets dans le modèle affiché. */
export function pointsDeLaVue(defs, assemblies, vue, trouve) {
  const inclus = contenus(assemblies, vue), liste = [];
  for (const def of defs) {
    const { objs, marks } = trouve(def), absent = !objs.length && !marks.length;
    if (absent && ![def.assemblage, ...(def.marqueurs || []).map((m) => m.assemblage)].some((a) => inclus.has(a))) continue;
    liste.push({ n: liste.length + 1, def, objs, marks, absent });
  }
  return liste;
}
