// Registre des équipements réels : les machines de la flotte modélisées d'après leurs propres photos (docs/registre.md).
// Une unité est une entrée de public/equipment/index.json qui porte le champ « unite » :
//   { "numero": "2877", "base": "stm-1500", "type": "STM-1500", "photos": 5 }
// « base » : modèle du manuel dont l'unité reprend les listes et les pages (absent quand la machine est à la fois le
// modèle et l'unité, comme la BTI LP12 MRI 4845). Entrées écrites par tools/unites/genere.mjs.
//
// Lu par la page « Registre » (src/ui/features/registre.js), l'accueil (src/main.js), la vue « équipement seul »
// (vitrine.js), la recherche (recherche.js) et le greffon hors ligne (vite.config.js) : rien d'autre à inscrire pour
// qu'une nouvelle unité paraisse partout.
import { SECTEURS } from './vitrine.js';

/** Vrai pour une entrée de l'index qui est une unité réelle du registre. */
export const estUnite = (e) => !!(e && e.unite && e.unite.numero);

/** Unités réelles de l'index, dans l'ordre des secteurs (modèle de base ou machine), puis par numéro. */
export function unites(index) {
  const rang = (e) => {
    const id = e.unite.base || e.id;
    const i = SECTEURS.flatMap((s) => s.ids).indexOf(id);
    return i < 0 ? 1e6 : i;
  };
  return (index || []).filter(estUnite)
    .sort((a, b) => rang(a) - rang(b) || String(a.unite.numero).localeCompare(String(b.unite.numero), 'fr', { numeric: true }));
}

/** Unités réelles d'un modèle du manuel (« stm-1500 » → la 2877, la 2885…). */
export const unitesDe = (index, baseId) => unites(index).filter((e) => e.unite.base === baseId);

/**
 * Autres vues d'une unité (« unite.vues » de l'index : [{ id, nom, court, adresse }]) : la même machine dans une autre
 * position, d'après d'autres photos (BTI LP12 MRI 4845 : position de forage, vue F001). « adresse » : jeton de
 * l'adresse de la vue « machine seule » de cette position (#lp12-4845.forage) ; « unite.vueRacine » ({ nom, court })
 * nomme alors la vue d'ensemble (« Position de transport »). Lu par le registre et par la vue « équipement seul ».
 */
export const vuesDe = (e) => (e?.unite?.vues || []).filter((v) => v && v.id && v.nom);

/** Numéro d'unité tel que François le dit : « MRI 2877 ». */
export const numeroDe = (e) => `MRI ${e.unite.numero}`;

/**
 * Identification d'un équipement dans ses en-têtes (« n° de série STM-1500-128 ») : une unité réelle montre son numéro
 * d'unité tel quel (son champ « serial » vaut « Unité MRI 2877 » : son vrai numéro de série n'est pas publié).
 */
export const identifiant = (eq, majuscule = false) => {
  const s = String(eq?.serial || '');
  return !s || /^unit[ée](\s|$)/i.test(s) ? s : `${majuscule ? 'N' : 'n'}° de série ${s}`;
};

/**
 * Type court de la machine (« STM-1500 ») : le champ « type », sans le fabricant qui le précéderait ; à défaut, le nom
 * de l'entrée sans sa fin « — unité MRI 2877 » (le numéro est déjà affiché à côté).
 */
export function typeDe(e) {
  const t = String(e.unite?.type || String(e.name || '').replace(/\s*[—–-]\s*unit[ée].*$/i, '') || '').trim();
  const fab = String(e.manufacturer || '').trim();
  return fab && t.toLowerCase().startsWith(`${fab.toLowerCase()} `) ? t.slice(fab.length).trim() : t;
}

/** Secteur de l'unité (celui de son modèle de base, ou de la machine elle-même) ; null hors secteur. */
export function secteurDe(e) {
  const id = e.unite?.base || e.id;
  return SECTEURS.find((s) => s.ids.includes(id)) || null;
}
