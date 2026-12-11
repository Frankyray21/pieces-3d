// Petits outils partagés par l'accueil et l'écran de simulation.
/** Texte sûr à mettre dans du HTML. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
