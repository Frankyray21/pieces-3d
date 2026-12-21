// Peinture d'usine des DU311 : rouge orangé sur toute la structure, d'après les photos du manuel de l'utilisateur
// (pages 11, 46, 99, 100, 105 et 113 : châssis, capots, cabine, glissière, mât, stabilisateurs et jantes rouges ;
// marchepied de la cabine jaune ; coffrets électriques en acier inoxydable ; moyeux noirs ; lettrage blanc). Même rouge
// que les simulateurs (décision de François, 2026-12-04).
//
// Les builders gardent leurs matières de dessin (grey, lightGrey) ; la peinture passe une fois l'assemblage construit,
// jusque dans ses sous-assemblages : la fiche d'un sous-assemblage et la machine complète ont donc la même couleur.
// Repasser sur une pièce déjà peinte ne change rien. Les matières posées sont celles de la bibliothèque : ni noms de
// pièces, ni repères, ni formes ne changent.
import { mat } from '../../viewer/materials.js';

const ROUGE = { grey: 'rougeMRI', lightGrey: 'rougeMRI' };

function peindre(obj, exceptions, id, ref = null, table = ROUGE) {
  if (obj.userData.partRef !== undefined && ref !== obj.userData.partRef) {
    ref = obj.userData.partRef;
    const t = exceptions[id]?.[ref];
    if (t) table = { ...table, ...t };
  }
  if (obj.userData.isAssembly) {
    id = obj.userData.assemblyId; ref = null;
    const t = exceptions[id]?.['*'];
    if (t) table = { ...table, ...t };
  }
  if (obj.isMesh) {
    const sub = (m) => (m && table[m.name] ? mat(table[m.name]) : m);
    obj.material = Array.isArray(obj.material) ? obj.material.map(sub) : sub(obj.material);
  }
  for (const c of obj.children) peindre(c, exceptions, id, ref, table);
}

/**
 * Builder peint. exceptions : { feuille: { repère: { matière de dessin: matière } } } — table propre à une pièce (et à ce
 * qu'elle contient), ajoutée au rouge ; repère '*' : toute la feuille ; { grey: 'grey' } garde la matière de dessin.
 */
export function peint(id, builder, exceptions = {}) {
  if (typeof builder !== 'function') return builder;
  const base = exceptions[id]?.['*'] ? { ...ROUGE, ...exceptions[id]['*'] } : ROUGE;
  return Object.assign((api, opts) => {
    const objets = [];
    const garder = (o) => { objets.push(o); return o; };
    const meta = builder({ ...api, part: (...a) => garder(api.part(...a)), add: (o) => garder(api.add(o)) }, opts);
    for (const o of objets) peindre(o, exceptions, id, null, base);
    return meta;
  }, builder);
}

/** Tous les builders d'un équipement. */
export const peints = (builders, exceptions) =>
  Object.fromEntries(Object.entries(builders).map(([id, b]) => [id, peint(id, b, exceptions)]));

// ------------------------------------------------------------------ pièces qui ne sont pas rouges
const JAUNE = { grey: 'safety', lightGrey: 'safety', steel: 'safety' };
const INOX = { grey: 'inox', lightGrey: 'inox' };
const BLANC = { black: 'white', grey: 'white', lightGrey: 'white', charcoal: 'white' };
const BRUT = { grey: 'grey', lightGrey: 'lightGrey' };

/** DU311-TVK (chenilles). */
export const HORS_ROUGE = {
  P020: { 22: BLANC, 24: BLANC },   // « SANDVIK LOGO, WHITE », « DU311-T, WHITE »
  P384: { 1: INOX },                // coffret de télésurveillance
};
/** DU311 sur roues. */
export const HORS_ROUGE_STD = {
  P010: { 5: BRUT },                // trépied de la télécommande
  P278: { 23: JAUNE },              // marchepied de la cabine (photos des pages 11, 46 et 99)
  P022: { 36: BLANC, 37: BLANC },   // logo Sandvik blanc, modèle de machine blanc (page 28)
  P330: { 1: INOX }, P374: { 1: INOX }, P150: { 1: INOX },   // coffrets électriques (photos des pages 99 et 111)
};
