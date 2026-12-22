// Modèles 3D refaits à neuf par Opus 5.6 d'après les documents de référence (src/refonte/<id>/index.js, voir le README
// de ce dossier). Demande de François (2026-12-21) : « Je veux que ça soit clairement indiqué que ces modèles 3D
// [sont] faits par Opus 5.6 » : la mention ne va qu'aux modèles refaits, jamais aux anciens.
const MODULES = import.meta.glob('../refonte/*/index.js', { eager: true });
// En développement, « ?ancien » dans l'adresse (http://localhost:5173/?ancien#stm-1500) remet les anciens modèles, pour comparer.
const COMPARER = import.meta.env.DEV && new URLSearchParams(location.search).has('ancien');
const REFAITS = new Map(COMPARER ? [] : Object.entries(MODULES).map(([f, m]) => [f.split('/')[2], m]));

export const MENTION = 'Modèle 3D fait par Opus 5.6';

/** Builders du modèle refait, ou undefined. */
export const buildersRefaits = (id) => REFAITS.get(id)?.default;
/** Fiche du modèle refait ({ date, sources, usure }), ou null si l'équipement garde son ancien modèle. */
export const refonteDe = (id) => (REFAITS.has(id) ? REFAITS.get(id).refonte || {} : null);
export const idsRefaits = () => [...REFAITS.keys()];
/** Étiquette HTML de la mention, vide pour un ancien modèle. */
export const mentionRefonte = (id) => (REFAITS.has(id) ? `<span class="mention-opus">${MENTION}</span>` : '');
