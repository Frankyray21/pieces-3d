// Progression de l'apprenant : le meilleur résultat de chaque scénario, gardé sur l'appareil.
// Le menu des scénarios montre ce qui est réussi, ce qui reste, et le scénario à faire ensuite.
// Sur une tablette partagée, « Effacer mes résultats » repart de zéro pour le prochain opérateur.

// Module sans dépendance : les tests le chargent tel quel, avec un stockage simulé.
export const CLE = 'du-sim-meilleurs';
export const HISTO = 'du-sim-resultats';

// Stockage local, ou un stockage vide si le navigateur le refuse (navigation privée, appareil verrouillé).
const VIDE = { getItem: () => null, setItem() {}, removeItem() {} };
function stockage() { try { return window.localStorage || VIDE; } catch (e) { return VIDE; } }
const lireJSON = (s, k) => { try { return JSON.parse(s.getItem(k) || 'null'); } catch (e) { return null; } };

/** Ajoute un résultat au tableau m (modifié et rendu) : meilleure note (des essais réussis, s'il y en a), réussi une fois au moins, nombre d'essais. */
export function noter(m, id, score, reussi) {
  const a = m[id] || { score: 0, reussi: false, essais: 0 };
  const n = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  // un essai réussi l'emporte sur un raté mieux noté (faute critique) : ✔ va avec la note de l'essai réussi
  const mieux = !!reussi === a.reussi ? Math.max(a.score, n) : reussi ? n : a.score;
  m[id] = { score: mieux, reussi: a.reussi || !!reussi, essais: a.essais + 1 };
  return m;
}

// Note de 100 non réussie : avec la notation actuelle (scenarios.js, terminer), 100 veut dire toutes les étapes sans
// faute, donc réussi ; une telle entrée ne peut venir que d'un abandon enregistré par une ancienne version (la note
// d'un abandon valait alors 100). Elle compte pour 0.
const ancienAbandon = (x) => Math.round(Number(x.score) || 0) >= 100 && !x.reussi;

/** Meilleurs résultats des scénarios connus (ids). Une valeur abîmée dans le stockage ne bloque rien. Les anciens
 * abandons notés 100 sont ramenés à 0, et le stockage réécrit une fois. */
export function lire(ids, s = stockage()) {
  const brut = lireJSON(s, CLE), m = {};
  if (brut && typeof brut === 'object' && !Array.isArray(brut)) {
    let corrige = false;
    for (const id of ids) {
      const x = brut[id];
      if (!x || typeof x !== 'object') continue;
      const vieux = ancienAbandon(x);
      corrige = corrige || vieux;
      m[id] = {
        score: vieux ? 0 : Math.max(0, Math.min(100, Math.round(Number(x.score) || 0))),
        reussi: !!x.reussi,
        essais: Math.max(1, Math.round(Number(x.essais) || 1)),
      };
    }
    if (corrige) { try { s.setItem(CLE, JSON.stringify({ ...brut, ...m })); } catch (e) {} }
    return m;
  }
  // première fois : on part de l'historique (le plus ancien d'abord)
  const h = lireJSON(s, HISTO);
  if (Array.isArray(h)) {
    for (const x of h.slice().reverse()) if (x && typeof x === 'object' && ids.includes(x.id)) noter(m, x.id, ancienAbandon(x) ? 0 : x.score, x.reussi);
  }
  return m;
}

/** Garde un résultat. À appeler avant d'ajouter ce résultat à l'historique (sinon la reprise le compterait deux fois). */
export function garder(id, score, reussi, ids, s = stockage()) {
  if (!ids.includes(id)) return null;
  const m = noter(lire(ids, s), id, score, reussi);
  try { s.setItem(CLE, JSON.stringify(m)); } catch (e) {}
  return m;
}

/** Ajoute un essai en tête de l'historique (date, scénario, note, réussi, temps en secondes) ; 30 essais au plus.
 * À appeler après garder() : la reprise de lire() ne lit l'historique que si la progression n'existe pas encore.
 * aide : la bulle « Comment faire » a montré un geste pendant l'essai (null : non connu, essais d'avant). */
export const HISTO_MAX = 30;
export function ajouterHistorique(id, score, reussi, temps, s = stockage(), date = new Date(), aide = null) {
  const h = lireJSON(s, HISTO);
  const liste = Array.isArray(h) ? h.filter((x) => x && typeof x === 'object') : [];
  liste.unshift({
    date: date.toISOString(), id,
    score: Math.max(0, Math.min(100, Math.round(Number(score) || 0))),
    reussi: !!reussi, temps: Math.max(0, Math.round(Number(temps) || 0)),
    ...(aide === null ? {} : { aide: !!aide }),
  });
  liste.length = Math.min(liste.length, HISTO_MAX);
  try { s.setItem(HISTO, JSON.stringify(liste)); } catch (e) {}
  return liste;
}

/** Historique des essais des scénarios connus (ids), le plus récent en tête. */
export function historique(ids, s = stockage()) {
  const h = lireJSON(s, HISTO);
  if (!Array.isArray(h)) return [];
  return h.filter((x) => x && typeof x === 'object' && ids.includes(x.id)).map((x) => ({
    date: String(x.date || ''), id: x.id,
    score: ancienAbandon(x) ? 0 : Math.max(0, Math.min(100, Math.round(Number(x.score) || 0))), reussi: !!x.reussi,
    temps: Math.max(0, Math.round(Number(x.temps) || 0)), aide: typeof x.aide === 'boolean' ? x.aide : null,
  }));
}

/** Efface la progression et l'historique (nouvel opérateur sur le même appareil). */
export function effacer(s = stockage()) {
  try { s.removeItem(CLE); s.removeItem(HISTO); } catch (e) {}
}

/** Nombre de scénarios réussis, sur combien, et le premier qui reste à réussir (dans l'ordre du menu). */
export function bilan(m, ids) {
  const reussis = ids.filter(id => m[id] && m[id].reussi).length;
  return { reussis, total: ids.length, suivant: ids.find(id => !(m[id] && m[id].reussi)) || null };
}
