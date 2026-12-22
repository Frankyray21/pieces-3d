// Étapes numérotées d'une consigne de dessin (consignes.js ; contrôlé par scripts/check-fiches.mjs).

/**
 * « Notes : 1. … 2. … 3. … » → { avant: 'Notes :', etapes: ['…', '…', '…'] }, ou null si le texte n'est pas une suite
 * numérotée. Seuls les nombres qui se suivent (1, 2, 3…) sont des numéros d'étape : une tolérance « (+0,5 / 0) » ou un
 * repère en fin de phrase (« 25 et 26. ») reste dans le texte.
 */
export function etapes(texte) {
  const s = String(texte), n = [];
  for (const m of s.matchAll(/(^|\s)(\d{1,2})[.)](?=\s*\S)/g)) if (Number(m[2]) === n.length + 1) n.push(m);
  if (n.length < 2) return null;
  return { avant: s.slice(0, n[0].index).trim(), etapes: n.map((m, i) => s.slice(m.index + m[0].length, n[i + 1]?.index).trim()) };
}
