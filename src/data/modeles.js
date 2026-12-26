// Modèles 3D des équipements : src/models/<id>/, ou src/refonte/<id>/ s'il est refait à neuf. Le code de chacun est un
// morceau à part, chargé à l'ouverture de sa machine : la page démarre sans lui. Sans réseau, rien ne change : tous les
// morceaux sont dans la liste de fichiers gardés (sw.js, écrit par vite.config.js).
import VUES from './vues-3d.js';
import { chargerRefait } from './refonte.js';

const ANCIENS = import.meta.glob('../models/*/index.js');
const AUCUN = { builders: {} };
const charges = new Map(); // équipement → { builders, overview, usure }
const enCours = new Map(); // équipement → promesse de la même chose
const echecs = new Set(); // équipements dont le code n'est pas venu

/** Modèle déjà chargé : { builders, … }, builders vides avant chargerModele(). */
export const modele = (eq) => charges.get(eq) || AUCUN;
/** Vrai si l'assemblage a une vue 3D, que son code soit chargé ou non. */
export const a3d = (eq, vue) => !!VUES[eq]?.includes(vue) || !!modele(eq).builders[vue];

async function charger(eq) {
  const refait = await chargerRefait(eq);
  if (refait) return { builders: refait };
  const m = await ANCIENS[`../models/${eq}/index.js`]?.();
  return m ? { builders: m.default || {}, overview: m.overview, usure: m.USURE_CAO } : AUCUN;
}

/**
 * Code non venu alors que le site répond : il a été mis à jour pendant que la page était ouverte (les morceaux changent
 * alors de nom), ou le navigateur garde l'échec d'avant en mémoire. Recharger la page, à la même adresse, règle les deux.
 */
async function aRecharger(eq) {
  const script = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  try {
    const r = await fetch('index.html', { cache: 'no-store' });
    const page = r.ok ? await r.text() : '';
    return !!script && /assets\/index-[\w-]+\.js/.test(page) && (echecs.has(eq) || !page.includes(script));
  } catch { return false; } // pas de réseau
}

/** Charge le code du modèle d'un équipement, une seule fois ; rejette s'il ne vient pas (un nouvel appel réessaie). */
export function chargerModele(eq) {
  if (charges.has(eq)) return Promise.resolve(charges.get(eq));
  if (!enCours.has(eq)) {
    enCours.set(eq, charger(eq).then((m) => { charges.set(eq, m); return m; }, async (err) => {
      if (await aRecharger(eq)) { location.reload(); await new Promise(() => {}); }
      echecs.add(eq);
      throw err;
    }).finally(() => enCours.delete(eq)));
  }
  return enCours.get(eq);
}
