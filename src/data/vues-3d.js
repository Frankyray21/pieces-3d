// Assemblages modélisés en 3D de chaque équipement : { '<équipement>': ['P01', …] }, sans avoir à charger leur code (liste
// des vues, recherche). Ici, en développement et dans les contrôles, ils sont lus dans les modèles eux-mêmes ; la version
// construite reçoit à la place de ce fichier la liste toute faite (vite.config.js, greffon « vues-3d »).
const COMPARER = import.meta.env.DEV && new URLSearchParams(location.search).has('ancien'); // comme src/data/refonte.js
const liste = (modules) => Object.fromEntries(Object.entries(modules).map(([f, m]) => [f.split('/')[2], vuesDe(m.default)]));

/** Vues d'une table de builders (« preload » et « liberer » n'en sont pas). */
export function vuesDe(builders) {
  return Object.keys(builders || {}).filter((k) => builders[k] && k !== 'preload' && k !== 'liberer');
}

export default {
  ...liste(import.meta.glob('../models/*/index.js', { eager: true })),
  ...(COMPARER ? {} : liste(import.meta.glob(['../refonte/*/index.js', '!../refonte/_*/index.js'], { eager: true }))),
};
