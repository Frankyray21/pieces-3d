// Modèles 3D des équipements : src/models/<id>/, ou src/refonte/<id>/ s'il est refait à neuf. Le code de chacun est un
// morceau à part (src/data/morceaux.js), chargé à l'ouverture de sa machine.
import { attente, chargerMorceau, relancer } from './morceaux.js';
import VUES from './vues-3d.js';
import { chargerRefait, importeurRefait } from './refonte.js';

const ANCIENS = import.meta.glob('../models/*/index.js');
const AUCUN = Object.freeze({ builders: Object.freeze({}) });
const charges = new Map(); // équipement → { builders, overview, usure }

/** Modèle déjà chargé : { builders, … }, builders vides avant chargerModele(). */
export const modele = (eq) => charges.get(eq) || AUCUN;
/** Vrai si l'assemblage a une vue 3D, que son code soit chargé ou non. */
export const a3d = (eq, vue) => !!VUES[eq]?.includes(vue) || !!modele(eq).builders[vue];

async function charger(eq) {
  const refait = await chargerRefait(eq);
  const m = refait ? null : await ANCIENS[`../models/${eq}/index.js`]?.();
  const code = { builders: refait || m?.default || {}, overview: m?.overview, usure: m?.USURE_CAO };
  charges.set(eq, code);
  return code;
}

/** Charge le code du modèle d'un équipement, une seule fois ; rejette s'il ne vient pas (encore, bouton : voir morceaux.js). */
export const chargerModele = (eq, o) => chargerMorceau(eq, () => charger(eq), o);
/** Depuis combien de temps (ms) ce code est attendu, 0 s'il est là. */
export const attenteModele = (eq) => attente(eq);
/** Code attendu depuis trop longtemps : redemandé à côté de la première demande (relancer, morceaux.js). */
export const relancerModele = (eq, pret, bouton) => relancer(eq, importeurRefait(eq) || ANCIENS[`../models/${eq}/index.js`], pret, bouton);
