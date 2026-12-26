// Données complémentaires des équipements : public/equipment/<id>/<nom>.json
// (bulles : positions des bulles des dessins ; donnees : données techniques ;
// entretien : points d'entretien ; procedures : procédures pas à pas ; consignes : consignes des dessins ;
// schemas : schémas en couleur par circuit ; systemes : systèmes fonctionnels pour la vue 3D ; utilisation : manuel de l'utilisateur ; prise-en-main : prise en
// main de la console).
//
// Site publié : lues à la demande, une fois, au chargement d'un équipement dont
// l'index (public/equipment/index.json, champ « extras ») déclare les fichiers —
// aucune requête pour un équipement qui n'en a pas (donc aucune erreur 404), et
// rien de plus dans le module des autres équipements. Publication en Artifact :
// inscrites dans la page (<script type="application/json" id="extras">,
// scripts/build-artifact.mjs), sans fichier à publier ni requête.
// Les fonctions les lisent ensuite sans attendre (ctx.equipmentData).
//
// Unité réelle du registre (docs/registre.md) : elle offre les outils de son modèle de base sans copie des fichiers.
// Son entrée d'index (tools/unites/genere.mjs) les déclare par leur chemin dans le dossier du modèle :
// « extras »: ["stm-1500/bulles", "stm-1500/donnees", …]. Un nom qui contient « / » est lu dans
// public/equipment/<chemin>.json et rangé sous son nom court (« bulles ») pour l'unité : les fonctions le lisent
// comme si le fichier était dans le dossier de l'unité. Les repères qu'il contient (assemblages « P019 », pages
// « P008 ») sont ceux du modèle, que l'unité reprend : ils ouvrent l'assemblage ou la page de l'unité.

const BY = new Map(); // « <id>/<nom> » → données

/** Données inscrites dans la page (publication en Artifact) : { « <id>/<nom> » : données }. */
const INLINE = (() => {
  try { return JSON.parse(document.getElementById('extras')?.textContent || 'null') || {}; } catch { return {}; }
})();

/**
 * Charge les données complémentaires « names » de l'équipement « id » (une fois). Un fichier absent ou illisible
 * est signalé dans la console : la fonction qui en dépend n'apparaît pas ; il est redemandé à la prochaine ouverture
 * de l'équipement (réseau revenu).
 */
export async function loadExtras(id, names = [], cache = 'default') {
  await Promise.all(names.map(async (name) => {
    // « stm-1500/bulles » : fichier du modèle de base, rangé sous « <unité>/bulles ».
    const source = name.includes('/') ? name : `${id}/${name}`;
    const key = `${id}/${source.slice(source.lastIndexOf('/') + 1)}`;
    if (BY.has(key)) return;
    if (source in INLINE) { BY.set(key, INLINE[source]); return; }
    try {
      const res = await fetch(`equipment/${source}.json`, { cache });
      if (!res.ok) throw new Error(String(res.status));
      BY.set(key, await res.json());
    } catch (err) {
      console.warn(`[données] ${source}.json non chargé`, err);
    }
  }));
}

/** Données « name » de l'équipement « id » (chargées par loadExtras), ou null s'il n'en a pas. */
export function equipmentData(id, name) {
  return (id && BY.get(`${id}/${name}`)) ?? null;
}
