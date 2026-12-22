// Peintures et usure propres à une machine réelle (lot 6) : des clones, les matières communes ne changent pas.
import { mat, withFinish } from '../../viewer/materials.js';

const FAITES = new Map();
/**
 * Matière propre à une unité, gardée sous son nom. base : matière commune clonée ; couleur : 0xrrggbb ;
 * reglages : finition paintRust (rust 0 à 1, rs taille des plaques, rz, re, rh, rc), ou null pour garder la finition de base.
 */
export function peinture(nom, base, couleur, reglages = null, autres = {}) {
  if (!FAITES.has(nom)) {
    const m = mat(base).clone();
    m.name = nom;
    if (couleur != null) m.color.setHex(couleur);
    Object.assign(m, autres);
    if (reglages) withFinish(m, 'paintRust', reglages);
    FAITES.set(nom, m);
  }
  return FAITES.get(nom);
}

/** Remplace les matières d'un objet d'après leur nom : { red: ROUGE, umBlue: ROUGE, black: NOIR }. */
export function repeindre(objet, table) {
  objet.traverse((o) => {
    if (!o.isMesh) return;
    const f = (m) => table[m.name] || m;
    o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material);
  });
  return objet;
}

/** Profil d'usure (src/viewer/usure.js) d'un objet : { graisse: 0 à 1, neuve, frotte } ; haut : hauteur d'usure fixe (m). */
export function user(objet, { haut, ...profil }) {
  objet.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.usureProfil = { ...profil };
    if (haut != null) o.userData.hautUsure = haut;
  });
  return objet;
}

/** Pièces d'un sous-ensemble (api.sub) dont le repère de liste est dans refs. */
export const pieces = (racine, ...refs) => racine.children.filter((o) => refs.map(String).includes(o.userData.partRef));
/** Retire des pièces d'un sous-ensemble (non montées sur la machine réelle). */
export function retirer(racine, ...refs) {
  for (const o of pieces(racine, ...refs)) racine.remove(o);
  if (racine.userData.parts) racine.userData.parts = racine.userData.parts.filter((o) => o.parent === racine);
  return racine;
}
