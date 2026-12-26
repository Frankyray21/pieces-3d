// Petits outils partagés par l'accueil et l'écran de simulation.
/** Texte sûr à mettre dans du HTML. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Ponctuation d'un texte affiché : espace insécable devant « ; : ! ? » » et après « « » (au téléphone, une ligne commençait par un
 *  « ; » tout seul). Va aussi sur du HTML ; la voix lit les deux espaces pareil. */
export const ponctuer = (s) => String(s ?? '').replace(/ (?=[;:!?»])/g, '\u00a0').replace(/« /g, '«\u00a0');

/** Empreinte du dossier de la page (public/simulation/), écrite au build par vite.simulation.config.js. */
const EMPREINTE = typeof __EMPREINTE_SIM__ === 'string' ? __EMPREINTE_SIM__ : '';
/** Adresse d'un fichier du dossier de la page (place de travail, vignettes), marquée de l'empreinte du dossier. Ces
 *  fichiers gardent leur nom d'une version à l'autre : la marque fait reprendre un fichier modifié, malgré la copie
 *  gardée par le navigateur ou par le service worker du catalogue (usage hors ligne). */
export const fichier = (chemin) => (EMPREINTE ? `${chemin}?v=${EMPREINTE}` : chemin);
